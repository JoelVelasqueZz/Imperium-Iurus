'use client'

import { useLayoutEffect, useRef, useState } from 'react'

const MARGEN = 16

/**
 * Botón «i» con su explicación (aria-describedby). Oculta con display:none, de modo que nunca ocupa sitio ni
 * desborda la página; se muestra al pasar el mouse o con el foco del teclado (Escape la cierra). Al abrirse se
 * mide y se desplaza lo necesario para quedar siempre dentro del viewport (16 px de margen).
 */
export default function InfoAyuda({ id, texto }: { id: string; texto: string }) {
  const [abierta, setAbierta] = useState(false)
  const [desplazamiento, setDesplazamiento] = useState(0)
  const caja = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    if (!abierta || !caja.current) { setDesplazamiento(0); return }
    // Se mide sin desplazamiento y se corrige hacia dentro del viewport.
    caja.current.style.transform = 'none'
    const r = caja.current.getBoundingClientRect()
    const ancho = document.documentElement.clientWidth
    let dx = 0
    if (r.right > ancho - MARGEN) dx = ancho - MARGEN - r.right
    if (r.left + dx < MARGEN) dx = MARGEN - r.left
    caja.current.style.transform = ''
    setDesplazamiento(dx)
  }, [abierta])

  return (
    <span
      className="relative inline-flex align-middle"
      onMouseEnter={() => setAbierta(true)}
      onMouseLeave={() => setAbierta(false)}
      onFocus={() => setAbierta(true)}
      onBlur={() => setAbierta(false)}
      onKeyDown={(e) => { if (e.key === 'Escape') setAbierta(false) }}
    >
      <button
        type="button"
        aria-label="Más información"
        aria-describedby={id}
        className="focus-gold inline-flex h-5 w-5 items-center justify-center rounded-full border border-[#4A5670] font-montserrat text-[11px] font-semibold leading-none text-[#9AA6BC] transition-colors hover:border-[#9AA6BC] hover:text-[#F2F4F8]"
      >
        i
      </button>
      <span
        ref={caja}
        role="tooltip"
        id={id}
        style={{ transform: desplazamiento ? `translateX(${desplazamiento}px)` : undefined }}
        className={`${abierta ? 'block' : 'hidden'} absolute left-0 top-full z-30 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-md border border-[#33425F] bg-[#1B2740] p-3 font-montserrat text-xs font-normal normal-case leading-relaxed tracking-normal text-[#C3CAD8] shadow-lg`}
      >
        {texto}
      </span>
    </span>
  )
}
