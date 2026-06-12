-- 001_init.sql — Fase 1: skema inti + RLS + Realtime + seed dev
-- Jalankan di SQL Editor dashboard Supabase (atau `supabase db push` bila pakai CLI).

create extension if not exists pgcrypto;

-- ============ Tabel inti ============

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  mosque_id uuid, -- nullable: jaga-jaga multi-masjid, TANPA RLS multi-tenant (keputusan final)
  name text not null,
  slug text not null unique,
  state text not null default 'BERSIH'
    check (state in ('BERSIH', 'PERLU_DIBERSIHKAN', 'MENUNGGU_KONFIRMASI', 'VERIFIKASI')),
  state_changed_at timestamptz not null default now(),
  calibration_until timestamptz,
  created_at timestamptz not null default now()
);

create table public.stalls (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  label text not null,
  created_at timestamptz not null default now(),
  unique (room_id, label)
);

create table public.devices (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references public.rooms(id) on delete set null, -- null untuk node tandon
  kind text not null check (kind in ('room_node', 'tank_node')),
  name text not null,
  api_key text not null unique,
  last_seen_at timestamptz,
  battery_pct numeric,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.readings (
  id bigint generated always as identity primary key,
  device_id uuid not null references public.devices(id) on delete cascade,
  seq integer not null,
  sampled_at timestamptz not null,
  voc_index numeric,
  temp_c numeric,
  rh_pct numeric,
  battery_pct numeric,
  flood boolean,
  tank_level_pct numeric,
  pir_count integer,
  received_at timestamptz not null default now(),
  unique (device_id, seq) -- kunci idempotensi ingest
);
create index readings_device_seq_desc_idx on public.readings (device_id, seq desc);
create index readings_sampled_at_idx on public.readings (sampled_at desc);

create table public.stall_counts (
  id bigint generated always as identity primary key,
  reading_id bigint not null references public.readings(id) on delete cascade,
  stall_id uuid not null references public.stalls(id) on delete cascade,
  -- seq disalin dari reading agar query "terbaru per bilik" tidak butuh join
  seq integer not null,
  cumulative_count integer not null check (cumulative_count >= 0),
  unique (stall_id, seq)
);
create index stall_counts_stall_seq_desc_idx on public.stall_counts (stall_id, seq desc);

-- Penolakan ingest (API key salah / payload rusak) — user story #28
create table public.ingest_rejections (
  id bigint generated always as identity primary key,
  attempted_key_prefix text, -- hanya 12 karakter pertama, jangan simpan key liar utuh
  reason text not null,
  created_at timestamptz not null default now()
);

-- ============ RLS ============
-- Pola: pengurus (authenticated) hanya BACA; semua tulis lewat Edge Function (service role).

alter table public.rooms enable row level security;
alter table public.stalls enable row level security;
alter table public.devices enable row level security;
alter table public.readings enable row level security;
alter table public.stall_counts enable row level security;
alter table public.ingest_rejections enable row level security;

create policy "pengurus baca rooms" on public.rooms
  for select to authenticated using (true);
create policy "pengurus baca stalls" on public.stalls
  for select to authenticated using (true);
create policy "pengurus baca devices" on public.devices
  for select to authenticated using (true);
create policy "pengurus baca readings" on public.readings
  for select to authenticated using (true);
create policy "pengurus baca stall_counts" on public.stall_counts
  for select to authenticated using (true);
create policy "pengurus baca ingest_rejections" on public.ingest_rejections
  for select to authenticated using (true);

-- ============ Realtime ============

alter publication supabase_realtime add table public.readings;
alter publication supabase_realtime add table public.stall_counts;
alter publication supabase_realtime add table public.devices;
alter publication supabase_realtime add table public.rooms;

-- ============ Seed dev ============
-- API key 'dev-*' hanya untuk pengembangan/simulator — ganti via dashboard saat produksi (Fase F2).

with r as (
  insert into public.rooms (name, slug) values
    ('Toilet Pria', 'toilet-pria'),
    ('Toilet Wanita', 'toilet-wanita')
  returning id, slug
)
insert into public.stalls (room_id, label)
select r.id, 'Bilik ' || n
from r, generate_series(1, 6) as n;

insert into public.devices (room_id, kind, name, api_key)
select id, 'room_node', 'Node ' || name, case slug
    when 'toilet-pria' then 'dev-node-pria'
    else 'dev-node-wanita'
  end
from public.rooms;

insert into public.devices (room_id, kind, name, api_key)
values (null, 'tank_node', 'Node Tandon Air', 'dev-node-tandon');
