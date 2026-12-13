'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Franja from '@/components/crm/Franja'
import TareaAcciones from '@/components/crm/TareaAcciones'
import { BOTON_BARRA } from '@/components/crm/estilos'
import type { TareaFila } from '@/lib/crm/tablero-vista'

type Pestana = 'todas' | 'vencidas' | 'mias'

type Props = {
  /** Filas ya calculadas en el servidor (estado y fecha en Guayaquil), en orden R-42. */
  filas: TareaFila[]
  /** Totales reales del servidor. `mias` = null: no se ofrece la pestaña «Asignadas a mí». */
  totales: { todas: number; vencidas: number; mias: number | null }
  maxFilas: number
}

const TONO: Record<TareaFila['tono'], string> = {
  vencida: 'font-semibold text-[#FF8A7A]',
  hoy: 'text-gold',
  futura: 'text-text-light/80',
  sin_fecha: 'text-text-muted',
}

const TEXTO_ACCESO: Record<string, string> = { reservado: 'Caso reservado', no_disponible: 'Caso no disponible' }

/** «Tareas y plazos»: una sola lista con pestañas que filtran en el navegador sobre lo ya cargado. */
export default function TableroTareas({ filas, totales, maxFilas }: Props) {
  const router = useRouter()
  const [pestana, setPestana] = useState<Pestana>('todas')
  const [completando, setCompletando] = useState<string | null>(null)
  const [mensaje, setMensaje] = useState<string | null>(null)

  const pestanas: { clave: Pestana; texto: string }[] = [
    { clave: 'todas', texto: `Todas (${totales.todas})` },
    { clave: 'vencidas', texto: `Vencidas (${totales.vencidas})` },
    ...(totales.mias !== null ? [{ clave: 'mias' as const, texto: `Asignadas a mí (${totales.mias})` }] : []),
  ]

  const visibles = filas
    .filter((f) => (pestana === 'vencidas' ? f.vencida : pestana === 'mias' ? f.es_mia : true))
    .slice(0, maxFilas)

  const VACIO: Record<Pestana, string> = {
    todas: 'No hay tareas pendientes.',
    vencidas: 'No hay tareas vencidas.',
    mias: 'No tienes tareas asignadas.',
  }
  // Sin ninguna tarea no hay nada que filtrar: ni pestañas.
  const sinTareas = totales.todas === 0 && filas.length === 0

  return (
    <div>
      {!sinTareas && <div role="group" aria-label="Filtrar tareas" className="mt-4 flex flex-wrap gap-2">
        {pestanas.map((p) => (
          <button
            key={p.clave}
            type="button"
            aria-pressed={pestana === p.clave}
            onClick={() => setPestana(p.clave)}
            className={`focus-gold min-h-[44px] rounded-[10px] px-4 font-montserrat text-xs transition-colors ${
              pestana === p.clave ? 'bg-gold/15 font-semibold text-gold' : 'text-text-muted hover:bg-white/[0.05] hover:text-text-light'
            }`}
          >
            {p.texto}
          </button>
        ))}
      </div>}

      {mensaje && <div className="mt-4"><Franja tipo="exito">{mensaje}</Franja></div>}

      {visibles.length === 0 ? (
        <p className="mt-4 font-montserrat text-sm text-text-muted">{sinTareas ? VACIO.todas : VACIO[pestana]}</p>
      ) : (
        <ul className="mt-2 divide-y divide-white/[0.07]">
          {visibles.map((t) => {
            const detalle: React.ReactNode[] = []
            if (t.acceso === 'enlace' && t.codigo && t.solicitud_id) {
              detalle.push(
                <Link key="caso" href={`/admin/crm/solicitudes/${t.solicitud_id}?tab=cronologia`} className="focus-gold hover:text-gold hover:underline">
                  {t.codigo}
                </Link>,
              )
            } else if (TEXTO_ACCESO[t.acceso]) {
              detalle.push(<span key="caso">{TEXTO_ACCESO[t.acceso]}</span>)
            }
            // Tarea de otra persona: se dice de quién es. En las propias no se muestra nada.
            if (!t.es_mia && t.responsable) detalle.push(<span key="resp">a cargo de {t.responsable}</span>)
            if (t.es_plazo_juridico) detalle.push(<span key="plazo">{t.plazo_verificado ? 'plazo jurídico verificado' : 'plazo jurídico'}</span>)

            return (
              <li key={t.id} className="py-3.5">
               <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                <div className="min-w-0 sm:flex-1">
                  <p className="break-words font-montserrat text-sm text-text-light">{t.descripcion}</p>
                  {detalle.length > 0 && (
                    <p className="mt-0.5 break-words font-montserrat text-xs text-text-muted">
                      {detalle.map((d, i) => <span key={i}>{i > 0 && ', '}{d}</span>)}
                    </p>
                  )}
                </div>
                <div className="sm:shrink-0 sm:text-right">
                  <p className={`font-montserrat text-xs ${TONO[t.tono]}`}>{t.estadoTexto}</p>
                  {t.fechaTexto && <p className="mt-0.5 font-montserrat text-xs text-text-muted">{t.fechaTexto}</p>}
                </div>
                {/* Solo si el servidor confirmó que puede completarla (no plazos jurídicos). */}
                {t.puede_completar && (
                  <div className="sm:shrink-0">
                    <button
                      type="button"
                      aria-expanded={completando === t.id}
                      aria-label={`Completar: ${t.descripcion}`}
                      onClick={() => { setMensaje(null); setCompletando(completando === t.id ? null : t.id) }}
                      className={BOTON_BARRA}
                    >
                      Completar
                    </button>
                  </div>
                )}
               </div>
               {completando === t.id && (
                 <div className="mt-3">
                   <TareaAcciones
                     solo="completar"
                     tarea={{ id: t.id, descripcion: t.descripcion, es_plazo_juridico: false, acciones: { completar: true, cancelar: false, verificar_plazo: false, reprogramar: false } }}
                     onCerrar={() => setCompletando(null)}
                     onHecho={(m) => { setMensaje(m); setCompletando(null); router.refresh() }}
                   />
                 </div>
               )}
              </li>
            )
          })}
        </ul>
      )}

      <p className="mt-3">
        <Link href="/admin/crm/tareas?estado=pendiente" className="focus-gold inline-flex min-h-[44px] items-center font-montserrat text-xs font-semibold text-gold hover:underline">
          Ver todas las tareas
        </Link>
      </p>
    </div>
  )
}
