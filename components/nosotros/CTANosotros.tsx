'use client'

import { useState } from 'react'
import Button from '@/components/ui/Button'
import { useSiteConfig, useUpdateConfig } from '@/components/providers/ConfigProvider'
import EditableSection from '@/components/admin/EditableSection'
import SectionEditModal from '@/components/admin/SectionEditModal'
import { Field, Input, Textarea } from '@/components/admin/ConfigFormControls'

export default function CTANosotros() {
  const [modalOpen, setModalOpen] = useState(false)
  const { cta_nosotros } = useSiteConfig()
  const updateConfig = useUpdateConfig()
  return (
    <>
    <EditableSection onEdit={() => setModalOpen(true)}>
    <section className="bg-card-bg py-12 lg:py-20">
      <div className="contenedor text-center">
        <h2 className="titulo-pagina mx-auto max-w-4xl uppercase max-[359px]:text-[1.625rem]">{cta_nosotros.titulo}</h2>
        <div className="mx-auto mt-5 h-0.5 w-24 bg-gold" />
        <p className="entrada mx-auto mt-5">{cta_nosotros.subtitulo}</p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row lg:mt-9">
          <Button href="/contacto">{cta_nosotros.boton_primary}</Button>
          <Button href="/contacto?tipo=urgencia" variant="secondary">{cta_nosotros.boton_secondary}</Button>
        </div>
      </div>
    </section>
    </EditableSection>

    <SectionEditModal
      clave="cta_nosotros"
      title="Editar cierre — Nosotros"
      value={cta_nosotros}
      open={modalOpen}
      onClose={() => setModalOpen(false)}
      onSaved={(v) => updateConfig('cta_nosotros', v)}
    >
      {(draft, setDraft) => (
        <>
          <Field label="Título">
            <Input value={draft.titulo} onChange={(e) => setDraft((p) => ({ ...p, titulo: e.target.value }))} />
          </Field>
          <Field label="Subtítulo">
            <Textarea rows={2} value={draft.subtitulo} onChange={(e) => setDraft((p) => ({ ...p, subtitulo: e.target.value }))} />
          </Field>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Botón principal">
              <Input value={draft.boton_primary} onChange={(e) => setDraft((p) => ({ ...p, boton_primary: e.target.value }))} />
            </Field>
            <Field label="Botón secundario">
              <Input value={draft.boton_secondary} onChange={(e) => setDraft((p) => ({ ...p, boton_secondary: e.target.value }))} />
            </Field>
          </div>
        </>
      )}
    </SectionEditModal>
    </>
  )
}
