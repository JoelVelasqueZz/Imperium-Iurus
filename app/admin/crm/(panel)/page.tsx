import Link from 'next/link'
import CabeceraPagina from '@/components/crm/CabeceraPagina'
import Franja from '@/components/crm/Franja'
import { Plus } from 'lucide-react'
import { BOTON_PRIMARIO } from '@/components/crm/estilos'
import TableroTareas from '@/components/crm/TableroTareas'
import VistaEjecutiva from '@/components/crm/VistaEjecutiva'
import { CargaPersonas, CasosPorFase, Indicadores, PrimerContacto, TARJETA, TITULO_SECCION, type DatoIndicador } from '@/components/crm/TableroSecciones'
import { CrmNoDisponibleError, getSesionCrm, nivelTablero, puede, puedeCrearSolicitudes, veReporteEquipo, type Personal } from '@/lib/crm/permisos'
import { tareasCompletables } from '@/lib/crm/actividades'
import { contarAsignacionesPendientes } from '@/lib/crm/asignacion'
import { obtenerTablero, obtenerTableroCompleto, type Tablero, type TableroCompleto } from '@/lib/crm/tablero'
import {
  barrasCarga, casosPorFase, casosTexto, etiquetaBarraFases, filasTareas, unirTareas, type TareaEntrada,
} from '@/lib/crm/tablero-vista'
import { TOPE_ACTIVOS_EJECUTIVA, TOPE_OBJETIVOS_TABLERO } from '@/lib/crm/config'

export const dynamic = 'force-dynamic'

const NOTA_PLAZO = 'Plazo para el primer contacto: 24 horas desde que llega la solicitud; si es crítica, 60 minutos. Cuentan fines de semana y feriados. Las descartadas sin contacto no cuentan.'

/** Con la vista ejecutiva no va «Casos activos»: el panel de materias ya muestra ese número. */
/** `conAjenas`: «Tareas y plazos» incluye tareas de otras personas; estas tarjetas cuentan solo las de quien mira. */
function indicadores(t: Tablero, conEjecutiva: boolean, conAjenas: boolean): DatoIndicador[] {
  const c = t.contadores
  const mis = conAjenas ? 'Mis tareas' : 'Tareas'
  return [
    { clave: 'vencidas', nombre: `${mis} vencidas`, valor: c.tareas_vencidas, href: '/admin/crm/tareas?estado=vencida', alerta: true, destino: 'Ver mis tareas' },
    { clave: 'pendientes', nombre: `${mis} pendientes`, valor: c.tareas_pendientes, href: '/admin/crm/tareas?estado=pendiente', destino: 'Ver mis tareas' },
    ...(conEjecutiva ? [] : [{ clave: 'activos', nombre: 'Casos activos', valor: c.casos_activos, href: '/admin/crm/solicitudes?fase=activo', destino: 'Ver solicitudes' }]),
    { clave: 'avisos', nombre: 'Avisos sin leer', valor: c.avisos_sin_leer, href: '/admin/crm/avisos', destino: 'Abrir avisos' },
    // «Por validar» son solicitudes en estado «nueva»: ya están dentro de `nuevas`, no se suman dos veces.
    ...(c.nuevas !== null && c.por_validar !== null
      ? [{ clave: 'por_atender', nombre: 'Solicitudes por atender', valor: c.nuevas, href: '/admin/crm/solicitudes?fase=por_atender', destino: 'Ver solicitudes' }]
      : []),
  ]
}

/** La lista de tareas del tablero trae tareas de otras personas (hay más visibles que propias, o alguna ya está en la lista). */
function incluyeTareasAjenas(basico: Tablero, completo: TableroCompleto | null): boolean {
  if (!completo) return false
  return completo.vencimientos.total > basico.contadores.tareas_pendientes || completo.vencimientos.lista.some((v) => !v.es_mia)
}

function propiasComoEntradas(t: Tablero, personal: Personal): TareaEntrada[] {
  return t.pendientes.map((p) => ({
    id: p.id,
    descripcion: p.descripcion,
    vence_at: p.vence_at,
    solicitud_id: p.solicitud_id,
    codigo: p.codigo,
    acceso: p.acceso,
    responsable: `${personal.nombres} ${personal.apellidos}`.trim(),
    es_mia: true,
    es_plazo_juridico: p.es_plazo_juridico,
    plazo_verificado: p.plazo_verificado,
  }))
}

