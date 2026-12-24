// Clases comunes de los formularios y botones del CRM (mismos tokens que el resto del panel).
export const CLASE_INPUT =
  'focus-gold w-full border border-border bg-card-bg px-4 py-3 font-montserrat text-sm text-text-light placeholder-text-muted/80 focus:border-gold disabled:opacity-60'
export const CLASE_ETIQUETA =
  'mb-1.5 block font-montserrat text-xs font-medium uppercase tracking-wide text-text-muted'
/** Botón principal: dorado, 40 px de alto, texto en tipo oración. Uno solo por pantalla o formulario. */
export const BOTON_PRIMARIO =
  'focus-gold inline-flex h-10 items-center justify-center gap-2 rounded-md border border-gold bg-gold px-5 font-montserrat text-sm font-semibold text-primary transition-colors hover:bg-gold-bright disabled:opacity-60'
/** Botón secundario: mismo tamaño y forma que el principal, con borde y sin relleno. */
export const BOTON_SECUNDARIO =
  'focus-gold inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border px-5 font-montserrat text-sm font-semibold text-text-muted transition-colors hover:border-gold/50 hover:text-gold disabled:opacity-60'
/** Botón compacto de la barra de acciones de un listado. */
export const BOTON_BARRA =
  'focus-gold inline-flex items-center justify-center rounded-md border border-border px-4 py-1.5 font-montserrat text-xs font-medium text-text-light transition-colors enabled:hover:border-gold enabled:hover:text-gold disabled:opacity-40'

// Cabecera de un caso: botones de 42 px.
const CABECERA = 'focus-gold inline-flex h-[42px] items-center justify-center gap-2 rounded-[10px] border font-montserrat text-sm transition-colors disabled:opacity-60'
export const BOTON_CABECERA = `${CABECERA} border-[color:var(--crm-borde-fuerte)] px-4 font-semibold text-[color:var(--crm-texto-2)] hover:border-[color:var(--crm-dorado)] hover:text-[color:var(--crm-texto)]`
export const BOTON_CABECERA_PRINCIPAL = `crm-principal ${CABECERA} border-[color:var(--crm-dorado)] bg-[var(--crm-dorado)] px-[18px] font-bold text-[color:var(--crm-sobre-dorado)] hover:bg-gold-bright`
export const BOTON_CABECERA_ICONO = `${CABECERA} w-[42px] border-[color:var(--crm-borde-fuerte)] text-[color:var(--crm-texto-2)] hover:border-[color:var(--crm-dorado)] hover:text-[color:var(--crm-texto)]`

// Ficha del personal (mismo estilo que el tablero rediseñado).
/** Tarjeta sin borde, fondo un poco más claro. */
export const TARJETA = 'min-w-0 rounded-[14px] bg-white/[0.04] p-5 sm:p-6'
/** Título de una sección o tarjeta dentro de una página (<h2>). Cinzel queda solo para el título de la página. */
export const TITULO_SECCION = 'font-montserrat text-base font-semibold text-[color:var(--crm-texto)]'
export const TITULO_TARJETA = TITULO_SECCION
/** Campo de 44 px de alto. */
export const CAMPO = 'focus-gold h-11 w-full min-w-0 rounded-md border border-border bg-primary px-3 font-montserrat text-sm text-text-light placeholder-text-muted/80 focus:border-gold disabled:opacity-60'
/** Ayuda en gris debajo de un campo. */
export const AYUDA = 'mt-1 font-montserrat text-xs leading-relaxed text-text-muted'
/** Error debajo de un campo. */
export const ERROR_CAMPO = 'mt-1 font-montserrat text-xs text-red-400'

// Vista ejecutiva del tablero y Reportes.
/** Tarjeta de superficie con borde de 1 px. */
export const TARJETA_EJECUTIVA = 'min-w-0 rounded-[14px] border border-[color:var(--crm-borde)] bg-[var(--crm-superficie)] p-5 sm:p-6'
export const TITULO_TARJETA_EJECUTIVA = TITULO_SECCION

// Agendar y reagendar (deben verse sin desplazar).
/** Tarjeta ejecutiva con menos relleno vertical. */
export const TARJETA_COMPACTA = 'min-w-0 rounded-[14px] border border-[color:var(--crm-borde)] bg-[var(--crm-superficie)] px-5 py-4'
/** Botón con borde dorado y sin relleno, a todo lo ancho. */
export const BOTON_CONTORNO =
  'focus-gold inline-flex min-h-10 w-full items-center justify-center rounded-md border border-[color:var(--crm-dorado)] px-4 py-1.5 text-center font-montserrat text-sm font-semibold text-[color:var(--crm-dorado)] transition-colors enabled:hover:bg-gold/10 disabled:cursor-not-allowed disabled:border-[color:var(--crm-borde-fuerte)] disabled:text-[color:var(--crm-texto-sec)]'
