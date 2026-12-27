'use client'

import { useState } from 'react'
import SectionHeader from '@/components/ui/SectionHeader'
import { useSiteConfig, useUpdateConfig } from '@/components/providers/ConfigProvider'
import EditableSection from '@/components/admin/EditableSection'
import SectionEditModal from '@/components/admin/SectionEditModal'
import { Field, Input, Textarea } from '@/components/admin/ConfigFormControls'

export default function MetodologiaSection() {
  const [modalOpen, setModalOpen] = useState(false)
  const { metodologia_block } = useSiteConfig()
  const updateConfig = useUpdateConfig()
  return (
    <>
    <EditableSection onEdit={() => setModalOpen(true)}>
    <section className="sobre-piedra bg-stone-light py-12 lg:py-20">
      <div className="contenedor">
        <SectionHeader title={metodologia_block.titulo} subtitle={metodologia_block.subtitulo} />
        {/* Los números se quedan: aquí sí son pasos en orden. */}
        <ol className="grid lg:grid-flow-col lg:grid-cols-2 lg:grid-rows-3 lg:gap-x-14">
          {metodologia_block.pasos.map(({ titulo, texto }, index) => (
            <li key={index} className="group relative flex gap-4 pb-7 last:pb-0 lg:pb-9">
              <span className="absolute bottom-0 left-[1.1875rem] top-10 w-px bg-linea group-last:hidden lg:group-[&:nth-child(3n)]:hidden" aria-hidden="true" />
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary font-inter text-lg font-semibold text-gold" aria-hidden="true">{index + 1}</span>
              <div className="pt-1.5">
                <h3 className="titulo-fila">{titulo}</h3>
                <p className="mt-1.5 text-base leading-relaxed text-suave">{texto}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
    </EditableSection>

    <SectionEditModal
      clave="metodologia_block"
      title="Editar metodología — Nosotros"
      value={metodologia_block}
      open={modalOpen}
      onClose={() => setModalOpen(false)}
      onSaved={(v) => updateConfig('metodologia_block', v)}
    >
      {(draft, setDraft) => (
        <>
          <Field label="Título de la sección">
            <Input value={draft.titulo} onChange={(e) => setDraft((p) => ({ ...p, titulo: e.target.value }))} />
          </Field>
          <Field label="Subtítulo de la sección">
            <Textarea rows={2} value={draft.subtitulo} onChange={(e) => setDraft((p) => ({ ...p, subtitulo: e.target.value }))} />
          </Field>
          <div className="grid gap-4 md:grid-cols-2">
            {draft.pasos.map((paso, i) => (
              <div key={i} className="space-y-2 rounded-md border border-linea p-4">
                <p className="text-base font-semibold text-texto">Paso {i + 1}</p>
                <Input
                  value={paso.titulo}
                  placeholder="Título del paso"
                  onChange={(e) => setDraft((p) => ({
                    ...p,
                    pasos: p.pasos.map((x, idx) => (idx === i ? { ...x, titulo: e.target.value } : x)),
                  }))}
                />
                <Textarea
                  rows={2}
                  value={paso.texto}
                  placeholder="Descripción del paso"
                  onChange={(e) => setDraft((p) => ({
                    ...p,
                    pasos: p.pasos.map((x, idx) => (idx === i ? { ...x, texto: e.target.value } : x)),
                  }))}
                />
              </div>
            ))}
          </div>
        </>
      )}
    </SectionEditModal>
    </>
  )
}
