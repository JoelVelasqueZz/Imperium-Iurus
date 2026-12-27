// IMPERIUM IURIS — Panel de administración de citas
// Módulo: M3 — Supabase
import { supabase } from '@/lib/supabase'
import { limiteProximas, momentoGuayaquil } from '@/lib/fechas'
import Cabecera, { Pantalla } from '@/components/admin/ui/Cabecera'
import { ErrorCarga } from '@/components/admin/ui/EstadoVacio'
import CitasAdmin, { type Cita } from './CitasAdmin'

export const dynamic = 'force-dynamic'

async function getCitas(): Promise<Cita[] | null> {
  const { data, error } = await supabase
    .from('citas')
    .select('*')
    .order('fecha', { ascending: false })
    .order('hora', { ascending: false })

  if (error) {
    console.error('[admin/agenda] Supabase error:', error)
    return null
  }
  return (data ?? []) as Cita[]
}

export default async function AdminAgendaPage() {
  const citas = await getCitas()

  return (
    <Pantalla>
      <Cabecera titulo="Agenda de Citas" />
      {citas
        ? <CitasAdmin citas={citas} limite={limiteProximas()} hoy={momentoGuayaquil().slice(0, 10)} />
        : <ErrorCarga que="las citas" />}
    </Pantalla>
  )
}
