-- ============================================================
-- HYPERION · FASE 8 · CLASIFICACIÓN REAL
-- Ejecutar completo en: SQL Editor → New query → Run
-- Requiere Fase 6 (schema.sql) y Fase 7 (fase7.sql).
-- Solo lee partidos finalizados y contados (cuenta = true).
-- ============================================================

create or replace function public.liga_clasificacion()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'jugadores', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id,
        'nombre', p.nombre,
        'equipo', p.equipo,
        'liga', p.liga
      ) order by p.nombre)
      from public.profiles p
      where exists (
        select 1
        from public.partidos m
        where m.estado = 'finalizado'
          and m.cuenta = true
          and m.goles_local is not null
          and m.goles_rival is not null
          and (m.local_id = p.id or m.visitante_id = p.id)
      )
    ), '[]'::jsonb),
    'partidos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'local_id', m.local_id,
        'visitante_id', m.visitante_id,
        'goles_local', m.goles_local,
        'goles_rival', m.goles_rival,
        'finalizado_at', m.finalizado_at
      ) order by m.finalizado_at asc nulls last, m.created_at asc)
      from public.partidos m
      where m.estado = 'finalizado'
        and m.cuenta = true
        and m.goles_local is not null
        and m.goles_rival is not null
    ), '[]'::jsonb)
  );
$$;

revoke all on function public.liga_clasificacion() from public;
grant execute on function public.liga_clasificacion() to anon, authenticated;
