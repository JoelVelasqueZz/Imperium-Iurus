import { type NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { isAdminUser } from '@/lib/admin-auth'
import { supabaseErrorResponse } from '@/lib/api-errors'
import { crearEvento } from '@/lib/google-calendar'
import { COLUMNAS_MENSAJE, type MensajeProcesado } from '@/lib/ia'
import { eventoCalendarioSchema } from '@/lib/schemas'
import { supabase } from '@/lib/supabase'
import { getUser } from '@/lib/supabase-server'

// POST — Crear en Google Calendar la audiencia de un mensaje ya revisado (T14, solo admin).
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser()
  if (!isAdminUser(user)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { id } = await params
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: 'Mensaje no encontrado.' }, { status: 404 })

  const parsed = eventoCalendarioSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Datos inválidos', issues: parsed.error.flatten().fieldErrors }, { status: 422 })
  }

  const { data: mensaje, error } = await supabase
    .from('mensajes_procesados').select(COLUMNAS_MENSAJE).eq('id', id).maybeSingle<MensajeProcesado>()
  if (error) return supabaseErrorResponse('admin/ia/evento POST', error, 'Error al leer el mensaje.')
  if (!mensaje) return NextResponse.json({ error: 'Mensaje no encontrado.' }, { status: 404 })
  if (!['confirmado', 'corregido'].includes(mensaje.estado) || !mensaje.humana_es_audiencia) {
    return NextResponse.json({ error: 'Primero confirme que el mensaje es una audiencia.' }, { status: 409 })
  }
  if (mensaje.evento_google_id) {
    return NextResponse.json({ error: 'Este mensaje ya tiene un evento en el calendario.' }, { status: 409 })
  }

  let evento: Awaited<ReturnType<typeof crearEvento>>
  try {
    // El id del evento sale del id del mensaje: Google rechaza un segundo evento con el mismo id,
    // así que un doble clic o un reintento tras un corte no lo duplica.
    evento = await crearEvento(parsed.data, id.replaceAll('-', '').toLowerCase())
  } catch (e) {
    console.error('[admin/ia/evento]', e)
    return NextResponse.json({ error: 'No se pudo crear el evento en Google Calendar.' }, { status: 502 })
  }

  const { data, error: errorGuardado } = await supabase
    .from('mensajes_procesados')
    .update({ evento_google_id: evento.id, evento_url: evento.url })
    .eq('id', id)
    .select(COLUMNAS_MENSAJE)
    .single<MensajeProcesado>()
  if (errorGuardado) {
    return supabaseErrorResponse('admin/ia/evento POST', errorGuardado, 'El evento se creó, pero no se pudo registrar. Vuelva a intentarlo: no se duplicará.')
  }

  return NextResponse.json({ success: true, data, yaExistia: evento.yaExistia }, { status: 201 })
}
