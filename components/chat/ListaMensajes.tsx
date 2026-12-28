'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import type { Mensaje } from '@/lib/chats'
import { etiquetaDiaCorta, momentoGuayaquil } from '@/lib/fechas'

type Grupo = { remitente: Mensaje['remitente']; mensajes: (Mensaje & { hora: string })[] }

/** Días y, dentro de cada día, mensajes seguidos de la misma persona (con menos de 5 minutos entre sí). */
function agrupar(mensajes: Mensaje[]): [string, Grupo[]][] {
  const dias: [string, Grupo[]][] = []
  let anterior: Mensaje | null = null
  for (const m of mensajes) {
    const momento = momentoGuayaquil(new Date(m.created_at))
    const dia = momento.slice(0, 10)
    if (dias.at(-1)?.[0] !== dia) { dias.push([dia, []]); anterior = null }
    const grupos = dias.at(-1)![1]
    const seguido = anterior && anterior.remitente === m.remitente &&
      new Date(m.created_at).getTime() - new Date(anterior.created_at).getTime() < 5 * 60_000
    if (!seguido) grupos.push({ remitente: m.remitente, mensajes: [] })
    grupos.at(-1)!.mensajes.push({ ...m, hora: momento.slice(11) })
    anterior = m
  }
  return dias
}

export default function ListaMensajes({
  mensajes,
  propio,
  nombreOtro,
  vacio,
  mostrarLeido = false,
}: {
  mensajes: Mensaje[]
  propio: Mensaje['remitente']
  nombreOtro: string
  vacio: ReactNode
  mostrarLeido?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)

  // Baja al último mensaje al abrir, al llegar uno nuevo y cuando el teclado encoge el espacio.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.scrollTop = el.scrollHeight
  }, [mensajes.length])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let alto = el.clientHeight
    const observador = new ResizeObserver(() => {
      const estabaAbajo = el.scrollHeight - el.scrollTop - alto < 80
      alto = el.clientHeight
      if (estabaAbajo) el.scrollTop = el.scrollHeight
    })
    observador.observe(el)
    return () => observador.disconnect()
  }, [])

  const hoy = momentoGuayaquil().slice(0, 10)

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- la zona se desplaza con el teclado
    <div ref={ref} role="log" aria-label="Mensajes" tabIndex={0} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 focus-visible:-outline-offset-2 lg:px-8">
      <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-end">
        {mensajes.length === 0 && <div className="my-auto py-10 text-center">{vacio}</div>}

        {agrupar(mensajes).map(([dia, grupos]) => (
          <section key={dia}>
            <h2 className="my-4 text-center text-sm font-medium text-suave">{etiquetaDiaCorta(dia, hoy)}</h2>
            <div className="space-y-4">
              {grupos.map((g) => {
                const mio = g.remitente === propio
                const ultimo = g.mensajes.at(-1)!
                return (
                  <div key={g.mensajes[0].id} className={`flex flex-col gap-1 ${mio ? 'items-end' : 'items-start'}`}>
                    {!mio && <p className="text-sm font-semibold text-acento">{nombreOtro}</p>}
                    {g.mensajes.map((m) => (
                      <p
                        key={m.id}
                        className={`max-w-[85%] animate-aparecer whitespace-pre-wrap break-words rounded-[10px] px-4 py-2.5 text-base leading-relaxed text-texto lg:max-w-[75%] ${
                          mio ? 'border border-gold/40 bg-gold/15' : 'border border-linea bg-panel'
                        }`}
                      >
                        <span className="sr-only">{mio ? 'Usted: ' : ''}</span>{m.texto}
                      </p>
                    ))}
                    <p className="text-sm text-suave">
                      {ultimo.hora}{mio && mostrarLeido && (ultimo.leido ? ', leído' : ', enviado')}
                    </p>
                  </div>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
