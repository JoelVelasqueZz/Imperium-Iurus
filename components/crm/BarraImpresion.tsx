'use client'

import { useEffect, useRef } from 'react'

/** Chromium dibuja los márgenes de @page (pie con «Página N de M») desde la versión 131. */
function dibujaMargenesDePagina(): boolean {
  const ua = navigator.userAgent
  if (/Firefox\//.test(ua)) return false
  const m = ua.match(/Chrome\/(\d+)/)
  return !!m && Number(m[1]) >= 131
}

/**
 * Barra de la página de impresión (solo en pantalla): botón «Guardar como PDF» y el aviso. Pone el título del
 * documento (nombre sugerido del archivo), marca si el navegador dibuja los márgenes de @page y, con
 * `imprimir`, abre el diálogo una vez cargadas las fuentes. Sin `imprimir` (error), solo fija el título.
 */
export default function BarraImpresion({ titulo, imprimir }: { titulo: string; imprimir: boolean }) {
  const abierto = useRef(false)

  useEffect(() => {
    // Se repite justo antes de imprimir: el diálogo toma el nombre de archivo del título de la pestaña.
    const ponerTitulo = () => { document.title = titulo }
    ponerTitulo()
    window.addEventListener('beforeprint', ponerTitulo)
    if (dibujaMargenesDePagina()) document.documentElement.dataset.margenes = 'si'
    if (!imprimir || abierto.current) return () => window.removeEventListener('beforeprint', ponerTitulo)
    abierto.current = true
    let cancelado = false
    const listo = 'fonts' in document ? document.fonts.ready : Promise.resolve()
    listo.then(() => {
      // Un instante para que el navegador termine de pintar con las fuentes cargadas.
      window.setTimeout(() => { if (!cancelado) window.print() }, 300)
    })
    return () => { cancelado = true; abierto.current = false; window.removeEventListener('beforeprint', ponerTitulo) }
  }, [titulo, imprimir])

  if (!imprimir) return null
  return (
    <div className="imp-barra">
      <button type="button" className="imp-boton" onClick={() => window.print()}>Guardar como PDF</button>
      <span>En el diálogo elige Guardar como PDF</span>
    </div>
  )
}
