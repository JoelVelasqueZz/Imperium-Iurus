'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { ArrowLeft, CalendarClock, ChevronRight, Clock, Phone, Plus, X, type LucideIcon } from 'lucide-react'
import type { SiteConfig } from '@/lib/config'
import { esPerfil, telefonoValido } from '@/lib/config-utils'
import { etiquetaDia, momentoGuayaquil } from '@/lib/fechas'
import BarraGuardar from '@/components/admin/ui/BarraGuardar'
import Cabecera from '@/components/admin/ui/Cabecera'
import SalidaSinGuardar from '@/components/admin/ui/SalidaSinGuardar'
import Button from '@/components/ui/Button'
import Campo from '@/components/ui/Campo'

type Clave = 'contacto' | 'redes_sociales' | 'horario_atencion' | 'horario_citas' | 'festivos'
type Borrador = Pick<SiteConfig, Clave>
type Tema = 'contacto' | 'horario' | 'citas'

// Cada tema guarda sus claves juntas.
const TEMAS: { id: Tema; nombre: string; resumen: string; icono: LucideIcon; claves: Clave[]; accion: string }[] = [
  { id: 'contacto', nombre: 'Contacto y redes', resumen: 'Teléfono, WhatsApp, correo, dirección y perfiles', icono: Phone, claves: ['contacto', 'redes_sociales'], accion: 'Guardar contacto y redes' },
  { id: 'horario', nombre: 'Horario de atención', resumen: 'Días y horas en que contestan, y el mensaje cuando no', icono: Clock, claves: ['horario_atencion'], accion: 'Guardar horario' },
  { id: 'citas', nombre: 'Citas y feriados', resumen: 'Días, horas e intervalo para reservar, y fechas bloqueadas', icono: CalendarClock, claves: ['horario_citas', 'festivos'], accion: 'Guardar citas y feriados' },
]

const NOMBRES: Record<Clave, string> = {
  contacto: 'los datos de contacto', redes_sociales: 'las redes sociales', horario_atencion: 'el horario de atención',
  horario_citas: 'el horario de citas', festivos: 'los feriados',
}

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const INTERVALOS = [15, 20, 30, 45, 60]
const COPIA = 'configuracion-borrador'

const tomar = (c: Borrador): Borrador => ({
  contacto: c.contacto, redes_sociales: c.redes_sociales, horario_atencion: c.horario_atencion,
  horario_citas: c.horario_citas, festivos: c.festivos,
})
const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** El tema va en la dirección, para que Atrás del teléfono vuelva a la lista. */
function irA(tema: Tema | null) {
  window.history.pushState(null, '', tema ? `?tema=${tema}` : window.location.pathname)
  window.scrollTo(0, 0)
}

async function guardarClave(clave: Clave, valor: unknown): Promise<boolean> {
  try {
    const res = await fetch('/api/admin/configuracion', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clave, valor }),
    })
    return res.ok
  } catch {
    return false
  }
}

