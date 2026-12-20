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
    new.coins := least(new.coins, 500); -- a guest's coins come along to a new account, up to 500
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
  -- coins only go up through submit_run (which sets powder.award) or an admin; the game itself may only spend them
  if not is_admin() and coalesce(current_setting('powder.award', true), '') <> '1' then
    new.coins := least(new.coins, old.coins);
  end if;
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

-- ---------------- runs, leaderboards, daily challenge ----------------
-- A run starts with a one-use token and ends with submit_run, which checks the run is plausible before it
-- pays coins or ranks the score. This is a set of plausibility checks, not proof: a determined cheater who
-- fakes a whole believable run can still get through, so admins can remove leaderboard rows.
create table if not exists public.run_tokens (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  board text not null,
  started_at timestamptz not null default now()
);
alter table public.run_tokens enable row level security; -- no policies: only the functions below touch it
revoke all on public.run_tokens from anon, authenticated;

create table if not exists public.scores (
  player_id uuid not null references public.players(id) on delete cascade,
  board text not null,            -- 'ski:<map>' or 'daily:<yyyy-mm-dd>'
  map_id text not null,
  score integer not null,
  time_ms integer not null,
  coins integer not null,
  ghost jsonb,                    -- 10 samples a second: x,y,z (x10) and rotation quaternion (x1000)
  created_at timestamptz not null default now(),
  primary key (player_id, board)
);
create index if not exists scores_board_rank on public.scores (board, score desc, time_ms);
alter table public.scores enable row level security;
drop policy if exists "anyone reads scores" on public.scores;
drop policy if exists "admins delete scores" on public.scores;
create policy "anyone reads scores" on public.scores for select using (true);
create policy "admins delete scores" on public.scores for delete to authenticated using (public.is_admin());
revoke insert, update on public.scores from anon, authenticated;
grant select on public.scores to anon, authenticated;
grant delete on public.scores to authenticated;

create table if not exists public.daily_claims (
  player_id uuid not null references public.players(id) on delete cascade,
  day date not null,
  primary key (player_id, day)
);
alter table public.daily_claims enable row level security;
revoke all on public.daily_claims from anon, authenticated;

-- map lengths in metres and the daily rotation; keep in step with MAPS in index.html
create or replace function public.map_len(m text) returns integer language sql immutable as $$
  select ('{"bunny":600,"valley":1100,"park":1000,"bigair":760,"pipe":900,"night":900,"glacier":1000,"back":1200,
    "moguls":900,"rails":900,"downhill":1800,"canyon":1100,"aurora":1000,"endless":0}'::jsonb ->> m)::integer
$$;
create or replace function public.daily_map(d date) returns text language sql immutable as $$
  select (array['bunny','valley','park','bigair','pipe','night','glacier','back','moguls','rails','downhill','canyon','aurora'])
    [((d - date '2026-01-01') % 13 + 13) % 13 + 1]
