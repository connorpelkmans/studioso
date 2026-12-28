-- Studyboard 1.11

-- Codes like K7P4-QD9X (no 0/O or 1/I/L, made from secure random bytes)
create or replace function public.sbg_new_code() returns text
language plpgsql volatile set search_path = public as $$
declare
  a constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  b bytea;
  s text := '';
  i int;
  v int;
begin
  while length(s) < 9 loop
    b := uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid());
    for i in 0..31 loop
      continue when i in (6, 8, 22, 24);          -- the uuid version and variant bytes are not fully random
      v := get_byte(b, i);
      continue when v >= 248;                     -- 248 = 8 * 31: keep only bytes that divide evenly
      s := s || substr(a, 1 + (v % 31), 1);
      if length(s) = 4 then s := s || '-'; end if;
      exit when length(s) = 9;
    end loop;
  end loop;
  return s;
end $$;

-- Tidies a typed or pasted code
create or replace function public.sbg_norm_code(p text) returns text
language sql immutable set search_path = public as $$
  select case length(x) when 8 then substr(x, 1, 4) || '-' || substr(x, 5, 4) else x end   -- codes are 8 characters (K7P4-QD9X), nothing else matches
  from (select upper(regexp_replace(coalesce(p, ''), '[^A-Za-z0-9]', '', 'g')) as x) q
$$;

-- Tables
create table if not exists public.study_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  display_name text not null check (char_length(btrim(display_name)) between 1 and 40),
  updated_at timestamptz not null default now()
);

create table if not exists public.shared_decks (
  code text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  deck_id text not null,
  name text not null check (char_length(name) between 1 and 200),
  sharer_name text not null default '',
  card_count int not null default 0,
  data jsonb not null check (octet_length(data::text) < 3000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, deck_id)
);

create table if not exists public.study_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  course text not null default '' check (char_length(course) <= 80),
  owner_id uuid not null references auth.users(id) on delete cascade,
  invite_code text not null unique,
  created_at timestamptz not null default now()
);
-- Deleting a group only hides it for 30 days (see "Deleted groups" at the end)
alter table public.study_groups add column if not exists deleted_at timestamptz;

create table if not exists public.group_members (
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  display_name text not null default '',
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index if not exists group_members_user_idx on public.group_members (user_id);

create table if not exists public.group_items (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  author_name text not null default '',
  kind text not null check (kind in ('deck', 'task')),
  ref_id text not null default '',
  title text not null check (char_length(title) between 1 and 300),
  data jsonb not null default '{}'::jsonb check (octet_length(data::text) < 3000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists group_items_group_idx on public.group_items (group_id);

create table if not exists public.group_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  author_name text not null default '',
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists group_messages_group_idx on public.group_messages (group_id, created_at desc);
create index if not exists group_messages_user_idx on public.group_messages (user_id, created_at);   -- the posting limits below

-- Helpers used by the rules (security definer so the rules don't loop)
create or replace function public.sbg_is_member(gid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members m join public.study_groups g on g.id = m.group_id
                 where m.group_id = gid and m.user_id = auth.uid() and g.deleted_at is null)
$$;
create or replace function public.sbg_is_owner(gid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.study_groups g where g.id = gid and g.owner_id = auth.uid() and g.deleted_at is null)
$$;
create or replace function public.sbg_my_name() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select display_name from public.study_profiles where user_id = auth.uid()), 'Classmate')
$$;

-- Row level security
alter table public.study_profiles enable row level security;
alter table public.shared_decks enable row level security;
alter table public.study_groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_items enable row level security;
alter table public.group_messages enable row level security;

-- Your profile: only you can read or change it
drop policy if exists "profile own read" on public.study_profiles;
create policy "profile own read" on public.study_profiles for select to authenticated using (user_id = auth.uid());
drop policy if exists "profile own insert" on public.study_profiles;
create policy "profile own insert" on public.study_profiles for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "profile own update" on public.study_profiles;
create policy "profile own update" on public.study_profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Shared decks: you see and stop your own
drop policy if exists "shared deck own read" on public.shared_decks;
create policy "shared deck own read" on public.shared_decks for select to authenticated using (owner_id = auth.uid());
drop policy if exists "shared deck own delete" on public.shared_decks;
create policy "shared deck own delete" on public.shared_decks for delete to authenticated using (owner_id = auth.uid());

-- Groups: members read; the owner renames (name and course only) and deletes
drop policy if exists "group member read" on public.study_groups;
create policy "group member read" on public.study_groups for select to authenticated using (public.sbg_is_member(id));
drop policy if exists "group owner update" on public.study_groups;
create policy "group owner update" on public.study_groups for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "group owner delete" on public.study_groups;
create policy "group owner delete" on public.study_groups for delete to authenticated using (owner_id = auth.uid() and deleted_at is null);
revoke insert, update on public.study_groups from anon, authenticated;
grant select, delete on public.study_groups to authenticated;
grant update (name, course) on public.study_groups to authenticated;

-- Members: members see each other
drop policy if exists "member read" on public.group_members;
create policy "member read" on public.group_members for select to authenticated using (public.sbg_is_member(group_id));
drop policy if exists "member leave or removed" on public.group_members;
create policy "member leave or removed" on public.group_members for delete to authenticated
  using ((user_id = auth.uid() and role <> 'owner') or (public.sbg_is_owner(group_id) and user_id <> auth.uid()));
revoke insert, update on public.group_members from anon, authenticated;
grant select, delete on public.group_members to authenticated;

-- Shared decks and deadlines in a group
drop policy if exists "item member read" on public.group_items;
create policy "item member read" on public.group_items for select to authenticated using (public.sbg_is_member(group_id));
drop policy if exists "item member insert" on public.group_items;
create policy "item member insert" on public.group_items for insert to authenticated with check (user_id = auth.uid() and public.sbg_is_member(group_id));
drop policy if exists "item own update" on public.group_items;
create policy "item own update" on public.group_items for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and public.sbg_is_member(group_id));
drop policy if exists "item own or owner delete" on public.group_items;
create policy "item own or owner delete" on public.group_items for delete to authenticated using (user_id = auth.uid() or public.sbg_is_owner(group_id));

-- Message board
drop policy if exists "message member read" on public.group_messages;
create policy "message member read" on public.group_messages for select to authenticated using (public.sbg_is_member(group_id));
drop policy if exists "message member insert" on public.group_messages;
create policy "message member insert" on public.group_messages for insert to authenticated with check (user_id = auth.uid() and public.sbg_is_member(group_id));
drop policy if exists "message own or owner delete" on public.group_messages;
create policy "message own or owner delete" on public.group_messages for delete to authenticated using (user_id = auth.uid() or public.sbg_is_owner(group_id));
revoke update on public.group_messages from anon, authenticated;

revoke all on public.study_profiles, public.shared_decks, public.study_groups, public.group_members, public.group_items, public.group_messages from anon;
revoke truncate, references, trigger on public.study_profiles, public.shared_decks, public.study_groups, public.group_members, public.group_items, public.group_messages from authenticated;
-- A profile's name is the only thing the app writes directly. The username, when it last changed, the birthday and the face
-- go through their own functions (set_username, set_birthdate, set_my_face), which hold the rules: reserved and rude names,
-- one change a month, a birthday that can't be changed, nobody under 13. (user_id is in the update list because saving the
-- name is an upsert; the policies keep it to your own row.)
revoke insert, update on public.study_profiles from authenticated;
grant insert (user_id, display_name) on public.study_profiles to authenticated;
grant update (user_id, display_name) on public.study_profiles to authenticated;

