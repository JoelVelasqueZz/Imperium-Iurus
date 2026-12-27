// Visibilidad de solicitudes y contactos (sección 4.2 + decisiones de la Entrega 2).
// Los filtros se aplican EN LA CONSULTA (nunca filtrando después de traer los datos), para que la
// carga progresiva, los conteos, los buscadores y los avisos sean correctos.
import { supabase } from '@/lib/supabase'
import { esTablaAusente } from '@/lib/crm/errores'
import { categoriaAlcance, CrmNoDisponibleError, puede, titularAlCierre, veCasosCerrados, type Personal } from '@/lib/crm/permisos'

/** UUID que nunca existe: sirve para pedir «ninguna fila» sin romper la sintaxis de `in.()`. */
const UUID_NULO = '00000000-0000-0000-0000-000000000000'

export type Alcance =
  | { modo: 'todo' }
  /**
   * Todo lo no reservado, más lo reservado cuyos ids se indican (el equipo propio). Con `cerradas`
   * (quien no ve casos cerrados, 4.2), además se excluyen los cerrados salvo los indicados (titular al cierre).
   */
  | { modo: 'sin_reservados'; incluir: string[]; cerradas?: { incluir: string[] } }
  | { modo: 'solo'; ids: string[] }
  | { modo: 'ninguno' }

// Interfaz mínima de los constructores de consultas de Supabase. Se tipa de forma laxa a propósito:
// los tipos genéricos de postgrest-js son muy profundos y TypeScript se rinde al instanciarlos.
type Filtrable = {
  in: (columna: string, valores: readonly string[]) => any
  eq: (columna: string, valor: boolean) => any
  neq: (columna: string, valor: string) => any
  or: (filtros: string) => any
}

/**
 * Aplica un alcance a una consulta de Supabase. `colId` es la columna que identifica la fila.
 * `extraOr` admite otras condiciones OR (p. ej. el cursor de la paginación): todas se combinan con
 * AND dentro de un único filtro lógico, sin depender de cómo trate PostgREST un `or` repetido.
 */
export function aplicarAlcance<Q>(consulta: Q, alcance: Alcance, colId = 'id', extraOr: string[] = []): Q {
  let q = consulta as unknown as Filtrable
  const ors = [...extraOr]
  switch (alcance.modo) {
    case 'todo':
      break
    case 'sin_reservados':
      if (alcance.incluir.length > 0) ors.push(`reserva_reforzada.eq.false,${colId}.in.(${alcance.incluir.join(',')})`)
      else q = q.eq('reserva_reforzada', false)
      if (alcance.cerradas) {
        if (alcance.cerradas.incluir.length > 0) ors.push(`estado.neq.cerrada,${colId}.in.(${alcance.cerradas.incluir.join(',')})`)
        else q = q.neq('estado', 'cerrada')
      }
      break
    case 'solo':
      q = q.in(colId, alcance.ids.length > 0 ? alcance.ids : [UUID_NULO])
      break
    case 'ninguno':
      q = q.in(colId, [UUID_NULO])
      break
  }
  if (ors.length === 1) q = q.or(ors[0])
  else if (ors.length > 1) q = q.or(`and(${ors.map((e) => `or(${e})`).join(',')})`)
  return q as unknown as Q
}

type FiltrableEmbebido = {
  in: (columna: string, valores: readonly string[]) => any
  eq: (columna: string, valor: boolean) => any
  neq: (columna: string, valor: string) => any
  or: (filtros: string, opciones: { referencedTable: string }) => any
}

/**
 * Igual que `aplicarAlcance`, pero para una tabla HIJA de crm_solicitudes leída con un embebido
 * `crm_solicitudes!inner(...)` (historial de estados, actividades…): el alcance se aplica EN la
 * consulta sobre la solicitud embebida, de modo que las filas de casos que la persona no puede ver
 * nunca salen de la base.
 */
