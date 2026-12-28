// Constantes del módulo CRM (E6).
export const ZONA_HORARIA = 'America/Guayaquil'
/** Guayaquil no tiene cambio de horario: siempre UTC-5. */
export const DESFASE_GUAYAQUIL = '-05:00'

/** Carga progresiva de listados. */
export const LIMITE_LISTADO = 30
export const LIMITE_LISTADO_MAX = 50

/** Cuenta bloqueada en Auth al desactivar a una persona (≈100 años). */
export const BAN_DESACTIVADO = '876000h'

// ─── Agenda (Entrega 4) ─────────────────────────────────────────────────────

/** R-34: la consulta dura 60 min. El formulario no deja cambiarla por ahora (la base admite 15–480). */
export const DURACION_CITA_MIN = 60
/** 11.1 paso 2: inicios posibles cada 30 min dentro de cada franja. */
export const PASO_DISPONIBILIDAD_MIN = 30
/** 11.1 paso 4: no se ofrece una hora que empiece antes de ahora + 60 min. */
export const ANTELACION_MINIMA_MIN = 60
/** Rango máximo de una consulta de disponibilidad. */
export const MAX_DIAS_DISPONIBILIDAD = 31

// ─── Control (Entrega 5) ────────────────────────────────────────────────────

/**
 * R-43: plazo desde que se recibe una solicitud hasta el primer contacto con el cliente, en minutos CORRIDOS
 * (fines de semana y feriados cuentan). Es el único lugar donde se define.
 */
export const PLAZO_PRIMER_CONTACTO_MIN = 24 * 60
/** Excepción: las solicitudes de urgencia crítica. */
export const PLAZO_PRIMER_CONTACTO_CRITICA_MIN = 60
export const OBJETIVOS_PRIMER_CONTACTO = {
  critica: PLAZO_PRIMER_CONTACTO_CRITICA_MIN,
  alta: PLAZO_PRIMER_CONTACTO_MIN,
  media: PLAZO_PRIMER_CONTACTO_MIN,
  ordinaria: PLAZO_PRIMER_CONTACTO_MIN,
} as const

/** Período máximo de un reporte o exportación (días, ambos extremos incluidos). */
export const MAX_DIAS_REPORTE = 366
/** Tope de filas por conjunto de datos en reportes y exportación: si se supera, 422 (nunca resultados parciales). */
export const TOPE_FILAS_REPORTE = 5000
export const TOPE_FILAS_EXPORTAR = 5000
/** Tablero: tope de solicitudes evaluadas para los objetivos de atención. */
export const TOPE_OBJETIVOS_TABLERO = 500
/** Casos activos que lee la vista ejecutiva del tablero; si hay más, no se muestran números. */
export const TOPE_ACTIVOS_EJECUTIVA = 3000

/** Casos como titular que trae por defecto la ficha de un asociado nuevo (editable; vacío = sin límite). */
export const CAPACIDAD_ASOCIADO_DEFECTO = 10
