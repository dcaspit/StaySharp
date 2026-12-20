-- DevRealm v1: minimal auth profiles + cloud saves

-- profiles ---------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  handle text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_handle_format check (handle is null or handle ~ '^[A-Za-z][A-Za-z0-9_]{2,19}$')
);

create unique index profiles_handle_lower_unique
  on public.profiles (lower(handle))
  where handle is not null;

-- player_saves -----------------------------------------------------------
create table public.player_saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  schema_version integer not null default 1,
  save_data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- updated_at trigger -----------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger player_saves_set_updated_at
  before update on public.player_saves
  for each row execute function public.set_updated_at();

-- privileges -------------------------------------------------------------
revoke all on public.profiles, public.player_saves from anon, public;
grant select, insert, update, delete on public.profiles, public.player_saves to authenticated;

-- row level security -----------------------------------------------------
alter table public.profiles enable row level security;
alter table public.player_saves enable row level security;

create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "profiles_delete_own"
  on public.profiles for delete
  to authenticated
  using ((select auth.uid()) = id);

create policy "player_saves_select_own"
  on public.player_saves for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "player_saves_insert_own"
  on public.player_saves for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "player_saves_update_own"
  on public.player_saves for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "player_saves_delete_own"
  on public.player_saves for delete
  to authenticated
  using ((select auth.uid()) = user_id);
