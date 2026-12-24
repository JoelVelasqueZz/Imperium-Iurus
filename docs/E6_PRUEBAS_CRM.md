# E6 Mini-CRM — Guía de pruebas y pendientes

Guía para verificar el módulo cuando exista una **base de pruebas** (un proyecto de Supabase que no sea el DEV compartido). Hasta entonces, ninguna casilla de la sección 14 de la especificación (`docs/crm/ESPECIFICACION_CRM_E6.md`) está verificada: las cinco entregas pasaron `tsc`, lint y build, pero nunca se ejecutaron contra las tablas.

> Regla del módulo: el código nunca ejecuta SQL. Las migraciones las aplica una persona autorizada, y solo en la base de pruebas.

---

## 1. Orden para aplicar las migraciones

Sobre un proyecto Supabase **nuevo** (o uno de pruebas que no sea el compartido):

| Orden | Archivo | Qué hace | Notas |
|---|---|---|---|
| 0 | `supabase/migrations/20261009120000_m1_esquema_base.sql`, `…120100_m2_seguridad.sql`, `…120200_m3_realtime_storage.sql` | Esquema base del sitio (citas, consultas, etc.) | Ya existentes |
| 0 | `docs/sql/push_subscriptions.sql` y los `docs/sql/sql-configuracion-*.sql` | Notificaciones push y claves de `configuracion` | Ya existentes |
| 1 | **Catálogo E5** (`areas_practica` y `servicios`) | Áreas y servicios activos | **No está en este repositorio**: lo entrega el módulo E5. M4 tiene claves foráneas a estas tablas y no se aplica sin ellas |
| 2 | `docs/sql/20261112120000_m4_crm.sql` | 17 tablas `crm_*`, vista `crm_v_carga_personal`, triggers y funciones | Aborta si falta el catálogo |
| 3 | `docs/sql/20261112120100_m5_crm_citas.sql` | Cambios a `public.citas` (abogado, duración, sin cruces, `crm_cancelar_cita`) | Aborta si M4 no está o si hay citas activas repetidas en la misma fecha y hora |

Comprobaciones tras aplicar:

1. `select count(*) from crm_personal;` responde (la tabla existe).
2. `select * from crm_v_carga_personal;` responde sin error.
3. `select column_name from information_schema.columns where table_name = 'citas' and column_name in ('abogado_id','solicitud_id','duracion_min');` devuelve 3 filas.
4. Opcional, en un **Postgres local** (nunca en Supabase): `docs/crm/pruebas_reglas_crm.sql` debe terminar con `FALLOS 0` (132 pruebas de las reglas de la base).

