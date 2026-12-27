'use client'

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useSearchParams } from 'next/navigation'
import type { UseFormSetValue } from 'react-hook-form'
import Button from '@/components/ui/Button'
import SectionHeader from '@/components/ui/SectionHeader'
import Campo, { MensajeError } from '@/components/ui/Campo'
import { BotonesUrgencia } from '@/components/shared/ContactoUrgente'
import Enviado from '@/components/shared/Enviado'
import LoginModal from '@/components/shared/LoginModal'
import ContactInfoBlock from '@/components/contacto/ContactInfoBlock'
import { createSupabaseBrowserClient } from '@/lib/supabase-browser'
import { contactTypes } from '@/lib/constants'
import { contactSchema, type ContactFormData } from '@/lib/schemas'
import { useSiteConfig, useUpdateConfig } from '@/components/providers/ConfigProvider'
import EditableSection from '@/components/admin/EditableSection'
import SectionEditModal from '@/components/admin/SectionEditModal'
import { Field as ConfigField, Input as ConfigInput, Textarea as ConfigTextarea } from '@/components/admin/ConfigFormControls'

function TipoConsultaSync({ setValue }: { setValue: UseFormSetValue<ContactFormData> }) {
  const searchParams = useSearchParams()
  useEffect(() => {
    const tipo = searchParams.get('tipo') as ContactFormData['tipoConsulta'] | null
    if (tipo && contactSchema.shape.tipoConsulta.options.includes(tipo)) {
      setValue('tipoConsulta', tipo, { shouldValidate: false })
    }
  }, [searchParams, setValue])
  return null
}

