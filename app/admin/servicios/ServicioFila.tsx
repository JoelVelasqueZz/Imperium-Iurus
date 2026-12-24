'use client'

import { useState } from 'react'
import { Eye, EyeOff, Pencil } from 'lucide-react'
import type { ServicioAdmin } from './tipos'
import { botonPrimario, botonSecundario, dosDigitos, enviar, errorClase, inputClase } from './utils'

export default function ServicioFila({ servicio, alCambiar }: { servicio: ServicioAdmin; alCambiar: () => void }) {
  const [editando, setEditando] = useState(false)
  const [verInterno, setVerInterno] = useState(false)
  const [nombre, setNombre] = useState(servicio.nombre)
  const [orden, setOrden] = useState(String(servicio.orden))
  const [objeto, setObjeto] = useState(servicio.objeto_actuacion ?? '')
  const [textoServicio, setTextoServicio] = useState(servicio.servicio_ofrecido)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function empezarEdicion() {
    setNombre(servicio.nombre)
    setOrden(String(servicio.orden))
    setObjeto(servicio.objeto_actuacion ?? '')
    setTextoServicio(servicio.servicio_ofrecido)
    setError(null)
    setEditando(true)
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setGuardando(true)
    const fallo = await enviar(`/api/admin/servicios/${servicio.id}`, 'PATCH', {
      nombre: nombre.trim(),
      orden: Number(orden),
      objeto_actuacion: objeto.trim() || null,
      servicio_ofrecido: textoServicio.trim(),
    })
    setGuardando(false)
    if (fallo) { setError(fallo); return }
    setEditando(false)
    alCambiar()
  }

  async function cambiarEstado() {
    if (servicio.activo && !confirm('¿Desactivar este servicio? Dejará de verse en el sitio público.')) return
    setError(null)
    setGuardando(true)
    const fallo = await enviar(`/api/admin/servicios/${servicio.id}`, 'PATCH', { activo: !servicio.activo })
    setGuardando(false)
    if (fallo) { setError(fallo); return }
    alCambiar()
  }

  return (
    <li className={`border border-border bg-primary/40 p-3 ${servicio.activo ? '' : 'opacity-60'}`}>
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-gold/50 font-cinzel text-xs font-semibold text-gold">
          {dosDigitos(servicio.numero)}
        </span>
        <p className="min-w-0 flex-1 text-sm text-text-light">{servicio.nombre}</p>
        <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest ${
          servicio.activo ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400' : 'border-yellow-500/50 bg-yellow-500/10 text-yellow-400'
        }`}>
          {servicio.activo ? 'Activo' : 'Inactivo'}
        </span>
        <div className="flex gap-1.5">
          <button type="button" onClick={() => setVerInterno(!verInterno)} title="Ver contenido interno" aria-expanded={verInterno}
            className="rounded border border-border p-1.5 text-text-muted hover:border-gold hover:text-gold">
            {verInterno ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
          <button type="button" onClick={empezarEdicion} title="Editar"
            className="rounded border border-border p-1.5 text-text-muted hover:border-gold hover:text-gold">
            <Pencil size={14} />
          </button>
          <button type="button" onClick={cambiarEstado} disabled={guardando}
            className="rounded border border-border px-3 font-montserrat text-[10px] uppercase tracking-widest text-text-muted hover:border-gold hover:text-gold disabled:opacity-40">
            {servicio.activo ? 'Desactivar' : 'Reactivar'}
          </button>
        </div>
      </div>

      {editando && (
        <form onSubmit={guardar} className="mt-3 space-y-3 border-t border-border pt-3">
          <div className="grid gap-3 md:grid-cols-[3fr_1fr]">
            <label className="block text-xs text-text-muted">
              Nombre
              <input value={nombre} required minLength={3} maxLength={150} className={`${inputClase} mt-1`}
                onChange={(e) => setNombre(e.target.value)} />
            </label>
            <label className="block text-xs text-text-muted">
              Orden
              <input type="number" min={0} value={orden} required className={`${inputClase} mt-1`}
                onChange={(e) => setOrden(e.target.value)} />
            </label>
          </div>
          <label className="block text-xs text-text-muted">
            Objeto de la demanda o actuación (opcional, interno)
            <textarea value={objeto} rows={2} maxLength={2000} className={`${inputClase} mt-1`}
              onChange={(e) => setObjeto(e.target.value)} />
          </label>
          <label className="block text-xs text-text-muted">
            Servicio que debe ofrecer Imperium Iuris (obligatorio, interno)
            <textarea value={textoServicio} rows={3} required maxLength={4000} className={`${inputClase} mt-1`}
              onChange={(e) => setTextoServicio(e.target.value)} />
          </label>
          <div className="flex gap-3">
            <button type="submit" disabled={guardando} className={botonPrimario}>{guardando ? 'Guardando...' : 'Guardar'}</button>
            <button type="button" onClick={() => setEditando(false)} className={botonSecundario}>Cancelar</button>
          </div>
        </form>
      )}

      {verInterno && (
        <div className="mt-3 space-y-3 border-t border-border pt-3 text-xs">
          <p className="text-[10px] uppercase tracking-widest text-gold/60">Contenido interno · no se muestra en el sitio público</p>
          <div>
            <p className="font-semibold text-text-light">Objeto de la demanda o actuación</p>
            <p className="mt-1 whitespace-pre-line text-text-muted">{servicio.objeto_actuacion ?? 'Sin dato'}</p>
          </div>
          <div>
            <p className="font-semibold text-text-light">Servicio que debe ofrecer Imperium Iuris</p>
            <p className="mt-1 whitespace-pre-line text-text-muted">{servicio.servicio_ofrecido}</p>
          </div>
        </div>
      )}

      {error && <p className={`${errorClase} mt-3`}>{error}</p>}
    </li>
  )
}
