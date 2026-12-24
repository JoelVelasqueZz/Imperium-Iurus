import { NextResponse } from 'next/server'
import { listarProximosEventos } from '@/lib/google-calendar'

export const dynamic = 'force-dynamic'

// GET — Comprobación de la T08: lista los próximos eventos del calendario de pruebas.
// Solo desarrollo: en producción responde 404 para no exponer el calendario.
export async function GET(): Promise<NextResponse> {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ success: false, error: 'No encontrado' }, { status: 404 })
  }

  try {
    return NextResponse.json({ success: true, data: await listarProximosEventos() })
  } catch (error) {
    // El mensaje real de Google ya queda en la terminal (lib/google-calendar.ts)
    const mensaje = error instanceof Error ? error.message : 'Error al consultar Google Calendar'
    return NextResponse.json({ success: false, error: mensaje }, { status: 502 })
  }
}
