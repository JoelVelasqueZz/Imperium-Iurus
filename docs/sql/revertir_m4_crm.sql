-- ════════════════════════════════════════════════════════════════════════════
-- REVERTIR M4 — Quita todo el CRM de la base
-- ════════════════════════════════════════════════════════════════════════════
-- ⚠ BORRA TODOS LOS DATOS DEL CRM: contactos, casos, expedientes, personal,
--   tareas, avisos e historial. Solo se recuperan desde un respaldo.
--   No toca citas, consultas, artículos ni el catálogo de áreas y servicios.
--
-- ORDEN OBLIGATORIO
--   1. Respaldo de la base, ya comprobado.
--   2. Volver la web a la versión anterior (sin CRM).
--   3. revertir_m5_crm_citas.sql (este archivo se detiene si falta).
--   4. Este archivo.
--
-- CUENTAS: este archivo NO cambia los usuarios. Quien era Dirección en el CRM
--   tiene rol "admin" en su cuenta y SEGUIRÍA ENTRANDO al panel del sitio.
--   Antes de revertir, guarda esta lista y decide a quién quitárselo:
--     select p.nombres, p.apellidos, p.rol, u.email,
--            u.raw_app_meta_data ->> 'role' as rol_cuenta
--       from public.crm_personal p join auth.users u on u.id = p.user_id;
--
-- La extensión btree_gist que instaló M4 se deja: no guarda datos ni estorba.
--
-- Ejecuta el archivo COMPLETO. Si algo falla no se aplica nada; si la sesión
-- queda abortada: ROLLBACK;
-- ════════════════════════════════════════════════════════════════════════════

begin;

do $$
begin
  if pg_catalog.to_regclass('public.crm_personal') is null then
    raise exception 'REVERTIR M4 ABORTADA: M4 no está aplicada en esta base.';
  end if;
  if exists (select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'citas'
                and column_name = 'abogado_id') then
    raise exception 'REVERTIR M4 ABORTADA: ejecuta antes revertir_m5_crm_citas.sql.';
  end if;
end
$$;

-- Sin CASCADE en ningún paso: si algo fuera del CRM depende de estas tablas, se detiene.
drop view public.crm_v_carga_personal;

-- En una sola instrucción porque se referencian entre ellas. Sus triggers,
-- índices, permisos y RLS se van con ellas.
drop table
  public.crm_bitacora,
  public.crm_notificaciones,
  public.crm_actividades,
  public.crm_reasignaciones,
  public.crm_solicitud_equipo,
  public.crm_expedientes,
  public.crm_solicitud_areas,
  public.crm_solicitud_estados,
  public.crm_solicitudes,
  public.crm_posibles_duplicados,
  public.crm_contacto_vinculos,
  public.crm_contactos,
  public.crm_turnos,
  public.crm_bloqueos,
  public.crm_horarios,
  public.crm_personal_areas,
  public.crm_personal;

drop sequence public.crm_solicitud_codigo_seq;

drop function
  public.crm_personal_reglas(),
  public.crm_personal_areas_reglas(),
  public.crm_contacto_vinculos_reglas(),
  public.crm_solicitud_equipo_reglas(),
  public.crm_actividades_reglas(),
  public.crm_solicitudes_reglas(),
  public.crm_solicitudes_historial(),
  public.crm_solicitud_areas_reglas(),
  public.crm_solo_insercion(),
  public.crm_carga_titular(uuid, uuid),
  public.crm_fusionar_contactos(uuid, uuid, uuid, text),
  public.crm_aprobar_asignacion(uuid, uuid, boolean, text),
  public.crm_responder_asignacion(uuid, uuid, boolean, text),
  public.crm_reasignar_titular(uuid, uuid, text, uuid, text, boolean, boolean, text);

commit;

-- COMPROBACIÓN (solo lectura): los dos números deben ser 0.
-- select (select count(*) from pg_class where relnamespace = 'public'::regnamespace and relname like 'crm\_%') as objetos,
--        (select count(*) from pg_proc  where pronamespace = 'public'::regnamespace and proname like 'crm\_%') as funciones;
