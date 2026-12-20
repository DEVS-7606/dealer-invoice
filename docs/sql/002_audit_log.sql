-- Audit trail: who did what, per business. Run in the Supabase SQL Editor after 001_team_access.sql.
-- The backend writes it with the service-role key; RLS is on with no policies so the browser can't read it.
-- actor_id is null for invoices that arrive by email. It becomes null (not deleted) if the person's account is removed.

create table if not exists public.audit_log (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references public.profiles(id) on delete cascade,
  actor_id   uuid references public.profiles(id) on delete set null,
  action     text not null,
  entity     text not null,
  entity_id  text,
  label      text,
  changes    jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists audit_log_owner_idx on public.audit_log (owner_id, created_at desc);

alter table public.audit_log enable row level security;
