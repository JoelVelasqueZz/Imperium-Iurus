import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import AgendarCitaForm from '@/components/crm/AgendarCitaForm'
import CabeceraPagina from '@/components/crm/CabeceraPagina'
import Franja from '@/components/crm/Franja'
import { personalDePagina, puedeGestionarCitasDe, puedeVerSolicitud } from '@/lib/crm/permisos'
import { uuidSchema } from '@/lib/crm/schemas'
import { datosParaAgendar, encabezadoDeCaso, tareaDeReagendar } from '@/lib/crm/citas'
import { abogadosActivos } from '@/lib/crm/horarios'
import { hoyGuayaquil } from '@/lib/crm/fechas'
import { DURACION_CITA_MIN } from '@/lib/crm/config'

export const dynamic = 'force-dynamic'

/** Agendar una cita para un caso: abogado → día → hora. */
export default async function NuevaCitaPage({ searchParams }: { searchParams: Promise<{ solicitud?: string; reagendada_de?: string }> }) {
  const personal = await personalDePagina(['direccion', 'coordinacion', 'asistencia', 'asociado'])
  const { solicitud, reagendada_de } = await searchParams
  if (!solicitud || !uuidSchema.safeParse(solicitud).success) notFound()
  const reemplaza = reagendada_de && uuidSchema.safeParse(reagendada_de).success ? reagendada_de : undefined

  let datos
  try {
    const nivel = await puedeVerSolicitud(personal, solicitud)
    if (!nivel || !puedeGestionarCitasDe(personal, nivel)) datos = null
    else datos = { caso: await datosParaAgendar(solicitud), abogados: await abogadosActivos() }
  } catch {
    redirect('/admin/crm')
  }
  if (!datos || !datos.caso) notFound()
  const { caso, abogados } = datos
  const volver = `/admin/crm/solicitudes/${caso.id}?tab=citas`
  const cerrado = caso.estado === 'cerrada' || caso.estado === 'descartada'
  // B1: al agendar «en su lugar», la tarea de reagendar de la cita cancelada (si es inequívoca y puede completarla).
  const tarea = reemplaza && !cerrado ? await tareaDeReagendar(personal, reemplaza, caso.id).catch(() => null) : null

  const encabezado = await encabezadoDeCaso(personal, caso.id).catch(() => `Caso ${caso.codigo}`)

  return (
    <div className="mx-auto max-w-[1168px] space-y-3 px-6 py-4">
      <CabeceraPagina enLinea volver={{ href: volver, etiqueta: caso.codigo }} titulo="Agendar cita" subtitulo={encabezado} />
      {cerrado ? (
        <Franja tipo="info">No se agendan citas en un caso cerrado o descartado.</Franja>
      ) : caso.conflicto_revision === 'con_conflicto' ? (
        <Franja tipo="error">La revisión de conflictos dio «con conflicto»: no se agendan citas nuevas en este caso.</Franja>
      ) : !caso.contacto_completo ? (
        <Franja tipo="error">
          Completa el correo y el teléfono del contacto para agendar.{' '}
          <Link href={`/admin/crm/contactos/${caso.contacto_id}/editar`} className="focus-gold underline underline-offset-2">Editar la ficha del contacto</Link>
        </Franja>
      ) : (
        <AgendarCitaForm
          modo="nueva"
          solicitudId={caso.id}
          reagendadaDe={reemplaza}
          tareaReagendar={tarea?.descripcion}
          abogados={abogados}
          hoy={hoyGuayaquil()}
          duracionMin={DURACION_CITA_MIN}
          volverHref={volver}
        />
      )}
    </div>
  )
}
