-- Monetization configuration only. NO payments, transactions or payouts are enabled.
-- Production-facing payments must be provisioned server-side after a security review.
create table public.creator_monetization_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  membership_price_cents integer not null default 499
    check (membership_price_cents between 100 and 10000),
  membership_interest boolean not null default false,
  tips_interest boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.creator_monetization_settings enable row level security;
create policy creator_monetization_read on public.creator_monetization_settings
for select to authenticated using ((select auth.uid()) = user_id);
create policy creator_monetization_insert on public.creator_monetization_settings
for insert to authenticated with check ((select auth.uid()) = user_id);
create policy creator_monetization_update on public.creator_monetization_settings
for update to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
grant select,insert,update on public.creator_monetization_settings to authenticated;
-- No anon access, public payment flows, or ledger write grants.
