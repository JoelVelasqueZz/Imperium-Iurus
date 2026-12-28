import { CalendarDays } from 'lucide-react'
import type { EstadoTurno, Turno } from '@/lib/crm/disponibilidad'
import { diaLargo } from '@/components/crm/CalendarioMes'
import { TARJETA_COMPACTA } from '@/components/crm/estilos'

const COLUMNAS = 4
const ALTO = 40
const HUECO = 6
/** Más filas que estas no caben a 1280×800: la cuadrícula se desplaza por dentro. */
const FILAS_MAX = 6

const ETIQUETA: Record<Exclude<EstadoTurno, 'libre'>, [string, string]> = {
  ocupado: ['Ocupado', 'Se cruza con otra cita del abogado'],
  paso: ['Pasó', 'Ya pasó o no cumple la antelación mínima'],
  ausente: ['Ausente', 'El abogado tiene una ausencia'],
}

type Props = {
  fecha: string | null
  /** Horas verificadas del día; null mientras no se ha verificado. */
  turnos: Turno[] | null
  /** Horas del día más largo del horario: el recuadro reserva ese sitio y no cambia de tamaño. */
  reserva: number
  hora: string | null
  onElegir: (hora: string) => void
  duracionMin: number
  /** Qué se muestra encima mientras no hay horas verificadas. */
  mensaje: React.ReactNode
}

/** «3. Hora». Mide lo mismo antes y después de verificar: la cuadrícula siempre ocupa su sitio. */
export default function HorasDelDia({ fecha, turnos, reserva, hora, onElegir, duracionMin, mensaje }: Props) {
  const filas = Math.min(FILAS_MAX, Math.max(1, Math.ceil(reserva / COLUMNAS)))
  const libres = turnos?.filter((t) => t.estado === 'libre').length ?? 0

  return (
    <section aria-labelledby="ac-hora" className={TARJETA_COMPACTA}>
      <h2 id="ac-hora" className="font-montserrat text-xs font-medium uppercase tracking-wide text-text-muted">3. Hora</h2>
      <p aria-live="polite" className="mt-2 h-5 truncate font-montserrat text-sm text-[color:var(--crm-texto)]">
        {!fecha ? 'Sin día elegido' : !turnos ? diaLargo(fecha) : (
          <>{diaLargo(fecha)}: <strong className="text-[color:var(--crm-dorado)]">{libres} {libres === 1 ? 'horario libre' : 'horarios libres'}</strong></>
        )}
      </p>
      <div className="relative mt-2">
        <div className={turnos ? undefined : 'invisible'}>
          <div className="grid auto-rows-[40px] grid-cols-4 content-start gap-1.5 overflow-y-auto" style={{ height: filas * ALTO + (filas - 1) * HUECO }}>
            {turnos?.map((t) => {
              const no = t.estado === 'libre' ? null : ETIQUETA[t.estado]
              const sel = t.hora === hora
              const clase = sel
                ? 'border-[color:var(--crm-dorado)] bg-[var(--crm-dorado)] text-[color:var(--crm-sobre-dorado)]'
                : no
                  ? 'cursor-not-allowed border-transparent bg-[var(--crm-activo)] text-[color:var(--crm-texto-sec)] opacity-60'
                  : 'border-[color:var(--crm-borde-fuerte)] bg-primary text-[color:var(--crm-texto)] hover:border-[color:var(--crm-dorado)]'
              return (
                <button key={t.hora} type="button" disabled={!!no} aria-pressed={sel} title={no ? no[1] : 'Disponible'}
                  aria-label={no ? `${t.hora}, ${no[0]}: ${no[1]}` : t.hora} onClick={() => onElegir(t.hora)}
                  className={`focus-gold flex flex-col items-center justify-center rounded-lg border font-montserrat leading-none ${clase}`}>
                  <span className={`text-sm font-semibold ${no ? 'line-through' : ''}`}>{t.hora}</span>
                  {no && <span className="mt-0.5 text-xs leading-none">{no[0]}</span>}
                </button>
              )
            })}
          </div>
          <p className="mt-2 min-h-8 font-montserrat text-xs leading-4 text-[color:var(--crm-texto-sec)]">
            Las horas tachadas se cruzan con otra cita del abogado o ya pasaron. Cada cita ocupa {duracionMin} minutos.
          </p>
        </div>
        {!turnos && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 overflow-y-auto rounded-xl border border-dashed border-[color:var(--crm-borde-fuerte)] p-4 text-center font-montserrat text-sm text-[color:var(--crm-texto-sec)]">
            <CalendarDays size={32} strokeWidth={1.5} aria-hidden="true" className="shrink-0 text-[color:var(--crm-dorado)]" />
            <div role="status" className="max-w-[18rem]">{mensaje}</div>
          </div>
        )}
      </div>
    </section>
  )
}
