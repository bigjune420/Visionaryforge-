-- V.F Marketplace pilot: skins and banners; creator keeps copyright.
-- Prices are catalog intent only. There is NO browser checkout or payout permission.
create table public.marketplace_artworks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('skin','banner')),
  title text not null check (char_length(trim(title)) between 3 and 90),
  description text not null default '' check (char_length(description)<=600),
  price_cents integer not null check (price_cents between 0 and 1000000),
  asset_path text not null unique,
  preview_path text not null unique,
  status text not null default 'pending' check (status in ('pending','approved','rejected','retired')),
  original_rights_confirmed boolean not null check (original_rights_confirmed),
  license_kind text not null default 'personal_vf_display'
    check (license_kind='personal_vf_display'),
  requested_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id),
  constraint marketplace_asset_owner_path check (split_part(asset_path,'/',1)=owner_id::text),
  constraint marketplace_preview_owner_path check (split_part(preview_path,'/',1)=owner_id::text)
);
create index marketplace_public_feed on public.marketplace_artworks(status,requested_at desc);
create index marketplace_owner_feed on public.marketplace_artworks(owner_id,requested_at desc);
alter table public.marketplace_artworks enable row level security;
revoke all on public.marketplace_artworks from anon,authenticated;
grant select on public.marketplace_artworks to anon,authenticated;
grant insert(id,owner_id,kind,title,description,price_cents,asset_path,preview_path,
    status,original_rights_confirmed,license_kind)
  on public.marketplace_artworks to authenticated;
grant update(status) on public.marketplace_artworks to authenticated;

create policy "Marketplace displays approved designs and owner review history"
 on public.marketplace_artworks for select to anon,authenticated
 using (
   status='approved'
   or (owner_id=(select auth.uid()))
   or exists(select 1 from public.platform_reviewers r where r.user_id=(select auth.uid()))
 );
create policy "Creator submits only their own original designs for review"
 on public.marketplace_artworks for insert to authenticated
 with check (
  owner_id=(select auth.uid()) and status='pending'
  and reviewed_at is null and reviewed_by is null
  and original_rights_confirmed=true
 );
create policy "Reviewer exclusively decides marketplace publication"
 on public.marketplace_artworks for update to authenticated
 using(exists(select 1 from public.platform_reviewers r where r.user_id=(select auth.uid())))
 with check(status in ('approved','rejected')
   and exists(select 1 from public.platform_reviewers r where r.user_id=(select auth.uid())));

create or replace function app_private.audit_marketplace_review()
returns trigger language plpgsql set search_path='' as $$
begin
 if new.status is distinct from old.status then
   if new.status in ('approved','rejected') then
     new.reviewed_by=(select auth.uid()); new.reviewed_at=now();
   end if;
 end if;
 return new;
end $$;
revoke all on function app_private.audit_marketplace_review() from public,anon,authenticated;
create trigger marketplace_review_audit before update of status
 on public.marketplace_artworks for each row
 execute function app_private.audit_marketplace_review();

