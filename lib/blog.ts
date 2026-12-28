// SERVER-ONLY — importa lib/supabase que usa SUPABASE_SERVICE_ROLE_KEY.

import { unstable_cache } from 'next/cache'
import { supabase } from '@/lib/supabase'

export const ARTICULOS_TAG = 'articulos'

const consultar = unstable_cache(
  async () => {
    const { count, error } = await supabase
      .from('articulos')
      .select('id', { count: 'exact', head: true })
      .eq('publicado', true)
    // Lanza para que un fallo puntual no quede guardado en la caché.
    if (error || count === null) throw new Error(`[blog] ${error?.message ?? 'sin respuesta'}`)
    return count > 0
  },
  ['hay-articulos', process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''],
  { tags: [ARTICULOS_TAG], revalidate: 300 },
)

/**
 * ¿Hay al menos un artículo publicado? Mientras no lo haya, el blog sigue en el menú pero
 * no se ofrece a los buscadores ni sale en el mapa del sitio. Si la consulta falla responde que sí, para no esconder uno que existe.
 */
export async function hayArticulos(): Promise<boolean> {
  try {
    return await consultar()
  } catch (error) {
    console.error(error)
    return true
  }
}
