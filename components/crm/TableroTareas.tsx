'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import TareaAcciones from '@/components/crm/TareaAcciones'
import type { TareaFila } from '@/lib/crm/tablero-vista'
import { useAviso } from '@/components/crm/AvisosProvider'

type Pestana = 'todas' | 'vencidas' | 'mias'

type Props = {
  /** Filas ya calculadas en el servidor (estado y fecha en Guayaquil), en orden R-42. */
  filas: TareaFila[]
  /** Totales reales del servidor. `mias` = null: no se ofrece la pestaña «Asignadas a mí». */
  totales: { todas: number; vencidas: number; mias: number | null }
  /** Lista de Tareas equivalente a cada pestaña (muestra lo mismo que el tablero). */
  hrefs: Record<Pestana, string>
}

const FILAS_VISIBLES = 5
const ALTO_FILA = 72

const TONO: Record<TareaFila['tono'], string> = {
  vencida: 'font-semibold text-peligro',
  hoy: 'font-semibold text-acento',
  futura: 'text-texto',
  sin_fecha: 'text-suave',
}

const TEXTO_ACCESO: Record<string, string> = { reservado: 'Caso reservado', no_disponible: 'Caso no disponible' }

/**
 * «Tareas y plazos»: hasta 5 tareas, de alto fijo (el alto de la lista no cambia con el filtro). Los filtros
 * trabajan en el navegador sobre lo ya cargado.
 */
