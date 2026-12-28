import { MessageCircle } from 'lucide-react'
import { esCorreoEnlazable, normalizarTelefono, whatsappDe } from '@/lib/crm/normalizar'

const ENLACE = 'focus-gold text-acento underline-offset-2 hover:underline -my-3 inline-block py-3'

/** Teléfono: enlace tel: si es válido y, si es un móvil, también WhatsApp. Si no es válido, texto. */
export function Telefono({ valor }: { valor: string | null }) {
  if (!valor) return <span className="text-suave">Sin teléfono</span>
  const e164 = normalizarTelefono(valor)
  if (!e164) return <>{valor}</>
  const wa = whatsappDe(valor)
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
      <a href={`tel:${e164}`} className={ENLACE}>{valor}</a>
      {wa && (
        <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" aria-label={`Escribir por WhatsApp a ${valor}`} title="Escribir por WhatsApp" className="focus-gold -my-3 inline-flex h-11 w-11 items-center justify-center text-acento">
          <MessageCircle size={20} aria-hidden="true" />
        </a>
      )}
    </span>
  )
}

/** Correo: enlace mailto: si tiene forma de correo; si no, texto. */
export function Correo({ valor }: { valor: string | null }) {
  if (!valor) return <span className="text-suave">Sin correo</span>
  return esCorreoEnlazable(valor) ? <a href={`mailto:${valor.trim()}`} className={ENLACE}>{valor}</a> : <>{valor}</>
}
