'use client'

import { Suspense, useState } from 'react'
import Image from 'next/image'
import { useRouter, useSearchParams } from 'next/navigation'
import { createSupabaseBrowserClient } from '@/lib/supabase-browser'
import Button from '@/components/ui/Button'
import Campo, { MensajeError } from '@/components/ui/Campo'
import CampoContrasena from '@/components/ui/CampoContrasena'

function LoginForm() {
  const router       = useRouter()
  const searchParams = useSearchParams()
  // Solo se vuelve a una pantalla del panel, nunca a otra dirección.
  const destino      = searchParams.get('redirect') ?? ''
  const redirect     = destino.startsWith('/admin/') ? destino : '/admin/agenda'

  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [error,    setError]    = useState<string | null>(null)
  const [loading,  setLoading]  = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const supabase = createSupabaseBrowserClient()
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password })

    if (authError) {
      setError('Credenciales incorrectas. Verifique su correo y contraseña.')
      setLoading(false)
      return
    }

    // El middleware saca de /admin/login a quien tiene acceso. Si la respuesta sigue siendo
    // esta página, la cuenta es válida pero no es del panel: se avisa en vez de quedar cargando.
    const respuesta = await fetch('/admin/login', { method: 'HEAD', cache: 'no-store' }).catch(() => null)
    if (respuesta?.ok && new URL(respuesta.url).pathname === '/admin/login') {
      await supabase.auth.signOut({ scope: 'local' })
      setError('Esta cuenta no tiene acceso al panel. Si es cliente, inicie sesión desde el sitio web.')
      setLoading(false)
      return
    }

    router.push(redirect)
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-5">
      <Campo etiqueta="Correo electrónico">
        {(c) => <input {...c} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />}
      </Campo>
      <CampoContrasena etiqueta="Contraseña" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
      {error && <MensajeError>{error}</MensajeError>}
      <Button type="submit" className="w-full" cargando={loading && 'Verificando…'}>Ingresar al panel</Button>
    </form>
  )
}

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-dvh justify-center bg-fondo px-4 pb-10 pt-10 sm:items-center">
      <div className="w-full max-w-sm">
        <Image src="/isotipo-aguila-menu.png" alt="" width={225} height={192} className="h-14 w-auto" priority />
        <h1 className="mt-4 font-trajan text-2xl font-bold text-texto">Panel de administración</h1>
        <p className="mt-1 text-base text-suave">Imperium Iuris</p>
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  )
}