$$;
create or replace function public.daily_target(m text) returns integer language sql immutable as $$
  select 2000 + 1000 * coalesce(('{"bunny":1,"valley":3,"park":2,"bigair":4,"pipe":3,"night":5,"glacier":4,"back":5,
    "moguls":4,"rails":2,"downhill":4,"canyon":5,"aurora":3}'::jsonb ->> m)::integer, 3)
$$;

create or replace function public.start_run(p_board text) returns uuid
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  if not exists (select 1 from players where id = auth.uid() and not banned) then raise exception 'not allowed'; end if;
  if p_board !~ '^(ski:[a-z]{2,12}|daily:\d{4}-\d{2}-\d{2})$' then raise exception 'bad board'; end if;
  delete from run_tokens where player_id = auth.uid(); -- one run at a time per player
  insert into run_tokens (player_id, board) values (auth.uid(), p_board) returning id into t;
  return t;
end $$;

create or replace function public.submit_run(p_token uuid, p_map text, p_score integer, p_time_ms integer,
  p_coins integer, p_dist integer, p_frames jsonb, p_ranked boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  tk run_tokens; len integer; secs numeric; n integer; expect integer; i integer;
  z numeric; pz numeric; lastz numeric := 0; award integer; day date; total integer;
  rank integer := null; daily boolean := false;
begin
  delete from run_tokens where id = p_token and player_id = auth.uid() returning * into tk;
  if tk.id is null then raise exception 'run expired, start a new one'; end if;
  if not exists (select 1 from players where id = auth.uid() and not banned) then raise exception 'not allowed'; end if;
  len := map_len(p_map);
  if len is null then raise exception 'unknown map'; end if;
  if tk.board like 'ski:%' and tk.board <> 'ski:' || p_map then raise exception 'wrong map'; end if;
  day := (tk.started_at at time zone 'utc')::date;
  if tk.board like 'daily:%' and (tk.board <> 'daily:' || day or p_map <> daily_map(day)) then raise exception 'wrong daily map'; end if;
  -- the clock: game time can run slower than real time (pause, slow motion) but never faster
  if p_time_ms < 3000 or p_time_ms > 7200000 then raise exception 'bad time'; end if;
  if extract(epoch from now() - tk.started_at) * 1000 < p_time_ms * 0.95 then raise exception 'run finished too fast'; end if;
  secs := p_time_ms / 1000.0;
  if p_coins < 0 or p_coins > 900 or p_coins > secs * 12 + 20 then raise exception 'too many coins'; end if;
  if p_score < 0 or p_score > 30000 + secs * 15000 then raise exception 'score too high'; end if;
  if p_dist < 0 or p_dist > secs * 80 + 50 then raise exception 'too far'; end if;
  if len > 0 and len / secs > 80 then raise exception 'too fast'; end if;
  -- the ghost doubles as the path check: right number of samples, no forward jump faster than about 110 m/s
  if jsonb_typeof(p_frames) <> 'array' or jsonb_array_length(p_frames) % 7 <> 0 then raise exception 'bad ghost'; end if;
  n := jsonb_array_length(p_frames) / 7;
  expect := least(1800, ceil(p_time_ms / 100.0));
  if abs(n - expect) > 5 + expect / 50 then raise exception 'ghost does not match the time'; end if;
  pz := null;
  for i in 0 .. n - 1 loop
    z := (p_frames ->> (i * 7 + 2))::numeric / 10;
    if pz is not null and z - pz > 11 then raise exception 'moved too fast'; end if;
    pz := z; lastz := greatest(lastz, z);
  end loop;
  if n < 1800 then
    if len > 0 and lastz < len - 15 then raise exception 'did not reach the finish'; end if;
    if len = 0 and p_dist > lastz + 50 then raise exception 'distance does not match'; end if;
  end if;
  award := p_coins + least(500, p_score / 1000) + case when len = 0 then p_dist / 100 else 0 end;
  if tk.board like 'daily:%' and p_score >= daily_target(p_map) then
    insert into daily_claims values (auth.uid(), day) on conflict do nothing;
    if found then daily := true; award := award + 150; end if;
  end if;
  perform set_config('powder.award', '1', true);
  update players set coins = least(100000000, coins + award) where id = auth.uid() returning coins into total;
  perform set_config('powder.award', '', true);
  if p_ranked then
    insert into scores as s (player_id, board, map_id, score, time_ms, coins, ghost)
      values (auth.uid(), tk.board, p_map, p_score, p_time_ms, p_coins, case when n <= 1800 then p_frames end)
      on conflict (player_id, board) do update set score = excluded.score, time_ms = excluded.time_ms,
        coins = excluded.coins, ghost = excluded.ghost, created_at = now()
      where excluded.score > s.score or (excluded.score = s.score and excluded.time_ms < s.time_ms);
    select count(*) + 1 into rank from scores where board = tk.board and
      (score > p_score or (score = p_score and time_ms < p_time_ms));
  end if;
  return jsonb_build_object('coins', total, 'award', award, 'rank', rank, 'daily', daily);
end $$;
revoke all on function public.start_run(text) from public, anon;
revoke all on function public.submit_run(uuid, text, integer, integer, integer, integer, jsonb, boolean) from public, anon;
grant execute on function public.start_run(text) to authenticated;
grant execute on function public.submit_run(uuid, text, integer, integer, integer, integer, jsonb, boolean) to authenticated;

-- ---------------- announcements: the owner messages everyone with the game open ----------------
create table if not exists public.announcements (
  id bigint generated always as identity primary key,
  msg text not null check (char_length(msg) between 1 and 280),
  created_by uuid not null default auth.uid() references public.players(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.announcements enable row level security;
drop policy if exists "anyone reads announcements" on public.announcements;
drop policy if exists "owner announces" on public.announcements;
create policy "anyone reads announcements" on public.announcements for select using (true);
create policy "owner announces" on public.announcements for insert to authenticated
  with check (public.is_owner() and created_by = auth.uid());
grant select on public.announcements to anon, authenticated;
grant insert (msg) on public.announcements to authenticated;
do $$ begin
  alter publication supabase_realtime add table public.announcements;
exception when duplicate_object then null; end $$;

-- ---------------- friends: a request from a to b, accepted by b ----------------
create table if not exists public.friends (
  a uuid not null default auth.uid() references public.players(id) on delete cascade,
  b uuid not null references public.players(id) on delete cascade,
  accepted boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (a, b),
  check (a <> b)
);
create unique index if not exists friends_pair on public.friends (least(a, b), greatest(a, b));
alter table public.friends enable row level security;
drop policy if exists "see own friendships" on public.friends;
drop policy if exists "send requests" on public.friends;
drop policy if exists "accept requests" on public.friends;
drop policy if exists "remove friendships" on public.friends;
create policy "see own friendships" on public.friends for select to authenticated using (auth.uid() in (a, b));
create policy "send requests" on public.friends for insert to authenticated with check (a = auth.uid() and not accepted);
create policy "accept requests" on public.friends for update to authenticated using (b = auth.uid()) with check (b = auth.uid());
create policy "remove friendships" on public.friends for delete to authenticated using (auth.uid() in (a, b));
grant select, delete on public.friends to authenticated;
grant insert (b) on public.friends to authenticated;
grant update (accepted) on public.friends to authenticated;
-- at most 100 friendships and requests per player
create or replace function public.friends_cap() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from friends where a = new.a or b = new.a) >= 100 then raise exception 'friend list is full'; end if;
  return new;
end $$;
drop trigger if exists friends_cap on public.friends;
create trigger friends_cap before insert on public.friends for each row execute function public.friends_cap();
do $$ begin
  alter publication supabase_realtime add table public.friends;
exception when duplicate_object then null; end $$;

-- ---------------- custom maps: built in the map editor, shared with editors ----------------
create table if not exists public.custom_maps (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.players(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  doc jsonb not null default '{}' check (pg_column_size(doc) < 200000),
  editors uuid[] not null default '{}' check (cardinality(editors) <= 20),
  public boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.custom_maps enable row level security;
drop policy if exists "see shared maps" on public.custom_maps;
drop policy if exists "create own maps" on public.custom_maps;
drop policy if exists "edit maps" on public.custom_maps;
drop policy if exists "delete own maps" on public.custom_maps;
create policy "see shared maps" on public.custom_maps for select using (public or owner_id = auth.uid() or auth.uid() = any(editors));
create policy "create own maps" on public.custom_maps for insert to authenticated with check (owner_id = auth.uid());
create policy "edit maps" on public.custom_maps for update to authenticated
  using (owner_id = auth.uid() or auth.uid() = any(editors)) with check (owner_id = auth.uid() or auth.uid() = any(editors));
create policy "delete own maps" on public.custom_maps for delete to authenticated using (owner_id = auth.uid());
grant select on public.custom_maps to anon, authenticated;
grant insert (name, doc, editors, public) on public.custom_maps to authenticated;
grant update (name, doc, editors, public) on public.custom_maps to authenticated;
grant delete on public.custom_maps to authenticated;
-- editors may change the map but not who can edit or see it; at most 20 maps per player
create or replace function public.custom_maps_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if (select count(*) from custom_maps where owner_id = new.owner_id) >= 20 then raise exception 'you can keep up to 20 maps'; end if;
  elsif old.owner_id <> auth.uid() then
    new.editors := old.editors; new.public := old.public;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists custom_maps_guard on public.custom_maps;
create trigger custom_maps_guard before insert or update on public.custom_maps for each row execute function public.custom_maps_guard();

-- After you create your own account in the game and pick a username, make yourself owner (change the name):
-- update public.players set role = 'owner' where lower(username) = lower('zyxanite');
