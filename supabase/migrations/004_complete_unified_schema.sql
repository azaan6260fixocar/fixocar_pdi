-- =============================================================================
-- BayCheck PDI — Complete Unified Supabase Database Migration
-- (Combines Core Inspections, Customers, Requests, Multi-Role Profiles, Vehicles,
--  Credential Audits, Triggers, RLS Policies & Storage Buckets)
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Reusable updated_at Trigger Function
-- -----------------------------------------------------------------------------
create or replace function public.set_pdi_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. Core Inspections & Panels Hierarchy
-- -----------------------------------------------------------------------------
create table if not exists public.pdi_inspections (
  id uuid primary key default gen_random_uuid(),
  session_id text not null unique,
  technician_id text,
  customer_name text not null,
  customer_phone text not null,
  dealership_or_location text not null,
  vehicle_make text not null,
  vehicle_model text not null,
  vehicle_variant text not null,
  vehicle_vin text not null,
  vehicle_color text not null,
  odometer_km integer not null default 0 check (odometer_km >= 0),
  powertrain text not null check (powertrain in ('ICE', 'AMT', 'EV')),
  vin_odometer_photo_path text,
  tool_checks jsonb not null default '{}'::jsonb,
  baseline_battery_volts numeric(4, 2)
    check (baseline_battery_volts is null or (baseline_battery_volts >= 6.0 and baseline_battery_volts <= 18.0)),
  health_score integer
    check (health_score is null or (health_score >= 0 and health_score <= 100)),
  verdict text,
  app_version text,
  status text not null default 'draft'
    check (status in ('draft', 'completed', 'synced')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pdi_panel_captures (
  id uuid primary key default gen_random_uuid(),
  inspection_id uuid not null
    references public.pdi_inspections (id) on delete cascade,
  panel_key text not null,
  panel_group text not null,
  status text not null default 'pending'
    check (status in ('pending', 'clean', 'flagged')),
  photo_paths jsonb not null default '[]'::jsonb,
  video_path text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_pdi_panel_captures_inspection_panel unique (inspection_id, panel_key)
);

create table if not exists public.pdi_imperfections (
  id uuid primary key default gen_random_uuid(),
  inspection_id uuid not null
    references public.pdi_inspections (id) on delete cascade,
  panel_capture_id uuid not null
    references public.pdi_panel_captures (id) on delete cascade,
  photo_path text,
  pin_number integer not null default 1 check (pin_number >= 1),
  defect_type text not null check (
    defect_type in ('dent', 'scratch', 'paint_blemish', 'chip_crack', 'panel_gap', 'underbody_scrape')
  ),
  severity text not null check (severity in ('minor', 'moderate', 'major')),
  nx double precision not null check (nx >= 0.0 and nx <= 1.0),
  ny double precision not null check (ny >= 0.0 and ny <= 1.0),
  nw double precision check (nw is null or (nw >= 0.0 and nw <= 1.0)),
  nh double precision check (nh is null or (nh >= 0.0 and nh <= 1.0)),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pdi_instrument_readings (
  id uuid primary key default gen_random_uuid(),
  inspection_id uuid not null unique
    references public.pdi_inspections (id) on delete cascade,
  paint_readings jsonb not null default '{}'::jsonb,
  tyre_readings jsonb not null default '{}'::jsonb,
  battery_resting_v numeric(4, 2),
  battery_health_pct numeric(5, 2)
    check (battery_health_pct is null or (battery_health_pct >= 0.0 and battery_health_pct <= 100.0)),
  charging_v numeric(4, 2),
  obd_clean boolean not null default false,
  obd_dtcs jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pdi_road_trial_audio (
  id uuid primary key default gen_random_uuid(),
  inspection_id uuid not null unique
    references public.pdi_inspections (id) on delete cascade,
  audio_path text,
  duration_sec integer not null default 0 check (duration_sec >= 0),
  driving_prompts jsonb not null default '{}'::jsonb,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pdi_audio_events (
  id uuid primary key default gen_random_uuid(),
  inspection_id uuid not null
    references public.pdi_inspections (id) on delete cascade,
  road_trial_audio_id uuid not null
    references public.pdi_road_trial_audio (id) on delete cascade,
  timestamp_sec double precision not null check (timestamp_sec >= 0.0),
  event_label text not null,
  severity text not null default 'minor'
    check (severity in ('minor', 'moderate', 'major')),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 3. Customers & Allotted PDI Requests
-- -----------------------------------------------------------------------------
create table if not exists public.pdi_customers (
  id uuid primary key default gen_random_uuid(),
  customer_code text not null unique,
  full_name text not null,
  email text not null,
  phone text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_pdi_customers_email check (position('@' in email) > 1)
);

create table if not exists public.pdi_requests (
  id uuid primary key default gen_random_uuid(),
  pdi_code text not null unique,
  customer_id uuid not null
    references public.pdi_customers (id) on delete restrict,
  technician_id text,
  technician_email text,
  dealership_or_location text not null,
  scheduled_at timestamptz not null default now(),
  vehicle_make text not null,
  vehicle_model text not null,
  vehicle_variant text not null,
  vehicle_color text not null,
  vehicle_vin text not null,
  odometer_km integer not null default 0 check (odometer_km >= 0),
  powertrain text not null check (powertrain in ('ICE', 'AMT', 'EV')),
  status text not null default 'requested'
    check (status in ('requested', 'accepted', 'assigned', 'in_progress', 'completed', 'rejected', 'cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 4. Multi-Role User Profiles & Customer Vehicles
-- -----------------------------------------------------------------------------
create table if not exists public.user_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'customer'
    check (role in ('customer', 'technician', 'inspector', 'manager', 'admin')),
  customer_code text unique,
  employee_code text unique,
  full_name text not null,
  email text not null unique,
  phone text not null default '',
  avatar_url text,
  bay_zone text not null default '',
  department text not null default '',
  auth_provider text not null default 'email'
    check (auth_provider in ('email', 'google')),
  is_active boolean not null default true,
  must_reset_password boolean not null default false,
  invite_status text not null default 'active'
    check (invite_status in ('active', 'invited', 'reset_pending', 'suspended')),
  last_credential_action_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_user_profiles_email check (position('@' in email) > 1)
);

create table if not exists public.customer_vehicles (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.user_profiles (id) on delete cascade,
  customer_code text not null,
  make text not null,
  model text not null,
  variant text not null default '',
  color text not null default '',
  vin text not null default '',
  registration_no text not null default '',
  odometer_km integer not null default 0 check (odometer_km >= 0),
  powertrain text not null default 'ICE' check (powertrain in ('ICE', 'AMT', 'EV')),
  dealership_or_location text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Extend pdi_requests & pdi_inspections with user and allotment references
alter table public.pdi_requests
  add column if not exists customer_user_id uuid references public.user_profiles (id) on delete set null,
  add column if not exists vehicle_id uuid references public.customer_vehicles (id) on delete set null,
  add column if not exists assigned_inspector_id uuid references public.user_profiles (id) on delete set null,
  add column if not exists assigned_inspector_name text,
  add column if not exists accepted_by uuid references public.user_profiles (id) on delete set null,
  add column if not exists accepted_at timestamptz,
  add column if not exists allotted_by uuid references public.user_profiles (id) on delete set null,
  add column if not exists allotted_at timestamptz,
  add column if not exists rejection_reason text,
  add column if not exists health_score integer check (health_score is null or (health_score >= 0 and health_score <= 100)),
  add column if not exists verdict text;

alter table public.pdi_inspections
  add column if not exists customer_user_id uuid references public.user_profiles (id) on delete set null,
  add column if not exists pdi_code text,
  add column if not exists pdi_request_id uuid references public.pdi_requests (id) on delete set null,
  add column if not exists customer_id uuid references public.pdi_customers (id) on delete set null,
  add column if not exists customer_code text,
  add column if not exists customer_email text;

-- 5. Admin Credential Audit Log
create table if not exists public.employee_credential_audit (
  id uuid primary key default gen_random_uuid(),
  target_user_id uuid not null references public.user_profiles (id) on delete cascade,
  performed_by uuid references public.user_profiles (id) on delete set null,
  action_type text not null
    check (action_type in (
      'created_employee',
      'role_changed',
      'password_reset_sent',
      'force_password_rotation',
      'account_suspended',
      'account_reactivated',
      'profile_updated'
    )),
  summary text not null,
  created_at timestamptz not null default now()
);

-- 6. Auto-Provision Profile Trigger on Auth Signup / Google OAuth
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
  v_full_name text;
  v_phone text;
  v_avatar text;
  v_provider text;
  v_customer_code text;
begin
  v_email := lower(coalesce(new.email, ''));
  v_full_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(v_email, '@', 1),
    'Customer'
  );
  v_phone := coalesce(trim(new.raw_user_meta_data ->> 'phone'), '');
  v_avatar := nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), '');
  v_provider := case
    when coalesce(new.raw_app_meta_data ->> 'provider', '') = 'google' then 'google'
    else 'email'
  end;
  v_customer_code := 'CUST-' || lpad((abs(hashtext(new.id::text)) % 90000 + 10000)::text, 5, '0');

  insert into public.user_profiles (
    id, role, customer_code, full_name, email, phone, avatar_url, auth_provider, is_active
  )
  values (
    new.id, 'customer', v_customer_code, v_full_name, v_email, v_phone, v_avatar, v_provider, true
  )
  on conflict (id) do update set
    full_name = excluded.full_name,
    avatar_url = coalesce(excluded.avatar_url, public.user_profiles.avatar_url),
    auth_provider = excluded.auth_provider;

  insert into public.pdi_customers (customer_code, full_name, email, phone)
  values (v_customer_code, v_full_name, v_email, coalesce(nullif(v_phone, ''), 'Pending'))
  on conflict (customer_code) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- 7. Role Helper & RLS
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.user_profiles
  where id = auth.uid() and is_active = true
  limit 1;
$$;

alter table public.user_profiles enable row level security;
alter table public.customer_vehicles enable row level security;
alter table public.employee_credential_audit enable row level security;
alter table public.pdi_requests enable row level security;
alter table public.pdi_customers enable row level security;

drop policy if exists "user_profiles_select" on public.user_profiles;
create policy "user_profiles_select" on public.user_profiles for select to authenticated
  using (id = auth.uid() or public.current_user_role() in ('manager', 'admin'));

drop policy if exists "customer_vehicles_owner_all" on public.customer_vehicles;
create policy "customer_vehicles_owner_all" on public.customer_vehicles for all to authenticated
  using (owner_user_id = auth.uid() or public.current_user_role() = 'admin')
  with check (owner_user_id = auth.uid() or public.current_user_role() = 'admin');

drop policy if exists "pdi_requests_customer_select" on public.pdi_requests;
create policy "pdi_requests_customer_select" on public.pdi_requests for select to authenticated
  using (customer_user_id = auth.uid());

drop policy if exists "pdi_requests_manager_admin_all" on public.pdi_requests;
create policy "pdi_requests_manager_admin_all" on public.pdi_requests for all to authenticated
  using (public.current_user_role() in ('manager', 'admin'))
  with check (public.current_user_role() in ('manager', 'admin'));
