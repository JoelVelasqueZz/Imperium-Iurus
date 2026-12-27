import { useCallback, useSyncExternalStore } from 'react'

/** En el servidor y durante la primera carga devuelve false (vista de teléfono). */
export function useMediaQuery(consulta: string): boolean {
  const suscribir = useCallback((avisar: () => void) => {
    const mq = window.matchMedia(consulta)
    mq.addEventListener('change', avisar)
    return () => mq.removeEventListener('change', avisar)
  }, [consulta])
  return useSyncExternalStore(suscribir, () => window.matchMedia(consulta).matches, () => false)
}
