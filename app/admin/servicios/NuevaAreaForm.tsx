'use client'

import { useState } from 'react'
import { botonPrimario, botonSecundario, enviar, errorClase, inputClase, MAX_SLUG, slugify } from './utils'

export default function NuevaAreaForm({
  siguienteNumero, alCreada, alCancelar,
}: {
  siguienteNumero: number
  alCreada: () => void
  alCancelar: () => void
}) {
  const [nombre, setNombre] = useState('')
  const [slug, setSlug] = useState('')
  const [numero, setNumero] = useState(String(siguienteNumero))
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setGuardando(true)
    const fallo = await enviar('/api/admin/areas', 'POST', { nombre: nombre.trim(), slug, numero: Number(numero) })
    setGuardando(false)
    if (fallo) { setError(fallo); return }
    alCreada()
  }

  return (
    <form onSubmit={guardar} className="space-y-4 border border-gold/40 bg-card-bg p-5">
      <h2 className="font-cinzel text-sm font-semibold uppercase tracking-wider text-gold">Nueva área</h2>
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
      <p className="text-xs text-text-muted">El slug es la dirección pública del área y no se podrá cambiar después.</p>
      {error && <p className={errorClase}>{error}</p>}
      <div className="flex gap-3">
        <button type="submit" disabled={guardando} className={botonPrimario}>{guardando ? 'Guardando...' : 'Crear área'}</button>
        <button type="button" onClick={alCancelar} className={botonSecundario}>Cancelar</button>
      </div>
    </form>
  )
}
