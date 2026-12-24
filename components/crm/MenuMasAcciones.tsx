'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, MoreHorizontal } from 'lucide-react'
import { BOTON_BARRA } from '@/components/crm/estilos'

export type AccionMenu = { clave: string; etiqueta: string; onElegir: () => void }

/**
 * Menú «Más acciones» (aria-haspopup="menu"), con el mismo patrón y teclado que el menú Exportar: se abre con
 * clic, Enter, Espacio o flecha abajo; las flechas, Inicio y Fin recorren las opciones; Escape cierra y devuelve
 * el foco al botón; Tab, clic fuera o elegir también cierran. Sin opciones no se dibuja.
 */
export default function MenuMasAcciones({ acciones, etiqueta = 'Más acciones', claseBoton = BOTON_BARRA, soloIcono = false, alinear = 'izquierda' }: {
  acciones: AccionMenu[]
  etiqueta?: string
  claseBoton?: string
  /** Botón «⋯» sin texto visible; `etiqueta` pasa a ser su aria-label. */
  soloIcono?: boolean
  /** Borde del botón con el que se alinea el menú ('derecha' cuando el botón está al final de la fila). */
  alinear?: 'izquierda' | 'derecha'
}) {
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
        aria-label={soloIcono ? etiqueta : undefined}
        title={soloIcono ? etiqueta : undefined}
        onClick={() => setAbierto((v) => !v)}
        onKeyDown={(e) => { if (e.key === 'ArrowDown' && !abierto) { e.preventDefault(); setAbierto(true) } }}
        className={`${claseBoton} gap-2`}
      >
        {soloIcono ? <MoreHorizontal size={18} aria-hidden="true" /> : (
          <>
            {etiqueta}
            <ChevronDown size={12} aria-hidden="true" />
          </>
        )}
      </button>
      {abierto && (
        <div
          ref={menu}
          id={`${id}-menu`}
          role="menu"
          aria-label={etiqueta}
          onKeyDown={teclas}
          className={`absolute ${alinear === 'derecha' ? 'right-0' : 'left-0'} top-full z-40 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-lg border border-[color:var(--crm-borde-fuerte)] bg-[var(--crm-superficie)] p-1.5 shadow-xl`}
        >
          {acciones.map((a) => (
            <button
              key={a.clave}
              type="button"
              role="menuitem"
              tabIndex={-1}
              onClick={() => elegir(a)}
              className="flex h-10 w-full items-center rounded-md px-[14px] text-left font-montserrat text-[14px] text-[color:var(--crm-texto-menu)] outline-none transition-colors hover:bg-[var(--crm-activo)] focus-visible:bg-[var(--crm-activo)] focus-visible:ring-2 focus-visible:ring-gold"
            >
              {a.etiqueta}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
