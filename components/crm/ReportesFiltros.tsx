'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import SelectorBuscable from '@/components/crm/SelectorBuscable'

// Barra de filtros de Reportes. Todo vive en la URL (se puede compartir y recargar): los botones de período
// son enlaces, los selectores aplican al cambiar y «Personalizado» aplica con «Ver».

type Opcion = { valor: string; etiqueta: string }

type Props = {
  ruta: string
  /** Parámetros actuales de la URL que se conservan (tab, orden, área, canal, responsable…). */
  params: Record<string, string>
  periodos: readonly { clave: string; nombre: string }[]
  periodo: string
  desde: string
  hasta: string
  textoPeriodo: string
  maxDias: number
  /** null: el selector no se muestra (p. ej. Responsable en la pestaña Equipo, o la ficha de una persona). */
  areas: Opcion[] | null
  canales: Opcion[] | null
  responsables: Opcion[] | null
}

const CLASE_CAMPO =
  'focus-gold h-11 min-w-0 max-w-full rounded-md border border-campo bg-fondo px-3 font-inter text-base text-texto focus:border-acento'

export default function ReportesFiltros(p: Props) {
  const router = useRouter()
  const [desde, setDesde] = useState(p.desde)
  const [hasta, setHasta] = useState(p.hasta)
  const [error, setError] = useState<string | null>(null)

  const href = (cambios: Record<string, string | null>) => {
    const q = new URLSearchParams()
    for (const [k, v] of Object.entries({ ...p.params, ...cambios })) if (v) q.set(k, v)
    const s = q.toString()
    return s ? `${p.ruta}?${s}` : p.ruta
  }
  const hrefPeriodo = (clave: string) =>
    clave === 'personalizado' ? href({ periodo: clave, desde: p.desde, hasta: p.hasta }) : href({ periodo: clave, desde: null, hasta: null })

  function ver(e: React.FormEvent) {
    e.preventDefault()
    if (!desde || !hasta) { setError('Indica las dos fechas.'); return }
    if (hasta < desde) { setError('La fecha final debe ser igual o posterior a la inicial.'); return }
    const dias = Math.round((Date.parse(`${hasta}T12:00:00Z`) - Date.parse(`${desde}T12:00:00Z`)) / 86_400_000) + 1
    if (dias > p.maxDias) { setError(`El período no puede pasar de ${p.maxDias} días.`); return }
    setError(null)
    router.push(href({ periodo: 'personalizado', desde, hasta }), { scroll: false })
  }

  const selector = (nombre: string, etiqueta: string, todas: string, opciones: Opcion[] | null, buscar?: string) =>
    opciones && (
      <SelectorBuscable
        etiqueta={etiqueta}
        valor={p.params[nombre] ?? ''}
        opciones={opciones}
        textoTodas={todas}
        buscable={!!buscar}
        placeholderBusqueda={buscar}
        ancho={nombre === 'responsable' ? 240 : 220}
        onCambio={(v) => router.push(href({ [nombre]: v || null }), { scroll: false })}
      />
    )

  return (
    <div className="relative space-y-3 rounded-[10px] border border-linea bg-panel p-3 sm:p-4">
      {/* Fila 1: períodos a la izquierda y el texto del período a la derecha. */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <nav aria-label="Período" className="flex flex-wrap gap-1.5">
          {p.periodos.map((x) => {
            const activo = x.clave === p.periodo
            return (
              <Link
                key={x.clave}
                href={hrefPeriodo(x.clave)}
                scroll={false}
                aria-current={activo ? 'true' : undefined}
                className={`focus-gold inline-flex h-11 items-center whitespace-nowrap rounded-full border px-3.5 font-inter text-base transition-colors ${activo ? 'border-acento bg-gold font-semibold text-primary' : 'border-campo text-texto hover:border-suave hover:text-texto'}`}
              >
                {x.nombre}
              </Link>
            )
          })}
        </nav>
        <p className="ml-auto font-inter text-base text-texto" aria-live="polite">{p.textoPeriodo}</p>
      </div>

      {/* Fila 2: Área, Canal y Responsable (en Equipo, solo Área y Canal). */}
      {(p.areas || p.canales || p.responsables) && (
        <div className="flex flex-wrap items-center gap-2">
          {selector('area', 'Área', 'Todas las áreas', p.areas, 'Buscar área')}
          {selector('canal', 'Canal', 'Todos los canales', p.canales)}
          {selector('responsable', 'Responsable', 'Todos los responsables', p.responsables, 'Buscar responsable')}
        </div>
      )}

      {p.periodo === 'personalizado' && (
        <form onSubmit={ver} noValidate className="flex flex-wrap items-end gap-3 border-t border-linea pt-3">
          <div>
            <label htmlFor="rep-desde" className="mb-1 block font-inter text-sm text-suave">Desde</label>
            <input id="rep-desde" type="date" value={desde} max={hasta || undefined} onChange={(e) => setDesde(e.target.value)} className={CLASE_CAMPO} />
          </div>
          <div>
            <label htmlFor="rep-hasta" className="mb-1 block font-inter text-sm text-suave">Hasta</label>
            <input id="rep-hasta" type="date" value={hasta} min={desde || undefined} onChange={(e) => setHasta(e.target.value)} className={CLASE_CAMPO} />
          </div>
          <button type="submit" className="focus-gold h-11 rounded-full bg-gold px-5 font-inter text-base font-semibold text-primary transition-colors hover:bg-gold-bright">
            Ver
          </button>
          {error && <p role="alert" className="w-full font-inter text-sm text-peligro">{error}</p>}
        </form>
      )}
    </div>
  )
}
