-- ═══════════════════════════════════════════════════════════════════════════════
-- 0006b · SEGUIMIENTO POR WHATSAPP, ENTRENADOR Y PDF DEL PLAN (entrega 1, 18-dic-2026).
--
-- Cambia la regla "cero PHI en WhatsApp" por decisión del director médico: el PDF de
-- nutrición y el de entrenamiento, y su seguimiento, van al grupo de WhatsApp del
-- paciente SOLO con una autorización aparte, firmada y revocable. Exámenes, fórmulas,
-- órdenes, notas e historia siguen solo en la app. Espejo en lib/whatsapp_seguimiento.ts.
-- 🔴 Requiere validación externa (Ley 1581/2012; Res. 1644/2026 art. 24.5).
-- Staging con datos sintéticos. NO se auto-aplica a producción.
-- ═══════════════════════════════════════════════════════════════════════════════

-- ── 1. Consentimientos: obligatorios vs opcionales, y revocación ────────────────
alter table public.consent_documents drop constraint if exists consent_documents_kind_check;
alter table public.consent_documents add constraint consent_documents_kind_check
  check (kind in ('datos_sensibles', 'telemedicina', 'whatsapp_seguimiento'));
alter table public.consent_documents add column required boolean not null default true;

-- Igual que en 0003 (solo responde sobre uno mismo o, para un médico, su paciente), pero
-- cuenta solo las obligatorias: la de WhatsApp no bloquea la atención.
create or replace function public.has_current_consents(p_patient uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select (auth.uid() is null or p_patient = auth.uid() or public.is_physician_of(p_patient))
    and not exists (
      select 1 from public.consent_documents d
      where d.active and d.required and not exists (
        select 1 from public.consents c
        where c.patient_id = p_patient and c.kind = d.kind and c.version = d.version and c.sha256 = d.sha256
      )
    )
$$;

-- Datos sensibles v0.2: el texto ahora distingue lo clínico (nunca por WhatsApp) del plan.
update public.consent_documents set active = false where kind = 'datos_sensibles' and version = '2026-12-v0.1';
insert into public.consent_documents (kind, version, sha256, required) values
  ('datos_sensibles', '2026-12-v0.2', '6d862ef1f43ac446ffce7a2a0a27c551e5e5e185fd1737283f510f2e3c0ed4e6', true),
  ('whatsapp_seguimiento', '2026-12-v0.1', '337a65d02419313e9146fe5a3e4a78131f6a7253683453e0b55f544016249afe', false);

-- La autorización de WhatsApp se puede revocar y volver a dar: la unicidad por versión
-- se mantiene para las obligatorias y se libera para esta.
alter table public.consents drop constraint if exists consents_patient_id_kind_version_key;
create unique index consents_unique_required on public.consents (patient_id, kind, version)
  where kind <> 'whatsapp_seguimiento';

create table public.consent_revocations (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind = 'whatsapp_seguimiento'),
  revoked_at timestamptz not null default clock_timestamp()
);
create index consent_revocations_patient on public.consent_revocations (patient_id, kind, revoked_at desc);
comment on table public.consent_revocations is 'Revocaciones. Solo inserción; la última fecha manda sobre las aceptaciones anteriores.';

-- Las fechas de aceptación y revocación las pone la base, no el cliente: nadie anula su
-- propia revocación con una fecha futura.
create or replace function public.stamp_consent_time()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if tg_table_name = 'consents' then
    new.accepted_at := clock_timestamp();
  else
    new.revoked_at := clock_timestamp();
  end if;
  return new;
end;
$$;
revoke execute on function public.stamp_consent_time() from public, anon, authenticated;
create trigger stamp_consents before insert on public.consents for each row execute function public.stamp_consent_time();
create trigger stamp_revocations before insert on public.consent_revocations for each row execute function public.stamp_consent_time();

