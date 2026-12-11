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

-- ── 0002 · Agenda, pagos, documentos, avisos ─────────────────────────────────────
-- Se quita la asignación previa de p1: reservar debe agregarlo al equipo de d1.
delete from public.care_team where patient_id = '00000000-0000-4000-8000-0000000000a1';
do $$
declare
  p1 uuid := '00000000-0000-4000-8000-0000000000a1';
  p2 uuid := '00000000-0000-4000-8000-0000000000a2';
  d1 uuid := '00000000-0000-4000-8000-0000000000d1';
  d2 uuid := '00000000-0000-4000-8000-0000000000d2';
  s1 uuid := '00000000-0000-4000-8000-0000000000c1';
  slot uuid; appt uuid; n int; failed boolean; ref text; amt int;
begin
  perform pg_temp.as_user(d1);
  insert into public.physician_slots (physician_id, starts_at, ends_at, modality)
  values (d1, now() + interval '2 days', now() + interval '2 days 40 minutes', 'telemedicina') returning id into slot;
  perform pg_temp.as_root();
  perform pg_temp.ok('médico publica su disponibilidad', slot is not null);

  perform pg_temp.as_user(p1);
  failed := false;
  begin perform public.book_slot(slot, 'inicial'); exception when others then failed := true; end;
  perform pg_temp.ok('sin consentimientos NO se reserva', failed);
  failed := false;
  begin
    insert into public.intakes (patient_id, flow_version, answers) values (p1, 'v', '{}');
  exception when others then failed := true; end;
  perform pg_temp.ok('sin consentimientos NO se guarda preconsulta (dato clínico)', failed);
  insert into public.consents (patient_id, kind, version, sha256)
    select p1, kind, version, sha256 from public.consent_documents where active;
  failed := false;
  begin perform public.book_slot(slot, 'inicial'); exception when others then failed := true; end;
  perform pg_temp.ok('consulta inicial sin preconsulta NO se reserva', failed);
  insert into public.intakes (patient_id, flow_version, answers) values (p1, 'v', '{"tas_motivo":{"metas":"x"}}');
  appt := public.book_slot(slot, 'inicial');
  perform pg_temp.ok('con consentimientos + preconsulta se reserva', appt is not null);
  select price_cents into n from public.appointments where id = appt;
  perform pg_temp.ok('el precio sale de la base, no del cliente', n = (select price_cents from public.service_prices where kind = 'inicial'));
  update public.appointments set status = 'confirmada' where id = appt;
  get diagnostics n = row_count;
  perform pg_temp.ok('paciente NO confirma su cita a mano', n = 0, n::text);
  select reference, amount_cents into ref, amt from public.start_payment(appt);
  perform pg_temp.ok('start_payment usa el monto de la cita', amt = (select price_cents from public.service_prices where kind = 'inicial') and ref like 'TAS-%');
  update public.payments set status = 'approved' where reference = ref;
  get diagnostics n = row_count;
  perform pg_temp.ok('paciente NO aprueba su pago', n = 0, n::text);
  insert into storage.objects (bucket_id, name, owner) values ('documentos', p1::text || '/lab1.pdf', p1);
  insert into public.documents (patient_id, storage_path, filename) values (p1, p1::text || '/lab1.pdf', 'lab1.pdf');
  failed := false;
  begin insert into storage.objects (bucket_id, name, owner) values ('documentos', p2::text || '/x.pdf', p1);
  exception when others then failed := true; end;
  perform pg_temp.ok('paciente NO sube archivos a la carpeta de otro', failed);
  failed := false;
  begin insert into public.notifications_outbox (patient_id, channel, body, link_path) values (p1, 'email', 'Tienes una actualización en The Age Society.', '/m');
  exception when others then failed := true; end;
  perform pg_temp.ok('paciente NO escribe en la cola de avisos', failed);
  failed := false;
  begin perform public.enqueue_update_notice(p1, '/m'); exception when others then failed := true; end;
  perform pg_temp.ok('enqueue_update_notice no es invocable por usuarios', failed);
  perform pg_temp.as_root();

  failed := false;
  begin insert into public.notifications_outbox (patient_id, channel, body, link_path) values (p1, 'email', 'Tu HbA1c salió alta', '/m');
  exception when others then failed := true; end;
  perform pg_temp.ok('la base rechaza avisos con PHI (incluso con service role)', failed);
  failed := false;
  begin insert into public.notifications_outbox (patient_id, channel, body, link_path) values (p1, 'email', 'Tienes una actualización en The Age Society.', '/m/resultados/123');
  exception when others then failed := true; end;
  perform pg_temp.ok('la base rechaza enlaces con ids', failed);

  perform pg_temp.as_user(p2);
  select count(*) into n from public.appointments where patient_id = p1;
  perform pg_temp.ok('otro paciente NO ve la cita', n = 0, n::text);
  select count(*) into n from public.payments where patient_id = p1;
  perform pg_temp.ok('otro paciente NO ve el pago', n = 0, n::text);
  select count(*) into n from public.intakes where patient_id = p1;
  perform pg_temp.ok('otro paciente NO ve la preconsulta', n = 0, n::text);
  select count(*) into n from public.consents where patient_id = p1;
  perform pg_temp.ok('otro paciente NO ve los consentimientos', n = 0, n::text);
  select count(*) into n from storage.objects where bucket_id = 'documentos' and name like p1::text || '/%';
  perform pg_temp.ok('otro paciente NO ve los PDF', n = 0, n::text);
  failed := false;
  begin perform public.start_payment(appt); exception when others then failed := true; end;
  perform pg_temp.ok('otro paciente NO paga una cita ajena', failed);
  perform pg_temp.as_root();

  perform pg_temp.as_user(d1);
  select count(*) into n from public.intakes where patient_id = p1;
  perform pg_temp.ok('al reservar, el médico queda en el equipo y ve la preconsulta', n = 1, n::text);
  select count(*) into n from storage.objects where bucket_id = 'documentos' and name like p1::text || '/%';
  perform pg_temp.ok('médico tratante ve los PDF del paciente', n = 1, n::text);
  perform pg_temp.as_root();

  perform pg_temp.as_user(d2);
  select count(*) into n from public.intakes where patient_id = p1;
  perform pg_temp.ok('médico ajeno NO ve la preconsulta', n = 0, n::text);
  select count(*) into n from public.appointments where id = appt;
  perform pg_temp.ok('médico ajeno NO ve la cita', n = 0, n::text);
  select count(*) into n from storage.objects where bucket_id = 'documentos' and name like p1::text || '/%';
  perform pg_temp.ok('médico ajeno NO ve los PDF', n = 0, n::text);
  perform pg_temp.as_root();

  perform pg_temp.as_user(s1);
  select count(*) into n from public.appointments where id = appt;
  perform pg_temp.ok('staff ve la agenda', n = 1, n::text);
  select count(*) into n from public.intakes where patient_id = p1;
  perform pg_temp.ok('staff NO lee la preconsulta (dato clínico)', n = 0, n::text);
  perform pg_temp.as_root();
