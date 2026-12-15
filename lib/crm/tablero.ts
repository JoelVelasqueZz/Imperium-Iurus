import { supabase } from '@/lib/supabase'
import { esTablaAusente } from '@/lib/crm/errores'
import { categoriaAlcance, CrmNoDisponibleError, recibeJuridicas, veVistaEjecutiva, type Personal } from '@/lib/crm/permisos'
import { alcancesDe, aplicarAlcance, type Alcance } from '@/lib/crm/visibilidad'
import { bandejaTareas, casosCerradosConPendientes, contarVencimientos, excluirCasosCerrados, sinJuridicas } from '@/lib/crm/actividades'
import { feriados } from '@/lib/crm/disponibilidad'
import { evaluarObjetivo } from '@/lib/crm/objetivos'
import { TOPE_ACTIVOS_EJECUTIVA, TOPE_OBJETIVOS_TABLERO } from '@/lib/crm/config'
import { ESTADOS_SOLICITUD } from '@/lib/crm/schemas'
import { ETIQUETA_ESTADO, type Estado } from '@/lib/crm/estados'
import { ESTADOS_ACTIVOS, rangoMesGuayaquil, type AccesoCaso, type CasoActivo } from '@/lib/crm/tablero-vista'

/** Filas que se muestran en «Tareas y plazos» (las demás se cuentan, no se leen). */
const FILAS_TAREAS_TABLERO = 20

export type Pendiente = {
  id: string
  solicitud_id: string | null
  /** Código del caso solo si la persona puede abrirlo (ver `acceso`). */
  codigo: string | null
  acceso: AccesoCaso
  descripcion: string
  vence_at: string
  es_plazo_juridico: boolean
  plazo_verificado: boolean
}

export type Tablero = {
  contadores: {
    /** null = el rol no ve este dato. */
    nuevas: number | null
    por_validar: number | null
    casos_activos: number
    tareas_pendientes: number
    tareas_vencidas: number
    avisos_sin_leer: number
  }
  pendientes: Pendiente[]
}

/** Cuenta solicitudes con el alcance de visibilidad aplicado EN la consulta (no después). */
async function contarSolicitudes(
  alcance: Alcance,
  filtro: { estados?: string[]; porValidar?: boolean; rango?: { columna: 'cerrada_at' | 'estado_at'; desde: string; hasta: string } },
): Promise<number> {
  let q = supabase.from('crm_solicitudes').select('id', { count: 'exact', head: true })
  if (filtro.estados) q = q.in('estado', filtro.estados)
  if (filtro.porValidar) q = q.eq('estado', 'nueva').eq('requiere_validacion', true)
  if (filtro.rango) q = q.gte(filtro.rango.columna, filtro.rango.desde).lt(filtro.rango.columna, filtro.rango.hasta)
  q = aplicarAlcance(q, alcance)

  const { count, error } = await q
  if (error) {
    if (esTablaAusente(error)) throw new CrmNoDisponibleError()
    console.error('[crm/tablero] contar', error.code)
    return 0
  }
  return count ?? 0
}

/**
 * Para cada caso: su código si la persona puede abrirlo (alcance aplicado EN la consulta); si no, si es
 * reservado o simplemente no disponible (p. ej. cerrado para asistencia). Si la consulta falla, ninguno se enlaza.
 */
async function accesoCasos(alcance: Alcance, ids: (string | null)[]): Promise<Map<string, { codigo: string | null; acceso: AccesoCaso }>> {
  const res = new Map<string, { codigo: string | null; acceso: AccesoCaso }>()
  const unicos = [...new Set(ids.filter((x): x is string => !!x))]
  if (unicos.length === 0) return res
  const { data, error } = await aplicarAlcance(supabase.from('crm_solicitudes').select('id,codigo').in('id', unicos), alcance)
  if (error) {
    if (esTablaAusente(error)) throw new CrmNoDisponibleError()
    console.error('[crm/tablero] acceso casos', error.code)
  }
  for (const s of (error ? [] : data ?? []) as { id: string; codigo: string }[]) res.set(s.id, { codigo: s.codigo, acceso: 'enlace' })
  const ocultos = unicos.filter((id) => !res.has(id))
  if (ocultos.length > 0) {
    const { data: r } = await supabase.from('crm_solicitudes').select('id,reserva_reforzada').in('id', ocultos)
    const reservados = new Set(((r ?? []) as { id: string; reserva_reforzada: boolean }[]).filter((x) => x.reserva_reforzada).map((x) => x.id))
    for (const id of ocultos) res.set(id, { codigo: null, acceso: reservados.has(id) ? 'reservado' : 'no_disponible' })
  }
  return res
}

