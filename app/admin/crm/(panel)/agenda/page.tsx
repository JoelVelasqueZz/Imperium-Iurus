import Link from 'next/link'
import { redirect } from 'next/navigation'
import AgendaBarra, { resumenHorario } from '@/components/crm/AgendaBarra'
import AgendaMes, { type CeldaMes } from '@/components/crm/AgendaMes'
import AgendaSemana, { type DiaAgenda } from '@/components/crm/AgendaSemana'
import SinAbogadoResumen from '@/components/crm/SinAbogadoResumen'
import { BOTON_BARRA } from '@/components/crm/estilos'
import { abogadosVisiblesEnAgenda, personalDePagina, puedeEditarHorario, puedeGestionarCitaSinCaso, puedeVerHorario } from '@/lib/crm/permisos'
import { abogadosActivos, bloqueosEnRango, ETIQUETA_BLOQUEO, franjasDe } from '@/lib/crm/horarios'
import { citasParaPantalla, fechasDeCitasActivas, listarCitas } from '@/lib/crm/citas'
import { feriados } from '@/lib/crm/disponibilidad'
import { esFechaValida, fechaYMinutosGuayaquil, hoyGuayaquil, instanteGuayaquil, lunesDe, sumarDias } from '@/lib/crm/fechas'

export const dynamic = 'force-dynamic'

type Param = string | string[] | undefined
const uno = (v: Param) => (Array.isArray(v) ? v[0] : v)

/** Fecha válida (YYYY-MM-DD, años 2000–2100) o null: un valor inválido vuelve al predeterminado sin error. */
function fechaParam(v: Param): string | null {
  const f = uno(v)
  return f && esFechaValida(f) && Number(f.slice(0, 4)) >= 2000 && Number(f.slice(0, 4)) <= 2100 ? f : null
}
/** Mes válido (YYYY-MM, años 2000–2100) o null. */
function mesParam(v: Param): string | null {
  const m = uno(v)
  return m && /^\d{4}-(0[1-9]|1[0-2])$/.test(m) && Number(m.slice(0, 4)) >= 2000 && Number(m.slice(0, 4)) <= 2100 ? m : null
}

