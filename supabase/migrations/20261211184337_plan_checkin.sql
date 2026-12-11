-- ═══════════════════════════════════════════════════════════════════════════════
-- 0005 · PACIENTE: plan firmado, check-in semanal y señales de alarma (TAS-P02 §3–§4).
-- ═══════════════════════════════════════════════════════════════════════════════

-- ── Plan de cuidado: borrador del motor → editado → FIRMADO → visible ──────────
create table public.care_plans (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete restrict,
  physician_id uuid not null references public.physicians (id),
  encounter_id uuid references public.encounters (id),
  motor_draft jsonb,
  content text not null check (length(trim(content)) >= 20),
  glp1_phase text check (glp1_phase in ('fase0', 'inicio', 'seguimiento', 'descenso')),
  guides text[] not null default '{}',
  next_control text,
  checkin_every_days integer not null default 7 check (checkin_every_days in (7, 14)),
  status public.act_status not null default 'borrador',
  signed_by uuid references public.physicians (id),
  signed_rethus text,
  signed_at timestamptz,
  created_at timestamptz not null default now()
);
create index care_plans_patient on public.care_plans (patient_id, created_at desc);
create trigger sign_care_plans before insert or update or delete on public.care_plans for each row execute function public.enforce_signature();

create or replace function public.notify_on_sign()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.status = 'firmado' and (tg_op = 'INSERT' or old.status <> 'firmado') then
    perform public.enqueue_update_notice(new.patient_id,
      case tg_table_name when 'lab_readings' then '/m/resultados' when 'prescriptions' then '/m/plan' when 'care_plans' then '/m/plan' else '/m' end);
  end if;
  return null;
end;
$$;
revoke execute on function public.notify_on_sign() from public, anon, authenticated;
create trigger notify_care_plans after insert or update on public.care_plans for each row execute function public.notify_on_sign();

alter table public.care_plans enable row level security;
create policy cp_phys_select on public.care_plans for select to authenticated using (public.is_physician_of(patient_id));
create policy cp_phys_insert on public.care_plans for insert to authenticated with check (physician_id = auth.uid() and public.is_physician_of(patient_id));
create policy cp_phys_update on public.care_plans for update to authenticated using (physician_id = auth.uid()) with check (physician_id = auth.uid());
create policy cp_phys_delete on public.care_plans for delete to authenticated using (physician_id = auth.uid() and status = 'borrador');
create policy cp_patient_select on public.care_plans for select to authenticated using (patient_id = auth.uid() and status = 'firmado');

-- ── Catálogo de alarmas (espejo de lib/alarmas.ts; test_alarmas lo compara) ──────
create table public.alarm_catalog (
  code text primary key,
  level text not null check (level in ('urgente', 'prioritario')),
  sla_hours integer not null check (sla_hours > 0)
);
insert into public.alarm_catalog (code, level, sla_hours) values
  ('dolor_abdominal_espalda', 'urgente', 4),
  ('vomito_persistente', 'urgente', 4),
  ('hipocondrio_ictericia', 'urgente', 4),
  ('toracico_disnea_sincope', 'urgente', 4),
  ('atracones', 'urgente', 4),
  ('hipoglucemia', 'prioritario', 48),
  ('mareo_deshidratacion', 'prioritario', 48),
  ('perdida_fuerza', 'prioritario', 48),
  ('animo_bajo', 'prioritario', 48);
alter table public.alarm_catalog enable row level security;
create policy alarm_catalog_read on public.alarm_catalog for select to authenticated using (true);

-- ── Check-in semanal (solo inserción: un check-in no se reescribe) ──────────────
create table public.checkins (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete restrict,
  week_of date not null,
  weight_kg numeric check (weight_kg is null or weight_kg between 30 and 300),
  waist_cm numeric check (waist_cm is null or waist_cm between 50 and 200),
  strength jsonb not null default '[]'::jsonb,
  protein text check (protein in ('si', 'no', 'parcial')),
  adherence_training integer check (adherence_training between 1 and 10),
  adherence_nutrition integer check (adherence_nutrition between 1 and 10),
  energy integer check (energy between 1 and 10),
  sleep integer check (sleep between 1 and 10),
  hunger integer check (hunger between 1 and 10),
  mood integer check (mood between 1 and 10),
  alarm_codes text[] not null default '{}',
  glp1_symptoms text[] not null default '{}',
  notes text,
  created_at timestamptz not null default now()
);
create index checkins_patient on public.checkins (patient_id, week_of desc);

-- ── Eventos de alarma con SLA medible ───────────────────────────────────────────
create table public.red_flag_events (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete restrict,
  checkin_id uuid references public.checkins (id),
  code text not null references public.alarm_catalog (code),
  level text not null,
  detected_at timestamptz not null default now(),
  sla_due_at timestamptz not null,
  acked_at timestamptz,
  acked_by uuid references public.physicians (id),
  action_taken text,
  closed_at timestamptz
);
create index red_flags_open on public.red_flag_events (acked_at, sla_due_at);

-- El check-in dispara las alarmas EN LA BASE: el cliente no decide si avisa o no.
create or replace function public.checkin_alarms()
returns trigger language plpgsql security definer set search_path = public
as $$
declare c text; v_cat public.alarm_catalog;
begin
  foreach c in array new.alarm_codes loop
    select * into v_cat from public.alarm_catalog where code = c;
    if not found then
      raise exception 'Código de alarma desconocido: %', c;
    end if;
    insert into public.red_flag_events (patient_id, checkin_id, code, level, detected_at, sla_due_at)
    values (new.patient_id, new.id, v_cat.code, v_cat.level, new.created_at, new.created_at + make_interval(hours => v_cat.sla_hours));
  end loop;
  return null;
end;
$$;
create trigger checkin_alarms after insert on public.checkins for each row execute function public.checkin_alarms();
revoke execute on function public.checkin_alarms() from public, anon, authenticated;

-- Acuse y cierre por RPC: solo el médico del equipo; queda quién y cuándo.
create or replace function public.ack_red_flag(p_event uuid, p_action text, p_close boolean default false)
returns void language plpgsql security definer set search_path = public
as $$
declare v public.red_flag_events;
begin
  select * into v from public.red_flag_events where id = p_event for update;
  if not found or not public.is_physician_of(v.patient_id) then
    raise exception 'Solo el médico tratante da acuse';
  end if;
  if length(trim(coalesce(p_action, ''))) < 5 then
    raise exception 'Registra qué se hizo';
  end if;
  update public.red_flag_events
     set acked_at = coalesce(acked_at, now()), acked_by = coalesce(acked_by, auth.uid()),
         action_taken = trim(coalesce(action_taken || E'\n', '') || p_action),
         closed_at = case when p_close then now() else closed_at end
   where id = p_event;
end;
$$;
revoke execute on function public.ack_red_flag(uuid, text, boolean) from public, anon;
grant execute on function public.ack_red_flag(uuid, text, boolean) to authenticated;

alter table public.checkins enable row level security;
alter table public.red_flag_events enable row level security;
create policy ck_self_insert on public.checkins for insert to authenticated with check (patient_id = auth.uid() and public.has_current_consents(auth.uid()));
create policy ck_self_select on public.checkins for select to authenticated using (patient_id = auth.uid());
create policy ck_phys_select on public.checkins for select to authenticated using (public.is_physician_of(patient_id));
create policy rf_phys_select on public.red_flag_events for select to authenticated using (public.is_physician_of(patient_id));
create policy rf_self_select on public.red_flag_events for select to authenticated using (patient_id = auth.uid());
