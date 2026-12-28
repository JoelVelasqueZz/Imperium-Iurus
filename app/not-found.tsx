import type { Metadata } from 'next'
import Link from 'next/link'
import { BotonesUrgencia } from '@/components/shared/ContactoUrgente'

export const metadata: Metadata = {
  title: 'Página no encontrada',
  robots: { index: false, follow: true },
}

const DESTINOS = [
  { href: '/', nombre: 'Inicio', ayuda: 'Quiénes somos y cómo contactarnos ahora' },
  { href: '/servicios', nombre: 'Servicios', ayuda: 'Todas las áreas de práctica' },
  { href: '/contacto', nombre: 'Contacto', ayuda: 'Formulario, teléfono y dirección' },
]

export default function NotFound() {
  return (
    <main className="bajo-cabecera bg-primary pb-12 lg:pb-20">
      <div className="contenedor">
        <h1 className="titulo-pagina">Esta página no existe</h1>
        <p className="entrada mt-3">Es posible que la dirección haya cambiado o esté mal escrita.</p>
        <BotonesUrgencia className="mt-6 max-w-sm" />
        <ul className="mt-10 max-w-xl border-b border-linea">
          {DESTINOS.map((d) => (
            <li key={d.href} className="border-t border-linea">
              <Link href={d.href} className="group block py-4">
                <span className="titulo-fila group-hover:text-gold-bright group-hover:underline group-hover:underline-offset-4">{d.nombre}</span>
                <span className="block text-base text-suave">{d.ayuda}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
