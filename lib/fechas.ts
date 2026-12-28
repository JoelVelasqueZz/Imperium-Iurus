// Fechas y horas de Guayaquil (UTC-5, sin horario de verano).
// Las citas guardan fecha "AAAA-MM-DD" y hora "HH:MM[:SS]" ya en hora local.

const PARTES = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Guayaquil',
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

/** "2026-11-12T17:48": se puede comparar como texto. */
export function momentoGuayaquil(d: Date = new Date()): string {
  const p = Object.fromEntries(PARTES.formatToParts(d).map(({ type, value }) => [type, value]))
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
}

/** Una cita sigue en "Próximas" hasta 30 minutos después de su hora, por si está en curso. */
export function limiteProximas(d: Date = new Date()): string {
  return momentoGuayaquil(new Date(d.getTime() - 30 * 60_000))
}

export function esProxima(cita: { fecha: string; hora: string }, limite: string): boolean {
  return `${cita.fecha}T${cita.hora.slice(0, 5)}` >= limite
}

function sumarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}

const DIA_LARGO = new Intl.DateTimeFormat('es-EC', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' })
const DIA_CON_ANIO = new Intl.DateTimeFormat('es-EC', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

/** "Hoy, domingo, 27 de diciembre" · "Mañana, …" · "Lunes, 4 de enero de 2027" */
export function etiquetaDia(fecha: string, hoy: string): string {
  const d = new Date(`${fecha}T12:00:00Z`)
  const texto = (fecha.slice(0, 4) === hoy.slice(0, 4) ? DIA_LARGO : DIA_CON_ANIO).format(d).replace(',', '')
  if (fecha === hoy) return `Hoy, ${texto}`
  if (fecha === sumarDias(hoy, 1)) return `Mañana, ${texto}`
  if (fecha === sumarDias(hoy, -1)) return `Ayer, ${texto}`
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

const FECHA_HORA = new Intl.DateTimeFormat('es-EC', {
  timeZone: 'America/Guayaquil', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})
const FECHA = new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', day: 'numeric', month: 'long', year: 'numeric' })

export const fechaHora = (iso: string) => FECHA_HORA.format(new Date(iso))
export const fechaLarga = (iso: string) => FECHA.format(new Date(iso))

/** Para los separadores del chat: "Hoy" · "Ayer" · "Lunes 4 de enero". */
export function etiquetaDiaCorta(fecha: string, hoy: string): string {
  if (fecha === hoy) return 'Hoy'
  if (fecha === sumarDias(hoy, -1)) return 'Ayer'
  return etiquetaDia(fecha, hoy)
}

/** Para listas: la hora si es de hoy, "Ayer" o la fecha corta. */
export function fechaRelativa(iso: string, ahora: Date = new Date()): string {
  const m = momentoGuayaquil(new Date(iso))
  const hoy = momentoGuayaquil(ahora).slice(0, 10)
  if (m.slice(0, 10) === hoy) return m.slice(11)
  if (m.slice(0, 10) === sumarDias(hoy, -1)) return 'Ayer'
  return new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', day: 'numeric', month: 'short' }).format(new Date(iso))
}
