-- ═══════════════════════════════════════════════════════════════════════════════
-- 0001 · BASE: perfiles, roles, médicos, equipo de cuidado y traza de acceso.
-- The Age Society. Staging con datos sintéticos. NO se auto-aplica a producción.
-- Regla: RLS en TODAS las tablas. Un paciente solo ve lo suyo; el médico ve a SUS
-- pacientes; toda lectura de una historia queda en access_logs.
-- ═══════════════════════════════════════════════════════════════════════════════

create type public.app_role as enum ('patient', 'physician', 'staff', 'admin');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'patient',
  full_name text,
  birth_date date,
  sex text check (sex in ('m', 'f', 'na')),
  phone text,
  created_at timestamptz not null default now()
);
comment on table public.profiles is 'Un perfil por usuario. El rol lo asigna un admin; el registro siempre crea patient.';

create table public.physicians (
  id uuid primary key references public.profiles (id) on delete cascade,
  rethus text not null check (length(trim(rethus)) > 0),
  specialty text,
  signature_name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
comment on table public.physicians is 'Médicos habilitados para firmar. Sin ReTHUS no hay firma.';

-- Equipo de cuidado: qué médico atiende a qué paciente.
create table public.care_team (
  patient_id uuid not null references public.profiles (id) on delete cascade,
  physician_id uuid not null references public.physicians (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (patient_id, physician_id)
);

create table public.access_logs (
  id bigint generated always as identity primary key,
  actor_id uuid not null,
  patient_id uuid not null,
  resource text not null,
  action text not null default 'read',
  at timestamptz not null default now()
);
comment on table public.access_logs is 'Quién leyó qué historia y cuándo. Solo inserción (vía log_access); solo admin lee.';

-- ── Funciones de ayuda para RLS (security definer: leen sin recursión de políticas) ──
create or replace function public.current_app_role()
returns public.app_role
language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false) $$;

create or replace function public.is_staff_or_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select coalesce((select role in ('staff', 'admin') from public.profiles where id = auth.uid()), false) $$;

create or replace function public.is_active_physician()
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.physicians ph join public.profiles p on p.id = ph.id
    where ph.id = auth.uid() and ph.active and p.role = 'physician'
  )
$$;

-- ¿El usuario actual es médico activo de este paciente?
create or replace function public.is_physician_of(p_patient uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select public.is_active_physician() and exists (
    select 1 from public.care_team ct where ct.patient_id = p_patient and ct.physician_id = auth.uid()
  )
$$;

-- Registro de acceso a historia. El actor es SIEMPRE auth.uid(): no se puede falsificar.
create or replace function public.log_access(p_patient uuid, p_resource text, p_action text default 'read')
returns void language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'log_access requiere sesión';
  end if;
  insert into public.access_logs (actor_id, patient_id, resource, action) values (auth.uid(), p_patient, p_resource, p_action);
end;
$$;

-- Perfil automático al registrarse: SIEMPRE patient. El rol no viene del cliente.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name)
  values (new.id, 'patient', nullif(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Un usuario no puede cambiarse el rol a sí mismo (ni nadie salvo admin).
create or replace function public.protect_profile_role()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.role is distinct from old.role and not public.is_admin() and auth.uid() is not null then
    raise exception 'Solo un administrador cambia roles';
  end if;
  return new;
end;
$$;

create trigger protect_profile_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

-- ── RLS ──────────────────────────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.physicians enable row level security;
alter table public.care_team enable row level security;
alter table public.access_logs enable row level security;

-- profiles
create policy profiles_self_select on public.profiles for select using (id = auth.uid());
create policy profiles_physician_select on public.profiles for select using (public.is_physician_of(id));
create policy profiles_staff_select on public.profiles for select using (public.is_staff_or_admin());
-- Todos los autenticados ven los perfiles de médicos (nombre en la agenda y en la firma).
create policy profiles_physicians_public on public.profiles for select to authenticated
  using (exists (select 1 from public.physicians ph where ph.id = profiles.id and ph.active));
create policy profiles_self_update on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_admin_update on public.profiles for update using (public.is_admin());

-- physicians: visibles para usuarios autenticados (nombre, ReTHUS: datos de la firma).
create policy physicians_read on public.physicians for select to authenticated using (true);
create policy physicians_admin_write on public.physicians for all using (public.is_admin()) with check (public.is_admin());

-- care_team
create policy care_team_patient on public.care_team for select using (patient_id = auth.uid());
create policy care_team_physician on public.care_team for select using (physician_id = auth.uid());
create policy care_team_staff on public.care_team for select using (public.is_staff_or_admin());
create policy care_team_staff_write on public.care_team for insert with check (public.is_staff_or_admin());
create policy care_team_admin_delete on public.care_team for delete using (public.is_admin());

-- access_logs: nadie inserta directo (solo log_access); solo admin lee; nadie edita ni borra.
create policy access_logs_admin_read on public.access_logs for select using (public.is_admin());

revoke all on public.access_logs from anon, authenticated;
grant select on public.access_logs to authenticated;
revoke execute on function public.log_access(uuid, text, text) from public, anon;
grant execute on function public.log_access(uuid, text, text) to authenticated;
