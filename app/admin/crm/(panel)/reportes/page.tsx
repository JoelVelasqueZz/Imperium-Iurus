import { notFound } from 'next/navigation'
import Franja from '@/components/crm/Franja'
import ExportarMenu, { type OpcionExportar } from '@/components/crm/ExportarMenu'
import ReportesFiltros from '@/components/crm/ReportesFiltros'
import { InfoAyuda, Pestanas } from '@/components/crm/ReporteUI'
import { ReporteAtencion, ReporteResumen, ReporteSeguimiento, ReporteSolicitudes } from '@/components/crm/ReporteSecciones'
import { ReporteEquipo } from '@/components/crm/ReporteEquipo'
import { ACCIONES, CrmNoDisponibleError, personalDePagina, puedeExportar, veReporteEquipo } from '@/lib/crm/permisos'
import { CANALES, reportesQuerySchema, type ReportesQuery } from '@/lib/crm/schemas'
import { periodoDeUrl, type ParamsReporte } from '@/lib/crm/reportes-pagina'
import { ExcedeTopeError } from '@/lib/crm/reportes'
import {
  datosAtencion, datosResumen, datosSeguimiento, datosSolicitudes, ETIQUETA_CANAL,
  type DatosAtencion, type DatosResumen, type DatosSeguimiento, type DatosSolicitudes,
} from '@/lib/crm/reportes-pestanas'
import { datosEquipo, type DatosEquipo } from '@/lib/crm/reportes-equipo'
import { leerOrden, mesesDelPeriodo, PERIODOS, textoPeriodo } from '@/lib/crm/reportes-vista'
import { obtenerCatalogo } from '@/lib/crm/catalogo'
import { abogadosActivos } from '@/lib/crm/horarios'
import { hoyGuayaquil } from '@/lib/crm/fechas'
import { MAX_DIAS_REPORTE } from '@/lib/crm/config'

export const dynamic = 'force-dynamic'

const RUTA = '/admin/crm/reportes'
const PESTANAS = [
  { clave: 'resumen', nombre: 'Resumen' },
  { clave: 'solicitudes', nombre: 'Solicitudes' },
  { clave: 'atencion', nombre: 'Atención' },
  { clave: 'seguimiento', nombre: 'Seguimiento' },
  { clave: 'equipo', nombre: 'Equipo' },
]
const AYUDA_EXPORTAR =
  'Cada exportación usa el período y los filtros de la pantalla y queda registrada en el Historial. Los archivos no traen descripciones, notas ni datos de contacto.'

