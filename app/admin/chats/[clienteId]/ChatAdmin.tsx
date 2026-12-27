'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import type { Mensaje } from '@/lib/chats'
import { createSupabaseBrowserClient } from '@/lib/supabase-browser'
import Avatar from '@/components/chat/Avatar'
import CajaMensaje from '@/components/chat/CajaMensaje'
import ListaMensajes from '@/components/chat/ListaMensajes'
import { enviarMensajeAdmin } from './actions'

type Cliente = {
  id: string
  email: string
  nombre: string | null
  avatar: string | null
}

type Props = {
  clienteId: string
  cliente: Cliente
  mensajesIniciales: Mensaje[]
}

export default function ChatAdmin({ clienteId, cliente, mensajesIniciales }: Props) {
  const supabase  = createSupabaseBrowserClient()

  const [prevClienteId, setPrevClienteId] = useState(clienteId)
  const [prevIniciales, setPrevIniciales] = useState(mensajesIniciales)
  const [mensajes, setMensajes] = useState<Mensaje[]>(mensajesIniciales)

  // Si el admin navega de un chat a otro sin recargar la página, React reutiliza
  // esta misma instancia — sin este chequeo, los mensajes del cliente anterior
  // quedarían visibles bajo el nombre del nuevo cliente.
  if (clienteId !== prevClienteId) {
    setPrevClienteId(clienteId)
    setPrevIniciales(mensajesIniciales)
    setMensajes(mensajesIniciales)
  } else if (mensajesIniciales !== prevIniciales) {
    // Datos frescos del servidor (ej. al volver a la pestaña): se completan los
    // mensajes que faltaran sin perder los que ya llegaron en tiempo real.
    setPrevIniciales(mensajesIniciales)
    const ids = new Set(mensajesIniciales.map((m) => m.id))
    setMensajes([...mensajesIniciales, ...mensajes.filter((m) => !ids.has(m.id))])
  }

  // Realtime — el SELECT policy permite al admin ver todos los mensajes
  useEffect(() => {
    const channel = supabase
      .channel(`chat-admin:${clienteId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'mensajes', filter: `cliente_id=eq.${clienteId}` },
        (payload) => {
          setMensajes(prev => {
            if (prev.find(m => m.id === (payload.new as Mensaje).id)) return prev
            return [...prev, payload.new as Mensaje]
          })
        },
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [clienteId, supabase])

  const nombreCliente = cliente.nombre ?? cliente.email

  return (
    <>
      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-linea bg-barra pl-1 pr-4 lg:px-8">
        <Link href="/admin/chats" aria-label="Volver a la lista de chats" className="flex h-11 w-11 items-center justify-center rounded-md text-texto hover:bg-texto/10 lg:hidden">
          <ArrowLeft size={22} aria-hidden="true" />
        </Link>
        <Avatar src={cliente.avatar} nombre={nombreCliente} />
        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-texto">{nombreCliente}</p>
          {cliente.nombre && <p className="truncate text-sm text-suave">{cliente.email}</p>}
        </div>
      </header>

      <ListaMensajes
        mensajes={mensajes}
        propio="abogado"
        nombreOtro={nombreCliente}
        mostrarLeido
        vacio={<p className="text-base text-suave">Todavía no hay mensajes. Puede iniciar la conversación.</p>}
      />

      <CajaMensaje key={clienteId} etiqueta={`Responder a ${nombreCliente}`} onEnviar={(t) => enviarMensajeAdmin(clienteId, t)} />
    </>
  )
}
