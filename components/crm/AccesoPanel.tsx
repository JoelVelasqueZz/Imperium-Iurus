'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import PanelAccion from '@/components/crm/PanelAccion'
import Franja from '@/components/crm/Franja'
import { useAviso } from '@/components/crm/AvisosProvider'
import { BOTON_BARRA, CLASE_ETIQUETA, CLASE_INPUT } from '@/components/crm/estilos'

type Afectados = {
  casos: { solicitud_id: string; codigo: string | null; estado: string | null }[]
  citas: { id: string; fecha: string; hora: string }[]
  incompleto: boolean
}

type Props = {
  id: string
  nombre: string
  rol: string
  activo: boolean
  updatedAt: string
  roles: { valor: string; etiqueta: string }[]
}

type Accion = 'rol' | 'desactivar' | 'reactivar'

/**
 * Acciones de la pestaña «Acceso» (solo Dirección, nunca sobre la propia cuenta: la página no lo monta).
 * Usa PATCH /api/admin/crm/usuarios/[id], que repite todas las comprobaciones. El motivo es obligatorio al
 * desactivar (lo exige el servidor) y al cambiar el rol (lo exige esta pantalla, para que quede en la bitácora).
 */
export default function AccesoPanel({ id, nombre, rol, activo, updatedAt, roles }: Props) {
  const router = useRouter()
  const [accion, setAccion] = useState<Accion | null>(null)
  const [nuevoRol, setNuevoRol] = useState(rol)
  const [motivo, setMotivo] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const avisar = useAviso()
  // El éxito va al aviso flotante; aquí queda solo el trabajo pendiente de la persona, que necesita seguir a la vista.
  const [afectados, setAfectados] = useState<Afectados | null>(null)

  function abrir(a: Accion) {
    setAccion(a); setNuevoRol(rol); setMotivo(''); setError(null); setErrores({}); setAfectados(null)
  }

  async function guardar() {
    if (!accion) return
    const faltan: Record<string, string> = {}
    if (accion === 'rol' && nuevoRol === rol) faltan.rol = 'Elige un rol distinto del actual'
    if ((accion === 'rol' || accion === 'desactivar') && motivo.trim().length < 5) faltan.motivo = 'Indica el motivo (mínimo 5 caracteres)'
    if (Object.keys(faltan).length > 0) { setErrores(faltan); return }

    setGuardando(true); setError(null); setErrores({})
    try {
      const cuerpo: Record<string, unknown> = { updated_at: updatedAt, motivo: motivo.trim() || undefined }
      if (accion === 'rol') cuerpo.rol = nuevoRol
      else cuerpo.activo = accion === 'reactivar'
      const res = await fetch(`/api/admin/crm/usuarios/${id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo),
      })
      const datos = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (datos.campos && typeof datos.campos === 'object') setErrores(datos.campos as Record<string, string>)
        setError(typeof datos.error === 'string' ? datos.error : 'No se pudo completar la acción.')
        return
      }
      const etiquetaNuevo = roles.find((r) => r.valor === nuevoRol)?.etiqueta ?? nuevoRol
      avisar.exito(
        accion === 'rol'
          ? `El rol de ${nombre} ahora es ${etiquetaNuevo}.`
          : accion === 'desactivar'
            ? `${nombre} fue desactivado/a y perderá el acceso en su siguiente petición.`
            : `${nombre} fue reactivado/a.`,
      )
      setAfectados(datos.afectados ?? null)
      setAccion(null)
      router.refresh()
    } catch {
      setError('No se pudo conectar con el servidor.')
    } finally {
      setGuardando(false)
    }
  }

  const campoError = (c: string) => (errores[c] ? <p id={`acc-${c}-error`} className="mt-1 font-montserrat text-xs text-red-400">{errores[c]}</p> : null)
  const desactivando = accion === 'desactivar'

  return (
    <div className="space-y-4">
      {afectados && (afectados.casos.length > 0 || afectados.citas.length > 0 || afectados.incompleto) && (
        <div className="space-y-2">
          {(afectados.casos.length > 0 || afectados.citas.length > 0) && (
            <Franja tipo="info">
              Esta persona tiene trabajo pendiente que debe reasignarse o reagendarse a mano:
              {' '}{afectados.casos.length} caso(s) activo(s)
              {afectados.casos.length > 0 && ` (${afectados.casos.map((c) => c.codigo ?? '—').join(', ')})`}
              {' '}y {afectados.citas.length} cita(s) futura(s).
            </Franja>
          )}
          {afectados.incompleto && (
            <Franja tipo="info">No se pudo comprobar todo el trabajo pendiente de esta persona (módulo de casos o citas aún no disponible).</Franja>
          )}
        </div>
      )}

      {!accion && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => abrir('rol')} className={BOTON_BARRA}>Cambiar rol</button>
          {activo
            ? <button type="button" onClick={() => abrir('desactivar')} className={BOTON_BARRA}>Desactivar</button>
            : <button type="button" onClick={() => abrir('reactivar')} className={BOTON_BARRA}>Reactivar</button>}
        </div>
      )}

      {accion && (
        <PanelAccion
          titulo={accion === 'rol' ? `Cambiar el rol de ${nombre}` : desactivando ? `Desactivar a ${nombre}` : `Reactivar a ${nombre}`}
          delicada={desactivando}
          etiquetaGuardar={accion === 'rol' ? 'Cambiar rol' : desactivando ? 'Desactivar' : 'Reactivar'}
          guardando={guardando}
          error={error}
          onGuardar={guardar}
          onCancelar={() => setAccion(null)}
          resumen={accion === 'rol'
            ? 'El cambio surte efecto en la siguiente petición de la persona y queda en el historial con su motivo.'
            : desactivando
              ? 'La cuenta queda bloqueada y la persona pierde el acceso al CRM en su siguiente petición. No se cancela ni se reasigna nada automáticamente: se te mostrará la lista de casos y citas que tenga pendientes.'
              : 'La persona recupera el acceso al CRM con su rol actual.'}
        >
          {accion === 'rol' && (
            <div>
              <label htmlFor="acc-rol" className={CLASE_ETIQUETA}>Nuevo rol</label>
              <select id="acc-rol" value={nuevoRol} onChange={(e) => setNuevoRol(e.target.value)} className={CLASE_INPUT}
                aria-invalid={errores.rol ? true : undefined} aria-describedby={errores.rol ? 'acc-rol-error' : undefined}>
                {roles.map((r) => <option key={r.valor} value={r.valor}>{r.etiqueta}</option>)}
              </select>
              {campoError('rol')}
            </div>
          )}
          <div>
            <label htmlFor="acc-motivo" className={CLASE_ETIQUETA}>Motivo{accion === 'reactivar' ? ' (opcional)' : ' (obligatorio)'}</label>
            <textarea id="acc-motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={2} maxLength={500} className={CLASE_INPUT}
              aria-invalid={errores.motivo ? true : undefined} aria-describedby={errores.motivo ? 'acc-motivo-error' : undefined} />
            {campoError('motivo')}
          </div>
        </PanelAccion>
      )}
    </div>
  )
}
