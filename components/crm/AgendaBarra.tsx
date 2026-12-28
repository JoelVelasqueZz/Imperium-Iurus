import Link from 'next/link'
import { ESTADOS_LEYENDA, RELLENO_ESTADO } from '@/components/crm/EstadoCita'
import Indicador from '@/components/crm/Indicador'
import { BOTON_BARRA, CLASE_ETIQUETA, CLASE_INPUT } from '@/components/crm/estilos'

type Franja = { dia_semana: number; hora_inicio: string; hora_fin: string }

const DIA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']

/** «de lunes a viernes», «lunes y martes», «el sábado». */
function textoDias(a: number, b: number): string {
  if (a === b) return `el ${DIA[a]}`
  if (b === a + 1) return `${DIA[a]} y ${DIA[b]}`
  return `de ${DIA[a]} a ${DIA[b]}`
}

/**
 * «de lunes a viernes, 08:00 a 13:00 y 14:00 a 17:30»: junta los días consecutivos con las mismas franjas; los
 * grupos distintos van separados por punto y coma. Vacío si no hay horario.
 */
export function resumenHorario(franjas: Franja[]): string {
  const porDia = Array.from({ length: 7 }, (_, i) => {
    const partes = franjas
      .filter((f) => f.dia_semana === i + 1)
      .sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio))
      .map((f) => `${f.hora_inicio.slice(0, 5)} a ${f.hora_fin.slice(0, 5)}`)
    return partes.length <= 1 ? (partes[0] ?? '') : `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}`
  })
  const grupos: string[] = []
  let i = 0
  while (i < 7) {
    if (!porDia[i]) { i++; continue }
    let j = i
    while (j + 1 < 7 && porDia[j + 1] === porDia[i]) j++
    grupos.push(`${textoDias(i, j)}, ${porDia[i]}`)
    i = j + 1
  }
  return grupos.join('; ')
}

export type PropsBarra = {
  vista: 'semana' | 'mes'
  /** Texto del período: «23 – 29 nov 2026» o «noviembre 2026». */
  rango: string
  hrefAnterior: string
  hrefSiguiente: string
  hrefHoy: string
  hrefSemana: string
  hrefMes: string
  /** Solo si quien mira puede ver varios abogados. */
  selector: { abogados: { id: string; nombre: string }[]; elegidoId: string | null } | null
  /** Campos ocultos del formulario del selector (vista y período), para que «Ver» conserve el contexto. */
  ocultos: Record<string, string>
  horario: string
  nombreAbogado: string | null
}

/** Barra de herramientas de la agenda: navegación, abogado, Semana | Mes, leyenda y horario. Sin JavaScript. */
export default function AgendaBarra(p: PropsBarra) {
  const etiquetaPeriodo = p.vista === 'semana' ? 'semana' : 'mes'
  const segmento = (activo: boolean) =>
    `focus-gold inline-flex min-h-11 items-center px-4 font-inter text-base font-medium transition-colors ${activo ? 'bg-acento/10 text-acento' : 'text-suave hover:text-acento'}`
  return (
    <div className="space-y-3">
      <div className="rounded-[10px] border border-linea bg-panel px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <nav aria-label={`Navegar por ${etiquetaPeriodo}`} className="flex flex-wrap items-center gap-2">
            <Link href={p.hrefAnterior} aria-label={`${etiquetaPeriodo === 'semana' ? 'Semana' : 'Mes'} anterior`} className={BOTON_BARRA}>‹</Link>
            <Link href={p.hrefSiguiente} aria-label={`${etiquetaPeriodo === 'semana' ? 'Semana' : 'Mes'} siguiente`} className={BOTON_BARRA}>›</Link>
            <Link href={p.hrefHoy} className={BOTON_BARRA}>Hoy</Link>
            <span aria-live="polite" className="ml-1 font-inter text-base text-texto">{p.rango}</span>
          </nav>

          {p.selector && (
            <form method="get" className="flex items-end gap-2 sm:ml-2">
              {Object.entries(p.ocultos).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
              <div>
                <label htmlFor="ag-abogado" className={CLASE_ETIQUETA}>Abogado</label>
                <select id="ag-abogado" name="abogado" defaultValue={p.selector.elegidoId ?? undefined} className={`${CLASE_INPUT}`}>
                  {p.selector.abogados.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                </select>
              </div>
              <button type="submit" className={BOTON_BARRA}>Ver</button>
            </form>
          )}

          <div role="group" aria-label="Vista" className="inline-flex overflow-hidden rounded-md border border-campo sm:ml-auto">
            <Link href={p.hrefSemana} aria-current={p.vista === 'semana' ? 'page' : undefined} className={segmento(p.vista === 'semana')}>Semana</Link>
            <Link href={p.hrefMes} aria-current={p.vista === 'mes' ? 'page' : undefined} className={`${segmento(p.vista === 'mes')} border-l border-linea`}>Mes</Link>
          </div>
        </div>

        {/* En Semana cada cita ya dice su estado en texto. */}
        {p.vista === 'mes' && <ul aria-label="Leyenda de estados" className="mt-3 flex flex-wrap gap-x-5 gap-y-1 border-t border-linea pt-3">
          {ESTADOS_LEYENDA.map((e) => (
            <li key={e.estado}>
              <Indicador texto={e.etiqueta} relleno={RELLENO_ESTADO[e.estado]} atenuado={e.estado === 'cancelada'} />
            </li>
          ))}
          <li><Indicador texto="Sin abogado" forma="cuadrado" relleno="claro" /></li>
        </ul>}
      </div>

      {(p.nombreAbogado || p.horario) && (
        <p className="font-inter text-sm text-suave">
          {p.nombreAbogado && p.horario ? `${p.nombreAbogado}: atiende ${p.horario}` : p.horario ? `Atiende ${p.horario}` : p.nombreAbogado}
        </p>
      )}
    </div>
  )
}
