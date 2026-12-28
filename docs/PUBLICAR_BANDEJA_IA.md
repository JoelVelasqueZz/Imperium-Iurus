# Publicar la Bandeja IA en producción

Guía única, en orden: **respaldo → tablas → claves → unir el PR**. Si se une antes de crear las tablas, la Bandeja IA no
abre.

- **Producción:** proyecto `imperium-iuris` de Supabase (`emqiriznxvimknjandgg`). Comprueba el nombre antes de pulsar **Run**.
- **Desarrollo:** `imperium-iuris-dev`. Ya tiene las tablas; aquí no se ejecuta nada.
- No hay paquetes nuevos.
- La vista previa de Vercel usa la base **real**: no se hacen pruebas ahí.

## 1. Respaldo nuevo

El del 28 de diciembre a las 15:04 es anterior al CRM: no contiene sus tablas. Hay que hacer otro. En la terminal, dentro
de la carpeta `Imperium-Iuris-BandejaIA` (la contraseña de la base la escribes tú ahí):

```powershell
powershell -ExecutionPolicy Bypass -File scripts/respaldo-produccion.ps1
```

Debe terminar en `RESPALDO COMPROBADO` y mostrar las tablas `crm_`. Solo lee. La copia queda en
`Respaldos-ImperiumIuris`, en tu carpeta de usuario; tiene datos personales y no se comparte.

## 2. Tablas

1. Abre [`docs/sql/ia_mensajes_y_recordatorios.sql`](sql/ia_mensajes_y_recordatorios.sql), copia **todo** y ejecútalo una vez en
   **SQL Editor**. Crea dos tablas, `mensajes_procesados` y `citas_recordatorios`. No modifica ninguna existente.
2. Es todo o nada: si da error, no cambia nada. Escribe `rollback;`, ejecútalo y revisa el mensaje.
3. Comprueba. Debe dar `2`, `0`, `0`:

   ```sql
   select
     (select count(*) from pg_tables where schemaname = 'public'
        and tablename in ('mensajes_procesados', 'citas_recordatorios')) as tablas,
     (select count(*) from pg_tables where schemaname = 'public'
        and tablename in ('mensajes_procesados', 'citas_recordatorios') and not rowsecurity) as sin_rls,
     (select count(*) from information_schema.role_table_grants where table_schema = 'public'
        and table_name in ('mensajes_procesados', 'citas_recordatorios')
        and grantee in ('anon', 'authenticated')) as permisos_publicos;
   ```

La web publicada sigue igual: todavía no usa estas tablas.

## 3. Claves en Vercel

Vercel → `imperium-iurus` → **Settings → Environment Variables**. Marca solo **Production** (no Preview) y **Sensitive**.
Hazlo **antes** de unir el PR: una clave agregada después no funciona hasta volver a desplegar.

| Variable | Valor | ¿Ahora? |
|---|---|---|
| `IA_WEBHOOK_SECRET` | Uno **nuevo**, distinto del de desarrollo | Sí |
| `GOOGLE_CLIENT_ID` | El mismo de `.env.local` (cuenta de pruebas) | Sí |
| `GOOGLE_CLIENT_SECRET` | El mismo de `.env.local` | Sí |
| `GOOGLE_REFRESH_TOKEN` | El mismo de `.env.local` | Sí |
| `GOOGLE_CALENDAR_ID` | El mismo de `.env.local` | Sí |
| `CRON_SECRET` | Uno nuevo, distinto de los demás | **No todavía**: enciende los recordatorios (paso 6) |

Las demás (`RESEND_*`, Supabase, `VAPID_*`) ya están. No copies la clave de Resend de pruebas.

Para generar un secreto y dejarlo copiado sin que se vea:

```powershell
node -e "process.stdout.write(require('crypto').randomBytes(32).toString('hex'))" | Set-Clipboard
```

**Con el calendario de pruebas:**

