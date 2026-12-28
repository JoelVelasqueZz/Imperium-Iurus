'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Franja from '@/components/crm/Franja'
import Interruptor from '@/components/crm/Interruptor'
import { AYUDA, BOTON_BARRA, BOTON_PRIMARIO, BOTON_SECUNDARIO, TARJETA, TITULO_TARJETA } from '@/components/crm/estilos'
import { useAviso } from '@/components/crm/AvisosProvider'
import {
  DIAS, DIAS_HABILES, escalaHorario, franjaAlEncender, franjaNueva, franjasDelDia, mayuscula, resumenHorario, tramo,
  type Escala, type FranjaHorario,
} from '@/components/crm/horario-vista'

type FranjaUI = FranjaHorario & { clave: number }
type CitaFuera = { id: string; fecha: string; hora: string; codigo: string | null; solicitud_id: string | null }
type Estado = { franjas: FranjaUI[]; atiende: Record<number, boolean> }

let siguienteClave = 1

function estadoDe(inicial: FranjaHorario[]): Estado {
  const franjas = inicial.map((f) => ({ dia_semana: f.dia_semana, hora_inicio: f.hora_inicio.slice(0, 5), hora_fin: f.hora_fin.slice(0, 5), clave: siguienteClave++ }))
  const atiende: Record<number, boolean> = {}
  for (const { dia } of DIAS) atiende[dia] = franjas.some((f) => f.dia_semana === dia)
  return { franjas, atiende }
}

// Columnas de cada fila: día, franjas y barra. Entre lg y xl la tarjeta es estrecha y la barra baja a otra línea.
const COLUMNAS = 'sm:grid-cols-[132px_auto_minmax(0,1fr)] lg:grid-cols-[132px_minmax(0,1fr)] xl:grid-cols-[132px_auto_minmax(0,1fr)]'
const BARRA_ABAJO = 'sm:col-span-1 lg:col-span-2 xl:col-span-1'
const CAMPO_HORA =
  'focus-gold h-11 w-[80px] rounded-md border border-border bg-primary px-2 font-montserrat text-sm text-text-light focus:border-gold [&::-webkit-calendar-picker-indicator]:hidden'

function Barra({ franjas, escala }: { franjas: FranjaHorario[]; escala: Escala }) {
  return (
    <div aria-hidden="true" className="relative h-2.5 w-full rounded-full bg-white/[0.08]">
      {franjas.map((f, i) => {
        const t = tramo(f, escala)
        return t && <span key={i} className="absolute top-0 h-full rounded-full bg-gold" style={{ left: `${t.izquierda}%`, width: `${t.ancho}%` }} />
      })}
    </div>
  )
}

/** Separación mínima entre horas: cabe la primera (alineada a la izquierda) junto a la siguiente, centrada. */
const SEPARACION_MARCAS_PX = 64

function Marcas({ escala }: { escala: Escala }) {
  const caja = useRef<HTMLDivElement>(null)
  const [ancho, setAncho] = useState(0)
  useEffect(() => {
    if (!caja.current) return
    const observador = new ResizeObserver(([e]) => setAncho(e.contentRect.width))
    observador.observe(caja.current)
    return () => observador.disconnect()
  }, [])
  // Se muestran las horas que caben (cada 2, 4, 6… horas), siempre en su posición sobre la barra.
  const separacion = ancho * ((escala.marcas[1]?.pct ?? 100) / 100)
  const cada = separacion > 0 ? Math.ceil(SEPARACION_MARCAS_PX / separacion) : 2
  return (
    <div ref={caja} aria-hidden="true" className="relative h-4 w-full">
      {escala.marcas.filter((_, i) => i % cada === 0).map((m) => (
        <span
          key={m.minuto}
          className="absolute top-0 font-montserrat text-xs tabular-nums text-text-muted"
          style={{
            left: `${m.pct}%`,
            transform: m.pct === 0 ? 'none' : m.pct === 100 ? 'translateX(-100%)' : 'translateX(-50%)',
          }}
        >
          {m.texto}
        </span>
      ))}
    </div>
  )
}

