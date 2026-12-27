export default function SectionHeader({
  eyebrow,
  title,
  subtitle,
  as: Titulo = 'h2',
  invert = false,
  className = 'mb-8 lg:mb-12',
}: {
  eyebrow?: string
  title: string
  subtitle?: string
  as?: 'h1' | 'h2'
  /** Para franjas beige que todavía no usan la clase .sobre-piedra. */
  invert?: boolean
  className?: string
}) {
  return (
    <div className={`max-w-3xl ${invert ? 'sobre-piedra' : ''} ${className}`}>
      {eyebrow ? <p className="antetitulo mb-2">{eyebrow}</p> : null}
      <Titulo className={Titulo === 'h1' ? 'titulo-pagina' : 'titulo-seccion'}>{title}</Titulo>
      {subtitle ? <p className="entrada mt-3 lg:mt-4">{subtitle}</p> : null}
    </div>
  )
}