-- Triggers: names and times are filled in by the database, not the app
-- Decks and quizzes each person shares in a group: 5 of each on the free plan (studyboard_config limits -> free -> groupDecks,
-- groupQuizzes); no count with Pro or in a Pro group. Everyone's shared group items also stay under the 50 MB cap (sbg_size_cap):
-- a shared deck or quiz is about 10 KB, so that cap is what limits Pro.
create or replace function public.sbg_share_count_check(p_group uuid, p_user uuid, p_kind text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare pro boolean := true; lim bigint; nm text := case when p_kind = 'quiz' then 'quizzes' else 'decks' end; key text := case when p_kind = 'quiz' then 'groupQuizzes' else 'groupDecks' end;
begin
  if p_user is null then return; end if;
  if to_regproc('public.studyboard_paywall') is not null and to_regproc('public.studyboard_limits_pro') is not null then
    execute 'select not public.studyboard_paywall() or public.studyboard_limits_pro($1)' into pro using p_user;
  end if;
  if not pro and to_regproc('public.plans_group_is_pro') is not null then execute 'select public.plans_group_is_pro($1)' into pro using p_group; end if;
  if pro then return; end if;
  if to_regclass('public.studyboard_config') is not null then
    execute 'select (value -> ''free'' ->> $1)::bigint from public.studyboard_config where key = ''limits''' into lim using key;
  end if;
  lim := coalesce(lim, 5);
  perform pg_advisory_xact_lock(hashtextextended('sbg-share:' || p_group::text || ':' || p_user::text || ':' || nm, 0));
  if (select count(*) from public.group_items where group_id = p_group and user_id = p_user and kind = p_kind) >= lim then
    raise exception '%', format('You''ve shared %s %s in this group, the most on the free plan. Remove one you shared first, or go Pro (or share it in a Pro group) to share as many as you like.', lim, nm)
      using errcode = 'P0001';
  end if;
end $$;
revoke all on function public.sbg_share_count_check(uuid, uuid, text) from public, anon, authenticated;

create or replace function public.sbg_stamp() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.user_id := auth.uid();
    new.author_name := public.sbg_my_name();
    new.created_at := now();
    if tg_table_name = 'group_items' then
      new.updated_at := now();
      if (select count(*) from public.group_items where group_id = new.group_id and user_id = new.user_id) >= 500 then
        raise exception 'This group already holds 500 of your shared items. Remove some first.';
      end if;
      if new.kind in ('deck', 'quiz') then perform public.sbg_share_count_check(new.group_id, new.user_id, new.kind); end if;
    end if;
    if tg_table_name = 'group_messages' then
      new.pinned := false;
      if (select count(*) from public.group_messages where user_id = new.user_id and created_at > now() - interval '1 minute') >= 20 then
        raise exception 'You are posting too fast. Try again in a minute.';
      end if;
      if (select count(*) from public.group_messages where user_id = new.user_id and created_at > now() - interval '1 day') >= 500 then
        raise exception 'You have posted 500 messages today. Try again tomorrow.';
      end if;
    end if;
  else
    new.id := old.id; new.group_id := old.group_id; new.user_id := old.user_id;
    new.author_name := old.author_name; new.created_at := old.created_at;
    -- (what kind of item it is never changes: the limits on shared decks and quizzes are checked when it's added)
    if tg_table_name = 'group_items' then new.updated_at := now(); new.kind := old.kind; end if;
  end if;
  return new;
end $$;
drop trigger if exists sbg_items_stamp on public.group_items;
create trigger sbg_items_stamp before insert or update on public.group_items for each row execute function public.sbg_stamp();
drop trigger if exists sbg_messages_stamp on public.group_messages;
create trigger sbg_messages_stamp before insert on public.group_messages for each row execute function public.sbg_stamp();
-- a trigger function: only ever run by its trigger, never called through the API
revoke execute on function public.sbg_stamp() from public, anon, authenticated;

create or replace function public.sbg_profile_sync() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  update public.group_members set display_name = new.display_name where user_id = new.user_id;
  update public.shared_decks set sharer_name = new.display_name where owner_id = new.user_id;
  update public.group_items set author_name = new.display_name where user_id = new.user_id;
  update public.group_messages set author_name = new.display_name where user_id = new.user_id;
  return new;
end $$;
drop trigger if exists sbg_profile_sync on public.study_profiles;
create trigger sbg_profile_sync before insert or update on public.study_profiles for each row execute function public.sbg_profile_sync();
-- a trigger function: only ever run by its trigger, never called through the API
revoke execute on function public.sbg_profile_sync() from public, anon, authenticated;

-- Functions the app calls
create or replace function public.share_deck(p_deck_id text, p_name text, p_data jsonb, p_count int) returns text
language plpgsql security definer set search_path = public as $$
declare c text; me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  select code into c from public.shared_decks where owner_id = me and deck_id = p_deck_id;
  if c is not null then
    update public.shared_decks set name = left(p_name, 200), data = p_data, card_count = greatest(0, p_count),
      sharer_name = public.sbg_my_name(), updated_at = now() where code = c;
    return c;
  end if;
  if (select count(*) from public.shared_decks where owner_id = me) >= 200 then raise exception 'You can share up to 200 decks'; end if;
  loop
    c := public.sbg_new_code();
    exit when not exists (select 1 from public.shared_decks where code = c);
  end loop;
  insert into public.shared_decks (code, owner_id, deck_id, name, sharer_name, card_count, data)
    values (c, me, p_deck_id, left(p_name, 200), public.sbg_my_name(), greatest(0, p_count), p_data);
  return c;
end $$;

-- Open one shared deck by its code
create or replace function public.sbg_lookup_ok() returns boolean
language plpgsql volatile security definer set search_path = public as $$
begin
  if to_regprocedure('public.studyboard_rate_hit(text,integer,integer)') is null then return true; end if;
  return public.studyboard_rate_hit('code:' || coalesce(auth.uid()::text, 'anon'), 30, 3600);
end $$;

drop function if exists public.get_shared_deck(text);
create or replace function public.get_shared_deck(p_code text)
returns table (code text, name text, sharer_name text, card_count int, data jsonb, updated_at timestamptz, is_mine boolean)
language plpgsql volatile security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  if not public.sbg_lookup_ok() then raise exception 'Too many code lookups. Try again in an hour.'; end if;
  return query select d.code, d.name, d.sharer_name, d.card_count, d.data, d.updated_at, d.owner_id = auth.uid()
  from public.shared_decks d
  where d.code = public.sbg_norm_code(p_code) and (not d.hidden or d.owner_id = auth.uid());   -- (hidden: taken down after a report or a copyright notice)
end $$;

-- Make a group; you become its owner
create or replace function public.create_group(p_name text, p_course text) returns uuid
language plpgsql security definer set search_path = public as $$
declare g uuid; c text; me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  if to_regclass('public.group_suspended') is not null and exists (select 1 from public.group_suspended where user_id = me) then
    raise exception 'Your account can''t use study groups after a report was reviewed. The rest of Studyboard works as usual.';
  end if;
  if (select count(*) from public.study_groups where owner_id = me and deleted_at is null) >= 50 then raise exception 'You can own up to 50 groups'; end if;
  loop
    c := public.sbg_new_code();
    exit when not exists (select 1 from public.study_groups where invite_code = c);
  end loop;
  insert into public.study_groups (name, course, owner_id, invite_code) values (btrim(p_name), btrim(coalesce(p_course, '')), me, c) returning id into g;
  insert into public.group_members (group_id, user_id, role, display_name) values (g, me, 'owner', public.sbg_my_name());
  return g;
end $$;

-- See a group before joining, by its invite code (with its kind, so a group project's invite reads as one)
drop function if exists public.group_preview(text);
create or replace function public.group_preview(p_code text)
returns table (id uuid, name text, course text, member_count int, owner_name text, is_member boolean, kind text, project_due date)
language plpgsql volatile security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  if not public.sbg_lookup_ok() then raise exception 'Too many code lookups. Try again in an hour.'; end if;
  return query select g.id, g.name, g.course,
    (select count(*)::int from public.group_members m where m.group_id = g.id),
    coalesce((select m.display_name from public.group_members m where m.group_id = g.id and m.role = 'owner' limit 1), ''),
    exists (select 1 from public.group_members m where m.group_id = g.id and m.user_id = auth.uid()),
    coalesce(g.kind, 'study'), g.project_due
  from public.study_groups g
  where g.invite_code = public.sbg_norm_code(p_code) and g.deleted_at is null
    and coalesce(to_jsonb(g) ->> 'kind', 'study') <> 'course';   -- Course Hubs are joined from the course page, never by a code
end $$;

-- Removed by the owner
create table if not exists public.group_bans (
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  banned_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index if not exists group_bans_user_idx on public.group_bans (user_id);
alter table public.group_bans enable row level security;   -- no policies: only the functions below touch it
revoke all on public.group_bans from public, anon, authenticated;

create or replace function public.sbg_member_removed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and auth.uid() <> old.user_id
     and exists (select 1 from public.study_groups g where g.id = old.group_id)
     and exists (select 1 from auth.users u where u.id = old.user_id) then
    insert into public.group_bans (group_id, user_id) values (old.group_id, old.user_id)
      on conflict (group_id, user_id) do update set banned_at = now();
  end if;
  return old;
end $$;
revoke all on function public.sbg_member_removed() from public, anon, authenticated;
drop trigger if exists sbg_member_removed on public.group_members;
create trigger sbg_member_removed after delete on public.group_members for each row execute function public.sbg_member_removed();

-- Join a group by its invite code
create or replace function public.join_group(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare g uuid; me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  if not public.sbg_lookup_ok() then raise exception 'Too many code lookups. Try again in an hour.'; end if;
  select x.id into g from public.study_groups x where x.invite_code = public.sbg_norm_code(p_code) and x.deleted_at is null
    and coalesce(to_jsonb(x) ->> 'kind', 'study') <> 'course';   -- Course Hubs: only from the course page (supabase-classmates.sql)
  if g is null then return null; end if;
  if to_regclass('public.group_suspended') is not null and exists (select 1 from public.group_suspended where user_id = me) then
    raise exception 'Your account can''t use study groups after a report was reviewed. The rest of Studyboard works as usual.';
  end if;
  if exists (select 1 from public.group_bans where group_id = g and user_id = me) then
    raise exception 'The group owner removed you from this group, so you can''t rejoin it.';
  end if;
  if not exists (select 1 from public.group_members where group_id = g and user_id = me) then
    if (select count(*) from public.group_members where group_id = g) >= 100 then raise exception 'This group is full (100 members)'; end if;
    insert into public.group_members (group_id, user_id, role, display_name) values (g, me, 'member', public.sbg_my_name());
  end if;
  return g;
end $$;

-- Owner only: a new invite code (the old link stops working)
create or replace function public.new_group_code(p_group uuid) returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not public.sbg_is_owner(p_group) then raise exception 'Only the group owner can do that'; end if;
  loop
    c := public.sbg_new_code();
    exit when not exists (select 1 from public.study_groups where invite_code = c);
  end loop;
  update public.study_groups set invite_code = c where id = p_group;
  return c;
end $$;

revoke all on function public.sbg_new_code(), public.sbg_norm_code(text), public.sbg_lookup_ok(), public.sbg_is_member(uuid), public.sbg_is_owner(uuid), public.sbg_my_name(),
  public.share_deck(text, text, jsonb, int), public.get_shared_deck(text), public.create_group(text, text),
  public.group_preview(text), public.join_group(text), public.new_group_code(uuid) from public, anon;
grant execute on function public.sbg_is_member(uuid), public.sbg_is_owner(uuid), public.sbg_my_name(),
  public.share_deck(text, text, jsonb, int), public.get_shared_deck(text), public.create_group(text, text),
  public.group_preview(text), public.join_group(text), public.new_group_code(uuid) to authenticated;
-- Only used inside the functions above
revoke all on function public.sbg_new_code(), public.sbg_lookup_ok() from authenticated;

-- 1.12: quizzes, study sessions, weekly challenge, check-ins, reactions and pins
alter table public.group_items drop constraint if exists group_items_kind_check;
alter table public.group_items add constraint group_items_kind_check check (kind in ('deck', 'task', 'quiz', 'event')) not valid;

-- The owner can set a weekly focus goal (minutes per member)
alter table public.study_groups add column if not exists weekly_goal int not null default 0;
alter table public.study_groups drop constraint if exists study_groups_weekly_goal_check;
alter table public.study_groups add constraint study_groups_weekly_goal_check check (weekly_goal between 0 and 10080);
grant update (name, course, weekly_goal) on public.study_groups to authenticated;

-- Pinned messages (changed only through pin_message below)
alter table public.group_messages add column if not exists pinned boolean not null default false;

-- Quiz scores: your best and latest score on each shared quiz
create table if not exists public.group_quiz_scores (
  item_id uuid not null references public.group_items(id) on delete cascade,
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  best_correct int not null default 0,
  best_total int not null default 1,
  last_correct int not null default 0,
  last_total int not null default 1,
  attempts int not null default 1,
  updated_at timestamptz not null default now(),
  primary key (item_id, user_id)
);
create index if not exists group_quiz_scores_group_idx on public.group_quiz_scores (group_id);

-- Who can make a proposed study session
create table if not exists public.group_rsvps (
  item_id uuid not null references public.group_items(id) on delete cascade,
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null check (status in ('yes', 'maybe', 'no')),
  updated_at timestamptz not null default now(),
  primary key (item_id, user_id)
);
create index if not exists group_rsvps_group_idx on public.group_rsvps (group_id);

-- Weekly challenge
create table if not exists public.group_stats (
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  week date not null,
  focus_min int not null default 0 check (focus_min between 0 and 10080),
  quizzes int not null default 0 check (quizzes between 0 and 1000),
  updated_at timestamptz not null default now(),
  primary key (group_id, user_id, week)
);

-- Daily check-ins
create table if not exists public.group_checkins (
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  plan text not null default '' check (char_length(plan) <= 140),
  done boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (group_id, user_id, day)
);

-- Reactions on messages
create table if not exists public.group_reactions (
  message_id uuid not null references public.group_messages(id) on delete cascade,
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('like', 'love', 'laugh', 'party', 'fire', 'think')),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, kind)
);
create index if not exists group_reactions_group_idx on public.group_reactions (group_id);

alter table public.group_quiz_scores enable row level security;
alter table public.group_rsvps enable row level security;
alter table public.group_stats enable row level security;
alter table public.group_checkins enable row level security;
alter table public.group_reactions enable row level security;

-- Each score is shared with a name ('name') or anonymously ('anon')
alter table public.group_quiz_scores add column if not exists shown text not null default 'name';
alter table public.group_quiz_scores drop constraint if exists group_quiz_scores_shown_check;
alter table public.group_quiz_scores add constraint group_quiz_scores_shown_check check (shown in ('name', 'anon'));
drop policy if exists "score member read" on public.group_quiz_scores;
create policy "score member read" on public.group_quiz_scores for select to authenticated
  using (public.sbg_is_member(group_id) and (shown = 'name' or user_id = auth.uid()));
drop policy if exists "rsvp member read" on public.group_rsvps;
create policy "rsvp member read" on public.group_rsvps for select to authenticated using (public.sbg_is_member(group_id));
drop policy if exists "stats member read" on public.group_stats;
create policy "stats member read" on public.group_stats for select to authenticated using (public.sbg_is_member(group_id));
drop policy if exists "checkin member read" on public.group_checkins;
create policy "checkin member read" on public.group_checkins for select to authenticated using (public.sbg_is_member(group_id));
drop policy if exists "reaction member read" on public.group_reactions;
create policy "reaction member read" on public.group_reactions for select to authenticated using (public.sbg_is_member(group_id));

revoke all on public.group_quiz_scores, public.group_rsvps, public.group_stats, public.group_checkins, public.group_reactions from anon, authenticated;
grant select on public.group_quiz_scores, public.group_rsvps, public.group_stats, public.group_checkins, public.group_reactions to authenticated;

-- Record a quiz result
drop function if exists public.submit_quiz_score(uuid, int, int);
create or replace function public.submit_quiz_score(p_item uuid, p_correct int, p_total int, p_shown text default null) returns void
language plpgsql security definer set search_path = public as $$
declare gid uuid; me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  select group_id into gid from public.group_items where id = p_item and kind = 'quiz';
  if gid is null or not public.sbg_is_member(gid) then raise exception 'That quiz isn''t in one of your groups'; end if;
  if p_total is null or p_total < 1 or p_total > 500 or p_correct is null or p_correct < 0 or p_correct > p_total then raise exception 'That score isn''t valid'; end if;
  if p_shown is not null and p_shown not in ('name', 'anon') then raise exception 'Pick name or anonymous'; end if;
  insert into public.group_quiz_scores as s (item_id, group_id, user_id, best_correct, best_total, last_correct, last_total, attempts, updated_at, shown)
    values (p_item, gid, me, p_correct, p_total, p_correct, p_total, 1, now(), coalesce(p_shown, 'name'))
  on conflict (item_id, user_id) do update set
    best_correct = case when p_correct * s.best_total > s.best_correct * p_total then p_correct else s.best_correct end,
    best_total = case when p_correct * s.best_total > s.best_correct * p_total then p_total else s.best_total end,
    last_correct = p_correct, last_total = p_total, attempts = s.attempts + 1, updated_at = now(), shown = coalesce(p_shown, s.shown);
end $$;

-- Change how your score on a shared quiz is shown
create or replace function public.set_quiz_score_shown(p_item uuid, p_shown text) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  if p_shown = 'none' then delete from public.group_quiz_scores where item_id = p_item and user_id = me; return; end if;
  if p_shown is null or p_shown not in ('name', 'anon') then raise exception 'Pick name, anonymous or none'; end if;
  update public.group_quiz_scores set shown = p_shown where item_id = p_item and user_id = me;
end $$;

-- Every score in a group, for its members
create or replace function public.group_quiz_board(p_group uuid)
returns table (item_id uuid, user_id uuid, best_correct int, best_total int, last_correct int, last_total int, attempts int, shown text)
language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  if not public.sbg_is_member(p_group) then raise exception 'That group isn''t one of yours'; end if;
  return query
    select s.item_id,
      case when s.shown = 'name' or s.user_id = me then s.user_id end,
      s.best_correct, s.best_total,
      case when s.shown = 'name' or s.user_id = me then s.last_correct end,
      case when s.shown = 'name' or s.user_id = me then s.last_total end,
      case when s.shown = 'name' or s.user_id = me then s.attempts end,
      s.shown
    from public.group_quiz_scores s where s.group_id = p_group
    order by s.item_id, s.best_correct::numeric / greatest(s.best_total, 1) desc, s.best_total desc;
end $$;

-- Say whether you can make a proposed study session
create or replace function public.set_rsvp(p_item uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
declare gid uuid; me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  select group_id into gid from public.group_items where id = p_item and kind = 'event';
  if gid is null or not public.sbg_is_member(gid) then raise exception 'That session isn''t in one of your groups'; end if;
  if p_status is null then
    delete from public.group_rsvps where item_id = p_item and user_id = me;
  else
    if p_status not in ('yes', 'maybe', 'no') then raise exception 'Pick yes, maybe or no'; end if;
    insert into public.group_rsvps as r (item_id, group_id, user_id, status, updated_at) values (p_item, gid, me, p_status, now())
    on conflict (item_id, user_id) do update set status = p_status, updated_at = now();
  end if;
end $$;

-- Report your totals for a week (the Monday's date)
create or replace function public.group_report(p_group uuid, p_week date, p_focus int, p_quizzes int) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  if not public.sbg_is_member(p_group) then raise exception 'You''re not in that group'; end if;
  if p_week is null or p_week < current_date - 21 or p_week > current_date + 1 then return; end if;
  insert into public.group_stats as s (group_id, user_id, week, focus_min, quizzes, updated_at)
    values (p_group, me, p_week, least(greatest(coalesce(p_focus, 0), 0), 10080), least(greatest(coalesce(p_quizzes, 0), 0), 1000), now())
  on conflict (group_id, user_id, week) do update set
    focus_min = greatest(s.focus_min, excluded.focus_min), quizzes = greatest(s.quizzes, excluded.quizzes), updated_at = now();
  delete from public.group_stats where group_id = p_group and user_id = me and week < current_date - 120;
end $$;

-- Your check-in for a day (today, yesterday or tomorrow, to allow for time zones)
create or replace function public.group_checkin(p_group uuid, p_day date, p_plan text, p_done boolean) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  if not public.sbg_is_member(p_group) then raise exception 'You''re not in that group'; end if;
  if p_day is null or p_day < current_date - 1 or p_day > current_date + 1 then raise exception 'That day isn''t valid'; end if;
  insert into public.group_checkins as c (group_id, user_id, day, plan, done, updated_at)
    values (p_group, me, p_day, left(btrim(coalesce(p_plan, '')), 140), coalesce(p_done, false), now())
  on conflict (group_id, user_id, day) do update set plan = left(btrim(coalesce(p_plan, '')), 140), done = coalesce(p_done, false), updated_at = now();
  delete from public.group_checkins where group_id = p_group and user_id = me and day < current_date - 120;
end $$;

-- Add or remove your reaction on a message
create or replace function public.toggle_reaction(p_msg uuid, p_kind text) returns boolean
language plpgsql security definer set search_path = public as $$
declare gid uuid; me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  select group_id into gid from public.group_messages where id = p_msg;
  if gid is null or not public.sbg_is_member(gid) then raise exception 'That message isn''t in one of your groups'; end if;
  if p_kind not in ('like', 'love', 'laugh', 'party', 'fire', 'think') then raise exception 'Unknown reaction'; end if;
  if exists (select 1 from public.group_reactions where message_id = p_msg and user_id = me and kind = p_kind) then
    delete from public.group_reactions where message_id = p_msg and user_id = me and kind = p_kind;
    return false;
  end if;
  insert into public.group_reactions (message_id, group_id, user_id, kind) values (p_msg, gid, me, p_kind);
  return true;
end $$;

-- Pin or unpin a message
create or replace function public.pin_message(p_msg uuid, p_pin boolean) returns void
language plpgsql security definer set search_path = public as $$
declare gid uuid; author uuid; me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  select group_id, user_id into gid, author from public.group_messages where id = p_msg;
  if gid is null or not public.sbg_is_member(gid) then raise exception 'That message isn''t in one of your groups'; end if;
  if not (author = me or public.sbg_is_owner(gid)) then raise exception 'Only the group owner or the author can pin this message'; end if;
  if p_pin and (select count(*) from public.group_messages where group_id = gid and pinned and id <> p_msg) >= 3 then
    raise exception 'A group can pin up to 3 messages. Unpin one first.';
  end if;
  update public.group_messages set pinned = coalesce(p_pin, false) where id = p_msg;
end $$;

revoke all on function public.submit_quiz_score(uuid, int, int, text), public.set_quiz_score_shown(uuid, text), public.group_quiz_board(uuid), public.set_rsvp(uuid, text), public.group_report(uuid, date, int, int),
  public.group_checkin(uuid, date, text, boolean), public.toggle_reaction(uuid, text), public.pin_message(uuid, boolean) from public, anon;
grant execute on function public.submit_quiz_score(uuid, int, int, text), public.set_quiz_score_shown(uuid, text), public.group_quiz_board(uuid), public.set_rsvp(uuid, text), public.group_report(uuid, date, int, int),
  public.group_checkin(uuid, date, text, boolean), public.toggle_reaction(uuid, text), public.pin_message(uuid, boolean) to authenticated;

-- 1.13: Project Tasks (shared task lists with assignees and due dates)
create table if not exists public.group_task_lists (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.study_groups(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  course_code text not null default '' check (char_length(course_code) <= 40),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  archived boolean not null default false,
  unique (id, group_id)
);
create index if not exists group_task_lists_group_idx on public.group_task_lists (group_id);

create table if not exists public.group_tasks (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null,
  group_id uuid not null references public.study_groups(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  notes text not null default '' check (char_length(notes) <= 1000),
  status text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  assignee_id uuid references auth.users(id) on delete set null,
  due_at date,
  priority text check (priority is null or priority in ('low', 'med', 'high', 'urgent')),
  position int not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  completed_by uuid references auth.users(id) on delete set null,
  deleted boolean not null default false,
  foreign key (list_id, group_id) references public.group_task_lists (id, group_id) on delete cascade
);
create index if not exists group_tasks_list_idx on public.group_tasks (list_id, position);
create index if not exists group_tasks_group_idx on public.group_tasks (group_id);
create index if not exists group_tasks_assignee_idx on public.group_tasks (assignee_id) where assignee_id is not null;

alter table public.group_task_lists enable row level security;
alter table public.group_tasks enable row level security;
drop policy if exists "tasklist member read" on public.group_task_lists;
create policy "tasklist member read" on public.group_task_lists for select to authenticated using (public.sbg_is_member(group_id));
drop policy if exists "gtask member read" on public.group_tasks;
create policy "gtask member read" on public.group_tasks for select to authenticated using (public.sbg_is_member(group_id));
revoke all on public.group_task_lists, public.group_tasks from anon, authenticated;
grant select on public.group_task_lists, public.group_tasks to authenticated;

-- Stamps who and when, keeps the immutable columns put, tracks completion
create or replace function public.sbg_task_stamp() returns trigger
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if tg_table_name = 'group_task_lists' then
    if tg_op = 'INSERT' then
      new.created_by := me; new.created_at := now();
      perform pg_advisory_xact_lock(hashtextextended('sb-tlist:' || new.group_id::text, 0));
      if (select count(*) from public.group_task_lists where group_id = new.group_id and not archived) >= 20 and not new.archived then
        raise exception 'A group can keep up to 20 task lists. Archive or delete one first.';
      end if;
      if (select count(*) from public.group_task_lists where group_id = new.group_id) >= 40 then
        raise exception 'This group already has 40 task lists (counting archived ones). Delete an old one first.';
      end if;
      if me is not null and (select count(*) from public.group_task_lists where created_by = me and created_at > now() - interval '1 minute') >= 10 then
        raise exception 'You are adding lists too fast. Try again in a minute.';
      end if;
    else
      new.id := old.id; new.group_id := old.group_id; new.created_by := old.created_by; new.created_at := old.created_at;
      if old.archived and not new.archived then
        perform pg_advisory_xact_lock(hashtextextended('sb-tlist:' || new.group_id::text, 0));
        if (select count(*) from public.group_task_lists where group_id = new.group_id and not archived) >= 20 then
          raise exception 'A group can keep up to 20 task lists. Archive or delete one first.';
        end if;
      end if;
    end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.created_by := me; new.created_at := now(); new.updated_by := me; new.updated_at := now(); new.deleted := false;
    perform pg_advisory_xact_lock(hashtextextended('sb-gtask:' || new.list_id::text, 0));
    if (select count(*) from public.group_tasks where list_id = new.list_id and not deleted) >= 200 then
      raise exception 'A task list holds up to 200 tasks. Archive this list or start a new one.';
    end if;
    if me is not null and (select count(*) from public.group_tasks where created_by = me and created_at > now() - interval '1 minute') >= 40 then
      raise exception 'You are adding tasks too fast. Try again in a minute.';
    end if;
    if new.status = 'done' then new.completed_at := now(); new.completed_by := me; else new.completed_at := null; new.completed_by := null; end if;
  else
    new.id := old.id; new.list_id := old.list_id; new.group_id := old.group_id; new.created_by := old.created_by; new.created_at := old.created_at;
    new.updated_by := me; new.updated_at := now();
    if new.status = 'done' and old.status <> 'done' then new.completed_at := now(); new.completed_by := me;
    elsif new.status <> 'done' then new.completed_at := null; new.completed_by := null;
    else new.completed_at := old.completed_at; new.completed_by := old.completed_by; end if;
  end if;
  if new.assignee_id is not null and (tg_op = 'INSERT' or new.assignee_id is distinct from old.assignee_id)
     and not exists (select 1 from public.group_members m where m.group_id = new.group_id and m.user_id = new.assignee_id) then
    raise exception 'You can only assign a task to someone in the group.';
  end if;
  return new;
end $$;
drop trigger if exists sbg_tasklists_stamp on public.group_task_lists;
create trigger sbg_tasklists_stamp before insert or update on public.group_task_lists for each row execute function public.sbg_task_stamp();
drop trigger if exists sbg_tasks_stamp on public.group_tasks;
create trigger sbg_tasks_stamp before insert or update on public.group_tasks for each row execute function public.sbg_task_stamp();

-- When someone leaves (or is removed), their tasks become unassigned
create or replace function public.sbg_task_member_left() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.group_tasks set assignee_id = null where group_id = old.group_id and assignee_id = old.user_id;
  return old;
end $$;
drop trigger if exists sbg_task_member_left on public.group_members;
create trigger sbg_task_member_left after delete on public.group_members for each row execute function public.sbg_task_member_left();

-- Make a task list
create or replace function public.create_task_list(p_group uuid, p_title text, p_course text) returns public.group_task_lists
language plpgsql security definer set search_path = public as $$
declare r public.group_task_lists; me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  if not public.sbg_is_member(p_group) then raise exception 'You''re not in that group'; end if;
  insert into public.group_task_lists (group_id, title, course_code) values (p_group, btrim(coalesce(p_title, '')), left(btrim(coalesce(p_course, '')), 40)) returning * into r;
  return r;
end $$;

-- Rename or archive a list
create or replace function public.update_task_list(p_list uuid, p_patch jsonb) returns public.group_task_lists
language plpgsql security definer set search_path = public as $$
declare r public.group_task_lists; gid uuid; me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  select group_id into gid from public.group_task_lists where id = p_list;
  if gid is null or not public.sbg_is_member(gid) then raise exception 'That list isn''t in one of your groups'; end if;
  p_patch := coalesce(p_patch, '{}'::jsonb);
  update public.group_task_lists set
    title = case when p_patch ? 'title' then btrim(coalesce(p_patch ->> 'title', '')) else title end,
    course_code = case when p_patch ? 'course_code' then left(btrim(coalesce(p_patch ->> 'course_code', '')), 40) else course_code end,
    archived = case when p_patch ? 'archived' then coalesce((p_patch ->> 'archived')::boolean, false) else archived end
  where id = p_list returning * into r;
  return r;
end $$;

-- Delete a list and everything on it
create or replace function public.delete_task_list(p_list uuid) returns void
language plpgsql security definer set search_path = public as $$
declare gid uuid; maker uuid; me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  select group_id, created_by into gid, maker from public.group_task_lists where id = p_list;
  if gid is null or not public.sbg_is_member(gid) then raise exception 'That list isn''t in one of your groups'; end if;
  if not (maker = me or public.sbg_is_owner(gid)) then raise exception 'Only the group owner or whoever made the list can delete it'; end if;
  delete from public.group_task_lists where id = p_list;
end $$;

-- Add a task to a list
create or replace function public.add_group_task(p_list uuid, p_title text, p_assignee uuid, p_due date, p_notes text, p_priority text) returns public.group_tasks
language plpgsql security definer set search_path = public as $$
declare r public.group_tasks; gid uuid; arch boolean; me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  select group_id, archived into gid, arch from public.group_task_lists where id = p_list;
  if gid is null or not public.sbg_is_member(gid) then raise exception 'That list isn''t in one of your groups'; end if;
  if arch then raise exception 'That list is archived. Restore it to add tasks.'; end if;
  insert into public.group_tasks (list_id, group_id, title, notes, assignee_id, due_at, priority, position)
    values (p_list, gid, btrim(coalesce(p_title, '')), left(btrim(coalesce(p_notes, '')), 1000), p_assignee, p_due, nullif(p_priority, ''),
            coalesce((select max(position) from public.group_tasks where list_id = p_list), 0) + 1)
    returning * into r;
  delete from public.group_tasks where group_id = gid and deleted and updated_at < now() - interval '14 days';
  return r;
end $$;

-- Change a task
create or replace function public.update_group_task(p_task uuid, p_patch jsonb) returns public.group_tasks
language plpgsql security definer set search_path = public as $$
declare r public.group_tasks; t public.group_tasks; me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  select * into t from public.group_tasks where id = p_task and not deleted;
  if t.id is null or not public.sbg_is_member(t.group_id) then raise exception 'That task isn''t in one of your groups'; end if;
  p_patch := coalesce(p_patch, '{}'::jsonb);
  if p_patch ? 'assignee_id' and (p_patch ->> 'assignee_id') is distinct from t.assignee_id::text then
    if t.assignee_id is not null and not (t.assignee_id = me or public.sbg_is_owner(t.group_id)) then
      raise exception 'Only the person it''s assigned to, or the group owner, can reassign this task';
    end if;
  end if;
  update public.group_tasks set
    title = case when p_patch ? 'title' then btrim(coalesce(p_patch ->> 'title', '')) else title end,
    notes = case when p_patch ? 'notes' then left(btrim(coalesce(p_patch ->> 'notes', '')), 1000) else notes end,
    status = case when p_patch ? 'status' then coalesce(p_patch ->> 'status', status) else status end,
    assignee_id = case when p_patch ? 'assignee_id' then (p_patch ->> 'assignee_id')::uuid else assignee_id end,
    due_at = case when p_patch ? 'due_at' then (p_patch ->> 'due_at')::date else due_at end,
    priority = case when p_patch ? 'priority' then nullif(p_patch ->> 'priority', '') else priority end
  where id = p_task returning * into r;
  return r;
end $$;

-- Move a task up (-1) or down (1) among the tasks of its list that are in the same state
create or replace function public.move_group_task(p_task uuid, p_dir int) returns void
language plpgsql security definer set search_path = public as $$
declare t public.group_tasks; me uuid := auth.uid(); ids uuid[]; i int; j int;
begin
  if me is null then raise exception 'Sign in first'; end if;
  select * into t from public.group_tasks where id = p_task and not deleted;
  if t.id is null or not public.sbg_is_member(t.group_id) then raise exception 'That task isn''t in one of your groups'; end if;
  perform pg_advisory_xact_lock(hashtextextended('sb-gtask:' || t.list_id::text, 0));
  update public.group_tasks g set position = x.n from (select id, row_number() over (order by position, created_at, id) as n from public.group_tasks where list_id = t.list_id and not deleted) x
    where g.id = x.id and g.position <> x.n;
  select array_agg(id order by position, id) into ids from public.group_tasks where list_id = t.list_id and not deleted and (status = 'done') = (t.status = 'done');
  i := array_position(ids, p_task); j := i + case when p_dir < 0 then -1 else 1 end;
  if i is null or j < 1 or j > array_length(ids, 1) then return; end if;
  update public.group_tasks g set position = case g.id when p_task then o.position else n.position end
    from (select position from public.group_tasks where id = ids[j]) o, (select position from public.group_tasks where id = p_task) n
    where g.id in (p_task, ids[j]);
end $$;

-- Remove a task (kept out of sight for two weeks, then tidied away)
create or replace function public.delete_group_task(p_task uuid) returns void
language plpgsql security definer set search_path = public as $$
declare t public.group_tasks; me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  select * into t from public.group_tasks where id = p_task and not deleted;
  if t.id is null or not public.sbg_is_member(t.group_id) then raise exception 'That task isn''t in one of your groups'; end if;
  if not (t.created_by = me or public.sbg_is_owner(t.group_id)) then raise exception 'Only the group owner or whoever added the task can remove it'; end if;
  update public.group_tasks set deleted = true where id = p_task;
end $$;

revoke all on function public.sbg_task_stamp(), public.sbg_task_member_left(), public.create_task_list(uuid, text, text), public.update_task_list(uuid, jsonb),
  public.delete_task_list(uuid), public.add_group_task(uuid, text, uuid, date, text, text), public.update_group_task(uuid, jsonb),
  public.move_group_task(uuid, int), public.delete_group_task(uuid) from public, anon, authenticated;
grant execute on function public.create_task_list(uuid, text, text), public.update_task_list(uuid, jsonb), public.delete_task_list(uuid),
  public.add_group_task(uuid, text, uuid, date, text, text), public.update_group_task(uuid, jsonb), public.move_group_task(uuid, int),
  public.delete_group_task(uuid) to authenticated;

-- Live updates for groups
do $$
declare t text;
begin
  foreach t in array array['study_groups', 'group_members', 'group_items', 'group_messages', 'group_quiz_scores', 'group_rsvps', 'group_stats', 'group_checkins', 'group_reactions', 'group_task_lists', 'group_tasks'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- 1.14: group projects
alter table public.study_groups add column if not exists kind text not null default 'study';
alter table public.study_groups drop constraint if exists study_groups_kind_check;
alter table public.study_groups add constraint study_groups_kind_check check (kind in ('study', 'project', 'course'));   -- 'course': a Course Hub (supabase-classmates.sql)
alter table public.study_groups add column if not exists project_due date;
grant update (name, course, weekly_goal, project_due) on public.study_groups to authenticated;

create or replace function public.set_group_kind(p_group uuid, p_kind text, p_due date) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.sbg_is_owner(p_group) then raise exception 'Only the owner can do that'; end if;
  if p_kind not in ('study', 'project') then raise exception 'Unknown group type'; end if;
  update public.study_groups set kind = p_kind, project_due = case when p_kind = 'project' then p_due else null end where id = p_group;
end $$;
revoke all on function public.set_group_kind(uuid, text, date) from public, anon;
grant execute on function public.set_group_kind(uuid, text, date) to authenticated;

-- 1.15: more for study groups and group projects
delete from public.group_items where kind = 'weak';
drop index if exists public.group_items_one_weak;
alter table public.group_items drop constraint if exists group_items_kind_check;
alter table public.group_items add constraint group_items_kind_check
  check (kind in ('deck', 'task', 'quiz', 'event', 'qa', 'answer', 'link', 'minutes', 'role')) not valid;
-- One role per person in a group (choosing again updates it)
create unique index if not exists group_items_one_role on public.group_items (group_id, user_id) where kind = 'role';

-- Contribution check-in
create table if not exists public.group_peer_ratings (
  group_id uuid not null references public.study_groups(id) on delete cascade,
  from_user uuid not null references auth.users(id) on delete cascade,
  to_user uuid not null references auth.users(id) on delete cascade,
  score int not null check (score between 1 and 5),
  note text not null default '' check (char_length(note) <= 300),
  updated_at timestamptz not null default now(),
  primary key (group_id, from_user, to_user),
  check (from_user <> to_user)
);
alter table public.group_peer_ratings enable row level security;
drop policy if exists "peer own read" on public.group_peer_ratings;
create policy "peer own read" on public.group_peer_ratings for select to authenticated using (from_user = auth.uid());
revoke all on public.group_peer_ratings from anon, authenticated;
grant select on public.group_peer_ratings to authenticated;

create or replace function public.submit_peer(p_group uuid, p_to uuid, p_score int, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  if not public.sbg_is_member(p_group) then raise exception 'You''re not in that group'; end if;
  if not exists (select 1 from public.study_groups where id = p_group and kind = 'project') then raise exception 'Check-ins are for group projects'; end if;
  if p_to = me or not exists (select 1 from public.group_members where group_id = p_group and user_id = p_to) then raise exception 'You can only rate someone else in the group'; end if;
  if p_score is null or p_score < 1 or p_score > 5 then raise exception 'Pick a score from 1 to 5'; end if;
  insert into public.group_peer_ratings as r (group_id, from_user, to_user, score, note, updated_at)
    values (p_group, me, p_to, p_score, left(coalesce(btrim(p_note), ''), 300), now())
  on conflict (group_id, from_user, to_user) do update set score = excluded.score, note = excluded.note, updated_at = now();
end $$;

-- Owner only: for each member, how many people rated them and the average
create or replace function public.peer_summary(p_group uuid) returns table (to_user uuid, raters int, avg_score numeric)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.sbg_is_owner(p_group) then raise exception 'Only the owner can see the summary'; end if;
  return query select r.to_user, count(*)::int, round(avg(r.score)::numeric, 1)
    from public.group_peer_ratings r where r.group_id = p_group group by r.to_user;
end $$;
revoke all on function public.submit_peer(uuid, uuid, int, text), public.peer_summary(uuid) from public, anon;
grant execute on function public.submit_peer(uuid, uuid, int, text), public.peer_summary(uuid) to authenticated;

-- Most missed (study groups)
create table if not exists public.group_misses (
  group_id uuid not null references public.study_groups(id) on delete cascade,
  item_id uuid not null references public.group_items(id) on delete cascade,
  mkey text not null check (char_length(mkey) between 1 and 80),
  user_id uuid not null references auth.users(id) on delete cascade,
  misses int not null check (misses between 0 and 100000),
  tries int not null check (tries between 0 and 100000),
  updated_at timestamptz not null default now(),
  primary key (item_id, mkey, user_id)
);
create index if not exists group_misses_group_idx on public.group_misses (group_id);
alter table public.group_misses enable row level security;
revoke all on public.group_misses from anon, authenticated;

-- Replace your own numbers for a group
create or replace function public.report_misses(p_group uuid, p_rows jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  if not public.sbg_is_member(p_group) then raise exception 'You''re not in that group'; end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 300 then raise exception 'That report isn''t valid'; end if;
  delete from public.group_misses where group_id = p_group and user_id = me;
  insert into public.group_misses (group_id, item_id, mkey, user_id, misses, tries)
    select p_group, i.id, left(r.k, 80), me, least(greatest(r.m, 0), 100000), least(greatest(r.t, r.m, 0), 100000)
    from jsonb_to_recordset(p_rows) as r(item uuid, k text, m int, t int)
    join public.group_items i on i.id = r.item and i.group_id = p_group and i.kind in ('deck', 'quiz')
    where r.k is not null and char_length(r.k) between 1 and 80 and r.t > 0
  on conflict (item_id, mkey, user_id) do update set misses = excluded.misses, tries = excluded.tries, updated_at = now();
end $$;

-- Stop taking part
create or replace function public.forget_misses(p_group uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  delete from public.group_misses where group_id = p_group and user_id = auth.uid();
end $$;

create or replace function public.top_misses(p_group uuid, p_limit int default 10) returns table (item_id uuid, mkey text, members_missed int, total_misses int, members_tried int)
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.sbg_is_member(p_group) then raise exception 'You''re not in that group'; end if;
  if (select count(distinct m.user_id) from public.group_misses m where m.group_id = p_group) < 3 then return; end if;
  return query
    select m.item_id, m.mkey, (count(*) filter (where m.misses > 0))::int, coalesce(sum(m.misses), 0)::int, count(*)::int
    from public.group_misses m where m.group_id = p_group
    group by m.item_id, m.mkey
    having count(*) filter (where m.misses > 0) >= 2
    order by 3 desc, 4 desc, 1, 2
    limit least(greatest(coalesce(p_limit, 10), 1), 25);
end $$;
revoke all on function public.report_misses(uuid, jsonb), public.forget_misses(uuid), public.top_misses(uuid, int) from public, anon;
grant execute on function public.report_misses(uuid, jsonb), public.forget_misses(uuid), public.top_misses(uuid, int) to authenticated;

-- 1.16: Pro groups
alter table public.group_items drop constraint if exists group_items_kind_check;
alter table public.group_items add constraint group_items_kind_check
  check (kind in ('deck', 'task', 'quiz', 'event', 'qa', 'answer', 'link', 'minutes', 'role', 'avail', 'topics', 'topic', 'gfile')) not valid;   -- not valid: when this file runs again, 'battle' rows (added below) are kept; the last list is checked in full
create unique index if not exists group_items_one_avail on public.group_items (group_id, user_id) where kind = 'avail';
create unique index if not exists group_items_one_topic on public.group_items (group_id, user_id, ref_id, title) where kind = 'topic';

alter table public.study_groups add column if not exists team_due date;
grant update (name, course, weekly_goal, project_due, team_due) on public.study_groups to authenticated;

alter table public.group_tasks add column if not exists reviewer_id uuid references auth.users(id) on delete set null;
alter table public.group_tasks drop constraint if exists group_tasks_status_check;
alter table public.group_tasks add constraint group_tasks_status_check check (status in ('todo', 'doing', 'review', 'done'));

-- Someone who leaves a group stops being assigned to, or reviewing, its tasks
create or replace function public.sbg_task_member_left() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.group_tasks set assignee_id = null where group_id = old.group_id and assignee_id = old.user_id;
  update public.group_tasks set reviewer_id = null where group_id = old.group_id and reviewer_id = old.user_id;
  return old;
end $$;

-- Change a task
create or replace function public.update_group_task(p_task uuid, p_patch jsonb) returns public.group_tasks
language plpgsql security definer set search_path = public as $$
declare r public.group_tasks; t public.group_tasks; me uuid := auth.uid(); st text; rev uuid; gate uuid;
begin
  if me is null then raise exception 'Sign in first'; end if;
  select * into t from public.group_tasks where id = p_task and not deleted;
  if t.id is null or not public.sbg_is_member(t.group_id) then raise exception 'That task isn''t in one of your groups'; end if;
  p_patch := coalesce(p_patch, '{}'::jsonb);
  if p_patch ? 'assignee_id' and (p_patch ->> 'assignee_id') is distinct from t.assignee_id::text then
    if t.assignee_id is not null and not (t.assignee_id = me or public.sbg_is_owner(t.group_id)) then
      raise exception 'Only the person it''s assigned to, or the group owner, can reassign this task';
    end if;
  end if;
  rev := case when p_patch ? 'reviewer_id' then nullif(p_patch ->> 'reviewer_id', '')::uuid else t.reviewer_id end;
  if rev is distinct from t.reviewer_id and t.reviewer_id is not null and not (t.reviewer_id = me or public.sbg_is_owner(t.group_id)) then
    raise exception 'Only the reviewer, or the group owner, can change who reviews this task';
  end if;
  if rev is not null and rev is distinct from t.reviewer_id and not exists (select 1 from public.group_members where group_id = t.group_id and user_id = rev) then
    raise exception 'The reviewer has to be in the group';
  end if;
  st := case when p_patch ? 'status' then coalesce(p_patch ->> 'status', t.status) else t.status end;
  gate := coalesce(t.reviewer_id, rev);   -- the reviewer the task had when this change was asked for decides
  if st = 'done' and t.status <> 'done' and gate is not null and gate <> me and not public.sbg_is_owner(t.group_id) then
    st := 'review';   -- it waits for its reviewer
  end if;
  update public.group_tasks set
    title = case when p_patch ? 'title' then btrim(coalesce(p_patch ->> 'title', '')) else title end,
    notes = case when p_patch ? 'notes' then left(btrim(coalesce(p_patch ->> 'notes', '')), 1000) else notes end,
    status = st,
    assignee_id = case when p_patch ? 'assignee_id' then (p_patch ->> 'assignee_id')::uuid else assignee_id end,
    due_at = case when p_patch ? 'due_at' then (p_patch ->> 'due_at')::date else due_at end,
    priority = case when p_patch ? 'priority' then nullif(p_patch ->> 'priority', '') else priority end,
    reviewer_id = rev
  where id = p_task returning * into r;
  return r;
end $$;
revoke all on function public.update_group_task(uuid, jsonb), public.sbg_task_member_left() from public, anon, authenticated;
grant execute on function public.update_group_task(uuid, jsonb) to authenticated;

-- Live quiz channel rules (the same way as Study Together rooms in rooms.sql)
create or replace function public.sbg_quiz_topic_ok(p_topic text) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  if p_topic is null or p_topic !~ '^sbquiz:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then return false; end if;
  return public.sbg_is_member(substr(p_topic, 8)::uuid);
end $$;
revoke all on function public.sbg_quiz_topic_ok(text) from public, anon;
grant execute on function public.sbg_quiz_topic_ok(text) to authenticated;
do $$
begin
  if to_regclass('realtime.messages') is null then
    raise notice 'realtime.messages not found, so the live quiz channel rules were skipped. Live quizzes stay off until they are installed.';
    return;
  end if;
  begin
    execute 'drop policy if exists "studyboard quiz listen" on realtime.messages';
    execute 'create policy "studyboard quiz listen" on realtime.messages for select to authenticated using (realtime.messages.extension in (''broadcast'', ''presence'') and public.sbg_quiz_topic_ok((select realtime.topic())))';
    execute 'drop policy if exists "studyboard quiz send" on realtime.messages';
    execute 'create policy "studyboard quiz send" on realtime.messages for insert to authenticated with check (realtime.messages.extension in (''broadcast'', ''presence'') and public.sbg_quiz_topic_ok((select realtime.topic())))';
  exception when insufficient_privilege then
    raise notice 'Skipped the live quiz channel rules (no permission on realtime.messages). Live quizzes stay off until they are installed.';
  end;
end $$;

-- Storage caps: shared decks and shared group items
create index if not exists group_items_user_idx on public.group_items (user_id);
create or replace function public.sbg_size_cap() returns trigger
language plpgsql security definer set search_path = public as $$
-- shared deck links: 50 MB each person. Shared group items: 50 MB with Pro, 5 MB on the free plan (studyboard_config limits ->
-- free/pro -> groupItemsMB)
declare who uuid; total bigint; cap bigint := 52428800; pro boolean := true; mb numeric;
begin
  if tg_op = 'UPDATE' and pg_column_size(new.data) <= pg_column_size(old.data) then return new; end if;
  if tg_table_name = 'shared_decks' then
    who := new.owner_id;
    perform pg_advisory_xact_lock(hashtextextended('sbg-size:d:' || who::text, 0));   -- two shares at once can't both slip under the cap
    select coalesce(sum(pg_column_size(d.data)), 0) into total from public.shared_decks d where d.owner_id = who and d.code is distinct from new.code;
    if total + pg_column_size(new.data) > cap then
      raise exception 'Your shared decks are over the 50 MB storage limit. Stop sharing some decks first.' using errcode = 'P0001';
    end if;
  else
    who := new.user_id;
    if to_regproc('public.studyboard_paywall') is not null and to_regproc('public.studyboard_limits_pro') is not null then
      execute 'select not public.studyboard_paywall() or public.studyboard_limits_pro($1)' into pro using who;
    end if;
    if to_regclass('public.studyboard_config') is not null then
      execute 'select (value -> $1 ->> ''groupItemsMB'')::numeric from public.studyboard_config where key = ''limits''' into mb using case when pro then 'pro' else 'free' end;
    end if;
    cap := (coalesce(mb, case when pro then 50 else 5 end) * 1048576)::bigint;
    perform pg_advisory_xact_lock(hashtextextended('sbg-size:i:' || who::text, 0));
    select coalesce(sum(pg_column_size(i.data)), 0) into total from public.group_items i where i.user_id = who and i.id is distinct from new.id;
    if total + pg_column_size(new.data) > cap then
      raise exception '%', format('Your shared group items are over the %s MB storage limit%s. Remove some you shared first%s.', round(cap / 1048576.0),
        case when pro then '' else ' of the free plan' end, case when pro then '' else ', or go Pro for 50 MB' end) using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.sbg_size_cap() from public, anon, authenticated;
-- Named so it runs after sbg_items_stamp (triggers run in name order)
drop trigger if exists sbg_size_cap on public.shared_decks;
create trigger sbg_size_cap before insert or update of data on public.shared_decks for each row execute function public.sbg_size_cap();
drop trigger if exists sbg_size_cap on public.group_items;
create trigger sbg_size_cap before insert or update of data, user_id on public.group_items for each row execute function public.sbg_size_cap();

-- Blocking (supabase-moderation.sql) survives running this file again
create or replace function public.sbg_block_policies() returns void
language plpgsql set search_path = public as $$
begin
  if to_regclass('public.group_blocks') is null then return; end if;
  execute 'drop policy if exists "message member read" on public.group_messages';
  execute $p$create policy "message member read" on public.group_messages for select to authenticated
    using (public.sbg_is_member(group_id)
           and not exists (select 1 from public.group_blocks b where b.blocker_id = auth.uid() and b.blocked_id = group_messages.user_id))$p$;
  execute 'drop policy if exists "item member read" on public.group_items';
  execute $p$create policy "item member read" on public.group_items for select to authenticated
    using (public.sbg_is_member(group_id)
           and not exists (select 1 from public.group_blocks b where b.blocker_id = auth.uid() and b.blocked_id = group_items.user_id))$p$;
  if to_regclass('public.group_tasks') is null or to_regclass('public.group_task_lists') is null then return; end if;
  execute 'drop policy if exists "tasklist member read" on public.group_task_lists';
  execute $p$create policy "tasklist member read" on public.group_task_lists for select to authenticated
    using (public.sbg_is_member(group_id)
           and not exists (select 1 from public.group_blocks b where b.blocker_id = auth.uid() and b.blocked_id = group_task_lists.created_by))$p$;
  execute 'drop policy if exists "gtask member read" on public.group_tasks';
  execute $p$create policy "gtask member read" on public.group_tasks for select to authenticated
    using (public.sbg_is_member(group_id)
           and not exists (select 1 from public.group_blocks b where b.blocker_id = auth.uid() and b.blocked_id = group_tasks.created_by))$p$;
end $$;
revoke all on function public.sbg_block_policies() from public, anon, authenticated;
select public.sbg_block_policies();

-- Deleted groups
create or replace function public.sbg_soft_delete() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('role', true), 'none') not in ('authenticated', 'anon')
     or coalesce(current_setting('studyboard.group_purge', true), '') = 'on'   -- deleting an account
     or old.deleted_at is not null then return old; end if;
  if old.created_at > now() - interval '10 minutes'
     and not exists (select 1 from public.group_members m where m.group_id = old.id and m.user_id <> old.owner_id) then return old; end if;
  update public.study_groups set deleted_at = now() where id = old.id;
  return null;   -- the row stays
end $$;
revoke all on function public.sbg_soft_delete() from public, anon, authenticated;
drop trigger if exists sbg_soft_delete on public.study_groups;
create trigger sbg_soft_delete before delete on public.study_groups for each row execute function public.sbg_soft_delete();

-- The groups you deleted in the last 30 days (for Restore in the app)
create or replace function public.my_deleted_groups() returns table (id uuid, name text, course text, deleted_at timestamptz, purge_at timestamptz)
language sql stable security definer set search_path = public as $$
  select g.id, g.name, g.course, g.deleted_at, g.deleted_at + interval '30 days'
  from public.study_groups g
  where g.owner_id = auth.uid() and g.deleted_at is not null and g.deleted_at > now() - interval '30 days'
  order by g.deleted_at desc
$$;
-- Brings a deleted group back for everyone, as it was
create or replace function public.restore_group(p_group uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  if to_regclass('public.group_suspended') is not null and exists (select 1 from public.group_suspended where user_id = me) then
    raise exception 'Your account can''t use study groups after a report was reviewed. The rest of Studyboard works as usual.';
  end if;
  if (select count(*) from public.study_groups where owner_id = me and deleted_at is null) >= 50 then raise exception 'You can own up to 50 groups'; end if;
  update public.study_groups set deleted_at = null
    where id = p_group and owner_id = me and deleted_at is not null and deleted_at > now() - interval '30 days';
  return found;
end $$;
-- Nightly: groups deleted more than 30 days ago go for good (with everything in them)
create or replace function public.sbg_purge_deleted_groups() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer := 0;
begin
  with gone as (delete from public.study_groups where deleted_at is not null and deleted_at < now() - interval '30 days' returning 1)
  select count(*) into n from gone;
  return n;
end $$;
revoke all on function public.my_deleted_groups(), public.restore_group(uuid), public.sbg_purge_deleted_groups() from public, anon, authenticated;
grant execute on function public.my_deleted_groups(), public.restore_group(uuid) to authenticated;

do $$
begin
  begin
    create extension if not exists pg_cron;
  exception when others then
    raise notice 'pg_cron is not available, so deleted groups are not removed after 30 days automatically. You can run: select public.sbg_purge_deleted_groups();';
  end;
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'studyboard-purge-deleted-groups';
    perform cron.schedule('studyboard-purge-deleted-groups', '41 4 * * *', 'select public.sbg_purge_deleted_groups()');
  end if;
end $$;

-- Features the owner turns off
alter table public.study_groups add column if not exists hidden_features text[] not null default '{}';
alter table public.study_groups drop constraint if exists study_groups_hidden_features_check;
alter table public.study_groups add constraint study_groups_hidden_features_check
  check (cardinality(hidden_features) <= 20 and array_to_string(hidden_features, ',') ~ '^([a-z]{2,16}(,[a-z]{2,16})*)?$');
grant update (hidden_features) on public.study_groups to authenticated;
notify pgrst, 'reload schema';

-- Quiz Battle is opt-in
alter table public.group_items drop constraint if exists group_items_kind_check;
alter table public.group_items add constraint group_items_kind_check
  check (kind in ('deck', 'task', 'quiz', 'event', 'qa', 'answer', 'link', 'minutes', 'role', 'avail', 'topics', 'topic', 'gfile', 'battle')) not valid;   -- not valid: when this file runs again, later kinds (added below) are kept; the last list is checked in full
create unique index if not exists group_items_one_battle on public.group_items (group_id, user_id) where kind = 'battle';
notify pgrst, 'reload schema';

-- Each member's colour
alter table public.group_members add column if not exists color text;
alter table public.group_members drop constraint if exists group_members_color_check;
alter table public.group_members add constraint group_members_color_check check (color is null or color ~ '^#[0-9A-F]{6}$');
revoke update (color) on public.group_members from authenticated;
-- Two colours look the same to people when they are this close
create or replace function public.sbg_color_near(a text, b text) returns boolean
language plpgsql immutable set search_path = public, pg_temp as $$
declare r1 int; g1 int; b1 int; r2 int; g2 int; b2 int; rm float8;
begin
  if a is null or b is null or a !~* '^#[0-9A-F]{6}$' or b !~* '^#[0-9A-F]{6}$' then return false; end if;
  r1 := ('x' || substr(a, 2, 2))::bit(8)::int; g1 := ('x' || substr(a, 4, 2))::bit(8)::int; b1 := ('x' || substr(a, 6, 2))::bit(8)::int;
  r2 := ('x' || substr(b, 2, 2))::bit(8)::int; g2 := ('x' || substr(b, 4, 2))::bit(8)::int; b2 := ('x' || substr(b, 6, 2))::bit(8)::int;
  rm := (r1 + r2) / 2.0;
  return sqrt((2 + rm / 256) * (r1 - r2) ^ 2 + 4 * (g1 - g2) ^ 2 + (2 + (255 - rm) / 256) * (b1 - b2) ^ 2) < 60;
end $$;
create or replace function public.set_member_color(p_group uuid, p_color text) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := auth.uid(); v text := nullif(upper(coalesce(p_color, '')), ''); pro boolean;
begin
  if me is null then raise exception 'Sign in first'; end if;
  if v is not null and v !~ '^#[0-9A-F]{6}$' then raise exception 'Pick one of the colours'; end if;
  if v is not null and not (v = any (array['#E5484D','#F76B15','#E2A50B','#30A46C','#12A594','#0090FF','#3E63DD','#8E4EC6','#D6409F','#6E5240'])) then
    if to_regproc('public.plans_group_is_pro') is not null then
      execute 'select public.plans_group_is_pro($1)' into pro using p_group;
      if not coalesce(pro, false) and to_regproc('public.studyboard_is_pro') is not null then execute 'select public.studyboard_is_pro($1)' into pro using me; end if;
      if not coalesce(pro, false) then raise exception 'Any colour is part of Studyboard Pro. Pick one of the colours shown.'; end if;
    end if;
  end if;
  if v is not null and exists (select 1 from public.group_members where group_id = p_group and user_id <> me and color is not null and public.sbg_color_near(color, v)) then
    raise exception 'Someone in this group already has that colour (or one very close to it). Pick another.';
  end if;
  update public.group_members set color = v where group_id = p_group and user_id = me;
  if not found then raise exception 'You''re not in that group'; end if;
  return v;
end $$;
revoke all on function public.set_member_color(uuid, text) from public, anon;
grant execute on function public.set_member_color(uuid, text) to authenticated;
notify pgrst, 'reload schema';

-- Every member's companion, shown as their picture in the group (instead of initials)
alter table public.group_members add column if not exists face text;
alter table public.group_members drop constraint if exists group_members_face_check;
alter table public.group_members add constraint group_members_face_check check (face is null or face ~ '^[a-z0-9-]{1,40}$');
-- The same companion on your profile, for people you share no group with (Friends)
alter table public.study_profiles add column if not exists face text;
alter table public.study_profiles drop constraint if exists study_profiles_face_check;
alter table public.study_profiles add constraint study_profiles_face_check check (face is null or face ~ '^[a-z0-9-]{1,40}$');
update public.study_profiles p set face = (select m.face from public.group_members m where m.user_id = p.user_id and m.face is not null order by m.joined_at desc limit 1)
  where p.face is null and exists (select 1 from public.group_members m where m.user_id = p.user_id and m.face is not null);
-- What that companion is wearing ("hat:#E5484D:dots,scarf"): the app draws only the pieces, colours and patterns it knows
alter table public.group_members add column if not exists face_wear text;
alter table public.group_members drop constraint if exists group_members_face_wear_check;
alter table public.group_members add constraint group_members_face_wear_check check (face_wear is null or face_wear ~ '^[A-Za-z0-9:#,-]{1,200}$');
alter table public.study_profiles add column if not exists face_wear text;
alter table public.study_profiles drop constraint if exists study_profiles_face_wear_check;
alter table public.study_profiles add constraint study_profiles_face_wear_check check (face_wear is null or face_wear ~ '^[A-Za-z0-9:#,-]{1,200}$');
revoke update (face, face_wear) on public.group_members from authenticated;
create or replace function public.set_my_face(p_face text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := auth.uid(); v text := nullif(lower(btrim(coalesce(p_face, ''))), '');
begin
  if me is null then raise exception 'Sign in first'; end if;
  if v is not null and v !~ '^[a-z0-9-]{1,40}$' then raise exception 'That companion isn''t valid'; end if;
  -- (an app from before accessories were shared: what the last companion wore doesn't go on this one)
  update public.group_members set face = v, face_wear = null where user_id = me and face is distinct from v;
  update public.study_profiles set face = v, face_wear = null where user_id = me and face is distinct from v;   -- friends see it too (supabase-friends.sql)
end $$;
revoke all on function public.set_my_face(text) from public, anon;
grant execute on function public.set_my_face(text) to authenticated;
create or replace function public.set_my_face_wear(p_face text, p_wear text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := auth.uid(); v text := nullif(lower(btrim(coalesce(p_face, ''))), ''); w text := nullif(btrim(coalesce(p_wear, '')), '');
begin
  if me is null then raise exception 'Sign in first'; end if;
  if v is not null and v !~ '^[a-z0-9-]{1,40}$' then raise exception 'That companion isn''t valid'; end if;
  if v is null then w := null; end if;
  if w is not null and w !~ '^[A-Za-z0-9:#,-]{1,200}$' then raise exception 'Those accessories aren''t valid'; end if;
  update public.group_members set face = v, face_wear = w where user_id = me and (face is distinct from v or face_wear is distinct from w);
  update public.study_profiles set face = v, face_wear = w where user_id = me and (face is distinct from v or face_wear is distinct from w);
end $$;
revoke all on function public.set_my_face_wear(text, text) from public, anon;
grant execute on function public.set_my_face_wear(text, text) to authenticated;
notify pgrst, 'reload schema';

-- Codes are 8 characters only (K7P4-QD9X)
do $$
declare r record; c text;
begin
  for r in select id from public.study_groups where invite_code !~ '^[A-Z0-9]{4}-[A-Z0-9]{4}$' loop
    loop c := public.sbg_new_code(); exit when not exists (select 1 from public.study_groups where invite_code = c); end loop;
    update public.study_groups set invite_code = c where id = r.id;
  end loop;
  for r in select code from public.shared_decks where code !~ '^[A-Z0-9]{4}-[A-Z0-9]{4}$' loop
    loop c := public.sbg_new_code(); exit when not exists (select 1 from public.shared_decks where code = c); end loop;
    update public.shared_decks set code = c where code = r.code;
  end loop;
end $$;

-- One colour per person in a group
update public.group_members m set color = null
  where m.color is not null and exists (select 1 from public.group_members o where o.group_id = m.group_id and o.color = m.color and o.user_id <> m.user_id
    and (o.joined_at < m.joined_at or (o.joined_at = m.joined_at and o.user_id < m.user_id)));
create unique index if not exists group_members_one_color on public.group_members (group_id, color) where color is not null;

-- Removed from study groups (after a report)
create table if not exists public.group_suspended (
  user_id uuid primary key references auth.users(id) on delete cascade,
  reason text not null default '' check (char_length(reason) <= 300),
  created_at timestamptz not null default now()
);
alter table public.group_suspended enable row level security;
revoke all on public.group_suspended from public, anon, authenticated;

create or replace function public.studyboard_suspend_from_groups(p_email text, p_reason text default '') returns text
language plpgsql security definer set search_path = public as $$
declare uid uuid; g record; heir uuid; n int := 0;
begin
  select id into uid from auth.users where lower(email) = lower(btrim(p_email));
  if uid is null then raise exception 'No account with that email'; end if;
  insert into public.group_suspended (user_id, reason) values (uid, left(coalesce(p_reason, ''), 300))
    on conflict (user_id) do update set reason = excluded.reason;
  for g in select id from public.study_groups where owner_id = uid and deleted_at is null loop
    heir := null;
    select m.user_id into heir from public.group_members m where m.group_id = g.id and m.user_id <> uid order by m.joined_at, m.user_id limit 1;
    if heir is null then update public.study_groups set deleted_at = now() where id = g.id;
    else
      update public.study_groups set owner_id = heir where id = g.id;
      update public.group_members set role = 'owner' where group_id = g.id and user_id = heir
        and not exists (select 1 from public.study_groups x where x.id = g.id and x.kind = 'course');   -- a Course Hub has no owner
    end if;
  end loop;
  delete from public.group_members where user_id = uid;
  get diagnostics n = row_count;
  return 'Removed from ' || n || ' group(s). Their account and the rest of Studyboard are untouched.';
end $$;
create or replace function public.studyboard_unsuspend_from_groups(p_email text) returns text
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  select id into uid from auth.users where lower(email) = lower(btrim(p_email));
  if uid is null then raise exception 'No account with that email'; end if;
  delete from public.group_suspended where user_id = uid;
  return 'They can join and make study groups again (they need a new invite to get back into a group).';
end $$;
revoke all on function public.studyboard_suspend_from_groups(text, text), public.studyboard_unsuspend_from_groups(text) from public, anon, authenticated;

-- The group's colour
alter table public.study_groups add column if not exists color text;
alter table public.study_groups drop constraint if exists study_groups_color_check;
alter table public.study_groups add constraint study_groups_color_check check (color is null or color ~ '^#[0-9A-F]{6}$');
grant update (color) on public.study_groups to authenticated;

-- Live whiteboards (Notes > Whiteboard > Share With a Study Group)
create table if not exists public.group_boards (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.study_groups(id) on delete cascade,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,   -- kept for the group when its maker's account is deleted
  name text not null check (char_length(name) between 1 and 60),
  tpl text not null default 'blank' check (tpl in ('blank', 'grid', 'dots', 'lines', 'cornell', 'concept', 'week', 'kanban', 'venn', 'timeline')),
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists group_boards_group_idx on public.group_boards (group_id);
alter table public.group_boards enable row level security;
drop policy if exists "group board read" on public.group_boards;
create policy "group board read" on public.group_boards for select to authenticated using (public.sbg_is_member(group_id));
drop policy if exists "group board add" on public.group_boards;
create policy "group board add" on public.group_boards for insert to authenticated with check (created_by = auth.uid() and public.sbg_is_member(group_id));
-- whoever made it, or the group's owner, can rename it or take it off the group
drop policy if exists "group board change" on public.group_boards;
create policy "group board change" on public.group_boards for update to authenticated
  using (public.sbg_is_member(group_id) and (created_by = auth.uid() or public.sbg_is_owner(group_id)))
  with check (public.sbg_is_member(group_id) and (created_by = auth.uid() or public.sbg_is_owner(group_id)));
revoke delete, truncate, references, trigger on public.group_boards from authenticated;
revoke all on public.group_boards from anon;

create table if not exists public.group_board_ops (
  id bigint generated always as identity primary key,
  board_id uuid not null references public.group_boards(id) on delete cascade,
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ch jsonb not null check (jsonb_typeof(ch) = 'array' and jsonb_array_length(ch) between 1 and 200 and octet_length(ch::text) < 600000),
  tag text not null default '' check (char_length(tag) <= 40),   -- the sending device's session, so it can skip its own echoes
  created_at timestamptz not null default now()
);
alter table public.group_board_ops add column if not exists tag text not null default '';
create index if not exists group_board_ops_board_idx on public.group_board_ops (board_id, id);
alter table public.group_board_ops enable row level security;
drop policy if exists "group board ops read" on public.group_board_ops;
create policy "group board ops read" on public.group_board_ops for select to authenticated using (public.sbg_is_member(group_id));
drop policy if exists "group board ops add" on public.group_board_ops;
create policy "group board ops add" on public.group_board_ops for insert to authenticated with check (
  user_id = auth.uid() and public.sbg_is_member(group_id)
  and exists (select 1 from public.group_boards b where b.id = board_id and b.group_id = group_board_ops.group_id and not b.deleted));
revoke update, delete, truncate, references, trigger on public.group_board_ops from authenticated;
revoke all on public.group_board_ops from anon;

-- A group board's preview (a small picture for the group's Whiteboards tab)
alter table public.group_boards add column if not exists preview text check (preview is null or (char_length(preview) < 200000 and preview like 'data:image/%'));
alter table public.group_boards add column if not exists preview_at timestamptz;
-- the same preview as a dark whiteboard shows it, for members whose whiteboards are dark
alter table public.group_boards add column if not exists preview_dark text check (preview_dark is null or (char_length(preview_dark) < 200000 and preview_dark like 'data:image/%'));
-- Previews show the board as it is, pictures included. group_board_preview_nopics (the 1.17 name, when previews left pictures
-- out) is kept as another name for it, so an app from then still works.
drop function if exists public.group_board_preview(uuid, text);
create or replace function public.group_board_preview(p_board uuid, p_preview text, p_dark text default null) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid;
begin
  select group_id into g from public.group_boards where id = p_board and not deleted;
  if g is null or not public.sbg_is_member(g) then raise exception 'That board isn''t in one of your groups.'; end if;
  if p_preview is null or char_length(p_preview) >= 200000 or p_preview not like 'data:image/%' then raise exception 'That preview can''t be used.'; end if;
  if to_regprocedure('public.studyboard_rate_hit(text,integer,integer)') is not null and not public.studyboard_rate_hit('wbpv:' || auth.uid()::text, 30, 60) then return; end if;
  if p_dark is not null and (char_length(p_dark) >= 200000 or p_dark not like 'data:image/%') then p_dark := null; end if;
  update public.group_boards set preview = p_preview, preview_dark = p_dark, preview_at = now() where id = p_board;
end $$;
create or replace function public.group_board_preview_nopics(p_board uuid, p_preview text, p_dark text default null) returns void
language sql security definer set search_path = public as $$ select public.group_board_preview(p_board, p_preview, p_dark) $$;
revoke all on function public.group_board_preview(uuid, text, text), public.group_board_preview_nopics(uuid, text, text) from public, anon;
grant execute on function public.group_board_preview(uuid, text, text), public.group_board_preview_nopics(uuid, text, text) to authenticated;

create table if not exists public.group_board_people (
  board_id uuid not null references public.group_boards(id) on delete cascade,
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (board_id, user_id)
);
create index if not exists group_board_people_group_idx on public.group_board_people (group_id);
alter table public.group_board_people enable row level security;
drop policy if exists "group board people read" on public.group_board_people;
create policy "group board people read" on public.group_board_people for select to authenticated using (public.sbg_is_member(group_id));
drop policy if exists "group board people add" on public.group_board_people;
create policy "group board people add" on public.group_board_people for insert to authenticated with check (
  user_id = auth.uid() and public.sbg_is_member(group_id)
  and exists (select 1 from public.group_boards b where b.id = board_id and b.group_id = group_board_people.group_id and not b.deleted));
drop policy if exists "group board people leave" on public.group_board_people;
create policy "group board people leave" on public.group_board_people for delete to authenticated using (user_id = auth.uid());
revoke update, truncate, references, trigger on public.group_board_people from authenticated;
revoke all on public.group_board_people from anon;

-- Shared whiteboards and concept maps count together: 3 in a group, 10 in a Pro group (studyboard_config 'limits' ->
-- free/pro -> groupShared changes them without an app update). What a shared item costs the database is its history of
-- changes (every edit is kept, pictures included), so each item's history is also capped (groupSharedMB, 10 MB): 3 items is
-- at most 30 MB for a group and 10 at most 100 MB for a Pro group, so the database's size (500 MB on Supabase Free, 8 GB
-- included on Pro) stays predictable however busy a board gets.
create or replace function public.sbg_shared_room(p_group uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare pro boolean := true; lim int; used int := 0; n int;
begin
  if to_regproc('public.plans_group_is_pro') is not null then execute 'select public.plans_group_is_pro($1)' into pro using p_group; end if;
  if to_regclass('public.studyboard_config') is not null then
    execute 'select (value -> $1 ->> ''groupShared'')::int from public.studyboard_config where key = ''limits''' into lim using case when pro then 'pro' else 'free' end;
  end if;
  lim := coalesce(lim, case when pro then 10 else 3 end);
  if to_regclass('public.group_boards') is not null then execute 'select count(*) from public.group_boards where group_id = $1 and not deleted' into n using p_group; used := used + n; end if;
  if to_regclass('public.group_maps') is not null then execute 'select count(*) from public.group_maps where group_id = $1 and not deleted' into n using p_group; used := used + n; end if;
  return jsonb_build_object('used', used, 'max', lim, 'pro', pro);
end $$;
revoke all on function public.sbg_shared_room(uuid) from public, anon, authenticated;
-- How much history one shared item may keep (bytes of its changes): 10 MB unless studyboard_config limits -> groupSharedMB says otherwise
create or replace function public.sbg_item_cap() returns bigint
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare mb numeric;
begin
  if to_regclass('public.studyboard_config') is not null then
    execute 'select (value ->> ''groupSharedMB'')::numeric from public.studyboard_config where key = ''limits''' into mb;
  end if;
  return (coalesce(mb, 10) * 1048576)::bigint;
end $$;
revoke all on function public.sbg_item_cap() from public, anon, authenticated;
-- each shared whiteboard and map counts the size of its history as changes come in (one number, so nothing is summed per edit)
alter table public.group_boards add column if not exists bytes bigint not null default 0;
do $$ begin if to_regclass('public.group_maps') is not null then execute 'alter table public.group_maps add column if not exists bytes bigint not null default 0'; end if; end $$;
-- In a group that isn't Pro, what its shared whiteboards and concept maps keep counts toward the group owner's Studyboard
-- storage (the same synced-data limit as their own notes: 20 MB on the free plan). Each item remembers whom it charged and
-- how much (charged_to, charged), so taking it off the group or deleting the group gives the space back.
alter table public.group_boards add column if not exists charged_to uuid;
alter table public.group_boards add column if not exists charged bigint not null default 0;
do $$ begin if to_regclass('public.group_maps') is not null then
  execute 'alter table public.group_maps add column if not exists charged_to uuid';
  execute 'alter table public.group_maps add column if not exists charged bigint not null default 0';
end if; end $$;
create or replace function public.sbg_owner_charge(p_tbl text, p_item uuid, p_group uuid, p_bytes bigint, p_what text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare pro boolean := true; own uuid; was uuid; amt bigint; lim bigint; used bigint;
begin
  if p_bytes <= 0 or to_regproc('public.plans_add_usage') is null or to_regproc('public.plans_item_limits') is null then return; end if;
  if to_regproc('public.plans_group_is_pro') is not null then execute 'select public.plans_group_is_pro($1)' into pro using p_group; end if;
  if pro then return; end if;
  -- (a Course Hub has no owner who answers for it: its "owner" is only whoever joined first, so nobody is charged)
  select owner_id into own from public.study_groups where id = p_group and kind is distinct from 'course'; if own is null then return; end if;
  execute format('select charged_to, charged from public.%I where id = $1', p_tbl) into was, amt using p_item;
  -- the group changed hands: what this item already took moves to the new owner
  if was is not null and was <> own and coalesce(amt, 0) > 0 then
    execute 'select public.plans_add_usage($1, $2, 0)' using was, -amt;
    execute 'select public.plans_add_usage($1, $2, 0)' using own, amt;
  end if;
  execute 'select l.data_mb from public.plans_item_limits($1) l' into lim using own;
  select coalesce(u.data_bytes, 0) into used from (select 1) x left join public.studyboard_usage u on u.user_id = own;
  if lim is not null and coalesce(used, 0) + p_bytes > lim * 1048576 then
    raise exception 'SB_OWNER_FULL: The group owner''s Studyboard storage is full, so this % can''t keep more changes. The owner can free up space or go Pro, or a member with Pro can make it a Pro group.', p_what using errcode = 'P0001';
  end if;
  execute 'select public.plans_add_usage($1, $2, 0)' using own, p_bytes;
  execute format('update public.%I set charged_to = $1, charged = charged + $2 where id = $3', p_tbl) using own, p_bytes, p_item;
end $$;
revoke all on function public.sbg_owner_charge(text, uuid, uuid, bigint, text) from public, anon, authenticated;
-- taken off the group, or gone with the group: the owner gets the space back
create or replace function public.sbg_owner_refund() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if to_regproc('public.plans_add_usage') is null then return null; end if;
  begin   -- giving space back never stops a group or an account from being deleted
    if (tg_op = 'DELETE' and not old.deleted) or (tg_op = 'UPDATE' and new.deleted and not old.deleted) then
      if old.charged_to is not null and old.charged > 0 and exists (select 1 from auth.users u where u.id = old.charged_to) then
        execute 'select public.plans_add_usage($1, $2, 0)' using old.charged_to, -old.charged;
      end if;
    end if;
  exception when others then null;
  end;
  return null;
end $$;
revoke all on function public.sbg_owner_refund() from public, anon, authenticated;
drop trigger if exists sbg_board_refund on public.group_boards;
create trigger sbg_board_refund after update of deleted or delete on public.group_boards for each row execute function public.sbg_owner_refund();
-- Members write only a shared whiteboard's group, name and template when making it, and its name and "taken off the group"
-- afterwards. Its size and whom it charged (bytes, charged_to, charged) are the database's own counts: written by a member
-- they'd give back storage that was never used, or charge it to someone else. Taking one off the group is one-way, so the
-- same space can't be given back twice.
revoke insert, update on public.group_boards from authenticated;
grant insert (group_id, name, tpl, created_by) on public.group_boards to authenticated;
grant update (name, deleted) on public.group_boards to authenticated;
create or replace function public.sbg_no_undelete() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if old.deleted and not new.deleted then new.deleted := true; end if;
  return new;
end $$;
revoke all on function public.sbg_no_undelete() from public, anon, authenticated;
drop trigger if exists sbg_board_no_undelete on public.group_boards;
create trigger sbg_board_no_undelete before update of deleted on public.group_boards for each row execute function public.sbg_no_undelete();
-- one more shared item in this group, or a clear no
create or replace function public.sbg_shared_check(p_group uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare r jsonb;
begin
  perform pg_advisory_xact_lock(hashtextextended('sb-shared:' || p_group::text, 0));   -- two people sharing at once can't both take the last place
  r := public.sbg_shared_room(p_group);
  if (r ->> 'used')::int >= (r ->> 'max')::int then
    raise exception 'SB_SHARED_FULL: This group already has % shared whiteboards and concept maps, the most it can have. Take one off the group first%', r ->> 'max',
      case when (r ->> 'pro')::boolean then '.' else ', or a member with Pro can make it a Pro group for up to 10.' end using errcode = 'P0001';
  end if;
end $$;
revoke all on function public.sbg_shared_check(uuid) from public, anon, authenticated;
-- for the group's Shared tab: how many are shared, and how many it can have (members only)
create or replace function public.group_shared_room(p_group uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.sbg_is_member(p_group) then raise exception 'That isn''t one of your groups.'; end if;
  return public.sbg_shared_room(p_group);
end $$;
revoke all on function public.group_shared_room(uuid) from public, anon;
grant execute on function public.group_shared_room(uuid) to authenticated;

-- Limits: shared items per group (sbg_shared_check, above), and changes come in batches (a few a second while drawing)
create or replace function public.sbg_board_limits() returns trigger
language plpgsql security definer set search_path = public as $$
declare used bigint;
begin
  if tg_table_name = 'group_boards' then
    perform public.sbg_shared_check(new.group_id);
  else
    if to_regprocedure('public.studyboard_rate_hit(text,integer,integer)') is not null and not public.studyboard_rate_hit('wbop:' || auth.uid()::text, 900, 60) then
      raise exception 'Drawing too fast for the group board. Wait a moment.';
    end if;
    update public.group_boards set updated_at = now(), bytes = bytes + octet_length(new.ch::text) where id = new.board_id
      returning bytes into used;
    if used > public.sbg_item_cap() then
      raise exception 'SB_ITEM_FULL: This whiteboard has reached its size limit. Make a new one to keep going.' using errcode = 'P0001';
    end if;
    perform public.sbg_owner_charge('group_boards', new.board_id, new.group_id, octet_length(new.ch::text), 'whiteboard');
  end if;
  return new;
end $$;
revoke all on function public.sbg_board_limits() from public, anon, authenticated;
drop trigger if exists sbg_board_limits on public.group_boards;
create trigger sbg_board_limits before insert on public.group_boards for each row execute function public.sbg_board_limits();
drop trigger if exists sbg_board_op_limits on public.group_board_ops;
create trigger sbg_board_op_limits before insert on public.group_board_ops for each row execute function public.sbg_board_limits();

do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['group_boards', 'group_board_ops', 'group_board_people'] loop
      if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;
-- 1.18: Studyboard has a designated copyright agent (see Copyright complaints in the Terms), so what 1.17 turned off for
-- copyright is back: pictures, files and cards copied from a file share in groups, links and public pages again, live group
-- boards carry pictures, and files can be uploaded to a group. Reports and formal notices remove what breaks someone's rights.
-- The 1.17 rules are dropped here (run supabase-sharing.sql and supabase-plans.sql again too).
drop trigger if exists sbg_items_no_copies on public.group_items;
drop function if exists public.sbg_items_no_copies();
drop trigger if exists sbg_board_no_pictures on public.group_board_ops;
drop function if exists public.sbg_board_no_pictures();
drop trigger if exists sbg_deck_no_copies on public.shared_decks;
drop function if exists public.sbg_deck_no_copies();
do $$ begin
  if to_regclass('public.shared_items') is not null then execute 'drop trigger if exists sbs_item_no_copies on public.shared_items'; end if;
end $$;
drop function if exists public.sbs_item_no_copies();
drop function if exists public.sbg_payload_problem(jsonb);

-- Picture cards in a shared deck (a share link or a published deck). A card with img is a picture card; data.pics holds its
-- pictures. Only an account with Pro can share them (making and sharing picture cards is Pro); anyone who opens the link or
-- adds the deck gets them, like any card. Public pages never show them, just how many there are (picsHeld).
-- sbg_pro: Pro, or the paywall is off (or this server has no plans: supabase-plans.sql)
create or replace function public.sbg_pro(p_uid uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare r boolean := false;
begin
  if to_regprocedure('public.studyboard_paywall()') is null or to_regprocedure('public.studyboard_is_pro(uuid)') is null then return true; end if;
  execute 'select not public.studyboard_paywall() or ($1 is not null and public.studyboard_is_pro($1))' into r using p_uid;
  return coalesce(r, false);
end $$;
revoke all on function public.sbg_pro(uuid) from public, anon, authenticated;
create or replace function public.sbg_deck_has_pics(p jsonb) returns boolean
language sql immutable set search_path = public as $$
  select p is not null and (p ? 'pics' or (jsonb_typeof(p -> 'cards') = 'array' and exists (select 1 from jsonb_array_elements(p -> 'cards') c where jsonb_typeof(c) = 'object' and c ? 'img')))
$$;
-- A shared deck without its picture cards and their pictures
create or replace function public.sbg_deck_strip(p jsonb) returns jsonb
language sql immutable set search_path = public as $$
  select case when not public.sbg_deck_has_pics(p) then p
    when jsonb_typeof(p -> 'cards') <> 'array' then p - 'pics'
    else (p - 'pics') || jsonb_build_object(
      'cards', coalesce((select jsonb_agg(c order by i) from jsonb_array_elements(p -> 'cards') with ordinality t(c, i) where not (jsonb_typeof(c) = 'object' and c ? 'img')), '[]'::jsonb),
      'picsHeld', (select count(*) from jsonb_array_elements(p -> 'cards') c where jsonb_typeof(c) = 'object' and c ? 'img'))
  end
$$;
drop function if exists public.sbg_deck_for(jsonb, uuid, uuid);
revoke all on function public.sbg_deck_has_pics(jsonb), public.sbg_deck_strip(jsonb) from public, anon, authenticated;

-- Deck links and public decks (share_deck writes shared_decks): picture cards need Pro, and a deck is at most 3 MB (8 MB with pictures)
create or replace function public.sbg_deck_check() returns trigger
language plpgsql security definer set search_path = public as $$
declare pics boolean;
begin
  if tg_op = 'UPDATE' and new.data is not distinct from old.data then return new; end if;
  pics := public.sbg_deck_has_pics(new.data);
  if pics and not public.sbg_pro(new.owner_id) then raise exception 'SB_PRO_PICS: Sharing picture cards is part of Pro.' using errcode = 'P0001'; end if;
  if octet_length(new.data::text) >= (case when pics then 8000000 else 3000000 end) then raise exception 'That deck is too big to share. Try a shorter one.' using errcode = 'P0001'; end if;
  return new;
end $$;
revoke all on function public.sbg_deck_check() from public, anon, authenticated;
drop trigger if exists sbg_deck_check on public.shared_decks;
create trigger sbg_deck_check before insert or update on public.shared_decks for each row execute function public.sbg_deck_check();

notify pgrst, 'reload schema';

-- Live concept maps (a concept map's ⋯ > Share With a Group, or a group's Whiteboards tab > Share a Concept Map), the same way as
-- live whiteboards: the group gets a copy of what's on the map (ideas, connections, places, styles, embeds and pictures; boxes that
-- open the sharer's own notes, decks or files go as plain ideas by name, or not at all). Each change is one row of per-item changes
-- (an idea, a place, a style, a connection...), so two people editing different boxes both keep their edits.
create table if not exists public.group_maps (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.study_groups(id) on delete cascade,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,   -- kept for the group when its maker's account is deleted
  name text not null check (char_length(name) between 1 and 80),
  course text not null default '' check (char_length(course) <= 40),   -- the course code it came from, so members can file it under theirs
  deleted boolean not null default false,
  preview jsonb check (preview is null or (jsonb_typeof(preview) = 'object' and octet_length(preview::text) < 60000)),
  preview_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists group_maps_group_idx on public.group_maps (group_id);
alter table public.group_maps add column if not exists bytes bigint not null default 0;   -- its history's size (sbg_item_cap)
alter table public.group_maps add column if not exists charged_to uuid;
alter table public.group_maps add column if not exists charged bigint not null default 0;
drop trigger if exists sbg_map_refund on public.group_maps;
create trigger sbg_map_refund after update of deleted or delete on public.group_maps for each row execute function public.sbg_owner_refund();
alter table public.group_maps enable row level security;
drop policy if exists "group map read" on public.group_maps;
create policy "group map read" on public.group_maps for select to authenticated using (public.sbg_is_member(group_id));
drop policy if exists "group map add" on public.group_maps;
create policy "group map add" on public.group_maps for insert to authenticated with check (created_by = auth.uid() and public.sbg_is_member(group_id));
-- whoever shared it, or the group's owner, can rename it or take it off the group
drop policy if exists "group map change" on public.group_maps;
create policy "group map change" on public.group_maps for update to authenticated
  using (public.sbg_is_member(group_id) and (created_by = auth.uid() or public.sbg_is_owner(group_id)))
  with check (public.sbg_is_member(group_id) and (created_by = auth.uid() or public.sbg_is_owner(group_id)));
revoke delete, truncate, references, trigger on public.group_maps from authenticated;
revoke all on public.group_maps from anon;
-- (as for shared whiteboards: members write the name and "taken off the group" only, never the size or the charge)
revoke insert, update on public.group_maps from authenticated;
grant insert (group_id, name, course, created_by) on public.group_maps to authenticated;
grant update (name, deleted) on public.group_maps to authenticated;
drop trigger if exists sbg_map_no_undelete on public.group_maps;
create trigger sbg_map_no_undelete before update of deleted on public.group_maps for each row execute function public.sbg_no_undelete();

create table if not exists public.group_map_ops (
  id bigint generated always as identity primary key,
  map_id uuid not null references public.group_maps(id) on delete cascade,
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ch jsonb not null check (jsonb_typeof(ch) = 'array' and jsonb_array_length(ch) between 1 and 200 and octet_length(ch::text) < 600000),
  tag text not null default '' check (char_length(tag) <= 40),   -- the sending device's session, so it can skip its own echoes
  created_at timestamptz not null default now()
);
create index if not exists group_map_ops_map_idx on public.group_map_ops (map_id, id);
alter table public.group_map_ops enable row level security;
drop policy if exists "group map ops read" on public.group_map_ops;
create policy "group map ops read" on public.group_map_ops for select to authenticated using (public.sbg_is_member(group_id));
drop policy if exists "group map ops add" on public.group_map_ops;
create policy "group map ops add" on public.group_map_ops for insert to authenticated with check (
  user_id = auth.uid() and public.sbg_is_member(group_id)
  and exists (select 1 from public.group_maps m where m.id = map_id and m.group_id = group_map_ops.group_id and not m.deleted));
revoke update, delete, truncate, references, trigger on public.group_map_ops from authenticated;
revoke all on public.group_map_ops from anon;

create table if not exists public.group_map_people (
  map_id uuid not null references public.group_maps(id) on delete cascade,
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (map_id, user_id)
);
create index if not exists group_map_people_group_idx on public.group_map_people (group_id);
alter table public.group_map_people enable row level security;
drop policy if exists "group map people read" on public.group_map_people;
create policy "group map people read" on public.group_map_people for select to authenticated using (public.sbg_is_member(group_id));
drop policy if exists "group map people add" on public.group_map_people;
create policy "group map people add" on public.group_map_people for insert to authenticated with check (
  user_id = auth.uid() and public.sbg_is_member(group_id)
  and exists (select 1 from public.group_maps m where m.id = map_id and m.group_id = group_map_people.group_id and not m.deleted));
drop policy if exists "group map people leave" on public.group_map_people;
create policy "group map people leave" on public.group_map_people for delete to authenticated using (user_id = auth.uid());
revoke update, truncate, references, trigger on public.group_map_people from authenticated;
revoke all on public.group_map_people from anon;

-- A group map's preview for the group's tab: its boxes, lines and places (drawn by the app, never stored as markup)
create or replace function public.group_map_preview(p_map uuid, p_preview jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare g uuid;
begin
  select group_id into g from public.group_maps where id = p_map and not deleted;
  if g is null or not public.sbg_is_member(g) then raise exception 'That map isn''t in one of your groups.'; end if;
  if p_preview is null or jsonb_typeof(p_preview) <> 'object' or octet_length(p_preview::text) >= 60000 then raise exception 'That preview can''t be used.'; end if;
  if to_regprocedure('public.studyboard_rate_hit(text,integer,integer)') is not null and not public.studyboard_rate_hit('cmpv:' || auth.uid()::text, 30, 60) then return; end if;
  update public.group_maps set preview = p_preview, preview_at = now() where id = p_map;
end $$;
revoke all on function public.group_map_preview(uuid, jsonb) from public, anon;
grant execute on function public.group_map_preview(uuid, jsonb) to authenticated;

-- Limits: shared items per group (sbg_shared_check: whiteboards and maps together), and changes come in batches
create or replace function public.sbg_map_limits() returns trigger
language plpgsql security definer set search_path = public as $$
declare used bigint;
begin
  if tg_table_name = 'group_maps' then
    perform public.sbg_shared_check(new.group_id);
  else
    if to_regprocedure('public.studyboard_rate_hit(text,integer,integer)') is not null and not public.studyboard_rate_hit('cmop:' || auth.uid()::text, 900, 60) then
      raise exception 'Changing the group map too fast. Wait a moment.';
    end if;
    update public.group_maps set updated_at = now(), bytes = bytes + octet_length(new.ch::text) where id = new.map_id
      returning bytes into used;
    if used > public.sbg_item_cap() then
      raise exception 'SB_ITEM_FULL: This concept map has reached its size limit. Make a new one to keep going.' using errcode = 'P0001';
    end if;
    perform public.sbg_owner_charge('group_maps', new.map_id, new.group_id, octet_length(new.ch::text), 'concept map');
  end if;
  return new;
end $$;
revoke all on function public.sbg_map_limits() from public, anon, authenticated;
drop trigger if exists sbg_map_limits on public.group_maps;
create trigger sbg_map_limits before insert on public.group_maps for each row execute function public.sbg_map_limits();
drop trigger if exists sbg_map_op_limits on public.group_map_ops;
create trigger sbg_map_op_limits before insert on public.group_map_ops for each row execute function public.sbg_map_limits();

do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['group_maps', 'group_map_ops', 'group_map_people'] loop
      if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;
-- Every function the rules above call can be run by a signed-in member (a rule calling one they can't run fails every read)
grant execute on function public.sbg_is_member(uuid), public.sbg_is_owner(uuid) to authenticated;

notify pgrst, 'reload schema';

-- Presentation practice: a shared presentation, each member's latest practice, live rehearsals
alter table public.group_items drop constraint if exists group_items_kind_check;
alter table public.group_items add constraint group_items_kind_check
  check (kind in ('deck', 'task', 'quiz', 'event', 'qa', 'answer', 'link', 'minutes', 'role', 'avail', 'topics', 'topic', 'gfile', 'battle', 'pres', 'presrun', 'preslive'));
notify pgrst, 'reload schema';

-- Course Hubs (kind 'course', made by supabase-classmates.sql): one shared group per course, joined from the course page.
-- A hub has no owner. Its owner_id is only who started it, so the owner powers (edit, delete, remove people, new invite
-- code, change the group type) are off, and nobody can be stuck as an owner who can't leave.
create or replace function public.sbg_is_owner(gid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.study_groups g where g.id = gid and g.owner_id = auth.uid() and g.deleted_at is null and g.kind <> 'course')
$$;
revoke all on function public.sbg_is_owner(uuid) from public, anon;
grant execute on function public.sbg_is_owner(uuid) to authenticated;
drop policy if exists "group owner update" on public.study_groups;
create policy "group owner update" on public.study_groups for update to authenticated
  using (owner_id = auth.uid() and kind <> 'course') with check (owner_id = auth.uid() and kind <> 'course');
drop policy if exists "group owner delete" on public.study_groups;
create policy "group owner delete" on public.study_groups for delete to authenticated using (owner_id = auth.uid() and deleted_at is null and kind <> 'course');
notify pgrst, 'reload schema';

-- A member's companion is their picture in every group: someone joining a group starts with the one on their profile
-- (set_my_face keeps both in step afterwards), and memberships made before this get it too
create or replace function public.sbg_member_face() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.face is null then select p.face, p.face_wear into new.face, new.face_wear from public.study_profiles p where p.user_id = new.user_id; end if;
  return new;
end $$;
revoke all on function public.sbg_member_face() from public, anon, authenticated;
drop trigger if exists sbg_member_face on public.group_members;
create trigger sbg_member_face before insert on public.group_members for each row execute function public.sbg_member_face();
update public.group_members m set face = p.face from public.study_profiles p where p.user_id = m.user_id and m.face is null and p.face is not null;

-- A shared presentation's plan (its target, the speakers and who presents each slide) can be changed by anyone in its group, not
-- only the person who shared it: whoever leads a rehearsal sets who presents what, and everyone's copy follows. Only those
-- three parts of the item change; its slides, notes and secret stay as the person who shared it left them.
create or replace function public.sbg_pres_plan(p_item uuid, p_plan jsonb, p_sp jsonb, p_by jsonb) returns timestamptz
language plpgsql security definer set search_path = public, pg_temp as $$
declare gid uuid; at timestamptz;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select group_id into gid from public.group_items where id = p_item and kind = 'pres';
  if gid is null or not public.sbg_is_member(gid) then raise exception 'That presentation isn''t in your groups'; end if;
  if jsonb_typeof(p_plan) <> 'object' or jsonb_typeof(p_sp) <> 'array' or jsonb_typeof(p_by) <> 'array'
     or jsonb_array_length(p_sp) > 6 or jsonb_array_length(p_by) > 500 or length(p_plan::text) > 20000 or length(p_sp::text) > 2000 or length(p_by::text) > 40000 then
    raise exception 'That plan isn''t valid';
  end if;
  update public.group_items set data = coalesce(data, '{}'::jsonb) || jsonb_build_object('plan', p_plan, 'sp', p_sp, 'by', p_by)
    where id = p_item returning updated_at into at;
  return at;
end $$;
revoke all on function public.sbg_pres_plan(uuid, jsonb, jsonb, jsonb) from public, anon;
grant execute on function public.sbg_pres_plan(uuid, jsonb, jsonb, jsonb) to authenticated;
notify pgrst, 'reload schema';