/**
 * Horario semanal de citas de un abogado: varias franjas por día (para dejar libre el almuerzo). Solo Dirección
 * edita (mismo PUT de siempre); el resto lo ve en solo lectura. Si el cambio deja citas activas fuera, se guarda
 * igual y se listan para reagendarlas.
 */
export default function HorarioEditor({ personalId, inicial, editable }: {
  personalId: string
  inicial: FranjaHorario[]
  editable: boolean
}) {
  const router = useRouter()
  const [guardado, setGuardado] = useState<FranjaHorario[]>(inicial)
  const [estado, setEstado] = useState<Estado>(() => estadoDe(inicial))
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [erroresDia, setErroresDia] = useState<Record<number, string[]>>({})
  const avisar = useAviso()
  // Solo para mostrar las citas que quedaron fuera del horario recién guardado.
  const [exito, setExito] = useState(false)
  const [fuera, setFuera] = useState<CitaFuera[]>([])

  // Lo que se enviaría al guardar: solo los días que atienden.
  const visibles = useMemo(
    () => estado.franjas.filter((f) => estado.atiende[f.dia_semana]),
    [estado],
  )
  const escala = useMemo(() => escalaHorario(visibles), [visibles])
  const resumen = resumenHorario(editable ? visibles : guardado)
  const lunesAtiende = estado.atiende[1] && franjasDelDia(visibles, 1).length > 0

  function tocar(nuevo: (e: Estado) => Estado) {
    setEstado(nuevo); setExito(false); setError(null); setErroresDia({})
  }

  const cambiar = (clave: number, campo: 'hora_inicio' | 'hora_fin', valor: string) =>
    tocar((e) => ({ ...e, franjas: e.franjas.map((f) => (f.clave === clave ? { ...f, [campo]: valor } : f)) }))

  function encender(dia: number, valor: boolean) {
    tocar((e) => {
      const franjas = e.franjas.some((f) => f.dia_semana === dia) || !valor
        ? e.franjas
        : [...e.franjas, { dia_semana: dia, ...franjaAlEncender(e.franjas.filter((f) => e.atiende[f.dia_semana])), clave: siguienteClave++ }]
      return { franjas, atiende: { ...e.atiende, [dia]: valor } }
    })
  }

  function agregar(dia: number) {
    tocar((e) => {
      const nueva = franjaNueva(franjasDelDia(e.franjas, dia))
      return nueva ? { ...e, franjas: [...e.franjas, { dia_semana: dia, ...nueva, clave: siguienteClave++ }] } : e
    })
  }

  const quitar = (clave: number) => tocar((e) => ({ ...e, franjas: e.franjas.filter((f) => f.clave !== clave) }))

  function copiarLunes() {
    tocar((e) => {
      const lunes = franjasDelDia(e.franjas, 1)
      const resto = e.franjas.filter((f) => !DIAS_HABILES.includes(f.dia_semana))
      const copias = DIAS_HABILES.flatMap((dia) => lunes.map((f) => ({ dia_semana: dia, hora_inicio: f.hora_inicio, hora_fin: f.hora_fin, clave: siguienteClave++ })))
      const atiende = { ...e.atiende }
      for (const dia of DIAS_HABILES) atiende[dia] = true
      return { franjas: [...resto, ...copias], atiende }
    })
  }

  function descartar() {
    setEstado(estadoDe(guardado)); setError(null); setErroresDia({}); setExito(false)
  }

  async function guardar() {
    setGuardando(true); setError(null); setErroresDia({}); setExito(false)
    const orden = DIAS.flatMap(({ dia }) => (estado.atiende[dia] ? franjasDelDia(estado.franjas, dia) : []))
    const cuerpoFranjas = orden.map(({ dia_semana, hora_inicio, hora_fin }) => ({ dia_semana, hora_inicio, hora_fin }))
    try {
      const res = await fetch(`/api/admin/crm/personal/${personalId}/horarios`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ franjas: cuerpoFranjas }),
      })
      const cuerpo = await res.json().catch(() => ({}))
      if (!res.ok) {
        // Los errores por campo llegan como «franjas.N.campo»: se muestran en la fila del día de la franja N.
        const porDia: Record<number, string[]> = {}
        let sinDia = false
        for (const [k, v] of Object.entries((cuerpo.campos ?? {}) as Record<string, string>)) {
          const m = /^franjas\.(\d+)\./.exec(k)
          const f = m ? orden[Number(m[1])] : undefined
          if (!f) { sinDia = true; continue }
          const posicion = franjasDelDia(orden, f.dia_semana).findIndex((x) => x.clave === f.clave) + 1
          const texto = `Franja ${posicion}: ${v}`
          porDia[f.dia_semana] = [...(porDia[f.dia_semana] ?? []), texto].filter((t, i, a) => a.indexOf(t) === i)
        }
        setErroresDia(porDia)
        const hayPorDia = Object.keys(porDia).length > 0
        setError(hayPorDia && !sinDia ? 'Revisa las franjas marcadas.' : typeof cuerpo.error === 'string' ? cuerpo.error : 'No se pudo guardar el horario.')
        return
      }
      setGuardado(cuerpoFranjas)
      setFuera((cuerpo.citas_fuera ?? []) as CitaFuera[])
      setExito(true)
      avisar.exito('Horario guardado.')
      router.refresh()
    } catch {
      setError('No se pudo conectar. Inténtalo de nuevo.')
    } finally {
      setGuardando(false)
    }
  }

  const escalaLectura = useMemo(() => escalaHorario(guardado), [guardado])
  const escalaVista = editable ? escala : escalaLectura

  return (
    <section aria-labelledby="titulo-horario" className={`${TARJETA} space-y-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="titulo-horario" className={TITULO_TARJETA}>Horario semanal de citas</h2>
          <p className={AYUDA}>{resumen}</p>
        </div>
        {editable && (
          <button type="button" onClick={copiarLunes} disabled={!lunesAtiende || guardando} className={`${BOTON_BARRA} shrink-0`}>
            Copiar el lunes a los días hábiles
          </button>
        )}
      </div>

      {!editable && <p className="font-montserrat text-xs text-text-muted">Solo Dirección modifica el horario.</p>}

      <div>
        <ul className="divide-y divide-white/[0.08]">
          {DIAS.map(({ dia, nombre }, indice) => {
            const atiende = editable ? estado.atiende[dia] : guardado.some((f) => f.dia_semana === dia)
            const del: (FranjaHorario & { clave?: number })[] = editable ? franjasDelDia(estado.franjas, dia) : franjasDelDia(guardado, dia)
            const nueva = editable && atiende ? franjaNueva(del) : null
            const errores = erroresDia[dia] ?? []
            return (
              <li key={dia} className={`grid grid-cols-1 items-start gap-x-4 gap-y-3 py-3 ${COLUMNAS}`}>
                {/* a) Día y «Atiende». */}
                <div className="flex min-h-11 items-center gap-3">
                  {editable && (
                    <Interruptor activo={atiende} onCambiar={(x) => encender(dia, x)} etiquetaAccesible={`Atiende el ${nombre}`} deshabilitado={guardando} />
                  )}
                  <span className={`font-montserrat text-sm ${atiende ? 'text-text-light' : 'text-text-muted'}`}>{mayuscula(nombre)}</span>
                </div>

                {/* b) Franjas. */}
                <div className="min-w-0">
                  {!atiende ? (
                    <p className="flex min-h-11 items-center font-montserrat text-sm text-text-muted">No atiende</p>
                  ) : editable ? (
                    <div className="flex items-start gap-2">
                      <div className="space-y-2">
                        {del.map((f, i) => (
                          <div key={f.clave} className="flex items-center gap-2">
                            <input
                              type="time" step={900} value={f.hora_inicio} aria-label={`Desde, ${nombre}, franja ${i + 1}`}
                              onChange={(e) => cambiar(f.clave!, 'hora_inicio', e.target.value)} className={CAMPO_HORA}
                            />
                            <span className="font-montserrat text-xs text-text-muted">a</span>
                            <input
                              type="time" step={900} value={f.hora_fin} aria-label={`Hasta, ${nombre}, franja ${i + 1}`}
                              onChange={(e) => cambiar(f.clave!, 'hora_fin', e.target.value)} className={CAMPO_HORA}
                            />
                            {del.length > 1 && (
                              <button
                                type="button" onClick={() => quitar(f.clave!)} aria-label={`Quitar franja ${i + 1} del ${nombre}`}
                                className="focus-gold flex h-10 w-8 items-center justify-center rounded-md text-lg leading-none text-text-muted hover:text-gold"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                      <button
                        type="button" onClick={() => agregar(dia)} disabled={!nueva}
                        aria-label={`Agregar franja el ${nombre}`} title={nueva ? undefined : 'No queda tiempo libre en el día'}
                        className="focus-gold flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border text-lg leading-none text-text-light transition-colors enabled:hover:border-gold enabled:hover:text-gold disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                  ) : (
                    <div className="flex min-h-11 flex-col justify-center">
                      {del.map((f, i) => (
                        <p key={i} className="font-montserrat text-sm tabular-nums text-text-light">{f.hora_inicio} a {f.hora_fin}</p>
                      ))}
                    </div>
                  )}
                </div>

                {/* c) Barra (decorativa: las horas ya están en los campos). */}
                <div className={`relative min-w-0 ${BARRA_ABAJO}`}>
                  {/* La escala va en la columna de la barra (mismo ancho), solo en la primera fila. En el diseño de una
                      fila flota sobre ella para no bajar la barra; con la barra debajo de las franjas, va en el flujo. */}
                  {indice === 0 && <div className="sm:absolute sm:inset-x-0 sm:-top-3 lg:static xl:absolute"><Marcas escala={escalaVista} /></div>}
                  <div className="flex min-h-0 items-center sm:min-h-11 lg:min-h-0 xl:min-h-11">
                    <Barra franjas={atiende ? del : []} escala={escalaVista} />
                  </div>
                </div>

                {errores.length > 0 && (
                  <div className={`space-y-0.5 sm:col-span-3 lg:col-span-2 xl:col-span-3`}>
                    {errores.map((t) => <p key={t} className="font-montserrat text-xs text-red-400">{t}</p>)}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </div>

      {error && <Franja tipo="error">{error}</Franja>}
      {exito && fuera.length > 0 && (
        <Franja tipo="info">
          Estas citas activas quedaron fuera del horario y conviene reagendarlas:
          <ul className="mt-2 list-inside list-disc">
            {fuera.map((c) => (
              <li key={c.id}>
                {c.fecha} {c.hora}{c.codigo ? `, ${c.codigo}` : ''}{': '}
                <Link href={`/admin/crm/citas/${c.id}/reagendar`} className="focus-gold underline underline-offset-2">Reagendar</Link>
              </li>
            ))}
          </ul>
        </Franja>
      )}

      {editable && (
        <div className="flex flex-wrap justify-end gap-3 border-t border-white/[0.08] pt-5">
          <button type="button" onClick={descartar} disabled={guardando} className={BOTON_SECUNDARIO}>Descartar</button>
          <button type="button" onClick={() => void guardar()} disabled={guardando} className={BOTON_PRIMARIO}>
            {guardando ? 'Guardando…' : 'Guardar horario'}
          </button>
        </div>
      )}
    </section>
  )
}
