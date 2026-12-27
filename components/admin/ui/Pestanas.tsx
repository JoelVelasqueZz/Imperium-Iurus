'use client'

export default function Pestanas<T extends string>({
  opciones,
  valor,
  onChange,
  etiqueta,
}: {
  opciones: { valor: T; nombre: string; cantidad?: number }[]
  valor: T
  onChange: (valor: T) => void
  etiqueta: string
}) {
  return (
    <div role="group" aria-label={etiqueta} className="flex overflow-x-auto border-b border-linea">
      {opciones.map((o) => {
        const activa = o.valor === valor
        return (
          <button
            key={o.valor}
            type="button"
            aria-pressed={activa}
            onClick={() => onChange(o.valor)}
            className={`flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-base transition-colors first:pl-1 sm:px-4 ${
              activa ? 'border-acento font-semibold text-texto' : 'border-transparent font-medium text-suave hover:text-texto'
            }`}
          >
            {o.nombre}
            {o.cantidad !== undefined && <span className={activa ? 'text-acento' : ''}>{o.cantidad}</span>}
          </button>
        )
      })}
    </div>
  )
}
