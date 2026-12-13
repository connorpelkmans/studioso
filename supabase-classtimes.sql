-- Studyboard: Class Times (how long an assignment took classmates in the same course, anonymous)
-- Run after supabase-classmates.sql (it uses that file's course key, age bands and key log). Run again any time: it's safe to repeat.
--
-- What it does
--   A student who turns it on shares the time they measured on an assignment from a school site course (a timer they ran,
--   or the minutes they logged). In return their own estimates use how long it took the class: the middle half of the
--   times, once five or more other students timed it. Nobody can see whose times they are, or anyone's single time.
--
-- How it keeps that private
--   * No assignment title, course name or school address is stored. The course and the assignment come in as the school
--     site's own ids and are turned into one keyed hash (HMAC, the secret in classmates_secret), which can't be turned back.
--   * Only aggregates leave the database, only from 5 or more other students, rounded to 5 minutes, and never your own time.
--   * Give to get: you only see the class's times while you share yours.
--   * Teens (13 to 17) and adults are kept apart, as in Classmates. Under 13 (or no birthday saved): it can't be turned on.
--   * Turning it off deletes every time you shared, at once. Times older than 400 days are removed every night.
--   * Anti-probing: at most 80 different courses in 30 days (the same key log as Classmates), 30 sends and 60 look-ups an hour.
--   * Anti-skew: one time per student per assignment (a new one replaces it), 3 minutes to 40 hours.
--
-- Off by default: the app shows it only while app_flags.class_times is true (the last lines of this file add it as false).
--   Turn on:   update public.app_flags set value = 'true', updated_at = now() where key = 'class_times';

-- Who shares (off until the student turns it on)
create table if not exists public.classtimes_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  share boolean not null default false,
  send_start timestamptz not null default now(),
  send_n int not null default 0,
  look_start timestamptz not null default now(),
  look_n int not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.classtimes_settings enable row level security;
revoke all on public.classtimes_settings from public, anon, authenticated;

-- The times: one row per student per assignment. item_key is the keyed hash of (site, school address, course id, item id).
create table if not exists public.class_times (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_key text not null,
  band text not null check (band in ('teen', 'adult')),
  minutes int not null check (minutes between 3 and 2400),
  at timestamptz not null default now(),
  primary key (user_id, item_key)
);
create index if not exists class_times_item on public.class_times (item_key, band);
alter table public.class_times enable row level security;
revoke all on public.class_times from public, anon, authenticated;

-- The keyed hash of one assignment, from the course's key (Classmates' sbcm_key) and the school site's id for the item
create or replace function public.sbct_item_key(p_course_key text, p_item text) returns text
language sql stable security definer set search_path = public as $$
  select encode(extensions.hmac(convert_to('item|' || p_course_key || '|' || p_item, 'UTF8'),
                                convert_to((select secret from public.classmates_secret where id = 1), 'UTF8'), 'sha256'), 'hex');
$$;

