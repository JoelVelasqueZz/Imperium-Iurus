// Exportaciones de Reportes (Entrega 5, R-53 y R-54): libros de Excel de solicitudes, de indicadores y del
// equipo, y los datos del Reporte de gestión en PDF. Solo Dirección y Coordinación; equipo y persona, solo
// Dirección.
//
//   - Columnas y filas de cada libro: lib/crm/exportar-vista.ts; el archivo .xlsx: lib/crm/xlsx.ts.
//   - Los casos reservados quedan fuera para quien no está autorizado: la visibilidad se aplica EN la consulta
//     (R-53), con las mismas funciones que las pestañas, así que las cifras son idénticas a las de pantalla.
//   - Nunca salen: descripción, objetivo del cliente, notas, notas jurídicas, expediente, nombre, correo,
//     teléfono, identificación, dirección ni ciudad del contacto. El caso se identifica por su código.
//   - Quien llama registra la exportación en la bitácora ANTES de entregarla (si no puede, no la entrega).
import { alcancesDe, contactoVisibleEn } from '@/lib/crm/visibilidad'
import type { Personal } from '@/lib/crm/permisos'
import { COLUMNAS_SOLICITUD_REPORTE, solicitudesDelPeriodo, type FiltrosReporte, type SolicitudReporte } from '@/lib/crm/reportes'
import { datosAtencion, datosResumen, datosSeguimiento, iniciosDeCalificacion, type DatosAtencion, type DatosResumen, type DatosSeguimiento } from '@/lib/crm/reportes-pestanas'
import { datosEquipo, type FilaEquipo } from '@/lib/crm/reportes-equipo'
import { nombresPersonal, titularesDe } from '@/lib/crm/titulares'
import { evaluarObjetivo, horasEntre, sinObjetivo } from '@/lib/crm/objetivos'
import { obtenerCatalogo } from '@/lib/crm/catalogo'
import { ETIQUETA_ESTADO, type Estado } from '@/lib/crm/estados'
import { ROL_LABEL, type Rol } from '@/lib/crm/roles'
import { TOPE_FILAS_EXPORTAR } from '@/lib/crm/config'
import { textoPeriodo, type PeriodoResuelto } from '@/lib/crm/reportes-vista'
import { hoyGuayaquil } from '@/lib/crm/fechas'
import { crearLibro, type ValorCelda } from '@/lib/crm/xlsx'
import {
  ETIQUETA_CANAL, ETIQUETA_OBJETIVO, horasAlMinuto, ETIQUETA_TIPO_CONTACTO, ETIQUETA_URGENCIA_EXPORTAR, libroEquipo, libroIndicadores,
  libroSolicitudes, NOMBRE_EXCEL, siNo, textoFiltros, TOTAL_INDICADORES,
  type CabeceraLibro, type IndicadoresPeriodo, type NombresFiltros,
} from '@/lib/crm/exportar-vista'

export type ResultadoExcel = { archivo: Buffer; filas: number }

/** Quién genera y cuándo: va en la cabecera de todo archivo. */
export type Autoria = { generado: Date; por: string }

export const etiquetaRol = (rol: string) => ROL_LABEL[rol as Rol] ?? rol

/** Nombres legibles de los filtros (área del catálogo, canal y responsable). */
export async function nombresDeFiltros(f: FiltrosReporte): Promise<NombresFiltros> {
  const [catalogo, personas] = await Promise.all([
    f.area ? obtenerCatalogo() : Promise.resolve(null),
    f.responsable ? nombresPersonal([f.responsable]) : Promise.resolve(new Map<string, string>()),
  ])
  return {
    area: f.area ? (catalogo?.areas.find((a) => a.id === f.area)?.nombre ?? 'Área sin nombre') : null,
    canal: f.canal ? (ETIQUETA_CANAL[f.canal] ?? f.canal) : null,
    responsable: f.responsable ? (personas.get(f.responsable) ?? 'Persona sin nombre') : null,
  }
}

