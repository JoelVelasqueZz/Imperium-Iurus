# IMPERIUM IURIS — Notas de arquitectura para Claude

## Stack
Next.js 15.3 App Router · TypeScript strict · Tailwind CSS · Framer Motion · Supabase · Resend

---

## Módulos completados

| Módulo | Estado | Descripción |
|--------|--------|-------------|
| M1 | ✅ | Sitio web público (home, nosotros, servicios, blog, contacto, agenda) |
| M2 | ✅ | Emails con Resend — confirmación al cliente + notificación al abogado |
| M3 | ✅ | Agenda online — formulario, disponibilidad, guardado en Supabase |
| M4 | ✅ | Panel admin — Auth, consultas, CMS blog, testimonios, configuración |
| Portal cliente | ✅ | Google OAuth, chat en tiempo real, mis citas, modal login-antes-de-enviar |
| Inline editing | ✅ | Edición en vivo de textos e imágenes desde el sitio público (modo edición) |
| Notificaciones push | ✅ | Web Push al admin cuando llega mensaje de chat, cita o consulta nueva |
| Bandeja IA y recordatorios | ✅ | Correos vía n8n, revisión en `/admin/ia`, evento en Google Calendar y recordatorios diarios. Falta el clasificador. Ver `docs/BANDEJA_IA.md` |
| Rediseño | ✅ | Interfaz pública, portal y panel. Estado y pendientes en `docs/PROGRESO_REDISENO.md` |

---

## Sistema de configuración del sitio

### Arquitectura

El sitio tiene dos formas de editar contenido:

1. **Panel `/admin/configuracion`** — Para configuraciones técnicas:
   - Datos de contacto (WhatsApp, teléfono, correo, dirección)
   - Mensaje predefinido de WhatsApp
   - Redes sociales (LinkedIn, Instagram, Facebook)
   - Horario de atención (controla botón flotante)
   - Horario para citas + días festivos

2. **Inline editing (modo edición)** — Para textos e imágenes:
   - Activar con el toggle en el navbar (solo visible para admins)
   - Click en el botón "Editar" que aparece en cada sección
   - Los cambios se guardan en Supabase y se reflejan en todo el sitio

### Flujo de datos

```
Supabase (tabla configuracion)
    ↓
getSiteConfig() — lib/config.ts (server-side)
    ↓
<ConfigProvider> — components/providers/ConfigProvider.tsx
    ↓
useSiteConfig() — hook para leer config en cualquier componente
useUpdateConfig() — hook para actualizar config (usado por modales de edición)
```

### Claves de configuración

| Clave | Descripción | Editable desde |
|-------|-------------|----------------|
| `contacto` | WhatsApp, teléfono, correo, dirección, horas, emergencia, whatsapp_mensaje | Panel admin |
| `redes_sociales` | LinkedIn, Instagram, Facebook URLs | Panel admin |
| `horario_atencion` | Días, hora inicio/fin, mensaje fuera de horario | Panel admin |
| `horario_citas` | Días, hora inicio/fin, intervalo | Panel admin |
| `festivos` | Array de fechas bloqueadas | Panel admin |
| `hero` | Título (3 partes), subtítulo, frase emocional, botones | Inline editing |
| `trust_block` | Eyebrow, título, subtítulo, 6 tarjetas | Inline editing |
| `services_block` | Eyebrow, título, subtítulo, 4 áreas de práctica | Inline editing |
| `urgency_block` | Eyebrow, título, texto, badge, CTA, footer, 3 escenarios | Inline editing |
| `differential_block` | Eyebrow, título, subtítulo, closing, CTA, 6 diferenciales | Inline editing |
| `testimonials_block` | Eyebrow, título, subtítulo, testimonios | Inline editing |
| `blog_preview` | Eyebrow, título, subtítulo (bloque en home) | Inline editing |
| `blog_page` | Eyebrow, título, subtítulo (página /blog) | Inline editing |
| `final_cta` | Título, subtítulo, botones | Inline editing |
| `agenda_page` | Eyebrow, título, subtítulo, textos del sidebar | Inline editing |
| `contacto_page` | Eyebrow, título, subtítulo | Inline editing |
| `nosotros_page` | Eyebrow, título, intro, descripción, tagline, filosofía, visión | Inline editing |
| `por_que_block` | Título, subtítulo, items, texto, closing | Inline editing |
| `equipo_block` | Título, subtítulo, especialistas, closing | Inline editing |
| `metodologia_block` | Título, subtítulo, 6 pasos | Inline editing |
| `confidencialidad_block` | Título, subtítulo, items, closing | Inline editing |
| `cta_nosotros` | Título, subtítulo, botones | Inline editing |
| `footer` | Descripción de la firma | Inline editing |
| `imagenes` | Hero carousel, servicios, diferencial carousel, galería nosotros | Inline editing |