Variables de entorno de la aplicación apuntando a la base de pruebas: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAIL`, y para correos `RESEND_API_KEY` + `RESEND_FROM_EMAIL`. En Supabase Auth: envío de correos y URL de redirección configurados (los usa la invitación).

---

## 2. Usuarios de prueba

Crear las cuentas en Supabase Auth (correo + contraseña de prueba, **nunca** las de personas reales) y luego sus fichas desde `/admin/crm/usuarios` entrando como Dirección. La primera cuenta es la del `ADMIN_EMAIL`: entra a `/admin/login` y recibe su ficha de Dirección automáticamente.

| Usuario | Rol | Ficha | Para qué |
|---|---|---|---|
| `direccion@prueba.test` | Dirección | Es abogada, matrícula, habilitación verificada | Todo; aprobar, reasignar, horarios |
| `coordinacion@prueba.test` | Coordinación | No es abogada | Casi todo menos aprobar; no debe ver reservados |
| `asistencia@prueba.test` | Asistencia | No es abogada | Captación y citas; sin notas jurídicas |
| `asociado1@prueba.test` | Asociado | Abogado, matrícula, habilitación verificada, **capacidad 1** | Titular; prueba del límite de capacidad |
| `asociado2@prueba.test` | Asociado | Abogado, habilitación verificada, capacidad 5 | Suplente; no ve el caso hasta activarse |
| `externo@prueba.test` | Externo | Perito, acuerdo de confidencialidad firmado | Vista reducida |

### Preparar un abogado de prueba (mientras la invitación por correo no esté habilitada)

Solo en la base de pruebas. Usa los marcadores `<correo>` e `<id ficha>`; no escribas correos ni ids reales en este documento.

1. Crear la ficha desde `/admin/crm/usuarios/nuevo` con rol **Asociado** y **Es abogado/a**. El sistema avisa: «Ficha creada… la persona todavía no tiene cuenta de acceso».
2. En Supabase: Authentication → Users → Add user, con el mismo correo y **Auto Confirm User**.
3. Enlazar la cuenta con la ficha:
   ```sql
   update public.crm_personal set user_id = (select id from auth.users where email = '<correo>') where id = '<id ficha>';
   ```
4. Poner la marca de rol que usa el middleware (`lib/crm/roles.ts`, `rolAMetadata`):
   ```sql
   update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role":"asociado"}'::jsonb where email = '<correo>';
   ```
   Sin esta marca, el login se queda en «Verificando…» porque el middleware redirige de vuelta a `/admin/login`. Después hay que iniciar sesión de nuevo.
5. En Personal → Editar ficha: matrícula y «Habilitación profesional verificada» (sin ellas no puede ser titular ni aparece en «Proponer equipo»). Opcional: «Titular de referencia» en el área del caso, para que salga como sugerencia.

Datos para las pruebas:

- **Catálogo:** al menos 2 áreas y 2 servicios activos por área.
- **Áreas de referencia** (`/admin/crm/personal/[id]` → áreas): titular `asociado1` y suplente `asociado2` en un área.
- **Horario:** como Dirección, una franja lunes–viernes 09:00–13:00 y 14:00–18:00 para `asociado1`.
- **Caso reservado:** una solicitud con **reserva reforzada** creada por Dirección (`/admin/crm/solicitudes/nueva`, marcar reserva) cuyo equipo activo incluya solo a `asociado2`. Debe ser invisible para coordinación, asistencia, `asociado1` y externo; visible para Dirección (queda `ver_reservado` en el Historial) y `asociado2`.
- **Feriado:** una fecha futura en `configuracion.festivos` = `{ "fechas": ["AAAA-MM-DD"] }`.
- **Un caso de cada fase:** `nueva`, `en_calificacion`, `consulta_agendada`, `asignada`, `en_curso` y `cerrada`, para que el tablero y los reportes tengan datos.

---

## 3. Lista de la sección 14 con pasos concretos

Marcar cada casilla al comprobarla. «API» = comprobar la respuesta de la ruta (herramienta del navegador → Red, o `curl` con la cookie de sesión), no solo la pantalla.

### Entrega 1 — Cimientos

- [ ] **Asociado: menú y acceso.** Entrar como `asociado1`. En el menú de usuario del sitio público aparece «CRM» y no «Panel Admin» ni «Modo edición». Abrir `/admin/crm` (carga). Abrir `/admin/blog` → lo rechaza (redirige).
- [ ] **Crear un usuario de asistencia.** Como Dirección: `/admin/crm/usuarios/nuevo`, rol asistencia. Llega la invitación por correo; el usuario define su contraseña, entra y su menú solo trae sus secciones (Tablero, Solicitudes, Contactos, Validación, Duplicados, Agenda, Tareas, Avisos; sin Personal, Usuarios ni Historial).
- [ ] **Desactivar corta el acceso.** Con la sesión de `asistencia` abierta, Dirección la desactiva. La siguiente petición de `asistencia` (recargar cualquier página o llamar a `/api/admin/crm/yo`) devuelve 403 / pantalla «Sin acceso al CRM».
- [ ] **Protecciones.** Dirección intenta desactivarse a sí misma → rechazado. Intenta cambiar su propio rol → rechazado. Con una sola Dirección activa, otra persona no puede degradarla (R-55: error `CRM-R55` traducido a 422).
- [ ] **Historial.** En `/admin/crm/bitacora` aparecen: crear usuario, cambio de rol, desactivar y reactivar, cada uno con quién y cuándo.

### Entrega 2 — Captación

- [ ] **Cédula y RUC.** Crear un contacto con cédula inválida → error junto al campo. Con un RUC cuyo dígito verificador no cuadra → se guarda y la ficha dice «no validado».
- [ ] **Duplicados al crear.** Crear un contacto con un correo que ya existe → antes de guardar se muestra la coincidencia; al confirmar, aparece un par en `/admin/crm/duplicados`.
- [ ] **Fusionar.** En un par, elegir la ficha que se conserva y fusionar. Las solicitudes y actividades de la otra pasan a la conservada; la otra queda como «fusionada» y no se edita ni recibe solicitudes.
- [ ] **Formulario web.** Enviar `/contacto` y `/agenda` (con un cuerpo válido): se crean contacto y solicitud `nueva` con código `S26-xxxx`. Reenviar la misma consulta no duplica la solicitud. Con `registrarEntrada` fallando (p. ej. renombrar temporalmente una columna en la base de pruebas), el formulario se envía igual.
- [ ] **Cambiar estado.** En una solicitud, «Cambiar estado» ofrece solo los estados permitidos para el rol; descartar exige motivo (≥ 5 caracteres).
- [ ] **Listado (9.3).** Selección con clic y teclado, buscador sin tildes ni mayúsculas (buscar «pena» encuentra «Peña»), carga de 30 en 30 al bajar, parte superior fija, columnas que no se mueven al buscar, «Mostrando N de M».
- [ ] **Asociado y el buscador.** `asociado1` busca el código de un caso que no es suyo → no aparece (ni en `GET /api/admin/crm/solicitudes?q=…`).
- [ ] **Solicitud crítica (R-16).** Crear una solicitud con urgencia crítica → aviso en el panel de Dirección (y del abogado de turno, ver Entrega 5), correo y push al panel admin.

### Entrega 3 — Asignación

- [ ] **Sin conflicto no se acepta.** En `pendiente_aceptacion`, Dirección intenta aceptar el encargo sin revisión de conflictos → 422 (`R-20`). Con `con_conflicto`, solo se puede descartar.
- [ ] **Ciclo de asignación.** Coordinación propone a `asociado1` como titular → Dirección aprueba → `asociado1` confirma en «Mis asignaciones» → el caso pasa a `en_curso`. Al rechazar (con motivo), el caso vuelve a «aceptada, pendiente de asignación».
- [ ] **Capacidad.** `asociado1` tiene capacidad 1 y ya lleva un caso. Aprobarle otro pide motivo (R-26); con motivo queda registrado como autorización de capacidad en el Historial.
- [ ] **Solo la persona asignada confirma.** Dirección intenta `POST /api/admin/crm/equipo/[id]/responder` de una fila ajena → rechazado (403/422).
- [ ] **Suplente en reserva.** `asociado2` (suplente) no ve el caso ni por la API (404) hasta que Dirección lo active con «Reasignar».

### Entrega 4 — Agenda y seguimiento

- [ ] **Horario.** Dirección configura el horario de `asociado1`; el selector de `/admin/crm/citas/nueva` ofrece solo esas horas. Coordinación y asistencia lo ven sin poder editarlo (`PUT` → 403).
- [ ] **Selector.** No muestra horas ocupadas, bloqueadas (crear un bloqueo), fuera de horario ni de un feriado; los días sin cupo salen deshabilitados («Sin disponibilidad» / «Feriado»).
- [ ] **Carrera de dos navegadores.** Dos sesiones abren la misma hora; la primera agenda; la segunda recibe «Esa hora acaba de ocuparse», con las horas actualizadas y **sin perder** lo escrito.
- [ ] **Cancelar.** Pide motivo, libera la hora, devuelve el caso a calificación y crea la tarea de reagendar (visible en `/admin/crm/tareas`).
- [ ] **Una cita cancelada no se reactiva.** Desde `/admin/agenda` no hay opción de reactivar; por la API, `PATCH` de estado → `CRM-R38`.
- [ ] **Asistencia no ve notas jurídicas.** Como Dirección, crear una nota jurídica y un plazo jurídico. Con `asistencia`, la respuesta de `GET /api/admin/crm/actividades?solicitud=…` no los contiene (revisar el JSON, no solo la pantalla).
- [ ] **Cerrar.** No se cierra un caso con citas futuras activas (`CRM-R18`, la pantalla ofrece cancelarlas). Con tareas pendientes, exige justificarlas (`pendientes_cierre`, `CRM-R14`).
- [ ] **Bloqueo con citas (R-45).** Crear un bloqueo sobre una cita activa: se guarda, no cancela, y devuelve la lista de citas afectadas; Dirección y Coordinación reciben aviso.

### Entrega 5 — Control

- [ ] **Tablero del asociado.** `asociado1` ve solo lo suyo: sus casos por estado, las tareas de sus casos, sus objetivos y **su propia fila** de carga. Comparar los conteos con los de Dirección: deben ser menores o iguales y no incluir casos ajenos. `asistencia` y `externo` ven el tablero básico.
- [ ] **Tablero de Dirección y Coordinación.** Casos por estado (12), vencimientos (vencidas y próximas 7 días; los plazos jurídicos verificados van primero), objetivos incumplidos y carga por persona con barra y «en su límite». Coordinación: sus conteos **no incluyen** el caso reservado (comparar con Dirección).
- [ ] **Plazo de primer contacto (R-43).** Una solicitud crítica sin contacto aparece fuera de plazo a los 61 minutos; una de cualquier otra urgencia, a las 24 horas corridas (fines de semana y feriados cuentan). Registrar llamada, mensaje o reunión la saca de la lista.
- [ ] **Tope de 500.** Con 501 solicitudes sin respuesta, el tablero dice «500 o más».
- [ ] **Reportes: permisos.** `asociado1`, `asistencia` y `externo` en `/admin/crm/reportes` → redirigidos; `GET /api/admin/crm/reportes?…` → 403. Dirección y Coordinación entran.
- [ ] **Reportes: período.** Sin `desde`/`hasta` por API → 400. Más de 366 días → 400. Fechas inválidas → 400.
- [ ] **Coordinación no ve reservados en reportes ni exportaciones.** Con el caso reservado dentro del período: el total de solicitudes de Coordinación es uno menos que el de Dirección; el detalle de solicitudes (Excel) de Coordinación no trae su código; el de Dirección sí.
- [ ] **Métricas.** Con datos conocidos, comprobar a mano: solicitudes por estado/canal/urgencia/área; contactos nuevos; duplicados; citas atendidas / no asistió / canceladas; propuestas y contrataciones; los tres momentos (ver «Respuestas del cliente», punto 5); tiempo de asignación (de «aceptada» a titular confirmado); tareas vencidas; descartes y cierres agrupados por texto.
- [ ] **Cierre no es éxito.** Cerrar dos casos con resultados distintos («Ganado», «Desistido»): el reporte los desglosa por resultado.
- [ ] **Exportación.** Con cada filtro (área, canal, responsable) el «Detalle de solicitudes (Excel)» trae solo las filas correspondientes, con las 19 columnas de la sección 6 y tildes correctas. Crear una solicitud cuyo motivo de descarte empiece con `=1+1`: la celda muestra `=1+1` como texto y no calcula nada.
- [ ] **Exportación: columnas prohibidas.** El archivo no contiene descripción, objetivo, notas, expediente, nombre, correo, teléfono ni identificación.
- [ ] **Historial de exportaciones.** Cada descarga aparece en `/admin/crm/bitacora` (acción `exportar`) con quién, cuándo, el texto «Reporte de gestión (PDF), 120 filas» o «Detalle de solicitudes (Excel), 5 filas» (o el que corresponda) y el período; los registros antiguos en CSV siguen viéndose como «… para Excel (CSV)», y **ningún dato exportado**. Forzar un fallo de la bitácora (p. ej. revocar temporalmente el permiso de inserción en la base de pruebas): la descarga responde 502 y no entrega el archivo.
- [ ] **Tope de exportación.** Más de 5000 solicitudes en el período → 422 `EXPORTACION_EXCEDE_TOPE`; reportes → 422 `REPORTE_EXCEDE_TOPE`.
- [ ] **Turnos.** Dirección y Coordinación crean un turno para `asociado1`; para una persona inactiva o que no sea abogada → 400. Se permiten dos turnos solapados de personas distintas; para la misma persona → 422. Quitar un turno vigente o futuro funciona y deja `actualizar` con `eliminado: true`; uno terminado no se borra (422).
- [ ] **R-16 con turno.** Con un turno vigente de `asociado1`, una solicitud crítica avisa a Dirección y a `asociado1` (panel y correo; el push solo llega al panel admin). Sin turno vigente, avisa solo a Dirección, sin error. Una solicitud crítica reservada avisa solo a Dirección.

- [ ] **Menú Exportar.** En Resumen, Solicitudes, Atención y Seguimiento ofrece «Reporte de gestión (PDF)», «Indicadores (Excel)» y «Detalle de solicitudes (Excel)», cada uno con su descripción; en Equipo (solo Dirección), «Reporte del equipo (PDF)» y «Equipo (Excel)». Se abre con clic o flecha abajo, las flechas recorren las opciones, Escape lo cierra y devuelve el foco al botón, un clic fuera lo cierra. Todas usan el período y los filtros de la pantalla.
- [ ] **PDF de gestión.** Se abre en otra pestaña (`/admin/crm/reportes/imprimir?tipo=gestion&…`) con la barra «Guardar como PDF» y el diálogo de impresión ya abierto; el nombre sugerido es «Reporte de gestión AAAA-MM-DD a AAAA-MM-DD». A4 vertical, fondo blanco; cabecera con IMPERIUM IURIS, título, período con año, filtros, «Generado el…» y «Por: …». Las 4 cifras coinciden con la pestaña Resumen y traen «+N frente a …»; gráfico de 6 meses con el valor sobre cada barra; «De solicitud a contrato» con %; tablas de áreas y canales; «Atención y seguimiento» con período y período anterior (mismas cifras que Atención y Seguimiento). Pie: «Confidencial. Uso interno del despacho.» abajo a la izquierda y «Página N de M» abajo a la derecha (Chrome o Edge recientes); en otros navegadores, el texto confidencial sale una sola vez al final, sin tapar nada.
- [ ] **PDF del equipo y ficha en PDF (Dirección).** Equipo: A4 horizontal, fila Total en negrita, filas alternas, tareas vencidas > 0 en rojo y la nota final sobre período y momento. Ficha («Ficha en PDF» en la cabecera de la ficha): A4 vertical con rol, áreas, 5 cifras, casos por mes, materias y **todos** los casos activos (código, materia, estado, asignado, próximo plazo), sin nombres de clientes ni datos de contacto. En una tabla larga el encabezado se repite en cada página.
- [ ] **Libros de Excel (diseño común).** Los tres archivos (`solicitudes_AAAA-MM-DD_a_AAAA-MM-DD.xlsx`, `indicadores_….xlsx`, `equipo_….xlsx`) se abren en Excel sin aviso de reparación. Fila 1 «IMPERIUM IURIS» dorado; fila 2 el título; filas 3 a 5 Período en palabras, Filtros y «Generado: dd/mm/aaaa hh:mm, nombre», unidas a lo ancho de la tabla y sin cortarse; fila 6 vacía; fila 7 encabezado oscuro con texto blanco, ajuste de texto y autofiltro. Al bajar, el encabezado queda fijo. Bordes finos y filas alternas; Calibri 11; anchos según el contenido (fechas 17), sin `########`. Las fechas son fechas reales (filtrables por mes) en hora de Guayaquil con formato dd/mm/aaaa hh:mm; las celdas vacías quedan vacías. Un texto que empiece con `=` se ve tal cual y no se evalúa (ninguna celda lleva fórmula).
- [ ] **Indicadores y equipo (Excel).** Indicadores: filas de sección Resumen, Atención y Seguimiento en negrita con fondo gris claro y debajo sus indicadores; columnas Indicador, Período, Período anterior y Diferencia (con signo, vacía si falta un dato). Los porcentajes se ven como «40%» y valen 0,4 en la celda; los tiempos se ven como duración [h]:mm (0:05, 26:30) con «(horas)» en el nombre, y su Diferencia con signo (+0:15, -1:30). Mismas cifras que las pestañas. Equipo (solo Dirección): columnas Persona, Rol, Asignados, Cerrados, Activos hoy, Capacidad, Ocupación, Citas atendidas, Citas concluidas, Tareas vencidas, Materia principal; «Sin límite» en Capacidad y Ocupación cuando no hay; fila Total en negrita con borde superior, fuera del autofiltro.
- [ ] **Aviso flotante.** Tras exportar a Excel aparece abajo a la derecha (en móvil, abajo a lo ancho) sin mover la página: «Exportación lista. Quedó registrada en el Historial.» con borde izquierdo verde, se cierra sola a los 5 s (con el ratón encima espera a que salga). Un error (por ejemplo el tope) queda con borde rojo hasta cerrarlo con la X. Exportar otra vez reemplaza el aviso anterior. Un lector de pantalla lo anuncia.
- [ ] **Enlace antiguo.** `GET /api/admin/crm/exportar?desde=…&hasta=…` (sin `periodo` ni `tipo`) devuelve el .xlsx del detalle.
- [ ] **Exportaciones: permisos.** Coordinación: el menú no ofrece las opciones de equipo; `GET /api/admin/crm/exportar?tipo=equipo&…` → 404; `/admin/crm/reportes/imprimir?tipo=equipo` y `?tipo=persona&id=…` → 404; su PDF de gestión y sus libros de Excel no cuentan el caso reservado ajeno. `asociado1` en `/admin/crm/reportes/imprimir` → redirigido; en la API → 403. Un `id` que no sea uuid o de una persona que no es asociado ni externo → 404.
- [ ] **PDF: tope y registro.** Con un período de más de 5000 solicitudes, la página de impresión muestra «El período trae más de 5000 solicitudes. Acorta el período o agrega filtros.» y **no** queda registro en la bitácora. Si la bitácora falla, muestra el error en lugar del reporte. Recargar la página registra una exportación nueva.

