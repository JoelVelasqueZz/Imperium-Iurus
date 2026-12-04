// Presentación del tablero del CRM: funciones PURAS (sin base de datos ni React), para agrupar los casos
// por fase, unir las listas de tareas y escribir los vencimientos. Toda fecha se calcula en America/Guayaquil.
// Sin imports en tiempo de ejecución: se prueban fuera del proyecto con Node.

const ZONA = 'America/Guayaquil'

// ─── Casos por fase ─────────────────────────────────────────────────────────

export type ClaveFase = 'captacion' | 'negociacion' | 'ejecucion' | 'terminados'

/** Nombre de cada estado en plural, para las filas de la fase y la línea de estados en cero. */
const PLURAL_ESTADO: Record<string, string> = {
  nueva: 'Nuevas',
  en_calificacion: 'En calificación',
  pendiente_informacion: 'Pendientes de información',
  consulta_agendada: 'Consultas agendadas',
  propuesta_enviada: 'Propuestas enviadas',
  pendiente_aceptacion: 'Pendientes de aceptación',
  aceptada_pendiente_asignacion: 'Aceptadas por asignar',
  asignada: 'Asignadas',
  en_curso: 'En curso',
  en_espera: 'En espera',
  cerrada: 'Cerradas',
  descartada: 'Descartadas',
}

export const FASES: { clave: ClaveFase; nombre: string; estados: string[] }[] = [
  { clave: 'captacion', nombre: 'Captación', estados: ['nueva', 'en_calificacion', 'pendiente_informacion', 'consulta_agendada'] },
  { clave: 'negociacion', nombre: 'Negociación', estados: ['propuesta_enviada', 'pendiente_aceptacion', 'aceptada_pendiente_asignacion'] },
  { clave: 'ejecucion', nombre: 'Ejecución', estados: ['asignada', 'en_curso', 'en_espera'] },
  { clave: 'terminados', nombre: 'Terminados', estados: ['cerrada', 'descartada'] },
]

export type EstadoEnFase = { estado: string; nombre: string; total: number }
export type ResumenFase = {
  clave: ClaveFase
  nombre: string
  total: number
  /** Estados con al menos un caso, en el orden del flujo. */
  conCasos: EstadoEnFase[]
  /** Estados en cero resumidos en una línea («Asignadas y en espera: 0»); null si no hay. */
  enCero: string | null
}

/** «A», «A y b», «A, b y c»: el primero con mayúscula inicial, el resto en minúscula. */
export function unirNombres(nombres: string[]): string {
  const n = nombres.map((x, i) => (i === 0 ? x : x.charAt(0).toLowerCase() + x.slice(1)))
  if (n.length <= 1) return n.join('')
  return `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}`
}

/** Agrupa los totales por estado (los que ya ve el rol) en las cuatro fases. Estados desconocidos se ignoran. */
export function casosPorFase(casos: { estado: string; total: number }[]): { total: number; fases: ResumenFase[] } {
  const totales = new Map(casos.map((c) => [c.estado, Math.max(0, c.total)]))
  const fases = FASES.map((f) => {
    const filas = f.estados.map((e) => ({ estado: e, nombre: PLURAL_ESTADO[e] ?? e, total: totales.get(e) ?? 0 }))
    const cero = filas.filter((x) => x.total === 0)
    return {
      clave: f.clave,
      nombre: f.nombre,
      total: filas.reduce((s, x) => s + x.total, 0),
      conCasos: filas.filter((x) => x.total > 0),
      enCero: cero.length > 0 ? `${unirNombres(cero.map((x) => x.nombre))}: 0` : null,
    }
  })
  return { total: fases.reduce((s, f) => s + f.total, 0), fases }
}

/** Texto accesible de la barra de fases: «6 casos: Captación 2, Negociación 1, Ejecución 3, Terminados 0». */
export function etiquetaBarraFases(r: { total: number; fases: ResumenFase[] }): string {
  return `${casosTexto(r.total)}: ${r.fases.map((f) => `${f.nombre} ${f.total}`).join(', ')}`
}

export const casosTexto = (n: number) => `${n} ${n === 1 ? 'caso' : 'casos'}`

// ─── Tareas y plazos ────────────────────────────────────────────────────────

export type AccesoCaso = 'enlace' | 'reservado' | 'no_disponible' | 'sin_caso'

export type TareaEntrada = {
  id: string
  descripcion: string
  vence_at: string | null
  solicitud_id: string | null
  /** Solo si el caso se puede abrir. */
  codigo: string | null
  acceso: AccesoCaso
  responsable: string | null
  es_mia: boolean
  es_plazo_juridico: boolean
  plazo_verificado: boolean
}

