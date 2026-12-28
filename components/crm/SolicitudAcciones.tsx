'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import PanelAccion from '@/components/crm/PanelAccion'
import Franja from '@/components/crm/Franja'
import CambiarEstadoPanel from '@/components/crm/CambiarEstadoPanel'
import MenuMasAcciones from '@/components/crm/MenuMasAcciones'
import { BOTON_CABECERA, BOTON_CABECERA_ICONO, BOTON_CABECERA_PRINCIPAL } from '@/components/crm/estilos'
import { useAviso } from '@/components/crm/AvisosProvider'

type Props = {
  solicitudId: string
  codigo: string
  updatedAt: string
  reservada: boolean
  estados: { valor: string; etiqueta: string; exige_motivo: boolean; pide_cierre: boolean }[]
  permisos: { editar: boolean; marcar_reserva: boolean; quitar_reserva: boolean; validar: boolean }
  soloLectura: boolean
  /** Si marca la reserva, dejará de ver el caso. */
  pierdeAccesoAlReservar: boolean
  /** Lado izquierdo de la cabecera (código, cliente y pastillas), ya pintado en el servidor. */
  encabezado: React.ReactNode
  /** «Cambiar estado» es el botón dorado solo en las pestañas sin acción principal propia. */
  estadoPrincipal: boolean
}

type Panel = 'estado' | 'validar' | 'reserva' | null

export default function SolicitudAcciones({ solicitudId, codigo, updatedAt, reservada, estados, permisos, soloLectura, pierdeAccesoAlReservar, encabezado, estadoPrincipal }: Props) {
  const router = useRouter()
  const [panel, setPanel] = useState<Panel>(null)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const avisar = useAviso()

  const puedeReserva = reservada ? permisos.quitar_reserva : permisos.marcar_reserva
  const hayAcciones = permisos.editar || estados.length > 0 || permisos.validar || puedeReserva

  function abrir(p: Panel) { setError(null); setPanel(p) }
  function cerrar() { setPanel(null); setError(null) }

  async function llamar(url: string, metodo: string, cuerpo: unknown, texto: string) {
    setGuardando(true); setError(null)
    let saliendo = false
    try {
      const res = await fetch(url, { method: metodo, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
      const datos = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(typeof datos.error === 'string' ? datos.error : 'No se pudo completar la acción.')
        if (res.status === 409) router.refresh()
        return
      }
      if (datos.pierde_acceso) {
        saliendo = true
        avisar.exito('Solicitud marcada como reservada')
        router.push('/admin/crm/solicitudes')
        return
      }
      avisar.exito(texto); cerrar(); router.refresh()
    } catch {
      setError('No se pudo conectar con el servidor.')
    } finally {
      if (!saliendo) setGuardando(false)
    }
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
        {encabezado}
        {hayAcciones && (
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            {permisos.editar && <Link href={`/admin/crm/solicitudes/${solicitudId}/editar`} className={BOTON_CABECERA}>Editar</Link>}
            {permisos.validar && <button type="button" onClick={() => abrir('validar')} className={BOTON_CABECERA}>Validar envío</button>}
            <MenuMasAcciones
              claseBoton={BOTON_CABECERA_ICONO}
              soloIcono
              alinear="derecha"
              acciones={puedeReserva ? [{ clave: 'reserva', etiqueta: reservada ? 'Quitar reserva reforzada' : 'Marcar reserva reforzada', onElegir: () => abrir('reserva') }] : []}
            />
            {estados.length > 0 && (
              // Con un panel abierto, el único dorado es su botón de guardar.
              <button type="button" onClick={() => abrir('estado')} className={estadoPrincipal && panel === null ? BOTON_CABECERA_PRINCIPAL : BOTON_CABECERA}>Cambiar estado</button>
            )}
          </div>
        )}
      </header>

      {soloLectura && <Franja tipo="info">Caso cerrado — solo lectura.</Franja>}

      {panel === 'estado' && (
        <CambiarEstadoPanel
          solicitudId={solicitudId} estados={estados} onCancelar={cerrar}
          onHecho={(texto) => { avisar.exito(`${codigo}: ${texto}`); cerrar(); router.refresh() }}
        />
      )}

      {panel === 'validar' && (
        <PanelAccion
          titulo={`Validar ${codigo}`} etiquetaGuardar="Validar" guardando={guardando} error={error}
          resumen="Se quita la marca de sospechoso y la solicitud sigue su curso normal."
          onGuardar={() => llamar(`/api/admin/crm/solicitudes/${solicitudId}/validar`, 'POST', { accion: 'validar' }, 'Envío validado.')}
          onCancelar={cerrar}
        />
      )}

      {panel === 'reserva' && (
        <PanelAccion
          titulo={reservada ? 'Quitar reserva reforzada' : 'Marcar reserva reforzada'}
          delicada etiquetaGuardar={reservada ? 'Quitar reserva' : 'Marcar reserva'} guardando={guardando} error={error}
          resumen={reservada
            ? 'El caso dejará de estar restringido.'
            : <>Solo lo verán Dirección y quienes estén activos en el equipo del caso. Dejará de aparecer en búsquedas, listados, conteos y avisos de los demás.{pierdeAccesoAlReservar && <span className="mt-1 block text-acento">Al guardar dejarás de ver este caso.</span>}</>}
          onGuardar={() => llamar(`/api/admin/crm/solicitudes/${solicitudId}`, 'PATCH', { updated_at: updatedAt, reserva_reforzada: !reservada }, reservada ? 'Reserva reforzada retirada.' : 'Reserva reforzada marcada.')}
          onCancelar={cerrar}
        />
      )}
    </div>
  )
}
