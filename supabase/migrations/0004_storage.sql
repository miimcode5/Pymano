-- ============================================================================
-- PEYMANO · 0004 — private storage buckets & policies
-- No bucket is public. Objects are only reachable through short-lived signed
-- URLs created after an RLS / service-role authorization check.
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('identity-documents', 'identity-documents', false, 12582912,
    array['image/jpeg','image/png','image/webp','image/heic']),
  ('verification-videos', 'verification-videos', false, 52428800,
    array['video/webm','video/mp4','video/quicktime']),
  ('finalized-contracts', 'finalized-contracts', false, 26214400,
    array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Users may only write inside their own folder: <auth.uid()>/...
drop policy if exists identity_docs_insert_own on storage.objects;
create policy identity_docs_insert_own on storage.objects for insert to authenticated
with check (
  bucket_id = 'identity-documents'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists identity_docs_select_own on storage.objects;
create policy identity_docs_select_own on storage.objects for select to authenticated
using (
  bucket_id = 'identity-documents'
  and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
);

drop policy if exists verification_videos_insert_own on storage.objects;
create policy verification_videos_insert_own on storage.objects for insert to authenticated
with check (
  bucket_id = 'verification-videos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists verification_videos_select_own on storage.objects;
create policy verification_videos_select_own on storage.objects for select to authenticated
using (
  bucket_id = 'verification-videos'
  and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
);

-- Finalized documents are written by the service role only.
drop policy if exists finalized_contracts_select on storage.objects;
create policy finalized_contracts_select on storage.objects for select to authenticated
using (
  bucket_id = 'finalized-contracts'
  and exists (
    select 1 from public.contracts c
    where c.id::text = (storage.foldername(name))[2]
      and (c.owner_id = auth.uid() or public.is_admin()
        or exists (select 1 from public.contract_parties cp where cp.contract_id = c.id and cp.user_id = auth.uid()))
  )
);

-- Ownership cleanup: deleting an account removes its identity files.
create or replace function public.purge_identity_files(p_user uuid)
returns void language plpgsql security definer set search_path = public, storage as $$
begin
  if not public.is_super_admin() and auth.uid() <> p_user then
    raise exception 'دسترسی مجاز نیست.';
  end if;

  delete from storage.objects
  where bucket_id = 'identity-documents'
    and (storage.foldername(name))[1] = p_user::text;

  delete from storage.objects
  where bucket_id = 'verification-videos'
    and (storage.foldername(name))[1] = p_user::text;
end $$;
