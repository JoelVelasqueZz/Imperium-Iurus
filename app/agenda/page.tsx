'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import Button from '@/components/ui/Button'
import SectionHeader from '@/components/ui/SectionHeader'
import Campo, { MensajeError } from '@/components/ui/Campo'
import IconoWhatsApp from '@/components/ui/IconoWhatsApp'
import { BotonesUrgencia, useContactoUrgente } from '@/components/shared/ContactoUrgente'
import Enviado from '@/components/shared/Enviado'
import LoginModal from '@/components/shared/LoginModal'
import { createSupabaseBrowserClient } from '@/lib/supabase-browser'
import { etiquetaDia } from '@/lib/fechas'
import { appointmentSchema, type AppointmentFormData } from '@/lib/schemas'
import { useSiteConfig, useUpdateConfig } from '@/components/providers/ConfigProvider'
import EditableSection from '@/components/admin/EditableSection'
import SectionEditModal from '@/components/admin/SectionEditModal'
import { Field as ConfigField, Input as ConfigInput, Textarea as ConfigTextarea, ListEditor } from '@/components/admin/ConfigFormControls'

const TIPOS = [
  { value: 'personal',    label: 'Consulta personal' },
  { value: 'empresarial', label: 'Consulta empresarial' },
  { value: 'urgencia',    label: 'Urgencia penal' },
] as const

// Los mensajes de zod para un campo sin elegir salen en inglés; aquí van en palabras.
const ELEGIR = { tipoConsulta: 'Elija el tipo de consulta.', fecha: 'Elija una fecha.', hora: 'Elija una hora.' }

const VACIO = { nombre: '', correo: '', telefono: '', fecha: '', hora: '', mensaje: '' }