const cabecera = (titulo: string, f: FiltrosReporte, filtros: string, a: Autoria): CabeceraLibro =>
  ({ titulo, periodo: textoPeriodo(f.desde, f.hasta, hoyGuayaquil(), true), filtros, generado: a.generado, por: a.por })

// ─── Detalle de solicitudes (Excel) ───────────────────────────────────────────

type FilaExportable = SolicitudReporte & {
  contacto_id: string
  crm_contactos: { tipo: string; reserva_reforzada: boolean } | { tipo: string; reserva_reforzada: boolean }[] | null
}

/**
 * Una fila por solicitud recibida en el período. Lanza `ExcedeTopeError` si trae más de TOPE_FILAS_EXPORTAR
 * (no se entrega nada parcial).
 */
export async function generarExcelSolicitudes(personal: Personal, f: FiltrosReporte, autoria: Autoria): Promise<ResultadoExcel> {
  const al = await alcancesDe(personal)
  const solicitudes = await solicitudesDelPeriodo<FilaExportable>(personal, f, {
    columnas: `${COLUMNAS_SOLICITUD_REPORTE},contacto_id,crm_contactos!crm_solicitudes_contacto_fkey(tipo,reserva_reforzada)`,
    tope: TOPE_FILAS_EXPORTAR,
    bloque: 'exportación',
  })

  const [catalogo, titulares, filtros] = await Promise.all([
    obtenerCatalogo(),
    titularesDe(solicitudes.map((s) => s.id)),
    nombresDeFiltros(f),
  ])
  const nombres = await nombresPersonal([...titulares.values()])
  const area = new Map(catalogo.areas.map((a) => [a.id, a.nombre]))
  const servicio = new Map(catalogo.servicios.map((s) => [s.id, s.nombre]))
  const ahora = Date.now()

  const inicios = await iniciosDeCalificacion(solicitudes.map((s) => s.id))

  const filas: ValorCelda[][] = solicitudes.map((s) => {
    const recepcion = Date.parse(s.fecha_recepcion)
    const respuesta = s.primera_respuesta_at ? Date.parse(s.primera_respuesta_at) : null
    const ev = sinObjetivo(s) ? null : evaluarObjetivo({ recepcion, primeraRespuesta: respuesta, urgencia: s.urgencia }, ahora)
    const contacto = Array.isArray(s.crm_contactos) ? (s.crm_contactos[0] ?? null) : s.crm_contactos
    const tipoVisible = contacto && contactoVisibleEn(al.contactos, { id: s.contacto_id, reserva_reforzada: contacto.reserva_reforzada })
    const titular = titulares.get(s.id)
    return [
      s.codigo,
      s.fecha_recepcion,
      ETIQUETA_CANAL[s.canal_origen] ?? s.canal_origen,
      s.area_principal_id ? (area.get(s.area_principal_id) ?? '') : '',
      s.servicio_id ? (servicio.get(s.servicio_id) ?? '') : '',
      ETIQUETA_URGENCIA_EXPORTAR[s.urgencia] ?? s.urgencia,
      ETIQUETA_ESTADO[s.estado as Estado] ?? s.estado,
      s.estado_at,
      siNo(s.reserva_reforzada),
      titular ? (nombres.get(titular) ?? '') : '',
      inicios.get(s.id) ?? null,
      s.primera_respuesta_at,
      // En horas; el libro lo guarda como [h]:mm (fracción de día).
      respuesta !== null ? horasAlMinuto(horasEntre(recepcion, respuesta)) : '',
      ev ? (ETIQUETA_OBJETIVO[ev.estado] ?? ev.estado) : '',
      s.asignada_at,
      s.cerrada_at,
      s.resultado_cierre ?? '',
      s.estado === 'descartada' ? (s.motivo_estado ?? '') : '',
      tipoVisible && contacto ? (ETIQUETA_TIPO_CONTACTO[contacto.tipo] ?? contacto.tipo) : '',
    ]
  })

  const archivo = crearLibro(libroSolicitudes(cabecera(NOMBRE_EXCEL.solicitudes, f, textoFiltros('general', filtros), autoria), filas))
  return { archivo, filas: filas.length }
}

// ─── Indicadores (Excel) y Reporte de gestión (PDF) ───────────────────────────

