'use client'

import { useState } from 'react'
import Button from '@/components/ui/Button'
import { useSiteConfig, useUpdateConfig } from '@/components/providers/ConfigProvider'
import EditableSection from '@/components/admin/EditableSection'
import SectionEditModal from '@/components/admin/SectionEditModal'
import { Field, Input } from '@/components/admin/ConfigFormControls'

export default function FinalCTA() {
  const [modalOpen, setModalOpen] = useState(false)
  const { final_cta } = useSiteConfig()
  const updateConfig = useUpdateConfig()
  return (
    <>
    <EditableSection onEdit={() => setModalOpen(true)}>
    <section className="bg-card-bg py-12 lg:py-20">
      <div className="contenedor text-center">
        <h2 className="titulo-pagina uppercase">{final_cta.titulo}</h2>
        <div className="mx-auto mt-5 h-0.5 w-24 bg-gold" />
        <p className="entrada mx-auto mt-5">{final_cta.subtitulo}</p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row lg:mt-9">
          <Button href={final_cta.boton_url}>{final_cta.boton}</Button>
          <Button href={final_cta.boton2_url} variant="secondary">{final_cta.boton2}</Button>
        </div>
      </div>
    </section>
    </EditableSection>

    <SectionEditModal
      clave="final_cta"
      title="Editar cierre"
      value={final_cta}
      open={modalOpen}
      onClose={() => setModalOpen(false)}
      onSaved={(v) => updateConfig('final_cta', v)}
    >
      {(draft, setDraft) => (
        <div className="space-y-5">
          <Field label="Título">
            <Input value={draft.titulo} onChange={(e) => setDraft((p) => ({ ...p, titulo: e.target.value }))} />
          </Field>
          <Field label="Subtítulo">
            <Input value={draft.subtitulo} onChange={(e) => setDraft((p) => ({ ...p, subtitulo: e.target.value }))} />
          </Field>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Texto del botón principal">
              <Input value={draft.boton} onChange={(e) => setDraft((p) => ({ ...p, boton: e.target.value }))} />
            </Field>
            <Field label="Texto del segundo botón">
              <Input value={draft.boton2} onChange={(e) => setDraft((p) => ({ ...p, boton2: e.target.value }))} />
            </Field>
          </div>
        </div>
      )}
    </SectionEditModal>
    </>
  )
}
