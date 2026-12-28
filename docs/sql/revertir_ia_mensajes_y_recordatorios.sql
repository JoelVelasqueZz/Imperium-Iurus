-- ════════════════════════════════════════════════════════════════════════════
-- REVERTIR Bandeja de IA y recordatorios
-- ════════════════════════════════════════════════════════════════════════════
-- ⚠ BORRA los correos de la bandeja, su clasificación y el registro de
--   recordatorios enviados. Solo se recuperan desde un respaldo.
--   No toca citas, consultas, CRM, áreas ni cuentas. Los eventos ya creados en
--   Google Calendar siguen allí.
--
-- Casi nunca hace falta: la versión anterior de la web funciona con estas
-- tablas puestas. Antes: respaldo comprobado y la web en la versión anterior.
--
-- Ejecuta el archivo COMPLETO. Si algo falla no se aplica nada; si la sesión
-- queda abortada: ROLLBACK;
-- ════════════════════════════════════════════════════════════════════════════

begin;

do $$
begin
  if to_regclass('public.mensajes_procesados') is null
     or to_regclass('public.citas_recordatorios') is null then
    raise exception 'ABORTADA: las tablas de la Bandeja de IA no están completas en esta base.';
  end if;
end
$$;

drop table public.citas_recordatorios;
drop table public.mensajes_procesados;

commit;
