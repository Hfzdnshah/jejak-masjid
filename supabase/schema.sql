-- Jejak Masjid: community backend
-- Already applied to the jejak-masjid project (ap-southeast-1). Kept here as the record,
-- and to set up a fresh project: Dashboard > SQL Editor > paste all > Run.

-- ---------- Profiles ----------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_.]{3,20}$'),
  display_name text check (char_length(display_name) <= 30),
  accepted_terms_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- ---------- Check-ins (the wall posts) ----------
create table public.checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  masjid_id text not null,                -- OpenStreetMap id, e.g. "node/123", or "custom/…"
  masjid_name text not null check (char_length(masjid_name) <= 120),
  masjid_lat double precision,
  masjid_lon double precision,
  state text,
  prayer text not null check (prayer in ('Subuh','Zohor','Asar','Maghrib','Isyak','Jumaat','Terawih')),
  caption text check (char_length(caption) <= 300),
  tags text[] not null default '{}',
  photo_path text not null,               -- path inside the "wall" storage bucket
  hidden boolean not null default false,  -- set automatically after 3 reports, or by you
  created_at timestamptz not null default now()
);
create index checkins_user_idx on public.checkins (user_id, created_at desc);
create index checkins_masjid_idx on public.checkins (masjid_id, created_at desc);
create index checkins_recent_idx on public.checkins (created_at desc);

-- ---------- Follows, blocks, reports ----------
create table public.follows (
  follower uuid not null default auth.uid() references public.profiles on delete cascade,
  following uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower, following),
  check (follower <> following)
);

create table public.blocks (
  blocker uuid not null default auth.uid() references public.profiles on delete cascade,
  blocked uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid not null default auth.uid() references public.profiles on delete cascade,
  checkin_id uuid not null references public.checkins on delete cascade,
  reason text not null check (char_length(reason) <= 200),
  created_at timestamptz not null default now(),
  unique (reporter, checkin_id)
);

-- Hide a post automatically once 3 different people report it.
create function public.hide_reported() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.reports where checkin_id = new.checkin_id) >= 3 then
    update public.checkins set hidden = true where id = new.checkin_id;
  end if;
  return new;
end $$;
revoke execute on function public.hide_reported() from public, anon, authenticated;
create trigger reports_hide after insert on public.reports
  for each row execute function public.hide_reported();

-- True if either user has blocked the other. Kept in a private schema so it
-- can't be called through the API (that would reveal who blocked whom).
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
create function private.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.blocks where (blocker = a and blocked = b) or (blocker = b and blocked = a));
$$;
revoke execute on function private.is_blocked(uuid, uuid) from public, anon;
grant execute on function private.is_blocked(uuid, uuid) to authenticated;

-- ---------- Row level security ----------
alter table public.profiles enable row level security;
alter table public.checkins enable row level security;
alter table public.follows  enable row level security;
alter table public.blocks   enable row level security;
alter table public.reports  enable row level security;

create policy "profiles readable by signed-in users" on public.profiles
  for select to authenticated using (true);
create policy "create own profile" on public.profiles
  for insert to authenticated with check (id = auth.uid());
create policy "update own profile" on public.profiles
  for update to authenticated using (id = auth.uid());

create policy "see visible posts, never from blocked users" on public.checkins
  for select to authenticated
  using (user_id = auth.uid() or (not hidden and not private.is_blocked((select auth.uid()), user_id)));
create policy "post as yourself" on public.checkins
  for insert to authenticated with check (user_id = auth.uid());
create policy "delete own posts" on public.checkins
  for delete to authenticated using (user_id = auth.uid());

create policy "follows readable" on public.follows
  for select to authenticated using (true);
create policy "follow as yourself" on public.follows
  for insert to authenticated with check (follower = auth.uid());
create policy "unfollow as yourself" on public.follows
  for delete to authenticated using (follower = auth.uid());

create policy "see own blocks" on public.blocks
  for select to authenticated using (blocker = auth.uid());
