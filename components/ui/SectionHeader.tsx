export default function SectionHeader({
  eyebrow,
  title,
  subtitle,
  as: Titulo = 'h2',
  invert = false,
  centrado = false,
  className = 'mb-8 lg:mb-12',
}: {
  eyebrow?: string
  title: string
  subtitle?: string
  as?: 'h1' | 'h2'
  /** Para franjas beige que todavía no usan la clase .sobre-piedra. */
  invert?: boolean
  /** Inicio: título centrado, dorado sobre azul, con su línea debajo. */
  centrado?: boolean
  className?: string
}) {
  return (
    <div className={`max-w-3xl ${centrado ? 'mx-auto text-center' : ''} ${invert ? 'sobre-piedra' : ''} ${className}`}>
      {eyebrow ? <p className="antetitulo mb-2">{eyebrow}</p> : null}
      <Titulo className={`${Titulo === 'h1' ? 'titulo-pagina' : 'titulo-seccion'} ${centrado ? '!text-acento' : ''}`}>{title}</Titulo>
      {centrado ? <div className="mx-auto mt-4 h-0.5 w-16 bg-gold" /> : null}
      {subtitle ? <p className={`entrada mt-3 lg:mt-4 ${centrado ? 'mx-auto' : ''}`}>{subtitle}</p> : null}
    </div>
  )
}
