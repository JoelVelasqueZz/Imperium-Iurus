// Presentación de /admin/crm/reportes: funciones PURAS (sin base de datos ni React) para resolver los
// períodos, comparar con el período anterior, armar los «top N», colorear la carga y ordenar la tabla del
// equipo. Toda fecha de calendario es hora de Guayaquil. Sin imports en tiempo de ejecución: se prueban
// fuera del proyecto con Node.

const ZONA = 'America/Guayaquil'

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const mayusculaInicial = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

// ─── Fechas de calendario (YYYY-MM-DD) ──────────────────────────────────────

const partes = (fecha: string) => {
  const [y, m, d] = fecha.split('-').map(Number)
  return { y, m, d }
}
const fechaDe = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
const diasDelMes = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate()
/** Mes desplazado `delta` meses: { y, m }. */
const mesMas = (y: number, m: number, delta: number) => {
  const t = y * 12 + (m - 1) + delta
  return { y: Math.floor(t / 12), m: (t % 12) + 1 }
}

export function sumarDiasFecha(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}

export function diasEntreFechas(desde: string, hasta: string): number {
  return Math.round((Date.parse(`${hasta}T12:00:00Z`) - Date.parse(`${desde}T12:00:00Z`)) / 86_400_000)
}

const claveMes = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit' })

/** Mes (YYYY-MM) de un instante, en Guayaquil. */
export function mesGuayaquil(iso: string): string {
  const p = claveMes.formatToParts(new Date(iso))
  const get = (t: string) => p.find((x) => x.type === t)?.value ?? ''
  return `${get('year')}-${get('month')}`
}

// ─── Períodos ───────────────────────────────────────────────────────────────

export const PERIODOS = [
  { clave: 'este_mes', nombre: 'Este mes' },
  { clave: 'mes_anterior', nombre: 'Mes anterior' },
  { clave: 'ultimos_3', nombre: 'Últimos 3 meses' },
  { clave: 'este_anio', nombre: 'Este año' },
  { clave: 'personalizado', nombre: 'Personalizado' },
] as const

export type ClavePeriodo = (typeof PERIODOS)[number]['clave']

export type PeriodoResuelto = {
  desde: string
  hasta: string
  anterior: { desde: string; hasta: string }
  /** Con qué se compara, listo para «4 más {contra}»: «que octubre», «que el mismo tramo de noviembre»… */
  contra: string
  /** Lo mismo para los textos del PDF: «+4 frente a octubre», «frente al mismo tramo de noviembre»… */
  frente: string
}

/**
 * Fechas del período y del período anterior con el que se compara.
 *   - Este mes: del día 1 a hoy, contra los mismos días del mes anterior.
 *   - Mes anterior: el mes completo, contra el mes previo completo.
 *   - Últimos 3 meses: del día 1 de hace dos meses a hoy, contra el tramo igual inmediatamente anterior.
 *   - Este año: del 1 de enero a hoy, contra el mismo tramo del año anterior.
 *   - Personalizado: las fechas elegidas, contra los mismos días inmediatamente anteriores.
 */
export function resolverPeriodo(clave: ClavePeriodo, hoy: string, elegido?: { desde: string; hasta: string }): PeriodoResuelto {
  const r = periodoBase(clave, hoy, elegido)
  // «que octubre» → «frente a octubre»; «que el mismo tramo…» → «frente al mismo tramo…».
  return { ...r, frente: r.contra.replace(/^que el /, 'frente al ').replace(/^que /, 'frente a ') }
}

