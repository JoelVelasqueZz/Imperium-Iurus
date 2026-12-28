'use client'

import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

/**
 * Ventana del sitio y del panel. Se monta solo cuando está abierta.
 * <dialog> da por sí solo el foco encerrado y Escape. En el teléfono ocupa toda
 * la pantalla (o sube desde abajo con `hoja`) y los botones del pie siempre se ven.
 */
export default function Ventana({
  titulo,
  onClose,
  children,
  pie,
  hoja = false,
  estrecha = false,
}: {
  titulo: string
  onClose: () => void
  children: ReactNode
  pie?: ReactNode
  hoja?: boolean
  estrecha?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()

  useEffect(() => {
    const dialog = ref.current
    const anterior = document.body.style.overflow
    if (dialog && !dialog.open) dialog.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = anterior
      dialog?.close()
    }
  }, [])

  return (
    // Tocar fuera cierra por comodidad; Escape y el botón Cerrar cubren el teclado.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose() }}
      className={`fixed inset-0 z-[100] w-full max-w-none animate-subir border-linea bg-barra p-0 text-texto backdrop:bg-black/70 sm:m-auto sm:h-fit sm:max-h-[88dvh] sm:rounded-[10px] sm:border ${estrecha ? 'sm:max-w-md' : 'sm:max-w-2xl'} ${
        hoja ? 'mb-0 mt-auto h-fit max-h-[90dvh] rounded-t-[10px] border-t' : 'm-0 h-dvh max-h-none'
      }`}
    >
      <div className={`flex flex-col ${hoja ? 'max-h-[90dvh]' : 'h-dvh'} sm:h-auto sm:max-h-[88dvh]`}>
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-linea py-2 pl-4 pr-2 sm:pl-6">
          <h2 id={id} className="font-inter text-lg font-semibold text-texto">{titulo}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-suave transition-colors hover:bg-texto/10 hover:text-texto"
          >
            <X size={22} aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6">{children}</div>
        {pie && (
          <div className="shrink-0 border-t border-linea px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:px-6">{pie}</div>
        )}
      </div>
    </dialog>
  )
}
