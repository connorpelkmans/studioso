-- Studyboard: group voice calls, Call Notes and tasks from calls (VOICE-CALLS-PLAN.md)
-- Run after supabase-groups.sql, supabase-moderation.sql, supabase-rooms.sql (sbr_rate_ok) and supabase-plans.sql (Pro groups).
-- Checked by supabase-calls-selftest.sql (rolls back).
--
-- Audio never touches the database: it goes between the apps through Cloudflare Realtime, set up by the AI Worker
-- (cloudflare/ai-pro/src/calls.js). The Worker is the only writer of SFU session ids and transcript lines (service role), and it
-- writes a line only for someone who is in the call, with notes on, who said Include Me.

-- Tables
create table if not exists public.group_calls (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.study_groups(id) on delete cascade,
  started_by uuid references auth.users(id) on delete set null,
  starter_name text not null default '',
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  status text not null default 'live' check (status in ('live', 'ended')),
  max_people int not null default 8 check (max_people between 2 and 100),
  notes_on boolean not null default false,
  notes_by uuid references auth.users(id) on delete set null,
  notes_at timestamptz
);
-- one live call per group
-- what someone is showing everyone in the call: a group whiteboard or concept map ({kind, id, name, by, byName, at}); set by call_share
alter table public.group_calls add column if not exists shared jsonb;
create unique index if not exists group_calls_live_idx on public.group_calls (group_id) where status = 'live';
create index if not exists group_calls_group_idx on public.group_calls (group_id, started_at desc);

create table if not exists public.call_people (
  call_id uuid not null references public.group_calls(id) on delete cascade,
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default '',
  here boolean not null default true,
  muted boolean not null default false,
  removed boolean not null default false,
  sfu_session text check (sfu_session is null or sfu_session ~ '^[A-Za-z0-9_-]{8,128}$'),
  first_joined_at timestamptz not null default now(),
  joined_at timestamptz not null default now(),
  seen_at timestamptz not null default now(),
  left_at timestamptz,
  primary key (call_id, user_id)
);
create index if not exists call_people_group_idx on public.call_people (group_id);
create index if not exists call_people_user_idx on public.call_people (user_id);

create table if not exists public.call_consents (
  call_id uuid not null references public.group_calls(id) on delete cascade,
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  included boolean not null,
  at timestamptz not null default now(),
  primary key (call_id, user_id)
);

