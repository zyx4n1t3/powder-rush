-- Powder Rush: player accounts on Supabase.
-- Run once: Supabase dashboard > SQL Editor > New query > paste this file > Run. Safe to run again.

create table if not exists public.players (
  id uuid primary key references auth.users(id) on delete cascade, -- one row per login = one username per account
  username text not null check (username ~ '^[A-Za-z0-9_]{3,16}$'),
  coins integer not null default 0 check (coins between 0 and 100000000),
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 8192), -- owned items, gear, outfit, trail
  role text not null default 'player' check (role in ('player', 'admin', 'owner')),
  banned boolean not null default false,
  grant_coins integer,                 -- coin total set by an admin; the game applies it when grant_t is newer
  grant_t bigint not null default 0,
  updated_at timestamptz not null default now()
);
-- usernames are unique ignoring case, enforced by the database so two sign-ups can never get the same name
create unique index if not exists players_username_key on public.players (lower(username));

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from players where id = auth.uid() and role in ('admin', 'owner') and not banned)
$$;
create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from players where id = auth.uid() and role = 'owner' and not banned)
$$;
create or replace function public.username_free(n text) returns boolean
language sql stable set search_path = public as $$
  select not exists (select 1 from players where lower(username) = lower(n))
$$;

-- Players may only change their own progress. Role, ban and coin grants are admin-only;
-- only the owner hands out admin, and nobody becomes owner from the game.
create or replace function public.players_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if; -- SQL editor / service role
  if tg_op = 'INSERT' then
    new.role := 'player'; new.banned := false; new.grant_coins := null; new.grant_t := 0;
    new.updated_at := now();
    return new;
  end if;
  new.id := old.id;
  if old.role = 'owner' and auth.uid() <> old.id then
    raise exception 'only the owner can change the owner account';
  end if;
  if not is_admin() then
    new.role := old.role; new.banned := old.banned;
    new.grant_coins := old.grant_coins; new.grant_t := old.grant_t;
  elsif not is_owner() then
    new.role := old.role;
  end if;
  if new.role = 'owner' and old.role <> 'owner' then new.role := old.role; end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists players_guard on public.players;
create trigger players_guard before insert or update on public.players
  for each row execute function public.players_guard();

alter table public.players enable row level security;
drop policy if exists "anyone reads players" on public.players;
drop policy if exists "create own player" on public.players;
drop policy if exists "update own or admin" on public.players;
create policy "anyone reads players" on public.players for select using (true);
create policy "create own player" on public.players for insert to authenticated with check (id = auth.uid());
create policy "update own or admin" on public.players for update to authenticated
  using ((id = auth.uid() and not banned) or public.is_admin()) with check (true);
revoke delete on public.players from anon, authenticated;
grant select on public.players to anon, authenticated;
grant insert, update on public.players to authenticated;

-- live updates, so coin grants and bans reach a player while the game is open
do $$ begin
  alter publication supabase_realtime add table public.players;
exception when duplicate_object then null; end $$;

-- After you create your own account in the game and pick a username, make yourself owner (change the name):
-- update public.players set role = 'owner' where lower(username) = lower('zyxanite');
