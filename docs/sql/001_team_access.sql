-- Team access: an owner invites accountants into their business.
-- Run once in the Supabase SQL Editor BEFORE deploying the team-access code.
-- The backend uses the service-role key, so RLS is enabled with no policies:
-- the browser's anon key can't read or write these tables.

create table if not exists public.memberships (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null references public.profiles(id) on delete cascade,
  member_user_id uuid not null references public.profiles(id) on delete cascade,
  role           text not null default 'accountant' check (role in ('accountant')),
  created_at     timestamptz not null default now(),
  unique (owner_id, member_user_id),
  check (owner_id <> member_user_id)
);
create index if not exists memberships_member_idx on public.memberships (member_user_id);

create table if not exists public.team_invites (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references public.profiles(id) on delete cascade,
  email       text not null,
  token_hash  text not null unique,
  role        text not null default 'accountant' check (role in ('accountant')),
  expires_at  timestamptz not null,
  accepted_at timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists team_invites_owner_idx on public.team_invites (owner_id);

alter table public.memberships  enable row level security;
alter table public.team_invites enable row level security;
