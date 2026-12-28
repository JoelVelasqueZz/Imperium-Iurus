import { type NextRequest, NextResponse } from 'next/server'
import { ACCIONES, autorizarApi, veReporteEquipo } from '@/lib/crm/permisos'
import { jsonError, respuestaExcepcion } from '@/lib/crm/errores'
import { queryComoObjeto } from '@/lib/crm/schemas'
import { ExcedeTopeError } from '@/lib/crm/reportes'
import { generarExcelEquipo, generarExcelIndicadores, generarExcelSolicitudes, type ResultadoExcel } from '@/lib/crm/exportar'
import { mensajeTopeExportacion, nombreArchivo } from '@/lib/crm/exportar-vista'
import { filtrosDeUrl } from '@/lib/crm/reportes-pagina'
import { registrar } from '@/lib/crm/bitacora'
import { hoyGuayaquil } from '@/lib/crm/fechas'

const TIPOS = ['solicitudes', 'indicadores', 'equipo'] as const
type TipoExcel = (typeof TIPOS)[number]
const TIPO_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

/**
 * Exportaciones de Reportes a Excel (.xlsx con formato), con el período y los filtros de la pantalla (mismos
 * parámetros que la URL de la página: periodo, desde, hasta, area, canal, responsable). El enlace antiguo con
 * solo desde y hasta también devuelve el .xlsx del detalle.
 *   - `?tipo=solicitudes` (por defecto): una fila por solicitud.
 *   - `?tipo=indicadores`: una fila por cifra, con el período anterior.
 *   - `?tipo=equipo`: solo Dirección (404 para los demás); sin responsable.
 * Dirección y Coordinación; Coordinación sin casos reservados ajenos (R-53).
 *
 * R-54: cada exportación queda en la bitácora (formato, tipo, filtros y número de filas o personas, NUNCA
 * los datos). Si no se puede registrar, el archivo no se entrega.
 */
export async function GET(request: NextRequest) {
  const a = await autorizarApi(ACCIONES['exportar.csv'])
  if ('status' in a) return a

  const params = queryComoObjeto(request.nextUrl.searchParams)
  const tipoParam = typeof params.tipo === 'string' ? params.tipo : 'solicitudes'
  if (!(TIPOS as readonly string[]).includes(tipoParam)) return jsonError(400, 'Tipo de exportación no válido.')
  const tipo = tipoParam as TipoExcel
  if (tipo === 'equipo' && !veReporteEquipo(a.personal.rol)) return jsonError(404, 'No encontrado.')

  const r = filtrosDeUrl(params, hoyGuayaquil(), { conResponsable: tipo !== 'equipo', conAreaCanal: true })
  if (!r.ok) return jsonError(400, r.mensaje)
  const { f, periodo } = r
  const autoria = { generado: new Date(), por: `${a.personal.nombres} ${a.personal.apellidos}`.trim() }

  try {
    let resultado: ResultadoExcel & { personas?: number }
    if (tipo === 'indicadores') resultado = await generarExcelIndicadores(a.personal, f, periodo, autoria)
    else if (tipo === 'equipo') resultado = await generarExcelEquipo(a.personal, f, autoria)
    else resultado = await generarExcelSolicitudes(a.personal, f, autoria)

    const registrada = await registrar({
      userId: a.user.id,
      accion: 'exportar',
      entidad: tipo === 'equipo' ? 'crm_personal' : 'crm_solicitudes',
      detalle: {
        formato: 'xlsx',
        tipo,
        filtros: { desde: f.desde, hasta: f.hasta, area: f.area ?? null, canal: f.canal ?? null, responsable: f.responsable ?? null },
        ...(tipo === 'equipo' ? { personas: resultado.personas ?? resultado.filas } : { filas: resultado.filas }),
      },
    })
    if (!registrada) {
      return jsonError(502, 'No se pudo registrar la exportación en el historial, así que no se entregó el archivo. Inténtalo de nuevo.')
    }

    return new NextResponse(new Uint8Array(resultado.archivo), {
      status: 200,
      headers: {
        'Content-Type': TIPO_XLSX,
        'Content-Disposition': `attachment; filename="${nombreArchivo(tipo, f.desde, f.hasta)}"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (e) {
    if (e instanceof ExcedeTopeError) {
      return jsonError(422, mensajeTopeExportacion(e.tope), { codigo: 'EXPORTACION_EXCEDE_TOPE', datos: { tope: e.tope } })
    }
    return respuestaExcepcion('admin/crm/exportar GET', e)
  }
}

