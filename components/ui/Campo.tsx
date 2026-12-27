'use client'

import { useId, type ReactNode } from 'react'
import { CircleAlert } from 'lucide-react'

type PropsControl = {
  id: string
  className: string
  'aria-invalid': true | undefined
  'aria-describedby': string | undefined
}

/** Etiqueta siempre visible, control, ayuda y error. El control se dibuja con las props recibidas. */
export default function Campo({
  etiqueta,
  ayuda,
  error,
  opcional = false,
  className = '',
  children,
}: {
  etiqueta: string
  ayuda?: string
  error?: string
  opcional?: boolean
  className?: string
  children: (control: PropsControl) => ReactNode
}) {
  const id = useId()
  const descripcion = [error && `${id}-error`, ayuda && `${id}-ayuda`].filter(Boolean).join(' ') || undefined

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-inter text-base font-medium text-texto">
        {etiqueta}
        {opcional && <span className="font-normal text-suave"> (opcional)</span>}
      </label>
      {children({ id, className: 'campo', 'aria-invalid': error ? true : undefined, 'aria-describedby': descripcion })}
      {ayuda && <p id={`${id}-ayuda`} className="mt-1.5 text-sm text-suave">{ayuda}</p>}
      {error && <MensajeError id={`${id}-error`}>{error}</MensajeError>}
    </div>
  )
}

export function MensajeError({ id, children, className = '' }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <p id={id} role="alert" className={`mt-1.5 flex items-start gap-2 text-sm font-semibold text-peligro ${className}`}>
      <CircleAlert size={18} className="mt-px shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}
