'use client'

import { useState } from 'react'
import SectionHeader from '@/components/ui/SectionHeader'
import { useSiteConfig, useUpdateConfig } from '@/components/providers/ConfigProvider'
import EditableSection from '@/components/admin/EditableSection'
import SectionEditModal from '@/components/admin/SectionEditModal'
import { Field, Input, Textarea, ListEditor } from '@/components/admin/ConfigFormControls'

export default function EquipoSection() {
  const [modalOpen, setModalOpen] = useState(false)
  const { equipo_block } = useSiteConfig()
  const updateConfig = useUpdateConfig()
  return (
    <>
    <EditableSection onEdit={() => setModalOpen(true)}>
    <section className="sobre-piedra bg-stone py-12 lg:py-20">
      <div className="contenedor">
        <SectionHeader title={equipo_block.titulo} subtitle={equipo_block.subtitulo} />
        <ul className="grid border-t border-linea sm:grid-cols-2 sm:gap-x-14">
          {equipo_block.especialistas.map((name, index) => (
            <li key={index} className="titulo-fila border-b border-linea py-3.5 lg:py-4">{name}</li>
          ))}
        </ul>
        <p className="titulo-fila mt-8 lg:mt-12">{equipo_block.closing}</p>
      </div>
    </section>
    </EditableSection>

    <SectionEditModal
      clave="equipo_block"
      title="Editar equipo — Nosotros"
      value={equipo_block}
      open={modalOpen}
      onClose={() => setModalOpen(false)}
      onSaved={(v) => updateConfig('equipo_block', v)}
    >
      {(draft, setDraft) => (
        <>
          <Field label="Título de la sección">
            <Input value={draft.titulo} onChange={(e) => setDraft((p) => ({ ...p, titulo: e.target.value }))} />
          </Field>
          <Field label="Subtítulo de la sección">
            <Textarea rows={2} value={draft.subtitulo} onChange={(e) => setDraft((p) => ({ ...p, subtitulo: e.target.value }))} />
          </Field>
          <Field label="Especialistas (8 items)">
            <ListEditor
              items={draft.especialistas}
              onChange={(especialistas) => setDraft((p) => ({ ...p, especialistas }))}
              placeholder="Agregar especialista..."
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
