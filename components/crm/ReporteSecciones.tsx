import { ETIQUETA_ESTADO, type Estado } from '@/lib/crm/estados'
import { OBJETIVOS_PRIMER_CONTACTO } from '@/lib/crm/config'
import type { Conteo, ConteoTexto } from '@/lib/crm/reportes'
import type { DatosAtencion, DatosResumen, DatosSeguimiento, DatosSolicitudes } from '@/lib/crm/reportes-pestanas'
import { comparar, duracionHabitual, porcentaje, textoObjetivo, tonoATiempo } from '@/lib/crm/reportes-vista'
import Link from 'next/link'
import InfoAyuda from '@/components/crm/InfoAyuda'
import {
  AZUL, BarraApilada, DORADO, FilaIndicadores, FilasBarras, GRIS, GraficoMeses, Indicador, Tarjeta, Vacio, VERDE, num,
} from '@/components/crm/ReporteUI'

// Pestañas Resumen, Solicitudes, Atención y Seguimiento de Reportes (Server Components).

const URGENCIA: Record<string, string> = { critica: 'Crítica', alta: 'Alta', media: 'Media', ordinaria: 'Ordinaria' }
const DOS_COLUMNAS = 'grid min-w-0 gap-6 lg:grid-cols-2'
const pctTexto = (n: number | null) => (n === null ? 'Sin datos' : `${n} %`)

const filas = (conteos: Conteo[], etiqueta: (k: string) => string = (k) => k) =>
  conteos.map((c) => ({ clave: c.clave, etiqueta: etiqueta(c.clave), total: c.total }))
const filasTexto = (conteos: ConteoTexto[]) => conteos.map((c) => ({ clave: c.texto, etiqueta: c.texto, total: c.total, color: c.texto === 'Otros' ? GRIS : undefined }))

// ─── Resumen ────────────────────────────────────────────────────────────────

const AYUDA_COHORTE = 'Cuenta las solicitudes recibidas en el período que ya llegaron a cada paso. Las más recientes pueden seguir avanzando.'

