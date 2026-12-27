'use client'

import { useState } from 'react'
import Highlight from '@/components/ui/Highlight'
import SectionHeader from '@/components/ui/SectionHeader'
import { useSiteConfig, useUpdateConfig } from '@/components/providers/ConfigProvider'
import EditableSection from '@/components/admin/EditableSection'
import SectionEditModal from '@/components/admin/SectionEditModal'
import { Field, Input, Textarea, ListEditor } from '@/components/admin/ConfigFormControls'

export default function PorQueSection() {
  const [modalOpen, setModalOpen] = useState(false)
  const { por_que_block } = useSiteConfig()
  const updateConfig = useUpdateConfig()
  return (
    <>
    <EditableSection onEdit={() => setModalOpen(true)}>
    <section className="bg-barra py-12 lg:py-20">
      <div className="contenedor">
        <SectionHeader title={por_que_block.titulo} subtitle={por_que_block.subtitulo} centrado />
        <ul className="flex flex-wrap justify-center gap-2.5 lg:grid lg:grid-cols-5 lg:gap-4">
          {por_que_block.items.map((risk, index) => (
            <li key={index} data-aparece="" className="flex min-h-12 items-center justify-center rounded-md border border-linea bg-panel px-4 py-3 text-center transition-colors hover:border-gold text-base font-semibold leading-snug text-gold lg:min-h-20 lg:text-lg">{risk}</li>
          ))}
        </ul>
        <p data-aparece="" className="lectura mx-auto mt-8 text-center lg:mt-10 lg:text-lg">
          <Highlight text={por_que_block.texto} phrases={['antes de que una crisis jurídica genere daños irreversibles']} className="font-semibold text-texto" />
        </p>
        <p data-aparece="" className="mt-6 text-balance text-center font-trajan text-xl font-bold uppercase leading-snug text-texto lg:mt-8 lg:text-[1.75rem] lg:tracking-[0.04em]">{por_que_block.closing}</p>
      </div>
    </section>
    </EditableSection>

    <SectionEditModal
      clave="por_que_block"
      title="Editar '¿Por qué existimos?' — Nosotros"
      value={por_que_block}
      open={modalOpen}
      onClose={() => setModalOpen(false)}
      onSaved={(v) => updateConfig('por_que_block', v)}
    >
      {(draft, setDraft) => (
        <>
          <Field label="Título de la sección">
            <Input value={draft.titulo} onChange={(e) => setDraft((p) => ({ ...p, titulo: e.target.value }))} />
          </Field>
          <Field label="Subtítulo de la sección">
            <Textarea rows={2} value={draft.subtitulo} onChange={(e) => setDraft((p) => ({ ...p, subtitulo: e.target.value }))} />
          </Field>
          <Field label="Lista de riesgos (5 items)">
            <ListEditor
              items={draft.items}
              onChange={(items) => setDraft((p) => ({ ...p, items }))}
              placeholder="Agregar riesgo..."
            />
          </Field>
          <Field label="Texto principal">
            <Textarea rows={3} value={draft.texto} onChange={(e) => setDraft((p) => ({ ...p, texto: e.target.value }))} />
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