### Usabilidad — Fase A (enlaces, resumen, tablero, fichas y filtros)

Probar con Dirección, Coordinación, Asistencia y un asociado.

- [ ] **Enlaces en las listas.** En Solicitudes, Contactos, Duplicados, Validación, Personal, Asignaciones y Tareas, el código o nombre es un enlace al mismo registro que «Ver»: Ctrl+clic lo abre en otra pestaña y el doble clic en la fila lo abre. Clic, Enter y Espacio siguen seleccionando.
- [ ] **Filtros.** Ninguna barra usa el desplegable del navegador; el buscador aparece solo con más de 8 opciones. Duplicados abre en «Pendientes»; Avisos y Tareas no repiten «Todos»; Tareas → Estado tiene «Vencidas».
- [ ] **Franja del Resumen.** Titular, Próxima cita y Tareas abiertas (vencidas en rojo), cada una enlazada a su pestaña. Sin datos: «Sin titular», «Sin citas próximas». Cada rol ve solo las tarjetas de las pestañas que tiene; el externo, solo sus tareas.
- [ ] **Franja: asistencia.** En un caso con notas y plazos jurídicos, la cuenta de tareas no los incluye y no aparece ningún dato de contacto. En un caso reservado ajeno no se abre la solicitud.
- [ ] **Tablero.** La cabecera dice «Hola, {nombre}.»; la tarjeta «Tareas vencidas» abre Tareas filtrado en vencidas. «Completar» aparece solo en las tareas que la persona puede completar y nunca en un plazo jurídico; al completar, la lista se actualiza.
- [ ] **Carga por persona.** Solo Dirección tiene enlace en los nombres (asociados y externos) a la ficha del equipo.
- [ ] **Citas del caso.** Pendientes o confirmadas ya pasadas dicen «Por marcar resultado». Las canceladas hace más de 7 días quedan en «Canceladas anteriores (N)». «Agendar una nueva en su lugar» no aparece en las ya reemplazadas.
- [ ] **Ficha del contacto.** Quedan visibles «Editar» y «Nueva solicitud»; lo demás está en «Más acciones» (flechas, Inicio, Fin, Escape, Tab, clic fuera), según permisos. Teléfono con enlace para llamar; si es un móvil de Ecuador, también WhatsApp; correo con `mailto:`. Un dato inválido se ve como texto.
- [ ] **Cronología.** «Registrar actividad» despliega el formulario; plegado con texto escrito dice «(borrador)» y no lo pierde. «Nueva tarea» se abre en el mismo panel y la lista se recarga al crear.
- [ ] **Equipo.** Con titular confirmado, en vez de los tres pasos aparece «Revisión de conflictos: …»; el botón para registrarla sigue según permisos.

