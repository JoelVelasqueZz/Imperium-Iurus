'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import BarraGuardar from '@/components/admin/ui/BarraGuardar'
import Cabecera, { Pantalla } from '@/components/admin/ui/Cabecera'
import SalidaSinGuardar from '@/components/admin/ui/SalidaSinGuardar'
import Button from '@/components/ui/Button'
import Campo, { MensajeError } from '@/components/ui/Campo'

const TipTapEditor = dynamic(() => import('@/components/admin/TipTapEditor'), {
  ssr: false,
  loading: () => <div className="flex min-h-[20rem] items-center justify-center rounded-md border border-campo bg-panel text-base text-suave">Cargando editor…</div>,
})

export type ArticuloForm = {
  titulo: string
  slug: string
  categoria: string
  resumen: string
  contenido: string
  tiempo_lectura: string
  publicado: boolean
}

function slugify(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-')
}

// Vacío si no hay nada más que espacios fuera de las etiquetas.
const sinTexto = (html: string) => !/(?:^|>)(?:\s|&nbsp;)*(?!&nbsp;)[^<\s]/.test(html)

/** Editor de artículos, para crear y para editar. `enviar` devuelve null o el texto del error. */
export default function ArticuloEditor({
  titulo, initial, nuevo = false, enviar,
}: {
  titulo: string
  initial: ArticuloForm
  nuevo?: boolean
  enviar: (form: ArticuloForm) => Promise<string | null>
}) {
  const router = useRouter()
  const [prevInitial, setPrevInitial] = useState(initial)
  const [form, setForm] = useState(initial)
  // La dirección sigue al título solo en un artículo nuevo y hasta que se escribe a mano.
  const [slugPropio, setSlugPropio] = useState(!nuevo)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [faltaTexto, setFaltaTexto] = useState(false)

  // Si se navega de un artículo a otro sin recargar, esto evita que el
  // formulario quede mostrando los datos del artículo anterior.
  if (initial !== prevInitial) {
    setPrevInitial(initial)
    setForm(initial)
  }

  const poner = (cambio: Partial<ArticuloForm>) => setForm((p) => ({ ...p, ...cambio }))
  const sucio = JSON.stringify(form) !== JSON.stringify(initial)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (sinTexto(form.contenido)) { setFaltaTexto(true); return }
    setError(null)
    setSaving(true)
    const fallo = await enviar(form)
    if (fallo) { setError(fallo); setSaving(false); return }
    router.push('/admin/blog')
    router.refresh()
  }

  return (
    <Pantalla>
      <Button href="/admin/blog" variant="tertiary" compacto className="-mt-2"><ArrowLeft size={18} aria-hidden="true" /> Volver al blog</Button>
      <Cabecera titulo={titulo} siempreVisible />

      <form onSubmit={handleSubmit}>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="min-w-0 space-y-5">
            <Campo etiqueta="Título">
              {(c) => (
                <input {...c} value={form.titulo} required minLength={3}
                  onChange={(e) => poner({ titulo: e.target.value, ...(!slugPropio && { slug: slugify(e.target.value) }) })} />
              )}
            </Campo>
            <div>
              <p className="mb-1.5 text-base font-medium text-texto">Texto</p>
              <TipTapEditor
                value={form.contenido}
                onChange={(html) => { setFaltaTexto(false); poner({ contenido: html }) }}
                placeholder="Escriba el artículo"
              />
              {faltaTexto && <MensajeError>Escriba el texto del artículo antes de guardar.</MensajeError>}
            </div>
          </div>

          <div className="space-y-5 lg:border-l lg:border-linea lg:pl-8">
            <label className="flex min-h-11 cursor-pointer items-start gap-3 text-base text-texto">
              <input type="checkbox" checked={form.publicado} onChange={(e) => poner({ publicado: e.target.checked })} className="mt-0.5 h-5 w-5 shrink-0 accent-gold" />
              <span><span className="font-semibold">Publicado</span><br /><span className="text-suave">{form.publicado ? 'Se verá en el sitio al guardar.' : 'Queda como borrador; nadie lo ve.'}</span></span>
            </label>
            <Campo etiqueta="Categoría">
              {(c) => <input {...c} value={form.categoria} required placeholder="Derecho Penal" onChange={(e) => poner({ categoria: e.target.value })} />}
            </Campo>
            <Campo etiqueta="Resumen" ayuda="Se lee en la lista del blog y en Google.">
              {(c) => <textarea {...c} value={form.resumen} rows={4} maxLength={500} onChange={(e) => poner({ resumen: e.target.value })} />}
            </Campo>
            <Campo etiqueta="Tiempo de lectura">
              {(c) => <input {...c} value={form.tiempo_lectura} placeholder="5 min" onChange={(e) => poner({ tiempo_lectura: e.target.value })} />}
            </Campo>
            <Campo
              etiqueta="Dirección de la página"
              ayuda={!nuevo && initial.publicado ? 'Si la cambia, los enlaces ya compartidos dejan de funcionar.' : 'Solo minúsculas, números y guiones. Va después de /blog/.'}
            >
              {(c) => (
                <input {...c} value={form.slug} required minLength={3} pattern="[a-z0-9\-]+" title="Solo letras minúsculas, números y guiones" autoCapitalize="none" spellCheck={false}
                  onChange={(e) => { setSlugPropio(e.target.value !== ''); poner({ slug: e.target.value }) }} />
              )}
            </Campo>
          </div>
        </div>

        <BarraGuardar tipo="submit" sucio={sucio} guardando={saving} guardado={false} error={error} mensaje="Cambios sin guardar"
          accion={form.publicado ? (initial.publicado ? 'Guardar cambios' : 'Guardar y publicar') : 'Guardar borrador'} />
      </form>

      <SalidaSinGuardar activo={sucio && !saving} />
    </Pantalla>
  )
}

/** Envía el artículo y traduce los fallos a un texto para la persona. */
export async function guardarArticulo(url: string, metodo: 'POST' | 'PATCH', form: ArticuloForm): Promise<string | null> {
  try {
    const res = await fetch(url, {
      method: metodo,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    if (res.ok) return null
    const json = await res.json().catch(() => ({}))
    return `${json.error ?? 'No se guardó el artículo.'} Lo escrito sigue aquí.`
  } catch {
    return 'No se guardó. Revise la conexión e intente de nuevo; lo escrito sigue aquí.'
  }
}
