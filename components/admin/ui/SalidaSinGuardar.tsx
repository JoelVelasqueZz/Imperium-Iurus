'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Confirmacion from './Confirmacion'
import { useAvisoSalida } from '@/components/ui/useAvisoSalida'

/** Avisa al cerrar la pestaña o seguir un enlace con cambios sin guardar. */
export default function SalidaSinGuardar({ activo, onDescartar }: { activo: boolean; onDescartar?: () => void }) {
  const router = useRouter()
  const [destino, setDestino] = useState<string | null>(null)
  useAvisoSalida(activo)

  useEffect(() => {
    if (!activo) return
    const interceptar = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href]')
      if (!a || a.target === '_blank' || a.origin !== window.location.origin) return
      e.preventDefault()
      e.stopPropagation()
      setDestino(a.pathname + a.search + a.hash)
    }
    // En captura: llega antes que el enlace de Next.
    document.addEventListener('click', interceptar, true)
    return () => document.removeEventListener('click', interceptar, true)
  }, [activo])

  if (!destino) return null
  return (
    <Confirmacion
      titulo="Hay cambios sin guardar"
      accion="Salir sin guardar"
      trabajando=""
      volver="Seguir editando"
      enCurso={false}
      onClose={() => setDestino(null)}
      onConfirmar={() => { onDescartar?.(); setDestino(null); router.push(destino) }}
    >
      <p>Si sale ahora, lo que cambió se pierde.</p>
    </Confirmacion>
  )
}