function periodoBase(clave: ClavePeriodo, hoy: string, elegido?: { desde: string; hasta: string }): Omit<PeriodoResuelto, 'frente'> {
  const h = partes(hoy)
  const inmediatamenteAntes = (desde: string, hasta: string) => {
    const n = diasEntreFechas(desde, hasta) + 1
    return { desde: sumarDiasFecha(desde, -n), hasta: sumarDiasFecha(desde, -1) }
  }
  switch (clave) {
    case 'este_mes': {
      const p = mesMas(h.y, h.m, -1)
      return {
        desde: fechaDe(h.y, h.m, 1),
        hasta: hoy,
        anterior: { desde: fechaDe(p.y, p.m, 1), hasta: fechaDe(p.y, p.m, Math.min(h.d, diasDelMes(p.y, p.m))) },
        contra: `que el mismo tramo de ${MESES[p.m - 1]}`,
      }
    }
    case 'mes_anterior': {
      const a = mesMas(h.y, h.m, -1)
      const b = mesMas(h.y, h.m, -2)
      return {
        desde: fechaDe(a.y, a.m, 1),
        hasta: fechaDe(a.y, a.m, diasDelMes(a.y, a.m)),
        anterior: { desde: fechaDe(b.y, b.m, 1), hasta: fechaDe(b.y, b.m, diasDelMes(b.y, b.m)) },
        contra: `que ${MESES[b.m - 1]}`,
      }
    }
    case 'ultimos_3': {
      const i = mesMas(h.y, h.m, -2)
      const desde = fechaDe(i.y, i.m, 1)
      return { desde, hasta: hoy, anterior: inmediatamenteAntes(desde, hoy), contra: 'que los 3 meses anteriores' }
    }
    case 'este_anio': {
      const y = h.y - 1
      return {
        desde: fechaDe(h.y, 1, 1),
        hasta: hoy,
        anterior: { desde: fechaDe(y, 1, 1), hasta: fechaDe(y, h.m, Math.min(h.d, diasDelMes(y, h.m))) },
        contra: `que el mismo tramo de ${y}`,
      }
    }
    case 'personalizado': {
      const desde = elegido?.desde ?? hoy
      const hasta = elegido?.hasta ?? hoy
      return { desde, hasta, anterior: inmediatamenteAntes(desde, hasta), contra: 'que el período anterior' }
    }
  }
}

/**
 * «1 al 30 de noviembre», «28 de octubre al 3 de noviembre», «3 de diciembre»; con año si no es el de hoy, si
 * cruza de año o con `siempreAnio` (el PDF: «1 al 30 de noviembre de 2026»).
 */
export function textoPeriodo(desde: string, hasta: string, hoy: string, siempreAnio = false): string {
  const a = partes(desde)
  const b = partes(hasta)
  const anioHoy = partes(hoy).y
  const conAnio = siempreAnio || a.y !== b.y || b.y !== anioHoy
  const dia = (p: { d: number; m: number; y: number }, anio: boolean) => `${p.d} de ${MESES[p.m - 1]}${anio ? ` de ${p.y}` : ''}`
  if (desde === hasta) return dia(a, conAnio)
  if (a.y === b.y && a.m === b.m) return `${a.d} al ${dia(b, conAnio)}`
  if (a.y === b.y) return `${dia(a, false)} al ${dia(b, conAnio)}`
  return `${dia(a, true)} al ${dia(b, true)}`
}

export type MesVentana = { clave: string; corto: string; largo: string; desde: string; hasta: string }

/** Los `n` meses de calendario que terminan en el mes de `hasta` (el último, el del período). */
export function mesesVentana(hasta: string, n = 6): MesVentana[] {
  const h = partes(hasta)
  return Array.from({ length: n }, (_, i) => {
    const m = mesMas(h.y, h.m, i - (n - 1))
    return {
      clave: `${m.y}-${String(m.m).padStart(2, '0')}`,
      corto: mayusculaInicial(MESES_CORTOS[m.m - 1]),
      largo: `${MESES[m.m - 1]} de ${m.y}`,
      desde: fechaDe(m.y, m.m, 1),
      hasta: fechaDe(m.y, m.m, diasDelMes(m.y, m.m)),
    }
  })
}

/** Meses (YYYY-MM) que toca el período, para resaltarlos en los gráficos. */
export function mesesDelPeriodo(desde: string, hasta: string): Set<string> {
  const a = partes(desde)
  const b = partes(hasta)
  const res = new Set<string>()
  for (let t = a.y * 12 + a.m - 1; t <= b.y * 12 + b.m - 1; t++) res.add(`${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`)
  return res
}

// ─── Comparaciones ──────────────────────────────────────────────────────────

export type TonoComparacion = 'mejora' | 'empeora' | 'igual' | 'sin_dato'
export type Comparacion = { texto: string; tono: TonoComparacion }

/**
 * «▲ 4 más que octubre», «▼ 3 puntos menos que el mismo tramo de noviembre», «Igual que octubre».
 * La flecha dice si sube o baja; el tono, si eso es bueno (`mejorSiSube`) o malo. Con porcentajes se
 * comparan los puntos redondeados; si alguno no existe (sin datos), no se compara.
 */
