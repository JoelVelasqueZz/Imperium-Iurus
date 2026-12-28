import { type NextRequest, NextResponse } from 'next/server'
import { isAdminUser } from '@/lib/admin-auth'
import { crearEvento } from '@/lib/google-calendar'
import { eventoCalendarioSchema, type ApiResponse } from '@/lib/schemas'
import { getUser } from '@/lib/supabase-server'

// POST — Crear un evento en Google Calendar (T09, solo admin)
// Body: { titulo, fecha, hora, duracion, descripcion?, enlace? } — hora de America/Guayaquil
export async function POST(
  request: NextRequest,
): Promise<NextResponse<ApiResponse<{ id: string; url: string | null }>>> {
  const user = await getUser()
  if (!isAdminUser(user)) return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ success: false, error: 'Body inválido' }, { status: 400 })
  }

  const parsed = eventoCalendarioSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: 'Datos inválidos', issues: parsed.error.flatten().fieldErrors as Record<string, string[]> },
      { status: 422 },
    )
  }

  try {
    const { id, url } = await crearEvento(parsed.data)
    return NextResponse.json({ success: true, data: { id, url } }, { status: 201 })
  } catch (error) {
    console.error('[ia/calendario/crear-evento]', error)
    return NextResponse.json({ success: false, error: 'No se pudo crear el evento en Google Calendar.' }, { status: 502 })
  }
}
