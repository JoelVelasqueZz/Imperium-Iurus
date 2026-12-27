'use client'

import { createSupabaseBrowserClient } from '@/lib/supabase-browser'
import Button from '@/components/ui/Button'
import Ventana from '@/components/ui/Ventana'
import BotonGoogle from './BotonGoogle'

type Props = {
  open: boolean
  /** Clave de sessionStorage donde se guarda el formulario antes del redirect OAuth */
  storageKey: string
  /** Datos del formulario a persistir */
  formData: unknown
  /** Ruta a la que vuelve el usuario después de hacer login (ej. '/agenda') */
  returnPath: string
  onClose: () => void
  /** El usuario eligió continuar sin cuenta — el padre procesa el envío normalmente */
  onContinue: () => void
}

export default function LoginModal({
  open, storageKey, formData, returnPath, onClose, onContinue,
}: Props) {
  async function loginConGoogle() {
    sessionStorage.setItem(storageKey, JSON.stringify(formData))
    const supabase = createSupabaseBrowserClient()
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${returnPath}`,
      },
    })
  }

  if (!open) return null
  return (
    <Ventana titulo="Vincule su solicitud" hoja estrecha onClose={onClose}>
      <p className="text-base leading-relaxed text-suave">
        Inicie sesión con Google para confirmar su solicitud y acceder al seguimiento desde su portal privado,
        con chat directo con su abogado e historial de citas.
      </p>
      <div className="mt-6 space-y-3">
        <BotonGoogle onClick={loginConGoogle}>Iniciar sesión con Google</BotonGoogle>
        <Button variant="secondary" onClick={onContinue} className="w-full">Continuar sin cuenta</Button>
      </div>
    </Ventana>
  )
}