export function comparar(
  actual: number | null,
  anterior: number | null,
  opciones: { contra: string; unidad: 'cantidad' | 'puntos'; mejorSiSube?: boolean },
): Comparacion {
  if (actual === null || anterior === null) return { texto: 'Sin datos para comparar', tono: 'sin_dato' }
  const a = Math.round(actual)
  const b = Math.round(anterior)
  const dif = a - b
  if (dif === 0) return { texto: `Igual ${opciones.contra}`, tono: 'igual' }
  const n = Math.abs(dif)
  const cantidad = opciones.unidad === 'puntos' ? `${n} ${n === 1 ? 'punto' : 'puntos'} ` : `${n} `
  const sube = dif > 0
  const mejora = (opciones.mejorSiSube ?? true) ? sube : !sube
  return { texto: `${sube ? '▲' : '▼'} ${cantidad}${sube ? 'más' : 'menos'} ${opciones.contra}`, tono: mejora ? 'mejora' : 'empeora' }
}

/** Porcentaje redondeado (0–100) o null si no hay base. */
export function porcentaje(parte: number, total: number): number | null {
  return total > 0 ? Math.round((parte / total) * 100) : null
}

// ─── Top N ──────────────────────────────────────────────────────────────────

export type FilaTop = { clave: string; etiqueta: string; total: number; esResto: boolean }

/**
 * Los `n` más frecuentes (empate: por etiqueta, en español) y el resto sumado en una fila. `resto` recibe
 * cuántos grupos quedaron fuera («Otras 3 áreas», «Otros»). Si solo queda uno fuera, se muestra tal cual.
 */
export function topN(
  conteos: { clave: string; etiqueta: string; total: number }[],
  n: number,
  resto: (grupos: number) => string,
): FilaTop[] {
  const orden = [...conteos].filter((c) => c.total > 0).sort((a, b) => b.total - a.total || a.etiqueta.localeCompare(b.etiqueta, 'es'))
  if (orden.length <= n + 1) return orden.map((c) => ({ ...c, esResto: false }))
  const fuera = orden.slice(n)
  return [
    ...orden.slice(0, n).map((c) => ({ ...c, esResto: false })),
    { clave: '__resto', etiqueta: resto(fuera.length), total: fuera.reduce((s, c) => s + c.total, 0), esResto: true },
  ]
}

// ─── Equipo ─────────────────────────────────────────────────────────────────

export type TonoCarga = 'normal' | 'alta' | 'limite'

/** Carga contra la capacidad: verde < 85 %, dorada 85–99 %, roja ≥ 100 %. Sin capacidad (sin límite): null. */
export function cargaVista(activos: number, capacidad: number | null): { pct: number; ancho: number; tono: TonoCarga } | null {
  if (capacidad === null || capacidad <= 0) return null
  const pct = Math.round((activos / capacidad) * 100)
  return { pct, ancho: Math.min(100, pct), tono: pct >= 100 ? 'limite' : pct >= 85 ? 'alta' : 'normal' }
}

/** Ocupación del equipo: solo quienes tienen capacidad definida (quien no tiene límite no entra). */
export function ocupacionEquipo(filas: { activos: number; capacidad: number | null }[]): { activos: number; posibles: number; pct: number | null } {
  const conLimite = filas.filter((f) => f.capacidad !== null && f.capacidad > 0)
  const activos = conLimite.reduce((s, f) => s + f.activos, 0)
  const posibles = conLimite.reduce((s, f) => s + (f.capacidad ?? 0), 0)
  return { activos, posibles, pct: porcentaje(activos, posibles) }
}

export const COLUMNAS_ORDEN = ['nombre', 'asignados', 'cerrados', 'carga', 'citas', 'vencidas'] as const
export type ColumnaOrden = (typeof COLUMNAS_ORDEN)[number]
export type Orden = { columna: ColumnaOrden; desc: boolean }

/** `?orden=asignados` (de mayor a menor) o `?orden=-asignados` al revés; nombre: A→Z sin signo. Por defecto, asignados. */
export function leerOrden(valor: string | undefined): Orden {
  const inverso = !!valor && valor.startsWith('-')
  const col = (inverso ? valor!.slice(1) : valor) as ColumnaOrden
  if (!COLUMNAS_ORDEN.includes(col)) return { columna: 'asignados', desc: true }
  const desc = col === 'nombre' ? inverso : !inverso
  return { columna: col, desc }
}

/** Valor de `?orden=` al pulsar una cabecera: la misma columna invierte el sentido. */
export function siguienteOrden(actual: Orden, columna: ColumnaOrden): string {
  if (actual.columna !== columna) return columna
  const normalDesc = columna !== 'nombre'
  return actual.desc === normalDesc ? `-${columna}` : columna
}

