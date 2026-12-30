-- ============================================================
-- HYPERION · FASE 6 · SUPABASE
-- Ejecutar completo en: SQL Editor → New query → Run
-- Solo registra perfiles públicos y contadores de sobres.
-- Sin límites, cupos, cooldowns ni concesiones de sobres.
-- ============================================================

-- 1. Tabla de perfiles
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  player_key text not null unique,
  nombre text not null default 'JUGADOR',
  equipo text,
  liga text,
  packs_opened integer not null default 0,
  last_pack_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_nombre_largo check (char_length(nombre) between 1 and 24),
  constraint profiles_packs_no_negativo check (packs_opened >= 0)
);

-- 2. Seguridad: RLS activo y lectura pública solo de columnas públicas.
--    player_key nunca se expone y nadie puede escribir directo en la tabla.
alter table public.profiles enable row level security;

revoke all on table public.profiles from public;
revoke all on table public.profiles from anon, authenticated;
grant select (id, nombre, equipo, liga, packs_opened, last_pack_at, created_at, updated_at)
  on public.profiles to anon, authenticated;

drop policy if exists "perfiles_lectura_publica" on public.profiles;
create policy "perfiles_lectura_publica"
  on public.profiles for select
  to anon, authenticated
  using (true);

-- 3. Perfil público en JSON (sin player_key)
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
    'created_at', p.created_at,
    'updated_at', p.updated_at
  )
  from public.profiles p
  where p.id = p_id;
$$;

revoke all on function public.perfil_publico(uuid) from public;

-- 4. Crear o actualizar mi perfil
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
    insert into public.profiles(player_key, nombre, equipo, liga)
    values (
      p_key,
      v_nombre,
      nullif(btrim(coalesce(p_equipo, '')), ''),
      nullif(btrim(coalesce(p_liga, '')), '')
    )
    returning id into v_id;
  else
    update public.profiles
    set nombre = v_nombre,
        equipo = nullif(btrim(coalesce(p_equipo, '')), ''),
        liga = nullif(btrim(coalesce(p_liga, '')), ''),
        updated_at = now()
    where id = v_id;
  end if;

  return public.perfil_publico(v_id);
end;
$$;

revoke all on function public.perfil_guardar(text, text, text, text, uuid) from public;
grant execute on function public.perfil_guardar(text, text, text, text, uuid) to anon, authenticated;

-- 5. Registrar sobre(s) abiertos: solo suma packs_opened y actualiza last_pack_at
create or replace function public.registrar_sobre(
  p_key text,
  p_id uuid default null,
  p_delta integer default 1
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id uuid;
  v_delta integer;
begin
  if p_key is null or char_length(p_key) < 32 then
    raise exception 'Clave de jugador inválida';
  end if;

  v_delta := greatest(1, coalesce(p_delta, 1));

  if p_id is not null then
    select id into v_id from public.profiles where id = p_id and player_key = p_key;
  end if;
  if v_id is null then
    select id into v_id from public.profiles where player_key = p_key;
  end if;
  if v_id is null then
    return null;
  end if;

  update public.profiles
  set packs_opened = packs_opened + v_delta,
      last_pack_at = now(),
      updated_at = now()
  where id = v_id;

  return public.perfil_publico(v_id);
end;
$$;

revoke all on function public.registrar_sobre(text, uuid, integer) from public;
grant execute on function public.registrar_sobre(text, uuid, integer) to anon, authenticated;

-- 6. Permisos de esquema para PostgREST
grant usage on schema public to anon, authenticated;
