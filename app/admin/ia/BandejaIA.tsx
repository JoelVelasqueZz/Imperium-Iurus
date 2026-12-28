'use client'

import { useState } from 'react'
import {
  ACTUACION_LABEL, ESTADO_LABEL, ESTADOS_MENSAJE, TIPOS_ACTUACION, URGENCIA_LABEL, URGENCIAS,
  type EstadoMensaje, type MensajeProcesado, type Revision, type TipoActuacion, type Urgencia,
} from '@/lib/ia'

export type AreaOpcion = { id: string; nombre: string }

const ESTADO_STYLES: Record<EstadoMensaje, string> = {
  pendiente_clasificacion: 'border-zinc-500/50 bg-zinc-500/10 text-zinc-400',
  clasificado: 'border-sky-500/50 bg-sky-500/10 text-sky-400',
  confirmado: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400',
  corregido: 'border-yellow-500/50 bg-yellow-500/10 text-yellow-400',
  rechazado: 'border-red-500/50 bg-red-500/10 text-red-400',
}

const BOTON = 'border px-3 py-1.5 text-xs uppercase tracking-widest transition-colors disabled:opacity-40'
const BOTON_DORADO = `${BOTON} border-gold/40 text-gold hover:border-gold hover:bg-gold/10`
const CAMPO = 'mt-1 w-full border border-border bg-primary px-3 py-2 text-sm text-text-light focus:border-gold focus:outline-none'

function fmtFecha(iso: string) {
  return new Date(iso).toLocaleString('es-EC', { timeZone: 'America/Guayaquil', dateStyle: 'short', timeStyle: 'short' })
}

type Respuesta = { data?: MensajeProcesado; yaExistia?: boolean; error?: string; issues?: Record<string, string[]> }

async function enviar(url: string, method: string, cuerpo: unknown): Promise<Respuesta> {
  try {
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
    const json = (await res.json().catch(() => ({}))) as Respuesta
    if (res.ok && json.data) return json
    return { error: Object.values(json.issues ?? {}).flat()[0] ?? json.error ?? 'No se pudo guardar.' }
  } catch {
    return { error: 'Sin conexión. Intente de nuevo.' }
  }
}

export default function BandejaIA({ mensajes: inicial, areas }: { mensajes: MensajeProcesado[]; areas: AreaOpcion[] }) {
  const [previo, setPrevio] = useState(inicial)
  const [mensajes, setMensajes] = useState(inicial)
  const [estado, setEstado] = useState<EstadoMensaje | 'todos'>('todos')
  const [area, setArea] = useState('')
  const [urgencia, setUrgencia] = useState('')

  if (inicial !== previo) {
    setPrevio(inicial)
    setMensajes(inicial)
  }

  // Se filtra por la etiqueta de la persona y, si aún no la hay, por la de la IA
  const porClasificacion = mensajes.filter(
    (m) =>
      (!area || (m.humana_area_id ?? m.ia_area_id) === area) &&
      (!urgencia || (m.humana_urgencia ?? m.ia_urgencia) === urgencia),
  )
  const visibles = estado === 'todos' ? porClasificacion : porClasificacion.filter((m) => m.estado === estado)

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {(['todos', ...ESTADOS_MENSAJE] as const).map((e) => (
          <button type="button" key={e} onClick={() => setEstado(e)} aria-pressed={estado === e}
            className={`rounded-full border px-4 py-1.5 font-montserrat text-xs uppercase tracking-widest transition-colors ${estado === e ? 'border-gold bg-gold text-primary' : 'border-gold/30 text-gold/70 hover:border-gold hover:text-gold'}`}>
            {e === 'todos' ? 'Todos' : ESTADO_LABEL[e]} ({e === 'todos' ? porClasificacion.length : porClasificacion.filter((m) => m.estado === e).length})
          </button>
        ))}
      </div>
      <div className="mb-6 flex flex-wrap gap-3">
        <label className="min-w-0 flex-1 text-xs text-text-muted sm:max-w-md">
          Área
          <select value={area} onChange={(e) => setArea(e.target.value)} className={CAMPO}>
            <option value="">Todas las áreas</option>
            {areas.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
          </select>
        </label>
        <label className="text-xs text-text-muted">
          Urgencia
          <select value={urgencia} onChange={(e) => setUrgencia(e.target.value)} className={CAMPO}>
            <option value="">Todas</option>
            {URGENCIAS.map((u) => <option key={u} value={u}>{URGENCIA_LABEL[u]}</option>)}
          </select>
        </label>
      </div>

      {visibles.length === 0 ? (
        <p className="py-16 text-center text-text-muted">
          {mensajes.length === 0 ? 'Todavía no ha llegado ningún mensaje.' : 'Ningún mensaje coincide con los filtros.'}
        </p>
      ) : (
        <ul className="space-y-2">
          {visibles.map((m) => (
            <Mensaje key={m.id} mensaje={m} areas={areas}
              onCambio={(nuevo) => setMensajes((prev) => prev.map((x) => (x.id === nuevo.id ? nuevo : x)))} />
          ))}
        </ul>
      )}
    </div>
  )
}

