'use client'

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import Button from '@/components/ui/Button'
import SectionHeader from '@/components/ui/SectionHeader'
import { differentialItems } from '@/lib/constants'
import { useSiteConfig, useUpdateConfig } from '@/components/providers/ConfigProvider'
import EditableSection from '@/components/admin/EditableSection'
import SectionEditModal from '@/components/admin/SectionEditModal'
import { Field, Input, Textarea } from '@/components/admin/ConfigFormControls'
import ImageUploadField from '@/components/admin/ImageUploadField'
import type { ImagenesConfig } from '@/lib/config-utils'

export default function DifferentialBlock() {
  // En el teléfono la explicación se despliega al tocar el título; en escritorio siempre se ve.
  const [abierto, setAbierto] = useState<number | null>(null)
  const [textModalOpen, setTextModalOpen] = useState(false)
  const [imagesModalOpen, setImagesModalOpen] = useState(false)
  const { differential_block, imagenes } = useSiteConfig()
  const updateConfig = useUpdateConfig()

  return (
    <>
    <EditableSection onEdit={() => setTextModalOpen(true)} label="Editar textos">
    <section className="bg-primary py-12 lg:py-20">
      <div className="contenedor">
        <SectionHeader
          eyebrow={differential_block.eyebrow}
          title={differential_block.titulo}
          subtitle={differential_block.subtitulo}
        />

        {/* La frase de impacto manda; el título y el texto la explican. */}
        <div className="divide-y divide-linea border-y border-linea">
          {differentialItems.map(({ icon: Icon }, index) => {
            const { title, text, impact } = differential_block.items[index] ?? differentialItems[index]
            return (
              <article key={index} className="grid gap-1 py-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14 lg:py-7">
                <p className="text-balance text-xl font-semibold leading-snug text-texto lg:text-2xl">{impact}</p>
                <div>
                  <h3 className="text-base font-semibold text-gold">
                    <button
                      type="button"
                      onClick={() => setAbierto(abierto === index ? null : index)}
                      aria-expanded={abierto === index}
                      aria-controls={`diferencial-${index}`}
                      className="flex min-h-11 w-full items-center gap-2.5 text-left lg:hidden"
                    >
                      <Icon size={20} className="shrink-0" aria-hidden="true" />
                      <span className="flex-1">{title}</span>
                      <ChevronDown size={20} className={`shrink-0 transition-transform ${abierto === index ? 'rotate-180' : ''}`} aria-hidden="true" />
                    </button>
                    <span className="hidden items-center gap-2.5 lg:flex">
                      <Icon size={20} className="shrink-0" aria-hidden="true" />
                      {title}
                    </span>
                  </h3>
                  <p id={`diferencial-${index}`} className={`mt-1.5 text-base leading-relaxed text-suave lg:block ${abierto === index ? 'animate-aparecer' : 'hidden'}`}>{text}</p>
                </div>
              </article>
            )
          })}
        </div>

        <div className="mt-8 flex flex-col items-start gap-4 lg:mt-12 lg:flex-row lg:items-center lg:justify-between">
          <p className="titulo-fila">{differential_block.closing}</p>
          <Button href="/contacto" variant="secondary" className="w-full sm:w-auto">{differential_block.cta}</Button>
        </div>
      </div>
    </section>
    </EditableSection>

    {/* Modal para editar textos */}
    <SectionEditModal
      clave="differential_block"
      title="Editar diferencial — Textos"
      value={differential_block}
      open={textModalOpen}
      onClose={() => setTextModalOpen(false)}
      onSaved={(v) => updateConfig('differential_block', v)}
    >
      {(draft, setDraft) => (
        <>
          <Field label="Eyebrow (texto pequeño superior)">
            <Input value={draft.eyebrow} onChange={(e) => setDraft((p) => ({ ...p, eyebrow: e.target.value }))} />
          </Field>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Título de la sección">
              <Input value={draft.titulo} onChange={(e) => setDraft((p) => ({ ...p, titulo: e.target.value }))} />
            </Field>
            <Field label="Subtítulo de la sección">
              <Input value={draft.subtitulo} onChange={(e) => setDraft((p) => ({ ...p, subtitulo: e.target.value }))} />
            </Field>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Frase de cierre">
              <Input value={draft.closing} onChange={(e) => setDraft((p) => ({ ...p, closing: e.target.value }))} />
            </Field>
            <Field label="Texto del botón CTA">
              <Input value={draft.cta} onChange={(e) => setDraft((p) => ({ ...p, cta: e.target.value }))} />
            </Field>
          </div>
          <button
            type="button"
            onClick={() => { setTextModalOpen(false); setImagesModalOpen(true) }}
            className="w-full border border-gold/50 px-4 py-3 font-montserrat text-xs font-bold uppercase tracking-widest text-gold transition-colors hover:border-gold hover:bg-gold/10"
          >
            Editar imágenes de fondo →
          </button>
          <div className="space-y-4">
            {draft.items.map((diff, i) => (
              <div key={differentialItems[i]?.title ?? `diferencial-${i}`} className="space-y-3 border border-border bg-card-bg p-4">
                <p className="font-montserrat text-xs font-bold uppercase tracking-widest text-gold">
                  {differentialItems[i]?.title ?? `Diferencial ${i + 1}`}
                </p>
                <Field label="Título">
                  <Input
                    value={diff.title}
                    onChange={(e) => setDraft((p) => ({
                      ...p,
                      items: p.items.map((x, idx) => (idx === i ? { ...x, title: e.target.value } : x)),
                    }))}
                  />
                </Field>
                <Field label="Texto">
                  <Textarea
                    rows={2}
                    value={diff.text}
                    onChange={(e) => setDraft((p) => ({
                      ...p,
                      items: p.items.map((x, idx) => (idx === i ? { ...x, text: e.target.value } : x)),
                    }))}
                  />
                </Field>
                <Field label="Frase de impacto">
                  <Input
                    value={diff.impact}
                    onChange={(e) => setDraft((p) => ({
                      ...p,
                      items: p.items.map((x, idx) => (idx === i ? { ...x, impact: e.target.value } : x)),
                    }))}
                  />
                </Field>
              </div>
            ))}
          </div>
        </>
      )}
    </SectionEditModal>

    {/* Modal separado para editar imágenes */}
    <SectionEditModal<ImagenesConfig>
      clave="imagenes"
      title="Editar diferencial — Imágenes"
      value={imagenes}
      open={imagesModalOpen}
      onClose={() => setImagesModalOpen(false)}
      onSaved={(v) => updateConfig('imagenes', v)}
    >
      {(draft, setDraft) => (
        <div className="space-y-4">
          {differentialItems.map(({ title }, i) => (
            <div key={title} className="border border-border bg-card-bg p-4">
              <p className="mb-3 font-montserrat text-xs font-bold uppercase tracking-widest text-gold">
                Slide {i + 1}: {title}
              </p>
              <ImageUploadField
                label="Imagen de fondo"
                value={draft.diferencial_carousel[i] ?? ''}
                carpeta="diferencial"
                onChange={(url) => setDraft((p) => ({
                  ...p,
                  diferencial_carousel: p.diferencial_carousel.map((u, idx) => (idx === i ? url : u)),
                }))}
              />
            </div>
          ))}
        </div>
      )}
    </SectionEditModal>
    </>
  )
}
