'use client'

import Esqueleto from '@/components/crm/Esqueleto'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Clock, FileText, Mail, MessageSquare, Phone, SquareCheck, Users } from 'lucide-react'
import Franja from '@/components/crm/Franja'
import TareaAcciones from '@/components/crm/TareaAcciones'
import TareaForm from '@/components/crm/TareaForm'
import { formatoHora } from '@/components/crm/formato'
import MenuMasAcciones, { type AccionMenu } from '@/components/crm/MenuMasAcciones'
import { BOTON_FILA, MARCA_HECHA, MetaTarea } from '@/components/crm/ProximosPasos'
import { fechaYMinutosGuayaquil, hoyGuayaquil, sumarDias } from '@/lib/crm/fechas'
import { BOTON_BARRA, BOTON_CABECERA, BOTON_CABECERA_PRINCIPAL, BOTON_PRIMARIO, CLASE_ETIQUETA, CLASE_INPUT, TITULO_SECCION } from '@/components/crm/estilos'
import { useAviso } from '@/components/crm/AvisosProvider'

type Actividad = {
  id: string
  tipo: string
  canal: string | null
  descripcion: string
  resultado: string | null
  es_juridica: boolean
  vence_at: string | null
  estado_tarea: string | null
  es_plazo_juridico: boolean
  plazo_verificado_at: string | null
  responsable: string | null
  autor: string | null
  verificado_por: string | null
  created_at: string
  acciones: { completar: boolean; cancelar: boolean; verificar_plazo: boolean; reprogramar: boolean }
}

const TIPO: Record<string, string> = {
  llamada: 'Llamada', reunion: 'Reunión', mensaje: 'Mensaje', actuacion: 'Actuación', tarea: 'Tarea', nota: 'Nota',
  cambio_estado: 'Cambio de estado', asignacion: 'Asignación', cita: 'Cita', sistema: 'Sistema',
}
const CANAL: Record<string, string> = { telefono: 'Teléfono', whatsapp: 'WhatsApp', correo: 'Correo', presencial: 'Presencial', videollamada: 'Videollamada', otro: 'Otro' }
const ESTADO_TAREA: Record<string, string> = { pendiente: 'Pendiente', hecha: 'Hecha', cancelada: 'Cancelada' }

type Grupo = 'todo' | 'tarea' | 'nota' | 'contacto' | 'estado'
type CambioEstado = { id: number; estado_anterior: string | null; estado_nuevo: string; etiqueta: string; motivo: string | null; usuario: string | null; created_at: string }
type Entrada = { clave: string; marca: string } & ({ actividad: Actividad } | { cambio: CambioEstado })

const CHIPS: [Grupo, string][] = [['todo', 'Todo'], ['tarea', 'Tareas'], ['nota', 'Notas'], ['contacto', 'Contactos'], ['estado', 'Estados']]
const ICONOS: Record<string, typeof Phone> = {
  tarea: SquareCheck, nota: MessageSquare, llamada: Phone, mensaje: Mail, reunion: Users, cambio_estado: Clock,
}

