'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { ArrowLeft, CalendarCheck, CalendarPlus, ExternalLink, Gavel, MailSearch, Siren } from 'lucide-react'
import { avisarPendientes } from '@/components/admin/AdminNav'
import EstadoVacio from '@/components/admin/ui/EstadoVacio'
import Filtros from '@/components/admin/ui/Filtros'
import FormularioVentana from '@/components/admin/ui/FormularioVentana'
import Insignia, { nombreEstado } from '@/components/admin/ui/Insignia'
import Button from '@/components/ui/Button'
import Campo, { MensajeError } from '@/components/ui/Campo'
import { fechaHora, fechaRelativa } from '@/lib/fechas'
import {
  ACTUACION_LABEL, ESTADOS_MENSAJE, TIPOS_ACTUACION, URGENCIA_LABEL, URGENCIAS,
  type EstadoMensaje, type MensajeProcesado, type Revision, type TipoActuacion, type Urgencia,
} from '@/lib/ia'

export type AreaOpcion = { id: string; nombre: string }

type Respuesta = { data?: MensajeProcesado; yaExistia?: boolean; error?: string; issues?: Record<string, string[]> }
type Guardar = (url: string, method: string, cuerpo: unknown) => Promise<void>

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

/** El correo abierto va en la dirección, para que Atrás del teléfono vuelva a la lista. */
function abrir(id: string | null, reemplazar = false) {
  const url = id ? `?id=${id}` : window.location.pathname
  window.history[reemplazar ? 'replaceState' : 'pushState'](null, '', url)
  window.scrollTo(0, 0)
}

const porRevisar = (m: MensajeProcesado) => m.estado === 'pendiente_clasificacion' || m.estado === 'clasificado'
// Vale la etiqueta de la persona y, si aún no la hay, la de la IA
const areaDe = (m: MensajeProcesado) => m.humana_area_id ?? m.ia_area_id
const urgenciaDe = (m: MensajeProcesado) => m.humana_urgencia ?? m.ia_urgencia

