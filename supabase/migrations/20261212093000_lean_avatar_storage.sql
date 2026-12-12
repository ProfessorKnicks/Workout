insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lean-avatars', 'lean-avatars', false, 524288, array['image/jpeg'])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Remove legacy base64 photos from Auth metadata so they are no longer copied into JWT claims.
update auth.users
set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) - 'avatar_data'
where raw_user_meta_data ? 'avatar_data';

drop policy if exists "Users can view their LEAN avatar" on storage.objects;
create policy "Users can view their LEAN avatar"
  on storage.objects for select to authenticated
  using (bucket_id = 'lean-avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Users can upload their LEAN avatar" on storage.objects;
create policy "Users can upload their LEAN avatar"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'lean-avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Users can update their LEAN avatar" on storage.objects;
create policy "Users can update their LEAN avatar"
  on storage.objects for update to authenticated
  using (bucket_id = 'lean-avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'lean-avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Users can delete their LEAN avatar" on storage.objects;
create policy "Users can delete their LEAN avatar"
  on storage.objects for delete to authenticated
  using (bucket_id = 'lean-avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