export type DatosGestion = {
  resumen: DatosResumen
  atencion: { actual: DatosAtencion; anterior: DatosAtencion }
  seguimiento: { actual: DatosSeguimiento; anterior: DatosSeguimiento }
  indicadores: { actual: IndicadoresPeriodo; anterior: IndicadoresPeriodo }
}

function indicadoresDe(cifras: DatosResumen['actual'], at: DatosAtencion, sg: DatosSeguimiento): IndicadoresPeriodo {
  return {
    recibidas: cifras.recibidas,
    con_propuesta: cifras.con_propuesta,
    contratadas: cifras.contratadas,
    conversion: cifras.conversion,
    a_tiempo: cifras.a_tiempo,
    citas_atendidas: at.citas.atendidas,
    citas_no_asistio: at.citas.no_asistio,
    asistencia: at.citas.pct_asistencia,
    en_calificacion: at.momentos.en_calificacion,
    contactadas: at.momentos.contactadas,
    espera_calificacion_h: at.momentos.espera_calificacion_h,
    calificacion_contacto_h: at.momentos.calificacion_contacto_h,
    asignacion_h: at.asignacion.horas.mediana,
    tareas_vencidas: sg.tareas.vencidas_pendientes,
    tareas_tarde: sg.tareas.completadas_tarde,
    plazos_vencidos: sg.tareas.plazos_juridicos_vencidos,
    cierres: sg.cierres.total,
    descartes: sg.descartes.total,
  }
}

/** Mismas funciones que las pestañas Resumen (cohorte), Atención y Seguimiento, para el período y el anterior. */
export async function datosGestion(personal: Personal, f: FiltrosReporte, periodo: PeriodoResuelto): Promise<DatosGestion> {
  const fAnterior: FiltrosReporte = { ...f, desde: periodo.anterior.desde, hasta: periodo.anterior.hasta }
  const [resumen, atActual, atAnterior, sgActual, sgAnterior] = await Promise.all([
    datosResumen(personal, f, periodo),
    datosAtencion(personal, f),
    datosAtencion(personal, fAnterior),
    datosSeguimiento(personal, f),
    datosSeguimiento(personal, fAnterior),
  ])
  return {
    resumen,
    atencion: { actual: atActual, anterior: atAnterior },
    seguimiento: { actual: sgActual, anterior: sgAnterior },
    indicadores: {
      actual: indicadoresDe(resumen.actual, atActual, sgActual),
      anterior: indicadoresDe(resumen.anterior, atAnterior, sgAnterior),
    },
  }
}

export async function generarExcelIndicadores(personal: Personal, f: FiltrosReporte, periodo: PeriodoResuelto, autoria: Autoria): Promise<ResultadoExcel> {
  const [d, filtros] = await Promise.all([datosGestion(personal, f, periodo), nombresDeFiltros(f)])
  const cab = cabecera(NOMBRE_EXCEL.indicadores, f, textoFiltros('general', filtros), autoria)
  return { archivo: crearLibro(libroIndicadores(cab, d.indicadores.actual, d.indicadores.anterior, d.atencion.actual.momentos.atrasadas)), filas: TOTAL_INDICADORES }
}

// ─── Equipo (Excel) ───────────────────────────────────────────────────────────

/** Solo Dirección (la ruta lo comprueba con `veReporteEquipo`). Sin filtro de responsable. */
export async function generarExcelEquipo(personal: Personal, f: FiltrosReporte, autoria: Autoria): Promise<ResultadoExcel & { personas: number }> {
  const sinResponsable: FiltrosReporte = { ...f, responsable: undefined }
  const [{ filas: equipo }, filtros] = await Promise.all([datosEquipo(personal, sinResponsable), nombresDeFiltros(sinResponsable)])
  const cab = cabecera(NOMBRE_EXCEL.equipo, sinResponsable, textoFiltros('equipo', filtros), autoria)
  return { archivo: crearLibro(libroEquipo(cab, equipo as FilaEquipo[], etiquetaRol)), filas: equipo.length, personas: equipo.length }
}