create policy "block as yourself" on public.blocks
  for insert to authenticated with check (blocker = auth.uid());
create policy "unblock as yourself" on public.blocks
  for delete to authenticated using (blocker = auth.uid());

create policy "report as yourself" on public.reports
  for insert to authenticated with check (reporter = auth.uid());
-- Reports have no select policy: only you can read them, in the dashboard.

-- ---------- Photo storage ----------
-- Public bucket: anyone with a photo's link can view it. Uploads go in a folder named after the user.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wall', 'wall', true, 3145728, array['image/jpeg','image/png','image/heic','image/webp']);

create policy "upload into own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'wall' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete own photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'wall' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- Moderation, for you ----------
-- See reported posts, newest first:
--   select r.created_at, r.reason, c.id, c.caption, c.photo_path, p.username
--   from reports r join checkins c on c.id = r.checkin_id join profiles p on p.id = c.user_id
--   order by r.created_at desc;
-- Remove a post:           delete from checkins where id = '…';
-- Ban a user (and posts):  delete from auth.users where id = '…';

-- ---------- Added later (already applied) ----------
-- Photo size, for the Explore grid
alter table public.checkins
  add column photo_w integer check (photo_w is null or photo_w between 1 and 20000),
  add column photo_h integer check (photo_h is null or photo_h between 1 and 20000);
create index checkins_state_recent_idx on public.checkins (state, created_at desc);

-- Countries: masjids around the world
alter table public.checkins
  add column country text check (char_length(country) <= 80),
  add column country_code text check (country_code ~ '^[A-Z]{2}$');
create index checkins_country_recent_idx on public.checkins (country_code, created_at desc);

-- "MasyaAllah" reactions: one per user per post, only on posts you can see
create table public.reactions (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  checkin_id uuid not null references public.checkins on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, checkin_id)
);
create index reactions_checkin_idx on public.reactions (checkin_id);
alter table public.reactions enable row level security;
create policy "reactions on visible posts" on public.reactions
  for select to authenticated using (exists (select 1 from public.checkins c where c.id = checkin_id));
create policy "react as yourself" on public.reactions
  for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.checkins c where c.id = checkin_id));
create policy "remove own reaction" on public.reactions
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------- Game layer: XP, levels, friendly leaderboards (already applied) ----------
-- Tallies live on the profile. The client recomputes them from its own check-ins
-- and writes them here via the existing "update own profile" policy.
alter table public.profiles
  add column if not exists xp integer not null default 0 check (xp >= 0),
  add column if not exists level integer not null default 1 check (level >= 1),
  add column if not exists masjid_count integer not null default 0 check (masjid_count >= 0),
  add column if not exists longest_streak integer not null default 0 check (longest_streak >= 0),
  add column if not exists countries_count integer not null default 0 check (countries_count >= 0);

-- profiles RLS stays closed. This SECURITY DEFINER function is the ONLY public view
-- of other users, and it returns a public name + the four tallies + xp/level only:
-- never email, location, or raw check-ins. Excludes anyone the caller has blocked.
create or replace function public.leaderboard(metric text default 'masjids')
returns table (
  username text, display_name text, xp integer, level integer,
  masjid_count integer, longest_streak integer, countries_count integer
)
language sql stable security definer set search_path = public as $$
  select p.username, p.display_name, p.xp, p.level,
         p.masjid_count, p.longest_streak, p.countries_count
  from public.profiles p
  where p.masjid_count > 0
    and not exists (
      select 1 from public.blocks b
      where (b.blocker = auth.uid() and b.blocked = p.id)
         or (b.blocker = p.id and b.blocked = auth.uid())
    )
  order by
    case when metric = 'streak'    then p.longest_streak
         when metric = 'countries' then p.countries_count
         else p.masjid_count end desc,
    p.xp desc
  limit 50;
$$;
grant execute on function public.leaderboard(text) to anon, authenticated;
