'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import ListaSeleccionable, { type Columna, type FiltroDef } from '@/components/crm/ListaSeleccionable'
import Franja from '@/components/crm/Franja'
import PanelAccion from '@/components/crm/PanelAccion'
import Indicador from '@/components/crm/Indicador'
import { formatoFechaHora } from '@/components/crm/formato'
import { BOTON_BARRA } from '@/components/crm/estilos'
import { useAviso } from '@/components/crm/AvisosProvider'

type FilaAviso = { id: string; tipo: string; titulo: string; url: string | null; leida_at: string | null; created_at: string }

/** Avisos sin leer: cuántos y la fecha del más reciente (lo que llegue después no se marca). */
type SinLeer = { total: number; hasta: string }

async function contarSinLeer(): Promise<SinLeer | null> {
  try {
    const res = await fetch('/api/admin/crm/notificaciones?leidas=false&limite=1', { cache: 'no-store' })
    if (!res.ok) return null
    const c = (await res.json()) as { total: number; items: FilaAviso[] }
    return c.total > 0 && c.items[0] ? { total: c.total, hasta: c.items[0].created_at } : null
  } catch {
    return null
  }
}

/** Avisos del panel de la persona (pantalla agregada en la Entrega 4). */
export default function AvisosLista() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [sinLeer, setSinLeer] = useState<SinLeer | null>(null)
  const [confirmar, setConfirmar] = useState<SinLeer | null>(null)
  const [errorTodos, setErrorTodos] = useState<string | null>(null)
  const avisar = useAviso()

  const contar = useCallback(async () => {
    const n = await contarSinLeer()
    setSinLeer(n)
    return n
  }, [])
  useEffect(() => { void contar() }, [contar])

  // Se vuelve a contar al pedirlo, para que la pregunta diga la cantidad actual.
  async function pedirConfirmacion() {
    setError(null)
    setErrorTodos(null)
    setOcupado(true)
    setConfirmar(await contar())
    setOcupado(false)
  }

  async function marcarTodos(hasta: string, recargar: () => void) {
    setOcupado(true)
    setErrorTodos(null)
    try {
      const res = await fetch('/api/admin/crm/notificaciones/leidas', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hasta }),
      })
      const cuerpo = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErrorTodos(typeof cuerpo.error === 'string' ? cuerpo.error : 'No se pudieron marcar los avisos.')
        return
      }
      setConfirmar(null)
      avisar.exito(cuerpo.marcadas === 1 ? '1 aviso marcado como leído.' : `${cuerpo.marcadas} avisos marcados como leídos.`)
      recargar()
      void contar()
    } catch {
      setErrorTodos('No se pudo conectar. Inténtalo de nuevo.')
    } finally {
      setOcupado(false)
    }
  }

  const filtros: FiltroDef[] = [{
    nombre: 'leidas', etiqueta: 'Mostrar', tipo: 'select', porDefecto: 'false',
    opciones: [{ valor: 'false', etiqueta: 'Sin leer' }, { valor: 'true', etiqueta: 'Leídos' }, { valor: 'todas', etiqueta: 'Todos' }],
  }]

  const columnas: Columna<FilaAviso>[] = [
    { clave: 'estado', titulo: 'Estado', ancho: '110px', render: (a) => <Indicador texto={a.leida_at ? 'Leído' : 'Sin leer'} relleno={a.leida_at ? 'ninguno' : 'dorado'} atenuado={!!a.leida_at} /> },
    { clave: 'titulo', titulo: 'Aviso', ancho: 'auto', render: (a) => a.titulo, texto: (a) => a.titulo },
    { clave: 'fecha', titulo: 'Recibido', ancho: '176px', noCortar: true, render: (a) => formatoFechaHora(a.created_at) },
  ]

  async function marcar(a: FilaAviso): Promise<boolean> {
    if (a.leida_at) return true
    setOcupado(true)
    setError(null)
    try {
      const res = await fetch(`/api/admin/crm/notificaciones/${a.id}/leida`, { method: 'POST' })
      if (!res.ok) {
        const cuerpo = await res.json().catch(() => ({}))
        setError(typeof cuerpo.error === 'string' ? cuerpo.error : 'No se pudo marcar el aviso.')
        return false
      }
      return true
    } catch {
      setError('No se pudo conectar. Inténtalo de nuevo.')
      return false
    } finally {
      setOcupado(false)
    }
  }

  return (
    <ListaSeleccionable<FilaAviso>
      titulo="Avisos"
      endpoint="/api/admin/crm/notificaciones"
      columnas={columnas}
      idDe={(a) => a.id}
      etiquetaSeleccion={(a) => a.titulo}
      singular="aviso"
      plural="avisos"
      filtros={filtros}
      mensaje={error ? <Franja tipo="error">{error}</Franja> : null}
      panel={(_, ctx) => confirmar && (
        <PanelAccion
          titulo="Marcar todos como leídos"
          resumen={confirmar.total === 1 ? '¿Marcar 1 aviso como leído?' : `¿Marcar ${confirmar.total} avisos como leídos?`}
          etiquetaGuardar="Marcar" etiquetaGuardando="Marcando…" guardando={ocupado} error={errorTodos}
          onGuardar={() => marcarTodos(confirmar.hasta, ctx.recargar)}
          onCancelar={() => { if (!ocupado) setConfirmar(null) }}
        />
      )}
      vacio={<>No tienes avisos con este filtro. Aquí llegan las asignaciones, citas, tareas y solicitudes críticas que te corresponden.</>}
      barraAcciones={(a, ctx) => (
        <>
          {a?.url && (
            <button type="button" disabled={ocupado} className={BOTON_BARRA}
              onClick={async () => { if (a.url && (await marcar(a))) router.push(a.url) }}>
              Abrir
            </button>
          )}
          {a && !a.leida_at && (
            <button type="button" disabled={ocupado} className={BOTON_BARRA}
              onClick={async () => { if (await marcar(a)) { ctx.limpiarSeleccion(); ctx.recargar(); void contar() } }}>
              Marcar como leído
            </button>
          )}
          {sinLeer && (
            <button type="button" disabled={ocupado || !!confirmar} className={BOTON_BARRA} onClick={() => void pedirConfirmacion()}>
              Marcar todos como leídos
            </button>
          )}
        </>
      )}
    />
  )
}
