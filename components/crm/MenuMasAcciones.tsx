'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'

export type AccionMenu = { clave: string; etiqueta: string; onElegir: () => void }

/**
 * Menú «Más acciones» (aria-haspopup="menu"), con el mismo patrón y teclado que el menú Exportar: se abre con
 * clic, Enter, Espacio o flecha abajo; las flechas, Inicio y Fin recorren las opciones; Escape cierra y devuelve
 * el foco al botón; Tab, clic fuera o elegir también cierran. Sin opciones no se dibuja.
 */
export default function MenuMasAcciones({ acciones, etiqueta = 'Más acciones' }: { acciones: AccionMenu[]; etiqueta?: string }) {
  const [abierto, setAbierto] = useState(false)
  const raiz = useRef<HTMLDivElement>(null)
  const boton = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const id = useId()

  useEffect(() => {
    if (!abierto) return
    const fuera = (e: MouseEvent) => { if (raiz.current && !raiz.current.contains(e.target as Node)) setAbierto(false) }
    document.addEventListener('mousedown', fuera)
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
    return () => document.removeEventListener('mousedown', fuera)
  }, [abierto])

  if (acciones.length === 0) return null

  function teclas(e: React.KeyboardEvent) {
    if (e.key === 'Escape') { e.preventDefault(); setAbierto(false); boton.current?.focus(); return }
    if (e.key === 'Tab') { setAbierto(false); return }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    const items = [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]
    const i = items.indexOf(document.activeElement as HTMLElement)
    const siguiente = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1
      : e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length
    items[siguiente]?.focus()
  }

  function elegir(a: AccionMenu) {
    setAbierto(false)
    a.onElegir()
  }

  return (
    <div ref={raiz} className="relative inline-block">
      <button
        ref={boton}
        type="button"
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-controls={abierto ? `${id}-menu` : undefined}
        onClick={() => setAbierto((v) => !v)}
        onKeyDown={(e) => { if (e.key === 'ArrowDown' && !abierto) { e.preventDefault(); setAbierto(true) } }}
        className="focus-gold inline-flex items-center gap-2 border border-border px-4 py-1.5 font-montserrat text-[10px] font-medium uppercase tracking-widest text-text-light transition-colors hover:border-gold hover:text-gold"
      >
        {etiqueta}
        <ChevronDown size={12} aria-hidden="true" />
      </button>
      {abierto && (
        <div
          ref={menu}
          id={`${id}-menu`}
          role="menu"
          aria-label={etiqueta}
          onKeyDown={teclas}
          className="absolute left-0 top-full z-40 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-lg border border-[#33425F] bg-[#111C31] p-1.5 shadow-xl"
        >
          {acciones.map((a) => (
            <button
              key={a.clave}
              type="button"
              role="menuitem"
              tabIndex={-1}
              onClick={() => elegir(a)}
              className="flex h-10 w-full items-center rounded-md px-[14px] text-left font-montserrat text-[14px] text-[#E6EAF2] outline-none transition-colors hover:bg-[#16233D] focus-visible:bg-[#16233D] focus-visible:ring-2 focus-visible:ring-[#D4B25F]"
            >
              {a.etiqueta}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
