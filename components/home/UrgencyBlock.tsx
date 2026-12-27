'use client'

import { useState } from 'react'
import { ArrowRight, ChevronDown } from 'lucide-react'
import Button from '@/components/ui/Button'
import IconoWhatsApp from '@/components/ui/IconoWhatsApp'
import SectionHeader from '@/components/ui/SectionHeader'
import { BotonAtencion, useContactoUrgente } from '@/components/shared/ContactoUrgente'
import { useSiteConfig, useUpdateConfig } from '@/components/providers/ConfigProvider'
import EditableSection from '@/components/admin/EditableSection'
import SectionEditModal from '@/components/admin/SectionEditModal'
import { Field, Input, Textarea, ListEditor } from '@/components/admin/ConfigFormControls'

export default function UrgencyBlock() {
  const [modalOpen, setModalOpen] = useState(false)
  // En el teléfono la lista de cada caso se despliega; en escritorio siempre se ve.
  const [abierto, setAbierto] = useState<number | null>(null)
  const { urgency_block } = useSiteConfig()
  const { waUrl } = useContactoUrgente()
  const updateConfig = useUpdateConfig()
  return (
    <>
    <EditableSection onEdit={() => setModalOpen(true)}>
    <section className="border-y border-gold/50 bg-primary py-12 lg:py-20">
      <div className="contenedor">
        <SectionHeader
          eyebrow={urgency_block.eyebrow}
          title={urgency_block.titulo}
          subtitle={urgency_block.texto_principal}
          centrado
          className="mb-5"
        />
        <p className="mx-auto mb-8 max-w-[60ch] text-balance text-center text-base font-semibold text-gold lg:mb-10">{urgency_block.badge}</p>

        <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
          {urgency_block.escenarios.map((item, index) => (
            <article key={index} data-aparece="" className="flex flex-col rounded-[10px] border border-linea bg-panel transition-colors hover:border-gold p-5 lg:p-7">
              <h3 className="titulo-fila text-balance">{item.titulo}</h3>
              <p className="mt-2 text-base font-medium text-gold">{item.subtitulo}</p>
              <button
                type="button"
                onClick={() => setAbierto(abierto === index ? null : index)}
                aria-expanded={abierto === index}
                aria-controls={`urgencia-${index}`}
                className="mt-2 flex min-h-11 items-center gap-2 self-start text-base font-medium text-texto underline underline-offset-4 lg:hidden"
              >
                {abierto === index ? 'Ocultar casos' : 'Ver casos'}
                <ChevronDown size={18} className={`transition-transform ${abierto === index ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
              <ul id={`urgencia-${index}`} className={`mt-2 space-y-2 text-base text-texto lg:mt-6 lg:block lg:flex-1 ${abierto === index ? 'animate-aparecer' : 'hidden'}`}>
                {item.items.map((listItem) => <li key={listItem} className="border-l-2 border-gold/50 pl-3">{listItem}</li>)}
              </ul>
              <Button href={waUrl} target="_blank" rel="noopener noreferrer" variant="secondary" className="mt-4 w-full lg:mt-7">
                <IconoWhatsApp /> {item.boton}
              </Button>
            </article>
          ))}
        </div>

        <div data-aparece="" className="mt-8 text-center lg:mt-12">
          <BotonAtencion titulo={urgency_block.cta} className="pulso w-full sm:w-auto sm:px-10">
            {urgency_block.cta} <ArrowRight size={18} aria-hidden="true" />
          </BotonAtencion>
          <p className="mt-4 text-base text-suave">{urgency_block.footer}</p>
        </div>
      </div>
    </section>
    </EditableSection>

    <SectionEditModal
      clave="urgency_block"
      title="Editar bloque de urgencia"
      value={urgency_block}
      open={modalOpen}
      onClose={() => setModalOpen(false)}
      onSaved={(v) => updateConfig('urgency_block', v)}
    >
      {(draft, setDraft) => (
        <>
          <Field label="Texto pequeño sobre el título">
            <Input value={draft.eyebrow} onChange={(e) => setDraft((p) => ({ ...p, eyebrow: e.target.value }))} />
          </Field>
          <Field label="Título">
            <Input value={draft.titulo} onChange={(e) => setDraft((p) => ({ ...p, titulo: e.target.value }))} />
          </Field>
          <Field label="Texto principal de la sección">
            <Textarea
              rows={2}
              value={draft.texto_principal}
              onChange={(e) => setDraft((p) => ({ ...p, texto_principal: e.target.value }))}
            />
          </Field>
          <Field label="Frase destacada">
            <Input value={draft.badge} onChange={(e) => setDraft((p) => ({ ...p, badge: e.target.value }))} />
          </Field>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Texto del botón">
              <Input value={draft.cta} onChange={(e) => setDraft((p) => ({ ...p, cta: e.target.value }))} />
            </Field>
            <Field label="Línea final">
              <Input value={draft.footer} onChange={(e) => setDraft((p) => ({ ...p, footer: e.target.value }))} />
            </Field>
          </div>
          <div className="space-y-4">
            {draft.escenarios.map((esc, i) => (
              <div key={i} className="space-y-3 rounded-md border border-linea p-4">
                <div className="grid gap-3 md:grid-cols-2">
                  <Field label="Título">
                    <Input
                      value={esc.titulo}
                      onChange={(e) => setDraft((p) => ({
                        ...p,
                        escenarios: p.escenarios.map((x, idx) => (idx === i ? { ...x, titulo: e.target.value } : x)),
                      }))}
                    />
                  </Field>
                  <Field label="Subtítulo">
                    <Input
                      value={esc.subtitulo}
                      onChange={(e) => setDraft((p) => ({
                        ...p,
                        escenarios: p.escenarios.map((x, idx) => (idx === i ? { ...x, subtitulo: e.target.value } : x)),
                      }))}
                    />
                  </Field>
                </div>
                <Field label="Lista de casos">
                  <ListEditor
                    items={esc.items}
                    onChange={(items) => setDraft((p) => ({
                      ...p,
                      escenarios: p.escenarios.map((x, idx) => (idx === i ? { ...x, items } : x)),
                    }))}
                    placeholder="Agregar un caso"
                  />
                </Field>
                <Field label="Texto del botón">
                  <Input
                    value={esc.boton}
                    onChange={(e) => setDraft((p) => ({
                      ...p,
                      escenarios: p.escenarios.map((x, idx) => (idx === i ? { ...x, boton: e.target.value } : x)),
                    }))}
                  />
                </Field>
              </div>
            ))}
          </div>
        </>
      )}
    </SectionEditModal>
    </>
  )
}
