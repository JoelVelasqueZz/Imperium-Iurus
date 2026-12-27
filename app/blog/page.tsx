import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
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

        <nav aria-label="Categorías" className="mb-8 flex flex-wrap justify-center gap-2.5 lg:mb-10">
          {categorias.map((categoria) => (
            <Link
              key={categoria}
              href={categoria === 'Todos' ? '/blog' : `/blog?categoria=${encodeURIComponent(categoria)}`}
              aria-current={selected === categoria ? 'true' : undefined}
              className={`inline-flex min-h-11 items-center rounded-md border px-4 text-base ${
                selected === categoria ? 'border-gold bg-gold font-semibold text-primary' : 'border-campo text-texto hover:border-gold hover:text-gold'
              }`}
            >
              {categoria}
            </Link>
          ))}
        </nav>

        {articulos.length === 0 ? (
          <p className="py-14 text-center text-lg text-texto lg:py-20">No hay artículos publicados{selected !== 'Todos' ? ` en "${selected}"` : ''} aún.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {articulos.map((art) => (
              <article key={art.slug} data-aparece="" className="alza flex flex-col rounded-[10px] border border-linea bg-panel p-5 hover:border-gold lg:p-7">
                <p className="text-sm font-medium text-gold">{art.categoria} · {fmtDate(art.created_at)} · {art.tiempo_lectura}</p>
                <h2 className="titulo-fila mt-2">
                  <Link href={`/blog/${art.slug}`} className="inline-block py-1 hover:text-gold-bright hover:underline hover:underline-offset-4">{art.titulo}</Link>
                </h2>
                <p className="mt-2 flex-1 text-base leading-relaxed text-suave">{art.resumen}</p>
                <Link href={`/blog/${art.slug}`} aria-label={`Leer artículo: ${art.titulo}`} className="group mt-3 inline-flex min-h-11 items-center gap-2 self-start font-semibold text-gold hover:text-gold-bright hover:underline hover:underline-offset-4">
                  Leer artículo <ArrowRight size={18} className="transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
