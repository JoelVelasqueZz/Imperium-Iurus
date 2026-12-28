import { z } from 'zod'

// ─── Formulario de contacto ───────────────────────────────────────────────────

export const contactSchema = z.object({
  nombre: z.string().min(3, 'Nombre requerido (mínimo 3 caracteres)'),
  correo: z.string().email('Correo electrónico inválido'),
  telefono: z.string().min(10, 'Teléfono requerido (mínimo 10 dígitos)'),
  tipoConsulta: z.enum(['personal', 'empresarial', 'funcionario', 'urgencia', 'otro']),
  mensaje: z.string().min(20, 'Describa brevemente su situación (mínimo 20 caracteres)').max(500),
  confidencial: z.boolean(),
})

export type ContactFormData = z.infer<typeof contactSchema>

// ─── Agenda de citas ──────────────────────────────────────────────────────────

export const appointmentSchema = z.object({
  nombre:       z.string().min(3, 'Nombre requerido'),
  correo:       z.string().email('Correo electrónico inválido'),
  telefono:     z.string().min(10, 'Teléfono requerido (mínimo 10 dígitos)'),
  tipoConsulta: z.enum(['personal', 'empresarial', 'urgencia']),
  fecha:        z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida'),
  hora:         z.string().regex(/^\d{2}:\d{2}$/, 'Hora inválida'),
  mensaje:      z.string().max(500).optional(),
})

export type AppointmentFormData = z.infer<typeof appointmentSchema>

/**
 * PATCH de estado desde el panel admin: solo `pendiente ↔ confirmada`.
 * Cancelar va por DELETE con motivo y origen (crm_cancelar_cita, R-37); una cita cancelada,
 * atendida o no asistida no vuelve a estar activa (R-38).
 */
export const citaEstadoSchema = z.object({
  estado: z.enum(['pendiente', 'confirmada']),
})

export type CitaEstado = z.infer<typeof citaEstadoSchema>['estado']

/** Cancelación desde el panel admin: motivo (≥ 5 caracteres) y quién cancela (R-37). */
export const citaCancelarSchema = z.object({
  motivo: z.string({ required_error: 'Indica el motivo' }).trim().min(5, 'Mínimo 5 caracteres').max(500, 'Máximo 500 caracteres'),
  origen: z.enum(['cliente', 'estudio', 'abogado'], { errorMap: () => ({ message: 'Indica quién cancela' }) }),
})

// ─── Respuestas de API ────────────────────────────────────────────────────────

export type ApiSuccess<T = null> = { success: true; data: T }
export type ApiError = { success: false; error: string; issues?: Record<string, string[]> }
export type ApiResponse<T = null> = ApiSuccess<T> | ApiError

// ─── Evento de Google Calendar (T11) ─────────────────────────────────────────

/**
 * Fecha y hora actual de Ecuador con la forma "2026-11-12T17:48".
 * La usamos para saber si la cita que nos piden ya pasó.
 */
function ahoraEcuador(): string {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Guayaquil',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date())
  const p = Object.fromEntries(partes.map(({ type, value }) => [type, value]))
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
}

/**
 * true si el texto parece llevar datos privados del caso:
 *   - una @ (correo)
 *   - 5 o más números seguidos (teléfono, cédula, número de juicio)
 *   - 7 o más números separados por espacios, guiones, puntos, barras o paréntesis
 *     ("098 522 2635", "1234-2024")
 */
function tieneDatosPrivados(texto: string): boolean {
  return /@|\d{5,}|\d(?:[\s().\/-]*\d){6,}/.test(texto)
}

