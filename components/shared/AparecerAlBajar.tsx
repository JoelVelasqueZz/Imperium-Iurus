'use client'

import { useLayoutEffect } from 'react'
import { usePathname } from 'next/navigation'

const ESCALON_MS = 80

/**
 * Hace aparecer los elementos con `data-aparece` cuando se llega a ellos (estilos en globals.css).
 * El HTML los trae visibles: solo se ocultan los que aún están más abajo de la pantalla, así que
 * sin JavaScript, o si esto falla, no se pierde ningún texto.
 */
export default function AparecerAlBajar() {
  const pathname = usePathname()

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const observador = new IntersectionObserver((entradas) => {
      entradas.filter((e) => e.isIntersecting).forEach(({ target }, i) => {
        const el = target as HTMLElement
        // Los que llegan juntos entran uno tras otro.
        el.style.setProperty('--retraso', `${Math.min(i, 5) * ESCALON_MS}ms`)
        el.dataset.visto = 'si'
        observador.unobserve(el)
      })
      // Hacia arriba no hay límite: al saltar al final de la página nada queda oculto detrás.
    }, { rootMargin: '100000px 0px -60px 0px' })

    document.querySelectorAll<HTMLElement>('[data-aparece]:not([data-visto])').forEach((el) => {
      if (el.getBoundingClientRect().top <= window.innerHeight) return
      el.dataset.visto = 'no'
      observador.observe(el)
    })

    return () => {
      observador.disconnect()
      document.querySelectorAll<HTMLElement>('[data-visto="no"]').forEach((el) => delete el.dataset.visto)
    }
  }, [pathname])

  return null
}