export default function AgendaPage() {
  const supabase = createSupabaseBrowserClient()
  const { horario_citas, festivos, agenda_page } = useSiteConfig()
  const updateConfig = useUpdateConfig()

  const [headerModalOpen, setHeaderModalOpen]   = useState(false)
  const [sidebarModalOpen, setSidebarModalOpen] = useState(false)
  const [todayStr]                      = useState(() => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' }))
  const [slots, setSlots]               = useState<string[]>([])
  const [loadingSlots, setLoading]      = useState(false)
  const [slotsMsg, setSlotsMsg]         = useState<string | null>(null)
  const [cita, setCita]                 = useState<{ fecha: string; hora: string } | null>(null)
  const [serverError, setServerError]   = useState<string | null>(null)
  const isLoggedInRef = useRef<boolean | null>(null)
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [pendingData, setPendingData]   = useState<AppointmentFormData | null>(null)

  const {
    register, handleSubmit, watch, reset, getValues, setValue,
    formState: { errors, isSubmitting },
  } = useForm<AppointmentFormData>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: VACIO,
  })

  const fechaValue = watch('fecha')
  const esUrgencia = watch('tipoConsulta') === 'urgencia'
  const { waUrl } = useContactoUrgente()

  useEffect(() => {
    if (!fechaValue) return
    setSlotsMsg(null)
    setSlots([])

    if (festivos.fechas.includes(fechaValue)) {
      setSlotsMsg('Esta fecha es festivo o día de excepción. Por favor seleccione otro día.')
      return
    }
    const day = new Date(fechaValue + 'T12:00:00').getDay()
    if (!horario_citas.dias.includes(day)) {
      setSlotsMsg('No hay atención ese día. Seleccione un día hábil según el horario configurado.')
      return
    }

    const controller = new AbortController()
    setLoading(true)
    fetch(`/api/appointments?fecha=${fechaValue}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) { setSlotsMsg(json.error ?? 'Error al cargar horarios. Intente nuevamente.'); return }
        setSlots(json.data.slots)
        // La hora elegida para otro día no sirve si aquí no está libre.
        if (!json.data.slots.includes(getValues('hora'))) setValue('hora', '')
        if (json.data.slots.length === 0) setSlotsMsg('No hay horarios disponibles para este día.')
      })
      .catch((err) => { if (err.name !== 'AbortError') setSlotsMsg('Error al cargar horarios. Intente nuevamente.') })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })

    // Si el usuario cambia de fecha antes de que responda el fetch anterior,
    // esto cancela esa petición para que su respuesta no pise la fecha actual.
    return () => controller.abort()
  }, [fechaValue, festivos.fechas, horario_citas.dias, getValues, setValue])

  const submitFormData = useCallback(async (data: AppointmentFormData) => {
    setServerError(null)
    setCita(null)
    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) {
        setServerError(json.error ?? 'Error al agendar. Intente nuevamente.')
        reset(data)
        return
      }
      setCita({ fecha: data.fecha, hora: data.hora })
      reset()
      setSlots([])
      setSlotsMsg(null)
    } catch {
      setServerError('Error de conexión. Por favor inténtelo nuevamente.')
      reset(data)
    }
  }, [reset])

  // Verificar sesión al montar + auto-enviar si hay datos pendientes de antes del login OAuth
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      isLoggedInRef.current = !!user
      if (!user) return

      const saved = sessionStorage.getItem('pending_agenda')
      if (!saved) return
      try {
        const data = JSON.parse(saved) as AppointmentFormData
        sessionStorage.removeItem('pending_agenda')
        submitFormData(data)
      } catch {
        sessionStorage.removeItem('pending_agenda')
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

  return (
    <main className="sobre-piedra bajo-cabecera bg-stone pb-12 lg:pb-20">
      <div className="contenedor">
        <EditableSection onEdit={() => setHeaderModalOpen(true)}>
          <SectionHeader as="h1" eyebrow={agenda_page.eyebrow} title={agenda_page.titulo} subtitle={agenda_page.subtitulo} />
        </EditableSection>

        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-16">
          {cita ? (
            <Enviado titulo="Cita agendada" otra="Agendar otra cita" onOtra={() => setCita(null)}>
              <p className="text-xl font-semibold text-texto">{etiquetaDia(cita.fecha, todayStr)}, {cita.hora}</p>
              <p>Recibirá un correo de confirmación. Nuestro equipo lo contactará para confirmar el horario.</p>
            </Enviado>
          ) : (
            <form onSubmit={onSubmit} noValidate className="space-y-9">
              <fieldset>
                <legend className="titulo-fila mb-3">Qué necesita</legend>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {TIPOS.map((t) => (
                    <label key={t.value} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-campo bg-panel px-4 text-base text-texto has-[:checked]:border-2 has-[:checked]:border-primary has-[:checked]:font-semibold">
                      <input {...register('tipoConsulta')} type="radio" value={t.value} className="h-5 w-5 shrink-0 accent-primary" />
                      {t.label}
                    </label>
                  ))}
                </div>
                {errors.tipoConsulta && <MensajeError>{ELEGIR.tipoConsulta}</MensajeError>}
                {esUrgencia && (
                  <div className="mt-4 border-l-4 border-acento pl-4">
                    <p className="text-base text-texto">{agenda_page.urgencia_texto}</p>
                    <BotonesUrgencia className="mt-3" />
                  </div>
                )}
              </fieldset>

              <fieldset>
                <legend className="titulo-fila mb-3">Cuándo</legend>
                <Campo etiqueta="Fecha" error={errors.fecha && ELEGIR.fecha} className="sm:max-w-64">
                  {(c) => <input {...c} {...register('fecha')} type="date" min={todayStr} />}
                </Campo>
                <fieldset className="mt-5" aria-describedby="hora-aviso">
                  <legend className="mb-1.5 text-base font-medium text-texto">Hora</legend>
                  <div id="hora-aviso" aria-live="polite" className="text-base text-suave">
                    {loadingSlots
                      ? <p className="flex min-h-11 items-center gap-2"><Loader2 size={18} className="animate-spin" aria-hidden="true" /> Cargando horarios…</p>
                      : !fechaValue ? <p>Primero elija una fecha.</p>
                      : slotsMsg && <p className="font-semibold text-texto">{slotsMsg}</p>}
                  </div>
                  {slots.length > 0 && !loadingSlots && (
                    <div className="grid grid-cols-2 gap-2 min-[360px]:grid-cols-3 sm:grid-cols-5">
                      {slots.map((s) => (
                        <label key={s} className="relative cursor-pointer">
                          <input {...register('hora')} type="radio" value={s} className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0" />
                          <span className="flex min-h-11 items-center justify-center rounded-md border border-campo bg-panel text-base tabular-nums text-texto peer-checked:border-primary peer-checked:bg-primary peer-checked:font-semibold peer-checked:text-text-light peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary">{s}</span>
                        </label>
                      ))}
                    </div>
                  )}
                  {errors.hora && fechaValue && !slotsMsg && <MensajeError>{ELEGIR.hora}</MensajeError>}
                </fieldset>
              </fieldset>

              <fieldset className="[&>div+div]:mt-5">
                <legend className="titulo-fila mb-3">Sus datos</legend>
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
                <Campo etiqueta="Notas adicionales" opcional ayuda="Describa brevemente el asunto si lo desea." error={errors.mensaje?.message}>
                  {(c) => <textarea {...c} {...register('mensaje')} rows={4} maxLength={500} />}
                </Campo>
              </fieldset>

              <div>
                {serverError && <MensajeError className="!mt-0 mb-4 !text-base">{serverError}</MensajeError>}
                <Button type="submit" className="w-full sm:w-auto sm:px-10" cargando={isSubmitting && 'Agendando…'}>Confirmar cita</Button>
              </div>
            </form>
          )}

          <EditableSection onEdit={() => setSidebarModalOpen(true)} bottomButton>
            <aside className="space-y-8 border-t border-linea pt-8 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <div>
                <h2 className="titulo-fila">{agenda_page.horario_titulo}</h2>
                <p className="mt-2 text-base font-medium text-texto">{agenda_page.horario_texto1}</p>
                <p className="text-base text-suave">{agenda_page.horario_texto2}</p>
                <p className="mt-4 text-base text-suave">{agenda_page.urgencia_texto}</p>
                <Button href={waUrl} target="_blank" rel="noopener noreferrer" variant="secondary" className="mt-4 w-full">
                  <IconoWhatsApp /> WhatsApp urgencias
                </Button>
              </div>
              <div>
                <h2 className="titulo-fila">{agenda_page.pasos_titulo}</h2>
                <ol className="mt-2 list-decimal space-y-2 pl-5 text-base text-suave marker:font-semibold marker:text-texto">
                  {agenda_page.pasos.map((step, i) => <li key={i} className="pl-1">{step}</li>)}
                </ol>
              </div>
            </aside>
          </EditableSection>
        </div>
      </div>

      <SectionEditModal
        clave="agenda_page"
        title="Editar título y subtítulo — Agenda"
        value={agenda_page}
        open={headerModalOpen}
        onClose={() => setHeaderModalOpen(false)}
        onSaved={(v) => updateConfig('agenda_page', v)}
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

      <SectionEditModal
        clave="agenda_page"
        title="Editar textos de ayuda lateral — Agenda"
        value={agenda_page}
        open={sidebarModalOpen}
        onClose={() => setSidebarModalOpen(false)}
        onSaved={(v) => updateConfig('agenda_page', v)}
      >
        {(draft, setDraft) => (
          <>
            <ConfigField label="Título — Horario de atención">
              <ConfigInput value={draft.horario_titulo} onChange={(e) => setDraft((p) => ({ ...p, horario_titulo: e.target.value }))} />
            </ConfigField>
            <ConfigField label="Horario — línea 1">
              <ConfigInput value={draft.horario_texto1} onChange={(e) => setDraft((p) => ({ ...p, horario_texto1: e.target.value }))} />
            </ConfigField>
            <ConfigField label="Horario — línea 2">
              <ConfigInput value={draft.horario_texto2} onChange={(e) => setDraft((p) => ({ ...p, horario_texto2: e.target.value }))} />
            </ConfigField>
            <ConfigField label="Texto de urgencias">
              <ConfigTextarea rows={2} value={draft.urgencia_texto} onChange={(e) => setDraft((p) => ({ ...p, urgencia_texto: e.target.value }))} />
            </ConfigField>
            <ConfigField label="Título — ¿Qué esperar?">
              <ConfigInput value={draft.pasos_titulo} onChange={(e) => setDraft((p) => ({ ...p, pasos_titulo: e.target.value }))} />
            </ConfigField>
            <ConfigField label="Pasos">
              <ListEditor
                items={draft.pasos}
                onChange={(pasos) => setDraft((p) => ({ ...p, pasos }))}
                placeholder="Agregar paso..."
              />
            </ConfigField>
          </>
        )}
      </SectionEditModal>

      <LoginModal
        open={showLoginModal}
        storageKey="pending_agenda"
        formData={pendingData}
        returnPath="/agenda"
        onClose={() => setShowLoginModal(false)}
        onContinue={() => {
          setShowLoginModal(false)
          if (pendingData) submitFormData(pendingData)
        }}
      />
    </main>
  )
}
