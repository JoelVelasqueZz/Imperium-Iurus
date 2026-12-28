'use client'

import { Pencil } from 'lucide-react'
import { useEditMode } from '@/components/providers/EditModeProvider'

export default function EditableSection({
  label = 'Editar',
  onEdit,
  topSafe = false,
  bottomButton = false,
  children,
}: {
  label?: string
  onEdit: () => void
  /** Agrega margen superior para secciones que quedan justo debajo de la cabecera fija */
  topSafe?: boolean
  /** Ubica el botón en la esquina inferior derecha en vez de la superior (para la portada, que tiene la cabecera encima) */
  bottomButton?: boolean
  children: React.ReactNode
}) {
  const { editMode } = useEditMode()

  if (!editMode) return <>{children}</>

  return (
    <div className={`relative ${topSafe ? 'mt-6' : ''}`}>
      <div className="pointer-events-none absolute inset-0 z-30 border-2 border-gold" />
      <button
        type="button"
        onClick={onEdit}
        className={`absolute z-30 flex min-h-11 items-center gap-2 rounded-md border border-gold bg-primary px-4 font-inter text-base font-semibold text-gold transition-colors hover:bg-gold hover:text-primary ${
          bottomButton ? 'bottom-3 right-3' : 'right-3 top-3'
        }`}
      >
        <Pencil size={18} aria-hidden="true" /> {label}
      </button>
      {children}
    </div>
  )
}
