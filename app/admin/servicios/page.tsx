import { supabase } from '@/lib/supabase'
import Cabecera, { Pantalla } from '@/components/admin/ui/Cabecera'
import { ErrorCarga } from '@/components/admin/ui/EstadoVacio'
import ServiciosAdmin from './ServiciosAdmin'
import type { AreaAdmin, ServicioAdmin } from './tipos'

export const dynamic = 'force-dynamic'

async function getCatalogoAdmin(): Promise<{ areas: AreaAdmin[]; fallo: boolean }> {
  const [areasRes, serviciosRes] = await Promise.all([
    supabase
      .from('areas_practica')
      .select('id, slug, numero, nombre, orden, activo')
      .order('orden', { ascending: true })
      .order('numero', { ascending: true }),
    supabase
      .from('servicios')
      .select('id, area_id, slug, numero, nombre, objeto_actuacion, servicio_ofrecido, orden, activo')
      .order('orden', { ascending: true })
      .order('numero', { ascending: true }),
  ])

  if (areasRes.error || serviciosRes.error) {
    console.error('[admin/servicios]', areasRes.error ?? serviciosRes.error)
    return { areas: [], fallo: true }
  }

  const servicios = (serviciosRes.data ?? []) as ServicioAdmin[]
  const areas = ((areasRes.data ?? []) as Omit<AreaAdmin, 'servicios'>[]).map((area) => ({
    ...area,
    servicios: servicios.filter((servicio) => servicio.area_id === area.id),
  }))
  return { areas, fallo: false }
}

export default async function AdminServiciosPage() {
  const { areas, fallo } = await getCatalogoAdmin()

  return (
    <Pantalla>
      {fallo ? <><Cabecera titulo="Servicios" /><ErrorCarga que="los servicios" /></> : <ServiciosAdmin areas={areas} />}
    </Pantalla>
  )
}
