'use client'

import { useRef, useState } from 'react'
import { Upload } from 'lucide-react'
import Button from '@/components/ui/Button'
import { MensajeError } from '@/components/ui/Campo'

type Props = {
  label: string
  value: string
  carpeta: string
  onChange: (url: string) => void
}

export default function ImageUploadField({ label, value, carpeta, onChange }: Props) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  async function handleFile(file: File) {
    setError(null)
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('carpeta', carpeta)
      const res = await fetch('/api/admin/configuracion/upload', { method: 'POST', body: formData })
      const json = await res.json()
      if (!res.ok) {
        setError(json.error ?? 'Error al subir la imagen.')
        return
      }
      onChange(json.url)
    } catch {
      setError('Error de conexión al subir la imagen.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div>
      <p className="mb-1.5 font-inter text-base font-medium text-texto">{label}</p>
      <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
        <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-md border border-linea bg-panel sm:h-24 sm:w-36">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full items-center justify-center text-sm text-suave">Sin foto</span>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <Button variant="secondary" compacto className="w-full sm:w-auto" onClick={() => inputRef.current?.click()} cargando={uploading && 'Subiendo…'}>
            <Upload size={18} aria-hidden="true" /> {value ? 'Cambiar foto' : 'Subir foto'}
          </Button>
          <input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="O pegue la dirección de una foto"
            aria-label={`${label}: dirección de la foto`}
            className="campo"
          />
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            aria-label={label}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) handleFile(file)
              e.target.value = ''
            }}
          />
          {error && <MensajeError>{error}</MensajeError>}
        </div>
      </div>
    </div>
  )
}