export type FilaEquipoOrden = {
  nombre: string
  asignados: number
  cerrados: number
  activos: number
  capacidad: number | null
  citasAtendidas: number
  tareasVencidas: number
}

export function ordenarEquipo<T extends FilaEquipoOrden>(filas: T[], orden: Orden): T[] {
  const valor = (f: T): number => {
    switch (orden.columna) {
      case 'asignados': return f.asignados
      case 'cerrados': return f.cerrados
      case 'carga': return f.capacidad && f.capacidad > 0 ? f.activos / f.capacidad : f.activos > 0 ? -1 + f.activos / 1e6 : -1
      case 'citas': return f.citasAtendidas
      case 'vencidas': return f.tareasVencidas
      default: return 0
    }
  }
  return [...filas].sort((a, b) => {
    if (orden.columna === 'nombre') {
      const c = a.nombre.localeCompare(b.nombre, 'es')
      return orden.desc ? -c : c
    }
    const d = valor(a) - valor(b)
    return (orden.desc ? -d : d) || a.nombre.localeCompare(b.nombre, 'es')
  })
}

export function iniciales(nombres: string, apellidos: string): string {
  const letra = (t: string) => t.trim().charAt(0).toUpperCase()
  return `${letra(nombres)}${letra(apellidos)}` || '?'
}

// ─── Otros formatos ─────────────────────────────────────────────────────────

/** «A tiempo»: verde con 90 % o más, dorada por debajo. */
export const tonoATiempo = (pct: number | null) => (pct !== null && pct >= 90 ? 'verde' : 'dorado')

/** Tiempo habitual redondeado: «45 min», «3 h», «2 días». */
export function duracionHabitual(horas: number | null): string {
  if (horas === null) return 'Sin datos'
  // Cero es «0 min»; entre 0 y 1 minuto, «1 min» (misma regla que minutosRedondeados de exportar-vista).
  if (horas < 1) return `${horas > 0 ? Math.max(1, Math.round(horas * 60)) : 0} min`
  if (horas < 48) return `${Math.round(horas)} h`
  const dias = Math.round(horas / 24)
  return `${dias} ${dias === 1 ? 'día' : 'días'}`
}

/** Objetivo de primer contacto en palabras: «60 min corridos», «2 h hábiles». */
export function textoObjetivo(o: { tipo: 'naturales' | 'habiles'; minutos: number } | undefined): string {
  if (!o) return 'Sin objetivo'
  const t = o.minutos <= 60 ? `${o.minutos} min` : `${o.minutos / 60} h`
  return `${t} ${o.tipo === 'naturales' ? 'corridos' : 'hábiles'}`
}

export type TonoPlazo = 'vencido' | 'pronto' | 'normal'

/** Próximo plazo: vencido si ya pasó; «pronto» si vence en 3 días o menos (por fecha de calendario en Guayaquil). */
export function tonoPlazo(venceIso: string, hoy: string, ahora: Date): TonoPlazo {
  if (Date.parse(venceIso) < ahora.getTime()) return 'vencido'
  const dia = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(venceIso))
  return diasEntreFechas(hoy, dia) <= 3 ? 'pronto' : 'normal'
}

/** «27 nov 2026» de una fecha YYYY-MM-DD o de un instante (en Guayaquil). */
export function fechaCortaReporte(valor: string): string {
  const fecha = valor.length === 10
    ? valor
    : new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(valor))
  const p = partes(fecha)
  return `${p.d} ${MESES_CORTOS[p.m - 1]} ${p.y}`
}

/**
 * Eje Y de un gráfico de barras: 3 o 4 valores redondos desde 0 (pasos de 1, 2 o 5 por potencia de 10) y el
 * tope, que es la última marca (las barras se dibujan contra él).
 */
export function ejeY(maximo: number): { tope: number; marcas: number[] } {
  const max = Math.max(0, maximo)
  let paso = 1
  for (let pot = 1; ; pot *= 10) {
    const p = [1, 2, 5].map((x) => x * pot).find((x) => Math.ceil(max / x) <= 3)
    if (p) { paso = p; break }
  }
  const intervalos = Math.max(2, Math.ceil(max / paso))
  return { tope: paso * intervalos, marcas: Array.from({ length: intervalos + 1 }, (_, i) => i * paso) }
}

export const cantidadTexto = (n: number, uno: string, varios: string) => `${n.toLocaleString('es-EC')} ${n === 1 ? uno : varios}`
