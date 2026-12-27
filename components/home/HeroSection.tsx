'use client'

import Image from 'next/image'
import { useState } from 'react'
import Button from '@/components/ui/Button'
import { BRAND } from '@/lib/constants'
import { fotoPortada, type HeroConfig } from '@/lib/config-utils'
import { useSiteConfig, useUpdateConfig } from '@/components/providers/ConfigProvider'
import { BotonesUrgencia, useContactoUrgente } from '@/components/shared/ContactoUrgente'
import EditableSection from '@/components/admin/EditableSection'
import SectionEditModal from '@/components/admin/SectionEditModal'
import ImageUploadField from '@/components/admin/ImageUploadField'
import { Field, Input, Textarea } from '@/components/admin/ConfigFormControls'

/** La portada sin el modo edición. Una sola foto y sin animación: el título y el teléfono se ven al instante. */
export function PortadaVista({ hero, foto }: { hero: HeroConfig; foto: string }) {
  const { enHorario, hayTelefono, telefono, telUrl, mensajeFuera } = useContactoUrgente()

  return (
    <section className="bg-barra pt-[60px] lg:pt-[72px]">
      <div className="contenedor grid gap-8 pb-0 pt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-stretch lg:gap-12 lg:py-14">
        <div>
          <p className="text-sm font-medium text-suave">{BRAND.location}</p>

          <h1 className="mt-3 text-balance font-trajan text-portada font-bold uppercase text-texto lg:mt-4 lg:text-portada-lg">
            {hero.title_before}{' '}
            <span className="text-gold">{hero.title_highlight}</span>{' '}
            {hero.title_after}
          </h1>

          <div id="contacto-portada" className="mt-5 lg:mt-7">
            <p className="text-base font-medium text-texto">{hero.cta_urgent}</p>
            {hayTelefono && (
              <a href={telUrl} className="inline-flex min-h-11 items-center whitespace-nowrap font-inter text-[1.75rem] font-semibold tabular-nums text-gold hover:text-gold-bright lg:text-4xl">
                {telefono}
              </a>
            )}
            <BotonesUrgencia className="mt-2 lg:mt-3" />
            {!enHorario && mensajeFuera && <p className="mt-3 max-w-[52ch] text-sm text-suave">{mensajeFuera}</p>}
          </div>

          <p className="mt-6 max-w-[58ch] text-lg leading-relaxed text-suave lg:mt-8">{hero.subtitle}</p>
          <p className="mt-3 max-w-[58ch] text-base font-semibold text-texto">{hero.emotional}</p>

          <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-6">
            <Button href="/contacto" variant="secondary" className="w-full sm:w-auto">{hero.cta_primary}</Button>
            <Button href="/agenda" variant="tertiary">{hero.cta_tertiary}</Button>
          </div>
        </div>

        <div className="relative -mx-4 h-44 overflow-hidden min-[430px]:-mx-5 sm:h-64 lg:mx-0 lg:h-auto lg:min-h-[26rem]">
          <Image src={foto} alt="" fill priority sizes="(min-width: 1024px) 26rem, 100vw" className="object-cover object-[100%_70%]" quality={75} />
        </div>
      </div>
    </section>
  )
}

export default function HeroSection() {
  const [modalOpen, setModalOpen] = useState(false)
  const [fotoOpen, setFotoOpen] = useState(false)
  const { hero, imagenes } = useSiteConfig()
  const updateConfig = useUpdateConfig()
  return (
    <>
    <EditableSection onEdit={() => setModalOpen(true)} bottomButton>
      <PortadaVista hero={hero} foto={fotoPortada(imagenes)} />
    </EditableSection>

    <SectionEditModal
      clave="hero"
      title="Editar portada"
      value={hero}
      open={modalOpen}
      onClose={() => setModalOpen(false)}
      onSaved={(v) => updateConfig('hero', v)}
    >
      {(draft, setDraft) => (
        <>
          <Button variant="secondary" compacto onClick={() => { setModalOpen(false); setFotoOpen(true) }}>
            Cambiar la foto
          </Button>
          <div className="grid gap-5 md:grid-cols-3">
            <Field label="Título — parte 1">
              <Input value={draft.title_before} onChange={(e) => setDraft((p) => ({ ...p, title_before: e.target.value }))} />
            </Field>
            <Field label="Título — parte 2 (dorada)">
              <Input value={draft.title_highlight} onChange={(e) => setDraft((p) => ({ ...p, title_highlight: e.target.value }))} />
            </Field>
            <Field label="Título — parte 3">
              <Input value={draft.title_after} onChange={(e) => setDraft((p) => ({ ...p, title_after: e.target.value }))} />
            </Field>
          </div>
          <Field label="Subtítulo">
            <Textarea rows={3} value={draft.subtitle} onChange={(e) => setDraft((p) => ({ ...p, subtitle: e.target.value }))} />
          </Field>
          <Field label="Frase emocional">
            <Input value={draft.emotional} onChange={(e) => setDraft((p) => ({ ...p, emotional: e.target.value }))} />
          </Field>
          <div className="grid gap-5 md:grid-cols-3">
            <Field label="Botón principal">
              <Input value={draft.cta_primary} onChange={(e) => setDraft((p) => ({ ...p, cta_primary: e.target.value }))} />
            </Field>
            <Field label="Texto sobre el teléfono">
              <Input value={draft.cta_urgent} onChange={(e) => setDraft((p) => ({ ...p, cta_urgent: e.target.value }))} />
            </Field>
            <Field label="Botón agenda">
              <Input value={draft.cta_tertiary} onChange={(e) => setDraft((p) => ({ ...p, cta_tertiary: e.target.value }))} />
            </Field>
          </div>
        </>
      )}
    </SectionEditModal>

    {/* Guarda la clave `imagenes` completa: las otras dos fotos de la portada se conservan. */}
    <SectionEditModal
      clave="imagenes"
      title="Foto de la portada"
      value={imagenes}
      open={fotoOpen}
      onClose={() => setFotoOpen(false)}
      onSaved={(v) => updateConfig('imagenes', v)}
    >
      {(draft, setDraft) => (
        <ImageUploadField
          label="Foto"
          value={draft.hero_carousel[0] ?? ''}
          carpeta="hero"
          onChange={(url) => setDraft((p) => ({ ...p, hero_carousel: [url, ...p.hero_carousel.slice(1)] }))}
        />
      )}
    </SectionEditModal>
    </>
  )
}