### Usabilidad — Fase B (tarea de reagendar y avisos)

Quién recibe la tarea de reagendar: quien cancela, si es Asistencia o Coordinación; si no, la primera persona activa de Asistencia. La pueden completar esa persona, Dirección y Coordinación.

- [ ] **Casilla y completado.** Cancelar una cita de un caso y, desde Citas, «Agendar una nueva en su lugar»: aparece marcada «Completar la tarea: «Contactar al cliente y reagendar la cita cancelada del dd/mm/aaaa hh:mm»». Al guardar, la tarea queda hecha con el resultado «Cita reagendada para …» y el Historial lo registra.
- [ ] **Desmarcada.** Con la casilla desmarcada, la cita se guarda y la tarea sigue pendiente.
- [ ] **Sin permiso.** Un asociado que no es el responsable de la tarea agenda en su lugar: no hay casilla y la tarea sigue pendiente. Dirección, Coordinación y la persona responsable sí la ven.
- [ ] **Dos citas canceladas a la misma hora.** Agendar una cita para el día D a la hora H y cancelarla (tarea 1). Agendar otra en su lugar a la misma D y H, dejando la casilla marcada (completa la tarea 1), y cancelarla (tarea 2). En «Agendar una nueva en su lugar» de la segunda **no** aparece casilla y la tarea 2 sigue pendiente. Repetir en otro caso desmarcando la casilla: con las dos tareas pendientes tampoco aparece.
- [ ] **Falla al completar.** Abrir «en su lugar» (casilla marcada) y, antes de guardar, completar la tarea desde otra pestaña: la cita se guarda y sale el aviso flotante «La cita se guardó, pero la tarea de reagendar no se pudo completar…».
- [ ] **Avisos: botón.** «Marcar todos como leídos» solo aparece si hay avisos sin leer. Pregunta «¿Marcar N avisos como leídos?»; Cancelar o Escape no marcan nada.
- [ ] **Avisos: alcance.** Al confirmar, quedan leídos los propios; los de otra persona siguen sin leer. Un aviso que llega con la pregunta abierta sigue sin leer.
- [ ] **Avisos: Historial.** Como Dirección, un solo registro por cada confirmación: «Avisos marcados como leídos: N», entidad «Avisos».

### Correcciones tras la revisión por roles

Probar con Dirección, Asistencia y un asociado.

- [ ] **Tareas de casos cerrados.** Dejar una tarea pendiente al cerrar un caso (con justificación). Esa tarea ya no cuenta en las tarjetas del Tablero ni en «Tareas y plazos», la franja del Resumen de ese caso dice 0 tareas abiertas, y no sale en Tareas con «Pendientes» ni «Vencidas». En «Todas» sale con el estado «Caso cerrado» y sin acciones. Una tarea sin caso sigue contando y apareciendo en todos los filtros.
- [ ] **Citas pasadas: confirmar.** En una cita pendiente cuya hora ya pasó no aparece «Confirmar», ni en el panel de la Agenda ni en la pestaña Citas del caso; «Marcar resultado» va primero. Por la API, `PATCH /api/admin/crm/citas/[id]` con `{ "accion": "confirmar" }` responde 409 «La hora de esta cita ya pasó…». Una cita futura se sigue confirmando.
- [ ] **Citas pasadas: etiqueta.** En la Agenda, las citas pendientes o confirmadas que ya pasaron dicen «Por marcar resultado» (fila y panel); las futuras, las atendidas y las canceladas no.
- [ ] **Pestaña Citas.** Al seleccionar una cita se ve el mismo panel de la Agenda: solo las acciones posibles y, para una cancelada o concluida, un recuadro con su estado. «Agendar una nueva en su lugar» y el aviso flotante de B1 funcionan igual (agendar, casilla de la tarea, aviso si no se pudo completar).
- [ ] **Etiquetas.** «Cancelar cita» y «Cancelar tarea» llevan el botón «Volver» (no «Cancelar»); «Completar tarea» confirma con «Completar»; en la ficha del contacto, los paneles confirman con «Marcar reserva», «Marcar no continúa» y «Marcar duplicado».
- [ ] **Tablero.** Con Dirección, cuando «Tareas y plazos» trae tareas de otras personas, las tarjetas dicen «Mis tareas vencidas» y «Mis tareas pendientes». Con una persona de Asistencia (solo ve las suyas) dicen «Tareas vencidas» y «Tareas pendientes».
- [ ] **Resumen: contacto.** Con la cuenta que solo ve el resumen por una cita (abogado con acceso `resumen_cita`), el teléfono del contacto es un enlace para llamar, con icono de WhatsApp si es móvil de Ecuador, y el correo un `mailto:`; igual que en la ficha del contacto.

### Mejoras visuales, tanda 1

Probar con Dirección, Asistencia y un asociado. Solo cambia la presentación; las funciones, permisos y datos son los mismos.

**Bloque A: listas, cabecera, botones y mayúsculas**

