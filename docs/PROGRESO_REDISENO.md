# Progreso del rediseño

Rama `rediseno/interfaz`, creada desde `main` (d39aa88). Sin push, sin PR y sin desplegar.
Última actualización: 27 de diciembre de 2026.

## Etapas

| # | Etapa | Commit |
|---|---|---|
| 0 | Preparación: correos de citas apagables en desarrollo | `bc4e389` |
| 1 | Base visual, cabecera, portada y áreas de práctica | `e219f9c` |
| 2 | Resto de Inicio, pie y contacto urgente | `c21d438` |
| 3 | Ventanas del modo edición | `fd4f265` |
| 4 | Navegación del panel y redirección de `/admin` | `72cf0e1` |
| 5 | Agenda del panel: próximas y pasadas | `da49623` |
| 6 | Consultas y Testimonios | `fab40a2` |
| 7 | Chat de cliente y de panel | `af87164` |
| 8 | Configuración en tres temas | `e762786` |
| 9 | Blog, su editor y Servicios del panel | `0806105` |
| 10 | Servicios y Nosotros | `b3d03be` |
| 11 | Agenda y Contacto (y arreglo de la barra: `57d1bbd`) | `cbaa626` |
| 12 | WhatsApp y correo desde la configuración | `5429b1c` |
| 13 | Blog público, páginas legales y 404 | `10e0ea6` |
| 14 | Acceso, registro, seguridad y Mis citas (QR aparte: `421c77d`) | `b6796db` |
| 15 | Limpieza de restos (la documentación va en el commit de este archivo) | `f24e856` |
| 16 | Modo claro del panel | `2567579` |
| — | Corrección: menú separado del primer bloque | `ac88d44` |
| — | Corrección: Inicio con la estructura original | `a71ccb2` |
| — | Corrección: Nosotros con la estructura original | `3ad1ca9` |
| — | Corrección: Servicios en bloques numerados | `e5602e7` |
| — | Corrección: Agenda y Contacto | `58a0b2f` |
| — | Corrección: Blog en el menú y pie | `8727f22` |

### Corrección de Inicio (después de la etapa 16)

El abogado quería conservar la estructura de Inicio; solo había que mejorar la lectura. Se restauró: orden original de las secciones, portada centrada con carrusel de tres fotos y entrada escalonada, tarjetas de Confianza y Urgencia, carrusel de Diferencial y cierre centrado. Se mantiene el bloque «¿En qué podemos ayudarte?» del rediseño. Esto anula las decisiones 3 (recorte) y 5 (subir Urgencia) del plan.

«Atención inmediata 24/7» y «Hablar con abogado ahora» abren una ventana con Llamar y WhatsApp; antes llevaban al formulario de contacto.

### Corrección del resto de páginas públicas

Mismo criterio que en Inicio: estructura, orden y textos publicados; solo cambia la lectura.

- **Nosotros:** todo centrado, cuatro pilares con números romanos, cajas de riesgos, tarjetas de especialistas, galería en fila, metodología en línea de tiempo con el águila de fondo.
- **Servicios:** 15 bloques numerados, dos por fila. En el teléfono la lista de cada bloque se despliega. «¿En qué podemos ayudarte?» conserva la versión del rediseño: falta confirmar si se prefiere en bloques.
- **Agenda y Contacto:** mismos campos y mismo orden, con las cajas laterales originales. En Agenda, el tipo de consulta y la hora se eligen con botones.
- **Blog:** sigue en el menú y en el pie aunque esté vacío, con el mensaje original. Anula la decisión 6 del plan. Vacío, no se ofrece a los buscadores.
- **Pie y Contacto:** LinkedIn, Instagram y Facebook visibles como en el sitio publicado. Hoy las tres abren la portada de Instagram.

**Vista de presentación** (carpeta `presentacion/`, sin confirmar en git): `node presentacion/iniciar.mjs` abre el sitio con los textos, el contacto, las redes y los testimonios publicados. Oculta los registros `[PRUEBA]`. Los formularios escriben en la base de desarrollo.

### Animaciones y panel (después de las páginas públicas)

