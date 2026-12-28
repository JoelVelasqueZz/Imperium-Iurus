'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Briefcase, CalendarDays, Ellipsis, ExternalLink, Inbox, LogOut, MailSearch, MessageCircle, Moon, Newspaper, Scale, Settings, Star, Sun } from 'lucide-react'
import { createSupabaseBrowserClient } from '@/lib/supabase-browser'
import PushNotificationToggle from '@/components/admin/PushNotificationToggle'
import Ventana from '@/components/ui/Ventana'

type Pendientes = { agenda: number; consultas: number; chats: number; ia: number }

// El CRM tiene su propio menú: aquí solo está la entrada, primera del lateral y de "Más".
const CRM = { href: '/admin/crm', label: 'CRM', icon: Briefcase }

const PRINCIPAL = [
  { href: '/admin/agenda',   label: 'Agenda',    icon: CalendarDays,  cuenta: 'agenda' },
  { href: '/admin/contacto', label: 'Consultas', icon: Inbox,         cuenta: 'consultas' },
  { href: '/admin/chats',    label: 'Chats',     icon: MessageCircle, cuenta: 'chats' },
] as const

const RESTO = [
  { href: '/admin/ia',            label: 'Bandeja IA',    icon: MailSearch, cuenta: 'ia' },
  { href: '/admin/blog',          label: 'Blog',          icon: Newspaper },
  { href: '/admin/servicios',     label: 'Servicios',     icon: Scale },
  { href: '/admin/testimonios',   label: 'Testimonios',   icon: Star },
  { href: '/admin/configuracion', label: 'Configuración', icon: Settings },
] as const

const QUE_CUENTA: Record<keyof Pendientes, string> = {
  agenda: 'citas por confirmar', consultas: 'consultas nuevas', chats: 'conversaciones sin leer', ia: 'correos por revisar',
}

/** Las pantallas lo llaman después de cambiar un estado. */
export const avisarPendientes = () => window.dispatchEvent(new Event('pendientes'))

function usePendientes(pathname: string) {
  const [pendientes, setPendientes] = useState<Pendientes | null>(null)
  useEffect(() => {
    let vigente = true
    const cargar = () => {
      if (document.hidden) return
      fetch('/api/admin/pendientes')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (vigente && d) setPendientes(d) })
        .catch(() => {})
    }
    cargar()
    window.addEventListener('pendientes', cargar)
    document.addEventListener('visibilitychange', cargar)
    return () => {
      vigente = false
      window.removeEventListener('pendientes', cargar)
      document.removeEventListener('visibilitychange', cargar)
    }
  }, [pathname])
  return pendientes
}

