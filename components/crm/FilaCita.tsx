import Link from 'next/link'
import EstadoCita from '@/components/crm/EstadoCita'
import EtiquetaPorMarcar from '@/components/crm/EtiquetaPorMarcar'
import { formatoDia, type CitaFilaVista } from '@/components/crm/CitasLista'
import { horaDeMinutos, minutosDe } from '@/lib/crm/fechas'

/** «10:00 – 11:00» a partir de la hora de inicio y la duración. */
export function rangoHora(c: { hora: string; duracion_min: number }): string {
  return `${c.hora.slice(0, 5)} – ${horaDeMinutos(Math.min(minutosDe(c.hora) + c.duracion_min, 24 * 60 - 1))}`
}

/** «Viernes, 27 de noviembre» (fecha de calendario, sin desfase de zona). */
export function tituloDia(fecha: string): string {
  const t = new Intl.DateTimeFormat('es-EC', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' })
    .format(new Date(`${fecha}T12:00:00Z`))
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/**
 * Fila de la agenda en columnas fijas (hora · estado · contacto · código); en móvil, hora y estado arriba,
 * contacto y código debajo. Seleccionable con clic o Enter/Espacio; el resaltado queda dentro de la tarjeta.
 * El código del caso enlaza a su pestaña «Citas» sin cambiar la selección.
 */
export default function FilaCita({
  cita, activa, onSel, mostrarAbogado, mostrarFecha = false,
}: {
  cita: CitaFilaVista
  activa: boolean
  onSel: () => void
  mostrarAbogado: boolean
  mostrarFecha?: boolean
}) {
  const cancelada = cita.estado === 'cancelada'
  const motivo = cancelada && cita.motivo_cancelacion ? `Motivo: ${cita.motivo_cancelacion}` : null
  const abogado = mostrarAbogado || !cita.abogado ? (cita.abogado ?? 'Sin abogado') : null
  const seleccionable = {
    tabIndex: 0,
    'aria-current': activa ? ('true' as const) : undefined,
    onClick: onSel,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onSel() }
    },
  }
  const clase = `relative cursor-pointer px-4 font-inter text-sm outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-acento ${activa ? 'bg-acento/10' : 'hover:bg-texto/5'}`
  const codigo = cita.solicitud_id && cita.codigo && (cita.caso_visible
    ? (
      <Link
        href={`/admin/crm/solicitudes/${cita.solicitud_id}?tab=citas`}
        onClick={(e) => e.stopPropagation()}
        className="focus-gold whitespace-nowrap text-acento underline underline-offset-2"
      >
        {cita.codigo}
      </Link>
    )
    : <span className="text-suave">{cita.codigo}</span>)

  // Cancelada: una sola línea atenuada; el motivo sale al pasar el ratón.
  if (cancelada) {
    return (
      <li {...seleccionable} title={motivo ?? undefined} className={`${clase} flex min-h-11 flex-wrap items-center gap-x-4 gap-y-1 py-2 text-suave sm:flex-nowrap sm:whitespace-nowrap`}>
        {activa && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[3px] bg-acento" />}
        <span className="shrink-0">{mostrarFecha && `${formatoDia(cita.fecha)}, `}{rangoHora(cita)}</span>
        <span className="shrink-0">{cita.estado_etiqueta}</span>
        <span className="min-w-0 flex-1 truncate">{cita.nombre}{abogado && `, ${abogado}`}</span>
        <span className="shrink-0">{codigo}</span>
      </li>
    )
  }
  return (
    <li {...seleccionable} className={`${clase} py-3 text-texto`}>
      {activa && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[3px] bg-acento" />}
      <div className="flex flex-wrap items-start gap-x-4 gap-y-1 md:grid md:grid-cols-[130px_140px_minmax(140px,1fr)_auto]">
        <div className="shrink-0 whitespace-nowrap text-acento">
          {mostrarFecha && <span className="block text-sm text-suave">{formatoDia(cita.fecha)}</span>}
          {rangoHora(cita)}
        </div>
        <div className="shrink-0 whitespace-nowrap">
          <EstadoCita estado={cita.estado} etiqueta={cita.estado_etiqueta} />
          <EtiquetaPorMarcar cita={cita} className="block pl-[18px]" />
        </div>
        <div className="min-w-[10rem] flex-1 md:min-w-0">
          <p className="truncate" title={cita.nombre}>{cita.nombre}</p>
          {abogado && <p className="truncate text-sm text-suave" title={abogado}>{abogado}</p>}
        </div>
        <div className="shrink-0 whitespace-nowrap text-right">
          {codigo}
        </div>
      </div>
    </li>
  )
}
