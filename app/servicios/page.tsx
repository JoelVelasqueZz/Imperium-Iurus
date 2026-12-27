import type { Metadata } from 'next'
import ServicesBlock from '@/components/home/ServicesBlock'
import CatalogoServicios from '@/components/servicios/CatalogoServicios'
import { getCatalogo } from '@/lib/catalogo'
import { SITE_URL } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Servicios',
  description: 'Asesoría y defensa jurídica en Ecuador para personas y empresas. Conozca nuestras áreas de práctica y servicios.',
  alternates: { canonical: `${SITE_URL}/servicios` },
  openGraph: {
    title: 'Servicios | Imperium Iuris',
    description: 'Asesoría y defensa jurídica en Ecuador para personas y empresas. Conozca nuestras áreas de práctica y servicios.',
    url: `${SITE_URL}/servicios`,
  },
}
import FinalCTA from '@/components/home/FinalCTA'

export const revalidate = 300

export default async function ServiciosPage() {
  const areas = await getCatalogo()

  return (
    <main className="pt-20">
      <CatalogoServicios areas={areas} />
      <ServicesBlock bottomButton />
      <FinalCTA />
    </main>
  )
}
