import { type NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { isAdminUser } from '@/lib/admin-auth'
import { CONFIG_DEFAULTS, generateSlots, isDateAvailable } from '@/lib/config'
import type { FestivosConfig, HorarioCitasConfig } from '@/lib/config'
import { consultarOcupados, instanteEcuador, type Intervalo } from '@/lib/google-calendar'
import type { ApiResponse } from '@/lib/schemas'
import { supabase } from '@/lib/supabase'
import { getUser } from '@/lib/supabase-server'

const MINUTO_MS = 60_000
const MARGEN_HOY_MIN = 30 // Igual que GET /api/appointments

const fechaSchema = z
  .string({ required_error: 'La fecha es obligatoria (AAAA-MM-DD)' })
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener el formato AAAA-MM-DD')
  .refine((f) => {
    const d = new Date(`${f}T00:00:00Z`)
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === f
  }, 'La fecha no existe')

/** Horario y festivos de la configuración. Lanza si no se pueden leer: sin festivos se ofrecerían días cerrados. */
async function leerHorario(): Promise<{ horario: HorarioCitasConfig; festivos: FestivosConfig }> {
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
 * las reservadas en la web, un turno de la agenda.
 */
async function leerCitas(fecha: string, turnoMs: number): Promise<Intervalo[]> {
  const { data, error } = await supabase
    .from('citas')
    .select('hora, abogado_id, duracion_min')
    .eq('fecha', fecha)
    .neq('estado', 'cancelada')
  if (error) throw new Error(`citas: ${error.message}`)

  return (data ?? []).map((r) => {
    const inicio = instanteEcuador(fecha, (r.hora as string).slice(0, 5)).getTime()
    const duracionMs = r.abogado_id && r.duracion_min ? (r.duracion_min as number) * MINUTO_MS : turnoMs
    return { inicio, fin: inicio + duracionMs }
  })
}

// GET — Horas libres de una fecha (T10, solo admin)
// Combina el horario de la agenda, los festivos, las citas y lo ocupado en Google Calendar.
export async function GET(
  request: NextRequest,
): Promise<NextResponse<ApiResponse<{ fecha: string; slots: string[] }>>> {
  const user = await getUser()
  if (!isAdminUser(user)) return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })

  const parsed = fechaSchema.safeParse(request.nextUrl.searchParams.get('fecha') ?? undefined)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0].message }, { status: 422 })
  }
  const fecha = parsed.data
  const ahora = Date.now()
  const finDelDia = instanteEcuador(fecha, '00:00').getTime() + 24 * 60 * MINUTO_MS
  if (finDelDia <= ahora) {
    return NextResponse.json({ success: false, error: 'La fecha ya pasó' }, { status: 422 })
  }

  try {
    const { horario, festivos } = await leerHorario()
    if (!isDateAvailable(fecha, horario, festivos)) {
      return NextResponse.json({ success: true, data: { fecha, slots: [] } })
    }

    const duracionMs = horario.intervalo * MINUTO_MS
    const [citas, google] = await Promise.all([leerCitas(fecha, duracionMs), consultarOcupados(fecha)])
    const ocupados = [...citas, ...google]

    const slots = generateSlots(horario).filter((hora) => {
      const inicio = instanteEcuador(fecha, hora).getTime()
      if (inicio <= ahora + MARGEN_HOY_MIN * MINUTO_MS) return false
      return !ocupados.some((o) => inicio < o.fin && inicio + duracionMs > o.inicio)
    })
    return NextResponse.json({ success: true, data: { fecha, slots } })
  } catch (error) {
    console.error('[ia/calendario/disponibilidad]', error)
    return NextResponse.json({ success: false, error: 'No se pudo consultar la disponibilidad.' }, { status: 502 })
  }
}
