import Link from 'next/link'
import { ROL_LABEL, type Rol } from '@/lib/crm/roles'
import type { DatosEquipo, DatosPersona } from '@/lib/crm/reportes-equipo'
import {
  cargaVista, fechaCortaReporte, iniciales, ocupacionEquipo, ordenarEquipo, porcentaje, siguienteOrden, tonoPlazo,
  type ColumnaOrden, type Orden, type TonoCarga, type TonoPlazo,
} from '@/lib/crm/reportes-vista'
import { AZUL, DORADO, FilaIndicadores, FilasBarras, GraficoMeses, Indicador, Tarjeta, Vacio, VERDE, num } from '@/components/crm/ReporteUI'

// Pestaña Equipo y ficha de una persona (solo Dirección; la página lo comprueba antes de calcular nada).

const COLOR_CARGA: Record<TonoCarga, string> = { normal: VERDE, alta: DORADO, limite: 'var(--crm-peligro)' }
const COLOR_PLAZO: Record<TonoPlazo, string> = { vencido: 'text-[color:var(--crm-peligro)]', pronto: 'text-gold', normal: 'text-[color:var(--crm-texto-2)]' }
const rolTexto = (rol: string) => ROL_LABEL[rol as Rol] ?? rol
const citasTexto = (atendidas: number, concluidas: number) => (concluidas === 0 ? 'Sin citas' : `${num(atendidas)} de ${num(concluidas)}`)

