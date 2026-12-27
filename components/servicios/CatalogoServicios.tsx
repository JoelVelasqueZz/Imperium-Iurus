import Link from 'next/link'
import { ChevronDown } from 'lucide-react'
import SectionHeader from '@/components/ui/SectionHeader'
import type { AreaConServicios } from '@/lib/catalogo'

function Area({ area }: { area: AreaConServicios }) {
  const total = area.servicios.length
  return (
    // <details>: cerrada en pantalla, pero con todos sus servicios en el HTML para Google.
    <details className="border-b border-linea">
      <summary className="flex min-h-16 items-center gap-4 py-3">
        <h2 className="flex-1">
          <span className="block font-inter text-lg font-semibold leading-snug text-texto">{area.nombre}</span>
          <span className="block font-inter text-sm text-suave">{total === 1 ? '1 servicio' : `${total} servicios`}</span>
        </h2>
        <ChevronDown size={22} className="flecha shrink-0 text-gold" aria-hidden="true" />
      </summary>
      <div className="contenido-plegable pb-5">
        <ul className="space-y-2 text-base text-suave">
          {area.servicios.map((servicio) => <li key={servicio.slug}>{servicio.nombre}</li>)}
        </ul>
        <Link
          href={`/servicios/${area.slug}`}
          aria-label={`Ver el área: ${area.nombre}`}
          className="mt-2 inline-flex min-h-11 items-center text-base font-semibold text-gold underline decoration-1 underline-offset-4 hover:decoration-2"
        >
          Ver área
        </Link>
      </div>
    </details>
  )
}

/** Índice de áreas por materia. Dos columnas independientes: abrir una no mueve la otra. */
export default function CatalogoServicios({ areas }: { areas: AreaConServicios[] }) {
  const mitad = Math.ceil(areas.length / 2)
  return (
    <section className="bajo-cabecera bg-primary pb-12 lg:pb-20">
      <div className="contenedor">
        <SectionHeader
          as="h1"
          eyebrow="Catálogo de servicios"
          title="Áreas de práctica y servicios"
          subtitle="Seleccione un área para ver todos sus servicios."
          className="mb-6 lg:mb-10"
        />
        {areas.length === 0 ? (
          <p className="lectura">El catálogo de servicios estará disponible próximamente.</p>
        ) : (
          <div className="border-t border-linea lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-14">
            {[areas.slice(0, mitad), areas.slice(mitad)].map((columna, i) => (
              <div key={i}>{columna.map((area) => <Area key={area.slug} area={area} />)}</div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
