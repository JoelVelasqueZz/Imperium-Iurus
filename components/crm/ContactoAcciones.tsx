'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import PanelAccion from '@/components/crm/PanelAccion'
import MenuMasAcciones, { type AccionMenu } from '@/components/crm/MenuMasAcciones'
import BuscadorContacto, { type ContactoElegido } from '@/components/crm/BuscadorContacto'
import { BOTON_BARRA, CLASE_ETIQUETA, CLASE_INPUT, TITULO_SECCION } from '@/components/crm/estilos'
import { useAviso } from '@/components/crm/AvisosProvider'

type Props = {
  contactoId: string
  tipo: 'persona' | 'empresa'
  updatedAt: string
  reservada: boolean
  noContinua: boolean
  permisos: {
    editar: boolean
    marcar_reserva: boolean
    quitar_reserva: boolean
    etapa_manual: boolean
    vincular: boolean
    marcar_duplicado: boolean
    crear_solicitud: boolean
  }
  vinculados: { id: string; nombre: string; cargo: string | null; es_representante_legal: boolean; como: 'persona' | 'empresa' }[]
  /** Si marca la reserva, dejará de ver la ficha. */
  pierdeAccesoAlReservar: boolean
}

type Panel = 'reserva' | 'no_continua' | 'reanudar' | 'duplicado' | 'vincular' | null

