import type { ReactNode } from 'react'
import { CircleAlert, type LucideIcon } from 'lucide-react'

export default function EstadoVacio({ icono: Icono, texto, accion }: { icono: LucideIcon; texto: string; accion?: ReactNode }) {
  return (
    <div className="rounded-[10px] border border-dashed border-linea px-5 py-10 text-center">
      <Icono size={32} className="mx-auto text-suave" aria-hidden="true" />
      <p className="mx-auto mt-3 max-w-[46ch] text-base text-texto">{texto}</p>
      {accion && <div className="mt-5">{accion}</div>}
    </div>
  )
}

/** Cuando la base no responde: no es lo mismo que "no hay nada". */
export function ErrorCarga({ que }: { que: string }) {
  return (
    <div role="alert" className="rounded-[10px] border-2 border-peligro px-5 py-8 text-center">
      <CircleAlert size={32} className="mx-auto text-peligro" aria-hidden="true" />
      <p className="mx-auto mt-3 max-w-[46ch] text-base font-semibold text-texto">No se pudieron cargar {que}. Recargue la página en un momento.</p>
    </div>
  )
}
