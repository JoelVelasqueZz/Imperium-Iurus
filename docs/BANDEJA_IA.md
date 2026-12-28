# Bandeja de IA y recordatorios de citas

Explica cómo funcionan las tareas T05, T06, T07, T12, T13, T14 y T27, cómo configurarlas y cómo probarlas.

## Cómo funciona

```
Correo nuevo → n8n (T05) → POST /api/ia/webhook/mensaje-nuevo (T06, T07)
    → tabla mensajes_procesados → la IA clasifica (pendiente: tesis)
    → /admin/ia (T12): Confirmar, Corregir o Rechazar (T13)
    → si es audiencia: Crear evento en Google Calendar (T14)

Vercel Cron, una vez al día → GET /api/cron/recordatorios (T27)
    → correo a las citas confirmadas de mañana
```

| Tarea | Archivos |
|---|---|
| T05 Flujo de n8n | `docs/n8n/correo-a-bandeja.json` |
| T06 y T07 Recibir sin duplicar | `app/api/ia/webhook/mensaje-nuevo/route.ts`, `lib/ia.ts`, `lib/secreto.ts` |
| T12 Página | `app/admin/ia/page.tsx`, `app/admin/ia/BandejaIA.tsx` |
| T13 Revisión | `app/api/admin/ia/[id]/route.ts` |
| T14 Evento | `app/api/admin/ia/[id]/evento/route.ts`, `lib/google-calendar.ts` |
| T27 Recordatorios | `app/api/cron/recordatorios/route.ts`, `vercel.json` |
| Tablas | `docs/sql/ia_mensajes_y_recordatorios.sql` |

## Configuración

1. **Base de datos.** Ejecutar completo `docs/sql/ia_mensajes_y_recordatorios.sql` en el SQL Editor de Supabase. Va **antes** de publicar el código.
2. **Variables de entorno** (`.env.local` y Vercel). Cada una con su propio valor: `openssl rand -hex 32`.

   | Variable | Para qué sirve | Si falta |
   |---|---|---|
   | `IA_WEBHOOK_SECRET` | n8n se identifica con ella | Se rechazan todos los correos (401) |
   | `CRON_SECRET` | Vercel se identifica con ella | No se envía ningún recordatorio (401) |

   El evento usa además las variables `GOOGLE_*` de [GOOGLE_CALENDAR.md](GOOGLE_CALENDAR.md).

### Flujo de n8n (T05)

Instalar n8n con [N8N_LOCAL.md](N8N_LOCAL.md). Después:

1. Crear un flujo, abrir el menú de tres puntos, elegir **Import from File** y seleccionar `docs/n8n/correo-a-bandeja.json`.
2. En **Correo nuevo**, crear la credencial IMAP con los datos del buzón, puerto `993` y SSL activado:

   | Buzón | Host | Usuario | Contraseña |
   |---|---|---|---|
   | Gmail (pruebas) | `imap.gmail.com` | La dirección completa | Una **contraseña de aplicación** de 16 letras, no la de la cuenta |
   | PrivateEmail (firma) | `mail.privateemail.com` | La dirección completa | La del buzón |

3. En **Guardar en la bandeja**, crear la credencial **Header Auth**: nombre `x-webhook-secret` y, como valor, el de `IA_WEBHOOK_SECRET`.
4. Revisar la URL de ese nodo. En local es `http://127.0.0.1:3000/...` (con `localhost`, n8n puede responder "The service refused the connection"); en producción, el dominio del sitio.
5. Activar el flujo y enviar un correo al buzón. Debe aparecer en `/admin/ia` en menos de un minuto.

El archivo del repositorio no lleva credenciales. Si se vuelve a exportar, comprobarlo antes de subirlo.

n8n solo toma correos sin leer que hayan llegado desde el día en que se activó el flujo, y los marca como leídos. Si el sitio no responde, lo intenta 5 veces; si aun así falla, la ejecución queda en **Executions** y se reintenta desde ahí. No se duplica.

## Cambiar de correo o de calendario

No hay que tocar el código: ninguna dirección está escrita en él.

