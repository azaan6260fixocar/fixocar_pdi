-- =============================================================================
-- BayCheck PDI — Supabase Postgres Schema, Triggers, RLS & Storage Setup
-- Migration: 001_pdi_schema.sql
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
-- 2. Core Tables
-- -----------------------------------------------------------------------------

-- 2a. pdi_inspections (Step 1 Intake, Tools, Verdict & Sync State)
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

create index if not exists idx_pdi_inspections_technician_id
  on public.pdi_inspections (technician_id);
create index if not exists idx_pdi_inspections_vehicle_vin
  on public.pdi_inspections (vehicle_vin);
create index if not exists idx_pdi_inspections_status_created_at
  on public.pdi_inspections (status, created_at desc);
create index if not exists idx_pdi_inspections_powertrain
  on public.pdi_inspections (powertrain);

-- 2b. pdi_panel_captures (Step 2 — 22 Guided Panels)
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

create index if not exists idx_pdi_panel_captures_inspection_id
  on public.pdi_panel_captures (inspection_id);
create index if not exists idx_pdi_panel_captures_status
  on public.pdi_panel_captures (inspection_id, status);

-- 2c. pdi_imperfections (Step 2 — Normalized 0.0–1.0 Defect Pins for ML Export)
create table if not exists public.pdi_imperfections (
  id uuid primary key default gen_random_uuid(),
  inspection_id uuid not null
    references public.pdi_inspections (id) on delete cascade,
  panel_capture_id uuid not null
    references public.pdi_panel_captures (id) on delete cascade,
  photo_path text,
  pin_number integer not null default 1 check (pin_number >= 1),
  defect_type text not null check (
    defect_type in (
      'dent',
      'scratch',
      'paint_blemish',
      'chip_crack',
      'panel_gap',
      'underbody_scrape'
    )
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

create index if not exists idx_pdi_imperfections_inspection_id
  on public.pdi_imperfections (inspection_id);
create index if not exists idx_pdi_imperfections_panel_capture_id
  on public.pdi_imperfections (panel_capture_id);
create index if not exists idx_pdi_imperfections_defect_severity
  on public.pdi_imperfections (defect_type, severity);

-- 2d. pdi_instrument_readings (Step 3 — Paint Microns, Tyre Matrix, Battery & OBD2)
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

create index if not exists idx_pdi_instrument_readings_inspection_id
  on public.pdi_instrument_readings (inspection_id);

-- 2e. pdi_road_trial_audio (Step 4 — Cabin Acoustic Recording)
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

create index if not exists idx_pdi_road_trial_audio_inspection_id
  on public.pdi_road_trial_audio (inspection_id);

-- 2f. pdi_audio_events (Step 4 — Timestamped Acoustic Event Markers)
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

create index if not exists idx_pdi_audio_events_inspection_id
  on public.pdi_audio_events (inspection_id);
create index if not exists idx_pdi_audio_events_audio_id_timestamp
  on public.pdi_audio_events (road_trial_audio_id, timestamp_sec);

-- -----------------------------------------------------------------------------
-- 3. Attach updated_at Triggers
-- -----------------------------------------------------------------------------
drop trigger if exists trg_pdi_inspections_updated_at on public.pdi_inspections;
create trigger trg_pdi_inspections_updated_at
  before update on public.pdi_inspections
  for each row execute function public.set_pdi_updated_at();

drop trigger if exists trg_pdi_panel_captures_updated_at on public.pdi_panel_captures;
create trigger trg_pdi_panel_captures_updated_at
  before update on public.pdi_panel_captures
  for each row execute function public.set_pdi_updated_at();

drop trigger if exists trg_pdi_imperfections_updated_at on public.pdi_imperfections;
create trigger trg_pdi_imperfections_updated_at
  before update on public.pdi_imperfections
  for each row execute function public.set_pdi_updated_at();

drop trigger if exists trg_pdi_instrument_readings_updated_at on public.pdi_instrument_readings;
create trigger trg_pdi_instrument_readings_updated_at
  before update on public.pdi_instrument_readings
  for each row execute function public.set_pdi_updated_at();

drop trigger if exists trg_pdi_road_trial_audio_updated_at on public.pdi_road_trial_audio;
create trigger trg_pdi_road_trial_audio_updated_at
  before update on public.pdi_road_trial_audio
  for each row execute function public.set_pdi_updated_at();

drop trigger if exists trg_pdi_audio_events_updated_at on public.pdi_audio_events;
create trigger trg_pdi_audio_events_updated_at
  before update on public.pdi_audio_events
  for each row execute function public.set_pdi_updated_at();

-- -----------------------------------------------------------------------------
-- 4. Row Level Security (RLS) Enablement & Baseline Policies
-- -----------------------------------------------------------------------------
-- Baseline policies below require an authenticated Supabase session (`to authenticated`)
-- so unauthenticated internet traffic cannot read or mutate customer PII / inspection data.
--
-- HOW TO TIGHTEN ONCE PER-TECHNICIAN AUTH IS ENABLED:
--   1. Store `auth.uid()::text` in `pdi_inspections.technician_id`.
--   2. Replace the baseline policies below with owner-scoped policies, e.g.:
--
--      drop policy if exists "authenticated_manage_pdi_inspections" on public.pdi_inspections;
--      create policy "technician_own_inspections"
--        on public.pdi_inspections
--        for all
--        to authenticated
--        using (technician_id = auth.uid()::text)
--        with check (technician_id = auth.uid()::text);
--
--      -- For child tables (e.g. pdi_panel_captures, pdi_imperfections, etc.):
--      create policy "technician_own_panel_captures"
--        on public.pdi_panel_captures
--        for all
--        to authenticated
--        using (
--          exists (
--            select 1 from public.pdi_inspections i
--            where i.id = pdi_panel_captures.inspection_id
--              and i.technician_id = auth.uid()::text
--          )
--        )
--        with check (
--          exists (
--            select 1 from public.pdi_inspections i
--            where i.id = pdi_panel_captures.inspection_id
--              and i.technician_id = auth.uid()::text
--          )
--        );
--
--   3. Optionally grant read-all to supervisor/admin JWT custom claims:
--      `or (auth.jwt() ->> 'role') = 'pdi_supervisor'`.
-- -----------------------------------------------------------------------------

alter table public.pdi_inspections enable row level security;
alter table public.pdi_panel_captures enable row level security;
alter table public.pdi_imperfections enable row level security;
alter table public.pdi_instrument_readings enable row level security;
alter table public.pdi_road_trial_audio enable row level security;
alter table public.pdi_audio_events enable row level security;

-- Baseline authenticated policies (idempotent via drop-if-exists)
drop policy if exists "authenticated_manage_pdi_inspections" on public.pdi_inspections;
create policy "authenticated_manage_pdi_inspections"
  on public.pdi_inspections
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "authenticated_manage_pdi_panel_captures" on public.pdi_panel_captures;
create policy "authenticated_manage_pdi_panel_captures"
  on public.pdi_panel_captures
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "authenticated_manage_pdi_imperfections" on public.pdi_imperfections;
create policy "authenticated_manage_pdi_imperfections"
  on public.pdi_imperfections
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "authenticated_manage_pdi_instrument_readings" on public.pdi_instrument_readings;
create policy "authenticated_manage_pdi_instrument_readings"
  on public.pdi_instrument_readings
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "authenticated_manage_pdi_road_trial_audio" on public.pdi_road_trial_audio;
create policy "authenticated_manage_pdi_road_trial_audio"
  on public.pdi_road_trial_audio
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "authenticated_manage_pdi_audio_events" on public.pdi_audio_events;
create policy "authenticated_manage_pdi_audio_events"
  on public.pdi_audio_events
  for all
  to authenticated
  using (true)
  with check (true);

-- -----------------------------------------------------------------------------
-- 5. Supabase Storage Buckets (`pdi-media` & `pdi-road-audio`)
-- -----------------------------------------------------------------------------
-- Both buckets are private (`public = false`) so VIN plates, customer context,
-- panel media, and cabin audio require authenticated access or signed URLs.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'pdi-media',
  'pdi-media',
  false,
  52428800, -- 50 MB max per photo or 5–10s walk-around video clip
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'video/mp4',
    'video/quicktime',
    'video/webm'
  ]
)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'pdi-road-audio',
  'pdi-road-audio',
  false,
  52428800, -- 50 MB max per road-trial audio recording
  array[
    'audio/mp4',
    'audio/m4a',
    'audio/aac',
    'audio/mpeg',
    'audio/wav',
    'audio/webm',
    'audio/ogg'
  ]
)
on conflict (id) do nothing;

-- Baseline authenticated storage policies
-- Tighten to per-technician folder prefix once auth is enabled by adding:
--   `and (storage.foldername(name))[1] = auth.uid()::text`

drop policy if exists "authenticated_pdi_media_access" on storage.objects;
create policy "authenticated_pdi_media_access"
  on storage.objects
  for all
  to authenticated
  using (bucket_id = 'pdi-media')
  with check (bucket_id = 'pdi-media');

drop policy if exists "authenticated_pdi_road_audio_access" on storage.objects;
create policy "authenticated_pdi_road_audio_access"
  on storage.objects
  for all
  to authenticated
  using (bucket_id = 'pdi-road-audio')
  with check (bucket_id = 'pdi-road-audio');
