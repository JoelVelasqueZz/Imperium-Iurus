import { claseBoton } from '@/components/ui/Button'

// Clases comunes del CRM. Botones y campos son los mismos del panel y del sitio (Button.tsx y .campo).
export const CLASE_INPUT = 'campo disabled:opacity-100'
export const CLASE_ETIQUETA = 'mb-1.5 block font-inter text-base font-medium text-texto'
/** Botón principal: dorado. Uno solo por pantalla o formulario. */
export const BOTON_PRIMARIO = claseBoton('primary', true)
/** Botón secundario: mismo tamaño y forma que el principal, con borde y sin relleno. */
export const BOTON_SECUNDARIO = claseBoton('secondary', true)
/** Botón de la barra de acciones de un listado. */
export const BOTON_BARRA =
  'inline-flex min-h-11 items-center justify-center rounded-md border border-campo px-4 py-2 font-inter text-base font-medium leading-tight text-texto transition-colors enabled:hover:border-acento enabled:hover:text-acento disabled:cursor-not-allowed disabled:border-linea disabled:text-suave'

// Cabecera de un caso.
export const BOTON_CABECERA = claseBoton('secondary', true)
export const BOTON_CABECERA_PRINCIPAL = `crm-principal ${claseBoton('primary', true)}`
export const BOTON_CABECERA_ICONO =
  'inline-flex h-11 w-11 items-center justify-center rounded-md border border-acento text-acento transition-colors hover:bg-acento/10 disabled:border-linea disabled:text-suave'

/** Título de una sección o tarjeta dentro de una página (<h2>). Trajan queda solo para el título de la página. */
export const TITULO_SECCION = 'font-inter text-lg font-semibold leading-snug text-texto'
export const TITULO_TARJETA = TITULO_SECCION
export const TITULO_TARJETA_EJECUTIVA = TITULO_SECCION

const CAJA = 'min-w-0 rounded-[10px] border border-linea bg-panel'
export const TARJETA = `${CAJA} p-4 sm:p-6`
export const TARJETA_EJECUTIVA = TARJETA
/** Con menos relleno vertical: agendar y reagendar. */
export const TARJETA_COMPACTA = `${CAJA} px-4 py-4 sm:px-5`

export const CAMPO = 'campo min-w-0'
/** Ayuda en gris debajo de un campo. */
export const AYUDA = 'mt-1 font-inter text-sm leading-relaxed text-suave'
/** Error debajo de un campo. */
export const ERROR_CAMPO = 'mt-1 font-inter text-sm font-semibold text-peligro'

/** Botón con borde y sin relleno, a todo lo ancho. */
export const BOTON_CONTORNO = `${claseBoton('secondary', true)} w-full`
