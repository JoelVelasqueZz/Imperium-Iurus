'use client'

import { useState } from 'react'
import Button from '@/components/ui/Button'
import Ventana from '@/components/ui/Ventana'
import { MensajeError } from '@/components/ui/Campo'
import { useAvisoSalida } from '@/components/ui/useAvisoSalida'
import type { SaveState } from '@/components/admin/useSave'

export default function SectionEditModal<T>({
  clave,
  title,
  value,
  open,
  onClose,
  onSaved,
  customSave,
  children,
}: {
  clave: string
  title: string
  value: T
  open: boolean
  onClose: () => void
  onSaved: (value: T) => void
  customSave?: (draft: T) => Promise<void>
  children: (draft: T, setDraft: (updater: (prev: T) => T) => void) => React.ReactNode
}) {
  const [draft, setDraft] = useState(value)
  const [state, setState] = useState<SaveState>('idle')
  const [prevOpen, setPrevOpen] = useState(open)
  const [confirmarCierre, setConfirmarCierre] = useState(false)

  // Reinicia el borrador con el valor vigente cada vez que el modal pasa a abierto.
  // Se hace en render (no en un efecto) para que no haya un frame con datos viejos.
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setDraft(value)
      setState('idle')
      setConfirmarCierre(false)
    }
  }

  const hayCambios = open && JSON.stringify(draft) !== JSON.stringify(value)
  useAvisoSalida(hayCambios)

  if (!open) return null

  function intentarCerrar() {
    if (state === 'saving') return
    if (hayCambios) setConfirmarCierre(true)
    else onClose()
  }

  async function handleSave() {
    setConfirmarCierre(false)
    setState('saving')
    try {
      if (customSave) {
        await customSave(draft)
      } else {
        const res = await fetch('/api/admin/configuracion', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clave, valor: draft }),
        })
        if (!res.ok) {
          setState('error')
          return
        }
      }
      onSaved(draft)
      onClose()
    } catch {
      setState('error')
    }
  }

  return (
    <Ventana
      titulo={title}
      onClose={intentarCerrar}
      pie={
        confirmarCierre ? (
          <div role="alert" className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <p className="flex-1 text-base font-semibold text-texto">Hay cambios sin guardar.</p>
            <div className="flex gap-3">
              <Button variant="danger" compacto className="flex-1" onClick={onClose}>Descartar</Button>
              <Button compacto className="flex-1 whitespace-nowrap" onClick={() => setConfirmarCierre(false)}>Seguir editando</Button>
            </div>
          </div>
        ) : (
          <>
            {state === 'error' && (
              <MensajeError className="mb-3">No se guardó. Revise la conexión e intente de nuevo; lo escrito sigue aquí.</MensajeError>
            )}
            <div className="flex gap-3 sm:justify-end">
              <Button variant="secondary" compacto className="flex-1 sm:flex-none" onClick={intentarCerrar}>Cancelar</Button>
              <Button compacto className="flex-1 sm:flex-none" onClick={handleSave} cargando={state === 'saving' && 'Guardando…'}>Guardar</Button>
            </div>
          </>
        )
      }
    >
      <div className="space-y-5">{children(draft, setDraft)}</div>
    </Ventana>
  )
}
