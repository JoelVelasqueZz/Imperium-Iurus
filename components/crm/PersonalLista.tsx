'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import ListaSeleccionable, { type Columna, type FiltroDef } from '@/components/crm/ListaSeleccionable'
import PanelAccion from '@/components/crm/PanelAccion'
import Franja from '@/components/crm/Franja'
import { BOTON_BARRA } from '@/components/crm/estilos'
import { useAviso } from '@/components/crm/AvisosProvider'

export type FilaPersonal = {
  id: string
  rol: string
  nombres: string
  apellidos: string
  correo: string | null
  ciudad: string | null
  es_abogado: boolean
  matricula: string | null
  habilitacion_verificada: boolean
  capacidad_maxima: number | null
  activo: boolean
  sin_cuenta: boolean
  updated_at: string
  carga_titular: number
  casos_apoyo: number
  tareas_vencidas: number
}

type Afectados = {
  casos: { solicitud_id: string; codigo: string | null; estado: string | null }[]
  citas: { id: string; fecha: string; hora: string }[]
  incompleto: boolean
}

type Props = {
  roles: { valor: string; etiqueta: string }[]
  /** Ficha de quien consulta: no puede desactivar su propia cuenta. */
  miId: string
  /** Gestiona cuentas (Dirección): ve el estado, crea miembros, desactiva y reactiva. */
  gestionaCuentas: boolean
  /** Puede editar los datos profesionales (Dirección y coordinación). */
  puedeEditar: boolean
  aviso?: 'creado'
}

type Accion = 'desactivar' | 'reactivar'

/** «Activo», «Inactivo» o «Sin cuenta» (ficha sin usuario enlazado). */
const estadoCuenta = (f: { activo: boolean; sin_cuenta: boolean }) => (!f.activo ? 'Inactivo' : f.sin_cuenta ? 'Sin cuenta' : 'Activo')

const carga = (f: FilaPersonal) => {
  if (!f.es_abogado) return ''
  if (f.capacidad_maxima !== null) return `${f.carga_titular} de ${f.capacidad_maxima}`
  return `${f.carga_titular} ${f.carga_titular === 1 ? 'caso' : 'casos'}`
}

