import Link from 'next/link'
import type { ClaveFase, ResumenFase } from '@/lib/crm/tablero-vista'
import { TITULO_SECCION } from '@/components/crm/estilos'

// Piezas de presentación del tablero (/admin/crm). Reciben datos ya calculados; no consultan nada.

export const TARJETA = 'rounded-[14px] bg-white/[0.04]'
export { TITULO_SECCION }
const ROJO = 'text-[color:var(--crm-peligro)]'

// ─── Indicadores ────────────────────────────────────────────────────────────

export type DatoIndicador = { clave: string; nombre: string; valor: number; href?: string; alerta?: boolean }

// Columnas fijas por ancho para que nunca quede una tarjeta sola: 5 tarjetas → 2 / 3 + 2 / 5; 4 → 2 + 2 / 4.
const COLUMNAS_INDICADORES: Record<number, string> = {
  5: 'grid-cols-2 md:grid-cols-3 xl:grid-cols-5',
  4: 'grid-cols-2 xl:grid-cols-4',
}

/** `columnas` sustituye la cuadrícula por defecto (la vista ejecutiva usa 2x2 bajo 768 px y 4 en fila desde ahí). */
export function Indicadores({ datos, columnas }: { datos: DatoIndicador[]; columnas?: string }) {
  return (
    <section aria-label="Indicadores" className={`grid gap-3 ${columnas ?? COLUMNAS_INDICADORES[datos.length] ?? 'grid-cols-2 md:grid-cols-3 xl:grid-cols-5'}`}>
      {datos.map((d, i) => {
        const alerta = d.alerta && d.valor > 0
        const contenido = (
          <>
            <span className={`block break-words font-montserrat text-xs ${alerta ? ROJO : 'text-text-muted'}`}>{d.nombre}</span>
            <span className={`mt-2 block font-cinzel text-4xl font-bold tabular-nums ${alerta ? ROJO : 'text-text-light'}`}>{d.valor}</span>
          </>
        )
        // Con un número impar de tarjetas, la última ocupa las dos columnas del móvil (no queda sola).
        const ancha = datos.length % 2 === 1 && i === datos.length - 1 ? 'col-span-2 md:col-span-1' : ''
        const clase = `block min-w-0 rounded-[14px] px-4 py-4 sm:px-5 ${ancha} ${alerta ? 'bg-[var(--crm-peligro-fondo)]' : 'bg-white/[0.04]'}`
        return d.href ? (
          <Link key={d.clave} href={d.href} className={`${clase} focus-gold transition-colors hover:bg-white/[0.07]`}>{contenido}</Link>
        ) : (
          <div key={d.clave} className={clase}>{contenido}</div>
        )
      })}
    </section>
  )
}

// ─── Casos por fase ─────────────────────────────────────────────────────────

const COLOR_FASE: Record<ClaveFase, string> = {
  captacion: 'bg-[var(--crm-info)]',
  negociacion: 'bg-gold',
  ejecucion: 'bg-[var(--crm-exito)]',
  terminados: 'bg-text-muted/60',
}

