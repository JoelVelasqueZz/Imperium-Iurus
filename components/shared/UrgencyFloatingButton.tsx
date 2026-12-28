'use client'

import { useEffect, useRef, useState } from 'react'
import { Clock, FileText, Phone, X } from 'lucide-react'
import { useSiteConfig } from '@/components/providers/ConfigProvider'
import { BotonesUrgencia, useContactoUrgente } from '@/components/shared/ContactoUrgente'
import Button, { claseBoton } from '@/components/ui/Button'

/** Tableta y escritorio. En el teléfono está BarraUrgencia. */
export default function UrgencyFloatingButton() {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const { horario_atencion } = useSiteConfig()
  const { enHorario, mensajeFuera } = useContactoUrgente()

  useEffect(() => {
    if (!open) return
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false)
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [open])

  return (
    <div ref={containerRef} className="fixed bottom-5 right-5 z-40 hidden flex-col items-end gap-3 md:flex">
      {open && (
        <div id="contacto-urgente" className="w-80 animate-subir rounded-[10px] border border-linea bg-panel p-5">
          <p className="flex items-start gap-2.5 text-base leading-snug text-texto">
            <Clock size={20} className="mt-0.5 shrink-0 text-gold" aria-hidden="true" />
            {enHorario
              ? `Disponibles ahora, de ${horario_atencion.hora_inicio.slice(0, 5)} a ${horario_atencion.hora_fin.slice(0, 5)}`
              : mensajeFuera}
          </p>
          <BotonesUrgencia compacto className="mt-4 [&>a]:!flex-1 [&>a]:!px-3" />
          <Button href="/contacto?tipo=urgencia" variant="tertiary" compacto className="mt-2">
            <FileText size={18} aria-hidden="true" /> Formulario rápido
          </Button>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="contacto-urgente"
        className={`${claseBoton('primary')} ${open ? '' : 'pulso'} shadow-lg shadow-primary/40`}
      >
        {open ? <X size={20} aria-hidden="true" /> : <Phone size={20} aria-hidden="true" />}
        {open ? 'Cerrar' : 'Atención 24/7'}
      </button>
    </div>
  )
}
