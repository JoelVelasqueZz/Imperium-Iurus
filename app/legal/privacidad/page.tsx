import type { Metadata } from 'next'
import PaginaLegal, { type EntradaIndice } from '@/components/legal/PaginaLegal'
import CorreoContacto from '@/components/shared/CorreoContacto'
import { SITE_URL } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Política de Privacidad | Imperium Iuris',
  description:
    'Política de privacidad de Imperium Iuris conforme a la Ley Orgánica de Protección de Datos Personales del Ecuador (LOPDP).',
  alternates: { canonical: `${SITE_URL}/legal/privacidad` },
}

const LAST_UPDATED = '30 de junio de 2026'

const INDICE: EntradaIndice[] = [
  ['responsable', 'I. Responsable del Tratamiento'],
  ['datos', 'II. Datos Personales que Recopilamos'],
  ['finalidad', 'III. Finalidad del Tratamiento'],
  ['base', 'IV. Base Legal del Tratamiento'],
  ['almacenamiento', 'V. Almacenamiento y Seguridad'],
  ['terceros', 'VI. Transferencia a Terceros'],
  ['derechos', 'VII. Derechos del Titular de los Datos'],
  ['conservacion', 'VIII. Tiempo de Conservación'],
  ['menores', 'IX. Menores de Edad'],
  ['cambios', 'X. Cambios en esta Política'],
  ['contacto-privacidad', 'XI. Contacto'],
]

