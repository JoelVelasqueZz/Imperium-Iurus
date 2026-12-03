'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Franja from '@/components/crm/Franja'
import Interruptor from '@/components/crm/Interruptor'
import { formatoFecha } from '@/components/crm/formato'
import { AYUDA, BOTON_PRIMARIO, BOTON_SECUNDARIO, CAMPO, CLASE_ETIQUETA, ERROR_CAMPO, TARJETA, TITULO_TARJETA } from '@/components/crm/estilos'

export type FichaProfesional = {
  id: string
  rol: string
  es_abogado: boolean
  matricula: string | null
  habilitacion_verificada: boolean
  habilitacion_verificada_at: string | null
  especialidad: string | null
  capacidad_maxima: number | null
  fecha_vinculacion: string | null
  acuerdo_confidencialidad: boolean
  ciudad: string | null
  updated_at: string
}

type Props = {
  ficha: FichaProfesional
  /** puedeEditarFicha (hoy Dirección y coordinación). */
  editable: boolean
  /** Quien mira es Dirección: el rol y el acceso están en la pestaña Acceso. */
  esDireccion: boolean
}

type Valores = {
  esAbogado: boolean; matricula: string; verificada: boolean; especialidad: string
  capacidad: string; vinculacion: string; acuerdo: boolean; ciudad: string
}

const valoresDe = (f: FichaProfesional): Valores => ({
  esAbogado: f.es_abogado,
  matricula: f.matricula ?? '',
  verificada: f.habilitacion_verificada,
  especialidad: f.especialidad ?? '',
  capacidad: f.capacidad_maxima === null ? '' : String(f.capacidad_maxima),
  vinculacion: f.fecha_vinculacion ?? '',
  acuerdo: f.acuerdo_confidencialidad,
  ciudad: f.ciudad ?? '',
})

const AYUDA_HABILITACION = 'Necesaria para ser titular, suplente o coordinador.'
const AYUDA_ACUERDO = 'Obligatorio para participar como perito externo.'
const AYUDA_CAPACIDAD = 'Casos como titular. Vacío significa sin límite.'

function Dato({ etiqueta, children, ayuda }: { etiqueta: string; children: React.ReactNode; ayuda?: string }) {
  return (
    <div className="min-w-0">
      <dt className={CLASE_ETIQUETA}>{etiqueta}</dt>
      <dd className="break-words font-montserrat text-sm text-text-light">{children}</dd>
      {ayuda && <dd className={AYUDA}>{ayuda}</dd>}
    </div>
  )
}

/**
 * Pestaña «Datos profesionales»: formulario en la misma pestaña para quien puede editar (mismo PATCH y mismas
 * reglas de siempre) y los mismos datos en solo lectura para el resto.
 */
