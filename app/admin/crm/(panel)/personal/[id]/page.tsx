import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import HorarioEditor from '@/components/crm/HorarioEditor'
import BloqueosPanel, { type BloqueoVista } from '@/components/crm/BloqueosPanel'
import AccesoPanel from '@/components/crm/AccesoPanel'
import UbicacionNombre from '@/components/crm/UbicacionNombre'
import Franja from '@/components/crm/Franja'
import { formatoFecha, formatoFechaHora } from '@/components/crm/formato'
import { BOTON_BARRA } from '@/components/crm/estilos'
import {
  personalDePagina, puede, puedeEditarFicha, puedeEditarHorario, puedeGestionarBloqueos, pestanasFicha, type PestanaFicha,
} from '@/lib/crm/permisos'
import { ROLES, ROL_LABEL, esRol } from '@/lib/crm/roles'
import { uuidSchema } from '@/lib/crm/schemas'
import { areasDe, cargaDe, obtenerFicha } from '@/lib/crm/personal'
import { obtenerCatalogo } from '@/lib/crm/catalogo'
import { bloqueosDe, ETIQUETA_BLOQUEO, franjasDe } from '@/lib/crm/horarios'
import { historialCuenta } from '@/lib/crm/usuarios'

export const dynamic = 'force-dynamic'

const ETIQUETA_PESTANA: Record<PestanaFicha, string> = {
  resumen: 'Resumen',
  profesional: 'Datos profesionales',
  horario: 'Horario y ausencias',
  acceso: 'Acceso',
}

const REFERENCIA: Record<string, string> = { titular: 'Titular de referencia', suplente: 'Suplente de referencia', miembro: 'Miembro' }
const TITULO = 'font-cinzel text-sm uppercase tracking-[0.25em] text-gold/80'

function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="font-montserrat text-[10px] uppercase tracking-widest text-text-muted">{etiqueta}</dt>
      <dd className="mt-1 break-words font-montserrat text-sm text-text-light">{children}</dd>
    </div>
  )
}

/**
 * Ficha de una persona con pestañas en la URL (?tab=). Cada pestaña lee SOLO sus datos: quien solo ve
 * «Horario y ausencias» (asistencia) no recibe correo, carga, datos profesionales ni acceso. Una pestaña sin
 * permiso cae en la primera permitida.
 */
