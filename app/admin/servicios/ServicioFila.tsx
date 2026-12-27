'use client'

import { useState } from 'react'
import Insignia from '@/components/admin/ui/Insignia'
import Button from '@/components/ui/Button'
import CambiarVisible from './CambiarVisible'
import FormularioServicio from './FormularioServicio'
import type { ServicioAdmin } from './tipos'

export default function ServicioFila({ servicio, alCambiar }: { servicio: ServicioAdmin; alCambiar: () => void }) {
  const [editando, setEditando] = useState(false)

  return (
    <li className="py-4">
      <div className="flex gap-3">
        <span className="w-6 shrink-0 text-base tabular-nums text-suave">{servicio.numero}</span>
        <div className="min-w-0 flex-1">
          <div className="lg:flex lg:items-center lg:justify-between lg:gap-6">
            <p className={`break-words text-base font-medium ${servicio.activo ? 'text-texto' : 'text-suave'}`}>{servicio.nombre}</p>
            <div className="mt-2 flex shrink-0 flex-wrap items-center gap-x-5 gap-y-1 lg:mt-0">
              <Insignia estado={servicio.activo ? 'visible' : 'oculto'} />
              <Button variant="tertiary" compacto onClick={() => setEditando(true)}>Editar</Button>
              <CambiarVisible url={`/api/admin/servicios/${servicio.id}`} activo={servicio.activo} titulo="Ocultar servicio" alCambiar={alCambiar}
                aviso={`“${servicio.nombre}” dejará de verse en el sitio. Puede volver a mostrarlo cuando quiera.`} />
            </div>
          </div>
          <details className="group mt-1">
            <summary className="inline-flex min-h-11 cursor-pointer items-center text-base text-suave underline decoration-1 underline-offset-4 hover:text-texto">Notas internas</summary>
            <div className="max-w-[70ch] space-y-3 pb-2 text-base">
              <div>
                <p className="font-semibold text-texto">Objeto de la demanda o actuación</p>
                <p className="mt-1 whitespace-pre-line break-words text-suave">{servicio.objeto_actuacion ?? 'Sin dato'}</p>
              </div>
              <div>
                <p className="font-semibold text-texto">Servicio que debe ofrecer Imperium Iuris</p>
                <p className="mt-1 whitespace-pre-line break-words text-suave">{servicio.servicio_ofrecido}</p>
              </div>
            </div>
          </details>
        </div>
      </div>
      {editando && <FormularioServicio areaId={servicio.area_id} servicio={servicio} onClose={() => setEditando(false)} onGuardado={() => { setEditando(false); alCambiar() }} />}
    </li>
  )
}