export type TonoVencimiento = 'vencida' | 'hoy' | 'futura' | 'sin_fecha'

export type TareaFila = TareaEntrada & {
  vencida: boolean
  estadoTexto: string
  tono: TonoVencimiento
  fechaTexto: string
}

/**
 * Une varias listas de tareas sin repetir (por id) y las ordena como la bandeja (R-42): primero los plazos
 * jurídicos verificados, luego el resto; cada grupo por vencimiento ascendente (sin fecha al final).
 */
export function unirTareas<T extends { id: string; vence_at: string | null; plazo_verificado: boolean }>(...listas: T[][]): T[] {
  const vistas = new Set<string>()
  const todas: T[] = []
  for (const lista of listas) {
    for (const t of lista) {
      if (vistas.has(t.id)) continue
      vistas.add(t.id)
      todas.push(t)
    }
  }
  const clave = (v: string | null) => (v ? Date.parse(v) : Number.POSITIVE_INFINITY)
  return todas
    .map((t, i) => ({ t, i }))
    .sort((a, b) =>
      (a.t.plazo_verificado ? 0 : 1) - (b.t.plazo_verificado ? 0 : 1)
      || clave(a.t.vence_at) - clave(b.t.vence_at)
      || a.i - b.i)
    .map((x) => x.t)
}

const fechaClave = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' })

/** Fecha de calendario (YYYY-MM-DD) de un instante en Guayaquil. */
export function diaGuayaquil(d: Date): string {
  const p = fechaClave.formatToParts(d)
  const get = (t: string) => p.find((x) => x.type === t)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}

/** Días de calendario entre dos fechas YYYY-MM-DD (b − a). */
function diasEntre(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000)
}

/**
 * Estado en palabras: «Vencida hace N días» (o «Vencida hoy» si venció hoy), «Vence hoy», «Vence mañana»,
 * «Vence en N días». Vencida = el instante ya pasó (igual que los conteos del servidor); los días se cuentan
 * por fecha de calendario en Guayaquil.
 */
export function estadoVencimiento(venceIso: string | null, ahora: Date): { vencida: boolean; texto: string; tono: TonoVencimiento } {
  const vence = venceIso ? new Date(venceIso) : null
  if (!vence || Number.isNaN(vence.getTime())) return { vencida: false, texto: 'Sin fecha', tono: 'sin_fecha' }
  const dias = diasEntre(diaGuayaquil(ahora), diaGuayaquil(vence))
  if (vence.getTime() < ahora.getTime()) {
    const hace = Math.max(0, -dias)
    return { vencida: true, tono: 'vencida', texto: hace === 0 ? 'Vencida hoy' : `Vencida hace ${hace} ${hace === 1 ? 'día' : 'días'}` }
  }
  if (dias <= 0) return { vencida: false, tono: 'hoy', texto: 'Vence hoy' }
  if (dias === 1) return { vencida: false, tono: 'futura', texto: 'Vence mañana' }
  return { vencida: false, tono: 'futura', texto: `Vence en ${dias} días` }
}

const partesFecha = new Intl.DateTimeFormat('es-EC', {
  timeZone: ZONA, year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true,
})

/** «27 nov, 2:42 a. m.»; con el año si no es el actual («27 nov 2027, 2:42 a. m.»). Sin punto medio. */
export function fechaCorta(iso: string, ahora: Date): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const p = partesFecha.formatToParts(d)
  const get = (t: string) => p.find((x) => x.type === t)?.value ?? ''
  const mes = get('month').replace('.', '')
  const periodo = get('dayPeriod').replace(/\s+/g, ' ').trim()
  const anio = diaGuayaquil(d).slice(0, 4) !== diaGuayaquil(ahora).slice(0, 4) ? ` ${get('year')}` : ''
  return `${get('day')} ${mes}${anio}, ${get('hour')}:${get('minute')}${periodo ? ` ${periodo}` : ''}`
}

/** Filas listas para mostrar (estado y fecha calculados una sola vez, en el servidor). */
export function filasTareas(tareas: TareaEntrada[], ahora: Date): TareaFila[] {
  return tareas.map((t) => {
    const e = estadoVencimiento(t.vence_at, ahora)
    return { ...t, vencida: e.vencida, estadoTexto: e.texto, tono: e.tono, fechaTexto: t.vence_at ? fechaCorta(t.vence_at, ahora) : '' }
  })
}

// ─── Cabecera ───────────────────────────────────────────────────────────────

