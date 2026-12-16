// Datos de cada pestaña de /admin/crm/reportes. Cada función calcula SOLO lo que su pestaña muestra,
// reutilizando los bloques de reportes.ts (misma visibilidad EN la consulta, mismo tope, mismo responsable).
import { supabase } from '@/lib/supabase'
import { type Personal } from '@/lib/crm/permisos'
import { feriados } from '@/lib/crm/disponibilidad'
import { evaluarObjetivo, minutosHabilesEntre, sinObjetivo } from '@/lib/crm/objetivos'
import {
  agruparTexto, contarPor, contextoReporte, estadistica, etiquetaArea, leerCierres, leerContactosNuevos, leerDuplicados, leerTransiciones,
  nombresDeAreas, primeraRespuestaPorUrgencia, rangoIso, resumenCitasPeriodo, resumenTareasVencidas, solicitudesDelPeriodo,
  tiempoAsignacion, type Conteo, type ConteoTexto, type Estadistica, type FiltrosReporte, type FilaPrimeraRespuesta,
  type ResumenCitas, type ResumenTareas, type SolicitudReporte,
} from '@/lib/crm/reportes'
import { mesesVentana, mesGuayaquil, porcentaje, topN, type FilaTop, type PeriodoResuelto } from '@/lib/crm/reportes-vista'
import { esTablaAusente } from '@/lib/crm/errores'
import { ETIQUETA_CANAL } from '@/lib/crm/exportar-vista'
import { CrmNoDisponibleError } from '@/lib/crm/permisos'

const LOTE_IDS = 80

export { ETIQUETA_CANAL }


// ─── Resumen ────────────────────────────────────────────────────────────────

export type CifrasPeriodo = {
  recibidas: number
  con_propuesta: number
  contratadas: number
  /** Contratadas / recibidas, en %; null sin recibidas. */
  conversion: number | null
  /** Cumplidas / (cumplidas + incumplidas), en %; las que siguen en curso no cuentan. */
  a_tiempo: number | null
}

export type DatosResumen = {
  actual: CifrasPeriodo
  anterior: CifrasPeriodo
  meses: { clave: string; corto: string; largo: string; recibidas: number; contratadas: number }[]
  areas: FilaTop[]
  canales: FilaTop[]
}

/** Estados que alguna vez alcanzó cada solicitud (según el historial), entre los pedidos. */
async function hitosDe(ids: string[], estados: string[]): Promise<Map<string, Set<string>>> {
  const res = new Map<string, Set<string>>()
  const lotes: string[][] = []
  for (let i = 0; i < ids.length; i += LOTE_IDS) lotes.push(ids.slice(i, i + LOTE_IDS))
  for (let i = 0; i < lotes.length; i += 4) {
    const respuestas = await Promise.all(lotes.slice(i, i + 4).map((lote) =>
      supabase.from('crm_solicitud_estados').select('solicitud_id,estado_nuevo').in('estado_nuevo', estados).in('solicitud_id', lote).limit(5000)))
    for (const r of respuestas) {
      if (r.error) {
        if (esTablaAusente(r.error)) throw new CrmNoDisponibleError()
        console.error('[crm/reportes] hitos', r.error.code)
        throw new Error('CRM_ERROR')
      }
      for (const x of (r.data ?? []) as { solicitud_id: string; estado_nuevo: string }[]) {
        const s = res.get(x.solicitud_id) ?? new Set<string>()
        s.add(x.estado_nuevo)
        res.set(x.solicitud_id, s)
      }
    }
  }
  return res
}

type SolicitudResumen = Pick<SolicitudReporte, 'id' | 'estado' | 'canal_origen' | 'urgencia' | 'area_principal_id' | 'fecha_recepcion' | 'primera_respuesta_at'>

/**
 * Resumen por COHORTE: de las solicitudes recibidas en el período, cuántas ya llegaron a «propuesta enviada» y
 * a «aceptada» (contratada), según el historial. Una sola lectura cubre el período, el anterior y los 6 meses.
 */
