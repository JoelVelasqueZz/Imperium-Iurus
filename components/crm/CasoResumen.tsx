import Link from 'next/link'
import { Mail, MessageCircle, Phone } from 'lucide-react'
import { TARJETA_EJECUTIVA, TITULO_TARJETA_EJECUTIVA } from '@/components/crm/estilos'
import { esCorreoEnlazable, normalizarTelefono, whatsappDe } from '@/lib/crm/normalizar'

export type ClienteCaso = {
  /** Sin id: se ve el dato, no la ficha (acceso por cita). */
  id?: string
  nombre: string
  identificacion?: string | null
  tipo_identificacion?: string | null
  ciudad?: string | null
  telefono?: string | null
  correo?: string | null
}

export type DatoCaso = { etiqueta: string; valor: React.ReactNode; bien?: boolean }

const TIPO_ID: Record<string, string> = { cedula: 'Cédula', ruc: 'RUC', pasaporte: 'Pasaporte', extranjera: 'Identificación' }
const SECUNDARIO = 'font-montserrat text-[13px] text-[color:var(--crm-texto-sec)]'
const BOTON =
  'focus-gold inline-flex h-9 items-center gap-1.5 rounded-lg border border-[color:var(--crm-borde-fuerte)] px-3 font-montserrat text-[13px] font-semibold text-[color:var(--crm-texto-2)] transition-colors hover:border-[color:var(--crm-dorado)] hover:text-[color:var(--crm-texto)]'
const ENLACE = 'focus-gold text-[color:var(--crm-dorado)] underline-offset-2 hover:underline'

function Cliente({ c }: { c: ClienteCaso }) {
  const e164 = c.telefono ? normalizarTelefono(c.telefono) : null
  const wa = c.telefono ? whatsappDe(c.telefono) : null
  const correo = c.correo && esCorreoEnlazable(c.correo) ? c.correo.trim() : null
  const identidad = [c.identificacion ? `${TIPO_ID[c.tipo_identificacion ?? ''] ?? 'Identificación'} ${c.identificacion}` : null, c.ciudad].filter(Boolean).join(', ')
  return (
    <>
      <p className="break-words font-montserrat text-[15px] font-semibold text-[color:var(--crm-texto)]">
        {c.id ? <Link href={`/admin/crm/contactos/${c.id}`} className={ENLACE}>{c.nombre}</Link> : c.nombre}
      </p>
      {identidad && <p className={`mt-1 break-words ${SECUNDARIO}`}>{identidad}</p>}
      {c.telefono && <p className={`mt-1 ${SECUNDARIO}`}>{c.telefono}</p>}
      {c.correo && <p className={`mt-1 break-all ${SECUNDARIO}`}>{c.correo}</p>}
      {(e164 || wa || correo) && (
        <div className="mt-3.5 flex flex-wrap gap-2">
          {e164 && <a href={`tel:${e164}`} className={BOTON}><Phone size={14} aria-hidden="true" />Llamar</a>}
          {wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className={BOTON}><MessageCircle size={14} aria-hidden="true" />WhatsApp</a>}
          {correo && <a href={`mailto:${correo}`} className={BOTON}><Mail size={14} aria-hidden="true" />Correo</a>}
        </div>
      )}
    </>
  )
}

/** Resumen de un caso en dos columnas (una por debajo de 1024 px). La página decide qué datos entrega. */
export default function CasoResumen({ descripcion, bloques, pasos, cliente, sinCliente, empresa, datos }: {
  descripcion: string
  /** Textos largos bajo la descripción («Qué busca el cliente», motivo del último cambio…). */
  bloques: { etiqueta: string; texto: string }[]
  pasos: React.ReactNode
  cliente: ClienteCaso | null
  /** Por qué no hay datos del cliente. */
  sinCliente: string
  empresa: React.ReactNode
  datos: DatoCaso[]
}) {
  return (
    <div className="grid items-start gap-5 lg:grid-cols-3">
      <div className="min-w-0 space-y-5 lg:col-span-2">
        <section className={`${TARJETA_EJECUTIVA} space-y-4`}>
          <h2 className={TITULO_TARJETA_EJECUTIVA}>El pedido</h2>
          <p className="max-w-[68ch] whitespace-pre-wrap break-words font-montserrat text-[15px] leading-[1.6] text-[color:var(--crm-texto-menu)]">{descripcion}</p>
          {bloques.map((b) => (
            <div key={b.etiqueta} className="rounded-[10px] bg-[var(--crm-superficie-hundida)] px-4 py-3.5">
              <p className="font-montserrat text-xs text-[color:var(--crm-texto-sec)]">{b.etiqueta}</p>
              <p className="mt-1 whitespace-pre-wrap break-words font-montserrat text-[15px] text-[color:var(--crm-texto)]">{b.texto}</p>
            </div>
          ))}
        </section>
        {pasos}
      </div>
      <aside className="min-w-0 space-y-5">
        <section className={TARJETA_EJECUTIVA}>
          <h2 className={`mb-3 ${TITULO_TARJETA_EJECUTIVA}`}>Cliente</h2>
          {cliente ? <Cliente c={cliente} /> : <p className={SECUNDARIO}>{sinCliente}</p>}
          {empresa && <p className={`mt-3 break-words ${SECUNDARIO}`}>En nombre de {empresa}</p>}
        </section>
        <section className={TARJETA_EJECUTIVA}>
          <h2 className={`mb-1.5 ${TITULO_TARJETA_EJECUTIVA}`}>Datos del caso</h2>
          <dl className="divide-y divide-[color:var(--crm-borde)]">
            {datos.map((d) => (
              <div key={d.etiqueta} className="flex justify-between gap-4 py-2.5">
                <dt className={SECUNDARIO}>{d.etiqueta}</dt>
                <dd className={`min-w-0 break-words text-right font-montserrat text-sm ${d.bien ? 'text-[color:var(--crm-exito-texto)]' : 'text-[color:var(--crm-texto)]'}`}>{d.valor}</dd>
              </div>
            ))}
          </dl>
        </section>
      </aside>
    </div>
  )
}
