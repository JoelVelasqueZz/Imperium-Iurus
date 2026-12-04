// Reportes del equipo (pestaña Equipo y ficha de una persona). SOLO Dirección: la página comprueba
// `veReporteEquipo` antes de llamar a estas funciones; no hay ruta API que las exponga.
//
// Definiciones:
//   - Asignado en el período: fila de TITULAR con `aprobado_at` en el período y estado pendiente_confirmacion,
//     activo o finalizado. Un caso reasignado cuenta para cada titular en el período en que se le asignó.
//   - Cerrado en el período: `cerrada_at` en el período; cuenta para su ÚLTIMO titular (titulares.ts).
//   - Carga actual: casos activos como titular (mismo criterio que crm_carga_titular, la cifra de R-26)
//     contra `crm_personal.capacidad_maxima` (null = sin límite).
//   - Citas atendidas: atendidas / concluidas (atendidas + no asistió), por abogado de la cita.
// Todas las lecturas se agrupan por persona en memoria: ninguna consulta dentro de un bucle por persona.
import { supabase } from '@/lib/supabase'
import { esTablaAusente } from '@/lib/crm/errores'
import { CrmNoDisponibleError, type Personal } from '@/lib/crm/permisos'
import { aplicarAlcance, aplicarAlcanceEmbebido } from '@/lib/crm/visibilidad'
import { titularesDe } from '@/lib/crm/titulares'
import { contextoReporte, leerConTope, rangoIso, type ContextoReporte, type FiltrosReporte } from '@/lib/crm/reportes'
import { ETIQUETA_ESTADO, type Estado } from '@/lib/crm/estados'
import { mesesVentana, mesGuayaquil, porcentaje } from '@/lib/crm/reportes-vista'
import { ESTADOS_ACTIVOS } from '@/lib/crm/tablero-vista'

const ROLES_EQUIPO = ['asociado', 'externo'] as const
const ESTADOS_ASIGNADO = ['pendiente_confirmacion', 'activo', 'finalizado']
const ESTADOS_TITULAR_ACTIVO = ['pendiente_confirmacion', 'activo']
const LOTE_IDS = 80

function lanzar(bloque: string, error: { code?: string }): never {
  if (esTablaAusente(error) || error.code === '42703') throw new CrmNoDisponibleError()
  console.error('[crm/reportes-equipo]', bloque, error.code)
  throw new Error('CRM_ERROR')
}

/** Nombres de las áreas (también las inactivas: un caso puede seguir en un área desactivada). */
async function nombresAreas(ids: (string | null)[]): Promise<Map<string, string>> {
  const unicos = [...new Set(ids.filter((x): x is string => !!x))]
  const res = new Map<string, string>()
  if (unicos.length === 0) return res
  const { data, error } = await supabase.from('areas_practica').select('id,nombre').in('id', unicos)
  if (error && !esTablaAusente(error)) console.error('[crm/reportes-equipo] áreas', error.code)
  for (const a of (data ?? []) as { id: string; nombre: string }[]) res.set(a.id, a.nombre)
  return res
}

const nombreArea = (m: Map<string, string>, id: string | null) => (id ? (m.get(id) ?? 'Área sin nombre') : 'Sin área')

/** La materia con más casos (empate: por nombre). */
function materiaPrincipal(areas: (string | null)[], nombres: Map<string, string>): string | null {
  if (areas.length === 0) return null
  const conteo = new Map<string, number>()
  for (const a of areas) {
    const n = nombreArea(nombres, a)
    conteo.set(n, (conteo.get(n) ?? 0) + 1)
  }
  return [...conteo.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0], 'es'))[0][0]
}

// ─── Lecturas comunes ───────────────────────────────────────────────────────

type FilaAsignado = { personal_id: string; solicitud_id: string; aprobado_at: string }

