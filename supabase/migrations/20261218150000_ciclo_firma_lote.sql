-- ═══════════════════════════════════════════════════════════════════════════════
-- 0009 · CICLO SEMANAL (etapa 6, entrega 4): borrador del viernes, nota del entrenador,
-- firma por lote del médico y entrega el sábado 8:00 a. m.
-- ═══════════════════════════════════════════════════════════════════════════════

-- El plan de una semana del ciclo: cuál semana cubre y cuándo sale al grupo.
alter table public.care_plans add column cycle_week_of date;
alter table public.care_plans add column deliver_at timestamptz;
create unique index care_plans_cycle_week on public.care_plans (patient_id, cycle_week_of) where cycle_week_of is not null;

-- El PDF se encola para la hora de entrega del plan (el sábado), no para cuando se firma.
create or replace function public.enqueue_plan_document()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  v_deliver timestamptz;
begin
  if public.has_whatsapp_consent(new.patient_id) then
    select deliver_at into v_deliver from public.care_plans where id = new.care_plan_id;
    insert into public.whatsapp_outbox (patient_id, kind, plan_document_id, created_by, send_after)
    values (new.patient_id, case new.kind when 'nutricion' then 'plan_nutricion_pdf' else 'plan_ejercicio_pdf' end,
            new.id, new.created_by, greatest(now(), coalesce(v_deliver, now())));
  end if;
  return null;
end;
$$;
revoke execute on function public.enqueue_plan_document() from public, anon, authenticated;

-- Nota del entrenador para el médico sobre la semana (cómo entrenó, qué cambiaría).
-- Interna: no va por WhatsApp. La leen el médico tratante y el entrenador que la escribió.
create table public.trainer_notes (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete cascade,
  week_of date not null,
  trainer_id uuid not null default auth.uid() references public.trainers (id) on delete cascade,
  note text not null check (length(trim(note)) between 3 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (patient_id, week_of, trainer_id)
);
alter table public.trainer_notes enable row level security;
create policy tn_trainer_select on public.trainer_notes for select to authenticated using (trainer_id = auth.uid() and public.is_trainer_of(patient_id));
create policy tn_trainer_insert on public.trainer_notes for insert to authenticated with check (trainer_id = auth.uid() and public.is_trainer_of(patient_id));
create policy tn_trainer_update on public.trainer_notes for update to authenticated
  using (trainer_id = auth.uid() and public.is_trainer_of(patient_id)) with check (trainer_id = auth.uid() and public.is_trainer_of(patient_id));
create policy tn_physician_select on public.trainer_notes for select to authenticated using (public.is_physician_of(patient_id));
