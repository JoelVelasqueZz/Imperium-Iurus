'use client'

import { useEffect, useId, useRef, useState } from 'react'
import Franja from '@/components/crm/Franja'

export type OpcionExportar = {
  clave: string
  titulo: string
  descripcion: string
  /** pdf: abre la página de impresión en otra pestaña. csv: se descarga con fetch para mostrar los errores aquí. */
  formato: 'pdf' | 'csv'
  href: string
}

const CLASE_OPCION =
  'block w-full rounded-md px-3 py-2.5 text-left outline-none transition-colors hover:bg-[#1B2740] focus-visible:bg-[#1B2740] focus-visible:ring-2 focus-visible:ring-[#D4B25F]'

/**
 * Botón «Exportar» con su menú (aria-haspopup="menu"). Se cierra con Escape (el foco vuelve al botón), al
 * hacer clic fuera o con Tab; las flechas recorren las opciones. Los PDF son enlaces normales a otra pestaña
 * (sin prefetch, para no registrar exportaciones que nadie pidió); los CSV se descargan con fetch y los errores
 * (422 por el tope, 502 si no se pudo registrar) se muestran en una franja sin perder los filtros.
 */
export default function ExportarMenu({ opciones }: { opciones: OpcionExportar[] }) {
  const [abierto, setAbierto] = useState(false)
  const [descargando, setDescargando] = useState(false)
  const [mensaje, setMensaje] = useState<{ tipo: 'exito' | 'error'; texto: string } | null>(null)
  const raiz = useRef<HTMLDivElement>(null)
  const boton = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const id = useId()

  useEffect(() => {
    if (!abierto) return
    const fuera = (e: MouseEvent) => { if (raiz.current && !raiz.current.contains(e.target as Node)) setAbierto(false) }
    document.addEventListener('mousedown', fuera)
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
    return () => document.removeEventListener('mousedown', fuera)
  }, [abierto])

  function teclas(e: React.KeyboardEvent) {
    if (e.key === 'Escape') { e.preventDefault(); setAbierto(false); boton.current?.focus(); return }
    if (e.key === 'Tab') { setAbierto(false); return }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    const items = [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]
    const i = items.indexOf(document.activeElement as HTMLElement)
    const siguiente = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1
      : e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length
    items[siguiente]?.focus()
  }

  async function descargar(o: OpcionExportar) {
    setAbierto(false)
    setDescargando(true)
    setMensaje(null)
    try {
      const res = await fetch(o.href, { cache: 'no-store' })
      if (!res.ok) {
        const cuerpo = await res.json().catch(() => ({}))
        setMensaje({ tipo: 'error', texto: typeof cuerpo.error === 'string' ? cuerpo.error : 'No se pudo exportar. Inténtalo de nuevo.' })
        return
      }
      const nombre = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') ?? '')?.[1] ?? 'exportacion.csv'
      const url = URL.createObjectURL(await res.blob())
      const enlace = document.createElement('a')
      enlace.href = url
      enlace.download = nombre
      document.body.appendChild(enlace)
      enlace.click()
      enlace.remove()
      URL.revokeObjectURL(url)
      setMensaje({ tipo: 'exito', texto: `Exportación lista: ${nombre}. Quedó registrada en el Historial.` })
    } catch {
      setMensaje({ tipo: 'error', texto: 'No se pudo conectar. Inténtalo de nuevo.' })
    } finally {
      setDescargando(false)
      boton.current?.focus()
    }
  }

  const contenido = (o: OpcionExportar) => (
    <>
      <span className="block font-montserrat text-sm font-semibold text-[#F2F4F8]">{o.titulo}</span>
      <span className="mt-0.5 block font-montserrat text-xs text-[#9AA6BC]">{o.descripcion}</span>
    </>
  )

  return (
    <div className="space-y-3">
      <div ref={raiz} className="relative inline-block">
        <button
          ref={boton}
          type="button"
          aria-haspopup="menu"
          aria-expanded={abierto}
          aria-controls={abierto ? `${id}-menu` : undefined}
          disabled={descargando}
          onClick={() => setAbierto((v) => !v)}
          onKeyDown={(e) => { if (e.key === 'ArrowDown' && !abierto) { e.preventDefault(); setAbierto(true) } }}
          className="focus-gold inline-flex items-center gap-2 border border-gold px-5 py-2 font-montserrat text-[10px] font-bold uppercase tracking-widest text-gold transition-colors hover:bg-gold hover:text-primary disabled:opacity-60"
        >
          {descargando ? 'Exportando…' : 'Exportar'}
          <span aria-hidden="true" className="text-[9px]">▼</span>
        </button>
        {abierto && (
          <div
            ref={menu}
            id={`${id}-menu`}
            role="menu"
            aria-label="Exportar"
            onKeyDown={teclas}
            className="absolute right-0 top-full z-40 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-lg border border-[#33425F] bg-[#111C31] p-1.5 shadow-xl"
          >
            {opciones.map((o) =>
              o.formato === 'pdf' ? (
                <a key={o.clave} role="menuitem" tabIndex={-1} href={o.href} target="_blank" rel="noopener" onClick={() => setAbierto(false)} className={CLASE_OPCION}>
                  {contenido(o)}
                </a>
              ) : (
                <button key={o.clave} type="button" role="menuitem" tabIndex={-1} onClick={() => descargar(o)} className={CLASE_OPCION}>
                  {contenido(o)}
                </button>
              ),
            )}
          </div>
        )}
      </div>
      {/* Región viva siempre presente: los lectores de pantalla anuncian el mensaje al aparecer. */}
      <div aria-live="polite">{mensaje && <Franja tipo={mensaje.tipo}>{mensaje.texto}</Franja>}</div>
    </div>
  )
}
