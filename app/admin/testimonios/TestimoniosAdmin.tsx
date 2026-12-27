'use client'

import { useState } from 'react'
import { MessageSquareQuote, Star, Trash2 } from 'lucide-react'
import { fechaLarga } from '@/lib/fechas'
import Confirmacion from '@/components/admin/ui/Confirmacion'
import EstadoVacio from '@/components/admin/ui/EstadoVacio'
import Filtros from '@/components/admin/ui/Filtros'
import Insignia, { nombreEstado } from '@/components/admin/ui/Insignia'
import Button from '@/components/ui/Button'
import { MensajeError } from '@/components/ui/Campo'

export type Testimonio = {
  id: string
  nombre: string
  cargo: string | null
  empresa: string | null
  texto: string
  calificacion: number
  estado: string
  created_at: string
}

const ESTADOS = ['pendiente', 'aprobado', 'rechazado']
const ERROR = 'No se guardó el cambio. Revise la conexión e intente de nuevo.'

export default function TestimoniosAdmin({ testimonios: initial }: { testimonios: Testimonio[] }) {
  const [prevInitial, setPrevInitial] = useState(initial)
  const [testimonios, setTestimonios] = useState(initial)
  const [updating, setUpdating]       = useState<string | null>(null)
  const [filter, setFilter]           = useState('todos')
  const [fallo, setFallo]             = useState<string | null>(null)
  const [aviso, setAviso]             = useState<{ que: 'aprobar' | 'eliminar'; t: Testimonio } | null>(null)

  // Refresca la lista si el servidor manda datos nuevos, sin perder el filtro activo.
  if (initial !== prevInitial) {
    setPrevInitial(initial)
    setTestimonios(initial)
  }

  async function guardar(id: string, opciones: RequestInit, alTerminar: () => void) {
    setUpdating(id)
    setFallo(null)
    try {
      const res = await fetch(`/api/admin/testimonios/${id}`, opciones)
      if (!res.ok) throw new Error(String(res.status))
      alTerminar()
      setAviso(null)
    } catch {
      setFallo(id)
    } finally { setUpdating(null) }
  }

  const changeEstado = (id: string, estado: string) => guardar(
    id,
    { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ estado }) },
    () => setTestimonios((prev) => prev.map((t) => t.id === id ? { ...t, estado } : t)),
  )

  const deleteTestimonio = (id: string) => guardar(
    id,
    { method: 'DELETE' },
    () => setTestimonios((prev) => prev.filter((t) => t.id !== id)),
  )

  if (testimonios.length === 0) {
    return <EstadoVacio icono={MessageSquareQuote} texto="No hay testimonios por revisar. El sitio muestra los tres testimonios actuales hasta que apruebe uno." />
  }

  const hayAprobados = testimonios.some((t) => t.estado === 'aprobado')
  // Lo que espera una decisión va primero.
  const visible = testimonios
    .filter((t) => filter === 'todos' || t.estado === filter)
    .sort((a, b) => Number(b.estado === 'pendiente') - Number(a.estado === 'pendiente'))
  const cuenta = (e: string) => testimonios.filter((t) => t.estado === e).length

  return (
    <div>
      <Filtros
        etiqueta="Estado del testimonio"
        valor={filter}
        onChange={setFilter}
        className="mb-6"
        opciones={[
          { valor: 'todos', nombre: 'Todos', cantidad: testimonios.length },
          ...ESTADOS.map((e) => ({ valor: e, nombre: `${nombreEstado(e)}s`, cantidad: cuenta(e) })),
        ]}
      />

      {!hayAprobados && (
        <p className="mb-5 text-base text-suave">El sitio muestra los tres testimonios actuales hasta que apruebe uno.</p>
      )}

      {visible.length === 0 ? (
        <EstadoVacio icono={MessageSquareQuote} texto="No hay testimonios en este grupo." accion={<Button variant="secondary" compacto onClick={() => setFilter('todos')}>Ver todos</Button>} />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((t) => (
            <li key={t.id} className="flex flex-col rounded-[10px] border border-linea bg-panel p-5 transition-colors hover:border-acento/50">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <Insignia estado={t.estado} />
                <span className="flex items-center gap-0.5" role="img" aria-label={`${t.calificacion} de 5 estrellas`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={16} aria-hidden="true" className={i < t.calificacion ? 'fill-gold text-acento' : 'text-campo'} />
                  ))}
                </span>
              </div>
              <blockquote className="mt-4 flex-1 whitespace-pre-wrap break-words text-base italic leading-relaxed text-texto">{t.texto}</blockquote>
              <p className="mt-4 text-base font-semibold text-texto">{t.nombre}</p>
              {(t.cargo || t.empresa) && <p className="text-base text-suave">{[t.cargo, t.empresa].filter(Boolean).join(', ')}</p>}
              <p className="mt-1 text-sm text-suave">{fechaLarga(t.created_at)}</p>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-linea pt-4">
                {t.estado !== 'aprobado' && (
                  <Button variant="secondary" compacto disabled={updating === t.id}
                    onClick={() => { setFallo(null); if (hayAprobados) changeEstado(t.id, 'aprobado'); else setAviso({ que: 'aprobar', t }) }}>
                    Aprobar
                  </Button>
                )}
                {t.estado !== 'rechazado' && (
                  <Button variant="secondary" compacto disabled={updating === t.id} onClick={() => changeEstado(t.id, 'rechazado')}>Rechazar</Button>
                )}
                <Button variant="tertiary" compacto disabled={updating === t.id} onClick={() => { setFallo(null); setAviso({ que: 'eliminar', t }) }}>
                  <Trash2 size={18} aria-hidden="true" /> Eliminar
                </Button>
              </div>
              {fallo === t.id && !aviso && <MensajeError>{ERROR}</MensajeError>}
            </li>
          ))}
        </ul>
      )}

      {aviso?.que === 'aprobar' && (
        <Confirmacion titulo="Aprobar el primer testimonio" accion="Aprobar" trabajando="Aprobando…" peligro={false}
          enCurso={updating === aviso.t.id} error={fallo === aviso.t.id ? ERROR : null}
          onClose={() => { setAviso(null); setFallo(null) }} onConfirmar={() => changeEstado(aviso.t.id, 'aprobado')}>
          <p>Al aprobarlo, los tres testimonios que hoy se ven en Inicio <strong className="text-texto">dejan de mostrarse</strong>. En su lugar aparecerán solo los que apruebe aquí.</p>
        </Confirmacion>
      )}
      {aviso?.que === 'eliminar' && (
        <Confirmacion titulo="Eliminar testimonio" accion="Eliminar" trabajando="Eliminando…"
          enCurso={updating === aviso.t.id} error={fallo === aviso.t.id ? ERROR : null}
          onClose={() => { setAviso(null); setFallo(null) }} onConfirmar={() => deleteTestimonio(aviso.t.id)}>
          <p>Se eliminará el testimonio de <strong className="text-texto">{aviso.t.nombre}</strong> y no se podrá recuperar. Si solo quiere que no se vea, use Rechazar.</p>
        </Confirmacion>
      )}
    </div>
  )
}