/** Filas de titular aprobadas en [desdeIso, hastaIso) de las personas dadas, con área y canal del caso. */
async function leerAsignados(c: ContextoReporte, personas: string[], desdeIso: string, hastaIso: string, conFiltros: boolean): Promise<FilaAsignado[]> {
  if (personas.length === 0) return []
  return leerConTope<FilaAsignado>(
    'casos asignados', 'crm_solicitud_equipo', 'personal_id,solicitud_id,aprobado_at,crm_solicitudes!inner(id)',
    (q) => {
      let x = aplicarAlcanceEmbebido(q.eq('rol', 'titular').in('estado', ESTADOS_ASIGNADO).in('personal_id', personas)
        .gte('aprobado_at', desdeIso).lt('aprobado_at', hastaIso), c.al.solicitudes)
      if (conFiltros && c.f.area) x = x.eq('crm_solicitudes.area_principal_id', c.f.area)
      if (conFiltros && c.f.canal) x = x.eq('crm_solicitudes.canal_origen', c.f.canal)
      return x
    },
    ['aprobado_at', 'id'],
  )
}

/** Casos cerrados en [desdeIso, hastaIso) con su último titular (solo los de las personas dadas). */
async function leerCerrados(c: ContextoReporte, personas: Set<string>, desdeIso: string, hastaIso: string, conFiltros: boolean) {
  const filas = await leerConTope<{ id: string; cerrada_at: string }>(
    'casos cerrados', 'crm_solicitudes', 'id,cerrada_at',
    (q) => {
      let x = aplicarAlcance(q, c.al.solicitudes).gte('cerrada_at', desdeIso).lt('cerrada_at', hastaIso)
      if (conFiltros && c.f.area) x = x.eq('area_principal_id', c.f.area)
      if (conFiltros && c.f.canal) x = x.eq('canal_origen', c.f.canal)
      return x
    },
    ['cerrada_at', 'id'],
  )
  const titulares = await titularesDe(filas.map((f) => f.id))
  return filas
    .map((f) => ({ ...f, titular: titulares.get(f.id) ?? null }))
    .filter((f): f is { id: string; cerrada_at: string; titular: string } => !!f.titular && personas.has(f.titular))
}

/** Citas concluidas (atendidas o no asistió) del período, de las personas dadas. */
async function leerCitasConcluidas(c: ContextoReporte, personas: string[], conFiltros: boolean) {
  if (personas.length === 0) return []
  const porCaso = conFiltros && (!!c.f.area || !!c.f.canal)
  return leerConTope<{ id: string; abogado_id: string; estado: string }>(
    'citas', 'citas', porCaso ? 'id,abogado_id,estado,crm_solicitudes!inner(id)' : 'id,abogado_id,estado',
    (q) => {
      let x = q.in('abogado_id', personas).in('estado', ['atendida', 'no_asistio']).gte('fecha', c.f.desde).lte('fecha', c.f.hasta)
      if (porCaso && c.f.area) x = x.eq('crm_solicitudes.area_principal_id', c.f.area)
      if (porCaso && c.f.canal) x = x.eq('crm_solicitudes.canal_origen', c.f.canal)
      return x
    },
    ['fecha', 'id'],
  )
}

type FilaActivo = {
  personal_id: string
  solicitud_id: string
  crm_solicitudes: { id: string; codigo: string; estado: string; area_principal_id: string | null; asignada_at: string | null }
}

/** Casos activos hoy como titular (mismo criterio que crm_carga_titular). Sin filtros de período ni área. */
async function leerActivos(c: ContextoReporte, personas: string[]): Promise<FilaActivo[]> {
  if (personas.length === 0) return []
  return leerConTope<FilaActivo>(
    'casos activos', 'crm_solicitud_equipo',
    'personal_id,solicitud_id,crm_solicitudes!inner(id,codigo,estado,area_principal_id,asignada_at)',
    (q) => aplicarAlcanceEmbebido(q.eq('rol', 'titular').in('estado', ESTADOS_TITULAR_ACTIVO).in('personal_id', personas)
      .in('crm_solicitudes.estado', [...ESTADOS_ACTIVOS]), c.al.solicitudes),
    ['id'],
  )
}

