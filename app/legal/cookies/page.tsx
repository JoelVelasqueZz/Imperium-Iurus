import type { Metadata } from 'next'
import PaginaLegal, { type EntradaIndice } from '@/components/legal/PaginaLegal'
import CorreoContacto from '@/components/shared/CorreoContacto'
import { SITE_URL } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Política de Cookies | Imperium Iuris',
  description:
    'Política de cookies de Imperium Iuris: qué cookies utilizamos, para qué y cómo gestionarlas.',
  alternates: { canonical: `${SITE_URL}/legal/cookies` },
}

const LAST_UPDATED = '30 de junio de 2026'

const INDICE: EntradaIndice[] = [
  ['que-son', 'I. ¿Qué son las cookies?'],
  ['cookies-que-usamos', 'II. Cookies que Utilizamos'],
  ['terceros', 'III. Cookies de Terceros'],
  ['gestion', 'IV. Cómo Gestionar las Cookies'],
  ['actualizaciones', 'V. Actualizaciones de esta Política'],
  ['contacto-cookies', 'VI. Contacto'],
]

const cookieTable = [
  {
    categoria: 'Estrictamente necesarias',
    descripcion:
      'Indispensables para el funcionamiento del Portal. Sin ellas, el sitio no puede operar correctamente.',
    cookies: [
      {
        nombre: 'sb-access-token',
        proveedor: 'Supabase',
        finalidad: 'Token de sesión JWT para autenticar al usuario en el portal de cliente.',
        duracion: 'Sesión (expira al cerrar el navegador o al renovarse)',
        tipo: 'HTTP Cookie',
      },
      {
        nombre: 'sb-refresh-token',
        proveedor: 'Supabase',
        finalidad: 'Token de refresco que permite renovar la sesión sin que el usuario vuelva a hacer login.',
        duracion: '60 días',
        tipo: 'HTTP Cookie',
      },
      {
        nombre: '__Host-next-auth.csrf-token',
        proveedor: 'Next.js',
        finalidad: 'Protección contra ataques CSRF (Cross-Site Request Forgery) en formularios.',
        duracion: 'Sesión',
        tipo: 'HTTP Cookie',
      },
    ],
  },
  {
    categoria: 'Funcionales',
    descripcion:
      'Mejoran la experiencia del usuario recordando preferencias y configuraciones previas.',
    cookies: [
      {
        nombre: 'pending_agenda / pending_contacto',
        proveedor: 'imperiumiuris.law',
        finalidad: 'Almacena temporalmente los datos del formulario mientras el usuario completa el proceso de autenticación con Google para evitar que tenga que volver a rellenarlos.',
        duracion: 'Sesión (sessionStorage — eliminada al cerrar la pestaña)',
        tipo: 'sessionStorage',
      },
    ],
  },
  {
    categoria: 'De análisis y rendimiento',
    descripcion:
      'Nos permiten conocer cómo los usuarios interactúan con el Portal para mejorar su funcionamiento. Los datos son agregados y anónimos.',
    cookies: [
      {
        nombre: 'No aplicable',
        proveedor: '—',
        finalidad: 'Actualmente no utilizamos herramientas de análisis de terceros (Google Analytics, Mixpanel, etc.). Los únicos datos de rendimiento que se recopilan son los logs del servidor de Vercel, que son agregados y no permiten identificar usuarios individuales.',
        duracion: '—',
        tipo: '—',
      },
    ],
  },
  {
    categoria: 'De terceros (OAuth)',
    descripcion:
      'Utilizadas por Google durante el proceso de autenticación con Google OAuth. Estas cookies son establecidas por Google y están sujetas a su propia política de privacidad.',
    cookies: [
      {
        nombre: 'Cookies de Google',
        proveedor: 'Google LLC',
        finalidad: 'Durante el proceso de login con Google OAuth, Google puede establecer sus propias cookies para gestionar la sesión de autenticación y proteger contra accesos no autorizados.',
        duracion: 'Variable (según política de Google)',
        tipo: 'HTTP Cookie / localStorage',
      },
    ],
  },
]

