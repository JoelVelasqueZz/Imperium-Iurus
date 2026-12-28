'use client'

import { useState } from 'react'
import Image from 'next/image'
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
    <section className="sobre-piedra relative overflow-hidden bg-stone py-12 lg:py-20">
      {/* Águila de la firma como marca de agua */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
        <Image src="/isotipo-aguila.png" alt="" width={700} height={636} className="h-[80%] w-auto max-w-[90%] select-none object-contain opacity-[0.08]" />
      </div>

      <div className="contenedor relative">
        <SectionHeader title={metodologia_block.titulo} subtitle={metodologia_block.subtitulo} centrado />
        <div className="relative mx-auto max-w-4xl">
          <div data-aparece="crece" className="absolute bottom-0 left-2.5 top-0 w-0.5 -translate-x-1/2 bg-gold md:left-1/2" aria-hidden="true" />
          <ol className="space-y-4 md:space-y-6">
            {metodologia_block.pasos.map(({ titulo, texto }, index) => (
              <li key={index} data-aparece="" className="relative pl-9 md:grid md:grid-cols-2 md:gap-14 md:pl-0">
                <span className="absolute left-2.5 top-6 h-5 w-5 -translate-x-1/2 rounded-full border-[3px] border-gold bg-primary md:left-1/2" aria-hidden="true" />
                <div className={`rounded-[10px] border border-linea bg-panel p-5 lg:p-6 ${index % 2 === 0 ? 'md:col-start-2' : 'md:text-right'}`}>
                  <p className="text-sm font-semibold text-suave">Paso {index + 1}</p>
                  <h3 className="titulo-fila mt-1">{titulo}</h3>
                  <p className="mt-1.5 text-base leading-relaxed text-texto">{texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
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
