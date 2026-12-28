// IMPERIUM IURIS — Panel de administración de citas
// Módulo: M3 — Supabase
import { supabase } from '@/lib/supabase'
import { casosConConflicto } from '@/lib/crm/citas'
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
  const citas = (data ?? []) as (Cita & { solicitud_id?: string | null })[]
  const casos = citas
    .filter((c) => c.estado === 'pendiente' || c.estado === 'confirmada')
    .flatMap((c) => c.solicitud_id ?? [])
  // Solo para avisar en pantalla: si falla, la ruta lo vuelve a comprobar al confirmar.
  const conConflicto = await casosConConflicto([...new Set(casos)]).catch(() => new Set<string>())
  return citas.map((c) => ({ ...c, con_conflicto: !!c.solicitud_id && conConflicto.has(c.solicitud_id) }))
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
