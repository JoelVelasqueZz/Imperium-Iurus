import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import MisCitas, { type CitaCliente } from '@/components/citas/MisCitas'
import { getUser } from '@/lib/supabase-server'
import { supabase } from '@/lib/supabase'
import { limiteProximas, momentoGuayaquil } from '@/lib/fechas'

export const metadata: Metadata = { title: 'Mis citas', robots: { index: false } }
export const dynamic = 'force-dynamic'

export default async function MisCitasPage() {
  const user = await getUser()
  if (!user) redirect('/login')

  const { data: citas, error } = await supabase
    .from('citas')
    .select('id, tipo_consulta, fecha, hora, estado')
    .eq('cliente_id', user.id)
    .order('fecha', { ascending: false })
  if (error) console.error('[mis-citas]', error.message)

  return <MisCitas citas={error ? null : (citas as CitaCliente[])} limite={limiteProximas()} hoy={momentoGuayaquil().slice(0, 10)} />
}
