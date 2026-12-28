import { type NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { isAdminUser } from '@/lib/admin-auth'
import { supabaseErrorResponse } from '@/lib/api-errors'
import { COLUMNAS_MENSAJE, revisionSchema, type EstadoMensaje, type MensajeProcesado } from '@/lib/ia'
import { supabase } from '@/lib/supabase'
import { getUser } from '@/lib/supabase-server'

// PATCH — Confirmar, corregir o rechazar la clasificación de la IA (T13, solo admin).
// Las columnas ia_* nunca se tocan aquí: se comparan con humana_* para medir la precisión.
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser()
  if (!user || !isAdminUser(user)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { id } = await params
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: 'Mensaje no encontrado.' }, { status: 404 })

  const parsed = revisionSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Datos inválidos', issues: parsed.error.flatten().fieldErrors }, { status: 422 })
  }

  const { data: actual, error: errorLectura } = await supabase
    .from('mensajes_procesados').select(COLUMNAS_MENSAJE).eq('id', id).maybeSingle<MensajeProcesado>()
  if (errorLectura) return supabaseErrorResponse('admin/ia PATCH', errorLectura, 'Error al leer el mensaje.')
  if (!actual) return NextResponse.json({ error: 'Mensaje no encontrado.' }, { status: 404 })

  const revision = parsed.data
  if (revision.accion === 'confirmar' && actual.estado !== 'clasificado') {
    return NextResponse.json({ error: 'Solo se puede confirmar un mensaje clasificado y sin revisar.' }, { status: 409 })
  }
  // Con el evento ya en el calendario, cambiar la revisión los dejaría en desacuerdo
  if (actual.evento_google_id) {
    return NextResponse.json({ error: 'Este mensaje ya tiene un evento en el calendario.' }, { status: 409 })
  }

  const etiqueta =
    revision.accion === 'confirmar'
      ? {
          estado: 'confirmado' satisfies EstadoMensaje,
          humana_area_id: actual.ia_area_id,
          humana_urgencia: actual.ia_urgencia,
          humana_tipo_actuacion: actual.ia_tipo_actuacion,
          humana_es_audiencia: actual.ia_es_audiencia,
        }
      : revision.accion === 'corregir'
        ? {
            estado: 'corregido' satisfies EstadoMensaje,
            humana_area_id: revision.area_id,
            humana_urgencia: revision.urgencia,
            humana_tipo_actuacion: revision.tipo_actuacion,
            humana_es_audiencia: revision.es_audiencia,
          }
        : {
            estado: 'rechazado' satisfies EstadoMensaje,
            humana_area_id: null,
            humana_urgencia: null,
            humana_tipo_actuacion: null,
            humana_es_audiencia: null,
          }

  // Se exige el mismo estado que se leyó: si otra persona lo revisó a la vez, no se pisa
  const { data, error } = await supabase
    .from('mensajes_procesados')
    .update({ ...etiqueta, revisado_por: user.id, revisado_at: new Date().toISOString() })
    .eq('id', id)
    .eq('estado', actual.estado)
    .is('evento_google_id', null)
    .select(COLUMNAS_MENSAJE)
    .maybeSingle<MensajeProcesado>()

  if (error?.code === '23503') return NextResponse.json({ error: 'El área seleccionada no existe.' }, { status: 422 })
  if (error) return supabaseErrorResponse('admin/ia PATCH', error, 'Error al guardar la revisión.')
  if (!data) return NextResponse.json({ error: 'El mensaje cambió mientras lo revisaba. Recargue la página.' }, { status: 409 })

  return NextResponse.json({ success: true, data })
}
