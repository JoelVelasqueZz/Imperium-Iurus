'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { FileText } from 'lucide-react'
import Franja from '@/components/crm/Franja'
import { BOTON_CABECERA, BOTON_CABECERA_PRINCIPAL, TARJETA_EJECUTIVA, TITULO_TARJETA_EJECUTIVA } from '@/components/crm/estilos'
import { useAviso } from '@/components/crm/AvisosProvider'

type Valores = Record<string, string | null>
type Campo = { clave: string; etiqueta: string; tipo?: 'date' | 'area'; max: number; ayuda?: string; ancho?: boolean }

const GRUPOS: { titulo: string; campos: Campo[] }[] = [
  { titulo: 'Proceso', campos: [
    { clave: 'numero_proceso', etiqueta: 'Número de proceso', max: 80, ayuda: 'Como figura en el sistema judicial (SATJE).' },
    { clave: 'autoridad', etiqueta: 'Autoridad', max: 200 },
  ] },
  { titulo: 'Partes', campos: [
    { clave: 'contraparte', etiqueta: 'Contraparte', max: 200, ayuda: 'Persona o empresa demandada.', ancho: true },
  ] },
  { titulo: 'Estado', campos: [
    { clave: 'etapa_procesal', etiqueta: 'Etapa procesal', max: 200 },
    { clave: 'estado_procesal', etiqueta: 'Estado procesal', max: 200 },
  ] },
  { titulo: 'Último acto', campos: [
    { clave: 'ultimo_acto_at', etiqueta: 'Fecha', tipo: 'date', max: 10 },
    { clave: 'ultimo_acto', etiqueta: 'Qué pasó', tipo: 'area', max: 1000, ancho: true },
  ] },
]
const CLAVES = GRUPOS.flatMap((g) => g.campos.map((c) => c.clave))

const ENTRADA =
  'focus-gold w-full min-w-0 rounded-lg border border-[color:var(--crm-borde-fuerte)] bg-[var(--crm-superficie-hundida)] px-3 font-montserrat text-sm text-[color:var(--crm-texto)] focus:border-2 focus:border-[color:var(--crm-dorado)]'
const SECUNDARIO = 'font-montserrat text-[13px] text-[color:var(--crm-texto-sec)]'

const mesCorto = new Intl.DateTimeFormat('es-EC', { timeZone: 'UTC', month: 'short' })
const fechaActualizado = new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', day: 'numeric', month: 'long', year: 'numeric' })

