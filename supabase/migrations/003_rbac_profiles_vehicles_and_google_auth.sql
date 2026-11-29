-- =============================================================================
-- BayCheck PDI — Multi-Role User Profiles, Customer Vehicles, Dispatch Workflow
--                & Google Sign-In / Credential Management Schema
-- Migration: 003_rbac_profiles_vehicles_and_google_auth.sql
-- =============================================================================
-- Roles supported:
--   • customer   — Signs up/logs in (Email or Google), adds vehicles, requests
--                  PDIs, tracks status, and views own completed PDI reports.
--   • inspector  — Views allotted PDI requests, executes 5-step inspections.
--   • technician — Field technician role with allotted PDI execution access.
--   • manager    — Accepts/declines incoming customer PDI requests & allots
--                  accepted requests to inspectors/technicians.
--   • admin      — Full control over user profiles, employees, roles,
--                  credential reset/rotation audit, vehicles, and reports.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Unified User Profiles Table (linked 1:1 to auth.users)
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

create index if not exists idx_user_profiles_role_active
  on public.user_profiles (role, is_active);
create index if not exists idx_user_profiles_email_lower
  on public.user_profiles (lower(email));

-- -----------------------------------------------------------------------------
-- 2. Customer Vehicles Registry
-- -----------------------------------------------------------------------------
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

