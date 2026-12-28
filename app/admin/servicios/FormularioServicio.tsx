'use client'

import { useState } from 'react'
import FormularioVentana from '@/components/admin/ui/FormularioVentana'
import Campo from '@/components/ui/Campo'
import type { ServicioAdmin } from './tipos'
import { enviar, MAX_SLUG, slugify } from './utils'

/** Crear un servicio en un área (sin `servicio`) o editarlo. */
export default function FormularioServicio({
  areaId, servicio, siguienteNumero = 1, onClose, onGuardado,
}: {
  areaId: string
  servicio?: ServicioAdmin
  siguienteNumero?: number
  onClose: () => void
  onGuardado: () => void
}) {
  const inicial = {
    nombre: servicio?.nombre ?? '',
    slug: '',
    numero: String(siguienteNumero),
    orden: String(servicio?.orden ?? 0),
    objeto: servicio?.objeto_actuacion ?? '',
    ofrecido: servicio?.servicio_ofrecido ?? '',
  }
  const [f, setF] = useState(inicial)
  const [slugPropio, setSlugPropio] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function guardar() {
    setError(null)
    setGuardando(true)
    const textos = { objeto_actuacion: f.objeto.trim() || null, servicio_ofrecido: f.ofrecido.trim() }
    const fallo = servicio
      ? await enviar(`/api/admin/servicios/${servicio.id}`, 'PATCH', { nombre: f.nombre.trim(), orden: Number(f.orden), ...textos })
      : await enviar('/api/admin/servicios', 'POST', { area_id: areaId, nombre: f.nombre.trim(), slug: f.slug, numero: Number(f.numero), ...textos })
    setGuardando(false)
    if (fallo) setError(fallo)
    else onGuardado()
  }

  return (
    <FormularioVentana titulo={servicio ? 'Editar servicio' : 'Nuevo servicio'} accion={servicio ? 'Guardar' : 'Crear servicio'}
      sucio={JSON.stringify(f) !== JSON.stringify(inicial)} guardando={guardando} error={error} onSubmit={guardar} onClose={onClose}>
      <Campo etiqueta="Nombre" ayuda="Es lo único que se lee en el sitio.">
        {(c) => (
          <input {...c} value={f.nombre} required minLength={3} maxLength={150}
            onChange={(e) => setF({ ...f, nombre: e.target.value, ...(!servicio && !slugPropio && { slug: slugify(e.target.value) }) })} />
        )}
      </Campo>
      {servicio ? (
        <Campo etiqueta="Orden" ayuda="Los servicios se muestran de menor a mayor.">
          {(c) => <input {...c} type="number" inputMode="numeric" min={0} value={f.orden} required onChange={(e) => setF({ ...f, orden: e.target.value })} />}
        </Campo>
      ) : (
        <div className="grid gap-5 sm:grid-cols-[1fr_8rem]">
          <Campo etiqueta="Identificador" ayuda="Solo minúsculas, números y guiones.">
            {(c) => (
              <input {...c} value={f.slug} required maxLength={MAX_SLUG} pattern="[a-z0-9]+(\-[a-z0-9]+)*" title="Solo minúsculas, números y guiones" autoCapitalize="none" spellCheck={false}
                onChange={(e) => { setSlugPropio(e.target.value !== ''); setF({ ...f, slug: e.target.value }) }} />
            )}
          </Campo>
          <Campo etiqueta="Número">
            {(c) => <input {...c} type="number" inputMode="numeric" min={1} value={f.numero} required onChange={(e) => setF({ ...f, numero: e.target.value })} />}
          </Campo>
        </div>
      )}
      <p className="border-t border-linea pt-5 text-base text-suave">Los dos textos de abajo son internos: no se muestran en el sitio.</p>
      <Campo etiqueta="Objeto de la demanda o actuación" opcional>
        {(c) => <textarea {...c} value={f.objeto} rows={3} maxLength={2000} onChange={(e) => setF({ ...f, objeto: e.target.value })} />}
      </Campo>
      <Campo etiqueta="Servicio que debe ofrecer Imperium Iuris">
        {(c) => <textarea {...c} value={f.ofrecido} rows={4} required maxLength={4000} onChange={(e) => setF({ ...f, ofrecido: e.target.value })} />}
      </Campo>
    </FormularioVentana>
  )
}
