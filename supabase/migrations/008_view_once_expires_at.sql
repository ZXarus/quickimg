-- Migration: 008_view_once_expires_at
-- Adds server-side view-once session expiry tracking.
-- When a recipient first opens a view-once share, the server records
-- when their viewing window expires. Subsequent requests after that
-- timestamp are rejected server-side.

alter table public.media
  add column if not exists view_once_expires_at timestamptz default null;
