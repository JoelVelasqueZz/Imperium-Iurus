'use client'

import { useState } from 'react'
import CitaAcciones from '@/components/crm/CitaAcciones'
import FilaCita from '@/components/crm/FilaCita'
import type { CitaFilaVista } from '@/components/crm/CitasLista'

/**
 * Aviso desplegable con las reservas web que aún no tienen abogado. Con `sel`/`onSel` comparte la selección
 * (y la barra de acciones) de la lista que lo contiene; sin ellos (vista Mes) trae su propia selección y barra.
 */
export default function SinAbogadoResumen({
  citas, sel, onSel,
}: {
  citas: CitaFilaVista[]
  sel?: string | null
  onSel?: (id: string | null) => void
}) {
  const [propia, setPropia] = useState<string | null>(null)
  const compartida = onSel !== undefined
  const actual = compartida ? (sel ?? null) : propia
  const elegir = (id: string | null) => (compartida ? onSel(id) : setPropia(id))
  const seleccionada = citas.find((c) => c.id === propia) ?? null

  if (citas.length === 0) return null

  return (
    <details className="border border-border bg-card-bg">
      <summary className="focus-gold cursor-pointer px-4 py-3 font-montserrat text-xs text-text-light">
        <span className="text-gold">{citas.length} {citas.length === 1 ? 'reserva web sin abogado' : 'reservas web sin abogado'}</span>
        <span className="text-text-muted"> · Selecciona una para asignarle abogado</span>
      </summary>
      <div className="space-y-3 border-t border-border">
        <ul className="divide-y divide-border">
          {citas.map((c) => (
            <FilaCita key={c.id} cita={c} activa={c.id === actual} mostrarAbogado={false} mostrarFecha
              onSel={() => elegir(c.id === actual ? null : c.id)} />
          ))}
        </ul>
        {!compartida && (
          <div className="px-4 pb-4">
            <CitaAcciones cita={seleccionada} onCambio={() => setPropia(null)} />
          </div>
        )}
      </div>
    </details>
  )
}
