// Lectura de los parámetros de la URL de Reportes (servidor): pestaña, período con nombre y orden.
import { reportesPaginaSchema, reportesQuerySchema, type ReportesQuery } from '@/lib/crm/schemas'
import { esFechaValida } from '@/lib/crm/fechas'
import { resolverPeriodo, type ClavePeriodo, type PeriodoResuelto } from '@/lib/crm/reportes-vista'

export type ParamsReporte = Record<string, string | string[] | undefined>
const fechaOk = (v: string | undefined): v is string => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v) && esFechaValida(v)

/** Período de la URL: con nombre, o personalizado con sus dos fechas (si no son válidas, `periodo` es null). */
export function periodoDeUrl(p: ParamsReporte, hoy: string) {
  const str = (k: string) => (typeof p[k] === 'string' ? (p[k] as string) : undefined)
  const pagina = reportesPaginaSchema.parse({ tab: str('tab'), periodo: str('periodo'), orden: str('orden') })
  const clave = pagina.periodo as ClavePeriodo
  const desde = str('desde')
  const hasta = str('hasta')
  if (clave === 'personalizado' && !(fechaOk(desde) && fechaOk(hasta))) return { pagina, str, periodo: null }
  return { pagina, str, periodo: resolverPeriodo(clave, hoy, clave === 'personalizado' ? { desde: desde!, hasta: hasta! } : undefined) }
}

/**
 * Filtros de una exportación a partir de los mismos parámetros que la página (periodo, desde, hasta, area,
 * canal, responsable), con la misma validación. Sin `periodo` pero con las dos fechas, es un período
 * personalizado (compatibilidad con los enlaces antiguos de la exportación CSV).
 */
export function filtrosDeUrl(
  p: ParamsReporte,
  hoy: string,
  opciones: { conResponsable: boolean; conAreaCanal: boolean },
): { ok: true; f: ReportesQuery; periodo: PeriodoResuelto } | { ok: false; mensaje: string } {
  const entrada = !p.periodo && typeof p.desde === 'string' && typeof p.hasta === 'string' ? { ...p, periodo: 'personalizado' } : p
  const { str, periodo } = periodoDeUrl(entrada, hoy)
  if (!periodo) return { ok: false, mensaje: 'Revisa las fechas del período.' }
  const parsed = reportesQuerySchema.safeParse({
    desde: periodo.desde,
    hasta: periodo.hasta,
    area: opciones.conAreaCanal ? str('area') : undefined,
    canal: opciones.conAreaCanal ? str('canal') : undefined,
    responsable: opciones.conResponsable ? str('responsable') : undefined,
  })
  if (!parsed.success) return { ok: false, mensaje: parsed.error.issues.map((i) => i.message).join('. ') }
  return { ok: true, f: parsed.data, periodo }
}
