-- Private uploader only; no public reads, streaming or publishing.
-- Supports 50 MiB TUS resumable pilot subject to the project-wide Storage limit.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('creator-private-videos','creator-private-videos',false,52428800,array['video/mp4','video/webm'])
on conflict (id) do nothing;

create policy "Creators upload videos only to their own folders" on storage.objects
for insert to authenticated with check (
  bucket_id='creator-private-videos'
  and (storage.foldername(name))[1]=(select auth.uid())::text
  and storage.extension(name) in ('mp4','webm')
);
create policy "Creators can read only their own video files" on storage.objects
for select to authenticated using (
  bucket_id='creator-private-videos'
  and (storage.foldername(name))[1]=(select auth.uid())::text
);
create policy "Creators can delete only their own video files" on storage.objects
for delete to authenticated using (
  bucket_id='creator-private-videos'
  and (storage.foldername(name))[1]=(select auth.uid())::text
);
create table public.creator_uploads (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(char_length(title) between 1 and 150),
 storage_path text not null unique,
 mime_type text not null check(mime_type in ('video/mp4','video/webm')),
 file_size_bytes bigint not null check(file_size_bytes between 1 and 52428800),
 created_at timestamptz not null default now(),
 constraint storage_path_is_owner_scoped check(split_part(storage_path,'/',1)=owner_id::text)
);
create index creator_uploads_owner_time_idx on public.creator_uploads(owner_id,created_at desc);
alter table public.creator_uploads enable row level security;
create policy "Creators see only their private uploads" on public.creator_uploads
for select to authenticated using ((select auth.uid())=owner_id);
create policy "Creators create their own private upload records" on public.creator_uploads
for insert to authenticated with check ((select auth.uid())=owner_id);
create policy "Creators delete their own private upload records" on public.creator_uploads
for delete to authenticated using ((select auth.uid())=owner_id);
grant select,insert,delete on public.creator_uploads to authenticated;
