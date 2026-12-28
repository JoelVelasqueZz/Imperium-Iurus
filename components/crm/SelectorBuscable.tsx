'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'
import { coincidencia, filtrar } from '@/components/crm/selector-vista'

export type OpcionSelector = { valor: string; etiqueta: string }

type Props = {
  /** Nombre del filtro para lectores de pantalla («Área»). */
  etiqueta: string
  /** Valor elegido; '' es «todas». */
  valor: string
  opciones: OpcionSelector[]
  /** Primera opción, siempre visible y sin filtrar («Todas las áreas»). */
  textoTodas?: string
  placeholderBusqueda?: string
  buscable?: boolean
  /** Ancho del botón en px; el panel nunca es más angosto. Sin él, toma el de su texto (con `barra`). */
  ancho?: number
  /** Sin la opción «todas»: el valor siempre es una de `opciones` (filtros con un valor por defecto). */
  sinTodas?: boolean
  /** Variante de las barras de filtros de las listas: mismo alto y letra que los demás campos. */
  compacto?: boolean
  /** Variante de 42 px con esquinas redondeadas (lista de Solicitudes). */
  barra?: boolean
  /** Texto que antecede al valor elegido en el botón («Urgencia: Alta»). */
  prefijo?: string
  onCambio: (valor: string) => void
}

/** Resalta la parte que coincide con la búsqueda, con las tildes del texto original. */
function Resaltado({ texto, busqueda }: { texto: string; busqueda: string }) {
  const c = coincidencia(texto, busqueda)
  if (!c) return <>{texto}</>
  return (
    <>
      {texto.slice(0, c.inicio)}
      <span className="font-semibold text-gold">{texto.slice(c.inicio, c.fin)}</span>
      {texto.slice(c.fin)}
    </>
  )
}

/**
 * Selector con buscador (patrón combobox de WAI-ARIA). El foco queda en el buscador, o en la lista si
 * `buscable` es false, y la opción activa se indica con aria-activedescendant.
 *   - Botón: Enter, Espacio, flecha abajo o escribir una letra abren el panel.
 *   - Panel: flechas, Inicio, Fin, Enter para elegir, Escape (vuelve al botón), Tab o clic fuera cierran.
 * En móvil el panel toma el ancho del primer contenedor con `relative` por encima del selector.
 */
