'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Check, ChevronDown } from 'lucide-react'
import type { AreaConServicios } from '@/lib/catalogo'

/** Un área del catálogo. En el teléfono la lista se despliega; siempre está en el HTML para Google. */
export default function TarjetaArea({ area }: { area: AreaConServicios }) {
  const [abierta, setAbierta] = useState(false)
  const lista = `servicios-${area.slug}`
  return (
    <article data-aparece="" className="alza flex h-full flex-col rounded-[10px] border border-linea bg-panel p-4 hover:border-gold sm:p-6 lg:p-7">
      <div className="flex items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-gold/70 bg-primary font-trajan text-lg font-bold text-gold" aria-hidden="true">
          {String(area.numero).padStart(2, '0')}
        </span>
        <h2 className="titulo-fila text-balance">{area.nombre}</h2>
      </div>

      <ul id={lista} className={`mt-4 gap-x-6 gap-y-2.5 sm:mb-6 sm:mt-6 sm:grid sm:grid-cols-2 ${abierta ? 'grid animate-aparecer' : 'hidden'}`}>
        {area.servicios.map((servicio) => (
          <li key={servicio.slug} className="flex gap-2.5 text-base leading-snug text-texto">
            <Check size={18} className="mt-0.5 shrink-0 text-gold" aria-hidden="true" />
            {servicio.nombre}
          </li>
        ))}
      </ul>

      <div className="mt-3 flex items-center justify-between gap-4 border-t border-linea pt-2 sm:mt-auto sm:pt-3">
        {area.servicios.length > 0 && (
          <button
            type="button"
            onClick={() => setAbierta((v) => !v)}
            aria-expanded={abierta}
            aria-controls={lista}
            className="flex min-h-11 items-center gap-2 text-base font-medium text-texto sm:hidden"
          >
            {abierta ? 'Ocultar servicios' : 'Ver servicios'}
            <ChevronDown size={18} className={`transition-transform ${abierta ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
        )}
        <Link
          href={`/servicios/${area.slug}`}
          aria-label={`Ver el área: ${area.nombre}`}
          className="group flex min-h-11 items-center gap-2 text-base font-semibold text-gold hover:text-gold-bright hover:underline hover:underline-offset-4 sm:w-full sm:justify-between"
        >
          Ver área <ArrowRight size={18} className="transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      </div>
    </article>
  )
}
