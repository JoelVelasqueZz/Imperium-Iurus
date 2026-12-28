import type { ReactNode } from 'react'
import type { DatosGestion } from '@/lib/crm/exportar'
import type { FilaEquipo, DatosPersona } from '@/lib/crm/reportes-equipo'
import { ROL_LABEL, type Rol } from '@/lib/crm/roles'
import { compararPdf, horasAlMinuto, ocupacionPct } from '@/lib/crm/exportar-vista'
import { duracionHabitual, fechaCortaReporte, ocupacionEquipo, porcentaje, type PeriodoResuelto } from '@/lib/crm/reportes-vista'

// Plantillas del PDF (página /admin/crm/reportes/imprimir): Server Components con estilos propios para papel,
// fondo blanco y la paleta del documento. El navegador genera el PDF con «Guardar como PDF».

const AZUL = '#2F64D6'
const DORADO = '#A8781E'
const VERDE = '#1F8A63'
const ROJO = '#B23A2B'

const num = (n: number) => n.toLocaleString('es-EC')
const pct = (n: number | null) => (n === null ? 'Sin datos' : `${n} %`)
const rolTexto = (rol: string) => ROL_LABEL[rol as Rol] ?? rol

/** Tiempos con la regla única de las exportaciones (minutosRedondeados). */
const horasAlMinutoONull = (h: number | null) => (h === null ? null : horasAlMinuto(h))

export const PIE_CONFIDENCIAL = 'Confidencial. Uso interno del despacho.'

/**
 * Estilos de la página. El pie va en los márgenes de @page (abajo a la izquierda «Confidencial…», a la derecha
 * «Página N de M»), nunca en un elemento fijo que pueda tapar la última línea. Donde el navegador no dibuja esos
 * márgenes, el texto confidencial sale una sola vez al final del documento (`.imp-pie-final`); BarraImpresion
 * marca `<html data-margenes="si">` cuando sí los dibuja y entonces ese párrafo se oculta al imprimir.
 * Los tres márgenes de arriba se declaran vacíos: así Chrome no dibuja su encabezado (fecha y título de la
 * pestaña) aunque la casilla «Encabezados y pies de página» esté marcada.
 */
