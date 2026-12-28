import Link from 'next/link'
import type { ClaveFase, ResumenFase } from '@/lib/crm/tablero-vista'
import { TITULO_SECCION } from '@/components/crm/estilos'

// Piezas de presentación del tablero (/admin/crm). Reciben datos ya calculados; no consultan nada.

/** Tarjeta de superficie con borde de 1 px. El relleno lo pone cada sección (18 a 24 px). */
export const TARJETA = 'rounded-[14px] border border-[color:var(--crm-borde)] bg-[var(--crm-superficie)]'
export { TITULO_SECCION }
const ROJO = 'text-[color:var(--crm-peligro)]'
const SECUNDARIO = 'text-[color:var(--crm-texto-sec)]'

// ─── Franja de cifras ───────────────────────────────────────────────────────

export type DatoIndicador = { clave: string; nombre: string; valor: number; href?: string; alerta?: boolean; destino?: string }

/** Una sola tarjeta con una columna por cifra; cada columna es el enlace de siempre. Con menos cifras, se reparten el ancho. */
export function Indicadores({ datos }: { datos: DatoIndicador[] }) {
  return (
    <section
      aria-label="Indicadores"
      className="grid grid-cols-2 gap-px overflow-hidden rounded-[14px] border border-[color:var(--crm-borde)] bg-[var(--crm-borde)] md:auto-cols-fr md:grid-flow-col md:grid-cols-none"
    >
      {datos.map((d, i) => {
        const alerta = !!d.alerta && d.valor > 0
        const contenido = (
          <>
            <span className="flex items-center gap-2 font-montserrat text-[13px] text-[color:var(--crm-texto-2)]">
              {alerta && <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[var(--crm-peligro)]" />}
              <span className="min-w-0 break-words">{d.nombre}</span>
            </span>
            <span className={`mt-1 block font-montserrat text-[28px] font-semibold leading-tight tabular-nums ${alerta ? ROJO : 'text-[color:var(--crm-texto)]'}`}>{d.valor}</span>
            {d.destino && <span className={`mt-0.5 block font-montserrat text-xs ${SECUNDARIO}`}>{d.destino} →</span>}
          </>
        )
        // Con un número impar de cifras, la última ocupa las dos columnas del móvil.
        const ancha = datos.length % 2 === 1 && i === datos.length - 1 ? 'col-span-2 md:col-span-1' : ''
        const clase = `block min-w-0 bg-[var(--crm-superficie)] px-5 py-3 ${ancha}`
        return d.href ? (
          <Link key={d.clave} href={d.href} className={`${clase} focus-gold transition-colors hover:bg-[var(--crm-activo)] focus-visible:ring-inset focus-visible:ring-offset-0`}>{contenido}</Link>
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
        <p className={`font-montserrat text-sm ${SECUNDARIO}`}>{totalTexto}</p>
      </div>

      <div role="img" aria-label={etiquetaBarra} className="mt-4 flex h-2.5 gap-1">
        {total === 0
          ? <div className="h-full w-full rounded-full bg-[var(--crm-borde)]" />
          : fases.filter((f) => f.total > 0).map((f) => (
            <div key={f.clave} className={`h-full rounded-full ${COLOR_FASE[f.clave]}`} style={{ flexGrow: f.total, flexBasis: 0 }} />
          ))}
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {fases.map((f) => (
          <div key={f.clave} className="min-w-0">
            <p className="flex items-baseline justify-between gap-2 font-montserrat text-sm font-semibold text-[color:var(--crm-texto)]">
              <span className="flex min-w-0 items-center gap-2 break-words">
                <span aria-hidden="true" className={`inline-block h-2.5 w-2.5 rounded-sm ${COLOR_FASE[f.clave]}`} />
                {f.nombre}
              </span>
              <span className="tabular-nums">{f.total}</span>
            </p>
            <ul className="mt-2 space-y-1">
              {f.conCasos.map((e) => (
                <li key={e.estado}>
                  <Link href={`/admin/crm/solicitudes?estado=${e.estado}`} className="focus-gold flex items-baseline justify-between gap-2 py-1 font-montserrat text-xs text-[color:var(--crm-texto-2)] hover:text-gold">
                    <span className="min-w-0 break-words">{e.nombre}</span>
                    <span className="tabular-nums">{e.total}</span>
                  </Link>
                </li>
              ))}
              {f.enCero && <li className={`break-words py-1 font-montserrat text-xs ${SECUNDARIO}`}>{f.enCero}</li>}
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
  const caja = 'rounded-[10px] bg-[var(--crm-superficie-hundida)] px-4 py-3'
  return (
    <section aria-labelledby="titulo-contacto" className={`${TARJETA} min-w-0 px-5 py-4`}>
      <h2 id="titulo-contacto" className={TITULO_SECCION} title={nota}>Primer contacto</h2>
      <dl className="mt-3 grid grid-cols-2 gap-3" title={nota}>
        <div className={caja}>
          <dt className={`font-montserrat text-[13px] ${SECUNDARIO}`}>Sin contactar</dt>
          <dd className="mt-1 font-montserrat text-[28px] font-semibold leading-tight tabular-nums text-[color:var(--crm-texto)]">{sinResponder}</dd>
        </div>
        <div className={caja}>
          <dt className={`font-montserrat text-[13px] ${fueraDePlazo > 0 ? ROJO : SECUNDARIO}`}>Fuera de plazo</dt>
          <dd className={`mt-1 font-montserrat text-[28px] font-semibold leading-tight tabular-nums ${fueraDePlazo > 0 ? ROJO : 'text-[color:var(--crm-texto)]'}`}>{fueraDePlazo}</dd>
        </div>
      </dl>
      {alDia && <p className="mt-2.5 font-montserrat text-[13px] font-semibold text-[color:var(--crm-exito-texto)]">Al día: ninguna solicitud sin contactar ni fuera de plazo.</p>}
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

const MAX_PERSONAS = 5

/** Hasta 5 personas; el resto está en la página de Personal (`hrefTodo`, solo si el rol puede abrirla). */
export function CargaPersonas({ titulo, filas, hrefTodo }: { titulo: string; filas: FilaCargaVista[]; hrefTodo?: string }) {
  return (
    <section aria-labelledby="titulo-carga" className={`${TARJETA} flex min-w-0 flex-1 flex-col px-5 py-4`}>
      <h2 id="titulo-carga" className={TITULO_SECCION}>{titulo}</h2>
      {filas.length === 0 ? (
        <p className={`mt-3 font-montserrat text-sm ${SECUNDARIO}`}>Todavía no hay casos asignados como titular.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {filas.slice(0, MAX_PERSONAS).map((f) => {
            const casos = `${f.casos} ${f.casos === 1 ? 'caso' : 'casos'}`
            return (
              <li key={f.id}>
                <p className="flex items-baseline gap-2 font-montserrat text-sm">
                  <span className="min-w-0 truncate font-semibold text-[color:var(--crm-texto)]" title={f.nombre}>
                    {f.href ? <Link href={f.href} className="focus-gold hover:text-gold hover:underline">{f.nombre}</Link> : f.nombre}
                  </span>
                  {f.tareasVencidas > 0 && (
                    <span className={`shrink-0 text-xs ${ROJO}`}>• {f.tareasVencidas} {f.tareasVencidas === 1 ? 'vencida' : 'vencidas'}</span>
                  )}
                  {f.enLimite && <span className={`shrink-0 text-xs ${ROJO}`}>En su límite</span>}
                  {f.llevaCasos && <span className={`ml-auto shrink-0 text-[13px] tabular-nums ${f.enLimite ? ROJO : 'text-[color:var(--crm-texto-2)]'}`}>{casos}</span>}
                </p>
                {f.llevaCasos && <div
                  role="img"
                  aria-label={f.capacidad !== null ? `Carga de ${f.nombre}: ${f.casos} de ${f.capacidad} casos` : `Carga de ${f.nombre}: ${casos}`}
                  className="mt-1.5 h-1 w-full rounded-full bg-[var(--crm-borde)]"
                >
                  <div className={`h-full rounded-full ${f.enLimite ? 'bg-[var(--crm-peligro)]' : 'bg-gold'}`} style={{ width: `${f.pct}%` }} />
                </div>}
              </li>
            )
          })}
        </ul>
      )}
      {hrefTodo && (
        <p className="mt-auto border-t border-[color:var(--crm-borde)] pt-3">
          <Link href={hrefTodo} className="focus-gold font-montserrat text-[13px] font-semibold text-gold hover:underline">Ver todo el personal →</Link>
        </p>
      )}
    </section>
  )
}
