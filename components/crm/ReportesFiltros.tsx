'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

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
  'focus-gold h-10 min-w-0 max-w-full rounded-md border border-[#33425F] bg-[#0D1729] px-3 font-montserrat text-sm text-[#C3CAD8] focus:border-[#D4B25F]'
/** Ancho fijo; el texto largo se corta con «…» y el nombre completo va en title. */
const CLASE_SELECT = `${CLASE_CAMPO} w-[220px] truncate pr-8`
/** Responsable: nombres completos, un poco más ancho. */
const CLASE_SELECT_RESPONSABLE = `${CLASE_CAMPO} w-[240px] truncate pr-8`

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

  const selector = (nombre: string, etiqueta: string, todas: string, opciones: Opcion[] | null) =>
    opciones && (
      <div className="min-w-0 max-w-full shrink-0">
        <label htmlFor={`rep-${nombre}`} className="sr-only">{etiqueta}</label>
        <select
          id={`rep-${nombre}`}
          value={p.params[nombre] ?? ''}
          title={opciones.find((o) => o.valor === p.params[nombre])?.etiqueta ?? todas}
          onChange={(e) => router.push(href({ [nombre]: e.target.value || null }), { scroll: false })}
          className={nombre === 'responsable' ? CLASE_SELECT_RESPONSABLE : CLASE_SELECT}
        >
          <option value="">{todas}</option>
          {opciones.map((o) => <option key={o.valor} value={o.valor} title={o.etiqueta}>{o.etiqueta}</option>)}
        </select>
      </div>
    )

  return (
    <div className="space-y-3 rounded-[14px] border border-[#1B2740] bg-[#111C31] p-3 sm:p-4">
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
                className={`focus-gold inline-flex h-9 items-center whitespace-nowrap rounded-full border px-3.5 font-montserrat text-sm transition-colors ${activo ? 'border-[#D4B25F] bg-[#D4B25F] font-semibold text-[#0B1526]' : 'border-[#33425F] text-[#C3CAD8] hover:border-[#9AA6BC] hover:text-[#F2F4F8]'}`}
              >
                {x.nombre}
              </Link>
            )
          })}
        </nav>
        <p className="ml-auto font-montserrat text-sm text-[#F2F4F8]" aria-live="polite">{p.textoPeriodo}</p>
      </div>

      {/* Fila 2: Área, Canal y Responsable (en Equipo, solo Área y Canal). */}
      {(p.areas || p.canales || p.responsables) && (
        <div className="flex flex-wrap items-center gap-2">
          {selector('area', 'Área', 'Todas las áreas', p.areas)}
          {selector('canal', 'Canal', 'Todos los canales', p.canales)}
          {selector('responsable', 'Responsable', 'Todos los responsables', p.responsables)}
        </div>
      )}

      {p.periodo === 'personalizado' && (
        <form onSubmit={ver} noValidate className="flex flex-wrap items-end gap-3 border-t border-[#1B2740] pt-3">
          <div>
            <label htmlFor="rep-desde" className="mb-1 block font-montserrat text-xs text-[#9AA6BC]">Desde</label>
            <input id="rep-desde" type="date" value={desde} max={hasta || undefined} onChange={(e) => setDesde(e.target.value)} className={CLASE_CAMPO} />
          </div>
          <div>
            <label htmlFor="rep-hasta" className="mb-1 block font-montserrat text-xs text-[#9AA6BC]">Hasta</label>
            <input id="rep-hasta" type="date" value={hasta} min={desde || undefined} onChange={(e) => setHasta(e.target.value)} className={CLASE_CAMPO} />
          </div>
          <button type="submit" className="focus-gold h-10 rounded-full bg-[#D4B25F] px-5 font-montserrat text-sm font-semibold text-[#0B1526] transition-colors hover:bg-[#C2963A]">
            Ver
          </button>
          {error && <p role="alert" className="w-full font-montserrat text-xs text-[#FF8A7A]">{error}</p>}
        </form>
      )}
    </div>
  )
}
