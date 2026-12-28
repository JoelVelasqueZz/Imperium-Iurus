// Bandeja de IA: tipos, etiquetas y reglas compartidas por la página y las rutas (T06, T12-T14).
// Sin dependencias del servidor: se puede importar desde componentes de cliente.
import { z } from 'zod'

export const ESTADOS_MENSAJE = ['pendiente_clasificacion', 'clasificado', 'confirmado', 'corregido', 'rechazado'] as const
export const URGENCIAS = ['alta', 'media', 'baja'] as const
export const TIPOS_ACTUACION = ['asesoria', 'negociacion', 'mediacion', 'gestion_administrativa', 'notarial', 'litigio'] as const

export type EstadoMensaje = (typeof ESTADOS_MENSAJE)[number]
export type Urgencia = (typeof URGENCIAS)[number]
export type TipoActuacion = (typeof TIPOS_ACTUACION)[number]

export const ESTADO_LABEL: Record<EstadoMensaje, string> = {
  pendiente_clasificacion: 'Sin clasificar',
  clasificado: 'Por revisar',
  confirmado: 'Confirmado',
  corregido: 'Corregido',
  rechazado: 'Rechazado',
}

export const URGENCIA_LABEL: Record<Urgencia, string> = { alta: 'Alta', media: 'Media', baja: 'Baja' }

export const ACTUACION_LABEL: Record<TipoActuacion, string> = {
  asesoria: 'Asesoría',
  negociacion: 'Negociación',
  mediacion: 'Mediación',
  gestion_administrativa: 'Gestión administrativa',
  notarial: 'Notarial',
  litigio: 'Litigio',
}

/** Datos de una audiencia extraídos por la IA. Todos pueden faltar. */
export type DatosAudiencia = {
  fecha?: string | null
  hora?: string | null
  numero_proceso?: string | null
  unidad_judicial?: string | null
  modalidad?: string | null
  enlace?: string | null
}

export type MensajeProcesado = {
  id: string
  canal: string
  remitente_nombre: string | null
  remitente_correo: string
  asunto: string
  cuerpo: string
  recibido_at: string
  estado: EstadoMensaje
  ia_area_id: string | null
  ia_urgencia: Urgencia | null
  ia_tipo_actuacion: TipoActuacion | null
  ia_es_audiencia: boolean | null
  ia_confianza: number | null
  ia_audiencia: DatosAudiencia | null
  humana_area_id: string | null
  humana_urgencia: Urgencia | null
  humana_tipo_actuacion: TipoActuacion | null
  humana_es_audiencia: boolean | null
  revisado_at: string | null
  evento_google_id: string | null
  evento_url: string | null
}

/** Columnas que usa la bandeja. */
export const COLUMNAS_MENSAJE =
  'id, canal, remitente_nombre, remitente_correo, asunto, cuerpo, recibido_at, estado, ' +
  'ia_area_id, ia_urgencia, ia_tipo_actuacion, ia_es_audiencia, ia_confianza, ia_audiencia, ' +
  'humana_area_id, humana_urgencia, humana_tipo_actuacion, humana_es_audiencia, revisado_at, ' +
  'evento_google_id, evento_url'

export const revisionSchema = z.discriminatedUnion('accion', [
  z.object({ accion: z.literal('confirmar') }),
  z.object({ accion: z.literal('rechazar') }),
  z.object({
    accion: z.literal('corregir'),
    area_id: z.string().uuid('Seleccione un área'),
    urgencia: z.enum(URGENCIAS),
    tipo_actuacion: z.enum(TIPOS_ACTUACION),
    es_audiencia: z.boolean(),
  }),
])
export type Revision = z.infer<typeof revisionSchema>

const LARGO_MAXIMO_CUERPO = 50_000

/** Quita el carácter nulo, que PostgreSQL no admite en textos. */
const limpiar = (texto: string) => texto.replace(/\u0000/g, '').trim()

/** Separa «María Pérez <maria@correo.com>» en nombre y correo. */
export function separarRemitente(texto: string): { nombre: string | null; correo: string } {
  const partes = texto.match(/^(.*)<([^<>]+)>\s*$/)
  if (!partes) return { nombre: null, correo: texto.trim().toLowerCase() }
  return {
    nombre: partes[1].trim().replace(/^"|"$/g, '').trim() || null,
    correo: partes[2].trim().toLowerCase(),
  }
}

/** Lo que envía n8n por cada correo (T06). */
export const mensajeEntranteSchema = z.object({
  message_id: z.string().max(998).nullish().transform((v) => (v ? limpiar(v) : '')),
  remitente: z.string().min(1).max(500).transform((v) => separarRemitente(limpiar(v)))
    .refine((r) => z.string().email().safeParse(r.correo).success, 'El remitente no tiene un correo válido'),
  asunto: z.string().nullish().transform((v) => limpiar(v ?? '').slice(0, 500)),
  fecha: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'La fecha no es válida')
    .transform((v) => new Date(v).toISOString()),
  // Un correo muy largo se recorta en vez de rechazarse: es preferible a perderlo
  cuerpo: z.string().nullish().transform((v) => limpiar(v ?? '').slice(0, LARGO_MAXIMO_CUERPO)),
})