### Propagación automática de datos de contacto

Los datos de contacto se usan en múltiples lugares y se actualizan automáticamente:

| Campo | Usado en |
|-------|----------|
| `contacto.whatsapp` | Botón flotante (WhatsApp), UrgencyBlock |
| `contacto.whatsapp_mensaje` | Mensaje predefinido en todos los links wa.me |
| `contacto.telefono` | Botón flotante (Llamada), Navbar (botón urgencia), Footer, ContactInfoBlock |
| `contacto.correo` | Footer, ContactInfoBlock |
| `contacto.direccion` | Footer, ContactInfoBlock, mapa en /contacto |
| `contacto.horas` | Footer, ContactInfoBlock |
| `contacto.emergencia` | Footer, ContactInfoBlock |
| `redes_sociales.*` | Footer (íconos), ContactInfoBlock (badges clickeables) |

### Componentes clave del sistema de edición

| Componente | Descripción |
|------------|-------------|
| `EditableSection` | Wrapper que muestra borde dorado + botón editar en modo edición |
| `SectionEditModal` | Modal genérico para editar cualquier clave de config |
| `EditModeProvider` | Contexto que controla si el modo edición está activo |
| `ConfigProvider` | Contexto que provee la config a todo el sitio |
| `ImageUploadField` | Campo para subir imágenes a Supabase Storage |

La portada rota las tres fotos de `imagenes.hero_carousel` y «¿Por qué IMPERIUM IURIS es diferente?» es un carrusel con `imagenes.diferencial_carousel`: **el abogado pidió conservar ambos**, igual que el orden de las secciones de Inicio y su composición centrada (`SectionHeader` con `centrado`). La clave `imagenes` se guarda completa.

### Props de EditableSection

| Prop | Descripción |
|------|-------------|
| `onEdit` | Callback al hacer click en editar |
| `bottomButton` | Pone el botón abajo (para secciones bajo el navbar) |
| `topSafe` | Agrega margen superior (para evitar navbar) |
| `label` | Texto del botón (default: "Editar") |

---

## Sistema visual

Los colores salen de `tailwind.config.ts`. Los tokens por función (`fondo`, `panel`, `barra`, `texto`, `suave`, `acento`, `linea`, `campo`, `peligro`, `peligro-fondo`) toman su valor de variables en `app/globals.css` y cambian solos dentro de:

- `.sobre-piedra`: franjas beige del sitio público.
- `.tema-claro`: modo claro del panel. La preferencia va en la cookie `tema_panel` (`lib/tema.ts`) y la lee `app/admin/layout.tsx`.

Reglas:

- El dorado nunca es texto ni icono sobre beige. El relleno dorado se reserva para la acción principal.
- Trajan en títulos, Inter en todo lo demás. Lectura de 16 px; 14 px es el mínimo absoluto.
- Áreas táctiles de 44 px o más. `overflow-x: hidden` no se usa para tapar desbordes.
- Estados con palabra e icono (`components/admin/ui/Insignia.tsx`), no con colores nuevos.
- La interfaz trata de usted. Los textos del abogado no se tocan.

| Carpeta | Contiene |
|---------|----------|
| `components/ui/` | `Button`, `Campo`, `CampoContrasena`, `SectionHeader`, `Ventana`, `useAvisoSalida`, `useMediaQuery` |
| `components/admin/ui/` | `Cabecera`, `Pantalla`, `EstadoVacio`, `ErrorCarga`, `Insignia`, `Pestanas`, `Confirmacion`, `BarraGuardar`, `FormularioVentana` |
| `components/shared/` | `ContactoUrgente` (Llamar y WhatsApp según horario), `BarraUrgencia`, `CorreoContacto` |
| `components/chat/` | `ListaMensajes` y `CajaMensaje`, comunes a cliente y panel |
| `components/acceso/` | Marco, código y panel de seguridad de login, registro y 2FA |
| `lib/fechas.ts` | Fechas en hora de Guayaquil: próximas, pasadas y etiquetas de día |

Sin artículos publicados, el blog sale del menú, el pie y el mapa del sitio, y `/blog` queda con `noindex` (`hayArticulos()` en `lib/blog.ts`).

