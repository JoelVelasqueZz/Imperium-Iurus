'use client'

import { useState } from 'react'
import Highlight from '@/components/ui/Highlight'
import SectionHeader from '@/components/ui/SectionHeader'
import { useSiteConfig, useUpdateConfig } from '@/components/providers/ConfigProvider'
import EditableSection from '@/components/admin/EditableSection'
import SectionEditModal from '@/components/admin/SectionEditModal'
import { Field, Input, Textarea } from '@/components/admin/ConfigFormControls'

export default function VisionSection() {
  const [modalOpen, setModalOpen] = useState(false)
  const { nosotros_page } = useSiteConfig()
  const updateConfig = useUpdateConfig()
  return (
    <>
    <EditableSection onEdit={() => setModalOpen(true)}>
    <section className="sobre-piedra bg-stone py-12 lg:py-20">
      <div className="contenedor text-center">
        <SectionHeader title={nosotros_page.vision_titulo} centrado className="mb-5 lg:mb-6" />
        <p data-aparece="" className="entrada mx-auto">
          <Highlight text={nosotros_page.vision} phrases={['más confiable, sofisticada e innovadora']} className="font-semibold text-texto" />
        </p>
        <p data-aparece="" className="mx-auto mt-7 max-w-4xl text-balance font-trajan text-xl font-bold uppercase leading-snug text-texto lg:mt-9 lg:text-[1.75rem] lg:tracking-[0.03em]">{nosotros_page.vision_tagline}</p>
      </div>
    </section>
    </EditableSection>

    <SectionEditModal
      clave="nosotros_page"
      title="Editar visión — Nosotros"
      value={nosotros_page}
      open={modalOpen}
      onClose={() => setModalOpen(false)}
      onSaved={(v) => updateConfig('nosotros_page', v)}
    >
      {(draft, setDraft) => (
        <>
          <Field label="Título de la sección">
            <Input value={draft.vision_titulo} onChange={(e) => setDraft((p) => ({ ...p, vision_titulo: e.target.value }))} />
          </Field>
          <Field label="Texto de la visión">
            <Textarea rows={4} value={draft.vision} onChange={(e) => setDraft((p) => ({ ...p, vision: e.target.value }))} />
          </Field>
          <Field label="Frase final">
            <Input value={draft.vision_tagline} onChange={(e) => setDraft((p) => ({ ...p, vision_tagline: e.target.value }))} />
          </Field>
        </>
      )}
    </SectionEditModal>
    </>
  )
}