- [ ] **Listas (Solicitudes, Validación, Mis asignaciones, Tareas).** A 1024 px de ancho el código («S26-0002») se ve completo. Las columnas de fecha de todas las listas (Recibida, Aprobada, Vence, Recibido, Fecha, Alta, Detectado, Desde y Hasta) tienen ancho fijo y no se cortan; lo que falta lo recorta la columna de texto más larga (con puntos suspensivos y el texto completo al pasar el ratón). En Tareas, «Vence» muestra la fecha y debajo la hora en gris, y «Tarea» y «Tipo» pueden ocupar dos líneas. Cuando la tabla mide menos de 760 px (por ejemplo, a 1024 px con el menú lateral) se ocultan Tipo y Responsable (Tareas), Urgencia (Solicitudes), Identificación y Etapa (Contactos) y Tipo (Turnos); a 860 px (menú plegado) y a 1280 px salen todas, y por debajo de 768 px también, como antes. Etapa nunca se corta; Correo sí puede. No hay barra de desplazamiento dentro de la tabla: se desplaza la página y el encabezado de la tabla queda fijo bajo la barra superior. Una solicitud con reserva reforzada muestra «(reservada)» debajo del código.
- [ ] **Cabecera.** Todas las páginas llevan el mismo título (Cinzel dorado, 28 px, sin mayúsculas forzadas), con «← Sección» arriba en las de detalle y la acción principal a la derecha. Cada página tiene un solo `<h1>`, también las de pestañas (Solicitud y Personal).
- [ ] **Botones.** El principal es dorado, 40 px de alto, texto en tipo oración y sin «+» («Nueva solicitud», «Nueva tarea», «Nuevo contacto», «Nuevo turno», «Agendar cita»). El secundario tiene el mismo tamaño y solo borde. Los botones compactos de las barras de acciones también van en tipo oración.
- [ ] **Barra superior.** En escritorio muestra solo la persona, su rol y «Salir»; en móvil conserva la ruta junto al botón del menú.
- [ ] **Mayúsculas.** Solo las etiquetas pequeñas de los campos y los encabezados de tablas (TITULAR, PRÓXIMA CITA, CÓDIGO…) van en mayúsculas. Menú lateral, botones, pestañas y títulos de sección van en tipo oración. Los títulos de sección y de tarjeta usan todos Montserrat semibold 16 px (Tablero, Reportes, fichas, paneles de acción); Cinzel queda para el título de la página y los números grandes. El logotipo «CRM / Imperium Iuris» no cambia. «Panel Admin» pasó a «Panel admin».

**Bloque B: un solo aviso de confirmación**

El aviso flotante (borde de 1 px, icono verde de éxito o coral de error) lo muestra `AvisosProvider` (en `CrmArmazon`). Una confirmación nueva reemplaza a la anterior; el éxito se cierra a los 5 s (se pausa con el ratón encima) y el error queda hasta cerrarlo. Los errores de un campo siguen junto al campo. Las franjas que traen una lista (trabajo pendiente de una persona desactivada, citas fuera del horario o en una ausencia) se quedan en la página como franja informativa.

| Componente | Acción | Texto del aviso |
|------------|--------|-----------------|
| AccesoPanel | Cambiar rol | El rol de {persona} ahora es {rol}. |
| AccesoPanel, PersonalLista | Desactivar | {persona} fue desactivado/a y perderá el acceso en su siguiente petición. |
| AccesoPanel, PersonalLista | Reactivar | {persona} fue reactivado/a. |
| PersonalLista (al volver de «Nuevo miembro») | Crear | Miembro creado. La invitación por correo aún no está disponible: la persona todavía no tiene cuenta de acceso. |
| AreasReferencia | Agregar o quitar un área | {área} agregada. / {área} quitada. |
| AsignacionesLista | Confirmar o rechazar | {código}: asignación confirmada. El caso ya está en tus manos. / {código}: asignación rechazada. |
| AvisosLista | Marcar todos | 1 aviso marcado como leído. / N avisos marcados como leídos. |
| BloqueosPanel | Agregar ausencia | Ausencia guardada. (si hay citas en el período, además la franja con la lista) |
| BloqueosPanel | Quitar ausencia | Ausencia quitada. Esas horas vuelven a estar disponibles. |
| CitaAcciones (Agenda y pestaña Citas) | Cancelar | Cita cancelada. |
| CitaAcciones | Marcar resultado | Cita marcada como atendida. / Cita marcada como no asistida. |
| CitaAcciones | Confirmar | Cita confirmada. |
| ContactoAcciones | Reserva reforzada | Reserva reforzada marcada. / Reserva reforzada retirada. |
| ContactoAcciones | No continúa o reanudar | Relación marcada como «no continúa». / Relación reanudada. |
| ContactoAcciones | Duplicado | Marcado como posible duplicado. |
| ContactoAcciones | Vincular o quitar vínculo | Vínculo creado. / Vínculo quitado. |
| Contacto (AvisoAlEntrar, tras el formulario) | Crear o editar | Contacto creado. / Cambios guardados. |
| SolicitudAcciones | Validar envío | Envío validado. |
| SolicitudAcciones | Reserva reforzada | Reserva reforzada marcada. / Reserva reforzada retirada. |
| SolicitudAcciones, SolicitudesLista | Cambiar estado | {código}: {texto del cambio de estado} |
| Solicitud (AvisoAlEntrar, tras el formulario) | Crear o editar | Solicitud registrada. / Cambios guardados. |
| Solicitud (AvisoAlEntrar) | Agendar, reagendar, crear tarea | Cita agendada. / Cita actualizada. / Tarea creada. |
| Solicitud (AvisoAlEntrar, error) | Agendar en su lugar sin poder completar la tarea | La cita se guardó, pero la tarea de reagendar no se pudo completar. Revísala en Cronología. |
| CronologiaPanel | Registrar actividad o crear tarea | Actividad registrada. / Tarea creada. |
| TareaAcciones (Tareas, Tablero, Cronología) | Completar, verificar, cambiar vencimiento, cancelar | Tarea completada. / Plazo verificado. / Vencimiento actualizado. / Tarea cancelada. |
| DatosProfesionales | Guardar | Cambios guardados. |
| Ficha de personal, pestaña Acceso (AvisoAlEntrar) | Editar la cuenta | Cambios guardados. |
| DuplicadoComparar | Fusionar o descartar | Fichas fusionadas. / Par descartado: son personas distintas. |
| EquipoPanel | Conflictos | Revisión de conflictos registrada. |
| EquipoPanel | Aprobar, retirar, reasignar | Asignación aprobada. Queda pendiente de confirmación. / Persona retirada del equipo. / Titular reasignado. |
| ExpedienteForm | Guardar | Expediente guardado. |
| HorarioEditor | Guardar | Horario guardado. (si hay citas fuera del horario, además la franja con la lista) |
| TurnosLista | Quitar turno | Turno quitado. |
| ValidacionLista | Validar o descartar | {código}: validada, sale de la bandeja y sigue su curso. / {código}: descartada. |
| ExportarMenu (Reportes) | Exportar | Exportación lista. Quedó registrada en el Historial. (los errores quedan hasta cerrarlos) |

### Mejoras visuales, tanda 2

Revisar a 1024 px.

