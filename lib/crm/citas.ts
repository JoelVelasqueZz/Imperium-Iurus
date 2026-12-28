// Citas del CRM (Entrega 4): consulta con visibilidad, agendar, reagendar / asignar abogado, confirmar,
// marcar atendida / no asistió y cancelar. Los permisos los decide lib/crm/permisos.ts.
//   · R-30/R-31: la base impide los cruces; aquí se revalida la disponibilidad antes (11.1).
//   · R-34: duración fija DURACION_CITA_MIN; no se agenda en el pasado ni con menos antelación.
//   · R-37: se cancela SIEMPRE con crm_cancelar_cita (que escribe su propia bitácora).
//   · R-38: una cita cancelada o concluida no vuelve a estar activa. R-39: atendida/no_asistio solo si ya pasó.
import type { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { esCruceCita, esTablaAusente, jsonError, respuestaErrorBD } from '@/lib/crm/errores'
import {
  asumeTareaDeCancelacion, categoriaAlcance, CrmNoDisponibleError, esDireccion, esTitularActivo, ORDEN_RESPONSABLE_CANCELACION, puede, puedeGestionarCita,
  puedeConfirmarCita, puedeGestionarCitasDe, puedeMarcarResultadoCita, puedeVerSolicitud, solicitudesReservadas, type NivelVista, type Personal,
} from '@/lib/crm/permisos'
import { alcancesDe, cerradasAjenas, contactosVisiblesEntre } from '@/lib/crm/visibilidad'
import { registrar } from '@/lib/crm/bitacora'
import { cambiarEstado, rechazoTransicion, type Estado } from '@/lib/crm/estados'
import { recalcularEtapa } from '@/lib/crm/etapas'
import { avisarCita, avisarTareaAsignada } from '@/lib/crm/avisos'
import { nombreContacto } from '@/lib/crm/contactos'
import { marcarPrimeraRespuesta } from '@/lib/crm/solicitudes'
import { DURACION_CITA_MIN } from '@/lib/crm/config'
import { actualizarTarea, tareasCompletables } from '@/lib/crm/actividades'
import { comprobarHora, ESTADOS_CITA_ACTIVA, horasLibresDelDia } from '@/lib/crm/disponibilidad'
import { hoyGuayaquil, instanteGuayaquil } from '@/lib/crm/fechas'
import { obtenerCatalogo } from '@/lib/crm/catalogo'

export const COLUMNAS_CITA =
  'id,nombre,correo,telefono,tipo_consulta,fecha,hora,mensaje,estado,created_at,cliente_id,abogado_id,solicitud_id,' +
  'duracion_min,reagendada_de,cancelada_at,cancelada_origen,motivo_cancelacion'

export type CitaFila = {
  id: string
  nombre: string
  correo: string
  telefono: string
  tipo_consulta: string
  fecha: string
  hora: string
  mensaje: string | null
  estado: string
  created_at: string
  cliente_id: string | null
  abogado_id: string | null
  solicitud_id: string | null
  duracion_min: number | null
  reagendada_de: string | null
  cancelada_at: string | null
  cancelada_origen: string | null
  motivo_cancelacion: string | null
}

export const ETIQUETA_ESTADO_CITA: Record<string, string> = {
  pendiente: 'Pendiente', confirmada: 'Confirmada', cancelada: 'Cancelada', atendida: 'Atendida', no_asistio: 'No asistió',
}
export const ETIQUETA_ORIGEN_CANCELACION: Record<string, string> = { cliente: 'El cliente', estudio: 'El estudio', abogado: 'El abogado' }

export const esActiva = (estado: string) => (ESTADOS_CITA_ACTIVA as readonly string[]).includes(estado)

/** La hora de inicio de la cita ya pasó (R-39). */
export function yaPaso(cita: { fecha: string; hora: string }, ahora: Date = new Date()): boolean {
  return instanteGuayaquil(cita.fecha, cita.hora).getTime() <= ahora.getTime()
}

export async function obtenerCita(id: string): Promise<CitaFila | null> {
  const { data, error } = await supabase.from('citas').select(COLUMNAS_CITA).eq('id', id).maybeSingle()
  if (error) {
    if (esTablaAusente(error) || error.code === '42703') throw new CrmNoDisponibleError()
    console.error('[crm/citas] cita', error.code)
    throw new Error('CRM_ERROR')
  }
  return (data as unknown as CitaFila | null) ?? null
}

// ─── Visibilidad EN la consulta ─────────────────────────────────────────────

type FiltroCitas = { modo: 'todo' } | { modo: 'or'; expresion: string } | { modo: 'ninguno' }

/** Casos reservados que la persona NO puede ver (para excluir sus citas). */
async function reservadosAjenos(incluir: string[]): Promise<string[]> {
  let q = supabase.from('crm_solicitudes').select('id').eq('reserva_reforzada', true).limit(1000)
  if (incluir.length > 0) q = q.not('id', 'in', `(${incluir.join(',')})`)
  const { data, error } = await q
  if (error) {
    if (esTablaAusente(error)) throw new CrmNoDisponibleError()
    console.error('[crm/citas] reservados', error.code)
    throw new Error('CRM_ERROR') // sin la lista no se puede excluir nada: mejor fallar que mostrar reservados
  }
  return (data ?? []).map((f) => (f as { id: string }).id)
}

/**
 * Qué citas puede ver la persona (4.2 aplicado a citas, que no tienen columna de reserva):
 *   · Dirección: todas.
 *   · Coordinación y asistencia: todas salvo las de casos reservados donde no estén activas (y, para
 *     asistencia, las de casos cerrados que no ve).
 *   · Asociado: las de sus casos y las que atiende como abogado.
 *   · Externo: ninguna (no usa la agenda).
 */
export async function filtroCitasDe(personal: Personal): Promise<FiltroCitas> {
  if (esDireccion(personal.rol)) return { modo: 'todo' }
  if (!puede(personal.rol, 'agenda.ver')) return { modo: 'ninguno' }
  const al = await alcancesDe(personal)
  if (categoriaAlcance(personal.rol) === 'sin_reservados') {
    const ajenos = [...new Set([...(await reservadosAjenos(al.solicitudesActivas)), ...(await cerradasAjenas(al))])]
    return ajenos.length === 0 ? { modo: 'todo' } : { modo: 'or', expresion: `solicitud_id.is.null,solicitud_id.not.in.(${ajenos.join(',')})` }
  }
  const ids = al.solicitudes.modo === 'solo' ? al.solicitudes.ids : []
  return { modo: 'or', expresion: ids.length > 0 ? `abogado_id.eq.${personal.id},solicitud_id.in.(${ids.join(',')})` : `abogado_id.eq.${personal.id}` }
}

type Filtrable = { or: (f: string) => unknown; in: (c: string, v: string[]) => unknown }
export function aplicarFiltroCitas<Q>(consulta: Q, filtro: FiltroCitas): Q {
  const q = consulta as unknown as Filtrable
  if (filtro.modo === 'or') return q.or(filtro.expresion) as Q
  if (filtro.modo === 'ninguno') return q.in('id', ['00000000-0000-0000-0000-000000000000']) as Q
  return consulta
}

export type CitaVista = CitaFila & {
  codigo: string | null
  abogado: string | null
  estado_etiqueta: string
  ya_paso: boolean
}

/**
 * Agrega código del caso y nombre del abogado a una lista de citas. `sinCodigo`: casos cuyo código NO debe
 * consultarse (reservados a los que quien mira no tiene acceso): el código no llega ni a esta respuesta.
 */
export async function enriquecer(citas: CitaFila[], sinCodigo: ReadonlySet<string> = new Set()): Promise<CitaVista[]> {
  const sol = [...new Set(citas.map((c) => c.solicitud_id).filter((x): x is string => !!x && !sinCodigo.has(x)))]
  const abo = [...new Set(citas.map((c) => c.abogado_id).filter((x): x is string => !!x))]
  const [s, a] = await Promise.all([
    sol.length > 0 ? supabase.from('crm_solicitudes').select('id,codigo').in('id', sol) : Promise.resolve({ data: [] }),
    abo.length > 0 ? supabase.from('crm_personal').select('id,nombres,apellidos').in('id', abo) : Promise.resolve({ data: [] }),
  ])
  const codigos = new Map(((s.data ?? []) as { id: string; codigo: string }[]).map((x) => [x.id, x.codigo]))
  const nombres = new Map(((a.data ?? []) as { id: string; nombres: string; apellidos: string }[]).map((x) => [x.id, `${x.nombres} ${x.apellidos}`]))
  const ahora = new Date()
  return citas.map((c) => ({
    ...c,
    hora: c.hora.slice(0, 5),
    codigo: c.solicitud_id ? (codigos.get(c.solicitud_id) ?? null) : null,
    abogado: c.abogado_id ? (nombres.get(c.abogado_id) ?? null) : null,
    estado_etiqueta: ETIQUETA_ESTADO_CITA[c.estado] ?? c.estado,
    ya_paso: yaPaso(c, ahora),
  }))
}

/** Citas visibles en un rango (agenda) o de un caso. */
export async function listarCitas(personal: Personal, f: {
  desde?: string; hasta?: string; abogadoId?: string; solicitudId?: string; sinAbogado?: boolean; soloActivas?: boolean
}): Promise<CitaVista[]> {
  let q = supabase
    .from('citas')
    .select(COLUMNAS_CITA)
    .order('fecha', { ascending: true })
    .order('hora', { ascending: true })
    .limit(500)
  if (f.desde) q = q.gte('fecha', f.desde)
  if (f.hasta) q = q.lte('fecha', f.hasta)
  if (f.abogadoId) q = q.eq('abogado_id', f.abogadoId)
  if (f.sinAbogado) q = q.is('abogado_id', null)
  if (f.solicitudId) q = q.eq('solicitud_id', f.solicitudId)
  if (f.soloActivas) q = q.in('estado', ESTADOS_CITA_ACTIVA)
  q = aplicarFiltroCitas(q, await filtroCitasDe(personal))

  const { data, error } = await q
  if (error) {
    if (esTablaAusente(error) || error.code === '42703') throw new CrmNoDisponibleError()
    console.error('[crm/citas] listar', error.code)
    throw new Error('CRM_ERROR')
  }
  const filas = (data ?? []) as unknown as CitaFila[]
  // El código de un caso reservado sin acceso no se consulta (ver `ocultarCitasReservadas`).
  const sinCodigo = new Set<string>()
  if (!esDireccion(personal.rol)) {
    const niveles = new Map<string, NivelVista | null>()
    for (const id of new Set(filas.map((c) => c.solicitud_id).filter((x): x is string => !!x))) {
      niveles.set(id, await puedeVerSolicitud(personal, id))
    }
    for (const id of await reservadosSinAcceso(niveles)) sinCodigo.add(id)
  }
  return enriquecer(filas, sinCodigo)
}

/**
 * Fechas de las citas ACTIVAS de un abogado en un rango, solo la columna `fecha` (vista Mes: basta contar).
 * Misma visibilidad que `listarCitas`, pero sin nombres, códigos ni contacto en la respuesta.
 */
export async function fechasDeCitasActivas(personal: Personal, f: { desde: string; hasta: string; abogadoId: string }): Promise<string[]> {
  let q = supabase
    .from('citas')
    .select('fecha')
    .eq('abogado_id', f.abogadoId)
    .in('estado', ESTADOS_CITA_ACTIVA)
    .gte('fecha', f.desde)
    .lte('fecha', f.hasta)
    .limit(500)
  q = aplicarFiltroCitas(q, await filtroCitasDe(personal))
  const { data, error } = await q
  if (error) {
    if (esTablaAusente(error) || error.code === '42703') throw new CrmNoDisponibleError()
    console.error('[crm/citas] fechas', error.code)
    throw new Error('CRM_ERROR')
  }
  return ((data ?? []) as { fecha: string }[]).map((r) => r.fecha)
}

// ─── Escrituras ─────────────────────────────────────────────────────────────

export type Resultado<T> = { ok: true; datos: T } | { ok: false; respuesta: NextResponse }
const fallo = <T>(respuesta: NextResponse): Resultado<T> => ({ ok: false, respuesta })

type SolicitudCita = {
  id: string; codigo: string; estado: string; urgencia: string; contacto_id: string; empresa_id: string | null; conflicto_revision: string | null
}

export const MENSAJE_CONFLICTO_CONFIRMAR = 'El caso tiene conflicto de interés: Dirección debe decidir sobre esta cita antes de confirmarla.'
export const MENSAJE_CONFLICTO_AGENDAR = 'La revisión de conflictos dio «con conflicto»: no se agendan citas nuevas en este caso.'
type ContactoCita = {
  id: string; tipo: 'persona' | 'empresa'; nombres: string | null; apellidos: string | null; razon_social: string | null
  correo: string | null; telefono: string | null; user_id: string | null
}

async function abogadoActivo(id: string): Promise<boolean> {
  const { data } = await supabase.from('crm_personal').select('id').eq('id', id).eq('activo', true).eq('es_abogado', true).maybeSingle()
  return !!data
}

const MENSAJE_HORA_TOMADA = 'Esa hora acaba de ocuparse; elige otra'
/** Al guardar, un cruce con otra cita significa que se tomó mientras se elegía. */
const mensajeAlGuardar = (c: { motivo: string; mensaje: string }) => (c.motivo === 'ocupada' ? MENSAJE_HORA_TOMADA : c.mensaje)

/** 409 con las horas libres actualizadas de ese día (el formulario no pierde lo escrito). */
async function respuestaOcupada(abogadoId: string, fecha: string, excluir: string | null, duracion: number = DURACION_CITA_MIN) {
  const disponibilidad = await horasLibresDelDia(abogadoId, fecha, excluir, duracion)
  const mensaje = MENSAJE_HORA_TOMADA
  return jsonError(409, mensaje, { codigo: 'HORA_OCUPADA', datos: disponibilidad })
}

/** tipo_consulta de una cita del CRM (decisión del responsable): empresa → empresarial; crítica → urgencia. */
function tipoConsulta(contacto: ContactoCita, solicitud: SolicitudCita): string {
  if (contacto.tipo === 'empresa') return 'empresarial'
  if (solicitud.urgencia === 'critica') return 'urgencia'
  return 'personal'
}

/**
 * Agenda una cita para un caso. El llamador YA comprobó que la persona puede gestionar citas del caso.
 * Si la solicitud está `nueva`, pasa por `en_calificacion` y luego a `consulta_agendada`; si está
 * `en_calificacion`, pasa a `consulta_agendada` (con `cambiarEstado`, que respeta 8.1).
 */
export async function agendarCita(personal: Personal, d: {
  solicitud_id: string; abogado_id: string; fecha: string; hora: string; mensaje?: string | null; reagendada_de?: string | null
}): Promise<Resultado<{ id: string }>> {
  const { data: solData, error: errSol } = await supabase
    .from('crm_solicitudes').select('id,codigo,estado,urgencia,contacto_id,empresa_id,conflicto_revision').eq('id', d.solicitud_id).maybeSingle()
  if (errSol) return fallo(respuestaErrorBD('crm/citas (solicitud)', errSol))
  if (!solData) return fallo(jsonError(404, 'No encontrado'))
  const sol = solData as SolicitudCita
  if (sol.estado === 'cerrada' || sol.estado === 'descartada') {
    return fallo(jsonError(422, 'No se agendan citas en un caso cerrado o descartado.'))
  }
  if (sol.conflicto_revision === 'con_conflicto') {
    return fallo(jsonError(422, MENSAJE_CONFLICTO_AGENDAR, { codigo: 'CONFLICTO' }))
  }

  // La cita copia nombre, correo y teléfono del contacto (columnas obligatorias de citas). Sin relleno.
  const { data: conData, error: errCon } = await supabase
    .from('crm_contactos').select('id,tipo,nombres,apellidos,razon_social,correo,telefono,user_id').eq('id', sol.contacto_id).maybeSingle()
  if (errCon) return fallo(respuestaErrorBD('crm/citas (contacto)', errCon))
  const contacto = conData as ContactoCita | null
  if (!contacto || !contacto.correo || !contacto.telefono) {
    return fallo(jsonError(422, 'Completa el correo y el teléfono del contacto para agendar', {
      codigo: 'CONTACTO_INCOMPLETO',
      datos: { contacto_id: sol.contacto_id, editar: `/admin/crm/contactos/${sol.contacto_id}/editar` },
    }))
  }

  if (!(await abogadoActivo(d.abogado_id))) {
    return fallo(jsonError(400, 'Revisa los datos enviados.', { campos: { abogado_id: 'Elige un abogado activo' } }))
  }

  if (d.reagendada_de) {
    const anterior = await obtenerCita(d.reagendada_de)
    if (!anterior || anterior.estado !== 'cancelada' || anterior.solicitud_id !== sol.id) {
      return fallo(jsonError(400, 'Revisa los datos enviados.', { campos: { reagendada_de: 'La cita anterior no corresponde' } }))
    }
  }

  // 11.1: se repite la comprobación al guardar.
  const c = await comprobarHora({ abogadoId: d.abogado_id, fecha: d.fecha, hora: d.hora, enRejilla: true })
  if (!c.ok) return fallo(jsonError(409, mensajeAlGuardar(c), { codigo: 'HORA_OCUPADA', datos: c.disponibilidad }))

  const { data: creada, error } = await supabase
    .from('citas')
    .insert({
      nombre: nombreContacto(contacto),
      correo: contacto.correo,
      telefono: contacto.telefono,
      tipo_consulta: tipoConsulta(contacto, sol),
      fecha: d.fecha,
      hora: d.hora,
      mensaje: d.mensaje ?? null,
      cliente_id: contacto.user_id,
      abogado_id: d.abogado_id,
      solicitud_id: sol.id,
      duracion_min: DURACION_CITA_MIN,
      reagendada_de: d.reagendada_de ?? null,
    })
    .select('id')
    .single()
  if (error) {
    if (esCruceCita(error)) return fallo(await respuestaOcupada(d.abogado_id, d.fecha, null))
    return fallo(respuestaErrorBD('crm/citas (agendar)', error))
  }
  const id = (creada as { id: string }).id

  // ── Efectos posteriores: best-effort, nunca deshacen la cita ──────────────
  try {
    await registrar({
      userId: personal.user_id,
      accion: 'agendar_cita',
      entidad: 'citas',
      entidadId: id,
      despues: { fecha: d.fecha, hora: d.hora, abogado_id: d.abogado_id, solicitud_id: sol.id, duracion_min: DURACION_CITA_MIN, reagendada_de: d.reagendada_de ?? null },
    })

    const pasos: Estado[] = sol.estado === 'nueva' ? ['en_calificacion', 'consulta_agendada'] : sol.estado === 'en_calificacion' ? ['consulta_agendada'] : []
    for (const hacia of pasos) {
      const r = await cambiarEstado({ personal, solicitudId: sol.id, hacia })
      if (!r.ok) {
        console.error('[crm/citas] no se pudo pasar la solicitud a', hacia, r.respuesta.status)
        break
      }
    }

    await avisarCita({
      evento: 'cita_agendada',
      cita: { id, solicitud_id: sol.id, fecha: d.fecha, hora: d.hora },
      codigo: sol.codigo,
      abogados: [d.abogado_id],
      actorPersonalId: personal.id,
    })
  } catch (e) {
    console.error('[crm/citas] efectos posteriores (agendar)', e instanceof Error ? e.name : 'error')
  }
  return { ok: true, datos: { id } }
}

// ── B1: la tarea de reagendar que deja una cita cancelada ────────────────────

/** Descripción EXACTA de la tarea que crea `crm_cancelar_cita` (migración M5). Si M5 cambia el texto, cambiar aquí. */
export function descripcionTareaReagendar(fecha: string, hora: string): string {
  const [a, m, d] = fecha.split('-')
  return `Contactar al cliente y reagendar la cita cancelada del ${d}/${m}/${a} ${hora.slice(0, 5)}`
}

/**
 * La tarea pendiente de reagendar de ESA cita cancelada, solo si es inequívoca y la persona puede completarla;
 * si no, null. La tarea no guarda de qué cita es: se reconoce por el texto exacto, así que si el caso tiene dos
 * citas canceladas a la misma fecha y hora (o dos tareas iguales) no se elige ninguna.
 */
export async function tareaDeReagendar(personal: Personal, citaId: string, solicitudId: string): Promise<{ id: string; descripcion: string } | null> {
  const cita = await obtenerCita(citaId)
  if (!cita || cita.estado !== 'cancelada' || cita.solicitud_id !== solicitudId) return null

  const { count, error: errCitas } = await supabase
    .from('citas')
    .select('id', { count: 'exact', head: true })
    .eq('solicitud_id', solicitudId)
    .eq('estado', 'cancelada')
    .eq('fecha', cita.fecha)
    .eq('hora', cita.hora)
  if (errCitas || count !== 1) return null

  const descripcion = descripcionTareaReagendar(cita.fecha, cita.hora)
  const { data, error } = await supabase
    .from('crm_actividades')
    .select('id')
    .eq('solicitud_id', solicitudId)
    .eq('tipo', 'tarea')
    .eq('estado_tarea', 'pendiente')
    .eq('descripcion', descripcion)
    .limit(2)
  if (error || !data || data.length !== 1) return null

  const id = (data[0] as { id: string }).id
  return (await tareasCompletables(personal, [id])).has(id) ? { id, descripcion } : null
}

/** Completa esa tarea tras agendar «en su lugar». Nunca lanza: la cita ya está guardada. */
export async function completarTareaReagendar(
  personal: Personal, d: { reagendada_de: string; solicitud_id: string; fecha: string; hora: string },
): Promise<boolean> {
  try {
    const tarea = await tareaDeReagendar(personal, d.reagendada_de, d.solicitud_id)
    if (!tarea) return false
    const [a, m, dia] = d.fecha.split('-')
    const r = await actualizarTarea(
      personal, tarea.id, { accion: 'completar', resultado: `Cita reagendada para ${dia}/${m}/${a} ${d.hora.slice(0, 5)}` },
      // Fecha y hora de la cita nueva, en ISO con la zona de Ecuador (sin horario de verano).
      { reagendada_para: `${d.fecha}T${d.hora.slice(0, 5)}:00-05:00` },
    )
    return r.ok
  } catch (e) {
    console.error('[crm/citas] completar tarea de reagendar', e instanceof Error ? e.name : 'error')
    return false
  }
}

async function codigoDe(solicitudId: string | null): Promise<string | null> {
  if (!solicitudId) return null
  const { data } = await supabase.from('crm_solicitudes').select('codigo').eq('id', solicitudId).maybeSingle()
  return (data as { codigo: string } | null)?.codigo ?? null
}

/** UPDATE solo si la cita sigue como la vimos (citas no tiene updated_at). */
function conVersion<Q extends { eq: (c: string, v: string) => Q; is: (c: string, v: null) => Q }>(q: Q, cita: CitaFila): Q {
  let r = q.eq('estado', cita.estado).eq('fecha', cita.fecha).eq('hora', cita.hora)
  r = cita.abogado_id ? r.eq('abogado_id', cita.abogado_id) : r.is('abogado_id', null)
  return r
}

const MODIFICADA = 'Alguien más modificó esta cita; recarga.'

/**
 * Reagendar (otra fecha/hora) o asignar abogado (misma fecha/hora, p. ej. una reserva web). Misma cita:
 * la base revalida los cruces. El llamador YA comprobó el permiso.
 */
export async function reprogramarCita(personal: Personal, cita: CitaFila, d: { fecha: string; hora: string; abogado_id: string }): Promise<Resultado<{ id: string }>> {
  if (!esActiva(cita.estado)) return fallo(jsonError(409, 'Solo se reagenda una cita pendiente o confirmada.', { codigo: 'R-38' }))
  if (!(await abogadoActivo(d.abogado_id))) {
    return fallo(jsonError(400, 'Revisa los datos enviados.', { campos: { abogado_id: 'Elige un abogado activo' } }))
  }
  const mismaHora = d.fecha === cita.fecha && d.hora === cita.hora.slice(0, 5)
  if (mismaHora && d.abogado_id === cita.abogado_id) return fallo(jsonError(400, 'No hay cambios que guardar'))

  const duracion = cita.duracion_min ?? DURACION_CITA_MIN
  const c = await comprobarHora({ abogadoId: d.abogado_id, fecha: d.fecha, hora: d.hora, duracion, excluirCitaId: cita.id, enRejilla: !mismaHora })
  if (!c.ok) return fallo(jsonError(409, mensajeAlGuardar(c), { codigo: 'HORA_OCUPADA', datos: c.disponibilidad }))

  const { data, error } = await conVersion(
    supabase.from('citas').update({ fecha: d.fecha, hora: d.hora, abogado_id: d.abogado_id, duracion_min: duracion }).eq('id', cita.id),
    cita,
  ).select('id')
  if (error) {
    if (esCruceCita(error)) return fallo(await respuestaOcupada(d.abogado_id, d.fecha, cita.id, duracion))
    return fallo(respuestaErrorBD('crm/citas (reprogramar)', error))
  }
  if (!data || data.length === 0) return fallo(jsonError(409, MODIFICADA))

  try {
    const antes = { fecha: cita.fecha, hora: cita.hora.slice(0, 5), abogado_id: cita.abogado_id }
    const despues = { fecha: d.fecha, hora: d.hora, abogado_id: d.abogado_id }
    await registrar({ userId: personal.user_id, accion: mismaHora ? 'actualizar' : 'reagendar_cita', entidad: 'citas', entidadId: cita.id, antes, despues })
    await avisarCita({
      evento: mismaHora ? 'cita_agendada' : 'cita_reagendada',
      cita: { id: cita.id, solicitud_id: cita.solicitud_id, fecha: d.fecha, hora: d.hora },
      codigo: await codigoDe(cita.solicitud_id),
      abogados: [d.abogado_id, ...(cita.abogado_id && cita.abogado_id !== d.abogado_id && !mismaHora ? [cita.abogado_id] : [])],
      actorPersonalId: personal.id,
    })
  } catch (e) {
    console.error('[crm/citas] efectos posteriores (reprogramar)', e instanceof Error ? e.name : 'error')
  }
  return { ok: true, datos: { id: cita.id } }
}

/** De esos casos, cuáles tienen la revisión de conflictos en «con conflicto». */
export async function casosConConflicto(ids: string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set()
  const { data, error } = await supabase.from('crm_solicitudes').select('id').in('id', ids).eq('conflicto_revision', 'con_conflicto')
  if (error) {
    console.error('[crm/citas] conflicto', error.code)
    throw new Error('CRM_ERROR')
  }
  return new Set(((data ?? []) as { id: string }[]).map((s) => s.id))
}

/** Confirmar una cita pendiente. */
export async function confirmarCita(personal: Personal, cita: CitaFila): Promise<Resultado<{ id: string }>> {
  if (cita.estado !== 'pendiente') return fallo(jsonError(409, 'Solo se confirma una cita pendiente.'))
  if (cita.solicitud_id && (await casosConConflicto([cita.solicitud_id])).has(cita.solicitud_id)) {
    return fallo(jsonError(422, MENSAJE_CONFLICTO_CONFIRMAR, { codigo: 'CONFLICTO' }))
  }
  if (yaPaso(cita)) return fallo(jsonError(409, 'La hora de esta cita ya pasó, así que no se confirma. Marca si se atendió o si el cliente no asistió.'))
  const { data, error } = await conVersion(supabase.from('citas').update({ estado: 'confirmada' }).eq('id', cita.id), cita).select('id')
  if (error) return fallo(respuestaErrorBD('crm/citas (confirmar)', error))
  if (!data || data.length === 0) return fallo(jsonError(409, MODIFICADA))
  await registrar({ userId: personal.user_id, accion: 'actualizar', entidad: 'citas', entidadId: cita.id, antes: { estado: 'pendiente' }, despues: { estado: 'confirmada' } })
  return { ok: true, datos: { id: cita.id } }
}

/** R-39: atendida / no asistió, solo en una cita activa cuya hora ya pasó. R-38: no vuelve a estar activa. */
export async function marcarCita(personal: Personal, cita: CitaFila, resultado: 'atendida' | 'no_asistio'): Promise<Resultado<{ id: string }>> {
  if (!esActiva(cita.estado)) return fallo(jsonError(409, 'Esta cita ya no está activa.', { codigo: 'R-38' }))
  if (!yaPaso(cita)) return fallo(jsonError(422, 'Solo se marca como atendida o no asistida una cita cuya hora ya pasó.', { codigo: 'R-39' }))
  const { data, error } = await conVersion(supabase.from('citas').update({ estado: resultado }).eq('id', cita.id), cita).select('id')
  if (error) return fallo(respuestaErrorBD('crm/citas (marcar)', error))
  if (!data || data.length === 0) return fallo(jsonError(409, MODIFICADA))
  // Una cita atendida es contacto con el cliente; cuenta la hora de la cita, no la del marcado.
  if (resultado === 'atendida' && cita.solicitud_id) {
    await marcarPrimeraRespuesta(cita.solicitud_id, instanteGuayaquil(cita.fecha, cita.hora))
  }
  await registrar({ userId: personal.user_id, accion: 'actualizar', entidad: 'citas', entidadId: cita.id, antes: { estado: cita.estado }, despues: { estado: resultado } })
  return { ok: true, datos: { id: cita.id } }
}

/**
 * Responsable de la tarea de reagendar (sección 8): quien cancela si es asistencia o coordinación; si no,
 * la primera persona activa de asistencia, luego coordinación, luego Dirección.
 */
export async function responsableTareaCancelacion(personal: Pick<Personal, 'id' | 'rol'> | null): Promise<string | null> {
  if (personal && asumeTareaDeCancelacion(personal.rol)) return personal.id
  for (const rol of ORDEN_RESPONSABLE_CANCELACION) {
    const { data, error } = await supabase
      .from('crm_personal').select('id').eq('rol', rol).eq('activo', true)
      .order('created_at', { ascending: true }).order('id', { ascending: true }).limit(1)
    if (error) {
      console.error('[crm/citas] responsable de la tarea', error.code)
      return null
    }
    const fila = (data ?? [])[0] as { id: string } | undefined
    if (fila) return fila.id
  }
  return null
}

/**
 * Cancela con crm_cancelar_cita (R-37): libera la hora, devuelve el caso a calificación si estaba en
 * «consulta agendada» y crea la tarea de reagendar. La función escribe su propia bitácora: no se duplica.
 * Después (best-effort): etapa del contacto y avisos.
 */
export async function cancelarCita(
  actor: { personal: Pick<Personal, 'id' | 'rol' | 'user_id'> | null; userId: string | null },
  cita: CitaFila,
  d: { origen: 'cliente' | 'estudio' | 'abogado'; motivo: string },
  /** `sinTarea`: no crear la tarea de reagendar (el caso se descarta en el mismo paso). */
  opciones: { sinTarea?: boolean } = {},
): Promise<Resultado<{ id: string }>> {
  if (!esActiva(cita.estado)) return fallo(jsonError(409, 'Solo se cancela una cita pendiente o confirmada.', { codigo: 'R-38' }))
  const responsable = cita.solicitud_id && !opciones.sinTarea ? await responsableTareaCancelacion(actor.personal) : null

  const { error } = await supabase.rpc('crm_cancelar_cita', {
    p_cita: cita.id,
    p_origen: d.origen,
    p_motivo: d.motivo,
    p_usuario: actor.userId,
    p_responsable_tarea: responsable,
  })
  if (error) return fallo(respuestaErrorBD('crm/citas (cancelar)', error))

  try {
    if (cita.solicitud_id) {
      const { data: sol } = await supabase.from('crm_solicitudes').select('contacto_id,empresa_id,codigo').eq('id', cita.solicitud_id).maybeSingle()
      const s = sol as { contacto_id: string; empresa_id: string | null; codigo: string } | null
      if (s) {
        await recalcularEtapa(s.contacto_id)
        if (s.empresa_id) await recalcularEtapa(s.empresa_id)
      }
      if (responsable) {
        await avisarTareaAsignada({ solicitudId: cita.solicitud_id, codigo: s?.codigo ?? null, responsableId: responsable, actorPersonalId: actor.personal?.id ?? null })
      }
      if (cita.abogado_id && actor.personal) {
        await avisarCita({
          evento: 'cita_cancelada',
          cita: { id: cita.id, solicitud_id: cita.solicitud_id, fecha: cita.fecha, hora: cita.hora },
          codigo: s?.codigo ?? null,
          abogados: [cita.abogado_id],
          actorPersonalId: actor.personal.id,
        })
      }
    } else if (cita.abogado_id && actor.personal) {
      await avisarCita({
        evento: 'cita_cancelada',
        cita: { id: cita.id, solicitud_id: null, fecha: cita.fecha, hora: cita.hora },
        codigo: null,
        abogados: [cita.abogado_id],
        actorPersonalId: actor.personal.id,
      })
    }
  } catch (e) {
    console.error('[crm/citas] efectos posteriores (cancelar)', e instanceof Error ? e.name : 'error')
  }
  return { ok: true, datos: { id: cita.id } }
}

/**
 * Citas listas para la pantalla: solo las columnas que se muestran y si la persona puede gestionarlas
 * (calculado una vez por caso).
 */
export async function citasParaPantalla(personal: Personal, citas: CitaVista[]) {
  // Nivel de acceso a cada caso (una consulta por caso): decide si se gestiona la cita y si se enlaza al caso.
  const porCaso = new Map<string, NivelVista | null>()
  // Dirección gestiona todas: no se consulta caso por caso (evita registrar «ver_reservado» por un listado).
  if (!esDireccion(personal.rol)) {
    for (const id of new Set(citas.map((c) => c.solicitud_id).filter((x): x is string => !!x))) {
      porCaso.set(id, await puedeVerSolicitud(personal, id))
    }
  }
  const sinCaso = await puedeGestionarCita(personal, { solicitud_id: null })
  // Casos reservados a los que no tiene acceso: la cita se muestra ocupada, sin contacto, código ni enlace.
  const reservadas = await reservadosSinAcceso(porCaso)
  const conflicto = await casosConConflicto([...new Set(citas.map((c) => c.solicitud_id).filter((x): x is string => !!x))])
  return citas.map((c) => {
    const gestionable = esDireccion(personal.rol) || (c.solicitud_id ? puedeGestionarCitasDe(personal, porCaso.get(c.solicitud_id) ?? null) : sinCaso)
    const oculto = !!c.solicitud_id && reservadas.has(c.solicitud_id)
    return {
    id: c.id,
    fecha: c.fecha,
    hora: c.hora,
    estado: c.estado,
    estado_etiqueta: c.estado_etiqueta,
    ya_paso: c.ya_paso,
    solicitud_id: oculto ? null : c.solicitud_id,
    codigo: oculto ? null : c.codigo,
    abogado: c.abogado,
    abogado_id: c.abogado_id,
    nombre: oculto ? NOMBRE_CASO_RESERVADO : c.nombre,
    duracion_min: c.duracion_min ?? DURACION_CITA_MIN,
    motivo_cancelacion: oculto ? null : c.motivo_cancelacion,
    cancelada_at: c.cancelada_at,
    reagendada_de: c.reagendada_de,
    gestionable,
    /** Ofrecer «Confirmar»: nunca mientras el caso tenga conflicto de interés. */
    confirmable: puedeConfirmarCita(personal, c, gestionable) && !(c.solicitud_id && conflicto.has(c.solicitud_id)),
    /** Puede marcar el resultado (incluye al abogado con acceso `resumen_cita`, que no gestiona la cita). */
    marcable: puedeMarcarResultadoCita(personal, c, esDireccion(personal.rol) ? 'completo' : (c.solicitud_id ? (porCaso.get(c.solicitud_id) ?? null) : null), true),
    /** Quien mira puede abrir el caso (si no, el enlace llevaría a un 404). */
    caso_visible: !oculto && !!c.solicitud_id && (esDireccion(personal.rol) || (porCaso.get(c.solicitud_id) ?? null) !== null),
    }
  })
}

export const NOMBRE_CASO_RESERVADO = 'Caso reservado'

/** Casos de `niveles` a los que no se tiene acceso (nivel nulo) y que están reservados. */
async function reservadosSinAcceso(niveles: Map<string, NivelVista | null>): Promise<Set<string>> {
  const candidatos = [...niveles].filter(([, n]) => n === null).map(([id]) => id)
  return candidatos.length > 0 ? solicitudesReservadas(candidatos) : new Set<string>()
}

/**
 * Para las respuestas de la API (que devuelven las citas tal cual): quien no tiene acceso a un caso reservado
 * ve la cita como ocupada, sin datos del contacto, código ni caso. Dirección no se toca.
 */
export async function ocultarCitasReservadas<T extends CitaVista>(personal: Personal, citas: T[]): Promise<T[]> {
  if (esDireccion(personal.rol)) return citas
  const niveles = new Map<string, NivelVista | null>()
  for (const id of new Set(citas.map((c) => c.solicitud_id).filter((x): x is string => !!x))) {
    niveles.set(id, await puedeVerSolicitud(personal, id))
  }
  const reservadas = await reservadosSinAcceso(niveles)
  if (reservadas.size === 0) return citas
  return citas.map((c) => c.solicitud_id && reservadas.has(c.solicitud_id)
    ? { ...c, nombre: NOMBRE_CASO_RESERVADO, correo: '', telefono: '', mensaje: null, tipo_consulta: '', codigo: null, solicitud_id: null, motivo_cancelacion: null }
    : c)
}

/** Datos de un caso para la pantalla de agendar (código, estado y si al contacto le faltan datos). */
export async function datosParaAgendar(solicitudId: string) {
  const { data, error } = await supabase.from('crm_solicitudes').select('id,codigo,estado,contacto_id,conflicto_revision').eq('id', solicitudId).maybeSingle()
  if (error) {
    if (esTablaAusente(error)) throw new CrmNoDisponibleError()
    throw new Error('CRM_ERROR')
  }
  if (!data) return null
  const s = data as { id: string; codigo: string; estado: string; contacto_id: string; conflicto_revision: string | null }
  const { data: c } = await supabase.from('crm_contactos').select('correo,telefono').eq('id', s.contacto_id).maybeSingle()
  const contacto = c as { correo: string | null; telefono: string | null } | null
  return { ...s, contacto_completo: !!contacto?.correo && !!contacto?.telefono }
}

/**
 * Encabezado de «Agendar» y «Reagendar»: «Caso S26-0009, nombre, servicio». El nombre respeta la reserva del
 * contacto. El llamador YA comprobó que la persona puede gestionar las citas del caso.
 */
export async function encabezadoDeCaso(personal: Personal, solicitudId: string): Promise<string> {
  const { data } = await supabase.from('crm_solicitudes').select('codigo,contacto_id,servicio_id').eq('id', solicitudId).maybeSingle()
  const s = data as { codigo: string; contacto_id: string; servicio_id: string | null } | null
  if (!s) return ''
  const al = await alcancesDe(personal)
  let nombre = 'Contacto reservado'
  if ((await contactosVisiblesEntre([s.contacto_id], al.contactos)).size > 0) {
    const { data: ficha } = await supabase.from('crm_contactos').select('tipo,nombres,apellidos,razon_social').eq('id', s.contacto_id).maybeSingle()
    if (ficha) nombre = nombreContacto(ficha as unknown as Parameters<typeof nombreContacto>[0])
  }
  const servicio = s.servicio_id ? (await obtenerCatalogo()).servicios.find((x) => x.id === s.servicio_id)?.nombre : null
  return [`Caso ${s.codigo}`, nombre, servicio].filter(Boolean).join(', ')
}

/** Nivel de acceso a la solicitud de una cita (null si no tiene caso). */
export async function nivelDeCita(personal: Personal, cita: { solicitud_id: string | null }) {
  return cita.solicitud_id ? puedeVerSolicitud(personal, cita.solicitud_id) : null
}

/**
 * Descartar un caso con conflicto de interés cancelando antes sus citas activas. No es atómico (cada cita se
 * cancela con crm_cancelar_cita): si algo falla a medias, las ya canceladas quedan canceladas. Todo lo que
 * puede rechazarse se comprueba antes de cancelar la primera.
 */
export async function descartarConCitas(
  personal: Personal, solicitudId: string, motivo: string | null | undefined,
  cancelacion: { origen: 'cliente' | 'estudio' | 'abogado'; motivo: string },
): Promise<{ ok: true; desde: Estado } | { ok: false; respuesta: NextResponse }> {
  const no = (respuesta: NextResponse) => ({ ok: false as const, respuesta })
  const { data, error } = await supabase
    .from('crm_solicitudes').select('estado,requiere_validacion,conflicto_revision').eq('id', solicitudId).maybeSingle()
  if (error) return no(respuestaErrorBD('crm/citas (descartar)', error))
  if (!data) return no(jsonError(404, 'No encontrado'))
  const s = data as { estado: Estado; requiere_validacion: boolean | null; conflicto_revision: string | null }
  if (s.conflicto_revision !== 'con_conflicto') return no(jsonError(422, 'Solo en un caso con conflicto de interés.'))
  const rechazo = rechazoTransicion(personal.rol, {
    estado: s.estado, requiereValidacion: s.requiere_validacion === true,
    esTitularActivo: await esTitularActivo(personal.id, solicitudId), conflicto: 'con_conflicto',
  }, 'descartada')
  if (rechazo) return no(jsonError(rechazo.status, rechazo.mensaje, rechazo.codigo ? { codigo: rechazo.codigo } : undefined))
  if (!motivo?.trim()) return no(jsonError(400, 'Revisa los datos enviados.', { campos: { motivo: 'Indica el motivo (mínimo 5 caracteres)' } }))
  if (!(await puedeGestionarCita(personal, { solicitud_id: solicitudId }))) {
    return no(jsonError(403, 'No tienes permiso para cancelar las citas de este caso'))
  }

  const { data: filas, error: errCitas } = await supabase
    .from('citas').select(COLUMNAS_CITA)
    .eq('solicitud_id', solicitudId).in('estado', ESTADOS_CITA_ACTIVA).gte('fecha', hoyGuayaquil()).limit(50)
  if (errCitas) return no(respuestaErrorBD('crm/citas (descartar, citas)', errCitas))
  for (const cita of (filas ?? []) as unknown as CitaFila[]) {
    const r = await cancelarCita({ personal, userId: personal.user_id }, cita, cancelacion, { sinTarea: true })
    if (!r.ok) return r
  }

  const r = await cambiarEstado({ personal, solicitudId, hacia: 'descartada', motivo })
  return r.ok ? { ok: true, desde: r.desde } : r
}
