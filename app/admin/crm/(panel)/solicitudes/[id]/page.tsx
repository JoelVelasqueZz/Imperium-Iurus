import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { EnlaceVolver } from '@/components/crm/CabeceraPagina'
import CasoDatosClave from '@/components/crm/CasoDatosClave'
import CasoPestanas, { type Pestana } from '@/components/crm/CasoPestanas'
import CasoResumen, { type DatoCaso } from '@/components/crm/CasoResumen'
import ProximosPasos from '@/components/crm/ProximosPasos'
import { tareasPendientesDeCaso } from '@/lib/crm/actividades'
import { evaluarObjetivo } from '@/lib/crm/objetivos'
import { PastillaEstado, PastillaReserva, PastillaUrgencia } from '@/components/crm/Pastillas'
import SolicitudAcciones from '@/components/crm/SolicitudAcciones'
import { formatoFechaHora } from '@/components/crm/formato'
import {
  esTitularActivo, perderiaCasoAlReservar, personalDePagina, puedeAprobarAsignacion, puedeCrearActividad, puedeEditarExpediente, puedeGestionarCitasDe,
  puedeGestionarEquipo, puedeReasignarTitular, puedeVerExpediente, recibeJuridicas, soloRegistraNotas,
} from '@/lib/crm/permisos'
import { uuidSchema } from '@/lib/crm/schemas'
import { detalleSolicitud, type DetalleSolicitud } from '@/lib/crm/detalles'
import { ETIQUETA_ESTADO, FASE_ESTADO, type Estado } from '@/lib/crm/estados'
import { ETIQUETA_CANAL_ORIGEN, ETIQUETA_MODALIDAD, etiquetaDe } from '@/lib/crm/etiquetas'
import DatosFaltantes from '@/components/crm/DatosFaltantes'
import { obtenerCatalogo } from '@/lib/crm/catalogo'
import EquipoPanel, { type MiembroVista } from '@/components/crm/EquipoPanel'
import {
  equipoDeSolicitud, ETIQUETA_ESTADO_EQUIPO, ETIQUETA_MOTIVO_REASIGNACION, ETIQUETA_ROL_EQUIPO,
} from '@/lib/crm/asignacion'
import CronologiaPanel from '@/components/crm/CronologiaPanel'
import CitasLista from '@/components/crm/CitasLista'
import ExpedienteForm from '@/components/crm/ExpedienteForm'
import AvisoAlEntrar from '@/components/crm/AvisoAlEntrar'
import { BOTON_CABECERA_PRINCIPAL, TARJETA_EJECUTIVA, TITULO_SECCION } from '@/components/crm/estilos'
import { casosConConflicto, citasParaPantalla, listarCitas } from '@/lib/crm/citas'
import { CAMPOS_EXPEDIENTE, obtenerExpediente, ultimoEditorExpediente } from '@/lib/crm/expediente'
import { responsablesPosibles } from '@/lib/crm/actividades'
import { resumenDeCaso, type ResumenCaso } from '@/lib/crm/resumen-caso'

const AVISO_E4: Record<string, string> = {
  cita_agendada: 'Cita agendada.',
  cita_reagendada: 'Cita actualizada.',
  tarea_creada: 'Tarea creada.',
}

export const dynamic = 'force-dynamic'

const CONFLICTO: Record<string, string> = { pendiente: 'Pendiente de revisar', sin_conflicto: 'Sin conflicto', con_conflicto: 'Con conflicto' }
const ACCION: Record<string, string> = {
  crear: 'Creación', actualizar: 'Actualización', cambiar_estado: 'Cambio de estado', cerrar: 'Cierre', reabrir: 'Reapertura',
  ver_reservado: 'Acceso a caso reservado',
  revisar_conflicto: 'Revisión de conflictos', proponer_asignacion: 'Equipo propuesto', aprobar_asignacion: 'Asignación aprobada',
  autorizar_capacidad: 'Asignación aprobada sobre capacidad', confirmar_asignacion: 'Asignación confirmada',
  rechazar_asignacion: 'Asignación rechazada', reasignar: 'Titular reasignado',
}

