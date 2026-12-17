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
    <svg viewBox="0 0 20 20" aria-hidden="true" className="h-4 w-4 shrink-0 text-[color:var(--crm-texto-sec)] transition-transform group-open:rotate-180">
      <path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Nombre completo, cantidad y porcentaje a la derecha, y la barra de 6 px debajo. */
function Cabecera({ m, color }: { m: MateriaVista; color: string }) {
  return (
    <>
      <span className="flex items-baseline justify-between gap-4">
        <span className="min-w-0 break-words font-montserrat text-sm text-[color:var(--crm-texto)]">{m.nombre}</span>
        <span className="flex shrink-0 items-baseline gap-2.5 font-montserrat tabular-nums">
          <span className="text-sm font-semibold text-[color:var(--crm-texto)]">
            {m.total}<span className="sr-only"> {m.total === 1 ? 'caso activo' : 'casos activos'}</span>
          </span>
          <span className="w-10 text-right text-xs text-[color:var(--crm-texto-sec)]">{m.pct} %</span>
        </span>
      </span>
      <span aria-hidden="true" className="mt-1.5 block h-1.5 w-full rounded-full bg-[var(--crm-borde)]">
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
        <p className="mt-4 font-montserrat text-sm text-[color:var(--crm-texto-sec)]">Sin casos activos</p>
      ) : unica ? (
        <p className="mt-4 font-montserrat text-sm text-[color:var(--crm-texto)]">
          {r.total} {r.total === 1 ? 'caso activo' : 'casos activos'} en {unica.nombre}
        </p>
      ) : (
        <>
          <p className="mt-3 flex items-baseline gap-2.5">
            <span className="font-montserrat text-[40px] font-semibold leading-none tabular-nums text-[color:var(--crm-texto)]">{r.total}</span>
            <span className="font-montserrat text-sm text-[color:var(--crm-texto-sec)]">casos en {materiasTexto(r.numMaterias)}</span>
          </p>
          {r.principales.length > 0 && (
            <p className="mt-1.5 font-montserrat text-[13px] text-[color:var(--crm-texto-sec)]">{frasePrincipales(r.principales.length, r.totalPrincipales)}</p>
          )}

          <ul className="mt-5 space-y-3.5">
            {r.principales.map((m) => (
              <li key={m.clave}><Cabecera m={m} color="bg-gold" /></li>
            ))}
            {/* Las materias fuera de las principales se abren para ver los códigos de sus casos. */}
            {r.otras.map((m) => (
              <li key={m.clave}>
                <details className="group">
                  <summary className="focus-gold -mx-2 cursor-pointer list-none rounded-lg px-2 py-1 transition-colors hover:bg-[var(--crm-activo)] [&::-webkit-details-marker]:hidden">
                    <span className="flex items-start gap-2">
                      <span className="min-w-0 flex-1"><Cabecera m={m} color="bg-[var(--crm-gris-azul)]" /></span>
                      <span className="mt-0.5"><Chevron /></span>
                    </span>
                  </summary>
                  <ul className="flex flex-wrap gap-2 pb-1 pt-2">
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
        </>
      )}
    </section>
  )
}
