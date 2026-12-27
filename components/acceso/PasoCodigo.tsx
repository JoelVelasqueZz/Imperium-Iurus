import type { FormEvent } from 'react'
import Button from '@/components/ui/Button'
import CampoCodigo from './CampoCodigo'
import PantallaAcceso from './PantallaAcceso'

/** Segundo paso del acceso: el código de la aplicación autenticadora. */
export default function PasoCodigo({ codigo, onCodigo, recordar, onRecordar, error, verificando, onSubmit, onVolver }: {
  codigo: string
  onCodigo: (codigo: string) => void
  recordar: boolean
  onRecordar: (recordar: boolean) => void
  error: string | null
  verificando: boolean
  onSubmit: (e: FormEvent) => void
  onVolver: () => void
}) {
  return (
    <PantallaAcceso titulo="Verificación en dos pasos" entrada="Abra su aplicación autenticadora y escriba el código que aparece para Imperium Iuris.">
      <form onSubmit={onSubmit} className="space-y-5">
        <CampoCodigo valor={codigo} onChange={onCodigo} error={error ?? undefined} autoFocus />
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base text-texto">
          <input type="checkbox" checked={recordar} onChange={(e) => onRecordar(e.target.checked)} className="h-5 w-5 shrink-0 accent-gold" />
          Recordar este dispositivo por 30 días
        </label>
        <Button type="submit" className="w-full" disabled={codigo.length !== 6} cargando={verificando && 'Verificando…'}>Verificar</Button>
        <Button variant="tertiary" className="w-full" onClick={onVolver}>Volver al inicio de sesión</Button>
      </form>
    </PantallaAcceso>
  )
}