end $$;

-- ── 0003 · Funciones endurecidas ─────────────────────────────────────────────────
do $$
declare
  p1 uuid := '00000000-0000-4000-8000-0000000000a1';
  p2 uuid := '00000000-0000-4000-8000-0000000000a2';
  ok boolean; failed boolean;
begin
  perform pg_temp.as_user(p2);
  ok := public.has_current_consents(p1);
  perform pg_temp.ok('un paciente no averigua los consentimientos de otro', ok = false);
  perform pg_temp.as_root();
  perform pg_temp.as_anon();
  failed := false;
  begin perform public.is_admin(); exception when others then failed := true; end;
  perform pg_temp.ok('anónimo no ejecuta funciones SECURITY DEFINER', failed);
  failed := false;
  begin perform public.book_slot(gen_random_uuid(), 'inicial'); exception when others then failed := true; end;
  perform pg_temp.ok('anónimo no reserva', failed);
  perform pg_temp.as_root();
end $$;

-- ── 0004 · Clínica: firma por acto ───────────────────────────────────────────────
do $$
declare
  p1 uuid := '00000000-0000-4000-8000-0000000000a1';
  d1 uuid := '00000000-0000-4000-8000-0000000000d1';
  d2 uuid := '00000000-0000-4000-8000-0000000000d2';
  s1 uuid := '00000000-0000-4000-8000-0000000000c1';
  enc uuid; ord uuid; rd uuid; res uuid; rx uuid; n int; failed boolean; r record; avisos int;
