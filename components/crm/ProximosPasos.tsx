'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import TareaAcciones from '@/components/crm/TareaAcciones'
import { useAviso } from '@/components/crm/AvisosProvider'
import { estadoVencimiento, fechaCorta } from '@/lib/crm/tablero-vista'
import { TARJETA_EJECUTIVA, TITULO_TARJETA_EJECUTIVA } from '@/components/crm/estilos'

export type TareaPendiente = {
  id: string
  descripcion: string
  vence_at: string | null
  responsable: string | null
  es_plazo_juridico: boolean
  acciones: { completar: boolean; cancelar: boolean; verificar_plazo: boolean; reprogramar: boolean }
}

export const BOTON_FILA =
  'focus-gold inline-flex h-[34px] shrink-0 items-center rounded-lg border border-[color:var(--crm-borde-fuerte)] px-3 font-montserrat text-[13px] font-semibold text-[color:var(--crm-texto-2)] transition-colors hover:border-[color:var(--crm-dorado)] hover:text-[color:var(--crm-texto)]'
export const MARCA_HECHA =
  'inline-flex h-[34px] shrink-0 items-center rounded-lg bg-[var(--crm-fase-activo-fondo)] px-3 font-montserrat text-[13px] font-semibold text-[color:var(--crm-exito-texto)]'

/** «Vence el 21 dic, 12:00, a cargo de …»; en rojo lo que dice cuánto lleva vencida. */
export function MetaTarea({ t }: { t: { vence_at: string | null; responsable: string | null } }) {
  const ahora = new Date()
  const plazo = t.vence_at ? estadoVencimiento(t.vence_at, ahora) : null
  return (
    <>
      {t.vence_at ? `Vence el ${fechaCorta(t.vence_at, ahora)}` : 'Sin fecha'}
      {plazo?.vencida && <span className="font-semibold text-[color:var(--crm-peligro)]">{`, ${plazo.texto.toLowerCase()}`}</span>}
      {t.responsable ? `, a cargo de ${t.responsable}` : ''}
    </>
  )
}

/** Tarjeta «Próximos pasos» del Resumen: las tareas abiertas, con la acción de completar de siempre. */
export default function ProximosPasos({ solicitudId, tareas }: { solicitudId: string; tareas: TareaPendiente[] }) {
  const router = useRouter()
  const avisar = useAviso()
  const [abierta, setAbierta] = useState<string | null>(null)
  const [hechas, setHechas] = useState<Record<string, TareaPendiente>>({})
  // Las recién completadas siguen a la vista (tachadas) aunque el servidor ya no las envíe.
  const lista = [...tareas, ...Object.values(hechas).filter((h) => !tareas.some((t) => t.id === h.id))]

  return (
    <section className={TARJETA_EJECUTIVA}>
      <div className="flex items-center justify-between gap-3">
        <h2 className={TITULO_TARJETA_EJECUTIVA}>Próximos pasos</h2>
        <Link href={`/admin/crm/solicitudes/${solicitudId}?tab=cronologia`} className="focus-gold font-montserrat text-[13px] text-[color:var(--crm-dorado)] hover:underline">Ver cronología</Link>
      </div>
      {lista.length === 0 ? (
        <p className="mt-3 font-montserrat text-sm text-[color:var(--crm-texto-sec)]">No hay tareas abiertas.</p>
      ) : (
        <ul className="mt-2 divide-y divide-[color:var(--crm-borde)]">
          {lista.map((t) => {
            const hecha = !!hechas[t.id]
            return (
              <li key={t.id} className="py-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className={`break-words font-montserrat text-sm font-semibold ${hecha ? 'text-[color:var(--crm-texto-sec)] line-through' : 'text-[color:var(--crm-texto)]'}`}>{t.descripcion}</p>
                    <p className="mt-1 font-montserrat text-xs text-[color:var(--crm-texto-sec)]"><MetaTarea t={t} /></p>
                  </div>
                  {hecha
                    ? <span className={MARCA_HECHA}>Hecha</span>
                    : t.acciones.completar && !t.es_plazo_juridico && (
                      <button type="button" aria-label={`Completar: ${t.descripcion}`} onClick={() => setAbierta(t.id)} className={BOTON_FILA}>Completar</button>
                    )}
                </div>
                {abierta === t.id && !hecha && (
                  <div className="mt-3">
                    <TareaAcciones
                      tarea={t}
                      solo="completar"
                      onCerrar={() => setAbierta(null)}
                      onHecho={(m) => { avisar.exito(m); setHechas((h) => ({ ...h, [t.id]: t })); setAbierta(null); router.refresh() }}
                    />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
