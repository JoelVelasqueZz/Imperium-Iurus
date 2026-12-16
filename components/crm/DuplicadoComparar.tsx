'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import CabeceraPagina from '@/components/crm/CabeceraPagina'
import PanelAccion from '@/components/crm/PanelAccion'
import Franja from '@/components/crm/Franja'
import { formatoFechaHora } from '@/components/crm/formato'
import { BOTON_SECUNDARIO, CLASE_ETIQUETA, CLASE_INPUT } from '@/components/crm/estilos'
import { ETIQUETA_IDENTIFICACION, etiquetaDe } from '@/lib/crm/etiquetas'
import { useAviso } from '@/components/crm/AvisosProvider'

export type FichaComparar = {
  id: string
  nombre: string
  tipo: string
  tipo_identificacion: string | null
  identificacion: string | null
  telefono: string | null
  correo: string | null
  ciudad: string | null
  etapa_relacion: string
  created_at: string
  solicitudes: number
  fusionado_en: string | null
}

type Props = {
  parId: string
  estado: string
  coincidencia: string
  puedeResolver: boolean
  a: FichaComparar
  b: FichaComparar
  etapas: Record<string, string>
  /** Ficha que se propone conservar. */
  preferida: string
}

const FILAS: { etiqueta: string; valor: (f: FichaComparar, etapas: Record<string, string>) => string }[] = [
  { etiqueta: 'Tipo', valor: (f) => (f.tipo === 'empresa' ? 'Empresa' : 'Persona') },
  { etiqueta: 'Identificación', valor: (f) => (f.identificacion ? `${etiquetaDe(ETIQUETA_IDENTIFICACION, f.tipo_identificacion)} ${f.identificacion}`.trim() : '—') },
  { etiqueta: 'Teléfono', valor: (f) => f.telefono ?? '—' },
  { etiqueta: 'Correo', valor: (f) => f.correo ?? '—' },
  { etiqueta: 'Ciudad', valor: (f) => f.ciudad ?? '—' },
  { etiqueta: 'Etapa', valor: (f, e) => e[f.etapa_relacion] ?? f.etapa_relacion },
  { etiqueta: 'Solicitudes', valor: (f) => String(f.solicitudes) },
  { etiqueta: 'Alta', valor: (f) => formatoFechaHora(f.created_at) },
]

type Accion = 'fusionar' | 'descartar' | null