const diaLargo = new Intl.DateTimeFormat('es-EC', { timeZone: 'UTC', day: 'numeric', month: 'long' })
const diaCompleto = new Intl.DateTimeFormat('es-EC', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' })

/** «Hoy, 16 de diciembre», «Ayer, …» o la fecha completa, en días de Guayaquil. */
function rotuloDia(fecha: string) {
  const hoy = hoyGuayaquil()
  const d = new Date(`${fecha}T12:00:00Z`)
  if (fecha === hoy) return `Hoy, ${diaLargo.format(d)}`
  if (fecha === sumarDias(hoy, -1)) return `Ayer, ${diaLargo.format(d)}`
  return diaCompleto.format(d)
}

/**
 * Cronología del caso con carga progresiva: tareas abiertas y, debajo, los registros por día. Lo que llega ya
 * viene filtrado por el servidor (asistencia nunca recibe actividades jurídicas; el externo solo lo suyo).
 */
export default function CronologiaPanel({ solicitudId, puedeRegistrar, permiteJuridico, soloNotas, tareaForm, cambios }: {
  solicitudId: string
  puedeRegistrar: boolean
  permiteJuridico: boolean
  /** Externo: solo notas. */
  soloNotas: boolean
  /** Datos para crear una tarea aquí mismo; null si la persona no puede crear tareas en este caso. */
  tareaForm: {
    codigo: string
    responsables: { id: string; nombre: string }[]
    responsablesJuridicos: { id: string; nombre: string }[]
    permiteJuridico: boolean
    yo: string
  } | null
  /** Cambios de estado (los mismos de Historial); null si el nivel no los ve. */
  cambios: CambioEstado[] | null
}) {
  const [items, setItems] = useState<Actividad[]>([])
  const [pendientes, setPendientes] = useState<Actividad[]>([])
  const [conteos, setConteos] = useState<Record<string, number> | null>(null)
  const [grupo, setGrupo] = useState<Grupo>('todo')
  const [cursor, setCursor] = useState<string | null>(null)
  const [total, setTotal] = useState(0)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  /** Acción abierta bajo una tarea. */
  const [accion, setAccion] = useState<{ id: string; cual: 'completar' | 'cancelar' | 'verificar' | 'reprogramar' } | null>(null)
  /** Recién completadas: se quedan a la vista, tachadas, hasta la siguiente carga. */
  const [hechas, setHechas] = useState<Set<string>>(new Set())
  const router = useRouter()
  const avisar = useAviso()
  const centinela = useRef<HTMLDivElement>(null)
  const peticion = useRef(0)

  // Formulario de registro (dentro de la página).
  const [tipo, setTipo] = useState(soloNotas ? 'nota' : 'llamada')
  const [canal, setCanal] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [resultado, setResultado] = useState('')
  const [juridica, setJuridica] = useState(false)
  const [campos, setCampos] = useState<Record<string, string>>({})
  const [errorForm, setErrorForm] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  // Los formularios están plegados: un borrador escrito se conserva al plegar.
  const [verRegistro, setVerRegistro] = useState(false)
  const [verTarea, setVerTarea] = useState(false)
  const hayBorrador = descripcion.trim() !== '' || resultado.trim() !== ''

  const cargar = useCallback(async (desde: string | null, reiniciar: boolean) => {
    const token = ++peticion.current
    setCargando(true)
    setError(null)
    try {
      const p = new URLSearchParams({ solicitud_id: solicitudId, limite: '30' })
      if (desde) p.set('cursor', desde)
      else p.set('resumen', 'true')
      if (grupo !== 'todo' && grupo !== 'estado') p.set('grupo', grupo)
      const res = await fetch(`/api/admin/crm/actividades?${p}`, { cache: 'no-store' })
      const cuerpo = await res.json().catch(() => ({}))
      if (token !== peticion.current) return
      if (!res.ok) {
        setError(typeof cuerpo.error === 'string' ? cuerpo.error : 'No se pudo cargar la cronología.')
        return
      }
      setItems((prev) => (reiniciar ? cuerpo.items : [...prev, ...cuerpo.items]))
      if (cuerpo.conteos) setConteos(cuerpo.conteos)
      if (cuerpo.pendientes) { setPendientes(cuerpo.pendientes); setHechas(new Set()) }
      setCursor(cuerpo.siguienteCursor)
      setTotal(cuerpo.total)
    } catch {
      if (token === peticion.current) setError('No se pudo conectar. Inténtalo de nuevo.')
    } finally {
      if (token === peticion.current) setCargando(false)
    }
  }, [solicitudId, grupo])

  useEffect(() => { void cargar(null, true) }, [cargar, version])

  // Carga progresiva: al acercarse al final se trae el siguiente lote.
  useEffect(() => {
    const el = centinela.current
    if (!el || !cursor || grupo === 'estado') return
    const obs = new IntersectionObserver((e) => { if (e[0]?.isIntersecting && !cargando) void cargar(cursor, false) }, { rootMargin: '200px' })
    obs.observe(el)
    return () => obs.disconnect()
  }, [cursor, cargando, cargar, grupo])

  async function registrar() {
    setGuardando(true)
    setErrorForm(null)
    setCampos({})
    try {
      const res = await fetch('/api/admin/crm/actividades', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ solicitud_id: solicitudId, tipo, canal: canal || undefined, descripcion, resultado, es_juridica: permiteJuridico && juridica }),
      })
      const cuerpo = await res.json().catch(() => ({}))
      if (!res.ok) {
        setCampos(cuerpo.campos ?? {})
        setErrorForm(typeof cuerpo.error === 'string' ? cuerpo.error : 'No se pudo registrar.')
        return
      }
      setDescripcion('')
      setResultado('')
      setJuridica(false)
      avisar.exito('Actividad registrada.')
      setVerRegistro(false)
      setVersion((v) => v + 1)
    } catch {
      setErrorForm('No se pudo conectar. Inténtalo de nuevo.')
    } finally {
      setGuardando(false)
    }
  }

  const enPendiente = grupo === 'todo' || grupo === 'tarea' ? pendientes : []
  const idsPendientes = new Set(enPendiente.map((t) => t.id))
  const actividades = grupo === 'estado' ? [] : items.filter((a) => !idsPendientes.has(a.id))
  // Mientras falten lotes, los cambios de estado más antiguos que lo cargado esperan su turno.
  const desde = grupo === 'todo' && cursor && items.length > 0 ? items[items.length - 1].created_at : null
  const estados = grupo === 'todo' || grupo === 'estado' ? (cambios ?? []).filter((c) => !desde || c.created_at >= desde) : []
  const entradas: Entrada[] = [
    ...actividades.map((a) => ({ clave: a.id, marca: a.created_at, actividad: a })),
    ...estados.map((c) => ({ clave: `estado-${c.id}`, marca: c.created_at, cambio: c })),
  ].sort((x, y) => Date.parse(y.marca) - Date.parse(x.marca))
  const dias: { rotulo: string; entradas: Entrada[] }[] = []
  for (const e of entradas) {
    const rotulo = rotuloDia(fechaYMinutosGuayaquil(new Date(e.marca)).fecha)
    const ultimo = dias[dias.length - 1]
    if (ultimo?.rotulo === rotulo) ultimo.entradas.push(e)
    else dias.push({ rotulo, entradas: [e] })
  }
  const vacio = enPendiente.length === 0 && entradas.length === 0
  const numero = (g: Grupo) => (g === 'estado' ? (cambios?.length ?? 0)
    : conteos === null ? null : g === 'todo' ? conteos.todo + (cambios?.length ?? 0) : conteos[g])

  /** En el grupo «Pendiente» basta con la línea de vencimiento y responsable. */
  function actividad(a: Actividad, enGrupoPendiente = false) {
    const esTarea = a.tipo === 'tarea'
    const hecha = hechas.has(a.id)
    const abierta = esTarea && a.estado_tarea === 'pendiente'
    const detalle = [
      esTarea ? null : (TIPO[a.tipo] ?? a.tipo),
      a.canal ? (CANAL[a.canal] ?? a.canal) : null,
      a.es_juridica ? 'jurídica' : null,
      esTarea && a.estado_tarea && !abierta ? (ESTADO_TAREA[a.estado_tarea] ?? a.estado_tarea).toLowerCase() : null,
      a.es_plazo_juridico ? (a.plazo_verificado_at ? 'plazo verificado' : 'plazo por verificar') : null,
    ].filter(Boolean).join(', ').toLowerCase()
    const plazo = a.es_plazo_juridico ? (a.plazo_verificado_at ? 'Plazo verificado' : 'Plazo por verificar') : null
    const otras: AccionMenu[] = hecha ? [] : [
      ...(a.acciones.verificar_plazo ? [{ clave: 'verificar', etiqueta: 'Verificar plazo', onElegir: () => setAccion({ id: a.id, cual: 'verificar' as const }) }] : []),
      ...(a.acciones.reprogramar ? [{ clave: 'reprogramar', etiqueta: 'Reprogramar o reasignar', onElegir: () => setAccion({ id: a.id, cual: 'reprogramar' as const }) }] : []),
      ...(a.acciones.cancelar ? [{ clave: 'cancelar', etiqueta: 'Cancelar tarea', onElegir: () => setAccion({ id: a.id, cual: 'cancelar' as const }) }] : []),
    ]
    return (
      <Registro
        key={a.id}
        tipo={a.tipo}
        titulo={a.descripcion}
        tachado={hecha}
        meta={(
          <>
            {abierta
              ? <span className="block"><MetaTarea t={a} />{enGrupoPendiente && plazo ? `, ${plazo.toLowerCase()}` : ''}</span>
              : null}
            {!enGrupoPendiente && <span className="block">{formatoHora(a.created_at)}, {a.autor ?? 'Automático'}{detalle ? `, ${detalle}` : ''}</span>}
            {a.resultado && <span className="block whitespace-pre-wrap">Resultado: {a.resultado}</span>}
            {esTarea && !abierta && a.responsable && a.responsable !== a.autor && <span className="block">Responsable: {a.responsable}</span>}
            {a.verificado_por && <span className="block">Verificó: {a.verificado_por}</span>}
          </>
        )}
        acciones={esTarea ? (
          <>
            {hecha ? <span className={MARCA_HECHA}>Hecha</span>
              : a.acciones.completar && !a.es_plazo_juridico && (
                <button type="button" aria-label={`Completar: ${a.descripcion}`} onClick={() => setAccion({ id: a.id, cual: 'completar' })} className={BOTON_FILA}>Completar</button>
              )}
            <MenuMasAcciones soloIcono alinear="derecha" claseBoton={`${BOTON_FILA} !px-2`} acciones={otras} />
          </>
        ) : null}
        panel={accion?.id === a.id && !hecha ? (
          <TareaAcciones
            key={accion.cual}
            tarea={a}
            solo={accion.cual}
            onCerrar={() => setAccion(null)}
            onHecho={(m) => {
              avisar.exito(m)
              setAccion(null)
              if (accion.cual === 'completar') setHechas((h) => new Set(h).add(a.id))
              else setVersion((v) => v + 1)
              router.refresh()
            }}
          />
        ) : null}
      />
    )
  }

  const abierto = verRegistro || verTarea || accion !== null

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filtrar cronología" className="flex flex-wrap gap-1.5">
          {CHIPS.filter(([g]) => g !== 'estado' || cambios !== null).map(([g, etiqueta]) => {
            const activo = grupo === g
            const n = numero(g)
            return (
              <button
                key={g}
                type="button"
                aria-pressed={activo}
                onClick={() => { if (g !== grupo) { setItems([]); setCursor(null); setAccion(null); setGrupo(g) } }}
                className={`focus-gold inline-flex h-[34px] items-center gap-2 rounded-full border px-3 font-montserrat text-[13px] font-semibold transition-colors ${
                  activo
                    ? 'border-[color:var(--crm-texto)] bg-[var(--crm-texto)] text-[color:var(--crm-sobre-dorado)]'
                    : 'border-[color:var(--crm-borde-fuerte)] text-[color:var(--crm-texto-2)] hover:border-[color:var(--crm-dorado)]'
                }`}
              >
                {etiqueta}
                {n !== null && <span className={`text-xs ${activo ? 'text-[color:var(--crm-gris-azul)]' : 'text-[color:var(--crm-texto-sec)]'}`}>{n}</span>}
              </button>
            )
          })}
        </div>
        {(puedeRegistrar || tareaForm) && (
          <div className="flex flex-wrap gap-2.5">
            {tareaForm && (
              <button type="button" aria-expanded={verTarea} onClick={() => { setVerTarea((v) => !v); setVerRegistro(false) }} className={BOTON_CABECERA}>
                Nueva tarea
              </button>
            )}
            {puedeRegistrar && (
              <button type="button" aria-expanded={verRegistro} onClick={() => { setVerRegistro((v) => !v); setVerTarea(false) }} className={abierto ? BOTON_CABECERA : BOTON_CABECERA_PRINCIPAL}>
                {!verRegistro && hayBorrador ? 'Registrar actividad (borrador)' : 'Registrar actividad'}
              </button>
            )}
          </div>
        )}
      </div>

      {tareaForm && verTarea && (
        <div id="cr-tarea" className="border border-border bg-card-bg px-5 py-4">
          <p className={`mb-4 ${TITULO_SECCION}`}>Nueva tarea</p>
          <TareaForm
            solicitudId={solicitudId}
            codigo={tareaForm.codigo}
            responsables={tareaForm.responsables}
            responsablesJuridicos={tareaForm.responsablesJuridicos}
            permiteJuridico={tareaForm.permiteJuridico}
            yo={tareaForm.yo}
            volverHref={`/admin/crm/solicitudes/${solicitudId}?tab=cronologia`}
            onCancelar={() => setVerTarea(false)}
            onCreada={() => { setVerTarea(false); avisar.exito('Tarea creada.'); setVersion((v) => v + 1) }}
          />
        </div>
      )}

      {puedeRegistrar && verRegistro && (
        <form id="cr-form" onSubmit={(e) => { e.preventDefault(); void registrar() }} className="space-y-4 border border-border bg-card-bg px-5 py-4">
          <p className={TITULO_SECCION}>Registrar actividad</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cr-tipo" className={CLASE_ETIQUETA}>Tipo</label>
              <select id="cr-tipo" value={tipo} onChange={(e) => setTipo(e.target.value)} className={CLASE_INPUT} disabled={soloNotas}>
                {(soloNotas ? ['nota'] : ['llamada', 'mensaje', 'reunion', 'actuacion', 'nota']).map((t) => <option key={t} value={t}>{TIPO[t]}</option>)}
              </select>
            </div>
            {!soloNotas && (
              <div>
                <label htmlFor="cr-canal" className={CLASE_ETIQUETA}>Canal (opcional)</label>
                <select id="cr-canal" value={canal} onChange={(e) => setCanal(e.target.value)} className={CLASE_INPUT}>
                  <option value="">—</option>
                  {Object.entries(CANAL).map(([v, e]) => <option key={v} value={v}>{e}</option>)}
                </select>
              </div>
            )}
          </div>
          <div>
            <label htmlFor="cr-desc" className={CLASE_ETIQUETA}>Descripción</label>
            <textarea id="cr-desc" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} rows={3} maxLength={5000} required className={CLASE_INPUT}
              aria-invalid={campos.descripcion ? true : undefined} aria-describedby={campos.descripcion ? 'cr-desc-error' : undefined} />
            {campos.descripcion && <p id="cr-desc-error" className="mt-1 font-montserrat text-xs text-red-400">{campos.descripcion}</p>}
          </div>
          {!soloNotas && (
            <div>
              <label htmlFor="cr-res" className={CLASE_ETIQUETA}>Resultado (opcional)</label>
              <input id="cr-res" value={resultado} onChange={(e) => setResultado(e.target.value)} maxLength={2000} className={CLASE_INPUT} />
            </div>
          )}
          {permiteJuridico && (
            <label className="flex items-center gap-2 font-montserrat text-sm text-text-light">
              <input type="checkbox" checked={juridica} onChange={(e) => setJuridica(e.target.checked)} className="accent-gold" />
              Nota jurídica (no visible para asistencia)
            </label>
          )}
          {errorForm && <Franja tipo="error">{errorForm}</Franja>}
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" onClick={() => setVerRegistro(false)} className={BOTON_BARRA}>Plegar</button>
            <button type="submit" disabled={guardando} className={BOTON_PRIMARIO}>{guardando ? 'Guardando…' : 'Registrar'}</button>
          </div>
        </form>
      )}


      {error && <Franja tipo="error">{error}</Franja>}
      {cargando && items.length === 0 && <Esqueleto variante="bloque" etiqueta="Cargando cronología" cuantos={4} />}
      {!(cargando && items.length === 0) && !error && (
        <div aria-busy={cargando || undefined} className="rounded-[14px] border border-[color:var(--crm-borde)] bg-[var(--crm-superficie)] px-6 pb-4 pt-2">
          {vacio && (
            <p className="my-4 font-montserrat text-sm text-[color:var(--crm-texto-sec)]">
              {grupo === 'todo' ? 'Aún no hay actividades. Registra la primera llamada, mensaje o nota del caso.' : 'No hay registros de este tipo.'}
            </p>
          )}
          {enPendiente.length > 0 && (
            <section>
              <h2 className={ENCABEZADO}>Pendiente</h2>
              <ol className="divide-y divide-[color:var(--crm-borde)] border-t border-[color:var(--crm-borde)]">{enPendiente.map((t) => actividad(t, true))}</ol>
            </section>
          )}
          {dias.map((d) => (
            <section key={d.rotulo}>
              <h2 className={ENCABEZADO}>{d.rotulo}</h2>
              <ol className="divide-y divide-[color:var(--crm-borde)] border-t border-[color:var(--crm-borde)]">
                {d.entradas.map((e) => ('actividad' in e ? actividad(e.actividad) : (
                  <Registro
                    key={e.clave}
                    tipo="cambio_estado"
                    titulo={e.cambio.estado_anterior
                      ? `Estado cambiado a ${e.cambio.etiqueta}`
                      : `Solicitud creada como ${e.cambio.etiqueta}`}
                    meta={`${formatoHora(e.cambio.created_at)}, ${e.cambio.usuario ?? 'Automático'}${e.cambio.motivo ? `. Motivo: ${e.cambio.motivo}` : ''}`}
                  />
                )))}
              </ol>
            </section>
          ))}
        </div>
      )}
      <div ref={centinela} />
      <p className="font-montserrat text-xs text-[color:var(--crm-texto-sec)]" aria-live="polite">
        {!cargando && grupo !== 'estado' && cursor ? `Mostrando ${items.length} de ${total} actividades` : ''}
      </p>
    </div>
  )
}

