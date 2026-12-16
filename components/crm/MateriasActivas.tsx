import Link from 'next/link'
import { casosTexto, materiasTexto, type MateriaVista, type ResumenMaterias } from '@/lib/crm/tablero-vista'
import { TARJETA_EJECUTIVA, TITULO_TARJETA_EJECUTIVA } from '@/components/crm/estilos'

// Vista ejecutiva del tablero: «Casos activos por materia» y «Otras materias». Solo presentación (Server
// Components): reciben los datos ya calculados y filtrados por visibilidad en el servidor.


const textoPrincipales = (n: number, total: number) => `${n === 1 ? 'Principal' : `${n} principales`}: ${total}`

export function CasosPorMateria({ r }: { r: ResumenMaterias }) {
  // Con una sola materia no hay nada que comparar: una línea, sin barras.
  const unica = r.numMaterias === 1 ? (r.principales[0] ?? r.otras[0]) : undefined
  return (
    <section aria-labelledby="titulo-materias" className={TARJETA_EJECUTIVA}>
      <h2 id="titulo-materias" className={TITULO_TARJETA_EJECUTIVA}>Casos activos por materia</h2>
      {r.total === 0 ? (
        <p className="mt-4 font-montserrat text-sm text-[color:var(--crm-texto-sec)]">Sin casos activos</p>
      ) : unica ? (
        <p className="mt-4 font-montserrat text-sm text-[color:var(--crm-texto)]">
          {r.total} {r.total === 1 ? 'caso activo' : 'casos activos'} en {unica.nombre}
        </p>
      ) : (
        <>
          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
            <p className="flex shrink-0 flex-col gap-1 min-[480px]:flex-row min-[480px]:items-baseline min-[480px]:gap-2.5">
              <span className="font-cinzel text-5xl font-bold leading-none tabular-nums text-[color:var(--crm-texto)]">{r.total}</span>
              <span className="font-montserrat text-sm text-[color:var(--crm-texto-sec)]">en {materiasTexto(r.numMaterias)}</span>
            </p>
            <div className="min-w-0 flex-1">
              <div
                role="img"
                aria-label={`${textoPrincipales(r.principales.length, r.totalPrincipales)}${r.totalOtras > 0 ? `, resto: ${r.totalOtras}` : ''}`}
                className="flex h-2 gap-[2px]"
              >
                {r.totalPrincipales > 0 && <div className="h-full rounded-full bg-gold" style={{ flexGrow: r.totalPrincipales, flexBasis: 0 }} />}
                {r.totalOtras > 0 && <div className="h-full rounded-full bg-[var(--crm-gris-azul)]" style={{ flexGrow: r.totalOtras, flexBasis: 0 }} />}
              </div>
              <div aria-hidden="true" className="mt-2 flex justify-between gap-4 font-montserrat text-xs text-[color:var(--crm-texto-sec)]">
                {r.principales.length > 0 && <span>{textoPrincipales(r.principales.length, r.totalPrincipales)}</span>}
                {r.totalOtras > 0 && <span className="ml-auto">Resto: {r.totalOtras}</span>}
              </div>
            </div>
          </div>

          {r.principales.length > 0 && (
            <div
              role="list"
              aria-label="Materias con más casos activos"
              tabIndex={0}
              className="focus-gold -mx-1 mt-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 [scrollbar-color:var(--crm-borde-fuerte)_transparent] [scrollbar-width:thin] xl:grid xl:grid-cols-5 xl:overflow-visible xl:pb-0"
            >
              {r.principales.map((m, i) => (
                <div
                  key={m.clave}
                  role="listitem"
                  className="flex w-[75%] min-w-0 shrink-0 snap-start flex-col rounded-[12px] bg-[var(--crm-superficie-hundida)] p-4 sm:w-[220px] xl:w-auto"
                >
                  <div className="flex min-w-0 items-start gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-gold font-montserrat text-xs text-gold">
                      {i + 1}
                    </span>
                    <p title={m.nombre} className="line-clamp-2 min-w-0 break-words font-montserrat text-sm font-semibold text-[color:var(--crm-texto)]">{m.nombre}</p>
                  </div>
                  <p className="mt-auto flex items-baseline justify-between gap-2 pt-4">
                    <span className="font-cinzel text-3xl font-bold leading-none tabular-nums text-[color:var(--crm-texto)]">{m.total}</span>
                    <span className="font-montserrat text-xs tabular-nums text-[color:var(--crm-texto-sec)]">{m.pct} %</span>
                  </p>
                  <div aria-hidden="true" className="mt-3 h-1.5 w-full rounded-full bg-[var(--crm-borde)]">
                    <div className="h-full rounded-full bg-gold" style={{ width: `${m.barra}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  )
}

function Chevron() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="h-4 w-4 shrink-0 text-[color:var(--crm-texto-sec)] transition-transform group-open:rotate-180">
      <path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function OtrasMaterias({ materias, total, className = '' }: { materias: MateriaVista[]; total: number; className?: string }) {
  return (
    <section aria-labelledby="titulo-otras" className={`${TARJETA_EJECUTIVA} ${className}`}>
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="titulo-otras" className={TITULO_TARJETA_EJECUTIVA}>Otras materias</h2>
        <p className="shrink-0 font-montserrat text-sm tabular-nums text-[color:var(--crm-texto-sec)]">{casosTexto(total)}</p>
      </div>
      <ul className="mt-4 space-y-1">
        {materias.map((m) => (
          <li key={m.clave}>
            <details className="group">
              <summary className="focus-gold grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-[var(--crm-activo)] min-[480px]:grid-cols-[minmax(0,1fr)_120px_auto_auto] [&::-webkit-details-marker]:hidden">
                <span title={m.nombre} className="truncate font-montserrat text-sm text-[color:var(--crm-texto-2)]">{m.nombre}</span>
                <span aria-hidden="true" className="hidden h-1.5 w-[120px] rounded-full bg-[var(--crm-borde)] min-[480px]:block">
                  <span className="block h-full rounded-full bg-[var(--crm-gris-azul)]" style={{ width: `${m.barra}%` }} />
                </span>
                <span className="font-montserrat text-sm tabular-nums text-[color:var(--crm-texto)]">
                  {m.total}<span className="sr-only"> {m.total === 1 ? 'caso activo' : 'casos activos'}</span>
                </span>
                <Chevron />
              </summary>
              <ul className="flex flex-wrap gap-2 px-3 pb-3 pt-1">
                {m.casos.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/admin/crm/solicitudes/${c.id}`}
                      className="focus-gold inline-flex items-center gap-1.5 rounded-md bg-[var(--crm-borde)] px-2 py-1 font-montserrat text-xs transition-colors hover:bg-[var(--crm-activo)]"
                    >
                      <span className="font-semibold text-gold">{c.codigo}</span>
                      <span className="text-[color:var(--crm-texto-sec)]">{c.estado_etiqueta}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ul>
    </section>
  )
}
