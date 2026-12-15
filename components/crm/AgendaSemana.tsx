'use client'

import { useState } from 'react'
import Link from 'next/link'
import CitaAcciones from '@/components/crm/CitaAcciones'
import EtiquetaPorMarcar from '@/components/crm/EtiquetaPorMarcar'
import EstadoCita from '@/components/crm/EstadoCita'
import FilaCita, { rangoHora, tituloDia } from '@/components/crm/FilaCita'
import SinAbogadoResumen from '@/components/crm/SinAbogadoResumen'
import type { CitaFilaVista } from '@/components/crm/CitasLista'

export type DiaAgenda = {
  fecha: string
  /** «Viernes, 27 de noviembre» */
  titulo: string
  feriado: boolean
  bloqueos: string[]
  citas: CitaFilaVista[]
}

/**
 * Semana como lista agrupada por día (solo los días con citas, bloqueos o feriado), con las reservas sin
 * abogado arriba. Al elegir una fila se muestran sus acciones al lado; sin selección, la barra queda desactivada.
 */
export default function AgendaSemana({
  dias, sinAbogado, mostrarAbogado,
}: {
  dias: DiaAgenda[]
  sinAbogado: CitaFilaVista[]
  mostrarAbogado: boolean
}) {
  const [sel, setSel] = useState<string | null>(null)
  const visibles = dias.filter((d) => d.citas.length > 0 || d.bloqueos.length > 0 || d.feriado)
  const hayCitas = dias.some((d) => d.citas.length > 0)
  const seleccionada = [...dias.flatMap((d) => d.citas), ...sinAbogado].find((c) => c.id === sel) ?? null

  return (
    <div className="space-y-4">
      <SinAbogadoResumen citas={sinAbogado} sel={sel} onSel={setSel} />

      {/* En escritorio el panel tiene ancho fijo: la lista no cambia de ancho al elegir otra cita. */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          {!hayCitas && (
            <p className="border border-border bg-card-bg px-4 py-6 text-center font-montserrat text-xs text-text-muted">No hay citas esta semana.</p>
          )}
          {visibles.map((d) => (
            <section key={d.fecha} id={`dia-${d.fecha}`} aria-labelledby={`dia-t-${d.fecha}`} className="scroll-mt-24 border border-border bg-card-bg">
              <h2 id={`dia-t-${d.fecha}`} className="border-b border-border px-4 py-2 font-montserrat text-[10px] uppercase tracking-widest text-gold/80">
                {d.titulo}
              </h2>
              {(d.feriado || d.bloqueos.length > 0) && (
                <div className="space-y-1 border-b border-border px-4 py-2 font-montserrat text-xs text-text-muted">
                  {d.feriado && <p>Feriado</p>}
                  {d.bloqueos.map((b) => <p key={b}>Ausencia: {b}</p>)}
                </div>
              )}
              {d.citas.length > 0 && (
                <ul className="divide-y divide-border">
                  {d.citas.map((c) => (
                    <FilaCita key={c.id} cita={c} activa={c.id === sel} mostrarAbogado={mostrarAbogado}
                      onSel={() => setSel(c.id === sel ? null : c.id)} />
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <aside aria-label="Cita seleccionada" className="h-fit min-w-0 space-y-4 border border-border bg-card-bg p-4 xl:sticky xl:top-6">
          {seleccionada ? (
            <div aria-live="polite" className="space-y-1 font-montserrat text-xs">
              <p className="text-[10px] font-medium uppercase tracking-widest text-gold/80">Cita seleccionada</p>
              <p className="pt-1 text-sm text-text-light">{tituloDia(seleccionada.fecha)}</p>
              <p className="whitespace-nowrap text-gold">{rangoHora(seleccionada)}</p>
              <p className="break-words text-text-light">
                {seleccionada.nombre}
                {(mostrarAbogado || !seleccionada.abogado) && <span className="text-text-muted">, {seleccionada.abogado ?? 'Sin abogado'}</span>}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-1">
                <span className="flex flex-wrap items-center gap-x-3">
                  <EstadoCita estado={seleccionada.estado} etiqueta={seleccionada.estado_etiqueta} />
                  <EtiquetaPorMarcar cita={seleccionada} />
                </span>
                {seleccionada.solicitud_id && seleccionada.codigo && !seleccionada.caso_visible && (
                  <span className="whitespace-nowrap text-text-muted">Caso {seleccionada.codigo}</span>
                )}
                {seleccionada.solicitud_id && seleccionada.codigo && seleccionada.caso_visible && (
                  <Link href={`/admin/crm/solicitudes/${seleccionada.solicitud_id}?tab=citas`} className="focus-gold whitespace-nowrap text-gold underline underline-offset-2">
                    Ver caso {seleccionada.codigo}
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <p aria-live="polite" className="font-montserrat text-xs text-text-muted">Selecciona una cita de la lista para ver sus acciones.</p>
          )}
          <CitaAcciones layout="panel" cita={seleccionada} onCambio={() => setSel(null)} />
        </aside>
      </div>
    </div>
  )
}