export function aplicarAlcanceEmbebido<Q>(consulta: Q, alcance: Alcance, tabla = 'crm_solicitudes'): Q {
  let q = consulta as unknown as FiltrableEmbebido
  switch (alcance.modo) {
    case 'todo':
      break
    case 'sin_reservados': {
      // Las condiciones OR sobre la tabla embebida van en UN solo filtro (como en `aplicarAlcance`).
      const ors: string[] = []
      if (alcance.incluir.length > 0) ors.push(`reserva_reforzada.eq.false,id.in.(${alcance.incluir.join(',')})`)
      else q = q.eq(`${tabla}.reserva_reforzada`, false)
      if (alcance.cerradas) {
        if (alcance.cerradas.incluir.length > 0) ors.push(`estado.neq.cerrada,id.in.(${alcance.cerradas.incluir.join(',')})`)
        else q = q.neq(`${tabla}.estado`, 'cerrada')
      }
      if (ors.length === 1) q = q.or(ors[0], { referencedTable: tabla })
      else if (ors.length > 1) q = q.or(`and(${ors.map((e) => `or(${e})`).join(',')})`, { referencedTable: tabla })
      break
    }
    case 'solo':
      q = q.in(`${tabla}.id`, alcance.ids.length > 0 ? alcance.ids : [UUID_NULO])
      break
    case 'ninguno':
      q = q.in(`${tabla}.id`, [UUID_NULO])
      break
  }
  return q as unknown as Q
}

/** ¿Puede la persona (según su alcance de contactos) ver esta ficha? Solo para presentar datos ya leídos. */
export function contactoVisibleEn(alcance: Alcance, contacto: { id: string; reserva_reforzada: boolean }): boolean {
  switch (alcance.modo) {
    case 'todo': return true
    case 'sin_reservados': return !contacto.reserva_reforzada || alcance.incluir.includes(contacto.id)
    case 'solo': return alcance.ids.includes(contacto.id)
    case 'ninguno': return false
  }
}

// ─── Pertenencia al equipo ──────────────────────────────────────────────────

type FilaEquipo = {
  solicitud_id: string
  rol: string
  estado: string
  finalizado_at: string | null
  crm_solicitudes: { estado: string; cerrada_at: string | null; contacto_id: string; empresa_id: string | null } | null
}

async function membresias(personalId: string): Promise<FilaEquipo[]> {
  const { data, error } = await supabase
    .from('crm_solicitud_equipo')
    .select('solicitud_id,rol,estado,finalizado_at,crm_solicitudes(estado,cerrada_at,contacto_id,empresa_id)')
    .eq('personal_id', personalId)
    .in('estado', ['activo', 'finalizado'])
  if (error) {
    if (esTablaAusente(error)) throw new CrmNoDisponibleError()
    console.error('[crm/visibilidad] equipo', error.code)
    return []
  }
  return ((data ?? []) as unknown as (Omit<FilaEquipo, 'crm_solicitudes'> & {
    crm_solicitudes: FilaEquipo['crm_solicitudes'] | NonNullable<FilaEquipo['crm_solicitudes']>[]
  })[]).map((f) => ({
    ...f,
    crm_solicitudes: Array.isArray(f.crm_solicitudes) ? (f.crm_solicitudes[0] ?? null) : f.crm_solicitudes,
  }))
}

export type Alcances = {
  solicitudes: Alcance
  contactos: Alcance
  /** Casos en los que la persona está ACTIVA en el equipo (ids). */
  solicitudesActivas: string[]
  /** Contactos (y empresas) de los casos en los que está activa. */
  contactosActivos: string[]
}

/**
 * Alcances de una persona sobre solicitudes y contactos:
 *   · Dirección: todo.
 *   · Coordinación y asistencia: todo lo no reservado, más lo reservado donde estén ACTIVAS en el equipo.
 *     Asistencia, además, no ve casos cerrados salvo donde era titular al cierre (`veCasosCerrados`).
 *   · Asociado y externo: solo sus casos. Un caso cerrado solo lo ve quien era titular al cierre.
 *   · Contactos: igual, salvo que el externo no accede a ninguno.
 */
