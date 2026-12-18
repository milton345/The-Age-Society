-- ═══════════════════════════════════════════════════════════════════════════════
-- 0008 · CICLO SEMANAL (etapa 6, entrega 3): cuestionario sin duplicados, resumen
-- semanal para el médico y alertas inmediatas desde el grupo.
-- ═══════════════════════════════════════════════════════════════════════════════

-- Un envío programado (p. ej., el cuestionario del jueves) no se repite la misma semana.
alter table public.whatsapp_outbox add column dedupe_key text;
create unique index whatsapp_outbox_dedupe on public.whatsapp_outbox (dedupe_key) where dedupe_key is not null;

-- Resumen semanal por paciente: lo arma un resumidor (hoy, reglas) y lo lee SOLO el médico
-- tratante (trae escalas de ánimo y posibles alarmas: es clínico).
create table public.weekly_digests (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete cascade,
  week_of date not null,
  generator text not null,
  summary jsonb not null,
  review_today boolean not null default false,
  created_at timestamptz not null default now(),
  unique (patient_id, week_of, generator)
);
create index weekly_digests_week on public.weekly_digests (week_of desc, review_today desc);
alter table public.weekly_digests enable row level security;
create policy wd_physician on public.weekly_digests for select to authenticated using (public.is_physician_of(patient_id));
-- Sin escritura desde el cliente: lo escribe el ciclo (service role).

-- Alertas inmediatas desde el grupo: una frase del PACIENTE que sugiere una alarma urgente
-- (o autolesión) entra a la cola de alertas del médico con el SLA del catálogo. No espera
-- al viernes. El paciente no queda diagnosticado: el médico lee la frase y decide.
alter table public.red_flag_events add column inbound_id uuid references public.whatsapp_inbound (id);

create or replace function public.flag_inbound_message(p_inbound uuid, p_code text)
returns uuid language plpgsql security definer set search_path = public
as $$
declare
  v_msg public.whatsapp_inbound;
  v_cat public.alarm_catalog;
  v_id uuid;
begin
  select * into v_msg from public.whatsapp_inbound where id = p_inbound;
  if not found or v_msg.author_role <> 'paciente' then
    return null;
  end if;
  select * into v_cat from public.alarm_catalog where code = p_code;
  if not found then
    raise exception 'Código de alarma desconocido: %', p_code;
  end if;
  if exists (select 1 from public.red_flag_events where inbound_id = p_inbound and code = p_code) then
    return null;
  end if;
  insert into public.red_flag_events (patient_id, inbound_id, code, level, detected_at, sla_due_at)
  values (v_msg.patient_id, p_inbound, v_cat.code, v_cat.level, now(), now() + make_interval(hours => v_cat.sla_hours))
  returning id into v_id;
  return v_id;
end;
$$;
revoke execute on function public.flag_inbound_message(uuid, text) from public, anon, authenticated;
grant execute on function public.flag_inbound_message(uuid, text) to service_role;