export default function PrivacidadPage() {
  return (
    <PaginaLegal
      ruta="/legal/privacidad"
      titulo="Política de Privacidad"
      actualizado={LAST_UPDATED}
      entrada={<>IMPERIUM IURIS está comprometido con la protección de sus datos personales. Esta política describe cómo recopilamos, usamos y protegemos su información, en cumplimiento de la <strong className="font-semibold text-texto">Ley Orgánica de Protección de Datos Personales (LOPDP)</strong> de la República del Ecuador.</>}
      indice={INDICE}
    >

          {/* I */}
          <article id="responsable">
            <h2>
              I. Responsable del Tratamiento
            </h2>
            <div className="space-y-4">
              <p>
                El responsable del tratamiento de sus datos personales es el <strong>Estudio Jurídico Imperium Iuris</strong>, con domicilio en la ciudad de Guayaquil, Ecuador.
              </p>
              <div className="space-y-1">
                <p><span className="font-semibold text-texto">Razón Social:</span> Imperium Iuris</p>
                <p><CorreoContacto con={<><span className="font-semibold text-texto">Correo de contacto:</span> </>} sin={<><span className="font-semibold text-texto">Contacto:</span> </>} /></p>
                <p><span className="font-semibold text-texto">Ciudad:</span> Guayaquil, Ecuador</p>
                <p><span className="font-semibold text-texto">Marco legal aplicable:</span> LOPDP (Ley Orgánica de Protección de Datos Personales, R.O. Suplemento N.° 459, 26 de mayo de 2021)</p>
              </div>
            </div>
          </article>

          {/* II */}
          <article id="datos">
            <h2>
              II. Datos Personales que Recopilamos
            </h2>
            <div className="space-y-6">
              <p>
                Recopilamos únicamente los datos estrictamente necesarios para prestar los servicios solicitados. A continuación se detalla qué datos se recopilan según la interacción del usuario:
              </p>

              <div className="space-y-5">
                {[
                  {
                    titulo: 'Formulario de contacto y consulta',
                    datos: ['Nombre completo', 'Correo electrónico', 'Número de teléfono', 'Tipo de consulta', 'Mensaje o descripción del caso', 'Carácter confidencial de la consulta (checkbox)'],
                  },
                  {
                    titulo: 'Formulario de cita online',
                    datos: ['Nombre completo', 'Correo electrónico', 'Número de teléfono', 'Tipo de consulta', 'Fecha y hora preferida', 'Mensaje adicional (opcional)'],
                  },
                  {
                    titulo: 'Registro en el portal de cliente (Google OAuth)',
                    datos: ['Nombre y apellidos (desde perfil de Google)', 'Dirección de correo electrónico de Google', 'Foto de perfil de Google (opcional, si el perfil es público)'],
                  },
                  {
                    titulo: 'Chat cliente-abogado',
                    datos: ['Mensajes de texto enviados a través del chat', 'Identificador único de sesión', 'Fecha y hora de cada mensaje'],
                  },
                  {
                    titulo: 'Datos técnicos (recopilación automática)',
                    datos: ['Dirección IP', 'Tipo de navegador y versión', 'Sistema operativo', 'Páginas visitadas y tiempo de navegación', 'Datos de sesión (cookies de autenticación)'],
                  },
                ].map((cat) => (
                  <div key={cat.titulo}>
                    <p className="font-semibold text-texto">
                      {cat.titulo}
                    </p>
                    <ul className="list-disc space-y-1 pl-5">
                      {cat.datos.map((d) => (
                        <li key={d}>
                          {d}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </article>

          {/* III */}
          <article id="finalidad">
            <h2>
              III. Finalidad del Tratamiento
            </h2>
            <div className="space-y-4">
              <p>
                Sus datos personales son tratados para las siguientes finalidades:
              </p>
              <ol className="list-decimal space-y-1 pl-5">
                {[
                  'Gestionar y atender sus consultas, solicitudes de cita y mensajes enviados a través del Portal.',
                  'Establecer comunicación previa con el equipo de abogados para evaluar su caso.',
                  'Enviar confirmaciones de cita y notificaciones relacionadas con los servicios solicitados.',
                  'Autenticar su identidad y mantener la seguridad de su cuenta en el portal de cliente.',
                  'Cumplir con las obligaciones legales aplicables al ejercicio de la profesión jurídica.',
                  'Mejorar el funcionamiento y la experiencia del Portal mediante análisis técnico agregado y anónimo.',
                ].map((item, i) => (
                  <li key={i}>
                    {item}
                  </li>
                ))}
              </ol>
              <p>
                Sus datos <strong>no serán utilizados</strong> para fines de marketing, publicidad o envío de comunicaciones no solicitadas sin su consentimiento previo y expreso.
              </p>
            </div>
          </article>

          {/* IV */}
          <article id="base">
            <h2>
              IV. Base Legal del Tratamiento
            </h2>
            <div className="space-y-4">
              <p>
                El tratamiento de sus datos personales se fundamenta en alguna de las siguientes bases legales previstas en la LOPDP:
              </p>
              <div className="space-y-4">
                {[
                  {
                    base: 'Consentimiento del titular',
                    desc: 'Cuando el usuario completa un formulario, se registra en el portal o utiliza el chat, otorga su consentimiento expreso para el tratamiento de los datos conforme a esta política.',
                    art: 'Art. 6 lit. a) LOPDP',
                  },
                  {
                    base: 'Ejecución de una relación contractual',
                    desc: 'El tratamiento es necesario para la prestación de los servicios jurídicos solicitados y para la gestión de la relación cliente-abogado.',
                    art: 'Art. 6 lit. b) LOPDP',
                  },
                  {
                    base: 'Cumplimiento de obligaciones legales',
                    desc: 'El tratamiento puede ser necesario para cumplir con obligaciones legales aplicables al ejercicio de la abogacía en Ecuador.',
                    art: 'Art. 6 lit. c) LOPDP',
                  },
                  {
                    base: 'Interés legítimo',
                    desc: 'El tratamiento de datos técnicos de navegación para garantizar la seguridad e integridad del Portal y prevenir usos fraudulentos.',
                    art: 'Art. 6 lit. f) LOPDP',
                  },
                ].map((item) => (
                  <div key={item.base}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <p className="font-semibold text-texto">{item.base}</p>
                      <span className="shrink-0 text-sm text-suave">{item.art}</span>
                    </div>
                    <p>{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </article>

          {/* V */}
          <article id="almacenamiento">
            <h2>
              V. Almacenamiento y Seguridad
            </h2>
            <div className="space-y-4">
              <p>
                Sus datos son almacenados en la plataforma <strong>Supabase</strong> (infraestructura en servidores de AWS en Virginia del Norte, EE. UU.), que cumple con estándares internacionales de seguridad (SOC 2 Type II, ISO 27001).
              </p>
              <p>
                Las medidas de seguridad implementadas incluyen:
              </p>
              <ul className="list-disc space-y-1 pl-5">
                {[
                  'Cifrado en tránsito mediante TLS 1.2/1.3 para todas las comunicaciones.',
                  'Cifrado en reposo de los datos almacenados en la base de datos.',
                  'Políticas de seguridad a nivel de fila (Row Level Security) que garantizan que cada usuario accede únicamente a sus propios datos.',
                  'Autenticación mediante OAuth 2.0 con proveedores externos (Google) para el portal de cliente.',
                  'Acceso restringido al panel de administración mediante credenciales específicas y control de roles.',
                  'Copias de seguridad automáticas de la base de datos.',
                ].map((item, i) => (
                  <li key={i}>
                    {item}
                  </li>
                ))}
              </ul>
              <p>
                A pesar de las medidas técnicas adoptadas, ningún sistema de transmisión de datos por internet puede garantizar seguridad absoluta. El usuario asume los riesgos inherentes a la transmisión de información a través de internet.
              </p>
            </div>
          </article>

          {/* VI */}
          <article id="terceros">
            <h2>
              VI. Transferencia a Terceros
            </h2>
            <div className="space-y-4">
              <p>
                IMPERIUM IURIS no vende, alquila ni comparte sus datos personales con terceros con fines comerciales. Sus datos pueden ser accedidos por los siguientes encargados del tratamiento, en el marco estricto de la prestación del servicio:
              </p>
              <div className="border-b border-linea">
                {[
                  { proveedor: 'Supabase Inc.', rol: 'Almacenamiento de datos y autenticación', pais: 'EE. UU. (AWS)' },
                  { proveedor: 'Resend Inc.', rol: 'Envío de correos electrónicos transaccionales (confirmaciones de cita y notificaciones)', pais: 'EE. UU.' },
                  { proveedor: 'Google LLC', rol: 'Autenticación OAuth para el portal de cliente', pais: 'EE. UU.' },
                  { proveedor: 'Vercel Inc.', rol: 'Hosting y despliegue del sitio web', pais: 'EE. UU.' },
                ].map((t) => (
                  <div key={t.proveedor} className="border-t border-linea py-3 sm:grid sm:grid-cols-[8rem_1fr_auto] sm:gap-4">
                    <p>{t.proveedor}</p>
                    <p>{t.rol}</p>
                    <p className="text-sm sm:pt-0.5">{t.pais}</p>
                  </div>
                ))}
              </div>
              <p>
                Todos los encargados del tratamiento están sujetos a cláusulas contractuales de confidencialidad y seguridad. Las transferencias internacionales de datos se realizan conforme al Art. 54 y siguientes de la LOPDP, dado que los países receptores cuentan con niveles adecuados de protección o se aplican garantías apropiadas.
              </p>
              <p>
                Sus datos podrán ser divulgados a autoridades públicas ecuatorianas cuando así lo exija la ley o una orden judicial.
              </p>
            </div>
          </article>

          {/* VII */}
          <article id="derechos">
            <h2>
              VII. Derechos del Titular de los Datos
            </h2>
            <div className="space-y-4">
              <p>
                De conformidad con los artículos 20 a 33 de la LOPDP, usted tiene los siguientes derechos sobre sus datos personales:
              </p>
              <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                {[
                  {
                    derecho: 'Acceso',
                    desc: 'Obtener confirmación de si sus datos están siendo tratados y acceder a una copia de los mismos.',
                    art: 'Art. 20 LOPDP',
                  },
                  {
                    derecho: 'Rectificación',
                    desc: 'Solicitar la corrección de datos personales inexactos o incompletos.',
                    art: 'Art. 22 LOPDP',
                  },
                  {
                    derecho: 'Eliminación',
                    desc: 'Solicitar la supresión de sus datos cuando ya no sean necesarios o cuando retire su consentimiento.',
                    art: 'Art. 23 LOPDP',
                  },
                  {
                    derecho: 'Oposición',
                    desc: 'Oponerse al tratamiento de sus datos en determinadas circunstancias, incluyendo el uso para fines de marketing.',
                    art: 'Art. 24 LOPDP',
                  },
                  {
                    derecho: 'Portabilidad',
                    desc: 'Recibir sus datos en un formato estructurado, de uso común y lectura mecánica, y transmitirlos a otro responsable.',
                    art: 'Art. 25 LOPDP',
                  },
                  {
                    derecho: 'Limitación del tratamiento',
                    desc: 'Solicitar la suspensión del tratamiento de sus datos en ciertas situaciones previstas por la ley.',
                    art: 'Art. 26 LOPDP',
                  },
                ].map((d) => (
                  <div key={d.derecho}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <p className="font-semibold text-texto">{d.derecho}</p>
                      <span className="shrink-0 text-sm text-suave">{d.art}</span>
                    </div>
                    <p>{d.desc}</p>
                  </div>
                ))}
              </div>
              <div className="border-l-2 border-gold pl-4">
                <p className="font-semibold text-texto">
                  Cómo ejercer sus derechos
                </p>
                <p className="mt-2">
                  Para ejercer cualquiera de los derechos anteriores,{' '}
                  <CorreoContacto con="envíe un correo electrónico a " sin="use nuestro " />{' '}
                  indicando su nombre completo, el derecho que desea ejercer y, en su caso, la información adicional necesaria para atender su solicitud. Responderemos en un plazo máximo de{' '}
                  <strong>15 días hábiles</strong> conforme al Art. 10 de la LOPDP.
                </p>
                <p className="mt-2">
                  Si considera que sus derechos no han sido atendidos, puede presentar una reclamación ante la{' '}
                  <strong>Autoridad de Protección de Datos Personales del Ecuador</strong>{' '}
                  (creada mediante los Arts. 62 y ss. de la LOPDP).
                </p>
              </div>
            </div>
          </article>

          {/* VIII */}
          <article id="conservacion">
            <h2>
              VIII. Tiempo de Conservación
            </h2>
            <div className="space-y-4">
              <p>
                Sus datos serán conservados durante el tiempo estrictamente necesario para cumplir las finalidades descritas en esta política, y posteriormente durante el tiempo requerido para cumplir con obligaciones legales o para la formulación, ejercicio o defensa de reclamaciones jurídicas.
              </p>
              <div className="border-b border-linea">
                {[
                  { tipo: 'Consultas y formularios de contacto', plazo: '5 años desde la última interacción' },
                  { tipo: 'Datos de citas agendadas', plazo: '5 años desde la fecha de la cita' },
                  { tipo: 'Mensajes del chat cliente-abogado', plazo: 'Mientras la cuenta esté activa + 3 años' },
                  { tipo: 'Datos de cuenta del portal de cliente', plazo: 'Mientras la cuenta esté activa o hasta solicitud de eliminación' },
                  { tipo: 'Datos de sesión y técnicos', plazo: '12 meses desde la última sesión' },
                ].map((item) => (
                  <div key={item.tipo} className="border-t border-linea py-3">
                    <p>{item.tipo}</p>
                    <p className="font-semibold text-texto">{item.plazo}</p>
                  </div>
                ))}
              </div>
              <p>
                Transcurridos estos plazos, los datos serán eliminados o anonimizados de forma segura.
              </p>
            </div>
          </article>

          {/* IX */}
          <article id="menores">
            <h2>
              IX. Menores de Edad
            </h2>
            <div className="space-y-4">
              <p>
                El Portal no está dirigido a menores de 18 años. No recopilamos conscientemente datos personales de menores de edad. Si usted es padre, madre o tutor legal y detecta que un menor ha proporcionado datos personales a través del Portal, le rogamos que lo comunique{' '}
                <CorreoContacto con="a " sin="a través del " />{' '}
                para proceder a su inmediata eliminación.
              </p>
            </div>
          </article>

          {/* X */}
          <article id="cambios">
            <h2>
              X. Cambios en esta Política
            </h2>
            <div className="space-y-4">
              <p>
                IMPERIUM IURIS se reserva el derecho de actualizar esta Política de Privacidad para adaptarla a novedades legislativas, reglamentarias o de práctica empresarial. La fecha de última actualización figura siempre al inicio del documento.
              </p>
              <p>
                Le recomendamos revisar periódicamente esta política. Si los cambios son significativos y afectan al tratamiento de sus datos, le notificaremos por correo electrónico o mediante un aviso destacado en el Portal.
              </p>
            </div>
          </article>

          {/* XI */}
          <article id="contacto-privacidad">
            <h2>
              XI. Contacto
            </h2>
            <div className="space-y-4">
              <p>
                Para cualquier consulta, reclamación o solicitud relacionada con el tratamiento de sus datos personales:
              </p>
              <p>
                <CorreoContacto con="Correo electrónico: " sin="Escríbanos por el " />
              </p>
              <p>
                Dirección: Guayaquil, Ecuador
              </p>
            </div>
          </article>
    </PaginaLegal>
  )
}
