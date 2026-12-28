import { useEffect } from 'react'

/**
 * En iPhone el teclado tapa la página sin encogerla. Este gancho deja en --alto-visible
 * y --desfase-visible lo que de verdad se ve, para que la caja de escribir quede encima.
 */
export function useAltoVisible() {
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const raiz = document.documentElement.style
    const medir = () => {
      if (vv.scale > 1.01) return
      raiz.setProperty('--alto-visible', `${vv.height}px`)
      raiz.setProperty('--desfase-visible', `${vv.offsetTop}px`)
    }
    medir()
    vv.addEventListener('resize', medir)
    vv.addEventListener('scroll', medir)
    return () => {
      vv.removeEventListener('resize', medir)
      vv.removeEventListener('scroll', medir)
      raiz.removeProperty('--alto-visible')
      raiz.removeProperty('--desfase-visible')
    }
  }, [])
}

/** Clases del marco que ocupa justo lo visible. */
export const ALTO_VISIBLE = 'h-[var(--alto-visible,100dvh)] translate-y-[var(--desfase-visible,0px)]'