export default function SelectorBuscable({
  etiqueta, valor, opciones, textoTodas, placeholderBusqueda, buscable = true, ancho, sinTodas = false, compacto = false, barra = false, prefijo, onCambio,
}: Props) {
  const [abierto, setAbierto] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [activa, setActiva] = useState(0)
  const raiz = useRef<HTMLDivElement>(null)
  const boton = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const campo = useRef<HTMLInputElement>(null)
  const lista = useRef<HTMLUListElement>(null)
  const id = useId()
  const idLista = `${id}-lista`
  const idOpcion = (i: number) => `${id}-op-${i}`

  const todas: OpcionSelector = { valor: '', etiqueta: textoTodas ?? '' }
  const filtradas = filtrar(opciones, busqueda)
  const base = sinTodas ? [] : [todas]
  const visibles = [...base, ...filtradas]
  const elegida = opciones.find((o) => o.valor === valor) ?? (sinTodas ? (opciones[0] ?? todas) : todas)
  const primerResultado = base.length
  const indice = Math.min(activa, visibles.length - 1)

  const rotulo = prefijo && valor ? `${prefijo}: ${elegida.etiqueta}` : elegida.etiqueta

  function abrir(texto = '', inicial?: number) {
    const i = [...base, ...opciones].findIndex((o) => o.valor === elegida.valor)
    setBusqueda(texto)
    // Con texto ya escrito, la activa es el primer resultado; si no, la opción elegida.
    setActiva(inicial ?? (texto ? (filtrar(opciones, texto).length ? primerResultado : 0) : Math.max(0, i)))
    setAbierto(true)
  }

  /** `conFoco`: devuelve el foco al botón. La búsqueda se limpia siempre. */
  function cerrar(conFoco: boolean) {
    if (conFoco) boton.current?.focus()
    setAbierto(false)
    setBusqueda('')
  }

  function elegir(o: OpcionSelector) {
    cerrar(true)
    if (o.valor !== valor) onCambio(o.valor)
  }

  // Al abrir: foco en el buscador (o en la lista), clic fuera cierra y el panel no se sale por la derecha.
  useEffect(() => {
    if (!abierto) return
    const el = panel.current
    if (el && window.matchMedia('(min-width: 640px)').matches) {
      const sobra = el.getBoundingClientRect().right - (document.documentElement.clientWidth - 8)
      if (sobra > 0) el.style.marginLeft = `${-sobra}px`
    }
    ;(campo.current ?? lista.current)?.focus({ preventScroll: true })
    const fuera = (e: MouseEvent) => {
      if (raiz.current && !raiz.current.contains(e.target as Node)) { setAbierto(false); setBusqueda('') }
    }
    document.addEventListener('mousedown', fuera)
    return () => document.removeEventListener('mousedown', fuera)
  }, [abierto])

  // La opción activa siempre a la vista.
  useEffect(() => {
    if (abierto) document.getElementById(`${id}-op-${indice}`)?.scrollIntoView({ block: 'nearest' })
  }, [abierto, indice, id])

  function teclasBoton(e: React.KeyboardEvent) {
    if (abierto || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); abrir(); return }
    if (e.key.length === 1 && /[\p{L}\p{N}]/u.test(e.key)) {
      e.preventDefault()
      if (buscable) { abrir(e.key); return }
      // Sin buscador: la activa salta a la primera opción que empieza con esa letra.
      const i = opciones.findIndex((o) => coincidencia(o.etiqueta, e.key)?.inicio === 0)
      abrir('', i >= 0 ? i + base.length : undefined)
    }
  }

  function teclasPanel(e: React.KeyboardEvent) {
    // Mientras se compone una tilde, Enter y las flechas son del teclado, no del selector.
    if (e.nativeEvent.isComposing) return
    const mover = (i: number) => { e.preventDefault(); setActiva(Math.max(0, Math.min(visibles.length - 1, i))) }
    if (e.key === 'ArrowDown') mover(indice + 1)
    else if (e.key === 'ArrowUp') mover(indice - 1)
    else if (e.key === 'Home') mover(0)
    else if (e.key === 'End') mover(visibles.length - 1)
    else if (e.key === 'Enter' || (e.key === ' ' && !buscable)) { e.preventDefault(); elegir(visibles[indice]) }
    else if (e.key === 'Escape') { e.preventDefault(); cerrar(true) }
    // Sin preventDefault: el foco pasa al botón y desde ahí Tab sigue su camino.
    else if (e.key === 'Tab') cerrar(true)
  }

  return (
    <div ref={raiz} className="max-w-full shrink-0 sm:relative">
      <button
        ref={boton}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={abierto ? idLista : undefined}
        aria-label={prefijo ? (valor ? rotulo : elegida.etiqueta) : `${etiqueta}: ${elegida.etiqueta}`}
        title={rotulo}
        onClick={() => (abierto ? cerrar(true) : abrir())}
        onKeyDown={teclasBoton}
        style={{ width: ancho }}
        className={`focus-gold flex max-w-full items-center gap-2 pl-3 pr-2.5 text-left font-montserrat ${
          barra
            ? 'h-[42px] sm:max-w-[240px] rounded-[10px] border border-[color:var(--crm-borde-fuerte)] bg-[var(--crm-superficie-hundida)] text-sm text-[color:var(--crm-texto-2)] focus:border-gold'
            : compacto
            ? 'h-[38px] border border-border bg-card-bg text-xs text-text-light focus:border-gold'
            : 'h-10 rounded-md border border-[color:var(--crm-borde-fuerte)] bg-[var(--crm-superficie-hundida)] text-sm text-[color:var(--crm-texto-2)] focus:border-gold'
        }`}
      >
        <span className="min-w-0 flex-1 truncate">{rotulo}</span>
        <ChevronDown size={16} className="shrink-0" aria-hidden="true" />
      </button>

      {abierto && (
        <div
          ref={panel}
          className="absolute inset-x-0 z-40 mt-1 overflow-hidden rounded-md border border-[color:var(--crm-borde)] bg-[var(--crm-superficie)] shadow-xl shadow-black/40 sm:right-auto sm:top-full sm:w-max sm:min-w-full sm:max-w-[min(440px,calc(100vw-1rem))]"
        >
          {buscable && (
            <div className="flex items-center gap-2 border-b border-[color:var(--crm-borde)] px-3">
              <Search size={16} className="shrink-0 text-[color:var(--crm-texto-sec)]" aria-hidden="true" />
              <input
                ref={campo}
                type="text"
                role="combobox"
                aria-expanded="true"
                aria-controls={idLista}
                aria-activedescendant={idOpcion(indice)}
                aria-autocomplete="list"
                aria-label={placeholderBusqueda ?? `Buscar en ${etiqueta}`}
                placeholder={placeholderBusqueda}
                autoComplete="off"
                spellCheck={false}
                value={busqueda}
                onChange={(e) => {
                  setBusqueda(e.target.value)
                  setActiva(e.target.value.trim() && filtrar(opciones, e.target.value).length ? primerResultado : 0)
                }}
                onKeyDown={teclasPanel}
                // 16 px en móvil: con menos, iOS hace zoom al enfocar.
                className="h-10 w-0 min-w-0 flex-1 bg-transparent font-montserrat text-[16px] text-[color:var(--crm-texto-menu)] outline-none placeholder:text-[color:var(--crm-texto-sec)] sm:text-[14px]"
              />
            </div>
          )}
          <ul
            ref={lista}
            id={idLista}
            role="listbox"
            aria-label={etiqueta}
            tabIndex={-1}
            aria-activedescendant={buscable ? undefined : idOpcion(indice)}
            onKeyDown={buscable ? undefined : teclasPanel}
            className="max-h-[320px] overflow-y-auto py-1 outline-none [color-scheme:dark]"
          >
            {visibles.map((o, i) => (
              <li
                key={o.valor}
                id={idOpcion(i)}
                role="option"
                aria-selected={o.valor === elegida.valor}
                onMouseMove={() => setActiva(i)}
                // El foco no sale del buscador al hacer clic.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => elegir(o)}
                className={`flex cursor-pointer items-center gap-3 px-3 py-2 font-montserrat text-[14px] text-[color:var(--crm-texto-menu)] ${i === indice ? 'bg-[var(--crm-activo)]' : ''}`}
              >
                <span className="min-w-0 flex-1 break-words">
                  {o === todas ? o.etiqueta : <Resaltado texto={o.etiqueta} busqueda={busqueda} />}
                </span>
                {o.valor === elegida.valor && <Check size={16} className="shrink-0 text-gold" aria-hidden="true" />}
              </li>
            ))}
          </ul>
          <p role="status" className={busqueda.trim() && filtradas.length === 0 ? 'break-words px-3 pb-2 font-montserrat text-[14px] text-[color:var(--crm-texto-sec)]' : 'sr-only'}>
            {busqueda.trim() && filtradas.length === 0 ? `Sin resultados para «${busqueda.trim()}»` : ''}
          </p>
        </div>
      )}
    </div>
  )
}
