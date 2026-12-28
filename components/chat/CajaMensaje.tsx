'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { Loader2, SendHorizontal } from 'lucide-react'
import { claseBoton } from '@/components/ui/Button'
import { MensajeError } from '@/components/ui/Campo'

const FALLO = 'No se envió. Revise la conexión y vuelva a enviarlo; el texto sigue aquí.'

/**
 * Caja fija del chat. No se bloquea mientras envía (en el teléfono se cerraría el teclado)
 * y, si el envío falla, devuelve el texto. `onEnviar` rechaza la promesa cuando falla.
 */
export default function CajaMensaje({
  etiqueta,
  onEnviar,
  desactivada = false,
  maximo,
}: {
  etiqueta: string
  onEnviar: (texto: string) => Promise<void>
  desactivada?: boolean
  maximo?: number
}) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Crece con el texto hasta unas cinco líneas.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight + 2, 146)}px`
  }, [texto])

  async function enviar() {
    const t = texto.trim()
    if (!t || enviando || desactivada) return
    setEnviando(true)
    setError(null)
    setTexto('')
    ref.current?.focus()
    try {
      await onEnviar(t)
    } catch (e) {
      setTexto((nuevo) => (nuevo ? `${t}\n${nuevo}` : t))
      setError(e instanceof AvisoEnvio ? e.message : FALLO)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); enviar() }}
      className="shrink-0 border-t border-linea bg-barra px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 lg:px-8"
    >
      <div className="mx-auto max-w-3xl">
        {error && <MensajeError className="!mt-0 mb-2">{error}</MensajeError>}
        <div className="flex items-end gap-3">
          <textarea
            ref={ref}
            rows={1}
            value={texto}
            maxLength={maximo}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              // Con teclado físico, Enter envía. En el teléfono hace salto de línea.
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia('(pointer: fine)').matches) {
                e.preventDefault()
                enviar()
              }
            }}
            placeholder="Escriba su mensaje"
            aria-label={etiqueta}
            disabled={desactivada}
            className="campo min-w-0 flex-1 resize-none"
          />
          <button type="submit" disabled={!texto.trim() || desactivada} aria-disabled={enviando || undefined} aria-label={enviando ? 'Enviando' : 'Enviar'} className={`${claseBoton()} w-12 shrink-0 !px-0 sm:w-auto sm:!px-5`}>
            {enviando ? <Loader2 size={20} className="animate-spin" aria-hidden="true" /> : <SendHorizontal size={20} aria-hidden="true" />}
            <span className="hidden sm:inline">{enviando ? 'Enviando…' : 'Enviar'}</span>
          </button>
        </div>
      </div>
    </form>
  )
}

/** Error con un texto que sí se le puede mostrar a la persona. */
export class AvisoEnvio extends Error {}
