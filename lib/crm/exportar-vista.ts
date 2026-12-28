// Exportaciones de Reportes (Excel y PDF): funciones PURAS, sin base de datos ni React, para los textos
// comunes (período, filtros, «Generado…», comparaciones) y la definición de cada libro de Excel (columnas,
// tipos y filas). El archivo .xlsx lo arma lib/crm/xlsx.ts. Sin imports en tiempo de ejecución: se prueban
// fuera del proyecto con Node.
import type { Atrasada } from '@/lib/crm/objetivos'
import type { ColumnaLibro, DefinicionLibro, FilaLibro, ValorCelda } from '@/lib/crm/xlsx'

const ZONA = 'America/Guayaquil'
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** Cabecera común de los libros: título, período en palabras, filtros y quién lo generó. */
export type CabeceraLibro = {
  titulo: string
  /** «1 al 3 de diciembre de 2026». */
  periodo: string
  filtros: string
  generado: Date
  por: string
}

const metaDe = (c: CabeceraLibro): [string, string][] => [
  ['Período', c.periodo],
  ['Filtros', c.filtros],
  ['Generado', `${fechaHoraDmy(c.generado.toISOString())}, ${c.por}`],
]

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
export function fechaDmy(fecha: string): string {
  const [y, m, d] = fecha.split('-')
  return `${d}/${m}/${y}`
}

