'use client'

import { createContext, useContext, useEffect } from 'react'

/**
 * Nombre que la barra superior (CrmTopBar) muestra en lugar del identificador de la URL, p. ej.
 * «Personal / Ana Pérez». Lo provee CrmArmazon; lo fija la página que conoce el nombre.
 */
export const NombreUbicacionContext = createContext<(nombre: string | null) => void>(() => {})

/** Fija el nombre mientras la página está montada; al salir se borra. No dibuja nada. */
export default function UbicacionNombre({ nombre }: { nombre: string }) {
  const fijar = useContext(NombreUbicacionContext)
  useEffect(() => {
    fijar(nombre)
    return () => fijar(null)
  }, [nombre, fijar])
  return null
}
