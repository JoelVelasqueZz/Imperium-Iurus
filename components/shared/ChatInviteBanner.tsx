'use client'

import { useEffect, useState } from 'react'
import { createSupabaseBrowserClient } from '@/lib/supabase-browser'
import Button from '@/components/ui/Button'

export default function ChatInviteBanner() {
  const supabase = createSupabaseBrowserClient()
  // null = cargando | false = no logueado | true = logueado
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => setLoggedIn(!!user))
  }, [supabase])

  if (loggedIn === null) return null

  return (
    <div className="mt-6 border-t border-linea pt-5">
      {loggedIn ? (
        <>
          <p className="text-base text-texto">Continúe en contacto con su abogado.</p>
          <Button href="/chat" variant="secondary" className="mt-3 w-full sm:w-auto">Ir al chat</Button>
        </>
      ) : (
        <>
          <p className="text-base font-semibold text-texto">¿Quiere dar seguimiento a su consulta?</p>
          <p className="mt-1 text-base text-suave">Inicie sesión con Google para chatear directamente con su abogado.</p>
          <Button href="/login" variant="secondary" className="mt-3 w-full sm:w-auto">Iniciar sesión con Google</Button>
        </>
      )}
    </div>
  )
}
