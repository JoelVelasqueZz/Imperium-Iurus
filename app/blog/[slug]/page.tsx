import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Button from '@/components/ui/Button'
import { BotonesUrgencia } from '@/components/shared/ContactoUrgente'
import { supabase } from '@/lib/supabase'
import { sanitizeBlogHtml } from '@/lib/sanitize'
import { SITE_URL } from '@/lib/site'

export const dynamic = 'force-dynamic'

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> }
): Promise<Metadata> {
  const { slug } = await params
  const { data } = await supabase
    .from('articulos')
    .select('titulo, resumen, categoria, slug')
    .eq('slug', slug)
    .eq('publicado', true)
    .single()

  if (!data) return { title: 'Artículo no encontrado' }

  return {
    title: data.titulo,
    description: data.resumen ?? `${data.categoria} — Imperium Iuris`,
    alternates: { canonical: `${SITE_URL}/blog/${data.slug}` },
    openGraph: {
      title: data.titulo,
      description: data.resumen ?? undefined,
      url: `${SITE_URL}/blog/${data.slug}`,
      type: 'article',
    },
  }
}

type Articulo = {
  id: string
  titulo: string
  slug: string
  categoria: string
  resumen: string
  contenido: string
  tiempo_lectura: string
  created_at: string
}

async function getArticulo(slug: string): Promise<Articulo | null> {
  const { data } = await supabase
    .from('articulos')
    .select('*')
    .eq('slug', slug)
    .eq('publicado', true)
    .single()
  return data as Articulo | null
}

async function getRelated(slug: string, categoria: string): Promise<Articulo[]> {
  const { data } = await supabase
    .from('articulos')
    .select('id, titulo, slug, categoria')
    .eq('publicado', true)
    .neq('slug', slug)
    .eq('categoria', categoria)
    .limit(2)
  return (data ?? []) as Articulo[]
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil', year: 'numeric', month: 'long', day: 'numeric' })
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const art = await getArticulo(slug)
  if (!art) notFound()

  const related = await getRelated(slug, art.categoria)

  return (
    <main className="bajo-cabecera bg-primary pb-12 lg:pb-20">
      <div className="contenedor grid gap-12 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-16">
        <article className="min-w-0 max-w-[65ch] break-words">
          <nav aria-label="Ruta" className="mb-4 text-base text-suave">
            <Link href="/blog" className="inline-flex min-h-11 items-center text-acento underline underline-offset-4">Blog</Link>
            <span className="mx-2" aria-hidden="true">/</span>
            <span>{art.categoria}</span>
          </nav>
          <h1 className="titulo-pagina">{art.titulo}</h1>
          <p className="mt-4 text-sm text-suave">{fmtDate(art.created_at)}, {art.tiempo_lectura} de lectura</p>
          <div className="prose mt-8 !text-lg" dangerouslySetInnerHTML={{ __html: sanitizeBlogHtml(art.contenido) }} />
        </article>

        <aside className="self-start border-l-2 border-gold pl-5 lg:sticky lg:top-28">
          <h2 className="titulo-fila">¿Tiene una situación similar?</h2>
          <p className="mt-2 text-base leading-relaxed text-suave">Converse con un abogado y reciba una evaluación estratégica y confidencial.</p>
          <Button href="/contacto" className="mt-4 w-full">Consulte con nosotros</Button>
          <BotonesUrgencia compacto className="mt-3 [&>a]:!flex-1 [&>a]:!px-3" />
        </aside>

        {related.length > 0 && (
          <section className="border-t border-linea pt-8 lg:col-span-2">
            <h2 className="titulo-seccion">Artículos relacionados</h2>
            <ul className="mt-4 grid gap-x-12 md:grid-cols-2">
              {related.map((item) => (
                <li key={item.slug} className="border-b border-linea py-3">
                  <span className="text-sm text-suave">{item.categoria}</span>
                  <Link href={`/blog/${item.slug}`} className="flex min-h-11 items-center text-lg font-semibold leading-snug text-texto hover:text-gold-bright hover:underline hover:underline-offset-4">{item.titulo}</Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  )
}
