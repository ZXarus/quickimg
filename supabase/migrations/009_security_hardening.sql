-- ============================================================
-- Migration: 009_security_hardening
-- ============================================================
-- Fixes identified in Stage 3 security audit:
--
-- 1. Remove direct-client storage policies — all storage access
--    must go through the server using the service role.
--    Authenticated users uploading directly would bypass server-side
--    validation, encryption checks, and rate limiting.
--
-- 2. Revoke the column-level UPDATE grant on media.deleted_at that
--    was added in 002_storage_and_hardening. All media writes go
--    through service-role API routes. Clients must not write directly.
--
-- 3. Drop the unused notify_url column added in 005_notify_url.
--    The feature was removed from the application.
--
-- 4. Ensure push_subscriptions has no public RLS policies —
--    only service role may read or write it.
--
-- NOTE: Do not run this on a fresh database that has never had
-- 002_storage_setup.sql applied — the DROP POLICY IF EXISTS guards
-- make it safe either way.
-- ============================================================

-- 1. Remove direct-client storage object policies
--    Service role bypasses RLS entirely, so these policies are not
--    needed for the application to function. Removing them prevents
--    any authenticated client from reading or writing storage directly.
drop policy if exists "Users can upload own media" on storage.objects;
drop policy if exists "Users can read own media"   on storage.objects;
drop policy if exists "Users can update own media" on storage.objects;
drop policy if exists "Users can delete own media" on storage.objects;

-- 2. Revoke the column-level update grant on media.deleted_at
--    All media mutations go through service-role API routes.
revoke update (deleted_at) on public.media from authenticated;

-- Drop the soft-delete policy that relied on that grant
drop policy if exists "Users can soft-delete own media" on public.media;

-- 3. Drop unused notify_url column
alter table public.media
  drop column if exists notify_url;

-- 4. Confirm push_subscriptions has no permissive policies
--    (RLS is enabled with no policies = deny all for non-service-role)
--    Nothing to add — the table was created correctly in 006.

-- 5. Ensure the cleanup index exists for the cron job
create index if not exists media_cleanup_idx
  on public.media (expires_at)
  where deleted_at is null;
