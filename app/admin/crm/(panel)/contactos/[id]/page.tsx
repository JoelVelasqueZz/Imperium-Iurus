import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import AvisoAlEntrar from '@/components/crm/AvisoAlEntrar'
import CabeceraPagina from '@/components/crm/CabeceraPagina'
import DatosFaltantes from '@/components/crm/DatosFaltantes'
import ContactoAcciones from '@/components/crm/ContactoAcciones'
import Indicador from '@/components/crm/Indicador'
import { formatoFecha, formatoFechaHora } from '@/components/crm/formato'
import { perderiaContactoAlReservar, personalDePagina } from '@/lib/crm/permisos'
import { alcancesDe } from '@/lib/crm/visibilidad'
import { ETIQUETA_CANAL_ORIGEN, ETIQUETA_IDENTIFICACION, ETIQUETA_PREFERENCIA, etiquetaDe } from '@/lib/crm/etiquetas'
import { uuidSchema } from '@/lib/crm/schemas'
import { detalleContacto, type DetalleContacto } from '@/lib/crm/detalles'
import { ETIQUETA_ETAPA } from '@/lib/crm/contactos'
import { ETIQUETA_ESTADO, FASE_ESTADO, type Estado } from '@/lib/crm/estados'
import { Correo, Telefono } from '@/components/crm/DatosContacto'
import { TITULO_SECCION } from '@/components/crm/estilos'

export const dynamic = 'force-dynamic'

const RELLENO_FASE = { por_atender: 'contorno', en_tramite: 'dorado', activo: 'claro', terminado: 'atenuado' } as const

function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="font-inter text-sm text-suave">{etiqueta}</dt>
      <dd className="mt-1 break-words font-inter text-base text-texto">{children}</dd>
    </div>
  )
}

