'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, Phone, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { BRAND, type NAV_LINKS } from '@/lib/constants'
import Button from '@/components/ui/Button'
import NavAuthButton from '@/components/shared/NavAuthButton'
import { useContactoUrgente } from '@/components/shared/ContactoUrgente'

function esActivo(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`)
}

export default function Navbar({ enlaces }: { enlaces: typeof NAV_LINKS }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const botonMenu = useRef<HTMLButtonElement>(null)
  const { hayTelefono, telUrl } = useContactoUrgente()

  // Con el panel abierto: la página de atrás no se mueve y Escape lo cierra.
  useEffect(() => {
    if (!open) return
    const escritorio = window.matchMedia('(min-width: 1280px)')
    const cerrar = () => setOpen(false)
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      botonMenu.current?.focus()
    }
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', alPresionar)
    escritorio.addEventListener('change', cerrar)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', alPresionar)
      escritorio.removeEventListener('change', cerrar)
    }
  }, [open])

  const botonUrgencia = (clase: string) => (
    <Button href={hayTelefono ? telUrl : '/contacto?tipo=urgencia'} variant="secondary" compacto className={`!border-gold bg-peligro-fondo !text-gold-bright hover:!bg-peligro-fondo hover:!border-gold-bright ${clase}`}>
      <Phone size={18} aria-hidden="true" /> Urgencia 24/7
    </Button>
  )

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b-2 border-gold/60 bg-barra shadow-lg shadow-black/50">
      <nav
        aria-label="Principal"
        className="mx-auto flex h-[60px] max-w-[1400px] items-center justify-between gap-4 px-4 min-[430px]:px-5 lg:h-[72px] lg:px-8"
      >
        <Link href="/" className="flex min-h-11 shrink-0 items-center gap-2.5" aria-label="Imperium Iuris, inicio">
          <Image src="/isotipo-aguila-menu.png" alt="" width={225} height={192} className="h-9 w-auto lg:h-11" priority />
          <span className="whitespace-nowrap font-trajan text-[0.9375rem] font-bold text-gold lg:text-base">{BRAND.name}</span>
        </Link>

        <div className="hidden items-center gap-1 xl:flex">
          {enlaces.map((link) => {
            const activo = esActivo(pathname, link.href)
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={activo ? 'page' : undefined}
                className={`relative flex min-h-11 items-center px-3 font-inter text-sm transition-colors after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-gold after:transition-transform after:duration-300 ${
                  activo ? 'font-semibold text-gold' : 'font-medium text-texto after:scale-x-0 hover:text-gold-bright hover:after:scale-x-100'
                }`}
              >
                {link.label}
              </Link>
            )
          })}
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden xl:block"><NavAuthButton /></div>
          {botonUrgencia('!hidden !text-sm md:!inline-flex')}
          <button
            ref={botonMenu}
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-md text-texto transition-colors hover:bg-texto/10 xl:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={open}
            aria-controls="menu-movil"
          >
            {open ? <X size={26} aria-hidden="true" /> : <Menu size={26} aria-hidden="true" />}
          </button>
        </div>
      </nav>

      {open ? (
        <div
          id="menu-movil"
          className="h-[calc(100dvh-60px)] animate-aparecer overflow-y-auto overscroll-contain border-t border-linea bg-barra px-4 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-2 min-[430px]:px-5 lg:h-[calc(100dvh-72px)] lg:px-8 xl:hidden"
        >
          <div className="mx-auto flex max-w-xl flex-col">
            {enlaces.map((link) => {
              const activo = esActivo(pathname, link.href)
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={activo ? 'page' : undefined}
                  onClick={() => setOpen(false)}
                  className={`flex min-h-12 items-center border-b border-linea py-3 font-inter text-lg ${
                    activo ? 'font-semibold text-gold' : 'font-medium text-texto'
                  }`}
                >
                  {link.label}
                </Link>
              )
            })}
            <NavAuthButton mobile onNavigate={() => setOpen(false)} />
            {botonUrgencia('mt-6 w-full md:!hidden')}
          </div>
        </div>
      ) : null}
    </header>
  )
}