function Dias({ etiqueta, value, onChange }: { etiqueta: string; value: number[]; onChange: (v: number[]) => void }) {
  const alternar = (d: number) =>
    onChange(value.includes(d) ? value.filter((x) => x !== d) : [...value, d].sort((a, b) => a - b))
  return (
    <fieldset>
      <legend className="mb-1.5 text-base font-medium text-texto">{etiqueta}</legend>
      <div className="flex flex-wrap gap-x-6">
        {/* De lunes a domingo, aunque el domingo se guarde como 0. */}
        {[1, 2, 3, 4, 5, 6, 0].map((d) => (
          <label key={d} className="flex min-h-11 min-w-28 cursor-pointer items-center gap-3 text-base text-texto">
            <input type="checkbox" checked={value.includes(d)} onChange={() => alternar(d)} className="h-5 w-5 accent-gold" />
            {DIAS[d]}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function TextosAparte({ children }: { children: React.ReactNode }) {
  return (
    <div className="border-t border-linea pt-5 text-base text-suave">
      <p className="font-semibold text-texto">Estos textos no cambian solos</p>
      <div className="mt-2 space-y-2">{children}</div>
    </div>
  )
}

export default function ConfiguracionAdmin({ initialConfig }: { initialConfig: SiteConfig }) {
  const param = useSearchParams().get('tema')
  const elegido = TEMAS.find((t) => t.id === param) ?? null
  const tema = elegido ?? TEMAS[0]

  const [prevInitial, setPrevInitial] = useState(initialConfig)
  const [base, setBase] = useState<Borrador>(() => tomar(initialConfig))
  const [b, setB] = useState<Borrador>(base)
  const [guardando, setGuardando] = useState(false)
  const [guardado, setGuardado] = useState<Tema | null>(null)
  const [error, setError] = useState<{ tema: Tema; texto: string } | null>(null)
  const [recuperado, setRecuperado] = useState(false)
  const [nuevaFecha, setNuevaFecha] = useState('')

  const sucias = (claves: Clave[]) => claves.some((c) => !igual(b[c], base[c]))
  const haySucios = !igual(b, base)

  // Si el servidor manda datos nuevos, se toman salvo que haya algo sin guardar.
  if (initialConfig !== prevInitial) {
    setPrevInitial(initialConfig)
    setBase(tomar(initialConfig))
    if (!haySucios) setB(tomar(initialConfig))
  }

  // El botón Atrás del navegador no siempre se puede interceptar: queda una copia en esta pestaña.
  useEffect(() => {
    try {
      const copia = sessionStorage.getItem(COPIA)
      if (!copia) return
      const previo = JSON.parse(copia) as Borrador
      setB((actual) => ({ ...actual, ...previo }))
      setRecuperado(true)
    } catch { /* copia ilegible: se ignora */ }
  }, [])
  useEffect(() => {
    if (haySucios) sessionStorage.setItem(COPIA, JSON.stringify(b))
    else sessionStorage.removeItem(COPIA)
  }, [b, haySucios])

  function poner<C extends Clave>(clave: C, cambio: Partial<Borrador[C]>) {
    setGuardado(null)
    setB((p) => ({ ...p, [clave]: { ...p[clave], ...cambio } }))
  }

  async function guardar() {
    setGuardando(true)
    setError(null)
    const enviado = b
    const res = await Promise.all(tema.claves.map(async (c) => [c, await guardarClave(c, enviado[c])] as const))
    const bien = res.filter(([, ok]) => ok).map(([c]) => c)
    const mal = res.filter(([, ok]) => !ok).map(([c]) => c)
    setBase((p) => ({ ...p, ...Object.fromEntries(bien.map((c) => [c, enviado[c]])) }))
    setGuardando(false)
    if (mal.length) {
      setError({
        tema: tema.id,
        texto: `No se guardaron ${mal.map((c) => NOMBRES[c]).join(' ni ')}.${bien.length ? ` Sí se guardaron ${bien.map((c) => NOMBRES[c]).join(' y ')}.` : ''} Revise la conexión e intente de nuevo; lo escrito sigue aquí.`,
      })
      return
    }
    setRecuperado(false)
    setGuardado(tema.id)
    setTimeout(() => setGuardado(null), 3000)
  }

  function descartar() {
    setError(null)
    setRecuperado(false)
    setB((p) => ({ ...p, ...Object.fromEntries(tema.claves.map((c) => [c, base[c]])) }))
  }

  function agregarFecha() {
    if (!nuevaFecha || b.festivos.fechas.includes(nuevaFecha)) return
    poner('festivos', { fechas: [...b.festivos.fechas, nuevaFecha].sort() })
    setNuevaFecha('')
  }

  const hoy = momentoGuayaquil().slice(0, 10)
  const { contacto, redes_sociales: redes, horario_atencion: atencion, horario_citas: citas, festivos } = b

  return (
    <>
      <div className={elegido ? 'hidden lg:block' : ''}>
        <Cabecera titulo="Configuración del sitio" descripcion="Los demás textos y las fotos se editan en el propio sitio, con el modo edición." acciones={<Button href="/" target="_blank" variant="secondary" compacto>Abrir el sitio</Button>} />
      </div>

      <div className="lg:grid lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-10">
        <nav aria-label="Temas" className={elegido ? 'hidden lg:block' : ''}>
          <ul className="divide-y divide-linea border-y border-linea lg:divide-y-0 lg:border-0">
            {TEMAS.map(({ id, nombre, resumen, icono: Icono, claves }) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => { if (id !== elegido?.id) irA(id) }}
                  aria-current={id === tema.id ? 'true' : undefined}
                  className={`flex w-full items-center gap-4 py-4 text-left lg:rounded-md lg:px-3 lg:py-3 lg:hover:bg-texto/10 ${id === tema.id ? 'lg:bg-texto/10' : ''}`}
                >
                  <Icono size={22} className="shrink-0 text-acento" aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-semibold text-texto">{nombre}</span>
                    <span className="block text-base text-suave lg:hidden">{resumen}</span>
                    {sucias(claves) && <span className="mt-0.5 block text-sm font-medium text-acento">Sin guardar</span>}
                  </span>
                  <ChevronRight size={20} className="shrink-0 text-suave lg:hidden" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className={`max-w-2xl ${elegido ? '' : 'hidden lg:block'}`}>
          <Button variant="tertiary" compacto onClick={() => irA(null)} className="-mt-2 mb-2 lg:hidden"><ArrowLeft size={18} aria-hidden="true" /> Todos los temas</Button>
          <h2 className="mb-5 text-xl font-semibold text-texto">{tema.nombre}</h2>
          {recuperado && sucias(tema.claves) && <p role="status" className="mb-5 text-base text-suave">Se recuperaron cambios que no había guardado.</p>}

          {tema.id === 'contacto' && (
            <div className="space-y-5">
              <Campo etiqueta="Teléfono" ayuda={telefonoValido(contacto.telefono) ? 'El que marca el botón Llamar en todo el sitio.' : 'Con este número el sitio oculta el botón Llamar. Escríbalo completo.'}>
                {(c) => <input {...c} type="tel" value={contacto.telefono} onChange={(e) => poner('contacto', { telefono: e.target.value })} />}
              </Campo>
              <Campo etiqueta="WhatsApp" ayuda="Con código de país, por ejemplo +593 9…">
                {(c) => <input {...c} type="tel" value={contacto.whatsapp} onChange={(e) => poner('contacto', { whatsapp: e.target.value })} />}
              </Campo>
              <Campo etiqueta="Mensaje de WhatsApp" ayuda="Aparece ya escrito cuando alguien abre WhatsApp desde el sitio.">
                {(c) => <textarea {...c} rows={3} value={contacto.whatsapp_mensaje} onChange={(e) => poner('contacto', { whatsapp_mensaje: e.target.value })} />}
              </Campo>
              <Campo etiqueta="Correo electrónico" ayuda="Si lo deja vacío, el sitio no muestra ningún correo.">
                {(c) => <input {...c} type="email" value={contacto.correo} onChange={(e) => poner('contacto', { correo: e.target.value })} />}
              </Campo>
              <Campo etiqueta="Dirección">
                {(c) => <input {...c} value={contacto.direccion} onChange={(e) => poner('contacto', { direccion: e.target.value })} />}
              </Campo>
              <Campo etiqueta="Texto del horario" ayuda="Se lee en el pie y en Contacto. Escríbalo igual que el horario de atención.">
                {(c) => <input {...c} value={contacto.horas} onChange={(e) => poner('contacto', { horas: e.target.value })} />}
              </Campo>
              <Campo etiqueta="Texto de urgencias" ayuda="Va junto al horario.">
                {(c) => <input {...c} value={contacto.emergencia} onChange={(e) => poner('contacto', { emergencia: e.target.value })} />}
              </Campo>

              <h3 className="border-t border-linea pt-6 text-lg font-semibold text-texto">Redes sociales</h3>
              {(['linkedin', 'instagram', 'facebook'] as const).map((red) => (
                <Campo
                  key={red}
                  etiqueta={{ linkedin: 'LinkedIn', instagram: 'Instagram', facebook: 'Facebook' }[red]}
                  ayuda={redes[red] && !esPerfil(redes[red]) ? 'Esta dirección abre la portada de la red, no su perfil. Pegue la dirección completa del perfil o déjelo vacío para que no se muestre.' : 'Déjelo vacío si no tiene.'}
                >
                  {(c) => <input {...c} type="url" value={redes[red]} onChange={(e) => poner('redes_sociales', { [red]: e.target.value })} />}
                </Campo>
              ))}
            </div>
          )}

          {tema.id === 'horario' && (
            <div className="space-y-6">
              <p className="text-base text-suave">En este horario el sitio destaca Llamar. Fuera de él destaca WhatsApp y muestra el mensaje de abajo.</p>
              <Dias etiqueta="Días de atención" value={atencion.dias} onChange={(dias) => poner('horario_atencion', { dias })} />
              <div className="grid grid-cols-2 gap-4">
                <Campo etiqueta="Desde">{(c) => <input {...c} type="time" value={atencion.hora_inicio} onChange={(e) => poner('horario_atencion', { hora_inicio: e.target.value })} />}</Campo>
                <Campo etiqueta="Hasta">{(c) => <input {...c} type="time" value={atencion.hora_fin} onChange={(e) => poner('horario_atencion', { hora_fin: e.target.value })} />}</Campo>
              </div>
              <Campo etiqueta="Mensaje fuera de horario">
                {(c) => <textarea {...c} rows={3} value={atencion.mensaje_fuera} onChange={(e) => poner('horario_atencion', { mensaje_fuera: e.target.value })} />}
              </Campo>
              <TextosAparte>
                <p>El pie y Contacto dicen “{contacto.horas}”.</p>
                <Button variant="tertiary" compacto onClick={() => irA('contacto')}>Corregirlo en Contacto y redes</Button>
              </TextosAparte>
            </div>
          )}

          {tema.id === 'citas' && (
            <div className="space-y-6">
              <Dias etiqueta="Días en que se puede reservar" value={citas.dias} onChange={(dias) => poner('horario_citas', { dias })} />
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <Campo etiqueta="Desde">{(c) => <input {...c} type="time" value={citas.hora_inicio} onChange={(e) => poner('horario_citas', { hora_inicio: e.target.value })} />}</Campo>
                <Campo etiqueta="Hasta">{(c) => <input {...c} type="time" value={citas.hora_fin} onChange={(e) => poner('horario_citas', { hora_fin: e.target.value })} />}</Campo>
                <Campo etiqueta="Una cita cada" className="col-span-2 sm:col-span-1">
                  {(c) => (
                    <select {...c} value={citas.intervalo} onChange={(e) => poner('horario_citas', { intervalo: Number(e.target.value) })}>
                      {INTERVALOS.map((i) => <option key={i} value={i}>{i} minutos</option>)}
                    </select>
                  )}
                </Campo>
              </div>
              <TextosAparte>
                <p>La página Agenda dice “{initialConfig.agenda_page.horario_texto1}” y “{initialConfig.agenda_page.horario_texto2}”.</p>
                <Button href="/agenda" target="_blank" variant="tertiary" compacto>Corregirlo en la página Agenda</Button>
              </TextosAparte>

              <div className="border-t border-linea pt-6">
                <h3 className="text-lg font-semibold text-texto">Feriados y días sin citas</h3>
                <div className="mt-4 flex items-end gap-3">
                  <Campo etiqueta="Fecha" className="min-w-0 flex-1">
                    {(c) => <input {...c} type="date" value={nuevaFecha} onChange={(e) => setNuevaFecha(e.target.value)} />}
                  </Campo>
                  <Button variant="secondary" onClick={agregarFecha} disabled={!nuevaFecha}><Plus size={18} aria-hidden="true" /> Agregar</Button>
                </div>
                {festivos.fechas.length === 0 ? (
                  <p className="mt-4 text-base text-suave">No hay días bloqueados. Agregue una fecha y nadie podrá reservar ese día.</p>
                ) : (
                  <ul className="mt-4 divide-y divide-linea border-y border-linea">
                    {festivos.fechas.map((f) => (
                      <li key={f} className="flex items-center justify-between gap-3 py-1 text-base text-texto">
                        {etiquetaDia(f, hoy)}
                        <button type="button" onClick={() => poner('festivos', { fechas: festivos.fechas.filter((x) => x !== f) })} aria-label={`Quitar ${etiquetaDia(f, hoy)}`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-suave hover:bg-texto/10 hover:text-texto">
                          <X size={20} aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          <BarraGuardar
            sucio={sucias(tema.claves)}
            guardando={guardando}
            guardado={guardado === tema.id}
            error={error?.tema === tema.id ? error.texto : null}
            mensaje={`Cambios sin guardar en ${tema.nombre}`}
            accion={tema.accion}
            onGuardar={guardar}
            onDescartar={descartar}
          />
        </div>
      </div>

      <SalidaSinGuardar activo={haySucios} onDescartar={() => sessionStorage.removeItem(COPIA)} />
    </>
  )
}