- Lo que esté ocupado en él **quita horas en la Agenda pública real**. Antes de unir, borra los eventos inventados que
  estén en horas de atención.
- El permiso creado el 28 de diciembre de 2026 vence el **4 de enero de 2027**. Desde ese momento la agenda sigue
  funcionando con las citas del sitio y del CRM, el error queda en Vercel → **Logs** (`[agenda]`) y no se pueden crear eventos
  desde la Bandeja IA hasta renovarlo ([GOOGLE_CALENDAR.md](GOOGLE_CALENDAR.md), paso 6).
- Para apagar Google sin tocar código: borrar `GOOGLE_CALENDAR_ID` y volver a desplegar.

## 4. Unir el PR

1. Checks en verde y sin conflictos. En GitHub, **Create a merge commit**.
2. Espera a que Vercel marque el despliegue de producción como **Ready**.

## 5. Conectar el buzón de pruebas y revisar

n8n corre en tu PC: los correos entran solo mientras esté encendido. Los que lleguen con n8n apagado entran al volver a
encenderlo, si siguen sin leer.

1. En n8n, nodo **Guardar en la bandeja**, cambia la URL. Tiene que llevar `www`, porque sin él la web redirige y el correo
   puede no guardarse:

   ```text
   https://www.imperiumiuris.law/api/ia/webhook/mensaje-nuevo
   ```

2. En la credencial **Header Auth** (`x-webhook-secret`), pega el `IA_WEBHOOK_SECRET` de producción.
3. Desde ese momento los correos del buzón de pruebas van a la base real y ya no a la de desarrollo.
4. Envía un correo al buzón: debe aparecer en `/admin/ia`.
5. Revisa también: Inicio, Agenda (muestra horas), `/admin/agenda`, `/admin/crm` y Vercel → **Logs** sin errores nuevos.

## 6. Recordatorios

| | |
|---|---|
| Cuándo | Todos los días, incluso fines de semana, entre las **08:00 y las 08:59** de Ecuador |
| A quién | Al correo de cada cita **confirmada** para el **día siguiente**, sea de la web o del CRM |
| A quién no | Citas pendientes o canceladas, citas de hoy, y las que se confirman después de esa hora para el día siguiente |
| Repetidos | No: uno por cita, fecha y hora. Si la cita se mueve, recibe otro |

**Sin `CRON_SECRET` no sale ninguno.** Vercel llama a la ruta cada mañana y recibe un 401: es lo esperado.

Para encenderlos: agregar `CRON_SECRET` en Vercel y volver a desplegar. **Envían correos reales** desde el correo de la firma.
Antes, revisar a quién le llegaría:

```sql
select fecha, hora, nombre, correo from public.citas
 where estado = 'confirmada' and fecha > (now() at time zone 'America/Guayaquil')::date
 order by fecha, hora;
```

Para apagarlos: borrar `CRON_SECRET` y volver a desplegar.

## 7. Cómo volver atrás

De lo más leve a lo más fuerte. Casi siempre basta con el 1 o el 2.

1. **Falla solo una parte.** Borrar su clave en Vercel y volver a desplegar: `GOOGLE_CALENDAR_ID` (calendario), `CRON_SECRET`
   (recordatorios) o `IA_WEBHOOK_SECRET` (entrada de correos). También se puede apagar el flujo en n8n.
2. **Falla la web.** Vercel → **Deployments** → el despliegue anterior → **Instant Rollback**. Tarda segundos y la versión
   anterior funciona con las tablas puestas. Después, **Revert** del PR en GitHub, para que el siguiente despliegue no lo
   traiga de nuevo.
3. **Además, quitar las tablas** (borra los correos recibidos): respaldo nuevo, web en la versión anterior y
   [`docs/sql/revertir_ia_mensajes_y_recordatorios.sql`](sql/revertir_ia_mensajes_y_recordatorios.sql). No toca citas ni CRM.
