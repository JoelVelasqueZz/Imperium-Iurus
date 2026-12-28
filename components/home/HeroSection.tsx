'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'
import { ArrowRight, Phone } from 'lucide-react'
import Button from '@/components/ui/Button'
import { BRAND } from '@/lib/constants'
import { useSiteConfig, useUpdateConfig } from '@/components/providers/ConfigProvider'
import { BotonAtencion } from '@/components/shared/ContactoUrgente'
import EditableSection from '@/components/admin/EditableSection'
import SectionEditModal from '@/components/admin/SectionEditModal'
import ImageUploadField from '@/components/admin/ImageUploadField'
import { Field, Input, Textarea } from '@/components/admin/ConfigFormControls'

const CADA_MS = 5000

export default function HeroSection() {
  const [modalOpen, setModalOpen] = useState(false)
  const [fotoOpen, setFotoOpen] = useState(false)
  const { hero, imagenes } = useSiteConfig()
  const updateConfig = useUpdateConfig()
  const fotos = imagenes.hero_carousel

  const [actual, setActual] = useState(0)
  // Las demás fotos se cargan después de la primera, para no retrasarla.
  const [todas, setTodas] = useState(false)
  // Al elegir una foto con los puntos, el carrusel se queda en ella.
  const [detenido, setDetenido] = useState(false)

  useEffect(() => {
    const espera = setTimeout(() => setTodas(true), 1500)
    return () => clearTimeout(espera)
  }, [])

  useEffect(() => {
    if (detenido || fotos.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const reloj = setInterval(() => setActual((i) => (i + 1) % fotos.length), CADA_MS)
    return () => clearInterval(reloj)
  }, [detenido, fotos.length])

  /** Cada línea entra un poco después que la anterior. Es CSS: el texto ya viene en el HTML. */
  const entra = (orden: number) => ({ className: 'animate-entrar', style: { animationDelay: `${orden * 120}ms` } })

  return (
    <>
    <EditableSection onEdit={() => setModalOpen(true)} bottomButton>
    <section className="relative isolate flex min-h-[100svh] items-center overflow-hidden bg-card-bg pb-28 pt-[calc(60px+2rem)] md:pb-16 lg:pt-[calc(72px+2.5rem)]">
      {fotos.map((src, i) => (i === 0 || todas) && (
        <div key={i} className={`absolute inset-0 -z-20 [transition:opacity_1000ms_ease-in-out,transform_7000ms_ease-out] ${i === actual ? 'opacity-100' : 'opacity-0'} ${i === actual && todas ? 'motion-safe:scale-[1.06]' : ''}`}>
          <Image src={src} alt="" fill sizes="100vw" className="object-cover" priority={i === 0} quality={75} />
        </div>
      ))}
      {/* Más oscuro detrás del texto y más claro hacia los lados, para que la foto se vea. */}
      <div className="velo-portada absolute inset-0 -z-10" />

      <div className="contenedor text-center">
        <div {...entra(0)}>
          <p className="text-sm font-semibold text-gold-bright sm:text-base">{BRAND.location}</p>
        </div>

        <h1 className="mt-4 font-trajan text-portada font-bold uppercase text-texto sm:text-5xl sm:leading-[1.08] sm:tracking-[0.04em] lg:text-7xl lg:leading-[1.05]">
          <span className="block animate-entrar" style={{ animationDelay: '120ms' }}>{hero.title_before}</span>{' '}
          <span className="block animate-entrar text-gold" style={{ animationDelay: '300ms' }}>{hero.title_highlight}</span>{' '}
          <span className="block animate-entrar" style={{ animationDelay: '480ms' }}>{hero.title_after}</span>
        </h1>

        <div {...entra(5)}>
          <div className="raya mt-6 w-24" />
          <p className="mx-auto mt-6 max-w-2xl text-balance text-lg leading-relaxed text-texto lg:text-xl">{hero.subtitle}</p>
        </div>

        <div {...entra(6)}>
          <p className="mt-4 text-balance text-lg font-medium italic text-gold-bright">{hero.emotional}</p>
        </div>

        <div {...entra(7)}>
          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center sm:gap-4 lg:mt-10">
            <Button href="/contacto">{hero.cta_primary}</Button>
            <BotonAtencion titulo={hero.cta_urgent} variant="secondary">
              <Phone size={18} aria-hidden="true" /> {hero.cta_urgent}
            </BotonAtencion>
            <Button href="/agenda" variant="tertiary" className="sm:ml-3">
              {hero.cta_tertiary} <ArrowRight size={18} aria-hidden="true" />
            </Button>
          </div>

          {fotos.length > 1 && (
            <div className="mt-4 flex justify-center lg:mt-6">
              {fotos.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => { setTodas(true); setDetenido(true); setActual(i) }}
                  aria-label={`Ver foto ${i + 1} de ${fotos.length}`}
                  aria-current={i === actual || undefined}
                  className="group flex h-11 min-w-11 items-center justify-center"
                >
                  <span className={`h-1.5 rounded-full transition-all duration-300 ${i === actual ? 'w-8 bg-gold' : 'w-2.5 bg-texto/60 group-hover:bg-texto'}`} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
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
            Cambiar las fotos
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
            <Field label="Botón urgencia">
              <Input value={draft.cta_urgent} onChange={(e) => setDraft((p) => ({ ...p, cta_urgent: e.target.value }))} />
            </Field>
            <Field label="Botón agenda">
              <Input value={draft.cta_tertiary} onChange={(e) => setDraft((p) => ({ ...p, cta_tertiary: e.target.value }))} />
            </Field>
          </div>
        </>
      )}
    </SectionEditModal>

    {/* Guarda la clave `imagenes` completa. */}
    <SectionEditModal
      clave="imagenes"
      title="Fotos de la portada"
      value={imagenes}
      open={fotoOpen}
      onClose={() => setFotoOpen(false)}
      onSaved={(v) => updateConfig('imagenes', v)}
    >
      {(draft, setDraft) => (
        <div className="space-y-5">
          {draft.hero_carousel.map((foto, i) => (
            <ImageUploadField
              key={i}
              label={`Foto ${i + 1}`}
              value={foto}
              carpeta="hero"
              onChange={(url) => setDraft((p) => ({ ...p, hero_carousel: p.hero_carousel.map((u, idx) => (idx === i ? url : u)) }))}
            />
          ))}
        </div>
      )}
    </SectionEditModal>
    </>
  )
}
