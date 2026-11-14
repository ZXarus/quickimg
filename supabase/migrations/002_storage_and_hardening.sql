-- ============================================================
-- Migration: 002_storage_and_hardening
-- ============================================================

-- Billing columns the app expects
alter table public.profiles
  add column plan text not null default 'free' check (plan in ('free', 'pro')),
  add column stripe_customer_id text unique;

-- Clients must not be able to edit their own plan, expiry or token.
-- All writes go through server routes using the service role.
drop policy "Users can update own profile" on public.profiles;
drop policy "Users can insert media" on public.media;
drop policy "Users can delete own media" on public.media;

revoke update, insert, delete on public.profiles from anon, authenticated;
revoke update, insert, delete on public.media from anon, authenticated;

-- Owners may only soft-delete (set deleted_at) their own rows
grant update (deleted_at) on public.media to authenticated;
create policy "Users can soft-delete own media"
  on public.media for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Private storage bucket. No storage.objects policies = no client access;
-- files are only reachable through server-issued signed URLs.
insert into storage.buckets (id, name, public, file_size_limit)
values ('media', 'media', false, 52428800)
on conflict (id) do nothing;
