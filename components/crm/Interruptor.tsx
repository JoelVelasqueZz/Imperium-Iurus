'use client'

import { useId } from 'react'

type Props = {
  activo: boolean
  onCambiar: (valor: boolean) => void
  /** Nombre visible. Si se omite, `etiquetaAccesible` es obligatoria. */
  etiqueta?: React.ReactNode
  /** Nombre para lectores de pantalla cuando no hay etiqueta visible. */
  etiquetaAccesible?: string
  ayuda?: React.ReactNode
  deshabilitado?: boolean
  /** Etiqueta atenuada (p. ej. un día que no atiende). */
  atenuada?: boolean
}

/**
 * Interruptor accesible: botón con role="switch" y aria-checked. Al ser un <button>, Espacio y Enter lo
 * activan sin código extra.
 */
export default function Interruptor({ activo, onCambiar, etiqueta, etiquetaAccesible, ayuda, deshabilitado, atenuada }: Props) {
  const base = useId()
  const idEtiqueta = `${base}-e`
  const idAyuda = `${base}-a`
  return (
    <div className="flex min-w-0 items-start gap-3">
      <button
        type="button"
        role="switch"
        aria-checked={activo}
        aria-labelledby={etiqueta ? idEtiqueta : undefined}
        aria-label={etiqueta ? undefined : etiquetaAccesible}
        aria-describedby={ayuda ? idAyuda : undefined}
        disabled={deshabilitado}
        onClick={() => onCambiar(!activo)}
        className={`focus-gold relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          activo ? 'bg-gold' : 'bg-white/[0.15]'
        }`}
      >
        <span
          aria-hidden="true"
          className={`inline-block h-5 w-5 rounded-full bg-primary shadow transition-transform ${activo ? 'translate-x-[22px]' : 'translate-x-0.5'}`}
        />
      </button>
      {(etiqueta || ayuda) && (
        <div className="min-w-0">
          {etiqueta && (
            <span
              id={idEtiqueta}
              className={`block break-words font-montserrat text-sm ${atenuada ? 'text-text-muted' : 'text-text-light'}`}
            >
              {etiqueta}
            </span>
          )}
          {ayuda && <span id={idAyuda} className="mt-0.5 block font-montserrat text-[11px] leading-relaxed text-text-muted">{ayuda}</span>}
        </div>
      )}
    </div>
  )
}
