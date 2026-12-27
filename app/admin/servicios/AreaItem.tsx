'use client'

import { useState } from 'react'
import { ChevronDown, Plus } from 'lucide-react'
import Insignia from '@/components/admin/ui/Insignia'
import Button from '@/components/ui/Button'
import CambiarVisible from './CambiarVisible'
import FormularioArea from './FormularioArea'
import FormularioServicio from './FormularioServicio'
import ServicioFila from './ServicioFila'
import type { AreaAdmin } from './tipos'

export default function AreaItem({ area, alCambiar }: { area: AreaAdmin; alCambiar: () => void }) {
  const [abierta, setAbierta] = useState(false)
  const [formulario, setFormulario] = useState<'area' | 'servicio' | null>(null)

  const total = area.servicios.length
  const activos = area.servicios.filter((s) => s.activo).length
  const cerrar = () => setFormulario(null)

  return (
    <section>
      <h2>
        <button type="button" onClick={() => setAbierta(!abierta)} aria-expanded={abierta}
          className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-texto/5 focus-visible:-outline-offset-2 lg:px-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-acento/70 text-base font-semibold tabular-nums text-acento">{area.numero}</span>
          <span className="min-w-0 flex-1">
            <span className={`block text-base font-semibold lg:text-lg ${area.activo ? 'text-texto' : 'text-suave'}`}>{area.nombre}</span>
            <span className="block text-sm text-suave">{total === 1 ? '1 servicio' : `${total} servicios`}{activos < total && `, ${total - activos} sin mostrar`}</span>
          </span>
          {!area.activo && <Insignia estado="oculto" />}
          <ChevronDown size={22} className={`shrink-0 text-acento transition-transform duration-200 ${abierta ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      </h2>

      {abierta && (
        <div className="animate-aparecer border-t border-linea bg-fondo px-4 pb-5 lg:px-5">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 py-3">
            <Button variant="secondary" compacto onClick={() => setFormulario('area')}>Editar área</Button>
            <CambiarVisible url={`/api/admin/areas/${area.id}`} activo={area.activo} titulo="Ocultar área" alCambiar={alCambiar}
              aviso={`“${area.nombre}” y sus servicios dejarán de verse en el sitio. Puede volver a mostrarla cuando quiera.`} />
          </div>
          {total === 0 ? (
            <p className="border-t border-linea py-5 text-base text-suave">Esta área no tiene servicios. Agregue el primero.</p>
          ) : (
            <ul className="divide-y divide-linea border-y border-linea">
              {area.servicios.map((s) => <ServicioFila key={s.id} servicio={s} alCambiar={alCambiar} />)}
            </ul>
          )}
          <Button variant="secondary" compacto className="mt-4 w-full sm:w-auto" onClick={() => setFormulario('servicio')}><Plus size={18} aria-hidden="true" /> Agregar servicio</Button>
        </div>
      )}

      {formulario === 'area' && <FormularioArea area={area} onClose={cerrar} onGuardado={() => { cerrar(); alCambiar() }} />}
      {formulario === 'servicio' && (
        <FormularioServicio areaId={area.id} siguienteNumero={Math.max(0, ...area.servicios.map((s) => s.numero)) + 1} onClose={cerrar} onGuardado={() => { cerrar(); alCambiar() }} />
      )}
    </section>
  )
}
