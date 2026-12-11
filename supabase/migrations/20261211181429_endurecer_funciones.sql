-- ═══════════════════════════════════════════════════════════════════════════════
-- 0003 · ENDURECER FUNCIONES (hallazgos del linter de seguridad de Supabase, 11-dic).
--  - Ninguna función SECURITY DEFINER es ejecutable por `anon`.
--  - Las funciones de trigger no se exponen por /rest/v1/rpc a nadie.
--  - has_current_consents solo responde sobre uno mismo (o, para un médico, su paciente).
--  - Las funciones nuevas nacen SIN execute para public/anon.
-- ═══════════════════════════════════════════════════════════════════════════════

alter default privileges in schema public revoke execute on functions from public, anon;

revoke execute on function public.current_app_role() from public, anon;
revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.is_staff_or_admin() from public, anon;
revoke execute on function public.is_active_physician() from public, anon;
revoke execute on function public.is_physician_of(uuid) from public, anon;
revoke execute on function public.has_current_consents(uuid) from public, anon;
revoke execute on function public.taken_slots() from public, anon;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.protect_profile_role() from public, anon, authenticated;
revoke execute on function public.protect_appointment_fields() from public, anon, authenticated;

create or replace function public.has_current_consents(p_patient uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select (auth.uid() is null or p_patient = auth.uid() or public.is_physician_of(p_patient))
    and not exists (
      select 1 from public.consent_documents d
      where d.active and not exists (
        select 1 from public.consents c
        where c.patient_id = p_patient and c.kind = d.kind and c.version = d.version and c.sha256 = d.sha256
      )
    )
$$;
revoke execute on function public.has_current_consents(uuid) from public, anon;
grant execute on function public.has_current_consents(uuid) to authenticated;

-- Todas nuestras políticas aplican SOLO a usuarios autenticados: un anónimo no tiene
-- ninguna política (ve cero filas) y nunca evalúa funciones de ayuda.
do $$
declare r record;
begin
  for r in
    select schemaname, tablename, policyname from pg_policies
    where roles = '{public}'
      and (schemaname = 'public' or (schemaname = 'storage' and policyname like 'documentos_%'))
  loop
    execute format('alter policy %I on %I.%I to authenticated', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;
