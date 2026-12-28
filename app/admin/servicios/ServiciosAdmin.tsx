'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Scale } from 'lucide-react'
import Cabecera from '@/components/admin/ui/Cabecera'
import EstadoVacio from '@/components/admin/ui/EstadoVacio'
import Button from '@/components/ui/Button'
import AreaItem from './AreaItem'
import FormularioArea from './FormularioArea'
import type { AreaAdmin } from './tipos'

export default function ServiciosAdmin({ areas }: { areas: AreaAdmin[] }) {
  const router = useRouter()
  const [nuevaArea, setNuevaArea] = useState(false)
  const alCambiar = () => router.refresh()
  const boton = <Button variant="secondary" compacto onClick={() => setNuevaArea(true)} className="w-full sm:w-auto"><Plus size={18} aria-hidden="true" /> Nueva área</Button>

  return (
    <>
      <Cabecera titulo="Servicios" descripcion="Toque un área para ver y editar sus servicios. Lo oculto no se ve en el sitio." acciones={areas.length > 0 && boton} />

      {areas.length === 0 ? (
        <EstadoVacio icono={Scale} texto="Todavía no hay áreas de práctica. Cree la primera y luego agregue sus servicios." accion={boton} />
      ) : (
        <div className="divide-y divide-linea overflow-hidden rounded-[10px] border border-linea bg-panel">
          {areas.map((area) => <AreaItem key={area.id} area={area} alCambiar={alCambiar} />)}
        </div>
      )}

      {nuevaArea && (
        <FormularioArea
          siguienteNumero={Math.max(0, ...areas.map((area) => area.numero)) + 1}
          onClose={() => setNuevaArea(false)}
          onGuardado={() => { setNuevaArea(false); alCambiar() }}
        />
      )}
    </>
  )
}
