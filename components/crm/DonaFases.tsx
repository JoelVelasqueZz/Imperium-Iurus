import { etiquetaDona, segmentosDona, type ClaveFaseAbierta } from '@/lib/crm/tablero-vista'
import { TARJETA_EJECUTIVA, TITULO_TARJETA_EJECUTIVA } from '@/components/crm/MateriasActivas'

// Vista ejecutiva: «Casos abiertos por fase». Dona en SVG propio (sin librerías), Server Component.

const COLOR: Record<ClaveFaseAbierta, string> = { ejecucion: '#3FB68B', captacion: '#5B8DEF', negociacion: '#C2963A' }

const LADO = 140
const GROSOR = 14
const RADIO = (LADO - GROSOR) / 2
const CIRCUNFERENCIA = 2 * Math.PI * RADIO
const SEPARACION = 2

type Props = {
  total: number
  fases: { clave: ClaveFaseAbierta; nombre: string; total: number }[]
  cerradosMes: number
  descartadosMes: number
  className?: string
}

export default function DonaFases({ total, fases, cerradosMes, descartadosMes, className = '' }: Props) {
  const segmentos = segmentosDona(fases, CIRCUNFERENCIA, SEPARACION)
  const nombre = new Map(fases.map((f) => [f.clave, f.nombre]))
  const c = LADO / 2
  return (
    <section aria-labelledby="titulo-dona" className={`${TARJETA_EJECUTIVA} flex flex-col ${className}`}>
      <h3 id="titulo-dona" className={TITULO_TARJETA_EJECUTIVA}>Casos abiertos por fase</h3>

      {/* Si la tarjeta es estrecha (columna 2/5 en lg), la leyenda baja bajo la dona; bajo 480 px, siempre debajo. */}
      <div className="flex flex-1 flex-col items-center justify-center gap-6 py-6 min-[480px]:flex-row min-[480px]:flex-wrap min-[480px]:gap-x-8">
        <svg viewBox={`0 0 ${LADO} ${LADO}`} width={LADO} height={LADO} role="img" aria-label={etiquetaDona(fases)} className="shrink-0">
          {segmentos.length === 0 && <circle cx={c} cy={c} r={RADIO} fill="none" stroke="#1B2740" strokeWidth={GROSOR} />}
          <g transform={`rotate(-90 ${c} ${c})`}>
            {segmentos.map((s) => (
              <circle
                key={s.clave}
                cx={c}
                cy={c}
                r={RADIO}
                fill="none"
                stroke={COLOR[s.clave]}
                strokeWidth={GROSOR}
                strokeDasharray={`${s.largo} ${CIRCUNFERENCIA - s.largo}`}
                strokeDashoffset={-s.desplazamiento}
              >
                <title>{`${nombre.get(s.clave)}: ${s.total}`}</title>
              </circle>
            ))}
          </g>
          <text x={c} y={c + 4} textAnchor="middle" fontSize="30" fontWeight="700" fill="#F2F4F8" className="font-cinzel">{total}</text>
          <text x={c} y={c + 24} textAnchor="middle" fontSize="11" fill="#9AA6BC" className="font-montserrat">abiertos</text>
        </svg>

        <ul className="w-full max-w-[220px] space-y-2.5 min-[480px]:w-auto min-[480px]:min-w-[160px] min-[480px]:flex-1">
          {fases.map((f) => (
            <li key={f.clave} className="flex items-center gap-3 font-montserrat text-sm">
              <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-sm" style={{ backgroundColor: COLOR[f.clave] }} />
              <span className="min-w-0 flex-1 text-[#C3CAD8]">{f.nombre}</span>
              <span className="tabular-nums text-[#F2F4F8]">{f.total}</span>
            </li>
          ))}
        </ul>
      </div>

      <dl className="grid grid-cols-2 gap-4 border-t border-[#1B2740] pt-4 text-center">
        <div>
          <dt className="font-montserrat text-xs text-[#9AA6BC]">Cerrados este mes</dt>
          <dd className="mt-1 font-cinzel text-2xl font-bold tabular-nums text-[#F2F4F8]">{cerradosMes}</dd>
        </div>
        <div>
          <dt className="font-montserrat text-xs text-[#9AA6BC]">Descartados este mes</dt>
          <dd className="mt-1 font-cinzel text-2xl font-bold tabular-nums text-[#F2F4F8]">{descartadosMes}</dd>
        </div>
      </dl>
    </section>
  )
}
