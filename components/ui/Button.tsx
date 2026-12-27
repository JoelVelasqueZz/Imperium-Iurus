import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import type { ComponentPropsWithoutRef, ReactNode } from 'react'

export type VarianteBoton = 'primary' | 'secondary' | 'tertiary' | 'danger'

const VARIANTES: Record<VarianteBoton, string> = {
  primary:
    'border border-gold bg-gold text-primary hover:border-gold-bright hover:bg-gold-bright active:bg-gold active:shadow-[inset_0_0_0_2px_#101A2D]',
  secondary:
    'border border-acento text-acento hover:bg-acento/10 active:bg-acento/20',
  tertiary:
    'text-acento underline decoration-1 underline-offset-4 hover:decoration-2',
  danger:
    'border border-peligro text-peligro hover:border-peligro-fondo hover:bg-peligro-fondo hover:text-text-light active:bg-peligro-fondo',
}

const DESACTIVADO =
  'disabled:cursor-not-allowed disabled:border-linea disabled:bg-linea disabled:text-suave disabled:no-underline disabled:shadow-none'

/** Clases de la familia única de botones, para enlaces o botones que no usan <Button>. */
export function claseBoton(variant: VarianteBoton = 'primary', compacto = false) {
  return `inline-flex items-center justify-center gap-2 rounded-md text-center font-inter text-base font-semibold leading-tight transition duration-200 ${
    compacto ? 'min-h-11 px-4 py-2' : 'min-h-12 px-5 py-3 hover:-translate-y-0.5 active:translate-y-0'
  } ${variant === 'tertiary' ? '!px-0' : ''} ${VARIANTES[variant]} ${DESACTIVADO}`
}

type ButtonProps = {
  href?: string
  variant?: VarianteBoton
  /** 44 px de alto en vez de 48: para el panel admin. */
  compacto?: boolean
  /** Muestra el giro y este texto, y bloquea el botón. */
  cargando?: string | false
  children: ReactNode
  className?: string
  target?: string
  rel?: string
} & ComponentPropsWithoutRef<'button'>

export default function Button({
  href,
  variant = 'primary',
  compacto = false,
  cargando = false,
  children,
  className = '',
  target,
  rel,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  const classes = `${claseBoton(variant, compacto)} ${className}`

  if (href) {
    if (href.startsWith('/') || href.startsWith('#')) {
      return <Link href={href} className={classes} target={target} rel={rel}>{children}</Link>
    }
    return <a href={href} className={classes} target={target} rel={rel}>{children}</a>
  }

  return (
    <button type={type} className={classes} disabled={disabled || !!cargando} aria-busy={!!cargando || undefined} {...props}>
      {cargando ? <><Loader2 size={18} className="animate-spin" aria-hidden="true" />{cargando}</> : children}
    </button>
  )
}
