'use client'

import { useEffect, useRef } from 'react'
import { TITULO_SECCION, BOTON_PRIMARIO, BOTON_SECUNDARIO } from '@/components/crm/estilos'

type Props = {
  titulo: string
  /** Resumen de lo que va a ocurrir (acciones delicadas). */
  resumen?: React.ReactNode
  etiquetaGuardar?: string
  /** Texto del botón principal mientras se guarda. */
  etiquetaGuardando?: string
  delicada?: boolean
  guardando?: boolean
  /** Error general del panel; los de cada campo se muestran junto al campo. */
  error?: string | null
  onGuardar: () => unknown
  onCancelar: () => void
  /** Para paneles de solo lectura: deja solo el botón principal (p. ej. «Cerrar»). Escape sigue cerrándolo. */
  ocultarCancelar?: boolean
  children?: React.ReactNode
}

/**
 * Acción corta que se despliega dentro de la página (sin modales ni window.confirm).
 * Al abrirse recibe el foco; Escape cancela.
 */
export default function PanelAccion({
  titulo, resumen, etiquetaGuardar = 'Guardar', etiquetaGuardando = 'Guardando…', delicada = false, guardando = false,
  error, onGuardar, onCancelar, ocultarCancelar = false, children,
}: Props) {
  const ref = useRef<HTMLFormElement>(null)
  // «Cancelar cita» / «Cancelar tarea» como acción principal: el otro botón no puede decir también «Cancelar».
  const etiquetaCancelar = etiquetaGuardar.startsWith('Cancelar') ? 'Volver' : 'Cancelar'

  useEffect(() => {
    ref.current?.focus()
  }, [])

  return (
    <form
      ref={ref}
      tabIndex={-1}
      aria-label={titulo}
      onSubmit={(e) => { e.preventDefault(); void onGuardar() }}
      onKeyDown={(e) => { if (e.key === 'Escape') onCancelar() }}
      className={`rounded-[10px] border bg-panel px-4 sm:px-5 py-4 outline-none focus-visible:border-acento ${delicada ? 'border-acento' : 'border-linea'}`}
    >
      <p className={TITULO_SECCION}>{titulo}</p>
      {resumen && (
        <div className="mt-2 font-inter text-base leading-relaxed text-suave">{resumen}</div>
      )}
      {children && <div className="mt-4 space-y-3">{children}</div>}
      {error && (
        <p role="alert" className="mt-3 font-inter text-base font-semibold text-peligro">{error}</p>
      )}
      <div className="mt-4 flex flex-wrap justify-end gap-3">
        {!ocultarCancelar && (
          <button
            type="button"
            onClick={onCancelar}
            disabled={guardando}
            className={BOTON_SECUNDARIO}
          >
            {etiquetaCancelar}
          </button>
        )}
        <button
          type="submit"
          disabled={guardando}
          className={BOTON_PRIMARIO}
        >
          {guardando ? etiquetaGuardando : etiquetaGuardar}
        </button>
      </div>
    </form>
  )
}
