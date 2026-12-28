import { Archive, Check, Clock, Eye, EyeOff, MailOpen, Mail, PencilLine, Reply, SearchCheck, Siren, X, type LucideIcon } from 'lucide-react'

type Tono = 'atencion' | 'listo' | 'apagado'

// Los estados se leen por palabra e icono; el color solo acompaña.
const ESTADOS: Record<string, [string, LucideIcon, Tono]> = {
  pendiente:  ['Pendiente', Clock, 'atencion'],
  confirmada: ['Confirmada', Check, 'listo'],
  cancelada:  ['Cancelada', X, 'apagado'],
  atendida:   ['Atendida', Check, 'listo'],
  no_asistio: ['No asistió', X, 'apagado'],
  nuevo:      ['Nueva', Mail, 'atencion'],
  leido:      ['Leída', MailOpen, 'listo'],
  respondido: ['Respondida', Reply, 'listo'],
  archivado:  ['Archivada', Archive, 'apagado'],
  aprobado:   ['Aprobado', Check, 'listo'],
  rechazado:  ['Rechazado', X, 'apagado'],
  pendiente_clasificacion: ['Sin clasificar', Clock, 'atencion'],
  clasificado: ['Por revisar', SearchCheck, 'atencion'],
  confirmado: ['Confirmado', Check, 'listo'],
  corregido:  ['Corregido', PencilLine, 'listo'],
  publicado:  ['Publicado', Eye, 'listo'],
  borrador:   ['Borrador', EyeOff, 'apagado'],
  visible:    ['Visible', Eye, 'listo'],
  oculto:     ['Oculto', EyeOff, 'apagado'],
}

const TONOS: Record<Tono, string> = {
  atencion: 'border-acento text-texto',
  listo:    'border-suave text-texto',
  apagado:  'border-linea text-suave',
}

export const nombreEstado = (estado: string) => ESTADOS[estado]?.[0] ?? estado

export default function Insignia({ estado }: { estado: string }) {
  const [nombre, Icono, tono] = ESTADOS[estado] ?? [estado, Clock, 'apagado' as Tono]
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-sm font-medium ${TONOS[tono]}`}>
      <Icono size={15} aria-hidden="true" /> {nombre}
    </span>
  )
}

const TIPOS: Record<string, string> = {
  personal: 'Personal', empresarial: 'Empresarial', funcionario: 'Funcionario público', otro: 'Otro asunto',
}

export function TipoConsulta({ tipo }: { tipo: string }) {
  if (tipo === 'urgencia') {
    return <span className="inline-flex items-center gap-1.5 text-sm font-bold text-texto"><Siren size={18} className="text-acento" aria-hidden="true" /> Urgencia</span>
  }
  return <span className="text-sm text-suave">{TIPOS[tipo] ?? tipo}</span>
}