export default function TableroTareas({ filas, totales, hrefs }: Props) {
  const router = useRouter()
  const [pestana, setPestana] = useState<Pestana>('todas')
  const [completando, setCompletando] = useState<string | null>(null)
  const avisar = useAviso()

  const pestanas: { clave: Pestana; texto: string }[] = [
    { clave: 'todas', texto: `Todas (${totales.todas})` },
    { clave: 'vencidas', texto: `Vencidas (${totales.vencidas})` },
    ...(totales.mias !== null ? [{ clave: 'mias' as const, texto: `Asignadas a mí (${totales.mias})` }] : []),
  ]

  const visibles = filas
    .filter((f) => (pestana === 'vencidas' ? f.vencida : pestana === 'mias' ? f.es_mia : true))
    .slice(0, FILAS_VISIBLES)
  // Sin ninguna tarea no hay nada que filtrar: ni control.
  const sinTareas = totales.todas === 0 && filas.length === 0
  const n = pestana === 'vencidas' ? totales.vencidas : pestana === 'mias' ? (totales.mias ?? 0) : totales.todas
  // Vista solo del usuario: «Asignadas a mí» o un rol sin tareas ajenas (no hay pestaña «Asignadas a mí»).
  const soloMio = pestana === 'mias' || totales.mias === null
  const vacio = pestana === 'vencidas'
    ? { titulo: 'No hay tareas vencidas', texto: soloMio ? 'Cuando tengas una tarea asignada, aparecerá aquí.' : 'Las tareas nuevas aparecerán aquí.' }
    : soloMio
      ? { titulo: 'No tienes tareas pendientes', texto: 'Cuando tengas una tarea asignada, aparecerá aquí.' }
      : { titulo: 'No hay tareas pendientes', texto: 'Las tareas nuevas aparecerán aquí.' }

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      {!sinTareas && (
        <div role="group" aria-label="Filtrar tareas" className="flex w-fit max-w-full flex-wrap gap-0.5 rounded-[10px] border border-linea p-[3px]">
          {pestanas.map((p) => (
            <button
              key={p.clave}
              type="button"
              aria-pressed={pestana === p.clave}
              onClick={() => { setPestana(p.clave); setCompletando(null) }}
              className={`focus-gold min-h-11 rounded-lg px-3 font-inter text-sm transition-colors ${
                pestana === p.clave
                  ? 'bg-texto/10 font-semibold text-texto'
                  : 'text-texto hover:text-texto'
              }`}
            >
              {p.texto}
            </button>
          ))}
        </div>
      )}

      {/* Alto de 5 filas reservado siempre (desde 1024 px). Si se abre «Completar», la lista se desplaza por dentro. */}
      <div className="mb-2 mt-2 md:h-[var(--alto-lista)] md:overflow-y-auto" style={{ ['--alto-lista' as string]: `${FILAS_VISIBLES * ALTO_FILA}px` }}>
        <div className="md:h-full">
          {visibles.length === 0 && n === 0 ? (
            <div className="flex min-h-[200px] flex-col items-center justify-center px-4 text-center md:h-full">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-8 w-8 text-acento" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9.5" />
                <path d="M7.8 12.4l2.9 2.9 5.5-5.8" />
              </svg>
              <p className="mt-3 font-inter text-base font-semibold text-texto">{vacio.titulo}</p>
              <p className="mt-1 font-inter text-sm text-suave">{vacio.texto}</p>
            </div>
          ) : visibles.length === 0 ? (
            <p className="py-4 font-inter text-base text-suave">No hay tareas en esta vista.</p>
          ) : (
            <ul className="divide-y divide-linea">
              {visibles.map((t) => {
                const abierta = completando === t.id
                return (
                  <li key={t.id} className={abierta ? 'py-3' : 'flex min-h-[72px] items-center md:h-[72px]'}>
                    <div className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 sm:grid-cols-[minmax(0,1fr)_176px_96px]">
                      <div className="min-w-0">
                        <p title={t.descripcion} className="line-clamp-2 break-words font-inter text-base font-semibold leading-[1.35] text-texto">{t.descripcion}</p>
                        <p className="mt-0.5 flex items-center gap-2 overflow-hidden whitespace-nowrap font-inter text-sm text-suave">
                          {t.acceso === 'enlace' && t.codigo && t.solicitud_id
                            ? <Link href={`/admin/crm/solicitudes/${t.solicitud_id}?tab=cronologia`} className="focus-gold shrink-0 font-semibold text-acento hover:underline -my-3 inline-block py-3">{t.codigo}</Link>
                            : TEXTO_ACCESO[t.acceso] ? <span className="shrink-0">{TEXTO_ACCESO[t.acceso]}</span> : null}
                          {/* Tarea de otra persona: se dice de quién es. En las propias no se muestra nada. */}
                          {!t.es_mia && t.responsable && <span className="min-w-0 truncate" title={`A cargo de ${t.responsable}`}>a cargo de {t.responsable}</span>}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={`font-inter text-sm ${TONO[t.tono]}`}>{t.estadoTexto}</p>
                        {t.fechaTexto && <p className="mt-0.5 font-inter text-sm text-suave">{t.fechaTexto}</p>}
                        {/* La etiqueta describe el plazo, no el caso: va con la fecha. */}
                        {t.es_plazo_juridico && (
                          <span className="mt-1 inline-block whitespace-nowrap rounded-md border border-campo px-1.5 py-px text-sm leading-4 text-texto">
                            {t.plazo_verificado ? 'Plazo jurídico verificado' : 'Plazo jurídico'}
                          </span>
                        )}
                      </div>
                      {/* Solo si el servidor confirmó que puede completarla (no plazos jurídicos). */}
                      <div className="col-span-2 flex justify-end sm:col-span-1">
                        {t.puede_completar && (
                          <button
                            type="button"
                            aria-expanded={abierta}
                            aria-label={`Completar: ${t.descripcion}`}
                            onClick={() => setCompletando(abierta ? null : t.id)}
                            className="focus-gold inline-flex h-11 items-center rounded-md border border-campo px-3 font-inter text-sm font-semibold text-texto transition-colors hover:border-acento hover:text-texto"
                          >
                            Completar
                          </button>
                        )}
                      </div>
                    </div>
                    {abierta && (
                      <div className="mt-3">
                        <TareaAcciones
                          solo="completar"
                          tarea={{ id: t.id, descripcion: t.descripcion, es_plazo_juridico: false, acciones: { completar: true, cancelar: false, verificar_plazo: false, reprogramar: false } }}
                          onCerrar={() => setCompletando(null)}
                          onHecho={(m) => { avisar.exito(m); setCompletando(null); router.refresh() }}
                        />
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
          {visibles.length > 0 && visibles.length < FILAS_VISIBLES && (
            <p className="border-t border-linea py-3 font-inter text-sm text-suave">No hay más tareas en esta vista.</p>
          )}
        </div>
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-linea pt-2.5">
        <p className="font-inter text-sm text-suave">Mostrando {visibles.length} de {n}</p>
        <Link href={hrefs[pestana]} className="focus-gold font-inter text-sm font-semibold text-acento hover:underline -my-3 inline-block py-3">
          {n > FILAS_VISIBLES ? `Ver las ${n} tareas` : 'Ir a Tareas'}
        </Link>
      </div>
    </div>
  )
}
