-- ============================================================
-- Migration: 001_initial_schema
-- ============================================================

-- Profiles (extends auth.users)
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- Media table
-- ============================================================
create table public.media (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid references public.profiles (id) on delete set null,
  type           text not null check (type in ('image', 'audio')),
  original_name  text not null,
  file_size      int  not null,
  mime_type      text not null,
  storage_path   text not null,
  file_hash      text not null,
  share_token    text not null unique default gen_random_uuid()::text,
  expires_at     timestamptz not null,
  deleted_at     timestamptz,
  created_at     timestamptz not null default now()
);

alter table public.media enable row level security;

-- Owners can read their own media
create policy "Users can read own media"
  on public.media for select
  using (auth.uid() = user_id);

-- Owners can insert media
create policy "Users can insert media"
  on public.media for insert
  with check (auth.uid() = user_id);

-- Owners can soft-delete their own media
create policy "Users can delete own media"
  on public.media for update
  using (auth.uid() = user_id);

-- Guest uploads (user_id is null) — allowed via service role only
-- Share link resolution uses service role, bypasses RLS

-- Index for fast token lookups
create index media_share_token_idx on public.media (share_token);

-- Index for expiry cleanup jobs
create index media_expires_at_idx on public.media (expires_at);

-- Index for user dashboard queries
create index media_user_id_idx on public.media (user_id);
