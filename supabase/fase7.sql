-- ============================================================
-- HYPERION · FASE 7 · RETOS Y PARTIDOS ONLINE
-- Ejecutar completo en: SQL Editor → New query → Run
-- Requiere haber ejecutado antes supabase/schema.sql (Fase 6).
-- ============================================================

-- 1. Última actividad para el indicador "en línea"
alter table public.profiles add column if not exists last_seen_at timestamptz;
grant select (last_seen_at) on public.profiles to anon, authenticated;

-- 2. Equipos: XI + formación que cada jugador expone para los retos
create table if not exists public.equipos (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  formacion text not null check (formacion in ('4-3-3','4-4-2','3-5-2')),
  xi jsonb not null,
  updated_at timestamptz not null default now(),
  constraint equipos_xi_array check (jsonb_typeof(xi) = 'array' and jsonb_array_length(xi) = 11)
);

alter table public.equipos enable row level security;
revoke all on table public.equipos from public;
revoke all on table public.equipos from anon, authenticated;

-- 3. Retos entre jugadores
create table if not exists public.retos (
  id uuid primary key default gen_random_uuid(),
  retador_id uuid not null references public.profiles(id) on delete cascade,
  rival_id uuid not null references public.profiles(id) on delete cascade,
  estado text not null default 'pendiente' check (estado in ('pendiente','aceptado','rechazado','cancelado')),
  formacion_retador text not null check (formacion_retador in ('4-3-3','4-4-2','3-5-2')),
  xi_retador jsonb not null,
  created_at timestamptz not null default now(),
  respondido_at timestamptz,
  constraint retos_no_self check (retador_id <> rival_id),
  constraint retos_xi_array check (jsonb_typeof(xi_retador) = 'array' and jsonb_array_length(xi_retador) = 11)
);

create unique index if not exists retos_pendiente_pareja
  on public.retos (least(retador_id, rival_id), greatest(retador_id, rival_id))
  where estado = 'pendiente';
create index if not exists retos_rival_idx on public.retos (rival_id, estado);
create index if not exists retos_retador_idx on public.retos (retador_id, estado);

alter table public.retos enable row level security;
revoke all on table public.retos from public;
revoke all on table public.retos from anon, authenticated;

-- 4. Partidos online (XIs congelados + semilla determinista)
create table if not exists public.partidos (
  id uuid primary key default gen_random_uuid(),
  reto_id uuid unique references public.retos(id) on delete set null,
  local_id uuid not null references public.profiles(id) on delete cascade,
  visitante_id uuid not null references public.profiles(id) on delete cascade,
  seed bigint not null,
  formacion_local text not null check (formacion_local in ('4-3-3','4-4-2','3-5-2')),
  formacion_visitante text not null check (formacion_visitante in ('4-3-3','4-4-2','3-5-2')),
  xi_local jsonb not null,
  xi_visitante jsonb not null,
  goles_local integer,
  goles_rival integer,
  estado text not null default 'en_juego' check (estado in ('en_juego','finalizado')),
  cuenta boolean not null default false,
  semana date not null,
  created_at timestamptz not null default now(),
  finalizado_at timestamptz,
  constraint partidos_no_self check (local_id <> visitante_id),
  constraint partidos_goles check (
    (goles_local is null or goles_local between 0 and 99) and
    (goles_rival is null or goles_rival between 0 and 99)
  ),
  constraint partidos_xi_local_array check (jsonb_typeof(xi_local) = 'array' and jsonb_array_length(xi_local) = 11),
  constraint partidos_xi_visitante_array check (jsonb_typeof(xi_visitante) = 'array' and jsonb_array_length(xi_visitante) = 11)
);

create index if not exists partidos_local_idx on public.partidos (local_id, created_at desc);
create index if not exists partidos_visitante_idx on public.partidos (visitante_id, created_at desc);
create index if not exists partidos_semana_idx on public.partidos (semana, local_id, visitante_id);

alter table public.partidos enable row level security;
revoke all on table public.partidos from public;
revoke all on table public.partidos from anon, authenticated;

-- 5. Actualizar funciones de la Fase 6 (last_seen_at)

