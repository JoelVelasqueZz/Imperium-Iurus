// Plazo de primer contacto (R-43). FUNCIONES PURAS: no tocan la base ni leen el reloj por su cuenta, para
// poder probarlas sin Supabase («ahora» llega como parámetro).
//   · El plazo corre en tiempo corrido desde la recepción (ver `OBJETIVOS_PRIMER_CONTACTO` en config.ts).
//   · `primera_respuesta_at` = primer contacto real: llamada, mensaje, reunión o cita atendida.
//   · Sin contacto: incumplida si el plazo ya venció; «en curso» si todavía no.
import { OBJETIVOS_PRIMER_CONTACTO } from '@/lib/crm/config'

export type UrgenciaObjetivo = keyof typeof OBJETIVOS_PRIMER_CONTACTO
export type EstadoObjetivo = 'cumplido' | 'incumplido' | 'en_curso'
export type EvaluacionObjetivo = { estado: EstadoObjetivo; vence: Date }

/** Horas corridas entre dos instantes (0 si fin ≤ inicio). */
export const horasEntre = (inicio: Date | number, fin: Date | number) => Math.max(0, +fin - +inicio) / 3_600_000

/** Momento límite del primer contacto para una solicitud recibida en `recepcion`. */
export function venceObjetivo(recepcion: Date | number, urgencia: string): Date | null {
  const minutos: number | undefined = OBJETIVOS_PRIMER_CONTACTO[urgencia as UrgenciaObjetivo]
  return minutos ? new Date(+recepcion + minutos * 60_000) : null
}

/** Descartada sin contacto: no cuenta ni como cumplida ni como incumplida (ni en curso). */
export const sinObjetivo = (s: { estado: string; primera_respuesta_at: string | null }) =>
  s.estado === 'descartada' && !s.primera_respuesta_at

/** Cumplido, incumplido o en curso. Una urgencia desconocida devuelve null y el llamador no la cuenta. */
export function evaluarObjetivo(
  s: { recepcion: Date | number; primeraRespuesta: Date | number | null; urgencia: string },
  ahora: Date | number,
): EvaluacionObjetivo | null {
  const vence = venceObjetivo(s.recepcion, s.urgencia)
  if (!vence) return null
  if (s.primeraRespuesta !== null) {
    return { estado: +s.primeraRespuesta <= +vence ? 'cumplido' : 'incumplido', vence }
  }
  return { estado: +ahora > +vence ? 'incumplido' : 'en_curso', vence }
}

type SolicitudPlazo = { estado: string; urgencia: string; fecha_recepcion: string; primera_respuesta_at: string | null }

/** Cuántas cumplieron el plazo, cuántas no y cuántas siguen dentro de él sin contacto. */
export function contarObjetivos(lista: SolicitudPlazo[], ahora: Date | number) {
  let cumplidas = 0, incumplidas = 0, enCurso = 0
  for (const s of lista) {
    const ev = sinObjetivo(s) ? null : evaluarObjetivo({
      recepcion: Date.parse(s.fecha_recepcion),
      primeraRespuesta: s.primera_respuesta_at ? Date.parse(s.primera_respuesta_at) : null,
      urgencia: s.urgencia,
    }, ahora)
    if (ev?.estado === 'cumplido') cumplidas++
    else if (ev?.estado === 'incumplido') incumplidas++
    else if (ev?.estado === 'en_curso') enCurso++
  }
  return { cumplidas, incumplidas, enCurso }
}

export type Atrasada = { id: string; codigo: string; urgencia: string; horas: number; contactada: boolean }

export type Momentos = {
  recibidas: number
  en_calificacion: number
  contactadas: number
  /** Promedios en horas corridas; null sin casos. */
  espera_calificacion_h: number | null
  calificacion_contacto_h: number | null
  /** Contactadas dentro del plazo, en %; null sin ninguna con resultado. */
  a_tiempo: number | null
  /** Superaron el plazo (ya contactadas o todavía no), de mayor a menor espera. */
  atrasadas: Atrasada[]
}

const promedio = (v: number[]) => (v.length === 0 ? null : v.reduce((a, b) => a + b, 0) / v.length)

/** Los tres momentos de las solicitudes recibidas en un período. `inicios`: primera vez «en calificación». */
export function resumirMomentos(
  lista: (SolicitudPlazo & { id: string; codigo: string })[],
  inicios: ReadonlyMap<string, string>,
  ahora: Date | number,
): Momentos {
  const esperas: number[] = []
  const hastaContacto: number[] = []
  const atrasadas: Atrasada[] = []
  for (const s of lista) {
    const recepcion = Date.parse(s.fecha_recepcion)
    const inicio = inicios.get(s.id)
    const contacto = s.primera_respuesta_at ? Date.parse(s.primera_respuesta_at) : null
    if (inicio) esperas.push(horasEntre(recepcion, Date.parse(inicio)))
    // Si hubo contacto antes de calificar, no entra en este promedio.
    if (inicio && contacto !== null && contacto >= Date.parse(inicio)) hastaContacto.push(horasEntre(Date.parse(inicio), contacto))
    if (sinObjetivo(s)) continue
    const vence = venceObjetivo(recepcion, s.urgencia)
    if (vence && (contacto ?? +ahora) > +vence) {
      atrasadas.push({ id: s.id, codigo: s.codigo, urgencia: s.urgencia, horas: horasEntre(recepcion, contacto ?? ahora), contactada: contacto !== null })
    }
  }
  const { cumplidas, incumplidas } = contarObjetivos(lista, ahora)
  return {
    recibidas: lista.length,
    en_calificacion: lista.filter((s) => inicios.has(s.id)).length,
    contactadas: lista.filter((s) => s.primera_respuesta_at).length,
    espera_calificacion_h: promedio(esperas),
    calificacion_contacto_h: promedio(hastaContacto),
    a_tiempo: cumplidas + incumplidas === 0 ? null : Math.round((cumplidas / (cumplidas + incumplidas)) * 100),
    atrasadas: atrasadas.sort((a, b) => b.horas - a.horas),
  }
}
