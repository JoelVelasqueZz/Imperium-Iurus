import { Suspense } from 'react'
import { supabase } from '@/lib/supabase'
import Cabecera, { Pantalla } from '@/components/admin/ui/Cabecera'
import { ErrorCarga } from '@/components/admin/ui/EstadoVacio'
import ConsultasAdmin, { type Consulta } from './ConsultasAdmin'

export const dynamic = 'force-dynamic'

async function getConsultas(): Promise<Consulta[] | null> {
  const { data, error } = await supabase
    .from('consultas')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) { console.error('[admin/contacto]', error); return null }
  return (data ?? []) as Consulta[]
}

export default async function AdminContactoPage() {
  const consultas = await getConsultas()
  return (
    <Pantalla>
      <Cabecera titulo="Consultas Recibidas" />
      {consultas ? <Suspense><ConsultasAdmin consultas={consultas} /></Suspense> : <ErrorCarga que="las consultas" />}
    </Pantalla>
  )
}