begin
  perform pg_temp.as_user(d1);
  insert into public.encounters (patient_id, physician_id, protocol_id, protocol_version, modality, content, signed_by, signed_at)
  values (p1, d1, 'TAS-P01', '0.1', 'telemedicina', '{"motivo":"x"}', d2, now() - interval '1 year') returning id into enc;
  select signed_by, signed_at into r from public.encounters where id = enc;
  perform pg_temp.ok('borrador: la base anula signed_by/at que mande el cliente', r.signed_by is null and r.signed_at is null);
  update public.encounters set content = '{"motivo":"y"}' where id = enc;
  get diagnostics n = row_count;
  perform pg_temp.ok('el borrador se edita', n = 1);
  update public.encounters set status = 'firmado' where id = enc;
  select signed_by, signed_rethus, signed_at into r from public.encounters where id = enc;
  perform pg_temp.ok('al firmar, la base pone signed_by = médico, ReTHUS y fecha', r.signed_by = d1 and r.signed_rethus = 'RETHUS-SINT-001' and r.signed_at is not null);
  failed := false;
  begin update public.encounters set content = '{"motivo":"cambio"}' where id = enc; exception when others then failed := true; end;
  perform pg_temp.ok('nota firmada: no se edita', failed);
  failed := false;
  begin delete from public.encounters where id = enc; get diagnostics n = row_count; if n = 0 then failed := true; end if; exception when others then failed := true; end;
  perform pg_temp.ok('nota firmada: no se borra', failed);
  insert into public.encounter_addenda (encounter_id, patient_id, physician_id, text) values (enc, p1, d1, 'Corrección: peso 82 kg');
  select signed_by into r from public.encounter_addenda where encounter_id = enc;
  perform pg_temp.ok('adenda firmada sobre nota firmada', r.signed_by = d1);

  insert into public.lab_orders (patient_id, physician_id, encounter_id, panels, analytes, protocol_version) values (p1, d1, enc, '{A}', '{apob,hba1c}', '0.1') returning id into ord;
  failed := false;
  begin insert into public.lab_orders (patient_id, physician_id, panels, analytes, protocol_version) values (p1, d1, '{C}', '{tsh}', '0.1'); exception when others then failed := true; end;
  perform pg_temp.ok('no se ordena el Panel C (sin definir)', failed);

  insert into public.lab_readings (patient_id, physician_id, taken_on) values (p1, d1, current_date) returning id into rd;
  insert into public.lab_results (patient_id, order_id, reading_id, analyte, value, unit, taken_on, lab_name) values (p1, ord, rd, 'hba1c', 5.4, '%', current_date, 'Lab Sintético') returning id into res;
  failed := false;
  begin update public.lab_readings set status = 'firmado', reading = 'corta' where id = rd; exception when others then failed := true; end;
  perform pg_temp.ok('no se firma una lectura sin texto suficiente', failed);

  insert into public.prescriptions (patient_id, physician_id, text, is_glp1, glp1_checklist) values (p1, d1, 'Texto de la fórmula escrito por el médico', true, '{"indicacion":[]}') returning id into rx;
  failed := false;
  begin update public.prescriptions set status = 'firmado' where id = rx; exception when others then failed := true; end;
  perform pg_temp.ok('fórmula GLP-1 con checklist incompleto NO se firma', failed);
  update public.prescriptions set glp1_checklist = '{"indicacion":["imc30"],"contraindicaciones":{"cmt_men2":"descartada","embarazo":"descartada","pancreatitis":"descartada","hipersensibilidad":"sin_evaluar"},"precauciones":{},"lineaBase":{"peso":true,"cintura":true,"composicion":true,"fuerza":true,"panel_b":true},"motivoSinLineaBase":""}' where id = rx;
  failed := false;
  begin update public.prescriptions set status = 'firmado' where id = rx; exception when others then failed := true; end;
  perform pg_temp.ok('una contraindicación sin evaluar bloquea la firma GLP-1', failed);
  perform pg_temp.as_root();

  perform pg_temp.as_user(p1);
  select count(*) into n from public.encounters where patient_id = p1;
  perform pg_temp.ok('paciente NO lee notas clínicas', n = 0, n::text);
  select count(*) into n from public.lab_orders where id = ord;
  perform pg_temp.ok('paciente NO ve la orden en borrador', n = 0, n::text);
  select count(*) into n from public.lab_results where id = res;
  perform pg_temp.ok('paciente NO ve resultados sin lectura firmada', n = 0, n::text);
  select count(*) into n from public.prescriptions where id = rx;
  perform pg_temp.ok('paciente NO ve la fórmula en borrador', n = 0, n::text);
  failed := false;
  begin insert into public.encounters (patient_id, physician_id, protocol_id, protocol_version, modality, status) values (p1, d1, 'TAS-P01', '0.1', 'telemedicina', 'firmado'); exception when others then failed := true; end;
  perform pg_temp.ok('paciente NO crea ni firma notas', failed);
  perform pg_temp.as_root();

  select count(*) into avisos from public.notifications_outbox where patient_id = p1;
  perform pg_temp.as_user(d1);
  update public.lab_orders set status = 'firmado' where id = ord;
  update public.lab_readings set status = 'firmado', reading = 'Lectura médica: HbA1c en rango; repetir en un año.' where id = rd;
  failed := false;
  begin update public.lab_results set value = 9.9 where id = res; get diagnostics n = row_count; if n = 0 then failed := true; end if; exception when others then failed := true; end;
  perform pg_temp.ok('resultado incluido en lectura firmada: inmutable', failed);
  perform pg_temp.as_root();
  select count(*) into n from public.notifications_outbox where patient_id = p1;
  perform pg_temp.ok('firmar orden y lectura encola avisos sin PHI', n = avisos + 4, (n - avisos)::text);

  perform pg_temp.as_user(p1);
  select count(*) into n from public.lab_orders where id = ord;
  perform pg_temp.ok('paciente ve la orden firmada', n = 1, n::text);
  select count(*) into n from public.lab_results where id = res;
  perform pg_temp.ok('paciente ve el resultado dentro de la lectura firmada', n = 1, n::text);
  select count(*) into n from public.lab_readings where id = rd;
  perform pg_temp.ok('paciente ve la lectura firmada', n = 1, n::text);
  perform pg_temp.as_root();

  perform pg_temp.as_user(d2);
  select count(*) into n from public.encounters where patient_id = p1;
  perform pg_temp.ok('médico ajeno NO lee la historia', n = 0, n::text);
  failed := false;
  begin insert into public.encounters (patient_id, physician_id, protocol_id, protocol_version, modality) values (p1, d2, 'TAS-P01', '0.1', 'telemedicina'); exception when others then failed := true; end;
  perform pg_temp.ok('médico ajeno NO escribe en la historia', failed);
  perform pg_temp.as_root();

  perform pg_temp.as_user(s1);
  select count(*) into n from public.encounters;
  perform pg_temp.ok('staff NO lee la historia', n = 0, n::text);
  failed := false;
  begin insert into public.prescriptions (patient_id, physician_id, text, status) values (p1, d1, 'Fórmula falsa', 'firmado'); exception when others then failed := true; end;
  perform pg_temp.ok('staff NO firma (ni a nombre de un médico)', failed);
  perform pg_temp.as_root();
