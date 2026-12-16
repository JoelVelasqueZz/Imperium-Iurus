'use client'

import Link from 'next/link'
import ListaSeleccionable, { type Columna, type FiltroDef } from '@/components/crm/ListaSeleccionable'
import TareaAcciones, { type TareaAccionable } from '@/components/crm/TareaAcciones'
import Indicador from '@/components/crm/Indicador'
import { formatoFecha, formatoFechaHora, formatoHora } from '@/components/crm/formato'
import { BOTON_BARRA } from '@/components/crm/estilos'
import { useAviso } from '@/components/crm/AvisosProvider'

export type FilaTarea = TareaAccionable & {
  solicitud_id: string | null
  codigo: string | null
  responsable: string | null
  vence_at: string | null
  estado_tarea: string | null
  /** Tarea pendiente de un caso cerrado: sin acciones. */
  caso_cerrado?: boolean
  plazo_verificado_at: string | null
  created_at: string
}

const ESTADO: Record<string, string> = { pendiente: 'Pendiente', hecha: 'Hecha', cancelada: 'Cancelada' }

/**
 * Bandeja de tareas (sección 9.3). R-42: con estado «pendiente», los plazos jurídicos verificados van
 * primero (el orden lo da el servidor).
 */
export default function TareasLista({ verTodas }: { verTodas: boolean }) {
  const avisar = useAviso()
  const ahora = Date.now()

  const filtros: FiltroDef[] = [
    ...(verTodas ? [{
      nombre: 'tareas', etiqueta: 'Mostrar', tipo: 'select' as const, porDefecto: 'mias',
      opciones: [{ valor: 'mias', etiqueta: 'Mis tareas' }, { valor: 'todas', etiqueta: 'Todas las de mis casos' }],
    }] : []),
    {
      nombre: 'estado', etiqueta: 'Estado', tipo: 'select', porDefecto: 'pendiente',
      opciones: [{ valor: 'pendiente', etiqueta: 'Pendientes' }, { valor: 'vencida', etiqueta: 'Vencidas' }, { valor: 'hecha', etiqueta: 'Hechas' }, { valor: 'cancelada', etiqueta: 'Canceladas' }, { valor: 'todas', etiqueta: 'Todas' }],
    },
  ]

  const columnas: Columna<FilaTarea>[] = [
    {
      clave: 'vence', titulo: 'Vence', ancho: '120px', noCortar: true,
      render: (t) => {
        const vencida = t.estado_tarea === 'pendiente' && !t.caso_cerrado && !!t.vence_at && Date.parse(t.vence_at) < ahora
        return (
          <span className="block">
            <Indicador texto={t.vence_at ? formatoFecha(t.vence_at) : '—'} forma="cuadrado" relleno={vencida ? 'rojo' : 'ninguno'} resaltado={vencida} />
            {/* La hora va debajo; con el cuadrado de vencida, alineada con la fecha. */}
            {t.vence_at && <span className={`block text-[12px] text-text-muted ${vencida ? 'pl-4' : ''}`}>{formatoHora(t.vence_at)}</span>}
          </span>
        )
      },
      texto: (t) => (t.vence_at ? formatoFechaHora(t.vence_at) : ''),
    },
    { clave: 'descripcion', titulo: 'Tarea', ancho: 'auto', dosLineas: true, render: (t) => t.descripcion, texto: (t) => t.descripcion },
    {
      clave: 'plazo', titulo: 'Tipo', ancho: '120px', dosLineas: true, prioridad: 'baja',
      render: (t) => t.es_plazo_juridico
        ? <Indicador texto={t.plazo_verificado_at ? 'Plazo verificado' : 'Plazo por verificar'} relleno={t.plazo_verificado_at ? 'dorado' : 'contorno'} />
        : <span className="text-text-muted">Seguimiento</span>,
    },
    { clave: 'caso', titulo: 'Caso', ancho: '84px', noCortar: true, render: (t) => t.codigo ?? '—', principal: true },
    { clave: 'responsable', titulo: 'Responsable', ancho: '16%', prioridad: 'baja', render: (t) => t.responsable ?? '—', texto: (t) => t.responsable ?? '' },
    { clave: 'estado', titulo: 'Estado', ancho: '104px', render: (t) => (t.caso_cerrado ? 'Caso cerrado' : (ESTADO[t.estado_tarea ?? ''] ?? '—')) },
  ]

  return (
    <ListaSeleccionable<FilaTarea>
      titulo="Tareas"
      endpoint="/api/admin/crm/actividades"
      parametrosFijos={verTodas ? undefined : { tareas: 'mias' }}
      columnas={columnas}
      idDe={(t) => t.id}
      hrefDe={(t) => (t.solicitud_id ? `/admin/crm/solicitudes/${t.solicitud_id}?tab=cronologia` : null)}
      etiquetaSeleccion={(t) => `${t.codigo ? `${t.codigo}: ` : ''}${t.descripcion}`}
      singular="tarea"
      femenino
      plural="tareas"
      filtros={filtros}
      accionPrincipal={verTodas ? { href: '/admin/crm/tareas/nueva', etiqueta: 'Nueva tarea' } : undefined}
      vacio={<>No hay tareas con estos filtros. Las tareas se crean desde la cronología de cada caso o con «Nueva tarea»; cancelar una cita crea la de reagendar.</>}
      barraPropia={(t, ctx, pista) => (
        <TareaAcciones
          tarea={t}
          onHecho={(m) => { avisar.exito(m); ctx.limpiarSeleccion(); ctx.recargar() }}
          barra={{
            seleccion: t ? `${t.codigo ? `${t.codigo}: ` : ''}${t.descripcion}` : null,
            pista,
            extra: t?.solicitud_id && <Link href={`/admin/crm/solicitudes/${t.solicitud_id}?tab=cronologia`} className={BOTON_BARRA}>Ver caso</Link>,
          }}
        />
      )}
    />
  )
}