export default function BandejaIA({ mensajes: inicial, areas }: { mensajes: MensajeProcesado[]; areas: AreaOpcion[] }) {
  const elegido = useSearchParams().get('id')
  const [previo, setPrevio] = useState(inicial)
  const [mensajes, setMensajes] = useState(inicial)
  const [estado, setEstado] = useState<EstadoMensaje | 'todos'>('todos')
  const [area, setArea] = useState('')
  const [urgencia, setUrgencia] = useState('')

  if (inicial !== previo) {
    setPrevio(inicial)
    setMensajes(inicial)
  }

  if (mensajes.length === 0) {
    return <EstadoVacio icono={MailSearch} texto="Todavía no ha llegado ningún correo. Los que reciba el buzón de la firma aparecerán aquí para revisarlos." />
  }

  const nombreArea = (id: string | null) => areas.find((a) => a.id === id)?.nombre ?? 'Área sin definir'
  const porClasificacion = mensajes.filter((m) => (!area || areaDe(m) === area) && (!urgencia || urgenciaDe(m) === urgencia))
  const visibles = estado === 'todos' ? porClasificacion : porClasificacion.filter((m) => m.estado === estado)
  const abierto = mensajes.find((m) => m.id === elegido)
  // En escritorio siempre hay uno a la vista; en el teléfono, solo si se eligió.
  const detalle = abierto ?? visibles[0]

  // Al cambiar un filtro, en escritorio se muestra el primero de ese grupo.
  const filtrar = (cambio: () => void) => { cambio(); if (abierto) abrir(null, true) }
  const verTodos = () => filtrar(() => { setEstado('todos'); setArea(''); setUrgencia('') })

  return (
    <>
      <div className={`mb-6 space-y-4 ${abierto ? 'max-lg:hidden' : ''}`}>
        <Filtros
          etiqueta="Estado del correo"
          valor={estado}
          onChange={(e) => filtrar(() => setEstado(e))}
          opciones={[
            { valor: 'todos' as const, nombre: 'Todos', cantidad: porClasificacion.length },
            ...ESTADOS_MENSAJE.map((e) => ({ valor: e, nombre: nombreEstado(e), cantidad: porClasificacion.filter((m) => m.estado === e).length })),
          ]}
        />
        <div className="grid gap-4 sm:grid-cols-[minmax(0,24rem)_12rem]">
          <Campo etiqueta="Área">
            {(c) => (
              <select {...c} value={area} onChange={(e) => filtrar(() => setArea(e.target.value))}>
                <option value="">Todas las áreas</option>
                {areas.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
              </select>
            )}
          </Campo>
          <Campo etiqueta="Urgencia">
            {(c) => (
              <select {...c} value={urgencia} onChange={(e) => filtrar(() => setUrgencia(e.target.value))}>
                <option value="">Todas</option>
                {URGENCIAS.map((u) => <option key={u} value={u}>{URGENCIA_LABEL[u]}</option>)}
              </select>
            )}
          </Campo>
        </div>
      </div>

      <div className="lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start lg:gap-8">
        <div className={abierto ? 'hidden lg:block' : ''}>
          {visibles.length === 0 ? (
            <EstadoVacio icono={MailSearch} texto="Ningún correo coincide con los filtros." accion={<Button variant="secondary" compacto onClick={verTodos}>Ver todos</Button>} />
          ) : (
            <ul className="divide-y divide-linea overflow-hidden rounded-[10px] border border-linea bg-panel">
              {visibles.map((m) => {
                const activo = m.id === detalle?.id
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => abrir(m.id, !!abierto)}
                      aria-current={activo || undefined}
                      className={`block w-full px-4 py-3.5 text-left transition-colors hover:bg-texto/5 focus-visible:-outline-offset-2 ${activo ? 'lg:bg-texto/10' : ''}`}
                    >
                      <span className="flex items-baseline justify-between gap-3">
                        <span className={`truncate text-base text-texto ${porRevisar(m) ? 'font-bold' : 'font-medium'}`}>{m.remitente_nombre || m.remitente_correo}</span>
                        <span className="shrink-0 text-sm text-suave" suppressHydrationWarning>{fechaRelativa(m.recibido_at)}</span>
                      </span>
                      <span className="mt-0.5 line-clamp-2 break-words text-base text-suave">{m.asunto || '(sin asunto)'}</span>
                      <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <Insignia estado={m.estado} />
                        {urgenciaDe(m) === 'alta' && <UrgenciaAlta />}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {detalle && (
          <Detalle
            key={detalle.id}
            mensaje={detalle}
            areas={areas}
            nombreArea={nombreArea}
            visible={!!abierto}
            onCambio={(nuevo) => {
              setMensajes((prev) => prev.map((x) => (x.id === nuevo.id ? nuevo : x)))
              // Si deja de cumplir el filtro, sigue a la vista: así se puede crear el evento a continuación.
              if (!abierto) abrir(nuevo.id, true)
              avisarPendientes()
            }}
          />
        )}
      </div>
    </>
  )
}

function UrgenciaAlta() {
  return <span className="inline-flex items-center gap-1.5 text-sm font-bold text-texto"><Siren size={18} className="text-acento" aria-hidden="true" /> Urgencia alta</span>
}

function Detalle({ mensaje: m, areas, nombreArea, visible, onCambio }: {
  mensaje: MensajeProcesado
  areas: AreaOpcion[]
  nombreArea: (id: string | null) => string
  visible: boolean
  onCambio: (m: MensajeProcesado) => void
}) {
  const [ventana, setVentana] = useState<'corregir' | 'evento' | null>(null)
  const [guardando, setGuardando] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState('')

  const guardar: Guardar = async (url, method, cuerpo) => {
    setGuardando((cuerpo as Partial<Revision>).accion ?? 'evento')
    setError(null)
    setAviso('')
    const r = await enviar(url, method, cuerpo)
    setGuardando(null)
    if (!r.data) { setError(r.error ?? 'No se pudo guardar.'); return }
    setVentana(null)
    if (r.yaExistia) setAviso('El evento ya estaba en el calendario. Revise que la fecha y la hora sean correctas.')
    onCambio(r.data)
  }
  const revisar = (revision: Revision) => guardar(`/api/admin/ia/${m.id}`, 'PATCH', revision)
  const abrirVentana = (v: 'corregir' | 'evento') => { setError(null); setVentana(v) }

  const revisado = m.estado === 'confirmado' || m.estado === 'corregido'
  const ocupado = guardando !== null

  return (
    <article className={`lg:sticky lg:top-8 lg:block lg:rounded-[10px] lg:border lg:border-linea lg:bg-panel lg:p-6 ${visible ? '' : 'hidden'}`}>
      <Button variant="tertiary" compacto onClick={() => abrir(null)} className="-mt-2 mb-2 lg:hidden"><ArrowLeft size={18} aria-hidden="true" /> Volver a la lista</Button>
      <h2 className="break-words text-xl font-semibold text-texto">{m.asunto || '(sin asunto)'}</h2>
      <p className="mt-1 break-words text-base text-suave">{m.remitente_nombre && <>{m.remitente_nombre}<br /></>}{m.remitente_correo}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Insignia estado={m.estado} />
        <span className="text-sm text-suave">{fechaHora(m.recibido_at)}</span>
      </div>

      <p className="my-5 max-h-[28rem] max-w-[65ch] overflow-y-auto whitespace-pre-wrap break-words border-y border-linea py-5 text-base leading-relaxed text-texto">{m.cuerpo || '(sin texto)'}</p>

      <div className="space-y-5">
        {m.ia_area_id ? (
          <Clasificacion
            titulo="Propuesta de la IA"
            nota={m.ia_confianza == null ? undefined : `${Math.round(m.ia_confianza * 100)} % de confianza`}
            area={nombreArea(m.ia_area_id)} urgencia={m.ia_urgencia} actuacion={m.ia_tipo_actuacion} audiencia={m.ia_es_audiencia}
          />
        ) : !revisado && m.estado !== 'rechazado' && (
          <p className="text-base text-suave">La IA todavía no lo ha clasificado. Puede clasificarlo usted.</p>
        )}
        {m.estado === 'corregido' && (
          <Clasificacion titulo={m.ia_area_id ? 'Clasificación corregida' : 'Clasificación'} area={nombreArea(m.humana_area_id)}
            urgencia={m.humana_urgencia} actuacion={m.humana_tipo_actuacion} audiencia={m.humana_es_audiencia} />
        )}
        {m.ia_audiencia && (m.humana_es_audiencia ?? m.ia_es_audiencia) && <DatosDeAudiencia datos={m.ia_audiencia} />}
      </div>

      <div className="mt-6 border-t border-linea pt-5">
        {m.evento_google_id ? (
          <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-base font-semibold text-texto">
            <span className="inline-flex items-center gap-2"><CalendarCheck size={20} className="text-acento" aria-hidden="true" /> Evento creado en el calendario</span>
            {m.evento_url && <Button href={m.evento_url} target="_blank" rel="noopener noreferrer" variant="tertiary" compacto>Abrir evento <ExternalLink size={16} aria-hidden="true" /></Button>}
          </p>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            {m.estado === 'clasificado' && (
              <Button compacto disabled={ocupado} cargando={guardando === 'confirmar' && 'Guardando…'} onClick={() => revisar({ accion: 'confirmar' })}>Confirmar</Button>
            )}
            {revisado && m.humana_es_audiencia && (
              <Button compacto disabled={ocupado} onClick={() => abrirVentana('evento')}><CalendarPlus size={18} aria-hidden="true" /> Crear evento</Button>
            )}
            <Button variant={m.estado === 'pendiente_clasificacion' ? 'primary' : 'secondary'} compacto disabled={ocupado} onClick={() => abrirVentana('corregir')}>
              {m.ia_area_id || revisado ? 'Corregir' : 'Clasificar'}
            </Button>
            {m.estado !== 'rechazado' && (
              <Button variant="danger" compacto disabled={ocupado} cargando={guardando === 'rechazar' && 'Guardando…'} onClick={() => revisar({ accion: 'rechazar' })}>Rechazar</Button>
            )}
          </div>
        )}
        {porRevisar(m) && <p className="mt-3 text-sm text-suave">Rechace solo lo que no sea una solicitud para la firma, como publicidad o correo no deseado.</p>}
        {error && !ventana && <MensajeError className="!mt-3">{error}</MensajeError>}
        {aviso && <p role="status" className="mt-3 text-base font-semibold text-texto">{aviso}</p>}
      </div>

      {ventana === 'corregir' && <FormCorregir mensaje={m} areas={areas} guardando={ocupado} error={error} onGuardar={revisar} onClose={() => setVentana(null)} />}
      {ventana === 'evento' && (
        <FormEvento datos={m.ia_audiencia} guardando={ocupado} error={error} onClose={() => setVentana(null)}
          onGuardar={(evento) => guardar(`/api/admin/ia/${m.id}/evento`, 'POST', evento)} />
      )}
    </article>
  )
}

function Clasificacion({ titulo, nota, area, urgencia, actuacion, audiencia }: {
  titulo: string; nota?: string; area: string; urgencia: Urgencia | null; actuacion: TipoActuacion | null; audiencia: boolean | null
}) {
  return (
    <section>
      <h3 className="text-base font-semibold text-texto">{titulo}{nota && <span className="font-normal text-suave"> ({nota})</span>}</h3>
      <Datos filas={[
        ['Área', area],
        ['Urgencia', urgencia ? URGENCIA_LABEL[urgencia] : 'Sin definir'],
        ['Actuación', actuacion ? ACTUACION_LABEL[actuacion] : 'Sin definir'],
      ]} />
      {audiencia && <p className="mt-2 flex items-center gap-2 text-base font-bold text-texto"><Gavel size={18} className="text-acento" aria-hidden="true" /> Es una audiencia</p>}
    </section>
  )
}

function DatosDeAudiencia({ datos: a }: { datos: NonNullable<MensajeProcesado['ia_audiencia']> }) {
  const filas = ([
    ['Fecha', a.fecha], ['Hora', a.hora], ['Proceso', a.numero_proceso],
    ['Unidad judicial', a.unidad_judicial], ['Modalidad', a.modalidad], ['Enlace', a.enlace],
  ] as const).flatMap(([nombre, valor]) => (valor ? [[nombre, valor] as [string, string]] : []))
  if (filas.length === 0) return null
  return (
    <section>
      <h3 className="text-base font-semibold text-texto">Datos de la audiencia <span className="font-normal text-suave">(compruébelos con el correo)</span></h3>
      <Datos filas={filas} />
    </section>
  )
}

function Datos({ filas }: { filas: [string, string][] }) {
  return (
    <dl className="mt-1.5 space-y-1 text-base">
      {filas.map(([nombre, valor]) => (
        <div key={nombre} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-3">
          <dt className="text-suave">{nombre}</dt>
          <dd className="break-words text-texto">{valor}</dd>
        </div>
      ))}
    </dl>
  )
}

function FormCorregir({ mensaje: m, areas, guardando, error, onGuardar, onClose }: {
  mensaje: MensajeProcesado; areas: AreaOpcion[]; guardando: boolean; error: string | null
  onGuardar: (r: Revision) => void; onClose: () => void
}) {
  const [inicial] = useState(() => ({
    area_id: areaDe(m) ?? '',
    urgencia: urgenciaDe(m) ?? 'media',
    tipo_actuacion: m.humana_tipo_actuacion ?? m.ia_tipo_actuacion ?? 'asesoria',
    es_audiencia: m.humana_es_audiencia ?? m.ia_es_audiencia ?? false,
  }))
  const [form, setForm] = useState(inicial)
  const poner = (cambio: Partial<typeof form>) => setForm((p) => ({ ...p, ...cambio }))

  return (
    <FormularioVentana
      titulo={m.ia_area_id || m.humana_area_id ? 'Corregir clasificación' : 'Clasificar correo'}
      sucio={JSON.stringify(form) !== JSON.stringify(inicial)}
      guardando={guardando} error={error} accion="Guardar clasificación"
      onSubmit={() => onGuardar({ accion: 'corregir', ...form })} onClose={onClose}
    >
      <Campo etiqueta="Área">
        {(c) => (
          <select {...c} required value={form.area_id} onChange={(e) => poner({ area_id: e.target.value })}>
            <option value="" disabled>Seleccione un área</option>
            {areas.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
          </select>
        )}
      </Campo>
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo etiqueta="Urgencia">
          {(c) => (
            <select {...c} value={form.urgencia} onChange={(e) => poner({ urgencia: e.target.value as Urgencia })}>
              {URGENCIAS.map((u) => <option key={u} value={u}>{URGENCIA_LABEL[u]}</option>)}
            </select>
          )}
        </Campo>
        <Campo etiqueta="Tipo de actuación">
          {(c) => (
            <select {...c} value={form.tipo_actuacion} onChange={(e) => poner({ tipo_actuacion: e.target.value as TipoActuacion })}>
              {TIPOS_ACTUACION.map((t) => <option key={t} value={t}>{ACTUACION_LABEL[t]}</option>)}
            </select>
          )}
        </Campo>
      </div>
      <label className="flex min-h-11 items-center gap-3 text-base text-texto">
        <input type="checkbox" checked={form.es_audiencia} onChange={(e) => poner({ es_audiencia: e.target.checked })} className="h-5 w-5 accent-gold" />
        Es una audiencia
      </label>
    </FormularioVentana>
  )
}

type Evento = { titulo: string; fecha: string; hora: string; duracion: number; enlace?: string }

function FormEvento({ datos, guardando, error, onGuardar, onClose }: {
  datos: MensajeProcesado['ia_audiencia']; guardando: boolean; error: string | null
  onGuardar: (e: Evento) => void; onClose: () => void
}) {
  const [inicial] = useState(() => ({
    titulo: 'Audiencia', fecha: datos?.fecha ?? '', hora: datos?.hora?.slice(0, 5) ?? '', duracion: '60', enlace: datos?.enlace ?? '',
  }))
  const [form, setForm] = useState(inicial)
  const poner = (cambio: Partial<typeof form>) => setForm((p) => ({ ...p, ...cambio }))

  return (
    <FormularioVentana
      titulo="Crear evento en el calendario"
      sucio={JSON.stringify(form) !== JSON.stringify(inicial)}
      guardando={guardando} error={error} accion="Crear evento" onClose={onClose}
      onSubmit={() => {
        const { enlace, duracion, ...resto } = form
        onGuardar({ ...resto, duracion: Number(duracion), ...(enlace.trim() && { enlace: enlace.trim() }) })
      }}
    >
      <p className="text-base text-suave">Compruebe la fecha y la hora con el correo original antes de crear el evento.</p>
      <Campo etiqueta="Título" ayuda="Sin nombres ni número de proceso.">
        {(c) => <input {...c} required minLength={3} maxLength={80} value={form.titulo} onChange={(e) => poner({ titulo: e.target.value })} />}
      </Campo>
      <div className="grid gap-5 sm:grid-cols-3">
        <Campo etiqueta="Fecha">
          {(c) => <input {...c} type="date" required value={form.fecha} onChange={(e) => poner({ fecha: e.target.value })} />}
        </Campo>
        <Campo etiqueta="Hora">
          {(c) => <input {...c} type="time" required value={form.hora} onChange={(e) => poner({ hora: e.target.value })} />}
        </Campo>
        <Campo etiqueta="Minutos">
          {(c) => <input {...c} type="number" inputMode="numeric" required min={15} max={480} value={form.duracion} onChange={(e) => poner({ duracion: e.target.value })} />}
        </Campo>
      </div>
      <Campo etiqueta="Enlace" opcional>
        {(c) => <input {...c} type="url" inputMode="url" placeholder="https://" value={form.enlace} onChange={(e) => poner({ enlace: e.target.value })} />}
      </Campo>
    </FormularioVentana>
  )
}
