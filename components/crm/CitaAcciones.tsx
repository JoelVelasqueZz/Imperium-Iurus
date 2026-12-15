'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import PanelAccion from '@/components/crm/PanelAccion'
import Franja from '@/components/crm/Franja'
import { BOTON_BARRA, CLASE_ETIQUETA, CLASE_INPUT } from '@/components/crm/estilos'

export type CitaAccionable = {
  id: string
  fecha: string
  hora: string
  estado: string
  ya_paso: boolean
  solicitud_id: string | null
  codigo: string | null
  abogado: string | null
  /** El servidor ya decidió si esta persona puede gestionar la cita. */
  gestionable: boolean
  /** Quien mira puede abrir el caso; si es false no se ofrece «Ver caso». Omitido = sí. */
  caso_visible?: boolean
  /** Puede marcar el resultado. Omitido = igual que `gestionable`. Con `gestionable` falso solo se ofrece esa acción. */
  marcable?: boolean
  /** Motivo de la cancelación (el panel de la agenda lo muestra en las citas que ya no están activas). */
  motivo_cancelacion?: string | null
}

/** Texto del recuadro de una cita que ya no admite acciones. */
const CITA_CERRADA: Record<string, string> = {
  cancelada: 'Cita cancelada. No admite cambios.',
  atendida: 'Cita atendida.',
  no_asistio: 'El cliente no asistió.',
}

type Panel = 'cancelar' | 'marcar' | null

const ORIGENES = [
  { valor: 'cliente', etiqueta: 'El cliente' },
  { valor: 'estudio', etiqueta: 'El estudio' },
  { valor: 'abogado', etiqueta: 'El abogado' },
]

const fecha = (f: string, h: string) => {
  const [y, m, d] = f.split('-')
  return `${d}/${m}/${y} ${h.slice(0, 5)}`
}

/**
 * Acciones de una cita: reagendar (página propia), confirmar, marcar atendida / no asistió (R-39: solo si
 * ya pasó) y cancelar con motivo (R-37). Una cita cancelada o concluida no ofrece reactivarla (R-38).
 */