/** Instante → «03/12/2026 12:40» en Guayaquil; vacío si no hay. */
export function fechaHoraDmy(iso: string | null | undefined): string {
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
/** 'csv' solo en registros antiguos de la bitácora (antes de pasar a Excel). */
export type FormatoExportacion = 'pdf' | 'xlsx' | 'csv'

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

/** solicitudes_2026-11-01_a_2026-11-30.xlsx */
export const nombreArchivo = (tipo: 'solicitudes' | 'indicadores' | 'equipo', desde: string, hasta: string) => `${ARCHIVO[tipo]}_${desde}_a_${hasta}.xlsx`

/** Nombre de cada libro de Excel en el menú y en el Historial. */
export const NOMBRE_EXCEL: Record<'solicitudes' | 'indicadores' | 'equipo', string> = {
  solicitudes: 'Detalle de solicitudes',
  indicadores: 'Indicadores',
  equipo: 'Equipo',
}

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

/** Mensaje cuando el período supera el tope (Excel y página de impresión dicen lo mismo). */
export const mensajeTopeExportacion = (tope: number) => `El período trae más de ${tope} solicitudes. Acorta el período o agrega filtros.`

/**
 * Línea del Historial: «Reporte de gestión (PDF), 120 filas», «Detalle de solicitudes (Excel), 5 filas». Los
 * registros antiguos en CSV siguen leyéndose («… para Excel (CSV)»); sin `tipo`, son el detalle de solicitudes.
 */
export function lineaExportacion(detalle: { formato?: unknown; tipo?: unknown; filas?: unknown; personas?: unknown }): string {
  const formato = detalle.formato === 'pdf' || detalle.formato === 'xlsx' ? detalle.formato : 'csv'
  const tipo = (typeof detalle.tipo === 'string' && detalle.tipo in TITULO_EXPORTACION ? detalle.tipo : 'solicitudes') as TipoExportacion
  const excel = tipo === 'solicitudes' || tipo === 'indicadores' || tipo === 'equipo'
  const nombre = formato === 'xlsx' && excel
    ? `${NOMBRE_EXCEL[tipo]} (Excel)`
    : formato === 'csv' && excel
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
export const COLUMNAS_SOLICITUDES: ColumnaLibro[] = [
  { titulo: 'Código', tipo: 'texto' },
  { titulo: 'Recibida', tipo: 'fechaHora' },
  { titulo: 'Canal', tipo: 'texto' },
  { titulo: 'Área', tipo: 'texto' },
  { titulo: 'Servicio', tipo: 'texto' },
  { titulo: 'Urgencia', tipo: 'texto' },
  { titulo: 'Estado', tipo: 'texto' },
  { titulo: 'Estado desde', tipo: 'fechaHora' },
  { titulo: 'Reservado', tipo: 'texto' },
  { titulo: 'Titular', tipo: 'texto' },
  { titulo: 'Inicio de calificación', tipo: 'fechaHora' },
  { titulo: 'Primer contacto', tipo: 'fechaHora' },
  { titulo: 'Horas hasta el primer contacto', tipo: 'duracion' },
  { titulo: 'Objetivo de primer contacto', tipo: 'texto' },
  { titulo: 'Asignada', tipo: 'fechaHora' },
  { titulo: 'Cerrada', tipo: 'fechaHora' },
  { titulo: 'Resultado del cierre', tipo: 'texto' },
  { titulo: 'Motivo de descarte', tipo: 'texto' },
  { titulo: 'Tipo de contacto', tipo: 'texto' },
]

/** Libro del detalle: una fila por solicitud (las fechas van como instantes ISO; el libro las pasa a Guayaquil). */
export function libroSolicitudes(cab: CabeceraLibro, filas: ValorCelda[][]): DefinicionLibro {
  return { hoja: 'Solicitudes', titulo: cab.titulo, meta: metaDe(cab), columnas: COLUMNAS_SOLICITUDES, filas }
}

// ─── Indicadores ────────────────────────────────────────────────────────────

/** Cifras de un período, tal como las calculan las pestañas (null = sin datos). Porcentajes de 0 a 100. */
export type IndicadoresPeriodo = {
  recibidas: number
  con_propuesta: number
  contratadas: number
  conversion: number | null
  a_tiempo: number | null
  citas_atendidas: number
  citas_no_asistio: number
  asistencia: number | null
  en_calificacion: number
  contactadas: number
  espera_calificacion_h: number | null
  calificacion_contacto_h: number | null
  asignacion_h: number | null
  tareas_vencidas: number
  tareas_tarde: number
  plazos_vencidos: number
  cierres: number
  descartes: number
}

type Unidad = 'cantidad' | 'porcentaje' | 'horas'

const SECCIONES: { seccion: string; indicadores: { nombre: string; clave: keyof IndicadoresPeriodo; unidad: Unidad }[] }[] = [
  {
    seccion: 'Resumen',
    indicadores: [
      { nombre: 'Solicitudes recibidas', clave: 'recibidas', unidad: 'cantidad' },
      { nombre: 'Con propuesta enviada', clave: 'con_propuesta', unidad: 'cantidad' },
      { nombre: 'Contratadas', clave: 'contratadas', unidad: 'cantidad' },
      { nombre: 'Conversión', clave: 'conversion', unidad: 'porcentaje' },
      { nombre: 'Llegaron a calificación', clave: 'en_calificacion', unidad: 'cantidad' },
      { nombre: 'Contactadas', clave: 'contactadas', unidad: 'cantidad' },
      { nombre: 'Contactadas dentro de 24 h (críticas: 60 min)', clave: 'a_tiempo', unidad: 'porcentaje' },
    ],
  },
  {
    seccion: 'Atención',
    indicadores: [
      { nombre: 'Citas atendidas', clave: 'citas_atendidas', unidad: 'cantidad' },
      { nombre: 'Citas en que el cliente no asistió', clave: 'citas_no_asistio', unidad: 'cantidad' },
      { nombre: 'Asistencia a citas', clave: 'asistencia', unidad: 'porcentaje' },
      { nombre: 'Espera promedio de recibida a inicio de calificación (horas)', clave: 'espera_calificacion_h', unidad: 'horas' },
      { nombre: 'Espera promedio de calificación a primer contacto (horas)', clave: 'calificacion_contacto_h', unidad: 'horas' },
      { nombre: 'Tiempo habitual de asignación (horas)', clave: 'asignacion_h', unidad: 'horas' },
    ],
  },
  {
    seccion: 'Seguimiento',
    indicadores: [
      { nombre: 'Tareas vencidas sin completar', clave: 'tareas_vencidas', unidad: 'cantidad' },
      { nombre: 'Tareas completadas tarde', clave: 'tareas_tarde', unidad: 'cantidad' },
      { nombre: 'Plazos jurídicos vencidos', clave: 'plazos_vencidos', unidad: 'cantidad' },
      { nombre: 'Casos cerrados', clave: 'cierres', unidad: 'cantidad' },
      { nombre: 'Solicitudes descartadas', clave: 'descartes', unidad: 'cantidad' },
    ],
  },
]

export const COLUMNAS_INDICADORES: ColumnaLibro[] = [
  { titulo: 'Indicador', tipo: 'texto' },
  { titulo: 'Período', tipo: 'entero' },
  { titulo: 'Período anterior', tipo: 'entero' },
  { titulo: 'Diferencia', tipo: 'entero', signo: true },
]

const redondear2 = (n: number) => Math.round(n * 100) / 100

/**
 * Regla única para los tiempos de las exportaciones (PDF y Excel): un tiempo mayor que 0 y menor que un minuto
 * cuenta como 1 minuto; cualquier otro se redondea al minuto. Devuelve minutos enteros.
 */
export function minutosRedondeados(horas: number): number {
  const minutos = horas * 60
  if (minutos > 0 && minutos < 1) return 1
  return Math.round(minutos)
}

/** Horas con la regla de `minutosRedondeados` (el libro las guarda como [h]:mm). */
export const horasAlMinuto = (horas: number) => minutosRedondeados(horas) / 60

/** Valor según la unidad: porcentajes como fracción (40 → 0,4); horas redondeadas al minuto (el libro las guarda como [h]:mm). */
function valorIndicador(n: number | null, unidad: Unidad): number | null {
  if (n === null) return null
  if (unidad === 'porcentaje') return n / 100
  if (unidad === 'horas') return horasAlMinuto(n)
  return n
}

const TIPO_UNIDAD = { cantidad: 'entero', porcentaje: 'porcentaje', horas: 'duracion' } as const

/** Filas del libro de indicadores: una fila de sección y debajo sus indicadores (Indicador, Período, Anterior, Diferencia). */
export function filasIndicadores(actual: IndicadoresPeriodo, anterior: IndicadoresPeriodo): FilaLibro[] {
  const filas: FilaLibro[] = []
  for (const s of SECCIONES) {
    filas.push({ seccion: s.seccion })
    for (const i of s.indicadores) {
      const tipo = TIPO_UNIDAD[i.unidad]
      const a = valorIndicador(actual[i.clave], i.unidad)
      const b = valorIndicador(anterior[i.clave], i.unidad)
      const dif = a === null || b === null ? null : i.unidad === 'porcentaje' ? Math.round((a - b) * 100) / 100 : i.unidad === 'horas' ? Math.round((a - b) * 60) / 60 : redondear2(a - b)
      filas.push([i.nombre, { valor: a, tipo }, { valor: b, tipo }, { valor: dif, tipo }])
    }
  }
  return filas
}

/** Cuántas cifras trae el libro de indicadores (sin contar las filas de sección). */
export const TOTAL_INDICADORES = SECCIONES.reduce((s, x) => s + x.indicadores.length, 0)

export function libroIndicadores(cab: CabeceraLibro, actual: IndicadoresPeriodo, anterior: IndicadoresPeriodo, atrasadas: Atrasada[]): DefinicionLibro {
  return {
    hoja: 'Indicadores', titulo: cab.titulo, meta: metaDe(cab), columnas: COLUMNAS_INDICADORES, filas: filasIndicadores(actual, anterior),
    // Segunda hoja: quienes esperaron más del plazo para el primer contacto.
    extra: {
      hoja: 'Fuera de plazo', titulo: 'Esperaron más del plazo (24 h; críticas, 60 min)', meta: metaDe(cab),
      columnas: [
        { titulo: 'Código', tipo: 'texto' }, { titulo: 'Urgencia', tipo: 'texto' },
        { titulo: 'Horas de espera', tipo: 'duracion' }, { titulo: 'Ya contactada', tipo: 'texto' },
      ],
      filas: atrasadas.map((a) => [a.codigo, ETIQUETA_URGENCIA_EXPORTAR[a.urgencia] ?? a.urgencia, horasAlMinuto(a.horas), a.contactada ? 'Sí' : 'No']),
    },
  }
}

// ─── Equipo ─────────────────────────────────────────────────────────────────

export const COLUMNAS_EQUIPO: ColumnaLibro[] = [
  { titulo: 'Persona', tipo: 'texto' },
  { titulo: 'Rol', tipo: 'texto' },
  { titulo: 'Asignados', tipo: 'entero' },
  { titulo: 'Cerrados', tipo: 'entero' },
  { titulo: 'Activos hoy', tipo: 'entero' },
  { titulo: 'Capacidad', tipo: 'entero' },
  { titulo: 'Ocupación', tipo: 'porcentaje' },
  { titulo: 'Citas atendidas', tipo: 'entero' },
  { titulo: 'Citas concluidas', tipo: 'entero' },
  { titulo: 'Tareas vencidas', tipo: 'entero' },
  { titulo: 'Materia principal', tipo: 'texto' },
]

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

const SIN_LIMITE = 'Sin límite'

/**
 * Libro del equipo, por nombre, con fila Total. Capacidad y ocupación dicen «Sin límite» cuando no hay; en el
 * Total, la ocupación es la del equipo (solo quien tiene capacidad definida).
 */
export function libroEquipo(cab: CabeceraLibro, filas: FilaEquipoExportar[], etiquetaRol: (rol: string) => string): DefinicionLibro {
  const orden = [...filas].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  const suma = (k: 'asignados' | 'cerrados' | 'activos' | 'citasAtendidas' | 'citasConcluidas' | 'tareasVencidas') => filas.reduce((s, f) => s + f[k], 0)
  const conLimite = filas.filter((f) => f.capacidad !== null && f.capacidad > 0)
  const capacidad = conLimite.reduce((s, f) => s + (f.capacidad ?? 0), 0)
  const activosConLimite = conLimite.reduce((s, f) => s + f.activos, 0)
  return {
    hoja: 'Equipo',
    titulo: cab.titulo,
    meta: metaDe(cab),
    columnas: COLUMNAS_EQUIPO,
    filas: orden.map((f) => {
      const oc = ocupacionPct(f.activos, f.capacidad)
      return [
        f.nombre, etiquetaRol(f.rol), f.asignados, f.cerrados, f.activos, f.capacidad && f.capacidad > 0 ? f.capacidad : SIN_LIMITE,
        oc === null ? SIN_LIMITE : oc / 100, f.citasAtendidas, f.citasConcluidas, f.tareasVencidas, f.materia ?? '',
      ]
    }),
    filaTotal: [
      'Total', '', suma('asignados'), suma('cerrados'), suma('activos'), capacidad > 0 ? capacidad : SIN_LIMITE,
      capacidad > 0 ? Math.round((activosConLimite / capacidad) * 100) / 100 : SIN_LIMITE,
      suma('citasAtendidas'), suma('citasConcluidas'), suma('tareasVencidas'), '',
    ],
  }
}
