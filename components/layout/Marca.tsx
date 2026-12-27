import Image from 'next/image'

/** Águila y nombre, para las pantallas que no llevan el menú del sitio. */
export default function Marca() {
  return (
    <span className="flex min-h-11 items-center gap-2.5">
      <Image src="/isotipo-aguila-menu.png" alt="" width={225} height={192} className="h-9 w-auto" priority />
      <span className="font-trajan text-base font-bold leading-tight text-acento">Imperium Iuris</span>
    </span>
  )
}
