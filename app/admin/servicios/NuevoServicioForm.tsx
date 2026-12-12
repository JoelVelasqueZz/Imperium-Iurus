'use client'

import { useState } from 'react'
import { botonPrimario, botonSecundario, enviar, errorClase, inputClase, MAX_SLUG, slugify } from './utils'

export default function NuevoServicioForm({
  areaId, siguienteNumero, alCreado, alCancelar,
}: {
  areaId: string
  siguienteNumero: number
  alCreado: () => void
  alCancelar: () => void
}) {
  const [nombre, setNombre] = useState('')
  const [slug, setSlug] = useState('')
  const [numero, setNumero] = useState(String(siguienteNumero))
  const [objeto, setObjeto] = useState('')
  const [servicio, setServicio] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setGuardando(true)
    const fallo = await enviar('/api/admin/servicios', 'POST', {
      area_id: areaId,
      nombre: nombre.trim(),
      slug,
      numero: Number(numero),
      objeto_actuacion: objeto.trim() || null,
      servicio_ofrecido: servicio.trim(),
    })
    setGuardando(false)
    if (fallo) { setError(fallo); return }
    alCreado()
  }

  return (
    <form onSubmit={guardar} className="space-y-4 border border-gold/40 bg-primary/40 p-4">
      <h3 className="font-cinzel text-sm font-semibold uppercase tracking-wider text-gold">Nuevo servicio</h3>
      <div className="grid gap-4 md:grid-cols-[2fr_2fr_1fr]">
        <label className="block text-xs text-text-muted">
          Nombre
          <input value={nombre} required minLength={3} maxLength={150} className={`${inputClase} mt-1`}
            onChange={(e) => { setNombre(e.target.value); setSlug(slugify(e.target.value)) }} />
        </label>
        <label className="block text-xs text-text-muted">
          Slug (URL)
          <input value={slug} required maxLength={MAX_SLUG} pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Solo minúsculas, números y guiones"
            className={`${inputClase} mt-1`} onChange={(e) => setSlug(e.target.value)} />
        </label>
        <label className="block text-xs text-text-muted">
          Número
          <input type="number" min={1} value={numero} required className={`${inputClase} mt-1`}
            onChange={(e) => setNumero(e.target.value)} />
        </label>
      </div>
      <label className="block text-xs text-text-muted">
        Objeto de la demanda o actuación (opcional, interno)
        <textarea value={objeto} rows={2} maxLength={2000} className={`${inputClase} mt-1`}
          onChange={(e) => setObjeto(e.target.value)} />
      </label>
      <label className="block text-xs text-text-muted">
        Servicio que debe ofrecer Imperium Iuris (obligatorio, interno)
        <textarea value={servicio} rows={3} required maxLength={4000} className={`${inputClase} mt-1`}
          onChange={(e) => setServicio(e.target.value)} />
      </label>
      <p className="text-xs text-text-muted">Los dos textos internos no se muestran en el sitio público. Se pueden corregir después desde la edición del servicio.</p>
      {error && <p className={errorClase}>{error}</p>}
      <div className="flex gap-3">
        <button type="submit" disabled={guardando} className={botonPrimario}>{guardando ? 'Guardando...' : 'Crear servicio'}</button>
        <button type="button" onClick={alCancelar} className={botonSecundario}>Cancelar</button>
      </div>
    </form>
  )
}
