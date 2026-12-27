import { supabase } from '@/lib/supabase'
import Cabecera, { Pantalla } from '@/components/admin/ui/Cabecera'
import { ErrorCarga } from '@/components/admin/ui/EstadoVacio'
import TestimoniosAdmin, { type Testimonio } from './TestimoniosAdmin'

export const dynamic = 'force-dynamic'

async function getTestimonios(): Promise<Testimonio[] | null> {
  const { data, error } = await supabase
    .from('testimonios')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) { console.error('[admin/testimonios]', error); return null }
  return (data ?? []) as Testimonio[]
}

export default async function AdminTestimoniosPage() {
  const testimonios = await getTestimonios()

  return (
    <Pantalla>
      <Cabecera titulo="Testimonios" />
      {testimonios ? <TestimoniosAdmin testimonios={testimonios} /> : <ErrorCarga que="los testimonios" />}
    </Pantalla>
  )
}
