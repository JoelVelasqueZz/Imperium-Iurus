'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createSupabaseBrowserClient } from '@/lib/supabase-browser'
import { Check, Circle, MailCheck } from 'lucide-react'
import Button from '@/components/ui/Button'
import Campo, { MensajeError } from '@/components/ui/Campo'
import CampoContrasena from '@/components/ui/CampoContrasena'
import PantallaAcceso from '@/components/acceso/PantallaAcceso'

function Requisito({ cumple, children }: { cumple: boolean; children: string }) {
  const Icono = cumple ? Check : Circle
  return (
    <li className={`flex items-center gap-2 ${cumple ? 'text-texto' : 'text-suave'}`}>
      <Icono size={16} className={cumple ? 'text-gold' : ''} aria-hidden="true" /> {children}
      {cumple && <span className="sr-only">(listo)</span>}
    </li>
  )
}

export default function RegistroPage() {
  const supabase = createSupabaseBrowserClient()

  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [intentado, setIntentado] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const hasMinLength = password.length >= 8
  const hasUppercase = /[A-Z]/.test(password)
  const hasNumber = /[0-9]/.test(password)
  const hasSpecial = /[^A-Za-z0-9]/.test(password)
  const passwordsMatch = password === confirmPassword && confirmPassword.length > 0
  const claveValida = hasMinLength && hasUppercase && hasNumber && hasSpecial
  const correoValido = /^\S+@\S+\.\S+$/.test(email)
  const isValid = claveValida && correoValido && passwordsMatch && nombre.trim().length > 0

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setIntentado(true)
    if (!isValid) return

    setLoading(true)
    setError(null)

    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: nombre.trim() },
      },
    })

    if (signUpError) {
      if (signUpError.message.includes('already registered') || signUpError.message.includes('User already registered')) {
        setError('Este correo electrónico ya está registrado. Inicie sesión.')
      } else {
        setError('Error al crear la cuenta. Intente de nuevo.')
      }
      setLoading(false)
      return
    }

    if (data.user?.identities?.length === 0) {
      setError('Este correo ya está asociado a otra cuenta. Pruebe iniciar sesión con Google.')
      setLoading(false)
      return
    }

    setSuccess(true)
    setLoading(false)
  }

  if (success) {
    return (
      <PantallaAcceso titulo="Revise su correo">
        <p className="flex items-start gap-3 text-base leading-relaxed text-suave">
          <MailCheck size={24} className="mt-0.5 shrink-0 text-gold" aria-hidden="true" />
          <span className="min-w-0 [overflow-wrap:anywhere]">
            Enviamos un mensaje a <strong className="font-semibold text-texto">{email}</strong>. Abra el enlace que contiene para activar su cuenta.
          </span>
        </p>
        <Button href="/login" className="mt-6 w-full">Ir al inicio de sesión</Button>
      </PantallaAcceso>
    )
  }

  return (
    <PantallaAcceso titulo="Crear cuenta" entrada="Con su cuenta puede escribir al abogado y ver el estado de sus citas.">
      {/* noValidate: los avisos salen en español junto a cada campo. */}
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <Campo etiqueta="Nombre completo" error={intentado && !nombre.trim() ? 'Escriba su nombre.' : undefined}>
          {(c) => <input {...c} type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} required autoComplete="name" />}
        </Campo>
        <Campo etiqueta="Correo electrónico" error={intentado && !correoValido ? 'Escriba un correo válido.' : undefined}>
          {(c) => <input {...c} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />}
        </Campo>
        <div>
          <CampoContrasena
            etiqueta="Contraseña"
            error={intentado && !claveValida ? 'La contraseña no cumple los requisitos.' : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="new-password"
          />
          <ul className="mt-2 grid gap-x-4 gap-y-1 text-sm min-[430px]:grid-cols-2" aria-label="Requisitos de la contraseña">
            <Requisito cumple={hasMinLength}>Mínimo 8 caracteres</Requisito>
            <Requisito cumple={hasUppercase}>Al menos 1 mayúscula</Requisito>
            <Requisito cumple={hasNumber}>Al menos 1 número</Requisito>
            <Requisito cumple={hasSpecial}>Al menos 1 carácter especial</Requisito>
          </ul>
        </div>
        <CampoContrasena
          etiqueta="Confirmar contraseña"
          error={(intentado || confirmPassword.length > 0) && !passwordsMatch ? 'Las contraseñas no coinciden.' : undefined}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          autoComplete="new-password"
        />
        {error && <MensajeError>{error}</MensajeError>}
        <Button type="submit" className="w-full" cargando={loading && 'Creando cuenta…'}>Crear cuenta</Button>
      </form>

      <p className="mt-6 text-base text-suave">
        ¿Ya tiene cuenta?{' '}
        <Link href="/login" className="inline-flex min-h-11 items-center text-acento underline underline-offset-4">Inicie sesión</Link>
      </p>
    </PantallaAcceso>
  )
}