// ─── Pestaña Equipo ─────────────────────────────────────────────────────────

export type FilaEquipo = {
  id: string
  nombre: string
  nombres: string
  apellidos: string
  rol: string
  asignados: number
  cerrados: number
  activos: number
  capacidad: number | null
  citasAtendidas: number
  citasConcluidas: number
  tareasVencidas: number
  materia: string | null
}

export type DatosEquipo = { filas: FilaEquipo[] }

/** Asociados y externos ACTIVOS. Período, área y canal se aplican a asignados, cerrados y citas. */
export async function datosEquipo(personal: Personal, f: FiltrosReporte): Promise<DatosEquipo> {
  const c = await contextoReporte(personal, f)
  const { data, error } = await supabase
    .from('crm_personal')
    .select('id,nombres,apellidos,rol,capacidad_maxima')
    .eq('activo', true)
    .in('rol', [...ROLES_EQUIPO])
    .limit(500)
  if (error) lanzar('personas', error)
  const personas = (data ?? []) as { id: string; nombres: string; apellidos: string; rol: string; capacidad_maxima: number | null }[]
  const ids = personas.map((p) => p.id)

  const [asignados, cerrados, citas, activos, vencidas] = await Promise.all([
    leerAsignados(c, ids, c.desdeIso, c.hastaIso, true),
    leerCerrados(c, new Set(ids), c.desdeIso, c.hastaIso, true),
    leerCitasConcluidas(c, ids, true),
    leerActivos(c, ids),
    ids.length === 0
      ? Promise.resolve([] as { personal_id: string; tareas_vencidas: number }[])
      : supabase.from('crm_v_carga_personal').select('personal_id,tareas_vencidas').in('personal_id', ids).then((r) => {
        if (r.error) lanzar('carga', r.error)
        return (r.data ?? []) as { personal_id: string; tareas_vencidas: number }[]
      }),
  ])
  const nombres = await nombresAreas(activos.map((a) => a.crm_solicitudes.area_principal_id))

  const contar = <T>(lista: T[], clave: (t: T) => string) => {
    const m = new Map<string, number>()
    for (const x of lista) m.set(clave(x), (m.get(clave(x)) ?? 0) + 1)
    return m
  }
  // Un caso asignado dos veces a la misma persona en el período cuenta una vez.
  const asignadosPorPersona = contar([...new Map(asignados.map((a) => [`${a.personal_id}:${a.solicitud_id}`, a])).values()], (a) => a.personal_id)
  const cerradosPorPersona = contar(cerrados, (x) => x.titular)
  const activosPorPersona = new Map<string, (string | null)[]>()
  for (const a of activos) activosPorPersona.set(a.personal_id, [...(activosPorPersona.get(a.personal_id) ?? []), a.crm_solicitudes.area_principal_id])
  const vencidasPorPersona = new Map(vencidas.map((v) => [v.personal_id, v.tareas_vencidas]))

  return {
    filas: personas.map((p) => {
      const areas = activosPorPersona.get(p.id) ?? []
      const suyas = citas.filter((x) => x.abogado_id === p.id)
      return {
        id: p.id,
        nombre: `${p.nombres} ${p.apellidos}`.trim(),
        nombres: p.nombres,
        apellidos: p.apellidos,
        rol: p.rol,
        asignados: asignadosPorPersona.get(p.id) ?? 0,
        cerrados: cerradosPorPersona.get(p.id) ?? 0,
        activos: areas.length,
        capacidad: p.capacidad_maxima,
        citasAtendidas: suyas.filter((x) => x.estado === 'atendida').length,
        citasConcluidas: suyas.length,
        tareasVencidas: vencidasPorPersona.get(p.id) ?? 0,
        materia: materiaPrincipal(areas, nombres),
      }
    }),
  }
}