export default async function FichaPersonalPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; aviso?: string }>
}) {
  const personal = await personalDePagina()
  const { id } = await params
  const { tab, aviso } = await searchParams
  if (!uuidSchema.safeParse(id).success) notFound()
  const pestanas = pestanasFicha(personal, id)
  if (pestanas.length === 0) notFound()
  const pestana: PestanaFicha = pestanas.includes(tab as PestanaFicha) ? (tab as PestanaFicha) : pestanas[0]
  const veFicha = pestanas.includes('resumen')

  let ficha
  try {
    ficha = await obtenerFicha(id)
  } catch {
    redirect('/admin/crm')
  }
  if (!ficha) notFound()
  const nombre = `${ficha.nombres} ${ficha.apellidos}`.trim()
  const etiquetaRol = esRol(ficha.rol) ? ROL_LABEL[ficha.rol] : ficha.rol

  // Datos de cada pestaña: solo los de la pestaña abierta.
  let contenido: React.ReactNode = null

  if (pestana === 'resumen') {
    const [carga, areas, catalogo] = await Promise.all([cargaDe(id), ficha.es_abogado ? areasDe(id) : Promise.resolve([]), obtenerCatalogo()])
    const nombreArea = (areaId: string) => catalogo.areas.find((a) => a.id === areaId)?.nombre ?? 'Área'
    contenido = (
      <div className="space-y-8">
        <section aria-labelledby="contacto">
          <h2 id="contacto" className={TITULO}>Contacto</h2>
          <dl className="mt-3 grid gap-x-8 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
            <Dato etiqueta="Correo">{ficha.correo ?? '—'}</Dato>
            <Dato etiqueta="Teléfono">{ficha.telefono ?? '—'}</Dato>
            <Dato etiqueta="Ciudad">{ficha.ciudad ?? '—'}</Dato>
          </dl>
        </section>
        {carga && (
          <section aria-labelledby="carga">
            <h2 id="carga" className={TITULO}>Carga actual</h2>
            <dl className="mt-3 grid gap-x-8 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
              <Dato etiqueta="Casos como titular">{carga.carga_titular}{ficha.capacidad_maxima !== null ? ` de ${ficha.capacidad_maxima}` : ''}</Dato>
              <Dato etiqueta="Casos de apoyo">{carga.casos_apoyo}</Dato>
              <Dato etiqueta="Tareas vencidas">{carga.tareas_vencidas}</Dato>
              <Dato etiqueta="Tareas en 7 días">{carga.tareas_7_dias}</Dato>
            </dl>
          </section>
        )}
        {ficha.es_abogado && (
          <section aria-labelledby="areas">
            <h2 id="areas" className={TITULO}>Áreas de referencia</h2>
            <p className="mt-1 font-montserrat text-[11px] text-text-muted">Sirven para ordenar las sugerencias de asignación; no dan acceso a ningún caso.</p>
            {areas.length === 0 ? (
              <p className="mt-3 font-montserrat text-xs text-text-muted">Sin áreas vinculadas.</p>
            ) : (
              <ul className="mt-3 divide-y divide-border border border-border bg-card-bg">
                {areas.map((a) => (
                  <li key={a.area_id} className="break-words px-5 py-3 font-montserrat text-xs text-text-light">
                    {nombreArea(a.area_id)}
                    <span className="text-text-muted">, {(REFERENCIA[a.rol_referencia] ?? a.rol_referencia).toLowerCase()}{a.competencia_acreditada ? ', competencia acreditada' : ''}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    )
  }

  if (pestana === 'profesional') {
    contenido = (
      <section aria-labelledby="profesional" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="profesional" className={TITULO}>Datos profesionales</h2>
          {puedeEditarFicha(personal) && <Link href={`/admin/crm/personal/${id}/editar`} className={BOTON_BARRA}>Editar</Link>}
        </div>
        <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
          <Dato etiqueta="Abogado">{ficha.es_abogado ? 'Sí' : 'No'}</Dato>
          <Dato etiqueta="Matrícula">{ficha.matricula ?? '—'}</Dato>
          <Dato etiqueta="Habilitación">
            {ficha.es_abogado
              ? (ficha.habilitacion_verificada ? `Verificada${ficha.habilitacion_verificada_at ? ` el ${formatoFecha(ficha.habilitacion_verificada_at)}` : ''}` : 'Sin verificar')
              : '—'}
          </Dato>
          <Dato etiqueta="Capacidad máxima (casos como titular)">{ficha.capacidad_maxima ?? 'Sin límite definido'}</Dato>
          <Dato etiqueta="Especialidad">{ficha.especialidad ?? '—'}</Dato>
          <Dato etiqueta="Vinculación">{ficha.fecha_vinculacion ? formatoFecha(`${ficha.fecha_vinculacion}T12:00:00-05:00`) : '—'}</Dato>
          <Dato etiqueta="Acuerdo de confidencialidad">{ficha.acuerdo_confidencialidad ? 'Firmado' : 'No firmado'}</Dato>
        </dl>
      </section>
    )
  }

  if (pestana === 'horario') {
    const [franjas, bloqueos] = await Promise.all([ficha.es_abogado ? franjasDe(id) : Promise.resolve([]), bloqueosDe(id)])
    const vista: BloqueoVista[] = bloqueos.map((b) => ({
      id: b.id, desde: b.desde, hasta: b.hasta, tipo: b.tipo, motivo: b.motivo,
      tipo_etiqueta: ETIQUETA_BLOQUEO[b.tipo] ?? b.tipo,
      rango: `${formatoFechaHora(b.desde)} – ${formatoFechaHora(b.hasta)}`,
    }))
    contenido = (
      <div className="space-y-10">
        <section aria-labelledby="h-semana" className="space-y-4">
          <h2 id="h-semana" className={TITULO}>Horario semanal de citas</h2>
          {!ficha.es_abogado ? (
            <p className="font-montserrat text-xs text-text-muted">Esta persona no está marcada como abogado: no tiene horario de citas.</p>
          ) : (
            <>
              {franjas.length === 0 && (
                <p className="font-montserrat text-xs text-text-muted">Este abogado aún no tiene horario configurado: no se le pueden agendar citas.</p>
              )}
              <HorarioEditor personalId={id} inicial={franjas} editable={puedeEditarHorario(personal)} />
            </>
          )}
        </section>
        <section aria-labelledby="h-bloqueos" className="space-y-4">
          <h2 id="h-bloqueos" className={TITULO}>Ausencias</h2>
          <BloqueosPanel personalId={id} bloqueos={vista} editable={puedeGestionarBloqueos(personal, id)} />
        </section>
      </div>
    )
  }

  if (pestana === 'acceso') {
    const historial = await historialCuenta(id)
    const propia = id === personal.id
    contenido = (
      <div className="space-y-8">
        {aviso === 'editado' && <Franja tipo="exito">Cambios guardados.</Franja>}
        <section aria-labelledby="cuenta" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="cuenta" className={TITULO}>Cuenta</h2>
            {!propia && <Link href={`/admin/crm/personal/${id}/cuenta`} className={BOTON_BARRA}>Editar datos de la cuenta</Link>}
          </div>
          <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
            <Dato etiqueta="Correo de la cuenta">{ficha.correo ?? '—'}</Dato>
            <Dato etiqueta="Rol">{etiquetaRol}</Dato>
            <Dato etiqueta="Estado">{ficha.activo ? 'Activo' : 'Inactivo'}</Dato>
            <Dato etiqueta="Cuenta de acceso">{ficha.user_id ? 'Enlazada' : 'Sin cuenta (la invitación por correo se habilitará más adelante)'}</Dato>
          </dl>
          {propia ? (
            <p className="font-montserrat text-xs text-text-muted">No puedes cambiar el rol ni desactivar tu propia cuenta.</p>
          ) : (
            <AccesoPanel
              id={id}
              nombre={nombre}
              rol={ficha.rol}
              activo={ficha.activo}
              updatedAt={ficha.updated_at}
              roles={ROLES.map((r) => ({ valor: r, etiqueta: ROL_LABEL[r] }))}
            />
          )}
        </section>
        <section aria-labelledby="historial-cuenta">
          <h2 id="historial-cuenta" className={TITULO}>Historial de la cuenta</h2>
          {historial.length === 0 ? (
            <p className="mt-3 font-montserrat text-xs text-text-muted">Sin altas, cambios de rol ni desactivaciones registrados.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border border border-border bg-card-bg">
              {historial.map((h) => (
                <li key={h.id} className="space-y-0.5 px-5 py-3 font-montserrat text-xs">
                  <p className="text-text-light">
                    <span className="font-semibold">{h.etiqueta}</span>
                    {h.detalle && <span>: {h.detalle}</span>}
                  </p>
                  {h.motivo && <p className="break-words text-text-light/80">Motivo: {h.motivo}</p>}
                  <p className="text-text-muted">{formatoFechaHora(h.created_at)}{h.autor ? `, por ${h.autor}` : ''}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    )
  }

  return (
    <div className="space-y-8 px-4 pb-16 pt-8 sm:px-6">
      <UbicacionNombre nombre={nombre} />
      <div className="border-b border-border pb-6">
        {puede(personal.rol, 'personal.ver') && (
          <Link href="/admin/crm/personal" className="focus-gold font-montserrat text-[10px] uppercase tracking-widest text-text-muted hover:text-gold">← Personal</Link>
        )}
        <h1 className="mt-2 break-words font-cinzel text-3xl font-bold uppercase tracking-wider text-gold">{nombre}</h1>
        {veFicha && (
          <p className="mt-2 font-montserrat text-xs text-text-muted">{etiquetaRol}{!ficha.activo && ', inactivo'}</p>
        )}
      </div>

      {pestanas.length > 1 && (
        <nav aria-label="Secciones de la ficha" className="flex flex-wrap gap-x-6 gap-y-2 border-b border-border">
          {pestanas.map((clave) => (
            <Link
              key={clave}
              href={`/admin/crm/personal/${id}?tab=${clave}`}
              aria-current={pestana === clave ? 'page' : undefined}
              className={`focus-gold -mb-px border-b-2 pb-3 font-montserrat text-xs font-medium uppercase tracking-widest transition-colors ${
                pestana === clave ? 'border-gold text-gold' : 'border-transparent text-text-muted hover:text-gold/80'
              }`}
            >
              {ETIQUETA_PESTANA[clave]}
            </Link>
          ))}
        </nav>
      )}
      {pestanas.length === 1 && <h2 className="font-cinzel text-lg text-gold">{ETIQUETA_PESTANA[pestana]}</h2>}

      {contenido}
    </div>
  )
}
