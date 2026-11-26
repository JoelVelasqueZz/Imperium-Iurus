import Link from 'next/link'
import Indicador from '@/components/crm/Indicador'

export type CeldaMes = {
  fecha: string
  dia: number
  dentro: boolean
  esHoy: boolean
  /** Citas activas del abogado elegido ese día. */
  citas: number
  /** Hay reservas web sin abogado ese día. */
  sinAbogado: boolean
  href: string
}

const CABECERA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

/** Cuadrícula mensual: cuántas citas activas hay por día. Pulsar un día abre su semana en la vista Semana. */
export default function AgendaMes({ semanas, truncado }: { semanas: CeldaMes[][]; truncado: boolean }) {
  return (
    <div className="space-y-3">
      {truncado && (
        <p role="status" className="border border-border bg-card-bg px-4 py-3 font-montserrat text-xs text-text-muted">
          Este mes tiene 500 citas o más: los conteos pueden estar incompletos. Usa la vista Semana.
        </p>
      )}
      <div role="grid" aria-label="Citas del mes" className="border border-border bg-card-bg">
        <div role="row" className="grid grid-cols-7 border-b border-border">
          {CABECERA.map((d) => (
            <div key={d} role="columnheader" className="px-2 py-2 text-center font-montserrat text-[10px] uppercase tracking-widest text-gold/80">{d}</div>
          ))}
        </div>
        {semanas.map((semana) => (
          <div key={semana[0].fecha} role="row" className="grid grid-cols-7 border-b border-border last:border-b-0">
            {semana.map((c) => (
              <div key={c.fecha} role="gridcell" className={`min-h-16 border-r border-border last:border-r-0 sm:min-h-20 ${c.dentro ? '' : 'opacity-40'}`}>
                <Link
                  href={c.href}
                  aria-label={`${c.dia}${c.dentro ? '' : ' (mes vecino)'}: ${c.citas === 0 ? 'sin citas' : c.citas === 1 ? '1 cita' : `${c.citas} citas`}${c.sinAbogado ? ', hay reservas sin abogado' : ''}`}
                  className={`focus-gold flex h-full min-h-16 flex-col gap-1 px-2 py-2 font-montserrat text-xs transition-colors hover:bg-white/5 sm:min-h-20 ${c.esHoy ? 'bg-gold/10' : ''}`}
                >
                  <span className={c.esHoy ? 'font-semibold text-gold' : 'text-text-light'}>{c.dia}</span>
                  {c.citas > 0 && <span className="text-gold">{c.citas} {c.citas === 1 ? 'cita' : 'citas'}</span>}
                  {c.sinAbogado && <Indicador texto="Sin abogado" forma="cuadrado" relleno="claro" atenuado />}
                </Link>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
