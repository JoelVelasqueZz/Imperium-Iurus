'use client'

import { usePathname } from 'next/navigation'
import AdminNav from '@/components/admin/AdminNav'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  if (pathname === '/admin/login') return <>{children}</>

  // Dentro de una conversación la caja de escribir ocupa el lugar de la barra inferior.
  const enConversacion = /^\/admin\/chats\/.+/.test(pathname)

  return (
    <div className="min-h-dvh bg-fondo text-texto">
      <AdminNav ocultarBarra={enConversacion} />
      <div className={`lg:pl-56 ${enConversacion ? '' : 'pb-[calc(4rem+env(safe-area-inset-bottom))] pt-14 lg:pb-0 lg:pt-0'}`}>{children}</div>
    </div>
  )
}
