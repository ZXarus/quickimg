-- Migration: 007_sender_secret_and_type_constraint
-- Adds secure sender deletion credential and fixes media type constraint.

-- 1. Add sender_secret_hash column (nullable for backward compat with existing rows)
alter table public.media
  add column if not exists sender_secret_hash text default null;

-- 2. Fix media type constraint to include video and zip
--    First drop the old constraint, then add the corrected one.
alter table public.media
  drop constraint if exists media_type_check;

alter table public.media
  add constraint media_type_check check (type in ('image', 'audio', 'video', 'zip'));
