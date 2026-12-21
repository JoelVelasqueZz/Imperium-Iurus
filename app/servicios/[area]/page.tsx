import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import GoldDivider from '@/components/ui/GoldDivider'
import FinalCTA from '@/components/home/FinalCTA'
import { getAreaConServicios, type AreaConServicios } from '@/lib/catalogo'
import { SITE_URL } from '@/lib/site'

export const revalidate = 300

type Props = { params: Promise<{ area: string }> }

// Descripción propia por área: nombre + los primeros servicios (solo datos públicos).
function descripcionDeArea(area: AreaConServicios) {
  const base = `${area.nombre}.`
  const cierre = ' Asesoría y defensa jurídica en Ecuador con Imperium Iuris.'
  const nombres = area.servicios.map((s) => s.nombre.charAt(0).toLowerCase() + s.nombre.slice(1))

  // Se agregan servicios mientras quepa en ~155 caracteres
  let texto = base
  const incluidos: string[] = []
  for (const nombre of nombres) {
    const prueba = `${base} Servicios: ${[...incluidos, nombre].join(', ')} y más.${cierre}`
    if (prueba.length > 155) break
    incluidos.push(nombre)
  }
  if (incluidos.length > 0) texto = `${base} Servicios: ${incluidos.join(', ')} y más.`
  return `${texto}${cierre}`.slice(0, 160)
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { area: slug } = await params
  const area = await getAreaConServicios(slug)

  if (!area) return { title: 'Área no encontrada', robots: { index: false } }

  const descripcion = descripcionDeArea(area)
  const url = `${SITE_URL}/servicios/${area.slug}`

  return {
    // El layout agrega " | Imperium Iuris"
    title: area.nombre,
    description: descripcion,
    alternates: { canonical: url },
    openGraph: {
      title: `${area.nombre} | Imperium Iuris`,
      description: descripcion,
      url,
    },
  }
}

export default async function AreaPage({ params }: Props) {
  const { area: slug } = await params
  const area = await getAreaConServicios(slug)
  if (!area) notFound()

  return (
    <main className="pt-20">
      <section className="bg-primary px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <nav aria-label="Ruta de navegación" className="mb-10 font-inter text-sm font-light text-text-muted">
            <Link href="/servicios" className="focus-gold hover:text-gold">Servicios</Link>
            <span className="mx-2" aria-hidden="true">/</span>
            <span>{area.nombre}</span>
          </nav>

          <div className="mx-auto mb-12 max-w-3xl text-center">
            <p className="mb-3 font-cinzel text-xs font-semibold uppercase tracking-[0.35em] text-gold">
              Área {String(area.numero).padStart(2, '0')}
            </p>
            <h1 className="font-cinzel text-3xl font-bold tracking-wider text-gold md:text-4xl">{area.nombre}</h1>
            <GoldDivider />
          </div>

          {area.servicios.length === 0 ? (
            <p className="text-center font-inter text-base font-light text-text-muted">
              Los servicios de esta área estarán disponibles próximamente.
            </p>
          ) : (
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {area.servicios.map((servicio) => (
                <li
                  key={servicio.slug}
                  className="flex items-center gap-4 border border-border bg-card-bg p-6 transition-colors duration-300 hover:border-gold"
                >
                  <span
                    className="flex h-12 w-12 shrink-0 items-center justify-center border border-gold/70 bg-primary font-cinzel text-sm font-semibold text-gold"
                    aria-hidden="true"
                  >
                    {String(servicio.numero).padStart(2, '0')}
                  </span>
                  <h2 className="font-inter text-base font-normal text-text-light">{servicio.nombre}</h2>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-12 text-center">
            <Link
              href="/servicios"
              className="focus-gold font-cinzel text-sm font-semibold tracking-wide text-gold transition-colors hover:text-gold-bright"
            >
              ← Todas las áreas
            </Link>
          </div>
        </div>
      </section>
      <FinalCTA />
    </main>
  )
}
