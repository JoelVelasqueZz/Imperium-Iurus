import { createHash } from 'node:crypto'
import { type NextRequest, NextResponse } from 'next/server'
import { mensajeEntranteSchema } from '@/lib/ia'
import type { ApiResponse } from '@/lib/schemas'
import { secretoValido } from '@/lib/secreto'
import { supabase } from '@/lib/supabase'

// POST — n8n envía aquí cada correo nuevo (T06). Requiere el encabezado x-webhook-secret.
// Responde 201 si lo guardó y 200 si ya existía (T07), para que n8n no lo tome como fallo.
export async function POST(
  request: NextRequest,
): Promise<NextResponse<ApiResponse<{ id: string | null; duplicado: boolean }>>> {
  if (!secretoValido(request.headers.get('x-webhook-secret'), process.env.IA_WEBHOOK_SECRET)) {
    return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ success: false, error: 'Body inválido' }, { status: 400 })
  }

  const parsed = mensajeEntranteSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: 'Datos inválidos', issues: parsed.error.flatten().fieldErrors as Record<string, string[]> },
      { status: 422 },
    )
  }

  const { message_id, remitente, asunto, fecha, cuerpo } = parsed.data
  // Algunos correos llegan sin Message-ID: se usa una huella de su contenido
  const huella = () =>
    `sha256:${createHash('sha256').update([remitente.correo, fecha, asunto, cuerpo].join('\n')).digest('hex')}`

  const { data, error } = await supabase
    .from('mensajes_procesados')
    .upsert(
      {
        message_id: message_id || huella(),
        remitente_nombre: remitente.nombre,
        remitente_correo: remitente.correo,
        asunto,
        cuerpo,
        recibido_at: fecha,
      },
      { onConflict: 'message_id', ignoreDuplicates: true },
    )
    .select('id')

  if (error) {
    // Solo código y mensaje: el detalle de PostgreSQL puede incluir el contenido del correo
    console.error('[ia/webhook/mensaje-nuevo]', error.code, error.message)
    return NextResponse.json({ success: false, error: 'No se pudo guardar el mensaje.' }, { status: 502 })
  }

  const id = data[0]?.id ?? null
  return NextResponse.json({ success: true, data: { id, duplicado: !id } }, { status: id ? 201 : 200 })
}