function Mensaje({ mensaje: m, areas, onCambio }: { mensaje: MensajeProcesado; areas: AreaOpcion[]; onCambio: (m: MensajeProcesado) => void }) {
  const [abierto, setAbierto] = useState(false)
  const [panel, setPanel] = useState<'corregir' | 'evento' | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')

  async function guardar(url: string, method: string, cuerpo: unknown) {
    setGuardando(true)
    setError('')
    const r = await enviar(url, method, cuerpo)
    setGuardando(false)
    if (!r.data) {
      setError(r.error ?? 'No se pudo guardar.')
      return
    }
    setPanel(null)
    setAviso(r.yaExistia ? 'El evento ya estaba en el calendario. Revise que la fecha y la hora sean correctas.' : '')
    onCambio(r.data)
  }
  const revisar = (revision: Revision) => guardar(`/api/admin/ia/${m.id}`, 'PATCH', revision)

  const revisado = m.estado === 'confirmado' || m.estado === 'corregido'
  const nombreArea = (id: string | null) => areas.find((a) => a.id === id)?.nombre ?? '—'

  return (
    <li className="border border-border bg-card-bg">
      <div className="flex flex-wrap items-start justify-between gap-3 p-4">
        <div className="min-w-0 flex-1">
          <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-widest ${ESTADO_STYLES[m.estado]}`}>
            {ESTADO_LABEL[m.estado]}
          </span>
          <p className="mt-2 break-words font-cinzel text-base font-semibold text-text-light">{m.asunto || '(sin asunto)'}</p>
          <p className="break-words text-sm text-text-muted">
            {m.remitente_nombre && `${m.remitente_nombre}, `}{m.remitente_correo}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <time dateTime={m.recibido_at} className="text-xs text-text-muted">{fmtFecha(m.recibido_at)}</time>
          <button type="button" onClick={() => setAbierto((v) => !v)} aria-expanded={abierto} className={BOTON_DORADO}>
            {abierto ? 'Ocultar' : 'Ver mensaje'}
          </button>
        </div>
      </div>

      {abierto && (
        <p className="max-h-96 overflow-y-auto whitespace-pre-wrap break-words border-t border-border bg-primary/40 px-4 py-3 text-sm leading-relaxed text-text-light">
          {m.cuerpo || '(sin texto)'}
        </p>
      )}

      <div className="space-y-3 border-t border-border px-4 py-3">
        {m.ia_area_id ? (
          <Etiqueta titulo={`Propuesta de la IA${m.ia_confianza == null ? '' : ` (${Math.round(m.ia_confianza * 100)} % de confianza)`}`}
            area={nombreArea(m.ia_area_id)} urgencia={m.ia_urgencia} actuacion={m.ia_tipo_actuacion} audiencia={m.ia_es_audiencia} />
        ) : (
          <p className="text-sm text-text-muted">La IA todavía no lo ha clasificado. Puede clasificarlo a mano.</p>
        )}
        {m.estado === 'corregido' && (
          <Etiqueta titulo="Clasificación corregida" area={nombreArea(m.humana_area_id)} urgencia={m.humana_urgencia}
            actuacion={m.humana_tipo_actuacion} audiencia={m.humana_es_audiencia} />
        )}
        {m.ia_audiencia && (m.humana_es_audiencia ?? m.ia_es_audiencia) && <DatosDeAudiencia mensaje={m} />}

        {m.evento_google_id ? (
          <p className="text-sm text-emerald-400">
            Evento creado en el calendario.{' '}
            {m.evento_url && <a href={m.evento_url} target="_blank" rel="noopener noreferrer" className="underline">Abrir evento</a>}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {m.estado === 'clasificado' && (
              <button type="button" disabled={guardando} onClick={() => revisar({ accion: 'confirmar' })}
                className={`${BOTON} border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/10`}>Confirmar</button>
            )}
            <button type="button" disabled={guardando} aria-expanded={panel === 'corregir'}
              onClick={() => { setError(''); setPanel(panel === 'corregir' ? null : 'corregir') }} className={BOTON_DORADO}>
              {m.ia_area_id ? 'Corregir' : 'Clasificar'}
            </button>
            {m.estado !== 'rechazado' && (
              <button type="button" disabled={guardando} onClick={() => revisar({ accion: 'rechazar' })}
                title="No es una solicitud para la firma (publicidad, spam u otro)"
                className={`${BOTON} border-red-500/50 text-red-400 hover:bg-red-500/10`}>Rechazar</button>
            )}
            {revisado && m.humana_es_audiencia && (
              <button type="button" disabled={guardando} aria-expanded={panel === 'evento'}
                onClick={() => { setError(''); setPanel(panel === 'evento' ? null : 'evento') }}
                className={`${BOTON} border-gold bg-gold text-primary hover:bg-gold-bright`}>Crear evento</button>
            )}
          </div>
        )}

        {panel === 'corregir' && <FormCorregir mensaje={m} areas={areas} guardando={guardando} onGuardar={revisar} />}
        {panel === 'evento' && (
          <FormEvento datos={m.ia_audiencia} guardando={guardando}
            onGuardar={(evento) => guardar(`/api/admin/ia/${m.id}/evento`, 'POST', evento)} />
        )}
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        {aviso && <p role="status" className="text-sm text-yellow-400">{aviso}</p>}
      </div>
    </li>
  )
}

function Etiqueta({ titulo, area, urgencia, actuacion, audiencia }: {
  titulo: string; area: string; urgencia: Urgencia | null; actuacion: TipoActuacion | null; audiencia: boolean | null
}) {
  return (
    <div>
      <p className="text-xs text-text-muted">{titulo}</p>
      <p className="text-sm text-text-light">
        {area}. Urgencia {urgencia ? URGENCIA_LABEL[urgencia].toLowerCase() : 'sin definir'}. {actuacion ? ACTUACION_LABEL[actuacion] : 'Actuación sin definir'}.
        {audiencia && <strong className="text-gold"> Es una audiencia.</strong>}
      </p>
    </div>
  )
}

function DatosDeAudiencia({ mensaje }: { mensaje: MensajeProcesado }) {
  const a = mensaje.ia_audiencia ?? {}
  const filas = [
    ['Fecha', a.fecha], ['Hora', a.hora], ['Proceso', a.numero_proceso],
    ['Unidad judicial', a.unidad_judicial], ['Modalidad', a.modalidad], ['Enlace', a.enlace],
  ].filter(([, valor]) => valor)
  if (filas.length === 0) return null
  return (
    <dl className="grid gap-x-6 gap-y-1 border-l-2 border-gold/50 pl-3 text-sm sm:grid-cols-2">
      {filas.map(([nombre, valor]) => (
        <div key={nombre} className="flex min-w-0 gap-2">
          <dt className="shrink-0 text-text-muted">{nombre}:</dt>
          <dd className="min-w-0 break-words text-text-light">{valor}</dd>
        </div>
      ))}
    </dl>
  )
}

function FormCorregir({ mensaje: m, areas, guardando, onGuardar }: {
  mensaje: MensajeProcesado; areas: AreaOpcion[]; guardando: boolean; onGuardar: (r: Revision) => void
}) {
  const [area, setArea] = useState(m.humana_area_id ?? m.ia_area_id ?? '')
  const [urgencia, setUrgencia] = useState<Urgencia>(m.humana_urgencia ?? m.ia_urgencia ?? 'media')
  const [actuacion, setActuacion] = useState<TipoActuacion>(m.humana_tipo_actuacion ?? m.ia_tipo_actuacion ?? 'asesoria')
  const [audiencia, setAudiencia] = useState(m.humana_es_audiencia ?? m.ia_es_audiencia ?? false)

  return (
    <form className="grid gap-3 border border-border bg-primary/40 p-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault()
        onGuardar({ accion: 'corregir', area_id: area, urgencia, tipo_actuacion: actuacion, es_audiencia: audiencia })
      }}>
      <label className="text-xs text-text-muted sm:col-span-2">
        Área
        <select required value={area} onChange={(e) => setArea(e.target.value)} className={CAMPO}>
          <option value="" disabled>Seleccione un área</option>
          {areas.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
        </select>
      </label>
      <label className="text-xs text-text-muted">
        Urgencia
        <select value={urgencia} onChange={(e) => setUrgencia(e.target.value as Urgencia)} className={CAMPO}>
          {URGENCIAS.map((u) => <option key={u} value={u}>{URGENCIA_LABEL[u]}</option>)}
        </select>
      </label>
      <label className="text-xs text-text-muted">
        Tipo de actuación
        <select value={actuacion} onChange={(e) => setActuacion(e.target.value as TipoActuacion)} className={CAMPO}>
          {TIPOS_ACTUACION.map((t) => <option key={t} value={t}>{ACTUACION_LABEL[t]}</option>)}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm text-text-light">
        <input type="checkbox" checked={audiencia} onChange={(e) => setAudiencia(e.target.checked)} className="accent-gold" />
        Es una audiencia
      </label>
      <div className="sm:text-right">
        <button type="submit" disabled={guardando} className={`${BOTON} border-gold bg-gold text-primary`}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </form>
  )
}

function FormEvento({ datos, guardando, onGuardar }: {
  datos: MensajeProcesado['ia_audiencia']; guardando: boolean
  onGuardar: (e: { titulo: string; fecha: string; hora: string; duracion: number; enlace?: string }) => void
}) {
  return (
    <form className="grid gap-3 border border-border bg-primary/40 p-4 sm:grid-cols-3"
      onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        const enlace = String(f.get('enlace')).trim()
        onGuardar({
          titulo: String(f.get('titulo')), fecha: String(f.get('fecha')), hora: String(f.get('hora')),
          duracion: Number(f.get('duracion')), ...(enlace && { enlace }),
        })
      }}>
      <label className="text-xs text-text-muted sm:col-span-3">
        Título (sin nombres ni número de proceso)
        <input name="titulo" required minLength={3} maxLength={80} defaultValue="Audiencia" className={CAMPO} />
      </label>
      <label className="text-xs text-text-muted">
        Fecha
        <input name="fecha" type="date" required defaultValue={datos?.fecha ?? ''} className={CAMPO} />
      </label>
      <label className="text-xs text-text-muted">
        Hora
        <input name="hora" type="time" required defaultValue={datos?.hora?.slice(0, 5) ?? ''} className={CAMPO} />
      </label>
      <label className="text-xs text-text-muted">
        Duración (minutos)
        <input name="duracion" type="number" required min={15} max={480} defaultValue={60} className={CAMPO} />
      </label>
      <label className="text-xs text-text-muted sm:col-span-3">
        Enlace (opcional)
        <input name="enlace" type="url" defaultValue={datos?.enlace ?? ''} placeholder="https://" className={CAMPO} />
      </label>
      <p className="text-xs text-text-muted sm:col-span-2">Compruebe la fecha y la hora con el mensaje original.</p>
      <div className="sm:text-right">
        <button type="submit" disabled={guardando} className={`${BOTON} border-gold bg-gold text-primary`}>
          {guardando ? 'Creando…' : 'Crear en el calendario'}
        </button>
      </div>
    </form>
  )
}
