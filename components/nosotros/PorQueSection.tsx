'use client'

import { useState } from 'react'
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
      <div className="contenedor lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-16">
        <div>
          <SectionHeader title={por_que_block.titulo} subtitle={por_que_block.subtitulo} className="mb-5" />
          <p className="lectura">{por_que_block.texto}</p>
        </div>
        <ul className="mt-8 divide-y divide-linea border-y border-linea lg:mt-0 lg:self-start">
          {por_que_block.items.map((risk, index) => (
            <li key={index} className="titulo-fila py-3 lg:py-4">{risk}</li>
          ))}
        </ul>
        <p className="titulo-fila mt-8 text-gold lg:col-span-2 lg:mt-12">{por_que_block.closing}</p>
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