const accesoDe = (m: Map<string, { codigo: string | null; acceso: AccesoCaso }>, id: string | null) =>
  (id ? m.get(id) : undefined) ?? { codigo: null, acceso: (id ? 'no_disponible' : 'sin_caso') as AccesoCaso }

/** Versión básica (Entrega 1): pendientes propios y contadores. */
export async function obtenerTablero(personal: Personal): Promise<Tablero> {
  const ahora = new Date().toISOString()
  const veTodo = categoriaAlcance(personal.rol) !== 'equipo'
  const { solicitudes: alcance } = await alcancesDe(personal)

  // Tareas propias. Asistencia nunca recibe actividades jurídicas. Los totales son reales (conteo exacto).
  const cerradasConPendientes = await casosCerradosConPendientes()
  const propias = (columnas: string, opciones?: { count: 'exact'; head?: boolean }) => {
    let q = supabase
      .from('crm_actividades')
      .select(columnas, opciones)
      .eq('responsable_id', personal.id)
      .eq('tipo', 'tarea')
      .eq('estado_tarea', 'pendiente')
    if (!recibeJuridicas(personal.rol)) q = sinJuridicas(q)
    // Sin las tareas de casos cerrados (no se pueden completar); las tareas sin caso siguen contando.
    return excluirCasosCerrados(q, cerradasConPendientes)
  }
  const [{ data: tareas, error: errTareas, count: totalPropias }, { count: vencidasPropias, error: errVencidas }] = await Promise.all([
    propias('id,solicitud_id,descripcion,vence_at,es_plazo_juridico,plazo_verificado_at', { count: 'exact' })
      .order('vence_at', { ascending: true })
      .limit(50),
    propias('id', { count: 'exact', head: true }).lt('vence_at', ahora),
  ])
  if (errTareas) {
    if (esTablaAusente(errTareas)) throw new CrmNoDisponibleError()
    console.error('[crm/tablero] tareas', errTareas.code)
  }
  if (errVencidas && !esTablaAusente(errVencidas)) console.error('[crm/tablero] tareas vencidas', errVencidas.code)
  const filas = (tareas ?? []) as unknown as {
    id: string
    solicitud_id: string | null
    descripcion: string
    vence_at: string
    es_plazo_juridico: boolean
    plazo_verificado_at: string | null
  }[]

  // R-42: un plazo jurídico verificado va antes que la urgencia comercial.
  const ordenadas = [...filas].sort((a, b) => {
    const va = a.plazo_verificado_at ? 0 : 1
    const vb = b.plazo_verificado_at ? 0 : 1
    return va - vb || a.vence_at.localeCompare(b.vence_at)
  })

  let avisos = 0
  if (personal.user_id) {
    const { count, error } = await supabase
      .from('crm_notificaciones')
      .select('id', { count: 'exact', head: true })
      .eq('destinatario_id', personal.user_id)
      .eq('canal', 'panel')
      .is('leida_at', null)
    if (error && !esTablaAusente(error)) console.error('[crm/tablero] avisos', error.code)
    avisos = count ?? 0
  }

  const mostradas = ordenadas.slice(0, FILAS_TAREAS_TABLERO)
  const [nuevas, porValidar, activos, accesos] = await Promise.all([
    veTodo ? contarSolicitudes(alcance, { estados: ['nueva'] }) : Promise.resolve(null),
    veTodo ? contarSolicitudes(alcance, { porValidar: true }) : Promise.resolve(null),
    contarSolicitudes(alcance, { estados: ['asignada', 'en_curso', 'en_espera'] }),
    accesoCasos(alcance, mostradas.map((t) => t.solicitud_id)),
  ])

  return {
    contadores: {
      nuevas,
      por_validar: porValidar,
      casos_activos: activos,
      tareas_pendientes: totalPropias ?? filas.length,
      tareas_vencidas: errVencidas ? filas.filter((t) => t.vence_at < ahora).length : (vencidasPropias ?? 0),
      avisos_sin_leer: avisos,
    },
    pendientes: mostradas.map((t) => ({
      id: t.id,
      solicitud_id: t.solicitud_id,
      ...accesoDe(accesos, t.solicitud_id),
      descripcion: t.descripcion,
      vence_at: t.vence_at,
      es_plazo_juridico: t.es_plazo_juridico,
      plazo_verificado: t.plazo_verificado_at !== null,
    })),
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// ENTREGA 5 — Tablero completo
//   · Dirección y Coordinación: casos por estado, vencimientos, objetivos de primer contacto incumplidos
//     (R-43) y carga por persona contra su capacidad.
//   · Asociado: lo mismo, solo lo suyo (incluida su propia carga).
//   · Asistencia y externo conservan el tablero básico (obtenerTablero).
// El alcance de visibilidad se aplica EN cada consulta: Coordinación nunca cuenta casos reservados ajenos.
// ═══════════════════════════════════════════════════════════════════════════

export type FilaVencimiento = {
  id: string
  solicitud_id: string | null
  /** Código del caso solo si la persona puede abrirlo (ver `acceso`). */
  codigo: string | null
  acceso: AccesoCaso
  descripcion: string
  responsable: string | null
  /** La tarea es de quien mira el tablero. */
  es_mia: boolean
  vence_at: string | null
  es_plazo_juridico: boolean
  plazo_verificado: boolean
}

export type FilaObjetivo = { id: string; codigo: string; urgencia: string; fecha_recepcion: string; vence_at: string }

export type FilaCarga = {
  personal_id: string
  nombre: string
  rol: string
  capacidad_maxima: number | null
  carga_titular: number
  casos_apoyo: number
  tareas_vencidas: number
  tareas_7_dias: number
}

export type TableroCompleto = {
  nivel: 'completo' | 'propio'
  casos_por_estado: { estado: string; total: number }[]
  /** `total`: tareas pendientes visibles (conteo real); `lista`: las primeras FILAS_TAREAS_TABLERO. */
  vencimientos: { total: number; vencidas: number; proximas_7_dias: number; lista: FilaVencimiento[] }
  objetivos: {
    /** Solicitudes sin primera respuesta evaluadas (máx. TOPE_OBJETIVOS_TABLERO). */
    evaluadas: number
    /** Había más que el tope: el número exacto no se conoce («500 o más»). */
    tope: boolean
    incumplidos: number
    en_curso: number
    lista: FilaObjetivo[]
  }
  carga: FilaCarga[]
  /** Solo Dirección y Coordinación (`veVistaEjecutiva`); null para los demás roles: ni se calcula ni se envía. */
  ejecutiva: VistaEjecutiva | null
  basico: Tablero
}

export type VistaEjecutiva = {
  /** Casos activos (asignada, en curso, en espera) visibles; null si pasan de TOPE_ACTIVOS_EJECUTIVA. */
  activos: CasoActivo[] | null
  cerrados_mes: number
  descartados_mes: number
}

/**
 * Vista ejecutiva. Usa el MISMO alcance que `casosPorEstado`, así el total de activos coincide con la fase
 * Ejecución de la dona. Tres consultas: los casos activos (más una para los nombres de sus áreas) y dos conteos.
 * Mes en Guayaquil: cerrados por `cerrada_at` (la base lo borra al reabrir); descartados por `estado_at`
 * (solo cambia cuando cambia el estado).
 */
async function vistaEjecutiva(alcance: Alcance): Promise<VistaEjecutiva> {
  const mes = rangoMesGuayaquil(new Date())
  const leerActivos = async (): Promise<CasoActivo[] | null> => {
    const { data, error } = await aplicarAlcance(
      supabase
        .from('crm_solicitudes')
        .select('id,codigo,estado,area_principal_id')
        .in('estado', [...ESTADOS_ACTIVOS])
        .order('codigo', { ascending: true })
        .limit(TOPE_ACTIVOS_EJECUTIVA + 1),
      alcance,
    )
    if (error) {
      if (esTablaAusente(error)) throw new CrmNoDisponibleError()
      console.error('[crm/tablero] activos por materia', error.code)
      return []
    }
    const filas = (data ?? []) as { id: string; codigo: string; estado: string; area_principal_id: string | null }[]
    if (filas.length > TOPE_ACTIVOS_EJECUTIVA) return null

    // Nombres de las áreas (también las inactivas: un caso puede seguir en un área desactivada).
    const ids = [...new Set(filas.map((f) => f.area_principal_id).filter((x): x is string => !!x))]
    const nombres = new Map<string, string>()
    if (ids.length > 0) {
      const { data: areas, error: errAreas } = await supabase.from('areas_practica').select('id,nombre').in('id', ids)
      if (errAreas && !esTablaAusente(errAreas)) console.error('[crm/tablero] nombres de áreas', errAreas.code)
      for (const a of (areas ?? []) as { id: string; nombre: string }[]) nombres.set(a.id, a.nombre)
    }
    return filas.map((f) => ({
      id: f.id,
      codigo: f.codigo,
      estado: f.estado,
      estado_etiqueta: ETIQUETA_ESTADO[f.estado as Estado] ?? f.estado,
      area_id: f.area_principal_id,
      area_nombre: f.area_principal_id ? (nombres.get(f.area_principal_id) ?? null) : null,
    }))
  }
  const [activos, cerrados, descartados] = await Promise.all([
    leerActivos(),
    contarSolicitudes(alcance, { estados: ['cerrada'], rango: { columna: 'cerrada_at', ...mes } }),
    contarSolicitudes(alcance, { estados: ['descartada'], rango: { columna: 'estado_at', ...mes } }),
  ])
  return { activos, cerrados_mes: cerrados, descartados_mes: descartados }
}

async function casosPorEstado(alcance: Alcance): Promise<{ estado: string; total: number }[]> {
  const totales = await Promise.all(ESTADOS_SOLICITUD.map((estado) => contarSolicitudes(alcance, { estados: [estado] })))
  return ESTADOS_SOLICITUD.map((estado, i) => ({ estado, total: totales[i] }))
}

async function objetivosIncumplidos(alcance: Alcance): Promise<TableroCompleto['objetivos']> {
  const q = aplicarAlcance(
    supabase
      .from('crm_solicitudes')
      .select('id,codigo,urgencia,fecha_recepcion')
      .is('primera_respuesta_at', null)
      .neq('estado', 'descartada')
      .order('fecha_recepcion', { ascending: true })
      .limit(TOPE_OBJETIVOS_TABLERO + 1),
    alcance,
  )
  const { data, error } = await q
  if (error) {
    if (esTablaAusente(error)) throw new CrmNoDisponibleError()
    console.error('[crm/tablero] objetivos', error.code)
    return { evaluadas: 0, tope: false, incumplidos: 0, en_curso: 0, lista: [] }
  }
  const filas = (data ?? []) as { id: string; codigo: string; urgencia: string; fecha_recepcion: string }[]
  const tope = filas.length > TOPE_OBJETIVOS_TABLERO
  const evaluadas = filas.slice(0, TOPE_OBJETIVOS_TABLERO)

  const fer = await feriados()
  const ahora = Date.now()
  const lista: FilaObjetivo[] = []
  let incumplidos = 0
  let enCurso = 0
  for (const f of evaluadas) {
    const ev = evaluarObjetivo({ recepcion: Date.parse(f.fecha_recepcion), primeraRespuesta: null, urgencia: f.urgencia }, ahora, fer)
    if (!ev) continue
    if (ev.estado === 'incumplido') {
      incumplidos++
      if (lista.length < 10) lista.push({ id: f.id, codigo: f.codigo, urgencia: f.urgencia, fecha_recepcion: f.fecha_recepcion, vence_at: ev.vence.toISOString() })
    } else {
      enCurso++
    }
  }
  return { evaluadas: evaluadas.length, tope, incumplidos, en_curso: enCurso, lista }
}

/**
 * Carga desde crm_v_carga_personal tal cual (como en Personal): es solo un número y debe ser la real
 * para que las propuestas de asignación respeten la capacidad. No se muestran ni enlazan los casos que
 * la componen.
 */
async function cargaPorPersona(personal: Personal, nivel: 'completo' | 'propio'): Promise<FilaCarga[]> {
  let q = supabase
    .from('crm_v_carga_personal')
    .select('personal_id,nombre,rol,capacidad_maxima,carga_titular,casos_apoyo,tareas_vencidas,tareas_7_dias')
    .limit(500)
  if (nivel === 'propio') q = q.eq('personal_id', personal.id)
  const { data, error } = await q
  if (error) {
    if (esTablaAusente(error)) throw new CrmNoDisponibleError()
    console.error('[crm/tablero] carga', error.code)
    return []
  }
  const filas = (data ?? []) as FilaCarga[]
  // Solo quien tiene algo que mostrar: capacidad definida, casos o tareas.
  const utiles = nivel === 'propio'
    ? filas
    : filas.filter((f) => f.capacidad_maxima !== null || f.carga_titular > 0 || f.casos_apoyo > 0 || f.tareas_vencidas > 0 || f.tareas_7_dias > 0)
  const uso = (f: FilaCarga) => (f.capacidad_maxima ? f.carga_titular / f.capacidad_maxima : f.carga_titular > 0 ? 0.001 : 0)
  return utiles.sort((a, b) => uso(b) - uso(a) || b.carga_titular - a.carga_titular || a.nombre.localeCompare(b.nombre))
}

/** Tablero de Dirección y Coordinación (`completo`) o del asociado (`propio`). */
export async function obtenerTableroCompleto(personal: Personal, nivel: 'completo' | 'propio'): Promise<TableroCompleto> {
  const { solicitudes: alcance } = await alcancesDe(personal)

  const [porEstado, venc, bandeja, objetivos, carga, basico, ejecutiva] = await Promise.all([
    casosPorEstado(alcance),
    contarVencimientos(personal, 'todas'),
    bandejaTareas(personal, { modo: 'todas', estado: 'pendiente', limite: FILAS_TAREAS_TABLERO }),
    objetivosIncumplidos(alcance),
    cargaPorPersona(personal, nivel),
    obtenerTablero(personal),
    veVistaEjecutiva(personal.rol) ? vistaEjecutiva(alcance) : Promise.resolve(null),
  ])

  const items = bandeja === 'cursor_invalido' ? [] : bandeja.items
  const accesos = await accesoCasos(alcance, items.map((t) => t.solicitud_id))
  const lista: FilaVencimiento[] = items.map((t) => ({
    id: t.id,
    solicitud_id: t.solicitud_id,
    ...accesoDe(accesos, t.solicitud_id),
    descripcion: t.descripcion,
    responsable: t.responsable,
    es_mia: t.responsable_id === personal.id,
    vence_at: t.vence_at,
    es_plazo_juridico: t.es_plazo_juridico,
    plazo_verificado: t.plazo_verificado_at !== null,
  }))

  return {
    nivel,
    casos_por_estado: porEstado,
    vencimientos: { total: bandeja === 'cursor_invalido' ? lista.length : bandeja.total, vencidas: venc.vencidas, proximas_7_dias: venc.proximas_7_dias, lista },
    objetivos,
    carga,
    ejecutiva,
    basico,
  }
}
