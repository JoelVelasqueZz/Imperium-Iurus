import Indicador from '@/components/crm/Indicador'

type Relleno = NonNullable<React.ComponentProps<typeof Indicador>['relleno']>

/** Punto de color por estado de cita (paleta de `Indicador`); el texto del estado siempre acompaña al punto. */
export const RELLENO_ESTADO: Record<string, Relleno> = {
  pendiente: 'contorno',
  confirmada: 'dorado',
  atendida: 'claro',
  no_asistio: 'rojo',
  cancelada: 'atenuado',
}

export const ESTADOS_LEYENDA: { estado: string; etiqueta: string }[] = [
  { estado: 'pendiente', etiqueta: 'Pendiente' },
  { estado: 'confirmada', etiqueta: 'Confirmada' },
  { estado: 'atendida', etiqueta: 'Atendida' },
  { estado: 'no_asistio', etiqueta: 'No asistió' },
  { estado: 'cancelada', etiqueta: 'Cancelada' },
]

export default function EstadoCita({ estado, etiqueta }: { estado: string; etiqueta: string }) {
  return <Indicador texto={etiqueta} relleno={RELLENO_ESTADO[estado] ?? 'atenuado'} atenuado={estado === 'cancelada'} />
}
