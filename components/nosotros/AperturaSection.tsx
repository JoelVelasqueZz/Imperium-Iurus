'use client'

import { useState } from 'react'
import { useSiteConfig, useUpdateConfig } from '@/components/providers/ConfigProvider'
import EditableSection from '@/components/admin/EditableSection'
import SectionEditModal from '@/components/admin/SectionEditModal'
import { Field, Input, Textarea } from '@/components/admin/ConfigFormControls'
import Highlight from '@/components/ui/Highlight'

export default function AperturaSection() {
  const [modalOpen, setModalOpen] = useState(false)
  const { nosotros_page } = useSiteConfig()
  const updateConfig = useUpdateConfig()
  return (
    <>
    <EditableSection onEdit={() => setModalOpen(true)} bottomButton>
    <section className="bajo-cabecera bg-card-bg pb-12 lg:pb-20">
      <div className="contenedor text-center">
        {nosotros_page.eyebrow && <p className="antetitulo mb-3 animate-entrar lg:text-base">{nosotros_page.eyebrow}</p>}
        <h1 style={{ animationDelay: '120ms' }} className="titulo-pagina animate-entrar mx-auto max-w-5xl uppercase max-[359px]:text-[1.625rem] lg:text-[3.5rem] lg:tracking-[0.03em]">{nosotros_page.titulo}</h1>
        <div className="raya mt-5 w-24" />
        <p style={{ animationDelay: '360ms' }} className="entrada mx-auto mt-6 animate-entrar">
          <Highlight
            text={nosotros_page.intro}
            phrases={['libertad', 'el patrimonio', 'la reputación', 'la continuidad empresarial']}
            className="font-semibold text-texto"
          />
        </p>
        <p style={{ animationDelay: '480ms' }} className="lectura mx-auto mt-6 animate-entrar !text-texto lg:text-lg">
          <Highlight text={nosotros_page.descripcion} phrases={['derecho penal estratégico']} className="font-semibold text-gold" />
        </p>
        <p style={{ animationDelay: '600ms' }} className="lectura mx-auto mt-4 animate-entrar lg:text-lg">
          <Highlight text={nosotros_page.tagline} phrases={['respuesta inmediata']} className="font-semibold text-texto" />
        </p>
      </div>
    </section>
    </EditableSection>

    <SectionEditModal
      clave="nosotros_page"
      title="Editar título e introducción — Nosotros"
      value={nosotros_page}
      open={modalOpen}
      onClose={() => setModalOpen(false)}
      onSaved={(v) => updateConfig('nosotros_page', v)}
    >
      {(draft, setDraft) => (
        <>
          <Field label="Texto pequeño sobre el título">
            <Input value={draft.eyebrow} onChange={(e) => setDraft((p) => ({ ...p, eyebrow: e.target.value }))} />
          </Field>
          <Field label="Título">
            <Input value={draft.titulo} onChange={(e) => setDraft((p) => ({ ...p, titulo: e.target.value }))} />
          </Field>
          <Field label="Introducción">
            <Textarea rows={3} value={draft.intro} onChange={(e) => setDraft((p) => ({ ...p, intro: e.target.value }))} />
          </Field>
          <Field label="Descripción de la firma">
            <Textarea rows={4} value={draft.descripcion} onChange={(e) => setDraft((p) => ({ ...p, descripcion: e.target.value }))} />
          </Field>
          <Field label="Frase final">
            <Textarea rows={2} value={draft.tagline} onChange={(e) => setDraft((p) => ({ ...p, tagline: e.target.value }))} />
          </Field>
        </>
      )}
    </SectionEditModal>
    </>
  )
}
