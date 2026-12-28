'use client'

import { createContext, use, useState, type ReactNode } from 'react'
import { Phone } from 'lucide-react'
import Button, { type VarianteBoton } from '@/components/ui/Button'
import IconoWhatsApp from '@/components/ui/IconoWhatsApp'
import Ventana from '@/components/ui/Ventana'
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

/** Un botón con el texto del abogado que abre las dos formas de contacto inmediato. */
export function BotonAtencion({ titulo, variant, className, children }: {
  titulo: string
  variant?: VarianteBoton
  className?: string
  children: ReactNode
}) {
  const [abierto, setAbierto] = useState(false)
  const { enHorario, hayTelefono, telefono, telUrl, mensajeFuera } = useContactoUrgente()
  return (
    <>
      <Button variant={variant} className={className} onClick={() => setAbierto(true)} aria-haspopup="dialog">{children}</Button>
      {abierto && (
        <Ventana titulo={titulo} hoja estrecha onClose={() => setAbierto(false)}>
          {hayTelefono && (
            <a href={telUrl} className="inline-flex min-h-11 items-center whitespace-nowrap text-[1.75rem] font-semibold tabular-nums text-gold hover:text-gold-bright">
              {telefono}
            </a>
          )}
          <BotonesUrgencia className="mt-2" />
          {!enHorario && mensajeFuera && <p className="mt-4 text-base text-suave">{mensajeFuera}</p>}
        </Ventana>
      )}
    </>
  )
}