async function SeccionTareas({ basico, completo, personal, ahora }: { basico: Tablero; completo: TableroCompleto | null; personal: Personal; ahora: Date }) {
  const propias = propiasComoEntradas(basico, personal)
  let entradas: TareaEntrada[]
  let totales: { todas: number; vencidas: number; mias: number | null }
  if (!completo) {
    entradas = propias
    totales = { todas: basico.contadores.tareas_pendientes, vencidas: basico.contadores.tareas_vencidas, mias: null }
  } else {
    const visibles: TareaEntrada[] = completo.vencimientos.lista.map((v) => ({
      id: v.id,
      descripcion: v.descripcion,
      vence_at: v.vence_at,
      solicitud_id: v.solicitud_id,
      codigo: v.codigo,
      acceso: v.acceso,
      responsable: v.responsable,
      es_mia: v.es_mia,
      es_plazo_juridico: v.es_plazo_juridico,
      plazo_verificado: v.plazo_verificado,
    }))
    entradas = unirTareas(visibles, propias)
    const mias = basico.contadores.tareas_pendientes
    // «Asignadas a mí» solo si esa lista es distinta de «Todas».
    const distinta = mias !== completo.vencimientos.total || entradas.some((e) => !e.es_mia)
    totales = { todas: completo.vencimientos.total, vencidas: completo.vencimientos.vencidas, mias: distinta ? mias : null }
  }

  // «Completar» solo en las filas que esta persona puede completar (mismos permisos que la bandeja de Tareas).
  let completables = new Set<string>()
  try {
    completables = await tareasCompletables(personal, entradas.map((e) => e.id))
  } catch (e) {
    console.error('[admin/crm] tareas completables', e instanceof Error ? e.message : 'error')
  }
  entradas = entradas.map((e) => ({ ...e, puede_completar: completables.has(e.id) }))

  // La lista de Tareas que muestra lo mismo que cada filtro del tablero (con tareas ajenas visibles, «todas»).
  const base = '/admin/crm/tareas'
  const modo = completo ? 'tareas=todas&' : ''
  const hrefs = {
    todas: `${base}?${modo}estado=pendiente`,
    vencidas: `${base}?${modo}estado=vencida`,
    mias: `${base}?tareas=mias&estado=pendiente`,
  }

  return (
    <section aria-labelledby="titulo-tareas" className={`${TARJETA} flex h-full min-w-0 flex-col px-5 py-4`}>
      <h2 id="titulo-tareas" className={`mb-2 ${TITULO_SECCION}`}>Tareas y plazos</h2>
      <TableroTareas filas={filasTareas(entradas, ahora)} totales={totales} hrefs={hrefs} />
    </section>
  )
}

function Columnas({ t, basico, personal, ahora }: { t: TableroCompleto; basico: Tablero; personal: Personal; ahora: Date }) {
  // La ficha de rendimiento de una persona (Reportes) es solo de Dirección.
  const verFicha = veReporteEquipo(personal.rol)
  const fases = casosPorFase(t.casos_por_estado)
  const o = t.objetivos
  const barras = barrasCarga(t.carga)
  return (
    <>
      {/* Desde 1200 px, tres columnas; de 768 a 1199 px, tareas a todo el ancho y las otras dos lado a lado; debajo, una columna. */}
      <div className="grid items-stretch gap-5 md:grid-cols-2 min-[1200px]:grid-cols-3">
        <div className="min-w-0 md:col-span-2">
          <SeccionTareas basico={basico} completo={t} personal={personal} ahora={ahora} />
        </div>
        <div className="contents min-[1200px]:flex min-[1200px]:min-w-0 min-[1200px]:flex-col min-[1200px]:gap-5">
          <PrimerContacto
            sinResponder={o.tope ? `${TOPE_OBJETIVOS_TABLERO} o más` : String(o.evaluadas)}
            fueraDePlazo={o.incumplidos}
            nota={NOTA_PLAZO}
          />
          <CargaPersonas
            titulo={t.nivel === 'propio' ? 'Mi carga' : 'Carga por persona'}
            // La página de Personal (carga completa) es de Dirección y Coordinación: a los demás no se les ofrece.
            hrefTodo={puede(personal.rol, 'personal.ver') ? '/admin/crm/personal' : undefined}
            filas={t.carga.map((c, i) => ({
              // La barra es para quien lleva casos; el resto solo sale si tiene tareas vencidas.
              llevaCasos: c.carga_titular > 0 || c.casos_apoyo > 0 || c.capacidad_maxima !== null,
              id: c.personal_id,
              nombre: c.nombre,
              // La ficha solo existe para asociados y externos (para otros roles daría 404).
              href: verFicha && (c.rol === 'asociado' || c.rol === 'externo') ? `/admin/crm/reportes/equipo/${c.personal_id}` : undefined,
              casos: c.carga_titular,
              capacidad: c.capacidad_maxima,
              tareasVencidas: c.tareas_vencidas,
              pct: barras[i].pct,
              enLimite: barras[i].enLimite,
            })).filter((f) => f.llevaCasos || f.tareasVencidas > 0)}
          />
        </div>
      </div>
      {/* Con la vista ejecutiva (Dirección y Coordinación), la dona sustituye a esta sección. */}
      {!t.ejecutiva && <CasosPorFase total={fases.total} totalTexto={casosTexto(fases.total)} fases={fases.fases} etiquetaBarra={etiquetaBarraFases(fases)} />}
    </>
  )
}

