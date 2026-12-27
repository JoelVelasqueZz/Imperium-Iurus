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
        <SectionHeader title={confidencialidad_block.titulo} subtitle={confidencialidad_block.subtitulo} centrado />
        <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5 lg:gap-4">
          {confidencialidad_block.items.map((item, index) => (
            <li key={index} data-aparece="" className="group flex items-center gap-4 rounded-[10px] border border-linea bg-panel transition-colors hover:border-gold px-5 py-3.5 text-lg font-medium leading-snug text-texto lg:flex-col lg:gap-3 lg:px-3 lg:py-6 lg:text-center">
              <Lock className="shrink-0 text-gold transition-transform duration-300 group-hover:scale-110" size={26} aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
        <p data-aparece="" className="cierre mt-8 lg:mt-12">{confidencialidad_block.closing}</p>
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
