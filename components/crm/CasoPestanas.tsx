import Link from 'next/link'

export type Pestana = { clave: string; etiqueta: string; contador?: number }

/** Pestañas del caso: subrayado dorado en la activa y línea divisoria debajo. */
export default function CasoPestanas({ id, pestanas, activa }: { id: string; pestanas: Pestana[]; activa: string }) {
  if (pestanas.length === 0) return null
  return (
    <nav aria-label="Secciones de la solicitud" className="flex flex-wrap gap-x-7 border-b border-linea">
      {pestanas.map((p) => {
        const actual = p.clave === activa
        return (
          <Link
            key={p.clave}
            href={`/admin/crm/solicitudes/${id}?tab=${p.clave}`}
            aria-current={actual ? 'page' : undefined}
            className={`focus-gold -mb-px flex items-center gap-2 border-b-2 px-0.5 py-3 font-inter text-base transition-colors ${
              actual
                ? 'border-acento font-semibold text-texto'
                : 'border-transparent text-suave hover:text-texto'
            }`}
          >
            {p.etiqueta}
            {p.contador !== undefined && (
              <span className="rounded-full bg-texto/10 px-2 py-px font-inter text-sm font-semibold text-suave">
                {p.contador}
              </span>
            )}
          </Link>
        )
      })}
    </nav>
  )
}
