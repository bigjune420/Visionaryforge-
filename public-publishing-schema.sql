-- Visionaryforge public publishing: owner-initiated requests, reviewer-only approval.
-- All existing uploaded video objects remain in the private Storage bucket.
-- Only approved entries can be listed or signed for public playback.
create table public.platform_reviewers (
 user_id uuid primary key references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
alter table public.platform_reviewers enable row level security;
revoke all on public.platform_reviewers from anon, authenticated;
grant select on public.platform_reviewers to authenticated;
create policy "Reviewers see only their own reviewer status"
 on public.platform_reviewers for select to authenticated
 using (user_id=(select auth.uid()));

-- Assign reviewer to the confirmed Visionaryforge project owner, not via browser controls.
insert into public.platform_reviewers(user_id)
select id from auth.users
where lower(email)=lower('Brownrobert420@hotmail.com')
  and email_confirmed_at is not null
on conflict do nothing;

create unique index creator_uploads_owner_pair on public.creator_uploads(id,owner_id);

create table public.publication_requests (
 upload_id uuid primary key references public.creator_uploads(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 status text not null default 'pending' check (status in ('pending','approved','rejected','withdrawn')),
 requested_at timestamptz not null default now(),
 reviewed_at timestamptz,
 reviewed_by uuid references auth.users(id),
 constraint publication_request_owner_is_upload_owner
   foreign key(upload_id,owner_id) references public.creator_uploads(id,owner_id)
);
-- The composite key prevents falsely claiming a video belonging to another creator.
alter table public.publication_requests enable row level security;
revoke all on public.publication_requests from anon, authenticated;
grant select on public.publication_requests to anon, authenticated;
grant insert(upload_id,owner_id) on public.publication_requests to authenticated;
grant update(status) on public.publication_requests to authenticated;
create policy "Creators can read their review requests"
 on public.publication_requests for select to authenticated
 using(owner_id=(select auth.uid()));
create policy "Reviewers can see all requests"
 on public.publication_requests for select to authenticated
 using(exists(select 1 from public.platform_reviewers r where r.user_id=(select auth.uid())));
create policy "Anyone can read approved request IDs"
 on public.publication_requests for select to anon,authenticated
 using(status='approved');
create policy "Creators may request review for only their own uploads"
 on public.publication_requests for insert to authenticated
 with check (
  owner_id=(select auth.uid()) and status='pending'
  and reviewed_at is null and reviewed_by is null
 );
create policy "Only reviewers may approve or reject"
 on public.publication_requests for update to authenticated
 using(exists(select 1 from public.platform_reviewers r where r.user_id=(select auth.uid())))
 with check(exists(select 1 from public.platform_reviewers r where r.user_id=(select auth.uid())) and status in ('approved','rejected','pending'));
create policy "Creators may withdraw or resubmit own reviewed videos"
 on public.publication_requests for update to authenticated
 using(owner_id=(select auth.uid()) and status in ('approved','rejected','withdrawn'))
 with check(owner_id=(select auth.uid()) and status in ('withdrawn','pending'));

create schema if not exists app_private;
revoke all on schema app_private from public,anon,authenticated;
create function app_private.audit_publication_review() returns trigger
language plpgsql set search_path = '' as $$
begin
 if new.status is distinct from old.status then
   if new.status in ('approved','rejected') then
     new.reviewed_by=(select auth.uid());
     new.reviewed_at=now();
   else
     new.reviewed_by=null;
     new.reviewed_at=null;
   end if;
 end if;
 return new;
end;
$$;
revoke all on function app_private.audit_publication_review() from public,anon,authenticated;
create trigger audit_publication_review_before_update
before update of status on public.publication_requests
for each row execute function app_private.audit_publication_review();

-- Public access only for videos with an approved publication request.
grant select on public.creator_uploads to anon;
create policy "Anyone may discover approved uploads"
 on public.creator_uploads for select to anon,authenticated
 using(exists(select 1 from public.publication_requests p
              where p.upload_id=id and p.status='approved'));
create policy "Reviewers may inspect submitted uploads"
 on public.creator_uploads for select to authenticated
 using(exists(select 1 from public.platform_reviewers r where r.user_id=(select auth.uid())));

-- Storage is STILL private; signed read URLs require authorization at issue time.
create policy "Signed public viewing for approved uploads only"
 on storage.objects for select to anon,authenticated
 using(bucket_id='creator-private-videos'
   and exists (select 1 from public.creator_uploads v where v.storage_path=name
      and exists(select 1 from public.publication_requests p
                 where p.upload_id=v.id and p.status='approved')));
create policy "Reviewers can preview submitted files"
 on storage.objects for select to authenticated
 using(bucket_id='creator-private-videos'
   and exists(select 1 from public.platform_reviewers r where r.user_id=(select auth.uid()))
   and exists(select 1 from public.creator_uploads v where v.storage_path=name));

-- No public INSERT/UPDATE/DELETE rights on creator_uploads or Storage.

-- RLS does not protect TRUNCATE; remove unnecessary relation privileges
-- for the publicly discoverable upload metadata table.
revoke truncate, trigger, references on public.creator_uploads from anon, authenticated;

-- Important: avoid referencing creator_uploads in this INSERT RLS policy.
-- That table's public SELECT policy references publication_requests, which
-- otherwise creates an RLS recursion. The (upload_id,owner_id) foreign key
-- above proves that the requester actually owns the selected upload.
