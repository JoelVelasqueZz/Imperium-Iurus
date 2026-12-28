'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { MessageCircle } from 'lucide-react'
import type { Conversacion } from '@/lib/chats'
import { fechaRelativa } from '@/lib/fechas'
import { createSupabaseBrowserClient } from '@/lib/supabase-browser'
import { avisarPendientes } from '@/components/admin/AdminNav'
import Cabecera from '@/components/admin/ui/Cabecera'
import EstadoVacio, { ErrorCarga } from '@/components/admin/ui/EstadoVacio'
import Avatar from '@/components/chat/Avatar'
import { ALTO_VISIBLE, useAltoVisible } from '@/components/chat/useAltoVisible'

/** Escritorio: lista y conversación juntas. Teléfono: una de las dos. */
export default function MarcoChats({ conversaciones, children }: { conversaciones: Conversacion[] | null; children: ReactNode }) {
  const router   = useRouter()
  const pathname = usePathname()
  const abierta  = pathname.match(/^\/admin\/chats\/([^/]+)/)?.[1] ?? null
  useAltoVisible()

  // La lista se pone al día al cambiar de conversación…
  const rutaAnterior = useRef(pathname)
  useEffect(() => {
    if (rutaAnterior.current === pathname) return
    rutaAnterior.current = pathname
    router.refresh()
  }, [pathname, router])

  // …al llegar cualquier mensaje y al volver a la pestaña.
  useEffect(() => {
    const actualizar = () => { if (!document.hidden) router.refresh() }
    const supabase = createSupabaseBrowserClient()
    const canal = supabase
      .channel('chats-lista')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mensajes' }, actualizar)
      .subscribe()
    document.addEventListener('visibilitychange', actualizar)
    return () => {
      supabase.removeChannel(canal)
      document.removeEventListener('visibilitychange', actualizar)
    }
  }, [router])

  useEffect(() => { avisarPendientes() }, [conversaciones])

  if (!conversaciones?.length && !abierta) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 pt-5 lg:px-8 lg:pt-9">
        <Cabecera titulo="Chats con Clientes" />
        {conversaciones
          ? <EstadoVacio icono={MessageCircle} texto="Aún no hay conversaciones. Empiezan cuando un cliente escribe desde su cuenta." />
          : <ErrorCarga que="las conversaciones" />}
      </main>
    )
  }

  return (
    <div className={`lg:grid lg:h-dvh lg:grid-cols-[20rem_minmax(0,1fr)] ${abierta ? `${ALTO_VISIBLE} lg:translate-y-0` : ''}`}>
      <div className={`lg:flex lg:min-h-0 lg:flex-col lg:border-r lg:border-linea ${abierta ? 'hidden' : ''}`}>
        <h1 className="sr-only font-trajan text-xl font-bold text-acento lg:not-sr-only lg:!px-5 lg:!pb-4 lg:!pt-6">Chats con Clientes</h1>
        <nav aria-label="Conversaciones" className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
          <ul className="divide-y divide-linea border-b border-linea lg:border-t">
            {conversaciones?.map((c) => {
              const activa = c.clienteId === abierta
              const sinLeer = activa ? 0 : c.noLeidos
              const nombre = c.nombre ?? c.email
              return (
                <li key={c.clienteId}>
                  <Link
                    href={`/admin/chats/${c.clienteId}`}
                    aria-current={activa ? 'page' : undefined}
                    className={`flex items-center gap-3 px-4 py-3.5 transition-colors focus-visible:-outline-offset-2 lg:px-5 ${activa ? 'bg-texto/10' : 'hover:bg-texto/5'}`}
                  >
                    <Avatar src={c.avatar} nombre={nombre} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className={`truncate text-base text-texto ${sinLeer ? 'font-bold' : 'font-medium'}`}>{nombre}</span>
                        <span className="shrink-0 text-sm text-suave" suppressHydrationWarning>{fechaRelativa(c.ultimaFecha)}</span>
                      </span>
                      <span className="flex items-center justify-between gap-3">
                        <span className={`truncate text-base ${sinLeer ? 'text-texto' : 'text-suave'}`}>{c.ultimoTexto}</span>
                        {sinLeer > 0 && (
                          <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full border border-acento px-1.5 text-sm font-semibold text-texto">
                            {sinLeer > 99 ? '99+' : sinLeer}<span className="sr-only"> sin leer</span>
                          </span>
                        )}
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
      <div className={`h-full min-h-0 min-w-0 flex-col ${abierta ? 'flex' : 'hidden lg:flex'}`}>{children}</div>
    </div>
  )
}
