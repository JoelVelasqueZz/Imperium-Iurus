'use client'

import { Check } from 'lucide-react'
import Button from '@/components/ui/Button'
import { MensajeError } from '@/components/ui/Campo'

/** Barra fija que aparece al cambiar algo. En el teléfono queda sobre el menú inferior. */
export default function BarraGuardar({
  sucio, guardando, guardado, error, mensaje, accion, onGuardar, onDescartar, tipo = 'button',
}: {
  sucio: boolean
  guardando: boolean
  guardado: boolean
  error?: string | null
  mensaje: string
  accion: string
  onGuardar?: () => void
  onDescartar?: () => void
  tipo?: 'button' | 'submit'
}) {
  if (!sucio && !guardando && !guardado) return null
  return (
    <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-4 mt-8 animate-subir border-t border-linea bg-barra px-4 py-3 min-[430px]:-mx-5 min-[430px]:px-5 lg:bottom-4 lg:mx-0 lg:rounded-[10px] lg:border">
      {error && <MensajeError className="!mt-0 mb-3">{error}</MensajeError>}
      {sucio || guardando ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-base font-medium text-texto">{mensaje}</p>
          <div className="flex gap-3">
            {onDescartar && <Button variant="secondary" compacto className="flex-1 sm:flex-none" onClick={onDescartar} disabled={guardando}>Descartar</Button>}
            <Button type={tipo} compacto className="flex-1 sm:flex-none" onClick={onGuardar} cargando={guardando && 'Guardando…'}>{accion}</Button>
          </div>
        </div>
      ) : (
        <p role="status" className="flex min-h-11 items-center gap-2 text-base font-semibold text-texto"><Check size={20} className="text-acento" aria-hidden="true" /> Guardado</p>
      )}
    </div>
  )
}
