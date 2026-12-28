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
        className="focus-gold inline-flex h-5 w-5 items-center justify-center rounded-full border border-[color:var(--crm-gris-azul)] font-montserrat text-xs font-semibold leading-none text-[color:var(--crm-texto-sec)] transition-colors hover:border-[color:var(--crm-texto-sec)] hover:text-[color:var(--crm-texto)]"
      >
        i
      </button>
      <span
        ref={caja}
        role="tooltip"
        id={id}
        style={{ transform: desplazamiento ? `translateX(${desplazamiento}px)` : undefined }}
        className={`${abierta ? 'block' : 'hidden'} absolute left-0 top-full z-30 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-md border border-[color:var(--crm-borde-fuerte)] bg-[var(--crm-borde)] p-3 font-montserrat text-xs font-normal normal-case leading-relaxed tracking-normal text-[color:var(--crm-texto-2)] shadow-lg`}
      >
        {texto}
      </span>
    </span>
  )
}
