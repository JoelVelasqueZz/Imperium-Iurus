'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createSupabaseBrowserClient } from '@/lib/supabase-browser'
import PantallaAcceso from '@/components/acceso/PantallaAcceso'
import PanelSeguridad from '@/components/acceso/PanelSeguridad'
import type { Factor } from '@supabase/supabase-js'

export default function SeguridadPage() {
  const router = useRouter()
  const supabase = createSupabaseBrowserClient()

  const [loading, setLoading] = useState(true)
  const [enrolling, setEnrolling] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [unenrolling, setUnenrolling] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [totpFactor, setTotpFactor] = useState<Factor | null>(null)
  const [qrCode, setQrCode] = useState<string | null>(null)
  const [secret, setSecret] = useState<string | null>(null)
  const factorIdRef = useRef<string | null>(null)
  const [verifyCode, setVerifyCode] = useState('')
  const [copied, setCopied] = useState(false)

  const loadFactors = useCallback(async () => {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      router.push('/login')
      return
    }

    const { data: factors } = await supabase.auth.mfa.listFactors()
    const verified = factors?.totp?.find(f => f.status === 'verified')
    setTotpFactor(verified || null)
    setLoading(false)
  }, [supabase, router])

  useEffect(() => {
    loadFactors()
  }, [loadFactors])

  async function startEnrollment() {
    setEnrolling(true)
    setError(null)

    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: 'totp',
      friendlyName: 'Authenticator App',
    })

    if (error) {
      setError('Error al iniciar la configuración. Intente de nuevo.')
      setEnrolling(false)
      return
    }

    setQrCode(data.totp.qr_code)
    setSecret(data.totp.secret)
    factorIdRef.current = data.id
  }

  async function verifyEnrollment(e: React.FormEvent) {
    e.preventDefault()
    const factorId = factorIdRef.current
    if (!factorId) return

    setVerifying(true)
    setError(null)

    const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({
      factorId,
    })

    if (challengeError) {
      setError('Error al verificar. Intente de nuevo.')
      setVerifying(false)
      return
    }

    const { error: verifyError } = await supabase.auth.mfa.verify({
      factorId,
      challengeId: challenge.id,
      code: verifyCode,
    })

    if (verifyError) {
      setError('Código incorrecto. Intente de nuevo.')
      setVerifying(false)
      return
    }

    setSuccess('La verificación en dos pasos quedó activada.')
    setQrCode(null)
    setSecret(null)
    factorIdRef.current = null
    setVerifyCode('')
    setEnrolling(false)
    setVerifying(false)
    await loadFactors()
  }

  async function disableMFA() {
    if (!totpFactor) return

    setUnenrolling(true)
    setError(null)
    setSuccess(null)

    const { error } = await supabase.auth.mfa.unenroll({
      factorId: totpFactor.id,
    })

    if (error) {
      setError('Error al desactivar. Intente de nuevo.')
      setUnenrolling(false)
      return
    }

    setSuccess('La verificación en dos pasos quedó desactivada.')
    setTotpFactor(null)
    setUnenrolling(false)
  }

  function cancelEnrollment() {
    setQrCode(null)
    setSecret(null)
    factorIdRef.current = null
    setVerifyCode('')
    setEnrolling(false)
    setError(null)
    setCopied(false)
  }

  async function copySecret() {
    if (!secret) return
    try {
      await navigator.clipboard.writeText(secret)
    } catch {
      return // sin permiso para copiar: la clave sigue a la vista
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <PantallaAcceso titulo="Seguridad de la cuenta">
      {loading ? (
        <p role="status" className="text-base text-suave">Cargando…</p>
      ) : (
        <PanelSeguridad
          activo={!!totpFactor}
          qr={qrCode}
          clave={secret}
          codigo={verifyCode}
          onCodigo={setVerifyCode}
          error={error}
          aviso={success}
          iniciando={enrolling && !qrCode}
          verificando={verifying}
          desactivando={unenrolling}
          copiada={copied}
          onIniciar={startEnrollment}
          onVerificar={verifyEnrollment}
          onCancelar={cancelEnrollment}
          onCopiar={copySecret}
          onDesactivar={disableMFA}
        />
      )}
    </PantallaAcceso>
  )
}
