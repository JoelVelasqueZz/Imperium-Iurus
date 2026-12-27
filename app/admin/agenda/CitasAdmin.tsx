'use client'

import { useState } from 'react'
import { CalendarDays, Mail, Phone } from 'lucide-react'
import type { CitaEstado } from '@/lib/schemas'
import { esProxima, etiquetaDia } from '@/lib/fechas'
import { avisarPendientes } from '@/components/admin/AdminNav'
import Confirmacion from '@/components/admin/ui/Confirmacion'
import EstadoVacio from '@/components/admin/ui/EstadoVacio'
import Insignia, { nombreEstado, TipoConsulta } from '@/components/admin/ui/Insignia'
import Pestanas from '@/components/admin/ui/Pestanas'
import Button from '@/components/ui/Button'
import { MensajeError } from '@/components/ui/Campo'

export type Cita = {
  id: string
  nombre: string
  correo: string
  telefono: string
  tipo_consulta: string
  fecha: string
  hora: string
  mensaje: string | null
  estado: CitaEstado
  created_at: string
}

const ESTADOS: CitaEstado[] = ['pendiente', 'confirmada', 'cancelada']
const ERROR = 'No se guardó el cambio. Revise la conexión e intente de nuevo.'

/** Días en orden y, dentro de cada día, las urgencias primero. */
function agruparPorDia(citas: Cita[], ascendente: boolean): [string, Cita[]][] {
  const signo = ascendente ? 1 : -1
  const dias = new Map<string, Cita[]>()
  for (const c of citas) dias.set(c.fecha, [...(dias.get(c.fecha) ?? []), c])
  const urgente = (c: Cita) => (c.tipo_consulta === 'urgencia' && c.estado !== 'cancelada' ? 0 : 1)
  return [...dias.entries()]
    .sort(([a], [b]) => signo * a.localeCompare(b))
    .map(([dia, lista]) => [dia, lista.sort((a, b) => urgente(a) - urgente(b) || signo * a.hora.localeCompare(b.hora))])
}

