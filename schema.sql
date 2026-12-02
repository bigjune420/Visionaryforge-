-- Run once in a fresh Supabase project. Public profiles; owner-only draft metadata.
create table public.profiles (id uuid primary key references auth.users(id) on delete cascade, display_name text not null check (char_length(display_name) between 1 and 80), created_at timestamptz default now());
alter table public.profiles enable row level security;
create policy profile_read on public.profiles for select to anon, authenticated using (true);
create policy profile_insert on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy profile_update on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create table public.video_drafts (id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.profiles(id) on delete cascade, title text not null check (char_length(title) between 1 and 150), description text not null default '', created_at timestamptz default now());
alter table public.video_drafts enable row level security;
create policy drafts_owner on public.video_drafts for all to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.video_drafts to authenticated;