1. En cada lista, sin selección solo se lee «Selecciona … para ver sus acciones»; al elegir una fila salen únicamente los botones que aplican y nada se mueve. En Avisos, «Marcar todos como leídos» sigue visible.
2. En Solicitudes, un caso cerrado no ofrece «Editar». En Personal, tu propia fila no ofrece «Desactivar».
3. Cabecera de la solicitud: «Cambiar estado» principal, «Editar» secundario y la reserva en «Más acciones».
4. Ficha del contacto y Resumen: los vacíos se resumen en «Faltan N datos: Completar» (sin «Completar» si no puedes editar). Área y servicio no cuentan mientras el catálogo esté vacío.
5. Tablero: con una sola materia, una línea sin barras; «Completar» es texto dorado; en «Carga por persona» solo lleva barra quien lleva casos o tiene capacidad.
6. Agenda: sin leyenda en Semana (sí en Mes), explicación en el icono «i», citas canceladas en una línea (el motivo, al pasar el ratón).

### Mejoras visuales, tanda 3

Revisar a 1024 px y 1280 px.

1. Cronología: cada entrada muestra fecha y autor; «Responsable» solo si no es el autor. En tareas pendientes el vencimiento va aparte y, si venció, en rojo «Vencida hace N días» (sin rojo en casos cerrados). En hechas o canceladas no sale.
2. Carga: en listas, Cronología, disponibilidad al agendar, buscadores, «Cambiar estado» y sugerencias de equipo se ven marcadores en lugar de «Cargando…». Con «reducir movimiento» activado no se animan. Tablero, Agenda y detalles no los tienen: llegan completos desde el servidor.
3. Ningún texto baja de 12 px, salvo el logotipo del menú. Mirar encabezados de tabla, etiquetas, horario semanal, gráficos de Reportes y la dona (el centro cabe en el anillo).
4. Un solo dorado (`#C9A646`, hover `#E0C36E`). Los colores del CRM son variables `--crm-…` en `app/admin/crm/crm.css`. `Impresion.tsx` queda fuera.

### Correcciones tras la prueba «Estudio en marcha»

1. **Reserva reforzada.** Como Coordinación, en un caso o contacto sin reservar: marcar la reserva (Editar solicitud, «Más acciones» del caso, «Más acciones» del contacto y al registrar una solicitud). Antes de guardar avisa «dejarás de ver…»; al guardar vuelve a la lista con el aviso y sin 404. Como Dirección no avisa y se queda en la ficha.
2. **Tablero.** Con una asignación por confirmar, el Tablero muestra «Tienes N asignaciones por confirmar» con enlace; sin ninguna, no aparece.
3. **Primer contacto.** Reemplazado por el punto 5 de «Respuestas del cliente»: ningún cambio de estado cuenta.
4. **Duplicados.** La ficha preseleccionada es la más completa (datos, identificación validada, solicitudes; en empate, la más antigua) y se puede cambiar.
5. **Duplicados.** «Fusionar» y «No son la misma persona» vuelven a la lista con el aviso flotante.
6. **Etiquetas.** «Cédula», «Judicial», canal y preferencia con etiqueta en la comparación, la ficha del contacto, el Resumen del caso, Validación y el Historial.
7. **Guardar.** Tras guardar, el botón queda en «Guardando…» hasta cambiar de página. El primer clic que no responde sigue pendiente: verificar con la app compilada (`npm run build` y `npm start`).
8. **Descartadas y «a tiempo».** Anotar «Contactadas en 24 h» (Reportes) y «Primer contacto por urgencia»; descartar una solicitud «Nueva» ya vencida: cuenta en «recibidas», pero no como cumplida, incumplida ni en curso, y en el Excel su columna de objetivo queda vacía. Una descartada que sí tuvo contacto cuenta como antes.

### Respuestas del cliente (Dirección del estudio)

Probar con Dirección, Coordinación, Asistencia y un asociado.

1. **Correo y teléfono para agendar (sin cambios).** Agendar a un contacto sin correo o sin teléfono responde 422 `CONTACTO_INCOMPLETO` y no crea la cita.
2. **El abogado confirma sus citas.** `asociado1`, desde Agenda y desde la pestaña Citas, ve «Confirmar» en una cita pendiente y futura donde es el abogado, aunque no esté en el equipo; no la ve en citas de otro abogado (por API, 403). No gana reagendar ni cancelar. El Historial registra quién confirmó.
3. **Conflicto de interés.** En un caso con citas futuras activas, registrar «con conflicto»: las citas siguen, Dirección recibe aviso y una tarea «Conflicto de interés en S26-xxxx: decidir sobre las citas pendientes (…)». «Reprogramar o reasignar» permite cambiar responsable (no a Asistencia) y fecha. La cita ya no ofrece «Confirmar» y no se puede agendar una nueva (pantalla y API, 422 `CONFLICTO`). Al cambiar el estado a «Descartada» aparece «Quién cancela las citas» y «Cancelar citas y descartar».
   Si falla el descarte después de cancelar, las citas quedan canceladas: basta repetir el descarte (no es atómico).
4. **Capacidad 10.** Al crear una persona asociada con «Es abogado/a», «Capacidad máxima» viene en 10 y se puede editar o dejar vacía. Las fichas existentes no cambian. Con capacidad 10 y 10 casos como titular, aprobar el 11.º pide motivo (R-26). En Reportes, esa persona deja de decir «Sin límite definido».
5. **Tres momentos y plazo de 24 h.**
   - Pasar una solicitud «Nueva» a «En calificación» **no** marca el primer contacto. Llamada, mensaje, reunión o cita marcada atendida sí (la cita atendida cuenta con su hora). Lo ya marcado no cambia.
   - Tablero: «Sin contactar» y «fuera de plazo» con 24 h (críticas 60 min); las descartadas sin contacto no cuentan.
   - Reportes, Atención: «Del ingreso al primer contacto» (recibidas, en calificación, contactadas, dos promedios y %) y «Esperaron más del plazo» (código y horas). Todo sobre las recibidas en el período. Si hubo contacto antes de calificar, no entra en el promedio de calificación a contacto.
   - PDF de gestión: las mismas cifras y la lista. Excel de indicadores: las cifras y una segunda hoja «Fuera de plazo».

### Rediseño de «Agendar cita» y «Reagendar»

Probar con un abogado con horario configurado.

1. **Día sin franja.** Un día de la semana sin horario (p. ej. sábado) sale apagado y no se puede elegir.
2. **Feriado.** Un día de `configuracion.festivos` dice «Feriado», está apagado y su etiqueta accesible dice «feriado, sin atención».
3. **Ausencia.** Con un bloqueo de todo el día, el día sale apagado. Con uno parcial, las horas tapadas dicen «Ausente».
4. **Cruce de 60 minutos.** Con citas a las 09:00 y a las 10:00, salen «Ocupado» 08:30, 09:00, 09:30, 10:00 y 10:30. El día dice «2 citas».
5. **Antelación.** Hoy, las horas pasadas o a menos de 60 minutos dicen «Pasó».
6. **Volver a verificar.** Tras verificar, cambiar de día o de abogado oculta las horas y desactiva «Agendar cita».
7. **Tamaño fijo.** Al verificar, cambiar de día o de mes, el recuadro «3. Hora» no cambia de tamaño y nada se mueve. Con un horario de más de 24 horas posibles, la cuadrícula se desplaza por dentro.
8. **Meses.** «‹» está apagado en el mes actual; hacia adelante no hay límite.
9. **Choque al guardar (409).** Dos pestañas, la misma hora; guardar en una y luego en la otra: «Esa hora acaba de ocuparse; elige otra», se recargan las horas del día y la nota sigue escrita.
10. **Reagendar.** La cita que se mueve no cuenta como ocupada; el resumen muestra «Antes: dd/mm/aaaa hh:mm»; no hay campo de nota; sigue «Mantener fecha y hora con este abogado». Una cita web sin abogado se titula «Asignar abogado».
11. **Tarea de reagendar.** Al agendar «en su lugar» de una cita cancelada, la casilla aparece en «4. Confirmar».
12. **Contacto reservado.** Quien ve el caso pero no la ficha del contacto lee «Contacto reservado» en el encabezado.
13. **Vista.** A 1280×800 se ve todo sin desplazar; por debajo de 1024 px se apila: abogado y día, hora, confirmar.

