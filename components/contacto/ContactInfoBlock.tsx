'use client'

import { useState } from 'react'
import { Clock, Mail, MapPin, Phone } from 'lucide-react'
import IconoWhatsApp from '@/components/ui/IconoWhatsApp'
import { useContactoUrgente } from '@/components/shared/ContactoUrgente'
import EditableSection from '@/components/admin/EditableSection'
import SectionEditModal from '@/components/admin/SectionEditModal'
import { Field, Input } from '@/components/admin/ConfigFormControls'
import { useSiteConfig, useUpdateConfig } from '@/components/providers/ConfigProvider'

type ContactoWithRedes = {
  direccion: string
  telefono: string
  correo: string
  horas: string
  emergencia: string
  linkedin: string
  instagram: string
  facebook: string
}

const ENLACE = 'inline-flex min-h-11 items-center gap-3 font-medium text-texto underline decoration-1 underline-offset-4 hover:decoration-2'

export default function ContactInfoBlock() {
  const [modalOpen, setModalOpen] = useState(false)
  const { contacto, redes_sociales } = useSiteConfig()
  const updateConfig = useUpdateConfig()
  const { hayTelefono, telUrl, waUrl } = useContactoUrgente()

  const combined: ContactoWithRedes = {
    direccion: contacto.direccion,
    telefono: contacto.telefono,
    correo: contacto.correo,
    horas: contacto.horas,
    emergencia: contacto.emergencia,
    linkedin: redes_sociales.linkedin,
    instagram: redes_sociales.instagram,
    facebook: redes_sociales.facebook,
  }

  const socialLinks = [
    { href: redes_sociales.linkedin, label: 'LinkedIn' },
    { href: redes_sociales.instagram, label: 'Instagram' },
    { href: redes_sociales.facebook, label: 'Facebook' },
  ].filter((s) => s.href)

  async function handleCustomSave(draft: ContactoWithRedes) {
    const [res1, res2] = await Promise.all([
      fetch('/api/admin/configuracion', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clave: 'contacto',
          valor: {
            ...contacto,
            direccion: draft.direccion,
            telefono: draft.telefono,
            correo: draft.correo,
            horas: draft.horas,
            emergencia: draft.emergencia,
          },
        }),
      }),
      fetch('/api/admin/configuracion', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clave: 'redes_sociales',
          valor: {
            linkedin: draft.linkedin,
            instagram: draft.instagram,
            facebook: draft.facebook,
          },
        }),
      }),
    ])

    if (!res1.ok || !res2.ok) {
      throw new Error('Error al guardar')
    }
  }

  function handleSaved(draft: ContactoWithRedes) {
    updateConfig('contacto', {
      ...contacto,
      direccion: draft.direccion,
      telefono: draft.telefono,
      correo: draft.correo,
      horas: draft.horas,
      emergencia: draft.emergencia,
    })
    updateConfig('redes_sociales', {
      linkedin: draft.linkedin,
      instagram: draft.instagram,
      facebook: draft.facebook,
    })
  }

  return (
    <>
      <EditableSection onEdit={() => setModalOpen(true)}>
        <div data-aparece="" className="rounded-[10px] border border-linea bg-panel p-5 lg:p-6">
          <h2 className="titulo-fila">Información de contacto</h2>
          <ul className="mt-3 text-base text-texto">
            <li className="flex min-h-11 items-center gap-3"><MapPin size={20} className="shrink-0" aria-hidden="true" />{contacto.direccion}</li>
            {hayTelefono && (
              <li><a href={telUrl} className={ENLACE}><Phone size={20} className="shrink-0" aria-hidden="true" />{contacto.telefono}</a></li>
            )}
            <li><a href={waUrl} target="_blank" rel="noopener noreferrer" className={ENLACE}><IconoWhatsApp /> WhatsApp</a></li>
            {contacto.correo && (
              <li><a href={`mailto:${contacto.correo}`} className={ENLACE}><Mail size={20} className="shrink-0" aria-hidden="true" /><span className="min-w-0 break-all">{contacto.correo}</span></a></li>
            )}
            <li className="flex min-h-11 items-start gap-3 pt-2.5">
              <Clock size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{contacto.horas}<br /><span className="font-semibold">Emergencias: {contacto.emergencia}</span></span>
            </li>
          </ul>
          {socialLinks.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2.5">
              {socialLinks.map(({ href, label }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-md border border-gold bg-primary px-4 text-base font-medium text-gold transition-colors hover:bg-gold hover:text-primary">{label}</a>
              ))}
            </div>
          )}
        </div>
      </EditableSection>

      <SectionEditModal
        clave="contacto"
        title="Editar información de contacto"
        value={combined}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        customSave={handleCustomSave}
        onSaved={handleSaved}
      >
        {(draft, setDraft) => (
          <div className="space-y-5">
            <Field label="Dirección">
              <Input
                value={draft.direccion}
                onChange={(e) => setDraft((p) => ({ ...p, direccion: e.target.value }))}
              />
            </Field>
            <Field label="Teléfono">
              <Input
                value={draft.telefono}
                onChange={(e) => setDraft((p) => ({ ...p, telefono: e.target.value }))}
              />
            </Field>
            <Field label="Correo">
              <Input
                value={draft.correo}
                onChange={(e) => setDraft((p) => ({ ...p, correo: e.target.value }))}
              />
            </Field>
            <Field label="Horario de atención">
              <Input
                value={draft.horas}
                onChange={(e) => setDraft((p) => ({ ...p, horas: e.target.value }))}
              />
            </Field>
            <Field label="Texto emergencias">
              <Input
                value={draft.emergencia}
                onChange={(e) => setDraft((p) => ({ ...p, emergencia: e.target.value }))}
              />
            </Field>
            <div className="border-t border-linea pt-5">
              <p className="mb-4 text-base font-semibold text-texto">Redes sociales</p>
              <div className="space-y-4">
                <Field label="LinkedIn (URL)">
                  <Input
                    value={draft.linkedin}
                    onChange={(e) => setDraft((p) => ({ ...p, linkedin: e.target.value }))}
                    placeholder="https://linkedin.com/company/..."
                  />
                </Field>
                <Field label="Instagram (URL)">
                  <Input
                    value={draft.instagram}
                    onChange={(e) => setDraft((p) => ({ ...p, instagram: e.target.value }))}
                    placeholder="https://instagram.com/..."
                  />
                </Field>
                <Field label="Facebook (URL)">
                  <Input
                    value={draft.facebook}
                    onChange={(e) => setDraft((p) => ({ ...p, facebook: e.target.value }))}
                    placeholder="https://facebook.com/..."
                  />
                </Field>
              </div>
            </div>
          </div>
        )}
      </SectionEditModal>
    </>
  )
}
