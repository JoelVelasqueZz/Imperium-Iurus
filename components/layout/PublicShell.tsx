'use client'

import { usePathname } from 'next/navigation'
import Navbar from './Navbar'
import Footer from './Footer'
import BarraUrgencia from '@/components/shared/BarraUrgencia'
import UrgencyFloatingButton from '@/components/shared/UrgencyFloatingButton'
import { EnHorarioProvider } from '@/components/shared/ContactoUrgente'

const PORTAL = ['/login', '/chat', '/auth', '/mis-citas']

export default function PublicShell({ enHorario, children }: { enHorario: boolean; children: React.ReactNode }) {
  const pathname = usePathname()
  const sinMenu = pathname.startsWith('/admin') || PORTAL.some((ruta) => pathname.startsWith(ruta))

  return (
    <EnHorarioProvider enHorario={enHorario}>
      {sinMenu ? children : (
        <>
          <Navbar />
          {children}
          <Footer />
          <BarraUrgencia />
          <UrgencyFloatingButton />
        </>
      )}
    </EnHorarioProvider>
  )
}
