'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, CalendarDays, CircleAlert, Clock, Info, LogOut, MessageCircle, ShieldCheck } from 'lucide-react'
import type { Mensaje } from '@/lib/chats'
import { BotonesUrgencia, useContactoUrgente } from '@/components/shared/ContactoUrgente'
import { useSiteConfig } from '@/components/providers/ConfigProvider'
import Marca from '@/components/layout/Marca'
import Button from '@/components/ui/Button'
import Ventana from '@/components/ui/Ventana'
import CajaMensaje from './CajaMensaje'
import ListaMensajes from './ListaMensajes'
import { ALTO_VISIBLE, useAltoVisible } from './useAltoVisible'

const FILA = 'flex min-h-11 w-full items-center gap-3 text-left text-base font-medium text-texto hover:underline'

function DatosFirma({ nombre, onSalir }: { nombre: string; onSalir: () => void }) {
  const { contacto } = useSiteConfig()
  const { enHorario, hayTelefono, telefono, telUrl, mensajeFuera } = useContactoUrgente()
  return (
    <div className="space-y-6">
      <div>
        <p className="text-base font-semibold text-texto">¿Es urgente?</p>
        {hayTelefono && <a href={telUrl} className="mt-1 inline-flex min-h-11 items-center text-xl font-semibold text-acento hover:underline">{telefono}</a>}
        <BotonesUrgencia compacto className="mt-2 flex-wrap" />
        {!enHorario && mensajeFuera && <p className="mt-3 text-base text-suave">{mensajeFuera}</p>}
      </div>
      <div className="flex gap-3">
        <Clock size={20} className="mt-0.5 shrink-0 text-acento" aria-hidden="true" />
        <p className="text-base text-suave">{contacto.horas}<br />{contacto.emergencia}</p>
      </div>
      <div className="border-t border-linea pt-3">
        <p className="mb-1 break-words text-sm text-suave">{nombre}</p>
        <Link href="/mis-citas" className={FILA}><CalendarDays size={20} aria-hidden="true" /> Mis citas</Link>
        <Link href="/cuenta/seguridad" className={FILA}><ShieldCheck size={20} aria-hidden="true" /> Seguridad de la cuenta</Link>
        <Link href="/" className={FILA}><ArrowLeft size={20} aria-hidden="true" /> Volver al sitio</Link>
        <button type="button" onClick={onSalir} className={FILA}><LogOut size={20} aria-hidden="true" /> Cerrar sesión</button>
      </div>
    </div>
  )
}

/** Solo la vista. La sesión, el tiempo real y el envío están en app/chat/page.tsx. */
export default function ChatCliente({
  nombre, mensajes, carga, onEnviar, onSalir,
}: {
  nombre: string
  mensajes: Mensaje[]
  carga: 'cargando' | 'lista' | 'fallo'
  onEnviar: (texto: string) => Promise<void>
  onSalir: () => void
}) {
  const [datos, setDatos] = useState(false)
  useAltoVisible()

  return (
    <div className={`fixed inset-x-0 top-0 flex bg-fondo text-texto ${ALTO_VISIBLE}`}>
      <aside className="hidden w-80 shrink-0 flex-col overflow-y-auto border-r border-linea bg-barra p-6 lg:flex">
        <Link href="/" className="mb-8 self-start"><Marca /></Link>
        <DatosFirma nombre={nombre} onSalir={onSalir} />
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-1 border-b border-linea bg-barra px-1 lg:px-8">
          <Link href="/" aria-label="Volver al sitio" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md hover:bg-texto/10 lg:hidden">
            <ArrowLeft size={22} aria-hidden="true" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-semibold text-texto">Chat con su abogado</h1>
            <p className="truncate text-sm text-suave">Conversación privada y confidencial</p>
          </div>
          <button type="button" onClick={() => setDatos(true)} aria-label="Contacto y cuenta" aria-haspopup="dialog" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md hover:bg-texto/10 lg:hidden">
            <Info size={22} aria-hidden="true" />
          </button>
        </header>

        {carga === 'fallo' ? (
          <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
            <CircleAlert size={32} className="text-peligro" aria-hidden="true" />
            <p className="max-w-[36ch] text-base font-semibold">No se pudieron cargar sus mensajes. Revise la conexión.</p>
            <Button variant="secondary" onClick={() => window.location.reload()}>Volver a intentar</Button>
          </div>
        ) : (
          <ListaMensajes
            mensajes={mensajes}
            propio="cliente"
            nombreOtro="Ing. Fray"
            vacio={carga === 'cargando' ? <p className="text-base text-suave">Cargando mensajes…</p> : (
              <>
                <MessageCircle size={32} className="mx-auto text-suave" aria-hidden="true" />
                <p className="mx-auto mt-3 max-w-[40ch] text-base text-texto">
                  Escriba su mensaje para iniciar la comunicación con el abogado. Toda conversación es estrictamente confidencial.
                </p>
              </>
            )}
          />
        )}

        <CajaMensaje etiqueta="Escriba su mensaje" onEnviar={onEnviar} desactivada={carga !== 'lista'} maximo={2000} />
      </main>

      {datos && (
        <Ventana titulo="Contacto y cuenta" hoja estrecha onClose={() => setDatos(false)}>
          <DatosFirma nombre={nombre} onSalir={onSalir} />
        </Ventana>
      )}
    </div>
  )
}
