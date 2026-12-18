-- ═══════════════════════════════════════════════════════════════════════════════
-- 0007 · CANAL DE WHATSAPP (etapa 6, entrega 2): id del mensaje enviado y entrada.
-- El canal real (Meta) no está conectado: conectar el número espera el sí del director.
-- ═══════════════════════════════════════════════════════════════════════════════

alter table public.whatsapp_outbox add column wa_message_id text;

-- Mensajes que llegan del grupo (o del chat 1:1). Texto del paciente, del entrenador o
-- del médico: alimenta el resumen semanal para el médico (entrega 3). Es información,
-- nunca una instrucción para la app.
create table public.whatsapp_inbound (
  id uuid primary key default gen_random_uuid(),
  wa_message_id text not null unique,
  patient_id uuid not null references public.profiles (id) on delete cascade,
  wa_group_id text,
  author_role text not null check (author_role in ('paciente', 'entrenador', 'medico', 'otro')),
  msg_type text not null,
  body text check (body is null or length(body) <= 4000),
  received_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index whatsapp_inbound_patient on public.whatsapp_inbound (patient_id, received_at desc);

create or replace function public.normalize_phone(p text)
returns text language sql immutable
as $$
  select case
    when d ~ '^3[0-9]{9}$' then '57' || d
    when d ~ '^[0-9]{10,15}$' then d
    else null end
  from (select regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g') as d) x
$$;

-- Solo el canal (service role) registra. Devuelve el id guardado, o null si no se guarda:
-- paciente desconocido, número ambiguo o sin autorización vigente.
create or replace function public.register_whatsapp_inbound(
  p_wa_message_id text, p_from text, p_group_id text, p_type text, p_body text, p_received_at timestamptz)
returns uuid language plpgsql security definer set search_path = public
as $$
declare
  v_patient uuid;
  v_from text := public.normalize_phone(p_from);
  v_role text := 'otro';
  v_author uuid;
  v_id uuid;
  n int;
begin
  if p_group_id is not null then
    select patient_id into v_patient from public.whatsapp_groups where wa_group_id = p_group_id and status = 'activo';
  else
    select count(*) into n from public.profiles where role = 'patient' and public.normalize_phone(phone) = v_from;
    if n = 1 then
      select id into v_patient from public.profiles where role = 'patient' and public.normalize_phone(phone) = v_from;
    end if;
  end if;
  if v_patient is null or not public.has_whatsapp_consent(v_patient) then
    return null;
  end if;

  select id into v_author from public.profiles where public.normalize_phone(phone) = v_from limit 1;
  if v_author = v_patient then
    v_role := 'paciente';
  elsif v_author is not null and exists (select 1 from public.trainer_assignments where patient_id = v_patient and trainer_id = v_author) then
    v_role := 'entrenador';
  elsif v_author is not null and exists (select 1 from public.care_team where patient_id = v_patient and physician_id = v_author) then
    v_role := 'medico';
  end if;

  insert into public.whatsapp_inbound (wa_message_id, patient_id, wa_group_id, author_role, msg_type, body, received_at)
  values (p_wa_message_id, v_patient, p_group_id, v_role, coalesce(p_type, 'desconocido'), left(p_body, 4000), p_received_at)
  on conflict (wa_message_id) do nothing
  returning id into v_id;
  return v_id;
end;
$$;
revoke execute on function public.register_whatsapp_inbound(text, text, text, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.register_whatsapp_inbound(text, text, text, text, text, timestamptz) to service_role;

alter table public.whatsapp_inbound enable row level security;
create policy wi_patient on public.whatsapp_inbound for select to authenticated using (patient_id = auth.uid());
create policy wi_physician on public.whatsapp_inbound for select to authenticated using (public.is_physician_of(patient_id));
create policy wi_trainer on public.whatsapp_inbound for select to authenticated using (public.is_trainer_of(patient_id));
-- Nadie inserta, edita ni borra desde el cliente: solo el canal, por la función.
