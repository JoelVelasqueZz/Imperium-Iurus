import type { DiaDisponible } from '@/lib/crm/disponibilidad'

const SEMANA = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM']

const aFecha = (f: string) => new Date(`${f}T12:00:00Z`)
const iso = (d: Date) => d.toISOString().slice(0, 10)
const fmtCorta = new Intl.DateTimeFormat('es-EC', { timeZone: 'UTC', day: 'numeric', month: 'long' })
const fmtSemana = new Intl.DateTimeFormat('es-EC', { timeZone: 'UTC', weekday: 'long' })
const fmtMes = new Intl.DateTimeFormat('es-EC', { timeZone: 'UTC', month: 'long' })
const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/** «17 de diciembre». */
export const diaCorto = (f: string) => fmtCorta.format(aFecha(f))
/** «Jueves 17 de diciembre». */
export const diaLargo = (f: string) => `${mayuscula(fmtSemana.format(aFecha(f)))} ${diaCorto(f)}`

/** Primer y último día de un mes «AAAA-MM». */
export function limitesMes(mes: string) {
  const [a, m] = mes.split('-').map(Number)
  return { primero: `${mes}-01`, ultimo: iso(new Date(Date.UTC(a, m, 0, 12))) }
}

export function sumarMes(mes: string, n: number) {
  const [a, m] = mes.split('-').map(Number)
  return iso(new Date(Date.UTC(a, m - 1 + n, 1, 12))).slice(0, 7)
}

const BOTON_MES =
  'focus-gold flex h-8 w-8 items-center justify-center rounded-md border border-[color:var(--crm-borde-fuerte)] text-[color:var(--crm-texto-2)] enabled:hover:border-[color:var(--crm-dorado)] disabled:opacity-40'

type Props = {
  mes: string
  hoy: string
  /** Disponibilidad del mes por fecha; null mientras no llega. */
  dias: ReadonlyMap<string, DiaDisponible> | null
  elegido: string | null
  onElegir: (fecha: string) => void
  onMes: (mes: string) => void
}

/** Mes de lunes a domingo, siempre con 6 filas para que la tarjeta no cambie de alto entre meses. */
export default function CalendarioMes({ mes, hoy, dias, elegido, onElegir, onMes }: Props) {
  const { primero, ultimo } = limitesMes(mes)
  const huecos = (aFecha(primero).getUTCDay() + 6) % 7
  const total = Number(ultimo.slice(8))
  const titulo = `${mayuscula(fmtMes.format(aFecha(primero)))} ${mes.slice(0, 4)}`

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-montserrat text-xs font-medium uppercase tracking-wide text-text-muted">2. Día</h2>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Mes anterior" className={BOTON_MES} disabled={mes <= hoy.slice(0, 7)} onClick={() => onMes(sumarMes(mes, -1))}>‹</button>
          <span aria-live="polite" className="min-w-[9.5rem] text-center font-montserrat text-sm font-semibold text-[color:var(--crm-texto)]">{titulo}</span>
          <button type="button" aria-label="Mes siguiente" className={BOTON_MES} onClick={() => onMes(sumarMes(mes, 1))}>›</button>
        </div>
      </div>

      <div aria-hidden="true" className="mt-2 grid grid-cols-7 gap-1 text-center font-montserrat text-xs font-semibold text-[color:var(--crm-texto-sec)]">
        {SEMANA.map((d) => <span key={d}>{d}</span>)}
      </div>

      <div className="mt-1 grid auto-rows-[44px] grid-cols-7 gap-1">
        {Array.from({ length: 42 }, (_, i) => {
          const n = i - huecos + 1
          if (n < 1 || n > total) return <span key={i} />
          const fecha = `${mes}-${String(n).padStart(2, '0')}`
          const dia = dias?.get(fecha)
          const pasado = fecha < hoy
          const feriado = dia?.motivo === 'feriado'
          const libre = !pasado && !!dia && dia.horas.length > 0
          const sel = fecha === elegido
          const citas = dia && dia.citas > 0 ? `${dia.citas} ${dia.citas === 1 ? 'cita' : 'citas'}` : ''
          const nota = pasado ? '' : feriado ? 'Feriado' : fecha === hoy ? 'Hoy' : citas
          const aria = [
            diaCorto(fecha),
            fecha === hoy && 'hoy',
            feriado && 'feriado',
            !pasado && !feriado && citas,
            !libre && dia?.motivo === 'sin_cupo' && 'sin horarios libres',
            !libre && dia?.motivo !== 'sin_cupo' && (dias || pasado) && 'sin atención',
          ].filter(Boolean).join(', ')
          const clase = sel
            ? 'border-[color:var(--crm-dorado)] bg-[var(--crm-dorado)] text-[color:var(--crm-sobre-dorado)]'
            : libre
              ? `bg-primary text-[color:var(--crm-texto)] hover:border-[color:var(--crm-dorado)] ${fecha === hoy ? 'border-[color:var(--crm-dorado)]' : 'border-[color:var(--crm-borde-fuerte)]'}`
              : `cursor-not-allowed bg-[var(--crm-activo)] text-[color:var(--crm-texto-sec)] opacity-50 ${fecha === hoy ? 'border-[color:var(--crm-dorado)]' : 'border-transparent'}`
          return (
            <button key={fecha} type="button" disabled={!libre} aria-pressed={sel} aria-label={aria} onClick={() => onElegir(fecha)}
              className={`focus-gold flex min-w-0 flex-col items-center justify-center rounded-lg border font-montserrat leading-none ${clase}`}>
              <span className="text-sm font-semibold">{n}</span>
              {nota && <span className="mt-1 whitespace-nowrap text-xs leading-none">{nota}</span>}
            </button>
          )
        })}
      </div>

      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-montserrat text-xs text-[color:var(--crm-texto-sec)]">
        {[
          ['Disponible', 'border-[color:var(--crm-borde-fuerte)] bg-primary'],
          ['Seleccionado', 'border-[color:var(--crm-dorado)] bg-[var(--crm-dorado)]'],
          ['Sin atención', 'border-transparent bg-[var(--crm-borde-fuerte)]'],
          ['Hoy', 'border-[color:var(--crm-dorado)]'],
        ].map(([texto, muestra]) => (
          <li key={texto} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-[3px] border ${muestra}`} />
            {texto}
          </li>
        ))}
      </ul>
    </div>
  )
}
