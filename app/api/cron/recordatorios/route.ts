import { type NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { getSiteConfig } from '@/lib/config'
import { asuntoRecordatorio, emailRecordatorioCita } from '@/lib/emails/recordatorio-cita'
import { secretoValido } from '@/lib/secreto'
import { supabase } from '@/lib/supabase'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

type Cita = { id: string; nombre: string; correo: string; fecha: string; hora: string }

/** Fecha de mañana en Ecuador, "AAAA-MM-DD". Ecuador no cambia de hora: sumar 24 h es seguro. */
function mananaEcuador(): string {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Guayaquil', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date(Date.now() + 24 * 60 * 60_000))
  const p = Object.fromEntries(partes.map(({ type, value }) => [type, value]))
  return `${p.year}-${p.month}-${p.day}`
}

/** Reserva el envío. Devuelve false si ya se envió o lo está enviando otra ejecución. */
async function reservar({ id, fecha, hora }: Cita): Promise<boolean> {
  const clave = { cita_id: id, fecha, hora }
  const { error } = await supabase.from('citas_recordatorios').insert(clave)
  if (!error) return true
  if (error.code !== '23505') throw new Error(error.message)

  // Ya había un registro: solo se reintenta si el envío anterior falló
  const { data, error: errorReintento } = await supabase
    .from('citas_recordatorios')
    .update({ estado: 'enviando', error: null })
    .match({ ...clave, estado: 'fallido' })
    .select('cita_id')
  if (errorReintento) throw new Error(errorReintento.message)
  return data.length > 0
}

// GET — Recordatorios de las citas confirmadas de mañana (T27).
// Lo llama Vercel una vez al día (vercel.json) con "Authorization: Bearer CRON_SECRET".
export async function GET(request: NextRequest) {
  const token = request.headers.get('authorization')?.replace(/^Bearer /, '') ?? null
  if (!secretoValido(token, process.env.CRON_SECRET)) {
    return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
  }

  const fecha = mananaEcuador()
  const { data, error } = await supabase
    .from('citas').select('id, nombre, correo, fecha, hora').eq('fecha', fecha).eq('estado', 'confirmada').order('hora')
  if (error) {
    console.error('[cron/recordatorios]', error)
    return NextResponse.json({ success: false, error: 'No se pudieron leer las citas.' }, { status: 502 })
  }

  const { contacto } = await getSiteConfig()
  const resend = new Resend(process.env.RESEND_API_KEY)
  const total = { enviados: 0, omitidos: 0, fallidos: 0 }

  // De uno en uno: Resend limita los envíos por segundo
  for (const cita of data as Cita[]) {
    try {
      if (!(await reservar(cita))) {
        total.omitidos++
        continue
      }
      const envio = await resend.emails.send(
        {
          from: `Imperium Iuris <${process.env.RESEND_FROM_EMAIL}>`,
          to: cita.correo,
          subject: asuntoRecordatorio(),
          html: emailRecordatorioCita({ ...cita, contacto }),
        },
        // Segunda protección: Resend descarta un envío repetido con la misma clave
        { idempotencyKey: `recordatorio/${cita.id}/${cita.fecha}/${cita.hora}` },
      )
      const { error: errorEstado } = await supabase
        .from('citas_recordatorios')
        .update(envio.error ? { estado: 'fallido', error: envio.error.message.slice(0, 500) } : { estado: 'enviado' })
        .match({ cita_id: cita.id, fecha: cita.fecha, hora: cita.hora })
      if (errorEstado) console.error('[cron/recordatorios] No se guardó el resultado', cita.id, errorEstado.message)
      if (envio.error) console.error('[cron/recordatorios] Resend', cita.id, envio.error.message)
      total[envio.error ? 'fallidos' : 'enviados']++
    } catch (e) {
      console.error('[cron/recordatorios]', cita.id, e)
      total.fallidos++
    }
  }

  // Con fallos responde 500 para que la ejecución aparezca como fallida en Vercel
  return NextResponse.json({ success: total.fallidos === 0, data: { fecha, ...total } }, { status: total.fallidos ? 500 : 200 })
}
