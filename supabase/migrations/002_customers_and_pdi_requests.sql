-- =============================================================================
-- BayCheck PDI — Customers & Allotted PDI Requests Schema
-- Migration: 002_customers_and_pdi_requests.sql
-- =============================================================================
-- Establishes normalized hierarchy:
--   pdi_customers (unique customer_code -> full_name, email, phone)
--     └── pdi_requests (unique pdi_code -> allotted to technician_id)
--           └── pdi_inspections (linked via pdi_code & customer_id)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Customers Table (Customer ID -> Name, Email, Phone)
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

create index if not exists idx_pdi_customers_email
  on public.pdi_customers (lower(email));
create index if not exists idx_pdi_customers_phone
  on public.pdi_customers (phone);

-- -----------------------------------------------------------------------------
-- 2. Allotted PDI Requests Table (Unique PDI ID -> Customer ID + Technician)
-- -----------------------------------------------------------------------------
create table if not exists public.pdi_requests (
  id uuid primary key default gen_random_uuid(),
  pdi_code text not null unique,
  customer_id uuid not null
    references public.pdi_customers (id) on delete restrict,
  technician_id text not null,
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
  status text not null default 'assigned'
    check (status in ('assigned', 'in_progress', 'completed', 'cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_pdi_requests_technician_status
  on public.pdi_requests (technician_id, status, scheduled_at asc);
create index if not exists idx_pdi_requests_technician_email
  on public.pdi_requests (lower(technician_email), status);
create index if not exists idx_pdi_requests_customer_id
  on public.pdi_requests (customer_id);

-- -----------------------------------------------------------------------------
-- 3. Link pdi_inspections to pdi_requests & pdi_customers
-- -----------------------------------------------------------------------------
alter table public.pdi_inspections
  add column if not exists pdi_code text,
  add column if not exists pdi_request_id uuid references public.pdi_requests (id) on delete set null,
  add column if not exists customer_id uuid references public.pdi_customers (id) on delete set null,
  add column if not exists customer_code text,
  add column if not exists customer_email text;

create index if not exists idx_pdi_inspections_pdi_code
  on public.pdi_inspections (pdi_code);
create index if not exists idx_pdi_inspections_customer_id
  on public.pdi_inspections (customer_id);

-- -----------------------------------------------------------------------------
-- 4. Updated-at Triggers
-- -----------------------------------------------------------------------------
drop trigger if exists trg_pdi_customers_updated_at on public.pdi_customers;
create trigger trg_pdi_customers_updated_at
  before update on public.pdi_customers
  for each row execute function public.set_pdi_updated_at();

drop trigger if exists trg_pdi_requests_updated_at on public.pdi_requests;
create trigger trg_pdi_requests_updated_at
  before update on public.pdi_requests
  for each row execute function public.set_pdi_updated_at();

-- -----------------------------------------------------------------------------
-- 5. Row Level Security (RLS)
-- -----------------------------------------------------------------------------
alter table public.pdi_customers enable row level security;
alter table public.pdi_requests enable row level security;

drop policy if exists "authenticated_manage_pdi_customers" on public.pdi_customers;
create policy "authenticated_manage_pdi_customers"
  on public.pdi_customers
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "technician_manage_allotted_pdi_requests" on public.pdi_requests;
create policy "technician_manage_allotted_pdi_requests"
  on public.pdi_requests
  for all
  to authenticated
  using (
    technician_id = auth.uid()::text
    or lower(coalesce(technician_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
  with check (
    technician_id = auth.uid()::text
    or lower(coalesce(technician_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
