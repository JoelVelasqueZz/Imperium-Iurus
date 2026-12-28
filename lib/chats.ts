import { supabase } from '@/lib/supabase'

export type Mensaje = {
  id: string
  cliente_id: string
  remitente: 'cliente' | 'abogado'
  texto: string
  created_at: string
  leido: boolean
}

export type Conversacion = {
  clienteId: string
  email: string
  nombre: string | null
  avatar: string | null
  ultimoTexto: string
  ultimaFecha: string
  noLeidos: number
}

/** Conversaciones del panel, la más reciente primero. `null` si la base no responde. */
export async function getConversaciones(): Promise<Conversacion[] | null> {
  const { data: msgs, error } = await supabase
    .from('mensajes')
    .select('cliente_id, texto, created_at, leido, remitente')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[admin/chats]', error)
    return null
  }
  if (!msgs?.length) return []

  // Agrupar por cliente — primer registro = más reciente
  const map = new Map<string, { ultimoTexto: string; ultimaFecha: string; noLeidos: number }>()
  for (const m of msgs) {
    if (!map.has(m.cliente_id)) {
      map.set(m.cliente_id, { ultimoTexto: m.texto, ultimaFecha: m.created_at, noLeidos: 0 })
    }
    if (m.remitente === 'cliente' && !m.leido) {
      map.get(m.cliente_id)!.noLeidos++
    }
  }

  // Obtener info de usuarios via Auth Admin API
  const { data: { users } } = await supabase.auth.admin.listUsers({ perPage: 1000 })
  const userMap = new Map(users.map(u => [u.id, u]))

  return [...map.entries()]
    .map(([clienteId, info]) => {
      const u = userMap.get(clienteId)
      return {
        clienteId,
        email:  u?.email ?? 'Desconocido',
        nombre: (u?.user_metadata?.full_name as string) ?? null,
        avatar: (u?.user_metadata?.avatar_url as string) ?? null,
        ...info,
      }
    })
    .sort((a, b) => new Date(b.ultimaFecha).getTime() - new Date(a.ultimaFecha).getTime())
}
