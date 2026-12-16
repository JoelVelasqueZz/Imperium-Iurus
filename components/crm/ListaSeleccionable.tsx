'use client'

import Esqueleto from '@/components/crm/Esqueleto'
import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Loader2, Plus, Search } from 'lucide-react'
import BarraAcciones from '@/components/crm/BarraAcciones'
import CabeceraPagina from '@/components/crm/CabeceraPagina'
import SelectorBuscable from '@/components/crm/SelectorBuscable'
import { BOTON_CABECERA_PRINCIPAL, BOTON_PRIMARIO } from '@/components/crm/estilos'

export type Columna<T> = {
  clave: string
  titulo: string
  /** Ancho fijo de la columna (p. ej. '22%' o '140px'): la tabla no se reacomoda. */
  ancho: string
  render: (fila: T) => React.ReactNode
  /** Texto completo para el `title` cuando el contenido se corta. */
  texto?: (fila: T) => string
  /** Con `hrefDe`, el contenido de esta columna es el enlace al registro. Por defecto, la primera. */
  principal?: boolean
  /** El contenido nunca se recorta ni se parte (p. ej. el código de una solicitud). Dar a la columna ancho en px. */
  noCortar?: boolean
  /** 'baja': se oculta cuando la tabla mide menos de 760 px (ver app/admin/crm/crm.css). */
  prioridad?: 'baja'
  /** El texto sigue en una segunda línea antes de cortarse. */
  dosLineas?: boolean
  /** Alinea a la derecha, con cifras tabulares. */
  derecha?: boolean
  /** La celda reparte su contenido libremente (varias líneas, sin recorte). */
  libre?: boolean
  /** Solo apariencia 'tarjeta': se oculta por debajo de 1100 px de ventana. */
  soloAncho?: boolean
}

export type FiltroDef = {
  nombre: string
  etiqueta: string
  /** 'vistas': pastillas sobre el buscador; sus contadores salen de `conteos` en la respuesta. */
  tipo: 'select' | 'date' | 'text' | 'vistas'
  opciones?: { valor: string; etiqueta: string }[]
  /** Opciones que dependen de otros filtros (p. ej. los estados de la vista activa). */
  opcionesSegun?: (valores: Record<string, string>) => { valor: string; etiqueta: string }[]
  /** Filtros que se vacían al cambiar este. */
  limpia?: string[]
  /** Solo apariencia 'tarjeta': texto sin selección («Urgencia: todas»). */
  textoTodas?: string
  /**
   * Valor con el que abre el filtro cuando la lista ya lo aplica por defecto (p. ej. «pendiente»). Con él no hay
   * opción vacía: así no existe un «Todos» que en realidad muestre otra cosa.
   */
  porDefecto?: string
}

/** Más de 8 opciones: el selector trae buscador. */
const OPCIONES_CON_BUSCADOR = 8

export type ContextoAcciones = {
  recargar: () => void
  limpiarSeleccion: () => void
  /** Abre un registro mostrando el indicador de carga mientras llega la página. */
  abrir: (href: string) => void
}

type Props<T> = {
  titulo: string
  /** Ruta que responde `{ items, siguienteCursor, total }`. */
  endpoint: string
  /** Parámetros que siempre se envían (p. ej. `validacion=true` en la bandeja de validación). */
  parametrosFijos?: Record<string, string>
  columnas: Columna<T>[]
  idDe: (fila: T) => string
  /** Ruta del registro (la misma que abre «Ver»). null: la fila no tiene enlace. Doble clic en la fila también la abre. */
  hrefDe?: (fila: T) => string | null
  /** Descripción de la fila seleccionada para la barra de acciones. */
  etiquetaSeleccion: (fila: T) => string
  singular: string
  plural: string
  /** El sustantivo es femenino («Selecciona una solicitud»). */
  femenino?: boolean
  buscador?: { placeholder: string }
  /** 'tarjeta': cabecera con total, filtros en una fila y tabla dentro de una tarjeta con su barra de selección. */
  apariencia?: 'tarjeta'
  filtros?: FiltroDef[]
  accionPrincipal?: { href: string; etiqueta: string }
  /** Solo los botones que el rol puede usar. No existe "Eliminar". */
  barraAcciones?: (seleccionada: T | null, ctx: ContextoAcciones) => React.ReactNode
  /** Panel de acción desplegado bajo la barra. */
  panel?: (seleccionada: T | null, ctx: ContextoAcciones) => React.ReactNode
  /** Sustituye la barra de acciones cuando los botones y sus paneles viven en un mismo componente (Tareas). */
  barraPropia?: (seleccionada: T | null, ctx: ContextoAcciones, pista: string) => React.ReactNode
  /** Franja de resultado (éxito o error) dentro de la página. */
  mensaje?: React.ReactNode
  vacio: React.ReactNode
  /** Se llama al cambiar la selección (para cerrar paneles abiertos). */
  onCambioSeleccion?: (id: string | null) => void
}

