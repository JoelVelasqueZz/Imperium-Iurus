'use client'

import { createContext, useContext, useState } from 'react'
import { usePathname } from 'next/navigation'
import AdminNav from '@/components/admin/AdminNav'
import { guardarTema } from '@/lib/tema'

const TemaContext = createContext({ claro: false, alternar: () => {} })
/** Modo claro u oscuro del panel; lo usa el menú del CRM, que tiene su propio armazón. */
export const useTemaPanel = () => useContext(TemaContext)

export default function MarcoPanel({ claroInicial = false, children }: { claroInicial?: boolean; children: React.ReactNode }) {
  const pathname = usePathname()
  const [claro, setClaro] = useState(claroInicial)

  const alternar = () => { guardarTema(!claro); setClaro(!claro) }

  // El informe para imprimir va siempre sobre papel blanco.
  if (pathname === '/admin/login' || pathname === '/admin/crm/reportes/imprimir') return <>{children}</>

  const marco = `min-h-dvh bg-fondo text-texto ${claro ? 'tema-claro' : ''}`

  // El CRM trae su propio armazón (menú y barra) en app/admin/crm/(panel)/layout.tsx.
  if (pathname === '/admin/crm' || pathname.startsWith('/admin/crm/')) {
    return <TemaContext.Provider value={{ claro, alternar }}><div className={marco}>{children}</div></TemaContext.Provider>
  }

  // Dentro de una conversación la caja de escribir ocupa el lugar de la barra inferior.
  const enConversacion = /^\/admin\/chats\/.+/.test(pathname)

  return (
    <div className={marco}>
      <AdminNav
        ocultarBarra={enConversacion}
        claro={claro}
        onTema={alternar}
      />
      <div className={`lg:pl-56 ${enConversacion ? '' : 'pb-[calc(4rem+env(safe-area-inset-bottom))] pt-14 lg:pb-0 lg:pt-0'}`}>{children}</div>
    </div>
  )
}
