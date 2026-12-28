import { Lock } from 'lucide-react'
import { ETIQUETA_URGENCIA } from '@/components/crm/IndicadoresSolicitud'

// Pastillas de estado y urgencia de una solicitud. Solo colores de la paleta del sitio;
// el texto siempre está, así que el significado no depende solo del color.

const BASE = 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 font-inter text-sm font-semibold'

const FASE: Record<string, { caja: string; punto: string }> = {
  por_atender: { caja: 'border border-acento text-texto', punto: 'border-2 border-acento' },
  en_tramite: { caja: 'border border-campo text-texto', punto: 'bg-acento' },
  activo: { caja: 'border border-campo text-texto', punto: 'bg-texto' },
  terminado: { caja: 'border border-linea text-suave', punto: 'bg-suave' },
}

const URGENCIA: Record<string, string> = {
  critica: 'border border-peligro text-peligro',
  alta: 'border border-acento text-texto',
  media: 'border border-campo text-texto',
  ordinaria: 'border border-linea text-suave',
}

const PUNTO_URGENCIA: Record<string, string> = {
  critica: 'bg-peligro',
  alta: 'bg-acento',
  media: 'border-2 border-acento',
  ordinaria: 'bg-suave',
}

/** Urgencia en una tabla: punto de color y texto, o solo el punto (con el nivel en aria-label y title). */
export function PuntoUrgencia({ urgencia, soloPunto = false }: { urgencia: string; soloPunto?: boolean }) {
  return (
    <span
      role="img"
      aria-label={`Urgencia ${ETIQUETA_URGENCIA[urgencia] ?? urgencia}`}
      title={`Urgencia ${ETIQUETA_URGENCIA[urgencia] ?? urgencia}`}
      className="inline-flex items-center gap-1.5 whitespace-nowrap"
    >
      <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${PUNTO_URGENCIA[urgencia] ?? PUNTO_URGENCIA.ordinaria}`} />
      {!soloPunto && <span aria-hidden="true">{ETIQUETA_URGENCIA[urgencia] ?? urgencia}</span>}
    </span>
  )
}

export function PastillaEstado({ etiqueta, fase }: { etiqueta: string; fase: string }) {
  const f = FASE[fase] ?? FASE.terminado
  return (
    <span className={`${BASE} ${f.caja}`}>
      <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${f.punto}`} />
      {etiqueta}
    </span>
  )
}

export function PastillaUrgencia({ urgencia }: { urgencia: string }) {
  const texto = (ETIQUETA_URGENCIA[urgencia] ?? urgencia).toLowerCase()
  return <span className={`${BASE} ${URGENCIA[urgencia] ?? URGENCIA.ordinaria}`}>Urgencia {texto}</span>
}

export function PastillaReserva() {
  return (
    <span className={`${BASE} border border-campo text-acento`}>
      <Lock size={13} aria-hidden="true" />
      Reserva reforzada
    </span>
  )
}
