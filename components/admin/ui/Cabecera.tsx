import type { ReactNode } from 'react'

/** Título de cada pantalla del panel. En el teléfono el nombre de la sección ya está en la barra superior. */
export default function Cabecera({
  titulo,
  descripcion,
  acciones,
  siempreVisible = false,
}: {
  titulo: string
  descripcion?: string
  acciones?: ReactNode
  siempreVisible?: boolean
}) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-3 ${descripcion || acciones || siempreVisible ? 'mb-5' : 'lg:mb-5'} lg:mb-7 lg:border-b lg:border-linea lg:pb-6`}>
      <div>
        <p className="hidden text-sm font-medium text-suave lg:block">Panel de administración</p>
        <h1 className={`font-trajan text-2xl font-bold text-acento lg:mt-1 lg:text-3xl ${siempreVisible ? '' : 'sr-only lg:not-sr-only'}`}>{titulo}</h1>
        {descripcion && <p className="max-w-[65ch] text-base text-suave lg:mt-1">{descripcion}</p>}
      </div>
      {acciones}
    </div>
  )
}

/** Marco común: márgenes y ancho máximo. */
export function Pantalla({ children }: { children: ReactNode }) {
  return <main className="mx-auto w-full max-w-6xl px-4 pb-10 pt-5 min-[430px]:px-5 lg:px-8 lg:pt-9">{children}</main>
}
