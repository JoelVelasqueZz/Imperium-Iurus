'use client'

import { useEffect, useState } from 'react'
import AvisoFlotante, { type Aviso } from '@/components/crm/AvisoFlotante'

/** Parámetros de la dirección que solo sirven para avisar una vez al entrar. */
const PARAMETROS = ['aviso', 'tarea']

/**
 * Acompaña a una página que avisa al entrar (tras volver de un formulario): muestra el error como aviso
 * flotante y quita `?aviso=` y `?tarea=` de la dirección, para que no reaparezcan al actualizar la página.
 *
 * Usa `window.history.replaceState` (Next lo integra con su enrutador), no `router.replace`: este volvería a
 * pedir la página y la franja del aviso desaparecería en el mismo instante. Así no recarga ni agrega entrada al
 * historial, lo que ya se ve se queda y la siguiente actualización ya llega sin el aviso.
 */
export default function AvisoAlEntrar({ error }: { error?: string }) {
  const [aviso, setAviso] = useState<Aviso | null>(null)
  // Se fija después de montar para que la región «status» ya exista y el texto se anuncie.
  useEffect(() => { if (error) setAviso({ id: 1, tipo: 'error', texto: error }) }, [error])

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

  return <AvisoFlotante aviso={aviso} onCerrar={() => setAviso(null)} />
}
