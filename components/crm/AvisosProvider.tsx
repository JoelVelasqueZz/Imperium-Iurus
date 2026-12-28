'use client'

import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import AvisoFlotante, { type Aviso } from '@/components/crm/AvisoFlotante'

type AccionesAviso = {
  /** Confirmación de una acción hecha: se cierra sola a los 5 s. */
  exito: (texto: string) => void
  /** Error de una acción: queda hasta que se cierra con la X. Los errores de un campo van junto al campo. */
  error: (texto: string) => void
  cerrar: () => void
}

const SIN_PROVEEDOR: AccionesAviso = { exito: () => {}, error: () => {}, cerrar: () => {} }
const Contexto = createContext<AccionesAviso>(SIN_PROVEEDOR)

/**
 * Único aviso flotante del CRM. Los componentes llaman a `useAviso()`; así todos comparten una sola región
 * `role="status"` y un aviso nuevo reemplaza al anterior en vez de apilarse.
 */
export function AvisosProvider({ children }: { children: React.ReactNode }) {
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const contador = useRef(0)

  const mostrar = useCallback((tipo: Aviso['tipo'], texto: string) => {
    contador.current += 1
    setAviso({ id: contador.current, tipo, texto })
  }, [])
  const acciones = useMemo<AccionesAviso>(() => ({
    exito: (texto) => mostrar('exito', texto),
    error: (texto) => mostrar('error', texto),
    cerrar: () => setAviso(null),
  }), [mostrar])

  return (
    <Contexto.Provider value={acciones}>
      {children}
      <AvisoFlotante aviso={aviso} onCerrar={acciones.cerrar} />
    </Contexto.Provider>
  )
}

export function useAviso(): AccionesAviso {
  return useContext(Contexto)
}