end $$;

do $$
declare
  p1 uuid := '00000000-0000-4000-8000-0000000000a1';
  d1 uuid := '00000000-0000-4000-8000-0000000000d1';
  rd uuid; failed boolean;
begin
  perform pg_temp.as_user(d1);
  insert into public.lab_readings (patient_id, physician_id, taken_on, phenoage) values (p1, d1, current_date, '{"phenoAge":44.1}') returning id into rd;
  failed := false;
  begin update public.lab_readings set status = 'firmado', reading = 'Todo bien con los laboratorios de esta toma.' where id = rd; exception when others then failed := true; end;
  perform pg_temp.ok('con PhenoAge, la lectura que no habla de la edad biológica NO se firma', failed);
  update public.lab_readings set status = 'firmado', reading = 'Edad biológica 44,1 frente a 45 cronológica; se lee junto a la historia.' where id = rd;
  perform pg_temp.ok('con PhenoAge y lectura que la explica, se firma', (select status from public.lab_readings where id = rd) = 'firmado');
  perform pg_temp.as_root();
end $$;

-- ── 0005 · Plan, check-in y alarmas ──────────────────────────────────────────────
do $$
declare
  p1 uuid := '00000000-0000-4000-8000-0000000000a1';
  p2 uuid := '00000000-0000-4000-8000-0000000000a2';
  d1 uuid := '00000000-0000-4000-8000-0000000000d1';
  d2 uuid := '00000000-0000-4000-8000-0000000000d2';
  cp uuid; ck uuid; ev uuid; n int; failed boolean;
