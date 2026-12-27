import type { Metadata } from 'next'
import Link from 'next/link'
import Button from '@/components/ui/Button'
import BlogHeader from '@/components/blog/BlogHeader'
import { hayArticulos } from '@/lib/blog'
import { supabase } from '@/lib/supabase'
import { SITE_URL } from '@/lib/site'

const metadatos: Metadata = {
  title: 'Blog Jurídico',
  description: 'Artículos de derecho penal ecuatoriano — guías prácticas para actuar ante una detención, investigación fiscal o riesgo empresarial.',
  alternates: { canonical: `${SITE_URL}/blog` },
  openGraph: {
    title: 'Blog Jurídico | Imperium Iuris',
    description: 'Contenido jurídico de autoridad para decisiones urgentes en Ecuador.',
    url: `${SITE_URL}/blog`,
  },
}

// Vacío, el blog no se ofrece a los buscadores; vuelve solo al publicar el primer artículo.
export async function generateMetadata(): Promise<Metadata> {
  return (await hayArticulos()) ? metadatos : { ...metadatos, robots: { index: false, follow: true } }
}

export const dynamic = 'force-dynamic'

type Articulo = {
  id: string
  titulo: string
  slug: string
  categoria: string
  resumen: string
  tiempo_lectura: string
  created_at: string
}

async function getArticulos(categoria?: string): Promise<{ articulos: Articulo[]; categorias: string[] }> {
  const { data } = await supabase
    .from('articulos')
    .select('id, titulo, slug, categoria, resumen, tiempo_lectura, created_at')
    .eq('publicado', true)
    .order('created_at', { ascending: false })

  const articulos = (data ?? []) as Articulo[]
  const categorias = ['Todos', ...Array.from(new Set(articulos.map((a) => a.categoria))).sort()]
  const filtered = !categoria || categoria === 'Todos' ? articulos : articulos.filter((a) => a.categoria === categoria)
  return { articulos: filtered, categorias }
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil', year: 'numeric', month: 'long', day: 'numeric' })
}

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ categoria?: string }> }) {
  const query    = await searchParams
  const selected = query.categoria ?? 'Todos'
  const { articulos, categorias } = await getArticulos(selected)

  return (
    <main className="bajo-cabecera bg-primary pb-12 lg:pb-20">
      <div className="contenedor">
        <BlogHeader />

        {categorias.length > 1 && (
          <nav aria-label="Categorías" className="mb-6 flex flex-wrap gap-2">
            {categorias.map((categoria) => (
              <Link
                key={categoria}
                href={categoria === 'Todos' ? '/blog' : `/blog?categoria=${encodeURIComponent(categoria)}`}
                aria-current={selected === categoria ? 'true' : undefined}
                className={`inline-flex min-h-11 items-center rounded-md border px-4 text-base ${
                  selected === categoria ? 'border-gold font-semibold text-gold' : 'border-campo text-texto hover:border-suave'
                }`}
              >
                {categoria}
              </Link>
            ))}
          </nav>
        )}

        {articulos.length === 0 ? (
          <div className="max-w-xl border-t border-linea pt-6">
            <h2 className="titulo-fila">
              {selected === 'Todos' ? 'Todavía no hay artículos publicados.' : `No hay artículos en "${selected}".`}
            </h2>
            <p className="lectura mt-2">Mientras tanto, puede revisar nuestros servicios o escribirnos sobre su caso.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button href="/servicios" variant="secondary">Ver servicios</Button>
              <Button href="/contacto" variant="secondary">Ir a Contacto</Button>
            </div>
          </div>
        ) : (
          <ul>
            {articulos.map((art) => (
              <li key={art.slug} className="gap-10 border-t border-linea py-6 lg:grid lg:grid-cols-[14rem_1fr] lg:py-8">
                <p className="text-sm leading-relaxed text-suave lg:pt-1">
                  <span className="font-semibold text-texto">{art.categoria}</span><br />
                  {fmtDate(art.created_at)}<br />
                  {art.tiempo_lectura} de lectura
                </p>
                <article className="mt-3 lg:mt-0">
                  <h2 className="text-xl font-semibold leading-snug text-texto lg:text-2xl">
                    <Link href={`/blog/${art.slug}`} className="inline-block py-1 hover:text-gold-bright hover:underline hover:underline-offset-4">{art.titulo}</Link>
                  </h2>
                  <p className="lectura mt-1">{art.resumen}</p>
                  <Link href={`/blog/${art.slug}`} aria-label={`Leer artículo: ${art.titulo}`} className="mt-1 inline-flex min-h-11 items-center font-semibold text-gold underline underline-offset-4">
                    Leer artículo
                  </Link>
                </article>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  )
}