/** Frase de la cabecera en tres partes; `resaltado` (el número) va en rojo. Sigue el saludo «Hola, {nombre}.». */
export type MensajeCabecera = { antes: string; resaltado: string | null; despues: string }

/**
 * Coherente con «Tareas y plazos»: primero las vencidas propias; si no hay, las vencidas de otras personas
 * en los casos visibles (`visibles` − `propias`, totales reales del servidor). `visibles` = null: el tablero
 * solo tiene tareas propias (asistencia).
 */
export function mensajeCabecera(d: { propias: number; visibles: number | null; enTusCasos: boolean }): MensajeCabecera {
  if (d.propias > 0) {
    return { antes: 'Hoy tienes ', resaltado: `${d.propias} ${d.propias === 1 ? 'tarea vencida' : 'tareas vencidas'}`, despues: '.' }
  }
  const otras = d.visibles === null ? 0 : Math.max(0, d.visibles - d.propias)
  if (otras > 0) {
    return {
      antes: `No tienes tareas vencidas. ${d.enTusCasos ? 'En tus casos' : 'En los casos'} hay `,
      resaltado: `${otras} ${otras === 1 ? 'vencida' : 'vencidas'}`,
      despues: ' de otras personas.',
    }
  }
  return { antes: 'Todo está al día.', resaltado: null, despues: '' }
}

// ─── Carga por persona ──────────────────────────────────────────────────────

/**
 * Ancho de la barra (0–100) y si está en su límite. Con capacidad: casos/capacidad. Sin capacidad:
 * relativo a quien más casos tiene en la lista.
 */
export function barrasCarga(filas: { carga_titular: number; capacidad_maxima: number | null }[]): { pct: number; enLimite: boolean }[] {
  const maximo = Math.max(0, ...filas.map((f) => f.carga_titular))
  return filas.map((f) => {
    if (f.capacidad_maxima !== null && f.capacidad_maxima > 0) {
      return { pct: Math.min(100, Math.round((f.carga_titular / f.capacidad_maxima) * 100)), enLimite: f.carga_titular >= f.capacidad_maxima }
    }
    if (f.capacidad_maxima === 0) return { pct: f.carga_titular > 0 ? 100 : 0, enLimite: true }
    return { pct: maximo > 0 ? Math.round((f.carga_titular / maximo) * 100) : 0, enLimite: false }
  })
}

// ─── Vista ejecutiva (Dirección y Coordinación) ─────────────────────────────

/** Estados que cuentan como caso activo (los de la fase Ejecución). */
export const ESTADOS_ACTIVOS = ['asignada', 'en_curso', 'en_espera'] as const

export const CLAVE_SIN_AREA = 'sin_area'
export const NOMBRE_SIN_AREA = 'Sin área'
const MAX_PRINCIPALES = 5

export type CasoActivo = {
  id: string
  codigo: string
  estado: string
  estado_etiqueta: string
  area_id: string | null
  /** null si el área no tiene nombre en el catálogo. */
  area_nombre: string | null
}

export type MateriaVista = {
  clave: string
  nombre: string
  total: number
  /** Porcentaje sobre el total de activos, redondeado. */
  pct: number
  /** Ancho de su barra (0–100), relativo a la mayor de su lista. */
  barra: number
  casos: { id: string; codigo: string; estado_etiqueta: string }[]
}

export type ResumenMaterias = {
  total: number
  /** Grupos con al menos un caso, «Sin área» incluida (así la suma da el total). */
  numMaterias: number
  principales: MateriaVista[]
  otras: MateriaVista[]
  totalPrincipales: number
  totalOtras: number
}

const porNombre = (a: string, b: string) => a.localeCompare(b, 'es')

/**
 * Agrupa los casos activos por materia (área principal). Las 5 con más casos (empate: por nombre) son las
 * principales; «Sin área» nunca entra entre ellas y va siempre al final de «Otras materias».
 */
