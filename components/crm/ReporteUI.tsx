import Link from 'next/link'
import type { ReactNode } from 'react'
import { TARJETA_EJECUTIVA, TITULO_TARJETA_EJECUTIVA } from '@/components/crm/estilos'
import InfoAyuda from '@/components/crm/InfoAyuda'
import { ejeY, type Comparacion } from '@/lib/crm/reportes-vista'

export { InfoAyuda }

// Piezas de presentación de Reportes (Server Components): tarjetas, indicadores, ayuda «i» y gráficos en
// HTML propio, sin librerías. Paleta de gráficos: info, dorado, éxito y gris azulado (tokens en crm.css).

export const AZUL = 'var(--crm-info)'
export const DORADO = 'var(--crm-dorado)'
export const VERDE = 'var(--crm-exito)'
export const GRIS = 'var(--crm-gris-azul)'

export const num = (n: number) => n.toLocaleString('es-EC')

// ─── Tarjeta ────────────────────────────────────────────────────────────────

export function Tarjeta({ id, titulo, ayuda, extra, children, className = '' }: {
  id: string
  titulo: string
  ayuda?: string
  extra?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section aria-labelledby={`${id}-titulo`} className={`${TARJETA_EJECUTIVA} ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <h2 id={`${id}-titulo`} className={`${TITULO_TARJETA_EJECUTIVA} flex min-w-0 items-center gap-2`}>
          <span className="min-w-0 break-words">{titulo}</span>
          {ayuda && <InfoAyuda id={`${id}-ayuda`} texto={ayuda} />}
        </h2>
        {extra}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  )
}

export function Vacio({ children }: { children: ReactNode }) {
  return <p className="font-montserrat text-sm text-[color:var(--crm-texto-sec)]">{children}</p>
}

// ─── Indicadores ────────────────────────────────────────────────────────────

const TONO_COMPARACION: Record<Comparacion['tono'], string> = {
  mejora: 'text-[color:var(--crm-exito-texto)]',
  empeora: 'text-[color:var(--crm-peligro)]',
  igual: 'text-[color:var(--crm-texto-sec)]',
  sin_dato: 'text-[color:var(--crm-texto-sec)]',
}

export function Indicador({ id, nombre, valor, comparacion, detalle, ayuda, alerta = false }: {
  id: string
  nombre: string
  valor: string
  comparacion?: Comparacion
  detalle?: string
  ayuda?: string
  alerta?: boolean
}) {
  return (
    <div className={`min-w-0 rounded-[14px] border p-4 sm:p-5 ${alerta ? 'border-[color:var(--crm-peligro-borde)] bg-[var(--crm-peligro-fondo)]' : 'border-[color:var(--crm-borde)] bg-[var(--crm-superficie)]'}`}>
      <p className={`flex items-center gap-2 font-montserrat text-xs ${alerta ? 'text-[color:var(--crm-peligro)]' : 'text-[color:var(--crm-texto-sec)]'}`}>
        <span className="min-w-0 break-words">{nombre}</span>
        {ayuda && <InfoAyuda id={`${id}-ayuda`} texto={ayuda} />}
      </p>
      {/* Sin número («Sin datos», «Sin citas»): texto en Montserrat, con la misma altura que la cifra. */}
      <p className="mt-2 flex h-[30px] items-end sm:h-9">
        {/^\d/.test(valor) ? (
          <span className={`font-cinzel text-3xl font-bold leading-none tabular-nums sm:text-4xl ${alerta ? 'text-[color:var(--crm-peligro)]' : 'text-[color:var(--crm-texto)]'}`}>{valor}</span>
        ) : (
          <span className="font-montserrat text-[15px] leading-tight text-[color:var(--crm-texto-sec)]">{valor}</span>
        )}
      </p>
      {comparacion && <p className={`mt-2 break-words font-montserrat text-xs ${TONO_COMPARACION[comparacion.tono]}`}>{comparacion.texto}</p>}
      {detalle && <p className="mt-2 break-words font-montserrat text-xs text-[color:var(--crm-texto-sec)]">{detalle}</p>}
    </div>
  )
}

/** Cuadrícula de indicadores: 2 columnas en móvil; 4 o 5 desde lg. */
export function FilaIndicadores({ cantidad, children }: { cantidad: 4 | 5; children: ReactNode }) {
  return (
    <div className={`grid grid-cols-2 gap-3 ${cantidad === 5 ? 'md:grid-cols-3 xl:grid-cols-5' : 'lg:grid-cols-4'}`}>{children}</div>
  )
}

// ─── Barras horizontales ────────────────────────────────────────────────────

export type FilaBarra = { clave: string; etiqueta: string; total: number; detalle?: string; color?: string }

/** Etiqueta, cifra y barra de 6 px proporcional a `maximo` (por defecto, la mayor de la lista). */
export function FilasBarras({ filas, etiqueta, color = AZUL, maximo }: { filas: FilaBarra[]; etiqueta: string; color?: string; maximo?: number }) {
  const mayor = maximo ?? Math.max(0, ...filas.map((f) => f.total))
  return (
    <ul role="img" aria-label={`${etiqueta}: ${filas.map((f) => `${f.etiqueta} ${f.total}${f.detalle ? ` (${f.detalle})` : ''}`).join(', ')}`} className="space-y-3">
      {filas.map((f) => (
        <li key={f.clave}>
          <div className="flex items-baseline justify-between gap-3 font-montserrat text-sm">
            <span className="min-w-0 truncate text-[color:var(--crm-texto-2)]" title={f.etiqueta}>{f.etiqueta}</span>
            <span className="shrink-0 tabular-nums text-[color:var(--crm-texto)]">
              {num(f.total)}
              {f.detalle && <span className="ml-2 text-xs text-[color:var(--crm-texto-sec)]">{f.detalle}</span>}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full rounded-full bg-[var(--crm-borde)]">
            <div className="h-full rounded-full" style={{ width: `${mayor > 0 ? Math.round((f.total / mayor) * 100) : 0}%`, backgroundColor: f.color ?? color }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

// ─── Barra apilada ──────────────────────────────────────────────────────────

export type Segmento = { clave: string; nombre: string; total: number; color: string }

/** Barra apilada de 12 px con 2 px entre segmentos; debajo, cada cifra con su color. */
export function BarraApilada({ segmentos, etiqueta }: { segmentos: Segmento[]; etiqueta: string }) {
  const visibles = segmentos.filter((s) => s.total > 0)
  return (
    <div>
      <div role="img" aria-label={`${etiqueta}: ${segmentos.map((s) => `${s.nombre} ${s.total}`).join(', ')}`} className="flex h-3 gap-[2px]">
        {visibles.length === 0
          ? <div className="h-full w-full rounded-full bg-[var(--crm-borde)]" />
          : visibles.map((s) => (
            <div key={s.clave} title={`${s.nombre}: ${s.total}`} className="h-full rounded-full" style={{ flexGrow: s.total, flexBasis: 0, backgroundColor: s.color }} />
          ))}
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {segmentos.map((s) => (
          <div key={s.clave} className="min-w-0">
            <dt className="flex items-center gap-2 font-montserrat text-xs text-[color:var(--crm-texto-sec)]">
              <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: s.color }} />
              {s.nombre}
            </dt>
            <dd className="mt-1 font-cinzel text-2xl font-bold tabular-nums text-[color:var(--crm-texto)]">{num(s.total)}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

// ─── Barras agrupadas por mes ───────────────────────────────────────────────

export type Serie = { clave: string; nombre: string; color: string }
export type MesGrafico = { clave: string; corto: string; largo: string; valores: Record<string, number> }

/** Barras agrupadas por mes (HTML propio) con eje Y de 3 o 4 valores redondos y líneas de guía. */
export function GraficoMeses({ meses, series, resaltar, etiqueta }: { meses: MesGrafico[]; series: Serie[]; resaltar: Set<string>; etiqueta: string }) {
  const eje = ejeY(Math.max(0, ...meses.flatMap((m) => series.map((s) => m.valores[s.clave] ?? 0))))
  const alto = (v: number) => `${(v / eje.tope) * 100}%`
  const descripcion = `${etiqueta}: ${meses.map((m) => `${m.largo}, ${series.map((s) => `${s.nombre.toLowerCase()} ${m.valores[s.clave] ?? 0}`).join(' y ')}`).join('; ')}`
  return (
    <div>
      <ul aria-hidden="true" className="mb-4 flex flex-wrap gap-x-5 gap-y-2">
        {series.map((s) => (
          <li key={s.clave} className="flex items-center gap-2 font-montserrat text-xs text-[color:var(--crm-texto-2)]">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: s.color }} />
            {s.nombre}
          </li>
        ))}
      </ul>
      <div role="img" aria-label={descripcion}>
        <div className="flex gap-2 pt-2">
          <div aria-hidden="true" className="relative h-44 w-7 shrink-0">
            {eje.marcas.map((v) => (
              <span key={v} className="absolute right-0 translate-y-1/2 font-montserrat text-xs tabular-nums leading-none text-[color:var(--crm-texto-sec)]" style={{ bottom: alto(v) }}>
                {v.toLocaleString('es-EC')}
              </span>
            ))}
          </div>
          <div className="relative h-44 min-w-0 flex-1">
            {eje.marcas.map((v) => (
              <div key={v} aria-hidden="true" className="absolute inset-x-0 border-t border-[color:var(--crm-activo)]" style={{ bottom: alto(v) }} />
            ))}
            <div className="relative flex h-full items-stretch gap-1.5 sm:gap-3">
              {meses.map((m) => (
                <div key={m.clave} className={`flex min-w-0 flex-1 items-end justify-center gap-1 rounded-t-md px-1 ${resaltar.has(m.clave) ? 'bg-[var(--crm-resalte)]' : ''}`}>
                  {series.map((s) => {
                    const v = m.valores[s.clave] ?? 0
                    return (
                      <div
                        key={s.clave}
                        title={`${s.nombre}, ${m.largo}: ${v}`}
                        className="w-full max-w-[20px] rounded-t-[3px]"
                        style={{ height: alto(v), minHeight: v > 0 ? 2 : 0, backgroundColor: s.color }}
                      />
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-2 flex gap-2">
          <span aria-hidden="true" className="w-7 shrink-0" />
          <div className="flex min-w-0 flex-1 gap-1.5 sm:gap-3">
            {meses.map((m) => (
              <span key={m.clave} className={`min-w-0 flex-1 text-center font-montserrat text-xs ${resaltar.has(m.clave) ? 'font-semibold text-[color:var(--crm-texto)]' : 'text-[color:var(--crm-texto-sec)]'}`}>
                {m.corto}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Pestañas ───────────────────────────────────────────────────────────────

export function Pestanas({ pestanas, activa, href }: { pestanas: { clave: string; nombre: string }[]; activa: string; href: (clave: string) => string }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 [scrollbar-color:var(--crm-borde-fuerte)_transparent] [scrollbar-width:thin] sm:mx-0 sm:px-0">
      <div role="tablist" aria-label="Secciones del reporte" className="flex min-w-max gap-1 border-b border-[color:var(--crm-borde)]">
        {pestanas.map((p) => {
          const sel = p.clave === activa
          return (
            <Link
              key={p.clave}
              id={`pestana-${p.clave}`}
              role="tab"
              aria-selected={sel}
              aria-controls="panel-reporte"
              href={href(p.clave)}
              scroll={false}
              className={`focus-gold -mb-px border-b-2 px-3 py-2.5 font-montserrat text-sm transition-colors sm:px-4 ${sel ? 'border-gold font-semibold text-[color:var(--crm-texto)]' : 'border-transparent text-[color:var(--crm-texto-sec)] hover:text-[color:var(--crm-texto)]'}`}
            >
              {p.nombre}
            </Link>
          )
        })}
      </div>
    </div>
  )
}