export function estilosImpresion(orientacion: 'portrait' | 'landscape'): string {
  const ancho = orientacion === 'portrait' ? '210mm' : '297mm'
  return `
@page {
  size: A4 ${orientacion};
  margin: 14mm 14mm 16mm 14mm;
  @top-left { content: ""; }
  @top-center { content: ""; }
  @top-right { content: ""; }
  @bottom-left { content: "${PIE_CONFIDENCIAL}"; font-family: var(--font-montserrat), sans-serif; font-size: 7.5pt; color: #5B667A; }
  @bottom-right { content: "Página " counter(page) " de " counter(pages); font-family: var(--font-montserrat), sans-serif; font-size: 7.5pt; color: #5B667A; }
}
html, body { background: #EEF1F5 !important; }
body { color: #1E2A3E; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.imp { font-family: var(--font-montserrat), sans-serif; color: #1E2A3E; font-size: 9.5pt; line-height: 1.4; }
.imp * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.imp-hoja { background: #FFFFFF; width: ${ancho}; max-width: 100%; margin: 0 auto 32px; padding: 14mm; box-shadow: 0 2px 12px rgba(30,42,62,.12); }
.imp-barra { position: sticky; top: 0; z-index: 10; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 12px 20px; padding: 12px 16px; margin-bottom: 24px; background: #FFFFFF; border-bottom: 1px solid #D9DEE7; font-family: var(--font-montserrat), sans-serif; font-size: 13px; color: #5B667A; }
.imp-boton { display: inline-flex; align-items: center; height: 38px; padding: 0 20px; border: 0; border-radius: 999px; background: #A8862F; color: #FFFFFF; font: inherit; font-weight: 600; cursor: pointer; }
.imp-boton:hover { background: #8E7126; }
.imp-boton:focus-visible { outline: 2px solid #1E2A3E; outline-offset: 2px; }
.imp-cabecera { display: flex; justify-content: space-between; gap: 16px; padding-bottom: 10px; border-bottom: 2px solid #A8862F; margin-bottom: 16px; }
.imp-marca { font-family: var(--font-cinzel), serif; font-weight: 700; letter-spacing: .28em; font-size: 10pt; color: #A8862F; margin: 0; }
.imp-titulo { font-family: var(--font-montserrat), sans-serif; font-weight: 700; font-size: 16pt; margin: 6px 0 2px; color: #1E2A3E; }
.imp-periodo { margin: 0; font-size: 10pt; color: #1E2A3E; }
.imp-meta { text-align: right; font-size: 7.5pt; color: #5B667A; max-width: 48%; }
.imp-meta p { margin: 0 0 2px; }
.imp-kpis { display: grid; gap: 8px; margin-bottom: 14px; }
.imp-kpi { border: 1px solid #D9DEE7; border-radius: 6px; padding: 8px 10px; break-inside: avoid; }
.imp-kpi-nombre { margin: 0; font-size: 7.5pt; color: #5B667A; }
.imp-kpi-valor { margin: 4px 0 2px; font-family: var(--font-cinzel), serif; font-weight: 700; font-size: 17pt; line-height: 1.1; color: #1E2A3E; }
.imp-kpi-texto { margin: 4px 0 2px; font-size: 10pt; color: #5B667A; }
.imp-kpi-detalle { margin: 0; font-size: 7.5pt; color: #5B667A; }
.imp-seccion { margin-bottom: 14px; break-inside: avoid; }
.imp-seccion h2 { font-size: 10.5pt; font-weight: 700; margin: 0 0 8px; padding-bottom: 4px; border-bottom: 1px solid #D9DEE7; color: #1E2A3E; }
.imp-dos { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.imp-leyenda { display: flex; gap: 16px; margin: 0 0 6px; padding: 0; list-style: none; font-size: 7.5pt; color: #5B667A; }
.imp-leyenda span { display: inline-block; width: 9px; height: 9px; border-radius: 2px; margin-right: 5px; vertical-align: -1px; }
.imp-grafico { display: flex; align-items: flex-end; gap: 10px; height: 130px; border-bottom: 1px solid #D9DEE7; }
.imp-mes { flex: 1; display: flex; align-items: flex-end; justify-content: center; gap: 4px; height: 100%; }
.imp-col { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 100%; width: 22px; }
.imp-valor { font-size: 7pt; color: #1E2A3E; margin-bottom: 2px; font-variant-numeric: tabular-nums; }
.imp-bar { width: 100%; border-radius: 2px 2px 0 0; }
.imp-meses { display: flex; gap: 10px; margin-top: 4px; }
.imp-meses span { flex: 1; text-align: center; font-size: 7.5pt; color: #5B667A; }
.imp-meses span.imp-actual { color: #1E2A3E; font-weight: 600; }
.imp-embudo { display: grid; grid-template-columns: 110px 1fr 90px; align-items: center; gap: 6px 10px; }
.imp-embudo-pista { height: 10px; background: #EEF1F5; border-radius: 2px; }
.imp-embudo-barra { height: 100%; border-radius: 2px; }
.imp-embudo-cifra { text-align: right; font-variant-numeric: tabular-nums; }
.imp-tabla { width: 100%; border-collapse: collapse; font-size: 8.5pt; }
.imp-tabla thead { display: table-header-group; }
.imp-tabla tr { break-inside: avoid; }
.imp-tabla th { text-align: left; font-weight: 600; font-size: 7.5pt; color: #5B667A; padding: 5px 6px; border-bottom: 1px solid #D9DEE7; }
.imp-tabla td { padding: 5px 6px; border-bottom: 1px solid #D9DEE7; vertical-align: top; }
.imp-tabla .imp-num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.imp-tabla tbody tr:nth-child(even) td { background: #F7F8FA; }
.imp-tabla tr.imp-total td { font-weight: 700; background: #FFFFFF; border-top: 1.5px solid #1E2A3E; }
.imp-rojo { color: ${ROJO}; font-weight: 600; }
.imp-nota { font-size: 7.5pt; color: #5B667A; margin: 6px 0 0; }
.imp-vacio { font-size: 8.5pt; color: #5B667A; margin: 0; }
.imp-error { max-width: 640px; margin: 48px auto; padding: 16px 20px; background: #FFFFFF; border: 1px solid #E3B7B0; border-left: 4px solid ${ROJO}; border-radius: 6px; font-family: var(--font-montserrat), sans-serif; font-size: 14px; color: #1E2A3E; }
.imp-pie-final { margin: 18px 0 0; padding-top: 6px; border-top: 1px solid #D9DEE7; font-size: 7.5pt; color: #5B667A; }
@media print {
  html, body { background: #FFFFFF !important; }
  .imp-barra { display: none !important; }
  .imp-hoja { width: auto; margin: 0; padding: 0; box-shadow: none; }
  html[data-margenes="si"] .imp-pie-final { display: none; }
}
`
}