// ─── Ficha de una persona ───────────────────────────────────────────────────

export type CasoActivoPersona = {
  id: string
  codigo: string
  materia: string
  estado: string
  asignada_at: string | null
  proximo_plazo: string | null
}

export type DatosPersona = {
  persona: { id: string; nombre: string; nombres: string; apellidos: string; rol: string; activo: boolean; capacidad: number | null; areas: string[] }
  asignados: number
  cerrados: number
  activos: number
  citasAtendidas: number
  citasConcluidas: number
  /** Tareas con vencimiento en el período (ya pasado) completadas a tiempo, en %; null si no hay. */
  tareasATiempo: number | null
  meses: { clave: string; corto: string; largo: string; asignados: number; cerrados: number }[]
  materias: { nombre: string; total: number }[]
  /** Todos los casos activos (la pantalla muestra 10; el PDF, todos). */
  casos: CasoActivoPersona[]
  totalCasos: number
}

/**
 * Ficha de una persona (solo el período; sin área ni canal). null si el id no es un asociado o externo, o si
 * está inactiva y no tiene datos en el período (la página responde 404).
 */
export async function datosPersona(personal: Personal, personalId: string, f: FiltrosReporte): Promise<DatosPersona | null> {
  const { data: p, error } = await supabase
    .from('crm_personal')
    .select('id,nombres,apellidos,rol,activo,capacidad_maxima')
    .eq('id', personalId)
    .maybeSingle()
  if (error) lanzar('persona', error)
  const persona = p as { id: string; nombres: string; apellidos: string; rol: string; activo: boolean; capacidad_maxima: number | null } | null
  if (!persona || !(ROLES_EQUIPO as readonly string[]).includes(persona.rol)) return null

  const c = await contextoReporte(personal, f)
  const ventana = mesesVentana(f.hasta)
  const inicioVentana = rangoIso({ desde: [ventana[0].desde, f.desde].sort()[0], hasta: f.hasta }).desdeIso
  const ids = [persona.id]
  const limiteVence = c.ahora.toISOString() < c.hastaIso ? c.ahora.toISOString() : c.hastaIso

  const [asignados, cerrados, citas, activos, areasRef, tareas] = await Promise.all([
    leerAsignados(c, ids, inicioVentana, c.hastaIso, false),
    leerCerrados(c, new Set(ids), inicioVentana, c.hastaIso, false),
    leerCitasConcluidas(c, ids, false),
    leerActivos(c, ids),
    supabase.from('crm_personal_areas').select('area_id').eq('personal_id', persona.id).then((r) => {
      if (r.error && !esTablaAusente(r.error)) console.error('[crm/reportes-equipo] áreas de la persona', r.error.code)
      return ((r.data ?? []) as { area_id: string }[]).map((x) => x.area_id)
    }),
    leerConTope<{ id: string; estado_tarea: string; vence_at: string; completada_at: string | null }>(
      'tareas de la persona', 'crm_actividades', 'id,estado_tarea,vence_at,completada_at',
      (q) => q.eq('tipo', 'tarea').eq('responsable_id', persona.id).neq('estado_tarea', 'cancelada')
        .gte('vence_at', c.desdeIso).lt('vence_at', limiteVence),
      ['vence_at', 'id'],
    ),
  ])

  const enPeriodo = (iso: string) => { const t = Date.parse(iso); return t >= Date.parse(c.desdeIso) && t < Date.parse(c.hastaIso) }
  const asignadosPeriodo = new Set(asignados.filter((a) => enPeriodo(a.aprobado_at)).map((a) => a.solicitud_id)).size
  const cerradosPeriodo = cerrados.filter((x) => enPeriodo(x.cerrada_at)).length
  const atendidas = citas.filter((x) => x.estado === 'atendida').length
  const aTiempo = tareas.filter((t) => t.estado_tarea === 'hecha' && t.completada_at !== null && t.completada_at <= t.vence_at).length

  if (!persona.activo && asignadosPeriodo + cerradosPeriodo + citas.length + tareas.length + activos.length === 0) return null

  const nombres = await nombresAreas([...activos.map((a) => a.crm_solicitudes.area_principal_id), ...areasRef])

  // Próximo plazo: la tarea pendiente que vence antes en cada caso activo (por lotes de ids).
  const casosIds = activos.map((a) => a.solicitud_id)
  const plazos = new Map<string, string>()
  for (let i = 0; i < casosIds.length; i += LOTE_IDS * 4) {
    const grupo = casosIds.slice(i, i + LOTE_IDS * 4)
    const lotes: string[][] = []
    for (let j = 0; j < grupo.length; j += LOTE_IDS) lotes.push(grupo.slice(j, j + LOTE_IDS))
    const respuestas = await Promise.all(lotes.map((lote) =>
      supabase.from('crm_actividades').select('solicitud_id,vence_at').eq('tipo', 'tarea').eq('estado_tarea', 'pendiente')
        .not('vence_at', 'is', null).in('solicitud_id', lote).order('vence_at', { ascending: true }).limit(2000)))
    for (const r of respuestas) {
      if (r.error) lanzar('próximos plazos', r.error)
      for (const x of (r.data ?? []) as { solicitud_id: string; vence_at: string }[]) {
        const previo = plazos.get(x.solicitud_id)
        if (!previo || Date.parse(x.vence_at) < Date.parse(previo)) plazos.set(x.solicitud_id, x.vence_at)
      }
    }
  }

  const porMateria = new Map<string, number>()
  for (const a of activos) {
    const n = nombreArea(nombres, a.crm_solicitudes.area_principal_id)
    porMateria.set(n, (porMateria.get(n) ?? 0) + 1)
  }

  const casos: CasoActivoPersona[] = activos
    .map((a) => ({
      id: a.crm_solicitudes.id,
      codigo: a.crm_solicitudes.codigo,
      materia: nombreArea(nombres, a.crm_solicitudes.area_principal_id),
      estado: ETIQUETA_ESTADO[a.crm_solicitudes.estado as Estado] ?? a.crm_solicitudes.estado,
      asignada_at: a.crm_solicitudes.asignada_at,
      proximo_plazo: plazos.get(a.solicitud_id) ?? null,
    }))
    // Primero lo que vence antes; sin plazo, al final (por código).
    .sort((x, y) => (x.proximo_plazo ? Date.parse(x.proximo_plazo) : Infinity) - (y.proximo_plazo ? Date.parse(y.proximo_plazo) : Infinity)
      || x.codigo.localeCompare(y.codigo, 'es', { numeric: true }))

  return {
    persona: {
      id: persona.id,
      nombre: `${persona.nombres} ${persona.apellidos}`.trim(),
      nombres: persona.nombres,
      apellidos: persona.apellidos,
      rol: persona.rol,
      activo: persona.activo,
      capacidad: persona.capacidad_maxima,
      areas: areasRef.map((id) => nombreArea(nombres, id)).sort((a, b) => a.localeCompare(b, 'es')),
    },
    asignados: asignadosPeriodo,
    cerrados: cerradosPeriodo,
    activos: activos.length,
    citasAtendidas: atendidas,
    citasConcluidas: citas.length,
    tareasATiempo: porcentaje(aTiempo, tareas.length),
    meses: ventana.map((m) => ({
      clave: m.clave, corto: m.corto, largo: m.largo,
      asignados: new Set(asignados.filter((a) => mesGuayaquil(a.aprobado_at) === m.clave).map((a) => a.solicitud_id)).size,
      cerrados: cerrados.filter((x) => mesGuayaquil(x.cerrada_at) === m.clave).length,
    })),
    materias: [...porMateria.entries()].map(([nombre, total]) => ({ nombre, total }))
      .sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre, 'es')),
    casos,
    totalCasos: casos.length,
  }
}
