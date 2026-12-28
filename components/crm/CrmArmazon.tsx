'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { AvisosProvider } from '@/components/crm/AvisosProvider'
import CrmNav from '@/components/crm/CrmNav'
import CrmTopBar from '@/components/crm/CrmTopBar'
import { NombreUbicacionContext } from '@/components/crm/UbicacionNombre'
import { useTemaPanel } from '@/components/admin/MarcoPanel'
import type { SeccionMenu } from '@/lib/crm/permisos'

type Props = {
  items: SeccionMenu[]
  contadores: Record<string, number>
  mostrarPanelAdmin: boolean
  nombre: string
  rolEtiqueta: string
  children: React.ReactNode
}

/**
 * Armazón del CRM: menú lateral, barra superior y contenido. En escritorio (lg) el menú queda fijo como
 * siempre; debajo, se abre como panel deslizable desde el botón de la barra superior.
 */
export default function CrmArmazon({ items, contadores, mostrarPanelAdmin, nombre, rolEtiqueta, children }: Props) {
  const pathname = usePathname()
  const { claro } = useTemaPanel()
  // El menú queda abierto solo en la ruta donde se abrió: al navegar (también con «atrás») se cierra solo.
  const [abiertoEn, setAbiertoEn] = useState<string | null>(null)
  const abierto = abiertoEn === pathname
  const botonMenu = useRef<HTMLButtonElement>(null)
  const devolverFoco = useRef(false)
  // Nombre que fija la página actual (p. ej. la ficha de una persona) para la barra superior.
  const [nombreUbicacion, setNombreUbicacion] = useState<string | null>(null)

  // Escape, fondo o «Cerrar menú»: el foco vuelve al botón «Abrir menú» una vez cerrado el panel (si se
  // enfocara en el mismo evento, el navegador lo suelta en <body> al ocultar el panel que lo tenía).
  useEffect(() => {
    if (abierto || !devolverFoco.current) return
    devolverFoco.current = false
    const boton = botonMenu.current
    // Solo si el botón se ve (debajo de lg); en escritorio el foco lo coloca CrmNav.
    if (boton && boton.offsetParent !== null) boton.focus()
  }, [abierto])

  function cerrar(conFoco: boolean) {
    devolverFoco.current = conFoco
    setAbiertoEn(null)
  }

  return (
    <AvisosProvider>
    <NombreUbicacionContext.Provider value={setNombreUbicacion}>
    <div className="flex min-h-dvh bg-fondo">
      {/* Solo en el CRM: el hueco de la barra de desplazamiento queda reservado, así que aparezca o no la barra
          no mueve el encabezado ni la lista. Se quita al salir del CRM (el elemento deja de existir). */}
      <style>{`html { scrollbar-gutter: stable; ${claro ? 'color-scheme: light; background: #DDD7C8;' : ''} }`}</style>
      <CrmNav items={items} contadores={contadores} mostrarPanelAdmin={mostrarPanelAdmin} abierto={abierto} onCerrar={cerrar} />
      <div className="min-w-0 flex-1 lg:ml-56">
        <CrmTopBar
          nombre={nombre}
          rolEtiqueta={rolEtiqueta}
          nombreUbicacion={nombreUbicacion}
          menuAbierto={abierto}
          onAbrirMenu={() => setAbiertoEn(pathname)}
          botonMenuRef={botonMenu}
        />
        <main className="min-w-0">{children}</main>
      </div>
    </div>
    </NombreUbicacionContext.Provider>
    </AvisosProvider>
  )
}
