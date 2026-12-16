import Link from 'next/link'
import InfoAyuda from '@/components/crm/InfoAyuda'

const CLASE_VOLVER = 'focus-gold inline-block font-montserrat text-xs text-text-muted hover:text-gold'

/** Enlace de volver a la sección de origen. Lo usa la cabecera; suelto solo cuando la página aún no tiene título. */
export function EnlaceVolver({ href, etiqueta }: { href: string; etiqueta: string }) {
  return <Link href={href} className={CLASE_VOLVER}>← {etiqueta}</Link>
}

type Props = {
  /** Enlace de volver a la sección de origen (p. ej. { href: '/admin/crm/solicitudes', etiqueta: 'Solicitudes' }). */
  volver?: { href: string; etiqueta: string }
  /** Es el único <h1> de la página. Va en tipo título, sin mayúsculas forzadas. */
  titulo: React.ReactNode
  subtitulo?: React.ReactNode
  /** Explicación de la página tras un icono «i» junto al título (fuera del <h1>). */
  ayuda?: string
  /** Acción principal (un BOTON_PRIMARIO) y, si hace falta, otras acciones de la página. Va a la derecha. */
  accion?: React.ReactNode
  /** Adorno a la izquierda del título (p. ej. las iniciales de una persona). Decorativo. */
  adorno?: React.ReactNode
}

/** Cabecera común de las páginas del CRM: volver, título, subtítulo y acción principal. */
export default function CabeceraPagina({ volver, titulo, subtitulo, ayuda, accion, adorno }: Props) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
      <div className="flex min-w-0 items-center gap-4">
        {adorno}
        <div className="min-w-0">
          {volver && <div className="mb-2"><EnlaceVolver href={volver.href} etiqueta={volver.etiqueta} /></div>}
          <div className="flex items-center gap-3">
            <h1 className="min-w-0 break-words font-cinzel text-[28px] font-bold leading-tight text-gold">{titulo}</h1>
            {ayuda && <InfoAyuda id="ayuda-pagina" texto={ayuda} />}
          </div>
          {subtitulo && <div className="mt-2 break-words font-montserrat text-sm text-text-light/90">{subtitulo}</div>}
        </div>
      </div>
      {accion && <div className="flex flex-wrap items-center gap-3">{accion}</div>}
    </header>
  )
}