export function ReporteResumen({ d, contra, resaltar }: { d: DatosResumen; contra: string; resaltar: Set<string> }) {
  const a = d.actual
  const b = d.anterior
  const embudo = [
    { clave: 'recibidas', etiqueta: 'Recibidas', total: a.recibidas, color: AZUL },
    { clave: 'propuesta', etiqueta: 'Con propuesta', total: a.con_propuesta, detalle: pctTexto(porcentaje(a.con_propuesta, a.recibidas)), color: AZUL },
    { clave: 'contratadas', etiqueta: 'Contratadas', total: a.contratadas, detalle: pctTexto(porcentaje(a.contratadas, a.recibidas)), color: DORADO },
  ]
  return (
    <div className="space-y-6">
      <FilaIndicadores cantidad={4}>
        <Indicador id="kpi-recibidas" nombre="Solicitudes recibidas" valor={num(a.recibidas)} comparacion={comparar(a.recibidas, b.recibidas, { contra, unidad: 'cantidad' })} />
        <Indicador id="kpi-contratadas" nombre="Contratadas" valor={num(a.contratadas)} ayuda={AYUDA_COHORTE}
          comparacion={comparar(a.contratadas, b.contratadas, { contra, unidad: 'cantidad' })} />
        <Indicador id="kpi-conversion" nombre="Conversión" valor={pctTexto(a.conversion)} ayuda="Contratadas sobre recibidas en el período."
          comparacion={comparar(a.conversion, b.conversion, { contra, unidad: 'puntos' })} />
        <Indicador id="kpi-a-tiempo" nombre="Contactadas en 24 h" valor={pctTexto(a.a_tiempo)}
          ayuda="De cada 100 solicitudes, a cuántas se contactó dentro del plazo: 24 horas desde que llegaron (60 minutos si son críticas). No cuentan las que aún están a tiempo ni las descartadas sin contacto."
          comparacion={comparar(a.a_tiempo, b.a_tiempo, { contra, unidad: 'puntos' })} />
      </FilaIndicadores>

      {a.recibidas === 0 ? (
        <Tarjeta id="rep-resumen-vacio" titulo="Solicitudes por mes"><Vacio>Sin solicitudes en este período</Vacio></Tarjeta>
      ) : (
        <>
          <div className="grid min-w-0 gap-6 lg:grid-cols-5">
            <Tarjeta id="rep-meses" titulo="Solicitudes por mes" ayuda={AYUDA_COHORTE} className="lg:col-span-3">
              <GraficoMeses
                etiqueta="Solicitudes por mes"
                resaltar={resaltar}
                series={[{ clave: 'recibidas', nombre: 'Recibidas', color: AZUL }, { clave: 'contratadas', nombre: 'Contratadas', color: DORADO }]}
                meses={d.meses.map((m) => ({ clave: m.clave, corto: m.corto, largo: m.largo, valores: { recibidas: m.recibidas, contratadas: m.contratadas } }))}
              />
            </Tarjeta>
            <Tarjeta id="rep-embudo" titulo="De solicitud a contrato" ayuda={AYUDA_COHORTE} className="lg:col-span-2">
              <FilasBarras filas={embudo} etiqueta="De solicitud a contrato" maximo={a.recibidas} />
            </Tarjeta>
          </div>
          <div className={DOS_COLUMNAS}>
            <Tarjeta id="rep-areas" titulo="Áreas más solicitadas">
              <FilasBarras filas={d.areas.map((x) => ({ ...x, color: x.esResto ? GRIS : DORADO }))} etiqueta="Áreas más solicitadas" />
            </Tarjeta>
            <Tarjeta id="rep-canales" titulo="Por dónde llegan">
              <FilasBarras filas={d.canales.map((x) => ({ ...x, color: x.esResto ? GRIS : AZUL }))} etiqueta="Por dónde llegan" />
            </Tarjeta>
          </div>
        </>
      )}
    </div>
  )
}

// ─── Solicitudes ────────────────────────────────────────────────────────────

export function ReporteSolicitudes({ d }: { d: DatosSolicitudes }) {
  const contactos = (
    <Tarjeta id="rep-contactos" titulo="Contactos nuevos y duplicados" ayuda="No dependen del área ni del responsable: esos filtros no los afectan.">
      <dl className="grid grid-cols-3 gap-4">
        {[
          { k: 'Contactos nuevos', v: d.contactos.nuevos },
          { k: 'Duplicados detectados', v: d.contactos.duplicados },
          { k: 'Por revisar', v: d.contactos.por_revisar },
        ].map((x) => (
          <div key={x.k} className="min-w-0">
            <dt className="font-montserrat text-xs text-[color:var(--crm-texto-sec)]">{x.k}</dt>
            <dd className="mt-1 font-cinzel text-2xl font-bold tabular-nums text-[color:var(--crm-texto)] sm:text-3xl">{num(x.v)}</dd>
          </div>
        ))}
      </dl>
    </Tarjeta>
  )
  if (d.total === 0) {
    return (
      <div className="space-y-6">
        <Tarjeta id="rep-sol-vacio" titulo="Solicitudes"><Vacio>Sin solicitudes en este período</Vacio></Tarjeta>
        {contactos}
      </div>
    )
  }
  return (
    <div className="space-y-6">
      <div className={DOS_COLUMNAS}>
        <Tarjeta id="rep-estado" titulo="Por estado actual" extra={<span className="font-montserrat text-sm tabular-nums text-[color:var(--crm-texto-sec)]">{num(d.total)}</span>}>
          <FilasBarras filas={filas(d.por_estado, (k) => ETIQUETA_ESTADO[k as Estado] ?? k)} etiqueta="Solicitudes por estado actual" />
        </Tarjeta>
        <div className="min-w-0 space-y-6">
          <Tarjeta id="rep-urgencia" titulo="Por urgencia">
            <FilasBarras filas={filas(d.por_urgencia, (k) => URGENCIA[k] ?? k)} etiqueta="Solicitudes por urgencia" color={DORADO} />
          </Tarjeta>
          {contactos}
        </div>
      </div>
      <Tarjeta id="rep-area" titulo="Por área">
        <FilasBarras filas={filas(d.por_area)} etiqueta="Solicitudes por área" color={VERDE} />
      </Tarjeta>
    </div>
  )
}

