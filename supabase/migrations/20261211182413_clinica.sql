-- ═══════════════════════════════════════════════════════════════════════════════
-- 0004 · MÉDICO: historia y consulta. FIRMA POR ACTO.
--  Nota de consulta, orden de laboratorio, fórmula y lectura de resultados llevan
--  signed_by (médico activo con ReTHUS = auth.uid()) y signed_at, puestos por la BASE
--  (no por el cliente). Lo firmado es inmutable: no se edita ni se borra; las
--  correcciones van como adenda. El paciente solo ve lo firmado.
-- ═══════════════════════════════════════════════════════════════════════════════

create type public.act_status as enum ('borrador', 'firmado');

create table public.encounters (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete restrict,
  physician_id uuid not null references public.physicians (id),
  appointment_id uuid references public.appointments (id),
  protocol_id text not null check (protocol_id in ('TAS-P01', 'TAS-P02')),
  protocol_version text not null,
  modality text not null check (modality in ('telemedicina', 'presencial')),
  content jsonb not null default '{}'::jsonb,
  motor_snapshot jsonb,
  status public.act_status not null default 'borrador',
  signed_by uuid references public.physicians (id),
  signed_rethus text,
  signed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index encounters_patient on public.encounters (patient_id, created_at desc);

create table public.encounter_addenda (
  id uuid primary key default gen_random_uuid(),
  encounter_id uuid not null references public.encounters (id) on delete restrict,
  patient_id uuid not null references public.profiles (id) on delete restrict,
  physician_id uuid not null references public.physicians (id),
  text text not null check (length(trim(text)) >= 5),
  status public.act_status not null default 'firmado',
  signed_by uuid references public.physicians (id),
  signed_rethus text,
  signed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.lab_orders (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete restrict,
  physician_id uuid not null references public.physicians (id),
  encounter_id uuid references public.encounters (id),
  panels text[] not null default '{}',
  analytes text[] not null check (cardinality(analytes) > 0),
  protocol_version text not null,
  notes text,
  status public.act_status not null default 'borrador',
  signed_by uuid references public.physicians (id),
  signed_rethus text,
  signed_at timestamptz,
  created_at timestamptz not null default now(),
  check (not ('C' = any (panels)))  -- Panel C sin definir (TAS-P03)
);

create table public.lab_readings (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete restrict,
  physician_id uuid not null references public.physicians (id),
  taken_on date not null,
  phenoage jsonb,
  reading text not null default '',
  status public.act_status not null default 'borrador',
  signed_by uuid references public.physicians (id),
  signed_rethus text,
  signed_at timestamptz,
  created_at timestamptz not null default now(),
  -- La lectura es OBLIGATORIA para firmar, y con PhenoAge más aún.
  check (status = 'borrador' or length(trim(reading)) >= 20),
  -- Con PhenoAge, la lectura debe hablar de la edad biológica (lectura obligatoria, P02 §5.4).
  check (status = 'borrador' or phenoage is null or reading ~* '(edad biol|phenoage)')
);

create table public.lab_results (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete restrict,
  order_id uuid references public.lab_orders (id),
  document_id uuid references public.documents (id),
  reading_id uuid references public.lab_readings (id),
  analyte text not null,
  value numeric not null,
  unit text not null,
  taken_on date not null,
  lab_name text not null,
  entered_by uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);
create index lab_results_patient on public.lab_results (patient_id, taken_on desc);

create table public.prescriptions (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete restrict,
  physician_id uuid not null references public.physicians (id),
  encounter_id uuid references public.encounters (id),
  text text not null check (length(trim(text)) >= 5),
  is_glp1 boolean not null default false,
  glp1_checklist jsonb,
  status public.act_status not null default 'borrador',
  signed_by uuid references public.physicians (id),
  signed_rethus text,
  signed_at timestamptz,
  created_at timestamptz not null default now()
);
comment on table public.prescriptions is 'Texto escrito por el médico. La IA nunca la propone ni la dosifica.';

-- ── Firma por acto (trigger genérico) ───────────────────────────────────────────
create or replace function public.enforce_signature()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  v_rethus text;
begin
  if tg_op = 'DELETE' then
    if old.status = 'firmado' then
      raise exception 'Acto firmado: no se borra (%).', tg_table_name;
    end if;
    return old;
  end if;

  if tg_op = 'UPDATE' and old.status = 'firmado' then
    raise exception 'Acto firmado: es inmutable; use una adenda (%).', tg_table_name;
  end if;

  if new.status = 'firmado' then
    select ph.rethus into v_rethus
    from public.physicians ph join public.profiles p on p.id = ph.id
    where ph.id = auth.uid() and ph.active and p.role = 'physician';
    if v_rethus is null then
      raise exception 'Solo un médico activo con ReTHUS firma.';
    end if;
    if new.physician_id <> auth.uid() then
      raise exception 'Firma el médico autor del acto.';
    end if;
    new.signed_by := auth.uid();
    new.signed_rethus := v_rethus;
    new.signed_at := now();
  else
    new.signed_by := null;
    new.signed_rethus := null;
    new.signed_at := null;
  end if;
  return new;
end;
$$;

create trigger sign_encounters before insert or update or delete on public.encounters for each row execute function public.enforce_signature();
create trigger sign_addenda before insert or update or delete on public.encounter_addenda for each row execute function public.enforce_signature();
create trigger sign_lab_orders before insert or update or delete on public.lab_orders for each row execute function public.enforce_signature();
create trigger sign_lab_readings before insert or update or delete on public.lab_readings for each row execute function public.enforce_signature();
create trigger sign_prescriptions before insert or update or delete on public.prescriptions for each row execute function public.enforce_signature();

-- La adenda solo se agrega a una nota FIRMADA.
create or replace function public.addendum_requires_signed()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if not exists (select 1 from public.encounters e where e.id = new.encounter_id and e.status = 'firmado' and e.patient_id = new.patient_id) then
    raise exception 'La adenda va sobre una nota firmada del mismo paciente.';
  end if;
  return new;
end;
$$;
create trigger addendum_requires_signed before insert on public.encounter_addenda for each row execute function public.addendum_requires_signed();

-- GLP-1 (TAS-P04): la fórmula NO se firma si el checklist no está completo.
-- Espejo SQL de lib/protocolos/p04.ts → bloqueosFormulaGlp1.
create or replace function public.glp1_checklist_ok(c jsonb)
returns boolean language sql immutable
as $$
  select c is not null
    and jsonb_array_length(coalesce(c -> 'indicacion', '[]'::jsonb)) > 0
    and (select count(*) from jsonb_each_text(coalesce(c -> 'contraindicaciones', '{}'::jsonb))) >= 4
    and not exists (select 1 from jsonb_each_text(coalesce(c -> 'contraindicaciones', '{}'::jsonb)) x where x.value <> 'descartada')
    and not exists (
      select 1 from jsonb_each(coalesce(c -> 'precauciones', '{}'::jsonb)) p
      where (p.value ->> 'presente')::boolean and length(trim(coalesce(p.value ->> 'nota', ''))) < 10
    )
    and (
      not exists (select 1 from jsonb_each_text(coalesce(c -> 'lineaBase', '{}'::jsonb)) l where l.value <> 'true')
      and (select count(*) from jsonb_each_text(coalesce(c -> 'lineaBase', '{}'::jsonb))) >= 5
      or length(trim(coalesce(c ->> 'motivoSinLineaBase', ''))) >= 10
    )
$$;

create or replace function public.prescription_glp1_gate()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.status = 'firmado' and new.is_glp1 and not public.glp1_checklist_ok(new.glp1_checklist) then
    raise exception 'Fórmula GLP-1 bloqueada: checklist TAS-P04 incompleto (contraindicaciones sin descartar, precauciones sin nota o línea base sin motivo).';
  end if;
  return new;
end;
$$;
create trigger prescription_glp1_gate before insert or update on public.prescriptions for each row execute function public.prescription_glp1_gate();

-- Un resultado que ya entró en una lectura firmada no se toca.
create or replace function public.protect_read_results()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if exists (select 1 from public.lab_readings r where r.id = old.reading_id and r.status = 'firmado') then
    raise exception 'Resultado incluido en una lectura firmada: inmutable.';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
create trigger protect_read_results before update or delete on public.lab_results for each row execute function public.protect_read_results();

-- Aviso SIN PHI al paciente cuando se firma algo que le llega.
create or replace function public.notify_on_sign()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.status = 'firmado' and (tg_op = 'INSERT' or old.status <> 'firmado') then
    perform public.enqueue_update_notice(new.patient_id,
      case tg_table_name when 'lab_readings' then '/m/resultados' when 'prescriptions' then '/m/plan' else '/m' end);
  end if;
  return null;
end;
$$;
create trigger notify_lab_orders after insert or update on public.lab_orders for each row execute function public.notify_on_sign();
create trigger notify_lab_readings after insert or update on public.lab_readings for each row execute function public.notify_on_sign();
create trigger notify_prescriptions after insert or update on public.prescriptions for each row execute function public.notify_on_sign();

revoke execute on function public.enforce_signature() from public, anon, authenticated;
revoke execute on function public.addendum_requires_signed() from public, anon, authenticated;
revoke execute on function public.prescription_glp1_gate() from public, anon, authenticated;
revoke execute on function public.protect_read_results() from public, anon, authenticated;
revoke execute on function public.notify_on_sign() from public, anon, authenticated;

-- ── RLS ──────────────────────────────────────────────────────────────────────────
alter table public.encounters enable row level security;
alter table public.encounter_addenda enable row level security;
alter table public.lab_orders enable row level security;
alter table public.lab_readings enable row level security;
alter table public.lab_results enable row level security;
alter table public.prescriptions enable row level security;

-- Médico del equipo de cuidado: lee todo lo clínico del paciente; escribe como autor.
create policy enc_phys_select on public.encounters for select to authenticated using (public.is_physician_of(patient_id));
create policy enc_phys_insert on public.encounters for insert to authenticated with check (physician_id = auth.uid() and public.is_physician_of(patient_id));
create policy enc_phys_update on public.encounters for update to authenticated using (physician_id = auth.uid() and public.is_physician_of(patient_id)) with check (physician_id = auth.uid());
create policy enc_phys_delete on public.encounters for delete to authenticated using (physician_id = auth.uid() and status = 'borrador');

create policy add_phys_select on public.encounter_addenda for select to authenticated using (public.is_physician_of(patient_id));
create policy add_phys_insert on public.encounter_addenda for insert to authenticated with check (physician_id = auth.uid() and public.is_physician_of(patient_id));

create policy ord_phys_select on public.lab_orders for select to authenticated using (public.is_physician_of(patient_id));
create policy ord_phys_insert on public.lab_orders for insert to authenticated with check (physician_id = auth.uid() and public.is_physician_of(patient_id));
create policy ord_phys_update on public.lab_orders for update to authenticated using (physician_id = auth.uid()) with check (physician_id = auth.uid());
create policy ord_phys_delete on public.lab_orders for delete to authenticated using (physician_id = auth.uid() and status = 'borrador');
create policy ord_patient_select on public.lab_orders for select to authenticated using (patient_id = auth.uid() and status = 'firmado');

create policy rd_phys_select on public.lab_readings for select to authenticated using (public.is_physician_of(patient_id));
create policy rd_phys_insert on public.lab_readings for insert to authenticated with check (physician_id = auth.uid() and public.is_physician_of(patient_id));
create policy rd_phys_update on public.lab_readings for update to authenticated using (physician_id = auth.uid()) with check (physician_id = auth.uid());
create policy rd_phys_delete on public.lab_readings for delete to authenticated using (physician_id = auth.uid() and status = 'borrador');
create policy rd_patient_select on public.lab_readings for select to authenticated using (patient_id = auth.uid() and status = 'firmado');

create policy res_phys_select on public.lab_results for select to authenticated using (public.is_physician_of(patient_id));
create policy res_phys_insert on public.lab_results for insert to authenticated with check (entered_by = auth.uid() and public.is_physician_of(patient_id));
create policy res_phys_update on public.lab_results for update to authenticated using (public.is_physician_of(patient_id));
create policy res_phys_delete on public.lab_results for delete to authenticated using (public.is_physician_of(patient_id));
-- TAS-P03 regla 3 + pregunta 2 (abierta): el paciente ve un resultado SOLO dentro de una lectura firmada.
create policy res_patient_select on public.lab_results for select to authenticated using (
  patient_id = auth.uid()
  and exists (select 1 from public.lab_readings r where r.id = lab_results.reading_id and r.status = 'firmado')
);

create policy rx_phys_select on public.prescriptions for select to authenticated using (public.is_physician_of(patient_id));
create policy rx_phys_insert on public.prescriptions for insert to authenticated with check (physician_id = auth.uid() and public.is_physician_of(patient_id));
create policy rx_phys_update on public.prescriptions for update to authenticated using (physician_id = auth.uid()) with check (physician_id = auth.uid());
create policy rx_phys_delete on public.prescriptions for delete to authenticated using (physician_id = auth.uid() and status = 'borrador');
create policy rx_patient_select on public.prescriptions for select to authenticated using (patient_id = auth.uid() and status = 'firmado');
