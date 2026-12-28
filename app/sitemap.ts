import { MetadataRoute } from 'next'
import { supabase } from '@/lib/supabase'
import { hayArticulos } from '@/lib/blog'
import { getCatalogo } from '@/lib/catalogo'
import { SITE_URL as BASE } from '@/lib/site'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Artículos publicados del blog
  const { data: articulos } = await supabase
    .from('articulos')
    .select('slug, updated_at')
    .eq('publicado', true)
    .order('updated_at', { ascending: false })

  const blogUrls: MetadataRoute.Sitemap = (articulos ?? []).map((art) => ({
    url:          `${BASE}/blog/${art.slug}`,
    lastModified: new Date(art.updated_at),
    changeFrequency: 'weekly',
    priority: 0.7,
  }))

  // Sin artículos, /blog tampoco se anuncia. Usa la misma caché que se refresca al publicar.
  const blog: MetadataRoute.Sitemap = !(await hayArticulos()) ? [] : [
    { url: `${BASE}/blog`,          lastModified: new Date(), changeFrequency: 'weekly',  priority: 0.8 },
  ]

  // Áreas activas del catálogo (si la consulta falla, getCatalogo devuelve [])
  const areas = await getCatalogo()
  const areaUrls: MetadataRoute.Sitemap = areas.map((area) => ({
    url:          `${BASE}/servicios/${area.slug}`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.8,
  }))

  return [
    { url: BASE,                    lastModified: new Date(), changeFrequency: 'weekly',  priority: 1.0 },
    { url: `${BASE}/nosotros`,      lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
    { url: `${BASE}/servicios`,     lastModified: new Date(), changeFrequency: 'monthly', priority: 0.9 },
    { url: `${BASE}/agenda`,        lastModified: new Date(), changeFrequency: 'weekly',  priority: 0.9 },
    { url: `${BASE}/contacto`,      lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
    ...blog,
    ...areaUrls,
    ...blogUrls,
  ]
}