export default function CookiesPage() {
  return (
    <PaginaLegal
      ruta="/legal/cookies"
      titulo="Política de Cookies"
      actualizado={LAST_UPDATED}
      entrada="Esta política explica qué son las cookies, cuáles utilizamos en el Portal de IMPERIUM IURIS y cómo puede gestionarlas."
      indice={INDICE}
    >

          {/* Qué son las cookies */}
          <article id="que-son">
            <h2>
              I. ¿Qué son las cookies?
            </h2>
            <div className="space-y-4">
              <p>
                Las cookies son pequeños archivos de texto que los sitios web almacenan en el dispositivo del usuario (ordenador, tablet, smartphone) cuando este los visita. Permiten que el sitio recuerde información sobre la visita, como el idioma preferido o el estado de sesión, lo que facilita la navegación y hace que el sitio sea más útil.
              </p>
              <p>
                Además de cookies HTTP (almacenadas en el navegador), este Portal puede utilizar mecanismos de almacenamiento web similares, como <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-sm text-texto">localStorage</code> y <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-sm text-texto">sessionStorage</code>, que cumplen funciones equivalentes.
              </p>
              <p>
                En virtud de la Ley Orgánica de Protección de Datos Personales del Ecuador (LOPDP) y los principios de transparencia e información, le informamos con detalle sobre el uso de estos mecanismos en nuestro Portal.
              </p>
            </div>
          </article>

          {/* Tabla de cookies */}
          <article id="cookies-que-usamos">
            <h2>
              II. Cookies que Utilizamos
            </h2>
            <div className="space-y-10">
              {cookieTable.map((categoria) => (
                <div key={categoria.categoria}>
                  <div className="mb-4">
                    <p className="font-semibold text-texto">
                      {categoria.categoria}
                    </p>
                    <p>
                      {categoria.descripcion}
                    </p>
                  </div>
                  <div className="space-y-3">
                    {categoria.cookies.map((cookie) => (
                      <div
                        key={cookie.nombre} className="border-t border-linea pt-4"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                          <div>
                            <code className="break-all font-mono text-base font-semibold text-texto">
                              {cookie.nombre}
                            </code>
                            <span className="block text-sm">
                              Proveedor: {cookie.proveedor}
                            </span>
                          </div>
                          <span className="shrink-0 text-sm text-suave">
                            {cookie.tipo}
                          </span>
                        </div>
                        <p className="mt-1">
                          {cookie.finalidad}
                        </p>
                        <p className="mt-1 text-sm">
                          <span className="font-semibold text-texto">Duración:</span> {cookie.duracion}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </article>

          {/* Cookies de terceros */}
          <article id="terceros">
            <h2>
              III. Cookies de Terceros
            </h2>
            <div className="space-y-4">
              <p>
                El único tercero que puede establecer cookies en su dispositivo desde el Portal de IMPERIUM IURIS es <strong>Google LLC</strong>, durante el proceso de autenticación con Google OAuth. IMPERIUM IURIS no tiene control sobre las cookies que Google establece; su uso está sujeto a la{' '}
                <a
                  href="https://policies.google.com/privacy"
                  target="_blank"
                  rel="noopener noreferrer" className="text-acento underline underline-offset-4"
                >
                  Política de Privacidad de Google
                </a>
                .
              </p>
              <p>
                IMPERIUM IURIS <strong>no utiliza</strong> cookies de publicidad comportamental, redes de retargeting, ni comparte datos de navegación con plataformas de anuncios de terceros.
              </p>
            </div>
          </article>

          {/* Cómo gestionar cookies */}
          <article id="gestion">
            <h2>
              IV. Cómo Gestionar las Cookies
            </h2>
            <div className="space-y-6">
              <div>
                <p className="font-semibold text-texto">
                  Desde el navegador
                </p>
                <p className="mb-2">
                  Puede configurar su navegador para aceptar, rechazar o eliminar cookies en cualquier momento. Tenga en cuenta que deshabilitar las cookies estrictamente necesarias puede impedir el funcionamiento correcto del portal de cliente (inicio de sesión, chat, mis citas).
                </p>
                <div className="space-y-2">
                  {[
                    { nav: 'Google Chrome', url: 'https://support.google.com/chrome/answer/95647' },
                    { nav: 'Mozilla Firefox', url: 'https://support.mozilla.org/es/kb/habilitar-y-deshabilitar-cookies-sitios-web-rastrear-preferencias' },
                    { nav: 'Safari', url: 'https://support.apple.com/es-es/guide/safari/sfri11471/mac' },
                    { nav: 'Microsoft Edge', url: 'https://support.microsoft.com/es-es/microsoft-edge/eliminar-las-cookies-en-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09' },
                  ].map((b) => (
                    <div key={b.nav} className="flex flex-wrap items-center justify-between gap-x-4 border-t border-linea">
                      <span>{b.nav}</span>
                      <a
                        href={b.url}
                        target="_blank"
                        rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-acento underline underline-offset-4"
                      >
                        Ver instrucciones →
                      </a>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="font-semibold text-texto">
                  Eliminar datos de sessionStorage / localStorage
                </p>
                <p>
                  Para eliminar los datos de almacenamiento de sesión almacenados por el Portal (por ejemplo, los datos de formulario guardados temporalmente), puede hacerlo desde las herramientas de desarrollador de su navegador:{' '}
                  <kbd className="rounded bg-secondary px-2 py-0.5 font-mono text-sm text-texto">F12</kbd>
                  {' → '}
                  <kbd className="rounded bg-secondary px-2 py-0.5 font-mono text-sm text-texto">Application</kbd>
                  {' → '}
                  <kbd className="rounded bg-secondary px-2 py-0.5 font-mono text-sm text-texto">Storage</kbd>
                  {' → '}
                  <kbd className="rounded bg-secondary px-2 py-0.5 font-mono text-sm text-texto">Clear site data</kbd>.
                </p>
              </div>

              <div>
                <p className="font-semibold text-texto">
                  Cerrar sesión
                </p>
                <p>
                  Al hacer clic en «Cerrar sesión» en el portal de cliente, las cookies de sesión de Supabase son eliminadas automáticamente de su dispositivo.
                </p>
              </div>
            </div>
          </article>

          {/* Actualizaciones */}
          <article id="actualizaciones">
            <h2>
              V. Actualizaciones de esta Política
            </h2>
            <div className="space-y-4">
              <p>
                IMPERIUM IURIS puede actualizar esta Política de Cookies para reflejar cambios en las cookies utilizadas, la tecnología empleada o los requisitos legales aplicables. La fecha de última actualización figura siempre al inicio del documento.
              </p>
              <p>
                Le recomendamos revisar esta política periódicamente para mantenerse informado sobre cómo utilizamos las cookies.
              </p>
            </div>
          </article>

          {/* Contacto */}
          <article id="contacto-cookies">
            <h2>
              VI. Contacto
            </h2>
            <div className="space-y-4">
              <p>
                Si tiene preguntas sobre nuestra Política de Cookies, puede contactarnos en:
              </p>
              <p>
                <CorreoContacto con="Correo electrónico: " sin="Escríbanos por el " />
              </p>
            </div>
          </article>
    </PaginaLegal>
  )
}
