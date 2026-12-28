'use client'

import { usePathname } from 'next/navigation'
import Navbar from './Navbar'
import Footer from './Footer'
import AparecerAlBajar from '@/components/shared/AparecerAlBajar'
import BarraUrgencia from '@/components/shared/BarraUrgencia'
import UrgencyFloatingButton from '@/components/shared/UrgencyFloatingButton'
import { EnHorarioProvider } from '@/components/shared/ContactoUrgente'
import { NAV_LINKS } from '@/lib/constants'

const PORTAL = ['/login', '/chat', '/auth', '/mis-citas', '/registro', '/cuenta']

export default function PublicShell({ enHorario, children }: {
  enHorario: boolean
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const sinMenu = pathname.startsWith('/admin') || PORTAL.some((ruta) => pathname.startsWith(ruta))

  return (
    <EnHorarioProvider enHorario={enHorario}>
      {sinMenu ? children : (
        <>
          <Navbar enlaces={NAV_LINKS} />
          {children}
          <Footer enlaces={NAV_LINKS} />
          <AparecerAlBajar />
          <BarraUrgencia />
          <UrgencyFloatingButton />
        </>
      )}
    </EnHorarioProvider>
  )
}