export default function DuplicadoComparar({ parId, estado, coincidencia, puedeResolver, a, b, etapas, preferida }: Props) {
  const router = useRouter()
  const [conserva, setConserva] = useState<string>(preferida)
  const [accion, setAccion] = useState<Accion>(null)
  const [motivo, setMotivo] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [errorMotivo, setErrorMotivo] = useState<string | null>(null)
  const avisar = useAviso()

  const fichaConservada = conserva === a.id ? a : b
  const fichaFusionada = conserva === a.id ? b : a

  function abrir(x: Accion) { setAccion(x); setMotivo(''); setError(null); setErrorMotivo(null) }

  async function ejecutar() {
    if (!accion) return
    setGuardando(true); setError(null); setErrorMotivo(null)
    let saliendo = false
    try {
      const url = `/api/admin/crm/duplicados/${parId}/${accion === 'fusionar' ? 'fusionar' : 'descartar'}`
      const res = await fetch(url, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(accion === 'fusionar' ? { conserva, motivo } : { motivo }),
      })
      const datos = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (datos.campos?.motivo) setErrorMotivo(datos.campos.motivo)
        else setError(typeof datos.error === 'string' ? datos.error : 'No se pudo completar la acción.')
        if (res.status === 409) router.refresh()
        return
      }
      saliendo = true
      avisar.exito(accion === 'fusionar' ? 'Fichas fusionadas.' : 'Par descartado: son personas distintas.')
      router.push('/admin/crm/duplicados')
    } catch {
      setError('No se pudo conectar con el servidor.')
    } finally {
      if (!saliendo) setGuardando(false)
    }
  }

  const resuelto = estado !== 'pendiente'

  return (
    <div className="space-y-6 px-6 pb-16 pt-8">
      <CabeceraPagina
        volver={{ href: '/admin/crm/duplicados', etiqueta: 'Duplicados' }}
        titulo="Comparar fichas"
        subtitulo={`Coincidencia: ${coincidencia === 'correo' ? 'mismo correo' : coincidencia === 'telefono' ? 'mismo teléfono' : 'mismo nombre'}`}
      />

      {estado !== 'pendiente' && <Franja tipo="info">Este par ya fue resuelto ({estado}).</Franja>}

      <fieldset disabled={resuelto || !puedeResolver} className="min-w-0 border-0 p-0">
        <legend className="sr-only">Elige la ficha que se conserva</legend>
        <div className="grid gap-4 md:grid-cols-2">
          {[a, b].map((f) => (
            <div key={f.id} className={`border bg-card-bg p-5 ${conserva === f.id && !resuelto ? 'border-gold' : 'border-border'}`}>
              <label className="flex items-center gap-3 font-montserrat text-xs text-text-light">
                <input
                  type="radio" name="conserva" value={f.id} checked={conserva === f.id}
                  onChange={() => setConserva(f.id)} className="focus-gold h-4 w-4 accent-gold"
                />
                <span className="font-montserrat text-sm font-semibold text-[color:var(--crm-texto)]">{f.nombre}</span>
                <span className="text-text-muted">{resuelto ? (f.fusionado_en ? '(fusionada)' : '') : conserva === f.id ? '(se conserva)' : '(se fusiona)'}</span>
              </label>
              <dl className="mt-4 space-y-2 font-montserrat text-xs">
                {FILAS.map((fila) => (
                  <div key={fila.etiqueta} className="grid grid-cols-[110px_1fr] gap-3">
                    <dt className="text-xs uppercase tracking-wide text-text-muted">{fila.etiqueta}</dt>
                    <dd className="min-w-0 truncate text-text-light" title={fila.valor(f, etapas)}>{fila.valor(f, etapas)}</dd>
                  </div>
                ))}
              </dl>
              <Link href={`/admin/crm/contactos/${f.id}`} className="focus-gold mt-4 inline-block font-montserrat text-xs text-gold hover:underline">Ver ficha</Link>
            </div>
          ))}
        </div>
      </fieldset>

      {!resuelto && puedeResolver && !accion && (
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => abrir('fusionar')} className={BOTON_SECUNDARIO}>Fusionar fichas</button>
          <button type="button" onClick={() => abrir('descartar')} className={BOTON_SECUNDARIO}>No son la misma persona</button>
        </div>
      )}
      {!resuelto && !puedeResolver && (
        <Franja tipo="info">Solo Dirección y coordinación pueden fusionar o descartar duplicados.</Franja>
      )}

      {accion && (
        <PanelAccion
          titulo={accion === 'fusionar' ? 'Fusionar fichas' : 'Descartar posible duplicado'}
          delicada guardando={guardando} error={error}
          etiquetaGuardar={accion === 'fusionar' ? 'Fusionar' : 'Descartar'}
          resumen={accion === 'fusionar'
            ? <>Se conserva <strong>{fichaConservada.nombre}</strong>. Las solicitudes, actividades y vínculos de <strong>{fichaFusionada.nombre}</strong> pasan a la ficha conservada y esa ficha queda como fusionada (no se borra nada). No se puede deshacer desde aquí.</>
            : 'El par se marca como descartado y no volverá a proponerse.'}
          onGuardar={ejecutar}
          onCancelar={() => setAccion(null)}
        >
          <div>
            <label htmlFor="dup-motivo" className={CLASE_ETIQUETA}>Motivo (obligatorio)</label>
            <textarea id="dup-motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={2} maxLength={500} className={CLASE_INPUT}
              aria-invalid={errorMotivo ? true : undefined} aria-describedby={errorMotivo ? 'dup-motivo-error' : undefined} />
            {errorMotivo && <p id="dup-motivo-error" className="mt-1 font-montserrat text-xs text-red-400">{errorMotivo}</p>}
          </div>
        </PanelAccion>
      )}
    </div>
  )
}
