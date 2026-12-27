import Link from 'next/link'
import { CalendarDays } from 'lucide-react'
import Button from '@/components/ui/Button'
import EstadoVacio, { ErrorCarga } from '@/components/admin/ui/EstadoVacio'
import Insignia from '@/components/admin/ui/Insignia'
import { CabeceraPortal } from '@/components/acceso/PantallaAcceso'
import { esProxima, etiquetaDia } from '@/lib/fechas'

export type CitaCliente = { id: string; tipo_consulta: string; fecha: string; hora: string; estado: string | null }

const TIPO: Record<string, string> = { personal: 'Consulta personal', empresarial: 'Consulta empresarial', urgencia: 'Urgencia penal' }

function Lista({ titulo, citas, hoy }: { titulo: string; citas: CitaCliente[]; hoy: string }) {
  return (
    <section className="mt-8">
      <h2 className="titulo-fila">{titulo}</h2>
      <ul className="mt-3 space-y-3">
        {citas.map((c) => (
          <li key={c.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 rounded-[10px] border border-linea bg-panel p-4 sm:p-5">
            <div>
              <p className={`text-lg font-semibold leading-snug ${c.estado === 'cancelada' ? 'text-suave line-through' : 'text-texto'}`}>
                {etiquetaDia(c.fecha, hoy)}, {c.hora.slice(0, 5)}
              </p>
              <p className="mt-1 text-base text-suave">{TIPO[c.tipo_consulta] ?? c.tipo_consulta}</p>
            </div>
            <Insignia estado={c.estado ?? 'pendiente'} />
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Citas del cliente. `limite` y `hoy` llegan calculados en hora de Guayaquil. */
export default function MisCitas({ citas, limite, hoy }: { citas: CitaCliente[] | null; limite: string; hoy: string }) {
  const orden = (c: CitaCliente) => `${c.fecha}T${c.hora}`
  const proximas = (citas ?? []).filter((c) => esProxima(c, limite)).sort((a, b) => orden(a).localeCompare(orden(b)))
  const pasadas = (citas ?? []).filter((c) => !esProxima(c, limite)).sort((a, b) => orden(b).localeCompare(orden(a)))

  return (
    <div className="min-h-dvh bg-primary">
      <CabeceraPortal />
      <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-8 min-[430px]:px-5 lg:pt-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="titulo-pagina">Mis citas</h1>
          {!!citas?.length && <Button href="/agenda" variant="secondary" compacto>Agendar otra cita</Button>}
        </div>

        {citas === null ? (
          <div className="mt-8"><ErrorCarga que="sus citas" /></div>
        ) : citas.length === 0 ? (
          <div className="mt-8">
            <EstadoVacio icono={CalendarDays} texto="Todavía no tiene citas. Agende la primera y aquí verá su estado." accion={<Button href="/agenda">Agendar cita</Button>} />
          </div>
        ) : (
          <>
            {proximas.length > 0 ? <Lista titulo="Próximas" citas={proximas} hoy={hoy} /> : <p className="mt-8 text-base text-suave">No tiene citas próximas.</p>}
            {pasadas.length > 0 && <Lista titulo="Pasadas" citas={pasadas} hoy={hoy} />}
            <p className="mt-8 text-base text-suave">
              ¿Necesita cambiar una cita?{' '}
              <Link href="/chat" className="inline-flex min-h-11 items-center text-acento underline underline-offset-4">Escríbanos por el chat</Link>
            </p>
          </>
        )}
      </main>
    </div>
  )
}
