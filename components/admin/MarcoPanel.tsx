'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import AdminNav from '@/components/admin/AdminNav'
import { guardarTema } from '@/lib/tema'

export default function MarcoPanel({ claroInicial = false, children }: { claroInicial?: boolean; children: React.ReactNode }) {
  const pathname = usePathname()
  const [claro, setClaro] = useState(claroInicial)

  if (pathname === '/admin/login') return <>{children}</>

  // Dentro de una conversación la caja de escribir ocupa el lugar de la barra inferior.
  const enConversacion = /^\/admin\/chats\/.+/.test(pathname)

  return (
    <div className={`min-h-dvh bg-fondo text-texto ${claro ? 'tema-claro' : ''}`}>
      <AdminNav
        ocultarBarra={enConversacion}
        claro={claro}
        onTema={() => { guardarTema(!claro); setClaro(!claro) }}
      />
      <div className={`lg:pl-56 ${enConversacion ? '' : 'pb-[calc(4rem+env(safe-area-inset-bottom))] pt-14 lg:pb-0 lg:pt-0'}`}>{children}</div>
    </div>
  )
}