export async function datosResumen(personal: Personal, f: FiltrosReporte, periodo: PeriodoResuelto): Promise<DatosResumen> {
  const ventana = mesesVentana(f.hasta)
  const inicio = [ventana[0].desde, periodo.anterior.desde, f.desde].sort()[0]
  const [solicitudes, fer, nombres] = await Promise.all([
    solicitudesDelPeriodo<SolicitudReporte>(personal, { ...f, desde: inicio }, {
      columnas: 'id,estado,canal_origen,urgencia,area_principal_id,fecha_recepcion,primera_respuesta_at',
    }) as Promise<SolicitudResumen[]>,
    feriados(),
    nombresDeAreas(),
  ])
  const hitos = await hitosDe(solicitudes.map((s) => s.id), ['propuesta_enviada', 'aceptada_pendiente_asignacion'])
  const llego = (id: string, estado: string) => hitos.get(id)?.has(estado) ?? false
  const ahora = new Date()

  const enRango = (r: { desde: string; hasta: string }) => {
    const { desdeIso, hastaIso } = rangoIso(r)
    const a = Date.parse(desdeIso)
    const b = Date.parse(hastaIso)
    return solicitudes.filter((s) => { const t = Date.parse(s.fecha_recepcion); return t >= a && t < b })
  }

  const cifras = (lista: SolicitudResumen[]): CifrasPeriodo => {
    let cumplidas = 0
    let incumplidas = 0
    for (const s of lista) {
      const ev = sinObjetivo(s) ? null : evaluarObjetivo({
        recepcion: Date.parse(s.fecha_recepcion),
        primeraRespuesta: s.primera_respuesta_at ? Date.parse(s.primera_respuesta_at) : null,
        urgencia: s.urgencia,
      }, ahora, fer)
      if (ev?.estado === 'cumplido') cumplidas++
      else if (ev?.estado === 'incumplido') incumplidas++
    }
    const contratadas = lista.filter((s) => llego(s.id, 'aceptada_pendiente_asignacion')).length
    return {
      recibidas: lista.length,
      con_propuesta: lista.filter((s) => llego(s.id, 'propuesta_enviada')).length,
      contratadas,
      conversion: porcentaje(contratadas, lista.length),
      a_tiempo: porcentaje(cumplidas, cumplidas + incumplidas),
    }
  }

  const actual = enRango({ desde: f.desde, hasta: f.hasta })
  const porMes = new Map<string, { recibidas: number; contratadas: number }>()
  for (const s of solicitudes) {
    const m = mesGuayaquil(s.fecha_recepcion)
    const x = porMes.get(m) ?? { recibidas: 0, contratadas: 0 }
    x.recibidas++
    if (llego(s.id, 'aceptada_pendiente_asignacion')) x.contratadas++
    porMes.set(m, x)
  }

  const conteo = (lista: Conteo[], etiqueta: (clave: string) => string) => lista.map((c) => ({ clave: c.clave, etiqueta: etiqueta(c.clave), total: c.total }))
  return {
    actual: cifras(actual),
    anterior: cifras(enRango(periodo.anterior)),
    meses: ventana.map((m) => ({ clave: m.clave, corto: m.corto, largo: m.largo, ...(porMes.get(m.clave) ?? { recibidas: 0, contratadas: 0 }) })),
    areas: topN(conteo(contarPor(actual, (s) => etiquetaArea(nombres, s.area_principal_id), 'Sin área'), (k) => k), 4, (n) => `Otras ${n} áreas`),
    canales: topN(conteo(contarPor(actual, (s) => s.canal_origen), (k) => ETIQUETA_CANAL[k] ?? k), 4, () => 'Otros'),
  }
}

// ─── Solicitudes ────────────────────────────────────────────────────────────

export type DatosSolicitudes = {
  total: number
  por_estado: Conteo[]
  por_urgencia: Conteo[]
  por_area: Conteo[]
  contactos: { nuevos: number; duplicados: number; por_revisar: number }
}

export async function datosSolicitudes(personal: Personal, f: FiltrosReporte): Promise<DatosSolicitudes> {
  const c = await contextoReporte(personal, f)
  const [solicitudes, nombres, contactos, duplicados] = await Promise.all([
    solicitudesDelPeriodo(personal, f),
    nombresDeAreas(),
    leerContactosNuevos(c),
    leerDuplicados(c),
  ])
  return {
    total: solicitudes.length,
    por_estado: contarPor(solicitudes, (s) => s.estado),
    por_urgencia: contarPor(solicitudes, (s) => s.urgencia),
    por_area: contarPor(solicitudes, (s) => etiquetaArea(nombres, s.area_principal_id), 'Sin área'),
    contactos: { nuevos: contactos.length, duplicados: duplicados.length, por_revisar: duplicados.filter((d) => d.estado === 'pendiente').length },
  }
}

// ─── Atención ───────────────────────────────────────────────────────────────

export type DatosAtencion = {
  citas: ResumenCitas
  asignacion: { casos: number; horas: Estadistica }
  primera_respuesta: FilaPrimeraRespuesta[]
  /** Horas hábiles hasta la primera respuesta, todas las urgencias juntas (PDF e indicadores). */
  primera_respuesta_general: Estadistica
}

export async function datosAtencion(personal: Personal, f: FiltrosReporte): Promise<DatosAtencion> {
  const c = await contextoReporte(personal, f)
  const [citas, transiciones, solicitudes, fer] = await Promise.all([
    resumenCitasPeriodo(c),
    leerTransiciones(c, ['en_curso']),
    solicitudesDelPeriodo(personal, f, { columnas: 'id,estado,urgencia,fecha_recepcion,primera_respuesta_at' }),
    feriados(),
  ])
  const horas = solicitudes
    .filter((s) => s.primera_respuesta_at)
    .map((s) => minutosHabilesEntre(Date.parse(s.fecha_recepcion), Date.parse(s.primera_respuesta_at!), fer) / 60)
  return {
    citas,
    asignacion: await tiempoAsignacion(transiciones),
    primera_respuesta: primeraRespuestaPorUrgencia(solicitudes, fer, c.ahora),
    primera_respuesta_general: estadistica(horas),
  }
}

// ─── Seguimiento ────────────────────────────────────────────────────────────

export type DatosSeguimiento = {
  tareas: ResumenTareas
  cierres: { total: number; por_resultado: ConteoTexto[] }
  descartes: { total: number; motivos: ConteoTexto[] }
}

export async function datosSeguimiento(personal: Personal, f: FiltrosReporte): Promise<DatosSeguimiento> {
  const c = await contextoReporte(personal, f)
  const [tareas, cierres, descartes] = await Promise.all([resumenTareasVencidas(c), leerCierres(c), leerTransiciones(c, ['descartada'])])
  return {
    tareas,
    cierres: { total: cierres.length, por_resultado: agruparTexto(cierres.map((x) => x.resultado_cierre), 5, 'Sin resultado indicado') },
    descartes: { total: descartes.length, motivos: agruparTexto(descartes.map((d) => d.motivo), 5, 'Sin motivo indicado') },
  }
}