---

## Sistema de notificaciones push

### Arquitectura

Web Push API nativa del navegador (sin Firebase/OneSignal). El admin activa notificaciones desde un toggle en `AdminNav`; a partir de ahí, el navegador mantiene una suscripción push que el servidor usa para avisarle de eventos nuevos aunque el panel no esté abierto.

```
PushNotificationToggle (admin nav)
    ↓ activar() → registra /sw.js → pide permiso → pushManager.subscribe()
    ↓ syncSubscription() → POST /api/admin/push/subscribe
Supabase (tabla push_subscriptions)
    ↑ leída por
lib/push.ts → sendPushToAdmin({ title, body, url })
    ↑ invocada desde (después de guardar el registro principal, nunca bloquea la respuesta)
    - app/api/chat/send/route.ts       (mensaje nuevo de un cliente)
    - app/api/appointments/route.ts    (cita nueva)
    - app/api/contact/route.ts         (consulta nueva)
```

`sendPushToAdmin()` nunca lanza excepciones (todo envuelto en try/catch): un fallo al notificar no debe romper el flujo principal. Si el envío a una suscripción falla con `404`/`410` (suscripción caducada), la borra automáticamente de `push_subscriptions`.

`public/sw.js` (service worker) escucha `push` (muestra la notificación con `title`/`body`/`icon`) y `notificationclick` (enfoca una pestaña ya abierta en la `url` del payload, o abre una nueva — fallback `/admin/agenda`).

### Componentes/archivos clave

| Archivo | Descripción |
|---------|-------------|
| `lib/push.ts` | `sendPushToAdmin()` — configura VAPID, lee todas las suscripciones y envía con `Promise.allSettled`; auto-limpia suscripciones caducadas |
| `components/admin/PushNotificationToggle.tsx` | Toggle en `AdminNav` — máquina de estados `checking · unsupported · off · on · denied` |
| `public/sw.js` | Service worker — listeners `push` y `notificationclick` |
| `app/api/admin/push/subscribe/route.ts` | `POST` — guarda/actualiza (`upsert` por `endpoint`) la suscripción del navegador. Solo admin |
| `docs/sql/push_subscriptions.sql` | DDL de la tabla + GRANT a `service_role` |

**Estado del toggle:** no confía solo en si el navegador tiene una `PushSubscription` local — en cada carga hace `syncSubscription()` (POST a `/api/admin/push/subscribe`) y solo marca `on` si el servidor confirma el guardado (`res.ok`). Esto evita que quede en "activo" en la UI mientras el guardado en Supabase falla silenciosamente (bug real corregido en `48742d9`, causado por un `GRANT` incompleto).

---

## Arquitectura de autenticación

El proyecto usa **un solo proyecto Supabase Auth** para admin y clientes. Se distinguen por `app_metadata`:

```
Admin:  user.app_metadata.role === 'admin'   (asignado via SQL: UPDATE auth.users ...)
        O: user.email === process.env.ADMIN_EMAIL  (fallback)
Cliente: cualquier usuario OAuth de Google sin role 'admin'
```

### Middleware (`middleware.ts`)

| Ruta | Regla |
|------|-------|
| `/admin/*` | Requiere `role === 'admin'` o email === ADMIN_EMAIL. Sin sesión → `/admin/login?redirect=<ruta>` |
| `/chat` | Requiere sesión (cualquier usuario). Sin sesión → `/login` |
| `/mis-citas` | Requiere sesión (cualquier usuario). Sin sesión → `/login` |
| `/login` | Si hay sesión activa → `/` (home) |

### PublicShell (`components/layout/PublicShell.tsx`)

Oculta Navbar/Footer para:
- `isAdmin`: rutas `/admin/*`
- `isPortal`: `/login`, `/registro`, `/cuenta`, `/chat`, `/auth`, `/mis-citas` (estas páginas tienen su propio header)

---

## Clientes Supabase

| Archivo | Clave | Uso |
|---------|-------|-----|
| `lib/supabase.ts` | `SUPABASE_SERVICE_ROLE_KEY` | Operaciones admin que bypassan RLS (server-side only) |
| `lib/supabase-server.ts` | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Verificación de sesión en Server Components y Route Handlers |
| `lib/supabase-browser.ts` | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Login/logout/realtime en Client Components (singleton) |

`lib/supabase-server.ts` exporta:
- `createSupabaseServerClient()` — crea cliente con cookies de la request
- `getUser()` — shortcut: devuelve `User | null`

---

