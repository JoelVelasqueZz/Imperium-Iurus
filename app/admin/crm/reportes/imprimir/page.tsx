import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import BarraImpresion from '@/components/crm/BarraImpresion'
import { estilosImpresion, Hoja, PdfEquipo, PdfGestion, PdfPersona, type Encabezado } from '@/components/crm/Impresion'
import { ACCIONES, CrmNoDisponibleError, personalDePagina, veReporteEquipo } from '@/lib/crm/permisos'
import { uuidSchema } from '@/lib/crm/schemas'
import { ExcedeTopeError } from '@/lib/crm/reportes'
import { datosGestion, nombresDeFiltros, type DatosGestion } from '@/lib/crm/exportar'
import { datosEquipo, datosPersona, type DatosPersona, type FilaEquipo } from '@/lib/crm/reportes-equipo'
import { fechaHoraLarga, mensajeTopeExportacion, TITULO_EXPORTACION, textoFiltros, tituloDocumento } from '@/lib/crm/exportar-vista'
import { filtrosDeUrl, type ParamsReporte } from '@/lib/crm/reportes-pagina'
import { mesesDelPeriodo, textoPeriodo } from '@/lib/crm/reportes-vista'
import { registrar } from '@/lib/crm/bitacora'
import { hoyGuayaquil } from '@/lib/crm/fechas'
import { nombresPersonal } from '@/lib/crm/titulares'

export const dynamic = 'force-dynamic'
const TIPOS = ['gestion', 'equipo', 'persona'] as const
type TipoPdf = (typeof TIPOS)[number]

/**
 * El título de la pestaña es el nombre de archivo previsto (tituloDocumento): «Reporte de gestión 2026-11-01 a
 * 2026-11-30». Con los mismos permisos que la página: el nombre de la persona solo se lee si Dirección lo pide.
 */
export async function generateMetadata({ searchParams }: { searchParams: Promise<ParamsReporte> }): Promise<Metadata> {
  const robots = { index: false, follow: false }
  const personal = await personalDePagina(ACCIONES['exportar.csv'])
  const p = await searchParams
  const tipo = (typeof p.tipo === 'string' ? p.tipo : 'gestion') as TipoPdf
  if (!(TIPOS as readonly string[]).includes(tipo) || (tipo !== 'gestion' && !veReporteEquipo(personal.rol))) return { title: { absolute: 'Reporte' }, robots }
  const r = filtrosDeUrl(p, hoyGuayaquil(), { conResponsable: tipo === 'gestion', conAreaCanal: tipo !== 'persona' })
  if (!r.ok) return { title: { absolute: TITULO_EXPORTACION[tipo] }, robots }
  let nombre: string | undefined
  if (tipo === 'persona') {
    const id = typeof p.id === 'string' ? p.id : ''
    if (uuidSchema.safeParse(id).success) nombre = await nombresPersonal([id]).then((m) => m.get(id)?.trim(), () => undefined)
  }
  return { title: { absolute: tituloDocumento(tipo, r.f.desde, r.f.hasta, nombre) }, robots }
}

/**
 * Página de impresión de los reportes en PDF (fuera del armazón del CRM; se abre en otra pestaña).
 *   - `?tipo=gestion` (por defecto): Dirección y Coordinación; Coordinación sin reservados ajenos.
 *   - `?tipo=equipo` y `?tipo=persona&id=…`: solo Dirección (404 para los demás).
 * Mismos parámetros de período y filtros que la página de Reportes.
 *
 * R-54: cada vez que se genera queda en la bitácora (formato pdf, tipo, filtros y filas o personas, NUNCA los
 * datos). Si no se puede registrar, se muestra un error en lugar del reporte. Si el período supera el tope, se
 * muestra el mismo mensaje que el libro de Excel y no se registra nada.
 */
