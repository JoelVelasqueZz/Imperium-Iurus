// Presentación de la bitácora (solo lectura): etiquetas legibles y líneas «Campo: antes → después».
// Lo que se guarda en crm_bitacora no cambia; esto solo prepara el texto que se muestra en pantalla.
import { supabase } from '@/lib/supabase'
import { ETIQUETA_ESTADO } from '@/lib/crm/estados'
import { ETIQUETA_CANAL_ORIGEN, ETIQUETA_IDENTIFICACION, ETIQUETA_MODALIDAD, ETIQUETA_PREFERENCIA } from '@/lib/crm/etiquetas'
import { ETIQUETA_ESTADO_CITA, ETIQUETA_ORIGEN_CANCELACION } from '@/lib/crm/citas'
import { fechaDmy, lineaExportacion } from '@/lib/crm/exportar-vista'

type Valores = Record<string, unknown> | null | undefined

/** Campos cuyo valor guardado es una clave: en el historial se muestra su etiqueta. */
const ETIQUETAS_DE_CAMPO: Record<string, Record<string, string>> = {
  urgencia: { critica: 'Crítica', alta: 'Alta', media: 'Media', ordinaria: 'Ordinaria' },
  modalidad: ETIQUETA_MODALIDAD,
  canal_origen: ETIQUETA_CANAL_ORIGEN,
  canal_primer_contacto: ETIQUETA_CANAL_ORIGEN,
  tipo_identificacion: ETIQUETA_IDENTIFICACION,
  preferencia_comunicacion: ETIQUETA_PREFERENCIA,
}

const ETIQUETA_ENTIDAD: Record<string, string> = {
  crm_personal: 'Personal',
  crm_solicitudes: 'Solicitud',
  crm_contactos: 'Contacto',
  citas: 'Cita',
  crm_notificaciones: 'Avisos',
}

const cap = (t: string) => t.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())

/** Etiqueta de cada acción de la bitácora (una por valor del CHECK de M4). Filtro y listado usan este mapa. */
export const ETIQUETA_ACCION: Record<string, string> = {
  crear: 'Crear',
  actualizar: 'Actualizar',
  cambiar_estado: 'Cambiar estado',
  revisar_conflicto: 'Revisar conflicto',
  proponer_asignacion: 'Proponer asignación',
  aprobar_asignacion: 'Aprobar asignación',
  confirmar_asignacion: 'Confirmar asignación',
  rechazar_asignacion: 'Rechazar asignación',
  reasignar: 'Reasignar',
  autorizar_capacidad: 'Autorizar capacidad',
  fusionar: 'Fusionar',
  descartar_duplicado: 'Descartar duplicado',
  cerrar: 'Cerrar',
  reabrir: 'Reabrir',
  agendar_cita: 'Agendar cita',
  reagendar_cita: 'Reagendar cita',
  cancelar_cita: 'Cancelar cita',
  verificar_plazo: 'Verificar plazo',
  exportar: 'Exportar',
  ver_reservado: 'Ver caso reservado',
  acceso_excepcional: 'Acceso excepcional',
  crear_usuario: 'Crear usuario',
  cambiar_rol: 'Cambiar rol',
  desactivar_usuario: 'Desactivar usuario',
  reactivar_usuario: 'Reactivar usuario',
}

export const etiquetaAccion = (accion: string) => ETIQUETA_ACCION[accion] ?? cap(accion)

export const etiquetaEntidad = (entidad: string) => ETIQUETA_ENTIDAD[entidad] ?? cap(entidad.replace(/^crm_/, ''))

/** «Actualizar» sobre una cita que pasa a confirmada se muestra como «Confirmar cita» (solo en pantalla). */
export function etiquetaAccionVista(accion: string, entidad: string, despues: Valores, detalle?: Valores): string {
  if (entidad === 'crm_notificaciones' && typeof detalle?.marcadas_leidas === 'number') return `Avisos marcados como leídos: ${detalle.marcadas_leidas}`
  if (entidad === 'citas' && accion === 'actualizar' && despues?.estado === 'confirmada') return 'Confirmar cita'
  return etiquetaAccion(accion)
}

const esUuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)

/** Ids de personas (abogado) mencionadas en los valores, para mostrar su nombre en vez del id. */
export function idsDePersonal(...valores: Valores[]): string[] {
  const ids = new Set<string>()
  for (const v of valores) {
    if (!v) continue
    for (const k of ['abogado_id', 'abogado']) if (esUuid(v[k])) ids.add(v[k] as string)
  }
  return [...ids]
}

export async function nombresDePersonal(ids: string[]): Promise<Map<string, string>> {
  const nombres = new Map<string, string>()
  if (ids.length === 0) return nombres
  const { data, error } = await supabase.from('crm_personal').select('id,nombres,apellidos').in('id', ids)
  if (error) console.error('[crm/bitacora-vista] personal', error.code)
  for (const p of (data ?? []) as { id: string; nombres: string; apellidos: string }[]) nombres.set(p.id, `${p.nombres} ${p.apellidos}`.trim())
  return nombres
}

