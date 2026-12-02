'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BarChart3, Bell, CalendarDays, Clock, ClipboardCheck, Copy, FileText, History, LayoutDashboard, LayoutPanelLeft, ListTodo, ShieldCheck, UserCog, Users, UsersRound, X } from 'lucide-react'
import type { SeccionMenu } from '@/lib/crm/permisos'

const ICONOS = {
  tablero: LayoutDashboard,
  solicitudes: FileText,
  contactos: UsersRound,
  validacion: ShieldCheck,
  duplicados: Copy,
  usuarios: Users,
  bitacora: History,
  personal: UserCog,
  asignaciones: ClipboardCheck,
  agenda: CalendarDays,
  tareas: ListTodo,
  avisos: Bell,
  reportes: BarChart3,
  turnos: Clock,
} as const

type Props = {
  items: SeccionMenu[]
  /** Contador de pendientes por ruta (opcional; las entregas siguientes lo usan). */
  contadores?: Record<string, number>
  /** Dirección ve además el enlace al Panel Admin. */
  mostrarPanelAdmin: boolean
  /** Panel abierto (solo debajo de lg; en escritorio el menú siempre está visible). */
  abierto: boolean
  /** Cierra el panel; `devolverFoco` = el foco vuelve al botón de la barra superior. */
  onCerrar: (devolverFoco: boolean) => void
}

const ENFOCABLES = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function CrmNav({ items, contadores = {}, mostrarPanelAdmin, abierto, onCerrar }: Props) {
  const pathname = usePathname()
  const panel = useRef<HTMLElement>(null)
  const cerrarRef = useRef(onCerrar)
  useEffect(() => { cerrarRef.current = onCerrar })

  // Panel abierto: foco dentro y atrapado, Escape cierra, la página de fondo no se desplaza. Si la ventana
  // pasa a escritorio con el panel abierto, se cierra.
  useEffect(() => {
    if (!abierto) return
    const aside = panel.current
    aside?.querySelector<HTMLElement>('[data-cerrar-menu]')?.focus()
    const desbordeAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const escritorio = window.matchMedia('(min-width: 1024px)')
    const alCambiar = () => {
      if (!escritorio.matches) return
      const activo = document.activeElement as HTMLElement | null
      if (aside && (!activo || activo === document.body || activo.hasAttribute('data-cerrar-menu'))) {
        const destino = aside.querySelector<HTMLElement>('nav a[aria-current="page"]') ?? aside.querySelector<HTMLElement>('nav a')
        destino?.focus()
      }
      cerrarRef.current(false)
    }
    function tecla(e: KeyboardEvent) {
      if (e.key === 'Escape') { e.preventDefault(); cerrarRef.current(true); return }
      if (e.key !== 'Tab' || !aside) return
      const enfocables = [...aside.querySelectorAll<HTMLElement>(ENFOCABLES)]
      if (enfocables.length === 0) return
      const primero = enfocables[0]
      const ultimo = enfocables[enfocables.length - 1]
      if (e.shiftKey && (document.activeElement === primero || !aside.contains(document.activeElement))) { e.preventDefault(); ultimo.focus() }
      else if (!e.shiftKey && (document.activeElement === ultimo || !aside.contains(document.activeElement))) { e.preventDefault(); primero.focus() }
    }
    document.addEventListener('keydown', tecla)
    escritorio.addEventListener('change', alCambiar)
    return () => {
      document.removeEventListener('keydown', tecla)
      escritorio.removeEventListener('change', alCambiar)
      document.body.style.overflow = desbordeAnterior
    }
  }, [abierto])

  const alElegir = () => onCerrar(false)

  return (
    <>
      {abierto && (
        <div aria-hidden="true" onClick={() => onCerrar(true)} className="fixed inset-0 z-40 bg-black/60 lg:hidden" />
      )}
      <aside
        id="crm-menu"
        ref={panel}
        role={abierto ? 'dialog' : undefined}
        aria-modal={abierto ? true : undefined}
        aria-label={abierto ? 'Menú del CRM' : undefined}
        className={`fixed inset-y-0 left-0 z-50 flex w-64 max-w-[85vw] flex-col border-r border-border bg-[#060b12] transition-transform duration-200 lg:z-30 lg:w-56 lg:max-w-none lg:translate-x-0 lg:visible ${
          abierto ? 'visible translate-x-0' : 'invisible -translate-x-full'
        }`}
      >
      {/* Marca centrada (en móvil, con el botón de cerrar) */}
      <div className="relative border-b border-border px-5 py-5 text-center">
        <p className="font-cinzel text-lg font-bold uppercase tracking-[0.35em] text-gold">CRM</p>
        <p className="mt-0.5 font-cinzel text-[10px] uppercase tracking-[0.3em] text-gold/50">Imperium Iuris</p>
        <button
          type="button"
          data-cerrar-menu
          onClick={() => onCerrar(true)}
          aria-label="Cerrar menú"
          className="focus-gold absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded text-text-muted hover:bg-white/5 hover:text-gold lg:hidden"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Secciones del CRM" className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
        {items.map(({ href, label, icono }) => {
          const Icono = ICONOS[icono]
          const activo = href === '/admin/crm' ? pathname === href : pathname.startsWith(href)
          const pendientes = contadores[href] ?? 0
          return (
            <Link
              key={href}
              href={href}
              onClick={alElegir}
              aria-current={activo ? 'page' : undefined}
              className={`focus-gold flex items-center gap-3 rounded px-3 py-2.5 font-montserrat text-xs font-medium uppercase tracking-widest transition-colors ${
                activo ? 'bg-gold/10 text-gold' : 'text-text-muted hover:bg-white/5 hover:text-gold/80'
              }`}
            >
              <Icono size={15} className="shrink-0" aria-hidden="true" />
              <span className="flex-1">{label}</span>
              {pendientes > 0 && (
                <span className="font-montserrat text-[10px] tabular-nums text-gold">{pendientes}</span>
              )}
            </Link>
          )
        })}
      </nav>

      {mostrarPanelAdmin && (
        <div className="border-t border-border p-3">
          <Link
            href="/admin/agenda"
            onClick={alElegir}
            className="focus-gold flex items-center gap-3 rounded px-3 py-2.5 font-montserrat text-xs font-medium uppercase tracking-widest text-text-muted transition-colors hover:bg-white/5 hover:text-gold/80"
          >
            <LayoutPanelLeft size={15} className="shrink-0" aria-hidden="true" />
            Panel Admin
          </Link>
        </div>
      )}
      </aside>
    </>
  )
}
