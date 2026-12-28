'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { CircleCheck } from 'lucide-react'
import Button from '@/components/ui/Button'
import ChatInviteBanner from './ChatInviteBanner'

/** Reemplaza al formulario cuando el envío salió bien, y lleva la vista y el foco hasta aquí. */
export default function Enviado({ titulo, otra, onOtra, children }: { titulo: string; otra: string; onOtra: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
    ref.current?.scrollIntoView({ block: 'start' })
  }, [])
  return (
    <div ref={ref} tabIndex={-1} className="scroll-mt-24 border-l-4 border-acento pl-5 focus:outline-none lg:pl-7">
      <h2 className="flex items-center gap-2.5 text-xl font-semibold text-texto lg:text-2xl"><CircleCheck size={26} className="shrink-0" aria-hidden="true" /> {titulo}</h2>
      <div className="mt-3 space-y-2 text-base leading-relaxed text-suave">{children}</div>
      <Button variant="tertiary" onClick={onOtra} className="mt-2">{otra}</Button>
      <ChatInviteBanner />
    </div>
  )
}
