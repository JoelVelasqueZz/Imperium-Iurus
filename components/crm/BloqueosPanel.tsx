'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Franja from '@/components/crm/Franja'
import Interruptor from '@/components/crm/Interruptor'
import { rangoTodoElDia } from '@/components/crm/horario-vista'
import { AYUDA, BOTON_BARRA, BOTON_PRIMARIO, CAMPO, CLASE_ETIQUETA, ERROR_CAMPO, TARJETA, TITULO_TARJETA } from '@/components/crm/estilos'

/** `rango` ya viene formateado en Guayaquil desde la página. */
export type BloqueoVista = { id: string; tipo: string; tipo_etiqueta: string; motivo: string | null; rango: string }
type Afectada = { id: string; fecha: string; hora: string; codigo: string | null; reservada: boolean }

const TIPOS = [
  { valor: 'vacaciones', etiqueta: 'Vacaciones' },
  { valor: 'audiencia', etiqueta: 'Audiencia' },
  { valor: 'permiso', etiqueta: 'Permiso' },
  { valor: 'otro', etiqueta: 'Otro' },
]

/**
 * Ausencias (bloqueos) vigentes y próximas de una persona. Mismo POST y DELETE de siempre. R-45: si hay citas
 * activas en el período no se cancelan solas; se guarda y se listan para reagendarlas.
 */