const ENCABEZADO = 'mb-1.5 mt-4 font-montserrat text-[13px] font-semibold text-[color:var(--crm-texto-sec)]'

function Registro({ tipo, titulo, meta, tachado = false, acciones, panel }: {
  tipo: string
  titulo: string
  meta: React.ReactNode
  tachado?: boolean
  acciones?: React.ReactNode
  panel?: React.ReactNode
}) {
  const Icono = ICONOS[tipo] ?? FileText
  return (
    <li className="py-3">
      <div className="flex items-start gap-3.5">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
          tipo === 'tarea' ? 'bg-[var(--crm-fase-tramite-fondo)] text-[color:var(--crm-fase-tramite)]' : 'bg-[var(--crm-activo)] text-[color:var(--crm-texto-2)]'
        }`}>
          <Icono size={16} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className={`whitespace-pre-wrap break-words font-montserrat text-sm font-semibold leading-[1.45] ${tachado ? 'text-[color:var(--crm-texto-sec)] line-through' : 'text-[color:var(--crm-texto)]'}`}>{titulo}</p>
          <div className="mt-1 break-words font-montserrat text-[13px] text-[color:var(--crm-texto-sec)]">{meta}</div>
        </div>
        {acciones && <div className="flex shrink-0 items-center gap-2">{acciones}</div>}
      </div>
      {panel && <div className="mt-3">{panel}</div>}
    </li>
  )
}
