-- ═══════════════════════════════════════════════════════════════════════════════
-- PRUEBA DE RLS — The Age Society.
-- Corre dentro de una transacción que se REVIERTE: no deja datos. Usuarios sintéticos.
-- Local/CI: scripts/db_test.sh. Staging: se pega en el SQL editor / MCP execute_sql.
-- Si algo falla, la última sentencia lanza 'RLS_FAIL' con la lista; si no, devuelve
-- el número de verificaciones en verde.
-- ═══════════════════════════════════════════════════════════════════════════════
begin;

create temp table rls_results (n serial, check_name text, ok boolean, detail text) on commit drop;
grant insert, select on rls_results to authenticated, anon;
grant usage on sequence rls_results_n_seq to authenticated, anon;

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', coalesce(uid::text, ''), true);
  execute 'set local role authenticated';
end $$;

create function pg_temp.as_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  perform set_config('request.jwt.claim.sub', '', true);
  execute 'set local role anon';
end $$;

create function pg_temp.as_root() returns void language plpgsql as $$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);
end $$;

create function pg_temp.ok(name text, cond boolean, detail text default null) returns void language plpgsql as $$
begin
  insert into rls_results (check_name, ok, detail) values (name, coalesce(cond, false), detail);
end $$;

-- ── Fixtures sintéticos ──────────────────────────────────────────────────────────
-- p1, p2: pacientes · d1, d2: médicos · s1: staff · a1: admin
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000a1', 'rls.paciente1@example.test', '{"full_name":"Paciente Uno"}'),
  ('00000000-0000-4000-8000-0000000000a2', 'rls.paciente2@example.test', '{"full_name":"Paciente Dos"}'),
  ('00000000-0000-4000-8000-0000000000d1', 'rls.medico1@example.test',   '{"full_name":"Médica Uno"}'),
  ('00000000-0000-4000-8000-0000000000d2', 'rls.medico2@example.test',   '{"full_name":"Médico Dos"}'),
  ('00000000-0000-4000-8000-0000000000c1', 'rls.staff1@example.test',    '{"full_name":"Staff Uno"}'),
  ('00000000-0000-4000-8000-0000000000e1', 'rls.admin1@example.test',    '{"full_name":"Admin Uno"}');

update public.profiles set role = 'physician' where id in ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000d2');
update public.profiles set role = 'staff' where id = '00000000-0000-4000-8000-0000000000c1';
update public.profiles set role = 'admin' where id = '00000000-0000-4000-8000-0000000000e1';
insert into public.physicians (id, rethus, signature_name) values
  ('00000000-0000-4000-8000-0000000000d1', 'RETHUS-SINT-001', 'Dra. Sintética Uno'),
  ('00000000-0000-4000-8000-0000000000d2', 'RETHUS-SINT-002', 'Dr. Sintético Dos');
-- d1 atiende a p1; d2 atiende a p2.
insert into public.care_team (patient_id, physician_id) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000d1'),
  ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-0000000000d2');

-- ── 0001 · Base ──────────────────────────────────────────────────────────────────
do $$
declare
  p1 uuid := '00000000-0000-4000-8000-0000000000a1';
  p2 uuid := '00000000-0000-4000-8000-0000000000a2';
  d1 uuid := '00000000-0000-4000-8000-0000000000d1';
  a1 uuid := '00000000-0000-4000-8000-0000000000e1';
  n int; failed boolean;
begin
  perform pg_temp.ok('trigger: el registro crea perfil patient', (select role from public.profiles where id = p1) = 'patient');

  perform pg_temp.as_user(p1);
  select count(*) into n from public.profiles where role = 'patient';
  perform pg_temp.ok('paciente ve solo su propio perfil de paciente', n = 1, n::text);
  select count(*) into n from public.profiles where id = p2;
  perform pg_temp.ok('paciente NO ve el perfil de otro paciente', n = 0, n::text);
  failed := false;
  begin
    update public.profiles set role = 'admin' where id = p1;
  exception when others then failed := true;
  end;
  perform pg_temp.ok('paciente NO puede cambiarse el rol', failed);
  select count(*) into n from public.access_logs;
  perform pg_temp.ok('paciente NO lee access_logs', n = 0, n::text);
  failed := false;
  begin
    insert into public.access_logs (actor_id, patient_id, resource) values (p1, p2, 'falso');
  exception when others then failed := true;
  end;
  perform pg_temp.ok('nadie inserta access_logs a mano', failed);
  failed := false;
  begin
    insert into public.care_team (patient_id, physician_id) values (p1, '00000000-0000-4000-8000-0000000000d2');
  exception when others then failed := true;
  end;
  perform pg_temp.ok('paciente NO se asigna médicos', failed);
  perform pg_temp.as_root();

  perform pg_temp.as_user(d1);
  select count(*) into n from public.profiles where id = p1;
  perform pg_temp.ok('médico ve a SU paciente', n = 1, n::text);
  select count(*) into n from public.profiles where id = p2;
  perform pg_temp.ok('médico NO ve a paciente ajeno', n = 0, n::text);
  perform public.log_access(p1, 'ficha');
  perform pg_temp.as_root();
  select count(*) into n from public.access_logs where actor_id = d1 and patient_id = p1 and resource = 'ficha';
  perform pg_temp.ok('log_access registra al actor real', n = 1, n::text);

  perform pg_temp.as_user(a1);
  select count(*) into n from public.access_logs;
  perform pg_temp.ok('admin lee access_logs', n >= 1, n::text);
  perform pg_temp.as_root();

  perform pg_temp.as_anon();
  select count(*) into n from public.profiles;
  perform pg_temp.ok('anónimo no ve perfiles', n = 0, n::text);
  perform pg_temp.as_root();
end $$;

-- @@SECCIONES@@ (cada etapa añade su bloque arriba de esta línea)

-- ── Resultado ────────────────────────────────────────────────────────────────────
select n, case when ok then 'OK ' else 'FALLA' end as estado, check_name, detail from rls_results order by n;
do $$
declare fails text;
begin
  select string_agg(check_name || coalesce(' [' || detail || ']', ''), '; ') into fails from rls_results where not ok;
  if fails is not null then
    raise exception 'RLS_FAIL: %', fails;
  end if;
  raise notice 'RLS_OK: % verificaciones en verde', (select count(*) from rls_results);
end $$;

rollback;
