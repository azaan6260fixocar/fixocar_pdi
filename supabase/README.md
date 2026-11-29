# Supabase Setup — BayCheck PDI

This directory holds the Postgres schema, triggers, Row Level Security (RLS) policies, and Storage bucket setup for the BayCheck Pre-Delivery Inspection app.

## What `001_pdi_schema.sql` Creates

- **Tables**:
  - `public.pdi_inspections` — Customer, vehicle, powertrain, tool checks, baseline 12V voltage, health score, verdict, and app build version.
  - `public.pdi_panel_captures` — 22-panel checklist statuses, photo paths, and walk-around video paths.
  - `public.pdi_imperfections` — Normalized `(nx, ny, nw, nh)` coordinates (`0.0–1.0`), defect type, severity, and notes for ML export.
  - `public.pdi_instrument_readings` — Paint micron readings, tyre matrix, battery/multimeter values, and OBD2 DTCs.
  - `public.pdi_road_trial_audio` — Cabin audio clip path, duration, and completed driving prompts.
  - `public.pdi_audio_events` — Timestamped road-trial acoustic markers.
- **Triggers**: Automatic `updated_at` timestamp updates on every table.
- **RLS**: Enabled on all tables with baseline `authenticated` policies and commented templates for per-technician ownership (`technician_id = auth.uid()::text`).
- **Private Storage Buckets**:
  - `pdi-media` (panel photos, walk-around videos, VIN/odometer photos)
  - `pdi-road-audio` (road-trial cabin audio recordings)

## Option A: Run in the Supabase SQL Editor

1. Open your project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Navigate to **SQL Editor** → **New query**.
3. Copy the full contents of `supabase/migrations/001_pdi_schema.sql` and paste it into the editor.
4. Click **Run** to execute the migration.
5. Verify under **Table Editor** that all 6 `pdi_*` tables exist and under **Storage** that `pdi-media` and `pdi-road-audio` are listed as private buckets.

## Option B: Apply via Supabase CLI

1. Install and log in to the Supabase CLI:
   ```bash
   supabase login
   ```
2. Link your local repository to your remote Supabase project:
   ```bash
   supabase link --project-ref <YOUR_PROJECT_REF>
   ```
3. Push the migration:
   ```bash
   supabase db push
   ```

## Running the Flutter App with Supabase

Pass only your public project URL and RLS-scoped anon key at build/run time (never embed `service_role` keys):

```bash
flutter run \
  --dart-define=ENV_NAME=development \
  --dart-define=SUPABASE_URL=https://<YOUR_PROJECT_REF>.supabase.co \
  --dart-define=SUPABASE_ANON_KEY=<YOUR_PUBLIC_ANON_KEY>
```