export default async function TableroPage() {
  const sesion = await getSesionCrm()
  // El armazón (layout) explica por qué no hay acceso; aquí no se muestra nada.
  if (sesion.estado !== 'ok') return null
  const personal = sesion.personal

  const nivel = nivelTablero(personal.rol)
  let basico: Tablero | null = null
  let completo: TableroCompleto | null = null
  let noDisponible = false
  try {
    if (nivel === 'basico') basico = await obtenerTablero(personal)
    else {
      completo = await obtenerTableroCompleto(personal, nivel)
      basico = completo.basico
    }
  } catch (e) {
    if (e instanceof CrmNoDisponibleError) noDisponible = true
    else console.error('[admin/crm] tablero', e instanceof Error ? e.message : 'error')
  }

  const ahora = new Date()
  const porConfirmar = await contarAsignacionesPendientes(personal)

  return (
    <div className="mx-auto w-full max-w-[1160px] space-y-5 px-4 pb-16 pt-5 sm:px-6">
      <CabeceraPagina
        titulo="Tablero"
        subtitulo={basico ? `Hola, ${personal.nombres}.` : undefined}
        accion={puedeCrearSolicitudes(personal.rol) ? <Link href="/admin/crm/solicitudes/nueva" className={BOTON_PRIMARIO}><Plus size={16} aria-hidden="true" />Nueva solicitud</Link> : undefined}
      />

      {porConfirmar > 0 && (
        <Franja tipo="exito">
          Tienes {porConfirmar === 1 ? '1 asignación' : `${porConfirmar} asignaciones`} por confirmar.{' '}
          <Link href="/admin/crm/asignaciones" className="focus-gold underline underline-offset-2">Ir a Mis asignaciones</Link>
        </Franja>
      )}

      {noDisponible && (
        <Franja tipo="info">
          Los datos del CRM aún no están disponibles en este entorno (faltan las migraciones de la base).
        </Franja>
      )}
      {!noDisponible && !basico && (
        <Franja tipo="error">No se pudo cargar el tablero. Inténtalo de nuevo.</Franja>
      )}

      {basico && (
        <Indicadores datos={indicadores(basico, !!completo?.ejecutiva, incluyeTareasAjenas(basico, completo))} />
      )}
      {basico && !completo && <SeccionTareas basico={basico} completo={null} personal={personal} ahora={ahora} />}
      {basico && completo && <Columnas t={completo} basico={basico} personal={personal} ahora={ahora} />}
      {completo?.ejecutiva && (
        <VistaEjecutiva
          activos={completo.ejecutiva.activos}
          tope={TOPE_ACTIVOS_EJECUTIVA}
          casosPorEstado={completo.casos_por_estado}
          cerradosMes={completo.ejecutiva.cerrados_mes}
          descartadosMes={completo.ejecutiva.descartados_mes}
        />
      )}
    </div>
  )
}
