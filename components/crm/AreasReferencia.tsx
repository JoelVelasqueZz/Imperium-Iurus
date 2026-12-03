'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Franja from '@/components/crm/Franja'
import { AYUDA, BOTON_BARRA, BOTON_PRIMARIO, CAMPO, CLASE_ETIQUETA, TARJETA, TITULO_TARJETA } from '@/components/crm/estilos'

type Vinculo = { area_id: string; rol_referencia: string; competencia_acreditada: boolean }

type Props = {
  personalId: string
  catalogo: { id: string; nombre: string }[]
  catalogoDisponible: boolean
  iniciales: Vinculo[]
  /** Hoy Dirección y coordinación (las mismas que PUT /personal/[id]/areas). */
  editable: boolean
  /** Solo un abogado activo puede vincularse a un área (R-28). */
  puedeVincularse: boolean
}

const REFERENCIA: Record<string, string> = { titular: 'Titular de referencia', suplente: 'Suplente de referencia', miembro: 'Miembro' }
const OPCIONES = [
  { valor: 'titular', etiqueta: 'Titular' },
  { valor: 'suplente', etiqueta: 'Suplente' },
  { valor: 'miembro', etiqueta: 'Miembro' },
]

/**
 * Áreas de referencia de una persona. Agregar y Quitar guardan al momento con PUT /personal/[id]/areas,
 * enviando la lista completa resultante (con la competencia acreditada de cada área, para conservarla). Si la
 * base rechaza el cambio, se muestra su error y la lista queda como está en la base.
 */
