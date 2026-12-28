import { type NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { isAdminUser } from '@/lib/admin-auth'
import { isDateAvailable } from '@/lib/config'
import { consultarOcupados, instanteEcuador } from '@/lib/google-calendar'
import { leerCitas, leerHorario, turnosLibres } from '@/lib/horas-libres'
import type { ApiResponse } from '@/lib/schemas'
import { getUser } from '@/lib/supabase-server'

const DIA_MS = 24 * 60 * 60_000

const fechaSchema = z
  .string({ required_error: 'La fecha es obligatoria (AAAA-MM-DD)' })
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener el formato AAAA-MM-DD')
  .refine((f) => {
    const d = new Date(`${f}T00:00:00Z`)
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === f
  }, 'La fecha no existe')

// GET — Horas libres de una fecha (T10, solo admin)
// Combina el horario de la agenda, los festivos, las citas y lo ocupado en Google Calendar.
// A diferencia de la Agenda pública, si Google falla responde 502: no da por libre lo que no pudo comprobar.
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
  const finDelDia = instanteEcuador(fecha, '00:00').getTime() + DIA_MS
  if (finDelDia <= Date.now()) {
    return NextResponse.json({ success: false, error: 'La fecha ya pasó' }, { status: 422 })
  }

  try {
    const { horario, festivos } = await leerHorario()
    if (!isDateAvailable(fecha, horario, festivos)) {
      return NextResponse.json({ success: true, data: { fecha, slots: [] } })
    }

    const [citas, google] = await Promise.all([leerCitas(fecha, horario), consultarOcupados(fecha)])
    return NextResponse.json({ success: true, data: { fecha, slots: turnosLibres(fecha, horario, [...citas, ...google]) } })
  } catch (error) {
    console.error('[ia/calendario/disponibilidad]', error)
    return NextResponse.json({ success: false, error: 'No se pudo consultar la disponibilidad.' }, { status: 502 })
  }
}
