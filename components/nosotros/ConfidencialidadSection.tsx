'use client'

import { useState } from 'react'
import { Lock } from 'lucide-react'
import SectionHeader from '@/components/ui/SectionHeader'
import { useSiteConfig, useUpdateConfig } from '@/components/providers/ConfigProvider'
import EditableSection from '@/components/admin/EditableSection'
import SectionEditModal from '@/components/admin/SectionEditModal'
import { Field, Input, Textarea, ListEditor } from '@/components/admin/ConfigFormControls'

export default function ConfidencialidadSection() {
  const [modalOpen, setModalOpen] = useState(false)
  const { confidencialidad_block } = useSiteConfig()
  const updateConfig = useUpdateConfig()
  return (
    <>
    <EditableSection onEdit={() => setModalOpen(true)}>
    <section className="bg-primary py-12 lg:py-20">
      <div className="contenedor">
        <Lock className="mb-4 text-gold" size={32} aria-hidden="true" />
        <SectionHeader title={confidencialidad_block.titulo} subtitle={confidencialidad_block.subtitulo} className="mb-6 lg:mb-8" />
        <ul className="max-w-3xl space-y-2 text-lg font-medium text-texto sm:columns-2 sm:gap-x-10">
          {confidencialidad_block.items.map((item, index) => <li key={index}>{item}</li>)}
        </ul>
        <p className="titulo-fila mt-8 text-gold lg:mt-10">{confidencialidad_block.closing}</p>
      </div>
    </section>
    </EditableSection>

    <SectionEditModal
      clave="confidencialidad_block"
      title="Editar confidencialidad — Nosotros"
      value={confidencialidad_block}
      open={modalOpen}
      onClose={() => setModalOpen(false)}
      onSaved={(v) => updateConfig('confidencialidad_block', v)}
    >
      {(draft, setDraft) => (
        <>
          <Field label="Título de la sección">
            <Input value={draft.titulo} onChange={(e) => setDraft((p) => ({ ...p, titulo: e.target.value }))} />
          </Field>
          <Field label="Subtítulo de la sección">
            <Textarea rows={2} value={draft.subtitulo} onChange={(e) => setDraft((p) => ({ ...p, subtitulo: e.target.value }))} />
          </Field>
          <Field label="Lista de casos (5)">
            <ListEditor
              items={draft.items}
              onChange={(items) => setDraft((p) => ({ ...p, items }))}
              placeholder="Agregar un caso"
            />
          </Field>
          <Field label="Frase de cierre">
            <Input value={draft.closing} onChange={(e) => setDraft((p) => ({ ...p, closing: e.target.value }))} />
          </Field>
        </>
      )}
    </SectionEditModal>
    </>
  )
}
