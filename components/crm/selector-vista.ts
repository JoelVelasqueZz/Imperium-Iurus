// Funciones puras de la búsqueda de SelectorBuscable. Sin React ni imports: se prueban con un script aparte.

/** Minúsculas y sin tildes: NFD y fuera los diacríticos. */
export const normalizar = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/**
 * Dónde aparece `busqueda` dentro de `texto`, sin distinguir mayúsculas ni tildes. Devuelve las posiciones en el
 * texto ORIGINAL (para resaltarlo con sus tildes), o null si no aparece o la búsqueda está vacía.
 */
export function coincidencia(texto: string, busqueda: string): { inicio: number; fin: number } | null {
  const q = normalizar(busqueda.trim())
  if (!q) return null
  let plano = ''
  // Para cada posición del texto normalizado, dónde empieza y termina su carácter en el original.
  const desde: number[] = []
  const hasta: number[] = []
  let i = 0
  for (const c of texto) {
    const n = normalizar(c)
    for (let k = 0; k < n.length; k++) { desde.push(i); hasta.push(i + c.length) }
    // Una tilde suelta (texto ya descompuesto) pertenece a la letra anterior.
    if (!n && hasta.length) hasta[hasta.length - 1] = i + c.length
    plano += n
    i += c.length
  }
  const p = plano.indexOf(q)
  return p < 0 ? null : { inicio: desde[p], fin: hasta[p + q.length - 1] }
}

export const filtrar = <T extends { etiqueta: string }>(opciones: T[], busqueda: string): T[] =>
  busqueda.trim() ? opciones.filter((o) => coincidencia(o.etiqueta, busqueda)) : opciones