export default function AdminNav({ ocultarBarra = false, claro, onTema }: {
  ocultarBarra?: boolean
  claro: boolean
  onTema: () => void
}) {
  const pathname = usePathname()
  const router   = useRouter()
  const pendientes = usePendientes(pathname)
  const [masAbierto, setMasAbierto] = useState(false)

  async function handleLogout() {
    const supabase = createSupabaseBrowserClient()
    await supabase.auth.signOut()
    router.push('/admin/login')
    router.refresh()
  }

  const activo = (href: string) => pathname.startsWith(href)
  const seccion = [...PRINCIPAL, ...RESTO].find((s) => activo(s.href))?.label ?? 'Panel'
  const enResto = RESTO.some((s) => activo(s.href))

  const contador = (clave: keyof Pendientes, clase = '') => {
    const n = pendientes?.[clave] ?? 0
    if (!n) return null
    return (
      <span className={`flex h-5 min-w-5 items-center justify-center rounded-full border border-acento bg-barra px-1 text-sm font-semibold leading-none text-texto ${clase}`}>
        <span aria-hidden="true">{n > 99 ? '99+' : n}</span>
        <span className="sr-only">{n} {QUE_CUENTA[clave]}</span>
      </span>
    )
  }

  const fila = (marcada: boolean) =>
    `flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-left text-base font-medium transition-colors lg:text-sm ${
      marcada ? 'bg-texto/10 font-semibold text-acento' : 'text-texto hover:bg-texto/10'
    }`

  const enlace = ({ href, label, icon: Icon }: { href: string; label: string; icon: typeof Inbox }, extra?: React.ReactNode) => (
    <Link key={href} href={href} aria-current={activo(href) ? 'page' : undefined} onClick={() => setMasAbierto(false)} className={fila(activo(href))}>
      <Icon size={20} className="shrink-0" aria-hidden="true" />
      <span className="flex-1">{label}</span>
      {extra}
    </Link>
  )

  const utilidades = (
    <>
      <PushNotificationToggle className={fila(false)} />
      <button type="button" onClick={onTema} className={fila(false)}>
        {claro ? <Moon size={20} className="shrink-0" aria-hidden="true" /> : <Sun size={20} className="shrink-0" aria-hidden="true" />}
        {claro ? 'Modo oscuro' : 'Modo claro'}
      </button>
      <a href="/" target="_blank" rel="noopener noreferrer" className={fila(false)}>
        <ExternalLink size={20} className="shrink-0" aria-hidden="true" /> Ver sitio público
      </a>
      <button type="button" onClick={handleLogout} className={fila(false)}>
        <LogOut size={20} className="shrink-0" aria-hidden="true" /> Cerrar sesión
      </button>
    </>
  )

  return (
    <>
      {/* Escritorio */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-56 flex-col overflow-y-auto border-r border-linea bg-barra lg:flex">
        <div className="flex items-center gap-2.5 px-5 py-5">
          <Image src="/isotipo-aguila-menu.png" alt="" width={225} height={192} className="h-9 w-auto" priority />
          <span className="font-trajan text-sm font-bold leading-tight text-acento">Imperium Iuris</span>
        </div>
        <nav aria-label="Panel" className="flex-1 space-y-1 px-2">
          {enlace(CRM)}
          {PRINCIPAL.map((s) => enlace(s, contador(s.cuenta)))}
          <div className="!my-3 border-t border-linea" />
          {RESTO.map((s) => enlace(s, 'cuenta' in s && contador(s.cuenta)))}
        </nav>
        <div className="space-y-1 border-t border-linea p-2">{utilidades}</div>
      </aside>

      {!ocultarBarra && (
        <>
          {/* Teléfono y tableta: título arriba, secciones abajo */}
          <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center gap-2.5 border-b border-linea bg-barra px-4 lg:hidden">
            <Image src="/isotipo-aguila-menu.png" alt="" width={225} height={192} className="h-7 w-auto" priority />
            <p className="font-trajan text-lg font-bold text-texto">{seccion}</p>
          </header>

          <nav aria-label="Panel" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-linea bg-barra pb-[env(safe-area-inset-bottom)] lg:hidden">
            {PRINCIPAL.map(({ href, label, icon: Icon, cuenta }) => (
              <Link
                key={href}
                href={href}
                aria-current={activo(href) ? 'page' : undefined}
                className={`relative flex h-16 flex-col items-center justify-center gap-1 text-sm ${activo(href) ? 'font-semibold text-acento' : 'font-medium text-texto'}`}
              >
                <Icon size={22} aria-hidden="true" />
                {label}
                {contador(cuenta, 'absolute left-1/2 top-1 ml-2')}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => setMasAbierto(true)}
              aria-haspopup="dialog"
              className={`flex h-16 flex-col items-center justify-center gap-1 text-sm ${enResto ? 'font-semibold text-acento' : 'font-medium text-texto'}`}
            >
              <Ellipsis size={22} aria-hidden="true" />
              Más
            </button>
          </nav>

          {masAbierto && (
            <Ventana titulo="Más" hoja estrecha onClose={() => setMasAbierto(false)}>
              <div className="-mx-2 space-y-1">
                {enlace(CRM)}
                {RESTO.map((s) => enlace(s, 'cuenta' in s && contador(s.cuenta)))}
                <div className="!my-3 border-t border-linea" />
                {utilidades}
              </div>
            </Ventana>
          )}
        </>
      )}
    </>
  )
}
