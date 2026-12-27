import Image from 'next/image'

export default function Avatar({ src, nombre }: { src: string | null; nombre: string }) {
  return src ? (
    <Image src={src} alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-full object-cover" />
  ) : (
    <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-linea bg-panel text-base font-semibold text-suave">
      {nombre.charAt(0).toUpperCase()}
    </span>
  )
}
