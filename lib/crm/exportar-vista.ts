// Exportaciones de Reportes (CSV y PDF): funciones PURAS, sin base de datos ni React, para armar los
// archivos y los textos comunes (período, filtros, «Generado el…», comparaciones). Sin imports en tiempo de
// ejecución: se prueban fuera del proyecto con Node.
//
// CSV:
//   - UTF-8 con BOM y separador punto y coma: Excel en español usa `;` como separador de lista; sin la línea
//     `sep=;` (haría que Excel ignorara el BOM y estropeara las tildes). Decimales con coma.
//   - Contra la inyección de fórmulas, toda celda que empiece con = + - @ tabulación o retorno de carro lleva
//     un apóstrofo delante (los números negativos no: se escriben como número).
//   - Bloque de cabecera (marca, título, período, filtros y quién lo generó), una línea vacía y la tabla.
//   - Los números siguen siendo números; la unidad va en el nombre de la columna.

const ZONA = 'America/Guayaquil'
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

export const SEPARADOR_CSV = ';'
export const BOM = '﻿'

// ─── Celdas y archivo ───────────────────────────────────────────────────────

/** Una celda: los números van tal cual (con coma decimal); el texto con `'` si parece fórmula y entre comillas si hace falta. */
export function celdaCsv(valor: unknown): string {
  if (typeof valor === 'number') return Number.isFinite(valor) ? numeroCsv(valor) : ''
  let s = valor === null || valor === undefined ? '' : String(valor)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  if (/[;"\r\n]/.test(s)) s = `"${s.replace(/"/g, '""')}"`
  return s
}

export const filaCsv = (celdas: readonly unknown[]) => celdas.map(celdaCsv).join(SEPARADOR_CSV)

/** Número con coma decimal: enteros tal cual; con decimales, hasta `decimales` (sin ceros sobrantes). */
export function numeroCsv(n: number, decimales = 2): string {
  if (Number.isInteger(n)) return String(n)
  const t = n.toFixed(decimales).replace(/\.?0+$/, '')
  return t.replace('.', ',')
}

export type CabeceraExportacion = {
  titulo: string
  desde: string
  hasta: string
  filtros: string
  generado: Date
  por: string
}

/** Archivo completo: BOM, bloque de cabecera, línea vacía, columnas y filas (CRLF). */
export function ensamblarCsv(cab: CabeceraExportacion, columnas: readonly string[], filas: readonly (readonly unknown[])[]): string {
  const lineas = [
    filaCsv(['Imperium Iuris', cab.titulo]),
    filaCsv(['Período', `${fechaCsv(cab.desde)} a ${fechaCsv(cab.hasta)}`]),
    filaCsv(['Filtros', cab.filtros]),
    filaCsv(['Generado', fechaHoraCsv(cab.generado.toISOString()), cab.por]),
    '',
    filaCsv(columnas),
    ...filas.map(filaCsv),
  ]
  return BOM + lineas.join('\r\n') + '\r\n'
}

// ─── Fechas ─────────────────────────────────────────────────────────────────

const formatoPartes = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

function partesDe(iso: string) {
  const p = formatoPartes.formatToParts(new Date(iso))
  const get = (t: string) => p.find((x) => x.type === t)?.value ?? ''
  return { y: get('year'), m: get('month'), d: get('day'), h: get('hour'), min: get('minute') }
}

/** 2026-11-01 → 01/11/2026. */
export function fechaCsv(fecha: string): string {
  const [y, m, d] = fecha.split('-')
  return `${d}/${m}/${y}`
}

/** Instante → «03/12/2026 12:40» en Guayaquil; vacío si no hay. */
export function fechaHoraCsv(iso: string | null | undefined): string {
  if (!iso) return ''
  const p = partesDe(iso)
  return `${p.d}/${p.m}/${p.y} ${p.h}:${p.min}`
}

/** «3 de diciembre de 2026, 12:40» (Guayaquil). */
export function fechaHoraLarga(instante: Date): string {
  const p = partesDe(instante.toISOString())
  return `${Number(p.d)} de ${MESES[Number(p.m) - 1]} de ${p.y}, ${p.h}:${p.min}`
}

// ─── Textos comunes ─────────────────────────────────────────────────────────

export type TipoExportacion = 'gestion' | 'indicadores' | 'solicitudes' | 'equipo' | 'persona'
export type FormatoExportacion = 'pdf' | 'csv'

export type NombresFiltros = { area?: string | null; canal?: string | null; responsable?: string | null }

/**
 * Texto de los filtros aplicados.
 *   - General: «Todas las áreas, canales y responsables» o «Área: Penal, todos los canales, responsable: Ana Pérez».
 *   - Equipo (sin responsable): «Todas las áreas y canales» o «Área: Penal, todos los canales».
 *   - Persona: «Solo el período».
 */
export function textoFiltros(alcance: 'general' | 'equipo' | 'persona', n: NombresFiltros): string {
  if (alcance === 'persona') return 'Solo el período'
  const conResponsable = alcance === 'general'
  if (!n.area && !n.canal && !(conResponsable && n.responsable)) {
    return conResponsable ? 'Todas las áreas, canales y responsables' : 'Todas las áreas y canales'
  }
  const partes = [
    n.area ? `área: ${n.area}` : 'todas las áreas',
    n.canal ? `canal: ${n.canal}` : 'todos los canales',
    ...(conResponsable ? [n.responsable ? `responsable: ${n.responsable}` : 'todos los responsables'] : []),
  ]
  const t = partes.join(', ')
  return t.charAt(0).toUpperCase() + t.slice(1)
}

const ARCHIVO: Record<'solicitudes' | 'indicadores' | 'equipo', string> = { solicitudes: 'solicitudes', indicadores: 'indicadores', equipo: 'equipo' }

/** solicitudes_2026-11-01_a_2026-11-30.csv */
export const nombreArchivo = (tipo: 'solicitudes' | 'indicadores' | 'equipo', desde: string, hasta: string) => `${ARCHIVO[tipo]}_${desde}_a_${hasta}.csv`

export const TITULO_EXPORTACION: Record<TipoExportacion, string> = {
  gestion: 'Reporte de gestión',
  indicadores: 'Indicadores',
  solicitudes: 'Detalle de solicitudes',
  equipo: 'Reporte del equipo',
  persona: 'Ficha de la persona',
}

/** Título de la pestaña del PDF (nombre sugerido del archivo): «Reporte de gestión 2026-11-01 a 2026-11-30». */
export function tituloDocumento(tipo: 'gestion' | 'equipo' | 'persona', desde: string, hasta: string, persona?: string): string {
  const base = tipo === 'persona' && persona ? `Ficha de ${persona}` : TITULO_EXPORTACION[tipo]
  return `${base} ${desde} a ${hasta}`
}

/** Mensaje cuando el período supera el tope (CSV y página de impresión dicen lo mismo). */
export const mensajeTopeExportacion = (tope: number) => `El período trae más de ${tope} solicitudes. Acorta el período o agrega filtros.`

/** Línea del Historial: «Reporte de gestión (PDF), 120 filas». Sin `tipo` (registros antiguos): detalle en CSV. */
export function lineaExportacion(detalle: { formato?: unknown; tipo?: unknown; filas?: unknown; personas?: unknown }): string {
  const formato = detalle.formato === 'pdf' ? 'pdf' : 'csv'
  const tipo = (typeof detalle.tipo === 'string' && detalle.tipo in TITULO_EXPORTACION ? detalle.tipo : 'solicitudes') as TipoExportacion
  const nombre = formato === 'csv' && tipo !== 'gestion' && tipo !== 'persona'
    ? `${TITULO_EXPORTACION[tipo]} para Excel (CSV)`
    : `${TITULO_EXPORTACION[tipo]} (PDF)`
  const cuenta = typeof detalle.personas === 'number'
    ? `${detalle.personas.toLocaleString('es-EC')} ${detalle.personas === 1 ? 'persona' : 'personas'}`
    : typeof detalle.filas === 'number'
      // La ficha cuenta sus casos activos: «1 caso», «12 casos».
      ? `${detalle.filas.toLocaleString('es-EC')} ${tipo === 'persona' ? (detalle.filas === 1 ? 'caso' : 'casos') : (detalle.filas === 1 ? 'fila' : 'filas')}`
      : null
  return cuenta ? `${nombre}, ${cuenta}` : nombre
}

/**
 * Comparación para el PDF: «+4 frente a octubre», «−3 puntos frente al mismo tramo de noviembre»,
 * «Igual que octubre», «Sin datos para comparar». Se comparan valores redondeados.
 */
export function compararPdf(actual: number | null, anterior: number | null, o: { contra: string; frente: string; unidad: 'cantidad' | 'puntos' }): string {
  if (actual === null || anterior === null) return 'Sin datos para comparar'
  const dif = Math.round(actual) - Math.round(anterior)
  if (dif === 0) return `Igual ${o.contra}`
  const n = Math.abs(dif)
  const unidad = o.unidad === 'puntos' ? ` ${n === 1 ? 'punto' : 'puntos'}` : ''
  return `${dif > 0 ? '+' : '−'}${n}${unidad} ${o.frente}`
}

// ─── Etiquetas ──────────────────────────────────────────────────────────────

export const ETIQUETA_CANAL: Record<string, string> = {
  web: 'Sitio web', cita: 'Reserva de cita', chat: 'Chat', correo: 'Correo', whatsapp: 'WhatsApp',
  llamada: 'Llamada', presencial: 'Presencial', referido: 'Referido',
}
export const ETIQUETA_URGENCIA_EXPORTAR: Record<string, string> = { critica: 'Crítica', alta: 'Alta', media: 'Media', ordinaria: 'Ordinaria' }
export const ETIQUETA_OBJETIVO: Record<string, string> = { cumplido: 'Cumplido', incumplido: 'Incumplido', en_curso: 'En curso' }
export const ETIQUETA_TIPO_CONTACTO: Record<string, string> = { persona: 'Persona', empresa: 'Empresa' }

export const siNo = (v: boolean) => (v ? 'Sí' : 'No')

// ─── Detalle de solicitudes ─────────────────────────────────────────────────

/** Columnas del detalle, en orden. Cada una está justificada en docs/E6_PRUEBAS_CRM.md. */
export const COLUMNAS_SOLICITUDES = [
  'Código', 'Recibida', 'Canal', 'Área', 'Servicio', 'Urgencia', 'Estado', 'Estado desde', 'Reservado', 'Titular',
  'Primera respuesta', 'Primera respuesta (h hábiles)', 'Objetivo de primer contacto', 'Asignada', 'Cerrada',
  'Resultado del cierre', 'Motivo de descarte', 'Tipo de contacto',
] as const

// ─── Indicadores ────────────────────────────────────────────────────────────

export const COLUMNAS_INDICADORES = ['Sección', 'Indicador', 'Período', 'Período anterior'] as const

/** Cifras de un período, tal como las calculan las pestañas (null = sin datos). */
export type IndicadoresPeriodo = {
  recibidas: number
  con_propuesta: number
  contratadas: number
  conversion: number | null
  a_tiempo: number | null
  citas_atendidas: number
  citas_no_asistio: number
  asistencia: number | null
  primera_respuesta_h: number | null
  asignacion_h: number | null
  tareas_vencidas: number
  tareas_tarde: number
  plazos_vencidos: number
  cierres: number
  descartes: number
}

const INDICADORES: { seccion: string; nombre: string; clave: keyof IndicadoresPeriodo }[] = [
  { seccion: 'Resumen', nombre: 'Solicitudes recibidas', clave: 'recibidas' },
  { seccion: 'Resumen', nombre: 'Con propuesta enviada', clave: 'con_propuesta' },
  { seccion: 'Resumen', nombre: 'Contratadas', clave: 'contratadas' },
  { seccion: 'Resumen', nombre: 'Conversión (%)', clave: 'conversion' },
  { seccion: 'Resumen', nombre: 'Primer contacto a tiempo (%)', clave: 'a_tiempo' },
  { seccion: 'Atención', nombre: 'Citas atendidas', clave: 'citas_atendidas' },
  { seccion: 'Atención', nombre: 'Citas en que el cliente no asistió', clave: 'citas_no_asistio' },
  { seccion: 'Atención', nombre: 'Asistencia a citas (%)', clave: 'asistencia' },
  { seccion: 'Atención', nombre: 'Tiempo habitual de primera respuesta (h hábiles)', clave: 'primera_respuesta_h' },
  { seccion: 'Atención', nombre: 'Tiempo habitual de asignación (h)', clave: 'asignacion_h' },
  { seccion: 'Seguimiento', nombre: 'Tareas vencidas sin completar', clave: 'tareas_vencidas' },
  { seccion: 'Seguimiento', nombre: 'Tareas completadas tarde', clave: 'tareas_tarde' },
  { seccion: 'Seguimiento', nombre: 'Plazos jurídicos vencidos', clave: 'plazos_vencidos' },
  { seccion: 'Seguimiento', nombre: 'Casos cerrados', clave: 'cierres' },
  { seccion: 'Seguimiento', nombre: 'Solicitudes descartadas', clave: 'descartes' },
]

/** Una fila por cifra: Sección, Indicador, Período, Período anterior (vacío si no hay datos). */
export function filasIndicadores(actual: IndicadoresPeriodo, anterior: IndicadoresPeriodo): (string | number)[][] {
  const v = (n: number | null) => (n === null ? '' : Math.round(n * 100) / 100)
  return INDICADORES.map((i) => [i.seccion, i.nombre, v(actual[i.clave]), v(anterior[i.clave])])
}

// ─── Equipo ─────────────────────────────────────────────────────────────────

export const COLUMNAS_EQUIPO = [
  'Persona', 'Rol', 'Asignados', 'Cerrados', 'Activos hoy', 'Capacidad', 'Ocupación (%)', 'Citas atendidas',
  'Citas concluidas', 'Tareas vencidas', 'Materia principal',
] as const

export type FilaEquipoExportar = {
  nombre: string
  rol: string
  asignados: number
  cerrados: number
  activos: number
  capacidad: number | null
  citasAtendidas: number
  citasConcluidas: number
  tareasVencidas: number
  materia: string | null
}

/** Ocupación en % (activos / capacidad); null sin límite. */
export const ocupacionPct = (activos: number, capacidad: number | null) => (capacidad && capacidad > 0 ? Math.round((activos / capacidad) * 100) : null)

/** Filas del CSV del equipo, por nombre. Capacidad y ocupación vacías si no hay límite. */
export function filasEquipo(filas: FilaEquipoExportar[], etiquetaRol: (rol: string) => string): (string | number)[][] {
  return [...filas]
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    .map((f) => [
      f.nombre, etiquetaRol(f.rol), f.asignados, f.cerrados, f.activos, f.capacidad ?? '', ocupacionPct(f.activos, f.capacidad) ?? '',
      f.citasAtendidas, f.citasConcluidas, f.tareasVencidas, f.materia ?? '',
    ])
}
