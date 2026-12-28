'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import type { Mensaje } from '@/lib/chats'
import { createSupabaseBrowserClient } from '@/lib/supabase-browser'
import { AvisoEnvio } from '@/components/chat/CajaMensaje'
import ChatCliente from '@/components/chat/ChatCliente'

export default function ChatClientePage() {
  const router   = useRouter()
  const supabase = createSupabaseBrowserClient()

  const [user,     setUser]     = useState<User | null>(null)
  const [mensajes, setMensajes] = useState<Mensaje[]>([])
  const [carga,    setCarga]    = useState<'cargando' | 'lista' | 'fallo'>('cargando')

  const marcarLeidos = useCallback(async (uid: string) => {
    await supabase
      .from('mensajes')
      .update({ leido: true })
      .eq('cliente_id', uid)
      .eq('remitente', 'abogado')
      .eq('leido', false)
  }, [supabase])

  useEffect(() => {
    // canal guardado en variable local para el cleanup correcto
    let channel: ReturnType<typeof supabase.channel> | null = null

    async function init() {
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) { router.push('/login'); return }
      setUser(user)

      // ── Carga inicial ───────────────────────────────────────
      const { data, error: loadError } = await supabase
        .from('mensajes')
        .select('*')
        .eq('cliente_id', user.id)
        .order('created_at', { ascending: true })

      if (loadError) console.error('[chat] Error en la carga inicial:', loadError)
      setCarga(loadError ? 'fallo' : 'lista')
      setMensajes((data ?? []) as Mensaje[])
      if (data?.length) marcarLeidos(user.id)

      // ── Realtime ────────────────────────────────────────────
      channel = supabase
        .channel(`chat-cliente:${user.id}`)
        .on(
          'postgres_changes',
          {
            event:  'INSERT',
            schema: 'public',
            table:  'mensajes',
            filter: `cliente_id=eq.${user.id}`,
          },
          (payload) => {
            setMensajes(prev => {
              if (prev.find(m => m.id === (payload.new as Mensaje).id)) return prev
              return [...prev, payload.new as Mensaje]
            })
            if ((payload.new as Mensaje).remitente === 'abogado') marcarLeidos(user.id)
          },
        )
        .subscribe((_status, err) => {
          if (err) console.error('[chat] Error en el canal:', err)
        })
    }

    init()

    // cleanup correcto: React lo llama al desmontar o antes de re-ejecutar el efecto
    return () => {
      if (channel) supabase.removeChannel(channel)
    }
  }, [router, supabase, marcarLeidos])

  async function enviar(texto: string) {
    const res = await fetch('/api/chat/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texto }),
    })
    if (res.status === 429) throw new AvisoEnvio('Ha enviado muchos mensajes seguidos. Espere un minuto y vuelva a enviarlo; el texto sigue aquí.')
    if (!res.ok) throw new Error(`[chat] Error al enviar mensaje: ${res.status}`)
  }

  async function cerrarSesion() {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const nombre = (user?.user_metadata?.full_name as string) ?? user?.email ?? 'Cliente'

  return (
    <ChatCliente
      nombre={nombre}
      mensajes={mensajes}
      carga={carga}
      onEnviar={enviar}
      onSalir={cerrarSesion}
    />
  )
}
