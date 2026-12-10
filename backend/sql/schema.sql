-- ==========================================================================
-- LOST & FOUND DETECTIVE — Supabase schema
-- Run this ONCE in: Supabase Dashboard → SQL Editor → New query → Run
-- ==========================================================================

-- ------------------------------------------------------------------ users
-- Profile rows linked to Supabase Auth users (auth.users is managed by
-- Supabase; this table holds the extra display name).
create table if not exists public.users (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text not null,
  email       text,
  created_at  timestamptz not null default now()
);
alter table public.users enable row level security;
create policy "read own profile" on public.users
  for select using (auth.uid() = id);

-- unique fingerprints: the same report can never be stored twice
-- (type + item + place + day + contact, computed by the Flask server)

-- ------------------------------------------------------------- lost_items
create table if not exists public.lost_items (
  id             text primary key,
  owner          uuid not null references auth.users(id),
  item_name      text not null,
  category       text not null,
  colour         text not null,
  brand           text default '',
  date_time      text not null,
  location       text not null,
  description    text not null,
  visible_marks  text default '',
  photo          text,
  status         text not null default 'Searching',
  -- PRIVATE columns: never exposed to other users (see the view below)
  contact        text not null,
  private_clues  jsonb not null default '[]',
  fingerprint    text unique not null,
  created_at     timestamptz not null default now()
);
alter table public.lost_items enable row level security;

-- owner can read the full row (including their own private fields)
create policy "owner reads own lost item" on public.lost_items
  for select using (auth.uid() = owner);
-- any logged-in user can file a lost item — but only as themselves
create policy "insert own lost item" on public.lost_items
  for insert with check (auth.uid() = owner);
-- only the owner can edit / close their report
create policy "update own lost item" on public.lost_items
  for update using (auth.uid() = owner);

-- ------------------------------------------------------------ found_items
create table if not exists public.found_items (
  id             text primary key,
  owner          uuid not null references auth.users(id),   -- the finder
  item_name      text not null,
  category       text not null,
  colour         text not null,
  brand           text default '',
  date_time      text not null,
  location       text not null,
  description    text not null,
  visible_marks  text default '',
  photo          text,
  status         text not null default 'Waiting for Possible Match',
  -- PRIVATE column
  contact        text not null,
  fingerprint    text unique not null,
  created_at     timestamptz not null default now()
);
alter table public.found_items enable row level security;
create policy "owner reads own found item" on public.found_items
  for select using (auth.uid() = owner);
create policy "insert own found item" on public.found_items
  for insert with check (auth.uid() = owner);
create policy "update own found item" on public.found_items
  for update using (auth.uid() = owner);

-- ------------------------------------------------- public (safe) views
-- Anonymous visitors and other users may only read SAFE columns.
-- contact / private_clues are physically absent from these views, so RLS
-- can never leak them.
create or replace view public.lost_public as
  select id, owner, item_name, category, colour, brand, date_time, location,
         description, visible_marks, photo, status, created_at
  from public.lost_items;
create or replace view public.found_public as
  select id, owner, item_name, category, colour, brand, date_time, location,
         description, visible_marks, photo, status, created_at
  from public.found_items;
grant select on public.lost_public to anon, authenticated;
grant select on public.found_public to anon, authenticated;

-- ---------------------------------------------------------------- matches
-- Written by the Flask matching engine (service role), readable by all.
create table if not exists public.matches (
  lost_id   text not null references public.lost_items(id) on delete cascade,
  found_id  text not null references public.found_items(id) on delete cascade,
  score     int  not null,
  method    text not null,
  reasons   jsonb not null default '[]',
  updated_at timestamptz not null default now(),
  primary key (lost_id, found_id)
);
alter table public.matches enable row level security;
create policy "anyone reads matches" on public.matches
  for select using (true);
-- no insert/update policy → only the service key (server) can write

-- ------------------------------------------------------------------ claims
create table if not exists public.claims (
  id            uuid primary key default gen_random_uuid(),
  lost_id       text not null references public.lost_items(id) on delete cascade,
  found_id      text not null references public.found_items(id) on delete cascade,
  claimant      uuid not null references auth.users(id),
  claimant_name text not null,
  answers       jsonb not null default '[]',   -- only pass/fail, never the expected answers
  all_passed    boolean not null default false,
  status        text not null default 'Under Review',  -- Under Review | Verified | Rejected
  reviewer_note text,
  created_at    timestamptz not null default now()
);
alter table public.claims enable row level security;
-- the claimant and the owner of the lost item can read the claim
create policy "claimant or item owner reads claim" on public.claims
  for select using (
    auth.uid() = claimant
    or exists (select 1 from public.lost_items li
               where li.id = claims.lost_id and li.owner = auth.uid())
  );
-- only the lost item's owner (the human reviewer) can update the status
create policy "item owner updates claim" on public.claims
  for update using (
    exists (select 1 from public.lost_items li
            where li.id = claims.lost_id and li.owner = auth.uid())
  );

-- ----------------------------------------------------------------- storage
-- Create the public photo bucket (also do this in Dashboard → Storage,
-- or run once):
-- insert into storage.buckets (id, name, public) values ('item-photos', 'item-photos', true);
