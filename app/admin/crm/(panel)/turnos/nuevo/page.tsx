import CabeceraPagina from '@/components/crm/CabeceraPagina'
import TurnoForm from '@/components/crm/TurnoForm'
import { ACCIONES, personalDePagina } from '@/lib/crm/permisos'
import { abogadosActivos } from '@/lib/crm/horarios'

export const dynamic = 'force-dynamic'

export default async function NuevoTurnoPage() {
  await personalDePagina(ACCIONES['turnos.gestionar'])
  const abogados = await abogadosActivos().catch(() => [])

  return (
    <div className="space-y-8 px-6 pb-16 pt-8">
      <CabeceraPagina volver={{ href: '/admin/crm/turnos', etiqueta: 'Turnos' }} titulo="Nuevo turno" />
      <TurnoForm abogados={abogados} volverHref="/admin/crm/turnos" />
    </div>
  )
}