const fechaCorta = (f: string) => (/^\d{4}-\d{2}-\d{2}$/.test(f) ? `${f.slice(8, 10)}/${f.slice(5, 7)}/${f.slice(0, 4)}` : f)
const fechaHora = (v: Valores) => {
  if (!v || (v.fecha === undefined && v.hora === undefined)) return null
  const f = typeof v.fecha === 'string' ? fechaCorta(v.fecha) : ''
  const h = typeof v.hora === 'string' ? v.hora.slice(0, 5) : ''
  return `${f} ${h}`.trim() || null
}
const personaTexto = (v: unknown, nombres: Map<string, string>) =>
  v === null || v === undefined ? 'Sin abogado' : (typeof v === 'string' ? (nombres.get(v) ?? 'Persona sin ficha') : String(v))
const escalar = (v: unknown): string | null => {
  if (v === null || v === undefined) return '—'
  if (typeof v === 'boolean') return v ? 'Sí' : 'No'
  if (typeof v === 'string' || typeof v === 'number') return String(v)
  return null
}

/** «Campo: antes → después» (o «Campo: valor» si solo hay un lado). Los campos iguales no se repiten. */
export function lineasCambio(entidad: string, antes: Valores, despues: Valores, nombres: Map<string, string>): string[] {
  const salida: string[] = []
  const etiquetasEstado: Record<string, string> = entidad === 'citas' ? ETIQUETA_ESTADO_CITA : ETIQUETA_ESTADO
  const par = (campo: string, a: string | null, d: string | null) => {
    if (a && d && a !== d) salida.push(`${campo}: ${a} → ${d}`)
    else if (d && !a) salida.push(`${campo}: ${d}`)
    else if (a && !d) salida.push(`${campo}: ${a} (antes)`)
  }

  par('Fecha', fechaHora(antes), fechaHora(despues))
  if (antes?.estado !== undefined || despues?.estado !== undefined) {
    const e = (v: unknown) => (typeof v === 'string' ? (etiquetasEstado[v] ?? cap(v)) : null)
    par('Estado', e(antes?.estado), e(despues?.estado))
  }
  if (antes?.abogado_id !== undefined || despues?.abogado_id !== undefined) {
    par('Abogado', antes?.abogado_id === undefined ? null : personaTexto(antes.abogado_id, nombres),
      despues?.abogado_id === undefined ? null : personaTexto(despues.abogado_id, nombres))
  }
  if (typeof despues?.duracion_min === 'number') par('Duración', null, `${despues.duracion_min} min`)

  const tratados = new Set(['fecha', 'hora', 'estado', 'abogado_id', 'duracion_min', 'solicitud_id', 'reagendada_de'])
  for (const k of new Set([...Object.keys(antes ?? {}), ...Object.keys(despues ?? {})])) {
    if (tratados.has(k)) continue
    const texto = (v: unknown) => (typeof v === 'string' && ETIQUETAS_DE_CAMPO[k]?.[v]) || escalar(v)
    par(cap(k), antes && k in antes ? texto(antes[k]) : null, despues && k in despues ? texto(despues[k]) : null)
  }
  return salida
}

/** Líneas legibles del campo «detalle» (por ejemplo, de una cancelación). */
export function lineasDetalle(detalle: Valores, nombres: Map<string, string>): string[] {
  if (!detalle) return []
  // Exportaciones (R-54): «Reporte de gestión (PDF), 120 filas» y el período; nunca los filtros en crudo.
  if (typeof detalle.formato === 'string') {
    const salida = [lineaExportacion(detalle)]
    const f = detalle.filtros as { desde?: unknown; hasta?: unknown } | undefined
    if (f && typeof f.desde === 'string' && typeof f.hasta === 'string') salida.push(`Período: ${fechaDmy(f.desde)} a ${fechaDmy(f.hasta)}`)
    return salida
  }
  // Tarea completada al agendar «en su lugar»: `reagendada_para` viene en ISO con la hora de Ecuador.
  if (typeof detalle.reagendada_para === 'string') {
    const [fecha, hora = ''] = detalle.reagendada_para.split('T')
    return [`Tarea completada al reagendar: cita del ${fechaCorta(fecha)} ${hora.slice(0, 5)}`]
  }
  // «Marcar todos como leídos»: la cantidad ya va en la etiqueta de la acción.
  if (typeof detalle.marcadas_leidas === 'number') return []
  const salida: string[] = []
  if (typeof detalle.origen === 'string') salida.push(`Cancelada por: ${ETIQUETA_ORIGEN_CANCELACION[detalle.origen] ?? detalle.origen}`)
  const fh = fechaHora(detalle)
  if (fh) salida.push(`Cita: ${fh}`)
  if (detalle.abogado !== undefined && detalle.abogado !== null) salida.push(`Abogado: ${personaTexto(detalle.abogado, nombres)}`)
  for (const [k, v] of Object.entries(detalle)) {
    if (['origen', 'fecha', 'hora', 'abogado', 'solicitud'].includes(k)) continue
    const t = escalar(v)
    if (t !== null) salida.push(`${cap(k)}: ${t}`)
  }
  return salida
}

/** Fecha y hora de la cita a la que se refiere una entrada (para el historial del caso). */
export function resumenEntradaCita(despues: Valores, detalle: Valores): string | null {
  return fechaHora(despues) ?? fechaHora(detalle)
}
