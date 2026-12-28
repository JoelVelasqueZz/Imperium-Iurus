// Horas libres de un día: horario de la agenda, festivos, citas y lo ocupado en Google Calendar.
// Lo usan la Agenda pública (GET y POST /api/appointments) y la consulta del administrador (T10).
import { CONFIG_DEFAULTS, generateSlots } from '@/lib/config'
import type { FestivosConfig, HorarioCitasConfig } from '@/lib/config'
import { consultarOcupados, instanteEcuador, type Intervalo } from '@/lib/google-calendar'
import { supabase } from '@/lib/supabase'

const MINUTO_MS = 60_000
const MARGEN_HOY_MIN = 30
/** Quien reserva no espera más que esto por Google. */
const ESPERA_GOOGLE_PUBLICO_MS = 4_000

/** Horario y festivos de la configuración. Lanza si no se pueden leer: sin festivos se ofrecerían días cerrados. */
export async function leerHorario(): Promise<{ horario: HorarioCitasConfig; festivos: FestivosConfig }> {
  const { data, error } = await supabase
    .from('configuracion')
    .select('clave, valor')
    .in('clave', ['horario_citas', 'festivos'])
  if (error) throw new Error(`configuracion: ${error.message}`)

  const map = Object.fromEntries((data ?? []).map((r) => [r.clave as string, r.valor]))
  return {
    horario:  { ...CONFIG_DEFAULTS.horario_citas, ...(map['horario_citas'] ?? {}) },
    festivos: { ...CONFIG_DEFAULTS.festivos,      ...(map['festivos']      ?? {}) },
  }
}

/**
 * Citas no canceladas del día, como intervalos. Las del CRM (con abogado) duran `duracion_min`;
 * las reservadas en la web, un turno de la agenda. Lanza si no se pueden leer.
 */
export async function leerCitas(fecha: string, horario: HorarioCitasConfig): Promise<Intervalo[]> {
  const { data, error } = await supabase
    .from('citas')
    .select('hora, abogado_id, duracion_min')
    .eq('fecha', fecha)
    .neq('estado', 'cancelada')
  if (error) throw new Error(`citas: ${error.message}`)

  return (data ?? []).map((r) => {
    const inicio = instanteEcuador(fecha, (r.hora as string).slice(0, 5)).getTime()
    const minutos = r.abogado_id && r.duracion_min ? (r.duracion_min as number) : horario.intervalo
    return { inicio, fin: inicio + minutos * MINUTO_MS }
  })
}

/**
 * Lo ocupado en Google para la Agenda pública. Si Google falla, tarda o el permiso venció, deja el
 * error en el registro y devuelve una lista vacía: la agenda sigue con las citas del sitio.
 * Sin GOOGLE_CALENDAR_ID la conexión está apagada a propósito y no se registra nada.
 */
async function ocupadosGoogleTolerante(fecha: string): Promise<Intervalo[]> {
  if (!process.env.GOOGLE_CALENDAR_ID?.trim()) return []
  try {
    return await consultarOcupados(fecha, AbortSignal.timeout(ESPERA_GOOGLE_PUBLICO_MS))
  } catch (error) {
    console.error('[agenda] Google Calendar no respondió; se usan solo las citas del sitio:', error)
    return []
  }
}

/** Todo lo ocupado para la Agenda pública. Solo lanza si falla la base de datos. */
export async function ocupadosAgendaPublica(fecha: string, horario: HorarioCitasConfig): Promise<Intervalo[]> {
  const [citas, google] = await Promise.all([leerCitas(fecha, horario), ocupadosGoogleTolerante(fecha)])
  return [...citas, ...google]
}

/** Indica si el turno que empieza a esa hora se cruza con algo ocupado. */
export function turnoOcupado(fecha: string, hora: string, horario: HorarioCitasConfig, ocupados: Intervalo[]): boolean {
  const inicio = instanteEcuador(fecha, hora).getTime()
  const fin = inicio + horario.intervalo * MINUTO_MS
  return ocupados.some((o) => inicio < o.fin && fin > o.inicio)
}

/** Turnos libres del día. Descarta los que ya pasaron o empiezan en 30 minutos o menos. */
export function turnosLibres(fecha: string, horario: HorarioCitasConfig, ocupados: Intervalo[]): string[] {
  const desde = Date.now() + MARGEN_HOY_MIN * MINUTO_MS
  return generateSlots(horario).filter(
    (hora) => instanteEcuador(fecha, hora).getTime() > desde && !turnoOcupado(fecha, hora, horario, ocupados),
  )
}
