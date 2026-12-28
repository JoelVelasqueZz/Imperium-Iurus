import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUser } from '@/lib/supabase-server'
import { isAdminUser } from '@/lib/admin-auth'
import { esProxima, limiteProximas } from '@/lib/fechas'

export const dynamic = 'force-dynamic'

// GET — Contadores del menú del panel (solo lectura, solo admin)
export async function GET() {
  const user = await getUser()
  if (!isAdminUser(user)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const limite = limiteProximas()
  const [citas, consultas, mensajes, ia] = await Promise.all([
    supabase.from('citas').select('fecha, hora').eq('estado', 'pendiente').gte('fecha', limite.slice(0, 10)),
    supabase.from('consultas').select('id', { count: 'exact', head: true }).eq('estado', 'nuevo'),
    supabase.from('mensajes').select('cliente_id').eq('remitente', 'cliente').eq('leido', false),
    supabase.from('mensajes_procesados').select('id', { count: 'exact', head: true }).in('estado', ['pendiente_clasificacion', 'clasificado']),
  ])

  return NextResponse.json({
    agenda:    (citas.data ?? []).filter((c) => esProxima(c, limite)).length,
    consultas: consultas.count ?? 0,
    chats:     new Set((mensajes.data ?? []).map((m) => m.cliente_id)).size,
    ia:        ia.count ?? 0,
  })
}
