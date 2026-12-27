'use client'

import { useState } from 'react'
import { ChevronDown, ChevronRight, Pencil, Plus } from 'lucide-react'
import NuevoServicioForm from './NuevoServicioForm'
import ServicioFila from './ServicioFila'
import type { AreaAdmin } from './tipos'
import { botonPrimario, botonSecundario, dosDigitos, enviar, errorClase, inputClase } from './utils'

export default function AreaItem({ area, alCambiar }: { area: AreaAdmin; alCambiar: () => void }) {
  const [abierta, setAbierta] = useState(false)
  const [editando, setEditando] = useState(false)
  const [nuevoServicio, setNuevoServicio] = useState(false)
  const [nombre, setNombre] = useState(area.nombre)
  const [orden, setOrden] = useState(String(area.orden))
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const activos = area.servicios.filter((servicio) => servicio.activo).length
  const siguienteNumero = Math.max(0, ...area.servicios.map((servicio) => servicio.numero)) + 1

  function empezarEdicion() {
    setNombre(area.nombre)
    setOrden(String(area.orden))
    setError(null)
    setEditando(true)
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setGuardando(true)
    const fallo = await enviar(`/api/admin/areas/${area.id}`, 'PATCH', { nombre: nombre.trim(), orden: Number(orden) })
    setGuardando(false)
    if (fallo) { setError(fallo); return }
    setEditando(false)
    alCambiar()
  }

  async function cambiarEstado() {
    if (area.activo && !confirm('¿Desactivar esta área? Dejará de verse en el sitio público.')) return
    setError(null)
    setGuardando(true)
    const fallo = await enviar(`/api/admin/areas/${area.id}`, 'PATCH', { activo: !area.activo })
    setGuardando(false)
    if (fallo) { setError(fallo); return }
    alCambiar()
  }

  return (
    <div className={`border border-border bg-card-bg ${area.activo ? '' : 'opacity-70'}`}>
      <div className="flex flex-wrap items-center gap-3 p-4">
        <button type="button" onClick={() => setAbierta(!abierta)} aria-expanded={abierta}
          className="flex min-w-0 flex-1 items-center gap-3 text-left">
          {abierta ? <ChevronDown size={16} className="shrink-0 text-gold" /> : <ChevronRight size={16} className="shrink-0 text-gold" />}
          <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-gold/70 bg-primary font-cinzel text-xs font-semibold text-gold">
            {dosDigitos(area.numero)}
          </span>
          <span className="font-cinzel text-sm font-semibold text-text-light">{area.nombre}</span>
        </button>
        <span className="text-xs text-text-muted">{activos}/{area.servicios.length} servicios activos</span>
        <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest ${
          area.activo ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400' : 'border-yellow-500/50 bg-yellow-500/10 text-yellow-400'
        }`}>
          {area.activo ? 'Activa' : 'Inactiva'}
        </span>
        <div className="flex gap-1.5">
          <button type="button" onClick={empezarEdicion} title="Editar"
            className="rounded border border-border p-1.5 text-text-muted hover:border-gold hover:text-gold">
            <Pencil size={14} />
          </button>
          <button type="button" onClick={cambiarEstado} disabled={guardando}
            className="rounded border border-border px-3 font-montserrat text-[10px] uppercase tracking-widest text-text-muted hover:border-gold hover:text-gold disabled:opacity-40">
            {area.activo ? 'Desactivar' : 'Reactivar'}
          </button>
        </div>
      </div>

      {editando && (
        <form onSubmit={guardar} className="space-y-3 border-t border-border p-4">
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
          <div className="flex gap-3">
            <button type="submit" disabled={guardando} className={botonPrimario}>{guardando ? 'Guardando...' : 'Guardar'}</button>
            <button type="button" onClick={() => setEditando(false)} className={botonSecundario}>Cancelar</button>
          </div>
        </form>
      )}

      {error && <p className={`${errorClase} mx-4 mb-4`}>{error}</p>}

      {abierta && (
        <div className="space-y-3 border-t border-border p-4">
          {area.servicios.length === 0 ? (
            <p className="text-sm text-text-muted">Esta área todavía no tiene servicios.</p>
          ) : (
            <ul className="space-y-2">
              {area.servicios.map((servicio) => (
                <ServicioFila key={servicio.id} servicio={servicio} alCambiar={alCambiar} />
              ))}
            </ul>
          )}
          {nuevoServicio ? (
            <NuevoServicioForm
              areaId={area.id}
              siguienteNumero={siguienteNumero}
              alCreado={() => { setNuevoServicio(false); alCambiar() }}
              alCancelar={() => setNuevoServicio(false)}
            />
          ) : (
            <button type="button" onClick={() => setNuevoServicio(true)} className={`${botonSecundario} inline-flex items-center gap-2`}>
              <Plus size={14} /> Agregar servicio
            </button>
          )}
        </div>
      )}
    </div>
  )
}
