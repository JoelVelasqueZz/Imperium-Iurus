'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Facebook, Instagram, Linkedin } from 'lucide-react'
import { BRAND, type NAV_LINKS } from '@/lib/constants'
import { esPerfil, telefonoValido } from '@/lib/config-utils'
import { useSiteConfig, useUpdateConfig } from '@/components/providers/ConfigProvider'
import EditableSection from '@/components/admin/EditableSection'
import SectionEditModal from '@/components/admin/SectionEditModal'
import { Field, Textarea } from '@/components/admin/ConfigFormControls'

export default function Footer({ enlaces }: { enlaces: typeof NAV_LINKS }) {
  const [modalOpen, setModalOpen] = useState(false)
  const { contacto, redes_sociales, footer } = useSiteConfig()
  const updateConfig = useUpdateConfig()

  const socialLinks = [
    { href: redes_sociales.linkedin,  Icon: Linkedin,  label: 'LinkedIn'  },
    { href: redes_sociales.instagram, Icon: Instagram, label: 'Instagram' },
    { href: redes_sociales.facebook,  Icon: Facebook,  label: 'Facebook'  },
  ].filter((s) => esPerfil(s.href))

  const enlace = 'inline-flex min-h-11 items-center text-base text-suave transition-colors hover:text-gold-bright hover:underline hover:underline-offset-4'

  return (
    <>
    <EditableSection onEdit={() => setModalOpen(true)}>
    {/* En el teléfono se deja sitio para la barra fija de Llamar y WhatsApp. */}
    <footer className="border-t border-linea bg-barra pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0">
      <div className="contenedor grid gap-8 py-10 md:grid-cols-[1.3fr_0.9fr_1fr] lg:gap-14 lg:py-14">
        <div>
          <div className="flex items-center gap-2.5">
            <Image src="/isotipo-aguila-menu.png" alt="" width={225} height={192} className="h-11 w-auto" />
            <span className="font-trajan text-lg font-bold text-gold">{BRAND.name}</span>
          </div>
          <p className="mt-4 max-w-[45ch] text-base leading-relaxed text-suave">{footer.descripcion}</p>
          <p className="mt-3 text-sm text-suave">{BRAND.location}</p>
          {socialLinks.length > 0 && (
            <div className="mt-3 flex gap-2">
              {socialLinks.map(({ href, Icon, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-11 w-11 items-center justify-center rounded-md border border-linea text-texto transition-colors hover:border-gold-bright hover:text-gold-bright"
                >
                  <Icon size={20} aria-hidden="true" />
                </a>
              ))}
            </div>
          )}
        </div>

        <nav aria-label="Pie de página">
          <h2 className="mb-1 text-base font-semibold text-texto">Navegación</h2>
          <ul className="grid grid-cols-2">
            {enlaces.map((link) => (
              <li key={link.href}><Link href={link.href} className={enlace}>{link.label}</Link></li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="mb-1 text-base font-semibold text-texto">Contacto</h2>
          <ul className="text-base text-suave">
            {telefonoValido(contacto.telefono) && (
              <li><a href={`tel:${contacto.telefono.replace(/[^\d+]/g, '')}`} className={`${enlace} !text-texto`}>{contacto.telefono}</a></li>
            )}
            {contacto.correo && (
              <li><a href={`mailto:${contacto.correo}`} className={`${enlace} break-all`}>{contacto.correo}</a></li>
            )}
            <li className="py-1.5">{contacto.direccion}</li>
            <li className="py-1.5">{contacto.horas}</li>
            <li className="py-1.5">{contacto.emergencia}</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-linea">
        <div className="contenedor flex flex-col gap-1 py-4 text-sm text-suave lg:flex-row lg:items-center lg:justify-between">
          <span>© {new Date().getFullYear()} {BRAND.name}. Todos los derechos reservados.</span>
          <div className="flex flex-wrap gap-x-6">
            <Link href="/legal/terminos" className={`${enlace} !text-sm`}>Términos y Condiciones</Link>
            <Link href="/legal/privacidad" className={`${enlace} !text-sm`}>Política de Privacidad</Link>
            <Link href="/legal/cookies" className={`${enlace} !text-sm`}>Política de Cookies</Link>
          </div>
        </div>
      </div>
    </footer>
    </EditableSection>

    <SectionEditModal
      clave="footer"
      title="Editar pie de página"
      value={footer}
      open={modalOpen}
      onClose={() => setModalOpen(false)}
      onSaved={(v) => updateConfig('footer', v)}
    >
      {(draft, setDraft) => (
        <Field label="Descripción de la firma">
          <Textarea rows={3} value={draft.descripcion} onChange={(e) => setDraft((p) => ({ ...p, descripcion: e.target.value }))} />
        </Field>
      )}
    </SectionEditModal>
    </>
  )
}