| Qué cambia | Dónde |
|---|---|
| Buzón que se lee | n8n → nodo **Correo nuevo** → credencial IMAP: host, usuario y contraseña |
| Calendario de los eventos | `GOOGLE_CALENDAR_ID` |
| Cuenta de Google dueña del calendario | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` y `GOOGLE_REFRESH_TOKEN`, autorizando con la cuenta nueva ([GOOGLE_CALENDAR.md](GOOGLE_CALENDAR.md)) |
| Sitio que recibe los correos | n8n → nodo **Guardar en la bandeja** → URL y `IA_WEBHOOK_SECRET` |

Después de cambiar una variable hay que reiniciar el servidor (en Vercel, volver a desplegar). Los correos y eventos anteriores se conservan.

## Reglas importantes

- **Sin duplicados (T07).** `message_id` es único en la base. Si el mismo correo llega dos veces, la ruta responde 200 con `duplicado: true` y no guarda nada. Si un correo no trae Message-ID, se usa una huella de su contenido.
- **La propuesta de la IA no se borra.** Las columnas `ia_*` guardan lo que propuso la IA y las `humana_*` lo que decidió la persona. Al compararlas se mide la precisión.
- **Un mensaje, un evento.** El evento solo se crea si una persona confirmó que es una audiencia. Su identificador sale del mensaje, así que un doble clic no crea dos.
- **Datos privados.** El título del evento no admite correos, teléfonos ni números de proceso (regla de la T11).
- **Un recordatorio por cita.** `citas_recordatorios` tiene como clave la cita, la fecha y la hora. Si el envío falla, se puede repetir. Si la cita cambia de fecha u hora, recibe uno nuevo. Solo se avisa a las citas `confirmada`.

## Agenda pública y horas ocupadas

`lib/horas-libres.ts` calcula las horas libres de `/agenda` y vuelve a comprobarlas al guardar la cita. Una hora se quita si se cruza con:

- una cita del CRM (con abogado), durante toda su duración;
- una cita reservada en la web, durante un turno de la agenda;
- un evento marcado como **Ocupado** en Google Calendar, aunque solo cubra parte del turno. Los de todo el día suelen crearse como **Disponible** y no quitan horas.

Si Google falla, tarda más de 4 segundos o el permiso venció, la agenda sigue con las citas del sitio y el error queda en el registro con `[agenda]`. Sin `GOOGLE_CALENDAR_ID` no se consulta Google. La consulta del administrador (T10) es más estricta: si Google falla responde 502.

## Estados de un mensaje

| Estado | Significado |
|---|---|
| `pendiente_clasificacion` | Llegó y la IA no lo ha clasificado. Se puede clasificar a mano |
| `clasificado` | La IA propuso una clasificación y falta revisarla |
| `confirmado` | La persona aceptó la propuesta |
| `corregido` | La persona puso otra clasificación |
| `rechazado` | No es una solicitud para la firma (publicidad, spam) |

El clasificador debe escribir todas las columnas `ia_*` y dejar el mensaje en `clasificado`. Debe actualizar solo mensajes en `pendiente_clasificacion`, para no pisar una revisión humana.

## Recordatorios (T27)

`vercel.json` programa la tarea a las 13:00 UTC, que son las **08:00 de Ecuador**. Según el plan de Vercel, puede ejecutarse en cualquier momento de esa hora. Solo corre en producción, y sin `CRON_SECRET` no envía nada. Pasos para publicar: [PUBLICAR_BANDEJA_IA.md](PUBLICAR_BANDEJA_IA.md).

Para probarla en local:

```bash
curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/recordatorios
```

**Envía correos reales** a las citas confirmadas de mañana que haya en la base configurada. Usar solo citas de prueba.

Responde `{ enviados, omitidos, fallidos }`. `omitidos` son las que ya tenían su recordatorio. Un registro que se queda en `enviando` indica que el proceso se cortó a la mitad: no se reenvía solo, para no arriesgar un correo doble.

## Pendiente

- Clasificador de IA (`/api/ia/clasificar`), parte de la tesis.
- Prueba con el buzón de PrivateEmail y la cuenta definitiva. Con un Gmail y un calendario de pruebas ya se comprobó el recorrido completo el 28 de diciembre de 2026.
- **Vencimiento del permiso de Google.** En modo Prueba dura 7 días: el de la cuenta de pruebas, creado el 28 de diciembre de 2026, vence el 4 de enero de 2027. Para renovarlo se genera otro `GOOGLE_REFRESH_TOKEN` ([GOOGLE_CALENDAR.md](GOOGLE_CALENDAR.md)). La solución definitiva, antes de publicar, es pasar la app de Google a producción o usar una cuenta de empresa.
- T28 (cancelar desde el correo) y T29 (encuesta), después de integrar el CRM.