const formato = (f: string, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es-EC', { timeZone: 'UTC', ...o }).format(new Date(`${f}T12:00:00Z`))
const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const mesCorto = (f: string) => formato(f, { month: 'short' }).replace('.', '')

function rangoSemana(lunes: string, domingo: string): string {
  const dia = (f: string) => Number(f.slice(8, 10))
  const anio = (f: string) => f.slice(0, 4)
  if (lunes.slice(0, 7) === domingo.slice(0, 7)) return `${dia(lunes)} – ${dia(domingo)} ${mesCorto(domingo)} ${anio(domingo)}`
  if (anio(lunes) === anio(domingo)) return `${dia(lunes)} ${mesCorto(lunes)} – ${dia(domingo)} ${mesCorto(domingo)} ${anio(domingo)}`
  return `${dia(lunes)} ${mesCorto(lunes)} ${anio(lunes)} – ${dia(domingo)} ${mesCorto(domingo)} ${anio(domingo)}`
}

function horaLocal(iso: string): string {
  const { minutos } = fechaYMinutosGuayaquil(new Date(iso))
  return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`
}

/** Agenda: semana (lista por día) o mes (cuadrícula) de un abogado. D, C y A ven a todos; el asociado, la suya. */
export default async function AgendaPage({ searchParams }: {
  searchParams: Promise<{ abogado?: Param; semana?: Param; mes?: Param; vista?: Param }>
}) {
  const personal = await personalDePagina(['direccion', 'coordinacion', 'asistencia', 'asociado'])
  const sp = await searchParams
  const alcance = abogadosVisiblesEnAgenda(personal)

  // Parámetros validados; todo en America/Guayaquil.
  const hoy = hoyGuayaquil()
  const vista: 'semana' | 'mes' = uno(sp.vista) === 'mes' ? 'mes' : 'semana'
  const lunes = lunesDe(fechaParam(sp.semana) ?? hoy)
  const domingo = sumarDias(lunes, 6)
  const mes = mesParam(sp.mes) ?? hoy.slice(0, 7)
  const primerDia = `${mes}-01`
  const siguientePrimero = `${sumarDias(primerDia, 31).slice(0, 7)}-01`
  const ultimoDia = sumarDias(siguientePrimero, -1)

  let contenido
  try {
    const todos = await abogadosActivos()
    const abogados = alcance === 'todos' ? todos : todos.filter((a) => a.id === personal.id)
    // `abogado` solo se respeta si se pueden ver varios; con «propio» se ignora.
    const pedido = alcance === 'todos' ? uno(sp.abogado) : undefined
    const elegido = abogados.find((a) => a.id === pedido) ?? abogados[0] ?? null

    let dias: DiaAgenda[] = []
    const celdas: CeldaMes[][] = []
    let truncado = false
    let franjas: Awaited<ReturnType<typeof franjasDe>> = []

    const verSinAbogado = puedeGestionarCitaSinCaso(personal)
    // Reservas pendientes o confirmadas sin abogado: las próximas y también las de días pasados del período visto.
    const inicioPeriodo = vista === 'semana' ? lunes : lunesDe(primerDia)
    const desdeSinAbogado = inicioPeriodo < hoy ? inicioPeriodo : hoy
    const sinAbogado = verSinAbogado
      ? await citasParaPantalla(personal, await listarCitas(personal, { desde: desdeSinAbogado, sinAbogado: true, soloActivas: true }))
      : []

    if (elegido) {
      const href = (extra: Record<string, string>) => `/admin/crm/agenda?${new URLSearchParams({ abogado: elegido.id, ...extra })}`
      if (vista === 'semana') {
        const [f, bloqueos, citas, fer] = await Promise.all([
          franjasDe(elegido.id),
          bloqueosEnRango(elegido.id, instanteGuayaquil(lunes, '00:00').toISOString(), instanteGuayaquil(sumarDias(lunes, 7), '00:00').toISOString()),
          listarCitas(personal, { desde: lunes, hasta: domingo, abogadoId: elegido.id }),
          feriados(),
        ])
        franjas = f
        const vistaCitas = await citasParaPantalla(personal, citas)
        dias = Array.from({ length: 7 }, (_, i) => {
          const fecha = sumarDias(lunes, i)
          const ini = instanteGuayaquil(fecha, '00:00').getTime()
          const fin = instanteGuayaquil(sumarDias(fecha, 1), '00:00').getTime()
          return {
            fecha,
            titulo: mayuscula(formato(fecha, { weekday: 'long', day: 'numeric', month: 'long' })),
            feriado: fer.has(fecha),
            bloqueos: bloqueos
              .filter((b) => Date.parse(b.desde) < fin && Date.parse(b.hasta) > ini)
              .map((b) => {
                const d = Date.parse(b.desde) <= ini ? '00:00' : horaLocal(b.desde)
                const h = Date.parse(b.hasta) >= fin ? '24:00' : horaLocal(b.hasta)
                return `${ETIQUETA_BLOQUEO[b.tipo] ?? b.tipo} ${d === '00:00' && h === '24:00' ? '(todo el día)' : `${d}–${h}`}`
              }),
            citas: vistaCitas.filter((c) => c.fecha === fecha),
          }
        })
      } else {
        const [f, fechas] = await Promise.all([
          franjasDe(elegido.id),
          fechasDeCitasActivas(personal, { desde: lunesDe(primerDia), hasta: sumarDias(lunesDe(ultimoDia), 6), abogadoId: elegido.id }),
        ])
        franjas = f
        truncado = fechas.length >= 500
        const conteo = new Map<string, number>()
        for (const fecha of fechas) conteo.set(fecha, (conteo.get(fecha) ?? 0) + 1)
        const conSinAbogado = new Set(sinAbogado.map((c) => c.fecha))
        const inicio = lunesDe(primerDia)
        const fin = sumarDias(lunesDe(ultimoDia), 6)
        for (let sem = inicio; sem <= fin; sem = sumarDias(sem, 7)) {
          celdas.push(Array.from({ length: 7 }, (_, i) => {
            const fecha = sumarDias(sem, i)
            return {
              fecha,
              dia: Number(fecha.slice(8, 10)),
              dentro: fecha >= primerDia && fecha <= ultimoDia,
              esHoy: fecha === hoy,
              citas: conteo.get(fecha) ?? 0,
              sinAbogado: conSinAbogado.has(fecha),
              href: `${href({ vista: 'semana', semana: lunesDe(fecha) })}#dia-${fecha}`,
            }
          }))
        }
      }
    }

    contenido = { abogados, elegido, dias, celdas, truncado, franjas, sinAbogado }
  } catch {
    redirect('/admin/crm')
  }
  const { abogados, elegido, dias, celdas, truncado, franjas, sinAbogado } = contenido

  const url = (extra: Record<string, string>) =>
    `/admin/crm/agenda?${new URLSearchParams({ ...(elegido ? { abogado: elegido.id } : {}), ...extra })}`
  const semanaDeMes = hoy.slice(0, 7) === mes ? lunesDe(hoy) : lunesDe(primerDia)
  const mesDeSemana = sumarDias(lunes, 3).slice(0, 7)
  const mesAnterior = sumarDias(primerDia, -1).slice(0, 7)
  const mesSiguiente = siguientePrimero.slice(0, 7)
  const varios = alcance === 'todos' && abogados.length > 1

  return (
    <div className="space-y-6 px-6 pb-16 pt-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="font-cinzel text-3xl font-bold uppercase tracking-wider text-gold">Agenda</h1>
          <p className="mt-2 font-montserrat text-xs text-text-muted">
            Las citas se agendan desde el detalle de cada solicitud (pestaña «Citas»).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {elegido && puedeVerHorario(personal, elegido.id) && (
            <Link href={`/admin/crm/personal/${elegido.id}/horario`} className={BOTON_BARRA}>Horario y ausencias</Link>
          )}
          <Link href="/admin/crm/solicitudes" className="focus-gold font-montserrat text-xs text-gold underline underline-offset-2">Ir a solicitudes</Link>
        </div>
      </div>

      {abogados.length === 0 || !elegido ? (
        <>
          <p className="font-montserrat text-xs text-text-muted">
            {alcance === 'propio'
              ? 'Tu ficha no está marcada como abogado, así que no tienes agenda propia.'
              : 'Aún no hay abogados activos. Marca a una persona como abogado en su ficha del personal.'}
          </p>
          <SinAbogadoResumen citas={sinAbogado} />
        </>
      ) : (
        <>
          <AgendaBarra
            vista={vista}
            rango={vista === 'semana' ? rangoSemana(lunes, domingo) : formato(primerDia, { month: 'long', year: 'numeric' }).replace(' de ', ' ')}
            hrefAnterior={vista === 'semana' ? url({ vista: 'semana', semana: sumarDias(lunes, -7) }) : url({ vista: 'mes', mes: mesAnterior })}
            hrefSiguiente={vista === 'semana' ? url({ vista: 'semana', semana: sumarDias(lunes, 7) }) : url({ vista: 'mes', mes: mesSiguiente })}
            hrefHoy={vista === 'semana' ? url({ vista: 'semana', semana: lunesDe(hoy) }) : url({ vista: 'mes', mes: hoy.slice(0, 7) })}
            hrefSemana={url({ vista: 'semana', semana: vista === 'semana' ? lunes : semanaDeMes })}
            hrefMes={url({ vista: 'mes', mes: vista === 'mes' ? mes : mesDeSemana })}
            selector={varios ? { abogados, elegidoId: elegido.id } : null}
            ocultos={vista === 'semana' ? { vista: 'semana', semana: lunes } : { vista: 'mes', mes }}
            horario={resumenHorario(franjas)}
            nombreAbogado={elegido.nombre}
          />
          {franjas.length === 0 && (
            <p className="border border-border bg-card-bg px-4 py-3 font-montserrat text-xs text-text-muted">
              Este abogado aún no tiene horario configurado.{' '}
              {puedeEditarHorario(personal) && (
                <Link href={`/admin/crm/personal/${elegido.id}/horario`} className="focus-gold text-gold underline underline-offset-2">Configurar su horario</Link>
              )}
            </p>
          )}
          {vista === 'semana' ? (
            <AgendaSemana key={`${elegido.id}-${lunes}`} dias={dias} sinAbogado={sinAbogado} mostrarAbogado={varios} />
          ) : (
            <div className="space-y-4">
              <SinAbogadoResumen key={`${elegido.id}-${mes}`} citas={sinAbogado} />
              <AgendaMes semanas={celdas} truncado={truncado} />
            </div>
          )}
        </>
      )}
    </div>
  )
}
