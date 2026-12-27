'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import Button from '@/components/ui/Button'
import SectionHeader from '@/components/ui/SectionHeader'
import { differentialItems } from '@/lib/constants'
import { useSiteConfig, useUpdateConfig } from '@/components/providers/ConfigProvider'
import EditableSection from '@/components/admin/EditableSection'
import SectionEditModal from '@/components/admin/SectionEditModal'
import { Field, Input, Textarea } from '@/components/admin/ConfigFormControls'
import ImageUploadField from '@/components/admin/ImageUploadField'
import type { ImagenesConfig } from '@/lib/config-utils'

const total = differentialItems.length

export default function DifferentialBlock() {
  const [actual, setActual] = useState(0)
  // Las demás fotos se cargan al usar el carrusel por primera vez.
  const [usado, setUsado] = useState(false)
  const inicioToque = useRef<number | null>(null)
  const [textModalOpen, setTextModalOpen] = useState(false)
  const [imagesModalOpen, setImagesModalOpen] = useState(false)
  const { differential_block, imagenes } = useSiteConfig()
  const updateConfig = useUpdateConfig()

  const ir = (i: number) => { setUsado(true); setActual((i + total) % total) }

  const flecha = (paso: 1 | -1, clase: string) => (
    <button
      type="button"
      onClick={() => ir(actual + paso)}
      aria-label={paso === 1 ? 'Siguiente' : 'Anterior'}
      className={`h-11 w-11 shrink-0 items-center justify-center rounded-md border border-campo bg-panel text-texto transition-colors hover:border-texto hover:bg-texto hover:text-text-light ${clase}`}
    >
      {paso === 1 ? <ChevronRight size={22} aria-hidden="true" /> : <ChevronLeft size={22} aria-hidden="true" />}
    </button>
  )

  return (
    <>
    <EditableSection onEdit={() => setTextModalOpen(true)} label="Editar textos">
    <section className="sobre-piedra bg-stone py-12 lg:py-20">
      <div className="contenedor">
        <SectionHeader
          eyebrow={differential_block.eyebrow}
          title={differential_block.titulo}
          subtitle={differential_block.subtitulo}
          centrado
        />

        <div data-aparece="" role="group" aria-roledescription="carrusel" aria-label={differential_block.titulo}>
          <div className="flex items-center gap-5">
            {flecha(-1, 'hidden lg:flex')}
            {/* Todas las láminas ocupan la misma celda: la altura no salta al cambiar. */}
            <div
              className="grid min-w-0 flex-1 overflow-hidden rounded-[10px] border border-linea bg-panel"
              aria-live="polite"
              onTouchStart={(e) => { inicioToque.current = e.touches[0].clientX }}
              onTouchEnd={(e) => {
                if (inicioToque.current === null) return
                const dx = e.changedTouches[0].clientX - inicioToque.current
                inicioToque.current = null
                if (Math.abs(dx) > 50) ir(actual + (dx < 0 ? 1 : -1))
              }}
            >
              {differentialItems.map(({ icon: Icon }, index) => {
                const { title, text, impact } = differential_block.items[index] ?? differentialItems[index]
                const visible = index === actual
                return (
                  <article
                    key={index}
                    aria-label={`${index + 1} de ${total}`}
                    className={`relative col-start-1 row-start-1 flex flex-col transition-[opacity,visibility,transform] duration-500 ease-out lg:min-h-[24rem] lg:justify-center ${visible ? 'visible opacity-100' : 'invisible translate-x-8 opacity-0'}`}
                  >
                    <div className="relative h-44 shrink-0 sm:h-60 lg:absolute lg:inset-y-0 lg:left-[46%] lg:right-0 lg:h-auto">
                      {(visible || usado) && (
                        <Image src={imagenes.diferencial_carousel[index] ?? '/IMG1.jpeg'} alt="" fill sizes="(min-width: 1024px) 600px, 100vw" className="object-cover" quality={75} />
                      )}
                      {/* En escritorio la foto ocupa la derecha y se funde con el lado del texto. */}
                      <div className="absolute inset-0 hidden bg-gradient-to-r from-stone-light to-stone-light/0 to-30% lg:block" />
                    </div>
                    <div className="relative p-5 lg:w-[48%] lg:py-12 lg:pl-12 lg:pr-3">
                      <span className="-mt-12 mb-4 flex h-14 w-14 items-center justify-center rounded-md border border-gold bg-primary text-gold lg:mb-6 lg:mt-0">
                        <Icon size={26} aria-hidden="true" />
                      </span>
                      <h3 className="text-balance font-inter text-xl font-semibold leading-snug text-texto lg:text-2xl">{title}</h3>
                      <p className="mt-3 text-base leading-relaxed text-texto lg:text-lg lg:leading-relaxed">{text}</p>
                      <p className="mt-4 text-base font-bold text-texto lg:mt-5 lg:text-lg">{impact}</p>
                    </div>
                  </article>
                )
              })}
            </div>
            {flecha(1, 'hidden lg:flex')}
          </div>

          <div className="mt-3 flex items-center justify-between lg:justify-center">
            {flecha(-1, 'flex lg:hidden')}
            <p className="text-base font-medium text-texto sm:hidden">{actual + 1} de {total}</p>
            <div className="hidden sm:flex">
              {differentialItems.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => ir(i)}
                  aria-label={`Diferencial ${i + 1} de ${total}`}
                  aria-current={i === actual || undefined}
                  className="group flex h-11 w-11 items-center justify-center"
                >
                  <span className={`h-2 rounded-full transition-all duration-300 ${i === actual ? 'w-6 bg-texto' : 'w-2 bg-campo group-hover:bg-texto'}`} />
                </button>
              ))}
            </div>
            {flecha(1, 'flex lg:hidden')}
          </div>
        </div>

        <div data-aparece="" className="mt-8 text-center lg:mt-10">
          <p className="titulo-fila text-balance">{differential_block.closing}</p>
          <Button href="/contacto" className="mt-5 w-full sm:w-auto">{differential_block.cta}</Button>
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
          <Field label="Texto pequeño sobre el título">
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
            <Field label="Texto del botón">
              <Input value={draft.cta} onChange={(e) => setDraft((p) => ({ ...p, cta: e.target.value }))} />
            </Field>
          </div>
          <Button
            variant="secondary"
            compacto
            onClick={() => { setTextModalOpen(false); setImagesModalOpen(true) }}
          >
            Fotos de esta sección
          </Button>
          <div className="space-y-4">
            {draft.items.map((diff, i) => (
              <div key={differentialItems[i]?.title ?? `diferencial-${i}`} className="space-y-3 rounded-md border border-linea p-4">
                <p className="text-base font-semibold text-texto">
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
            <div key={title} className="rounded-md border border-linea p-4">
              <p className="mb-3 text-base font-semibold text-texto">
                Foto {i + 1}: {title}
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
