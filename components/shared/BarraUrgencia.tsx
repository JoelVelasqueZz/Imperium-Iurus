'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { BotonesUrgencia } from '@/components/shared/ContactoUrgente'

/** Teléfono: Llamar y WhatsApp siempre a mano. En Inicio aparece cuando los de la portada dejan de verse. */
export default function BarraUrgencia() {
  const pathname = usePathname()
  const [portadaVisible, setPortadaVisible] = useState(pathname === '/')
  const [escribiendo, setEscribiendo] = useState(false)

  useEffect(() => {
    const portada = document.getElementById('contacto-portada')
    if (!portada) {
      setPortadaVisible(false)
      return
    }
    const observador = new IntersectionObserver(([e]) => setPortadaVisible(e.isIntersecting), { rootMargin: '-60px 0px 0px' })
    observador.observe(portada)
    return () => observador.disconnect()
  }, [pathname])

  // Con el teclado abierto se esconde para no tapar el campo. Vuelve con una pausa: si apareciera
  // al instante, quedaría bajo el dedo y se llevaría el toque que sacó el foco del campo.
  useEffect(() => {
    let pausa = 0
    const esCampo = (t: EventTarget | null) => t instanceof HTMLElement && t.matches('input:not([type=checkbox]):not([type=radio]), textarea, select, [contenteditable=true]')
    const entrar = (e: FocusEvent) => { if (esCampo(e.target)) { clearTimeout(pausa); setEscribiendo(true) } }
    const salir = (e: FocusEvent) => { if (esCampo(e.relatedTarget)) return; clearTimeout(pausa); pausa = window.setTimeout(() => setEscribiendo(false), 500) }
    document.addEventListener('focusin', entrar)
    document.addEventListener('focusout', salir)
    return () => {
      clearTimeout(pausa)
      document.removeEventListener('focusin', entrar)
      document.removeEventListener('focusout', salir)
    }
  }, [])

  if (portadaVisible || escribiendo) return null

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 animate-aparecer border-t border-linea bg-barra px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 md:hidden">
      <BotonesUrgencia />
    </div>
  )
}
