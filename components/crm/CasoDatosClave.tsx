import Link from 'next/link'
import { estadoVencimiento } from '@/lib/crm/tablero-vista'
import { hoyGuayaquil } from '@/lib/crm/fechas'
import type { ResumenCaso } from '@/lib/crm/resumen-caso'

const diaCita = new Intl.DateTimeFormat('es-EC', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' })

/** «jue, 17 dic, 10:00»; con el año solo si no es el actual. */
const fechaCita = (fecha: string, hora: string) => {
  const p = diaCita.formatToParts(new Date(`${fecha}T12:00:00Z`))
  const get = (t: string) => (p.find((x) => x.type === t)?.value ?? '').replace('.', '')
  const anio = fecha.slice(0, 4) !== hoyGuayaquil().slice(0, 4) ? ` ${fecha.slice(0, 4)}` : ''
  return `${get('weekday')}, ${get('day')} ${get('month')}${anio}, ${hora.slice(0, 5)}`
}

function textoTareas(t: NonNullable<ResumenCaso['tareas']>): React.ReactNode {
  if (t.abiertas === 0) return 'Ninguna'
  if (t.vencidas > 0) {
    return (
      <>
        {t.abiertas}
        <span className="text-[color:var(--crm-peligro)]">{`, ${t.vencidas} ${t.vencidas === 1 ? 'vencida' : 'vencidas'}`}</span>
      </>
    )
  }
  if (!t.proximaVence) return String(t.abiertas)
  return `${t.abiertas}, la próxima ${estadoVencimiento(t.proximaVence, new Date()).texto.toLowerCase()}`
}

/**
 * Franja de datos clave bajo la cabecera del caso: solo los datos de las pestañas que esta persona ya ve,
 * cada uno con su enlace.
 */
export default function CasoDatosClave({ r, id }: { r: ResumenCaso; id: string }) {
  const celdas: { etiqueta: string; tab: string; valor: React.ReactNode }[] = []
  if (r.titular !== undefined) {
    celdas.push({ etiqueta: 'Titular', tab: 'equipo', valor: r.titular ? `${r.titular.nombre}${r.titular.confirmado ? '' : ' (por confirmar)'}` : 'Sin titular' })
  }
  if (r.proximaCita !== undefined) {
    celdas.push({ etiqueta: 'Próxima cita', tab: 'citas', valor: r.proximaCita ? fechaCita(r.proximaCita.fecha, r.proximaCita.hora) : 'Sin citas próximas' })
  }
  if (r.tareas !== undefined) celdas.push({ etiqueta: 'Tareas abiertas', tab: 'cronologia', valor: textoTareas(r.tareas) })
  if (r.expediente !== undefined) {
    const texto = [r.expediente?.etapa, r.expediente?.estado].filter(Boolean).join(', ')
    celdas.push({ etiqueta: 'Expediente', tab: 'expediente', valor: texto || 'Sin registrar' })
  }
  if (celdas.length === 0) return null

  return (
    <section
      aria-label="Datos clave del caso"
      className="grid divide-y divide-[color:var(--crm-borde)] overflow-hidden rounded-[14px] border border-[color:var(--crm-borde)] bg-[var(--crm-superficie)] md:auto-cols-fr md:grid-flow-col md:divide-x md:divide-y-0"
    >
      {celdas.map((c) => (
        <Link
          key={c.etiqueta}
          href={`/admin/crm/solicitudes/${id}?tab=${c.tab}`}
          className="focus-gold min-w-0 px-4 py-3 transition-colors hover:bg-[var(--crm-activo)] focus-visible:ring-inset focus-visible:ring-offset-0"
        >
          <span className="block font-montserrat text-xs text-[color:var(--crm-texto-sec)]">{c.etiqueta}</span>
          <span className="mt-1 block break-words font-montserrat text-sm font-semibold text-[color:var(--crm-texto)]">{c.valor}</span>
        </Link>
      ))}
    </section>
  )
}
