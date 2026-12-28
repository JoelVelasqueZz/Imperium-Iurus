'use client'

/** Filtros a la vista, cada uno con su cantidad. */
export default function Filtros<T extends string>({ opciones, valor, onChange, etiqueta, className = '' }: {
  opciones: { valor: T; nombre: string; cantidad: number }[]
  valor: T
  onChange: (valor: T) => void
  etiqueta: string
  className?: string
}) {
  return (
    <div role="group" aria-label={etiqueta} className={`flex flex-wrap gap-2 ${className}`}>
      {opciones.map((o) => {
        const activo = o.valor === valor
        return (
          <button
            key={o.valor}
            type="button"
            aria-pressed={activo}
            onClick={() => onChange(o.valor)}
            className={`min-h-11 rounded-full border px-4 text-base transition-colors lg:text-sm ${
              activo ? 'border-gold bg-gold font-semibold text-primary' : 'border-campo font-medium text-texto hover:border-acento hover:bg-texto/5'
            }`}
          >
            {o.nombre} ({o.cantidad})
          </button>
        )
      })}
    </div>
  )
}
