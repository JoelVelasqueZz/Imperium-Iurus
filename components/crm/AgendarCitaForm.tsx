'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Franja from '@/components/crm/Franja'
import CalendarioMes, { diaCorto, diaLargo, limitesMes } from '@/components/crm/CalendarioMes'
import HorasDelDia from '@/components/crm/HorasDelDia'
import {
  BOTON_CONTORNO, BOTON_PRIMARIO, BOTON_SECUNDARIO, CAMPO, CLASE_ETIQUETA, CLASE_INPUT, TARJETA_COMPACTA,
} from '@/components/crm/estilos'
import type { DiaDisponible, Disponibilidad as DisponibilidadBase, Turno } from '@/lib/crm/disponibilidad'

type Disponibilidad = DisponibilidadBase & { horario_url?: string | null }
type MesCargado = { clave: string; disp: Disponibilidad; dias: Map<string, DiaDisponible> }

type Props = {
  modo: 'nueva' | 'reagendar'
  solicitudId?: string
  citaId?: string
  /** Cita cancelada que se reemplaza (R-35: la nueva lleva `reagendada_de`). */
  reagendadaDe?: string
  /** B1: descripción de la tarea de reagendar que se puede completar al guardar. */
  tareaReagendar?: string
  abogados: { id: string; nombre: string }[]
  abogadoInicial?: string | null
  /** Fecha y hora actuales de la cita que se reagenda o a la que se asigna abogado. */
  actual?: { fecha: string; hora: string } | null
  hoy: string
  duracionMin: number
  volverHref: string
}

/** Sitio que reserva el recuadro de horas mientras no llega el horario del abogado. */
const RESERVA_INICIAL = 20
const fmtFechaCorta = (f: string) => f.split('-').reverse().join('/')
const sumarMinutos = (hora: string, n: number) => {
  const [h, m] = hora.split(':').map(Number)
  const t = h * 60 + m + n
  return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}

/**
 * Agendar o reagendar: abogado → día (calendario del mes) → «Verificar horarios» → hora. Las horas se piden
 * en el momento de verificar y se descartan al cambiar de día o de abogado, así nunca se agenda con las de
 * otro. Ante un 409 se refrescan las horas del día sin perder lo escrito. La duración es fija.
 */
