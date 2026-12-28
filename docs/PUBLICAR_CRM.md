# Publicar el CRM en producción

Guía única, en orden. **Primero la base, después la web.** Si se une el PR antes de crear las tablas,
el CRM no abre y cancelar una cita desde el panel falla.

- **Producción:** proyecto `imperium-iuris` de Supabase (`emqiriznxvimknjandgg`). Comprueba siempre el nombre
  antes de pulsar **Run**.
- **Desarrollo:** `imperium-iuris-dev`. Ya tiene todo; aquí no se ejecuta nada.
- No hay variables de entorno ni paquetes nuevos.
- La vista previa de Vercel usa la base **real**: no se hacen pruebas ahí.
- Haz los pasos 1 a 5 seguidos, en un momento sin citas entrando.

## 1. Respaldo

1. Supabase → `imperium-iuris` → **Database → Backups**. Si el plan ofrece respaldos, anota la fecha del último.
2. Haz además una copia propia. En **Connect → Session pooler**, copia la dirección de conexión. En tu terminal,
   con la herramienta de Supabase y Docker abierto (la contraseña la escribes tú, no se comparte):

   ```powershell
   npx supabase db dump --db-url "DIRECCION_DE_CONEXION" -f respaldo-estructura.sql
   npx supabase db dump --db-url "DIRECCION_DE_CONEXION" --data-only --use-copy -f respaldo-datos.sql
   ```

3. **Comprueba el respaldo:** los dos archivos existen, pesan más de 0 y `respaldo-datos.sql` contiene las líneas
   `COPY "public"."citas"`, `COPY "public"."consultas"` y `COPY "public"."configuracion"`.
4. Guárdalos fuera de la carpeta del proyecto: tienen datos personales y **no se suben a GitHub**.

Sin un respaldo comprobado, no se sigue.

## 2. Comprobaciones previas (solo lectura)

En **SQL Editor**:

```sql
-- a) Debe dar 0: el CRM todavía no existe.
select count(*) from pg_class
 where relnamespace = 'public'::regnamespace and relname like 'crm\_%';

-- b) No debe devolver filas: citas activas repetidas en la misma hora.
select fecha, hora, count(*) from public.citas
 where estado in ('pendiente', 'confirmada')
 group by fecha, hora having count(*) > 1;
```

Si (b) devuelve filas, decide en el panel qué cita se conserva y cancela la otra. M5 se detiene sola si queda alguna.

## 3. M4: tablas del CRM

1. Abre [`docs/sql/20261112120000_m4_crm.sql`](sql/20261112120000_m4_crm.sql), copia **todo** y ejecútalo una vez.
2. Es todo o nada: si da error, no cambia nada. Escribe `rollback;`, ejecútalo y revisa el mensaje.
3. Comprueba. Debe dar `17`, `0`, `0`:

   ```sql
   select
     (select count(*) from pg_tables where schemaname = 'public' and tablename like 'crm\_%') as tablas,
     (select count(*) from pg_tables where schemaname = 'public' and tablename like 'crm\_%' and not rowsecurity) as sin_rls,
     (select count(*) from information_schema.role_table_grants
       where table_schema = 'public' and table_name like 'crm\_%' and grantee in ('anon', 'authenticated')) as permisos_publicos;
   ```

M4 no toca ninguna tabla existente: la web publicada sigue igual.

## 4. M5: cambios en las citas

1. Abre [`docs/sql/20261112120100_m5_crm_citas.sql`](sql/20261112120100_m5_crm_citas.sql), copia **todo** y ejecútalo una vez.
2. Comprueba. Debe dar `8`:

   ```sql
   select count(*) from information_schema.columns
    where table_schema = 'public' and table_name = 'citas'
      and column_name in ('abogado_id', 'solicitud_id', 'duracion_min', 'reagendada_de',
                          'cancelada_at', 'cancelada_por', 'cancelada_origen', 'motivo_cancelacion');
   ```

3. Abre la web y el panel: deben funcionar como antes. Hasta el paso 5, una cita cancelada ya no se puede reactivar
   y dos personas no pueden reservar la misma hora.

## 5. Unir el PR

1. Los checks deben estar en verde y sin conflictos.
2. En GitHub, **Create a merge commit**.
3. Espera a que Vercel marque el despliegue de producción como **Ready**.

## 6. Revisar la web publicada

- Inicio, Servicios, Agenda y Contacto abren.
- `/admin/agenda` muestra las citas de siempre.
- `/admin/crm` abre. **La primera cuenta de administrador que entra recibe sola su ficha de Dirección:** entra primero con
  la del responsable del estudio.
- Una cuenta de cliente no puede abrir `/admin/crm`.
- Las cuentas del equipo se crean en **CRM → Personal**. La invitación llega por correo real.
- Vercel → **Logs**: sin errores nuevos en los primeros minutos.

## 7. Cómo volver atrás

**Si falla la web:** Vercel → **Deployments** → el despliegue anterior → **Instant Rollback**. Tarda segundos y la versión
anterior funciona con M4 y M5 aplicadas. Casi siempre basta con esto; no hace falta tocar la base.
Después, revierte también el PR en GitHub (**Revert**), para que el siguiente despliegue no lo traiga de nuevo.

**Si además hay que quitar el CRM de la base** (borra todos sus datos), en este orden:

1. Respaldo nuevo y comprobado (paso 1).
2. La web ya en la versión anterior.
3. [`docs/sql/revertir_m5_crm_citas.sql`](sql/revertir_m5_crm_citas.sql): conserva las citas, pero "Atendida" y "No asistió"
   pasan a "Confirmada", y se pierden abogado, caso y motivo de cancelación.
4. [`docs/sql/revertir_m4_crm.sql`](sql/revertir_m4_crm.sql): borra las 17 tablas. El archivo explica qué revisar antes en las
   cuentas, porque quien sea Dirección seguiría entrando al panel.