type Respuesta<T> = { items: T[]; siguienteCursor: string | null; total: number; conteos?: Record<string, number> }

const LIMITE = 30
const ESPERA_BUSCADOR_MS = 250

/** Patrón de listado obligatorio del CRM (sección 9.3). */
export default function ListaSeleccionable<T>({
  titulo, endpoint, parametrosFijos, columnas, idDe, hrefDe, etiquetaSeleccion, singular, plural, femenino = false, buscador, filtros = [],
  accionPrincipal, barraAcciones, barraPropia, panel, mensaje, vacio, onCambioSeleccion, apariencia,
}: Props<T>) {
  const tarjeta = apariencia === 'tarjeta'
  const params = useSearchParams()
  const router = useRouter()

  // Búsqueda y filtros viven en la URL: al volver desde un formulario se conservan.
  const [q, setQ] = useState(() => (params.get('q') ?? '').slice(0, 80))
  const [qAplicada, setQAplicada] = useState(q)
  const [valores, setValores] = useState<Record<string, string>>(() => {
    const ini: Record<string, string> = {}
    // Un valor de la URL que el filtro no ofrece se ignora (la dirección se limpia al reflejar los filtros).
    for (const f of filtros) {
      const v = params.get(f.nombre)
      const opciones = f.opcionesSegun?.(ini) ?? f.opciones
      const valido = v !== null && (
        f.tipo === 'date' ? /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))
          : f.tipo === 'text' || !opciones || opciones.some((o) => o.valor === v))
      ini[f.nombre] = valido ? v : (f.porDefecto ?? '')
    }
    return ini
  })

  const [items, setItems] = useState<T[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [total, setTotal] = useState(0)
  const [conteos, setConteos] = useState<Record<string, number> | null>(null)
  const [cargando, setCargando] = useState(true)
  /** Carga que reemplaza la lista (vista, filtro o búsqueda), no la del siguiente lote. */
  const [reiniciando, setReiniciando] = useState(true)
  const [navegando, iniciarNavegacion] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [seleccion, setSeleccion] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  const peticion = useRef(0)
  const centinela = useRef<HTMLDivElement>(null)

  // Espera ~250 ms tras la última tecla antes de consultar.
  useEffect(() => {
    const t = setTimeout(() => setQAplicada(q.trim()), ESPERA_BUSCADOR_MS)
    return () => clearTimeout(t)
  }, [q])

  const urlDe = useCallback((cursorActual: string | null) => {
    const p = new URLSearchParams(parametrosFijos)
    if (qAplicada) p.set('q', qAplicada)
    for (const [k, v] of Object.entries(valores)) if (v) p.set(k, v)
    p.set('limite', String(LIMITE))
    if (cursorActual) p.set('cursor', cursorActual)
    return `${endpoint}?${p.toString()}`
  }, [endpoint, parametrosFijos, qAplicada, valores])

  const cargar = useCallback(async (reiniciar: boolean, cursorActual: string | null) => {
    const token = ++peticion.current
    setCargando(true)
    setReiniciando(reiniciar)
    setError(null)
    try {
      const res = await fetch(urlDe(cursorActual), { cache: 'no-store' })
      const cuerpo = await res.json().catch(() => ({}))
      if (token !== peticion.current) return // llegó una respuesta más nueva
      if (!res.ok) {
        setError(typeof cuerpo.error === 'string' ? cuerpo.error : 'No se pudo cargar la lista.')
        if (reiniciar) { setItems([]); setCursor(null); setTotal(0) }
        return
      }
      const datos = cuerpo as Respuesta<T>
      setItems((previos) => (reiniciar ? datos.items : [...previos, ...datos.items]))
      setCursor(datos.siguienteCursor)
      setTotal(datos.total)
      if (datos.conteos) setConteos(datos.conteos)
    } catch {
      if (token === peticion.current) setError('No se pudo conectar con el servidor.')
    } finally {
      if (token === peticion.current) setCargando(false)
    }
  }, [urlDe])

  // Cambiar búsqueda o filtros (o recargar): reinicia la lista y limpia la selección.
  useEffect(() => {
    setSeleccion(null)
    onCambioSeleccion?.(null)
    void cargar(true, null)
    // Refleja búsqueda y filtros en la URL sin recargar la página.
    const p = new URLSearchParams()
    if (qAplicada) p.set('q', qAplicada)
    for (const [k, v] of Object.entries(valores)) if (v) p.set(k, v)
    const consulta = p.toString()
    window.history.replaceState(null, '', consulta ? `?${consulta}` : window.location.pathname)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qAplicada, valores, version])

  // Carga progresiva: al acercarse al final se trae el siguiente lote.
  const masRef = useRef<() => void>(() => {})
  masRef.current = () => {
    if (cursor && !cargando) void cargar(false, cursor)
  }
  useEffect(() => {
    const nodo = centinela.current
    if (!nodo) return
    const obs = new IntersectionObserver(
      (entradas) => { if (entradas.some((e) => e.isIntersecting)) masRef.current() },
      { rootMargin: '200px' },
    )
    obs.observe(nodo)
    return () => obs.disconnect()
  }, [])

  function alternar(id: string) {
    const nuevo = seleccion === id ? null : id
    setSeleccion(nuevo)
    onCambioSeleccion?.(nuevo)
  }

  const filaSeleccionada = items.find((f) => idDe(f) === seleccion) ?? null
  const hayFiltros = qAplicada !== '' || filtros.some((f) => (valores[f.nombre] ?? '') !== (f.porDefecto ?? ''))
  const columnaEnlace = hrefDe ? (columnas.find((c) => c.principal) ?? columnas[0]) : undefined
  const pista = `Selecciona ${femenino ? 'una' : 'un'} ${singular} para ver sus acciones`

  const abrir = (href: string) => iniciarNavegacion(() => router.push(href))
  const ocupado = tarjeta && (navegando || (cargando && reiniciando))

  const ctx: ContextoAcciones = {
    abrir,
    recargar: () => setVersion((v) => v + 1),
    limpiarSeleccion: () => { setSeleccion(null); onCambioSeleccion?.(null) },
  }

  const vistas = filtros.find((f) => f.tipo === 'vistas')
  const cambiar = (f: FiltroDef, v: string) =>
    setValores((x) => ({ ...x, [f.nombre]: v, ...Object.fromEntries((f.limpia ?? []).map((n) => [n, ''])) }))

  return (
    <div className={tarjeta ? 'mx-auto w-full max-w-[1168px]' : undefined}>
      {/* ── Parte superior: título, buscador, filtros y acciones ─────────── */}
      <div className="space-y-4 px-6 pb-4 pt-6">
        {tarjeta ? (
          <header className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-baseline gap-3.5">
              <h1 className="font-cinzel text-[30px] font-bold leading-tight tracking-wide text-[color:var(--crm-dorado)]">{titulo}</h1>
              {!cargando && !error && (
                <span className="font-montserrat text-sm text-[color:var(--crm-texto-sec)]">{total} {total === 1 ? singular : plural}</span>
              )}
            </div>
            {accionPrincipal && (
              <Link href={accionPrincipal.href} className={BOTON_CABECERA_PRINCIPAL}>
                <Plus size={16} strokeWidth={2.4} aria-hidden="true" />
                {accionPrincipal.etiqueta}
              </Link>
            )}
          </header>
        ) : (
          <CabeceraPagina
            titulo={titulo}
            accion={accionPrincipal && <Link href={accionPrincipal.href} className={BOTON_PRIMARIO}>{accionPrincipal.etiqueta}</Link>}
          />
        )}

        {vistas && (
          <div role="group" aria-label={vistas.etiqueta} className="flex flex-wrap gap-1.5">
            {[{ valor: '', etiqueta: 'Todas' }, ...(vistas.opciones ?? [])].map((o) => {
              const activa = (valores[vistas.nombre] ?? '') === o.valor
              const n = conteos === null ? null : o.valor ? (conteos[o.valor] ?? 0) : Object.values(conteos).reduce((a, b) => a + b, 0)
              return (
                <button
                  key={o.valor}
                  type="button"
                  aria-pressed={activa}
                  onClick={() => cambiar(vistas, o.valor)}
                  className={`focus-gold inline-flex h-9 items-center gap-2 rounded-full border px-3.5 font-montserrat text-[13px] font-semibold transition-colors ${
                    activa
                      ? 'border-[color:var(--crm-texto)] bg-[var(--crm-texto)] text-[color:var(--crm-sobre-dorado)]'
                      : 'border-[color:var(--crm-borde-fuerte)] text-[color:var(--crm-texto-2)] hover:border-[color:var(--crm-dorado)]'
                  }`}
                >
                  {o.etiqueta}
                  {n !== null && <span className={`text-xs ${activa ? 'text-[color:var(--crm-gris-azul)]' : 'text-[color:var(--crm-texto-sec)]'}`}>{n}</span>}
                </button>
              )
            })}
          </div>
        )}

        {(buscador || filtros.length > 0) && (
          <div className={`flex flex-wrap items-end ${tarjeta ? 'crm-filtros gap-2.5' : 'gap-3'}`}>
            {buscador && (
              <div className="relative min-w-[220px] flex-1">
                <label htmlFor="crm-buscar" className="sr-only">{tarjeta ? `Buscar ${plural}` : 'Buscar'}</label>
                <Search size={14} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  id="crm-buscar"
                  type="search"
                  value={q}
                  maxLength={80}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={buscador.placeholder}
                  className={tarjeta
                    ? 'focus-gold h-[42px] w-full rounded-[10px] border border-[color:var(--crm-borde-fuerte)] bg-[var(--crm-superficie-hundida)] pl-9 pr-3 font-montserrat text-sm text-[color:var(--crm-texto)] placeholder:text-[color:var(--crm-texto-sec)] focus:border-gold'
                    : 'focus-gold w-full border border-border bg-card-bg py-2.5 pl-9 pr-3 font-montserrat text-xs text-text-light placeholder-text-muted/80 focus:border-gold'}
                />
              </div>
            )}
            {filtros.filter((f) => f.tipo !== 'vistas').map((f) => (
              <div key={f.nombre}>
                {f.tipo === 'select' ? (
                  <>
                    {!tarjeta && <span aria-hidden="true" className="mb-1 block font-montserrat text-xs uppercase tracking-wide text-text-muted">{f.etiqueta}</span>}
                    <SelectorBuscable
                      compacto={!tarjeta}
                      barra={tarjeta}
                      prefijo={tarjeta ? f.etiqueta : undefined}
                      etiqueta={f.etiqueta}
                      valor={valores[f.nombre] ?? ''}
                      opciones={f.opcionesSegun?.(valores) ?? f.opciones ?? []}
                      textoTodas={f.textoTodas ?? 'Todos'}
                      sinTodas={f.porDefecto !== undefined}
                      buscable={(f.opciones?.length ?? 0) > OPCIONES_CON_BUSCADOR}
                      placeholderBusqueda={`Buscar ${f.etiqueta.toLowerCase()}`}
                      ancho={tarjeta ? undefined : 200}
                      onCambio={(v) => cambiar(f, v)}
                    />
                  </>
                ) : (
                  <>
                    <label htmlFor={`crm-f-${f.nombre}`} className="mb-1 block font-montserrat text-xs uppercase tracking-wide text-text-muted">
                      {f.etiqueta}
                    </label>
                    <input
                      id={`crm-f-${f.nombre}`}
                      type={f.tipo}
                      value={valores[f.nombre] ?? ''}
                      onChange={(e) => setValores((v) => ({ ...v, [f.nombre]: e.target.value }))}
                      className="focus-gold h-[38px] border border-border bg-card-bg px-3 font-montserrat text-xs text-text-light focus:border-gold"
                    />
                  </>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Barra de acciones (en 'tarjeta' va dentro de la tarjeta de la tabla) */}
        {tarjeta ? null : barraPropia ? barraPropia(filaSeleccionada, ctx, pista) : (
          <BarraAcciones seleccion={filaSeleccionada ? etiquetaSeleccion(filaSeleccionada) : null} pista={pista} femenino={femenino}>
            {barraAcciones?.(filaSeleccionada, ctx)}
          </BarraAcciones>
        )}

        {mensaje}
        {panel?.(filaSeleccionada, ctx)}
      </div>

      {/* ── Lista: se desplaza con la página; el encabezado queda fijo bajo la barra superior ── */}
      <div className="crm-lista px-6 pb-6">
        {/* Sin overflow oculto: el encabezado de la tabla debe poder quedar fijo al desplazar. */}
        <div className={tarjeta ? 'rounded-[14px] border border-[color:var(--crm-borde)] bg-[var(--crm-superficie)]' : undefined}>
        {tarjeta && (
          <div className="flex min-h-[56px] flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-t-[14px] border-b border-[color:var(--crm-borde)] bg-[var(--crm-superficie-hundida)] px-4 py-2">
            <p aria-live="polite" className="min-w-[8rem] flex-1 truncate font-montserrat text-[13px] text-[color:var(--crm-texto-2)]">
              {filaSeleccionada ? etiquetaSeleccion(filaSeleccionada) : pista}
            </p>
            {filaSeleccionada && <div className="flex flex-wrap gap-2">{barraAcciones?.(filaSeleccionada, ctx)}</div>}
            {/* El hueco existe siempre: el indicador no mueve nada. */}
            <span role="status" className="flex h-4 w-4 shrink-0 items-center justify-center">
              {ocupado && (
                <>
                  <Loader2 size={16} aria-hidden="true" className="animate-spin text-[color:var(--crm-dorado)]" />
                  <span className="sr-only">Cargando</span>
                </>
              )}
            </span>
          </div>
        )}
        <div className={tarjeta ? 'crm-tabla-caja rounded-b-[14px]' : 'contents'}>
        <table role="grid" aria-label={titulo} aria-busy={ocupado || undefined} className={`w-full border-collapse ${tarjeta ? `table-auto transition-opacity ${ocupado ? 'opacity-50' : ''}` : 'table-fixed'}`}>
          <thead className={`sticky top-14 z-10 ${tarjeta ? 'bg-[var(--crm-superficie)]' : 'bg-primary'}`}>
            <tr className="border-b border-border">
              {/* El ancho va en cada encabezado y no en un <col>: así una columna oculta no deja su hueco. */}
              {columnas.map((c) => (
                <th key={c.clave} scope="col" style={{ width: tarjeta ? (c.ancho === 'auto' ? '100%' : undefined) : c.ancho }} className={`${c.prioridad === 'baja' ? 'crm-prioridad-baja ' : ''}${c.soloAncho ? 'crm-solo-ancho ' : ''}whitespace-nowrap px-3 py-2.5 font-montserrat text-xs ${c.derecha ? 'text-right' : 'text-left'} ${tarjeta ? 'font-semibold text-[color:var(--crm-texto-sec)]' : 'font-medium uppercase tracking-wide text-text-muted'}`}>
                  {c.titulo}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((fila) => {
              const id = idDe(fila)
              const activa = id === seleccion
              const href = hrefDe?.(fila) ?? null
              return (
                <tr
                  key={id}
                  role="row"
                  tabIndex={0}
                  aria-selected={activa}
                  onClick={() => alternar(id)}
                  onDoubleClick={href ? () => abrir(href) : undefined}
                  onKeyDown={(e) => {
                    // Enter sobre el enlace de la celda es del enlace, no de la fila.
                    if (e.target !== e.currentTarget) return
                    // En 'tarjeta', Enter abre el registro y Espacio lo selecciona.
                    if (tarjeta && e.key === 'Enter' && href) { e.preventDefault(); abrir(href); return }
                    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternar(id) }
                  }}
                  className={`cursor-pointer outline-none transition-colors focus-visible:ring-1 focus-visible:ring-gold ${
                    tarjeta
                      ? `h-14 border-t border-[color:var(--crm-borde)] ${activa ? 'bg-[var(--crm-activo)] [&>td:first-child]:shadow-[inset_2px_0_0_var(--crm-dorado)]' : 'hover:bg-[var(--crm-activo)]'}`
                      : `border-b border-border/60 ${activa ? 'bg-gold/10' : 'hover:bg-white/5'}`
                  }`}
                >
                  {columnas.map((c) => (
                    <td
                      key={c.clave}
                      title={c.texto?.(fila)}
                      className={`px-3 py-3 font-montserrat ${tarjeta ? 'text-sm text-[color:var(--crm-texto-2)]' : 'text-xs text-text-light'} ${c.derecha ? 'text-right tabular-nums ' : ''}${c.soloAncho ? 'crm-solo-ancho ' : ''}${c.prioridad === 'baja' ? 'crm-prioridad-baja ' : ''}${c.dosLineas || c.libre ? 'whitespace-normal break-words' : 'whitespace-nowrap'} ${c.noCortar || c.dosLineas || c.libre ? '' : 'overflow-hidden text-ellipsis'}`}
                    >
                      {/* El recorte a dos líneas va en un bloque interior: en la celda no tiene efecto. */}
                      <div className={c.dosLineas ? 'line-clamp-2' : 'contents'}>
                        {href && c === columnaEnlace ? (
                          // Sin prefetch: ver un caso reservado queda en la bitácora y no debe registrarse por adelantado.
                          // El clic no selecciona la fila; Ctrl+clic abre otra pestaña como cualquier enlace.
                          <Link href={href} prefetch={false} onClick={(e) => e.stopPropagation()} className="focus-gold hover:text-gold hover:underline">
                            {c.render(fila)}
                          </Link>
                        ) : c.render(fila)}
                      </div>
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
        </div>
        </div>

        {error && (
          <p role="alert" className="mt-4 font-montserrat text-xs text-red-400">{error}</p>
        )}
        {!cargando && !error && items.length === 0 && (
          <div className="mt-8 text-center font-montserrat text-xs leading-relaxed text-text-muted">
            {hayFiltros ? 'Ningún resultado con esa búsqueda o esos filtros.' : vacio}
          </div>
        )}
        {cargando && (!tarjeta || items.length === 0) && (
          <Esqueleto etiqueta={`Cargando ${plural}`} cuantos={items.length === 0 ? 8 : 3} />
        )}
        <div ref={centinela} aria-hidden="true" className="h-px" />

        {items.length > 0 && (
          <p className={tarjeta ? 'mt-3 font-montserrat text-[13px] text-[color:var(--crm-texto-sec)]' : 'mt-3 font-montserrat text-xs text-text-muted'}>
            Mostrando {items.length}{tarjeta && items.length === total ? '' : ` de ${total}`} {total === 1 ? singular : plural}{tarjeta ? '.' : ''}
          </p>
        )}
      </div>
    </div>
  )
}