create or replace function public.perfil_publico(p_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'id', p.id,
    'nombre', p.nombre,
    'equipo', p.equipo,
    'liga', p.liga,
    'packs_opened', p.packs_opened,
    'last_pack_at', p.last_pack_at,
    'last_seen_at', p.last_seen_at,
    'created_at', p.created_at,
    'updated_at', p.updated_at
  )
  from public.profiles p
  where p.id = p_id;
$$;

revoke all on function public.perfil_publico(uuid) from public;

create or replace function public.perfil_guardar(
  p_key text,
  p_nombre text default 'JUGADOR',
  p_equipo text default null,
  p_liga text default null,
  p_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id uuid;
  v_nombre text;
begin
  if p_key is null or char_length(p_key) < 32 then
    raise exception 'Clave de jugador inválida';
  end if;

  v_nombre := left(coalesce(nullif(btrim(coalesce(p_nombre, '')), ''), 'JUGADOR'), 24);

  if p_id is not null then
    select id into v_id from public.profiles where id = p_id and player_key = p_key;
  end if;
  if v_id is null then
    select id into v_id from public.profiles where player_key = p_key;
  end if;

  if v_id is null then
    insert into public.profiles(player_key, nombre, equipo, liga, last_seen_at)
    values (
      p_key,
      v_nombre,
      nullif(btrim(coalesce(p_equipo, '')), ''),
      nullif(btrim(coalesce(p_liga, '')), ''),
      now()
    )
    returning id into v_id;
  else
    update public.profiles
    set nombre = v_nombre,
        equipo = nullif(btrim(coalesce(p_equipo, '')), ''),
        liga = nullif(btrim(coalesce(p_liga, '')), ''),
        last_seen_at = now(),
        updated_at = now()
    where id = v_id;
  end if;

  return public.perfil_publico(v_id);
end;
$$;

revoke all on function public.perfil_guardar(text, text, text, text, uuid) from public;
grant execute on function public.perfil_guardar(text, text, text, text, uuid) to anon, authenticated;

-- 6. Latido (última actividad para el indicador en línea)
create or replace function public.latido(p_key text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id uuid;
begin
  update public.profiles
  set last_seen_at = now()
  where player_key = p_key
  returning id into v_id;

  if v_id is null then
    return null;
  end if;

  return public.perfil_publico(v_id);
end;
$$;

revoke all on function public.latido(text) from public;
grant execute on function public.latido(text) to anon, authenticated;

-- 7. Guardar el XI online
create or replace function public.equipo_guardar(
  p_key text,
  p_formacion text,
  p_xi jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile_id uuid;
  v_distintas integer;
begin
  select id into v_profile_id from public.profiles where player_key = p_key;
  if v_profile_id is null then
    raise exception 'Perfil no encontrado';
  end if;

  if p_formacion is null or p_formacion not in ('4-3-3','4-4-2','3-5-2') then
    raise exception 'Formación inválida';
  end if;

  if p_xi is null or jsonb_typeof(p_xi) <> 'array' or jsonb_array_length(p_xi) <> 11 then
    raise exception 'El XI debe tener 11 cartas';
  end if;

  if exists (
    select 1 from jsonb_array_elements(p_xi) e
    where jsonb_typeof(e) <> 'string' or length(e #>> '{}') = 0
  ) then
    raise exception 'XI inválido';
  end if;

  select count(distinct x) into v_distintas
  from jsonb_array_elements_text(p_xi) x;
  if v_distintas <> 11 then
    raise exception 'El XI no puede tener cartas repetidas';
  end if;

  insert into public.equipos(profile_id, formacion, xi, updated_at)
  values (v_profile_id, p_formacion, p_xi, now())
  on conflict (profile_id) do update
    set formacion = excluded.formacion,
        xi = excluded.xi,
        updated_at = now();

  return jsonb_build_object(
    'profile_id', v_profile_id,
    'formacion', p_formacion,
    'xi', p_xi
  );
end;
$$;

revoke all on function public.equipo_guardar(text, text, jsonb) from public;
grant execute on function public.equipo_guardar(text, text, jsonb) to anon, authenticated;

-- 8. Representación JSON de un partido
create or replace function public.partido_json(p_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'id', p.id,
    'reto_id', p.reto_id,
    'seed', p.seed,
    'estado', p.estado,
    'cuenta', p.cuenta,
    'semana', p.semana,
    'goles_local', p.goles_local,
    'goles_rival', p.goles_rival,
    'created_at', p.created_at,
    'finalizado_at', p.finalizado_at,
    'local', jsonb_build_object(
      'id', p.local_id,
      'nombre', pl.nombre,
      'equipo', pl.equipo,
      'liga', pl.liga,
      'formacion', p.formacion_local,
      'xi', p.xi_local
    ),
    'visitante', jsonb_build_object(
      'id', p.visitante_id,
      'nombre', pv.nombre,
      'equipo', pv.equipo,
      'liga', pv.liga,
      'formacion', p.formacion_visitante,
      'xi', p.xi_visitante
    )
  )
  from public.partidos p
  join public.profiles pl on pl.id = p.local_id
  join public.profiles pv on pv.id = p.visitante_id
  where p.id = p_id;
$$;

revoke all on function public.partido_json(uuid) from public;

-- 9. Panel de liga: perfil, lobby, retos pendientes y mis partidos
create or replace function public.liga_panel(p_key text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_me uuid;
  v_perfil jsonb;
  v_res jsonb;
begin
  select id into v_me from public.profiles where player_key = p_key;
  if v_me is null then
    raise exception 'Perfil no encontrado';
  end if;

  update public.profiles set last_seen_at = now() where id = v_me;
  v_perfil := public.perfil_publico(v_me);

  select jsonb_build_object(
    'perfil', v_perfil,
    'lobby', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id,
        'nombre', p.nombre,
        'equipo', p.equipo,
        'liga', p.liga,
        'en_linea', (p.last_seen_at is not null and p.last_seen_at > now() - interval '5 minutes'),
        'ultima_vez', p.last_seen_at,
        'tiene_xi', (e.profile_id is not null),
        'formacion', e.formacion
      ) order by
        (p.last_seen_at is not null and p.last_seen_at > now() - interval '5 minutes') desc,
        p.last_seen_at desc nulls last,
        p.created_at desc)
      from (
        select * from public.profiles
        where id <> v_me
        order by created_at desc
        limit 60
      ) p
      left join public.equipos e on e.profile_id = p.id
    ), '[]'::jsonb),
    'recibidos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id,
        'estado', r.estado,
        'created_at', r.created_at,
        'jugador', jsonb_build_object(
          'id', pr.id,
          'nombre', pr.nombre,
          'equipo', pr.equipo,
          'liga', pr.liga
        )
      ) order by r.created_at desc)
      from public.retos r
      join public.profiles pr on pr.id = r.retador_id
      where r.rival_id = v_me and r.estado = 'pendiente'
    ), '[]'::jsonb),
    'enviados', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id,
        'estado', r.estado,
        'created_at', r.created_at,
        'jugador', jsonb_build_object(
          'id', pv.id,
          'nombre', pv.nombre,
          'equipo', pv.equipo,
          'liga', pv.liga
        )
      ) order by r.created_at desc)
      from public.retos r
      join public.profiles pv on pv.id = r.rival_id
      where r.retador_id = v_me and r.estado = 'pendiente'
    ), '[]'::jsonb),
    'partidos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id,
        'estado', p.estado,
        'cuenta', p.cuenta,
        'semana', p.semana,
        'goles_local', p.goles_local,
        'goles_rival', p.goles_rival,
        'created_at', p.created_at,
        'finalizado_at', p.finalizado_at,
        'soy_local', (p.local_id = v_me),
        'local', jsonb_build_object(
          'id', pl.id,
          'nombre', pl.nombre,
          'equipo', pl.equipo,
          'liga', pl.liga
        ),
        'visitante', jsonb_build_object(
          'id', pv2.id,
          'nombre', pv2.nombre,
          'equipo', pv2.equipo,
          'liga', pv2.liga
        )
      ) order by p.created_at desc)
      from (
        select * from public.partidos
        where local_id = v_me or visitante_id = v_me
        order by created_at desc
        limit 30
      ) p
      join public.profiles pl on pl.id = p.local_id
      join public.profiles pv2 on pv2.id = p.visitante_id
    ), '[]'::jsonb)
  ) into v_res;

  return v_res;
