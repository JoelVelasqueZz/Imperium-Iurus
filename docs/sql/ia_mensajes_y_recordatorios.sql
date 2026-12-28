-- IMPERIUM IURIS — Bandeja de IA (T06, T07, T12-T14) y recordatorios de citas (T27)
--
-- Requiere M1 (public.set_updated_at, public.citas) y el catálogo (public.areas_practica).
-- No modifica ninguna tabla existente. Ejecuta el archivo COMPLETO.
-- Si ocurre un error ("current transaction is aborted"), ejecuta solo: ROLLBACK;
--
-- Seguridad: RLS sin políticas y permisos mínimos solo para service_role. El navegador
-- nunca lee estas tablas: pasan por rutas que validan al administrador o un secreto.

begin;

do $$
begin
  if to_regprocedure('public.set_updated_at()') is null
     or to_regclass('public.areas_practica') is null
     or to_regclass('public.citas') is null then
    raise exception 'ABORTADA: aplica antes M1 y el catálogo de áreas.';
  end if;
  if to_regclass('public.mensajes_procesados') is not null
     or to_regclass('public.citas_recordatorios') is not null then
    raise exception 'ABORTADA: las tablas ya existen.';
  end if;
end
$$;

-- ─── Mensajes recibidos y su clasificación ───────────────────────────────────
-- ia_*     = lo que propuso la IA. No se modifica al revisar: sirve para medir su precisión.
-- humana_* = la etiqueta final de la persona que revisó.
create table public.mensajes_procesados (
  id                    uuid        not null default gen_random_uuid(),
  canal                 text        not null default 'correo',
  message_id            text        not null,
  remitente_nombre      text,
  remitente_correo      text        not null,
  asunto                text        not null default '',
  cuerpo                text        not null default '',
  recibido_at           timestamptz not null,
  estado                text        not null default 'pendiente_clasificacion',

  ia_area_id            uuid,
  ia_urgencia           text,
  ia_tipo_actuacion     text,
  ia_es_audiencia       boolean,
  ia_confianza          numeric(4,3),
  ia_modelo             text,
  ia_audiencia          jsonb,
  clasificado_at        timestamptz,

  humana_area_id        uuid,
  humana_urgencia       text,
  humana_tipo_actuacion text,
  humana_es_audiencia   boolean,
  revisado_por          uuid,
  revisado_at           timestamptz,

  evento_google_id      text,
  evento_url            text,

  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),

  constraint mensajes_procesados_pkey primary key (id),
  -- T07: el mismo correo nunca se guarda dos veces
  constraint mensajes_procesados_message_id_key unique (message_id),
  constraint mensajes_procesados_canal_check check (canal in ('correo', 'formulario', 'whatsapp')),
  constraint mensajes_procesados_estado_check
    check (estado in ('pendiente_clasificacion', 'clasificado', 'confirmado', 'corregido', 'rechazado')),
  constraint mensajes_procesados_urgencia_check
    check (ia_urgencia in ('alta', 'media', 'baja') and humana_urgencia in ('alta', 'media', 'baja')),
  constraint mensajes_procesados_actuacion_check
    check (ia_tipo_actuacion in ('asesoria', 'negociacion', 'mediacion', 'gestion_administrativa', 'notarial', 'litigio')
       and humana_tipo_actuacion in ('asesoria', 'negociacion', 'mediacion', 'gestion_administrativa', 'notarial', 'litigio')),
  constraint mensajes_procesados_confianza_check check (ia_confianza between 0 and 1),
  constraint mensajes_procesados_clasificado_check
    check (estado <> 'clasificado'
       or num_nulls(ia_area_id, ia_urgencia, ia_tipo_actuacion, ia_es_audiencia) = 0),
  constraint mensajes_procesados_revisado_check
    check (estado not in ('confirmado', 'corregido')
       or num_nulls(humana_area_id, humana_urgencia, humana_tipo_actuacion, humana_es_audiencia, revisado_at) = 0),
  constraint mensajes_procesados_ia_area_fkey
    foreign key (ia_area_id) references public.areas_practica (id) on delete restrict,
  constraint mensajes_procesados_humana_area_fkey
    foreign key (humana_area_id) references public.areas_practica (id) on delete restrict,
  constraint mensajes_procesados_revisado_por_fkey
    foreign key (revisado_por) references auth.users (id) on delete set null
);

create index mensajes_procesados_recibido_idx on public.mensajes_procesados (recibido_at desc);

create trigger mensajes_procesados_updated_at
  before update on public.mensajes_procesados
  for each row execute function public.set_updated_at();

-- ─── Recordatorios enviados ──────────────────────────────────────────────────
-- La clave (cita, fecha, hora) impide enviar dos veces el mismo recordatorio.
-- Si la cita se mueve a otra fecha u hora, sí corresponde un recordatorio nuevo.
create table public.citas_recordatorios (
  cita_id    uuid        not null,
  fecha      date        not null,
  hora       time        not null,
  estado     text        not null default 'enviando',
  error      text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint citas_recordatorios_pkey primary key (cita_id, fecha, hora),
  constraint citas_recordatorios_estado_check check (estado in ('enviando', 'enviado', 'fallido')),
  constraint citas_recordatorios_cita_fkey
    foreign key (cita_id) references public.citas (id) on delete cascade
);

create trigger citas_recordatorios_updated_at
  before update on public.citas_recordatorios
  for each row execute function public.set_updated_at();

alter table public.mensajes_procesados enable row level security;
alter table public.citas_recordatorios enable row level security;

revoke all on table public.mensajes_procesados, public.citas_recordatorios
  from public, anon, authenticated, service_role;
grant select, insert, update on table public.mensajes_procesados to service_role;
grant select, insert, update on table public.citas_recordatorios to service_role;

commit;
