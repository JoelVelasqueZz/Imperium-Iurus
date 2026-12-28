'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { ArrowLeft, Inbox, LockKeyhole, Mail, Phone } from 'lucide-react'
import { fechaHora, fechaRelativa } from '@/lib/fechas'
import { avisarPendientes } from '@/components/admin/AdminNav'
import EstadoVacio from '@/components/admin/ui/EstadoVacio'
import Filtros from '@/components/admin/ui/Filtros'
import Insignia, { nombreEstado, TipoConsulta } from '@/components/admin/ui/Insignia'
import Button from '@/components/ui/Button'
import { MensajeError } from '@/components/ui/Campo'

export type Consulta = {
  id: string
  nombre: string
  correo: string
  telefono: string
  tipo_consulta: string
  mensaje: string
  confidencial: boolean
  estado: string
  created_at: string
}

const ESTADOS = ['nuevo', 'leido', 'respondido', 'archivado']

/** La consulta abierta va en la dirección, para que Atrás del teléfono vuelva a la lista. */
function abrir(id: string | null, reemplazar = false) {
  const url = id ? `?id=${id}` : window.location.pathname
  window.history[reemplazar ? 'replaceState' : 'pushState'](null, '', url)
  window.scrollTo(0, 0)
}

export default function ConsultasAdmin({ consultas: initial }: { consultas: Consulta[] }) {
  const elegida = useSearchParams().get('id')
  const [prevInitial, setPrevInitial] = useState(initial)
  const [consultas, setConsultas] = useState(initial)
  const [updating, setUpdating]   = useState<string | null>(null)
  const [fallo, setFallo]         = useState<string | null>(null)
  const [filter, setFilter]       = useState<string>('todos')

  // Refresca la lista si el servidor manda datos nuevos, sin perder el filtro activo.
  if (initial !== prevInitial) {
    setPrevInitial(initial)
    setConsultas(initial)
  }

  async function changeEstado(id: string, estado: string) {
    setUpdating(id)
    setFallo(null)
    try {
      const res = await fetch(`/api/admin/consultas/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado }),
      })
      if (!res.ok) throw new Error(String(res.status))
      setConsultas((prev) => prev.map((c) => c.id === id ? { ...c, estado } : c))
      avisarPendientes()
    } catch {
      setFallo(id)
    } finally { setUpdating(null) }
  }

  if (consultas.length === 0) {
    return <EstadoVacio icono={Inbox} texto="No hay consultas nuevas. Las del formulario de contacto llegan aquí." accion={<Button href="/contacto" target="_blank" variant="secondary" compacto>Ver página de contacto</Button>} />
  }

  const abierta = consultas.find((c) => c.id === elegida)
  const visible = consultas.filter((c) => filter === 'todos' || c.estado === filter)
  // En escritorio siempre hay una a la vista; en el teléfono, solo si se eligió.
  const detalle = abierta ?? visible[0]
  const cuenta = (e: string) => consultas.filter((c) => c.estado === e).length

  return (
    <>
    <Filtros
      etiqueta="Estado de la consulta"
      valor={filter}
      // En escritorio, al cambiar de grupo se muestra la primera de ese grupo.
      onChange={(f) => { setFilter(f); if (abierta) abrir(null, true) }}
      className={`mb-6 ${abierta ? 'max-lg:hidden' : ''}`}
      opciones={[
        { valor: 'todos', nombre: 'Todas', cantidad: consultas.length },
        ...ESTADOS.map((e) => ({ valor: e, nombre: `${nombreEstado(e)}s`, cantidad: cuenta(e) })),
      ]}
    />
    <div className="lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start lg:gap-8">
      <div className={abierta ? 'hidden lg:block' : ''}>
        {visible.length === 0 ? (
          <EstadoVacio icono={Inbox} texto="No hay consultas en este grupo." accion={<Button variant="secondary" compacto onClick={() => setFilter('todos')}>Ver todas</Button>} />
        ) : (
          <ul className="divide-y divide-linea overflow-hidden rounded-[10px] border border-linea bg-panel">
            {visible.map((c) => {
              const nueva = c.estado === 'nuevo'
              const activa = c.id === detalle?.id
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => abrir(c.id, !!abierta)}
                    aria-current={activa || undefined}
                    className={`block w-full px-4 py-3.5 text-left transition-colors hover:bg-texto/5 focus-visible:-outline-offset-2 ${activa ? 'lg:bg-texto/10' : ''}`}
                  >
                    <span className="flex items-baseline justify-between gap-3">
                      <span className={`truncate text-base text-texto ${nueva ? 'font-bold' : 'font-medium'}`}>{c.nombre}</span>
                      <span className="shrink-0 text-sm text-suave" suppressHydrationWarning>{fechaRelativa(c.created_at)}</span>
                    </span>
                    <span className="mt-0.5 line-clamp-2 break-words text-base text-suave">{c.mensaje}</span>
                    <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1"><Insignia estado={c.estado} /><TipoConsulta tipo={c.tipo_consulta} /></span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {detalle && (
        <article className={`lg:sticky lg:top-8 lg:block lg:rounded-[10px] lg:border lg:border-linea lg:bg-panel lg:p-6 ${abierta ? '' : 'hidden'}`}>
          <Button variant="tertiary" compacto onClick={() => abrir(null)} className="-mt-2 mb-2 lg:hidden"><ArrowLeft size={18} aria-hidden="true" /> Volver a la lista</Button>
          <h2 className="break-words text-xl font-semibold text-texto">{detalle.nombre}</h2>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Insignia estado={detalle.estado} />
            <TipoConsulta tipo={detalle.tipo_consulta} />
            {detalle.confidencial && <span className="inline-flex items-center gap-1.5 text-sm text-texto"><LockKeyhole size={16} aria-hidden="true" /> Confidencial</span>}
            <span className="text-sm text-suave">{fechaHora(detalle.created_at)}</span>
          </div>

          <p className="my-5 max-w-[65ch] whitespace-pre-wrap break-words border-y border-linea py-5 text-base leading-relaxed text-texto">{detalle.mensaje}</p>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button href={`mailto:${detalle.correo}`} compacto><Mail size={18} aria-hidden="true" /> Responder por correo</Button>
            <Button href={`tel:${detalle.telefono}`} variant="secondary" compacto><Phone size={18} aria-hidden="true" /> Llamar</Button>
          </div>
          <p className="mt-3 break-words text-base text-suave">{detalle.correo}<br />{detalle.telefono}</p>

          <label className="mt-5 flex flex-wrap items-center gap-3 border-t border-linea pt-5 text-base text-suave">
            Estado
            <select
              value={detalle.estado}
              disabled={updating === detalle.id}
              onChange={(e) => changeEstado(detalle.id, e.target.value)}
              className="campo !min-h-11 !w-auto min-w-44 !py-2"
            >
              {ESTADOS.map((e) => <option key={e} value={e}>{nombreEstado(e)}</option>)}
            </select>
            {updating === detalle.id && <span role="status">Guardando…</span>}
          </label>
          {fallo === detalle.id && <MensajeError>No se guardó el estado. Revise la conexión e intente de nuevo.</MensajeError>}
        </article>
      )}
    </div>
    </>
  )
}
