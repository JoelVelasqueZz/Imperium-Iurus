// Etiquetas visibles de los valores que guarda la base. Puro: se usa en el servidor y en el navegador.

export const ETIQUETA_IDENTIFICACION: Record<string, string> = {
  cedula: 'Cédula', pasaporte: 'Pasaporte', ruc: 'RUC', extranjera: 'Identificación extranjera',
}
export const ETIQUETA_MODALIDAD: Record<string, string> = {
  judicial: 'Judicial', administrativa: 'Administrativa', extrajudicial: 'Extrajudicial', notarial: 'Notarial',
}
/** Canal por el que llegó una solicitud o un contacto. Los reportes exportados usan su propia tabla. */
export const ETIQUETA_CANAL_ORIGEN: Record<string, string> = {
  web: 'Formulario web', cita: 'Reserva de cita', chat: 'Chat', correo: 'Correo', whatsapp: 'WhatsApp',
  llamada: 'Llamada', presencial: 'Presencial', referido: 'Referido',
}
export const ETIQUETA_PREFERENCIA: Record<string, string> = { whatsapp: 'WhatsApp', correo: 'Correo', llamada: 'Llamada' }

/** La etiqueta del valor; el propio valor si no está en la tabla; vacío si no hay valor. */
export const etiquetaDe = (tabla: Record<string, string>, valor: string | null | undefined) =>
  valor ? (tabla[valor] ?? valor) : ''