export async function alcancesDe(personal: Personal): Promise<Alcances> {
  if (categoriaAlcance(personal.rol) === 'todo') {
    // Se calculan igualmente los casos activos: sirven para decidir si «ver_reservado» aplica.
    const filas = await membresias(personal.id)
    const activas = filas.filter((f) => f.estado === 'activo')
    return {
      solicitudes: { modo: 'todo' },
      contactos: { modo: 'todo' },
      solicitudesActivas: activas.map((f) => f.solicitud_id),
      contactosActivos: contactosDe(activas),
    }
  }

  const filas = await membresias(personal.id)
  const activas = filas.filter((f) => f.estado === 'activo')
  const solicitudesActivas = [...new Set(activas.map((f) => f.solicitud_id))]
  const contactosActivos = contactosDe(activas)

  if (categoriaAlcance(personal.rol) === 'sin_reservados') {
    const cerradas = veCasosCerrados(personal.rol) ? undefined : { incluir: titularesAlCierre(filas) }
    return {
      solicitudes: { modo: 'sin_reservados', incluir: solicitudesActivas, ...(cerradas ? { cerradas } : {}) },
      contactos: { modo: 'sin_reservados', incluir: contactosActivos },
      solicitudesActivas,
      contactosActivos,
    }
  }

  // Asociado y externo: casos abiertos donde están activos + casos cerrados donde eran titulares al cierre.
  const visibles = new Set<string>(titularesAlCierre(filas))
  for (const f of filas) {
    if (f.crm_solicitudes?.estado !== 'cerrada' && f.estado === 'activo') visibles.add(f.solicitud_id)
  }
  return {
    solicitudes: { modo: 'solo', ids: [...visibles] },
    contactos: !puede(personal.rol, 'contactos.ver') ? { modo: 'ninguno' } : { modo: 'solo', ids: contactosActivos },
    solicitudesActivas,
    contactosActivos,
  }
}

/** Casos cerrados en los que la persona era titular al cierre (ver `titularAlCierre`). */
function titularesAlCierre(filas: FilaEquipo[]): string[] {
  return [...new Set(filas
    .filter((f) => f.crm_solicitudes?.estado === 'cerrada' && titularAlCierre(f, f.crm_solicitudes.cerrada_at))
    .map((f) => f.solicitud_id))]
}

/**
 * Casos cerrados que la persona NO ve, para excluir sus citas y tareas (esas tablas no tienen el estado
 * del caso). Vacío si ve todos los cerrados. Mismo tope que la exclusión de reservados.
 */
export async function cerradasAjenas(al: Alcances): Promise<string[]> {
  const s = al.solicitudes
  if (s.modo !== 'sin_reservados' || !s.cerradas) return []
  let q = supabase.from('crm_solicitudes').select('id').eq('estado', 'cerrada').limit(1000)
  if (s.cerradas.incluir.length > 0) q = q.not('id', 'in', `(${s.cerradas.incluir.join(',')})`)
  const { data, error } = await q
  if (error) {
    if (esTablaAusente(error)) throw new CrmNoDisponibleError()
    console.error('[crm/visibilidad] cerradas', error.code)
    throw new Error('CRM_ERROR')
  }
  return (data ?? []).map((f) => (f as { id: string }).id)
}

function contactosDe(filas: FilaEquipo[]): string[] {
  const ids = new Set<string>()
  for (const f of filas) {
    if (f.crm_solicitudes?.contacto_id) ids.add(f.crm_solicitudes.contacto_id)
    if (f.crm_solicitudes?.empresa_id) ids.add(f.crm_solicitudes.empresa_id)
  }
  return [...ids]
}

/**
 * De una lista de contactos, cuáles puede ver la persona (consulta con el alcance aplicado).
 * Sirve para mostrar «Contacto reservado» a quien ve una solicitud pero no su contacto.
 */
export async function contactosVisiblesEntre(ids: string[], alcance: Alcance): Promise<Set<string>> {
  const unicos = [...new Set(ids)]
  if (unicos.length === 0) return new Set()
  const consulta = aplicarAlcance(supabase.from('crm_contactos').select('id').in('id', unicos), alcance)
  const { data, error } = await consulta
  if (error) {
    if (esTablaAusente(error)) throw new CrmNoDisponibleError()
    console.error('[crm/visibilidad] contactos visibles', error.code)
    return new Set()
  }
  return new Set((data ?? []).map((f) => (f as { id: string }).id))
}

/**
 * Contactos RESERVADOS que la persona no puede ver (para excluir los pares de «Duplicados» cuya ficha
 * no pueda ver). Con alcance «todo» no hay ninguno.
 */
export async function contactosBloqueados(alcance: Alcance): Promise<string[]> {
  if (alcance.modo !== 'sin_reservados') return []
  let consulta = supabase.from('crm_contactos').select('id').eq('reserva_reforzada', true).limit(1000)
  if (alcance.incluir.length > 0) consulta = consulta.not('id', 'in', `(${alcance.incluir.join(',')})`)
  const { data, error } = await consulta
  if (error) {
    if (esTablaAusente(error)) throw new CrmNoDisponibleError()
    console.error('[crm/visibilidad] contactos bloqueados', error.code)
    throw new Error('CRM_ERROR') // sin la lista no se puede excluir nada: mejor fallar que mostrar reservados
  }
  return (data ?? []).map((f) => (f as { id: string }).id)
}