-- Checks one {platform, origin, ou, item} and returns the course key, or null when it's malformed or over the new-course limit
-- (the same rule as Classmates: 80 different courses in 30 days)
create or replace function public.sbct_course_key(p_uid uuid, c jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare pf text := c ->> 'platform'; org text := btrim(coalesce(c ->> 'origin', '')); ou text := btrim(coalesce(c ->> 'ou', ''));
        it text := btrim(coalesce(c ->> 'item', '')); k text; n int;
begin
  if pf not in ('bs', 'cv', 'bb', 'md', 'sg', 'gc') or org !~ '^https://[A-Za-z0-9.-]+(:[0-9]+)?$' or char_length(org) > 200
     or char_length(ou) not between 1 and 120 or char_length(it) not between 1 and 160 then return null; end if;
  k := public.sbcm_key(pf, org, ou);
  if exists (select 1 from public.classmates_key_log where user_id = p_uid and course_key = k) then
    update public.classmates_key_log set seen_at = now() where user_id = p_uid and course_key = k and seen_at < now() - interval '1 day';
    return k;
  end if;
  select count(*) into n from public.classmates_key_log where user_id = p_uid;
  if n >= 80 then return null; end if;
  insert into public.classmates_key_log (user_id, course_key) values (p_uid, k) on conflict do nothing;
  return k;
end $$;

-- Your setting: {share, band}
create or replace function public.classtimes_me() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  return jsonb_build_object('share', coalesce((select share from public.classtimes_settings where user_id = me), false), 'band', public.sbcm_band(me));
end $$;

-- Turn sharing on or off. Off deletes every time you shared.
create or replace function public.classtimes_set_share(p_on boolean) returns boolean
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  if coalesce(p_on, false) and public.sbcm_band(me) is null then raise exception 'SB_AGE_NEEDED: Add your birthday first.'; end if;
  insert into public.classtimes_settings (user_id, share, updated_at) values (me, coalesce(p_on, false), now())
    on conflict (user_id) do update set share = excluded.share, updated_at = now();
  if not coalesce(p_on, false) then delete from public.class_times where user_id = me; end if;
  return coalesce(p_on, false);
end $$;

-- Share measured times: [{platform, origin, ou, item, minutes}], at most 50. Returns how many were kept.
-- Does nothing (returns 0) while sharing is off.
create or replace function public.classtimes_submit(p_items jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); s record; v_band text; c jsonb; k text; m int; n int := 0;
begin
  if me is null then raise exception 'Sign in first'; end if;
  select * into s from public.classtimes_settings where user_id = me for update;
  if s is null or not s.share then return 0; end if;
  v_band := public.sbcm_band(me);
  if v_band is null then raise exception 'SB_AGE_NEEDED: Add your birthday first.'; end if;
  if public.sbcm_suspended(me) then return 0; end if;
  if jsonb_typeof(p_items) is distinct from 'array' then raise exception 'SB_BAD: A list is needed.'; end if;
  if jsonb_array_length(p_items) > 50 then raise exception 'SB_BAD: Up to 50 at a time.'; end if;
  if s.send_start < now() - interval '1 hour' then update public.classtimes_settings set send_start = now(), send_n = 1 where user_id = me;
  elsif s.send_n >= 30 then raise exception 'SB_SLOW: Sent a lot just now. It tries again later.';
  else update public.classtimes_settings set send_n = send_n + 1 where user_id = me; end if;
  for c in select * from jsonb_array_elements(p_items) loop
    if jsonb_typeof(c) is distinct from 'object' or jsonb_typeof(c -> 'minutes') is distinct from 'number' then continue; end if;
    m := round((c ->> 'minutes')::numeric);
    if m is null or m < 3 or m > 2400 then continue; end if;
    k := public.sbct_course_key(me, c);
    if k is null then continue; end if;
    insert into public.class_times (user_id, item_key, band, minutes, at) values (me, public.sbct_item_key(k, btrim(c ->> 'item')), v_band, m, now())
      on conflict (user_id, item_key) do update set minutes = excluded.minutes, band = excluded.band, at = now();
    n := n + 1;
  end loop;
  return n;
end $$;

-- How long the class took: [{ref, platform, origin, ou, item}] in, at most 200; out, for items 5 or more other students
-- timed: ref, n, and the 25th, 50th and 75th percentile in minutes (rounded to 5). Nothing while sharing is off.
create or replace function public.classtimes_lookup(p_items jsonb)
returns table (ref text, n int, p25 int, p50 int, p75 int)
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); s record; v_band text; c jsonb; k text; rf text; keys text[] := '{}'; refs text[] := '{}';
begin
  if me is null then raise exception 'Sign in first'; end if;
  select * into s from public.classtimes_settings where user_id = me for update;
  if s is null or not s.share then return; end if;
  v_band := public.sbcm_band(me);
  if v_band is null then return; end if;
  if jsonb_typeof(p_items) is distinct from 'array' then raise exception 'SB_BAD: A list is needed.'; end if;
  if jsonb_array_length(p_items) > 200 then raise exception 'SB_BAD: Up to 200 at a time.'; end if;
  if s.look_start < now() - interval '1 hour' then update public.classtimes_settings set look_start = now(), look_n = 1 where user_id = me;
  elsif s.look_n >= 60 then raise exception 'SB_SLOW: Looked up a lot just now. It tries again later.';
  else update public.classtimes_settings set look_n = look_n + 1 where user_id = me; end if;
  for c in select * from jsonb_array_elements(p_items) loop
    if jsonb_typeof(c) is distinct from 'object' then continue; end if;
    rf := left(btrim(coalesce(c ->> 'ref', '')), 80);
    if rf = '' or rf = any(refs) then continue; end if;
    k := public.sbct_course_key(me, c);
    if k is null then continue; end if;
    refs := refs || rf; keys := keys || public.sbct_item_key(k, btrim(c ->> 'item'));
  end loop;
  return query
    select q.rf, q.cnt, (round(q.a / 5.0) * 5)::int, (round(q.b / 5.0) * 5)::int, (round(q.d / 5.0) * 5)::int
    from (
      select r.rf, count(*)::int as cnt,
        percentile_cont(0.25) within group (order by t.minutes) as a,
        percentile_cont(0.5) within group (order by t.minutes) as b,
        percentile_cont(0.75) within group (order by t.minutes) as d
      from unnest(refs, keys) as r(rf, ik)
      join public.class_times t on t.item_key = r.ik and t.band = v_band and t.user_id <> me
      join public.classtimes_settings st on st.user_id = t.user_id and st.share
      group by r.rf
    ) q
    where q.cnt >= 5;
end $$;

-- Nightly: times older than 400 days (a course runs again with new ids, so old times say nothing about the new one)
create or replace function public.classtimes_purge() returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from public.class_times where at < now() - interval '400 days';
end $$;

revoke all on function public.sbct_item_key(text, text), public.sbct_course_key(uuid, jsonb), public.classtimes_purge() from public, anon, authenticated;
revoke all on function public.classtimes_me(), public.classtimes_set_share(boolean), public.classtimes_submit(jsonb), public.classtimes_lookup(jsonb) from public, anon;
grant execute on function public.classtimes_me(), public.classtimes_set_share(boolean), public.classtimes_submit(jsonb), public.classtimes_lookup(jsonb) to authenticated;

-- The switch the app reads (off). Needs supabase-app-flags.sql.
do $$
begin
  if to_regclass('public.app_flags') is not null then
    insert into public.app_flags (key, value, note) values
      ('class_times', 'false', 'Class Times: anonymous assignment times shared by classmates (supabase-classtimes.sql). Set to true to show it in the app.')
    on conflict (key) do nothing;
  end if;
end $$;

do $$
begin
  begin
    create extension if not exists pg_cron;
  exception when others then
    raise notice 'pg_cron is not available, so old Class Times rows are not removed on their own. Run: select public.classtimes_purge();';
    return;
  end;
  perform cron.unschedule(jobid) from cron.job where jobname = 'studyboard-classtimes-purge';
  perform cron.schedule('studyboard-classtimes-purge', '53 4 * * *', 'select public.classtimes_purge();');
end $$;

notify pgrst, 'reload schema';