export const eventoCalendarioSchema = z
  .object({
    // Cada campo lleva dos mensajes: required_error (no viene) e invalid_type_error (viene con otro tipo).
    // titulo: texto obligatorio, corto y sin datos privados del caso
    titulo: z
      .string({ required_error: 'El título es obligatorio', invalid_type_error: 'El título debe ser un texto' })
      // Quita espacios al inicio y al final.
      .trim()
      // Mínimo 3 letras.
      .min(3, 'El título es obligatorio (mínimo 3 caracteres)')
      // Máximo 80 letras.
      .max(80, 'El título no puede superar los 80 caracteres')
      // Regla propia ("título neutro"): ver tieneDatosPrivados.
      .refine((t) => !tieneDatosPrivados(t), 'El título no debe llevar correos, teléfonos ni números de caso'),

    // fecha: texto con forma AAAA-MM-DD y que sea una fecha real
    fecha: z
      .string({ required_error: 'La fecha es obligatoria', invalid_type_error: 'La fecha debe ser un texto con formato AAAA-MM-DD' })
      // La forma: 4 números, guion, 2 números, guion, 2 números.
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener el formato AAAA-MM-DD')
      // Rechaza fechas que no existen, como 2026-02-30: JavaScript la convierte en 2026-03-02
      // y, al no coincidir con el texto original, sabemos que no era real.
      .refine((f) => {
        const d = new Date(`${f}T00:00:00Z`)
        return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === f
      }, 'La fecha no existe'),
    // hora: texto con forma HH:MM entre 00:00 y 23:59
    hora: z
      .string({ required_error: 'La hora es obligatoria', invalid_type_error: 'La hora debe ser un texto con formato HH:MM' })
      // ([01]\d|2[0-3]) = horas 00 a 19, o 20 a 23.  [0-5]\d = minutos 00 a 59.
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'La hora debe tener el formato HH:MM, por ejemplo 09:30'),

    // duracion: número entero de minutos, entre 15 y 480 (8 horas)
    duracion: z
      .number({ required_error: 'La duración es obligatoria', invalid_type_error: 'La duración debe ser un número de minutos' })
      .int('La duración debe ser un número entero de minutos') // Sin decimales (30.5 no vale).
      .min(15, 'La duración mínima es 15 minutos')
      .max(480, 'La duración máxima es 8 horas'),

    // descripcion: opcional; si viene, máximo 500 caracteres y sin datos privados
    descripcion: z
      .string({ invalid_type_error: 'La descripción debe ser un texto' })
      .trim()
      .max(500, 'La descripción no puede superar los 500 caracteres')
      .refine((t) => !tieneDatosPrivados(t), 'La descripción no debe llevar correos, teléfonos ni números de caso')
      .optional(),

    // enlace: opcional; si viene, debe ser una dirección web segura
    // Con startsWith exigimos que la URL empiece con https://
    enlace: z
      .string({ invalid_type_error: 'El enlace debe ser un texto' })
      .url('El enlace no es válido')
      .startsWith('https://', 'El enlace debe empezar con https://')
      .optional(),
  }, {
    required_error: 'Faltan los datos del evento',
    invalid_type_error: 'Los datos del evento no son válidos',
  })
  // ── Regla que mira dos campos a la vez: fecha + hora no pueden haber pasado ──
  // Juntamos "2026-11-20" + "T" + "10:00" = "2026-11-20T10:00" y lo comparamos
  // con ahoraEcuador(). Como los dos textos tienen exactamente la misma forma,
  // compararlos como texto da el mismo resultado que compararlos como fechas.
  // Zod solo revisa esta regla cuando todos los campos de arriba están bien.
  .refine((d) => `${d.fecha}T${d.hora}` > ahoraEcuador(), {
    message: 'La fecha y hora ya pasaron',
    path: ['fecha'], // El error se muestra como si fuera del campo "fecha".
  })

// TypeScript lo saca automáticamente de las reglas de arriba:
// { titulo: string; fecha: string; hora: string; duracion: number;
//   descripcion?: string; enlace?: string }
// Lo usa la T09 para saber qué datos tiene en la mano después de validar.
export type EventoCalendario = z.infer<typeof eventoCalendarioSchema>
