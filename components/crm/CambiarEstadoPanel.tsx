'use client'

import Esqueleto from '@/components/crm/Esqueleto'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import PanelAccion from '@/components/crm/PanelAccion'
import { CLASE_ETIQUETA, CLASE_INPUT } from '@/components/crm/estilos'

type OpcionEstado = { valor: string; etiqueta: string; exige_motivo: boolean; pide_cierre: boolean }

type Props = {
  solicitudId: string
  /** Si no se indican, se piden al servidor: solo los estados permitidos desde el actual y para el rol. */
  estados?: OpcionEstado[]
  onHecho: (mensaje: string) => void
  onCancelar: () => void
}

const OPCIONES_DELICADAS = new Set(['descartada', 'cerrada'])

/** «Cambiar estado»: ofrece SOLO los estados permitidos y pide motivo cuando la regla lo exige. */
export default function CambiarEstadoPanel({ solicitudId, estados, onHecho, onCancelar }: Props) {
  // Con `estados` (detalle del caso) las opciones salen SIEMPRE de las props: si la página se refresca, el
  // desplegable sigue al servidor. Sin ellas (listado), se cargan una vez al abrir el panel.
  const [cargadas, setOpciones] = useState<OpcionEstado[] | null>(null)
  const opciones = estados ?? cargadas
  const [hacia, setHacia] = useState('')
  const [motivo, setMotivo] = useState('')
  const [resultado, setResultado] = useState('')
  const [pendientes, setPendientes] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [campos, setCampos] = useState<Record<string, string>>({})
  const [conCitas, setConCitas] = useState(false)
  // Caso con conflicto y citas activas: se cancelan y se descarta en un solo paso.
  const [conflictoCitas, setConflictoCitas] = useState(false)
  const [origen, setOrigen] = useState('')
  const [motivoCitas, setMotivoCitas] = useState('')

  useEffect(() => {
    if (estados) return
    let vigente = true
    ;(async () => {
      try {
        const res = await fetch(`/api/admin/crm/solicitudes/${solicitudId}`, { cache: 'no-store' })
        const cuerpo = await res.json().catch(() => ({}))
        if (!vigente) return
        if (!res.ok) { setError(typeof cuerpo.error === 'string' ? cuerpo.error : 'No se pudieron cargar los estados.'); setOpciones([]); return }
        setOpciones(cuerpo.estados_permitidos as OpcionEstado[])
      } catch {
        if (vigente) { setError('No se pudo conectar con el servidor.'); setOpciones([]) }
      }
    })()
    return () => { vigente = false }
  }, [estados, solicitudId])

  const elegida = opciones?.find((o) => o.valor === hacia)

  async function guardar() {
    if (!elegida) { setError('Elige el nuevo estado.'); return }
    setGuardando(true); setError(null); setCampos({})
    try {
      const res = await fetch(`/api/admin/crm/solicitudes/${solicitudId}/estado`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hacia,
          motivo: motivo.trim() || undefined,
          resultado_cierre: elegida.pide_cierre ? resultado : undefined,
          pendientes_cierre: elegida.pide_cierre && pendientes.trim() ? pendientes : undefined,
          cancelar_citas: conflictoCitas && hacia === 'descartada' ? { origen, motivo: motivoCitas } : undefined,
        }),
      })
      const cuerpo = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (cuerpo.campos) setCampos(cuerpo.campos as Record<string, string>)
        if (!cuerpo.campos || cuerpo.codigo) setError(typeof cuerpo.error === 'string' ? cuerpo.error : 'No se pudo cambiar el estado.')
        // R-18: con citas futuras activas se ofrece ir a cancelarlas primero.
        setConCitas(cuerpo.codigo === 'R-18')
        if (cuerpo.codigo === 'R-18' && cuerpo.datos?.conflicto) { setConflictoCitas(true); setError(null) }
        return
      }
      onHecho(`Estado cambiado a «${elegida.etiqueta}».`)
    } catch {
      setError('No se pudo conectar con el servidor.')
    } finally {
      setGuardando(false)
    }
  }

  const campoError = (c: string) => (campos[c] ? <p id={`est-${c}-error`} className="mt-1 font-montserrat text-xs text-red-400">{campos[c]}</p> : null)

  return (
    <PanelAccion
      titulo="Cambiar estado"
      delicada={OPCIONES_DELICADAS.has(hacia)}
      etiquetaGuardar={conflictoCitas && hacia === 'descartada' ? 'Cancelar citas y descartar' : 'Cambiar estado'}
      guardando={guardando}
      error={error}
      onGuardar={guardar}
      onCancelar={onCancelar}
      resumen={elegida && OPCIONES_DELICADAS.has(hacia)
        ? (hacia === 'descartada'
          ? 'Las tareas pendientes del caso se cancelarán. Para volver a trabajarlo, Dirección tendrá que reabrirlo.'
          : 'El caso queda en solo lectura. Para volver a trabajarlo, Dirección tendrá que reabrirlo.')
        : undefined}
    >
      {opciones === null && <Esqueleto variante="bloque" cuantos={1} etiqueta="Cargando estados disponibles" />}
      {opciones && opciones.length === 0 && !error && (
        <p className="font-montserrat text-xs text-text-muted">No hay cambios de estado disponibles para ti desde el estado actual.</p>
      )}
      {opciones && opciones.length > 0 && (
        <>
          <div>
            <label htmlFor="est-hacia" className={CLASE_ETIQUETA}>Nuevo estado</label>
            <select id="est-hacia" value={hacia} onChange={(e) => setHacia(e.target.value)} className={CLASE_INPUT}>
              <option value="">Elige un estado</option>
              {opciones.map((o) => <option key={o.valor} value={o.valor}>{o.etiqueta}</option>)}
            </select>
          </div>
          {elegida?.exige_motivo && (
            <div>
              <label htmlFor="est-motivo" className={CLASE_ETIQUETA}>Motivo (obligatorio)</label>
              <textarea id="est-motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={2} maxLength={500} className={CLASE_INPUT}
                aria-invalid={campos.motivo ? true : undefined} aria-describedby={campos.motivo ? 'est-motivo-error' : undefined} />
              {campoError('motivo')}
            </div>
          )}
          {elegida?.pide_cierre && (
            <>
              <div>
                <label htmlFor="est-resultado" className={CLASE_ETIQUETA}>Resultado del cierre (obligatorio)</label>
                <textarea id="est-resultado" value={resultado} onChange={(e) => setResultado(e.target.value)} rows={2} maxLength={2000} className={CLASE_INPUT}
                  aria-invalid={campos.resultado_cierre ? true : undefined} aria-describedby={campos.resultado_cierre ? 'est-resultado_cierre-error' : undefined} />
                {campoError('resultado_cierre')}
              </div>
              <div>
                <label htmlFor="est-pendientes" className={CLASE_ETIQUETA}>Tareas pendientes de cumplimiento (si hay tareas abiertas)</label>
                <textarea id="est-pendientes" value={pendientes} onChange={(e) => setPendientes(e.target.value)} rows={2} maxLength={2000} className={CLASE_INPUT}
                  aria-invalid={campos.pendientes_cierre ? true : undefined} aria-describedby={campos.pendientes_cierre ? 'est-pendientes_cierre-error' : undefined} />
                {campoError('pendientes_cierre')}
              </div>
            </>
          )}
        </>
      )}
      {conflictoCitas && hacia === 'descartada' && (
        <>
          <p className="font-montserrat text-xs text-gold">El caso tiene conflicto de interés y citas activas. Indica quién las cancela y por qué: se cancelarán y el caso se descartará.</p>
          <div>
            <label htmlFor="est-origen" className={CLASE_ETIQUETA}>Quién cancela las citas</label>
            <select id="est-origen" value={origen} onChange={(e) => setOrigen(e.target.value)} className={CLASE_INPUT}>
              <option value="">Elige…</option>
              <option value="cliente">El cliente</option>
              <option value="estudio">El estudio</option>
              <option value="abogado">El abogado</option>
            </select>
            {campoError('cancelar_citas.origen')}
          </div>
          <div>
            <label htmlFor="est-motivo-citas" className={CLASE_ETIQUETA}>Motivo de la cancelación (mínimo 5 caracteres)</label>
            <textarea id="est-motivo-citas" value={motivoCitas} onChange={(e) => setMotivoCitas(e.target.value)} rows={2} maxLength={500} className={CLASE_INPUT} />
            {campoError('cancelar_citas.motivo')}
          </div>
        </>
      )}
      {conCitas && !conflictoCitas && (
        <p className="font-montserrat text-xs text-text-muted">
          <Link href={`/admin/crm/solicitudes/${solicitudId}?tab=citas`} className="focus-gold text-gold underline underline-offset-2">Ver las citas del caso para cancelarlas</Link>
        </p>
      )}
    </PanelAccion>
  )
}