/** Los tres momentos de las solicitudes recibidas: recibida, inicio de calificación y primer contacto. */
function MomentosDeContacto({ m }: { m: DatosAtencion['momentos'] }) {
  const cifras = [
    { k: 'recibidas', nombre: 'Recibidas', valor: num(m.recibidas), ayuda: 'Solicitudes que llegaron en el período.' },
    { k: 'calificacion', nombre: 'En calificación', valor: num(m.en_calificacion), ayuda: 'De las recibidas, cuántas ya empezaron a estudiarse.' },
    { k: 'contactadas', nombre: 'Contactadas', valor: num(m.contactadas), ayuda: 'De las recibidas, cuántas ya tuvieron un contacto con el cliente: llamada, mensaje, reunión o cita atendida.' },
    { k: 'espera', nombre: 'Espera hasta calificar', valor: duracionHabitual(m.espera_calificacion_h), ayuda: 'Promedio de tiempo desde que llega la solicitud hasta que se empieza a calificar.' },
    { k: 'contacto', nombre: 'De calificar a contactar', valor: duracionHabitual(m.calificacion_contacto_h), ayuda: 'Promedio de tiempo desde que se empieza a calificar hasta el primer contacto. No incluye a quienes se contactó antes de calificar.' },
    { k: 'plazo', nombre: 'Contactadas en 24 h', valor: pctTexto(m.a_tiempo), ayuda: 'Contactadas dentro de 24 horas (60 minutos si son críticas). No cuentan las que aún están a tiempo ni las descartadas sin contacto.' },
  ]
  return (
    <>
      <Tarjeta id="rep-momentos" titulo="Del ingreso al primer contacto">
        <dl className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          {cifras.map((x) => (
            <div key={x.k} className="min-w-0">
              <dt className="flex items-center gap-2 font-montserrat text-xs text-[color:var(--crm-texto-sec)]">
                {x.nombre} <InfoAyuda id={`mom-${x.k}`} texto={x.ayuda} />
              </dt>
              <dd className="mt-1 font-cinzel text-2xl font-bold tabular-nums text-[color:var(--crm-texto)]">{x.valor}</dd>
            </div>
          ))}
        </dl>
      </Tarjeta>
      <Tarjeta id="rep-atrasadas" titulo="Esperaron más del plazo"
        ayuda="Solicitudes que pasaron más de 24 horas sin contacto (60 minutos si son críticas), ya contactadas o todavía no. No incluye las descartadas sin contacto."
        extra={<span className="font-montserrat text-sm tabular-nums text-[color:var(--crm-texto-sec)]">{num(m.atrasadas.length)}</span>}>
        {m.atrasadas.length === 0 ? (
          <Vacio>Ninguna solicitud superó el plazo</Vacio>
        ) : (
          <ul className="max-h-72 divide-y divide-[color:var(--crm-borde-tenue)] overflow-y-auto font-montserrat text-sm">
            {m.atrasadas.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                <Link href={`/admin/crm/solicitudes/${a.id}`} className="focus-gold text-gold underline-offset-2 hover:underline">{a.codigo}</Link>
                <span className="text-[color:var(--crm-texto-2)]">{URGENCIA[a.urgencia] ?? a.urgencia}</span>
                <span className="tabular-nums text-[color:var(--crm-texto)]">{Math.round(a.horas)} h de espera{a.contactada ? '' : ', sin contactar'}</span>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </>
  )
}

// ─── Atención ───────────────────────────────────────────────────────────────

export function ReporteAtencion({ d }: { d: DatosAtencion }) {
  const c = d.citas
  const pendientes = c.vigentes
  const segmentos = [
    { clave: 'atendidas', nombre: 'Atendidas', total: c.atendidas, color: VERDE },
    { clave: 'no_asistio', nombre: 'No asistió', total: c.no_asistio, color: DORADO },
    { clave: 'canceladas', nombre: 'Canceladas', total: c.canceladas, color: GRIS },
    ...(pendientes > 0 ? [{ clave: 'pendientes', nombre: 'Pendientes', total: pendientes, color: AZUL }] : []),
  ]
  const conRespuesta = d.primera_respuesta.some((f) => f.recibidas > 0)
  return (
    <div className="space-y-6">
      <div className="grid min-w-0 gap-6 lg:grid-cols-5">
        <Tarjeta id="rep-citas" titulo="Citas" className="lg:col-span-3"
          ayuda="Citas con fecha en el período. Con un responsable elegido se cuenta por el abogado de la cita."
          extra={<span className="font-montserrat text-sm tabular-nums text-[color:var(--crm-texto-sec)]">{num(c.total)}</span>}>
          {c.total === 0 ? <Vacio>Sin citas en este período</Vacio> : <BarraApilada segmentos={segmentos} etiqueta="Citas del período" />}
        </Tarjeta>
        <Tarjeta id="rep-asignacion" titulo="Tiempo de asignación" className="lg:col-span-2"
          ayuda="Tiempo habitual (mediana), en horas corridas, desde que el encargo quedó aceptado pendiente de asignación hasta que el titular lo confirmó.">
          {d.asignacion.casos === 0 ? (
            <Vacio>Ningún caso con titular confirmado en este período</Vacio>
          ) : (
            <>
              <p className="font-cinzel text-4xl font-bold tabular-nums text-[color:var(--crm-texto)]">{duracionHabitual(d.asignacion.horas.mediana)}</p>
              <p className="mt-2 font-montserrat text-xs text-[color:var(--crm-texto-sec)]">
                Tiempo habitual en {d.asignacion.casos === 1 ? '1 caso' : `${num(d.asignacion.casos)} casos`}
              </p>
            </>
          )}
        </Tarjeta>
      </div>

      <MomentosDeContacto m={d.momentos} />

      <Tarjeta id="rep-respuesta" titulo="Primer contacto por urgencia"
        ayuda="Contacto es una llamada, un mensaje, una reunión o una cita atendida. El plazo cuenta horas seguidas, incluidos fines de semana y feriados. A tiempo: contactadas dentro del plazo; no cuentan las que aún están a tiempo ni las descartadas sin contacto.">
        {!conRespuesta ? (
          <Vacio>Sin solicitudes en este período</Vacio>
        ) : (
          <div className="-mx-5 overflow-x-auto px-5 [scrollbar-color:var(--crm-borde-fuerte)_transparent] [scrollbar-width:thin] sm:-mx-6 sm:px-6">
            <table className="w-full min-w-[620px] border-collapse font-montserrat text-sm">
              <caption className="sr-only">Primer contacto por urgencia</caption>
              <thead>
                <tr className="border-b border-[color:var(--crm-borde)] text-left text-xs text-[color:var(--crm-texto-sec)]">
                  <th scope="col" className="py-2 pr-4 font-medium">Urgencia</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Recibidas</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Tiempo habitual</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Plazo</th>
                  <th scope="col" className="py-2 font-medium">A tiempo</th>
                </tr>
              </thead>
              <tbody>
                {d.primera_respuesta.map((f) => {
                  const pct = porcentaje(f.cumplidas, f.cumplidas + f.incumplidas)
                  const color = tonoATiempo(pct) === 'verde' ? VERDE : DORADO
                  return (
                    <tr key={f.urgencia} className="border-b border-[color:var(--crm-borde-tenue)] last:border-0">
                      <th scope="row" className="py-3 pr-4 text-left font-medium text-[color:var(--crm-texto)]">{URGENCIA[f.urgencia] ?? f.urgencia}</th>
                      <td className="py-3 pr-4 tabular-nums text-[color:var(--crm-texto-2)]">{num(f.recibidas)}</td>
                      <td className="py-3 pr-4 text-[color:var(--crm-texto-2)]">{f.horas.n === 0 ? 'Sin datos' : duracionHabitual(f.horas.mediana)}</td>
                      <td className="py-3 pr-4 text-[color:var(--crm-texto-2)]">{textoObjetivo(OBJETIVOS_PRIMER_CONTACTO[f.urgencia as keyof typeof OBJETIVOS_PRIMER_CONTACTO])}</td>
                      <td className="py-3">
                        {pct === null ? (
                          <span className="text-[color:var(--crm-texto-sec)]">Sin datos</span>
                        ) : (
                          <div className="flex items-center gap-3">
                            <div role="img" aria-label={`A tiempo: ${pct} %`} className="h-1.5 w-24 shrink-0 rounded-full bg-[var(--crm-borde)]">
                              <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
                            </div>
                            <span className="tabular-nums text-[color:var(--crm-texto)]">{pct} %</span>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Tarjeta>
    </div>
  )
}

// ─── Seguimiento ────────────────────────────────────────────────────────────

export function ReporteSeguimiento({ d }: { d: DatosSeguimiento }) {
  const t = d.tareas
  return (
    <div className="space-y-6">
      <Tarjeta id="rep-tareas" titulo="Tareas" ayuda="Tareas de casos cuyo vencimiento cae en el período y ya pasó.">
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { k: 'Vencidas sin completar', v: t.vencidas_pendientes, rojo: t.vencidas_pendientes > 0 },
            { k: 'De ellas, plazos jurídicos', v: t.plazos_juridicos_vencidos, rojo: t.plazos_juridicos_vencidos > 0 },
            { k: 'Completadas después de vencer', v: t.completadas_tarde, rojo: false },
          ].map((x) => (
            <div key={x.k} className="min-w-0">
              <dt className="font-montserrat text-xs text-[color:var(--crm-texto-sec)]">{x.k}</dt>
              <dd className={`mt-1 font-cinzel text-3xl font-bold tabular-nums ${x.rojo ? 'text-[color:var(--crm-peligro)]' : 'text-[color:var(--crm-texto)]'}`}>{num(x.v)}</dd>
            </div>
          ))}
        </dl>
      </Tarjeta>
      <div className={DOS_COLUMNAS}>
        <Tarjeta id="rep-cierres" titulo="Cierres por resultado"
          ayuda="Cerrar un caso no significa que haya salido bien: se muestra el resultado escrito al cerrarlo. Los textos se agrupan sin distinguir mayúsculas, tildes ni espacios repetidos."
          extra={<span className="font-montserrat text-sm tabular-nums text-[color:var(--crm-texto-sec)]">{num(d.cierres.total)}</span>}>
          {d.cierres.total === 0 ? <Vacio>Sin casos cerrados en este período</Vacio> : <FilasBarras filas={filasTexto(d.cierres.por_resultado)} etiqueta="Cierres por resultado" color={VERDE} />}
        </Tarjeta>
        <Tarjeta id="rep-descartes" titulo="Motivos de descarte"
          ayuda="Solicitudes descartadas dentro del período. Los motivos se agrupan sin distinguir mayúsculas, tildes ni espacios repetidos."
          extra={<span className="font-montserrat text-sm tabular-nums text-[color:var(--crm-texto-sec)]">{num(d.descartes.total)}</span>}>
          {d.descartes.total === 0 ? <Vacio>Sin solicitudes descartadas en este período</Vacio> : <FilasBarras filas={filasTexto(d.descartes.motivos)} etiqueta="Motivos de descarte" color={DORADO} />}
        </Tarjeta>
      </div>
    </div>
  )
}
