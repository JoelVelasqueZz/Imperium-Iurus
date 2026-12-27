'use client'

import { useState } from 'react'
import SectionHeader from '@/components/ui/SectionHeader'
import { philosophyPillars } from '@/lib/constants'
import { useSiteConfig, useUpdateConfig } from '@/components/providers/ConfigProvider'
import EditableSection from '@/components/admin/EditableSection'
import SectionEditModal from '@/components/admin/SectionEditModal'
import { Field, Input, Textarea } from '@/components/admin/ConfigFormControls'

const ROMANOS = philosophyPillars.map((p) => p.roman)

export default function FilosofiaSection() {
  const [modalOpen, setModalOpen] = useState(false)
  const { nosotros_page } = useSiteConfig()
  const updateConfig = useUpdateConfig()
  return (
    <>
    <EditableSection onEdit={() => setModalOpen(true)}>
    <section className="bg-primary py-12 lg:py-20">
      <div className="contenedor">
        <SectionHeader title={nosotros_page.filosofia_titulo} subtitle={nosotros_page.filosofia_subtitulo} />
        <div className="grid gap-y-6 sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-4 lg:gap-x-0 lg:divide-x lg:divide-linea">
          {nosotros_page.pilares.map((pillar, index) => (
            <article key={index} className="lg:px-7 lg:first:pl-0 lg:last:pr-0">
              <h3 className="titulo-fila">{pillar.title}</h3>
              <p className="mt-2 text-base leading-relaxed text-suave">{pillar.text}</p>
            </article>
          ))}
        </div>
        <p className="titulo-fila mt-8 text-gold lg:mt-12">{nosotros_page.filosofia_closing}</p>
      </div>
    </section>
    </EditableSection>

    <SectionEditModal
      clave="nosotros_page"
      title="Editar filosofía — Nosotros"
      value={nosotros_page}
      open={modalOpen}
      onClose={() => setModalOpen(false)}
      onSaved={(v) => updateConfig('nosotros_page', v)}
    >
      {(draft, setDraft) => (
        <>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Título de la sección">
              <Input value={draft.filosofia_titulo} onChange={(e) => setDraft((p) => ({ ...p, filosofia_titulo: e.target.value }))} />
            </Field>
            <Field label="Subtítulo de la sección">
              <Input value={draft.filosofia_subtitulo} onChange={(e) => setDraft((p) => ({ ...p, filosofia_subtitulo: e.target.value }))} />
            </Field>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {draft.pilares.map((pilar, i) => (
              <div key={ROMANOS[i] ?? i} className="space-y-2 rounded-md border border-linea p-4">
                <p className="text-base font-semibold text-texto">{ROMANOS[i]}</p>
                <Field label="Título del pilar">
                  <Input
                    value={pilar.title}
                    onChange={(e) => setDraft((p) => ({
                      ...p,
                      pilares: p.pilares.map((x, idx) => (idx === i ? { ...x, title: e.target.value } : x)),
                    }))}
                  />
                </Field>
                <Field label="Texto del pilar">
                  <Textarea
                    rows={2}
                    value={pilar.text}
                    onChange={(e) => setDraft((p) => ({
                      ...p,
                      pilares: p.pilares.map((x, idx) => (idx === i ? { ...x, text: e.target.value } : x)),
                    }))}
                  />
                </Field>
              </div>
            ))}
          </div>
          <Field label="Frase de cierre">
            <Input value={draft.filosofia_closing} onChange={(e) => setDraft((p) => ({ ...p, filosofia_closing: e.target.value }))} />
          </Field>
        </>
      )}
    </SectionEditModal>
    </>
  )
}
