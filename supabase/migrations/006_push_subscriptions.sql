-- Migration: 006_push_subscriptions
create table public.push_subscriptions (
  share_token text primary key references public.media (share_token) on delete cascade,
  subscription jsonb not null,
  created_at   timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;
-- Only service role accesses this table
