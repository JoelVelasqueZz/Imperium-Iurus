// Datos clave y contadores de la cabecera de un caso: titular, próxima cita, tareas abiertas y expediente.
// Solo lectura y solo lo que la persona ya ve en las pestañas: cada dato se pide únicamente si su pestaña
// existe para ese nivel, con la misma consulta y el mismo alcance. Nunca trae el contenido de las actividades
// ni datos del contacto: solo cantidades, un nombre de titular, dos fechas y la etapa del expediente.
import { supabase } from '@/lib/supabase'
import { esTablaAusente } from '@/lib/crm/errores'
import { CrmNoDisponibleError, cronologiaDe, puedeVerExpediente, recibeJuridicas, type NivelVista, type Personal } from '@/lib/crm/permisos'
import { obtenerExpediente } from '@/lib/crm/expediente'
import { contarCronologia, sinJuridicas } from '@/lib/crm/actividades'
import { equipoDeSolicitud } from '@/lib/crm/asignacion'
import { listarCitas } from '@/lib/crm/citas'

export type ResumenCaso = {
  /** undefined: el rol no ve la pestaña Equipo. null: no hay titular. */
  titular?: { nombre: string; confirmado: boolean } | null
  /** undefined: el rol no ve la pestaña Citas. null: sin citas próximas. */
  proximaCita?: { fecha: string; hora: string } | null
  /** undefined: el rol no ve la pestaña Cronología. */
  tareas?: { abiertas: number; vencidas: number; proximaVence: string | null }
  /** Contadores de las pestañas Cronología (actividades), Citas (activas) y Equipo (miembros vigentes). */
  actividades?: number
  citasActivas?: number
  equipo?: number
  /** undefined: el rol no ve el expediente. null: sin registrar. */
  expediente?: { etapa: string | null; estado: string | null } | null
}

const ESTADOS_EQUIPO_VIGENTE = new Set(['propuesto', 'pendiente_confirmacion', 'activo', 'en_reserva'])

type ConOr = { or: (f: string) => unknown }

/** Pestañas que ve cada nivel (igual que la página de la solicitud). */
export function pestanasDeNivel(nivel: NivelVista): { equipo: boolean; citas: boolean; cronologia: boolean } {
  const completa = nivel === 'completo' || nivel === 'sin_juridico'
  return {
    equipo: completa,
    citas: completa || nivel === 'resumen_cita',
    cronologia: completa || nivel === 'reducido',
  }
}

async function contarTareas(personal: Personal, solicitudId: string, nivel: NivelVista) {
  const modo = cronologiaDe(nivel)
  if (!modo) return { abiertas: 0, vencidas: 0, proximaVence: null }
  const ahora = new Date().toISOString()
  const consulta = (columna: string, opciones?: { count: 'exact'; head: true }) => {
    let q = supabase
      .from('crm_actividades')
      .select(columna, opciones)
      .eq('solicitud_id', solicitudId)
      .eq('tipo', 'tarea')
      .eq('estado_tarea', 'pendiente')
    // Mismos filtros que la cronología: asistencia sin jurídicas; externo, solo lo suyo.
    if (modo === 'sin_juridico' || !recibeJuridicas(personal.rol)) q = sinJuridicas(q)
    if (modo === 'propia') q = (q as unknown as ConOr).or(`responsable_id.eq.${personal.id},autor_id.eq.${personal.user_id ?? '00000000-0000-0000-0000-000000000000'}`) as typeof q
    return q
  }
  const contar = () => consulta('id', { count: 'exact', head: true })
  const [a, v, p] = await Promise.all([
    contar(),
    contar().lt('vence_at', ahora),
    consulta('vence_at').not('vence_at', 'is', null).order('vence_at', { ascending: true }).limit(1),
  ])
  for (const r of [a, v, p]) {
    if (r.error) {
      if (esTablaAusente(r.error)) throw new CrmNoDisponibleError()
      console.error('[crm/resumen-caso] tareas', r.error.code)
      throw new Error('CRM_ERROR')
    }
  }
  const primera = ((p.data ?? []) as unknown as { vence_at: string }[])[0]
  return { abiertas: a.count ?? 0, vencidas: v.count ?? 0, proximaVence: primera?.vence_at ?? null }
}

/** `cerrado`: en un caso cerrado las tareas pendientes no se pueden completar, así que no cuentan como abiertas. */
export async function resumenDeCaso(personal: Personal, solicitudId: string, nivel: NivelVista, cerrado = false): Promise<ResumenCaso> {
  const ve = pestanasDeNivel(nivel)
  const [titular, citas, tareas, expediente, cronologia] = await Promise.all([
    ve.equipo ? equipoDeSolicitud(solicitudId) : Promise.resolve(undefined),
    ve.citas ? listarCitas(personal, { solicitudId, soloActivas: true }) : Promise.resolve(undefined),
    ve.cronologia ? (cerrado ? Promise.resolve({ abiertas: 0, vencidas: 0, proximaVence: null }) : contarTareas(personal, solicitudId, nivel)) : Promise.resolve(undefined),
    puedeVerExpediente(nivel) ? obtenerExpediente(solicitudId) : Promise.resolve(undefined),
    ve.cronologia ? contarCronologia(personal, solicitudId, nivel) : Promise.resolve(undefined),
  ])
  const out: ResumenCaso = {}
  if (titular) {
    const t = titular.find((m) => m.rol === 'titular' && m.estado === 'activo')
      ?? titular.find((m) => m.rol === 'titular' && m.estado === 'pendiente_confirmacion')
    out.titular = t ? { nombre: t.nombre, confirmado: t.estado === 'activo' } : null
    out.equipo = titular.filter((m) => ESTADOS_EQUIPO_VIGENTE.has(m.estado)).length
  }
  if (citas) {
    const c = citas.find((x) => !x.ya_paso) // ya vienen ordenadas por fecha y hora
    out.proximaCita = c ? { fecha: c.fecha, hora: c.hora } : null
    out.citasActivas = citas.length
  }
  if (tareas) out.tareas = tareas
  if (cronologia) out.actividades = cronologia.todo
  if (expediente !== undefined) out.expediente = expediente ? { etapa: expediente.etapa_procesal, estado: expediente.estado_procesal } : null
  return out
}
