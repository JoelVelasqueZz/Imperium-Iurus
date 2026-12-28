'use client'

import { useState } from 'react'
import FormularioVentana from '@/components/admin/ui/FormularioVentana'
import Campo from '@/components/ui/Campo'
import type { AreaAdmin } from './tipos'
import { enviar, MAX_SLUG, slugify } from './utils'

/** Crear un área (sin `area`) o editar su nombre y orden. */
export default function FormularioArea({
  area, siguienteNumero = 1, onClose, onGuardado,
}: {
  area?: AreaAdmin
  siguienteNumero?: number
  onClose: () => void
  onGuardado: () => void
}) {
  const inicial = { nombre: area?.nombre ?? '', slug: '', numero: String(siguienteNumero), orden: String(area?.orden ?? 0) }
  const [f, setF] = useState(inicial)
  const [slugPropio, setSlugPropio] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function guardar() {
    setError(null)
    setGuardando(true)
    const fallo = area
      ? await enviar(`/api/admin/areas/${area.id}`, 'PATCH', { nombre: f.nombre.trim(), orden: Number(f.orden) })
      : await enviar('/api/admin/areas', 'POST', { nombre: f.nombre.trim(), slug: f.slug, numero: Number(f.numero) })
    setGuardando(false)
    if (fallo) setError(fallo)
    else onGuardado()
  }

  return (
    <FormularioVentana titulo={area ? 'Editar área' : 'Nueva área'} accion={area ? 'Guardar' : 'Crear área'}
      sucio={JSON.stringify(f) !== JSON.stringify(inicial)} guardando={guardando} error={error} onSubmit={guardar} onClose={onClose}>
      <Campo etiqueta="Nombre">
        {(c) => (
          <input {...c} value={f.nombre} required minLength={3} maxLength={150}
            onChange={(e) => setF({ ...f, nombre: e.target.value, ...(!area && !slugPropio && { slug: slugify(e.target.value) }) })} />
        )}
      </Campo>
      {area ? (
        <Campo etiqueta="Orden" ayuda="Las áreas se muestran de menor a mayor.">
          {(c) => <input {...c} type="number" inputMode="numeric" min={0} value={f.orden} required onChange={(e) => setF({ ...f, orden: e.target.value })} />}
        </Campo>
      ) : (
        <>
          <Campo etiqueta="Dirección de la página" ayuda="Va después de /servicios/ y no se podrá cambiar después.">
            {(c) => (
              <input {...c} value={f.slug} required maxLength={MAX_SLUG} pattern="[a-z0-9]+(\-[a-z0-9]+)*" title="Solo minúsculas, números y guiones" autoCapitalize="none" spellCheck={false}
                onChange={(e) => { setSlugPropio(e.target.value !== ''); setF({ ...f, slug: e.target.value }) }} />
            )}
          </Campo>
          <Campo etiqueta="Número">
            {(c) => <input {...c} type="number" inputMode="numeric" min={1} value={f.numero} required onChange={(e) => setF({ ...f, numero: e.target.value })} />}
          </Campo>
        </>
      )}
    </FormularioVentana>
  )
}
