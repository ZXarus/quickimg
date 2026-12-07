-- ============================================================
-- DEPRECATED: 002_storage_setup
-- ============================================================
-- This file has a duplicate version prefix (002) conflicting with
-- 002_storage_and_hardening.sql. It cannot be safely renamed if it
-- has already been applied to a deployed database via the Supabase CLI,
-- as the CLI tracks migrations by filename.
--
-- FOR EXISTING DATABASES:
--   The storage policies created here are removed by 009_security_hardening.sql.
--   Run 009 to clean up. Do not re-run this file.
--
-- FOR FRESH DATABASES:
--   Use the Supabase CLI which applies migrations in alphabetical order.
--   002_storage_and_hardening.sql runs first (correct), then this file
--   creates the bucket (harmless on conflict), then 009 removes the
--   insecure policies. Net result is correct.
--
-- The storage policies below are intentionally left for reference only.
-- They are dropped by 009_security_hardening.sql.
-- ============================================================

-- Create private media bucket (skip if exists)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  false,
  26215424,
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
on conflict (id) do nothing;

-- NOTE: Storage object policies previously created here are removed
-- by migration 009_security_hardening.sql. All storage access goes
-- through the service-role API routes only.
