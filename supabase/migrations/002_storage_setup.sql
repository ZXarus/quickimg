-- ============================================================
-- Migration: 002_storage_setup
-- Run once in Supabase SQL Editor
-- ============================================================

-- Create private media bucket (skip if exists)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  false,
  26215424, -- 25MiB audio limit plus encryption overhead
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'audio/mpeg',
    'audio/wav',
    'audio/webm',
    'audio/ogg',
    'audio/mp4'
  ]
)
on conflict (id) do update
  set file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Drop existing policies if rerunning
drop policy if exists "Users can upload own media"   on storage.objects;
drop policy if exists "Users can read own media"     on storage.objects;
drop policy if exists "Users can delete own media"   on storage.objects;
drop policy if exists "Users can update own media"   on storage.objects;
drop policy if exists "Service role full access"     on storage.objects;

-- INSERT: authenticated users can upload under their own folder
create policy "Users can upload own media"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'media' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- SELECT: authenticated users can read their own files
create policy "Users can read own media"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'media' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- UPDATE: needed for upserts (overwriting existing objects)
create policy "Users can update own media"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'media' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- DELETE: authenticated users can delete their own files
create policy "Users can delete own media"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'media' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- NOTE: Service role key bypasses RLS entirely.
-- Share link resolution on the server uses the service role client
-- and does NOT need a storage policy — it already has full access.
-- Never expose the service role key to the client.
