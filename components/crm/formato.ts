// Formato de fechas para el CRM. Toda fecha mostrada usa America/Guayaquil.
const ZONA = 'America/Guayaquil'

const fechaHora = new Intl.DateTimeFormat('es-EC', { timeZone: ZONA, dateStyle: 'medium', timeStyle: 'short' })
const soloFecha = new Intl.DateTimeFormat('es-EC', { timeZone: ZONA, dateStyle: 'medium' })
const soloHora = new Intl.DateTimeFormat('es-EC', { timeZone: ZONA, timeStyle: 'short' })

export function formatoFechaHora(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '—' : fechaHora.format(d)
}

export function formatoHora(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '—' : soloHora.format(d)
}

export function formatoFecha(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '—' : soloFecha.format(d)
}

/** Colores de los gráficos: paleta del sitio, distinguibles en claro y en oscuro. Siempre con leyenda. */
export const SERIE = { a: 'rgb(var(--texto))', b: 'rgb(var(--campo))', c: '#C9A646' }
