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
  equipo: 'Equipo',
  proponer: 'Proponer',
  nuevo: 'Nuevo',
  nueva: 'Nueva',
  editar: 'Editar',
  cuenta: 'Datos de la cuenta',
  bitacora: 'Historial',
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * "/admin/crm/personal/nuevo" → "Personal / Nuevo". Los identificadores no se muestran; si la página fijó
 * un nombre (UbicacionNombre), ocupa el lugar del identificador: "Personal / Ana Pérez".
 */
function ubicacion(pathname: string, nombre: string | null): string {
  const segmentos = pathname.split('/').filter(Boolean).slice(1) // quita "admin"
  const partes = segmentos
    .filter((s) => s in ETIQUETAS || (nombre !== null && UUID.test(s)))
    .map((s) => (s in ETIQUETAS ? ETIQUETAS[s] : (nombre as string)))
  if (partes.length > 1 && partes[0] === 'Tablero') partes.shift()
  return partes.join(' / ') || 'Tablero'
}

type Props = {
  nombre: string
  rolEtiqueta: string
  /** Nombre fijado por la página actual (ver UbicacionNombre). */
  nombreUbicacion: string | null
  /** Botón de menú (solo debajo de lg): abre el menú lateral como panel. */
  menuAbierto: boolean
  onAbrirMenu: () => void
  botonMenuRef: RefObject<HTMLButtonElement | null>
}

export default function CrmTopBar({ nombre, rolEtiqueta, nombreUbicacion, menuAbierto, onAbrirMenu, botonMenuRef }: Props) {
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
        {/* En escritorio la sección ya la dice el título de la página y el enlace de volver; aquí solo en móvil. */}
        <p className="truncate font-cinzel text-sm text-gold/70 lg:hidden">{ubicacion(pathname, nombreUbicacion)}</p>
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-4">
        <p className="hidden text-right font-montserrat leading-tight sm:block">
          <span className="block text-xs text-text-light">{nombre}</span>
          <span className="block text-[10px] uppercase tracking-widest text-text-muted">{rolEtiqueta}</span>
        </p>
        <BotonSalir />
      </div>
    </header>
  )
}
