type Props = {
  /** Descripción de la fila elegida; null = sin selección. */
  seleccion: string | null
  /** Texto cuando no hay selección. */
  pista: string
  femenino?: boolean
  /** Solo los botones que aplican a la fila elegida. */
  children?: React.ReactNode
}

/** Barra de acciones de una lista. Altura fija: nada salta al seleccionar. */
export default function BarraAcciones({ seleccion, pista, femenino = true, children }: Props) {
  return (
    <div className="flex min-h-[52px] flex-wrap items-center gap-2 rounded-[10px] border border-linea bg-panel px-4 py-2.5">
      <p aria-live="polite" title={seleccion ?? undefined} className="min-w-[4rem] flex-1 truncate font-inter text-base text-suave">
        {seleccion === null ? pista : <>{femenino ? 'Seleccionada' : 'Seleccionado'}: <span className="text-texto">{seleccion}</span></>}
      </p>
      {children}
    </div>
  )
}
