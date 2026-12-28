'use client'

import { useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import Button from '@/components/ui/Button'
import SectionHeader from '@/components/ui/SectionHeader'
import { useMediaQuery } from '@/components/ui/useMediaQuery'
import { serviceBlocks } from '@/lib/constants'
import { useSiteConfig, useUpdateConfig } from '@/components/providers/ConfigProvider'
import EditableSection from '@/components/admin/EditableSection'
import SectionEditModal from '@/components/admin/SectionEditModal'
import { Field, Input, Textarea, ListEditor } from '@/components/admin/ConfigFormControls'
import ImageUploadField from '@/components/admin/ImageUploadField'
import type { ImagenesConfig } from '@/lib/config-utils'

export default function ServicesBlock({ bottomButton = false, centrado = false }: { bottomButton?: boolean; centrado?: boolean }) {
  // Teléfono: acordeón, todo cerrado. Escritorio: lista a la izquierda y siempre un área a la derecha.
  const [abierta, setAbierta] = useState<string | null>(null)
  const escritorio = useMediaQuery('(min-width: 1024px)')
  const [textModalOpen, setTextModalOpen] = useState(false)
  const [imagesModalOpen, setImagesModalOpen] = useState(false)
  const { imagenes, services_block } = useSiteConfig()
  const updateConfig = useUpdateConfig()

  return (
    <>
    <EditableSection onEdit={() => setTextModalOpen(true)} label="Editar textos" bottomButton={bottomButton}>
    <section className="sobre-piedra bg-stone-light py-12 lg:py-20">
      <div className="contenedor">
        <SectionHeader
          eyebrow={services_block.eyebrow}
          title={services_block.titulo}
          subtitle={services_block.subtitulo}
          centrado={centrado}
        />
        <div data-aparece="" className="border-t border-linea lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:grid-rows-[repeat(4,auto)_1fr] lg:border-t-0">
          {serviceBlocks.map(({ id, icon: Icon }, index) => {
            const { title, headline, desc, services, impact } = services_block.items[index] ?? serviceBlocks[index]
            const visible = abierta === id
            const porDefecto = abierta === null && index === 0
            const activa = visible || (escritorio && porDefecto)
            return (
              <article key={id} className="border-b border-linea lg:contents">
                <h3 className="lg:col-start-1">
                  <button
                    type="button"
                    onClick={() => setAbierta(visible && !escritorio ? null : id)}
                    aria-expanded={activa}
                    aria-controls={`area-${id}`}
                    className={`flex min-h-16 w-full items-center gap-4 py-3 text-left font-inter text-lg text-texto transition-colors lg:border-b lg:border-l-4 lg:border-b-linea lg:px-5 lg:py-5 ${
                      activa ? 'font-semibold lg:border-l-primary lg:bg-stone' : 'font-semibold lg:border-l-transparent lg:font-medium lg:hover:bg-stone/60'
                    }`}
                  >
                    <Icon size={24} className="shrink-0" aria-hidden="true" />
                    <span className="flex-1">{title}</span>
                    <ChevronDown size={22} className={`shrink-0 transition-transform lg:-rotate-90 ${visible ? 'rotate-180 lg:-rotate-90' : ''}`} aria-hidden="true" />
                  </button>
                </h3>
                <div
                  id={`area-${id}`}
                  className={`pb-6 lg:col-start-2 lg:row-span-5 lg:row-start-1 lg:py-2 lg:pl-12 ${
                    visible ? 'animate-subir' : porDefecto ? 'hidden lg:block' : 'hidden'
                  }`}
                >
                  <p className="max-w-[28ch] text-xl font-semibold leading-snug text-texto lg:text-2xl">{headline}</p>
                  <p className="lectura mt-3">{desc}</p>
                  <ul className="mt-5 grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
                    {services.map((service) => (
                      <li key={service} className="flex gap-2.5 text-base text-texto">
                        <Check size={18} className="mt-1 shrink-0" aria-hidden="true" />
                        {service}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-6 max-w-[60ch] text-base font-semibold text-texto">{impact}</p>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
    </EditableSection>

    {/* Modal para editar textos */}
    <SectionEditModal
      clave="services_block"
      title="Editar áreas de práctica — Textos"
      value={services_block}
      open={textModalOpen}
      onClose={() => setTextModalOpen(false)}
      onSaved={(v) => updateConfig('services_block', v)}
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
          <Button
            variant="secondary"
            compacto
            onClick={() => { setTextModalOpen(false); setImagesModalOpen(true) }}
          >
            Fotos de esta sección
          </Button>
          <div className="space-y-4">
            {draft.items.map((service, i) => (
              <div key={serviceBlocks[i]?.title ?? `servicio-${i}`} className="space-y-3 rounded-md border border-linea p-4">
                <p className="text-base font-semibold text-texto">
                  {serviceBlocks[i]?.title ?? `Área ${i + 1}`}
                </p>
                <Field label="Título">
                  <Input
                    value={service.title}
                    onChange={(e) => setDraft((p) => ({
                      ...p,
                      items: p.items.map((x, idx) => (idx === i ? { ...x, title: e.target.value } : x)),
                    }))}
                  />
                </Field>
                <Field label="Encabezado (headline)">
                  <Input
                    value={service.headline}
                    onChange={(e) => setDraft((p) => ({
                      ...p,
                      items: p.items.map((x, idx) => (idx === i ? { ...x, headline: e.target.value } : x)),
                    }))}
                  />
                </Field>
                <Field label="Descripción">
                  <Textarea
                    rows={2}
                    value={service.desc}
                    onChange={(e) => setDraft((p) => ({
                      ...p,
                      items: p.items.map((x, idx) => (idx === i ? { ...x, desc: e.target.value } : x)),
                    }))}
                  />
                </Field>
                <Field label="Servicios (lista)">
                  <ListEditor
                    items={service.services}
                    onChange={(services) => setDraft((p) => ({
                      ...p,
                      items: p.items.map((x, idx) => (idx === i ? { ...x, services } : x)),
                    }))}
                    placeholder="Agregar servicio..."
                  />
                </Field>
                <Field label="Frase de impacto">
                  <Input
                    value={service.impact}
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
      title="Editar áreas de práctica — Imágenes"
      value={imagenes}
      open={imagesModalOpen}
      onClose={() => setImagesModalOpen(false)}
      onSaved={(v) => updateConfig('imagenes', v)}
    >
      {(draft, setDraft) => (
        <div className="space-y-4">
          <p className="text-base text-suave">Por ahora estas fotos no se muestran en la página. Se conservan para cuando haya fotos reales de la firma.</p>
          {serviceBlocks.map(({ id, title }, i) => (
            <div key={id} className="rounded-md border border-linea p-4">
              <p className="mb-3 text-base font-semibold text-texto">{title}</p>
              <ImageUploadField
                label="Imagen de fondo"
                value={draft.servicios[id as keyof typeof draft.servicios]}
                carpeta="servicios"
                onChange={(url) => setDraft((p) => ({
                  ...p,
                  servicios: { ...p.servicios, [id]: url },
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
