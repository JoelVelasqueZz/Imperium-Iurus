type Props = {
  tipo: 'exito' | 'error' | 'info'
  children: React.ReactNode
}

const ESTILOS: Record<Props['tipo'], string> = {
  exito: 'border-acento bg-panel text-texto',
  error: 'border-2 border-peligro bg-panel font-semibold text-peligro',
  info:  'border-linea bg-panel text-texto',
}

/** Resultado de una acción, dentro de la página (no flotante). */
export default function Franja({ tipo, children }: Props) {
  return (
    <div
      role={tipo === 'error' ? 'alert' : 'status'}
      aria-live={tipo === 'error' ? 'assertive' : 'polite'}
      className={`rounded-md border px-4 py-3 font-inter text-base leading-relaxed ${ESTILOS[tipo]}`}
    >
      {children}
    </div>
  )
}
