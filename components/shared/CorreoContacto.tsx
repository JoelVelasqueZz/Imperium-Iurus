'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { useSiteConfig } from '@/components/providers/ConfigProvider'

/**
 * Correo de contacto dentro de un texto. Sale de contacto.correo (Configuración).
 * Si está vacío, la frase lleva al formulario para no dejar a nadie sin vía de contacto.
 */
export default function CorreoContacto({ con, sin }: { con?: ReactNode; sin?: ReactNode }) {
  const { contacto } = useSiteConfig()
  const enlace = 'text-acento underline underline-offset-4'
  return contacto.correo ? (
    <>{con}<a href={`mailto:${contacto.correo}`} className={`${enlace} [overflow-wrap:anywhere]`}>{contacto.correo}</a></>
  ) : (
    <>{sin}<Link href="/contacto" className={enlace}>formulario de contacto</Link></>
  )
}