export default function AreasReferencia({ personalId, catalogo, catalogoDisponible, iniciales, editable, puedeVincularse }: Props) {
  const router = useRouter()
  const [lista, setLista] = useState<Vinculo[]>(iniciales)
  const [nuevaArea, setNuevaArea] = useState('')
  const [nuevoRol, setNuevoRol] = useState('titular')
  const [confirmando, setConfirmando] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [exito, setExito] = useState<string | null>(null)

  const nombreArea = (id: string) => catalogo.find((a) => a.id === id)?.nombre ?? 'Área sin nombre en el catálogo'
  const ordenada = [...lista].sort((a, b) => nombreArea(a.area_id).localeCompare(nombreArea(b.area_id), 'es'))
  const disponibles = catalogo.filter((a) => !lista.some((v) => v.area_id === a.id))
  const sePuedeEditar = editable && puedeVincularse && catalogoDisponible

  async function guardar(nueva: { area_id: string; rol_referencia: string; competencia_acreditada?: boolean }[], textoExito: string) {
    setGuardando(true); setError(null); setExito(null)
    try {
      const res = await fetch(`/api/admin/crm/personal/${personalId}/areas`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ areas: nueva }),
      })
      const datos = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(typeof datos.error === 'string' ? datos.error : 'No se pudieron guardar las áreas.')
        // El guardado no es atómico: si la ruta devuelve el estado real, se muestra ese.
        const reales = datos.datos?.areas as Vinculo[] | undefined
        if (reales) setLista(reales)
        return false
      }
      setLista((datos.areas ?? []) as Vinculo[])
      setExito(textoExito)
      router.refresh()
      return true
    } catch {
      setError('No se pudo conectar con el servidor.')
      return false
    } finally {
      setGuardando(false)
    }
  }

  async function agregar(e: React.FormEvent) {
    e.preventDefault()
    if (!nuevaArea) { setError('Elige un área.'); return }
    const ok = await guardar(
      [...lista, { area_id: nuevaArea, rol_referencia: nuevoRol }],
      `${nombreArea(nuevaArea)} agregada.`,
    )
    if (ok) setNuevaArea('')
  }

  async function quitar(areaId: string) {
    const ok = await guardar(lista.filter((v) => v.area_id !== areaId), `${nombreArea(areaId)} quitada.`)
    if (ok) setConfirmando(null)
  }

  return (
    <section aria-labelledby="titulo-areas" className={`${TARJETA} space-y-5`}>
      <div>
        <h2 id="titulo-areas" className={TITULO_TARJETA}>Áreas de referencia</h2>
        <p className={AYUDA}>Ordenan las sugerencias de asignación. No dan acceso a ningún caso.</p>
      </div>

      {!puedeVincularse ? (
        <p className="font-montserrat text-sm text-text-muted">Solo un abogado activo puede vincularse a un área.</p>
      ) : (
        <>
          {error && <Franja tipo="error">{error}</Franja>}
          {exito && <Franja tipo="exito">{exito}</Franja>}

          {ordenada.length === 0 ? (
            <p className="font-montserrat text-sm text-text-muted">Sin áreas de referencia.</p>
          ) : (
            <ul className="divide-y divide-white/[0.08]">
              {ordenada.map((v) => {
                const nombre = nombreArea(v.area_id)
                const enConfirmacion = confirmando === v.area_id
                return (
                  <li key={v.area_id} className="py-3 first:pt-0">
                    <div className="flex min-w-0 items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-words font-montserrat text-sm text-text-light">{nombre}</p>
                        <p className={`mt-0.5 font-montserrat text-xs ${v.rol_referencia === 'miembro' ? 'text-text-muted' : 'text-gold'}`}>
                          {REFERENCIA[v.rol_referencia] ?? v.rol_referencia}{v.competencia_acreditada ? ', competencia acreditada' : ''}
                        </p>
                      </div>
                      {sePuedeEditar && !enConfirmacion && (
                        <button type="button" onClick={() => { setConfirmando(v.area_id); setError(null); setExito(null) }}
                          disabled={guardando} aria-label={`Quitar ${nombre}`} className={`${BOTON_BARRA} shrink-0`}>
                          Quitar
                        </button>
                      )}
                    </div>
                    {sePuedeEditar && enConfirmacion && (
                      <div role="group" aria-label={`Confirmar quitar ${nombre}`} className="mt-2 flex flex-wrap items-center gap-2 rounded-md bg-white/[0.04] px-3 py-2">
                        <span className="font-montserrat text-xs text-text-light">¿Quitar esta área?</span>
                        <button type="button" onClick={() => void quitar(v.area_id)} disabled={guardando} className={BOTON_BARRA}>
                          {guardando ? 'Quitando…' : 'Sí, quitar'}
                        </button>
                        <button type="button" onClick={() => setConfirmando(null)} disabled={guardando} className={BOTON_BARRA}>Cancelar</button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}

          {editable && !catalogoDisponible && (
            <Franja tipo="info">El catálogo de áreas de práctica aún no está disponible en este entorno, así que no se pueden vincular áreas.</Franja>
          )}

          {sePuedeEditar && (
            <form onSubmit={agregar} className="space-y-3 border-t border-white/[0.08] pt-5">
              <p className="font-montserrat text-sm font-semibold text-text-light">Agregar un área</p>
              <div>
                <label htmlFor="ar-area" className={CLASE_ETIQUETA}>Área</label>
                <select id="ar-area" value={nuevaArea} onChange={(e) => setNuevaArea(e.target.value)} disabled={disponibles.length === 0} className={CAMPO}>
                  <option value="">
                    {disponibles.length === 0 ? 'No quedan áreas disponibles' : `Elige un área (${disponibles.length} ${disponibles.length === 1 ? 'disponible' : 'disponibles'})`}
                  </option>
                  {disponibles.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                </select>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-[140px] flex-1">
                  <label htmlFor="ar-rol" className={CLASE_ETIQUETA}>Vínculo</label>
                  <select id="ar-rol" value={nuevoRol} onChange={(e) => setNuevoRol(e.target.value)} className={CAMPO}>
                    {OPCIONES.map((o) => <option key={o.valor} value={o.valor}>{o.etiqueta}</option>)}
                  </select>
                </div>
                <button type="submit" disabled={guardando || !nuevaArea} className={`${BOTON_PRIMARIO} h-11 py-0`}>
                  {guardando && !confirmando ? 'Agregando…' : 'Agregar'}
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </section>
  )
}