/** Expediente procesal (R-17: independiente del estado del caso). Editan D, C y el titular activo. */
export default function ExpedienteForm({ solicitudId, inicial, updatedAt, editable, editadoPor }: {
  solicitudId: string
  inicial: Valores
  updatedAt: string | null
  editable: boolean
  /** Quién hizo el último cambio, si consta en la bitácora. */
  editadoPor: string | null
}) {
  const router = useRouter()
  const [guardado, setGuardado] = useState<Valores>(inicial)
  const [valores, setValores] = useState<Valores>(inicial)
  const [version, setVersion] = useState(updatedAt)
  const [editando, setEditando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [campos, setCampos] = useState<Record<string, string>>({})
  const avisar = useAviso()

  function abrir() { setValores(guardado); setError(null); setCampos({}); setEditando(true) }

  async function guardar() {
    setGuardando(true)
    setError(null)
    setCampos({})
    try {
      const res = await fetch(`/api/admin/crm/solicitudes/${solicitudId}/expediente`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...valores, updated_at: version }),
      })
      const cuerpo = await res.json().catch(() => ({}))
      if (!res.ok) {
        setCampos(cuerpo.campos ?? {})
        setError(typeof cuerpo.error === 'string' ? cuerpo.error : 'No se pudo guardar el expediente.')
        return
      }
      const nuevo: Valores = cuerpo.expediente ?? valores
      setGuardado(Object.fromEntries(CLAVES.map((c) => [c, nuevo[c] ?? null])))
      setVersion(cuerpo.expediente?.updated_at ?? version)
      setEditando(false)
      avisar.exito('Expediente guardado.')
      router.refresh()
    } catch {
      setError('No se pudo conectar. Inténtalo de nuevo.')
    } finally {
      setGuardando(false)
    }
  }

  if (editando && editable) {
    return (
      <form
        onSubmit={(e) => { e.preventDefault(); void guardar() }}
        aria-label="Expediente"
        className={TARJETA_EJECUTIVA}
      >
        <div className="divide-y divide-[color:var(--crm-borde)]">
          {GRUPOS.map((g) => (
            <fieldset key={g.titulo} className="grid gap-x-6 gap-y-3 py-5 first:pt-0 lg:grid-cols-[200px_minmax(0,1fr)]">
              <legend className="sr-only">{g.titulo}</legend>
              <p aria-hidden="true" className={TITULO_TARJETA_EJECUTIVA}>{g.titulo}</p>
              <div className="grid content-start gap-4 sm:grid-cols-2">
                {g.campos.map((c) => {
                  const id = `ex-${c.clave}`
                  const describe = [campos[c.clave] ? `${id}-error` : null, c.ayuda ? `${id}-ayuda` : null].filter(Boolean).join(' ') || undefined
                  const comun = {
                    id,
                    value: valores[c.clave] ?? '',
                    maxLength: c.max,
                    'aria-invalid': campos[c.clave] ? true : undefined,
                    'aria-describedby': describe,
                  }
                  const cambiar = (v: string) => setValores((x) => ({ ...x, [c.clave]: v }))
                  return (
                    <div key={c.clave} className={c.ancho ? 'sm:col-span-2' : ''}>
                      <label htmlFor={id} className="mb-1.5 block font-montserrat text-[13px] text-[color:var(--crm-texto-2)]">{c.etiqueta}</label>
                      {c.tipo === 'area'
                        ? <textarea {...comun} rows={3} onChange={(e) => cambiar(e.target.value)} className={`${ENTRADA} py-2.5`} />
                        : <input {...comun} type={c.tipo ?? 'text'} onChange={(e) => cambiar(e.target.value)} className={`${ENTRADA} h-11`} />}
                      {campos[c.clave] && <p id={`${id}-error`} className="mt-1 font-montserrat text-xs text-[color:var(--crm-peligro)]">{campos[c.clave]}</p>}
                      {c.ayuda && <p id={`${id}-ayuda`} className="mt-1 font-montserrat text-xs text-[color:var(--crm-texto-sec)]">{c.ayuda}</p>}
                    </div>
                  )
                })}
              </div>
            </fieldset>
          ))}
        </div>
        {error && <Franja tipo="error">{error}</Franja>}
        <div className="mt-4 flex flex-wrap justify-end gap-2.5">
          <button type="button" onClick={() => setEditando(false)} disabled={guardando} className={BOTON_CABECERA}>Cancelar</button>
          {/* No usa el estilo que se atenúa con un formulario abierto: es el guardar de este formulario. */}
          <button type="submit" disabled={guardando} className={BOTON_CABECERA_PRINCIPAL.replace('crm-principal ', '')}>{guardando ? 'Guardando…' : 'Guardar expediente'}</button>
        </div>
      </form>
    )
  }

  if (!CLAVES.some((c) => guardado[c])) {
    return (
      <div className={`${TARJETA_EJECUTIVA} flex flex-col items-center gap-3 !py-12 text-center`}>
        <FileText size={28} aria-hidden="true" className="text-[color:var(--crm-dorado)]" />
        <h2 className={TITULO_TARJETA_EJECUTIVA}>Aún no hay expediente</h2>
        <p className={`max-w-[46ch] ${SECUNDARIO}`}>
          {editable
            ? 'Regístralo cuando exista un proceso judicial o administrativo: número, autoridad y en qué etapa va.'
            : 'Este caso aún no tiene datos procesales.'}
        </p>
        {editable && <button type="button" onClick={abrir} className={BOTON_CABECERA_PRINCIPAL}>Registrar expediente</button>}
      </div>
    )
  }

  const acto = guardado.ultimo_acto_at ? new Date(`${guardado.ultimo_acto_at.slice(0, 10)}T12:00:00Z`) : null
  const datos = [
    ['Autoridad', guardado.autoridad], ['Contraparte', guardado.contraparte], ['Etapa', guardado.etapa_procesal],
    ['Estado procesal', guardado.estado_procesal], ['Número', guardado.numero_proceso],
  ]
  return (
    <section className={`${TARJETA_EJECUTIVA} space-y-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className={`break-words ${TITULO_TARJETA_EJECUTIVA}`}>{guardado.numero_proceso ? `Proceso ${guardado.numero_proceso}` : 'Expediente'}</h2>
          {version && (
            <p className={`mt-1 ${SECUNDARIO}`}>Actualizado el {fechaActualizado.format(new Date(version))}{editadoPor ? ` por ${editadoPor}` : ''}</p>
          )}
        </div>
        {editable && <button type="button" onClick={abrir} className={BOTON_CABECERA}>Editar expediente</button>}
      </div>

      {(acto || guardado.ultimo_acto) && (
        <div className="flex items-start gap-4 rounded-[10px] bg-[var(--crm-superficie-hundida)] px-4 py-3.5">
          {acto && (
            <p className="shrink-0 text-center font-montserrat">
              <span className="block text-xs text-[color:var(--crm-texto-sec)]">{mesCorto.format(acto)} {acto.getUTCFullYear()}</span>
              <span className="block text-2xl font-bold leading-tight text-[color:var(--crm-dorado)]">{acto.getUTCDate()}</span>
            </p>
          )}
          <div className="min-w-0">
            <p className="font-montserrat text-xs text-[color:var(--crm-texto-sec)]">Último acto</p>
            <p className="mt-1 whitespace-pre-wrap break-words font-montserrat text-[15px] text-[color:var(--crm-texto)]">{guardado.ultimo_acto || 'Sin descripción'}</p>
          </div>
        </div>
      )}

      <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        {datos.map(([etiqueta, valor]) => (
          <div key={etiqueta} className="min-w-0">
            <dt className={SECUNDARIO}>{etiqueta}</dt>
            <dd className="mt-1 break-words font-montserrat text-sm text-[color:var(--crm-texto)]">{valor || '—'}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
