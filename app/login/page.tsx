'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Button from '@/components/ui/Button'
import Campo, { MensajeError } from '@/components/ui/Campo'
import CampoContrasena from '@/components/ui/CampoContrasena'
import BotonGoogle from '@/components/shared/BotonGoogle'
import PantallaAcceso from '@/components/acceso/PantallaAcceso'
import PasoCodigo from '@/components/acceso/PasoCodigo'
import { createSupabaseBrowserClient } from '@/lib/supabase-browser'
import { isTrustedDevice } from '@/lib/trusted-device'

export default function LoginClientePage() {
  const router = useRouter()

  const [loadingGoogle,   setLoadingGoogle]   = useState(false)
  const [loadingPassword, setLoadingPassword] = useState(false)
  const [error,    setError]    = useState<string | null>(null)
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [needs2FA, setNeeds2FA] = useState(false)
  const [totpCode, setTotpCode] = useState('')
  const [rememberDevice, setRememberDevice] = useState(false)

  // El callback de Google vuelve con ?error si algo falló.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('error')) setError('Error al iniciar sesión. Intente de nuevo.')
  }, [])

  async function loginConGoogle() {
    setLoadingGoogle(true)
    setError(null)
    const supabase = createSupabaseBrowserClient()
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
    if (error) {
      setError('No se pudo conectar con Google. Intente de nuevo.')
      setLoadingGoogle(false)
    }
  }

  async function loginConPassword(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoadingPassword(true)

    const supabase = createSupabaseBrowserClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setError('Correo o contraseña incorrectos.')
      setLoadingPassword(false)
      return
    }

    const { data: factors } = await supabase.auth.mfa.listFactors()
    const totpFactor = factors?.totp?.[0]

    if (totpFactor && !(await isTrustedDevice())) {
      setNeeds2FA(true)
      setLoadingPassword(false)
      return
    }

    router.push('/')
    router.refresh()
  }

  async function verify2FA(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoadingPassword(true)

    const supabase = createSupabaseBrowserClient()
    const { data: factors } = await supabase.auth.mfa.listFactors()
    const totpFactor = factors?.totp?.[0]

    if (!totpFactor) {
      setError('Error de configuración 2FA.')
      setLoadingPassword(false)
      return
    }

    const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({
      factorId: totpFactor.id,
    })

    if (challengeError) {
      setError('Error al verificar. Intente de nuevo.')
      setLoadingPassword(false)
      return
    }

    const { error: verifyError } = await supabase.auth.mfa.verify({
      factorId: totpFactor.id,
      challengeId: challenge.id,
      code: totpCode,
    })

    if (verifyError) {
      setError('Código incorrecto. Intente de nuevo.')
      setLoadingPassword(false)
      return
    }

    if (rememberDevice) {
      const { saveTrustedDevice } = await import('@/lib/trusted-device')
      await saveTrustedDevice()
    }

    router.push('/')
    router.refresh()
  }

  const loading = loadingGoogle || loadingPassword

  if (needs2FA) {
    return (
      <PasoCodigo
        codigo={totpCode}
        onCodigo={setTotpCode}
        recordar={rememberDevice}
        onRecordar={setRememberDevice}
        error={error}
        verificando={loadingPassword}
        onSubmit={verify2FA}
        onVolver={() => { setNeeds2FA(false); setTotpCode(''); setError(null) }}
      />
    )
  }

  return (
    <PantallaAcceso titulo="Iniciar sesión" entrada="Acceda a su conversación privada con el abogado y al estado de sus citas.">
      {error && <MensajeError className="mb-5">{error}</MensajeError>}

      <BotonGoogle onClick={loginConGoogle} cargando={loadingGoogle && 'Redirigiendo…'}>Iniciar sesión con Google</BotonGoogle>

      <div className="my-6 flex items-center gap-3 text-base text-suave">
        <span className="h-px flex-1 bg-linea" /> o con su correo <span className="h-px flex-1 bg-linea" />
      </div>

      <form onSubmit={loginConPassword} className="space-y-5">
        <Campo etiqueta="Correo electrónico">
          {(c) => <input {...c} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />}
        </Campo>
        <CampoContrasena etiqueta="Contraseña" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        <Button type="submit" className="w-full" disabled={loading} cargando={loadingPassword && 'Verificando…'}>Iniciar sesión</Button>
      </form>

      <p className="mt-6 text-base text-suave">
        ¿No tiene cuenta?{' '}
        <Link href="/registro" className="inline-flex min-h-11 items-center text-acento underline underline-offset-4">Regístrese</Link>
      </p>
    </PantallaAcceso>
  )
}
