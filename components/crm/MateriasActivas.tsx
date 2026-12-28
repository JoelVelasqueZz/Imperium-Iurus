import Link from 'next/link'
import { materiasTexto, type MateriaVista, type ResumenMaterias } from '@/lib/crm/tablero-vista'
import { TARJETA_EJECUTIVA, TITULO_TARJETA_EJECUTIVA } from '@/components/crm/estilos'

// Vista ejecutiva del tablero: «Casos activos por materia». Solo presentación (Server Component): recibe los
// datos ya calculados y filtrados por visibilidad en el servidor.

const casosTextoActivos = (n: number) => `${n} ${n === 1 ? 'caso' : 'casos'}`

function frasePrincipales(n: number, total: number) {
  return n === 1
    ? `La materia principal suma ${casosTextoActivos(total)}.`
    : `Las ${n} materias principales suman ${casosTextoActivos(total)}.`
}

function Chevron() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="h-4 w-4 shrink-0 text-suave transition-transform group-open:rotate-180">
      <path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Nombre completo, cantidad y porcentaje a la derecha, y la barra de 6 px debajo. */
function Cabecera({ m, color }: { m: MateriaVista; color: string }) {
  return (
    <>
      <span className="flex items-baseline justify-between gap-4">
        <span className="min-w-0 break-words font-inter text-base text-texto">{m.nombre}</span>
        <span className="flex shrink-0 items-baseline gap-2.5 font-inter tabular-nums">
          <span className="text-base font-semibold text-texto">
            {m.total}<span className="sr-only"> {m.total === 1 ? 'caso activo' : 'casos activos'}</span>
          </span>
          <span className="w-10 text-right text-sm text-suave">{m.pct} %</span>
        </span>
      </span>
      <span aria-hidden="true" className="mt-1.5 block h-1.5 w-full rounded-full bg-linea">
        <span className={`block h-full rounded-full ${color}`} style={{ width: `${m.barra}%` }} />
      </span>
    </>
  )
}

export function CasosPorMateria({ r }: { r: ResumenMaterias }) {
  // Con una sola materia no hay nada que comparar: una línea, sin barras.
  const unica = r.numMaterias === 1 ? (r.principales[0] ?? r.otras[0]) : undefined
  return (
    <section aria-labelledby="titulo-materias" className={`${TARJETA_EJECUTIVA} flex flex-col`}>
      <h2 id="titulo-materias" className={TITULO_TARJETA_EJECUTIVA}>Casos activos por materia</h2>
      {r.total === 0 ? (
        <p className="mt-4 font-inter text-base text-suave">Sin casos activos</p>
      ) : unica ? (
        <p className="mt-4 font-inter text-base text-texto">
          {r.total} {r.total === 1 ? 'caso activo' : 'casos activos'} en {unica.nombre}
        </p>
      ) : (
        <>
          <p className="mt-3 flex items-baseline gap-2.5">
            <span className="font-inter text-[40px] font-semibold leading-none tabular-nums text-texto">{r.total}</span>
            <span className="font-inter text-base text-suave">casos en {materiasTexto(r.numMaterias)}</span>
          </p>
          {r.principales.length > 0 && (
            <p className="mt-1.5 font-inter text-sm text-suave">{frasePrincipales(r.principales.length, r.totalPrincipales)}</p>
          )}

          <ul className="mt-5 space-y-3.5">
            {r.principales.map((m) => (
              <li key={m.clave}><Cabecera m={m} color="bg-acento" /></li>
            ))}
            {/* Las materias fuera de las principales se abren para ver los códigos de sus casos. */}
            {r.otras.map((m) => (
              <li key={m.clave}>
                <details className="group">
                  <summary className="focus-gold -mx-2 cursor-pointer list-none rounded-lg px-2 py-1 transition-colors hover:bg-texto/10 [&::-webkit-details-marker]:hidden">
                    <span className="flex items-start gap-2">
                      <span className="min-w-0 flex-1"><Cabecera m={m} color="bg-campo" /></span>
                      <span className="mt-0.5"><Chevron /></span>
                    </span>
                  </summary>
                  <ul className="flex flex-wrap gap-2 pb-1 pt-2">
                    {m.casos.map((c) => (
                      <li key={c.id}>
                        <Link
                          href={`/admin/crm/solicitudes/${c.id}`}
                          className="focus-gold inline-flex items-center gap-1.5 rounded-md bg-linea px-2 py-1 font-inter text-sm transition-colors hover:bg-texto/10"
                        >
                          <span className="font-semibold text-acento">{c.codigo}</span>
                          <span className="text-suave">{c.estado_etiqueta}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
