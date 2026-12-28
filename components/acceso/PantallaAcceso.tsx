import type { ReactNode } from 'react'
import Link from 'next/link'
import Marca from '@/components/layout/Marca'

/** Cabecera de las pantallas sin menú: la marca y una salida clara al sitio. */
export function CabeceraPortal() {
  return (
    <header className="border-b border-linea bg-barra">
      <div className="mx-auto flex min-h-[60px] max-w-6xl items-center justify-between gap-4 px-4 min-[430px]:px-5 lg:px-8">
        <Link href="/" aria-label="Imperium Iuris, inicio"><Marca /></Link>
        <Link href="/" className="inline-flex min-h-11 shrink-0 items-center text-base font-medium text-texto underline-offset-4 hover:text-gold-bright hover:underline">
          Volver al sitio
        </Link>
      </div>
    </header>
  )
}

/** Acceso, registro y seguridad: una columna, sin caja, con el formulario arriba para dejar sitio al teclado. */
export default function PantallaAcceso({ titulo, entrada, children }: { titulo: string; entrada?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-primary">
      <CabeceraPortal />
      <main className="mx-auto w-full max-w-md px-4 pb-16 pt-8 min-[430px]:px-5 lg:pt-16">
        <h1 className="titulo-pagina !text-[1.75rem] lg:!text-[2.125rem]">{titulo}</h1>
        {entrada && <p className="mt-2 text-base leading-relaxed text-suave">{entrada}</p>}
        <div className="mt-6">{children}</div>
      </main>
    </div>
  )
}
