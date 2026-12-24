import { notFound } from 'next/navigation'
import CabeceraPagina, { EnlaceVolver } from '@/components/crm/CabeceraPagina'
import Franja from '@/components/crm/Franja'
import { BOTON_SECUNDARIO } from '@/components/crm/estilos'
import ReportesFiltros from '@/components/crm/ReportesFiltros'
import { ReportePersona } from '@/components/crm/ReporteEquipo'
import { ACCIONES, CrmNoDisponibleError, personalDePagina, veReporteEquipo } from '@/lib/crm/permisos'
import { reportesQuerySchema, uuidSchema } from '@/lib/crm/schemas'
import { ExcedeTopeError } from '@/lib/crm/reportes'
import { datosPersona, type DatosPersona } from '@/lib/crm/reportes-equipo'
import { periodoDeUrl, type ParamsReporte } from '@/lib/crm/reportes-pagina'
import { iniciales, mesesDelPeriodo, PERIODOS, textoPeriodo } from '@/lib/crm/reportes-vista'
import { ROL_LABEL, type Rol } from '@/lib/crm/roles'
import { hoyGuayaquil } from '@/lib/crm/fechas'
import { MAX_DIAS_REPORTE } from '@/lib/crm/config'

export const dynamic = 'force-dynamic'

/**
 * Ficha de una persona en Reportes: solo Dirección (404 para los demás, igual que si no existiera).
 * Solo asociados y externos; una persona inactiva se abre si tiene datos en el período.
 */
export default async function ReportePersonaPage({ params, searchParams }: { params: Promise<{ personalId: string }>; searchParams: Promise<ParamsReporte> }) {
  const personal = await personalDePagina(ACCIONES['reportes.ver'])
  if (!veReporteEquipo(personal.rol)) notFound()
  const { personalId } = await params
  if (!uuidSchema.safeParse(personalId).success) notFound()

  const p = await searchParams
  const hoy = hoyGuayaquil()
  const { pagina, str, periodo } = periodoDeUrl(p, hoy)

  const ruta = `/admin/crm/reportes/equipo/${personalId}`
  const conservar: Record<string, string> = { periodo: pagina.periodo }
  if (pagina.periodo === 'personalizado') {
    const d = str('desde'); const h = str('hasta')
    if (d) conservar.desde = d
    if (h) conservar.hasta = h
  }
  const volver = `/admin/crm/reportes?${new URLSearchParams({ tab: 'equipo', ...conservar }).toString()}`

  let aviso: { tipo: 'error' | 'info'; texto: string } | null = null
  let d: DatosPersona | null = null
  let rango: { desde: string; hasta: string } | null = null
  if (!periodo) {
    aviso = { tipo: 'error', texto: 'Revisa las fechas del período.' }
  } else {
    const parsed = reportesQuerySchema.safeParse({ desde: periodo.desde, hasta: periodo.hasta })
    if (!parsed.success) {
      aviso = { tipo: 'error', texto: parsed.error.issues.map((i) => i.message).join('. ') }
    } else {
      rango = { desde: parsed.data.desde, hasta: parsed.data.hasta }
      try {
        d = await datosPersona(personal, personalId, parsed.data)
        if (!d) notFound()
      } catch (e) {
        if (e instanceof ExcedeTopeError) {
          aviso = { tipo: 'error', texto: `El período trae demasiados datos (más de ${e.tope.toLocaleString('es-EC')} filas). Acorta el período.` }
        } else if (e instanceof CrmNoDisponibleError) {
          aviso = { tipo: 'info', texto: 'Los datos del CRM aún no están disponibles en este entorno (faltan las migraciones de la base).' }
        } else {
          throw e
        }
      }
    }
  }

  const persona = d?.persona
  return (
    <div className="space-y-6 px-4 pb-16 pt-8 sm:px-6">
      {persona ? (
        <CabeceraPagina
          volver={{ href: volver, etiqueta: 'Equipo' }}
          adorno={
            <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-gold font-montserrat text-lg font-semibold text-gold">
              {iniciales(persona.nombres, persona.apellidos)}
            </span>
          }
          titulo={persona.nombre}
          subtitulo={
            <p className="text-sm text-[color:var(--crm-texto-2)]">
              {ROL_LABEL[persona.rol as Rol] ?? persona.rol}{persona.activo ? '' : ', inactivo'}
              {persona.areas.length > 0 && <span className="text-[color:var(--crm-texto-sec)]">{`, ${persona.areas.join(', ')}`}</span>}
            </p>
          }
          accion={rango ? (
            <a
              href={`/admin/crm/reportes/imprimir?${new URLSearchParams({ tipo: 'persona', id: personalId, ...conservar }).toString()}`}
              target="_blank"
              rel="noopener"
              className={BOTON_SECUNDARIO}
            >
              Ficha en PDF
            </a>
          ) : undefined}
        />
      ) : (
        <div><EnlaceVolver href={volver} etiqueta="Equipo" /></div>
      )}

      <ReportesFiltros
        key={`${conservar.periodo}-${conservar.desde ?? ''}-${conservar.hasta ?? ''}`}
        ruta={ruta}
        params={conservar}
        periodos={PERIODOS}
        periodo={pagina.periodo}
        desde={periodo?.desde ?? str('desde') ?? hoy}
        hasta={periodo?.hasta ?? str('hasta') ?? hoy}
        textoPeriodo={rango ? textoPeriodo(rango.desde, rango.hasta, hoy) : ''}
        maxDias={MAX_DIAS_REPORTE}
        areas={null}
        canales={null}
        responsables={null}
      />

      {aviso && <Franja tipo={aviso.tipo}>{aviso.texto}</Franja>}
      {d && rango && <ReportePersona d={d} hoy={hoy} ahora={new Date()} resaltar={mesesDelPeriodo(rango.desde, rango.hasta)} />}
    </div>
  )
}