end;
$$;

revoke all on function public.liga_panel(text) from public;
grant execute on function public.liga_panel(text) to anon, authenticated;

-- 10. Crear un reto (el XI del retador queda congelado)
create or replace function public.reto_crear(
  p_key text,
  p_rival_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_me uuid;
  v_rival uuid;
  v_equipo_retador record;
  v_equipo_rival record;
  v_reto public.retos;
begin
  select id into v_me from public.profiles where player_key = p_key;
  if v_me is null then
    raise exception 'Perfil no encontrado';
  end if;
  if p_rival_id is null or p_rival_id = v_me then
    raise exception 'No puedes retarte a ti mismo';
  end if;

  select id into v_rival from public.profiles where id = p_rival_id;
  if v_rival is null then
    raise exception 'Jugador no encontrado';
  end if;

  select * into v_equipo_retador from public.equipos where profile_id = v_me;
  if not found then
    raise exception 'Completa tu XI antes de retar';
  end if;

  select * into v_equipo_rival from public.equipos where profile_id = v_rival;
  if not found then
    raise exception 'Ese jugador aún no tiene XI guardado';
  end if;

  if exists (
    select 1 from public.retos r
    where r.estado = 'pendiente'
      and ((r.retador_id = v_me and r.rival_id = v_rival)
        or (r.retador_id = v_rival and r.rival_id = v_me))
  ) then
    raise exception 'Ya hay un reto pendiente con ese jugador';
  end if;

  insert into public.retos(retador_id, rival_id, formacion_retador, xi_retador)
  values (v_me, v_rival, v_equipo_retador.formacion, v_equipo_retador.xi)
  returning * into v_reto;

  return to_jsonb(v_reto);
exception
  when unique_violation then
    raise exception 'Ya hay un reto pendiente con ese jugador';
end;
$$;

revoke all on function public.reto_crear(text, uuid) from public;
grant execute on function public.reto_crear(text, uuid) to anon, authenticated;

-- 11. Rechazar un reto (solo el jugador retado)
create or replace function public.reto_rechazar(
  p_key text,
  p_reto_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_me uuid;
  v_reto public.retos;
begin
  select id into v_me from public.profiles where player_key = p_key;
  select * into v_reto from public.retos where id = p_reto_id for update;
  if not found then
    raise exception 'Reto no encontrado';
  end if;
  if v_me is null or v_reto.rival_id <> v_me then
    raise exception 'No puedes responder este reto';
  end if;
  if v_reto.estado <> 'pendiente' then
    raise exception 'El reto ya no está pendiente';
  end if;

  update public.retos
  set estado = 'rechazado', respondido_at = now()
  where id = p_reto_id
  returning * into v_reto;

  return to_jsonb(v_reto);
end;
$$;

revoke all on function public.reto_rechazar(text, uuid) from public;
grant execute on function public.reto_rechazar(text, uuid) to anon, authenticated;

-- 12. Cancelar un reto enviado (solo el retador)
create or replace function public.reto_cancelar(
  p_key text,
  p_reto_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_me uuid;
  v_reto public.retos;
begin
  select id into v_me from public.profiles where player_key = p_key;
  select * into v_reto from public.retos where id = p_reto_id for update;
  if not found then
    raise exception 'Reto no encontrado';
  end if;
  if v_me is null or v_reto.retador_id <> v_me then
    raise exception 'No puedes cancelar este reto';
  end if;
  if v_reto.estado <> 'pendiente' then
    raise exception 'El reto ya no está pendiente';
  end if;

  update public.retos
  set estado = 'cancelado', respondido_at = now()
  where id = p_reto_id
  returning * into v_reto;

  return to_jsonb(v_reto);
end;
$$;

revoke all on function public.reto_cancelar(text, uuid) from public;
grant execute on function public.reto_cancelar(text, uuid) to anon, authenticated;

-- 13. Aceptar un reto: congela ambos XI, genera semilla y crea el partido
create or replace function public.reto_aceptar(
  p_key text,
  p_reto_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_me uuid;
  v_reto public.retos;
  v_equipo record;
  v_semana date;
  v_cuenta boolean;
  v_count integer;
  v_seed bigint;
  v_partido uuid;
begin
  select id into v_me from public.profiles where player_key = p_key;
  select * into v_reto from public.retos where id = p_reto_id for update;
  if not found then
    raise exception 'Reto no encontrado';
  end if;
  if v_me is null or v_reto.rival_id <> v_me then
    raise exception 'Solo el jugador retado puede aceptar';
  end if;
  if v_reto.estado <> 'pendiente' then
    raise exception 'El reto ya no está pendiente';
  end if;

  select * into v_equipo from public.equipos where profile_id = v_me;
  if not found then
    raise exception 'Completa tu XI antes de aceptar';
  end if;

  -- Semana lunes a domingo en hora de Colombia (UTC-5)
  v_semana := date_trunc('week', (now() at time zone 'America/Bogota'))::date;

  -- Máximo 3 partidos contados por pareja y semana (en juego o finalizados)
  select count(*) into v_count
  from public.partidos p
  where p.semana = v_semana
    and p.cuenta = true
    and p.estado in ('en_juego','finalizado')
    and (
      (p.local_id = v_reto.retador_id and p.visitante_id = v_reto.rival_id)
      or (p.local_id = v_reto.rival_id and p.visitante_id = v_reto.retador_id)
    );
  v_cuenta := (v_count < 3);

  v_seed := floor(random() * 4294967295)::bigint;

  insert into public.partidos(
    reto_id, local_id, visitante_id, seed,
    formacion_local, formacion_visitante,
    xi_local, xi_visitante,
    cuenta, semana
  )
  values (
    v_reto.id, v_reto.retador_id, v_reto.rival_id, v_seed,
    v_reto.formacion_retador, v_equipo.formacion,
    v_reto.xi_retador, v_equipo.xi,
    v_cuenta, v_semana
  )
  returning id into v_partido;

  update public.retos
  set estado = 'aceptado', respondido_at = now()
  where id = v_reto.id;

  return public.partido_json(v_partido);
end;
$$;

revoke all on function public.reto_aceptar(text, uuid) from public;
grant execute on function public.reto_aceptar(text, uuid) to anon, authenticated;

-- 14. Obtener un partido (en juego solo para participantes; finalizado público)
create or replace function public.partido_obtener(
  p_key text,
  p_partido_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_me uuid;
  v_partido public.partidos;
  v_out jsonb;
begin
  select id into v_me from public.profiles where player_key = p_key;
  select * into v_partido from public.partidos where id = p_partido_id;
  if not found then
    return null;
  end if;

  if v_partido.estado <> 'finalizado'
     and (v_me is null or (v_me <> v_partido.local_id and v_me <> v_partido.visitante_id)) then
    return null;
  end if;

  v_out := public.partido_json(v_partido.id);
  v_out := v_out || jsonb_build_object(
    'participante', (v_me is not null and (v_me = v_partido.local_id or v_me = v_partido.visitante_id)),
    'soy_local', (v_me is not null and v_me = v_partido.local_id),
    'soy_visitante', (v_me is not null and v_me = v_partido.visitante_id)
  );
  return v_out;
end;
$$;

revoke all on function public.partido_obtener(text, uuid) from public;
grant execute on function public.partido_obtener(text, uuid) to anon, authenticated;

-- 15. Finalizar un partido (solo participantes; idempotente)
create or replace function public.partido_finalizar(
  p_key text,
  p_partido_id uuid,
  p_goles_local integer,
  p_goles_rival integer
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_me uuid;
  v_partido public.partidos;
begin
  select id into v_me from public.profiles where player_key = p_key;
  if v_me is null then
    raise exception 'Perfil no encontrado';
  end if;

  select * into v_partido from public.partidos where id = p_partido_id for update;
  if not found then
    raise exception 'Partido no encontrado';
  end if;
  if v_partido.local_id <> v_me and v_partido.visitante_id <> v_me then
    raise exception 'No participas en este partido';
  end if;
  if p_goles_local is null or p_goles_rival is null
     or p_goles_local not between 0 and 99
     or p_goles_rival not between 0 and 99 then
    raise exception 'Marcador inválido';
  end if;

  if v_partido.estado = 'finalizado' then
    return public.partido_json(v_partido.id);
  end if;

  update public.partidos
  set goles_local = p_goles_local,
      goles_rival = p_goles_rival,
      estado = 'finalizado',
      finalizado_at = now()
  where id = v_partido.id;

  return public.partido_json(v_partido.id);
end;
$$;

revoke all on function public.partido_finalizar(text, uuid, integer, integer) from public;
grant execute on function public.partido_finalizar(text, uuid, integer, integer) to anon, authenticated;
