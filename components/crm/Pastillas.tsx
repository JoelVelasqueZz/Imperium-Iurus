import { Lock } from 'lucide-react'
import { ETIQUETA_URGENCIA } from '@/components/crm/IndicadoresSolicitud'

// Pastillas de estado y urgencia de una solicitud. El color sigue a la fase (tokens en app/admin/crm/crm.css);
// el texto siempre está, así que el significado no depende solo del color.

const BASE = 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 font-montserrat text-[13px] font-semibold'

const FASE: Record<string, { caja: string; punto: string }> = {
  por_atender: { caja: 'bg-[var(--crm-fase-atender-fondo)] text-[color:var(--crm-fase-atender)]', punto: 'bg-[var(--crm-fase-atender)]' },
  en_tramite: { caja: 'bg-[var(--crm-fase-tramite-fondo)] text-[color:var(--crm-fase-tramite)]', punto: 'bg-[var(--crm-fase-tramite)]' },
  activo: { caja: 'bg-[var(--crm-fase-activo-fondo)] text-[color:var(--crm-exito-texto)]', punto: 'bg-[var(--crm-exito)]' },
  terminado: { caja: 'bg-[var(--crm-fase-fin-fondo)] text-[color:var(--crm-texto-sec)]', punto: 'bg-[var(--crm-texto-sec)]' },
}

const URGENCIA: Record<string, string> = {
  critica: 'bg-[var(--crm-peligro-fondo)] text-[color:var(--crm-peligro)]',
  alta: 'bg-[var(--crm-urgencia-alta-fondo)] text-[color:var(--crm-urgencia-alta)]',
  media: 'bg-[var(--crm-fase-atender-fondo)] text-[color:var(--crm-fase-atender)]',
  ordinaria: 'bg-[var(--crm-fase-fin-fondo)] text-[color:var(--crm-texto-sec)]',
}

const PUNTO_URGENCIA: Record<string, string> = {
  critica: 'bg-[var(--crm-peligro)]',
  alta: 'bg-[var(--crm-urgencia-alta)]',
  media: 'bg-[var(--crm-fase-atender)]',
  ordinaria: 'bg-[var(--crm-texto-sec)]',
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
      <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${PUNTO_URGENCIA[urgencia] ?? PUNTO_URGENCIA.ordinaria}`} />
      {!soloPunto && <span aria-hidden="true">{ETIQUETA_URGENCIA[urgencia] ?? urgencia}</span>}
    </span>
  )
}

export function PastillaEstado({ etiqueta, fase }: { etiqueta: string; fase: string }) {
  const f = FASE[fase] ?? FASE.terminado
  return (
    <span className={`${BASE} ${f.caja}`}>
      <span aria-hidden="true" className={`h-[7px] w-[7px] shrink-0 rounded-full ${f.punto}`} />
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
    <span className={`${BASE} border border-[color:var(--crm-borde-fuerte)] text-[color:var(--crm-dorado)]`}>
      <Lock size={13} aria-hidden="true" />
      Reserva reforzada
    </span>
  )
}
