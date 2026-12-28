import type { ReactNode } from 'react'
import Link from 'next/link'
import { ChevronDown } from 'lucide-react'

export type EntradaIndice = [id: string, titulo: string]

const DOCUMENTOS = [
  { href: '/legal/terminos', nombre: 'Términos y Condiciones' },
  { href: '/legal/privacidad', nombre: 'Política de Privacidad' },
  { href: '/legal/cookies', nombre: 'Política de Cookies' },
]

function Indice({ entradas }: { entradas: EntradaIndice[] }) {
  return (
    <ol>
      {entradas.map(([id, titulo]) => (
        <li key={id}>
          <a href={`#${id}`} className="flex min-h-11 items-center py-1.5 text-base leading-snug text-suave hover:text-gold-bright hover:underline hover:underline-offset-4">
            {titulo}
          </a>
        </li>
      ))}
    </ol>
  )
}

/** Términos, Privacidad y Cookies: índice al lado en escritorio y plegado en el teléfono. */
export default function PaginaLegal({ titulo, actualizado, entrada, indice, ruta, children }: {
  titulo: string
  actualizado: string
  entrada: ReactNode
  indice: EntradaIndice[]
  ruta: string
  children: ReactNode
}) {
  return (
    <main className="bajo-cabecera bg-primary pb-12 lg:pb-20">
      <div className="contenedor">
        <header className="max-w-3xl">
          <p className="antetitulo mb-2">Legal</p>
          <h1 className="titulo-pagina">{titulo}</h1>
          <p className="entrada mt-4">{entrada}</p>
          <p className="mt-4 text-sm text-suave">Última actualización: {actualizado}</p>
        </header>

        <div className="mt-8 grid gap-10 lg:mt-12 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-14">
          <details className="border-y border-linea lg:hidden">
            <summary className="flex min-h-12 items-center justify-between gap-4 text-base font-semibold text-texto">
              Contenido <ChevronDown size={20} className="flecha shrink-0 text-gold" aria-hidden="true" />
            </summary>
            <nav aria-label="Contenido" className="contenido-plegable pb-3"><Indice entradas={indice} /></nav>
          </details>
          <nav aria-label="Contenido" className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] self-start overflow-y-auto lg:block">
            <p className="mb-1 text-base font-semibold text-texto">Contenido</p>
            <Indice entradas={indice} />
          </nav>

          <div className="min-w-0 max-w-[70ch] space-y-12 break-words text-base leading-relaxed text-suave [&_h2]:mb-4 [&_h2]:font-trajan [&_h2]:text-[1.375rem] [&_h2]:font-bold [&_h2]:leading-snug [&_h2]:text-texto [&_strong]:font-semibold [&_strong]:text-texto">
            {children}
            <div className="border-t border-linea pt-6">
              <h2 className="!mb-1 !font-inter !text-base !font-semibold">Documentos relacionados</h2>
              <ul className="flex flex-wrap gap-x-6">
                {DOCUMENTOS.filter((d) => d.href !== ruta).map((d) => (
                  <li key={d.href}><Link href={d.href} className="inline-flex min-h-11 items-center text-acento underline underline-offset-4">{d.nombre}</Link></li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