export default function AgendarCitaForm({
  modo, solicitudId, citaId, reagendadaDe, tareaReagendar, abogados, abogadoInicial, actual, hoy, duracionMin, volverHref,
}: Props) {
  const router = useRouter()
  const [abogado, setAbogado] = useState(abogadoInicial ?? abogados[0]?.id ?? '')
  const [mes, setMes] = useState(hoy.slice(0, 7))
  const [cargado, setCargado] = useState<MesCargado | null>(null)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [dia, setDia] = useState<string | null>(null)
  const [turnos, setTurnos] = useState<Turno[] | null>(null)
  const [verificando, setVerificando] = useState(false)
  const [errorVerificar, setErrorVerificar] = useState<string | null>(null)
  const [hora, setHora] = useState<string | null>(null)
  const [mensaje, setMensaje] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [completarTarea, setCompletarTarea] = useState(true)
  const [error, setError] = useState<{ texto: string; enlace?: string } | null>(null)

  // Cada petición lleva un número: una respuesta atrasada (otro mes, día o abogado) se descarta.
  const turnoMes = useRef(0)
  const turnoDia = useRef(0)
  const clave = `${abogado}|${mes}`
  const actualizado = cargado?.clave === clave ? cargado : null

  const pedir = useCallback(async (abogadoId: string, desde: string, hasta: string) => {
    const p = new URLSearchParams({ abogado_id: abogadoId, desde, hasta, duracion: String(duracionMin) })
    if (citaId) p.set('excluir', citaId)
    try {
      const res = await fetch(`/api/admin/crm/disponibilidad?${p}`, { cache: 'no-store' })
      const cuerpo = await res.json().catch(() => ({}))
      if (!res.ok) return { error: typeof cuerpo.error === 'string' ? cuerpo.error : 'No se pudo cargar la disponibilidad.' }
      return { disp: cuerpo as Disponibilidad }
    } catch {
      return { error: 'No se pudo conectar. Inténtalo de nuevo.' }
    }
  }, [citaId, duracionMin])

  const cargarMes = useCallback(async () => {
    if (!abogado) return
    const n = ++turnoMes.current
    setErrorCarga(null)
    const { primero, ultimo } = limitesMes(mes)
    const r = await pedir(abogado, primero < hoy ? hoy : primero, ultimo)
    if (n !== turnoMes.current) return
    if (!r.disp) { setErrorCarga(r.error); return }
    setCargado({ clave: `${abogado}|${mes}`, disp: r.disp, dias: new Map(r.disp.dias.map((d) => [d.fecha, d])) })
  }, [abogado, mes, hoy, pedir])

  useEffect(() => { void cargarMes() }, [cargarMes])

  /** Oculta las horas: hay que volver a verificar. */
  const olvidarHoras = useCallback(() => {
    turnoDia.current++
    setTurnos(null)
    setHora(null)
    setVerificando(false)
    setErrorVerificar(null)
  }, [])

  // Si el día elegido no tiene horas libres con este abogado, se deselecciona.
  useEffect(() => {
    if (!dia || !actualizado || dia.slice(0, 7) !== mes || turnos) return
    if (!actualizado.dias.get(dia)?.horas.length) setDia(null)
  }, [actualizado, dia, mes, turnos])

  /** Refleja en el calendario lo último que se supo de un día. */
  function anotarDia(d: DiaDisponible) {
    setCargado((prev) => (prev?.dias.has(d.fecha) ? { ...prev, dias: new Map(prev.dias).set(d.fecha, d) } : prev))
  }

  async function verificar() {
    if (!dia) return
    olvidarHoras()
    const n = turnoDia.current
    setVerificando(true)
    const r = await pedir(abogado, dia, dia)
    if (n !== turnoDia.current) return
    setVerificando(false)
    const nuevo = r.disp?.dias[0]
    if (!nuevo) { setErrorVerificar(r.error ?? 'Este abogado aún no tiene horario configurado.'); return }
    anotarDia(nuevo)
    setTurnos(nuevo.turnos)
  }

  async function guardar(fechaFinal: string, horaFinal: string) {
    setGuardando(true)
    // Al salir de la página el botón sigue en «Guardando…» hasta que cambie.
    let saliendo = false
    setError(null)
    try {
      const res = modo === 'nueva'
        ? await fetch('/api/admin/crm/citas', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ solicitud_id: solicitudId, abogado_id: abogado, fecha: fechaFinal, hora: horaFinal, mensaje, reagendada_de: reagendadaDe, completar_tarea: !!tareaReagendar && completarTarea }),
        })
        : await fetch(`/api/admin/crm/citas/${citaId}`, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accion: 'reprogramar', abogado_id: abogado, fecha: fechaFinal, hora: horaFinal }),
        })
      const cuerpo = await res.json().catch(() => ({}))
      if (!res.ok) {
        const texto = typeof cuerpo.error === 'string' ? cuerpo.error : 'No se pudo guardar la cita.'
        if (res.status === 409 && (cuerpo.codigo === 'HORA_OCUPADA' || cuerpo.datos?.dias)) {
          // Horas actualizadas de ese día, sin perder abogado, día ni nota.
          const nuevo = (cuerpo.datos as Disponibilidad | null)?.dias[0]
          olvidarHoras()
          if (nuevo && nuevo.fecha === dia) { anotarDia(nuevo); setTurnos(nuevo.turnos) }
          else void cargarMes()
        }
        setError({ texto, enlace: cuerpo.codigo === 'CONTACTO_INCOMPLETO' ? cuerpo.datos?.editar : undefined })
        return
      }
      const sinCompletar = cuerpo.tarea_completada === false ? '&tarea=no_completada' : ''
      saliendo = true
      router.push(`${volverHref}${volverHref.includes('?') ? '&' : '?'}aviso=${modo === 'nueva' ? 'cita_agendada' : 'cita_reagendada'}${sinCompletar}`)
      router.refresh()
    } catch {
      setError({ texto: 'No se pudo conectar. Inténtalo de nuevo.' })
    } finally {
      if (!saliendo) setGuardando(false)
    }
  }

  if (abogados.length === 0) {
    return <Franja tipo="info">No hay abogados activos para agendar. Marca a una persona como abogado en su ficha del personal.</Franja>
  }

  const elegido = turnos && hora ? hora : null
  const resumen = !dia ? 'Falta elegir día y hora'
    : elegido ? `${diaLargo(dia)}, ${elegido} a ${sumarMinutos(elegido, duracionMin)}`
      : `${diaLargo(dia)}, falta elegir la hora`
  const sinHorario = actualizado && !actualizado.disp.configurado
  const aviso = errorCarga ?? errorVerificar ?? (sinHorario ? (
    <>
      Este abogado aún no tiene horario configurado.
      {actualizado.disp.horario_url && <> <Link href={actualizado.disp.horario_url} className="focus-gold text-gold underline underline-offset-2">Configurar su horario</Link></>}
    </>
  ) : verificando ? 'Verificando…'
    : !actualizado ? 'Cargando disponibilidad…'
      : dia ? `Pulsa «Verificar horarios disponibles» para ver las horas libres del ${diaCorto(dia)}`
        : 'Elige un día en el calendario y luego verifica los horarios disponibles')

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (dia && elegido) void guardar(dia, elegido) }} className="grid items-start gap-4 lg:grid-cols-2">
      <section aria-label="Abogado y día" className={TARJETA_COMPACTA}>
        <div className="mb-3 grid grid-cols-3 items-end gap-3 border-b border-[color:var(--crm-borde)] pb-3">
          <div className="col-span-2 min-w-0">
            <label htmlFor="ac-abogado" className={CLASE_ETIQUETA}>1. Abogado</label>
            <select id="ac-abogado" value={abogado} onChange={(e) => { setAbogado(e.target.value); olvidarHoras() }} className={CAMPO}>
              {abogados.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
            </select>
          </div>
          <div>
            <p className={CLASE_ETIQUETA}>Duración</p>
            <p className="flex h-11 items-center font-montserrat text-sm text-text-light">{duracionMin} minutos</p>
          </div>
        </div>
        <CalendarioMes mes={mes} hoy={hoy} dias={actualizado?.dias ?? null} elegido={dia}
          onElegir={(f) => { if (f !== dia) { setDia(f); olvidarHoras() } }} onMes={setMes} />
        <button type="button" className={`${BOTON_CONTORNO} mt-3`} disabled={!dia || verificando} onClick={() => void verificar()}>
          {verificando ? 'Verificando…' : dia ? `Verificar horarios disponibles del ${diaCorto(dia)}` : 'Elige un día para verificar horarios'}
        </button>
        {errorCarga && <button type="button" className={`${BOTON_SECUNDARIO} mt-2 w-full`} onClick={() => void cargarMes()}>Reintentar la carga</button>}
      </section>

      <div className="min-w-0 space-y-4">
        <HorasDelDia fecha={dia} turnos={turnos} reserva={cargado?.disp.turnos_max || RESERVA_INICIAL}
          hora={hora} onElegir={setHora} duracionMin={duracionMin} mensaje={aviso} />

        <section aria-labelledby="ac-confirmar" className={`${TARJETA_COMPACTA} space-y-2`}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2 id="ac-confirmar" className="font-montserrat text-xs font-medium uppercase tracking-wide text-text-muted">4. Confirmar</h2>
            <p aria-live="polite" className="font-montserrat text-sm font-semibold text-[color:var(--crm-texto)]">{resumen}</p>
          </div>
          {actual && (
            <p className="text-right font-montserrat text-xs text-[color:var(--crm-texto-sec)]">Antes: {fmtFechaCorta(actual.fecha)} {actual.hora}</p>
          )}

          {modo === 'nueva' && (
            <div>
              <label htmlFor="ac-mensaje" className="mb-1 block font-montserrat text-xs text-text-muted">Nota para la cita (opcional)</label>
              <textarea id="ac-mensaje" value={mensaje} onChange={(e) => setMensaje(e.target.value)} rows={2} maxLength={1000}
                placeholder="Qué debe traer el cliente, temas a tratar…" className={`${CLASE_INPUT} block resize-y`} />
            </div>
          )}

          {tareaReagendar && (
            <label className="flex items-start gap-2 font-montserrat text-xs text-text-light">
              <input type="checkbox" checked={completarTarea} onChange={(e) => setCompletarTarea(e.target.checked)} className="mt-0.5 accent-gold" />
              <span>Completar la tarea: «{tareaReagendar}»</span>
            </label>
          )}

          {error && (
            <Franja tipo="error">
              {error.texto}
              {error.enlace && <> <Link href={error.enlace} className="focus-gold underline underline-offset-2">Editar la ficha del contacto</Link></>}
            </Franja>
          )}

          {modo === 'reagendar' && actual && (
            <button type="button" disabled={guardando || !abogado} onClick={() => void guardar(actual.fecha, actual.hora)} className={`${BOTON_SECUNDARIO} w-full`}>
              Mantener fecha y hora con este abogado
            </button>
          )}
          <div className="flex flex-wrap justify-end gap-3">
            <Link href={volverHref} className={BOTON_SECUNDARIO}>Volver</Link>
            <button type="submit" disabled={!dia || !elegido || guardando} className={BOTON_PRIMARIO}>
              {guardando ? 'Guardando…' : modo === 'nueva' ? 'Agendar cita' : 'Guardar nueva fecha'}
            </button>
          </div>
        </section>
      </div>
    </form>
  )
}