## Variables de entorno (`.env.local`)

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Resend
RESEND_API_KEY=
RESEND_TO_EMAIL=          # Email del abogado para notificaciones

# Auth
ADMIN_EMAIL=              # Email del admin (fallback si app_metadata.role no está seteado)

# Web Push — notificaciones al admin (chat, consultas, citas)
NEXT_PUBLIC_VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=            # mailto: seguido del correo real de contacto

# Bandeja de IA y recordatorios (docs/BANDEJA_IA.md)
IA_WEBHOOK_SECRET=        # n8n → /api/ia/webhook/mensaje-nuevo
CRON_SECRET=              # Vercel Cron → /api/cron/recordatorios
```

Generar el par de claves VAPID con `npx web-push generate-vapid-keys`.

---

## Tablas Supabase

### `configuracion`
Configuración del sitio. Sin RLS (acceso vía service_role).

| Columna | Tipo | Notas |
|---------|------|-------|
| clave | text PK | Identificador único de la config |
| valor | jsonb | Objeto con los valores |
| updated_at | timestamptz | Última actualización |

### `citas`
Agenda de citas. RLS habilitado.

| Columna | Tipo | Notas |
|---------|------|-------|
| id | uuid PK | |
| nombre | text | |
| correo | text | |
| telefono | text | |
| tipo_consulta | text | `personal` · `empresarial` · `urgencia` |
| fecha | date | |
| hora | time | |
| mensaje | text nullable | |
| estado | text | `pendiente` · `confirmada` · `cancelada` |
| cliente_id | uuid nullable | FK → `auth.users(id)` ON DELETE SET NULL |
| created_at | timestamptz | |

### `consultas`
Formulario de contacto. RLS habilitado.

| Columna | Tipo | Notas |
|---------|------|-------|
| id | uuid PK | |
| nombre | text | |
| correo | text | |
| telefono | text | |
| tipo_consulta | text | |
| mensaje | text | |
| confidencial | boolean | |
| estado | text | `nuevo` · `leido` · `respondido` · `archivado` |
| created_at | timestamptz | |

### `articulos`
Blog. RLS habilitado.

| Columna | Tipo | Notas |
|---------|------|-------|
| id | uuid PK | |
| slug | text unique | |
| titulo | text | |
| resumen | text | |
| contenido | text | Markdown |
| categoria | text | |
| tiempo_lectura | text | |
| publicado | boolean | Público solo si `true` |
| created_at | timestamptz | |

### `testimonios`
Testimonios de clientes. RLS habilitado.

| Columna | Tipo | Notas |
|---------|------|-------|
| id | uuid PK | |
| nombre | text | |
| cargo | text nullable | |
| texto | text | |
| estrellas | int | 1-5 |
| estado | text | Público solo si `'aprobado'` |
| created_at | timestamptz | |

### `mensajes`
Chat cliente ↔ abogado en tiempo real. RLS habilitado.

| Columna | Tipo | Notas |
|---------|------|-------|
| id | uuid PK | |
| cliente_id | uuid | FK → `auth.users(id)` ON DELETE CASCADE |
| remitente | text | `'cliente'` · `'abogado'` |
| texto | text | |
| leido | boolean | default false |
| created_at | timestamptz | |

### `push_subscriptions`
Suscripciones Web Push del navegador del admin. RLS habilitado sin políticas — acceso solo vía `service_role` (mismo patrón que `configuracion`).

| Columna | Tipo | Notas |
|---------|------|-------|
| id | uuid PK | |
| endpoint | text unique | Clave de conflicto del `upsert` al (re)suscribir |
| p256dh | text | Clave pública de cifrado de la suscripción |
| auth | text | Secreto de autenticación de la suscripción |
| created_at | timestamptz | |

> El endpoint que guarda esta tabla hace `upsert(..., { onConflict: 'endpoint' })`, así que el GRANT a `service_role` necesita `UPDATE` además de `INSERT`/`SELECT`/`DELETE` (ver convención de GRANT más abajo).

---

## Rutas del sitio

### Públicas
| Ruta | Descripción |
|------|-------------|
| `/` | Home |
| `/nosotros` | Página institucional |
| `/servicios` | Servicios legales |
| `/servicios/[area]` | Un área del catálogo |
| `/blog` | Listado de artículos |
| `/blog/[slug]` | Artículo individual |
| `/contacto` | Formulario de consulta |
| `/agenda` | Formulario de cita online |

### Portal de cliente
| Ruta | Descripción |
|------|-------------|
| `/login` | Login con Google o con correo y contraseña, con 2FA |
| `/registro` | Crear cuenta con correo y contraseña |
| `/cuenta/seguridad` | Activar o desactivar la verificación en dos pasos |
| `/auth/callback` | Callback OAuth — exchange code → session |
| `/chat` | Chat en tiempo real cliente ↔ abogado |
| `/mis-citas` | Historial de citas del cliente autenticado |

### Panel admin
| Ruta | Descripción |
|------|-------------|
| `/admin` | Redirige a `/admin/agenda` |
| `/admin/login` | Login admin (email/contraseña) |
| `/admin/agenda` | Gestión de citas |
| `/admin/contacto` | Gestión de consultas de contacto |
| `/admin/blog` | CMS de artículos |
| `/admin/servicios` | Catálogo de áreas y servicios |
| `/admin/testimonios` | Moderación de testimonios |
| `/admin/ia` | Bandeja de correos clasificados por la IA |
| `/admin/chats` | Lista de conversaciones de clientes |
| `/admin/chats/[clienteId]` | Chat individual admin ↔ cliente |
| `/admin/configuracion` | Configuración técnica del sitio |

---

## Convenciones

- **Timezone Ecuador:** `America/Guayaquil` (UTC-5, sin DST). Siempre usar `Intl.DateTimeFormat.formatToParts()` para extraer componentes de fecha/hora.
- **Emails:** `Promise.allSettled` + verificar `result.value.error` (Resend nunca lanza excepciones).
- **RLS + GRANT:** Tablas creadas por SQL necesitan `GRANT SELECT/INSERT/UPDATE ON <tabla> TO authenticated` explícito. Si el código hace `.upsert(...)`, el GRANT necesita `UPDATE` aunque el flujo normal solo inserte — Postgres lo exige para resolver el `ON CONFLICT DO UPDATE`.
- **Notificaciones best-effort:** funciones como `sendPushToAdmin()` nunca deben lanzar — un fallo al notificar (push, email) no debe romper el guardado del registro principal.
- **Blog público:** lee solo `publicado = true`.
- **Testimonios públicos:** lee solo `estado = 'aprobado'`.
- **`useEffect` cleanup con Realtime:** el canal debe guardarse en variable `let channel` antes del `async function init()`.
- **`createSupabaseBrowserClient()`:** es un singleton — llamarlo múltiples veces no crea múltiples clientes.
- **WhatsApp:** Formato internacional (+593) para links wa.me. El mensaje se configura en `contacto.whatsapp_mensaje`.
- **Teléfono:** Formato local (09...) para display y llamadas. Separado del WhatsApp para flexibilidad.
- **Inline editing:** Usar `bottomButton` en EditableSection solo para el primer bloque de cada página (que queda bajo el navbar).

---

## Archivos clave del sistema de configuración

| Archivo | Descripción |
|---------|-------------|
| `lib/config-utils.ts` | Tipos TypeScript y defaults de toda la config |
| `lib/config.ts` | `getSiteConfig()` — lee config de Supabase (server-side) |
| `components/providers/ConfigProvider.tsx` | Contexto React con `useSiteConfig()` y `useUpdateConfig()` |
| `components/providers/EditModeProvider.tsx` | Contexto para modo edición |
| `components/admin/EditableSection.tsx` | Wrapper visual para secciones editables |
| `components/admin/SectionEditModal.tsx` | Modal genérico de edición |
| `components/admin/ConfigFormControls.tsx` | Inputs, campos, botón guardar reutilizables |
| `app/api/admin/configuracion/route.ts` | API para PATCH de configuración |

---

## API de configuración

### `PATCH /api/admin/configuracion`

```json
{
  "clave": "contacto",
  "valor": { "whatsapp": "+593 985 222 635", ... }
}
```

**Respuestas:**
- `200` — Guardado exitoso
- `401` — No autorizado (requiere admin)
- `422` — Clave inválida (no está en CLAVES_VALIDAS)
- `502` — Error de Supabase

**Claves válidas:** `contacto`, `horario_atencion`, `horario_citas`, `festivos`, `hero`, `redes_sociales`, `agenda_page`, `contacto_page`, `blog_page`, `blog_preview`, `nosotros_page`, `trust_block`, `services_block`, `urgency_block`, `differential_block`, `final_cta`, `testimonials_block`, `footer`, `por_que_block`, `equipo_block`, `metodologia_block`, `confidencialidad_block`, `cta_nosotros`, `imagenes`

---

## Análisis de call graph con noodles (MCP)

El servidor MCP `noodles` (`pip install noodles`, tools `mcp__noodles__*`) genera un grafo de llamadas del repo vía AST (tree-sitter). Útil para mapear módulos, pero tiene una limitación concreta detectada en este repo:

**No resuelve el alias de TypeScript `@/*` → `./*`** (`tsconfig.json` línea `"paths": { "@/*": ["./*"] }`), que es como está escrito casi todo el import interno del proyecto. Efecto:

- **Falsos huérfanos:** funciones/componentes muy usados (`getSiteConfig`, `ConfigProvider`, `useSiteConfig`, `useUpdateConfig`, cualquier `page.tsx`/`layout.tsx`) aparecen sin llamadores en el grafo aunque el flujo real (ver sección "Sistema de configuración del sitio" arriba) sí exista y esté en uso en ~28 archivos.
- **Falsos positivos por colisión de nombre:** cuando dos funciones distintas comparten identificador, noodles a veces las conecta igual. Ejemplo verificado: `middleware.ts` y `app/chat/page.tsx` llaman a `supabase.auth.getUser()` (SDK de Supabase) y el grafo lo dibuja como llamada a `lib/supabase-server.ts::getUser` (función propia sin relación) — coincidencia de nombre, no de import real.

**Conclusión práctica:** usar `get_callers`/`get_callees`/`filter_graph` de noodles para tener un mapa aproximado rápido, pero para cadenas cross-file specíficas (sobre todo las que pasan por Context providers o alias `@/`) verificar siempre contra el código fuente antes de asumir el grafo como verdad.

### Exportar el viewer interactivo como archivo compartible

`analyze_local_repo` deja los resultados en una carpeta temporal (`result_path` de la respuesta) que incluye `viewer.html`. Ese archivo trae el grafo **embebido inline** (no depende del servidor para los datos) y solo carga una dependencia externa por CDN (`mermaid.min.js` vía jsdelivr, en el `<script src>` del `<head>`). Por eso:

- Se puede copiar y compartir como archivo suelto (WhatsApp, Drive, USB) — se abre con doble clic en cualquier navegador, sin Python ni servidor.
- Para un link público sin hosting propio: arrastrar el archivo a Netlify Drop (sin cuenta) o subirlo a GitHub Pages.
- **Publicado:** https://fascinating-dasik-c50921.netlify.app/ — snapshot del análisis `ce4824ca73e8` (2026-07-06). Al ser un snapshot estático, no se actualiza solo; si el código cambia mucho, regenerar con `analyze_local_repo` y volver a publicar.
- **No sirve como Artifact de Claude** — el CSP del sandbox de Artifacts bloquea scripts de CDN externos, así que Mermaid no cargaría y el diagrama quedaría en blanco.
- Si se quiere el visor con servidor local en vez del archivo suelto: `noodles viewer <result_dir> --port <N>` (el ejecutable puede no estar en el PATH si se instaló como paquete de usuario — buscar `noodles.exe` en la carpeta `Scripts` del `site-packages` de Python).

---

## CRM (módulo E6) — Entrega 1: cimientos

Especificación fuente de verdad: `docs/crm/ESPECIFICACION_CRM_E6.md`. Vive en `/admin/crm`.
Los SQL de M4 y M5 (`docs/sql/20261112120000_m4_crm.sql` y `docs/sql/20261112120100_m5_crm_citas.sql`; orden: catálogo E5 → M4 → M5) los aplica una persona autorizada: el código nunca ejecuta SQL.

| Pieza | Dónde |
|-------|-------|
| Roles (`direccion`, `coordinacion`, `asistencia`, `asociado`, `externo`) y espejo en `app_metadata.role` (Dirección = `admin`) | `lib/crm/roles.ts` (puro, usable en el middleware) |
| Capa de permisos: `getPersonal`, `autorizarApi`, `personalDePagina`, `puedeVerSolicitud`, matriz `ACCIONES` | `lib/crm/permisos.ts` — **único lugar** donde se decide quién puede qué |
| Errores de la base → HTTP (`CRM-Rxx`, 23505, 23514…) | `lib/crm/errores.ts` |
| Esquemas Zod, normalización, bitácora | `lib/crm/schemas.ts`, `normalizar.ts`, `bitacora.ts` |
| API | `app/api/admin/crm/**` (yo, usuarios, bitacora, catalogo, tablero) |
| Páginas | `app/admin/crm/(panel)/**`; el armazón (`CrmNav` + `CrmTopBar`) está en `(panel)/layout.tsx` |
| Componentes | `components/crm/**` (`ListaSeleccionable`, `PanelAccion`, `Franja`, `Indicador`) |

Convenciones:
- Toda ruta/página del CRM: sesión (401) → ficha activa en `crm_personal` (403) → rol (403) → Zod (400). La ficha se lee en cada petición, así que desactivar a alguien surte efecto de inmediato.
- Las tablas `crm_*` solo se tocan con `service_role` desde el servidor; ningún archivo de `lib/crm` se importa desde componentes cliente (salvo `import type`).
- Sin modales ni `window.confirm`: formularios largos en página propia, acciones cortas con `PanelAccion`.
- Listados con carga progresiva (`?cursor=…&limite=30` → `{ items, siguienteCursor, total }`).
- `PATCH` con control de edición simultánea (`updated_at`) → 409 si cambió.
- Pendiente: invitación por correo (`lib/crm/invitaciones.ts`) y catálogo E5 (`lib/crm/catalogo.ts` devuelve listas vacías mientras no exista).

### Entrega 2 — Captación (contactos, duplicados, solicitudes)

| Pieza | Dónde |
|-------|-------|
| Visibilidad EN la consulta (casos y contactos; reserva reforzada) | `lib/crm/visibilidad.ts` (`alcancesDe`, `aplicarAlcance`) |
| Estados de una solicitud (R-12, quién puede cada cambio, `cambiarEstado`) | `lib/crm/estados.ts` — única vía manual para cambiar el estado |
| Etapa de relación del contacto | `lib/crm/etapas.ts` |
| Cédula y RUC (RUC con dígito que no cuadra se acepta como «no validado») | `lib/crm/identificacion.ts` |
| Posibles duplicados (R-04) | `lib/crm/duplicados.ts` |
| Ingreso automático desde web/citas (nunca lanza) | `lib/crm/ingesta.ts` (`registrarEntrada`, `registrarEntradaSegura`) |
| Criterios de «envío sospechoso» (solo marcan, nunca bloquean) | `lib/crm/sospecha.ts` |
| Avisos R-16 (panel + push al panel admin; el correo va en la Entrega 4) | `lib/crm/avisos.ts` |

Convenciones:
- Entidades de la bitácora = nombre de la tabla (`crm_solicitudes`, `crm_contactos`, `crm_personal`…), igual que las funciones de la base.
- Un contacto con `reserva_reforzada` solo lo ve Dirección y quien esté ACTIVO en el equipo de algún caso suyo; sus solicitudes nacen reservadas; quien ve la solicitud pero no el contacto ve «Contacto reservado». Búsquedas, listados, conteos y avisos lo respetan.
- Los formularios web guardan el nombre completo en `nombres` (`apellidos = null`); la ficha muestra «Completar apellidos».
- `primera_respuesta_at` se fija una sola vez (`marcarPrimeraRespuesta`): es el primer contacto real: una actividad de llamada, mensaje o reunión, o una cita atendida (los cambios de estado no cuentan).
- Pendiente: push personal (E7), correo de avisos (Entrega 4), invitación por correo de usuarios, catálogo E5 en DEV.

### Entrega 4 — Agenda y seguimiento

| Pieza | Dónde |
|-------|-------|
| Horas libres (algoritmo 11.1 + feriados de `configuracion.festivos`, solo lectura) | `lib/crm/disponibilidad.ts` (`horasLibres`, `comprobarHora`) |
| Horario semanal y bloqueos (R-45: citas afectadas se listan, no se cancelan) | `lib/crm/horarios.ts` |
| Citas: visibilidad, agendar, reagendar/asignar abogado, confirmar, marcar, cancelar (`crm_cancelar_cita`) | `lib/crm/citas.ts` |
| Cronología, tareas, plazos y bandeja R-42 | `lib/crm/actividades.ts` |
| Expediente procesal | `lib/crm/expediente.ts` |
| Avisos panel + correo (Resend) | `lib/crm/avisos.ts`, `lib/crm/correo.ts` |
| Constantes (`DURACION_CITA_MIN`, paso 30, antelación 60) | `lib/crm/config.ts` |
| Pantallas | `/admin/crm/agenda`, `/citas/nueva`, `/citas/[id]/reagendar`, `/personal/[id]/horario`, `/tareas`, `/tareas/nueva`, `/avisos`; pestañas `cronologia`, `citas`, `expediente` del caso |

Convenciones:
- La duración de la cita es fija (60 min); POST citas y el reagendado repiten la comprobación de disponibilidad; un cruce de la base (`citas_sin_cruce_abogado`) responde 409 con las horas libres en `datos`.
- `citas` no tiene `updated_at`: los UPDATE comparan `estado`, `fecha`, `hora` y `abogado_id`.
- Asistencia no crea ni recibe actividades jurídicas (filtrado en la consulta). El contenido de las actividades no va a la bitácora.
- Llamada, mensaje (correo = mensaje con canal correo), reunión o cita atendida fija `primera_respuesta_at` con `marcarPrimeraRespuesta`.
- Avisos solo al personal (nunca al cliente); push solo para la solicitud crítica. Casos reservados: solo Dirección y miembros activos del equipo.
- `/admin/agenda` (panel admin) cancela con motivo y origen vía `crm_cancelar_cita`; no reactiva citas canceladas ni concluidas.
- Pendiente: función atómica en la base para reemplazar el horario (hoy se borra e inserta con restauración best-effort).

### Entrega 5 — Control (cierra el módulo E6)

| Pieza | Dónde |
|-------|-------|
| Plazo de primer contacto R-43: horas corridas, **funciones puras** (se prueban sin base) | `lib/crm/objetivos.ts` (`evaluarObjetivo`, `resumirMomentos`, `horasEntre`); plazos en `config.ts` (`PLAZO_PRIMER_CONTACTO_MIN`, `PLAZO_PRIMER_CONTACTO_CRITICA_MIN`) |
| Tablero completo (casos por estado, vencimientos R-42, objetivos, carga) | `lib/crm/tablero.ts` (`obtenerTableroCompleto`); el nivel lo da `nivelTablero(rol)` de `permisos.ts` |
| Reportes (agregación en el servidor, columnas mínimas, tope) | `lib/crm/reportes.ts`, `GET /api/admin/crm/reportes`, `/admin/crm/reportes` |
| Exportación CSV (R-53/R-54) | `lib/crm/exportar.ts`, `GET /api/admin/crm/exportar` |
| Turnos del abogado de guardia (R-16) | `lib/crm/turnos.ts`, `/api/admin/crm/turnos`, `/admin/crm/turnos` |
| Guía de pruebas y pendientes acumulados | `docs/E6_PRUEBAS_CRM.md` |

Convenciones:
- Tablero: Dirección y Coordinación ven todo (Coordinación sin reservados ajenos); asociado, lo de sus casos y su propia carga; asistencia y externo, el básico. La carga sale de `crm_v_carga_personal` tal cual (número real, para respetar la capacidad al proponer); no se muestran los casos reservados que la componen. Si los objetivos llegan al tope (500), se escribe «500 o más».
- Objetivos: 24 h corridas desde la recepción; crítica = 60 min (fines de semana y feriados cuentan). Sin `primera_respuesta_at`: incumplida si el plazo venció, «en curso» si no.
- Reportes y exportación: período obligatorio (≤ 366 días), filtros área, canal y responsable. **Responsable = último titular** del caso (fila de titular más reciente entre `pendiente_confirmacion`, `activo`, `finalizado`). Cada bloque se cuenta antes de leerlo: más de 5000 filas → 422 (`REPORTE_EXCEDE_TOPE` / `EXPORTACION_EXCEDE_TOPE`), nunca resultados parciales. La visibilidad va EN la consulta (`aplicarAlcance`, y `aplicarAlcanceEmbebido` para tablas hijas de `crm_solicitudes`). El asociado no entra a `/reportes`.
- CSV: UTF-8 con BOM, separador `;`, decimales con coma, `'` delante de celdas que empiezan con `= + - @ \t \r`. Sin descripción, notas, expediente ni datos de contacto (ni el nombre). Cada exportación se registra en `crm_bitacora` (`exportar`: filtros y número de filas, nunca los datos); si no se puede registrar, no se entrega.
- Turnos: solo abogados activos; se permiten cruces entre personas distintas, no de la misma persona; solo se borran los que no han terminado (bitácora: `actualizar` con `{ eliminado: true }`). R-16 avisa a Dirección y a los abogados de turno vigente (panel y correo; push solo al panel admin); sin turno vigente avisa solo a Dirección.
- Pendientes del módulo: ver `docs/E6_PRUEBAS_CRM.md` (invitación por correo, horario no atómico, push al personal E7, `/mis-citas`, revisión de E2, comparaciones de rol fuera de `permisos.ts`, filtro «titular» del listado de solicitudes, restricción de cruces de turnos en la base).
