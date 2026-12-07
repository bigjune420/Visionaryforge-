-- Staging-only foundation for issue #11. Apply only to an isolated test database.
-- No discovery worker, sending integration, or public API is enabled.
begin;
create schema vf_recruitment;
revoke all on schema vf_recruitment from public, anon, authenticated;
create table vf_recruitment.controls (
  singleton boolean primary key default true check (singleton),
  paused boolean not null default true,
  discovery_enabled boolean not null default false,
  daily_budget_cents integer not null default 0 check (daily_budget_cents >= 0),
  check (not discovery_enabled or not paused)
);
insert into vf_recruitment.controls default values;
create table vf_recruitment.creators (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (platform = lower(trim(platform)) and length(platform) > 0),
  platform_account_id text not null check (length(trim(platform_account_id)) > 0),
  source_url text not null check (source_url like 'https://%'),
  discovered_at timestamptz not null default now(),
  language text,
  unique (platform, platform_account_id)
);
create table vf_recruitment.opt_outs (
  creator_id uuid primary key references vf_recruitment.creators(id),
  recorded_at timestamptz not null default now()
);
create table vf_recruitment.drafts (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references vf_recruitment.creators(id),
  language text not null,
  body text not null,
  created_at timestamptz not null default now()
);
-- Drafts deliberately have no approved/sent state until authorization and
-- suppression checks are implemented transactionally.
create table vf_recruitment.audit_events (
  id bigint generated always as identity primary key,
  actor_id uuid not null,
  action text not null,
  recorded_at timestamptz not null default now()
);
alter table vf_recruitment.controls enable row level security;
alter table vf_recruitment.creators enable row level security;
alter table vf_recruitment.opt_outs enable row level security;
alter table vf_recruitment.drafts enable row level security;
alter table vf_recruitment.audit_events enable row level security;
revoke all on all tables in schema vf_recruitment from public, anon, authenticated;
revoke all on all sequences in schema vf_recruitment from public, anon, authenticated;
-- No client policies or grants: deny access until a server-side admin boundary
-- is implemented and tested. Audit immutability and budget enforcement pending.
commit;