export default function BloqueosPanel({ personalId, bloqueos, editable }: { personalId: string; bloqueos: BloqueoVista[]; editable: boolean }) {
  const router = useRouter()
  const [todoElDia, setTodoElDia] = useState(true)
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [tipo, setTipo] = useState('otro')
  const [motivo, setMotivo] = useState('')
  const [campos, setCampos] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [afectadas, setAfectadas] = useState<Afectada[] | null>(null)
  const [confirmando, setConfirmando] = useState<string | null>(null)
  const [errorQuitar, setErrorQuitar] = useState<string | null>(null)
  const [mensaje, setMensaje] = useState<string | null>(null)

  function cambiarModo(valor: boolean) {
    // Al cambiar entre fecha y fecha con hora se conserva la fecha elegida.
    setDesde((d) => (valor ? d.slice(0, 10) : d ? `${d.slice(0, 10)}T09:00` : ''))
    setHasta((h) => (valor ? h.slice(0, 10) : h ? `${h.slice(0, 10)}T18:00` : ''))
    setTodoElDia(valor)
    setCampos({})
  }

  async function crear(e: React.FormEvent) {
    e.preventDefault()
    setError(null); setCampos({}); setMensaje(null); setAfectadas(null)
    const faltan: Record<string, string> = {}
    if (!desde) faltan.desde = 'Indica desde cuándo'
    if (!hasta) faltan.hasta = 'Indica hasta cuándo'
    if (todoElDia && desde && hasta && hasta < desde) faltan.hasta = 'El fin debe ser posterior al inicio'
    if (Object.keys(faltan).length > 0) { setCampos(faltan); return }

    // «Todo el día»: 00:00 del primer día a 23:59 del último, en hora de Guayaquil (el servidor aplica -05:00).
    const periodo = todoElDia ? rangoTodoElDia(desde, hasta) : { desde, hasta }
    setGuardando(true)
    try {
      const res = await fetch(`/api/admin/crm/personal/${personalId}/bloqueos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...periodo, tipo, motivo }),
      })
      const cuerpo = await res.json().catch(() => ({}))
      if (!res.ok) {
        setCampos(cuerpo.campos ?? {})
        setError(typeof cuerpo.error === 'string' ? cuerpo.error : 'No se pudo guardar la ausencia.')
        return
      }
      setAfectadas((cuerpo.citas_afectadas ?? []) as Afectada[])
      setDesde(''); setHasta(''); setMotivo('')
      router.refresh()
    } catch {
      setError('No se pudo conectar. Inténtalo de nuevo.')
    } finally {
      setGuardando(false)
    }
  }

  async function borrar(b: BloqueoVista) {
    setGuardando(true); setErrorQuitar(null); setMensaje(null)
    try {
      const res = await fetch(`/api/admin/crm/personal/${personalId}/bloqueos`, {
        method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bloqueo_id: b.id }),
      })
      const cuerpo = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErrorQuitar(typeof cuerpo.error === 'string' ? cuerpo.error : 'No se pudo quitar la ausencia.')
        return
      }
      setConfirmando(null)
      setMensaje('Ausencia quitada. Esas horas vuelven a estar disponibles.')
      router.refresh()
    } catch {
      setErrorQuitar('No se pudo conectar. Inténtalo de nuevo.')
    } finally {
      setGuardando(false)
    }
  }

  const aria = (c: string) => (campos[c] ? { 'aria-invalid': true as const, 'aria-describedby': `bl-${c}-error` } : {})
  const err = (c: string) => (campos[c] ? <p id={`bl-${c}-error`} className={ERROR_CAMPO}>{campos[c]}</p> : null)
  const tipoCampo = todoElDia ? 'date' : 'datetime-local'

  return (
    <section aria-labelledby="titulo-ausencias" className={`${TARJETA} space-y-5`}>
      <div>
        <h2 id="titulo-ausencias" className={TITULO_TARJETA}>Ausencias</h2>
        <p className={AYUDA}>Durante una ausencia no se ofrecen horas para citas.</p>
      </div>

      {mensaje && <Franja tipo="exito">{mensaje}</Franja>}

      {bloqueos.length === 0 ? (
        <p className="font-montserrat text-sm text-text-muted">No hay ausencias próximas.</p>
      ) : (
        <ul className="divide-y divide-white/[0.08]">
          {bloqueos.map((b) => {
            const enConfirmacion = confirmando === b.id
            return (
              <li key={b.id} className="py-3 first:pt-0">
                <div className="flex min-w-0 items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-montserrat text-sm text-text-light">{b.rango}</p>
                    <p className="mt-0.5 break-words font-montserrat text-xs text-text-muted">
                      {b.tipo_etiqueta}{b.motivo ? `, ${b.motivo}` : ''}
                    </p>
                  </div>
                  {editable && !enConfirmacion && (
                    <button type="button" onClick={() => { setConfirmando(b.id); setErrorQuitar(null); setMensaje(null) }}
                      disabled={guardando} aria-label={`Quitar la ausencia ${b.rango}`} className={`${BOTON_BARRA} shrink-0`}>
                      Quitar
                    </button>
                  )}
                </div>
                {editable && enConfirmacion && (
                  <div className="mt-2 space-y-2 rounded-md bg-white/[0.04] px-3 py-2">
                    <div role="group" aria-label="Confirmar quitar la ausencia" className="flex flex-wrap items-center gap-2">
                      <span className="font-montserrat text-xs text-text-light">¿Quitar esta ausencia? Esas horas volverán a estar disponibles.</span>
                      <button type="button" onClick={() => void borrar(b)} disabled={guardando} className={BOTON_BARRA}>
                        {guardando ? 'Quitando…' : 'Sí, quitar'}
                      </button>
                      <button type="button" onClick={() => setConfirmando(null)} disabled={guardando} className={BOTON_BARRA}>Cancelar</button>
                    </div>
                    {errorQuitar && <p role="alert" className={ERROR_CAMPO}>{errorQuitar}</p>}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {afectadas && (
        <Franja tipo={afectadas.length > 0 ? 'info' : 'exito'}>
          Ausencia guardada.
          {afectadas.length > 0 && (
            <>
              {' '}Hay {afectadas.length === 1 ? '1 cita activa' : `${afectadas.length} citas activas`} en ese período; reagéndalas o reasígnalas:
              <ul className="mt-2 list-inside list-disc">
                {afectadas.map((c) => (
                  <li key={c.id}>
                    {c.fecha} {c.hora}{c.codigo ? `, ${c.codigo}` : c.reservada ? ', caso reservado' : ''}
                    {!c.reservada && <>{': '}<Link href={`/admin/crm/citas/${c.id}/reagendar`} className="focus-gold underline underline-offset-2">Reagendar</Link></>}
                  </li>
                ))}
              </ul>
            </>
          )}
        </Franja>
      )}

      {editable && (
        <form onSubmit={crear} noValidate className="space-y-4 border-t border-white/[0.08] pt-5">
          <p className="font-montserrat text-sm font-semibold text-text-light">Agregar ausencia</p>
          <Interruptor etiqueta="Todo el día" activo={todoElDia} onCambiar={cambiarModo} deshabilitado={guardando}
            ayuda={todoElDia ? 'Del primer al último día completos.' : 'Indica también las horas.'} />
          {/* Con horas, el campo es más ancho: en móvil y en la columna estrecha de lg va uno debajo del otro. */}
          <div className={`grid gap-3 ${todoElDia ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2'}`}>
            <div className="min-w-0">
              <label htmlFor="bl-desde" className={CLASE_ETIQUETA}>Desde</label>
              <input id="bl-desde" type={tipoCampo} value={desde} onChange={(e) => setDesde(e.target.value)} className={`${CAMPO} px-2`} {...aria('desde')} />
              {err('desde')}
            </div>
            <div className="min-w-0">
              <label htmlFor="bl-hasta" className={CLASE_ETIQUETA}>Hasta</label>
              <input id="bl-hasta" type={tipoCampo} value={hasta} min={todoElDia ? desde || undefined : undefined} onChange={(e) => setHasta(e.target.value)} className={`${CAMPO} px-2`} {...aria('hasta')} />
              {err('hasta')}
            </div>
          </div>
          <div>
            <label htmlFor="bl-tipo" className={CLASE_ETIQUETA}>Tipo</label>
            <select id="bl-tipo" value={tipo} onChange={(e) => setTipo(e.target.value)} className={CAMPO} {...aria('tipo')}>
              {TIPOS.map((t) => <option key={t.valor} value={t.valor}>{t.etiqueta}</option>)}
            </select>
            {err('tipo')}
          </div>
          <div>
            <label htmlFor="bl-motivo" className={CLASE_ETIQUETA}>Motivo (opcional)</label>
            <input id="bl-motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={500}
              placeholder="Vacaciones, audiencia fuera de la ciudad…" className={CAMPO} {...aria('motivo')} />
            {err('motivo')}
          </div>
          <p className={AYUDA}>Horas de Guayaquil. Las citas que caigan en el período no se cancelan: se listan para reagendarlas.</p>
          {error && <Franja tipo="error">{error}</Franja>}
          <button type="submit" disabled={guardando} className={BOTON_PRIMARIO}>{guardando ? 'Guardando…' : 'Agregar ausencia'}</button>
        </form>
      )}
    </section>
  )
}