create function public.retire_my_marketplace_artwork(p_artwork_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 if (select auth.uid()) is null then raise exception 'Sign in required'; end if;
 update public.marketplace_artworks
 set status='retired'
 where id=p_artwork_id and owner_id=(select auth.uid())
 and status in ('pending','approved','rejected');
 get diagnostics n=row_count;
 return n=1;
end $$;
revoke all on function public.retire_my_marketplace_artwork(uuid) from public,anon;
grant execute on function public.retire_my_marketplace_artwork(uuid) to authenticated;

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values
 ('vf-marketplace-originals','vf-marketplace-originals',false,4194304,array['image/webp','image/png','image/jpeg']),
 ('vf-marketplace-previews','vf-marketplace-previews',false,1048576,array['image/webp','image/png','image/jpeg'])
on conflict(id) do nothing;

create policy "Creator may upload own marketplace originals"
 on storage.objects for insert to authenticated
 with check(bucket_id='vf-marketplace-originals'
   and (storage.foldername(name))[1]=(select auth.uid())::text
   and storage.extension(name) in ('webp','jpg','jpeg','png'));
create policy "Creator may upload own marketplace previews"
 on storage.objects for insert to authenticated
 with check(bucket_id='vf-marketplace-previews'
   and (storage.foldername(name))[1]=(select auth.uid())::text
   and storage.extension(name) in ('webp','jpg','jpeg','png'));
create policy "Creator and reviewers view original assets"
 on storage.objects for select to authenticated
 using(bucket_id='vf-marketplace-originals'
   and ((storage.foldername(name))[1]=(select auth.uid())::text
      or exists(select 1 from public.platform_reviewers r where r.user_id=(select auth.uid()))));
create policy "Free approved originals may be applied by visitors"
 on storage.objects for select to anon,authenticated
 using(bucket_id='vf-marketplace-originals' and exists(
   select 1 from public.marketplace_artworks m
   where m.asset_path=name and m.price_cents=0 and m.status='approved'));
create policy "Design previews are public only after review"
 on storage.objects for select to anon,authenticated
 using(bucket_id='vf-marketplace-previews' and exists(
   select 1 from public.marketplace_artworks m
   where m.preview_path=name and m.status='approved'));
create policy "Creators and reviewers can inspect design previews"
 on storage.objects for select to authenticated
 using(bucket_id='vf-marketplace-previews'
   and ((storage.foldername(name))[1]=(select auth.uid())::text
      or exists(select 1 from public.platform_reviewers r where r.user_id=(select auth.uid()))));
create policy "Creator cleans up unlisted original asset"
 on storage.objects for delete to authenticated
 using(bucket_id='vf-marketplace-originals'
   and (storage.foldername(name))[1]=(select auth.uid())::text
   and not exists (select 1 from public.marketplace_artworks m
      where m.asset_path=name and m.status='approved'));
create policy "Creator cleans up unlisted preview asset"
 on storage.objects for delete to authenticated
 using(bucket_id='vf-marketplace-previews'
   and (storage.foldername(name))[1]=(select auth.uid())::text
   and not exists (select 1 from public.marketplace_artworks m
      where m.preview_path=name and m.status='approved'));

-- Public browsing must not evaluate reviewer table on anonymous requests.
-- Reviewers have a separate authenticated-only policy; never grant anon access
-- to the platform_reviewers table.
drop policy if exists "Marketplace displays approved designs and owner review history" on public.marketplace_artworks;
create policy "Approved marketplace designs are publicly discoverable"
 on public.marketplace_artworks for select to anon,authenticated
 using(status='approved');
create policy "Creators see their own marketplace submission status"
 on public.marketplace_artworks for select to authenticated
 using(owner_id=(select auth.uid()));
create policy "Market reviewers see submitted artwork"
 on public.marketplace_artworks for select to authenticated
 using(exists(select 1 from public.platform_reviewers r
              where r.user_id=(select auth.uid())));

-- Hardened paid-image access: see live migration verify_purchase_before_paid_marketplace_original_access.
-- Buyer's rights must originate from a verified server payment event, not from the browser.
create table public.marketplace_purchase_entitlements (
 id uuid primary key default gen_random_uuid(),
 artwork_id uuid not null references public.marketplace_artworks(id) on delete restrict,
 buyer_id uuid not null references auth.users(id) on delete cascade,
 provider text not null check (provider in ('stripe')),
 verified_payment_id text not null unique,
 price_cents_at_purchase integer not null check (price_cents_at_purchase>0),
 verified_at timestamptz not null,
 revoked_at timestamptz,
 created_at timestamptz not null default now()
);
create index marketplace_entitlement_lookup on public.marketplace_purchase_entitlements(buyer_id,artwork_id)
 where revoked_at is null;
alter table public.marketplace_purchase_entitlements enable row level security;
revoke all on public.marketplace_purchase_entitlements from public,anon,authenticated;
grant select on public.marketplace_purchase_entitlements to authenticated;
create policy "Buyer may inspect only their own verified purchase rights"
 on public.marketplace_purchase_entitlements for select to authenticated
 using(buyer_id=(select auth.uid()));
-- Intentionally NO INSERT/UPDATE/DELETE grants to browser roles.

create view public.marketplace_catalog with (security_invoker=true) as
select id,owner_id,kind,title,description,price_cents,preview_path,requested_at,
  case when price_cents=0 then asset_path else null end as free_asset_path,
  'approved'::text as status
from public.marketplace_artworks where status='approved';
revoke all on public.marketplace_catalog from public,anon,authenticated;
grant select on public.marketplace_catalog to anon,authenticated;

drop policy if exists "Free approved originals may be applied by visitors" on storage.objects;
create policy "Free approved originals may be applied by visitors"
 on storage.objects for select to anon,authenticated
 using(bucket_id='vf-marketplace-originals'
 and storage.allow_any_operation(array[
   'object.sign','object.sign_many','object.get_authenticated',
   'object.get_authenticated_info','object.head_authenticated_info',
   'render.image_authenticated'])
 and exists(select 1 from public.marketplace_artworks m
   where m.asset_path=name and m.price_cents=0 and m.status='approved'));

drop policy if exists "Design previews are public only after review" on storage.objects;
create policy "Design previews are public only after review"
 on storage.objects for select to anon,authenticated
 using(bucket_id='vf-marketplace-previews'
 and storage.allow_any_operation(array[
   'object.sign','object.sign_many','object.get_authenticated',
   'object.get_authenticated_info','object.head_authenticated_info',
   'render.image_authenticated'])
 and exists(select 1 from public.marketplace_artworks m
   where m.preview_path=name and m.status='approved'));

create policy "Verified paying buyer may access their licensed artwork"
 on storage.objects for select to authenticated
 using(bucket_id='vf-marketplace-originals'
 and storage.allow_any_operation(array[
   'object.sign','object.sign_many','object.get_authenticated',
   'object.get_authenticated_info','object.head_authenticated_info',
   'render.image_authenticated'])
 and exists(select 1 from public.marketplace_artworks m
 join public.marketplace_purchase_entitlements e on e.artwork_id=m.id
 where m.asset_path=name and m.price_cents>0
 and m.status in ('approved','retired')
 and e.buyer_id=(select auth.uid())
 and e.verified_at is not null and e.revoked_at is null));

drop policy if exists "Creator cleans up unlisted original asset" on storage.objects;
create policy "Creator cleans up unlisted original asset"
 on storage.objects for delete to authenticated
 using(bucket_id='vf-marketplace-originals'
 and (storage.foldername(name))[1]=(select auth.uid())::text
 and not exists(select 1 from public.marketplace_artworks m
   where m.asset_path=name and m.status='approved')
 and not exists(select 1 from public.marketplace_artworks m
   join public.marketplace_purchase_entitlements e on e.artwork_id=m.id
   where m.asset_path=name and e.verified_at is not null and e.revoked_at is null));

-- Strict owner's-rights rule. No original may be shared until paid verification.
drop policy if exists "Free approved originals may be applied by visitors" on storage.objects;
alter table public.marketplace_artworks drop constraint if exists marketplace_artworks_price_cents_check;
alter table public.marketplace_artworks add constraint marketplace_artworks_price_cents_check
 check(price_cents between 1 and 1000000);
-- Deliberately withhold all original paths from the public catalog.
create or replace view public.marketplace_catalog with (security_invoker=true) as
select id,owner_id,kind,title,description,price_cents,preview_path,requested_at,
 null::text as free_asset_path,
 'approved'::text as status
from public.marketplace_artworks where status='approved';
revoke all on public.marketplace_catalog from public,anon,authenticated;
grant select on public.marketplace_catalog to anon,authenticated;

-- Eliminate public SECURITY DEFINER privilege for creator-driven retirement.
create policy "Creator may retire their own artwork"
 on public.marketplace_artworks for update to authenticated
 using(owner_id=(select auth.uid()) and status in ('pending','approved','rejected'))
 with check(owner_id=(select auth.uid()) and status='retired');
alter function public.retire_my_marketplace_artwork(uuid) security invoker;
