/** Preferencia de modo claro del panel, guardada en este dispositivo. El sitio público no la usa. */
export const COOKIE_TEMA = 'tema_panel'

export function guardarTema(claro: boolean) {
  document.cookie = `${COOKIE_TEMA}=${claro ? 'claro' : 'oscuro'}; path=/admin; max-age=31536000; samesite=lax`
}
