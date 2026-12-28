// Conexión con Google Calendar usando OAuth (T08).
// Las claves salen de .env.local; nunca se escriben en el código.
import type { EventoCalendario } from '@/lib/schemas'

const API = 'https://www.googleapis.com/calendar/v3'
const ZONA = 'America/Guayaquil'
const TIEMPO_MAXIMO_MS = 10_000

/** Sin ID configurado se falla: no se usa el calendario principal de la cuenta por defecto. */
function calendarioId(): string {
  const id = process.env.GOOGLE_CALENDAR_ID?.trim()
  if (!id) {
    console.error('[google-calendar] Falta GOOGLE_CALENDAR_ID en .env.local')
    throw new Error('Google Calendar no está configurado')
  }
  return id
}

/** Convierte fecha y hora de Ecuador (UTC-5 todo el año) en un instante. */
export function instanteEcuador(fecha: string, hora: string): Date {
  return new Date(`${fecha}T${hora}:00-05:00`)
}

let tokenGuardado: { valor: string; venceEn: number } | null = null

/** Devuelve un access token válido (dura 1 hora). Lo usan la T09 y la T10. */
export async function obtenerTokenGoogle(signal = AbortSignal.timeout(TIEMPO_MAXIMO_MS)): Promise<string> {
  // Si ya tenemos uno y le queda más de 1 minuto, se reutiliza
  if (tokenGuardado && Date.now() < tokenGuardado.venceEn - 60_000) {
    return tokenGuardado.valor
  }

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID ?? '',
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? '',
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN ?? '',
      grant_type: 'refresh_token',
    }),
    signal,
  })

  if (!res.ok) {
    console.error('[google-calendar] No se pudo obtener el token:', await res.text())
    throw new Error('No se pudo conectar con Google Calendar')
  }

  const data = (await res.json()) as { access_token: string; expires_in: number }
  tokenGuardado = { valor: data.access_token, venceEn: Date.now() + data.expires_in * 1000 }
  return data.access_token
}

type EventoGoogle = { id: string; summary?: string; start: { dateTime?: string; date?: string } }

/** Lista los próximos eventos del calendario de pruebas (criterio de la T08). */
export async function listarProximosEventos(cantidad = 5) {
  const calendarId = encodeURIComponent(calendarioId())
  const token = await obtenerTokenGoogle()
  const params = new URLSearchParams({
    maxResults: String(cantidad),
    singleEvents: 'true',
    orderBy: 'startTime',
    timeMin: new Date().toISOString(),
  })

  const res = await fetch(`${API}/calendars/${calendarId}/events?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!res.ok) {
    console.error('[google-calendar] Error al listar eventos:', await res.text())
    throw new Error('No se pudieron leer los eventos del calendario')
  }

  const data = (await res.json()) as { items?: EventoGoogle[] }
  return (data.items ?? []).map((e) => ({
    id: e.id,
    titulo: e.summary ?? '(sin título)',
    inicio: e.start.dateTime ?? e.start.date,
  }))
}

/**
 * Crea un evento en el calendario (T09). Los datos ya deben venir validados con eventoCalendarioSchema.
 * Con `idEvento` (letras a-v y números) Google no admite dos eventos iguales: si ya existía, se devuelve
 * el que está en el calendario con `yaExistia: true`.
 */
export async function crearEvento(
  evento: EventoCalendario,
  idEvento?: string,
): Promise<{ id: string; url: string | null; yaExistia: boolean }> {
  const calendarId = encodeURIComponent(calendarioId())
  const token = await obtenerTokenGoogle()

  const inicio = instanteEcuador(evento.fecha, evento.hora)
  const fin = new Date(inicio.getTime() + evento.duracion * 60_000)
  // El enlace es opcional y se agrega al final de la descripción
  const descripcion = [evento.descripcion, evento.enlace && `Enlace: ${evento.enlace}`].filter(Boolean).join('\n\n')

  const res = await fetch(`${API}/calendars/${calendarId}/events`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...(idEvento && { id: idEvento }),
      summary: evento.titulo,
      ...(descripcion && { description: descripcion }),
      start: { dateTime: inicio.toISOString(), timeZone: ZONA },
      end: { dateTime: fin.toISOString(), timeZone: ZONA },
    }),
    signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS),
  })

  if (res.status === 409 && idEvento) {
    const previo = await fetch(`${API}/calendars/${calendarId}/events/${idEvento}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS),
    })
    const datos = previo.ok ? ((await previo.json()) as { htmlLink?: string; status?: string }) : null
    // Un evento borrado en Google conserva su id con estado "cancelled": no cuenta como creado
    if (!datos || datos.status === 'cancelled') throw new Error('El evento de este mensaje fue eliminado en Google Calendar')
    return { id: idEvento, url: datos.htmlLink ?? null, yaExistia: true }
  }

  if (!res.ok) {
    console.error('[google-calendar] Error al crear el evento:', await res.text())
    throw new Error('No se pudo crear el evento en Google Calendar')
  }

  const data = (await res.json()) as { id: string; htmlLink?: string }
  return { id: data.id, url: data.htmlLink ?? null, yaExistia: false }
}

/** Intervalo de tiempo en milisegundos. */
export type Intervalo = { inicio: number; fin: number }

/** Devuelve los intervalos ocupados del calendario en un día de Ecuador (T10). `signal` limita la espera total. */
export async function consultarOcupados(
  fecha: string,
  signal = AbortSignal.timeout(TIEMPO_MAXIMO_MS),
): Promise<Intervalo[]> {
  const id = calendarioId()
  const token = await obtenerTokenGoogle(signal)
  const inicioDia = instanteEcuador(fecha, '00:00')
  const finDia = new Date(inicioDia.getTime() + 24 * 60 * 60_000)

  const res = await fetch(`${API}/freeBusy`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      timeMin: inicioDia.toISOString(),
      timeMax: finDia.toISOString(),
      timeZone: ZONA,
      items: [{ id }],
    }),
    signal,
  })

  if (!res.ok) {
    console.error('[google-calendar] Error al consultar disponibilidad:', await res.text())
    throw new Error('No se pudo consultar la disponibilidad en Google Calendar')
  }

  const data = (await res.json()) as {
    calendars?: Record<string, { busy?: { start: string; end: string }[]; errors?: unknown[] }>
  }
  // Google responde 200 aunque no pueda leer el calendario: el error viene dentro de cada uno
  const calendario = data.calendars?.[id]
  if (!calendario?.busy || calendario.errors?.length) {
    console.error('[google-calendar] El calendario no se pudo leer:', calendario?.errors)
    throw new Error('No se pudo consultar la disponibilidad en Google Calendar')
  }
  return calendario.busy.map((b) => ({ inicio: Date.parse(b.start), fin: Date.parse(b.end) }))
}
