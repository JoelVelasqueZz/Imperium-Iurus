'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus } from 'lucide-react'
import AreaItem from './AreaItem'
import NuevaAreaForm from './NuevaAreaForm'
import type { AreaAdmin } from './tipos'
import { botonSecundario, errorClase } from './utils'

export default function ServiciosAdmin({ areas, fallo }: { areas: AreaAdmin[]; fallo: boolean }) {
  const router = useRouter()
  const [nuevaArea, setNuevaArea] = useState(false)

  const siguienteNumero = Math.max(0, ...areas.map((area) => area.numero)) + 1

  function alCambiar() {
    router.refresh()
  }

  if (fallo) {
    return <p className={errorClase}>No se pudo cargar el catálogo. Revisa la consola del servidor.</p>
  }

  return (
    <div className="space-y-4">
      {nuevaArea ? (
        <NuevaAreaForm
          siguienteNumero={siguienteNumero}
          alCreada={() => { setNuevaArea(false); alCambiar() }}
          alCancelar={() => setNuevaArea(false)}
        />
      ) : (
        <button type="button" onClick={() => setNuevaArea(true)} className={`${botonSecundario} inline-flex items-center gap-2`}>
          <Plus size={14} /> Nueva área
        </button>
      )}

      {areas.length === 0 ? (
        <p className="py-16 text-center text-text-muted">Todavía no hay áreas de práctica.</p>
      ) : (
        areas.map((area) => <AreaItem key={area.id} area={area} alCambiar={alCambiar} />)
      )}
    </div>
  )
}
