// Funciones puras de presentación del horario semanal y de las ausencias (ficha del personal).
// Sin React ni base: se prueban con un script aparte. Horas siempre locales de Guayaquil (HH:MM).

export type FranjaHorario = { dia_semana: number; hora_inicio: string; hora_fin: string }

export const DIAS: { dia: number; nombre: string }[] = [
  { dia: 1, nombre: 'lunes' }, { dia: 2, nombre: 'martes' }, { dia: 3, nombre: 'miércoles' }, { dia: 4, nombre: 'jueves' },
  { dia: 5, nombre: 'viernes' }, { dia: 6, nombre: 'sábado' }, { dia: 7, nombre: 'domingo' },
]
export const DIAS_HABILES = [2, 3, 4, 5]

/** Último minuto en que puede terminar una franja creada con «+». */
export const FIN_DEL_DIA = 23 * 60 + 45
/** Franja por defecto al encender un día sin franjas ni lunes de referencia. */
export const FRANJA_POR_DEFECTO = { hora_inicio: '09:00', hora_fin: '18:00' }

export const nombreDia = (dia: number) => DIAS.find((d) => d.dia === dia)?.nombre ?? ''
export const mayuscula = (t: string) => (t ? t[0].toUpperCase() + t.slice(1) : t)

export function minutos(h: string): number {
  return Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5))
}
export function hhmm(m: number): string {
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

export function franjasDelDia<T extends FranjaHorario>(franjas: T[], dia: number): T[] {
  return franjas.filter((f) => f.dia_semana === dia).sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio))
}

/** «lunes», «lunes y martes», «de lunes a viernes», «lunes, miércoles y viernes». */
function listaDias(dias: number[]): string {
  const orden = [...dias].sort((a, b) => a - b)
  const nombres = orden.map(nombreDia)
  const consecutivos = orden.every((d, i) => i === 0 || d === orden[i - 1] + 1)
  if (orden.length >= 3 && consecutivos) return `de ${nombres[0]} a ${nombres[nombres.length - 1]}`
  if (nombres.length === 1) return `el ${nombres[0]}`
  return `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`
}

/** «de 08:00 a 12:00 y de 14:00 a 18:00». */
function listaFranjas(franjas: FranjaHorario[]): string {
  const partes = franjas.map((f) => `de ${f.hora_inicio} a ${f.hora_fin}`)
  return partes.length === 1 ? partes[0] : `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}`
}

/**
 * Frase que resume el horario: el patrón más repetido primero («Atiende de lunes a viernes, de 08:00 a 17:30.»)
 * y luego los días distintos con sus horas («El sábado, de 09:00 a 13:00.»).
 */
export function resumenHorario(franjas: FranjaHorario[]): string {
  const grupos = new Map<string, { dias: number[]; franjas: FranjaHorario[] }>()
  for (const { dia } of DIAS) {
    const del = franjasDelDia(franjas, dia)
    if (del.length === 0) continue
    const firma = del.map((f) => `${f.hora_inicio}-${f.hora_fin}`).join(',')
    const g = grupos.get(firma)
    if (g) g.dias.push(dia)
    else grupos.set(firma, { dias: [dia], franjas: del })
  }
  if (grupos.size === 0) return 'No atiende ningún día: no se le pueden agendar citas.'

  // El grupo con más días va primero; a igualdad, el que empieza antes en la semana (orden de inserción).
  const lista = [...grupos.values()].sort((a, b) => b.dias.length - a.dias.length)
  const [principal, ...resto] = lista
  const frases = [`Atiende ${listaDias(principal.dias)}, ${listaFranjas(principal.franjas)}.`]
  for (const g of resto.sort((a, b) => a.dias[0] - b.dias[0])) {
    frases.push(`${mayuscula(listaDias(g.dias))}, ${listaFranjas(g.franjas)}.`)
  }
  return frases.join(' ')
}

export type Escala = { inicio: number; fin: number; marcas: { minuto: number; texto: string; pct: number }[] }

/** Escala de la barra: 06:00 a 20:00 cada 2 horas; se amplía (en horas pares) si alguna franja sale de ahí. */
export function escalaHorario(franjas: FranjaHorario[]): Escala {
  let inicio = 6 * 60
  let fin = 20 * 60
  for (const f of franjas) {
    const a = minutos(f.hora_inicio)
    const b = minutos(f.hora_fin)
    if (Number.isFinite(a) && a < inicio) inicio = Math.max(0, Math.floor(a / 120) * 120)
    if (Number.isFinite(b) && b > fin) fin = Math.min(24 * 60, Math.ceil(b / 120) * 120)
  }
  const marcas: Escala['marcas'] = []
  for (let m = inicio; m <= fin; m += 120) marcas.push({ minuto: m, texto: hhmm(m), pct: ((m - inicio) / (fin - inicio)) * 100 })
  return { inicio, fin, marcas }
}

/** Posición de una franja en la barra (en %). Null si la franja no es válida (fin ≤ inicio). */
export function tramo(f: FranjaHorario, e: Escala): { izquierda: number; ancho: number } | null {
  const a = Math.max(e.inicio, minutos(f.hora_inicio))
  const b = Math.min(e.fin, minutos(f.hora_fin))
  if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) return null
  const total = e.fin - e.inicio
  return { izquierda: ((a - e.inicio) / total) * 100, ancho: ((b - a) / total) * 100 }
}

/**
 * Franja que añade «+»: empieza 1 hora después del final de la última y dura 4 horas; se acorta hasta las
 * 23:45 si no cabe, y si no queda al menos 1 hora, devuelve null (el botón se deshabilita).
 */
export function franjaNueva(delDia: FranjaHorario[]): { hora_inicio: string; hora_fin: string } | null {
  const ultima = delDia.reduce((m, f) => Math.max(m, minutos(f.hora_fin)), -Infinity)
  const inicio = Number.isFinite(ultima) ? ultima + 60 : minutos(FRANJA_POR_DEFECTO.hora_inicio)
  const fin = Math.min(inicio + 240, FIN_DEL_DIA)
  if (fin - inicio < 60) return null
  return { hora_inicio: hhmm(inicio), hora_fin: hhmm(fin) }
}

/** Franja que aparece al encender un día sin franjas: la primera del lunes si existe, o 09:00 a 18:00. */
export function franjaAlEncender(franjas: FranjaHorario[]): { hora_inicio: string; hora_fin: string } {
  const lunes = franjasDelDia(franjas, 1)[0]
  return lunes ? { hora_inicio: lunes.hora_inicio, hora_fin: lunes.hora_fin } : { ...FRANJA_POR_DEFECTO }
}

/**
 * «Todo el día»: valores `YYYY-MM-DDTHH:MM` locales de Guayaquil (el servidor los convierte con -05:00, igual
 * que un campo datetime-local). Del primer día a las 00:00 al último a las 23:59.
 */
export function rangoTodoElDia(desde: string, hasta: string): { desde: string; hasta: string } {
  return { desde: `${desde}T00:00`, hasta: `${hasta}T23:59` }
}