export default function DatosProfesionales({ ficha, editable, esDireccion }: Props) {
  const router = useRouter()
  const [base, setBase] = useState<FichaProfesional>(ficha)
  const [v, setV] = useState<Valores>(() => valoresDe(ficha))
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [exito, setExito] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  // «Es abogado» no se muestra para asociado (siempre lo es) ni para externo (nunca lo es): la base lo impone.
  const abogadoFijo = base.rol === 'asociado' || base.rol === 'externo'
  const abogado = base.rol === 'asociado' ? true : base.rol === 'externo' ? false : v.esAbogado
  const conEspecialidad = base.rol === 'externo'
  const nota = esDireccion ? 'El rol y el acceso se gestionan en la pestaña Acceso.' : 'El rol y el acceso los gestiona Dirección.'

  const poner = <K extends keyof Valores>(k: K, valor: Valores[K]) => { setV((p) => ({ ...p, [k]: valor })); setExito(null) }

  function cancelar() {
    setV(valoresDe(base)); setErrores({}); setErrorGeneral(null); setExito(null)
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    setErrores({}); setErrorGeneral(null); setExito(null)

    const cuerpo: Record<string, unknown> = { updated_at: base.updated_at }
    if (abogado !== base.es_abogado) cuerpo.es_abogado = abogado
    if (v.matricula.trim() !== (base.matricula ?? '')) cuerpo.matricula = v.matricula
    if (v.verificada !== base.habilitacion_verificada) cuerpo.habilitacion_verificada = v.verificada
    if (conEspecialidad && v.especialidad.trim() !== (base.especialidad ?? '')) cuerpo.especialidad = v.especialidad
    if (v.capacidad.trim() !== (base.capacidad_maxima === null ? '' : String(base.capacidad_maxima))) {
      cuerpo.capacidad_maxima = v.capacidad.trim() === '' ? null : Number(v.capacidad)
    }
    if (v.vinculacion !== (base.fecha_vinculacion ?? '')) cuerpo.fecha_vinculacion = v.vinculacion
    if (v.acuerdo !== base.acuerdo_confidencialidad) cuerpo.acuerdo_confidencialidad = v.acuerdo
    if (v.ciudad.trim() !== (base.ciudad ?? '')) cuerpo.ciudad = v.ciudad
    if (Object.keys(cuerpo).length === 1) { setErrorGeneral('No hay cambios que guardar.'); return }

    setGuardando(true)
    try {
      const res = await fetch(`/api/admin/crm/personal/${base.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo),
      })
      const datos = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (datos.campos && typeof datos.campos === 'object') {
          const { _: general, ...porCampo } = datos.campos as Record<string, string>
          setErrores(porCampo)
          setErrorGeneral(general ?? (Object.keys(porCampo).length ? null : datos.error ?? null))
        } else {
          setErrorGeneral(typeof datos.error === 'string' ? datos.error : 'No se pudo guardar.')
        }
        if (res.status === 409) router.refresh()
        return
      }
      if (datos.ficha) {
        const nueva = { ...base, ...(datos.ficha as Partial<FichaProfesional>) }
        setBase(nueva)
        setV(valoresDe(nueva))
      }
      setExito('Cambios guardados.')
      router.refresh()
    } catch {
      setErrorGeneral('No se pudo conectar con el servidor.')
    } finally {
      setGuardando(false)
    }
  }

  const id = (c: string) => `dp-${c}`
  const aria = (c: string) => (errores[c]
    ? { 'aria-invalid': true as const, 'aria-describedby': `${id(c)}-error` }
    : {})
  const error = (c: string) => (errores[c] ? <p id={`${id(c)}-error`} className={ERROR_CAMPO}>{errores[c]}</p> : null)

  const cabecera = (
    <div>
      <h2 id="titulo-profesional" className={TITULO_TARJETA}>Datos profesionales</h2>
      <p className={AYUDA}>{nota}</p>
    </div>
  )

  if (!editable) {
    return (
      <section aria-labelledby="titulo-profesional" className={`${TARJETA} space-y-5`}>
        {cabecera}
        <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
          <Dato etiqueta="Matrícula">{base.matricula ?? 'Sin matrícula'}</Dato>
          <Dato etiqueta="Ciudad">{base.ciudad ?? 'Sin registrar'}</Dato>
          <Dato etiqueta="Capacidad máxima" ayuda="Casos como titular.">{base.capacidad_maxima ?? 'Sin límite'}</Dato>
          <Dato etiqueta="Fecha de vinculación">
            {base.fecha_vinculacion ? formatoFecha(`${base.fecha_vinculacion}T12:00:00-05:00`) : 'Sin registrar'}
          </Dato>
          {conEspecialidad && <Dato etiqueta="Especialidad">{base.especialidad ?? 'Sin registrar'}</Dato>}
        </dl>
        <dl className="grid gap-5 border-t border-white/[0.08] pt-5">
          {!abogadoFijo && <Dato etiqueta="Es abogado">{base.es_abogado ? 'Sí' : 'No'}</Dato>}
          <Dato etiqueta="Habilitación profesional" ayuda={AYUDA_HABILITACION}>
            {base.habilitacion_verificada
              ? `Verificada${base.habilitacion_verificada_at ? ` el ${formatoFecha(base.habilitacion_verificada_at)}` : ''}`
              : 'Sin verificar'}
          </Dato>
          <Dato etiqueta="Acuerdo de confidencialidad" ayuda={AYUDA_ACUERDO}>{base.acuerdo_confidencialidad ? 'Firmado' : 'No firmado'}</Dato>
        </dl>
      </section>
    )
  }

  return (
    <section aria-labelledby="titulo-profesional" className={TARJETA}>
      <form onSubmit={guardar} noValidate className="space-y-5">
        {cabecera}
        {errorGeneral && <Franja tipo="error">{errorGeneral}</Franja>}
        {exito && <Franja tipo="exito">{exito}</Franja>}

        <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor={id('matricula')} className={CLASE_ETIQUETA}>Matrícula</label>
            <input id={id('matricula')} value={v.matricula} onChange={(e) => poner('matricula', e.target.value)} maxLength={40} className={CAMPO} {...aria('matricula')} />
            {error('matricula')}
          </div>
          <div className="min-w-0">
            <label htmlFor={id('ciudad')} className={CLASE_ETIQUETA}>Ciudad</label>
            <input id={id('ciudad')} value={v.ciudad} onChange={(e) => poner('ciudad', e.target.value)} maxLength={80} className={CAMPO} {...aria('ciudad')} />
            {error('ciudad')}
          </div>
          <div className="min-w-0">
            <label htmlFor={id('capacidad_maxima')} className={CLASE_ETIQUETA}>Capacidad máxima</label>
            <input
              id={id('capacidad_maxima')} type="number" inputMode="numeric" min={1} step={1} value={v.capacidad}
              onChange={(e) => poner('capacidad', e.target.value)} placeholder="Sin límite" className={CAMPO}
              aria-invalid={errores.capacidad_maxima ? true : undefined}
              aria-describedby={errores.capacidad_maxima ? `${id('capacidad_maxima')}-error ${id('capacidad')}-ayuda` : `${id('capacidad')}-ayuda`}
            />
            <p id={`${id('capacidad')}-ayuda`} className={AYUDA}>{AYUDA_CAPACIDAD}</p>
            {error('capacidad_maxima')}
          </div>
          <div className="min-w-0">
            <label htmlFor={id('fecha_vinculacion')} className={CLASE_ETIQUETA}>Fecha de vinculación</label>
            <input id={id('fecha_vinculacion')} type="date" value={v.vinculacion} onChange={(e) => poner('vinculacion', e.target.value)} className={CAMPO} {...aria('fecha_vinculacion')} />
            {error('fecha_vinculacion')}
          </div>
          {conEspecialidad && (
            <div className="min-w-0 sm:col-span-2">
              <label htmlFor={id('especialidad')} className={CLASE_ETIQUETA}>Especialidad</label>
              <input id={id('especialidad')} value={v.especialidad} onChange={(e) => poner('especialidad', e.target.value)} maxLength={120} className={CAMPO} {...aria('especialidad')} />
              {error('especialidad')}
            </div>
          )}
        </div>

        <div className="space-y-4 border-t border-white/[0.08] pt-5">
          {!abogadoFijo && (
            <div>
              <Interruptor etiqueta="Es abogado" activo={v.esAbogado} onCambiar={(x) => { poner('esAbogado', x); if (!x) poner('verificada', false) }}
                ayuda="Si se quita, también se retira la habilitación verificada." />
              {error('es_abogado')}
            </div>
          )}
          <div>
            <Interruptor etiqueta="Habilitación profesional verificada" activo={v.verificada} deshabilitado={!abogado}
              onCambiar={(x) => poner('verificada', x)} ayuda={AYUDA_HABILITACION} />
            {error('habilitacion_verificada')}
          </div>
          <div>
            <Interruptor etiqueta="Acuerdo de confidencialidad firmado" activo={v.acuerdo}
              onCambiar={(x) => poner('acuerdo', x)} ayuda={AYUDA_ACUERDO} />
            {error('acuerdo_confidencialidad')}
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={guardando} className={BOTON_PRIMARIO}>{guardando ? 'Guardando…' : 'Guardar cambios'}</button>
          <button type="button" onClick={cancelar} disabled={guardando} className={BOTON_SECUNDARIO}>Cancelar</button>
        </div>
      </form>
    </section>
  )
}