export default async function ImprimirReportePage({ searchParams }: { searchParams: Promise<ParamsReporte> }) {
  const personal = await personalDePagina(ACCIONES['exportar.csv'])
  const p = await searchParams
  const tipoParam = typeof p.tipo === 'string' ? p.tipo : 'gestion'
  if (!(TIPOS as readonly string[]).includes(tipoParam)) notFound()
  const tipo = tipoParam as TipoPdf
  if (tipo !== 'gestion' && !veReporteEquipo(personal.rol)) notFound()
  const personaId = typeof p.id === 'string' ? p.id : ''
  if (tipo === 'persona' && !uuidSchema.safeParse(personaId).success) notFound()

  const orientacion = tipo === 'equipo' ? 'landscape' : 'portrait'
  const hoy = hoyGuayaquil()
  const r = filtrosDeUrl(p, hoy, { conResponsable: tipo === 'gestion', conAreaCanal: tipo !== 'persona' })
  if (!r.ok) return <Fallo orientacion={orientacion} titulo={TITULO_EXPORTACION[tipo]} mensaje={r.mensaje} />
  const { f, periodo } = r

  let gestion: DatosGestion | null = null
  let equipo: FilaEquipo[] | null = null
  let persona: DatosPersona | null = null
  try {
    if (tipo === 'gestion') gestion = await datosGestion(personal, f, periodo)
    else if (tipo === 'equipo') equipo = (await datosEquipo(personal, f)).filas
    else {
      persona = await datosPersona(personal, personaId, f)
      if (!persona) notFound()
    }
  } catch (e) {
    if (e instanceof ExcedeTopeError) return <Fallo orientacion={orientacion} titulo={TITULO_EXPORTACION[tipo]} mensaje={mensajeTopeExportacion(e.tope)} />
    if (e instanceof CrmNoDisponibleError) {
      return <Fallo orientacion={orientacion} titulo={TITULO_EXPORTACION[tipo]} mensaje="Los datos del CRM aún no están disponibles en este entorno (faltan las migraciones de la base)." />
    }
    throw e
  }

  const conteo = gestion ? { filas: gestion.resumen.actual.recibidas } : equipo ? { personas: equipo.length } : { filas: persona?.casos.length ?? 0 }
  const registrada = await registrar({
    userId: personal.user_id,
    accion: 'exportar',
    entidad: tipo === 'gestion' ? 'crm_solicitudes' : 'crm_personal',
    entidadId: tipo === 'persona' ? personaId : undefined,
    detalle: {
      formato: 'pdf',
      tipo,
      filtros: { desde: f.desde, hasta: f.hasta, area: f.area ?? null, canal: f.canal ?? null, responsable: f.responsable ?? null },
      ...conteo,
    },
  })
  const titulo = tituloDocumento(tipo, f.desde, f.hasta, persona?.persona.nombre)
  if (!registrada) {
    return <Fallo orientacion={orientacion} titulo={titulo} mensaje="No se pudo registrar la exportación en el historial, así que no se generó el reporte. Inténtalo de nuevo." />
  }

  const nombres = await nombresDeFiltros(f)
  const encabezado: Encabezado = {
    titulo: persona ? `Ficha de ${persona.persona.nombre}` : TITULO_EXPORTACION[tipo],
    periodo: textoPeriodo(f.desde, f.hasta, hoy, true),
    // La ficha no lleva filtros: sin línea de filtros en su encabezado.
    filtros: tipo === 'persona' ? null : textoFiltros(tipo === 'gestion' ? 'general' : tipo, nombres),
    generado: fechaHoraLarga(new Date()),
    por: `${personal.nombres} ${personal.apellidos}`.trim(),
  }
  const resaltar = mesesDelPeriodo(f.desde, f.hasta)

  return (
    <div className="imp">
      <style>{estilosImpresion(orientacion)}</style>
      <BarraImpresion titulo={titulo} imprimir />
      <Hoja encabezado={encabezado}>
        {gestion && <PdfGestion d={gestion} periodo={periodo} resaltar={resaltar} />}
        {equipo && <PdfEquipo filas={equipo} />}
        {persona && <PdfPersona d={persona} resaltar={resaltar} ahora={new Date()} />}
      </Hoja>
    </div>
  )
}

function Fallo({ orientacion, titulo, mensaje }: { orientacion: 'portrait' | 'landscape'; titulo: string; mensaje: string }) {
  return (
    <div className="imp">
      <style>{estilosImpresion(orientacion)}</style>
      <BarraImpresion titulo={titulo} imprimir={false} />
      <p role="alert" className="imp-error">{mensaje}</p>
    </div>
  )
}
