'use client'

import { useEffect, useState } from 'react'
import BarraAcciones from '@/components/crm/BarraAcciones'
import PanelAccion from '@/components/crm/PanelAccion'
import { BOTON_BARRA, CLASE_ETIQUETA, CLASE_INPUT } from '@/components/crm/estilos'

export type TareaAccionable = {
  id: string
  descripcion: string
  es_plazo_juridico: boolean
  /** Lo decide el servidor (lib/crm/permisos.ts). */
  acciones: { completar: boolean; cancelar: boolean; verificar_plazo: boolean; reprogramar: boolean }
}

type Panel = 'completar' | 'cancelar' | 'verificar' | 'reprogramar' | null

/** Acciones cortas sobre una tarea, en un panel dentro de la página. Solo se muestran las permitidas. */
export default function TareaAcciones({ tarea, onHecho, solo, onCerrar, barra }: {
  tarea: TareaAccionable | null
  onHecho: (mensaje: string) => void
  /** Sin botones: muestra directamente ese panel (el tablero y la cronología lo abren desde la fila). */
  solo?: 'completar' | 'cancelar' | 'verificar' | 'reprogramar'
  onCerrar?: () => void
  /** Barra donde van los botones: etiqueta de la tarea elegida, texto sin selección y acciones previas. */
  barra?: { seleccion: string | null; pista: string; extra?: React.ReactNode }
}) {
  const [panelPropio, setPanel] = useState<Panel>(null)
  const panel: Panel = solo ?? panelPropio
  const cancelar = () => (solo ? onCerrar?.() : setPanel(null))
  // Con `solo="reprogramar"` no hay botón que cargue la lista de responsables.
  useEffect(() => {
    if (solo === 'reprogramar') void abrirReprogramar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [resultado, setResultado] = useState('')
  const [vence, setVence] = useState('')
  const [responsable, setResponsable] = useState('')
  const [responsables, setResponsables] = useState<{ id: string; nombre: string }[]>([])
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [campos, setCampos] = useState<Record<string, string>>({})
  const [tareaPanel, setTareaPanel] = useState<string | null>(null)

  if ((tarea?.id ?? null) !== tareaPanel) {
    setTareaPanel(tarea?.id ?? null)
    setPanel(null)
    setError(null)
    setCampos({})
  }

  async function abrirReprogramar() {
    if (!tarea) return
    setPanel('reprogramar'); setVence(''); setResponsable(''); setResponsables([])
    try {
      const res = await fetch(`/api/admin/crm/actividades/${tarea.id}`, { cache: 'no-store' })
      const datos = await res.json().catch(() => ({}))
      if (res.ok) setResponsables(datos.responsables ?? [])
    } catch {
      setError('No se pudo cargar la lista de personas.')
    }
  }

  async function enviar(cuerpo: Record<string, unknown>, mensaje: string) {
    if (!tarea) return
    setGuardando(true)
    setError(null)
    setCampos({})
    try {
      const res = await fetch(`/api/admin/crm/actividades/${tarea.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo),
      })
      const datos = await res.json().catch(() => ({}))
      if (!res.ok) {
        setCampos(datos.campos ?? {})
        setError(typeof datos.error === 'string' ? datos.error : 'No se pudo completar la acción.')
        return
      }
      setPanel(null)
      setResultado('')
      setVence('')
      onHecho(mensaje)
    } catch {
      setError('No se pudo conectar. Inténtalo de nuevo.')
    } finally {
      setGuardando(false)
    }
  }

  const a = tarea?.acciones
  return (
    <div className="space-y-3">
      {!solo && barra && (
        <BarraAcciones seleccion={barra.seleccion} pista={barra.pista}>
          {barra.extra}
          {a?.completar && <button type="button" onClick={() => setPanel('completar')} className={BOTON_BARRA}>Completar</button>}
          {a?.verificar_plazo && <button type="button" onClick={() => setPanel('verificar')} className={BOTON_BARRA}>Verificar plazo</button>}
          {a?.reprogramar && <button type="button" onClick={() => void abrirReprogramar()} className={BOTON_BARRA}>Reprogramar o reasignar</button>}
          {a?.cancelar && <button type="button" onClick={() => setPanel('cancelar')} className={BOTON_BARRA}>Cancelar tarea</button>}
        </BarraAcciones>
      )}

      {tarea && panel === 'completar' && (
        <PanelAccion titulo="Completar tarea" etiquetaGuardar="Completar" resumen={tarea.descripcion} guardando={guardando} error={error}
          onCancelar={cancelar} onGuardar={() => enviar({ accion: 'completar', resultado }, 'Tarea completada.')}>
          <div>
            <label htmlFor="ta-resultado" className={CLASE_ETIQUETA}>Resultado (opcional)</label>
            <textarea id="ta-resultado" value={resultado} onChange={(e) => setResultado(e.target.value)} rows={2} maxLength={2000} className={CLASE_INPUT} />
          </div>
        </PanelAccion>
      )}
      {tarea && panel === 'verificar' && (
        <PanelAccion titulo="Verificar plazo jurídico" resumen={<>Confirmas que el plazo «{tarea.descripcion}» y su vencimiento están verificados. Desde ahora irá primero en las bandejas.</>}
          etiquetaGuardar="Verificar" guardando={guardando} error={error}
          onCancelar={cancelar} onGuardar={() => enviar({ accion: 'verificar_plazo' }, 'Plazo verificado.')} />
      )}
      {tarea && panel === 'reprogramar' && (
        <PanelAccion titulo="Reprogramar o reasignar" resumen={tarea.descripcion} guardando={guardando} error={error}
          onCancelar={cancelar} onGuardar={() => enviar({ accion: 'reprogramar', vence_at: vence || undefined, responsable_id: responsable || undefined }, 'Tarea actualizada.')}>
          <div>
            <label htmlFor="ta-vence" className={CLASE_ETIQUETA}>Nuevo vencimiento</label>
            <input id="ta-vence" type="datetime-local" value={vence} onChange={(e) => setVence(e.target.value)} className={CLASE_INPUT}
              aria-invalid={campos.vence_at ? true : undefined} aria-describedby={campos.vence_at ? 'ta-vence-error' : undefined} />
            {campos.vence_at && <p id="ta-vence-error" className="mt-1 font-montserrat text-xs text-red-400">{campos.vence_at}</p>}
          </div>
          {responsables.length > 0 && (
            <div>
              <label htmlFor="ta-responsable" className={CLASE_ETIQUETA}>Responsable</label>
              <select id="ta-responsable" value={responsable} onChange={(e) => setResponsable(e.target.value)} className={CLASE_INPUT}>
                <option value="">Sin cambio</option>
                {responsables.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
              </select>
              {campos.responsable_id && <p className="mt-1 font-montserrat text-xs text-red-400">{campos.responsable_id}</p>}
            </div>
          )}
        </PanelAccion>
      )}
      {tarea && panel === 'cancelar' && (
        <PanelAccion titulo="Cancelar tarea" delicada resumen={<>La tarea «{tarea.descripcion}» quedará cancelada.</>}
          etiquetaGuardar="Cancelar tarea" guardando={guardando} error={error}
          onCancelar={cancelar} onGuardar={() => enviar({ accion: 'cancelar' }, 'Tarea cancelada.')} />
      )}
    </div>
  )
}
