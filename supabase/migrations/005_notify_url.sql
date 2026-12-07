-- Migration: 005_notify_url
alter table public.media
  add column if not exists notify_url text default null;