begin
  perform pg_temp.as_user(d1);
  insert into public.care_plans (patient_id, physician_id, content, glp1_phase) values (p1, d1, 'Plan: proteína diaria, fuerza 3 veces por semana.', 'fase0') returning id into cp;
  perform pg_temp.as_root();
  perform pg_temp.as_user(p1);
  select count(*) into n from public.care_plans where id = cp;
  perform pg_temp.ok('paciente NO ve el plan en borrador', n = 0, n::text);
  perform pg_temp.as_root();
  perform pg_temp.as_user(d1);
  update public.care_plans set status = 'firmado' where id = cp;
  failed := false;
  begin update public.care_plans set content = 'Cambio después de firmar, no permitido.' where id = cp; exception when others then failed := true; end;
  perform pg_temp.ok('plan firmado es inmutable', failed);
  perform pg_temp.as_root();
  perform pg_temp.as_user(p1);
  select count(*) into n from public.care_plans where id = cp;
  perform pg_temp.ok('paciente ve el plan firmado', n = 1, n::text);
  insert into public.checkins (patient_id, week_of, weight_kg, alarm_codes) values (p1, current_date, 82, '{vomito_persistente,mareo_deshidratacion}') returning id into ck;
  select count(*) into n from public.red_flag_events where checkin_id = ck;
  perform pg_temp.ok('el check-in dispara las alarmas en la base', n = 2, n::text);
  select count(*) into n from public.red_flag_events where checkin_id = ck and level = 'urgente' and sla_due_at = detected_at + interval '4 hours';
  perform pg_temp.ok('urgente con SLA de 4 h', n = 1, n::text);
  failed := false;
  begin insert into public.checkins (patient_id, week_of, alarm_codes) values (p1, current_date, '{inventado}'); exception when others then failed := true; end;
  perform pg_temp.ok('código de alarma desconocido: rechazado', failed);
  failed := false;
  begin insert into public.red_flag_events (patient_id, code, level, sla_due_at) values (p1, 'animo_bajo', 'prioritario', now()); exception when others then failed := true; end;
  perform pg_temp.ok('paciente NO crea ni borra alertas a mano', failed);
  update public.checkins set weight_kg = 70 where id = ck;
  get diagnostics n = row_count;
  perform pg_temp.ok('check-in no se reescribe', n = 0, n::text);
  select id into ev from public.red_flag_events where checkin_id = ck and level = 'urgente';
  failed := false;
  begin perform public.ack_red_flag(ev, 'Me acuso yo mismo'); exception when others then failed := true; end;
  perform pg_temp.ok('paciente NO da acuse', failed);
  perform pg_temp.as_root();
  perform pg_temp.as_user(p2);
  select count(*) into n from public.checkins where patient_id = p1;
  perform pg_temp.ok('otro paciente NO ve check-ins ajenos', n = 0, n::text);
  perform pg_temp.as_root();
  perform pg_temp.as_user(d2);
  select count(*) into n from public.red_flag_events where patient_id = p1;
  perform pg_temp.ok('médico ajeno NO ve las alertas', n = 0, n::text);
  failed := false;
  begin perform public.ack_red_flag(ev, 'Acuse ajeno'); exception when others then failed := true; end;
  perform pg_temp.ok('médico ajeno NO da acuse', failed);
  perform pg_temp.as_root();
  perform pg_temp.as_user(d1);
  perform public.ack_red_flag(ev, 'Llamada telefónica, remitida a urgencias.', true);
  perform pg_temp.as_root();
  select count(*) into n from public.red_flag_events where id = ev and acked_by = d1 and acked_at is not null and closed_at is not null;
  perform pg_temp.ok('acuse del médico tratante: quién, cuándo y qué se hizo', n = 1, n::text);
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
