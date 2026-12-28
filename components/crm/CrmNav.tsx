'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BarChart3, Bell, CalendarDays, Clock, ClipboardCheck, Copy, FileText, History, LayoutDashboard, LayoutPanelLeft, ListTodo, Moon, ShieldCheck, Sun, UserCog, Users, UsersRound, X } from 'lucide-react'
import { useTemaPanel } from '@/components/admin/MarcoPanel'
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
  const { claro, alternar } = useTemaPanel()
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
        <div aria-hidden="true" onClick={() => onCerrar(true)} className="fixed inset-0 z-40 bg-black/70 lg:hidden" />
      )}
      <aside
        id="crm-menu"
        ref={panel}
        role={abierto ? 'dialog' : undefined}
        aria-modal={abierto ? true : undefined}
        aria-label={abierto ? 'Menú del CRM' : undefined}
        className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-linea bg-barra transition-transform duration-200 lg:z-30 lg:w-56 lg:max-w-none lg:translate-x-0 lg:visible ${
          abierto ? 'visible translate-x-0' : 'invisible -translate-x-full'
        }`}
      >
      {/* Marca (en móvil, con el botón de cerrar) */}
      <div className="relative flex items-center gap-2.5 border-b border-linea px-5 py-4">
        <Image src="/isotipo-aguila-menu.png" alt="" width={225} height={192} className="h-9 w-auto" priority />
        <p className="font-trajan text-sm font-bold leading-tight text-acento">Imperium Iuris<span className="block text-texto">CRM</span></p>
        <button
          type="button"
          data-cerrar-menu
          onClick={() => onCerrar(true)}
          aria-label="Cerrar menú"
          className="focus-gold absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-md text-suave hover:bg-texto/5 hover:text-acento lg:hidden"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Secciones del CRM" className="flex-1 space-y-0.5 overflow-y-auto px-2 py-3">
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
              className={`focus-gold flex min-h-11 items-center gap-3 rounded-md px-3 font-inter text-base font-medium transition-colors lg:text-sm ${
                activo ? 'bg-texto/10 font-semibold text-acento' : 'text-texto hover:bg-texto/10'
              }`}
            >
              <Icono size={20} className="shrink-0" aria-hidden="true" />
              <span className="flex-1">{label}</span>
              {pendientes > 0 && (
                <span className="font-inter text-sm font-semibold tabular-nums text-acento">{pendientes}</span>
              )}
            </Link>
          )
        })}
      </nav>

      <div className="space-y-1 border-t border-linea p-2">
        <button
          type="button"
          onClick={alternar}
          className="focus-gold flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-left font-inter text-base font-medium text-texto transition-colors hover:bg-texto/10 lg:text-sm"
        >
          {claro ? <Moon size={20} className="shrink-0" aria-hidden="true" /> : <Sun size={20} className="shrink-0" aria-hidden="true" />}
          {claro ? 'Modo oscuro' : 'Modo claro'}
        </button>
        {mostrarPanelAdmin && (
          <Link
            href="/admin/agenda"
            onClick={alElegir}
            className="focus-gold flex min-h-11 items-center gap-3 rounded-md px-3 font-inter text-base font-medium text-texto transition-colors hover:bg-texto/10 lg:text-sm"
          >
            <LayoutPanelLeft size={20} className="shrink-0" aria-hidden="true" />
            Panel admin
          </Link>
        )}
      </div>
      </aside>
    </>
  )
}
