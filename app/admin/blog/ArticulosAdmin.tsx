'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Newspaper, Plus } from 'lucide-react'
import { fechaLarga } from '@/lib/fechas'
import Confirmacion from '@/components/admin/ui/Confirmacion'
import EstadoVacio from '@/components/admin/ui/EstadoVacio'
import Insignia from '@/components/admin/ui/Insignia'
import Button from '@/components/ui/Button'
import Ventana from '@/components/ui/Ventana'
import { MensajeError } from '@/components/ui/Campo'

export type Articulo = {
  id: string
  titulo: string
  slug: string
  categoria: string
  resumen: string
  tiempo_lectura: string
  publicado: boolean
  created_at: string
}

const ERROR = 'No se guardó el cambio. Revise la conexión e intente de nuevo.'

export default function ArticulosAdmin({ articulos: initial }: { articulos: Articulo[] }) {
  const [prevInitial, setPrevInitial] = useState(initial)
  const [articulos, setArticulos] = useState(initial)
  const [updating, setUpdating]   = useState<string | null>(null)
  const [fallo, setFallo]         = useState<string | null>(null)
  const [mas, setMas]             = useState<string | null>(null)
  const [borrar, setBorrar]       = useState<Articulo | null>(null)
  const router = useRouter()

  // Refresca la lista si el servidor manda datos nuevos (ej. tras navegar y volver).
  if (initial !== prevInitial) {
    setPrevInitial(initial)
    setArticulos(initial)
  }

  async function enviar(id: string, opciones: RequestInit, alTerminar: () => void) {
    setUpdating(id)
    setFallo(null)
    try {
      const res = await fetch(`/api/admin/articulos/${id}`, opciones)
      if (!res.ok) throw new Error(String(res.status))
      alTerminar()
      setMas(null)
      setBorrar(null)
      router.refresh()
    } catch {
      setFallo(id)
    } finally { setUpdating(null) }
  }

  const togglePublicado = (art: Articulo) => enviar(
    art.id,
    { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ publicado: !art.publicado }) },
    () => setArticulos((prev) => prev.map((a) => a.id === art.id ? { ...a, publicado: !a.publicado } : a)),
  )

  const deleteArticulo = (id: string) => enviar(
    id,
    { method: 'DELETE' },
    () => setArticulos((prev) => prev.filter((a) => a.id !== id)),
  )

  if (articulos.length === 0) {
    return (
      <EstadoVacio
        icono={Newspaper}
        texto="Escriba el primer artículo. Mientras no haya ninguno publicado, la página del blog avisa que está vacía."
        accion={<Button href="/admin/blog/nuevo" compacto><Plus size={18} aria-hidden="true" /> Nuevo artículo</Button>}
      />
    )
  }

  const acciones = (art: Articulo, clase = '') => (
    <>
      <Button variant="secondary" compacto className={clase} onClick={() => togglePublicado(art)} cargando={updating === art.id && !borrar && 'Guardando…'}>
        {art.publicado ? 'Quitar del sitio' : 'Publicar'}
      </Button>
      {art.publicado && <Button href={`/blog/${art.slug}`} target="_blank" variant="secondary" compacto className={clase}>Ver en el sitio</Button>}
      <Button variant="tertiary" compacto className={clase} disabled={updating === art.id} onClick={() => { setFallo(null); setMas(null); setBorrar(art) }}>Eliminar</Button>
    </>
  )

  const enMas = articulos.find((a) => a.id === mas)

  return (
    <>
      {!articulos.some((a) => a.publicado) && (
        <p className="mb-5 text-base text-suave">Ninguno está publicado, así que la página del blog avisa que está vacía.</p>
      )}
      <ul className="divide-y divide-linea overflow-hidden rounded-[10px] border border-linea bg-panel">
        {articulos.map((art) => (
          <li key={art.id} className="p-4 lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-x-8 lg:px-5">
            <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Insignia estado={art.publicado ? 'publicado' : 'borrador'} />
              <span className="text-sm text-suave">{art.categoria}, {fechaLarga(art.created_at)}</span>
            </div>
            <h2 className="mt-2 break-words text-lg font-semibold text-texto">{art.titulo}</h2>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 lg:mt-0">
              <Button href={`/admin/blog/${art.id}/editar`} variant="secondary" compacto className="flex-1 lg:flex-none">Editar</Button>
              <Button variant="secondary" compacto className="flex-1 lg:hidden" onClick={() => { setFallo(null); setMas(art.id) }}>Más</Button>
              <div className="hidden items-center gap-4 lg:flex">{acciones(art)}</div>
            </div>
            {fallo === art.id && !mas && !borrar && <MensajeError>{ERROR}</MensajeError>}
          </li>
        ))}
      </ul>

      {enMas && (
        <Ventana titulo={enMas.titulo} hoja estrecha onClose={() => setMas(null)}>
          <div className="flex flex-col gap-3">{acciones(enMas, 'w-full')}</div>
          {fallo === enMas.id && <MensajeError className="mt-4">{ERROR}</MensajeError>}
        </Ventana>
      )}

      {borrar && (
        <Confirmacion titulo="Eliminar artículo" accion="Eliminar" trabajando="Eliminando…" enCurso={updating === borrar.id}
          error={fallo === borrar.id ? ERROR : null} onClose={() => { setBorrar(null); setFallo(null) }} onConfirmar={() => deleteArticulo(borrar.id)}>
          <p>Se eliminará <strong className="text-texto">{borrar.titulo}</strong> y no se podrá recuperar.{borrar.publicado && ' Si solo quiere que no se vea, use “Quitar del sitio”.'}</p>
        </Confirmacion>
      )}
    </>
  )
}
