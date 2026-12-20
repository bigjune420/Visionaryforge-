-- V.F recruitment foundation. Review in isolated staging DB before applying.
-- No sender, scheduler, provider credentials or external requests are installed.
begin;
create schema vf_recruitment;
revoke all on schema vf_recruitment from public, anon, authenticated;
create table vf_recruitment.admins (
 user_id uuid primary key references auth.users(id)
);
create table vf_recruitment.controls (
 singleton boolean primary key default true check(singleton),
 paused boolean not null default true,
 daily_cap_cents integer not null default 0 check(daily_cap_cents >= 0),
 discovery_enabled boolean not null default false
);
insert into vf_recruitment.controls default values;
create table vf_recruitment.creators (
 id uuid primary key default gen_random_uuid(),
 display_name text not null check(length(display_name) between 1 and 200),
 country_code text check(country_code ~ '^[A-Z]{2}$'),
 language_tag text not null default 'und',
 created_at timestamptz not null default now()
);
create table vf_recruitment.identities (
 creator_id uuid not null references vf_recruitment.creators(id),
 platform text not null check(platform = lower(trim(platform)) and length(platform)>0),
 platform_account_id text not null check(length(trim(platform_account_id))>0),
 source_url text not null check(source_url ~ '^https://'),
 discovery_basis text not null check(discovery_basis in ('opt_in','manual_public_business_profile','permitted_api')),
 discovered_at timestamptz not null default now(),
 primary key(platform,platform_account_id)
);
create table vf_recruitment.suppressions (
 platform text not null,
 platform_account_id text not null,
 recorded_at timestamptz not null default now(),
 primary key(platform,platform_account_id)
);
create table vf_recruitment.drafts (
 id uuid primary key default gen_random_uuid(),
 creator_id uuid not null references vf_recruitment.creators(id),
 language_tag text not null,
 body text not null check(length(body) between 1 and 10000),
 status text not null default 'draft' check(status in ('draft','pending_review','rejected')),
 created_at timestamptz not null default now()
);
create table vf_recruitment.audit (
 id bigint generated always as identity primary key,
 actor_id uuid references auth.users(id),
 action text not null,
 occurred_at timestamptz not null default now()
);
-- Deny browser access, including authenticated users and reviewers.
-- Future narrowly scoped server RPCs must check membership and log changes.
alter table vf_recruitment.admins enable row level security;
alter table vf_recruitment.controls enable row level security;
alter table vf_recruitment.creators enable row level security;
alter table vf_recruitment.identities enable row level security;
alter table vf_recruitment.suppressions enable row level security;
alter table vf_recruitment.drafts enable row level security;
alter table vf_recruitment.audit enable row level security;
revoke all on all tables in schema vf_recruitment from public, anon, authenticated;
revoke all on all sequences in schema vf_recruitment from public, anon, authenticated;
commit;
-- Next: isolated database tests, admin-only RPCs, immutable audit enforcement,
-- suppression checks at approval and dispatch, transactional budget enforcement.
-- Cross-platform identity merges require human verification; never match by name alone.
-- No dispatch state exists in this migration. Controls are defaults, not a live kill switch.