export default function ContactoAcciones({ contactoId, tipo, updatedAt, reservada, noContinua, permisos, vinculados, pierdeAccesoAlReservar }: Props) {
  const router = useRouter()
  const [panel, setPanel] = useState<Panel>(null)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [errorCampo, setErrorCampo] = useState<string | null>(null)
  const avisar = useAviso()

  const [motivo, setMotivo] = useState('')
  const [otra, setOtra] = useState<ContactoElegido | null>(null)
  const [coincidencia, setCoincidencia] = useState('correo')
  const [cargo, setCargo] = useState('')
  const [representante, setRepresentante] = useState(false)

  function abrir(p: Panel) {
    setPanel(p); setError(null); setErrorCampo(null); setMotivo(''); setOtra(null); setCargo(''); setRepresentante(false)
  }
  function cerrar() { setPanel(null); setError(null); setErrorCampo(null) }

  async function llamar(url: string, metodo: string, cuerpo: unknown, textoExito: string) {
    setGuardando(true); setError(null); setErrorCampo(null)
    let saliendo = false
    try {
      const res = await fetch(url, { method: metodo, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
      const datos = await res.json().catch(() => ({}))
      if (!res.ok) {
        const campo = datos.campos && Object.values(datos.campos as Record<string, string>)[0]
        if (campo) setErrorCampo(campo)
        else setError(typeof datos.error === 'string' ? datos.error : 'No se pudo completar la acción.')
        if (res.status === 409) router.refresh()
        return false
      }
      if (datos.pierde_acceso) {
        saliendo = true
        avisar.exito('Contacto marcado como reservado')
        router.push('/admin/crm/contactos')
        return true
      }
      avisar.exito(textoExito)
      cerrar()
      router.refresh()
      return true
    } catch {
      setError('No se pudo conectar con el servidor.')
      return false
    } finally {
      if (!saliendo) setGuardando(false)
    }
  }

  const patch = (cuerpo: Record<string, unknown>, texto: string) =>
    llamar(`/api/admin/crm/contactos/${contactoId}`, 'PATCH', { updated_at: updatedAt, ...cuerpo }, texto)

  const puedeCambiarReserva = reservada ? permisos.quitar_reserva : permisos.marcar_reserva
  // «Más acciones»: lo que no es de uso diario. Cada una sigue apareciendo solo si `permisos` la permite.
  const masAcciones: AccionMenu[] = [
    ...(puedeCambiarReserva ? [{ clave: 'reserva', etiqueta: reservada ? 'Quitar reserva reforzada' : 'Marcar reserva reforzada', onElegir: () => abrir('reserva') }] : []),
    ...(permisos.etapa_manual ? [noContinua
      ? { clave: 'reanudar', etiqueta: 'Reanudar relación', onElegir: () => abrir('reanudar') }
      : { clave: 'no_continua', etiqueta: 'Marcar «no continúa»', onElegir: () => abrir('no_continua') }] : []),
    ...(permisos.vincular ? [{ clave: 'vincular', etiqueta: tipo === 'empresa' ? 'Vincular persona de contacto' : 'Vincular con una empresa', onElegir: () => abrir('vincular') }] : []),
    ...(permisos.marcar_duplicado ? [{ clave: 'duplicado', etiqueta: 'Marcar posible duplicado', onElegir: () => abrir('duplicado') }] : []),
  ]
  const hayAcciones = permisos.editar || permisos.crear_solicitud || puedeCambiarReserva || permisos.etapa_manual || permisos.vincular || permisos.marcar_duplicado

  return (
    <div className="space-y-4">
      {hayAcciones && (
        <div className="flex flex-wrap items-center gap-3 rounded-[10px] border border-linea bg-panel px-4 py-2.5">
          {permisos.editar && <Link href={`/admin/crm/contactos/${contactoId}/editar`} className={BOTON_BARRA}>Editar</Link>}
          {permisos.crear_solicitud && <Link href={`/admin/crm/solicitudes/nueva?contacto=${contactoId}`} className={BOTON_BARRA}>Nueva solicitud</Link>}
          <MenuMasAcciones acciones={masAcciones} />
        </div>
      )}

      {panel === 'reserva' && (
        <PanelAccion
          titulo={reservada ? 'Quitar reserva reforzada' : 'Marcar reserva reforzada'}
          delicada guardando={guardando} error={error}
          etiquetaGuardar={reservada ? 'Quitar reserva' : 'Marcar reserva'}
          resumen={reservada
            ? 'La ficha dejará de estar restringida: la verán quienes ven los contactos normales.'
            : <>Solo la verán Dirección y quienes estén activos en el equipo de algún caso de este contacto. Dejará de aparecer en búsquedas, listados y conteos de los demás.{pierdeAccesoAlReservar && <span className="mt-1 block text-acento">Al guardar dejarás de ver este contacto.</span>}</>}
          onGuardar={() => patch({ reserva_reforzada: !reservada }, reservada ? 'Reserva reforzada retirada.' : 'Reserva reforzada marcada.')}
          onCancelar={cerrar}
        />
      )}

      {panel === 'no_continua' && (
        <PanelAccion
          titulo="Marcar «no continúa»" delicada guardando={guardando} error={error} etiquetaGuardar="Marcar no continúa"
          resumen="La relación queda detenida y no se recalcula sola. Volverá a activarse si llega una solicitud nueva."
          onGuardar={() => patch({ etapa_manual: 'no_continua', motivo_no_continua: motivo }, 'Relación marcada como «no continúa».')}
          onCancelar={cerrar}
        >
          <div>
            <label htmlFor="ct-motivo" className={CLASE_ETIQUETA}>Motivo (obligatorio)</label>
            <textarea id="ct-motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={2} maxLength={500} className={CLASE_INPUT}
              aria-invalid={errorCampo ? true : undefined} aria-describedby={errorCampo ? 'ct-motivo-error' : undefined} />
            {errorCampo && <p id="ct-motivo-error" className="mt-1 font-inter text-sm text-peligro">{errorCampo}</p>}
          </div>
        </PanelAccion>
      )}

      {panel === 'reanudar' && (
        <PanelAccion
          titulo="Reanudar relación" guardando={guardando} error={error} etiquetaGuardar="Reanudar"
          resumen="La etapa se recalcula a partir de las solicitudes del contacto."
          onGuardar={() => patch({ etapa_manual: 'reanudar' }, 'Relación reanudada.')}
          onCancelar={cerrar}
        />
      )}

      {panel === 'duplicado' && (
        <PanelAccion
          titulo="Marcar posible duplicado" guardando={guardando} error={error} etiquetaGuardar="Marcar duplicado"
          resumen="Elige la otra ficha. Dirección o coordinación decidirá si se fusionan; nada se fusiona automáticamente."
          onGuardar={() => otra
            ? llamar('/api/admin/crm/duplicados', 'POST', { contacto_a: contactoId, contacto_b: otra.id, coincidencia }, 'Marcado como posible duplicado.')
            : Promise.resolve(setError('Elige la otra ficha.'))}
          onCancelar={cerrar}
        >
          {otra
            ? <p className="font-inter text-sm text-texto">Otra ficha: <span className="text-acento">{otra.nombre}</span> <button type="button" onClick={() => setOtra(null)} className="focus-gold ml-2 text-suave underline">cambiar</button></p>
            : <BuscadorContacto etiqueta="Buscar la otra ficha" excluirId={contactoId} onElegir={setOtra} />}
          <div>
            <label htmlFor="ct-coincidencia" className={CLASE_ETIQUETA}>Motivo de la sospecha</label>
            <select id="ct-coincidencia" value={coincidencia} onChange={(e) => setCoincidencia(e.target.value)} className={CLASE_INPUT}>
              <option value="correo">Mismo correo</option>
              <option value="telefono">Mismo teléfono</option>
              <option value="nombre">Mismo nombre</option>
            </select>
          </div>
        </PanelAccion>
      )}

      {panel === 'vincular' && (
        <PanelAccion
          titulo={tipo === 'empresa' ? 'Vincular persona de contacto' : 'Vincular con una empresa'}
          guardando={guardando} error={error} etiquetaGuardar="Vincular"
          onGuardar={() => otra
            ? llamar(`/api/admin/crm/contactos/${contactoId}/vinculos`, 'POST', {
                empresa_id: tipo === 'empresa' ? contactoId : otra.id,
                persona_id: tipo === 'empresa' ? otra.id : contactoId,
                cargo, es_representante_legal: representante,
              }, 'Vínculo creado.')
            : Promise.resolve(setError('Elige la ficha a vincular.'))}
          onCancelar={cerrar}
        >
          {otra
            ? <p className="font-inter text-sm text-texto">Ficha: <span className="text-acento">{otra.nombre}</span> <button type="button" onClick={() => setOtra(null)} className="focus-gold ml-2 text-suave underline">cambiar</button></p>
            : <BuscadorContacto etiqueta={tipo === 'empresa' ? 'Buscar la persona' : 'Buscar la empresa'} tipo={tipo === 'empresa' ? 'persona' : 'empresa'} excluirId={contactoId} onElegir={setOtra} />}
          <div>
            <label htmlFor="ct-cargo" className={CLASE_ETIQUETA}>Cargo (opcional)</label>
            <input id="ct-cargo" value={cargo} onChange={(e) => setCargo(e.target.value)} maxLength={120} className={CLASE_INPUT} />
          </div>
          <label className="flex items-center gap-3 font-inter text-sm text-texto">
            <input type="checkbox" checked={representante} onChange={(e) => setRepresentante(e.target.checked)} className="focus-gold h-4 w-4 accent-gold" />
            Es representante legal
          </label>
        </PanelAccion>
      )}

      {vinculados.length > 0 && (
        <section aria-labelledby="ct-vinculos">
          <h2 id="ct-vinculos" className={TITULO_SECCION}>
            {tipo === 'empresa' ? 'Personas de contacto' : 'Empresas vinculadas'}
          </h2>
          <ul className="mt-3 divide-y divide-linea rounded-[10px] border border-linea bg-panel">
            {vinculados.map((v) => (
              <li key={v.id} className="flex items-center justify-between gap-3 px-5 py-3 font-inter text-sm">
                <Link href={`/admin/crm/contactos/${v.id}`} className="focus-gold -my-3 min-w-0 flex-1 truncate py-3 text-texto hover:text-acento">{v.nombre}</Link>
                <span className="shrink-0 text-suave">{[v.cargo, v.es_representante_legal ? 'Representante legal' : null].filter(Boolean).join(', ')}</span>
                {permisos.vincular && (
                  <button
                    type="button"
                    disabled={guardando}
                    onClick={() => llamar(`/api/admin/crm/contactos/${contactoId}/vinculos`, 'DELETE', {
                      empresa_id: tipo === 'empresa' ? contactoId : v.id,
                      persona_id: tipo === 'empresa' ? v.id : contactoId,
                    }, 'Vínculo quitado.')}
                    className="focus-gold shrink-0 text-suave underline hover:text-peligro -my-3 inline-block py-3"
                  >
                    Quitar
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