export default async function ReportesPage({ searchParams }: { searchParams: Promise<ParamsReporte> }) {
  const personal = await personalDePagina(ACCIONES['reportes.ver'])
  const p = await searchParams
  const hoy = hoyGuayaquil()
  const { pagina, str, periodo } = periodoDeUrl(p, hoy)
  const veEquipo = veReporteEquipo(personal.rol)
  // Coordinación no ve la pestaña Equipo: ni se calcula ni existe para ella.
  if (pagina.tab === 'equipo' && !veEquipo) notFound()
  const tab = pagina.tab
  const enEquipo = tab === 'equipo'

  // Parámetros que conservan los enlaces (pestaña, período, filtros y orden).
  const params: Record<string, string> = {}
  if (tab !== 'resumen') params.tab = tab
  params.periodo = pagina.periodo
  if (pagina.periodo === 'personalizado') {
    const d = str('desde'); const h = str('hasta')
    if (d) params.desde = d
    if (h) params.hasta = h
  }
  for (const k of ['area', 'canal', 'responsable'] as const) {
    const v = str(k)
    if (v && !(enEquipo && k === 'responsable')) params[k] = v
  }
  if (enEquipo && pagina.orden) params.orden = pagina.orden
  const href = (cambios: Record<string, string | null>) => {
    const q = new URLSearchParams()
    for (const [k, v] of Object.entries({ ...params, ...cambios })) if (v) q.set(k, v)
    return `${RUTA}?${q.toString()}`
  }

  let aviso: { tipo: 'error' | 'info'; texto: string } | null = null
  let f: ReportesQuery | null = null
  if (!periodo) {
    aviso = { tipo: 'error', texto: 'Revisa las fechas del período.' }
  } else {
    const parsed = reportesQuerySchema.safeParse({
      desde: periodo.desde, hasta: periodo.hasta, area: str('area'), canal: str('canal'), responsable: enEquipo ? undefined : str('responsable'),
    })
    if (parsed.success) f = parsed.data
    else aviso = { tipo: 'error', texto: parsed.error.issues.map((i) => i.message).join('. ') }
  }

  const [catalogo, abogados] = await Promise.all([obtenerCatalogo(), enEquipo ? Promise.resolve([]) : abogadosActivos().catch(() => [])])

  let resumen: DatosResumen | null = null
  let solicitudes: DatosSolicitudes | null = null
  let atencion: DatosAtencion | null = null
  let seguimiento: DatosSeguimiento | null = null
  let equipo: DatosEquipo | null = null
  if (f && periodo) {
    try {
      if (tab === 'resumen') resumen = await datosResumen(personal, f, periodo)
      else if (tab === 'solicitudes') solicitudes = await datosSolicitudes(personal, f)
      else if (tab === 'atencion') atencion = await datosAtencion(personal, f)
      else if (tab === 'seguimiento') seguimiento = await datosSeguimiento(personal, f)
      else if (tab === 'equipo') equipo = await datosEquipo(personal, f)
    } catch (e) {
      if (e instanceof ExcedeTopeError) {
        aviso = { tipo: 'error', texto: `El período trae demasiados datos (más de ${e.tope.toLocaleString('es-EC')} filas). Acorta el período o agrega filtros.` }
      } else if (e instanceof CrmNoDisponibleError) {
        aviso = { tipo: 'info', texto: 'Los datos del CRM aún no están disponibles en este entorno (faltan las migraciones de la base).' }
      } else {
        console.error('[admin/crm/reportes]', e instanceof Error ? e.name : 'error')
        aviso = { tipo: 'error', texto: 'No se pudo generar el reporte. Inténtalo de nuevo.' }
      }
    }
  }

  // Exportaciones: los mismos parámetros de período y filtros que la URL (sin pestaña ni orden).
  const consulta = new URLSearchParams(Object.entries(params).filter(([k]) => k !== 'tab' && k !== 'orden')).toString()
  const opcionesExportar: OpcionExportar[] = enEquipo
    ? [
      { clave: 'equipo-pdf', formato: 'pdf', titulo: 'Reporte del equipo (PDF)', descripcion: 'Rendimiento por persona del período, para presentar', href: `${RUTA}/imprimir?tipo=equipo&${consulta}` },
      { clave: 'equipo-csv', formato: 'csv', titulo: 'Equipo para Excel (CSV)', descripcion: 'Una fila por persona', href: `/api/admin/crm/exportar?tipo=equipo&${consulta}` },
    ]
    : [
      { clave: 'gestion-pdf', formato: 'pdf', titulo: 'Reporte de gestión (PDF)', descripcion: 'Gráficos y cifras del período, para presentar', href: `${RUTA}/imprimir?tipo=gestion&${consulta}` },
      { clave: 'indicadores-csv', formato: 'csv', titulo: 'Indicadores para Excel (CSV)', descripcion: 'Una fila por cifra, con el período anterior', href: `/api/admin/crm/exportar?tipo=indicadores&${consulta}` },
      { clave: 'solicitudes-csv', formato: 'csv', titulo: 'Detalle de solicitudes para Excel (CSV)', descripcion: 'Una fila por solicitud', href: `/api/admin/crm/exportar?tipo=solicitudes&${consulta}` },
    ]
  const resaltar = f ? mesesDelPeriodo(f.desde, f.hasta) : new Set<string>()

  return (
    <div className="space-y-6 px-4 pb-16 pt-8 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-cinzel text-3xl font-bold text-gold">Reportes</h1>
        {f && puedeExportar(personal.rol) && (
          <div className="flex items-start gap-2">
            <ExportarMenu opciones={opcionesExportar} />
            <span className="pt-2"><InfoAyuda id="ayuda-exportar" texto={AYUDA_EXPORTAR} /></span>
          </div>
        )}
      </header>

      <ReportesFiltros
        key={`${params.periodo}-${params.desde ?? ''}-${params.hasta ?? ''}`}
        ruta={RUTA}
        params={params}
        periodos={PERIODOS}
        periodo={pagina.periodo}
        desde={periodo?.desde ?? str('desde') ?? hoy}
        hasta={periodo?.hasta ?? str('hasta') ?? hoy}
        textoPeriodo={f ? textoPeriodo(f.desde, f.hasta, hoy) : ''}
        maxDias={MAX_DIAS_REPORTE}
        areas={catalogo.areas.map((a) => ({ valor: a.id, etiqueta: a.nombre }))}
        canales={CANALES.map((c) => ({ valor: c, etiqueta: ETIQUETA_CANAL[c] ?? c }))}
        responsables={enEquipo ? null : abogados.map((a) => ({ valor: a.id, etiqueta: a.nombre }))}
      />

      <Pestanas
        pestanas={PESTANAS.filter((x) => x.clave !== 'equipo' || veEquipo)}
        activa={tab}
        href={(clave) => href({ tab: clave === 'resumen' ? null : clave, orden: null, responsable: clave === 'equipo' ? null : (str('responsable') ?? null) })}
      />

      <div id="panel-reporte" role="tabpanel" aria-labelledby={`pestana-${tab}`} className="min-w-0">
        {aviso && <Franja tipo={aviso.tipo}>{aviso.texto}</Franja>}
        {resumen && periodo && <ReporteResumen d={resumen} contra={periodo.contra} resaltar={resaltar} />}
        {solicitudes && <ReporteSolicitudes d={solicitudes} />}
        {atencion && <ReporteAtencion d={atencion} />}
        {seguimiento && <ReporteSeguimiento d={seguimiento} />}
        {equipo && (
          <ReporteEquipo
            d={equipo}
            orden={leerOrden(pagina.orden)}
            hrefOrden={(valor) => href({ orden: valor })}
            hrefPersona={(id) => {
              const q = new URLSearchParams({ periodo: params.periodo })
              if (params.desde) q.set('desde', params.desde)
              if (params.hasta) q.set('hasta', params.hasta)
              return `${RUTA}/equipo/${id}?${q.toString()}`
            }}
          />
        )}
      </div>
    </div>
  )
}
