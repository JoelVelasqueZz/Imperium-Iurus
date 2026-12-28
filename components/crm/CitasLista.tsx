'use client'

import { useState } from 'react'
import CitaAcciones, { type CitaAccionable } from '@/components/crm/CitaAcciones'
import EtiquetaPorMarcar from '@/components/crm/EtiquetaPorMarcar'

export type CitaFilaVista = CitaAccionable & {
  nombre: string
  estado_etiqueta: string
  motivo_cancelacion: string | null
  /** Duración en minutos (la agenda muestra «inicio – fin»). */
  duracion_min: number
  /** Solo la pestaña Citas del caso las usa (canceladas antiguas y «en su lugar»). */
  cancelada_at?: string | null
  reagendada_de?: string | null
}

const fechaLarga = new Intl.DateTimeFormat('es-EC', { timeZone: 'UTC', weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })
export const formatoDia = (f: string) => fechaLarga.format(new Date(`${f}T12:00:00Z`))

/**
 * Lista de citas con selección (clic o Enter/Espacio) y la barra de acciones debajo. Volver a hacer clic
 * deselecciona. Se usa en la pestaña «Citas» del caso y en «Citas sin abogado» de la Agenda.
 */
export default function CitasLista({ citas, anteriores = [], vacio, mostrarCaso = false }: {
  citas: CitaFilaVista[]
  /** Canceladas de hace más de 7 días: van plegadas bajo «Canceladas anteriores (N)». */
  anteriores?: CitaFilaVista[]
  vacio: React.ReactNode
  mostrarCaso?: boolean
}) {
  const [sel, setSel] = useState<string | null>(null)
  const seleccionada = [...citas, ...anteriores].find((c) => c.id === sel) ?? null

  if (citas.length === 0 && anteriores.length === 0) return <p className="font-inter text-sm text-suave">{vacio}</p>

  const fila = (c: CitaFilaVista) => {
    const activa = c.id === sel
    return (
      <li
        key={c.id}
        tabIndex={0}
        aria-current={activa ? 'true' : undefined}
        onClick={() => setSel(activa ? null : c.id)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(activa ? null : c.id) } }}
        className={`focus-gold cursor-pointer px-5 py-3 font-inter text-sm outline-none ${activa ? 'bg-acento/10' : 'hover:bg-texto/5'}`}
      >
        <p className="text-texto">
          <span className="text-acento">{formatoDia(c.fecha)}, {c.hora}</span>
          {', '}{c.abogado ?? 'Sin abogado'}
          {mostrarCaso && c.codigo ? `, ${c.codigo}` : ''}
        </p>
        <p className="mt-1 text-suave">
          {c.estado_etiqueta}{c.nombre ? `, ${c.nombre}` : ''}
          {c.motivo_cancelacion ? `. Motivo: ${c.motivo_cancelacion}` : ''}
          <EtiquetaPorMarcar cita={c} className="ml-2" />
        </p>
      </li>
    )
  }

  return (
    // En escritorio el panel tiene ancho fijo (como en la Agenda): la lista no cambia de ancho al elegir otra cita.
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-4">
        {citas.length > 0 && <ul className="divide-y divide-linea overflow-hidden rounded-[10px] border border-linea bg-panel">{citas.map(fila)}</ul>}
        {anteriores.length > 0 && (
          <details className="overflow-hidden rounded-[10px] border border-linea bg-panel">
            <summary className="focus-gold cursor-pointer px-5 py-3 font-inter text-sm text-suave hover:text-acento">
              Canceladas anteriores ({anteriores.length})
            </summary>
            <ul className="divide-y divide-linea border-t border-linea">{anteriores.map(fila)}</ul>
          </details>
        )}
      </div>
      <aside aria-label="Cita seleccionada" className="h-fit min-w-0 space-y-4 rounded-[10px] border border-linea bg-panel p-4 xl:sticky xl:top-6">
        <p aria-live="polite" className="font-inter text-sm text-suave">
          {seleccionada ? `Seleccionada: ${formatoDia(seleccionada.fecha)} ${seleccionada.hora}` : 'Selecciona una cita de la lista para ver sus acciones.'}
        </p>
        <CitaAcciones layout="panel" cita={seleccionada} onCambio={() => setSel(null)} verCaso={mostrarCaso} />
      </aside>
    </div>
  )
}