export default function CitasAdmin({ citas: initial, limite, hoy }: { citas: Cita[]; limite: string; hoy: string }) {
  const [prevInitial, setPrevInitial] = useState(initial)
  const [citas, setCitas] = useState<Cita[]>(initial)
  const [updating, setUpdating] = useState<string | null>(null)
  const [fallo, setFallo] = useState<string | null>(null)
  const [vista, setVista] = useState<'proximas' | 'pasadas'>('proximas')
  const [estado, setEstado] = useState<CitaEstado | 'todas'>('todas')
  const [porCancelar, setPorCancelar] = useState<Cita | null>(null)

  // Si Next.js vuelve a renderizar esta página con datos frescos del servidor
  // (ej. tras navegar y volver), esto refresca la lista sin perder el filtro activo.
  if (initial !== prevInitial) {
    setPrevInitial(initial)
    setCitas(initial)
  }

  async function changeEstado(id: string, nuevo: CitaEstado): Promise<boolean> {
    setUpdating(id)
    setFallo(null)
    try {
      const res = await fetch(`/api/appointments/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: nuevo }),
      })
      if (!res.ok) throw new Error(String(res.status))
      setCitas((prev) => prev.map((c) => c.id === id ? { ...c, estado: nuevo } : c))
      avisarPendientes()
      return true
    } catch {
      setFallo(id)
      return false
    } finally {
      setUpdating(null)
    }
  }

  const proximas = citas.filter((c) => esProxima(c, limite))
  const pasadas  = citas.filter((c) => !esProxima(c, limite))
  const enVista  = vista === 'proximas' ? proximas : pasadas
  const visibles = estado === 'todas' ? enVista : enVista.filter((c) => c.estado === estado)

  return (
    <div>
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <Pestanas
          etiqueta="Citas"
          valor={vista}
          onChange={setVista}
          opciones={[
            { valor: 'proximas', nombre: 'Próximas', cantidad: proximas.length },
            { valor: 'pasadas', nombre: 'Pasadas', cantidad: pasadas.length },
          ]}
        />
        <label className="flex items-center gap-3 text-base text-suave">
          Estado
          <select value={estado} onChange={(e) => setEstado(e.target.value as CitaEstado | 'todas')} className="campo !min-h-11 !w-auto flex-1 !py-2 sm:flex-none">
            <option value="todas">Todos</option>
            {ESTADOS.map((e) => <option key={e} value={e}>{nombreEstado(e)}</option>)}
          </select>
        </label>
      </div>

      {visibles.length === 0 ? (
        enVista.length > 0 ? (
          <EstadoVacio
            icono={CalendarDays}
            texto={`No hay citas ${vista === 'proximas' ? 'próximas' : 'pasadas'} con estado “${nombreEstado(estado)}”.`}
            accion={<Button variant="secondary" compacto onClick={() => setEstado('todas')}>Ver todos los estados</Button>}
          />
        ) : vista === 'proximas' ? (
          <EstadoVacio
            icono={CalendarDays}
            texto="No hay citas próximas. Cuando alguien reserve en el sitio, aparecerá aquí."
            accion={<Button href="/agenda" target="_blank" variant="secondary" compacto>Ver página de agenda</Button>}
          />
        ) : (
          <EstadoVacio icono={CalendarDays} texto="Todavía no hay citas pasadas." />
        )
      ) : (
        <div className="space-y-7">
          {agruparPorDia(visibles, vista === 'proximas').map(([dia, lista]) => (
            <section key={dia}>
              <h2 className="mb-2 text-base font-semibold text-texto">{etiquetaDia(dia, hoy)}</h2>
              <ul className="space-y-3 lg:space-y-0 lg:divide-y lg:divide-linea lg:overflow-hidden lg:rounded-[10px] lg:border lg:border-linea">
                {lista.map((cita) => (
                  <li key={cita.id} className="rounded-[10px] border border-linea bg-panel p-4 lg:grid lg:grid-cols-[4.5rem_minmax(0,1fr)_auto] lg:gap-5 lg:rounded-none lg:border-0 lg:px-5">
                    <div className="flex items-center justify-between gap-3 lg:block">
                      <p className={`text-xl font-bold tabular-nums ${cita.estado === 'cancelada' ? 'text-suave line-through' : 'text-texto'}`}>{cita.hora.slice(0, 5)}</p>
                      <span className="lg:hidden"><Insignia estado={cita.estado} /></span>
                    </div>

                    <div className="mt-2 min-w-0 lg:mt-0">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        <p className="break-words text-lg font-semibold text-texto">{cita.nombre}</p>
                        <TipoConsulta tipo={cita.tipo_consulta} />
                        <span className="hidden lg:inline"><Insignia estado={cita.estado} /></span>
                      </div>
                      <div className="mt-1 flex flex-col lg:flex-row lg:gap-6">
                        <a href={`tel:${cita.telefono}`} className="inline-flex min-h-11 items-center gap-2 text-base font-medium text-acento hover:underline">
                          <Phone size={18} className="shrink-0" aria-hidden="true" /> {cita.telefono}
                        </a>
                        <a href={`mailto:${cita.correo}`} className="inline-flex min-h-11 min-w-0 items-center gap-2 break-all text-base text-texto hover:underline">
                          <Mail size={18} className="shrink-0 text-suave" aria-hidden="true" /> {cita.correo}
                        </a>
                      </div>
                      {cita.mensaje && <p className="mt-1 max-w-[65ch] whitespace-pre-wrap break-words text-base text-suave">{cita.mensaje}</p>}
                      {fallo === cita.id && !porCancelar && <MensajeError>{ERROR}</MensajeError>}
                    </div>

                    <div className="mt-3 flex gap-3 lg:mt-0 lg:w-40 lg:flex-col lg:gap-1">
                      {cita.estado !== 'confirmada' && (
                        <Button variant="secondary" compacto className="flex-1 lg:flex-none" onClick={() => changeEstado(cita.id, 'confirmada')} cargando={updating === cita.id && !porCancelar && 'Guardando…'}>
                          Confirmar
                        </Button>
                      )}
                      {cita.estado !== 'pendiente' && (
                        <Button variant={cita.estado === 'confirmada' ? 'secondary' : 'tertiary'} compacto className="flex-1 lg:flex-none" onClick={() => changeEstado(cita.id, 'pendiente')} disabled={updating === cita.id}>
                          Dejar pendiente
                        </Button>
                      )}
                      {cita.estado !== 'cancelada' && (
                        <Button variant="tertiary" compacto className="flex-1 lg:flex-none" onClick={() => { setFallo(null); setPorCancelar(cita) }} disabled={updating === cita.id}>
                          Cancelar cita
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {/* El CRM pedirá aquí el motivo y quién cancela. */}
      {porCancelar && (
        <Confirmacion
          titulo="Cancelar cita"
          accion="Cancelar cita"
          trabajando="Cancelando…"
          enCurso={updating === porCancelar.id}
          error={fallo === porCancelar.id ? ERROR : null}
          onClose={() => { setPorCancelar(null); setFallo(null) }}
          onConfirmar={async () => { if (await changeEstado(porCancelar.id, 'cancelada')) setPorCancelar(null) }}
        >
          <p className="font-semibold text-texto">{porCancelar.nombre}<br />{etiquetaDia(porCancelar.fecha, hoy)}, {porCancelar.hora.slice(0, 5)}</p>
          <p>El sitio no le avisa al cliente. Llame al {porCancelar.telefono} o escríbale para informarle.</p>
        </Confirmacion>
      )}
    </div>
  )
}
