// Marcadores de posición mientras un componente trae sus datos. Sin animación con «reducir movimiento».

const FORMA = {
  /** Filas de una lista: mismo alto que una fila de la tabla. */
  filas: { caja: 'divide-y divide-border/60', pieza: 'flex h-[45px] items-center', barra: 'h-3 w-full' },
  /** Bloques sueltos: tarjetas, opciones o el calendario de horas. */
  bloque: { caja: 'space-y-2', pieza: '', barra: 'h-14 w-full' },
} as const

export default function Esqueleto({ etiqueta, variante = 'filas', cuantos = 3 }: {
  /** Solo para lectores de pantalla: «Cargando solicitudes». */
  etiqueta: string
  variante?: keyof typeof FORMA
  cuantos?: number
}) {
  const f = FORMA[variante]
  return (
    <div role="status" aria-busy="true" className={f.caja}>
      <span className="sr-only">{etiqueta}</span>
      {Array.from({ length: cuantos }, (_, i) => (
        <div key={i} aria-hidden="true" className={f.pieza}>
          <div className={`${f.barra} rounded-md bg-white/[0.06] motion-safe:animate-pulse`} />
        </div>
      ))}
    </div>
  )
}