function Avatar({ nombres, apellidos, grande = false }: { nombres: string; apellidos: string; grande?: boolean }) {
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full border border-gold font-montserrat font-semibold text-gold ${grande ? 'h-14 w-14 text-lg' : 'h-9 w-9 text-xs'}`}>
      {iniciales(nombres, apellidos)}
    </span>
  )
}

function Carga({ activos, capacidad }: { activos: number; capacidad: number | null }) {
  const c = cargaVista(activos, capacidad)
  if (!c) return <span className="text-[color:var(--crm-texto-2)]">{num(activos)} {activos === 1 ? 'activo' : 'activos'}, sin límite</span>
  return (
    <div className="flex items-center gap-3">
      <div role="img" aria-label={`Carga: ${activos} de ${capacidad} casos, ${c.pct} %`} className="h-1.5 w-20 shrink-0 rounded-full bg-[var(--crm-borde)]">
        <div className="h-full rounded-full" style={{ width: `${c.ancho}%`, backgroundColor: COLOR_CARGA[c.tono] }} />
      </div>
      <span className="tabular-nums text-[color:var(--crm-texto)]">{num(activos)} / {num(capacidad ?? 0)}</span>
    </div>
  )
}

// ─── Pestaña Equipo ─────────────────────────────────────────────────────────

const COLUMNAS: { clave: ColumnaOrden | null; nombre: string }[] = [
  { clave: 'nombre', nombre: 'Persona' },
  { clave: 'asignados', nombre: 'Asignados' },
  { clave: 'cerrados', nombre: 'Cerrados' },
  { clave: 'carga', nombre: 'Carga actual' },
  { clave: 'citas', nombre: 'Citas atendidas' },
  { clave: 'vencidas', nombre: 'Tareas vencidas' },
  { clave: null, nombre: 'Materia principal' },
]

export function ReporteEquipo({ d, orden, hrefOrden, hrefPersona }: {
  d: DatosEquipo
  orden: Orden
  hrefOrden: (valor: string) => string
  hrefPersona: (id: string) => string
}) {
  const filas = ordenarEquipo(d.filas, orden)
  const ocupacion = ocupacionEquipo(d.filas)
  const vencidas = d.filas.reduce((s, f) => s + f.tareasVencidas, 0)
  return (
    <div className="space-y-6">
      <FilaIndicadores cantidad={4}>
        <Indicador id="kpi-asignados" nombre="Casos asignados" valor={num(d.filas.reduce((s, f) => s + f.asignados, 0))}
          ayuda="Casos asignados como titular en el período (asignación aprobada por Dirección)." />
        <Indicador id="kpi-cerrados" nombre="Casos cerrados" valor={num(d.filas.reduce((s, f) => s + f.cerrados, 0))}
          ayuda="Casos cerrados en el período; cada uno cuenta para su último titular." />
        <Indicador id="kpi-ocupacion" nombre="Ocupación del equipo" valor={ocupacion.posibles === 0 ? 'Sin límite definido' : `${ocupacion.pct ?? 0} %`}
          detalle={ocupacion.posibles > 0 ? `${num(ocupacion.activos)} casos activos de ${num(ocupacion.posibles)} posibles` : undefined}
          ayuda="Casos activos hoy como titular sobre la capacidad máxima. Solo cuenta a quien tiene una capacidad definida: quien no tiene límite no entra." />
        <Indicador id="kpi-vencidas" nombre="Tareas vencidas" valor={num(vencidas)} alerta={vencidas > 0}
          ayuda="Tareas pendientes ya vencidas hoy de las personas de la tabla. No depende del período." />
      </FilaIndicadores>

      <Tarjeta id="rep-rendimiento" titulo="Rendimiento por persona"
        ayuda="Asociados y externos activos. Asignados, cerrados y citas siguen el período, el área y el canal; la carga, las tareas vencidas y la materia principal son de hoy.">
        {filas.length === 0 ? (
          <Vacio>No hay asociados ni externos activos</Vacio>
        ) : (
          <>
            <div tabIndex={0} role="region" aria-label="Tabla de rendimiento por persona"
              className="focus-gold -mx-5 overflow-x-auto px-5 [scrollbar-color:var(--crm-borde-fuerte)_transparent] [scrollbar-width:thin] sm:-mx-6 sm:px-6">
              <table className="w-full min-w-[880px] border-collapse font-montserrat text-sm">
                <caption className="sr-only">Rendimiento por persona</caption>
                <thead>
                  <tr className="border-b border-[color:var(--crm-borde)] text-left text-xs text-[color:var(--crm-texto-sec)]">
                    {COLUMNAS.map((c) => {
                      const activa = c.clave !== null && orden.columna === c.clave
                      const sort = activa ? (orden.desc ? 'descending' : 'ascending') : undefined
                      return (
                        <th key={c.nombre} scope="col" aria-sort={c.clave ? (sort ?? 'none') : undefined} className="py-2 pr-4 font-medium">
                          {c.clave ? (
                            <Link href={hrefOrden(siguienteOrden(orden, c.clave))} scroll={false}
                              className={`focus-gold inline-flex items-center gap-1 hover:text-[color:var(--crm-texto)] ${activa ? 'text-[color:var(--crm-texto)]' : ''}`}>
                              {c.nombre}
                              <span aria-hidden="true" className="text-xs">{activa ? (orden.desc ? '▼' : '▲') : ''}</span>
                            </Link>
                          ) : c.nombre}
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody>
                  {filas.map((f) => (
                    <tr key={f.id} className="border-b border-[color:var(--crm-borde-tenue)] transition-colors last:border-0 hover:bg-[var(--crm-activo)]">
                      <th scope="row" className="py-3 pr-4 text-left font-normal">
                        <Link href={hrefPersona(f.id)} className="focus-gold flex items-center gap-3 rounded-md">
                          <Avatar nombres={f.nombres} apellidos={f.apellidos} />
                          <span className="min-w-0">
                            <span className="block font-semibold text-[color:var(--crm-texto)] hover:underline">{f.nombre}</span>
                            <span className="block text-xs text-[color:var(--crm-texto-sec)]">{rolTexto(f.rol)}</span>
                          </span>
                        </Link>
                      </th>
                      <td className="py-3 pr-4 tabular-nums text-[color:var(--crm-texto)]">{num(f.asignados)}</td>
                      <td className="py-3 pr-4 tabular-nums text-[color:var(--crm-texto)]">{num(f.cerrados)}</td>
                      <td className="py-3 pr-4"><Carga activos={f.activos} capacidad={f.capacidad} /></td>
                      <td className="py-3 pr-4 tabular-nums text-[color:var(--crm-texto-2)]">{citasTexto(f.citasAtendidas, f.citasConcluidas)}</td>
                      <td className={`py-3 pr-4 tabular-nums ${f.tareasVencidas > 0 ? 'font-semibold text-[color:var(--crm-peligro)]' : 'text-[color:var(--crm-texto-2)]'}`}>{num(f.tareasVencidas)}</td>
                      <td className="max-w-[200px] truncate py-3 text-[color:var(--crm-texto-2)]" title={f.materia ?? undefined}>{f.materia ?? 'Sin casos activos'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul aria-label="Colores de la carga" className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-[color:var(--crm-borde)] pt-4">
              {[
                { color: VERDE, texto: 'Menos del 85 %' },
                { color: DORADO, texto: 'De 85 a 99 %' },
                { color: 'var(--crm-peligro)', texto: '100 % o más' },
              ].map((x) => (
                <li key={x.texto} className="flex items-center gap-2 font-montserrat text-xs text-[color:var(--crm-texto-sec)]">
                  <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: x.color }} />
                  {x.texto}
                </li>
              ))}
            </ul>
          </>
        )}
      </Tarjeta>
    </div>
  )
}

// ─── Ficha de una persona ───────────────────────────────────────────────────

export function ReportePersona({ d, hoy, ahora, resaltar }: { d: DatosPersona; hoy: string; ahora: Date; resaltar: Set<string> }) {
  const p = d.persona
  const carga = cargaVista(d.activos, p.capacidad)
  return (
    <div className="space-y-6">
      <FilaIndicadores cantidad={5}>
        <Indicador id="kpi-p-asignados" nombre="Casos asignados" valor={num(d.asignados)} ayuda="Casos asignados como titular en el período." />
        <Indicador id="kpi-p-cerrados" nombre="Casos cerrados" valor={num(d.cerrados)} ayuda="Casos cerrados en el período de los que es el último titular." />
        <Indicador id="kpi-p-carga" nombre="Carga actual" valor={carga ? `${num(d.activos)} / ${num(p.capacidad ?? 0)}` : num(d.activos)}
          detalle={carga ? `${carga.pct} % de su capacidad` : 'Sin límite'} ayuda="Casos activos hoy como titular." />
        <Indicador id="kpi-p-citas" nombre="Citas atendidas" valor={citasTexto(d.citasAtendidas, d.citasConcluidas)} ayuda="Atendidas sobre concluidas (atendidas y no asistió) en el período." />
        <Indicador id="kpi-p-tareas" nombre="Tareas a tiempo" valor={d.tareasATiempo === null ? 'Sin datos' : `${d.tareasATiempo} %`}
          ayuda="Tareas suyas con vencimiento en el período, ya pasado, que se completaron antes de vencer." />
      </FilaIndicadores>

      <div className="grid min-w-0 gap-6 lg:grid-cols-5">
        <Tarjeta id="rep-p-meses" titulo="Casos por mes" className="lg:col-span-3">
          <GraficoMeses
            etiqueta="Casos por mes"
            resaltar={resaltar}
            series={[{ clave: 'asignados', nombre: 'Asignados', color: AZUL }, { clave: 'cerrados', nombre: 'Cerrados', color: DORADO }]}
            meses={d.meses.map((m) => ({ clave: m.clave, corto: m.corto, largo: m.largo, valores: { asignados: m.asignados, cerrados: m.cerrados } }))}
          />
        </Tarjeta>
        <Tarjeta id="rep-p-materias" titulo="Sus materias" className="lg:col-span-2" ayuda="Casos activos hoy como titular, por área.">
          {d.materias.length === 0 ? (
            <Vacio>Sin casos activos</Vacio>
          ) : (
            <FilasBarras etiqueta="Sus materias" color={DORADO}
              filas={d.materias.map((m) => ({ clave: m.nombre, etiqueta: m.nombre, total: m.total, detalle: `${porcentaje(m.total, d.activos)} %` }))} />
          )}
        </Tarjeta>
      </div>

      <Tarjeta id="rep-p-casos" titulo="Casos activos" extra={<span className="font-montserrat text-sm tabular-nums text-[color:var(--crm-texto-sec)]">{num(d.totalCasos)}</span>}>
        {d.casos.length === 0 ? (
          <Vacio>Sin casos activos</Vacio>
        ) : (
          <>
            <div tabIndex={0} role="region" aria-label="Tabla de casos activos"
              className="focus-gold -mx-5 overflow-x-auto px-5 [scrollbar-color:var(--crm-borde-fuerte)_transparent] [scrollbar-width:thin] sm:-mx-6 sm:px-6">
              <table className="w-full min-w-[640px] border-collapse font-montserrat text-sm">
                <caption className="sr-only">Casos activos</caption>
                <thead>
                  <tr className="border-b border-[color:var(--crm-borde)] text-left text-xs text-[color:var(--crm-texto-sec)]">
                    <th scope="col" className="py-2 pr-4 font-medium">Código</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Materia</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Estado</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Asignación</th>
                    <th scope="col" className="py-2 font-medium">Próximo plazo</th>
                  </tr>
                </thead>
                <tbody>
                  {d.casos.slice(0, 10).map((c) => (
                    <tr key={c.id} className="border-b border-[color:var(--crm-borde-tenue)] last:border-0">
                      <th scope="row" className="py-3 pr-4 text-left font-normal">
                        <Link href={`/admin/crm/solicitudes/${c.id}`} className="focus-gold font-semibold text-gold hover:underline">{c.codigo}</Link>
                      </th>
                      <td className="max-w-[220px] truncate py-3 pr-4 text-[color:var(--crm-texto-2)]" title={c.materia}>{c.materia}</td>
                      <td className="py-3 pr-4 text-[color:var(--crm-texto-2)]">{c.estado}</td>
                      <td className="py-3 pr-4 text-[color:var(--crm-texto-2)]">{c.asignada_at ? fechaCortaReporte(c.asignada_at) : 'Sin fecha'}</td>
                      <td className={`py-3 ${c.proximo_plazo ? COLOR_PLAZO[tonoPlazo(c.proximo_plazo, hoy, ahora)] : 'text-[color:var(--crm-texto-sec)]'}`}>
                        {c.proximo_plazo ? fechaCortaReporte(c.proximo_plazo) : 'Sin plazos'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4">
              <Link href={`/admin/crm/solicitudes?titular=${p.id}`} className="focus-gold font-montserrat text-sm text-gold hover:underline">Ver todos sus casos</Link>
            </p>
          </>
        )}
      </Tarjeta>
    </div>
  )
}