export default function CitaAcciones({ cita, onCambio, layout = 'en-linea', verCaso = true }: {
  cita: CitaAccionable | null
  onCambio?: () => void
  /** `false` dentro del propio caso (el enlace llevaría a la misma página). */
  verCaso?: boolean
  /** `en-linea` (pestaña del caso): botones en fila. `panel` (agenda): columna solo con las acciones posibles y «Cancelar cita» aparte. */
  layout?: 'en-linea' | 'panel'
}) {
  const router = useRouter()
  const [panel, setPanel] = useState<Panel>(null)
  const [origen, setOrigen] = useState('')
  const [motivo, setMotivo] = useState('')
  const [resultado, setResultado] = useState<'atendida' | 'no_asistio'>('atendida')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [campos, setCampos] = useState<Record<string, string>>({})
  const [exito, setExito] = useState<string | null>(null)
  const [citaPanel, setCitaPanel] = useState<string | null>(null)

  // Al cambiar de cita se cierra el panel abierto.
  if ((cita?.id ?? null) !== citaPanel) {
    setCitaPanel(cita?.id ?? null)
    setPanel(null)
    setError(null)
    setCampos({})
    if (cita) setExito(null)
  }

  const activa = !!cita && (cita.estado === 'pendiente' || cita.estado === 'confirmada')
  const puede = !!cita && cita.gestionable && activa
  const puedeMarcar = !!cita && (cita.marcable ?? cita.gestionable) && activa
  const soloMarcar = !!cita && !cita.gestionable && cita.marcable === true

  async function enviar(url: string, metodo: 'POST' | 'PATCH', cuerpo: unknown, mensajeExito: string) {
    setGuardando(true)
    setError(null)
    setCampos({})
    try {
      const res = await fetch(url, { method: metodo, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
      const datos = await res.json().catch(() => ({}))
      if (!res.ok) {
        setCampos(datos.campos ?? {})
        setError(typeof datos.error === 'string' ? datos.error : 'No se pudo completar la acción.')
        return
      }
      setPanel(null)
      setMotivo('')
      setOrigen('')
      setExito(mensajeExito)
      onCambio?.()
      router.refresh()
    } catch {
      setError('No se pudo conectar. Inténtalo de nuevo.')
    } finally {
      setGuardando(false)
    }
  }

  const panelCancelar = (
      cita && panel === 'cancelar' && (
        <PanelAccion
          titulo="Cancelar cita"
          delicada
          resumen={<>Se cancelará la cita del {fecha(cita.fecha, cita.hora)}{cita.codigo ? ` (${cita.codigo})` : ''}. La hora quedará libre, el caso volverá a calificación si estaba en «consulta agendada» y se creará la tarea de reagendar. Una cita cancelada no se puede reactivar.</>}
          etiquetaGuardar="Cancelar cita"
          guardando={guardando}
          error={error}
          onCancelar={() => setPanel(null)}
          onGuardar={() => enviar(`/api/admin/crm/citas/${cita.id}/cancelar`, 'POST', { origen: origen || undefined, motivo }, 'Cita cancelada.')}
        >
          <div>
            <label htmlFor="cc-origen" className={CLASE_ETIQUETA}>Quién cancela</label>
            <select id="cc-origen" value={origen} onChange={(e) => setOrigen(e.target.value)} className={CLASE_INPUT}
              aria-invalid={campos.origen ? true : undefined} aria-describedby={campos.origen ? 'cc-origen-error' : undefined}>
              <option value="">Elige…</option>
              {ORIGENES.map((o) => <option key={o.valor} value={o.valor}>{o.etiqueta}</option>)}
            </select>
            {campos.origen && <p id="cc-origen-error" className="mt-1 font-montserrat text-xs text-red-400">{campos.origen}</p>}
          </div>
          <div>
            <label htmlFor="cc-motivo" className={CLASE_ETIQUETA}>Motivo (mínimo 5 caracteres)</label>
            <textarea id="cc-motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={2} maxLength={500} className={CLASE_INPUT}
              aria-invalid={campos.motivo ? true : undefined} aria-describedby={campos.motivo ? 'cc-motivo-error' : undefined} />
            {campos.motivo && <p id="cc-motivo-error" className="mt-1 font-montserrat text-xs text-red-400">{campos.motivo}</p>}
          </div>
        </PanelAccion>
      )
    )

  const panelMarcar = (
      cita && panel === 'marcar' && (
        <PanelAccion
          titulo="Resultado de la cita"
          resumen={<>Cita del {fecha(cita.fecha, cita.hora)}. Una vez marcada, no vuelve a estar activa.</>}
          guardando={guardando}
          error={error}
          onCancelar={() => setPanel(null)}
          onGuardar={() => enviar(`/api/admin/crm/citas/${cita.id}`, 'PATCH', { accion: 'marcar', resultado }, resultado === 'atendida' ? 'Cita marcada como atendida.' : 'Cita marcada como no asistida.')}
        >
          <fieldset className="flex flex-wrap gap-6">
            <legend className={CLASE_ETIQUETA}>Resultado</legend>
            {([['atendida', 'Atendida'], ['no_asistio', 'No asistió']] as const).map(([v, e]) => (
              <label key={v} className="flex items-center gap-2 font-montserrat text-sm text-text-light">
                <input type="radio" name="cm-resultado" value={v} checked={resultado === v} onChange={() => setResultado(v)} className="accent-gold" />
                {e}
              </label>
            ))}
          </fieldset>
        </PanelAccion>
      )
    )

  const franjaExito = exito && !panel ? <Franja tipo="exito">{exito}</Franja> : null

  if (layout === 'panel') {
    if (!cita) return franjaExito
    // Cancelada, atendida o no asistió: ningún botón, un solo recuadro con el estado (y el motivo, si hay).
    if (!activa) {
      return (
        <div className="space-y-4">
          {franjaExito}
          <div className="border border-[#1B2740] px-3 py-2.5 font-montserrat text-[13px] leading-snug text-[#9AA6BC]">
            <p>{CITA_CERRADA[cita.estado] ?? 'Esta cita ya no admite cambios.'}</p>
            {cita.motivo_cancelacion && <p className="truncate" title={`Motivo: ${cita.motivo_cancelacion}`}>Motivo: {cita.motivo_cancelacion}</p>}
          </div>
        </div>
      )
    }
    // Solo las acciones que se pueden hacer (permiso, estado y, para marcar, que ya haya pasado la hora).
    // Una cita cuya hora ya pasó no se confirma: se marca el resultado (y «Marcar resultado» va primero).
    const verConfirmar = !soloMarcar && puede && cita.estado === 'pendiente' && !cita.ya_paso
    const verReagendar = !soloMarcar && puede
    const verMarcar = puedeMarcar && cita.ya_paso
    const verCancelar = !soloMarcar && puede
    return (
      <div className="space-y-4">
        {franjaExito}
        {(verConfirmar || verReagendar || verMarcar) && (
          <div className="space-y-3">
            {verMarcar && (
              <button type="button" onClick={() => setPanel('marcar')} className={`${BOTON_BARRA} w-full`}>
                Marcar resultado
              </button>
            )}
            {verConfirmar && (
              <button type="button" disabled={guardando}
                onClick={() => enviar(`/api/admin/crm/citas/${cita.id}`, 'PATCH', { accion: 'confirmar' }, 'Cita confirmada.')}
                className={`${BOTON_BARRA} w-full`}>
                Confirmar
              </button>
            )}
            {verReagendar && (
              <button type="button" onClick={() => router.push(`/admin/crm/citas/${cita.id}/reagendar`)} className={`${BOTON_BARRA} w-full`}>
                {!cita.abogado ? 'Asignar abogado' : 'Reagendar'}
              </button>
            )}
            {panelMarcar}
          </div>
        )}
        {verCancelar && (
          <div className="space-y-1 border-t border-border pt-4">
            <button type="button" onClick={() => setPanel('cancelar')}
              className="focus-gold w-full border border-red-500/60 px-4 py-1.5 font-montserrat text-[10px] font-medium uppercase tracking-widest text-red-400 transition-colors hover:bg-red-950/40">
              Cancelar cita
            </button>
            {panelCancelar}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {verCaso && cita?.solicitud_id && cita.caso_visible !== false && (
          <Link href={`/admin/crm/solicitudes/${cita.solicitud_id}?tab=citas`} className={BOTON_BARRA}>Ver caso</Link>
        )}
        {!soloMarcar && (
          <button type="button" disabled={!puede} onClick={() => cita && router.push(`/admin/crm/citas/${cita.id}/reagendar`)} className={BOTON_BARRA}>
            {cita && !cita.abogado ? 'Asignar abogado' : 'Reagendar'}
          </button>
        )}
        {!soloMarcar && (
          <button type="button" disabled={!puede || cita?.estado !== 'pendiente' || cita?.ya_paso || guardando}
            onClick={() => cita && enviar(`/api/admin/crm/citas/${cita.id}`, 'PATCH', { accion: 'confirmar' }, 'Cita confirmada.')}
            className={BOTON_BARRA}>
            Confirmar
          </button>
        )}
        <button type="button" disabled={!puedeMarcar || !cita?.ya_paso} onClick={() => setPanel('marcar')} className={BOTON_BARRA}
          title={cita && activa && !cita.ya_paso ? 'Disponible cuando haya pasado la hora de la cita' : undefined}>
          Marcar resultado
        </button>
        {!soloMarcar && <button type="button" disabled={!puede} onClick={() => setPanel('cancelar')} className={BOTON_BARRA}>Cancelar cita</button>}
      </div>

      {franjaExito}

      {panelCancelar}

      {panelMarcar}
    </div>
  )
}
