-- Studyboard launch tools (run after supabase-setup.sql, supabase-plans.sql, supabase-groups.sql, supabase-sharing.sql
-- and supabase-app-flags.sql; safe to run again). See LAUNCH-STATS.md.
--
--  1. The daily check-in: once a day each copy of the app asks whether its version is still OK (the "please update" switch).
--     The server adds one to a daily total for that kind of device and whether it's signed in. Nothing about the device or
--     the person is kept: no account id, no device id, no IP address. That total is how many devices used Studyboard, with
--     or without an account.
--  2. Launch stats: a nightly job saves the day's counts (sign-ups, accounts active, decks studied, quizzes taken, invites
--     accepted, and how many of each day's new accounts came back). Only the totals are kept. The note that an account was
--     active today is deleted by that same job.
--  3. Invite rewards: each friend who joins from your link and comes back on another day = two weeks of Pro's features for both of you
--     (promo Pro, like a "month" code: no Studyboard AI, the free plan's storage), up to 6 rewards a year for the inviter.
--  4. Usage totals (section 4, below): which app versions check in each day, and, from devices that leave Share Anonymous Usage
--     Totals on, which parts of Studyboard were used, focus minutes, flashcard reviews and the browser's language, as daily totals.
--     Plus, from what's already stored: how many new accounts set up a course, a task or a deck on their first day, how many
--     accounts pay or are on a trial, and the upgrade offers' counts and crash reports (when those features are set up).

-- ---------------------------------------------------------------------------------------------------------------------------
-- 1. The daily check-in and the version switch
-- ---------------------------------------------------------------------------------------------------------------------------
create table if not exists public.studyboard_daily_checkins (
  day date not null,
  platform text not null check (platform in ('web', 'app', 'desktop', 'ios', 'android', 'other')),
  account boolean not null,
  n bigint not null default 0,
  primary key (day, platform, account)
);
alter table public.studyboard_daily_checkins enable row level security;
revoke all on public.studyboard_daily_checkins from public, anon, authenticated;

-- Accounts left out of every figure on the stats page (the owner's own and test accounts). Only the database can read it: no
-- policies. The accounts keep working as usual, and someone on it can still be on stats_viewers. To add one, in the SQL editor:
--   insert into public.studyboard_stats_hide (user_id) select id from auth.users where lower(email) = 'you@example.com' on conflict do nothing;
-- It counts from then on: totals already saved for earlier days stay as they were (LAUNCH-STATS.md).
create table if not exists public.studyboard_stats_hide (
  user_id uuid primary key references auth.users(id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.studyboard_stats_hide enable row level security;
revoke all on public.studyboard_stats_hide from public, anon, authenticated;
create or replace function public.studyboard_stats_hidden() returns uuid[]
language sql stable security definer set search_path = '' as $$ select coalesce(array_agg(h.user_id), '{}'::uuid[]) from public.studyboard_stats_hide h $$;
revoke all on function public.studyboard_stats_hidden() from public, anon, authenticated;

-- An account was active on this day. Deleted by the nightly job once the day is counted (studyboard_stats_snapshot).
create table if not exists public.studyboard_active_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);
alter table public.studyboard_active_days enable row level security;
revoke all on public.studyboard_active_days from public, anon, authenticated;

-- The version rule the app follows, in app_flags (public, changed only from the SQL editor):
--   {"min": "1.15.0"}            versions older than 1.15.0 stop syncing and ask to update (changes stay on the device)
--   {"bad": ["1.15.7"]}          these exact versions stop syncing and ask to update
--   {"nudge": "1.15.8"}          versions older than this see a gentle, dismissible "An update is ready"
--   {"message": "..."}           optional: one sentence shown with the update request (why)
-- Turn it all off: update public.app_flags set value = '{}' where key = 'version_policy';
insert into public.app_flags (key, value, note) values
  ('version_policy', '{}'::jsonb, 'The update switch. {"min": "1.15.0", "bad": ["1.15.7"], "nudge": "1.15.8", "message": "..."}: see supabase-launch.sql.')
on conflict (key) do nothing;

create table if not exists public.studyboard_ref_codes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code text not null unique check (code ~ '^[A-Z2-9]{8}$'),
  created_at timestamptz not null default now()
);
create table if not exists public.studyboard_referrals (
  referred uuid primary key references auth.users(id) on delete cascade,
  referrer uuid not null references auth.users(id) on delete cascade,
  via text not null default 'link' check (via in ('link', 'group', 'deck', 'map', 'rehearse')),
  first_day date not null default current_date,
  created_at timestamptz not null default now(),
  qualified_at timestamptz,
  rewarded boolean not null default false
);
create index if not exists studyboard_referrals_referrer_idx on public.studyboard_referrals (referrer);
-- Against farming (making accounts to invite yourself): a scrambled code for the device each invite was opened on, and
-- the reason a join didn't count. The referrer's own devices are kept with their code.
alter table public.studyboard_referrals add column if not exists device text;
alter table public.studyboard_referrals add column if not exists hold text;
alter table public.studyboard_ref_codes add column if not exists devices text[] not null default '{}';
-- The same person behind two addresses: lower case, no +tag, and Gmail ignores dots (and googlemail.com is gmail.com)
create or replace function public.studyboard_email_key(p text) returns text language sql immutable set search_path = '' as $$
  select case when position('@' in coalesce(p, '')) = 0 then lower(coalesce(p, '')) else
    (case when split_part(lower(p), '@', 2) in ('gmail.com', 'googlemail.com') then replace(split_part(split_part(lower(p), '@', 1), '+', 1), '.', '')
          else split_part(split_part(lower(p), '@', 1), '+', 1) end)
    || '@' || (case when split_part(lower(p), '@', 2) = 'googlemail.com' then 'gmail.com' else split_part(lower(p), '@', 2) end) end
$$;
-- A device code is hashed before it's kept, so the table never holds the app's own device id
create or replace function public.studyboard_dev_hash(p text) returns text language sql immutable set search_path = '' as $$
  select case when coalesce(p, '') ~ '^[A-Za-z0-9-]{8,80}$' then encode(sha256(convert_to('sbref:' || p, 'UTF8')), 'hex') end
$$;
create table if not exists public.studyboard_ref_rewards (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  until timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists studyboard_ref_rewards_user_idx on public.studyboard_ref_rewards (user_id, created_at);
do $$ declare t text; begin
  foreach t in array array['studyboard_ref_codes', 'studyboard_referrals', 'studyboard_ref_rewards'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- (days: how long the reward was; kind: 'inviter' for the person who shared the link, 'friend' for the one who joined from it)
alter table public.studyboard_ref_rewards add column if not exists days int;
alter table public.studyboard_ref_rewards add column if not exists kind text not null default 'inviter';

-- The invite rule: how many friends make a reward (need), the most rewards for an inviter in any 365 days (cap), and how
-- many days of promo Pro the inviter (days) and each friend (friendDays; 0 = the inviter only) get.
-- The rule before December 2026 was '{"need": 3, "cap": 6, "days": 30, "friendDays": 0}': 3 friends for a month, inviter only.
create or replace function public.studyboard_ref_rule() returns jsonb language sql immutable set search_path = '' as $$
  select '{"need": 1, "cap": 6, "days": 14, "friendDays": 14}'::jsonb
$$;

-- Each friend who counts (a join that qualified, with a device of its own that no earlier qualified join used, for anyone)
-- adds the rule's days of promo Pro to the person who invited them AND to the friend. Promo Pro is Pro's themes and features
-- only: no Studyboard AI Pro and the free plan's storage, so a reward costs next to nothing. The inviter's rewards stop at
-- the rule's cap in any 365 days (then the friend gets none either, so the cap also limits what made-up accounts can get).
create or replace function public.studyboard_ref_add(p_user uuid, p_days int) returns timestamptz
language plpgsql volatile security definer set search_path = '' as $$
declare base timestamptz; until timestamptz;
begin
  -- added after any promo time and any free weeks still running, so no reward is used up while Pro is free anyway
  select greatest(coalesce(e.promo_until, now()), coalesce(e.trial_until, now()), now()) into base from public.studyboard_entitlements e where e.user_id = p_user;
  until := coalesce(base, now()) + make_interval(days => p_days);
  insert into public.studyboard_entitlements as e (user_id, plan, will_renew, promo_until, updated_at) values (p_user, 'free', false, until, now())
    on conflict (user_id) do update set promo_until = until, updated_at = now();
  return until;
end $$;
revoke all on function public.studyboard_ref_add(uuid, int) from public, anon, authenticated;

create or replace function public.studyboard_ref_settle(p_referrer uuid) returns int
language plpgsql volatile security definer set search_path = '' as $$
declare rule jsonb := public.studyboard_ref_rule(); need int := (rule ->> 'need')::int; cap int := (rule ->> 'cap')::int;
        days int := coalesce((rule ->> 'days')::int, 30); fdays int := coalesce((rule ->> 'friendDays')::int, 0);
        got int := 0; ids uuid[]; fid uuid;
begin
  loop
    if (select count(*) from public.studyboard_ref_rewards r where r.user_id = p_referrer and r.kind = 'inviter' and r.created_at > now() - interval '365 days') >= cap then exit; end if;
    select array_agg(referred) into ids from (select f.referred from public.studyboard_referrals f
      where f.referrer = p_referrer and f.qualified_at is not null and f.hold is null and not f.rewarded and f.device is not null
        and not exists (select 1 from public.studyboard_referrals g where g.device = f.device and g.referred <> f.referred and g.qualified_at is not null
                          and (g.qualified_at < f.qualified_at or (g.qualified_at = f.qualified_at and g.referred < f.referred)))
      order by f.qualified_at limit need) x;
    if coalesce(array_length(ids, 1), 0) < need then exit; end if;
    insert into public.studyboard_ref_rewards (user_id, until, days, kind) values (p_referrer, public.studyboard_ref_add(p_referrer, days), days, 'inviter');
    update public.studyboard_referrals set rewarded = true where referred = any(ids);
    if fdays > 0 then
      foreach fid in array ids loop
        insert into public.studyboard_ref_rewards (user_id, until, days, kind) values (fid, public.studyboard_ref_add(fid, fdays), fdays, 'friend');
      end loop;
    end if;
    got := got + 1;
  end loop;
  return got;
end $$;
revoke all on function public.studyboard_ref_settle(uuid) from public, anon, authenticated;

create or replace function public.studyboard_checkin(p_version text, p_platform text, p_count boolean default true) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid(); pf text := lower(coalesce(p_platform, ''));
        pol jsonb; out jsonb; f public.studyboard_referrals;
begin
  if pf not in ('web', 'app', 'desktop', 'ios', 'android') then pf := 'other'; end if;
  -- (an account left out of the stats still gets its answer below, but isn't counted)
  if p_count and (me is null or me <> all (public.studyboard_stats_hidden())) then
    insert into public.studyboard_daily_checkins as c (day, platform, account, n) values (current_date, pf, me is not null, 1)
      on conflict (day, platform, account) do update set n = c.n + 1;
    -- the version that checked in (section 4), for how fast an update reaches everyone
    if to_regclass('public.studyboard_usage_daily') is not null then
      perform public.studyboard_usage_add(current_date, 'version', case when p_version ~ '^\d{1,3}(\.\d{1,4}){1,3}$' then p_version else 'other' end, 1);
    end if;
  end if;
  select value into pol from public.app_flags where key = 'version_policy';
  out := jsonb_build_object('policy', coalesce(pol, '{}'::jsonb));
  if me is not null then
    insert into public.studyboard_active_days (user_id, day) values (me, current_date) on conflict do nothing;
    -- a friend who joined from someone's link, back on a later day: they count toward that person's reward
    select * into f from public.studyboard_referrals where referred = me;
    -- counts once they're back on a later day (within 30 days), with a confirmed email, having really used Studyboard
    -- (3 or more tasks, courses, decks, notes or events of their own), and not held as an alias or the same device
    if found and f.qualified_at is null and f.hold is null and current_date > f.first_day and current_date <= f.first_day + 30
       and exists (select 1 from auth.users u where u.id = me and u.email_confirmed_at is not null)
       and (select count(*) from (select 1 from public.items i where i.user_id = me and i.kind in ('task', 'course', 'deck', 'note', 'event') limit 3) x) >= 3 then
      update public.studyboard_referrals set qualified_at = now() where referred = me;
      perform public.studyboard_ref_settle(f.referrer);
    end if;
    -- (rewards: for friends who joined from this account's link; friend_rewards: for joining from someone's link)
    out := out || jsonb_build_object('rewards', (select count(*) from public.studyboard_ref_rewards r where r.user_id = me and r.kind = 'inviter'),
      'friend_rewards', (select count(*) from public.studyboard_ref_rewards r where r.user_id = me and r.kind = 'friend'),
      'reward_days', public.studyboard_ref_rule() -> 'days', 'friend_days', public.studyboard_ref_rule() -> 'friendDays');
  end if;
  return out;
end $$;
revoke all on function public.studyboard_checkin(text, text, boolean) from public;
grant execute on function public.studyboard_checkin(text, text, boolean) to anon, authenticated;

-- ---------------------------------------------------------------------------------------------------------------------------
-- 3. Invite rewards: your code and progress, and claiming a friend's link
-- ---------------------------------------------------------------------------------------------------------------------------
drop function if exists public.studyboard_my_invites();
create or replace function public.studyboard_my_invites(p_device text default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid(); c text; abc constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; i int;
        rule jsonb := public.studyboard_ref_rule(); pu timestamptz;
begin
  if me is null then raise exception 'sign in first' using errcode = '42501'; end if;
  select code into c from public.studyboard_ref_codes where user_id = me;
  while c is null loop
    c := ''; for i in 1..8 loop c := c || substr(abc, 1 + floor(random() * length(abc))::int, 1); end loop;
    begin insert into public.studyboard_ref_codes (user_id, code) values (me, c);
    exception when unique_violation then c := null; end;
  end loop;
  -- the devices you invite from: an account made on one of them doesn't count as a friend
  if public.studyboard_dev_hash(p_device) is not null then
    update public.studyboard_ref_codes set devices = (select array_agg(distinct x) from unnest(devices || public.studyboard_dev_hash(p_device)) x)
      where user_id = me and not (public.studyboard_dev_hash(p_device) = any(devices)) and cardinality(devices) < 20;
  end if;
  select e.promo_until into pu from public.studyboard_entitlements e where e.user_id = me;
  return jsonb_build_object('code', c, 'need', rule -> 'need', 'cap', rule -> 'cap', 'days', rule -> 'days', 'friendDays', rule -> 'friendDays',
    'joined', (select count(*) from public.studyboard_referrals f where f.referrer = me),
    'qualified', (select count(*) from public.studyboard_referrals f where f.referrer = me and f.qualified_at is not null),
    'toward', (select count(*) from public.studyboard_referrals f where f.referrer = me and f.qualified_at is not null and f.hold is null and not f.rewarded),
    'waiting', (select count(*) from public.studyboard_referrals f where f.referrer = me and f.qualified_at is null and f.hold is null and current_date <= f.first_day + 30),
    'rewards', (select count(*) from public.studyboard_ref_rewards r where r.user_id = me and r.kind = 'inviter'),
    'earned_days', (select coalesce(sum(coalesce(r.days, 30)), 0) from public.studyboard_ref_rewards r where r.user_id = me and r.kind = 'inviter'),
    'year', (select count(*) from public.studyboard_ref_rewards r where r.user_id = me and r.kind = 'inviter' and r.created_at > now() - interval '365 days'),
    'promo_until', case when pu > now() then pu end);
end $$;
revoke all on function public.studyboard_my_invites(text) from public, anon;
grant execute on function public.studyboard_my_invites(text) to authenticated;

-- A new account (made in the last 14 days) records who invited it. Only once, never yourself, never a throwaway email.
drop function if exists public.studyboard_claim_invite(text, text);
create or replace function public.studyboard_claim_invite(p_code text, p_via text default 'link', p_device text default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid(); who uuid; made timestamptz; em text; key text; via text := lower(coalesce(p_via, 'link'));
        dev text := public.studyboard_dev_hash(p_device); hold text;
begin
  if me is null then return jsonb_build_object('error', 'signin'); end if;
  if via not in ('link', 'group', 'deck', 'map', 'rehearse') then via := 'link'; end if;
  select user_id into who from public.studyboard_ref_codes where code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  if who is null then return jsonb_build_object('error', 'invalid'); end if;
  if who = me then return jsonb_build_object('error', 'own'); end if;
  if exists (select 1 from public.studyboard_referrals where referred = me) then return jsonb_build_object('error', 'already'); end if;
  select u.created_at, lower(u.email) into made, em from auth.users u where u.id = me;
  if made < now() - interval '14 days' then return jsonb_build_object('error', 'not_new'); end if;
  if exists (select 1 from public.studyboard_trial_blocked_domains d where d.domain = split_part(em, '@', 2)) then return jsonb_build_object('error', 'blocked'); end if;
  key := public.studyboard_email_key(em);
  -- the inviter's own address in disguise (maya+2@, m.aya@gmail.com), or an address with a +tag, or a second account
  -- for an address that already has one: recorded, never counted
  if key = (select public.studyboard_email_key(u.email) from auth.users u where u.id = who) then hold := 'alias';
  elsif split_part(split_part(em, '@', 1), '+', 2) <> '' then hold := 'alias';
  elsif exists (select 1 from auth.users u where u.id <> me and public.studyboard_email_key(u.email) = key) then hold := 'alias';
  -- made on a device the inviter uses, or on the same device as another friend they invited
  elsif dev is not null and (exists (select 1 from public.studyboard_ref_codes c where c.user_id = who and dev = any(c.devices))
       or exists (select 1 from public.studyboard_devices d where d.user_id = who and public.studyboard_dev_hash(d.device_id) = dev)
       or exists (select 1 from public.studyboard_referrals f where f.referrer = who and f.device = dev)) then hold := 'same_device';
  end if;
  insert into public.studyboard_referrals (referred, referrer, via, device, hold) values (me, who, via, dev, hold) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.studyboard_claim_invite(text, text, text) from public, anon;
grant execute on function public.studyboard_claim_invite(text, text, text) to authenticated;

-- For you, in the SQL editor: inviters worth a look (several joins held, or many joins in a short time)
create or replace function public.studyboard_ref_review(p_days int default 30) returns table (inviter text, joined bigint, counted bigint, held bigint, months bigint, last_join timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.plans_deny_clients();
  return query select u.email::text, count(*), count(*) filter (where f.qualified_at is not null), count(*) filter (where f.hold is not null),
      (select count(*) from public.studyboard_ref_rewards r where r.user_id = f.referrer), max(f.created_at)
    from public.studyboard_referrals f join auth.users u on u.id = f.referrer
    where f.created_at > now() - make_interval(days => greatest(p_days, 1))
    group by f.referrer, u.email order by count(*) filter (where f.hold is not null) desc, count(*) desc limit 50;
end $$;
revoke all on function public.studyboard_ref_review(int) from public, anon, authenticated;
-- Takes back invite rewards from someone who gamed it: their unrewarded joins stop counting, and the days they got for
-- inviting come off their promo end date (a promo code they redeemed, and a reward for joining from a friend's link, are untouched)
create or replace function public.studyboard_ref_revoke(p_email text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare uid uuid; n int; d int;
begin
  perform public.plans_deny_clients();
  select id into uid from auth.users where lower(email) = lower(btrim(p_email));
  if uid is null then return 'No account uses ' || coalesce(p_email, '(nothing)'); end if;
  select count(*), coalesce(sum(coalesce(days, 30)), 0) into n, d from public.studyboard_ref_rewards where user_id = uid and kind = 'inviter';
  update public.studyboard_entitlements set promo_until = case when promo_until - make_interval(days => d) > now() then promo_until - make_interval(days => d) end, updated_at = now()
    where user_id = uid and promo_until is not null;
  update public.studyboard_referrals set hold = 'revoked' where referrer = uid and not rewarded;
  delete from public.studyboard_ref_rewards where user_id = uid and kind = 'inviter';
  return 'Took back ' || n || ' invite reward(s), ' || d || ' day(s), from ' || p_email;
end $$;
revoke all on function public.studyboard_ref_revoke(text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------------------------------------
-- 2. Launch stats (totals only)
-- ---------------------------------------------------------------------------------------------------------------------------
create table if not exists public.studyboard_stats_daily (
  day date primary key,
  signups int not null default 0,
  active_accounts int not null default 0,
  devices_no_account bigint not null default 0,
  devices_account bigint not null default 0,
  people_studied int not null default 0,
  decks_studied int not null default 0,
  quizzes int not null default 0,
  group_joins int not null default 0,
  deck_adds int not null default 0,
  invite_joins int not null default 0,
  computed_at timestamptz not null default now()
);
-- Section 4: new accounts that set things up on their first day (as of the nightly count), and the plan mix that night
alter table public.studyboard_stats_daily add column if not exists new_with_course int;
alter table public.studyboard_stats_daily add column if not exists new_with_task int;
alter table public.studyboard_stats_daily add column if not exists new_with_deck int;
alter table public.studyboard_stats_daily add column if not exists paying int;
alter table public.studyboard_stats_daily add column if not exists trials int;
-- Accounts that saved something in the 7 and 30 days up to that day (for how many come back each week and month)
alter table public.studyboard_stats_daily add column if not exists active_7d int;
alter table public.studyboard_stats_daily add column if not exists active_30d int;
-- How many of the accounts made on "cohort" were active on "day" (for coming back after 1 day, 7 days, 30 days)
create table if not exists public.studyboard_stats_cohorts (
  day date not null,
  cohort date not null,
  active int not null,
  primary key (day, cohort)
);
do $$ declare t text; begin
  foreach t in array array['studyboard_stats_daily', 'studyboard_stats_cohorts'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- Set up = within 24 hours of making the account, at least one course and at least three real deadlines (tasks with a due date
-- that aren't Study sessions). The activation measure in POSITIONING.md; counted in totals only (studyboard_stats_setup).
create or replace function public.studyboard_set_up(p_uid uuid, p_since timestamptz) returns boolean
language sql stable security definer set search_path = '' as $$
  with lim as (select (extract(epoch from p_since + interval '24 hours') * 1000)::bigint ms)
  select exists (select 1 from public.items c, lim where c.user_id = p_uid and c.kind = 'course'
                   and (c.data ->> 'created') ~ '^\d{10,14}$' and (c.data ->> 'created')::bigint < lim.ms)
     and (select count(*) from (select 1 from public.items t, lim where t.user_id = p_uid and t.kind = 'task'
            and nullif(t.data ->> 'due', '') is not null and coalesce(t.data ->> 'type', '') <> 'Study'
            and (t.data ->> 'created') ~ '^\d{10,14}$' and (t.data ->> 'created')::bigint < lim.ms limit 3) x) >= 3
$$;
revoke all on function public.studyboard_set_up(uuid, timestamptz) from public, anon, authenticated;
-- Per day of new accounts: how many there were, how many got set up, and how many of each group were back 7 and 30 days later
create table if not exists public.studyboard_stats_setup (
  cohort date primary key,
  signups int not null default 0,
  set_up int not null default 0,
  d7_set_up int, d7_other int,
  d30_set_up int, d30_other int,
  computed_at timestamptz not null default now()
);
alter table public.studyboard_stats_setup enable row level security;
revoke all on public.studyboard_stats_setup from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------------------------------------
-- 4. Usage totals (daily totals only: nothing per person or per device)
-- ---------------------------------------------------------------------------------------------------------------------------
-- kind 'version':  devices that checked in with that app version (from the check-in, counted once a day per device)
-- kind 'feature':  devices that used that part of Studyboard that day (tab_flashcards, focus, ai, exam_prep...)
-- kind 'lang':     devices by their browser's language (two letters), for which translation to do next
-- kind 'sum':      reports (devices that sent a day's usage), focus_minutes, cards_reviewed
-- kind 'load':     devices by how long the app took to open, the first time that day (under_1s, 1_2s, 2_4s, 4_8s, over_8s)
-- kind 'deleted':  accounts deleted that day, by how old they were (same_day, first_week, first_month, older)
create table if not exists public.studyboard_usage_daily (
  day date not null,
  kind text not null,
  key text not null check (char_length(key) between 1 and 24),
  n bigint not null default 0,
  primary key (day, kind, key)
);
alter table public.studyboard_usage_daily drop constraint if exists studyboard_usage_daily_kind_check;
alter table public.studyboard_usage_daily add constraint studyboard_usage_daily_kind_check check (kind in ('version', 'feature', 'lang', 'sum', 'load', 'deleted', 'event'));
alter table public.studyboard_usage_daily enable row level security;
revoke all on public.studyboard_usage_daily from public, anon, authenticated;

-- The counts for one day (UTC). Active = the app checked in signed in, or the account saved something that day.
create or replace function public.studyboard_stats_for(d date) returns jsonb
language sql stable security definer set search_path = '' as $$
  with lo as (select d::timestamptz t0, (d + 1)::timestamptz t1),
  -- everyone but the accounts left out of the stats
  acc as (select u.id, u.created_at from auth.users u where u.id <> all ((select public.studyboard_stats_hidden())::uuid[])),
  act as (
    select a.user_id from public.studyboard_active_days a where a.day = d and a.user_id <> all ((select public.studyboard_stats_hidden())::uuid[])
    union
    select distinct i.user_id from public.items i, lo where i.updated_at >= lo.t0 and i.updated_at < lo.t1 and i.user_id <> all ((select public.studyboard_stats_hidden())::uuid[])
  ),
  decks as (
    select i.user_id, i.id from public.items i, lo
    where i.kind = 'deck' and i.updated_at >= lo.t0 and i.user_id <> all ((select public.studyboard_stats_hidden())::uuid[])
      -- a card's "last" is the day in the student's own time zone, and evening study in the Americas is already the next UTC day:
      -- a deck saved during d with a card studied on d or the day before (their date) counts for d
      and exists (select 1 from jsonb_array_elements(case when jsonb_typeof(i.data -> 'cards') = 'array' then i.data -> 'cards' else '[]'::jsonb end) c where c ->> 'last' in ((d - 1)::text, d::text))
  ),
  quiz as (
    select count(*) n from public.items i, lo,
      jsonb_array_elements(case when jsonb_typeof(i.data -> 'quizzes') = 'array' then i.data -> 'quizzes' else '[]'::jsonb end) q
    where i.kind = 'deck' and i.updated_at >= lo.t0 and i.user_id <> all ((select public.studyboard_stats_hidden())::uuid[]) and (q ->> 'at') ~ '^\d{10,14}$'
      and (q ->> 'at')::bigint >= extract(epoch from lo.t0) * 1000 and (q ->> 'at')::bigint < extract(epoch from lo.t1) * 1000
  )
  select jsonb_build_object(
    'day', d,
    'signups', (select count(*) from acc u, lo where u.created_at >= lo.t0 and u.created_at < lo.t1),
    'active_accounts', (select count(*) from act),
    'devices_no_account', coalesce((select sum(n) from public.studyboard_daily_checkins c where c.day = d and not c.account), 0),
    'devices_account', coalesce((select sum(n) from public.studyboard_daily_checkins c where c.day = d and c.account), 0),
    'people_studied', (select count(distinct user_id) from decks),
    'decks_studied', (select count(*) from decks),
    'quizzes', (select n from quiz),
    -- joins and deck adds: counted as they happen (studyboard_count_event, below), so a group deleted or left the same day still counts;
    -- the rows still there are the floor for days before that count began
    'group_joins', greatest((select count(*) from public.group_members m, lo where m.role = 'member' and m.joined_at >= lo.t0 and m.joined_at < lo.t1 and m.user_id <> all ((select public.studyboard_stats_hidden())::uuid[])),
                            coalesce((select u.n from public.studyboard_usage_daily u where u.day = d and u.kind = 'event' and u.key = 'group_join'), 0)),
    'deck_adds', greatest((select count(*) from public.share_saves s, lo where s.created_at >= lo.t0 and s.created_at < lo.t1 and s.user_id <> all ((select public.studyboard_stats_hidden())::uuid[])),
                          coalesce((select u.n from public.studyboard_usage_daily u where u.day = d and u.kind = 'event' and u.key = 'deck_add'), 0)),
    'invite_joins', (select count(*) from public.studyboard_referrals f, lo where f.created_at >= lo.t0 and f.created_at < lo.t1 and f.referred <> all ((select public.studyboard_stats_hidden())::uuid[])),
    -- of that day's new accounts, how many have a course, a task or a deck (counted the night after, so: on their first day)
    'new_with_course', (select count(*) from acc u, lo where u.created_at >= lo.t0 and u.created_at < lo.t1 and exists (select 1 from public.items i where i.user_id = u.id and i.kind = 'course')),
    'new_with_task', (select count(*) from acc u, lo where u.created_at >= lo.t0 and u.created_at < lo.t1 and exists (select 1 from public.items i where i.user_id = u.id and i.kind = 'task')),
    'new_with_deck', (select count(*) from acc u, lo where u.created_at >= lo.t0 and u.created_at < lo.t1 and exists (select 1 from public.items i where i.user_id = u.id and i.kind = 'deck')),
    -- the plan mix when counted: paying (Pro, Plus or lifetime, bought), and on a free trial without paying
    'paying', (select count(*) from public.studyboard_entitlements e where e.user_id <> all ((select public.studyboard_stats_hidden())::uuid[]) and (e.plan = 'lifetime' or (e.plan = 'pro' and (e.pro_until is null or e.pro_until > now())))),
    'trials', (select count(*) from public.studyboard_entitlements e where e.user_id <> all ((select public.studyboard_stats_hidden())::uuid[]) and e.trial_until > now() and not (e.plan = 'lifetime' or (e.plan = 'pro' and (e.pro_until is null or e.pro_until > now())))),
    'cohorts', coalesce((select jsonb_object_agg(cohort, n) from (
        select u.created_at::date cohort, count(*) n from act join auth.users u on u.id = act.user_id
        where u.created_at::date between d - 60 and d group by 1) x), '{}'::jsonb),
    -- Getting set up (studyboard_set_up, above): of the accounts made the day before (each has had a full 24 hours by the end of d), how many
    -- were set up; of those made 7 and 30 days before, how many of the set-up ones and of the others were active on d
    'setup', jsonb_build_object(
      'd1', (select jsonb_build_object('cohort', d - 1, 'signups', count(*), 'set_up', count(*) filter (where public.studyboard_set_up(u.id, u.created_at)))
             from acc u where u.created_at::date = d - 1),
      'd7', (select jsonb_build_object('cohort', d - 7, 'set_up', count(*) filter (where s), 'other', count(*) filter (where not s))
             from (select public.studyboard_set_up(u.id, u.created_at) s from act join auth.users u on u.id = act.user_id where u.created_at::date = d - 7) x),
      'd30', (select jsonb_build_object('cohort', d - 30, 'set_up', count(*) filter (where s), 'other', count(*) filter (where not s))
              from (select public.studyboard_set_up(u.id, u.created_at) s from act join auth.users u on u.id = act.user_id where u.created_at::date = d - 30) x))
  )
$$;
revoke all on function public.studyboard_stats_for(date) from public, anon, authenticated;

-- Saves a finished day's totals, then forgets which accounts were active that day
create or replace function public.studyboard_stats_save(p_day date) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare s jsonb;
begin
  if p_day >= current_date then raise exception 'only a finished day can be saved'; end if;
  s := public.studyboard_stats_for(p_day);
  insert into public.studyboard_stats_daily as t (day, signups, active_accounts, devices_no_account, devices_account, people_studied, decks_studied, quizzes, group_joins, deck_adds, invite_joins,
                                                 new_with_course, new_with_task, new_with_deck, paying, trials, computed_at)
  values (p_day, (s->>'signups')::int, (s->>'active_accounts')::int, (s->>'devices_no_account')::bigint, (s->>'devices_account')::bigint,
          (s->>'people_studied')::int, (s->>'decks_studied')::int, (s->>'quizzes')::int, (s->>'group_joins')::int, (s->>'deck_adds')::int, (s->>'invite_joins')::int,
          (s->>'new_with_course')::int, (s->>'new_with_task')::int, (s->>'new_with_deck')::int, (s->>'paying')::int, (s->>'trials')::int, now())
  on conflict (day) do update set signups = excluded.signups, active_accounts = greatest(t.active_accounts, excluded.active_accounts),
    devices_no_account = excluded.devices_no_account, devices_account = excluded.devices_account, people_studied = greatest(t.people_studied, excluded.people_studied),
    decks_studied = greatest(t.decks_studied, excluded.decks_studied), quizzes = greatest(t.quizzes, excluded.quizzes), group_joins = excluded.group_joins,
    deck_adds = excluded.deck_adds, invite_joins = excluded.invite_joins,
    -- first counted wins: later counts would include what was set up after the first day, and the plan mix of a later night
    new_with_course = coalesce(t.new_with_course, excluded.new_with_course), new_with_task = coalesce(t.new_with_task, excluded.new_with_task),
    new_with_deck = coalesce(t.new_with_deck, excluded.new_with_deck), paying = coalesce(t.paying, excluded.paying), trials = coalesce(t.trials, excluded.trials),
    computed_at = now();
  -- weekly and monthly actives: only in the nightly save (they read 30 days of saves), and kept from the first count
  update public.studyboard_stats_daily t set
    active_7d = coalesce(t.active_7d, (select count(distinct i.user_id) from public.items i where i.updated_at >= (p_day - 6)::timestamptz and i.updated_at < (p_day + 1)::timestamptz and i.user_id <> all ((select public.studyboard_stats_hidden())::uuid[]))),
    active_30d = coalesce(t.active_30d, (select count(distinct i.user_id) from public.items i where i.updated_at >= (p_day - 29)::timestamptz and i.updated_at < (p_day + 1)::timestamptz and i.user_id <> all ((select public.studyboard_stats_hidden())::uuid[])))
    where t.day = p_day;
  insert into public.studyboard_stats_cohorts as c (day, cohort, active)
    select p_day, k::date, v::int from jsonb_each_text(s -> 'cohorts') e(k, v)
  on conflict (day, cohort) do update set active = greatest(c.active, excluded.active);
  insert into public.studyboard_stats_setup as t (cohort, signups, set_up)
    values ((s #>> '{setup,d1,cohort}')::date, (s #>> '{setup,d1,signups}')::int, (s #>> '{setup,d1,set_up}')::int)
  on conflict (cohort) do update set signups = excluded.signups, set_up = greatest(t.set_up, excluded.set_up), computed_at = now();
  insert into public.studyboard_stats_setup as t (cohort, d7_set_up, d7_other)
    values ((s #>> '{setup,d7,cohort}')::date, (s #>> '{setup,d7,set_up}')::int, (s #>> '{setup,d7,other}')::int)
  on conflict (cohort) do update set d7_set_up = greatest(coalesce(t.d7_set_up, 0), excluded.d7_set_up), d7_other = greatest(coalesce(t.d7_other, 0), excluded.d7_other), computed_at = now();
  insert into public.studyboard_stats_setup as t (cohort, d30_set_up, d30_other)
    values ((s #>> '{setup,d30,cohort}')::date, (s #>> '{setup,d30,set_up}')::int, (s #>> '{setup,d30,other}')::int)
  on conflict (cohort) do update set d30_set_up = greatest(coalesce(t.d30_set_up, 0), excluded.d30_set_up), d30_other = greatest(coalesce(t.d30_other, 0), excluded.d30_other), computed_at = now();
  delete from public.studyboard_active_days where day <= p_day;
  delete from public.studyboard_daily_checkins where day < current_date - 400;
  if to_regclass('public.studyboard_usage_daily') is not null then delete from public.studyboard_usage_daily where day < current_date - 400; end if;
  return s - 'cohorts' - 'setup';
end $$;
revoke all on function public.studyboard_stats_save(date) from public, anon, authenticated;
create or replace function public.studyboard_stats_snapshot(p_day date default current_date - 1) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  perform public.plans_deny_clients();
  return public.studyboard_stats_save(p_day);
end $$;
revoke all on function public.studyboard_stats_snapshot(date) from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------------------------------------
-- 4. "How would you feel if you could no longer use Studyboard?" (the Sean Ellis product-market-fit question)
-- ---------------------------------------------------------------------------------------------------------------------------
-- Asked once in the app, only of accounts at least 14 days old that have been active on 3 or more days (src/js/99-pmf.js).
-- One answer per account. The stats page shows the totals, the benefits people named, and the emails of those who said yes
-- to a short call (that's what they agreed to). Deleting the account deletes the answer.
create table if not exists public.studyboard_pmf_responses (
  user_id uuid primary key references auth.users(id) on delete cascade,
  answer text not null check (answer in ('very', 'somewhat', 'not', 'na')),
  benefit text check (char_length(benefit) <= 500),
  missing text check (char_length(missing) <= 500),
  call_ok boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.studyboard_pmf_responses enable row level security;   -- no policies: only the functions below
revoke all on public.studyboard_pmf_responses from public, anon, authenticated;

create or replace function public.studyboard_pmf_submit(p_answer text, p_benefit text default null, p_missing text default null, p_call boolean default false) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid(); made timestamptz;
begin
  if me is null then return 'signed_out'; end if;
  if p_answer is null or p_answer not in ('very', 'somewhat', 'not', 'na') then return 'bad_answer'; end if;
  select u.created_at into made from auth.users u where u.id = me;
  if made is null or made > now() - interval '14 days' then return 'too_new'; end if;
  insert into public.studyboard_pmf_responses (user_id, answer, benefit, missing, call_ok)
  values (me, p_answer, nullif(left(btrim(coalesce(p_benefit, '')), 500), ''), nullif(left(btrim(coalesce(p_missing, '')), 500), ''), coalesce(p_call, false))
  on conflict (user_id) do nothing;
  return 'ok';
end $$;
revoke all on function public.studyboard_pmf_submit(text, text, text, boolean) from public, anon;
grant execute on function public.studyboard_pmf_submit(text, text, text, boolean) to authenticated;
-- Whether this account has answered (so the app never asks twice, even on another device)
create or replace function public.studyboard_pmf_done() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.studyboard_pmf_responses r where r.user_id = auth.uid())
$$;
revoke all on function public.studyboard_pmf_done() from public, anon;
grant execute on function public.studyboard_pmf_done() to authenticated;
-- For the stats page only (called inside studyboard_launch_stats, which checks the viewer)
create or replace function public.studyboard_pmf_results() returns jsonb
language sql stable security definer set search_path = '' as $$
  with res as (select r.* from public.studyboard_pmf_responses r where r.user_id <> all ((select public.studyboard_stats_hidden())::uuid[]))
  select jsonb_build_object(
    'answers', (select count(*) from res where answer <> 'na'),
    'very', (select count(*) from res where answer = 'very'),
    'somewhat', (select count(*) from res where answer = 'somewhat'),
    'not', (select count(*) from res where answer = 'not'),
    'na', (select count(*) from res where answer = 'na'),
    'benefits', coalesce((select jsonb_agg(jsonb_build_object('answer', r.answer, 'benefit', r.benefit, 'missing', r.missing, 'day', r.created_at::date) order by r.created_at desc)
                          from res r where r.benefit is not null or r.missing is not null), '[]'::jsonb),
    'calls', coalesce((select jsonb_agg(jsonb_build_object('email', u.email, 'answer', r.answer, 'day', r.created_at::date) order by r.created_at desc)
                       from res r join auth.users u on u.id = r.user_id where r.call_ok), '[]'::jsonb))
$$;
revoke all on function public.studyboard_pmf_results() from public, anon, authenticated;

-- Earlier days' new accounts: how many got set up can still be worked out from what they saved (coming back 7 and 30 days later
-- can't: the daily "was active" notes are deleted each night). Fills in only days not saved yet, so it can be run again.
insert into public.studyboard_stats_setup (cohort, signups, set_up)
  select u.created_at::date, count(*), count(*) filter (where public.studyboard_set_up(u.id, u.created_at))
  from auth.users u where u.id <> all ((select public.studyboard_stats_hidden())::uuid[]) and u.created_at::date < current_date - 1 and u.created_at::date >= current_date - 400 group by 1
on conflict (cohort) do nothing;

-- Who may open the stats page (website/stats/): the emails in studyboard_config 'stats_viewers'.
--   insert into public.studyboard_config (key, value) values ('stats_viewers', '["you@example.com"]')
--     on conflict (key) do update set value = excluded.value, updated_at = now();
create or replace function public.studyboard_launch_stats(p_days int default 60) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare c text := nullif(current_setting('request.jwt.claims', true), ''); em text; n int := least(greatest(coalesce(p_days, 60), 7), 400);
        d0 date := current_date - least(greatest(coalesce(p_days, 60), 7), 400);
begin
  if c is not null and coalesce((c::jsonb) ->> 'role', '') in ('anon', 'authenticated') then
    select lower(u.email) into em from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null;
    if em is null or not exists (select 1 from public.studyboard_config k, jsonb_array_elements_text(case when jsonb_typeof(k.value) = 'array' then k.value else '[]'::jsonb end) v
                                 where k.key = 'stats_viewers' and lower(v) = em) then
      raise exception 'not allowed' using errcode = '42501';
    end if;
  end if;
  -- yesterday's job might not have run yet (or pg_cron is off): save any missing finished days first
  perform public.studyboard_stats_save(g::date) from generate_series(current_date - 3, current_date - 1, interval '1 day') g
    where not exists (select 1 from public.studyboard_stats_daily s where s.day = g::date);
  return jsonb_build_object(
    'today', public.studyboard_stats_for(current_date),
    'days', coalesce((select jsonb_agg(to_jsonb(s) - 'computed_at' order by s.day) from public.studyboard_stats_daily s where s.day >= current_date - n), '[]'::jsonb),
    'cohorts', coalesce((select jsonb_agg(jsonb_build_object('day', x.day, 'cohort', x.cohort, 'active', x.active)) from public.studyboard_stats_cohorts x
                          where x.cohort >= current_date - n and x.day - x.cohort in (1, 7, 30)), '[]'::jsonb),
    'setup', coalesce((select jsonb_agg(to_jsonb(x) - 'computed_at' order by x.cohort) from public.studyboard_stats_setup x where x.cohort >= current_date - n), '[]'::jsonb),
    'survey', public.studyboard_pmf_results(),
    'totals', jsonb_build_object('accounts', (select count(*) from auth.users u where u.id <> all ((select public.studyboard_stats_hidden())::uuid[])), 'invite_rewards', (select count(*) from public.studyboard_ref_rewards r where r.user_id <> all ((select public.studyboard_stats_hidden())::uuid[]))),
    'versions', (select value from public.app_flags where key = 'version_policy'),
    'platforms', coalesce((select jsonb_agg(jsonb_build_object('day', c.day, 'platform', c.platform, 'account', c.account, 'n', c.n)) from public.studyboard_daily_checkins c
                            where c.day >= d0), '[]'::jsonb),
    'usage', public.studyboard_usage_since(d0));
end $$;
revoke all on function public.studyboard_launch_stats(int) from public, anon;
grant execute on function public.studyboard_launch_stats(int) to authenticated;


-- Adds to one total. A day takes at most 150 different keys of a kind; past that they're counted as 'other', so made-up names
-- sent on purpose can't fill the table.
create or replace function public.studyboard_usage_add(p_day date, p_kind text, p_key text, p_n bigint) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare k text := p_key;
begin
  if p_n is null or p_n <= 0 or k is null then return; end if;
  if not exists (select 1 from public.studyboard_usage_daily u where u.day = p_day and u.kind = p_kind and u.key = k)
     and (select count(*) from public.studyboard_usage_daily u where u.day = p_day and u.kind = p_kind) >= 150 then
    k := 'other';
  end if;
  insert into public.studyboard_usage_daily as u (day, kind, key, n) values (p_day, p_kind, k, p_n)
    on conflict (day, kind, key) do update set n = u.n + excluded.n;
end $$;
revoke all on function public.studyboard_usage_add(date, text, text, bigint) from public, anon, authenticated;

-- A device's usage for one finished day, sent once the next day (only with Share Anonymous Usage Totals on). Takes nothing that
-- says who or which device: no account, no device id, no IP. Like the check-in it can't be checked, so a number can read high.
drop function if exists public.studyboard_usage_report(date, text[], text, int, int);
create or replace function public.studyboard_usage_report(p_day date, p_features text[], p_lang text default '', p_focus int default 0, p_cards int default 0, p_load text default '') returns void
language plpgsql volatile security definer set search_path = '' as $$
declare f text; l text := lower(coalesce(p_lang, ''));
begin
  if p_day is null or p_day < current_date - 4 or p_day > current_date + 1 then return; end if;
  if auth.uid() = any (public.studyboard_stats_hidden()) then return; end if;
  perform public.studyboard_usage_add(p_day, 'sum', 'reports', 1);
  for f in select distinct lower(x) from unnest(coalesce(p_features, '{}'::text[])) x where lower(x) ~ '^[a-z][a-z0-9_]{1,23}$' limit 40 loop
    perform public.studyboard_usage_add(p_day, 'feature', f, 1);
  end loop;
  perform public.studyboard_usage_add(p_day, 'lang', case when l ~ '^[a-z]{2,3}$' then l else 'unknown' end, 1);
  perform public.studyboard_usage_add(p_day, 'sum', 'focus_minutes', least(greatest(coalesce(p_focus, 0), 0), 1440));
  perform public.studyboard_usage_add(p_day, 'sum', 'cards_reviewed', least(greatest(coalesce(p_cards, 0), 0), 20000));
  if p_load in ('under_1s', '1_2s', '2_4s', '4_8s', 'over_8s') then perform public.studyboard_usage_add(p_day, 'load', p_load, 1); end if;
end $$;
revoke all on function public.studyboard_usage_report(date, text[], text, int, int, text) from public;
grant execute on function public.studyboard_usage_report(date, text[], text, int, int, text) to anon, authenticated;

-- Account deletions per day, by the account's age: a count, nothing about who (the account is gone)
create or replace function public.studyboard_count_deletion() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.studyboard_usage_add(current_date, 'deleted', case when old.created_at > now() - interval '1 day' then 'same_day'
    when old.created_at > now() - interval '7 days' then 'first_week' when old.created_at > now() - interval '30 days' then 'first_month' else 'older' end, 1);
  return old;
exception when others then return old;   -- a count must never stop an account from being deleted
end $$;
revoke all on function public.studyboard_count_deletion() from public, anon, authenticated;
drop trigger if exists studyboard_count_deletion on auth.users;
create trigger studyboard_count_deletion after delete on auth.users for each row execute function public.studyboard_count_deletion();

-- Group joins and shared decks added, counted the moment they happen (a count per day, nothing about who)
-- kind 'event':    group_join, deck_add
create or replace function public.studyboard_count_event() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.user_id = any (public.studyboard_stats_hidden()) then return new; end if;
  if tg_table_name = 'group_members' then
    if new.role = 'member' then perform public.studyboard_usage_add(current_date, 'event', 'group_join', 1); end if;
  elsif tg_table_name = 'share_saves' then
    perform public.studyboard_usage_add(current_date, 'event', 'deck_add', 1);
  end if;
  return new;
exception when others then return new;   -- a count must never stop a join or a save
end $$;
revoke all on function public.studyboard_count_event() from public, anon, authenticated;
do $$
begin
  if to_regclass('public.group_members') is not null then
    drop trigger if exists studyboard_count_event on public.group_members;
    create trigger studyboard_count_event after insert on public.group_members for each row execute function public.studyboard_count_event();
  end if;
  if to_regclass('public.share_saves') is not null then
    drop trigger if exists studyboard_count_event on public.share_saves;
    create trigger studyboard_count_event after insert on public.share_saves for each row execute function public.studyboard_count_event();
  end if;
end $$;

-- For the stats page (studyboard_launch_stats): the usage totals, the upgrade offers' counts (supabase-plans.sql) and crash reports
-- per day and version (supabase-error-reports.sql), each only if that part is set up
create or replace function public.studyboard_usage_since(p_from date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare up jsonb := '[]'::jsonb; er jsonb := '[]'::jsonb; cr jsonb := '[]'::jsonb; fb jsonb := '[]'::jsonb; lib jsonb; inv jsonb; k bigint;
        hide uuid[] := public.studyboard_stats_hidden();   -- left out of the counts by account
begin
  -- credits per day: earned (study rewards and gifts), bought, and spent in the shop
  if to_regclass('public.studyboard_credit_ledger') is not null then
    execute 'select coalesce(jsonb_agg(jsonb_build_object(''day'', d, ''earned'', e, ''bought'', b, ''spent'', s)), ''[]''::jsonb) from (
               select created_at::date d,
                 coalesce(sum(delta) filter (where delta > 0 and reason !~* ''^(buy|order|reverse)''), 0) e,
                 coalesce(sum(delta) filter (where delta > 0 and reason ~* ''^(buy|order)''), 0) b,
                 coalesce(-sum(delta) filter (where delta < 0 and reason !~* ''^reverse''), 0) s
               from public.studyboard_credit_ledger where created_at >= $1 and user_id <> all ($2) group by 1) x' into cr using p_from::timestamptz, hide;
  end if;
  -- feedback and bug reports per category (the messages themselves stay in bug_reports)
  if to_regclass('public.bug_reports') is not null then
    execute 'select coalesce(jsonb_agg(jsonb_build_object(''category'', c, ''n'', n, ''open'', o)), ''[]''::jsonb) from (
               select coalesce(nullif(category, ''''), ''other'') c, count(*) n, count(*) filter (where status = ''new'') o
               from public.bug_reports where created_at >= $1 and (user_id is null or user_id <> all ($2)) group by 1) x' into fb using p_from::timestamptz, hide;
  end if;
  -- what accounts have now: at least one of each kind, study groups, reminders on, and storage
  lib := jsonb_build_object(
    'kinds', coalesce((select jsonb_object_agg(kind, n) from (select i.kind, count(distinct i.user_id) n from public.items i
                        where i.kind in ('course', 'task', 'deck', 'note', 'event') and i.user_id <> all (hide) group by 1) x), '{}'::jsonb),
    'in_groups', (select count(distinct m.user_id) from public.group_members m where m.user_id <> all (hide)),
    'storage', case when to_regclass('public.studyboard_usage') is not null then (select to_jsonb(x) from (select coalesce(sum(data_bytes), 0) data_bytes, coalesce(sum(file_bytes), 0) file_bytes,
                 coalesce(sum(backup_bytes), 0) backup_bytes, count(*) filter (where file_bytes > 0) with_files from public.studyboard_usage where user_id <> all (hide)) x) end);
  if to_regclass('public.study_groups') is not null then
    execute 'select count(*) from public.study_groups where owner_id is null or owner_id <> all ($1)' into k using hide; lib := lib || jsonb_build_object('group_count', k);
  end if;
  if to_regclass('public.push_subscriptions') is not null then
    execute 'select count(distinct user_id) from public.push_subscriptions where user_id <> all ($1)' into k using hide; lib := lib || jsonb_build_object('reminders', k);
  end if;
  -- invites in this period: joined, counted, held as the inviter's own (alias, same device), still waiting
  inv := (select jsonb_build_object('joined', count(*), 'counted', count(*) filter (where f.qualified_at is not null),
            'held', count(*) filter (where f.hold is not null), 'waiting', count(*) filter (where f.qualified_at is null and f.hold is null and current_date <= f.first_day + 30))
          from public.studyboard_referrals f where f.created_at >= p_from::timestamptz and f.referred <> all (hide));
  if to_regclass('public.studyboard_upgrade_stats') is not null then
    execute 'select coalesce(jsonb_agg(jsonb_build_object(''reason'', reason, ''event'', event, ''n'', n)), ''[]''::jsonb)
             from (select reason, event, sum(n) n from public.studyboard_upgrade_stats where day >= $1 group by 1, 2) x' into up using p_from;
  end if;
  if to_regclass('public.client_errors') is not null then
    execute 'select coalesce(jsonb_agg(jsonb_build_object(''day'', d, ''release'', r, ''n'', n, ''kinds'', k)), ''[]''::jsonb)
             from (select created_at::date d, coalesce(nullif(release, ''''), ''?'') r, count(*) n, count(distinct fingerprint) k
                   from public.client_errors where created_at >= $1 group by 1, 2) x' into er using p_from::timestamptz;
  end if;
  return jsonb_build_object(
    'rows', coalesce((select jsonb_agg(jsonb_build_object('day', u.day, 'kind', u.kind, 'key', u.key, 'n', u.n)) from public.studyboard_usage_daily u where u.day >= p_from), '[]'::jsonb),
    'upgrades', up, 'errors', er, 'credits', cr, 'feedback', fb, 'library', lib, 'invites', inv);
end $$;
revoke all on function public.studyboard_usage_since(date) from public, anon, authenticated;

-- The nightly job (UTC): save yesterday at 00:20
do $$
begin
  begin
    create extension if not exists pg_cron;
  exception when others then
    raise notice 'pg_cron is not available. The stats page still saves missing days when you open it, but turn on pg_cron (Database > Extensions) so the note that an account was active is deleted every night.';
    return;
  end;
  perform cron.unschedule(jobid) from cron.job where jobname = 'studyboard-stats-snapshot';
  perform cron.schedule('studyboard-stats-snapshot', '20 0 * * *', 'select public.studyboard_stats_snapshot();');
end $$;