create table if not exists public.call_segments (
  id bigint generated always as identity primary key,
  call_id uuid not null references public.group_calls(id) on delete cascade,
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  speaker_name text not null default '',
  start_ms int not null check (start_ms between 0 and 86400000),
  end_ms int not null check (end_ms between 0 and 86400000 and end_ms >= start_ms),
  text text not null check (char_length(text) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists call_segments_call_idx on public.call_segments (call_id, start_ms);
create index if not exists call_segments_group_idx on public.call_segments (group_id, created_at);

create table if not exists public.call_recaps (
  call_id uuid primary key references public.group_calls(id) on delete cascade,
  group_id uuid not null references public.study_groups(id) on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz,
  people jsonb not null default '[]'::jsonb,
  recap jsonb not null check (jsonb_typeof(recap) = 'object' and octet_length(recap::text) < 200000),
  made_by uuid references auth.users(id) on delete set null,
  stale boolean not null default false,   -- someone deleted their lines since: the app offers Make Notes Again
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists call_recaps_group_idx on public.call_recaps (group_id, started_at desc);

-- Quiz Together: someone in a call starts a quiz from a deck or quiz shared with the group; everyone in the call answers on their own
-- device, one question at a time. The questions are copied in when it starts (a card's answers are made from the deck's other cards).
create table if not exists public.call_quizzes (
  id uuid primary key default gen_random_uuid(),
  call_id uuid not null references public.group_calls(id) on delete cascade,
  group_id uuid not null references public.study_groups(id) on delete cascade,
  item_id uuid,
  title text not null default '' check (char_length(title) <= 300),
  started_by uuid references auth.users(id) on delete set null,
  started_at timestamptz not null default now(),
  questions jsonb not null check (jsonb_typeof(questions) = 'array' and octet_length(questions::text) < 200000),
  at int not null default 0,
  phase text not null default 'ask' check (phase in ('ask', 'reveal', 'done')),
  updated_at timestamptz not null default now()
);
-- one quiz going at a time in a call
create unique index if not exists call_quizzes_open_idx on public.call_quizzes (call_id) where phase <> 'done';
create index if not exists call_quizzes_call_idx on public.call_quizzes (call_id, started_at desc);
create table if not exists public.call_quiz_answers (
  quiz_id uuid not null references public.call_quizzes(id) on delete cascade,
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  q int not null,
  choice int not null,
  correct boolean not null,
  at timestamptz not null default now(),
  primary key (quiz_id, user_id, q)
);
create index if not exists call_quiz_answers_user_idx on public.call_quiz_answers (user_id);

-- Ask Our Calls: how many questions each person asked today (it uses AI)
create table if not exists public.call_asks (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default current_date,
  n int not null default 0,
  primary key (user_id, day)
);

-- Row level security: members read; nobody writes directly (the functions below do)
alter table public.group_calls enable row level security;
alter table public.call_people enable row level security;
alter table public.call_consents enable row level security;
alter table public.call_segments enable row level security;
alter table public.call_recaps enable row level security;
-- read only through call_quiz_state (it keeps an unrevealed question's answer, and who picked what, until it's shown)
alter table public.call_quizzes enable row level security;
alter table public.call_quiz_answers enable row level security;
alter table public.call_asks enable row level security;
revoke all on public.call_quizzes, public.call_quiz_answers, public.call_asks from anon, authenticated;

-- Calls never cost anything: Cloudflare Realtime bills what its SFU sends out past 1,000 GB a month, so the calls' data is counted
-- here and the Worker pauses calls before that (CALLS_CAP_GB, cloudflare/ai-pro/src/calls.js).
-- call_usage: what the SFU sent to each person, a row per UTC day (in 16 parts, so pings don't all wait on one row). A computer says
-- what it received since its last ping; a phone (or an app that can't say) counts as 64 kbit/s for each voice it hears.
create table if not exists public.call_usage (
  day date not null,
  bucket smallint not null check (bucket between 0 and 15),
  bytes bigint not null default 0,
  primary key (day, bucket)
);
-- call_pause: set by the Worker. 'new': no new calls and nobody new joins (calls already going carry on, nobody is cut off);
-- 'all': calls going on end too. Over by itself at "until" (the Worker sets it again while it's still needed).
create table if not exists public.call_pause (
  id boolean primary key default true check (id),
  level text not null default 'none' check (level in ('none', 'new', 'all')),
  until timestamptz,
  source text not null default '',
  gb numeric not null default 0,
  set_at timestamptz not null default now()
);
alter table public.call_usage enable row level security;
alter table public.call_pause enable row level security;
revoke all on public.call_usage, public.call_pause from anon, authenticated;

drop policy if exists "call member read" on public.group_calls;
create policy "call member read" on public.group_calls for select to authenticated using (public.sbg_is_member(group_id));
drop policy if exists "call people member read" on public.call_people;
create policy "call people member read" on public.call_people for select to authenticated using (public.sbg_is_member(group_id));
drop policy if exists "call consents member read" on public.call_consents;
create policy "call consents member read" on public.call_consents for select to authenticated using (public.sbg_is_member(group_id));
drop policy if exists "call segments member read" on public.call_segments;
create policy "call segments member read" on public.call_segments for select to authenticated using (public.sbg_is_member(group_id));
drop policy if exists "call recaps member read" on public.call_recaps;
create policy "call recaps member read" on public.call_recaps for select to authenticated using (public.sbg_is_member(group_id));   -- narrowed below (sbc_recap_visible)

revoke all on public.group_calls, public.call_people, public.call_consents, public.call_segments, public.call_recaps from anon, authenticated;
grant select on public.group_calls, public.call_consents, public.call_segments, public.call_recaps to authenticated;
-- the SFU session ids stay with the Worker: members see everything else about who's in a call
grant select (call_id, group_id, user_id, display_name, here, muted, removed, first_joined_at, joined_at, seen_at, left_at) on public.call_people to authenticated;

-- Helpers
-- Limits follow the group: a Pro group (supabase-plans.sql) holds 25 people, has 20 hours of notes a month, calls up to 8 hours,
-- keeps every recap and asks its calls 40 questions a day. A free group holds 8, takes notes in 2 calls a month, calls up to
-- 4 hours (then simply starts another), sees the last 60 days of recaps (older ones are kept, for when it goes Pro) and asks
-- 5 questions a day. Calls themselves are never counted. With the paywall off, everyone gets Pro's.
create or replace function public.sbc_group_pro(gid uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare r boolean := true;
begin
  if to_regprocedure('public.plans_group_is_pro(uuid)') is not null then execute 'select public.plans_group_is_pro($1)' into r using gid;
  elsif to_regprocedure('public.studyboard_paywall()') is not null then execute 'select not public.studyboard_paywall()' into r;
  end if;
  return coalesce(r, false);
end $$;

-- (the first version had fewer columns: a function's columns can't change in place)
do $$ begin
  if exists (select 1 from pg_proc where oid = to_regprocedure('public.sbc_limits(uuid)') and pg_get_function_result(oid) not like '%max_minutes%') then
    drop function public.sbc_limits(uuid);
  end if;
end $$;
create or replace function public.sbc_limits(gid uuid)
returns table (pro boolean, max_people int, free_note_calls int, note_calls_used int, note_hours int, note_ms_used bigint,
  max_minutes int, history_days int, asks_per_day int)
language plpgsql stable security definer set search_path = public as $$
declare p boolean := public.sbc_group_pro(gid); m timestamptz := date_trunc('month', now());
begin
  return query select p, case when p then 25 else 8 end, 2,
    (select count(*)::int from public.group_calls c where c.group_id = gid and c.notes_at >= m),
    20,
    (select coalesce(sum(s.end_ms - s.start_ms), 0)::bigint from public.call_segments s where s.group_id = gid and s.created_at >= m),
    case when p then 480 else 240 end,
    case when p then 0 else 60 end,   -- 0: every recap
    case when p then 40 else 5 end;
end $$;
-- A call past its group's longest is over (a phone forgotten in a call doesn't keep it going all night)
create or replace function public.sbc_overtime(c public.group_calls) returns boolean
language sql stable security definer set search_path = public as $$
  select c.status = 'live' and c.started_at < now() - make_interval(mins => (select l.max_minutes from public.sbc_limits(c.group_id) l))
$$;
-- Are calls paused (call_pause)? 'none', 'new' or 'all'; and until when
create or replace function public.sbc_paused() returns table (level text, until timestamptz)
language sql stable security definer set search_path = public as $$
  select coalesce((select p.level from public.call_pause p where p.level <> 'none' and (p.until is null or p.until > now())), 'none'),
    (select p.until from public.call_pause p where p.level <> 'none' and (p.until is null or p.until > now()))
$$;
create or replace function public.sbc_pause_msg(u timestamptz) returns text
language sql immutable set search_path = public as $$
  select 'SB_CALL_PAUSED: Calls are paused for now (this month''s free call time is used up)' ||
    case when u is null then '.' else '. They''re back on ' || trim(to_char(u at time zone 'UTC', 'FMMonth FMDD')) || '.' end
$$;
-- Count what the SFU sent to uid in this call over the last "secs" seconds: what the app says it received (p_rx), but never more than
-- 128 kbit/s a voice; without p_rx, 64 kbit/s for each voice it could hear (Opus with its packets' headers stays under that)
create or replace function public.sbc_count(p_call uuid, uid uuid, secs numeric, p_rx bigint) returns void
language plpgsql volatile security definer set search_path = public as $$
declare n int; b bigint;
begin
  if secs is null or secs <= 0 then return; end if;
  secs := least(secs, 120);
  select count(*) into n from public.call_people p where p.call_id = p_call and p.user_id <> uid and p.here and not p.removed
    and p.sfu_session is not null and p.seen_at > now() - interval '2 minutes';
  if n = 0 then return; end if;
  b := case when p_rx is null or p_rx < 0 then (secs * n * 8000)::bigint else least(p_rx, (secs * n * 16000)::bigint) end;
  if b <= 0 then return; end if;
  insert into public.call_usage (day, bucket, bytes) values ((now() at time zone 'UTC')::date, abs(hashtext(uid::text)) % 16, b)
    on conflict (day, bucket) do update set bytes = public.call_usage.bytes + excluded.bytes;
end $$;

-- Can this group's members see a recap from then? (a free group sees the last 60 days; the rest waits for Pro)
create or replace function public.sbc_recap_visible(gid uuid, started timestamptz) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select l.history_days = 0 or started > now() - make_interval(days => l.history_days) from public.sbc_limits(gid) l), true)
$$;
drop policy if exists "call recaps member read" on public.call_recaps;
create policy "call recaps member read" on public.call_recaps for select to authenticated using (public.sbg_is_member(group_id) and public.sbc_recap_visible(group_id, started_at));

-- suspended from groups, or banned from this one
create or replace function public.sbc_shut_out(gid uuid, uid uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare r boolean := false;
begin
  if to_regclass('public.group_suspended') is not null then execute 'select exists (select 1 from public.group_suspended where user_id = $1)' into r using uid; end if;
  if not r and to_regclass('public.group_bans') is not null then execute 'select exists (select 1 from public.group_bans where group_id = $1 and user_id = $2)' into r using gid, uid; end if;
  return coalesce(r, false);
end $$;

-- A call nobody has pinged for 2 minutes is over
create or replace function public.call_cleanup() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update public.call_people p set here = false, left_at = coalesce(p.left_at, p.seen_at)
    where p.here and p.seen_at < now() - interval '2 minutes';
  -- someone who left the group, or was removed, suspended or banned from it, is out of its call too
  update public.call_people p set here = false, left_at = coalesce(p.left_at, now()), sfu_session = null
    where p.here and (not exists (select 1 from public.group_members m where m.group_id = p.group_id and m.user_id = p.user_id)
      or public.sbc_shut_out(p.group_id, p.user_id));
  -- past the group's longest call: over, everyone out (they can start a new one)
  update public.call_people p set here = false, left_at = coalesce(p.left_at, now()), sfu_session = null
    from public.group_calls c where c.id = p.call_id and p.here and public.sbc_overtime(c);
  with gone as (
    update public.group_calls c set status = 'ended', ended_at = coalesce((select max(p.seen_at) from public.call_people p where p.call_id = c.id), now())
    where c.status = 'live' and not exists (select 1 from public.call_people p where p.call_id = c.id and p.here)
    returning 1)
  select count(*) into n from gone;
  -- transcript lines are kept 30 days; recaps stay
  delete from public.call_segments where created_at < now() - interval '30 days';
  return n;
end $$;

-- What the app needs about a call, as one row
create or replace function public.sbc_row(c public.group_calls) returns jsonb
language sql stable security definer set search_path = public as $$
  select to_jsonb(c) || jsonb_build_object('limits', (select to_jsonb(l) from public.sbc_limits(c.group_id) l))
$$;

-- Start a call (or join the one that's already going)
create or replace function public.call_start(p_group uuid) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare me uuid := auth.uid(); c public.group_calls; l record;
begin
  if me is null then raise exception 'Sign in first'; end if;
  if not public.sbg_is_member(p_group) then raise exception 'SB_CALL_MEMBER: Only members of this group can start a call.' using errcode = '42501'; end if;
  if public.sbc_shut_out(p_group, me) then raise exception 'SB_CALL_BLOCKED: You can''t join calls in this group.' using errcode = '42501'; end if;
  perform public.call_cleanup();
  perform 1 from public.study_groups where id = p_group for update;
  select * into c from public.group_calls where group_id = p_group and status = 'live';
  if found and public.sbc_overtime(c) then
    update public.call_people set here = false, left_at = coalesce(left_at, now()), sfu_session = null where call_id = c.id and here;
    update public.group_calls set status = 'ended', ended_at = now() where id = c.id;
    found := false;
  end if;
  if found then return public.call_join(c.id); end if;
  -- calls paused (call_pause): no new call
  if (select level from public.sbc_paused()) <> 'none' then raise exception '%', public.sbc_pause_msg((select until from public.sbc_paused())) using errcode = 'P0001'; end if;
  if not public.sbr_rate_ok('call-start', 20, 3600) then
    raise exception 'SB_CALL_RATE: That''s a lot of calls started this hour. Try again a bit later.' using errcode = 'P0001';
  end if;
  select * into l from public.sbc_limits(p_group);
  insert into public.group_calls (group_id, started_by, starter_name, max_people) values (p_group, me, public.sbg_my_name(), l.max_people) returning * into c;
  insert into public.call_people (call_id, group_id, user_id, display_name) values (c.id, p_group, me, public.sbg_my_name());
  return public.sbc_row(c);
end $$;

create or replace function public.call_join(p_call uuid) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare me uuid := auth.uid(); c public.group_calls; p public.call_people; n int;
begin
  if me is null then raise exception 'Sign in first'; end if;
  select * into c from public.group_calls where id = p_call for update;
  if not found or not public.sbg_is_member(c.group_id) then raise exception 'SB_CALL_MEMBER: That call isn''t in one of your groups.' using errcode = '42501'; end if;
  if public.sbc_shut_out(c.group_id, me) then raise exception 'SB_CALL_BLOCKED: You can''t join calls in this group.' using errcode = '42501'; end if;
  if c.status <> 'live' then raise exception 'SB_CALL_OVER: That call has ended.' using errcode = 'P0001'; end if;
  if public.sbc_overtime(c) then raise exception 'SB_CALL_OVER: That call reached its time limit. Start a new one.' using errcode = 'P0001'; end if;
  if (select level from public.sbc_paused()) = 'all' then raise exception '%', public.sbc_pause_msg((select until from public.sbc_paused())) using errcode = 'P0001'; end if;
  select * into p from public.call_people where call_id = p_call and user_id = me;
  if found and p.removed then raise exception 'SB_CALL_REMOVED: You were removed from this call.' using errcode = '42501'; end if;
  if not (found and p.here) then
    if (select level from public.sbc_paused()) <> 'none' then raise exception '%', public.sbc_pause_msg((select until from public.sbc_paused())) using errcode = 'P0001'; end if;
    if not public.sbr_rate_ok('call-join', 60, 3600) then raise exception 'SB_CALL_RATE: Too many joins this hour. Try again a bit later.' using errcode = 'P0001'; end if;
    select count(*) into n from public.call_people where call_id = p_call and here and seen_at > now() - interval '2 minutes';
    if n >= c.max_people then
      raise exception 'SB_CALL_FULL: The call is full (% people).%', c.max_people,
        case when not public.sbc_group_pro(c.group_id) then ' A Pro group''s calls hold up to 25.' else '' end using errcode = 'P0001';
    end if;
  end if;
  insert into public.call_people (call_id, group_id, user_id, display_name) values (p_call, c.group_id, me, public.sbg_my_name())
    on conflict (call_id, user_id) do update set here = true, joined_at = now(), seen_at = now(), left_at = null, display_name = excluded.display_name,
      sfu_session = case when public.call_people.here then public.call_people.sfu_session else null end;
  return public.sbc_row(c);
end $$;

-- A ping every 15 seconds keeps you in the call; p_rx is the call data your app received since its last ping that got through
-- (bytes, packet headers included; null when it can't say). The older two-argument ping is gone: an app sending only two still
-- reaches this one.
drop function if exists public.call_ping(uuid, boolean);
create or replace function public.call_ping(p_call uuid, p_muted boolean, p_rx bigint default null) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare me uuid := auth.uid(); c public.group_calls; prev timestamptz;
begin
  select * into c from public.group_calls where id = p_call;
  if not found or c.status <> 'live' then return false; end if;
  -- past the group's longest, or calls paused all the way (this month's free call time is used up): over
  if public.sbc_overtime(c) or (select level from public.sbc_paused()) = 'all' then
    perform public.sbc_count(p_call, p.user_id, extract(epoch from now() - p.seen_at), case when p.user_id = me then p_rx end)
      from public.call_people p where p.call_id = p_call and p.here and not p.removed;
    update public.call_people set here = false, left_at = coalesce(left_at, now()), sfu_session = null where call_id = p_call and here;
    update public.group_calls set status = 'ended', ended_at = now() where id = p_call and status = 'live';
    return false;
  end if;
  -- no longer in the group (or shut out of it): out of the call, not kept in it by pinging
  if not public.sbg_is_member(c.group_id) or public.sbc_shut_out(c.group_id, me) then
    update public.call_people set here = false, left_at = coalesce(left_at, now()), sfu_session = null where call_id = p_call and user_id = me and here;
    return false;
  end if;
  select seen_at into prev from public.call_people where call_id = p_call and user_id = me and here and not removed;
  if not found then return false; end if;
  perform public.sbc_count(p_call, me, extract(epoch from now() - prev), p_rx);
  update public.call_people set seen_at = now(), muted = coalesce(p_muted, false) where call_id = p_call and user_id = me and here and not removed;
  return found;
end $$;

-- p_rx as in call_ping: what was received since the last ping
drop function if exists public.call_leave(uuid);
create or replace function public.call_leave(p_call uuid, p_rx bigint default null) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare me uuid := auth.uid(); prev timestamptz;
begin
  select seen_at into prev from public.call_people where call_id = p_call and user_id = me and here;
  if found then perform public.sbc_count(p_call, me, extract(epoch from now() - prev), p_rx); end if;
  update public.call_people set here = false, left_at = now(), sfu_session = null where call_id = p_call and user_id = me;
  -- the last one out ends it
  update public.group_calls c set status = 'ended', ended_at = now()
    where c.id = p_call and c.status = 'live' and not exists (select 1 from public.call_people p where p.call_id = c.id and p.here);
  return true;
end $$;

create or replace function public.sbc_can_host(c public.group_calls) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (c.started_by = auth.uid() or public.sbg_is_owner(c.group_id))
$$;

create or replace function public.call_end(p_call uuid) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare c public.group_calls;
begin
  select * into c from public.group_calls where id = p_call for update;
  if not found or not public.sbc_can_host(c) then raise exception 'SB_CALL_HOST: Only whoever started the call or the group''s owner can end it for everyone.' using errcode = '42501'; end if;
  update public.call_people set here = false, left_at = coalesce(left_at, now()), sfu_session = null where call_id = p_call and here;
  update public.group_calls set status = 'ended', ended_at = coalesce(ended_at, now()) where id = p_call;
  return true;
end $$;

-- Remove someone: they leave, can't come back into this call, and the Worker refuses their session from now on
create or replace function public.call_remove(p_call uuid, p_user uuid) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare c public.group_calls;
begin
  select * into c from public.group_calls where id = p_call;
  if not found or not public.sbc_can_host(c) then raise exception 'SB_CALL_HOST: Only whoever started the call or the group''s owner can remove someone.' using errcode = '42501'; end if;
  if p_user = auth.uid() then raise exception 'SB_CALL_SELF: Use Leave instead.' using errcode = 'P0001'; end if;
  update public.call_people set removed = true, here = false, left_at = now(), sfu_session = null where call_id = p_call and user_id = p_user;
  return found;
end $$;

-- Notes: anyone in the call can ask to turn them on; each person then says Include Me or Not Me for themselves
create or replace function public.call_set_notes(p_call uuid, p_on boolean) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare me uuid := auth.uid(); c public.group_calls; l record;
begin
  select * into c from public.group_calls where id = p_call for update;
  if not found or not exists (select 1 from public.call_people where call_id = p_call and user_id = me and here and not removed) then
    raise exception 'SB_CALL_MEMBER: Join the call first.' using errcode = '42501';
  end if;
  if c.status <> 'live' then raise exception 'SB_CALL_OVER: That call has ended.' using errcode = 'P0001'; end if;
  if coalesce(p_on, false) and not c.notes_on then
    select * into l from public.sbc_limits(c.group_id);
    -- a call that had notes before can turn them back on without counting again
    if not l.pro and c.notes_at is null and l.note_calls_used >= l.free_note_calls then
      raise exception 'SB_CALL_NOTES_LIMIT: This group has used its % calls with notes this month. A Pro group can take notes in every call.', l.free_note_calls using errcode = 'P0001';
    end if;
    if l.pro and l.note_ms_used >= l.note_hours::bigint * 3600000 then
      raise exception 'SB_CALL_NOTES_LIMIT: This group has used its % hours of notes this month.', l.note_hours using errcode = 'P0001';
    end if;
    update public.group_calls set notes_on = true, notes_by = me, notes_at = coalesce(notes_at, now()) where id = p_call returning * into c;
  elsif not coalesce(p_on, false) then
    update public.group_calls set notes_on = false where id = p_call returning * into c;
  end if;
  return public.sbc_row(c);
end $$;

create or replace function public.call_consent(p_call uuid, p_included boolean) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare me uuid := auth.uid(); c public.group_calls;
begin
  select * into c from public.group_calls where id = p_call;
  if not found or not public.sbg_is_member(c.group_id) then raise exception 'SB_CALL_MEMBER: That call isn''t in one of your groups.' using errcode = '42501'; end if;
  insert into public.call_consents (call_id, group_id, user_id, included, at) values (p_call, c.group_id, me, coalesce(p_included, false), now())
    on conflict (call_id, user_id) do update set included = excluded.included, at = now();
  return true;
end $$;

-- Delete everything you said in a call's notes. The recap is marked for making again, and your words quoted with its tasks go now.
create or replace function public.call_delete_my_lines(p_call uuid) returns integer
language plpgsql volatile security definer set search_path = public as $$
declare n integer;
begin
  with gone as (delete from public.call_segments where call_id = p_call and user_id = auth.uid() returning 1) select count(*) into n from gone;
  if n > 0 then
    update public.call_recaps r set stale = true, recap = case when jsonb_typeof(r.recap -> 'actionItems') = 'array' then
        jsonb_set(r.recap, '{actionItems}', coalesce((select jsonb_agg(case when t.x ->> 'speaker' = auth.uid()::text then t.x || '{"evidence": ""}'::jsonb else t.x end order by t.i)
          from jsonb_array_elements(r.recap -> 'actionItems') with ordinality t(x, i)), '[]'::jsonb))
      else r.recap end
    where r.call_id = p_call;
  end if;
  return n;
end $$;

-- Before joining: is someone in the call you've blocked, or who blocked you? (the app says so; you can still join)
create or replace function public.call_blocked_here(p_call uuid) returns integer
language plpgsql stable security definer set search_path = public as $$
declare n int := 0;
begin
  if to_regclass('public.group_blocks') is null then return 0; end if;
  execute 'select count(*)::int from public.call_people p join public.group_blocks b
      on (b.blocker_id = $2 and b.blocked_id = p.user_id) or (b.blocked_id = $2 and b.blocker_id = p.user_id)
    where p.call_id = $1 and p.here' into n using p_call, auth.uid();
  return n;
end $$;

-- The person a recap's task is for answers it: Accept keeps it theirs; Not Mine leaves it unassigned
create or replace function public.call_task_answer(p_call uuid, p_task uuid, p_accept boolean) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare me uuid := auth.uid(); r public.call_recaps; items jsonb; i int; hit boolean := false;
begin
  select * into r from public.call_recaps where call_id = p_call for update;
  if not found or not public.sbg_is_member(r.group_id) then raise exception 'SB_CALL_MEMBER: That call isn''t in one of your groups.' using errcode = '42501'; end if;
  items := coalesce(r.recap -> 'actionItems', '[]'::jsonb);
  for i in 0 .. jsonb_array_length(items) - 1 loop
    if items -> i ->> 'taskId' = p_task::text and items -> i ->> 'assignee' = me::text then
      items := jsonb_set(items, array[i::text, 'answer'], to_jsonb(case when p_accept then 'accepted' else 'not_mine' end));
      hit := true;
    end if;
  end loop;
  if not hit then raise exception 'SB_CALL_TASK: That task isn''t one a call gave you.' using errcode = 'P0001'; end if;
  if not coalesce(p_accept, false) then
    update public.group_tasks set assignee_id = null where id = p_task and group_id = r.group_id and assignee_id = me;
  end if;
  update public.call_recaps set recap = jsonb_set(recap, '{actionItems}', items), updated_at = now() where call_id = p_call;
  return true;
end $$;

-- The app records which group task a recap's item became, so its assignee can answer it. Items are found by their key (the Worker
-- makes it from the item's quote), not their place: the list is made again during a call, and the order can change.
-- (the first version took the item's index)
drop function if exists public.call_task_link(uuid, int, uuid);
create or replace function public.call_task_link(p_call uuid, p_key text, p_task uuid) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare r public.call_recaps; t record; i int;
begin
  select * into r from public.call_recaps where call_id = p_call for update;
  if not found or not public.sbg_is_member(r.group_id) then raise exception 'SB_CALL_MEMBER: That call isn''t in one of your groups.' using errcode = '42501'; end if;
  select id, group_id, assignee_id into t from public.group_tasks where id = p_task;
  if not found or t.group_id <> r.group_id then raise exception 'SB_CALL_TASK: That task isn''t in this group.' using errcode = 'P0001'; end if;
  select x.n - 1 into i from jsonb_array_elements(coalesce(r.recap -> 'actionItems', '[]'::jsonb)) with ordinality x(item, n) where x.item ->> 'key' = p_key limit 1;
  if i is null then return false; end if;
  update public.call_recaps set recap = jsonb_set(recap, array['actionItems', i::text],
      ((recap -> 'actionItems' -> i) - 'dismissed') || jsonb_build_object('taskId', p_task, 'assignee', t.assignee_id, 'answer', case when t.assignee_id is null then 'open' else 'waiting' end)), updated_at = now()
    where call_id = p_call;
  return true;
end $$;

-- "Not a Task": anyone in the group can set a suggested task aside (or bring it back). It stays aside when the list is made again.
create or replace function public.call_task_dismiss(p_call uuid, p_key text, p_dismissed boolean) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare r public.call_recaps; i int;
begin
  select * into r from public.call_recaps where call_id = p_call for update;
  if not found or not public.sbg_is_member(r.group_id) then raise exception 'SB_CALL_MEMBER: That call isn''t in one of your groups.' using errcode = '42501'; end if;
  select x.n - 1 into i from jsonb_array_elements(coalesce(r.recap -> 'actionItems', '[]'::jsonb)) with ordinality x(item, n) where x.item ->> 'key' = p_key limit 1;
  if i is null or (r.recap -> 'actionItems' -> i) ? 'taskId' then return false; end if;
  update public.call_recaps set recap = jsonb_set(recap, array['actionItems', i::text],
      case when coalesce(p_dismissed, true) then (recap -> 'actionItems' -> i) || '{"dismissed": true}'::jsonb else (recap -> 'actionItems' -> i) - 'dismissed' end), updated_at = now()
    where call_id = p_call;
  return true;
end $$;

-- ---------- Quiz Together ----------
-- Someone in the call right now (here, not removed, not shut out of the group)
create or replace function public.sbc_in_call(p_call uuid, uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_calls c join public.call_people p on p.call_id = c.id
    where c.id = p_call and c.status = 'live' and p.user_id = uid and p.here and not p.removed and not public.sbc_shut_out(c.group_id, uid)
      and exists (select 1 from public.group_members m where m.group_id = c.group_id and m.user_id = uid))
$$;

-- Show a group whiteboard or concept map to everyone in the call (anyone in the call can; p_kind null stops showing it).
-- The board itself is the group's live board: whatever people draw on it stays on it after the call.
create or replace function public.call_share(p_call uuid, p_kind text, p_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare me uuid := auth.uid(); c public.group_calls; nm text;
begin
  select * into c from public.group_calls where id = p_call for update;
  if not found or not public.sbc_in_call(p_call, me) then raise exception 'SB_CALL_MEMBER: Join the call first.' using errcode = '42501'; end if;
  if p_kind is null then
    update public.group_calls set shared = null where id = p_call returning * into c;
    return public.sbc_row(c);
  end if;
  if p_kind = 'board' then
    select b.name into nm from public.group_boards b where b.id = p_id and b.group_id = c.group_id and not b.deleted;
  elsif p_kind = 'map' then
    select m.name into nm from public.group_maps m where m.id = p_id and m.group_id = c.group_id and not m.deleted;
  else
    raise exception 'SB_CALL_SHARE: Pick a whiteboard or a concept map.' using errcode = 'P0001';
  end if;
  if nm is null then raise exception 'SB_CALL_SHARE: That isn''t one of this group''s boards anymore.' using errcode = 'P0001'; end if;
  update public.group_calls set shared = jsonb_build_object('kind', p_kind, 'id', p_id, 'name', left(nm, 80), 'by', me, 'byName', public.sbg_my_name(), 'at', now())
    where id = p_call returning * into c;
  return public.sbc_row(c);
end $$;

-- Start a quiz: 1 to 20 questions, each a stem with 2 to 6 answers, one of them right. Returns the quiz's id.
create or replace function public.call_quiz_start(p_call uuid, p_item uuid, p_title text, p_questions jsonb) returns uuid
language plpgsql volatile security definer set search_path = public as $$
declare c public.group_calls; qs jsonb := '[]'::jsonb; x jsonb; opts jsonb; o jsonb; k int; nid uuid;
begin
  select * into c from public.group_calls where id = p_call;
  if not found or not public.sbc_in_call(p_call, auth.uid()) then raise exception 'SB_CALL_MEMBER: Join the call first.' using errcode = '42501'; end if;
  if exists (select 1 from public.call_quizzes where call_id = p_call and phase <> 'done') then raise exception 'SB_CALL_QUIZ: A quiz is already going in this call.' using errcode = '23505'; end if;
  if p_item is not null and not exists (select 1 from public.group_items i where i.id = p_item and i.group_id = c.group_id) then
    raise exception 'SB_CALL_QUIZ: That deck isn''t shared with this group.' using errcode = '22023'; end if;
  if jsonb_typeof(p_questions) is distinct from 'array' or jsonb_array_length(p_questions) not between 1 and 20 then
    raise exception 'SB_CALL_QUIZ: A quiz has 1 to 20 questions.' using errcode = '22023'; end if;
  for x in select * from jsonb_array_elements(p_questions) loop
    opts := '[]'::jsonb;
    if jsonb_typeof(x -> 'options') = 'array' then
      for o in select * from jsonb_array_elements(x -> 'options') loop opts := opts || to_jsonb(left(btrim(coalesce(o #>> '{}', '')), 300)); end loop;
    end if;
    k := case when jsonb_typeof(x -> 'correct') = 'number' then (x ->> 'correct')::numeric::int end;
    if btrim(coalesce(x ->> 'stem', '')) = '' or jsonb_array_length(opts) not between 2 and 6 or k is null or k < 0 or k >= jsonb_array_length(opts)
      or exists (select 1 from jsonb_array_elements_text(opts) t where t = '') then
      raise exception 'SB_CALL_QUIZ: One of the questions can''t be used.' using errcode = '22023'; end if;
    qs := qs || jsonb_build_object('id', left(coalesce(x ->> 'id', ''), 60), 'kind', case when x ->> 'kind' = 'question' then 'question' else 'card' end,
      'stem', left(btrim(x ->> 'stem'), 1000), 'options', opts, 'correct', k, 'answer', left(coalesce(x ->> 'answer', opts ->> k), 1000));
  end loop;
  insert into public.call_quizzes (call_id, group_id, item_id, title, started_by, questions)
    values (p_call, c.group_id, p_item, left(btrim(coalesce(p_title, '')), 300), auth.uid(), qs) returning id into nid;
  return nid;
end $$;

-- Answer the question being asked (your first answer counts). When everyone in the call has answered, the answer is shown.
create or replace function public.call_quiz_answer(p_quiz uuid, p_q int, p_choice int) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare z public.call_quizzes; q jsonb; n int;
begin
  select * into z from public.call_quizzes where id = p_quiz for update;
  if not found or not public.sbc_in_call(z.call_id, auth.uid()) then raise exception 'SB_CALL_MEMBER: Join the call first.' using errcode = '42501'; end if;
  if z.phase <> 'ask' or z.at <> p_q then return false; end if;
  q := z.questions -> z.at;
  if p_choice is null or p_choice < 0 or p_choice >= jsonb_array_length(q -> 'options') then raise exception 'SB_CALL_QUIZ: Pick one of the answers.' using errcode = '22023'; end if;
  insert into public.call_quiz_answers (quiz_id, group_id, user_id, q, choice, correct)
    values (z.id, z.group_id, auth.uid(), z.at, p_choice, p_choice = (q ->> 'correct')::int) on conflict do nothing;
  if not found then return false; end if;
  select count(*) into n from public.call_people p where p.call_id = z.call_id and p.here and not p.removed
    and not exists (select 1 from public.call_quiz_answers a where a.quiz_id = z.id and a.q = z.at and a.user_id = p.user_id);
  if n = 0 then update public.call_quizzes set phase = 'reveal', updated_at = now() where id = z.id; end if;
  return true;
end $$;

-- Move the quiz on: 'reveal' shows the answer, 'next' asks the next question (or ends it after the last), 'end' stops it.
-- p_at is the question the person was looking at, so two people pressing Next at once move it on once.
create or replace function public.call_quiz_step(p_quiz uuid, p_at int, p_step text) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare z public.call_quizzes;
begin
  select * into z from public.call_quizzes where id = p_quiz for update;
  if not found or not public.sbc_in_call(z.call_id, auth.uid()) then raise exception 'SB_CALL_MEMBER: Join the call first.' using errcode = '42501'; end if;
  if z.phase = 'done' or z.at <> p_at then return false; end if;
  if p_step = 'reveal' and z.phase = 'ask' then update public.call_quizzes set phase = 'reveal', updated_at = now() where id = z.id;
  elsif p_step = 'next' and z.phase = 'reveal' then
    if z.at + 1 >= jsonb_array_length(z.questions) then update public.call_quizzes set phase = 'done', updated_at = now() where id = z.id;
    else update public.call_quizzes set at = z.at + 1, phase = 'ask', updated_at = now() where id = z.id; end if;
  elsif p_step = 'end' then update public.call_quizzes set phase = 'done', updated_at = now() where id = z.id;
  else return false; end if;
  return true;
end $$;

-- The call's quiz as the app shows it: the one going on, else the last one. While a question is being asked, its answer and who
-- picked what stay hidden (only who has answered); scores count only questions already shown.
create or replace function public.call_quiz_state(p_call uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c public.group_calls; z public.call_quizzes; ph text; q jsonb; shown int;
begin
  select * into c from public.group_calls where id = p_call;
  if not found or not public.sbg_is_member(c.group_id) then raise exception 'SB_CALL_MEMBER: That call isn''t in one of your groups.' using errcode = '42501'; end if;
  select * into z from public.call_quizzes where call_id = p_call order by (phase <> 'done') desc, started_at desc limit 1;
  if not found then return null; end if;
  ph := case when c.status <> 'live' then 'done' else z.phase end;
  q := z.questions -> z.at;
  shown := case when ph = 'ask' then z.at else z.at + 1 end;   -- questions 0 .. shown-1 have their answers out
  return jsonb_build_object('id', z.id, 'itemId', z.item_id, 'title', z.title, 'startedBy', z.started_by, 'at', z.at, 'phase', ph,
    'total', jsonb_array_length(z.questions),
    'q', case when ph = 'ask' then q - 'correct' - 'answer' else q end,
    'answered', coalesce((select jsonb_agg(a.user_id) from public.call_quiz_answers a where a.quiz_id = z.id and a.q = z.at), '[]'::jsonb),
    'picks', case when ph = 'ask' then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('user', a.user_id, 'choice', a.choice, 'correct', a.correct))
       from public.call_quiz_answers a where a.quiz_id = z.id and a.q = z.at), '[]'::jsonb) end,
    'scores', coalesce((select jsonb_agg(jsonb_build_object('user', s.user_id, 'name', s.name, 'right', s.r, 'answered', s.n) order by s.r desc, s.name)
       from (select a.user_id, coalesce(max(p.display_name), '') name, count(*) filter (where a.correct) r, count(*) n
             from public.call_quiz_answers a left join public.call_people p on p.call_id = z.call_id and p.user_id = a.user_id
             where a.quiz_id = z.id and a.q < shown group by a.user_id) s), '[]'::jsonb),
    'mine', coalesce((select jsonb_agg(jsonb_build_object('q', a.q, 'choice', a.choice, 'correct', case when a.q < shown then a.correct end) order by a.q)
       from public.call_quiz_answers a where a.quiz_id = z.id and a.user_id = auth.uid()), '[]'::jsonb),
    'questions', case when ph = 'done' then z.questions end);
end $$;

-- ---------- For the Worker only (service role) ----------
-- Who is this, in this call?
create or replace function public.call_auth(p_call uuid, p_user uuid)
returns table (group_id uuid, live boolean, here boolean, removed boolean, notes_on boolean, included boolean, session text, pro boolean, shut_out boolean)
language sql stable security definer set search_path = public as $$
  select c.group_id, c.status = 'live', coalesce(p.here, false), coalesce(p.removed, false), c.notes_on, coalesce(k.included, false), p.sfu_session,
    public.sbc_group_pro(c.group_id), public.sbc_shut_out(c.group_id, p_user)
  from public.group_calls c
  left join public.call_people p on p.call_id = c.id and p.user_id = p_user
  left join public.call_consents k on k.call_id = c.id and k.user_id = p_user
  where c.id = p_call and exists (select 1 from public.group_members m where m.group_id = c.group_id and m.user_id = p_user)
$$;

create or replace function public.call_attach_session(p_call uuid, p_user uuid, p_session text) returns boolean
language plpgsql volatile security definer set search_path = public as $$
begin
  update public.call_people p set sfu_session = p_session
    where p.call_id = p_call and p.user_id = p_user and p.here and not p.removed
      and exists (select 1 from public.group_calls c where c.id = p_call and c.status = 'live');
  return found;
end $$;

-- Whose session is this? (only someone in this call right now)
create or replace function public.call_session_owner(p_call uuid, p_session text) returns uuid
language sql stable security definer set search_path = public as $$
  select p.user_id from public.call_people p join public.group_calls c on c.id = p.call_id
  where p.call_id = p_call and p.sfu_session = p_session and p.here and not p.removed and c.status = 'live'
    and exists (select 1 from public.group_members m where m.group_id = c.group_id and m.user_id = p.user_id) and not public.sbc_shut_out(c.group_id, p.user_id) limit 1
$$;

-- Everyone else's session in this call right now (so the Worker can tell an app whose mics to listen to)
create or replace function public.call_sessions(p_call uuid, p_except uuid) returns table (user_id uuid, session text)
language sql stable security definer set search_path = public as $$
  select p.user_id, p.sfu_session from public.call_people p join public.group_calls c on c.id = p.call_id
  where p.call_id = p_call and c.status = 'live' and p.here and not p.removed and p.sfu_session is not null and p.user_id is distinct from p_except
    -- only people still in the group (someone removed from it mid-call isn't listened to)
    and exists (select 1 from public.group_members m where m.group_id = c.group_id and m.user_id = p.user_id) and not public.sbc_shut_out(c.group_id, p.user_id)
$$;

create or replace function public.call_add_segment(p_call uuid, p_user uuid, p_start int, p_end int, p_text text) returns bigint
language plpgsql volatile security definer set search_path = public as $$
declare a record; nm text; nid bigint; t text := left(btrim(coalesce(p_text, '')), 4000);
begin
  select * into a from public.call_auth(p_call, p_user);
  if not found or not a.live or not a.here or a.removed or not a.notes_on or not a.included then return null; end if;
  if t = '' then return null; end if;
  select display_name into nm from public.call_people where call_id = p_call and user_id = p_user;
  insert into public.call_segments (call_id, group_id, user_id, speaker_name, start_ms, end_ms, text)
    values (p_call, a.group_id, p_user, coalesce(nm, ''), greatest(0, least(p_start, 86400000)), greatest(0, least(greatest(p_end, p_start), 86400000)), t)
    returning id into nid;
  return nid;
end $$;

-- Everything the recap needs, as one object
create or replace function public.call_recap_input(p_call uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'call', jsonb_build_object('id', c.id, 'startedAt', c.started_at, 'endedAt', c.ended_at, 'status', c.status),
    'group', (select jsonb_build_object('id', g.id, 'name', g.name, 'course', g.course, 'kind', coalesce(to_jsonb(g) ->> 'kind', 'study'), 'projectDue', to_jsonb(g) ->> 'project_due')
              from public.study_groups g where g.id = c.group_id),
    'members', coalesce((select jsonb_agg(jsonb_build_object('id', m.user_id, 'name', m.display_name)) from public.group_members m where m.group_id = c.group_id), '[]'::jsonb),
    'people', coalesce((select jsonb_agg(jsonb_build_object('id', p.user_id, 'name', p.display_name,
                 'included', coalesce((select k.included from public.call_consents k where k.call_id = c.id and k.user_id = p.user_id), false)))
               from public.call_people p where p.call_id = c.id and not p.removed), '[]'::jsonb),
    'segments', coalesce((select jsonb_agg(jsonb_build_object('user', s.user_id, 'name', s.speaker_name, 'start', s.start_ms, 'end', s.end_ms, 'text', s.text) order by s.start_ms, s.id)
               from public.call_segments s where s.call_id = c.id), '[]'::jsonb),
    'tasks', case when to_regclass('public.group_tasks') is null then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'assignee', t.assignee_id, 'due', t.due_at, 'status', t.status))
               from public.group_tasks t where t.group_id = c.group_id and t.status <> 'done' and coalesce((to_jsonb(t) ->> 'deleted')::boolean, false) = false), '[]'::jsonb) end,
    -- the recap so far (the Worker doesn't ask Claude again when nothing new was said)
    'recap', (select r.recap from public.call_recaps r where r.call_id = c.id))
  from public.group_calls c where c.id = p_call
$$;

-- Saving a recap again (during a call the task list is made again as people talk) keeps what people did with the last one, by each
-- item's key: the task it became and its answer, a "Not a Task", and every item the new list leaves out (a task heard once stays,
-- until someone adds it or says Not a Task; the AI doesn't always list it again). But after someone deleted their lines (stale), an
-- old item stays only while its words are still there (the person who said it has lines, and its quote wasn't taken
-- out), or when it's already a task (without their words). In one step,
-- with the row locked, so an Add Tasks at the same moment isn't lost.
create or replace function public.call_recap_save(p_call uuid, p_recap jsonb, p_by uuid) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare c public.group_calls; old jsonb; gone boolean; items jsonb := '[]'::jsonb; it jsonb; o jsonb; keys text[] := '{}';
begin
  select * into c from public.group_calls where id = p_call;
  if not found then return false; end if;
  select r.recap, r.stale into old, gone from public.call_recaps r where r.call_id = p_call for update;
  for it in select x from jsonb_array_elements(coalesce(p_recap -> 'actionItems', '[]'::jsonb)) x loop
    o := null;
    if old is not null and it ? 'key' then
      select x into o from jsonb_array_elements(coalesce(old -> 'actionItems', '[]'::jsonb)) x where x ->> 'key' = it ->> 'key' limit 1;
    end if;
    if o is not null and o ? 'taskId' then
      it := it || jsonb_build_object('taskId', o -> 'taskId', 'answer', o -> 'answer', 'assignee', o -> 'assignee', 'title', o -> 'title', 'due', o -> 'due');
    elsif o is not null and (o ->> 'dismissed')::boolean then
      it := it || '{"dismissed": true}'::jsonb;
    end if;
    items := items || jsonb_build_array(it);
    keys := keys || coalesce(it ->> 'key', '');
  end loop;
  if old is not null then
    items := items || coalesce((select jsonb_agg(case when y.said then y.x else y.x || '{"evidence": ""}'::jsonb end) from (
        select x, not gone or (coalesce(x ->> 'evidence', '') <> '' and exists (select 1 from public.call_segments s where s.call_id = p_call and s.user_id::text = x ->> 'speaker')) said
        from jsonb_array_elements(coalesce(old -> 'actionItems', '[]'::jsonb)) x
        where coalesce(x ->> 'key', '') <> '' and not (coalesce(x ->> 'key', '') = any(keys))) y
      where y.said or y.x ? 'taskId'), '[]'::jsonb);
  end if;
  p_recap := jsonb_set(p_recap, '{actionItems}', items);
  insert into public.call_recaps (call_id, group_id, started_at, ended_at, people, recap, made_by, stale)
    values (p_call, c.group_id, c.started_at, c.ended_at,
      coalesce((select jsonb_agg(jsonb_build_object('id', p.user_id, 'name', p.display_name)) from public.call_people p where p.call_id = p_call and not p.removed), '[]'::jsonb),
      p_recap, p_by, false)
    on conflict (call_id) do update set recap = excluded.recap, people = excluded.people, ended_at = excluded.ended_at, made_by = excluded.made_by, stale = false, updated_at = now();
  return true;
end $$;

-- Ask Our Calls: everything the group's calls left (recaps, and the transcripts still kept), newest first, for a member who hasn't
-- asked too many questions today (Pro groups 40 a day, others 10). Counts the question.
create or replace function public.call_ask_input(p_group uuid, p_user uuid) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare lim int; n int; hd int;
begin
  if not exists (select 1 from public.group_members m where m.group_id = p_group and m.user_id = p_user) then return null; end if;
  if public.sbc_shut_out(p_group, p_user) then return jsonb_build_object('error', 'blocked'); end if;
  select l.asks_per_day, l.history_days into lim, hd from public.sbc_limits(p_group) l;
  insert into public.call_asks (user_id, day, n) values (p_user, current_date, 1)
    on conflict (user_id, day) do update set n = public.call_asks.n + 1 returning call_asks.n into n;
  if n > lim then return jsonb_build_object('error', 'limit', 'limit', lim); end if;
  return jsonb_build_object(
    'group', (select jsonb_build_object('id', g.id, 'name', g.name, 'course', g.course, 'kind', coalesce(to_jsonb(g) ->> 'kind', 'study')) from public.study_groups g where g.id = p_group),
    'calls', coalesce((select jsonb_agg(x order by x ->> 'startedAt' desc) from (
      select jsonb_build_object('id', c.id, 'startedAt', c.started_at, 'endedAt', c.ended_at,
        'recap', (select r.recap - 'model' - 'lines' - 'madeAt' from public.call_recaps r where r.call_id = c.id),
        'lines', coalesce((select jsonb_agg(jsonb_build_object('name', s.speaker_name, 'start', s.start_ms, 'text', s.text) order by s.start_ms, s.id)
                  from public.call_segments s where s.call_id = c.id), '[]'::jsonb)) x
      from public.group_calls c
      where c.group_id = p_group and (hd = 0 or c.started_at > now() - make_interval(days => hd)) and (exists (select 1 from public.call_recaps r where r.call_id = c.id) or exists (select 1 from public.call_segments s where s.call_id = c.id))
      order by c.started_at desc limit 40) y), '[]'::jsonb));
end $$;

-- What the group's calls get (free or Pro), for the app: its limits, how much of the month's notes is used, and how many older
-- recaps a free group keeps for when it goes Pro
create or replace function public.call_group_info(p_group uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare l record; hidden int := 0;
begin
  if not public.sbg_is_member(p_group) then raise exception 'SB_CALL_MEMBER: That isn''t one of your groups.' using errcode = '42501'; end if;
  select * into l from public.sbc_limits(p_group);
  if l.history_days > 0 then
    select count(*)::int into hidden from public.call_recaps r where r.group_id = p_group and r.started_at <= now() - make_interval(days => l.history_days);
  end if;
  return to_jsonb(l) || jsonb_build_object('hidden_recaps', hidden, 'paused', (select level from public.sbc_paused()), 'paused_until', (select until from public.sbc_paused()));
end $$;

-- For the Worker (service role): the calls' data each UTC day over the last p_days days, and setting the pause
create or replace function public.call_usage_days(p_days int default 31) returns table (day date, bytes bigint)
language sql stable security definer set search_path = public as $$
  select u.day, sum(u.bytes)::bigint from public.call_usage u where u.day > (now() at time zone 'UTC')::date - least(greatest(p_days, 1), 400)
  group by u.day order by u.day
$$;
create or replace function public.call_pause_set(p_level text, p_until timestamptz, p_source text, p_gb numeric) returns boolean
language plpgsql volatile security definer set search_path = public as $$
begin
  if p_level not in ('none', 'new', 'all') then return false; end if;
  insert into public.call_pause (id, level, until, source, gb, set_at) values (true, p_level, p_until, left(coalesce(p_source, ''), 40), coalesce(p_gb, 0), now())
    on conflict (id) do update set level = excluded.level, until = excluded.until, source = excluded.source, gb = excluded.gb, set_at = now();
  -- usage rows older than a year aren't needed
  delete from public.call_usage where day < (now() at time zone 'UTC')::date - 400;
  return true;
end $$;

-- Grants
revoke all on function public.sbc_overtime(public.group_calls), public.call_group_info(uuid) from public, anon, authenticated;
grant execute on function public.call_group_info(uuid) to authenticated;
-- used by the recaps' read rule, so a signed-in member's query can call it
revoke all on function public.sbc_recap_visible(uuid, timestamptz) from public, anon;
grant execute on function public.sbc_recap_visible(uuid, timestamptz) to authenticated;
revoke all on function public.sbc_group_pro(uuid), public.sbc_limits(uuid), public.sbc_shut_out(uuid, uuid), public.call_cleanup(), public.sbc_row(public.group_calls),
  public.call_start(uuid), public.call_join(uuid), public.call_ping(uuid, boolean, bigint), public.call_leave(uuid, bigint), public.sbc_can_host(public.group_calls),
  public.call_end(uuid), public.call_remove(uuid, uuid), public.call_set_notes(uuid, boolean), public.call_consent(uuid, boolean),
  public.call_delete_my_lines(uuid), public.call_blocked_here(uuid), public.call_task_answer(uuid, uuid, boolean), public.call_task_link(uuid, text, uuid), public.call_task_dismiss(uuid, text, boolean),
  public.call_auth(uuid, uuid), public.call_attach_session(uuid, uuid, text), public.call_session_owner(uuid, text), public.call_sessions(uuid, uuid),
  public.call_add_segment(uuid, uuid, int, int, text), public.call_recap_input(uuid), public.call_recap_save(uuid, jsonb, uuid),
  public.sbc_in_call(uuid, uuid), public.call_quiz_start(uuid, uuid, text, jsonb), public.call_quiz_answer(uuid, int, int), public.call_quiz_step(uuid, int, text),
  public.call_quiz_state(uuid), public.call_ask_input(uuid, uuid), public.call_share(uuid, text, uuid),
  public.sbc_paused(), public.sbc_pause_msg(timestamptz), public.sbc_count(uuid, uuid, numeric, bigint), public.call_usage_days(int), public.call_pause_set(text, timestamptz, text, numeric)
  from public, anon, authenticated;
grant execute on function public.call_start(uuid), public.call_join(uuid), public.call_ping(uuid, boolean, bigint), public.call_leave(uuid, bigint),
  public.call_end(uuid), public.call_remove(uuid, uuid), public.call_set_notes(uuid, boolean), public.call_consent(uuid, boolean),
  public.call_delete_my_lines(uuid), public.call_blocked_here(uuid), public.call_task_answer(uuid, uuid, boolean), public.call_task_link(uuid, text, uuid), public.call_task_dismiss(uuid, text, boolean),
  public.call_quiz_start(uuid, uuid, text, jsonb), public.call_quiz_answer(uuid, int, int), public.call_quiz_step(uuid, int, text), public.call_quiz_state(uuid), public.call_share(uuid, text, uuid)
  to authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'grant execute on function public.call_auth(uuid, uuid), public.call_attach_session(uuid, uuid, text), public.call_session_owner(uuid, text), public.call_sessions(uuid, uuid),
      public.call_add_segment(uuid, uuid, int, int, text), public.call_recap_input(uuid), public.call_recap_save(uuid, jsonb, uuid), public.call_cleanup(), public.call_ask_input(uuid, uuid),
      public.call_usage_days(int), public.call_pause_set(text, timestamptz, text, numeric) to service_role';
  end if;
end $$;

-- Live updates: the call row, who's in it, and the recap when it's made
do $$
declare t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    raise notice 'No supabase_realtime publication found, so calls won''t update live. (On Supabase it is always there.)';
    return;
  end if;
  foreach t in array array['group_calls', 'call_people', 'call_recaps'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- The call's private channel (sbcall:<group id>): who's talking, captions, a published mic
create or replace function public.sbc_topic_ok(p_topic text) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  if p_topic is null or p_topic !~ '^sbcall:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then return false; end if;
  return public.sbg_is_member(substr(p_topic, 8)::uuid) and not public.sbc_shut_out(substr(p_topic, 8)::uuid, auth.uid());
end $$;
revoke all on function public.sbc_topic_ok(text) from public, anon;
grant execute on function public.sbc_topic_ok(text) to authenticated;

do $$
begin
  if to_regclass('realtime.messages') is null then
    raise notice 'realtime.messages not found, so the call channel rules were skipped.';
    return;
  end if;
  begin
    execute 'drop policy if exists "studyboard call listen" on realtime.messages';
    execute 'create policy "studyboard call listen" on realtime.messages for select to authenticated using (realtime.messages.extension in (''broadcast'', ''presence'') and public.sbc_topic_ok((select realtime.topic())))';
    execute 'drop policy if exists "studyboard call send" on realtime.messages';
    execute 'create policy "studyboard call send" on realtime.messages for insert to authenticated with check (realtime.messages.extension in (''broadcast'', ''presence'') and public.sbc_topic_ok((select realtime.topic())))';
  exception when insufficient_privilege then
    raise notice 'Skipped the call channel rules (no permission on realtime.messages).';
  end;
end $$;

-- Tidy up every 5 minutes, if pg_cron is available
do $$
begin
  begin
    create extension if not exists pg_cron;
  exception when others then
    raise notice 'pg_cron isn''t available: calls are tidied when someone starts one instead.';
    return;
  end;
  begin
    perform cron.unschedule('studyboard-call-cleanup');
  exception when others then null;
  end;
  begin
    perform cron.schedule('studyboard-call-cleanup', '*/5 * * * *', 'select public.call_cleanup()');
  exception when others then
    raise notice 'Couldn''t schedule the call cleanup: %', sqlerrm;
  end;
end $$;
