// Qué ficha de un par se propone conservar. Puro (sin base): la persona puede cambiar la elección.

type FichaParaElegir = {
  id: string
  created_at: string
  solicitudes: number
  identificacion_validada: boolean
  datos: (string | null | undefined)[]
}

const llenos = (f: FichaParaElegir) => f.datos.filter((d) => !!d && d.trim() !== '').length

/** La más completa: más datos, identificación validada, más solicitudes y, en empate, la más antigua. */
export function fichaPreferida(a: FichaParaElegir, b: FichaParaElegir): string {
  const diferencia =
    llenos(a) - llenos(b)
    || Number(a.identificacion_validada) - Number(b.identificacion_validada)
    || a.solicitudes - b.solicitudes
    || Date.parse(b.created_at) - Date.parse(a.created_at)
  return diferencia >= 0 ? a.id : b.id
}
