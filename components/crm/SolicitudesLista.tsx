'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import ListaSeleccionable, { type Columna, type FiltroDef } from '@/components/crm/ListaSeleccionable'
import CambiarEstadoPanel from '@/components/crm/CambiarEstadoPanel'
import { Lock } from 'lucide-react'
import { PastillaEstado, PuntoUrgencia } from '@/components/crm/Pastillas'
import { partesGuayaquil } from '@/lib/crm/fechas'
import { BOTON_BARRA } from '@/components/crm/estilos'
import { useAviso } from '@/components/crm/AvisosProvider'

export type FilaSolicitud = {
  id: string
  codigo: string
  contacto: string | null
  estado: string
  estado_etiqueta: string
  fase: string
  urgencia: string
  area: string | null
  servicio: string | null
  titular: string | null
  requiere_validacion: boolean
  reserva_reforzada: boolean
  canal_origen?: string
  fecha_recepcion: string
}

type Props = {
  estados: { valor: string; etiqueta: string; fase: string }[]
  urgencias: { valor: string; etiqueta: string }[]
  areas: { valor: string; etiqueta: string }[]
  /** Solo Dirección y Coordinación reciben la lista: sin ella no hay filtro «titular». */
  titulares?: { valor: string; etiqueta: string }[]
  /** El externo no busca ni ve datos de contacto. */
  buscaContactos: boolean
  puedeCrear: boolean
  puedeEditar: boolean
  puedeCambiarEstado: boolean
}

const PARAMETROS = { conteos: 'true' }

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

/** «16 dic»; con el año solo si no es el actual. */
function fechaRecibida(iso: string) {
  const f = partesGuayaquil(new Date(iso))
  const texto = `${Number(f.dia)} ${MESES[Number(f.mes) - 1]}`
  return f.anio === partesGuayaquil().anio ? texto : `${texto} ${f.anio}`
}

const VISTAS = [
  { valor: 'por_atender', etiqueta: 'Por atender' },
  { valor: 'en_tramite', etiqueta: 'En trámite' },
  { valor: 'activo', etiqueta: 'Activas' },
  { valor: 'terminado', etiqueta: 'Terminadas' },
]