export default function PersonalLista({ roles, miId, gestionaCuentas, puedeEditar, aviso }: Props) {
  const router = useRouter()
  const etiquetaRol = (r: string) => roles.find((x) => x.valor === r)?.etiqueta ?? r

  const [accion, setAccion] = useState<Accion | null>(null)
  const [motivo, setMotivo] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [errorPanel, setErrorPanel] = useState<string | null>(null)
  const [errorMotivo, setErrorMotivo] = useState<string | null>(null)
  const avisar = useAviso()
  // El éxito va al aviso flotante; aquí queda solo el trabajo pendiente de la persona desactivada.
  const [afectados, setAfectados] = useState<Afectados | null>(null)
  useEffect(() => {
    if (aviso === 'creado') avisar.exito('Miembro creado. La invitación por correo aún no está disponible: la persona todavía no tiene cuenta de acceso.')
  }, [aviso, avisar])

  const filtros: FiltroDef[] = [
    { nombre: 'rol', etiqueta: 'Rol', tipo: 'select', opciones: roles },
    // El servidor solo atiende este filtro para quien gestiona cuentas; al resto le devuelve siempre activos.
    ...(gestionaCuentas ? [{
      nombre: 'estado', etiqueta: 'Estado', tipo: 'select' as const,
      opciones: [{ valor: 'activo', etiqueta: 'Activos' }, { valor: 'inactivo', etiqueta: 'Inactivos' }, { valor: 'sin_cuenta', etiqueta: 'Sin cuenta' }],
    }] : []),
    { nombre: 'abogados', etiqueta: 'Tipo', tipo: 'select', opciones: [{ valor: 'true', etiqueta: 'Solo abogados' }] },
  ]

  const columnas: Columna<FilaPersonal>[] = [
    {
      clave: 'nombre', titulo: 'Nombre', ancho: gestionaCuentas ? '32%' : '38%',
      render: (f) => (
        <span className="block min-w-0">
          <span className="block break-words">{f.nombres} {f.apellidos}</span>
          {f.correo && <span className="block break-words text-[11px] text-text-muted">{f.correo}</span>}
        </span>
      ),
      texto: (f) => `${f.nombres} ${f.apellidos}${f.correo ? `, ${f.correo}` : ''}`,
    },
    { clave: 'rol', titulo: 'Rol', ancho: '14%', render: (f) => etiquetaRol(f.rol) },
    ...(gestionaCuentas ? [{
      clave: 'estado', titulo: 'Estado', ancho: '12%',
      render: (f: FilaPersonal) => <span className={f.activo && !f.sin_cuenta ? '' : 'text-text-muted'}>{estadoCuenta(f)}</span>,
      texto: (f: FilaPersonal) => estadoCuenta(f),
    }] : []),
    {
      clave: 'abogado', titulo: 'Abogado', ancho: '24%',
      render: (f) => (f.es_abogado ? (
        <span className="block">
          <span className="block">{f.matricula ?? 'Sin matrícula'}</span>
          <span className="block text-[11px] text-text-muted">{f.habilitacion_verificada ? 'Habilitación verificada' : 'Habilitación sin verificar'}</span>
        </span>
      ) : ''),
      texto: (f) => (f.es_abogado ? `${f.matricula ?? 'Sin matrícula'}, ${f.habilitacion_verificada ? 'habilitación verificada' : 'habilitación sin verificar'}` : ''),
    },
    { clave: 'carga', titulo: 'Carga', ancho: '14%', render: (f) => carga(f), texto: (f) => carga(f) },
  ]

  function cerrarPanel() {
    setAccion(null)
    setMotivo('')
    setErrorPanel(null)
    setErrorMotivo(null)
  }

  async function ejecutar(fila: FilaPersonal, recargar: () => void) {
    if (!accion) return
    setGuardando(true)
    setErrorPanel(null)
    setErrorMotivo(null)
    try {
      const res = await fetch(`/api/admin/crm/usuarios/${fila.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updated_at: fila.updated_at, activo: accion === 'reactivar', motivo: motivo.trim() || undefined }),
      })
      const cuerpo = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (cuerpo.campos?.motivo) setErrorMotivo(cuerpo.campos.motivo)
        else setErrorPanel(typeof cuerpo.error === 'string' ? cuerpo.error : 'No se pudo completar la acción.')
        if (res.status === 409) recargar()
        return
      }
      const nombre = `${fila.nombres} ${fila.apellidos}`
      avisar.exito(
        accion === 'desactivar'
          ? `${nombre} fue desactivado/a y perderá el acceso en su siguiente petición.`
          : `${nombre} fue reactivado/a.`,
      )
      setAfectados(cuerpo.afectados ?? null)
      cerrarPanel()
      recargar()
      router.refresh()
    } catch {
      setErrorPanel('No se pudo conectar con el servidor.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <ListaSeleccionable<FilaPersonal>
      titulo="Personal"
      endpoint="/api/admin/crm/personal"
      columnas={columnas}
      idDe={(f) => f.id}
      hrefDe={(f) => `/admin/crm/personal/${f.id}`}
      etiquetaSeleccion={(f) => `${f.nombres} ${f.apellidos}, ${etiquetaRol(f.rol)}`}
      singular="persona"
      femenino
      plural="personas"
      buscador={{ placeholder: 'Buscar por nombre, correo o matrícula' }}
      filtros={filtros}
      accionPrincipal={gestionaCuentas ? { href: '/admin/crm/personal/nuevo', etiqueta: 'Nuevo miembro' } : undefined}
      onCambioSeleccion={cerrarPanel}
      vacio={<>No hay personal con esos criterios.</>}
      mensaje={afectados && (afectados.casos.length > 0 || afectados.citas.length > 0 || afectados.incompleto) && (
        <div className="space-y-2">
          {(afectados.casos.length > 0 || afectados.citas.length > 0) && (
            <Franja tipo="info">
              Esta persona tiene trabajo pendiente que debe reasignarse o reagendarse a mano:
              {' '}{afectados.casos.length} caso(s) activo(s)
              {afectados.casos.length > 0 && ` (${afectados.casos.map((c) => c.codigo ?? '—').join(', ')})`}
              {' '}y {afectados.citas.length} cita(s) futura(s).
            </Franja>
          )}
          {afectados.incompleto && (
            <Franja tipo="info">No se pudo comprobar todo el trabajo pendiente de esta persona (módulo de casos o citas aún no disponible).</Franja>
          )}
        </div>
      )}
      barraAcciones={(fila) => {
        const esYo = fila?.id === miId
        return (
          <>
            <button type="button" disabled={!fila} onClick={() => fila && router.push(`/admin/crm/personal/${fila.id}`)} className={BOTON_BARRA}>Ver</button>
            {puedeEditar && (
              <button type="button" disabled={!fila} onClick={() => fila && router.push(`/admin/crm/personal/${fila.id}/editar`)} className={BOTON_BARRA}>Editar</button>
            )}
            {gestionaCuentas && (fila?.activo !== false ? (
              <button
                type="button"
                disabled={!fila || esYo}
                title={esYo ? 'No puedes desactivar tu propia cuenta' : undefined}
                onClick={() => { setAfectados(null); setAccion('desactivar') }}
                className={BOTON_BARRA}
              >
                Desactivar
              </button>
            ) : (
              <button type="button" onClick={() => { setAfectados(null); setAccion('reactivar') }} className={BOTON_BARRA}>Reactivar</button>
            ))}
          </>
        )
      }}
      panel={(fila, ctx) => {
        if (!fila || !accion || !gestionaCuentas) return null
        const nombre = `${fila.nombres} ${fila.apellidos}`
        const desactivando = accion === 'desactivar'
        return (
          <PanelAccion
            titulo={desactivando ? `Desactivar a ${nombre}` : `Reactivar a ${nombre}`}
            delicada={desactivando}
            etiquetaGuardar={desactivando ? 'Desactivar' : 'Reactivar'}
            guardando={guardando}
            error={errorPanel}
            onGuardar={() => ejecutar(fila, ctx.recargar)}
            onCancelar={cerrarPanel}
            resumen={desactivando
              ? 'La cuenta queda bloqueada y la persona pierde el acceso al CRM en su siguiente petición. No se cancela ni se reasigna nada automáticamente: se te mostrará la lista de casos y citas que tenga pendientes.'
              : 'La persona recupera el acceso al CRM con su rol actual.'}
          >
            <div>
              <label htmlFor="crm-motivo" className="mb-1 block font-montserrat text-[10px] uppercase tracking-widest text-text-muted">
                Motivo{desactivando ? ' (obligatorio)' : ' (opcional)'}
              </label>
              <textarea
                id="crm-motivo"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                rows={2}
                maxLength={500}
                aria-invalid={errorMotivo ? true : undefined}
                aria-describedby={errorMotivo ? 'crm-motivo-error' : undefined}
                className="focus-gold w-full border border-border bg-primary px-3 py-2 font-montserrat text-xs text-text-light focus:border-gold"
              />
              {errorMotivo && <p id="crm-motivo-error" className="mt-1 font-montserrat text-xs text-red-400">{errorMotivo}</p>}
            </div>
          </PanelAccion>
        )
      }}
    />
  )
}
