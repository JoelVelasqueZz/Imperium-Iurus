'use client'

import { usePathname } from 'next/navigation'
import Navbar from './Navbar'
import Footer from './Footer'
import BarraUrgencia from '@/components/shared/BarraUrgencia'
import UrgencyFloatingButton from '@/components/shared/UrgencyFloatingButton'
import { EnHorarioProvider } from '@/components/shared/ContactoUrgente'
import { useEditMode } from '@/components/providers/EditModeProvider'
import { NAV_LINKS } from '@/lib/constants'

const PORTAL = ['/login', '/chat', '/auth', '/mis-citas', '/registro', '/cuenta']

export default function PublicShell({ enHorario, hayArticulos, children }: {
  enHorario: boolean
  hayArticulos: boolean
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const { isAdmin } = useEditMode()
  // El blog vacío no se anuncia. El administrador sí lo ve, para poder editar la página.
  const enlaces = hayArticulos || isAdmin ? NAV_LINKS : NAV_LINKS.filter((l) => l.href !== '/blog')
  const sinMenu = pathname.startsWith('/admin') || PORTAL.some((ruta) => pathname.startsWith(ruta))

  return (
    <EnHorarioProvider enHorario={enHorario}>
      {sinMenu ? children : (
        <>
          <Navbar enlaces={enlaces} />
          {children}
          <Footer enlaces={enlaces} />
          <BarraUrgencia />
          <UrgencyFloatingButton />
        </>
      )}
    </EnHorarioProvider>
  )
}