-- ── 2. Entrenador: rol propio, sin acceso a la historia clínica ─────────────────
create table public.trainers (
  id uuid primary key references public.profiles (id) on delete cascade,
  display_name text not null check (length(trim(display_name)) > 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
comment on table public.trainers is 'Entrenadores. No firman, no leen historia, exámenes ni fórmulas: solo el plan de sus pacientes y su grupo.';

create table public.trainer_assignments (
  patient_id uuid not null references public.profiles (id) on delete cascade,
  trainer_id uuid not null references public.trainers (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (patient_id, trainer_id)
);

create or replace function public.is_active_trainer()
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.trainers t join public.profiles p on p.id = t.id
    where t.id = auth.uid() and t.active and p.role = 'trainer'
  )
$$;

create or replace function public.is_trainer_of(p_patient uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select public.is_active_trainer() and exists (
    select 1 from public.trainer_assignments ta where ta.patient_id = p_patient and ta.trainer_id = auth.uid()
  )
$$;

-- Responde solo sobre uno mismo o sobre un paciente propio (médico, entrenador, staff).
create or replace function public.has_whatsapp_consent(p_patient uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select (auth.uid() is null or p_patient = auth.uid() or public.is_physician_of(p_patient)
          or public.is_trainer_of(p_patient) or public.is_staff_or_admin())
  and exists (
    select 1
    from public.consents c
    join public.consent_documents d on d.kind = c.kind and d.version = c.version and d.sha256 = c.sha256 and d.active
    where c.patient_id = p_patient and c.kind = 'whatsapp_seguimiento'
      and c.accepted_at > coalesce(
        (select max(r.revoked_at) from public.consent_revocations r
          where r.patient_id = p_patient and r.kind = 'whatsapp_seguimiento'),
        '-infinity'::timestamptz)
  )
$$;

-- Lo único del perfil que ve el entrenador: id y nombre. Ni fecha de nacimiento, ni sexo,
-- ni teléfono (el número lo maneja el canal, no la persona).
create or replace function public.trainer_patients()
returns table (patient_id uuid, full_name text, whatsapp_autorizado boolean)
language sql stable security definer set search_path = public
as $$
  select p.id, p.full_name, public.has_whatsapp_consent(p.id)
  from public.trainer_assignments ta join public.profiles p on p.id = ta.patient_id
  where ta.trainer_id = auth.uid() and public.is_active_trainer()
  order by p.full_name
$$;
revoke execute on function public.trainer_patients() from public, anon;
grant execute on function public.trainer_patients() to authenticated;

-- ── 3. El plan firmado guarda su versión estructurada (de ahí salen los PDF) ────
alter table public.care_plans add column weekly_plan jsonb;
comment on column public.care_plans.weekly_plan is 'WeeklyPlan (lib/motor/plans/types.ts) aprobado al firmar. Inmutable con el resto del acto.';

-- ── 4. Documentos del plan (PDF generados de un plan FIRMADO) ───────────────────
create table public.plan_documents (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete restrict,
  care_plan_id uuid not null references public.care_plans (id) on delete restrict,
  kind text not null check (kind in ('nutricion', 'ejercicio')),
  storage_path text not null unique,
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  generator_version text not null,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (care_plan_id, kind),
  check (split_part(storage_path, '/', 1) = patient_id::text)
);

create or replace function public.plan_document_guard()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if tg_op <> 'INSERT' then
    raise exception 'Documento del plan: inmutable (se genera otro desde un plan nuevo).';
  end if;
  if not exists (
    select 1 from public.care_plans cp
    where cp.id = new.care_plan_id and cp.patient_id = new.patient_id
      and cp.status = 'firmado' and cp.weekly_plan is not null
  ) then
    raise exception 'El PDF sale solo de un plan firmado y estructurado del mismo paciente.';
  end if;
  return new;
end;
$$;
revoke execute on function public.plan_document_guard() from public, anon, authenticated;
create trigger plan_document_guard before insert or update or delete on public.plan_documents
  for each row execute function public.plan_document_guard();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('planes', 'planes', false, 5242880, array['application/pdf'])
on conflict (id) do nothing;

-- ── 5. Grupo de WhatsApp por paciente ───────────────────────────────────────────
create table public.whatsapp_groups (
  patient_id uuid primary key references public.profiles (id) on delete cascade,
  wa_group_id text unique,
  status text not null default 'por_crear' check (status in ('por_crear', 'activo', 'retiro_pendiente', 'cerrado')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.whatsapp_groups is 'Un grupo por paciente (máx. 8 participantes en la API de Meta). retiro_pendiente: revocó y el canal debe sacar su número.';

create or replace function public.whatsapp_group_guard()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  new.updated_at := now();
  if new.status in ('por_crear', 'activo') and not public.has_whatsapp_consent(new.patient_id) then
    raise exception 'Sin autorización de WhatsApp vigente: no se crea ni se reactiva el grupo.';
  end if;
  return new;
end;
$$;
revoke execute on function public.whatsapp_group_guard() from public, anon, authenticated;
create trigger whatsapp_group_guard before insert or update on public.whatsapp_groups
  for each row execute function public.whatsapp_group_guard();

-- ── 6. Bandeja de salida de WhatsApp CON contenido del plan ─────────────────────
-- Aparte de notifications_outbox (avisos sin PHI), que no cambia.
create table public.whatsapp_outbox (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('plan_nutricion_pdf', 'plan_ejercicio_pdf', 'mensaje_entrenador', 'cuestionario')),
  plan_document_id uuid references public.plan_documents (id),
  body text check (body is null or length(body) <= 1000),
  status text not null default 'pendiente' check (status in ('pendiente', 'enviado', 'cancelado', 'error')),
  send_after timestamptz not null default now(),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  error text,
  check (
    (kind in ('plan_nutricion_pdf', 'plan_ejercicio_pdf') and plan_document_id is not null and body is null)
    or (kind in ('mensaje_entrenador', 'cuestionario') and plan_document_id is null and body is not null and length(trim(body)) > 0)
  ),
  -- Un mensaje escrito a mano no toca medicamentos, dosis, exámenes ni diagnósticos.
  -- Mismo patrón que PATRON_TEMA_CLINICO en lib/whatsapp_seguimiento.ts.
  check (body is null or body !~* '(semaglut|tirzepat|liraglut|ozempic|wegovy|mounjaro|testoster|estradiol|progester|dosis|[0-9] ?mg\M|miligram|laborator|ex[aá]men|resultado de|f[oó]rmula m[eé]dica|diagn[oó]stic|prescri)')
);
create index whatsapp_outbox_pending on public.whatsapp_outbox (status, send_after) where status = 'pendiente';
create index whatsapp_outbox_patient on public.whatsapp_outbox (patient_id, created_at desc);

-- Sistema (service role, sin auth.uid()): actor nulo explícito en la traza.
create or replace function public.actor_or_system(p_actor uuid)
returns uuid language sql stable
as $$ select coalesce(auth.uid(), p_actor, '00000000-0000-0000-0000-000000000000'::uuid) $$;

create or replace function public.whatsapp_outbox_guard()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  v_doc public.plan_documents;
begin
  if tg_op = 'INSERT' then
    if not public.has_whatsapp_consent(new.patient_id) then
      raise exception 'Sin autorización de WhatsApp vigente para este paciente.';
    end if;
    if new.plan_document_id is not null then
      select * into v_doc from public.plan_documents where id = new.plan_document_id;
      if not found or v_doc.patient_id <> new.patient_id
         or v_doc.kind <> (case new.kind when 'plan_nutricion_pdf' then 'nutricion' when 'plan_ejercicio_pdf' then 'ejercicio' end) then
        raise exception 'El PDF no corresponde a este paciente o a este tipo de envío.';
      end if;
    end if;
    new.status := 'pendiente';
    new.sent_at := null;
    new.error := null;
    insert into public.access_logs (actor_id, patient_id, resource, action)
    values (public.actor_or_system(new.created_by), new.patient_id, 'whatsapp_outbox:' || new.kind, 'enqueue_whatsapp');
    return new;
  end if;

  if tg_op = 'DELETE' then
    raise exception 'La bandeja de WhatsApp no se borra: es la traza de lo enviado.';
  end if;

  -- UPDATE: solo cambia el estado, y solo desde pendiente.
  if new.patient_id <> old.patient_id or new.kind <> old.kind
     or new.plan_document_id is distinct from old.plan_document_id or new.body is distinct from old.body
     or new.created_by is distinct from old.created_by or new.created_at <> old.created_at or new.send_after <> old.send_after then
    raise exception 'Un envío encolado no se edita; se cancela y se encola otro.';
  end if;
  if old.status <> 'pendiente' and new.status <> old.status then
    raise exception 'Solo un envío pendiente cambia de estado.';
  end if;
  if new.status = 'enviado' and old.status = 'pendiente' then
    -- La autorización se revisa OTRA VEZ al enviar: pudo revocarse después de encolar.
    if not public.has_whatsapp_consent(new.patient_id) then
      raise exception 'La autorización se revocó: no se envía.';
    end if;
    new.sent_at := now();
    insert into public.access_logs (actor_id, patient_id, resource, action)
    values (public.actor_or_system(null), new.patient_id, 'whatsapp_outbox:' || new.kind, 'send_whatsapp');
  end if;
  return new;
end;
$$;
revoke execute on function public.whatsapp_outbox_guard() from public, anon, authenticated;
create trigger whatsapp_outbox_guard before insert or update or delete on public.whatsapp_outbox
  for each row execute function public.whatsapp_outbox_guard();

-- Al generarse un PDF de un plan firmado, se encola al grupo si hay autorización.
-- Sin autorización no pasa nada: el paciente lo tiene en la app.
create or replace function public.enqueue_plan_document()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if public.has_whatsapp_consent(new.patient_id) then
    insert into public.whatsapp_outbox (patient_id, kind, plan_document_id, created_by)
    values (new.patient_id, case new.kind when 'nutricion' then 'plan_nutricion_pdf' else 'plan_ejercicio_pdf' end, new.id, new.created_by);
  end if;
  return null;
end;
$$;
revoke execute on function public.enqueue_plan_document() from public, anon, authenticated;
create trigger enqueue_plan_document after insert on public.plan_documents
  for each row execute function public.enqueue_plan_document();

-- Al revocar: se cancela lo pendiente y el grupo queda para sacar el número.
create or replace function public.on_whatsapp_revocation()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  update public.whatsapp_outbox set status = 'cancelado', error = 'autorización revocada'
   where patient_id = new.patient_id and status = 'pendiente';
  update public.whatsapp_groups set status = 'retiro_pendiente'
   where patient_id = new.patient_id and status in ('por_crear', 'activo');
  insert into public.access_logs (actor_id, patient_id, resource, action)
  values (public.actor_or_system(null), new.patient_id, 'consent:whatsapp_seguimiento', 'revoke');
  return null;
end;
$$;
revoke execute on function public.on_whatsapp_revocation() from public, anon, authenticated;
create trigger on_whatsapp_revocation after insert on public.consent_revocations
  for each row execute function public.on_whatsapp_revocation();

-- ── 7. RLS ──────────────────────────────────────────────────────────────────────
alter table public.consent_revocations enable row level security;
alter table public.trainers enable row level security;
alter table public.trainer_assignments enable row level security;
alter table public.plan_documents enable row level security;
alter table public.whatsapp_groups enable row level security;
alter table public.whatsapp_outbox enable row level security;

create policy rev_self_insert on public.consent_revocations for insert to authenticated with check (patient_id = auth.uid());
create policy rev_self_select on public.consent_revocations for select to authenticated using (patient_id = auth.uid());
create policy rev_phys_select on public.consent_revocations for select to authenticated using (public.is_physician_of(patient_id));

-- Nombre del entrenador visible para quien está autenticado (el paciente sabe quién está en su grupo).
create policy trainers_read on public.trainers for select to authenticated using (active);
create policy trainers_admin_write on public.trainers for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy ta_patient on public.trainer_assignments for select to authenticated using (patient_id = auth.uid());
create policy ta_trainer on public.trainer_assignments for select to authenticated using (trainer_id = auth.uid());
create policy ta_physician on public.trainer_assignments for select to authenticated using (public.is_physician_of(patient_id));
create policy ta_staff on public.trainer_assignments for select to authenticated using (public.is_staff_or_admin());
create policy ta_staff_insert on public.trainer_assignments for insert to authenticated with check (public.is_staff_or_admin());
create policy ta_admin_delete on public.trainer_assignments for delete to authenticated using (public.is_staff_or_admin());

create policy pd_patient on public.plan_documents for select to authenticated using (patient_id = auth.uid());
create policy pd_physician on public.plan_documents for select to authenticated using (public.is_physician_of(patient_id));
create policy pd_trainer on public.plan_documents for select to authenticated using (public.is_trainer_of(patient_id));
create policy pd_physician_insert on public.plan_documents for insert to authenticated
  with check (created_by = auth.uid() and public.is_physician_of(patient_id));

create policy wg_patient on public.whatsapp_groups for select to authenticated using (patient_id = auth.uid());
create policy wg_physician on public.whatsapp_groups for select to authenticated using (public.is_physician_of(patient_id));
create policy wg_trainer on public.whatsapp_groups for select to authenticated using (public.is_trainer_of(patient_id));
create policy wg_staff on public.whatsapp_groups for select to authenticated using (public.is_staff_or_admin());
create policy wg_staff_insert on public.whatsapp_groups for insert to authenticated with check (public.is_staff_or_admin());
create policy wg_staff_update on public.whatsapp_groups for update to authenticated using (public.is_staff_or_admin()) with check (public.is_staff_or_admin());

create policy wo_patient on public.whatsapp_outbox for select to authenticated using (patient_id = auth.uid());
create policy wo_physician on public.whatsapp_outbox for select to authenticated using (public.is_physician_of(patient_id));
create policy wo_trainer on public.whatsapp_outbox for select to authenticated using (public.is_trainer_of(patient_id));
create policy wo_physician_insert on public.whatsapp_outbox for insert to authenticated
  with check (created_by = auth.uid() and public.is_physician_of(patient_id));
-- El entrenador escribe SOLO mensajes, solo a sus pacientes.
create policy wo_trainer_insert on public.whatsapp_outbox for insert to authenticated
  with check (created_by = auth.uid() and kind = 'mensaje_entrenador' and public.is_trainer_of(patient_id));
-- Nadie actualiza desde el cliente: el estado lo cambia el canal (service role).

-- Storage: carpeta = id del paciente. Sube el médico tratante; leen paciente, médico y entrenador.
create policy planes_insert_physician on storage.objects for insert to authenticated
  with check (bucket_id = 'planes' and public.is_physician_of(((storage.foldername(name))[1])::uuid));
create policy planes_select_own on storage.objects for select to authenticated
  using (bucket_id = 'planes' and (storage.foldername(name))[1] = auth.uid()::text);
create policy planes_select_physician on storage.objects for select to authenticated
  using (bucket_id = 'planes' and public.is_physician_of(((storage.foldername(name))[1])::uuid));
create policy planes_select_trainer on storage.objects for select to authenticated
  using (bucket_id = 'planes' and public.is_trainer_of(((storage.foldername(name))[1])::uuid));

revoke execute on function public.has_whatsapp_consent(uuid) from public, anon;
grant execute on function public.has_whatsapp_consent(uuid) to authenticated;
revoke execute on function public.is_trainer_of(uuid) from public, anon;
grant execute on function public.is_trainer_of(uuid) to authenticated;