export default function ContactoPage() {
  const supabase = createSupabaseBrowserClient()
  const { contacto_page, contacto } = useSiteConfig()
  const updateConfig = useUpdateConfig()
  const [headerModalOpen, setHeaderModalOpen] = useState(false)

  const [sent, setSent]                   = useState(false)
  const [serverError, setServerError]     = useState<string | null>(null)
  const isLoggedInRef = useRef<boolean | null>(null)
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [pendingData, setPendingData]     = useState<ContactFormData | null>(null)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
    defaultValues: { nombre: '', correo: '', telefono: '', mensaje: '', tipoConsulta: 'personal', confidencial: true },
  })

  const esUrgencia = watch('tipoConsulta') === 'urgencia'

  const submitFormData = useCallback(async (data: ContactFormData) => {
    setServerError(null)
    setSent(false)
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        setServerError('Error al enviar la consulta. Por favor inténtelo nuevamente o contáctenos por teléfono.')
        reset(data)
        return
      }
      setSent(true)
      reset()
    } catch {
      setServerError('Error al enviar la consulta. Por favor inténtelo nuevamente o contáctenos por teléfono.')
      reset(data)
    }
  }, [reset])

  // Verificar sesión al montar + auto-enviar si hay datos pendientes de antes del login OAuth
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      isLoggedInRef.current = !!user
      if (!user) return

      const saved = sessionStorage.getItem('pending_contacto')
      if (!saved) return
      try {
        const data = JSON.parse(saved) as ContactFormData
        sessionStorage.removeItem('pending_contacto')
        submitFormData(data)
      } catch {
        sessionStorage.removeItem('pending_contacto')
      }
    })
  }, [supabase, submitFormData])

  const onSubmit = handleSubmit(async (data) => {
    if (!isLoggedInRef.current) {
      setPendingData(data)
      setShowLoginModal(true)
      return
    }
    await submitFormData(data)
  })

  const mapUrl = useMemo(
    () => `https://www.google.com/maps?q=${encodeURIComponent(contacto.direccion)}&output=embed`,
    [contacto.direccion],
  )

  return (
    <main className="sobre-piedra bajo-cabecera bg-stone pb-12 lg:pb-20">
      <div className="contenedor">
        <EditableSection onEdit={() => setHeaderModalOpen(true)}>
          <SectionHeader as="h1" eyebrow={contacto_page.eyebrow} title={contacto_page.titulo} subtitle={contacto_page.subtitulo} className="mb-6 lg:mb-12" />
        </EditableSection>
        <BotonesUrgencia className="mb-8 lg:hidden" />

        <Suspense fallback={null}>
          <TipoConsultaSync setValue={setValue} />
        </Suspense>

        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-16">
          {sent ? (
            <Enviado titulo="Consulta recibida" otra="Enviar otra consulta" onOtra={() => setSent(false)}>
              <p>Le confirmaremos por correo electrónico en breve.</p>
            </Enviado>
          ) : (
            <form onSubmit={onSubmit} noValidate className="space-y-5">
              <Campo etiqueta="Tipo de consulta" error={errors.tipoConsulta?.message}>
                {(c) => (
                  <select {...c} {...register('tipoConsulta')}>
                    {contactTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                  </select>
                )}
              </Campo>
              {esUrgencia && (
                <div className="border-l-4 border-acento pl-4">
                  <p className="text-base font-semibold text-texto">Si es urgente, llame o escriba ahora. Es más rápido que este formulario.</p>
                  <div className="hidden lg:block"><BotonesUrgencia className="mt-3" /></div>
                </div>
              )}
              <Campo etiqueta="Nombre completo" error={errors.nombre?.message}>
                {(c) => <input {...c} {...register('nombre')} autoComplete="name" />}
              </Campo>
              <div className="grid gap-5 sm:grid-cols-2">
                <Campo etiqueta="Teléfono" error={errors.telefono?.message}>
                  {(c) => <input {...c} {...register('telefono')} type="tel" autoComplete="tel" />}
                </Campo>
                <Campo etiqueta="Correo electrónico" error={errors.correo?.message}>
                  {(c) => <input {...c} {...register('correo')} type="email" autoComplete="email" />}
                </Campo>
              </div>
              <Campo etiqueta="Mensaje" ayuda="Entre 20 y 500 caracteres." error={errors.mensaje?.message}>
                {(c) => <textarea {...c} {...register('mensaje')} rows={6} maxLength={500} />}
              </Campo>

              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base text-texto">
                <input {...register('confidencial')} type="checkbox" className="h-5 w-5 shrink-0 accent-primary" />
                Entiendo que mi consulta es estrictamente confidencial.
              </label>
              {errors.confidencial && <MensajeError>{errors.confidencial.message}</MensajeError>}

              {serverError && <MensajeError className="!text-base">{serverError}</MensajeError>}
              <Button type="submit" className="w-full sm:w-auto sm:px-10" cargando={isSubmitting && 'Enviando…'}>Enviar consulta confidencial</Button>
            </form>
          )}

          <aside className="space-y-8 border-t border-linea pt-8 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <ContactInfoBlock />
            <iframe
              title="Mapa Guayaquil Imperium Iuris"
              src={mapUrl}
              className="h-64 w-full border border-linea grayscale lg:h-80"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              sandbox="allow-scripts allow-popups"
            />
          </aside>
        </div>
      </div>

      <LoginModal
        open={showLoginModal}
        storageKey="pending_contacto"
        formData={pendingData}
        returnPath="/contacto"
        onClose={() => setShowLoginModal(false)}
        onContinue={() => {
          setShowLoginModal(false)
          if (pendingData) submitFormData(pendingData)
        }}
      />

      <SectionEditModal
        clave="contacto_page"
        title="Editar título y subtítulo — Contacto"
        value={contacto_page}
        open={headerModalOpen}
        onClose={() => setHeaderModalOpen(false)}
        onSaved={(v) => updateConfig('contacto_page', v)}
      >
        {(draft, setDraft) => (
          <>
            <ConfigField label="Texto pequeño sobre el título">
              <ConfigInput value={draft.eyebrow} onChange={(e) => setDraft((p) => ({ ...p, eyebrow: e.target.value }))} />
            </ConfigField>
            <ConfigField label="Título">
              <ConfigInput value={draft.titulo} onChange={(e) => setDraft((p) => ({ ...p, titulo: e.target.value }))} />
            </ConfigField>
            <ConfigField label="Subtítulo">
              <ConfigTextarea rows={2} value={draft.subtitulo} onChange={(e) => setDraft((p) => ({ ...p, subtitulo: e.target.value }))} />
            </ConfigField>
          </>
        )}
      </SectionEditModal>
    </main>
  )
}