- **Animaciones** (`b384774`): los bloques aparecen al bajar, la línea dorada se dibuja bajo los títulos, la foto de portada se acerca despacio, las tarjetas con enlace se levantan un poco. Lo hace `components/shared/AparecerAlBajar.tsx` con CSS de `app/globals.css`; sin JavaScript o con «reducir movimiento» todo se ve de una vez.
- **Panel** (commit `feat(admin)` siguiente): vuelven los títulos originales, los filtros a la vista con su cantidad (`components/admin/ui/Filtros.tsx`), los testimonios en tarjetas y los números de área en recuadro dorado. Se mantiene lo pedido en el encargo: citas próximas y pasadas, chat en dos columnas, Configuración por temas y uso en teléfono.

### Datos de ejemplo para la vista local

- En la base de desarrollo: un artículo, 5 citas, 3 consultas y 3 chats ficticios. Se cargan con `presentacion/ejemplos.mjs` y se quitan con `presentacion/quitar-ejemplos.sql`.
- Registros «[PRUEBA]»: borrados los testimonios y artículos. Las 4 citas y 4 consultas, más 3 consultas y 11 mensajes simulados que quedaron repetidos, solo están ocultos en la vista local; la base no deja borrarlos desde el servidor y falta ejecutar `presentacion/borrar-en-supabase.sql`.
- Tres testimonios inventados (Juan Pérez, María Torres, Carlos Mendoza): existen **solo en la vista local** (`presentacion/datos.cjs`). No publicarlos: el sitio real necesita testimonios de clientes reales que los autoricen.
- El artículo «¿Qué hacer si lo detienen?» debe revisarlo el abogado antes de publicarse en el sitio real.

## Comprobado

- Tipos, lint y build sin errores.
- Páginas públicas a 320, 375, 430, 768 y 1366 px; panel y portal a 320, 375, 768 y 1366 px. Sin desplazamiento horizontal, contraste de 4,5 o más, letra de 14 px o más y áreas táctiles de 44 px.
- Título, descripción, dirección canónica y datos para Google iguales a los de antes. Servicios, Agenda, Blog y Contacto ganan su `h1`.
- Formularios de Agenda, Contacto, acceso y registro, con los envíos interceptados.
- Correos dibujados sin enviarlos.
- Alto a 375 px: Inicio de 12.583 a 8.346 px (tras la corrección), Servicios de 13.397 a 4.977 y Nosotros de 11.224 a 7.942 (tras las correcciones). La meta de Inicio era de unos 6.600 px y no se alcanzó.

Las pantallas del panel y del portal se revisaron **con datos ficticios en una página temporal, ya borrada**. No se probaron con una sesión real.

## Probado con sesión real (28/12/2026)

En desarrollo, con las cuentas de QA de administrador y de cliente, y un filtro que rechaza cualquier tabla o columna que no esté en las migraciones de `main`: 0 rechazos.

- Modo edición: un texto en cada sección y una foto en cada grupo; solo cambia el campo editado y la clave queda completa.
- Citas: agendar, confirmar, dejar pendiente y cancelar, con su reflejo en Mis citas. Consultas: los cuatro estados.
- Configuración: los tres temas, su efecto en el sitio, borrador recuperado y aviso si falla una de las dos claves.
- Blog: crear, publicar, editar, retirar y eliminar. Chat: las dos cuentas en tiempo real y sin conexión.
- Panel y portal a 375, 768 y 1366 px, sin desbordes ni errores.

**CRM:** el rediseño no usa sus tablas ni columnas. En desarrollo, una cita cancelada no se puede reactivar por una regla del CRM; con el esquema de `main` sí.

### Falta probar

- [ ] Verificación en dos pasos con un teléfono: activar, cancelar a la mitad y volver a activar.
- [ ] Teclado y barras en un teléfono real, sobre todo iPhone.
- [ ] Notificaciones push en un navegador suscrito.

## Pendiente: vigilar

- `/servicios` da a veces el error de React 418 (diferencia entre servidor y navegador); la página se ve bien igual. El sitio publicado también lo da cuando la página llega lenta (2 de 8 cargas), así que es anterior al rediseño. Causa exacta sin determinar.

## Pendiente: decisiones y datos