### Rediseño de Solicitudes, tanda 1 (cabecera del caso)

Abrir `/admin/crm/solicitudes/[id]` con Dirección, Coordinación, Asistencia, abogado y externo, a 1280×800 y 1024×768.

- [ ] En todas las pestañas: «← Solicitudes», código en dorado y nombre del cliente al lado; debajo, estado, urgencia, área y servicio, y candado si el caso es reservado.
- [ ] Un contacto reservado que no se puede ver dice «Contacto reservado». Los niveles sin contacto (externo, asignación por confirmar) no muestran nombre.
- [ ] «Cambiar estado» es dorado solo en Resumen e Historial; en las demás pestañas es secundario, y también mientras hay un panel abierto.
- [ ] «⋯» se llega con Tab, abre con Enter, su menú no se sale por la derecha y Escape devuelve el foco. Sin permiso de reserva no aparece.
- [ ] Franja: Titular, Próxima cita, Tareas abiertas y Expediente; cada columna lleva a su pestaña. Asistencia no ve Expediente; el externo solo ve Tareas.
- [ ] Orden de pestañas: Resumen, Cronología, Citas, Equipo, Expediente, Historial. Citas y Equipo llevan contador.
- [ ] Con un abogado que no ve un caso reservado, ningún contador ni dato lo revela.
- [ ] En Expediente y al cambiar de pestaña no hay corrimiento horizontal.
- [ ] Caso cerrado: aparece «Caso cerrado — solo lectura» y las tareas dicen «Ninguna».

### Rediseño de Solicitudes, tanda 2 (lista)

Abrir `/admin/crm/solicitudes` con los cinco roles, a 1280×800 y 1024×768.

- [ ] Cabecera: título, total y «+ Nueva solicitud» dorado (solo Dirección, Coordinación y Asistencia).
- [ ] Vistas Todas, Por atender, En trámite, Activas y Terminadas: los contadores suman el total de «Todas» y coinciden con las filas de cada vista.
- [ ] Con un usuario que no ve un caso reservado, los contadores no lo incluyen.
- [ ] «Estado: todos» solo ofrece los estados de la vista activa y se limpia al cambiar de vista.
- [ ] La búsqueda encuentra por código, nombre del cliente y cédula. El externo solo busca por código.
- [ ] Titular (columna y filtro) solo para Dirección y Coordinación.
- [ ] Clic selecciona y la barra muestra «Abrir caso», «Cambiar estado» y «Editar» sin que la tabla salte. Doble clic o Enter abre el caso; Espacio selecciona.
- [ ] Encabezado de la tabla fijo al desplazar; sin desbordes horizontales.
- [ ] A 1024×768: sin desplazamiento horizontal y encabezado fijo; el punto de urgencia va delante del código, el titular en la segunda línea (solo Dirección y Coordinación), «Por asignar» en la tabla, buscador en una fila y selects repartidos en la siguiente.
- [ ] Contactos, Tareas y las demás listas se ven como antes.

### En todas las entregas

- [ ] **Ningún formulario flotante.** Recorrer todas las pantallas: ni modales, ni `window.confirm`, ni popovers con formularios. Las acciones cortas usan `PanelAccion`.
- [ ] **Ninguna tabla `crm_*` desde el navegador.** En Red, ninguna petición va a `*.supabase.co/rest/v1/crm_*` (solo a `/api/admin/crm/*`); y con la clave anónima, `select` sobre cualquier `crm_*` devuelve vacío o error (RLS sin políticas).
- [ ] **Permisos solo en `lib/crm/permisos.ts`.** Ver la sección 5: hay comparaciones de rol fuera de ese archivo que se corregirán aparte.

---

## 4. Pendientes acumulados del módulo

| # | Pendiente | Detalle |
|---|---|---|
| 1 | **Correo de invitación** | `lib/crm/invitaciones.ts` y `POST usuarios/[id]/invitacion`: verificar que el proyecto Supabase tenga el envío de correos y la URL de redirección configurados; reenvío mientras no se haya definido la contraseña |
| 2 | **`PUT` de horario no atómico** | `lib/crm/horarios.ts` borra e inserta las franjas con restauración «best-effort». Pedir una función en la base que reemplace el horario en una transacción |
| 3 | **Push al personal (E7)** | Hoy el push llega solo a las suscripciones del panel admin (`sendPushToAdmin`, sin tocar `lib/push.ts`). El push personal (al abogado de turno, al responsable de una tarea…) y los recordatorios programados son del E7 |
| 4 | **Citas con conflicto en el panel del sitio** | `/admin/agenda` y `app/api/appointments/[id]` todavía permiten confirmar la cita de un caso con conflicto de interés (dentro del CRM ya no). Avisar al responsable de esos archivos |
| 5 | **`/mis-citas`** | Muestra `atendida` y `no_asistio` como «Pendiente» (no se tocó: es del portal de clientes). Avisar al módulo dueño |
| 6 | **Revisión de E2** | Diff de `app/api/contact/route.ts` y `app/api/appointments/route.ts` (llamada a `registrarEntrada` con `after()`; 409 «Horario no disponible») pendiente de aprobación del responsable de esos archivos; y de los archivos de la sección 12 (`app/api/appointments/[id]/route.ts`, `lib/schemas.ts`, `app/admin/agenda/*`) |
| 7 | **Restricción de turnos en la base** | `crm_turnos` no impide que la misma persona tenga turnos cruzados; hoy se comprueba en el servidor (dos peticiones simultáneas podrían colarse). Pedir una restricción de exclusión |
| 8 | **Catálogo E5** | `lib/crm/catalogo.ts` devuelve listas vacías si las tablas no existen; con el catálogo real, probar los selectores de área y servicio |
| 9 | **Listas de roles en rutas y páginas** | `autorizarApi([...])` y `personalDePagina([...])` llevan listas literales de roles (más `ROLES_LECTURA`/`ROLES_ESCRITURA` en algunas rutas). Es el filtro de entrada, coherente con la matriz 4.3, pero vive fuera de `permisos.ts`. Candidato a un paso aparte: nombrarlas en `permisos.ts` |
| 10 | **Filtro «titular» con muchos casos** | El filtro pasa los ids del último titular en la consulta; con más de 300 casos responde 422 `FILTRO_TITULAR_EXCEDE` (límite práctico de la URL). Si hace falta, resolverlo en la base |
| 11 | **Tareas de casos cerrados en Reportes y en «Carga por persona»** | El Tablero, la franja del Resumen y Tareas ya no cuentan las tareas pendientes de casos cerrados (no se pueden completar). **Siguen contándolas:** `resumenTareasVencidas` de Reportes (`lib/crm/reportes.ts`) y la vista `crm_v_carga_personal` de M4, que alimenta el «N tareas vencidas» de «Carga por persona» y la columna Tareas vencidas del reporte del equipo (la vista cuenta todas las tareas pendientes vencidas de la persona, sin mirar el estado del caso). Cambiar la vista requiere SQL: queda para el revisor |
| 12 | **Tope de 1000 casos cerrados con tareas pendientes** | Para excluirlos, `casosCerradosConPendientes` (`lib/crm/actividades.ts`) lee hasta 1000 casos cerrados que aún tienen tareas pendientes; si hubiera más, las del exceso volverían a contarse. Con ese volumen, mejor una función o vista en la base |

