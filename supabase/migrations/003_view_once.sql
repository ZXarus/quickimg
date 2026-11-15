-- Migration: 003_view_once
alter table public.media
  add column if not exists view_once_seconds int default null;
