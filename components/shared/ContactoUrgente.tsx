'use client'

import { createContext, use, type ReactNode } from 'react'
import { Phone } from 'lucide-react'
import Button from '@/components/ui/Button'
import IconoWhatsApp from '@/components/ui/IconoWhatsApp'
import { useSiteConfig } from '@/components/providers/ConfigProvider'
import { buildWhatsAppUrl, telefonoValido } from '@/lib/config-utils'

const EnHorarioContext = createContext(false)

/** El horario se calcula en el servidor (app/layout.tsx) para que el botón no cambie al cargar. */
export function EnHorarioProvider({ enHorario, children }: { enHorario: boolean; children: ReactNode }) {
  return <EnHorarioContext.Provider value={enHorario}>{children}</EnHorarioContext.Provider>
}

export function useContactoUrgente() {
  const enHorario = use(EnHorarioContext)
  const { contacto, horario_atencion } = useSiteConfig()
  const hayTelefono = telefonoValido(contacto.telefono)
  return {
    enHorario,
    hayTelefono,
    telefono: contacto.telefono,
    telUrl: `tel:${contacto.telefono.replace(/[^\d+]/g, '')}`,
    waUrl: buildWhatsAppUrl(contacto.whatsapp, contacto.whatsapp_mensaje),
    mensajeFuera: horario_atencion.mensaje_fuera,
    /** En horario manda la llamada; fuera de horario, WhatsApp. */
    llamarPrimero: enHorario && hayTelefono,
  }
}

/** Llamar y WhatsApp, siempre los dos. El principal depende de la hora. */
export function BotonesUrgencia({ className = '', compacto = false }: { className?: string; compacto?: boolean }) {
  const { hayTelefono, telUrl, waUrl, llamarPrimero } = useContactoUrgente()
  return (
    <div className={`flex gap-3 ${className}`}>
      {hayTelefono && (
        <Button href={telUrl} variant={llamarPrimero ? 'primary' : 'secondary'} compacto={compacto} className="flex-1 max-sm:px-3 sm:flex-none sm:px-8">
          <Phone size={20} aria-hidden="true" /> Llamar
        </Button>
      )}
      <Button href={waUrl} target="_blank" rel="noopener noreferrer" variant={llamarPrimero ? 'secondary' : 'primary'} compacto={compacto} className="flex-1 max-sm:px-3 sm:flex-none sm:px-8">
        <IconoWhatsApp /> WhatsApp
      </Button>
    </div>
  )
}