export default function SolicitudesLista({ estados, urgencias, areas, titulares, buscaContactos, puedeCrear, puedeEditar, puedeCambiarEstado }: Props) {
  const router = useRouter()
  const [panelAbierto, setPanelAbierto] = useState(false)
  const avisar = useAviso()

  const filtros: FiltroDef[] = [
    { nombre: 'fase', etiqueta: 'Vistas rápidas', tipo: 'vistas', opciones: VISTAS, limpia: ['estado'] },
    { nombre: 'urgencia', etiqueta: 'Urgencia', tipo: 'select', opciones: urgencias, textoTodas: 'Urgencia: todas' },
    // El filtro por área solo aparece cuando el catálogo E5 ya tiene datos.
    ...(areas.length > 0 ? [{ nombre: 'area', etiqueta: 'Área', tipo: 'select' as const, opciones: areas, textoTodas: 'Área: todas' }] : []),
    ...(titulares && titulares.length > 0 ? [{ nombre: 'titular', etiqueta: 'Titular', tipo: 'select' as const, opciones: titulares, textoTodas: 'Titular: todos' }] : []),
    // Secundario: solo los estados de la vista activa.
    {
      nombre: 'estado', etiqueta: 'Estado', tipo: 'select', textoTodas: 'Estado: todos',
      opciones: estados, opcionesSegun: (v) => (v.fase ? estados.filter((e) => e.fase === v.fase) : estados),
    },
  ]

  const columnas: Columna<FilaSolicitud>[] = [
    {
      clave: 'codigo', titulo: 'Código', ancho: '96px', noCortar: true,
      render: (f) => (
        <span className="inline-flex items-center gap-2 font-semibold tabular-nums text-[color:var(--crm-texto)]">
          {/* Bajo 1100 px no hay columna Urgencia: el punto acompaña al código. */}
          <span className="inline-flex min-[1100px]:hidden"><PuntoUrgencia soloPunto urgencia={f.urgencia} /></span>
          {f.codigo}
        </span>
      ),
    },
    {
      clave: 'cliente', titulo: 'Cliente y asunto', ancho: 'auto', libre: true,
      render: (f) => {
        const asunto = [[f.area, f.servicio].filter(Boolean).join(', '), f.requiere_validacion ? '(por validar)' : ''].filter(Boolean).join(' ')
        // Bajo 1100 px no hay columna Titular (solo la tienen los roles que reciben `titulares`).
        const conTitular = [titulares ? f.titular : null, asunto].filter(Boolean).join(', ')
        const segunda = 'mt-0.5 truncate text-xs text-[color:var(--crm-texto-sec)]'
        return (
          // `contain`: el texto largo no ensancha la columna; se corta con elipsis a partir de su ancho mínimo.
          <span className="block min-w-[216px] [contain:inline-size]">
            <span className="flex items-center gap-1.5 font-semibold text-[color:var(--crm-texto)]">
              <span className="min-w-0 truncate" title={f.contacto ?? undefined}>{f.contacto ?? '—'}</span>
              {f.reserva_reforzada && <Lock size={13} role="img" aria-label="Reserva reforzada" className="shrink-0 text-[color:var(--crm-dorado)]" />}
            </span>
            {asunto && <span className={`${segunda} hidden min-[1100px]:block`} title={asunto}>{asunto}</span>}
            {conTitular && <span className={`${segunda} block min-[1100px]:hidden`} title={conTitular}>{conTitular}</span>}
          </span>
        )
      },
    },
    {
      clave: 'estado', titulo: 'Estado', ancho: '156px', noCortar: true,
      render: (f) => (f.estado === 'aceptada_pendiente_asignacion' ? (
        <>
          <span className="hidden min-[1100px]:inline"><PastillaEstado etiqueta={f.estado_etiqueta} fase={f.fase} /></span>
          <span className="min-[1100px]:hidden" title={f.estado_etiqueta}><PastillaEstado etiqueta="Por asignar" fase={f.fase} /></span>
        </>
      ) : <PastillaEstado etiqueta={f.estado_etiqueta} fase={f.fase} />),
    },
    { clave: 'urgencia', titulo: 'Urgencia', ancho: '108px', noCortar: true, soloAncho: true, render: (f) => <PuntoUrgencia urgencia={f.urgencia} /> },
    ...(titulares ? [{ clave: 'titular', titulo: 'Titular', ancho: '120px', noCortar: true, soloAncho: true, render: (f: FilaSolicitud) => <span className="block max-w-[170px] truncate" title={f.titular ?? undefined}>{f.titular ?? 'Sin titular'}</span> }] : []),
    { clave: 'recibida', titulo: 'Recibida', ancho: '100px', noCortar: true, derecha: true, render: (f) => fechaRecibida(f.fecha_recepcion) },
  ]

  return (
    <ListaSeleccionable<FilaSolicitud>
      titulo="Solicitudes"
      endpoint="/api/admin/crm/solicitudes"
      parametrosFijos={PARAMETROS}
      apariencia="tarjeta"
      columnas={columnas}
      idDe={(f) => f.id}
      hrefDe={(f) => `/admin/crm/solicitudes/${f.id}`}
      etiquetaSeleccion={(f) => (f.contacto ? `${f.codigo}, ${f.contacto}` : f.codigo)}
      singular="solicitud"
      femenino
      plural="solicitudes"
      buscador={{ placeholder: buscaContactos ? 'Código, cliente o cédula' : 'Buscar por código' }}
      filtros={filtros}
      accionPrincipal={puedeCrear ? { href: '/admin/crm/solicitudes/nueva', etiqueta: 'Nueva solicitud' } : undefined}
      onCambioSeleccion={() => setPanelAbierto(false)}
      vacio={<>Todavía no hay solicitudes. Llegan solas desde el formulario web y las citas, o puedes registrar una con «+ Nueva solicitud».</>}
      barraAcciones={(fila, ctx) => fila && (
        <>
          <button type="button" onClick={() => ctx.abrir(`/admin/crm/solicitudes/${fila.id}`)} className={BOTON_BARRA}>Abrir caso</button>
          {puedeCambiarEstado && (
            <button type="button" onClick={() => setPanelAbierto(true)} className={BOTON_BARRA}>Cambiar estado</button>
          )}
          {puedeEditar && fila.estado !== 'cerrada' && (
            <button type="button" onClick={() => router.push(`/admin/crm/solicitudes/${fila.id}/editar`)} className={BOTON_BARRA}>Editar</button>
          )}
        </>
      )}
      panel={(fila, ctx) =>
        fila && panelAbierto ? (
          <CambiarEstadoPanel
            key={fila.id}
            solicitudId={fila.id}
            onCancelar={() => setPanelAbierto(false)}
            onHecho={(texto) => { setPanelAbierto(false); avisar.exito(`${fila.codigo}: ${texto}`); ctx.recargar() }}
          />
        ) : null
      }
    />
  )
}
