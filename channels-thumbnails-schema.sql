-- Premium creator channels and thumbnails. Applied on staging.
alter table public.profiles add column if not exists bio text not null default '';
alter table public.profiles add constraint profiles_bio_length check (char_length(bio) <= 280);
alter table public.creator_uploads add column if not exists thumbnail_path text;
alter table public.creator_uploads add column if not exists category text not null default 'Other';
alter table public.creator_uploads add constraint creator_uploads_category_allowed check
 (category in ('Movies','Music','Shorts','Gaming','Education','Other'));
alter table public.creator_uploads add constraint creator_uploads_thumbnail_owner_folder
 check (thumbnail_path is null or split_part(thumbnail_path,'/',1)=owner_id::text);
grant update(thumbnail_path,category) on public.creator_uploads to authenticated;
create policy "Creators may edit thumbnail and category on their own uploads" on public.creator_uploads
 for update to authenticated using(owner_id=(select auth.uid()))
 with check(owner_id=(select auth.uid()));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('creator-thumbnails','creator-thumbnails',false,2097152,
 array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
create policy "Owner uploads only their own thumbnails" on storage.objects
 for insert to authenticated with check(bucket_id='creator-thumbnails'
 and (storage.foldername(name))[1]=(select auth.uid())::text
 and storage.extension(name) in ('jpg','jpeg','png','webp'));
create policy "Owner reads own thumbnails" on storage.objects
 for select to authenticated using(bucket_id='creator-thumbnails'
 and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "Approved video thumbnails are discoverable" on storage.objects
 for select to anon,authenticated using(bucket_id='creator-thumbnails'
 and exists(select 1 from public.creator_uploads v
 join public.publication_requests p on p.upload_id=v.id
 where v.thumbnail_path=name and p.status='approved'));
create policy "Owner removes own thumbnail" on storage.objects
 for delete to authenticated using(bucket_id='creator-thumbnails'
 and (storage.foldername(name))[1]=(select auth.uid())::text);
