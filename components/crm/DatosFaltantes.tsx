import Link from 'next/link'

/** Resume en una línea los campos vacíos que se pueden llenar al editar. `href` solo si la persona puede editar. */
export default function DatosFaltantes({ cuantos, href }: { cuantos: number; href?: string }) {
  if (cuantos === 0) return null
  return (
    <p className="font-inter text-sm text-suave">
      {cuantos === 1 ? 'Falta 1 dato' : `Faltan ${cuantos} datos`}
      {href && <>: <Link href={href} className="focus-gold text-acento underline-offset-2 hover:underline -my-3 inline-block py-3">Completar</Link></>}
    </p>
  )
}