create index if not exists idx_customer_vehicles_owner
  on public.customer_vehicles (owner_user_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 3. Extend pdi_requests for Customer Request -> Manager Accept -> Inspector Allot
-- -----------------------------------------------------------------------------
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

-- Allow technician_id to be nullable while a request is still 'requested' or 'accepted'
alter table public.pdi_requests
  alter column technician_id drop not null;

-- Upgrade status check constraint to support full multi-role workflow
alter table public.pdi_requests
  drop constraint if exists pdi_requests_status_check;

alter table public.pdi_requests
  add constraint pdi_requests_status_check
  check (status in ('requested', 'accepted', 'assigned', 'in_progress', 'completed', 'rejected', 'cancelled'));

create index if not exists idx_pdi_requests_customer_user
  on public.pdi_requests (customer_user_id, created_at desc);
create index if not exists idx_pdi_requests_assigned_inspector
  on public.pdi_requests (assigned_inspector_id, status);
create index if not exists idx_pdi_requests_status_queue
  on public.pdi_requests (status, scheduled_at asc);

-- Link inspections to customer_user_id for fast customer report queries
alter table public.pdi_inspections
  add column if not exists customer_user_id uuid references public.user_profiles (id) on delete set null;

create index if not exists idx_pdi_inspections_customer_user
  on public.pdi_inspections (customer_user_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 4. Admin Credential & Access Audit Log (Never stores plaintext passwords)
-- -----------------------------------------------------------------------------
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

create index if not exists idx_credential_audit_target
  on public.employee_credential_audit (target_user_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 5. Updated-at Triggers
-- -----------------------------------------------------------------------------
drop trigger if exists trg_user_profiles_updated_at on public.user_profiles;
create trigger trg_user_profiles_updated_at
  before update on public.user_profiles
  for each row execute function public.set_pdi_updated_at();

drop trigger if exists trg_customer_vehicles_updated_at on public.customer_vehicles;
create trigger trg_customer_vehicles_updated_at
  before update on public.customer_vehicles
  for each row execute function public.set_pdi_updated_at();

-- -----------------------------------------------------------------------------
-- 6. Auto-Provision Profile on Email Sign-Up or Google OAuth Sign-In
-- -----------------------------------------------------------------------------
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

  -- Always default self-registered users to 'customer'. Elevated roles
  -- (inspector, technician, manager, admin) can only be assigned by an Admin.
  insert into public.user_profiles (
    id,
    role,
    customer_code,
    full_name,
    email,
    phone,
    avatar_url,
    auth_provider,
    is_active
  )
  values (
    new.id,
    'customer',
    v_customer_code,
    v_full_name,
    v_email,
    v_phone,
    v_avatar,
    v_provider,
    true
  )
  on conflict (id) do update set
    full_name = excluded.full_name,
    avatar_url = coalesce(excluded.avatar_url, public.user_profiles.avatar_url),
    auth_provider = excluded.auth_provider;

  -- Keep pdi_customers synchronized for PDI request foreign keys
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

-- -----------------------------------------------------------------------------
-- 7. Non-Recursive RBAC Role Helper
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
-- 8. Row Level Security (RLS) Policies by Role
-- -----------------------------------------------------------------------------
alter table public.user_profiles enable row level security;
alter table public.customer_vehicles enable row level security;
alter table public.employee_credential_audit enable row level security;

-- user_profiles:
--   • Users read their own profile
--   • Managers & Admins read all profiles (Managers need inspector directory)
--   • Users update only non-privileged fields on their own profile (role/is_active locked)
--   • Admins have full read/write management
drop policy if exists "user_profiles_select" on public.user_profiles;
create policy "user_profiles_select"
  on public.user_profiles
  for select
  to authenticated
  using (
    id = auth.uid()
    or public.current_user_role() in ('manager', 'admin')
  );

drop policy if exists "user_profiles_self_update" on public.user_profiles;
create policy "user_profiles_self_update"
  on public.user_profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = public.current_user_role()
    and is_active = true
  );

drop policy if exists "user_profiles_admin_all" on public.user_profiles;
create policy "user_profiles_admin_all"
  on public.user_profiles
  for all
  to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- customer_vehicles:
--   • Customers manage their own vehicles
--   • Managers, Inspectors, Technicians, Admins can view vehicles for PDI work
drop policy if exists "customer_vehicles_owner_all" on public.customer_vehicles;
create policy "customer_vehicles_owner_all"
  on public.customer_vehicles
  for all
  to authenticated
  using (owner_user_id = auth.uid() or public.current_user_role() = 'admin')
  with check (owner_user_id = auth.uid() or public.current_user_role() = 'admin');

drop policy if exists "customer_vehicles_staff_read" on public.customer_vehicles;
create policy "customer_vehicles_staff_read"
  on public.customer_vehicles
  for select
  to authenticated
  using (public.current_user_role() in ('inspector', 'technician', 'manager', 'admin'));

-- pdi_requests:
--   • Customers create requests (status='requested') and view their own requests
--   • Inspectors / Technicians view & update requests allotted to them
--   • Managers & Admins view, accept, reject, and allot all requests
drop policy if exists "technician_manage_allotted_pdi_requests" on public.pdi_requests;

drop policy if exists "pdi_requests_customer_select" on public.pdi_requests;
create policy "pdi_requests_customer_select"
  on public.pdi_requests
  for select
  to authenticated
  using (customer_user_id = auth.uid());

drop policy if exists "pdi_requests_customer_insert" on public.pdi_requests;
create policy "pdi_requests_customer_insert"
  on public.pdi_requests
  for insert
  to authenticated
  with check (
    customer_user_id = auth.uid()
    and status = 'requested'
  );

drop policy if exists "pdi_requests_inspector_allotted" on public.pdi_requests;
create policy "pdi_requests_inspector_allotted"
  on public.pdi_requests
  for all
  to authenticated
  using (
    public.current_user_role() in ('inspector', 'technician')
    and (
      assigned_inspector_id = auth.uid()
      or technician_id = auth.uid()::text
      or lower(coalesce(technician_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  )
  with check (
    public.current_user_role() in ('inspector', 'technician')
    and (
      assigned_inspector_id = auth.uid()
      or technician_id = auth.uid()::text
      or lower(coalesce(technician_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  );

drop policy if exists "pdi_requests_manager_admin_all" on public.pdi_requests;
create policy "pdi_requests_manager_admin_all"
  on public.pdi_requests
  for all
  to authenticated
  using (public.current_user_role() in ('manager', 'admin'))
  with check (public.current_user_role() in ('manager', 'admin'));

-- pdi_inspections: allow customers to read their own completed inspection reports
drop policy if exists "pdi_inspections_customer_read_own" on public.pdi_inspections;
create policy "pdi_inspections_customer_read_own"
  on public.pdi_inspections
  for select
  to authenticated
  using (
    customer_user_id = auth.uid()
    or lower(coalesce(customer_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

-- employee_credential_audit: strictly Admin-only
drop policy if exists "credential_audit_admin_all" on public.employee_credential_audit;
create policy "credential_audit_admin_all"
  on public.employee_credential_audit
  for all
  to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');
