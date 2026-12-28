'use client'

import { useState } from 'react'
import Confirmacion from '@/components/admin/ui/Confirmacion'
import Button from '@/components/ui/Button'
import { MensajeError } from '@/components/ui/Campo'
import { enviar } from './utils'

/** Ocultar pide confirmación; volver a mostrar, no. */
export default function CambiarVisible({ url, activo, titulo, aviso, alCambiar }: {
  url: string; activo: boolean; titulo: string; aviso: string; alCambiar: () => void
}) {
  const [preguntar, setPreguntar] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function cambiar() {
    setError(null)
    setGuardando(true)
    const fallo = await enviar(url, 'PATCH', { activo: !activo })
    setGuardando(false)
    if (fallo) { setError(fallo); return }
    setPreguntar(false)
    alCambiar()
  }

  return (
    <>
      <Button variant="tertiary" compacto onClick={() => { setError(null); if (activo) setPreguntar(true); else cambiar() }} cargando={guardando && !preguntar && 'Guardando…'}>
        {activo ? 'Ocultar' : 'Mostrar en el sitio'}
      </Button>
      {error && !preguntar && <MensajeError className="w-full">{error}</MensajeError>}
      {preguntar && (
        <Confirmacion titulo={titulo} accion="Ocultar" trabajando="Ocultando…" enCurso={guardando} error={error} peligro={false} onClose={() => setPreguntar(false)} onConfirmar={cambiar}>
          <p>{aviso}</p>
        </Confirmacion>
      )}
    </>
  )
}
