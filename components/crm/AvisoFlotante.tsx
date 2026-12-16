'use client'

import { useCallback, useEffect, useRef } from 'react'
import { AlertCircle, CheckCircle2 } from 'lucide-react'

export type Aviso = { id: number; tipo: 'exito' | 'error'; texto: string }

const DURACION_MS = 5000

/**
 * Notificación flotante con icono (éxito: verde; error: coral). La muestra `AvisosProvider` (abajo a la derecha;
 * en móvil, abajo a lo ancho con 16 px de margen). Está fija, así que no mueve nada de la página.
 * Una sola a la vez: un aviso nuevo (otro `id`) reemplaza al anterior.
 *   - Éxito: se cierra sola a los 5 s; si el ratón está encima, espera a que salga.
 *   - Error: queda visible hasta que se cierra con la X.
 * La región (role="status", aria-live="polite") está siempre en la página para que se anuncie al aparecer.
 */
export default function AvisoFlotante({ aviso, onCerrar }: { aviso: Aviso | null; onCerrar: () => void }) {
  const temporizador = useRef<number | null>(null)
  const cerrar = useRef(onCerrar)
  cerrar.current = onCerrar

  const detener = useCallback(() => {
    if (temporizador.current !== null) window.clearTimeout(temporizador.current)
    temporizador.current = null
  }, [])

  const programar = useCallback(() => {
    detener()
    temporizador.current = window.setTimeout(() => cerrar.current(), DURACION_MS)
  }, [detener])

  useEffect(() => {
    if (aviso?.tipo === 'exito') programar()
    else detener()
    return detener
  }, [aviso?.id, aviso?.tipo, programar, detener])

  const exito = aviso?.tipo === 'exito'
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[380px]"
    >
      {aviso && (
        <div
          key={aviso.id}
          onMouseEnter={exito ? detener : undefined}
          onMouseLeave={exito ? programar : undefined}
          className="pointer-events-auto flex items-start gap-3 rounded-md border border-[color:var(--crm-borde)] bg-[var(--crm-superficie)] py-3 pl-4 pr-2 shadow-xl"
        >
          {exito
            ? <CheckCircle2 size={18} aria-hidden="true" className="mt-px shrink-0 text-[color:var(--crm-exito)]" />
            : <AlertCircle size={18} aria-hidden="true" className="mt-px shrink-0 text-[color:var(--crm-peligro)]" />}
          <p className="min-w-0 flex-1 break-words font-montserrat text-[13px] leading-snug text-[color:var(--crm-texto)]">{aviso.texto}</p>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar aviso"
            className="focus-gold flex h-7 w-7 shrink-0 items-center justify-center rounded text-[color:var(--crm-texto-sec)] transition-colors hover:bg-[var(--crm-borde)] hover:text-[color:var(--crm-texto)]"
          >
            <span aria-hidden="true" className="text-base leading-none">×</span>
          </button>
        </div>
      )}
    </div>
  )
}
