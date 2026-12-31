-- ============================================================
-- HYPERION · FASE 9 · FICHA PÚBLICA DE JUGADOR
-- Ejecutar completo en: SQL Editor → New query → Run
-- Requiere Fases 6, 7 y 8.
-- ============================================================

-- Perfil público + su XI actual (formación y 11 cartas)
create or replace function public.liga_jugador(p_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'perfil', public.perfil_publico(p.id),
    'equipo', case
      when e.profile_id is null then null
      else jsonb_build_object(
        'formacion', e.formacion,
        'xi', e.xi,
        'updated_at', e.updated_at
      )
    end
  )
  from public.profiles p
  left join public.equipos e on e.profile_id = p.id
  where p.id = p_id;
$$;

revoke all on function public.liga_jugador(uuid) from public;
grant execute on function public.liga_jugador(uuid) to anon, authenticated;

-- Limpieza del perfil residual sin nombre, equipo, XI ni partidos/retos
delete from public.profiles p
where p.nombre = 'JUGADOR'
  and p.equipo is null
  and not exists (select 1 from public.equipos e where e.profile_id = p.id)
  and not exists (select 1 from public.partidos m where m.local_id = p.id or m.visitante_id = p.id)
  and not exists (select 1 from public.retos r where r.retador_id = p.id or r.rival_id = p.id);