export default async function SolicitudPage({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; aviso?: string; tarea?: string }> }) {
  const personal = await personalDePagina(['direccion', 'coordinacion', 'asistencia', 'asociado', 'externo'])
  const { id } = await params
  const { tab, aviso, tarea } = await searchParams
  if (!uuidSchema.safeParse(id).success) notFound()

  let detalle: DetalleSolicitud | null | undefined
  try {
    detalle = await detalleSolicitud(personal, id)
  } catch {
    detalle = undefined
  }
  if (detalle === undefined) redirect('/admin/crm')
  if (detalle === null) notFound() // no existe o no le corresponde verla

  const { solicitud: s, contacto, empresa, historial, registro, estados_permitidos, permisos, nivel } = detalle
  const completa = nivel === 'completo' || nivel === 'sin_juridico'
  // Pestañas según el nivel (4.2): expediente solo con acceso completo; el externo ve resumen y su cronología.
  const pestanas: [string, string][] = completa
    ? [['resumen', 'Resumen'], ['cronologia', 'Cronología'], ['citas', 'Citas'], ['equipo', 'Equipo'],
      ...(puedeVerExpediente(nivel) ? [['expediente', 'Expediente'] as [string, string]] : []), ['historial', 'Historial']]
    : nivel === 'reducido' ? [['resumen', 'Resumen'], ['cronologia', 'Cronología']]
      : nivel === 'resumen_cita' ? [['resumen', 'Resumen'], ['citas', 'Citas']] : []
  const pestana = pestanas.some(([c]) => c === tab) ? (tab as string) : 'resumen'
  const estado = s.estado as Estado
  const rol = personal.rol
  const cerrada = estado === 'cerrada'
  const admiteEquipo = ['aceptada_pendiente_asignacion', 'asignada', 'en_curso', 'en_espera'].includes(estado)
  const admiteReasignar = ['asignada', 'en_curso', 'en_espera'].includes(estado)
  const abierta = !cerrada && estado !== 'descartada'

  // ── Entrega 4: citas, cronología y expediente ──────────────────────────────
  // Se consulta aparte: el resumen que reciben algunos niveles no trae la revisión.
  const sinAgendarPorConflicto = (await casosConConflicto([s.id])).has(s.id)
  const puedeAgendar = abierta && puedeGestionarCitasDe(personal, nivel) && !sinAgendarPorConflicto
  let citas: Awaited<ReturnType<typeof citasParaPantalla>> = []
  let expediente: { valores: Record<string, string | null>; updatedAt: string | null; editable: boolean } | null = null
  if (pestana === 'citas') {
    try {
      citas = await citasParaPantalla(personal, await listarCitas(personal, { solicitudId: s.id }))
    } catch {
      redirect('/admin/crm')
    }
  }
  if (pestana === 'expediente') {
    try {
      const ex = await obtenerExpediente(s.id)
      const titular = await esTitularActivo(personal.id, s.id)
      expediente = {
        valores: Object.fromEntries(CAMPOS_EXPEDIENTE.map((c) => [c, ex?.[c] ?? null])),
        updatedAt: ex?.updated_at ?? null,
        editable: !cerrada && puedeEditarExpediente(personal, titular),
      }
    } catch {
      redirect('/admin/crm')
    }
  }
  const avisoE4 = aviso ? AVISO_E4[aviso] : undefined

  // A8: datos para crear una tarea desde la cronología (solo si la persona puede crearlas; mismos datos que /tareas/nueva).
  let datosTarea: { codigo: string; responsables: { id: string; nombre: string }[]; responsablesJuridicos: { id: string; nombre: string }[]; permiteJuridico: boolean; yo: string } | null = null
  if (pestana === 'cronologia' && !cerrada && puedeCrearActividad(personal, nivel, { tipo: 'tarea', es_juridica: false, es_plazo_juridico: false })) {
    try {
      const juridico = recibeJuridicas(rol)
      const [resp, respJur] = await Promise.all([responsablesPosibles(s.id, false), juridico ? responsablesPosibles(s.id, true) : Promise.resolve([])])
      datosTarea = {
        codigo: s.codigo,
        responsables: resp.map(({ id, nombre }) => ({ id, nombre })),
        responsablesJuridicos: respJur.map(({ id, nombre }) => ({ id, nombre })),
        permiteJuridico: juridico,
        yo: personal.id,
      }
    } catch {
      datosTarea = null
    }
  }

  // A6: las canceladas de hace más de 7 días se pliegan; «en su lugar» solo para las que nadie reemplazó.
  const haceSieteDias = Date.now() - 7 * 86_400_000
  const esAnterior = (c: (typeof citas)[number]) => c.estado === 'cancelada' && !!c.cancelada_at && Date.parse(c.cancelada_at) < haceSieteDias
  const citasRecientes = citas.filter((c) => !esAnterior(c))
  const citasAnteriores = citas.filter(esAnterior)
  const reemplazadas = new Set(citas.map((c) => c.reagendada_de).filter((x): x is string => !!x))
  const sinReemplazo = citas.filter((c) => c.estado === 'cancelada' && !reemplazadas.has(c.id))

  // A2: datos clave y contadores de la cabecera. Si algo falla, el caso se muestra igual, sin ellos.
  let franja: ResumenCaso | null = null
  try {
    franja = await resumenDeCaso(personal, s.id, nivel, cerrada)
  } catch {
    franja = null
  }
  const contadores: Record<string, number | undefined> = {
    cronologia: franja?.actividades === undefined ? undefined : franja.actividades + (completa ? historial.length : 0),
    citas: franja?.citasActivas, equipo: franja?.equipo }
  const listaPestanas: Pestana[] = pestanas.map(([clave, etiqueta]) => ({ clave, etiqueta, contador: contadores[clave] }))
  // Los niveles sin datos del contacto no muestran nombre.
  const cliente = contacto === null ? null : 'reservado' in contacto ? 'Contacto reservado' : contacto.nombre
  const asunto = [s.area, s.servicio].filter(Boolean).join(', ')

  // Campos vacíos del Resumen que se pueden llenar al editar. Área y servicio solo cuentan si el catálogo los ofrece.
  let faltan = 0
  if (pestana === 'resumen') {
    if (completa) faltan += (s.modalidad ? 0 : 1) + (s.objetivo_cliente ? 0 : 1)
    if (!s.area || !s.servicio) {
      const catalogo = await obtenerCatalogo()
      const hayServicios = catalogo.servicios.some((x) => !s.area_principal_id || x.area_id === s.area_principal_id)
      faltan += (!s.area && catalogo.areas.length > 0 ? 1 : 0) + (!s.servicio && catalogo.areas.length > 0 && hayServicios ? 1 : 0)
    }
  }

  // Próximos pasos: solo los niveles que ven la cronología. Si falla, el Resumen se muestra sin la tarjeta.
  let pendientes: Awaited<ReturnType<typeof tareasPendientesDeCaso>> | null = null
  if (pestana === 'resumen' && pestanas.some(([c]) => c === 'cronologia')) {
    try {
      pendientes = await tareasPendientesDeCaso(personal, s.id, nivel)
    } catch {
      pendientes = null
    }
  }

  // «Datos del caso»: cada dato con las mismas condiciones de acceso de siempre.
  const objetivo = s.primera_respuesta_at
    ? evaluarObjetivo({ recepcion: Date.parse(s.fecha_recepcion), primeraRespuesta: Date.parse(s.primera_respuesta_at), urgencia: s.urgencia }, Date.now())
    : null
  const datosDelCaso: DatoCaso[] = [
    ...(s.area ? [{ etiqueta: 'Área', valor: s.area }] : []),
    ...(s.servicio ? [{ etiqueta: 'Servicio', valor: s.servicio }] : []),
    ...(completa && s.modalidad ? [{ etiqueta: 'Modalidad', valor: etiquetaDe(ETIQUETA_MODALIDAD, s.modalidad) }] : []),
    ...(completa || nivel === 'resumen_cita' ? [{ etiqueta: 'Canal', valor: etiquetaDe(ETIQUETA_CANAL_ORIGEN, s.canal_origen) }] : []),
    ...(completa ? [
      { etiqueta: 'Recibida', valor: formatoFechaHora(s.fecha_recepcion) },
      { etiqueta: 'Primer contacto', valor: s.primera_respuesta_at ? formatoFechaHora(s.primera_respuesta_at) : 'Sin contactar', bien: objetivo?.estado === 'cumplido' },
      { etiqueta: 'Revisión de conflictos', valor: CONFLICTO[s.conflicto_revision] ?? s.conflicto_revision, bien: s.conflicto_revision === 'sin_conflicto' },
    ] : []),
  ]

  const editorExpediente = pestana === 'expediente' && expediente?.updatedAt ? await ultimoEditorExpediente(s.id) : null

  let miembros: MiembroVista[] = []
  if (pestana === 'equipo') {
    try {
      miembros = (await equipoDeSolicitud(s.id)).map((m) => ({
        id: m.id, personal_id: m.personal_id, nombre: m.nombre, rol: m.rol,
        rol_etiqueta: ETIQUETA_ROL_EQUIPO[m.rol as keyof typeof ETIQUETA_ROL_EQUIPO] ?? m.rol,
        estado: m.estado, estado_etiqueta: ETIQUETA_ESTADO_EQUIPO[m.estado] ?? m.estado,
        funciones: m.funciones, carga: m.carga, capacidad: m.capacidad,
        supera_capacidad: m.supera_capacidad, motivo_supera_capacidad: m.motivo_supera_capacidad, motivo_rechazo: m.motivo_rechazo,
      }))
    } catch {
      redirect('/admin/crm')
    }
  }

  return (
    <div className="px-6 pb-16 pt-7">
    <div className="crm-caso mx-auto w-full max-w-[1120px] space-y-5">
      <EnlaceVolver href="/admin/crm/solicitudes" etiqueta="Solicitudes" />

      <SolicitudAcciones
        solicitudId={s.id}
        codigo={s.codigo}
        updatedAt={s.updated_at}
        reservada={s.reserva_reforzada}
        estados={estados_permitidos}
        permisos={permisos}
        soloLectura={cerrada}
        pierdeAccesoAlReservar={permisos.marcar_reserva && !s.reserva_reforzada && await perderiaCasoAlReservar(personal, s.id)}
        estadoPrincipal={pestana === 'resumen' || pestana === 'historial'}
        encabezado={(
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
              <h1 className="font-cinzel text-[30px] font-bold leading-tight tracking-wide text-[color:var(--crm-dorado)]">{s.codigo}</h1>
              {cliente && <p className="min-w-0 break-words font-montserrat text-lg font-semibold text-[color:var(--crm-texto)]">{cliente}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-2.5 font-montserrat text-[13px] text-[color:var(--crm-texto-2)]">
              <PastillaEstado etiqueta={ETIQUETA_ESTADO[estado] ?? s.estado} fase={FASE_ESTADO[estado] ?? 'terminado'} />
              <PastillaUrgencia urgencia={s.urgencia} />
              {s.reserva_reforzada && <PastillaReserva />}
              {asunto && <span>{asunto}</span>}
              {s.requiere_validacion && <span className="text-[color:var(--crm-texto-sec)]">Por validar</span>}
            </div>
          </div>
        )}
      />

      {nivel === 'resumen_cita' && (
        <p className="border border-gold/40 bg-gold/5 px-4 py-3 font-montserrat text-xs leading-relaxed text-gold">
          Tienes una cita en este caso. Solo ves el resumen y tus citas mientras la cita siga pendiente o confirmada.
        </p>
      )}

      {nivel === 'resumen' && (
        <p className="border border-gold/40 bg-gold/5 px-4 py-3 font-montserrat text-xs leading-relaxed text-gold">
          Tienes una asignación por confirmar en este caso. Solo ves el resumen del caso hasta que la confirmes.{' '}
          <Link href="/admin/crm/asignaciones" className="focus-gold underline underline-offset-2">Ir a Mis asignaciones</Link>
        </p>
      )}

      {/* Siempre presente: avisa una vez al entrar y limpia la dirección, para que no reaparezca al actualizar la página. */}
      <AvisoAlEntrar
        exito={avisoE4 ?? (aviso === 'creada' ? 'Solicitud registrada.' : aviso === 'editada' ? 'Cambios guardados.' : undefined)}
        error={tarea === 'no_completada' ? 'La cita se guardó, pero la tarea de reagendar no se pudo completar. Revísala en Cronología.' : undefined}
      />

      {franja && <CasoDatosClave r={franja} id={s.id} />}

      <CasoPestanas id={s.id} pestanas={listaPestanas} activa={pestana} />

      {pestana === 'resumen' && (
        <CasoResumen
          descripcion={s.descripcion}
          bloques={[
            ['Qué busca el cliente', s.objetivo_cliente],
            ['Motivo del último cambio', s.motivo_estado],
            ['Resultado del cierre', s.resultado_cierre],
            ['Pendientes de cumplimiento', s.pendientes_cierre],
          ].flatMap(([etiqueta, texto]) => (completa && texto ? [{ etiqueta: etiqueta as string, texto }] : []))}
          pasos={pendientes && <ProximosPasos solicitudId={s.id} tareas={pendientes} />}
          cliente={contacto && !('reservado' in contacto) ? contacto : null}
          sinCliente={contacto === null ? 'Los datos del contacto no están disponibles para tu rol.' : 'Contacto reservado'}
          empresa={empresa && ('reservado' in empresa
            ? 'un contacto reservado'
            : <Link href={`/admin/crm/contactos/${empresa.id}`} className="focus-gold text-[color:var(--crm-dorado)] underline-offset-2 hover:underline">{empresa.nombre}</Link>)}
          datos={datosDelCaso}
        />
      )}

      {pestana === 'resumen' && <DatosFaltantes cuantos={faltan} href={permisos.editar ? `/admin/crm/solicitudes/${s.id}/editar` : undefined} />}

      {pestana === 'equipo' && (
        <EquipoPanel
          solicitudId={s.id}
          codigo={s.codigo}
          conflicto={{ valor: s.conflicto_revision, etiqueta: CONFLICTO[s.conflicto_revision] ?? s.conflicto_revision }}
          admiteEquipo={admiteEquipo}
          admiteReasignar={admiteReasignar}
          puedeConflicto={abierta && puedeGestionarEquipo(rol)}
          puedeProponer={abierta && puedeGestionarEquipo(rol)}
          puedeAprobar={abierta && puedeAprobarAsignacion(rol)}
          puedeFinalizar={abierta && puedeGestionarEquipo(rol)}
          puedeReasignar={abierta && puedeReasignarTitular(rol)}
          soloLectura={cerrada}
          miembros={miembros}
          motivosReasignacion={Object.entries(ETIQUETA_MOTIVO_REASIGNACION).map(([valor, etiqueta]) => ({ valor, etiqueta }))}
        />
      )}

      {pestana === 'cronologia' && (
        <CronologiaPanel
          solicitudId={s.id}
          cambios={completa ? historial.map((h) => ({ ...h, etiqueta: ETIQUETA_ESTADO[h.estado_nuevo as Estado] ?? h.estado_nuevo })) : null}
          puedeRegistrar={!cerrada && puedeCrearActividad(personal, nivel, { tipo: soloRegistraNotas(rol) ? 'nota' : 'llamada', es_juridica: false, es_plazo_juridico: false })}
          permiteJuridico={recibeJuridicas(rol) && (nivel === 'completo' || nivel === 'reducido')}
          soloNotas={soloRegistraNotas(rol)}
          tareaForm={datosTarea}
        />
      )}

      {pestana === 'citas' && (
        <div className="space-y-4">
          {abierta && sinAgendarPorConflicto && puedeGestionarCitasDe(personal, nivel) && (
            <p className="font-montserrat text-xs text-gold">La revisión de conflictos dio «con conflicto»: no se agendan citas nuevas en este caso.</p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className={TITULO_SECCION}>Citas del caso</h2>
            {puedeAgendar && (
              <Link href={`/admin/crm/citas/nueva?solicitud=${s.id}`} className={BOTON_CABECERA_PRINCIPAL}>Agendar cita</Link>
            )}
          </div>
          <CitasLista
            citas={citasRecientes}
            anteriores={citasAnteriores}
            vacio={puedeAgendar ? 'Este caso no tiene citas. Usa «Agendar cita» para crear la primera.' : 'Este caso no tiene citas.'}
          />
          {puedeAgendar && sinReemplazo.length > 0 && (
            <div className="font-montserrat text-xs text-text-muted">
              <p>Para reemplazar una cita cancelada (la nueva quedará vinculada a ella):</p>
              <ul className="mt-2 list-inside list-disc">
                {sinReemplazo.slice(-5).map((c) => (
                  <li key={c.id}>
                    {c.fecha} {c.hora}{' — '}
                    <Link href={`/admin/crm/citas/nueva?solicitud=${s.id}&reagendada_de=${c.id}`} className="focus-gold text-gold underline underline-offset-2">Agendar una nueva en su lugar</Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {pestana === 'expediente' && expediente && (
        <ExpedienteForm solicitudId={s.id} inicial={expediente.valores} updatedAt={expediente.updatedAt} editable={expediente.editable} editadoPor={editorExpediente} />
      )}

      {pestana === 'historial' && (
        <div className="space-y-5">
          <section aria-labelledby="hist-estados" className={TARJETA_EJECUTIVA}>
            <h2 id="hist-estados" className={TITULO_SECCION}>Cambios de estado</h2>
            {historial.length === 0 ? (
              <p className="mt-3 font-montserrat text-xs text-text-muted">Aún no hay cambios de estado.</p>
            ) : (
              <ul className="mt-3 divide-y divide-[color:var(--crm-borde)] border-t border-[color:var(--crm-borde)]">
                {historial.map((h) => (
                  <li key={h.id} className="py-3 font-montserrat text-xs">
                    <p className="text-text-light">
                      {h.estado_anterior ? `${ETIQUETA_ESTADO[h.estado_anterior as Estado] ?? h.estado_anterior} → ` : 'Creada como '}
                      <span className="text-gold">{ETIQUETA_ESTADO[h.estado_nuevo as Estado] ?? h.estado_nuevo}</span>
                    </p>
                    <p className="mt-1 text-text-muted">{formatoFechaHora(h.created_at)}, {h.usuario ?? 'Automático'}{h.motivo ? `. Motivo: ${h.motivo}` : ''}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {registro.length > 0 && (
            <section aria-labelledby="hist-registro" className={TARJETA_EJECUTIVA}>
              <h2 id="hist-registro" className={TITULO_SECCION}>Registro de acciones</h2>
              <ul className="mt-3 divide-y divide-[color:var(--crm-borde)] border-t border-[color:var(--crm-borde)]">
                {registro.map((r) => (
                  <li key={r.id} className="py-3 font-montserrat text-xs">
                    <p className="text-text-light">{r.etiqueta ?? ACCION[r.accion] ?? r.accion.replace(/_/g, ' ')}{r.resumen ? `: ${r.resumen}` : ''}</p>
                    <p className="mt-1 text-text-muted">{formatoFechaHora(r.created_at)}, {r.usuario ?? 'Automático'}{r.motivo ? `. Motivo: ${r.motivo}` : ''}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
    </div>
  )
}