// ─── Piezas comunes ─────────────────────────────────────────────────────────

/** `filtros` null: sin línea de filtros (la ficha de una persona). */
export type Encabezado = { titulo: string; periodo: string; filtros: string | null; generado: string; por: string }

export function Hoja({ encabezado, children }: { encabezado: Encabezado; children: ReactNode }) {
  return (
    <article className="imp-hoja">
      <header className="imp-cabecera">
        <div>
          <p className="imp-marca">IMPERIUM IURIS</p>
          <h1 className="imp-titulo">{encabezado.titulo}</h1>
          <p className="imp-periodo">{encabezado.periodo}</p>
        </div>
        <div className="imp-meta">
          {encabezado.filtros && <p>{encabezado.filtros}</p>}
          <p>Generado el {encabezado.generado}</p>
          <p>Por: {encabezado.por}</p>
        </div>
      </header>
      {children}
      <p className="imp-pie-final">{PIE_CONFIDENCIAL}</p>
    </article>
  )
}

function Kpis({ columnas, children }: { columnas: number; children: ReactNode }) {
  return <div className="imp-kpis" style={{ gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))` }}>{children}</div>
}

function Kpi({ nombre, valor, detalle }: { nombre: string; valor: string; detalle?: string }) {
  return (
    <div className="imp-kpi">
      <p className="imp-kpi-nombre">{nombre}</p>
      <p className={/^\d/.test(valor) ? 'imp-kpi-valor' : 'imp-kpi-texto'}>{valor}</p>
      {detalle && <p className="imp-kpi-detalle">{detalle}</p>}
    </div>
  )
}

/** `partible`: secciones con tablas largas, que pueden seguir en la página siguiente (repiten el thead). */
function Seccion({ titulo, children, partible = false }: { titulo: string; children: ReactNode; partible?: boolean }) {
  return (
    <section className="imp-seccion" style={partible ? { breakInside: 'auto' } : undefined}>
      <h2>{titulo}</h2>
      {children}
    </section>
  )
}

type SerieImp = { clave: string; nombre: string; color: string }
type MesImp = { clave: string; corto: string; largo: string; valores: Record<string, number> }

/** Barras agrupadas por mes con el valor encima de cada barra y leyenda. */
function GraficoMesesImp({ meses, series, resaltar, etiqueta }: { meses: MesImp[]; series: SerieImp[]; resaltar: Set<string>; etiqueta: string }) {
  const max = Math.max(1, ...meses.flatMap((m) => series.map((s) => m.valores[s.clave] ?? 0)))
  return (
    <div role="img" aria-label={`${etiqueta}: ${meses.map((m) => `${m.largo}, ${series.map((s) => `${s.nombre.toLowerCase()} ${m.valores[s.clave] ?? 0}`).join(' y ')}`).join('; ')}`}>
      <ul className="imp-leyenda" aria-hidden="true">
        {series.map((s) => <li key={s.clave}><span style={{ background: s.color }} />{s.nombre}</li>)}
      </ul>
      <div className="imp-grafico" aria-hidden="true">
        {meses.map((m) => (
          <div key={m.clave} className="imp-mes">
            {series.map((s) => {
              const v = m.valores[s.clave] ?? 0
              return (
                <div key={s.clave} className="imp-col">
                  <span className="imp-valor">{num(v)}</span>
                  <div className="imp-bar" style={{ height: `${(v / max) * 82}%`, minHeight: v > 0 ? 2 : 0, background: s.color }} />
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <div className="imp-meses" aria-hidden="true">
        {meses.map((m) => <span key={m.clave} className={resaltar.has(m.clave) ? 'imp-actual' : undefined}>{m.corto}</span>)}
      </div>
    </div>
  )
}

function TablaTop({ titulo, filas, total }: { titulo: string; filas: { clave: string; etiqueta: string; total: number }[]; total: number }) {
  return (
    <Seccion titulo={titulo}>
      {filas.length === 0 ? <p className="imp-vacio">Sin solicitudes en este período</p> : (
        <table className="imp-tabla">
          <thead><tr><th scope="col">Nombre</th><th scope="col" className="imp-num">Solicitudes</th><th scope="col" className="imp-num">%</th></tr></thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.clave}><td>{f.etiqueta}</td><td className="imp-num">{num(f.total)}</td><td className="imp-num">{pct(porcentaje(f.total, total))}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </Seccion>
  )
}

// ─── 4a. Reporte de gestión ─────────────────────────────────────────────────

export function PdfGestion({ d, periodo, resaltar }: { d: DatosGestion; periodo: PeriodoResuelto; resaltar: Set<string> }) {
  const a = d.resumen.actual
  const b = d.resumen.anterior
  const o = { contra: periodo.contra, frente: periodo.frente }
  const ia = d.indicadores.actual
  const ib = d.indicadores.anterior
  const embudo = [
    { clave: 'recibidas', nombre: 'Recibidas', total: a.recibidas, color: AZUL },
    { clave: 'propuesta', nombre: 'Con propuesta', total: a.con_propuesta, color: DORADO },
    { clave: 'contratadas', nombre: 'Contratadas', total: a.contratadas, color: VERDE },
  ]
  const filasAtencion: { nombre: string; actual: string; anterior: string }[] = [
    { nombre: 'Citas atendidas', actual: num(ia.citas_atendidas), anterior: num(ib.citas_atendidas) },
    { nombre: 'Llegaron a calificación', actual: num(ia.en_calificacion), anterior: num(ib.en_calificacion) },
    { nombre: 'Contactadas', actual: num(ia.contactadas), anterior: num(ib.contactadas) },
    { nombre: 'Espera promedio hasta calificar', actual: duracionHabitual(horasAlMinutoONull(ia.espera_calificacion_h)), anterior: duracionHabitual(horasAlMinutoONull(ib.espera_calificacion_h)) },
    { nombre: 'Promedio de calificación a primer contacto', actual: duracionHabitual(horasAlMinutoONull(ia.calificacion_contacto_h)), anterior: duracionHabitual(horasAlMinutoONull(ib.calificacion_contacto_h)) },
    { nombre: 'Tiempo habitual de asignación', actual: duracionHabitual(horasAlMinutoONull(ia.asignacion_h)), anterior: duracionHabitual(horasAlMinutoONull(ib.asignacion_h)) },
    { nombre: 'Tareas vencidas sin completar', actual: num(ia.tareas_vencidas), anterior: num(ib.tareas_vencidas) },
    { nombre: 'Casos cerrados', actual: num(ia.cierres), anterior: num(ib.cierres) },
    { nombre: 'Solicitudes descartadas', actual: num(ia.descartes), anterior: num(ib.descartes) },
  ]
  return (
    <>
      <Kpis columnas={4}>
        <Kpi nombre="Solicitudes recibidas" valor={num(a.recibidas)} detalle={compararPdf(a.recibidas, b.recibidas, { ...o, unidad: 'cantidad' })} />
        <Kpi nombre="Contratadas" valor={num(a.contratadas)} detalle={compararPdf(a.contratadas, b.contratadas, { ...o, unidad: 'cantidad' })} />
        <Kpi nombre="Conversión" valor={pct(a.conversion)} detalle={compararPdf(a.conversion, b.conversion, { ...o, unidad: 'puntos' })} />
        <Kpi nombre="Contactadas en 24 h" valor={pct(a.a_tiempo)} detalle={compararPdf(a.a_tiempo, b.a_tiempo, { ...o, unidad: 'puntos' })} />
      </Kpis>

      <Seccion titulo="Solicitudes por mes">
        <GraficoMesesImp
          etiqueta="Solicitudes por mes"
          resaltar={resaltar}
          series={[{ clave: 'recibidas', nombre: 'Recibidas', color: AZUL }, { clave: 'contratadas', nombre: 'Contratadas', color: DORADO }]}
          meses={d.resumen.meses.map((m) => ({ clave: m.clave, corto: m.corto, largo: m.largo, valores: { recibidas: m.recibidas, contratadas: m.contratadas } }))}
        />
      </Seccion>

      <Seccion titulo="De solicitud a contrato">
        <div className="imp-embudo" role="img" aria-label={`De solicitud a contrato: ${embudo.map((e) => `${e.nombre} ${e.total}`).join(', ')}`}>
          {embudo.map((e) => (
            <EmbudoFila key={e.clave} nombre={e.nombre} total={e.total} base={a.recibidas} color={e.color} />
          ))}
        </div>
        <p className="imp-nota">Cuenta las solicitudes recibidas en el período que ya llegaron a cada paso. Las más recientes pueden seguir avanzando.</p>
      </Seccion>

      <div className="imp-dos">
        <TablaTop titulo="Áreas más solicitadas" filas={d.resumen.areas} total={a.recibidas} />
        <TablaTop titulo="Canales de llegada" filas={d.resumen.canales} total={a.recibidas} />
      </div>

      <Seccion titulo="Atención y seguimiento">
        <table className="imp-tabla">
          <thead><tr><th scope="col">Indicador</th><th scope="col" className="imp-num">Período</th><th scope="col" className="imp-num">Período anterior</th></tr></thead>
          <tbody>
            {filasAtencion.map((f) => (
              <tr key={f.nombre}><td>{f.nombre}</td><td className="imp-num">{f.actual}</td><td className="imp-num">{f.anterior}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="imp-nota">Contacto: llamada, mensaje, reunión o cita atendida. El plazo es de 24 horas seguidas (60 minutos en las críticas). El promedio de calificación a contacto no incluye a quienes se contactó antes de calificar.</p>
      </Seccion>

      <Seccion titulo="Esperaron más del plazo" partible>
        {d.atencion.actual.momentos.atrasadas.length === 0 ? (
          <p className="imp-nota">Ninguna solicitud superó el plazo.</p>
        ) : (
          <table className="imp-tabla">
            <thead><tr><th scope="col">Código</th><th scope="col">Ya contactada</th><th scope="col" className="imp-num">Horas de espera</th></tr></thead>
            <tbody>
              {d.atencion.actual.momentos.atrasadas.map((a) => (
                <tr key={a.id}><td>{a.codigo}</td><td>{a.contactada ? 'Sí' : 'No'}</td><td className="imp-num">{num(Math.round(a.horas))}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </Seccion>
    </>
  )
}

function EmbudoFila({ nombre, total, base, color }: { nombre: string; total: number; base: number; color: string }) {
  const p = porcentaje(total, base)
  return (
    <>
      <span>{nombre}</span>
      <div className="imp-embudo-pista"><div className="imp-embudo-barra" style={{ width: `${base > 0 ? (total / base) * 100 : 0}%`, background: color }} /></div>
      <span className="imp-embudo-cifra">{num(total)} ({pct(p)})</span>
    </>
  )
}

// ─── 4b. Reporte del equipo ─────────────────────────────────────────────────

export function PdfEquipo({ filas }: { filas: FilaEquipo[] }) {
  const orden = [...filas].sort((x, y) => x.nombre.localeCompare(y.nombre, 'es'))
  const ocupacion = ocupacionEquipo(filas)
  const suma = (k: 'asignados' | 'cerrados' | 'activos' | 'citasAtendidas' | 'tareasVencidas') => filas.reduce((s, f) => s + f[k], 0)
  const capacidadTotal = filas.reduce((s, f) => s + (f.capacidad ?? 0), 0)
  return (
    <>
      <Kpis columnas={4}>
        <Kpi nombre="Casos asignados" valor={num(suma('asignados'))} />
        <Kpi nombre="Casos cerrados" valor={num(suma('cerrados'))} />
        <Kpi nombre="Ocupación del equipo" valor={ocupacion.posibles === 0 ? 'Sin límite definido' : pct(ocupacion.pct ?? 0)}
          detalle={ocupacion.posibles > 0 ? `${num(ocupacion.activos)} casos activos de ${num(ocupacion.posibles)} posibles` : undefined} />
        <Kpi nombre="Tareas vencidas" valor={num(suma('tareasVencidas'))} />
      </Kpis>

      <Seccion titulo="Rendimiento por persona" partible>
        {orden.length === 0 ? <p className="imp-vacio">No hay asociados ni externos activos</p> : (
          <table className="imp-tabla">
            <thead>
              <tr>
                <th scope="col">Persona</th><th scope="col">Rol</th><th scope="col" className="imp-num">Asignados</th>
                <th scope="col" className="imp-num">Cerrados</th><th scope="col" className="imp-num">Activos hoy</th>
                <th scope="col" className="imp-num">Capacidad</th><th scope="col" className="imp-num">Ocupación</th>
                <th scope="col" className="imp-num">Citas atendidas</th><th scope="col" className="imp-num">Tareas vencidas</th>
                <th scope="col">Materia principal</th>
              </tr>
            </thead>
            <tbody>
              {orden.map((f) => {
                const oc = ocupacionPct(f.activos, f.capacidad)
                return (
                  <tr key={f.id}>
                    <td>{f.nombre}</td>
                    <td>{rolTexto(f.rol)}</td>
                    <td className="imp-num">{num(f.asignados)}</td>
                    <td className="imp-num">{num(f.cerrados)}</td>
                    <td className="imp-num">{num(f.activos)}</td>
                    <td className="imp-num">{f.capacidad ? num(f.capacidad) : 'Sin límite'}</td>
                    <td className="imp-num">{oc === null ? 'Sin límite' : `${oc} %`}</td>
                    <td className="imp-num">{num(f.citasAtendidas)}</td>
                    <td className={`imp-num${f.tareasVencidas > 0 ? ' imp-rojo' : ''}`}>{num(f.tareasVencidas)}</td>
                    <td>{f.materia ?? 'Sin casos activos'}</td>
                  </tr>
                )
              })}
              <tr className="imp-total">
                <td>Total</td>
                <td />
                <td className="imp-num">{num(suma('asignados'))}</td>
                <td className="imp-num">{num(suma('cerrados'))}</td>
                <td className="imp-num">{num(suma('activos'))}</td>
                <td className="imp-num">{capacidadTotal > 0 ? num(capacidadTotal) : 'Sin límite'}</td>
                <td className="imp-num">{ocupacion.pct === null ? 'Sin límite' : `${ocupacion.pct} %`}</td>
                <td className="imp-num">{num(suma('citasAtendidas'))}</td>
                <td className={`imp-num${suma('tareasVencidas') > 0 ? ' imp-rojo' : ''}`}>{num(suma('tareasVencidas'))}</td>
                <td />
              </tr>
            </tbody>
          </table>
        )}
        <p className="imp-nota">Asignados, cerrados y citas: dentro del período. Activos y capacidad: al momento de generar el reporte.</p>
      </Seccion>
    </>
  )
}

// ─── 4c. Ficha de una persona ───────────────────────────────────────────────

export function PdfPersona({ d, resaltar, ahora }: { d: DatosPersona; resaltar: Set<string>; ahora: Date }) {
  const p = d.persona
  const oc = ocupacionPct(d.activos, p.capacidad)
  return (
    <>
      <p style={{ margin: '0 0 12px', fontSize: '10pt' }}>
        <strong>{rolTexto(p.rol)}{p.activo ? '' : ', inactivo'}</strong>
        {p.areas.length > 0 ? `. Áreas: ${p.areas.join(', ')}` : ''}
      </p>

      <Kpis columnas={5}>
        <Kpi nombre="Casos asignados" valor={num(d.asignados)} />
        <Kpi nombre="Casos cerrados" valor={num(d.cerrados)} />
        <Kpi nombre="Carga actual" valor={p.capacidad ? `${num(d.activos)} / ${num(p.capacidad)}` : num(d.activos)}
          detalle={oc === null ? 'Sin límite' : `${oc} % de su capacidad`} />
        <Kpi nombre="Citas atendidas" valor={d.citasConcluidas === 0 ? 'Sin citas' : `${num(d.citasAtendidas)} de ${num(d.citasConcluidas)}`} />
        <Kpi nombre="Tareas a tiempo" valor={pct(d.tareasATiempo)} />
      </Kpis>

      <div className="imp-dos">
        <Seccion titulo="Casos por mes">
          <GraficoMesesImp
            etiqueta="Casos por mes"
            resaltar={resaltar}
            series={[{ clave: 'asignados', nombre: 'Asignados', color: AZUL }, { clave: 'cerrados', nombre: 'Cerrados', color: DORADO }]}
            meses={d.meses.map((m) => ({ clave: m.clave, corto: m.corto, largo: m.largo, valores: { asignados: m.asignados, cerrados: m.cerrados } }))}
          />
        </Seccion>
        <Seccion titulo="Sus materias">
          {d.materias.length === 0 ? <p className="imp-vacio">Sin casos activos</p> : (
            <table className="imp-tabla">
              <thead><tr><th scope="col">Materia</th><th scope="col" className="imp-num">Casos</th><th scope="col" className="imp-num">%</th></tr></thead>
              <tbody>
                {d.materias.map((m) => (
                  <tr key={m.nombre}><td>{m.nombre}</td><td className="imp-num">{num(m.total)}</td><td className="imp-num">{pct(porcentaje(m.total, d.activos))}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </Seccion>
      </div>

      <section className="imp-seccion" style={{ breakInside: 'auto' }}>
        <h2>Casos activos ({num(d.totalCasos)})</h2>
        {d.casos.length === 0 ? <p className="imp-vacio">Sin casos activos</p> : (
          <table className="imp-tabla">
            <thead>
              <tr><th scope="col">Código</th><th scope="col">Materia</th><th scope="col">Estado</th><th scope="col">Asignado</th><th scope="col">Próximo plazo</th></tr>
            </thead>
            <tbody>
              {d.casos.map((c) => (
                <tr key={c.id}>
                  <td>{c.codigo}</td>
                  <td>{c.materia}</td>
                  <td>{c.estado}</td>
                  <td>{c.asignada_at ? fechaCortaReporte(c.asignada_at) : 'Sin fecha'}</td>
                  <td>
                    {!c.proximo_plazo ? 'Sin plazos'
                      : Date.parse(c.proximo_plazo) < ahora.getTime()
                        ? <span className="imp-rojo">{fechaCortaReporte(c.proximo_plazo)} (vencido)</span>
                        : fechaCortaReporte(c.proximo_plazo)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  )
}
