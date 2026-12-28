'use client'

import { useState, type InputHTMLAttributes } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import Campo from '@/components/ui/Campo'

export default function CampoContrasena({
  etiqueta, ayuda, error, ...input
}: { etiqueta: string; ayuda?: string; error?: string } & Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'className' | 'id'>) {
  const [visible, setVisible] = useState(false)
  return (
    <Campo etiqueta={etiqueta} ayuda={ayuda} error={error}>
      {({ className, ...control }) => (
        <div className="relative">
          <input {...input} {...control} type={visible ? 'text' : 'password'} className={`${className} !pr-14`} />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            className="absolute inset-y-0 right-0.5 my-auto flex h-11 w-11 items-center justify-center rounded-md text-suave hover:text-texto"
          >
            {visible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
          </button>
        </div>
      )}
    </Campo>
  )
}
