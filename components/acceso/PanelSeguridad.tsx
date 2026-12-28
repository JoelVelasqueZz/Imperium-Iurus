'use client'

import { useState, type FormEvent } from 'react'
import { Check, Copy, Shield, ShieldCheck } from 'lucide-react'
import Button from '@/components/ui/Button'
import { MensajeError } from '@/components/ui/Campo'
import Confirmacion from '@/components/admin/ui/Confirmacion'
import CampoCodigo from './CampoCodigo'

export type PropsSeguridad = {
  activo: boolean
  qr: string | null
  clave: string | null
  codigo: string
  onCodigo: (codigo: string) => void
  error: string | null
  aviso: string | null
  iniciando: boolean
  verificando: boolean
  desactivando: boolean
  copiada: boolean
  onIniciar: () => void
  onVerificar: (e: FormEvent) => void
  onCancelar: () => void
  onCopiar: () => void
  onDesactivar: () => void
}

export default function PanelSeguridad(p: PropsSeguridad) {
  const [preguntar, setPreguntar] = useState(false)
  const Icono = p.activo ? ShieldCheck : Shield

  return (
    <div className="space-y-6">
      {p.aviso && (
        <p role="status" className="flex items-start gap-2 border-l-2 border-gold pl-3 text-base font-semibold text-texto">
          <Check size={20} className="mt-0.5 shrink-0 text-gold" aria-hidden="true" /> {p.aviso}
        </p>
      )}

      <div className="flex items-center gap-3 border-y border-linea py-4">
        <Icono size={28} className={`shrink-0 ${p.activo ? 'text-gold' : 'text-suave'}`} aria-hidden="true" />
        <div>
          <h2 className="titulo-fila">Verificación en dos pasos</h2>
          <p className="text-base text-suave">{p.activo ? 'Activa' : 'Inactiva'}</p>
        </div>
      </div>

      {!p.activo && !p.qr && (
        <>
          <p className="text-base leading-relaxed text-suave">
            Además de su contraseña, le pedirá un código de su teléfono. Necesita una aplicación como Google Authenticator, Microsoft Authenticator o Authy.
          </p>
          {p.error && <MensajeError>{p.error}</MensajeError>}
          <Button className="w-full" onClick={p.onIniciar} cargando={p.iniciando && 'Preparando…'}>Activar</Button>
        </>
      )}

      {p.qr && (
        <form onSubmit={p.onVerificar}>
          <ol className="space-y-8">
            <li>
              <h3 className="text-base font-semibold text-texto">1. Escanee este código con la aplicación</h3>
              {/* QR como data URI SVG generado por Supabase: next/image no admite este src. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.qr} alt="Código QR para la verificación en dos pasos" width={192} height={192} className="mt-3 h-52 w-52 rounded-md bg-text-light p-3" />
              <details className="mt-3">
                <summary className="inline-flex min-h-11 items-center text-base text-acento underline underline-offset-4">No puedo escanearlo</summary>
                <div className="contenido-plegable space-y-3">
                  <p className="text-base leading-relaxed text-suave">En la aplicación, elija «Agregar cuenta», luego «Ingresar clave manualmente» y escriba esta clave:</p>
                  <code className="block break-all rounded-md border border-linea bg-panel p-3 font-mono text-base text-texto">{p.clave}</code>
                  <Button variant="secondary" compacto onClick={p.onCopiar}>
                    {p.copiada ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
                    {p.copiada ? 'Clave copiada' : 'Copiar clave'}
                  </Button>
                </div>
              </details>
            </li>
            <li>
              <h3 className="mb-3 text-base font-semibold text-texto">2. Escriba el código que muestra la aplicación</h3>
              <CampoCodigo valor={p.codigo} onChange={p.onCodigo} error={p.error ?? undefined} />
            </li>
          </ol>
          <div className="mt-6 flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={p.onCancelar} disabled={p.verificando}>Cancelar</Button>
            <Button type="submit" className="flex-1" disabled={p.codigo.length !== 6} cargando={p.verificando && 'Verificando…'}>Activar</Button>
          </div>
        </form>
      )}

      {p.activo && (
        <>
          <p className="text-base leading-relaxed text-suave">
            Cuando inicie sesión desde un dispositivo nuevo, le pediremos un código de su aplicación autenticadora.
          </p>
          <Button variant="danger" className="w-full" onClick={() => setPreguntar(true)}>Desactivar</Button>
          {preguntar && (
            <Confirmacion
              titulo="¿Desactivar la verificación en dos pasos?"
              accion="Desactivar"
              trabajando="Desactivando…"
              enCurso={p.desactivando}
              error={p.error}
              onConfirmar={p.onDesactivar}
              onClose={() => setPreguntar(false)}
            >
              <p>Su cuenta quedará protegida solo por la contraseña.</p>
            </Confirmacion>
          )}
        </>
      )}
    </div>
  )
}
