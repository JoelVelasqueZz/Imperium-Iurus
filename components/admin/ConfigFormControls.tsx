'use client'

import { useState } from 'react'
import { Check, Plus, X } from 'lucide-react'
import Button from '@/components/ui/Button'
import type { SaveState } from '@/components/admin/useSave'

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-inter text-base font-medium text-texto">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-sm text-suave">{hint}</span>}
    </label>
  )
}

export function Input({ className = '', ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`campo ${className}`} />
}

export function Textarea({ className = '', ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`campo resize-y ${className}`} />
}

export function SaveButton({ state, onClick, children = 'Guardar' }: { state: SaveState; onClick: () => void; children?: React.ReactNode }) {
  return (
    <Button compacto onClick={onClick} cargando={state === 'saving' && 'Guardando…'}>
      {state === 'saved' ? <><Check size={18} aria-hidden="true" /> Guardado</> : state === 'error' ? 'Reintentar' : children}
    </Button>
  )
}

export function ListEditor({
  items,
  onChange,
  placeholder,
}: {
  items: string[]
  onChange: (items: string[]) => void
  placeholder?: string
}) {
  const [draft, setDraft] = useState('')

  function add() {
    if (!draft.trim()) return
    onChange([...items, draft.trim()])
    setDraft('')
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }}
          placeholder={placeholder}
          aria-label={placeholder ?? 'Agregar elemento'}
          className="campo min-w-0 flex-1"
        />
        <Button variant="secondary" onClick={add} className="shrink-0"><Plus size={18} aria-hidden="true" /> Agregar</Button>
      </div>
      <ul className="flex flex-wrap gap-2">
        {items.map((item, i) => (
          <li key={`${item}-${i}`} className="flex items-center rounded-md border border-linea bg-panel pl-3 text-base text-texto">
            {item}
            <button
              type="button"
              onClick={() => onChange(items.filter((_, idx) => idx !== i))}
              className="flex h-11 w-11 items-center justify-center text-suave transition-colors hover:text-peligro"
              aria-label={`Quitar ${item}`}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