export default async function ContactoPage({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ aviso?: string }> }) {
  const personal = await personalDePagina(['direccion', 'coordinacion', 'asistencia', 'asociado'])
  const { id } = await params
  const { aviso } = await searchParams
  if (!uuidSchema.safeParse(id).success) notFound()

  let detalle: DetalleContacto | null | undefined
  try {
    detalle = await detalleContacto(personal, id)
  } catch {
    detalle = undefined
  }
  if (detalle === undefined) redirect('/admin/crm') // módulo no disponible o error
  if (detalle === null) notFound() // no existe o no le corresponde verlo

  const { contacto: c, vinculados, solicitudes, duplicados, permisos } = detalle

  // Datos que se llenan en el formulario de edición: con valor se muestran; vacíos, se cuentan en una línea.
  const opcionales: [string, React.ReactNode][] = [
    ['Identificación', c.identificacion && (
      <>
        {etiquetaDe(ETIQUETA_IDENTIFICACION, c.tipo_identificacion)} {c.identificacion}
        {c.no_validado && <span className="ml-2 text-sm text-suave">(no validado)</span>}
      </>
    )],
    ['Ciudad', c.ciudad],
    ['Dirección', c.direccion],
    ['Preferencia', etiquetaDe(ETIQUETA_PREFERENCIA, c.preferencia_comunicacion)],
    ...(c.tipo === 'persona'
      ? [['Ocupación', c.ocupacion]] as [string, React.ReactNode][]
      : [['Nombre comercial', c.nombre_comercial], ['Sector', c.sector]] as [string, React.ReactNode][]),
    ['Cómo nos conoció', c.como_nos_conocio],
  ]
  const faltan = opcionales.filter(([, v]) => !v).length + (c.notas_internas ? 0 : 1)

  return (
    <div className="space-y-8 px-6 pb-16 pt-8">
      <CabeceraPagina
        volver={{ href: '/admin/crm/contactos', etiqueta: 'Contactos' }}
        titulo={c.nombre}
        subtitulo={
          <>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-suave">
              <span>{c.tipo === 'empresa' ? 'Empresa' : 'Persona'}</span>
              <Indicador forma="punto" relleno="dorado" texto={ETIQUETA_ETAPA[c.etapa_relacion] ?? c.etapa_relacion} />
              {c.reserva_reforzada && <span className="text-acento">Reserva reforzada</span>}
              {c.fusionado_en && <span>Ficha fusionada</span>}
            </p>
            {c.completar_apellidos && permisos.editar && (
              <p className="mt-3 text-sm text-suave">
                Falta separar los apellidos.{' '}
                <Link href={`/admin/crm/contactos/${c.id}/editar`} className="focus-gold text-acento underline-offset-2 hover:underline -my-3 inline-block py-3">Completar apellidos</Link>
              </p>
            )}
          </>
        }
      />

      <AvisoAlEntrar exito={aviso === 'creado' ? 'Contacto creado.' : aviso === 'editado' ? 'Cambios guardados.' : undefined} />

      <ContactoAcciones
        contactoId={c.id}
        tipo={c.tipo}
        updatedAt={c.updated_at}
        reservada={c.reserva_reforzada}
        noContinua={c.etapa_relacion === 'no_continua'}
        permisos={permisos}
        vinculados={vinculados}
        pierdeAccesoAlReservar={permisos.marcar_reserva && !c.reserva_reforzada && perderiaContactoAlReservar(personal.rol, c.id, (await alcancesDe(personal)).contactosActivos)}
      />

      <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
        <Dato etiqueta="Teléfono"><Telefono valor={c.telefono} /></Dato>
        <Dato etiqueta="Correo"><Correo valor={c.correo} /></Dato>
        {opcionales.map(([etiqueta, valor]) => valor ? <Dato key={etiqueta} etiqueta={etiqueta}>{valor}</Dato> : null)}
        {c.canal_primer_contacto && <Dato etiqueta="Primer contacto">{etiquetaDe(ETIQUETA_CANAL_ORIGEN, c.canal_primer_contacto)}</Dato>}
        <Dato etiqueta="Alta">{formatoFechaHora(c.created_at)}</Dato>
        {c.etapa_relacion === 'no_continua' && <Dato etiqueta="Motivo «no continúa»">{c.motivo_no_continua ?? '—'}</Dato>}
        {c.notas_internas && <div className="sm:col-span-2 xl:col-span-3"><Dato etiqueta="Notas internas"><span className="whitespace-pre-wrap">{c.notas_internas}</span></Dato></div>}
      </dl>

      <DatosFaltantes cuantos={faltan} href={permisos.editar ? `/admin/crm/contactos/${c.id}/editar` : undefined} />

      <section aria-labelledby="ct-solicitudes">
        <h2 id="ct-solicitudes" className={TITULO_SECCION}>Solicitudes</h2>
        {solicitudes.length === 0 ? (
          <p className="mt-3 font-inter text-sm leading-relaxed text-suave">Este contacto no tiene solicitudes visibles para ti.</p>
        ) : (
          <ul className="mt-3 divide-y divide-linea rounded-[10px] border border-linea bg-panel">
            {solicitudes.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-4 px-5 py-3 font-inter text-sm">
                <Link href={`/admin/crm/solicitudes/${s.id}`} className="focus-gold text-texto hover:text-acento -my-3 inline-block py-3">{s.codigo}</Link>
                <Indicador forma="punto" relleno={RELLENO_FASE[FASE_ESTADO[s.estado as Estado] ?? 'terminado']} texto={ETIQUETA_ESTADO[s.estado as Estado] ?? s.estado} />
                <span className="text-suave">{formatoFecha(s.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {duplicados.length > 0 && (
        <section aria-labelledby="ct-duplicados">
          <h2 id="ct-duplicados" className={TITULO_SECCION}>Posibles duplicados pendientes</h2>
          <ul className="mt-3 divide-y divide-linea rounded-[10px] border border-linea bg-panel">
            {duplicados.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-4 px-5 py-3 font-inter text-sm">
                <span className="text-suave">{d.coincidencia === 'correo' ? 'Mismo correo' : d.coincidencia === 'telefono' ? 'Mismo teléfono' : 'Mismo nombre'}</span>
                <Link href={`/admin/crm/duplicados/${d.id}`} className="focus-gold text-acento underline-offset-2 hover:underline -my-3 inline-block py-3">Comparar</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
