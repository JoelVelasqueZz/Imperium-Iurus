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
  'focus-gold inline-flex h-11 shrink-0 items-center rounded-lg border border-campo px-3 font-inter text-sm font-semibold text-texto transition-colors hover:border-acento hover:text-texto'
export const MARCA_HECHA =
  'inline-flex h-11 shrink-0 items-center rounded-lg border border-acento px-3 font-inter text-sm font-semibold text-texto'

/** «Vence el 21 dic, 12:00, a cargo de …»; en rojo lo que dice cuánto lleva vencida. */
export function MetaTarea({ t }: { t: { vence_at: string | null; responsable: string | null } }) {
  const ahora = new Date()
  const plazo = t.vence_at ? estadoVencimiento(t.vence_at, ahora) : null
  return (
    <>
      {t.vence_at ? `Vence el ${fechaCorta(t.vence_at, ahora)}` : 'Sin fecha'}
      {plazo?.vencida && <span className="font-semibold text-peligro">{`, ${plazo.texto.toLowerCase()}`}</span>}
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
        <Link href={`/admin/crm/solicitudes/${solicitudId}?tab=cronologia`} className="focus-gold font-inter text-sm text-acento hover:underline -my-3 inline-block py-3">Ver cronología</Link>
      </div>
      {lista.length === 0 ? (
        <p className="mt-3 font-inter text-base text-suave">No hay tareas abiertas.</p>
      ) : (
        <ul className="mt-2 divide-y divide-linea">
          {lista.map((t) => {
            const hecha = !!hechas[t.id]
            return (
              <li key={t.id} className="py-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className={`break-words font-inter text-base font-semibold ${hecha ? 'text-suave line-through' : 'text-texto'}`}>{t.descripcion}</p>
                    <p className="mt-1 font-inter text-sm text-suave"><MetaTarea t={t} /></p>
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
