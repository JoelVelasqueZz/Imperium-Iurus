'use client'

import type { ReactNode } from 'react'
import Button from '@/components/ui/Button'
import Ventana from '@/components/ui/Ventana'
import { MensajeError } from '@/components/ui/Campo'

export default function Confirmacion({
  titulo, children, accion, trabajando, enCurso, error, onConfirmar, onClose, volver = 'Volver', peligro = true,
}: {
  titulo: string
  children: ReactNode
  accion: string
  trabajando: string
  enCurso: boolean
  error?: string | null
  onConfirmar: () => void
  onClose: () => void
  volver?: string
  peligro?: boolean
}) {
  return (
    <Ventana
      titulo={titulo}
      hoja
      estrecha
      onClose={() => { if (!enCurso) onClose() }}
      pie={
        <div className="flex gap-3">
          <Button variant="secondary" compacto className="flex-1" onClick={onClose} disabled={enCurso}>{volver}</Button>
          <Button variant={peligro ? 'danger' : 'primary'} compacto className="flex-1" onClick={onConfirmar} cargando={enCurso && trabajando}>{accion}</Button>
        </div>
      }
    >
      <div className="space-y-3 text-base leading-relaxed text-suave">{children}</div>
      {error && <MensajeError className="mt-4">{error}</MensajeError>}
    </Ventana>
  )
}
