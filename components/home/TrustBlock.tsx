'use client'

import { useState } from 'react'
import SectionHeader from '@/components/ui/SectionHeader'
import { trustCards } from '@/lib/constants'
import { useSiteConfig, useUpdateConfig } from '@/components/providers/ConfigProvider'
import EditableSection from '@/components/admin/EditableSection'
import SectionEditModal from '@/components/admin/SectionEditModal'
import { Field, Input, Textarea } from '@/components/admin/ConfigFormControls'
import Highlight from '@/components/ui/Highlight'

const BODY_HIGHLIGHTS: string[][] = [
  ['investigaciones penales complejas'],
  [],
  ['reputación'],
  [],
  [],
  [],
]

export default function TrustBlock() {
  const [modalOpen, setModalOpen] = useState(false)
  const { trust_block } = useSiteConfig()
  const updateConfig = useUpdateConfig()
  return (
    <>
    <EditableSection onEdit={() => setModalOpen(true)}>
    <section className="bg-primary py-12 lg:py-20">
      <div className="contenedor">
        <SectionHeader
          eyebrow={trust_block.eyebrow}
          title={trust_block.titulo}
          subtitle={trust_block.subtitulo}
        />
        <div className="grid gap-x-14 gap-y-8 lg:grid-cols-2 lg:gap-y-12">
          {trustCards.map(({ icon: Icon }, index) => {
            const { title, body, sub } = trust_block.tarjetas[index] ?? trustCards[index]
            return (
              <article key={index} className="flex gap-4 lg:gap-5">
                <Icon className="mt-0.5 shrink-0 text-gold" size={26} aria-hidden="true" />
                <div>
                  <h3 className="titulo-fila text-balance">{title}</h3>
                  <p className="mt-2 text-base leading-relaxed text-suave">
                    <Highlight text={body} phrases={BODY_HIGHLIGHTS[index] ?? []} className="font-semibold text-texto" />
                  </p>
                  <p className="mt-2 text-base font-medium text-gold">{sub}</p>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
    </EditableSection>

    <SectionEditModal
      clave="trust_block"
      title="Editar bloque de confianza"
      value={trust_block}
      open={modalOpen}
      onClose={() => setModalOpen(false)}
      onSaved={(v) => updateConfig('trust_block', v)}
    >
      {(draft, setDraft) => (
        <>
          <Field label="Eyebrow (texto pequeño superior)">
            <Input value={draft.eyebrow} onChange={(e) => setDraft((p) => ({ ...p, eyebrow: e.target.value }))} />
          </Field>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Título de la sección">
              <Input value={draft.titulo} onChange={(e) => setDraft((p) => ({ ...p, titulo: e.target.value }))} />
            </Field>
            <Field label="Subtítulo de la sección">
              <Input value={draft.subtitulo} onChange={(e) => setDraft((p) => ({ ...p, subtitulo: e.target.value }))} />
            </Field>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {draft.tarjetas.map((tarjeta, i) => (
              <div key={trustCards[i]?.title ?? `tarjeta-${i}`} className="space-y-2 border border-border bg-card-bg p-4">
                <Input
                  value={tarjeta.title}
                  placeholder="Título de la tarjeta"
                  onChange={(e) => setDraft((p) => ({
                    ...p,
                    tarjetas: p.tarjetas.map((t, idx) => (idx === i ? { ...t, title: e.target.value } : t)),
                  }))}
                />
                <Textarea
                  rows={2}
                  value={tarjeta.body}
                  placeholder="Descripción"
                  onChange={(e) => setDraft((p) => ({
                    ...p,
                    tarjetas: p.tarjetas.map((t, idx) => (idx === i ? { ...t, body: e.target.value } : t)),
                  }))}
                />
                <Input
                  value={tarjeta.sub}
                  placeholder="Línea de impacto (dorada)"
                  onChange={(e) => setDraft((p) => ({
                    ...p,
                    tarjetas: p.tarjetas.map((t, idx) => (idx === i ? { ...t, sub: e.target.value } : t)),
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
