'use client'

import type { RefObject } from 'react'
import { usePathname } from 'next/navigation'
import { Menu } from 'lucide-react'
import BotonSalir from '@/components/crm/BotonSalir'

const ETIQUETAS: Record<string, string> = {
  crm: 'Tablero',
  solicitudes: 'Solicitudes',
  asignaciones: 'Mis asignaciones',
  validacion: 'Validación',
  contactos: 'Contactos',
  duplicados: 'Duplicados',
  agenda: 'Agenda',
  citas: 'Citas',
  reagendar: 'Reagendar',
  tareas: 'Tareas',
  avisos: 'Avisos',
  personal: 'Personal',
  horario: 'Horario',
  turnos: 'Turnos',
  reportes: 'Reportes',
  usuarios: 'Usuarios',
  equipo: 'Equipo',
  proponer: 'Proponer',
  nuevo: 'Nuevo',
  nueva: 'Nueva',
  editar: 'Editar',
  bitacora: 'Historial',
}

/** "/admin/crm/usuarios/nuevo" → "Usuarios / Nuevo". Los identificadores no se muestran. */
function ubicacion(pathname: string): string {
  const segmentos = pathname.split('/').filter(Boolean).slice(1) // quita "admin"
  const partes = segmentos
    .filter((s) => s in ETIQUETAS)
    .map((s) => ETIQUETAS[s])
  if (partes.length > 1 && partes[0] === 'Tablero') partes.shift()
  return partes.join(' / ') || 'Tablero'
}

type Props = {
  nombre: string
  rolEtiqueta: string
  /** Botón de menú (solo debajo de lg): abre el menú lateral como panel. */
  menuAbierto: boolean
  onAbrirMenu: () => void
  botonMenuRef: RefObject<HTMLButtonElement | null>
}

export default function CrmTopBar({ nombre, rolEtiqueta, menuAbierto, onAbrirMenu, botonMenuRef }: Props) {
  const pathname = usePathname()

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-border bg-primary/95 px-4 backdrop-blur sm:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <button
          ref={botonMenuRef}
          type="button"
          onClick={onAbrirMenu}
          aria-label="Abrir menú"
          aria-expanded={menuAbierto}
          aria-controls="crm-menu"
          className="focus-gold -ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded text-gold hover:bg-white/5 lg:hidden"
        >
          <Menu size={22} aria-hidden="true" />
        </button>
        <p className="truncate font-cinzel text-xs uppercase tracking-[0.25em] text-gold/70">{ubicacion(pathname)}</p>
      </div>
      <div className="flex shrink-0 items-center gap-4">
        <p className="hidden text-right font-montserrat leading-tight sm:block">
          <span className="block text-xs text-text-light">{nombre}</span>
          <span className="block text-[10px] uppercase tracking-widest text-text-muted">{rolEtiqueta}</span>
        </p>
        <BotonSalir />
      </div>
    </header>
  )
}
