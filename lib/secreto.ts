import { createHash, timingSafeEqual } from 'node:crypto'

/**
 * Compara un secreto recibido con el configurado sin revelar por tiempo cuánto coincide.
 * Si no hay secreto configurado devuelve false: la ruta queda cerrada, no abierta.
 */
export function secretoValido(recibido: string | null, esperado: string | undefined): boolean {
  if (!recibido || !esperado) return false
  const hash = (v: string) => createHash('sha256').update(v).digest()
  return timingSafeEqual(hash(recibido), hash(esperado))
}
