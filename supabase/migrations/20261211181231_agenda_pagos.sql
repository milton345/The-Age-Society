-- ═══════════════════════════════════════════════════════════════════════════════
-- 0002 · PACIENTE: consentimientos, preconsulta, agenda, pagos, documentos, avisos.
-- ═══════════════════════════════════════════════════════════════════════════════

-- ── Consentimientos versionados ─────────────────────────────────────────────────
-- consent_documents: qué versión está vigente. El texto vive en lib/consentimientos.ts;
-- scripts/test_consentimientos.ts exige que versión y hash coincidan con esta tabla.
create table public.consent_documents (
  kind text not null check (kind in ('datos_sensibles', 'telemedicina')),
  version text not null,
  sha256 text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (kind, version)
);
create unique index consent_documents_one_active on public.consent_documents (kind) where active;

create table public.consents (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  version text not null,
  sha256 text not null,
  accepted_at timestamptz not null default now(),
  foreign key (kind, version) references public.consent_documents (kind, version),
  unique (patient_id, kind, version)
);
comment on table public.consents is 'Aceptaciones. Solo inserción: un consentimiento no se edita; uno nuevo reemplaza.';

create or replace function public.has_current_consents(p_patient uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select not exists (
    select 1 from public.consent_documents d
    where d.active and not exists (
      select 1 from public.consents c
      where c.patient_id = p_patient and c.kind = d.kind and c.version = d.version and c.sha256 = d.sha256
    )
  )
$$;

-- ── Preconsulta (intake v3 adaptado + módulo TAS) ───────────────────────────────
-- Se guardan SOLO las respuestas. El resumen del motor (banderas, SCOFF, FINDRISC,
-- cintura) se recalcula en el servidor al leer: el paciente no puede falsificarlo.
create table public.intakes (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete cascade,
  flow_version text not null,
  answers jsonb not null,
  submitted_at timestamptz not null default now()
);
create index intakes_patient on public.intakes (patient_id, submitted_at desc);

-- ── Precios (los define TAS; placeholders en staging) ───────────────────────────
create table public.service_prices (
  kind text primary key check (kind in ('inicial', 'control', 'lectura')),
  label text not null,
  price_cents integer not null check (price_cents > 0),
  currency text not null default 'COP'
);

-- ── Disponibilidad y citas ──────────────────────────────────────────────────────
create table public.physician_slots (
  id uuid primary key default gen_random_uuid(),
  physician_id uuid not null references public.physicians (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  modality text not null check (modality in ('telemedicina', 'presencial')),
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (physician_id, starts_at)
);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete cascade,
  physician_id uuid not null references public.physicians (id),
  slot_id uuid unique references public.physician_slots (id),
  kind text not null check (kind in ('inicial', 'control', 'lectura')),
  modality text not null check (modality in ('telemedicina', 'presencial')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'pendiente_pago'
    check (status in ('pendiente_pago', 'confirmada', 'cancelada', 'completada', 'no_asistio')),
  priority boolean not null default false,
  priority_reason text,
  price_cents integer not null,
  currency text not null default 'COP',
  video_room jsonb,
  created_at timestamptz not null default now()
);
create index appointments_physician_day on public.appointments (physician_id, starts_at);
create index appointments_patient on public.appointments (patient_id, starts_at desc);

-- ── Pagos (Wompi sandbox) ───────────────────────────────────────────────────────
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  patient_id uuid not null references public.profiles (id) on delete cascade,
  reference text not null unique,
  amount_cents integer not null check (amount_cents > 0),
  currency text not null default 'COP',
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined', 'voided', 'error')),
  wompi_transaction_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── Documentos (PDF de laboratorios) ────────────────────────────────────────────
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null default 'laboratorio_pdf' check (kind in ('laboratorio_pdf', 'otro')),
  storage_path text not null unique,
  filename text not null,
  uploaded_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  check (split_part(storage_path, '/', 1) = patient_id::text)
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documentos', 'documentos', false, 10485760, array['application/pdf'])
on conflict (id) do nothing;

-- ── Avisos externos SIN PHI ─────────────────────────────────────────────────────
-- WhatsApp/correo solo llevan este texto fijo y un enlace a la app. La base lo impone.
create table public.notifications_outbox (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete cascade,
  channel text not null check (channel in ('whatsapp', 'email')),
  body text not null check (body = 'Tienes una actualización en The Age Society.'),
  link_path text not null check (link_path ~ '^/m(/[a-z0-9-]+)?$'),
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create or replace function public.enqueue_update_notice(p_patient uuid, p_link_path text default '/m')
returns void language plpgsql security definer set search_path = public
as $$
begin
  insert into public.notifications_outbox (patient_id, channel, body, link_path)
  values (p_patient, 'whatsapp', 'Tienes una actualización en The Age Society.', p_link_path),
         (p_patient, 'email', 'Tienes una actualización en The Age Society.', p_link_path);
end;
$$;
revoke execute on function public.enqueue_update_notice(uuid, text) from public, anon, authenticated;
grant execute on function public.enqueue_update_notice(uuid, text) to service_role;

-- ── Reservar (RPC): valida consentimientos y preconsulta; precio desde la base ──
create or replace function public.book_slot(p_slot uuid, p_kind text, p_priority_reason text default null)
returns uuid language plpgsql security definer set search_path = public
as $$
declare
  v_slot public.physician_slots;
  v_price public.service_prices;
  v_id uuid;
  v_patient uuid := auth.uid();
begin
  if v_patient is null or public.current_app_role() <> 'patient' then
    raise exception 'Solo un miembro reserva su propia cita';
  end if;
  if not public.has_current_consents(v_patient) then
    raise exception 'Faltan consentimientos vigentes';
  end if;
  if p_kind = 'inicial' and not exists (select 1 from public.intakes where patient_id = v_patient) then
    raise exception 'Falta la preconsulta';
  end if;
  select * into v_slot from public.physician_slots where id = p_slot for update;
  if not found or v_slot.starts_at <= now() then
    raise exception 'Horario no disponible';
  end if;
  if exists (select 1 from public.appointments where slot_id = p_slot and status <> 'cancelada') then
    raise exception 'Horario ya reservado';
  end if;
  select * into v_price from public.service_prices where kind = p_kind;
  if not found then
    raise exception 'Tipo de cita desconocido';
  end if;
  -- Un cupo cancelado se libera: se desvincula de la cita vieja.
  update public.appointments set slot_id = null where slot_id = p_slot and status = 'cancelada';
  insert into public.appointments (patient_id, physician_id, slot_id, kind, modality, starts_at, ends_at,
                                   price_cents, currency, priority, priority_reason)
  values (v_patient, v_slot.physician_id, p_slot, p_kind, v_slot.modality, v_slot.starts_at, v_slot.ends_at,
          v_price.price_cents, v_price.currency, p_priority_reason is not null, p_priority_reason)
  returning id into v_id;
  insert into public.care_team (patient_id, physician_id) values (v_patient, v_slot.physician_id)
  on conflict do nothing;
  return v_id;
end;
$$;

create or replace function public.cancel_my_appointment(p_appointment uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  update public.appointments set status = 'cancelada'
  where id = p_appointment and patient_id = auth.uid() and status = 'pendiente_pago';
  if not found then
    raise exception 'Solo se cancela una cita propia pendiente de pago';
  end if;
end;
$$;

-- Inicia el pago: el monto sale de la cita (no del cliente). Devuelve la referencia.
create or replace function public.start_payment(p_appointment uuid)
returns table (reference text, amount_cents integer, currency text)
language plpgsql security definer set search_path = public
as $$
declare
  v_appt public.appointments;
  v_ref text;
begin
  select * into v_appt from public.appointments where id = p_appointment and patient_id = auth.uid();
  if not found or v_appt.status <> 'pendiente_pago' then
    raise exception 'Cita no disponible para pago';
  end if;
  v_ref := 'TAS-' || substr(replace(v_appt.id::text, '-', ''), 1, 12) || '-' || floor(extract(epoch from clock_timestamp()) * 1000)::bigint;
  insert into public.payments (appointment_id, patient_id, reference, amount_cents, currency)
  values (v_appt.id, v_appt.patient_id, v_ref, v_appt.price_cents, v_appt.currency);
  return query select v_ref, v_appt.price_cents, v_appt.currency;
end;
$$;

-- Cupos ocupados (solo el id del cupo: sin paciente, sin PHI) para pintar la agenda libre.
create or replace function public.taken_slots()
returns table (slot_id uuid) language sql stable security definer set search_path = public
as $$ select slot_id from public.appointments where slot_id is not null and status <> 'cancelada' $$;
revoke execute on function public.taken_slots() from public, anon;
grant execute on function public.taken_slots() to authenticated;

revoke execute on function public.book_slot(uuid, text, text) from public, anon;
revoke execute on function public.cancel_my_appointment(uuid) from public, anon;
revoke execute on function public.start_payment(uuid) from public, anon;
grant execute on function public.book_slot(uuid, text, text) to authenticated;
grant execute on function public.cancel_my_appointment(uuid) to authenticated;
grant execute on function public.start_payment(uuid) to authenticated;

-- ── RLS ──────────────────────────────────────────────────────────────────────────
alter table public.consent_documents enable row level security;
alter table public.consents enable row level security;
alter table public.intakes enable row level security;
alter table public.service_prices enable row level security;
alter table public.physician_slots enable row level security;
alter table public.appointments enable row level security;
alter table public.payments enable row level security;
alter table public.documents enable row level security;
alter table public.notifications_outbox enable row level security;

create policy consent_documents_read on public.consent_documents for select to authenticated using (true);

create policy consents_self_insert on public.consents for insert with check (patient_id = auth.uid());
create policy consents_self_select on public.consents for select using (patient_id = auth.uid());
create policy consents_physician_select on public.consents for select using (public.is_physician_of(patient_id));

create policy intakes_self_insert on public.intakes for insert with check (patient_id = auth.uid() and public.has_current_consents(auth.uid()));
create policy intakes_self_select on public.intakes for select using (patient_id = auth.uid());
create policy intakes_physician_select on public.intakes for select using (public.is_physician_of(patient_id));

create policy prices_read on public.service_prices for select to authenticated using (true);
create policy prices_admin on public.service_prices for all using (public.is_admin()) with check (public.is_admin());

create policy slots_read on public.physician_slots for select to authenticated using (true);
create policy slots_physician_write on public.physician_slots for insert with check (physician_id = auth.uid() and public.is_active_physician());
create policy slots_staff_write on public.physician_slots for insert with check (public.is_staff_or_admin());
create policy slots_delete on public.physician_slots for delete using (
  (physician_id = auth.uid() or public.is_staff_or_admin())
  and not exists (select 1 from public.appointments a where a.slot_id = physician_slots.id and a.status <> 'cancelada')
);

create policy appts_patient_select on public.appointments for select using (patient_id = auth.uid());
create policy appts_physician_select on public.appointments for select using (physician_id = auth.uid());
create policy appts_staff_select on public.appointments for select using (public.is_staff_or_admin());
create policy appts_physician_update on public.appointments for update using (physician_id = auth.uid()) with check (physician_id = auth.uid());
create policy appts_staff_update on public.appointments for update using (public.is_staff_or_admin());

create policy payments_patient_select on public.payments for select using (patient_id = auth.uid());
create policy payments_staff_select on public.payments for select using (public.is_staff_or_admin());

create policy documents_self_insert on public.documents for insert with check (patient_id = auth.uid() and uploaded_by = auth.uid());
create policy documents_self_select on public.documents for select using (patient_id = auth.uid());
create policy documents_physician_select on public.documents for select using (public.is_physician_of(patient_id));

-- notifications_outbox: sin políticas para usuarios (solo service role la lee y la envía).

-- Storage: carpeta = id del paciente.
create policy documentos_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'documentos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy documentos_select_own on storage.objects for select to authenticated
  using (bucket_id = 'documentos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy documentos_select_physician on storage.objects for select to authenticated
  using (bucket_id = 'documentos' and public.is_physician_of(((storage.foldername(name))[1])::uuid));

-- Un paciente no cambia el estado de su cita directamente (solo vía RPC/webhook/staff).
create or replace function public.protect_appointment_fields()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is not null and public.current_app_role() = 'physician' then
    if new.patient_id <> old.patient_id or new.physician_id <> old.physician_id or new.price_cents <> old.price_cents then
      raise exception 'El médico no cambia paciente, médico ni precio de una cita';
    end if;
  end if;
  return new;
end;
$$;
create trigger protect_appointment_fields before update on public.appointments
  for each row execute function public.protect_appointment_fields();

-- ── Datos de referencia (staging) ───────────────────────────────────────────────
insert into public.service_prices (kind, label, price_cents) values
  ('inicial', 'Consulta de valoración inicial', 50000000),
  ('control', 'Consulta de control', 30000000),
  ('lectura', 'Consulta de lectura de resultados', 20000000);

-- Versiones vigentes de los consentimientos (hash de lib/consentimientos.ts).
insert into public.consent_documents (kind, version, sha256) values
  ('datos_sensibles', '2026-12-v0.1', 'a1f95d7d90cbdb372a0a9c689ffe37dbbd985f72e96ddc6cc75f687bfbd6f93e'),
  ('telemedicina', '2026-12-v0.1', 'f3e5132ce2d0e495ec15a5a490216b3dd133201e9decbc3b3bfe2f969ddde4aa');