export function materiasActivas(casos: CasoActivo[]): ResumenMaterias {
  const grupos = new Map<string, { nombre: string; casos: CasoActivo[] }>()
  for (const c of casos) {
    const clave = c.area_id ?? CLAVE_SIN_AREA
    const nombre = c.area_id ? (c.area_nombre ?? 'Área sin nombre') : NOMBRE_SIN_AREA
    const g = grupos.get(clave) ?? { nombre, casos: [] }
    g.casos.push(c)
    grupos.set(clave, g)
  }
  const total = casos.length
  const ordenar = (lista: [string, { nombre: string; casos: CasoActivo[] }][]) =>
    lista.sort(([, a], [, b]) => b.casos.length - a.casos.length || porNombre(a.nombre, b.nombre))

  const conArea = ordenar([...grupos.entries()].filter(([k]) => k !== CLAVE_SIN_AREA))
  const sinArea = grupos.get(CLAVE_SIN_AREA)
  const principalesCrudas = conArea.slice(0, MAX_PRINCIPALES)
  const otrasCrudas = [...conArea.slice(MAX_PRINCIPALES), ...(sinArea ? [[CLAVE_SIN_AREA, sinArea] as [string, typeof sinArea]] : [])]

  const vista = (lista: [string, { nombre: string; casos: CasoActivo[] }][]): MateriaVista[] => {
    const mayor = Math.max(0, ...lista.map(([, g]) => g.casos.length))
    return lista.map(([clave, g]) => ({
      clave,
      nombre: g.nombre,
      total: g.casos.length,
      pct: total > 0 ? Math.round((g.casos.length / total) * 100) : 0,
      barra: mayor > 0 ? Math.round((g.casos.length / mayor) * 100) : 0,
      casos: [...g.casos]
        .sort((a, b) => a.codigo.localeCompare(b.codigo, 'es', { numeric: true }))
        .map((c) => ({ id: c.id, codigo: c.codigo, estado_etiqueta: c.estado_etiqueta })),
    }))
  }
  const principales = vista(principalesCrudas)
  const otras = vista(otrasCrudas)
  const suma = (l: MateriaVista[]) => l.reduce((s, m) => s + m.total, 0)
  return { total, numMaterias: grupos.size, principales, otras, totalPrincipales: suma(principales), totalOtras: suma(otras) }
}

export const materiasTexto = (n: number) => `${n} ${n === 1 ? 'materia' : 'materias'}`

// ─── Dona de casos abiertos por fase ────────────────────────────────────────

export type ClaveFaseAbierta = 'ejecucion' | 'captacion' | 'negociacion'
export const FASES_ABIERTAS: ClaveFaseAbierta[] = ['ejecucion', 'captacion', 'negociacion']

export type SegmentoDona = { clave: ClaveFaseAbierta; total: number; largo: number; desplazamiento: number }

/** Totales de las tres fases abiertas, a partir de los casos por estado que ya ve el rol. */
export function fasesAbiertas(casos: { estado: string; total: number }[]): { total: number; fases: { clave: ClaveFaseAbierta; nombre: string; total: number }[] } {
  const r = casosPorFase(casos)
  const fases = FASES_ABIERTAS.map((clave) => {
    const f = r.fases.find((x) => x.clave === clave)
    return { clave, nombre: f?.nombre ?? clave, total: f?.total ?? 0 }
  })
  return { total: fases.reduce((s, f) => s + f.total, 0), fases }
}

/**
 * Segmentos de la dona como trazos de un círculo (`stroke-dasharray` = largo, `stroke-dashoffset` =
 * −desplazamiento), con `separacion` unidades libres entre segmentos. Con un solo segmento, el círculo entero.
 */
export function segmentosDona(fases: { clave: ClaveFaseAbierta; total: number }[], circunferencia: number, separacion: number): SegmentoDona[] {
  const conCasos = fases.filter((f) => f.total > 0)
  const total = conCasos.reduce((s, f) => s + f.total, 0)
  if (total === 0) return []
  if (conCasos.length === 1) return [{ clave: conCasos[0].clave, total: conCasos[0].total, largo: circunferencia, desplazamiento: 0 }]
  let acumulado = 0
  return conCasos.map((f) => {
    const porcion = (f.total / total) * circunferencia
    const s = { clave: f.clave, total: f.total, largo: Math.max(1, porcion - separacion), desplazamiento: acumulado + separacion / 2 }
    acumulado += porcion
    return s
  })
}

/** «Casos abiertos: Ejecución 5, Captación 3, Negociación 2». */
export function etiquetaDona(fases: { nombre: string; total: number }[]): string {
  return `Casos abiertos: ${fases.map((f) => `${f.nombre} ${f.total}`).join(', ')}`
}

// ─── Mes en curso ───────────────────────────────────────────────────────────

/** Inicio (incluido) y fin (excluido) del mes en curso en Guayaquil (−05:00, sin horario de verano), en ISO. */
export function rangoMesGuayaquil(ahora: Date): { desde: string; hasta: string } {
  const [y, m] = diaGuayaquil(ahora).split('-').map(Number)
  const sig = m === 12 ? { y: y + 1, m: 1 } : { y, m: m + 1 }
  const iso = (anio: number, mes: number) => new Date(`${anio}-${String(mes).padStart(2, '0')}-01T00:00:00-05:00`).toISOString()
  return { desde: iso(y, m), hasta: iso(sig.y, sig.m) }
}
