import { Plus } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import Cabecera, { Pantalla } from '@/components/admin/ui/Cabecera'
import { ErrorCarga } from '@/components/admin/ui/EstadoVacio'
import Button from '@/components/ui/Button'
import ArticulosAdmin, { type Articulo } from './ArticulosAdmin'

export const dynamic = 'force-dynamic'

async function getArticulos(): Promise<Articulo[] | null> {
  const { data, error } = await supabase
    .from('articulos')
    .select('id, titulo, slug, categoria, resumen, tiempo_lectura, publicado, created_at')
    .order('created_at', { ascending: false })
  if (error) { console.error('[admin/blog]', error); return null }
  return (data ?? []) as Articulo[]
}

export default async function AdminBlogPage() {
  const articulos = await getArticulos()

  return (
    <Pantalla>
      <Cabecera
        titulo="Blog"
        acciones={!!articulos?.length && <Button href="/admin/blog/nuevo" compacto className="w-full sm:w-auto"><Plus size={18} aria-hidden="true" /> Nuevo artículo</Button>}
      />
      {articulos ? <ArticulosAdmin articulos={articulos} /> : <ErrorCarga que="los artículos" />}
    </Pantalla>
  )
}
