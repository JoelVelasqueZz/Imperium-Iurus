import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import Button from '@/components/ui/Button'
import { BotonesUrgencia } from '@/components/shared/ContactoUrgente'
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
    <main>
      <section className="bajo-cabecera bg-primary pb-12 lg:pb-20">
        <div className="contenedor">
          <nav aria-label="Ruta de navegación" className="-mt-3 mb-3 text-base text-suave lg:mb-6">
            <Link href="/servicios" className="inline-flex min-h-11 items-center text-gold underline decoration-1 underline-offset-4 hover:decoration-2">Servicios</Link>
            <span className="mx-2" aria-hidden="true">/</span>
            <span aria-current="page">{area.nombre}</span>
          </nav>

          <div className="mx-auto mb-8 max-w-4xl text-center lg:mb-12">
            <p className="antetitulo mb-2 animate-entrar">Área {String(area.numero).padStart(2, '0')}</p>
            <h1 style={{ animationDelay: '120ms' }} className="titulo-pagina animate-entrar !text-gold">{area.nombre}</h1>
            <div className="raya mt-4 w-16" />
          </div>

          {area.servicios.length === 0 ? (
            <p className="entrada mx-auto text-center">Los servicios de esta área estarán disponibles próximamente.</p>
          ) : (
            <ul className="grid gap-2.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 lg:gap-5">
              {area.servicios.map((servicio) => (
                <li key={servicio.slug} data-aparece="" className="flex items-center gap-4 rounded-[10px] border border-linea bg-panel transition-colors hover:border-gold p-3 lg:p-5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-gold/70 bg-primary font-trajan text-base font-bold text-gold" aria-hidden="true">
                    {String(servicio.numero).padStart(2, '0')}
                  </span>
                  <h2 className="font-inter text-base font-medium leading-snug text-texto lg:text-lg">{servicio.nombre}</h2>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row lg:mt-12">
            <BotonesUrgencia className="w-full sm:w-auto" />
            <Button href="/agenda" variant="tertiary" className="sm:ml-3">Agendar una cita</Button>
          </div>
          <p className="mt-3 text-center">
            <Button href="/servicios" variant="tertiary"><ArrowLeft size={18} aria-hidden="true" /> Todas las áreas</Button>
          </p>
        </div>
      </section>
      <FinalCTA />
    </main>
  )
}
