import { after, type NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { appointmentSchema, type ApiResponse, type AppointmentFormData } from '@/lib/schemas'
import { supabase } from '@/lib/supabase'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { buildWhatsAppUrl, getSiteConfig, isDateAvailable } from '@/lib/config'
import type { ContactoConfig } from '@/lib/config'
import { leerHorario, ocupadosAgendaPublica, turnoOcupado, turnosLibres } from '@/lib/horas-libres'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { sendPushToAdmin } from '@/lib/push'
import { registrarEntradaSegura } from '@/lib/crm/ingesta'

const resend = new Resend(process.env.RESEND_API_KEY)

const TIPO_LABEL: Record<AppointmentFormData['tipoConsulta'], string> = {
  personal:    'Consulta Personal',
  empresarial: 'Consulta Empresarial',
  urgencia:    'Urgencia Penal',
}

// GET — slots disponibles para una fecha
export async function GET(request: NextRequest): Promise<NextResponse> {
  if (!checkRateLimit(`appointments-get:${getClientIp(request)}`, 30, 60 * 1000)) {
    return NextResponse.json({ success: false, error: 'Demasiadas solicitudes. Intente de nuevo en un momento.' }, { status: 429 })
  }

  const fecha = request.nextUrl.searchParams.get('fecha')

  if (!fecha || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return NextResponse.json({ success: false, error: 'Parámetro fecha requerido (YYYY-MM-DD)' }, { status: 400 })
  }

  try {
    const { horario, festivos } = await leerHorario()
    const slots = isDateAvailable(fecha, horario, festivos)
      ? turnosLibres(fecha, horario, await ocupadosAgendaPublica(fecha, horario))
      : []
    return NextResponse.json({ success: true, data: { fecha, slots } })
  } catch (error) {
    console.error('[appointments] No se pudieron leer los horarios:', error)
    return NextResponse.json({ success: false, error: 'No se pudieron cargar los horarios. Intente nuevamente.' }, { status: 502 })
  }
}

// ─── Emails ───────────────────────────────────────────────────────────────────

function esc(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function fmtFecha(fecha: string, hora: string): string {
  const [y, mo, d] = fecha.split('-')
  const date = new Date(`${fecha}T${hora}:00`)
  const diasSemana = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
  const meses = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre']
  return `${diasSemana[date.getDay()]}, ${d} de ${meses[Number(mo) - 1]} de ${y} a las ${hora}`
}

function emailAbogadoCita(data: AppointmentFormData): string {
  const fechaDisplay = fmtFecha(data.fecha, data.hora)
  return `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#1a1a1a">
    <div style="background:#1a1a2e;padding:24px 32px;border-radius:8px 8px 0 0">
      <h1 style="color:#c9a96e;margin:0;font-size:20px;letter-spacing:1px">IMPERIUM IURIS — Nueva Cita</h1>
    </div>
    <div style="background:#fff;padding:32px;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 8px 8px">
      <table style="width:100%;border-collapse:collapse">
        <tr><td style="padding:10px 0;border-bottom:1px solid #f0f0f0;font-weight:600;width:160px;color:#555">Tipo</td>
            <td style="padding:10px 0;border-bottom:1px solid #f0f0f0">${data.tipoConsulta === 'urgencia' ? `<strong style="color:#dc2626">${TIPO_LABEL[data.tipoConsulta]}</strong>` : TIPO_LABEL[data.tipoConsulta]}</td></tr>
        <tr><td style="padding:10px 0;border-bottom:1px solid #f0f0f0;font-weight:600;color:#555">Nombre</td>
            <td style="padding:10px 0;border-bottom:1px solid #f0f0f0">${esc(data.nombre)}</td></tr>
        <tr><td style="padding:10px 0;border-bottom:1px solid #f0f0f0;font-weight:600;color:#555">Correo</td>
            <td style="padding:10px 0;border-bottom:1px solid #f0f0f0"><a href="mailto:${esc(data.correo)}" style="color:#1a1a2e">${esc(data.correo)}</a></td></tr>
        <tr><td style="padding:10px 0;border-bottom:1px solid #f0f0f0;font-weight:600;color:#555">Teléfono</td>
            <td style="padding:10px 0;border-bottom:1px solid #f0f0f0"><a href="tel:${esc(data.telefono)}" style="color:#1a1a2e">${esc(data.telefono)}</a></td></tr>
        <tr><td style="padding:10px 0;border-bottom:1px solid #f0f0f0;font-weight:600;color:#555">Fecha y hora</td>
            <td style="padding:10px 0;border-bottom:1px solid #f0f0f0"><strong>${fechaDisplay}</strong></td></tr>
        ${data.mensaje ? `<tr><td style="padding:14px 0 0;font-weight:600;color:#555;vertical-align:top">Mensaje</td>
            <td style="padding:14px 0 0;line-height:1.6;white-space:pre-wrap">${esc(data.mensaje)}</td></tr>` : ''}
      </table>
      <div style="margin-top:24px;padding:14px;background:#fafafa;border-left:3px solid #c9a96e;font-size:13px;color:#666">
        Agendado el ${new Date().toLocaleString('es-EC', { timeZone: 'America/Guayaquil', dateStyle: 'full', timeStyle: 'short' })}
      </div>
    </div>
  </div>`
}

function emailClienteCita(data: AppointmentFormData, contacto: ContactoConfig): string {
  const fechaDisplay = fmtFecha(data.fecha, data.hora)
  return `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#1a1a1a">
    <div style="background:#1a1a2e;padding:24px 32px;border-radius:8px 8px 0 0">
      <h1 style="color:#c9a96e;margin:0;font-size:20px;letter-spacing:1px">IMPERIUM IURIS</h1>
      <p style="color:#a0aec0;margin:6px 0 0;font-size:13px">Defensa Penal Estratégica — Guayaquil, Ecuador</p>
    </div>
    <div style="background:#fff;padding:32px;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 8px 8px">
      <p style="font-size:16px;margin:0 0 16px">Estimado/a <strong>${esc(data.nombre)}</strong>,</p>
      <p style="line-height:1.7;color:#444;margin:0 0 20px">
        Su cita de <strong>${TIPO_LABEL[data.tipoConsulta]}</strong> ha sido agendada exitosamente.
      </p>
      <div style="background:#f8f4ee;border-radius:6px;padding:22px;border:1px solid #e8d9c0;margin-bottom:24px">
        <p style="margin:0 0 6px;font-size:12px;font-weight:600;color:#8a6a2e;letter-spacing:.5px;text-transform:uppercase">Detalle de su cita</p>
        <p style="margin:0;font-size:17px;font-weight:600;color:#1a1a2e">${fechaDisplay}</p>
        <p style="margin:6px 0 0;font-size:13px;color:#666">Duración estimada: 30 minutos</p>
      </div>
      <p style="line-height:1.7;color:#444;margin:0 0 16px">
        Nuestro equipo se pondrá en contacto para confirmar la cita. Si necesita reprogramar o tiene alguna consulta urgente, contáctenos por WhatsApp al
        <a href="${esc(buildWhatsAppUrl(contacto.whatsapp, contacto.whatsapp_mensaje))}" style="color:#1a1a2e;font-weight:600">${esc(contacto.whatsapp)}</a>.
      </p>
      ${data.mensaje ? `<div style="background:#f5f5f5;border-radius:4px;padding:14px;margin-bottom:20px;font-size:13px;color:#555;border-left:3px solid #ccc"><strong>Su mensaje:</strong><br>${esc(data.mensaje)}</div>` : ''}
      <p style="margin:24px 0 0;font-size:12px;color:#888;border-top:1px solid #f0f0f0;padding-top:18px">
        Correo automático de confirmación — no responder.<br>
        <strong style="color:#1a1a2e">Imperium Iuris</strong> · Guayaquil, Ecuador
      </p>
    </div>
  </div>`
}

// POST — Crear nueva cita
export async function POST(request: NextRequest): Promise<NextResponse<ApiResponse<{ id: string } | null>>> {
  if (!checkRateLimit(`appointments-post:${getClientIp(request)}`, 5, 10 * 60 * 1000)) {
    return NextResponse.json({ success: false, error: 'Demasiadas solicitudes. Intente de nuevo en unos minutos.' }, { status: 429 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ success: false, error: 'Body inválido' }, { status: 400 })
  }

  const parsed = appointmentSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: 'Datos inválidos', issues: parsed.error.flatten().fieldErrors as Record<string, string[]> },
      { status: 422 },
    )
  }

  const data = parsed.data

  // Obtener usuario si hay sesión activa (para vincular cliente_id) y comprobar la hora
  // pedida — ninguno depende del resultado del otro. Entre que la persona vio la lista y
  // envió el formulario, la hora pudo ocuparse en el sitio, en el CRM o en Google Calendar.
  const serverClient = await createSupabaseServerClient()
  let sessionUserId: string | null
  let fechaDisponible: boolean
  let ocupado: boolean
  try {
    const [sesion, horarioLeido] = await Promise.all([serverClient.auth.getUser(), leerHorario()])
    const { horario, festivos } = horarioLeido
    sessionUserId = sesion.data.user?.id ?? null
    fechaDisponible = isDateAvailable(data.fecha, horario, festivos)
    ocupado = fechaDisponible && turnoOcupado(data.fecha, data.hora, horario, await ocupadosAgendaPublica(data.fecha, horario))
  } catch (error) {
    console.error('[appointments] No se pudo comprobar la disponibilidad:', error)
    return NextResponse.json({ success: false, error: 'No se pudo comprobar el horario. Intente nuevamente.' }, { status: 502 })
  }

  if (!fechaDisponible) {
    return NextResponse.json({ success: false, error: 'Esta fecha no está disponible para agendar citas.' }, { status: 422 })
  }
  if (ocupado) {
    return NextResponse.json({ success: false, error: 'Este horario ya no está disponible. Por favor seleccione otro.' }, { status: 409 })
  }

  // Guardar en Supabase
  const { data: inserted, error: dbError } = await supabase
    .from('citas')
    .insert({
      nombre:        data.nombre,
      correo:        data.correo,
      telefono:      data.telefono,
      tipo_consulta: data.tipoConsulta,
      fecha:         data.fecha,
      hora:          data.hora,
      mensaje:       data.mensaje ?? null,
      estado:        'pendiente',
      cliente_id:    sessionUserId,
    })
    .select('id')
    .single()

  if (dbError || !inserted) {
    // M5: reserva simultánea sin abogado en la misma fecha y hora (índice citas_un_turno_sin_abogado).
    if (dbError?.code === '23505' && `${dbError.message} ${dbError.details ?? ''}`.includes('citas_un_turno_sin_abogado')) {
      return NextResponse.json({ success: false, error: 'Este horario ya no está disponible. Por favor seleccione otro.' }, { status: 409 })
    }
    console.error('[appointments] Supabase error:', dbError)
    return NextResponse.json({ success: false, error: 'Error al guardar la cita.' }, { status: 502 })
  }

  // CRM (E6): después de guardar y sin bloquear la respuesta. Si falla o las tablas del CRM no
  // existen, solo queda una línea en el log (sin datos personales) y la reserva responde igual.
  after(() => registrarEntradaSegura('appointments', () => ({
    canal: 'cita' as const,
    origen: { tabla: 'citas' as const, id: inserted.id as string },
    contacto: { nombres: data.nombre, correo: data.correo, telefono: data.telefono },
    descripcion: data.mensaje?.trim() || `Cita agendada: ${TIPO_LABEL[data.tipoConsulta]} el ${data.fecha} a las ${data.hora}`,
    urgencia: data.tipoConsulta === 'urgencia' ? ('alta' as const) : undefined,
  })))

  await sendPushToAdmin({
    title: `Nueva cita de ${data.nombre}`,
    body: `${TIPO_LABEL[data.tipoConsulta]} — ${data.fecha} ${data.hora}`,
    url: '/admin/agenda',
  })

  // Enviar emails
  // Solo en desarrollo local: DISABLE_APPOINTMENT_EMAILS=true omite los correos
  // de agenda para probar sin llamar a Resend. Con NODE_ENV distinto de
  // 'development' (next build/start, Vercel) esta variable se ignora.
  const correosDesactivados =
    process.env.NODE_ENV === 'development' &&
    process.env.DISABLE_APPOINTMENT_EMAILS === 'true'

  const toEmail = process.env.RESEND_TO_EMAIL
  if (correosDesactivados) {
    console.info('[appointments] Correos de agenda desactivados (DISABLE_APPOINTMENT_EMAILS, solo desarrollo)')
  } else if (toEmail) {
    const { contacto } = await getSiteConfig()
    const [notif, confirm] = await Promise.allSettled([
      resend.emails.send({
        from:    `Imperium Iuris <${process.env.RESEND_FROM_EMAIL}>`,
        to:      toEmail,
        subject: `Nueva cita — ${TIPO_LABEL[data.tipoConsulta]} — ${data.nombre} — ${data.fecha} ${data.hora}`,
        html:    emailAbogadoCita(data),
        replyTo: data.correo,
      }),
      resend.emails.send({
        from:    `Imperium Iuris <${process.env.RESEND_FROM_EMAIL}>`,
        to:      data.correo,
        subject: 'Su cita ha sido agendada — Imperium Iuris',
        html:    emailClienteCita(data, contacto),
      }),
    ])

    const notifErr  = notif.status  === 'rejected' ? notif.reason  : notif.value.error
    const confirmErr = confirm.status === 'rejected' ? confirm.reason : confirm.value.error
    if (notifErr || confirmErr) {
      console.error('[appointments] Resend error:', { notifErr, confirmErr })
    }
  }

  // TODO M2: si urgencia, notificar por WhatsApp Business API

  return NextResponse.json({ success: true, data: { id: inserted.id } }, { status: 201 })
}