---

## 5. Permisos: dónde se deciden

Todas las decisiones de permiso por rol viven en `lib/crm/permisos.ts` (funciones como `puedeMarcarReserva`, `puedeGestionarEquipo`, `puedeCambiarEstado`, `categoriaAlcance`, `puedeVerFicha`…). Las rutas, páginas y librerías las llaman; no comparan roles. En `estados.ts` quedan solo los datos (tabla de transiciones R-12); la decisión final de quién puede cada cambio es `puedeCambiarEstado` (8.1).

Excepciones que NO son permisos y se dejan donde están:

- **Coherencia rol ↔ `es_abogado`** (un asociado es siempre abogado; un externo no ejerce patrocinio): refleja los CHECK de `crm_personal` en M4. Está en `components/crm/PersonalForm.tsx`, `UsuarioForm.tsx`, `app/api/admin/crm/personal/[id]/route.ts` y `usuarios/route.ts` y `usuarios/[id]/route.ts`.
- **`lib/crm/roles.ts`**: conversión de rol a `app_metadata.role` (Dirección = `admin`).
- **`lib/crm/avisos.ts`**: a qué roles se dirige un aviso (`roles: ['direccion']`…). Es enrutamiento de notificaciones, no una comprobación de acceso.

## 6. Columnas del «Detalle de solicitudes» (Excel)

Una fila por solicitud recibida en el período (con área, canal y responsable de la pantalla). Cada columna está porque responde una pregunta de gestión sin exponer al cliente; lo que no responde ninguna no sale.

| Columna | Para qué |
|---------|----------|
| Código | Identifica el caso sin nombrar al cliente; permite buscarlo en el CRM. |
| Recibida | Fecha y hora de llegada (fecha real de Excel, dd/mm/aaaa hh:mm, Guayaquil): volumen por día, semana o mes. |
| Canal | Por dónde llegó (Sitio web, WhatsApp…): qué canales traen trabajo. |
| Área | Materia principal: demanda por área. |
| Servicio | Servicio del catálogo: demanda más fina que el área. |
| Urgencia | Crítica, Alta, Media u Ordinaria: define el objetivo de primer contacto. |
| Estado | Estado actual, con su nombre legible. |
| Estado desde | Desde cuándo está en ese estado: casos detenidos. |
| Reservado | Sí o No: deja ver cuántos casos tienen reserva reforzada (solo salen los que quien exporta puede ver). |
| Titular | Último titular (nombre del abogado, no del cliente): carga y resultados por persona. |
| Inicio de calificación | Primera vez que pasó a «En calificación». |
| Primer contacto | Llamada, mensaje, reunión o cita atendida: fecha y hora. |
| Horas hasta el primer contacto | Horas corridas desde la recepción, como duración [h]:mm (0:30, 26:30): el mismo cálculo que el reporte. |
| Objetivo de primer contacto | Cumplido, Incumplido o En curso (R-43). |
| Asignada | Cuándo quedó asignado: tiempo de asignación. |
| Cerrada | Cuándo se cerró: duración de los casos. |
| Resultado del cierre | Texto del resultado: desglose de cierres (cerrar no es ganar). |
| Motivo de descarte | Solo en las descartadas: por qué no se tomó el caso. |
| Tipo de contacto | Persona o Empresa (vacío si el contacto es reservado para quien exporta): mezcla de clientela. |

Nunca salen: descripción, objetivo del cliente, notas, notas jurídicas, expediente, nombre, correo, teléfono, identificación, dirección ni ciudad del contacto.

## Rediseño de Solicitudes, tanda 3 (Resumen y Cronología)

- [ ] `?fase=activa&urgencia=xx` en la lista: muestra «Todas» y la dirección queda limpia.
- [ ] Resumen: «El pedido», «Próximos pasos», «Cliente» y «Datos del caso»; dos columnas desde 1024 px de ventana.
- [ ] Completar desde «Próximos pasos» y desde la cronología: la tarea queda tachada con «Hecha».
- [ ] Cronología: filtros con contador, grupo «Pendiente», registros por día; «No hay registros de este tipo.» en un filtro vacío.
- [ ] Verificar plazo, reprogramar y cancelar siguen en el menú de cada tarea.
- [ ] Asistencia no ve actividades jurídicas (ni en los contadores); el externo solo lo suyo y sin «Estados».

## Rediseño de Solicitudes, tanda 4 (Expediente, Equipo, Citas, Historial)

- [ ] Con cualquier panel o formulario del caso abierto, el único botón dorado es el de guardar; «Cancelar» va antes y ambos a la derecha.
- [ ] Expediente: vacío, lectura y edición; guardar muestra la lectura con «Actualizado el … por …»; sin corrimiento horizontal al editar.
- [ ] Quien no edita el expediente no ve botones.
- [ ] Equipo, Citas e Historial: tarjetas, acción principal arriba a la derecha y las mismas acciones de antes por rol.

## Rediseño del Tablero

- [ ] 1280×800 como Dirección: cabecera, franja y toda la fila principal (tareas con su pie, Primer contacto y Carga por persona) se ven sin desplazar.
- [ ] Cambiar entre Todas, Vencidas y Asignadas a mí no mueve nada (alto fijo de 5 filas de 72 px) y las dos columnas terminan a la misma altura.
- [ ] Vencidas mayor que 0: cifra roja con punto rojo; con 0, cifra normal. Cada columna de la franja es un enlace con foco visible.
- [ ] «Ver las N tareas» y «Ir a Tareas» abren la lista con las mismas tareas que el filtro activo (las vencidas están dentro de «Pendientes»).
- [ ] «Completar» abre su panel dentro de la lista y, al completar, la lista se actualiza.
- [ ] «Ver todo el personal» solo aparece para Dirección y Coordinación; el abogado ve «Mi carga» sin ese enlace.
- [ ] Vista ejecutiva: materias con nombre completo, «Otras materias» se abren con los códigos de caso; dona de 160 px con cantidad y porcentaje.
- [ ] 1024 px sin desbordes; bajo 1024 px todo pasa a una columna.
- [ ] Asistencia y externo ven solo la franja y las tareas; el abogado ve además Primer contacto, Mi carga y Casos por fase.

- [ ] Entre 768 y 1199 px: Tareas y plazos a todo el ancho, y debajo Primer contacto y Carga por persona lado a lado con la misma altura; la lista conserva sus 5 filas de 72 px.
- [ ] La etiqueta «Plazo jurídico» o «Plazo jurídico verificado» va bajo la fecha del plazo, sin cortarse; la línea del caso muestra código y «a cargo de» completos.
- [ ] Bajo 768 px todo en una columna, sin desborde.
- [ ] Filtro sin tareas (p. ej. Vencidas en 0): estado vacío centrado con ícono verde, título y texto según la vista, mismo alto de tarjeta que con 5 tareas; el pie muestra «Mostrando 0 de 0» e «Ir a Tareas →». Con 1 a 4 tareas siguen las filas y «No hay más tareas en esta vista.».
