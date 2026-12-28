'use client'

import { useId, useState, type ReactNode } from 'react'
import Button from '@/components/ui/Button'
import Ventana from '@/components/ui/Ventana'
import { MensajeError } from '@/components/ui/Campo'

/** Formulario en ventana: botones siempre a la vista y aviso si se cierra con cambios. */
export default function FormularioVentana({
  titulo, sucio, guardando, error, accion, onSubmit, onClose, children,
}: {
  titulo: string
  sucio: boolean
  guardando: boolean
  error: string | null
  accion: string
  onSubmit: () => void
  onClose: () => void
  children: ReactNode
}) {
  const id = useId()
  const [preguntar, setPreguntar] = useState(false)

  const cerrar = () => {
    if (guardando) return
    if (sucio) setPreguntar(true)
    else onClose()
  }

  return (
    <Ventana
      titulo={titulo}
      onClose={cerrar}
      // Las claves evitan que React convierta "Seguir editando" en el botón de guardar durante el mismo clic.
      pie={preguntar ? (
        <div key="pregunta">
          <p role="alert" className="mb-3 text-base font-semibold text-texto">Hay cambios sin guardar.</p>
          <div className="flex gap-3 sm:justify-end">
            <Button variant="danger" compacto className="flex-1 sm:flex-none" onClick={onClose}>Descartar</Button>
            <Button compacto className="flex-1 sm:flex-none" onClick={() => setPreguntar(false)}>Seguir editando</Button>
          </div>
        </div>
      ) : (
        <div key="acciones">
          {error && <MensajeError className="!mt-0 mb-3">{error}</MensajeError>}
          <div className="flex gap-3 sm:justify-end">
            <Button variant="secondary" compacto className="flex-1 sm:flex-none" onClick={cerrar} disabled={guardando}>Cancelar</Button>
            <Button type="submit" form={id} compacto className="flex-1 sm:flex-none" cargando={guardando && 'Guardando…'}>{accion}</Button>
          </div>
        </div>
      )}
    >
      <form id={id} onSubmit={(e) => { e.preventDefault(); onSubmit() }} className="space-y-5">{children}</form>
    </Ventana>
  )
}