- **Correo `.ec`:** ya no está en el código, pero sigue guardado en la base de producción. Hay que cambiarlo o vaciarlo en Configuración.
- **`VAPID_SUBJECT`** debe llevar un correo real en producción.
- **Foto de los artículos:** la base no tiene esa columna, así que no hay campo para subirla. Requiere una migración.
- **CRM:** integrado en la rama `integracion/crm`. Ver el apartado siguiente y `docs/PUBLICAR_CRM.md`.

### Preguntas para el abogado

1. ¿Las tres personas de los testimonios autorizaron su publicación?
2. ¿Cuál es el correo real de contacto?
3. ¿Cuáles son las direcciones exactas de LinkedIn, Instagram y Facebook, si existen?
4. ¿0985222635 es el número oficial para llamadas y WhatsApp? ¿Alguien contesta llamadas las 24 horas?
5. ¿Las fotos son de la oficina real? Parecen generadas con IA. ¿Hay fotos reales? ¿Se retira mientras tanto la galería de Nosotros?
6. ¿Está confirmado «+15 años de experiencia»?
7. ¿Se atienden las 15 áreas del catálogo? ¿Debe ir primero la penal?
8. ¿«Ing. Fray», la firma del chat, es el nombre correcto?
9. Términos dice que el registro exige Google, y ya se puede con contraseña. ¿Quién corrige ese texto?
10. ¿Prefiere «tú» o «usted» en los textos del sitio? La interfaz nueva usa usted.

## Cómo revertir

- **Rojo:** en `app/globals.css`, cambiar `--peligro` y `--peligro-fondo` como indica el comentario.
- **Modo claro:** revertir el commit de la etapa 16.

## Para retomar

- **Estado al 27/12/2026:** páginas públicas y panel terminados en la rama `rediseno/interfaz`, sin subir. Siguen dos reuniones, primero con Mariux y después con Frey; lo que pidan se aplica en esta rama.
- **Antes de cada reunión**, desde esta carpeta: `node --env-file=.env.local presentacion/ejemplos.mjs` (pone las citas en fechas próximas) y `node presentacion/iniciar.mjs` (abre el sitio en http://localhost:3000).
- `presentacion/` no está en git: existe solo en esta PC.
- Carpeta `Imperium-Iuris-Rediseno`. Su `.env.local` apunta a `imperium-iuris-dev` y tiene una clave de Resend inválida a propósito.
- Capturas en `docs/capturas/` (no se confirman). Abrir `antes-y-despues.html`.

## CRM en el diseño nuevo (rama `integracion/crm`, 28/12/2026)

### Decisiones

- El CRM conserva su menú propio: lateral en escritorio y cajón en el teléfono. El modo claro u oscuro es el mismo del panel.
- Estados, urgencias y gráficos usan la paleta del sitio, sin verdes ni azules, y siempre llevan su texto.
- En el teléfono, cada fila de una lista es una tarjeta con todos sus datos. Las tres tablas de Reportes se desplazan dentro de su recuadro.
- El informe para imprimir es siempre blanco. No cambian los correos ni los archivos de Excel.
- No cambian consultas, permisos ni reglas del CRM.

### Probado en desarrollo con la cuenta de Dirección

- Contactos, duplicados y fusión, solicitudes y cambios de estado, revisión de conflicto, equipo, tareas, agenda, citas, turnos, ausencias, expediente, reportes, exportación e historial.
- Cancelar una cita desde el panel y desde el CRM: pide motivo y quién cancela.
- Los formularios de Contacto y Agenda crean su solicitud en el CRM. Correos bloqueados.
- Permisos con sesión de Coordinación, Asistencia, Asociado y un cliente: cada uno ve solo lo suyo, los casos reservados no aparecen, Asistencia no ve notas jurídicas y el cliente no entra. El abogado aceptó su asignación; nadie más pudo hacerlo.
- Externo: solo entra a un caso como perito y con el acuerdo de confidencialidad firmado, y no ve nombre, teléfono ni correo del cliente.
- Entrar al panel con una cuenta sin acceso muestra un aviso (antes se quedaba en "Verificando…").
- 44 direcciones medidas en claro y en oscuro, de 320 a 1366 px.

### Falta

- [x] `/admin/agenda` ya no deja confirmar una cita de un caso con conflicto de interés y muestra el motivo, igual que el CRM.
- [ ] La Bandeja IA chocará en un solo archivo, `components/admin/AdminNav.tsx` (las dos agregan su enlace al menú).
