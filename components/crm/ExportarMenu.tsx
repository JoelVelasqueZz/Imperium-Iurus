'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, FileSpreadsheet, FileText } from 'lucide-react'
import { useAviso } from '@/components/crm/AvisosProvider'
import { BOTON_SECUNDARIO } from '@/components/crm/estilos'

export type OpcionExportar = {
  clave: string
  /** Nombre sin el formato: «Reporte de gestión». El icono y el formato («PDF» / «Excel») los pone el menú. */
  titulo: string
  /** pdf: abre la página de impresión en otra pestaña. xlsx: se descarga con fetch para mostrar los errores. */
  formato: 'pdf' | 'xlsx'
  href: string
}

const CLASE_OPCION =
  'flex h-10 w-full items-center gap-3 rounded-md px-[14px] text-left text-[color:var(--crm-texto-menu)] outline-none transition-colors hover:bg-[var(--crm-activo)] focus-visible:bg-[var(--crm-activo)] focus-visible:ring-2 focus-visible:ring-gold'

// Mismos iconos de lucide-react que el menú lateral (CrmNav). Toman el color del texto de la opción
// (currentColor), así que si el texto cambia en hover o foco, el icono cambia igual.
const FORMATO = {
  pdf: { texto: 'PDF', Icono: FileText },
  xlsx: { texto: 'Excel', Icono: FileSpreadsheet },
} as const

/**
 * Botón «Exportar» con su menú (aria-haspopup="menu"). Cada opción, en una línea: icono del formato, el nombre y,
 * pegado a la derecha, el formato en texto («PDF» o «Excel»); el aria-label lleva los dos («Reporte de gestión, PDF»). Al pie, una nota no
 * seleccionable («Con el período y filtros actuales»). Se cierra con Escape (el foco vuelve al botón), al
 * hacer clic fuera, con Tab o al elegir; las flechas, Inicio y Fin recorren las opciones. Los PDF son enlaces normales a otra pestaña
 * (sin prefetch, para no registrar exportaciones que nadie pidió); los libros de Excel se descargan con fetch y
 * el resultado (o el error: 422 por el tope, 502 si no se pudo registrar) sale en un aviso flotante que no mueve
 * la página.
 */
export default function ExportarMenu({ opciones }: { opciones: OpcionExportar[] }) {
  const [abierto, setAbierto] = useState(false)
  const [descargando, setDescargando] = useState(false)
  const avisar = useAviso()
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
    try {
      const res = await fetch(o.href, { cache: 'no-store' })
      if (!res.ok) {
        const cuerpo = await res.json().catch(() => ({}))
        avisar.error(typeof cuerpo.error === 'string' ? cuerpo.error : 'No se pudo exportar. Inténtalo de nuevo.')
        return
      }
      const nombre = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') ?? '')?.[1] ?? 'exportacion.xlsx'
      const url = URL.createObjectURL(await res.blob())
      const enlace = document.createElement('a')
      enlace.href = url
      enlace.download = nombre
      document.body.appendChild(enlace)
      enlace.click()
      enlace.remove()
      URL.revokeObjectURL(url)
      avisar.exito('Exportación lista. Quedó registrada en el Historial.')
    } catch {
      avisar.error('No se pudo conectar. Inténtalo de nuevo.')
    } finally {
      setDescargando(false)
      boton.current?.focus()
    }
  }

  const contenido = (o: OpcionExportar) => {
    const { Icono, texto } = FORMATO[o.formato]
    return (
      <>
        <Icono size={18} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
        <span aria-hidden="true" className="min-w-0 flex-1 truncate font-montserrat text-[14px]">{o.titulo}</span>
        <span aria-hidden="true" className="shrink-0 font-montserrat text-[12px] text-[color:var(--crm-texto-sec)]">{texto}</span>
      </>
    )
  }
  const etiqueta = (o: OpcionExportar) => `${o.titulo}, ${FORMATO[o.formato].texto}`

  return (
    <>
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
          className={BOTON_SECUNDARIO}
        >
          {descargando ? 'Exportando…' : 'Exportar'}
          <ChevronDown size={14} aria-hidden="true" />
        </button>
        {abierto && (
          <div
            ref={menu}
            id={`${id}-menu`}
            role="menu"
            aria-label="Exportar"
            aria-describedby={`${id}-pie`}
            onKeyDown={teclas}
            className="absolute right-0 top-full z-40 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-lg border border-[color:var(--crm-borde-fuerte)] bg-[var(--crm-superficie)] p-1.5 shadow-xl"
          >
            {opciones.map((o) =>
              o.formato === 'pdf' ? (
                <a key={o.clave} role="menuitem" tabIndex={-1} aria-label={etiqueta(o)} href={o.href} target="_blank" rel="noopener" onClick={() => setAbierto(false)} className={CLASE_OPCION}>
                  {contenido(o)}
                </a>
              ) : (
                <button key={o.clave} type="button" role="menuitem" tabIndex={-1} aria-label={etiqueta(o)} onClick={() => descargar(o)} className={CLASE_OPCION}>
                  {contenido(o)}
                </button>
              ),
            )}
            <div role="separator" className="-mx-1.5 mt-1.5 border-t border-[color:var(--crm-borde)]" />
            {/* Nota: se lee como descripción del menú (aria-describedby), no como opción. */}
            <p id={`${id}-pie`} aria-hidden="true" className="select-none px-[14px] pb-1 pt-2 font-montserrat text-[12px] text-[color:var(--crm-texto-sec)]">
              Con el período y filtros actuales
            </p>
          </div>
        )}
      </div>
    </>
  )
}
