'use client'

import { useEffect } from 'react'
import { useAviso } from '@/components/crm/AvisosProvider'

/** Parámetros de la dirección que solo sirven para avisar una vez al entrar. */
const PARAMETROS = ['aviso', 'tarea']

/**
 * Acompaña a una página que avisa al entrar (tras volver de un formulario): muestra el éxito o el error como
 * aviso flotante y quita `?aviso=` y `?tarea=` de la dirección, para que no reaparezcan al actualizar la página.
 *
 * Usa `window.history.replaceState` (Next lo integra con su enrutador), no `router.replace`: este volvería a
 * pedir la página. Así no recarga ni agrega entrada al historial y la siguiente actualización ya llega sin el aviso.
 */
export default function AvisoAlEntrar({ exito, error }: { exito?: string; error?: string }) {
  const avisar = useAviso()
  // Se avisa después de montar para que la región «status» ya exista y el texto se anuncie.
  useEffect(() => {
    if (error) avisar.error(error)
    else if (exito) avisar.exito(exito)
  }, [exito, error, avisar])

  useEffect(() => {
    // Diferido: al cargar la página, Next conecta `replaceState` con su enrutador después de este efecto.
    const t = window.setTimeout(() => {
      const url = new URL(window.location.href)
      if (!PARAMETROS.some((p) => url.searchParams.has(p))) return
      for (const p of PARAMETROS) url.searchParams.delete(p)
      window.history.replaceState(null, '', url.pathname + url.search + url.hash)
    }, 0)
    return () => window.clearTimeout(t)
  })

  return null
}
