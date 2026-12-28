'use client'

import { useState } from 'react'
import { UserRound } from 'lucide-react'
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
        <SectionHeader title={equipo_block.titulo} subtitle={equipo_block.subtitulo} centrado />
        <ul className="grid gap-2.5 min-[360px]:grid-cols-2 min-[360px]:gap-3 lg:grid-cols-4 lg:gap-5">
          {equipo_block.especialistas.map((name, index) => (
            <li key={index} data-aparece="" className="group rounded-[10px] border border-linea bg-panel px-4 py-3 max-[359px]:flex max-[359px]:items-center max-[359px]:gap-4 min-[360px]:px-2 min-[360px]:py-5 min-[360px]:text-center lg:px-5 lg:py-7">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-gold bg-primary text-gold transition-transform duration-300 group-hover:scale-110 min-[360px]:mx-auto min-[360px]:mb-3 lg:mb-4 lg:h-16 lg:w-16">
                <UserRound className="h-6 w-6 lg:h-7 lg:w-7" aria-hidden="true" />
              </span>
              <h3 className="font-inter text-base font-semibold leading-snug text-texto lg:text-lg">{name}</h3>
            </li>
          ))}
        </ul>
        <p data-aparece="" className="cierre mt-8 lg:mt-12">{equipo_block.closing}</p>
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
