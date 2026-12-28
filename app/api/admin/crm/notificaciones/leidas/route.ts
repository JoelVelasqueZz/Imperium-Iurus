import { type NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { autorizarApi } from '@/lib/crm/permisos'
import { respuestaErrorBD, respuestaExcepcion, respuestaZod } from '@/lib/crm/errores'
import { notificacionesLeidasSchema } from '@/lib/crm/schemas'
import { registrar } from '@/lib/crm/bitacora'

/**
 * «Marcar todos como leídos»: solo los avisos del PANEL de quien está conectado, sin leer y recibidos hasta
 * `hasta`. Un único registro en la bitácora con la cantidad.
 */
export async function POST(request: NextRequest) {
  const a = await autorizarApi()
  if ('status' in a) return a

  const parsed = notificacionesLeidasSchema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return respuestaZod(parsed.error)

  try {
    const { count, error } = await supabase
      .from('crm_notificaciones')
      .update({ leida_at: new Date().toISOString() }, { count: 'exact' })
      .eq('destinatario_id', a.user.id)
      .eq('canal', 'panel')
      .is('leida_at', null)
      .lte('created_at', parsed.data.hasta)
    if (error) return respuestaErrorBD('admin/crm/notificaciones/leidas POST', error)

    const marcadas = count ?? 0
    if (marcadas > 0) {
      await registrar({ userId: a.user.id, accion: 'actualizar', entidad: 'crm_notificaciones', detalle: { marcadas_leidas: marcadas } })
    }
    return NextResponse.json({ marcadas })
  } catch (e) {
    return respuestaExcepcion('admin/crm/notificaciones/leidas POST', e)
  }
}
