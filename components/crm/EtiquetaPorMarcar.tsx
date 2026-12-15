/** Una cita pendiente o confirmada cuya hora ya pasó: falta marcar si se atendió. Texto, no solo color. */
export const porMarcarResultado = (c: { estado: string; ya_paso: boolean }) =>
  c.ya_paso && (c.estado === 'pendiente' || c.estado === 'confirmada')

export default function EtiquetaPorMarcar({ cita, className = '' }: { cita: { estado: string; ya_paso: boolean }; className?: string }) {
  if (!porMarcarResultado(cita)) return null
  return <span className={`font-montserrat text-[11px] font-medium text-gold ${className}`}>Por marcar resultado</span>
}