export function CasosPorFase({ total, totalTexto, fases, etiquetaBarra }: {
  total: number; totalTexto: string; fases: ResumenFase[]; etiquetaBarra: string
}) {
  return (
    <section aria-labelledby="titulo-fases" className={`${TARJETA} min-w-0 p-5 sm:p-6`}>
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="titulo-fases" className={TITULO_SECCION}>Casos por fase</h2>
        <p className="font-montserrat text-sm text-text-muted">{totalTexto}</p>
      </div>

      <div role="img" aria-label={etiquetaBarra} className="mt-4 flex h-2.5 gap-1">
        {total === 0
          ? <div className="h-full w-full rounded-full bg-white/[0.08]" />
          : fases.filter((f) => f.total > 0).map((f) => (
            <div key={f.clave} className={`h-full rounded-full ${COLOR_FASE[f.clave]}`} style={{ flexGrow: f.total, flexBasis: 0 }} />
          ))}
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {fases.map((f) => (
          <div key={f.clave} className="min-w-0">
            <p className="flex items-baseline justify-between gap-2 font-montserrat text-sm font-semibold text-text-light">
              <span className="flex min-w-0 items-center gap-2 break-words">
                <span aria-hidden="true" className={`inline-block h-2.5 w-2.5 rounded-sm ${COLOR_FASE[f.clave]}`} />
                {f.nombre}
              </span>
              <span className="tabular-nums">{f.total}</span>
            </p>
            <ul className="mt-2 space-y-1">
              {f.conCasos.map((e) => (
                <li key={e.estado}>
                  <Link href={`/admin/crm/solicitudes?estado=${e.estado}`} className="focus-gold flex items-baseline justify-between gap-2 py-1 font-montserrat text-xs text-text-light/90 hover:text-gold">
                    <span className="min-w-0 break-words">{e.nombre}</span>
                    <span className="tabular-nums">{e.total}</span>
                  </Link>
                </li>
              ))}
              {f.enCero && <li className="break-words py-1 font-montserrat text-xs text-text-muted">{f.enCero}</li>}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}

// ─── Primer contacto ────────────────────────────────────────────────────────

export function PrimerContacto({ sinResponder, fueraDePlazo, nota }: { sinResponder: string; fueraDePlazo: number; nota: string }) {
  const alDia = sinResponder === '0' && fueraDePlazo === 0
  return (
    <section aria-labelledby="titulo-contacto" className={`${TARJETA} min-w-0 p-5 sm:p-6`}>
      <h2 id="titulo-contacto" className={TITULO_SECCION} title={nota}>Primer contacto</h2>
      {alDia ? (
        <div className="mt-4 flex items-center gap-4">
          <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
            <circle cx="24" cy="24" r="22" fill="var(--crm-exito)" fillOpacity="0.18" stroke="var(--crm-exito)" strokeWidth="2" />
            <path d="M15 24.5l6 6 12-13" fill="none" stroke="var(--crm-exito-texto)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div>
            <p className="font-montserrat text-base font-semibold text-[color:var(--crm-exito-texto)]">Al día</p>
            <p className="mt-0.5 font-montserrat text-xs text-text-muted">Ninguna solicitud sin contactar ni fuera de plazo.</p>
          </div>
        </div>
      ) : (
        <dl className="mt-4 grid grid-cols-2 gap-4" title={nota}>
          <div>
            <dt className="font-montserrat text-xs text-text-muted">Sin contactar</dt>
            <dd className="mt-1 font-cinzel text-3xl font-bold tabular-nums text-text-light">{sinResponder}</dd>
          </div>
          <div>
            <dt className={`font-montserrat text-xs ${fueraDePlazo > 0 ? ROJO : 'text-text-muted'}`}>Fuera de plazo</dt>
            <dd className={`mt-1 font-cinzel text-3xl font-bold tabular-nums ${fueraDePlazo > 0 ? ROJO : 'text-text-light'}`}>{fueraDePlazo}</dd>
          </div>
        </dl>
      )}
    </section>
  )
}

// ─── Carga por persona ──────────────────────────────────────────────────────

export type FilaCargaVista = {
  id: string
  nombre: string
  /** Enlace a su ficha de rendimiento (solo Dirección); sin él, texto. */
  href?: string
  casos: number
  capacidad: number | null
  tareasVencidas: number
  pct: number
  enLimite: boolean
  /** Titular, apoyo o con capacidad definida: muestra número de casos y barra. */
  llevaCasos: boolean
}

export function CargaPersonas({ titulo, filas }: { titulo: string; filas: FilaCargaVista[] }) {
  return (
    <section aria-labelledby="titulo-carga" className={`${TARJETA} min-w-0 p-5 sm:p-6`}>
      <h2 id="titulo-carga" className={TITULO_SECCION}>{titulo}</h2>
      {filas.length === 0 ? (
        <p className="mt-4 font-montserrat text-sm text-text-muted">Todavía no hay casos asignados como titular.</p>
      ) : (
        <ul className="mt-4 space-y-4">
          {filas.map((f) => {
            const avisos = [
              ...(f.enLimite ? ['En su límite'] : []),
              ...(f.tareasVencidas > 0 ? [`${f.tareasVencidas} ${f.tareasVencidas === 1 ? 'tarea vencida' : 'tareas vencidas'}`] : []),
            ]
            const casos = `${f.casos} ${f.casos === 1 ? 'caso' : 'casos'}`
            return (
              <li key={f.id}>
                <p className="flex items-baseline justify-between gap-3 font-montserrat text-sm">
                  <span className="min-w-0 break-words font-semibold text-text-light">
                    {f.href ? <Link href={f.href} className="focus-gold hover:text-gold hover:underline">{f.nombre}</Link> : f.nombre}
                  </span>
                  {f.llevaCasos && <span className={`shrink-0 tabular-nums ${f.enLimite ? ROJO : 'text-text-light/90'}`}>{casos}</span>}
                </p>
                {avisos.length > 0 && <p className={`mt-0.5 font-montserrat text-xs ${ROJO}`}>{avisos.join(', ')}</p>}
                {f.llevaCasos && <div
                  role="img"
                  aria-label={f.capacidad !== null ? `Carga de ${f.nombre}: ${f.casos} de ${f.capacidad} casos` : `Carga de ${f.nombre}: ${casos}`}
                  className="mt-1.5 h-1.5 w-full rounded-full bg-white/[0.08]"
                >
                  <div className={`h-full rounded-full ${f.enLimite ? 'bg-[var(--crm-peligro)]' : 'bg-gold'}`} style={{ width: `${f.pct}%` }} />
                </div>}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
