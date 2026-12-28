-- ════════════════════════════════════════════════════════════════════════════
-- REVERTIR M5 — Devuelve public.citas a como estaba antes del CRM
-- ════════════════════════════════════════════════════════════════════════════
-- ⚠ BORRA DATOS: abogado asignado, caso vinculado, duración, reagendamientos y
--   motivos de cancelación de todas las citas. Las citas en sí se conservan.
--
-- ORDEN OBLIGATORIO
--   1. Respaldo de la base, ya comprobado.
--   2. Volver la web a la versión anterior (sin CRM). La versión con CRM no
--      puede cancelar citas sin M5.
--   3. Este archivo.
--   4. revertir_m4_crm.sql, solo si también se quita el resto del CRM.
--
-- QUÉ PASA CON LOS ESTADOS NUEVOS
--   Antes de M5 no existían "atendida" ni "no_asistio". Pasan a "confirmada",
--   porque la cita se había aceptado. La diferencia entre las dos se pierde:
--   si importa, guarda antes el resultado de esta consulta:
--     select id, fecha, hora, estado from public.citas
--      where estado in ('atendida', 'no_asistio');
--
-- Ejecuta el archivo COMPLETO. Si algo falla no se aplica nada; si la sesión
-- queda abortada: ROLLBACK;
-- ════════════════════════════════════════════════════════════════════════════

begin;

do $$
begin
  if not exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'citas'
                    and column_name = 'abogado_id') then
    raise exception 'REVERTIR M5 ABORTADA: M5 no está aplicada en esta base.';
  end if;
end
$$;

-- Nadie reserva ni cambia citas mientras tanto.
lock table public.citas in access exclusive mode;

-- Reglas y funciones (primero, para que no frenen el cambio de estados).
drop trigger crm_citas_reglas on public.citas;
drop function public.crm_citas_reglas();
drop trigger crm_solicitudes_citas_reglas on public.crm_solicitudes;
drop function public.crm_solicitudes_citas_reglas();
drop function public.crm_cancelar_cita(uuid, text, text, uuid, uuid);

-- Índices.
drop index public.citas_un_turno_sin_abogado;
drop index public.citas_abogado_fecha_idx;
drop index public.citas_solicitud_idx;

-- Restricciones de M5.
alter table public.citas
  drop constraint citas_sin_cruce_abogado,
  drop constraint citas_cancelacion_check,
  drop constraint citas_cancelada_origen_check,
  drop constraint citas_fin_mismo_dia_check,
  drop constraint citas_duracion_check,
  drop constraint citas_reagendada_de_check,
  drop constraint citas_reagendada_de_fkey,
  drop constraint citas_solicitud_fkey,
  drop constraint citas_abogado_fkey,
  drop constraint citas_estado_check;

update public.citas set estado = 'confirmada' where estado in ('atendida', 'no_asistio');

alter table public.citas add constraint citas_estado_check
  check (estado in ('pendiente', 'confirmada', 'cancelada'));

-- Columnas de M5. Sin CASCADE: si algo más depende de ellas, se detiene.
alter table public.citas
  drop column abogado_id,
  drop column solicitud_id,
  drop column duracion_min,
  drop column reagendada_de,
  drop column cancelada_at,
  drop column cancelada_por,
  drop column cancelada_origen,
  drop column motivo_cancelacion;

commit;

-- COMPROBACIÓN (solo lectura): debe devolver 0.
-- select count(*) from information_schema.columns
--  where table_schema = 'public' and table_name = 'citas'
--    and column_name in ('abogado_id', 'solicitud_id', 'duracion_min', 'reagendada_de',
--                        'cancelada_at', 'cancelada_por', 'cancelada_origen', 'motivo_cancelacion');
