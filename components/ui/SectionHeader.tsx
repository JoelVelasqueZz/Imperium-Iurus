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
  // El encabezado de la página entra al cargar; los demás, al llegar a ellos.
  const pagina = Titulo === 'h1'
  const entra = (orden: number) => (pagina ? { style: { animationDelay: `${orden * 120}ms` } } : {})
  const clase = pagina ? 'animate-entrar' : ''
  return (
    <div {...(pagina ? {} : { 'data-aparece': '' })} className={`max-w-3xl ${centrado ? 'mx-auto text-center' : ''} ${invert ? 'sobre-piedra' : ''} ${className}`}>
      {eyebrow ? <p {...entra(0)} className={`antetitulo mb-2 ${clase}`}>{eyebrow}</p> : null}
      <Titulo {...entra(1)} className={`${pagina ? 'titulo-pagina' : 'titulo-seccion'} ${clase} ${centrado ? '!text-acento' : ''}`}>{title}</Titulo>
      {centrado ? <div className="raya mt-4 w-16" /> : null}
      {subtitle ? <p {...entra(3)} className={`entrada ${clase} mt-3 lg:mt-4 ${centrado ? 'mx-auto' : ''}`}>{subtitle}</p> : null}
    </div>
  )
}
