// Texto normal con un marcador pequeño (sin píldoras de colores). El significado
// nunca depende solo del color: el texto siempre está.
type Relleno = 'ninguno' | 'contorno' | 'dorado' | 'claro' | 'rojo' | 'atenuado'

type Props = {
  texto: string
  forma?: 'punto' | 'cuadrado'
  relleno?: Relleno
  /** Texto resaltado (p. ej. urgencia crítica). */
  resaltado?: boolean
  atenuado?: boolean
}

const MARCADOR: Record<Relleno, string> = {
  ninguno:  '',
  contorno: 'border border-acento bg-transparent',
  dorado:   'bg-acento',
  claro:    'bg-texto',
  rojo:     'bg-peligro',
  atenuado: 'bg-suave',
}

export default function Indicador({ texto, forma = 'punto', relleno = 'ninguno', resaltado = false, atenuado = false }: Props) {
  return (
    <span className="inline-flex items-center gap-2 font-inter text-base">
      {relleno !== 'ninguno' && (
        <span
          aria-hidden="true"
          className={`inline-block h-2 w-2 shrink-0 ${forma === 'punto' ? 'rounded-full' : ''} ${MARCADOR[relleno]}`}
        />
      )}
      <span className={resaltado ? 'font-semibold text-texto' : atenuado ? 'text-suave' : 'text-texto'}>
        {texto}
      </span>
    </span>
  )
}
