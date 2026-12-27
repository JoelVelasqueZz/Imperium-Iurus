import SectionHeader from '@/components/ui/SectionHeader'
import TarjetaArea from '@/components/servicios/TarjetaArea'
import type { AreaConServicios } from '@/lib/catalogo'

/** Las áreas del catálogo en bloques numerados, dos por fila. */
export default function CatalogoServicios({ areas }: { areas: AreaConServicios[] }) {
  return (
    <section className="bajo-cabecera bg-primary pb-12 lg:pb-20">
      <div className="contenedor">
        <SectionHeader
          as="h1"
          eyebrow="Catálogo de servicios"
          title="Áreas de práctica y servicios"
          subtitle="Seleccione un área para ver todos sus servicios."
          centrado
        />
        {areas.length === 0 ? (
          <p className="lectura mx-auto text-center">El catálogo de servicios estará disponible próximamente.</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
            {areas.map((area) => <TarjetaArea key={area.slug} area={area} />)}
          </div>
        )}
      </div>
    </section>
  )
}
