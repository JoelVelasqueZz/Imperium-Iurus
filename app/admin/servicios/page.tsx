import { supabase } from '@/lib/supabase'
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
  const servicios = areas.flatMap((area) => area.servicios)

  const resumen = [
    ['Áreas activas', areas.filter((a) => a.activo).length, 'text-emerald-400'],
    ['Áreas inactivas', areas.filter((a) => !a.activo).length, 'text-yellow-400'],
    ['Servicios activos', servicios.filter((s) => s.activo).length, 'text-emerald-400'],
    ['Servicios inactivos', servicios.filter((s) => !s.activo).length, 'text-yellow-400'],
  ] as const

  return (
    <div className="px-6 pb-16 pt-8">
      <div className="mb-8 border-b border-border pb-6">
        <p className="font-cinzel text-xs uppercase tracking-[0.3em] text-gold/50">Panel de administración</p>
        <h1 className="mt-1 font-cinzel text-3xl font-bold uppercase tracking-wider text-gold">Servicios</h1>
        <div className="mt-5 flex flex-wrap gap-4">
          {resumen.map(([label, value, color]) => (
            <div key={label} className="border border-border bg-card-bg px-5 py-3 text-center">
              <p className={`font-cinzel text-2xl font-bold ${color}`}>{value}</p>
              <p className="mt-0.5 font-montserrat text-[10px] uppercase tracking-widest text-text-muted">{label}</p>
            </div>
          ))}
        </div>
      </div>
      <ServiciosAdmin areas={areas} fallo={fallo} />
    </div>
  )
}
