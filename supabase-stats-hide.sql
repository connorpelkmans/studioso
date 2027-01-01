-- Studyboard: accounts left out of the owner's stats page (see "Leaving accounts out" in LAUNCH-STATS.md).
-- The list, the helper that reads it, and the counting functions that use it. Each is the same text as in supabase-launch.sql and
-- supabase-stats-more.sql (tests/stats-hide-sql.test.js checks that they match): those two files aren't re-run on a project that's
-- already set up, so this one brings it up to date. Safe to run again.

create table if not exists public.studyboard_stats_hide (
  user_id uuid primary key references auth.users(id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.studyboard_stats_hide enable row level security;
revoke all on public.studyboard_stats_hide from public, anon, authenticated;
create or replace function public.studyboard_stats_hidden() returns uuid[]
language sql stable security definer set search_path = '' as $$ select coalesce(array_agg(h.user_id), '{}'::uuid[]) from public.studyboard_stats_hide h $$;
revoke all on function public.studyboard_stats_hidden() from public, anon, authenticated;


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

create or replace function public.studyboard_more_plan() returns jsonb
language sql stable security definer set search_path = '' as $$
  with e as (
    select x.*, (x.plan = 'lifetime' or (x.plan = 'pro' and (x.pro_until is null or x.pro_until > now()))) paid,
      (x.grant_lifetime or x.grant_until > now() or x.promo_lifetime or x.promo_until > now()) gift
    from public.studyboard_entitlements x where x.user_id <> all ((select public.studyboard_stats_hidden())::uuid[]))
  select jsonb_build_object(
    'paying',    count(*) filter (where paid),
    'monthly',   count(*) filter (where paid and plan = 'pro' and term = 'monthly'),
    'quarterly', count(*) filter (where paid and plan = 'pro' and term = 'quarterly'),
    'yearly',    count(*) filter (where paid and plan = 'pro' and term = 'yearly'),
    'lifetime',  count(*) filter (where paid and plan = 'lifetime'),
    'no_term',   count(*) filter (where paid and plan = 'pro' and term is null),
    'plus',      count(*) filter (where paid and not ai_included),
    'website',   count(*) filter (where paid and source = 'stripe'),
    'apple',     count(*) filter (where paid and source = 'apple'),
    'google',    count(*) filter (where paid and source = 'google'),
    -- turned off renewal: Pro until the date they paid for, then it ends
    'ending',    count(*) filter (where paid and plan = 'pro' and pro_until is not null and not will_renew),
    -- paid once, not any more
    'lapsed',    count(*) filter (where not paid and source in ('stripe', 'apple', 'google', 'revenuecat')),
    -- Pro from a code, an invite or a gift, without paying
    'gifted',    count(*) filter (where not paid and gift))
  from e
$$;
revoke all on function public.studyboard_more_plan() from public, anon, authenticated;

create or replace function public.studyboard_more_counts() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare rec jsonb; con jsonb := '{}'::jsonb; lms jsonb; any_lms bigint; k bigint; hide uuid[] := public.studyboard_stats_hidden();
begin
  select jsonb_build_object(
      'week',    count(*) filter (where l.at > now() - interval '7 days'),
      'month',   count(*) filter (where l.at <= now() - interval '7 days' and l.at > now() - interval '30 days'),
      'quarter', count(*) filter (where l.at <= now() - interval '30 days' and l.at > now() - interval '90 days'),
      'older',   count(*) filter (where l.at <= now() - interval '90 days'),
      'never',   count(*) filter (where l.at is null)) into rec
    from auth.users u left join (select i.user_id, max(i.updated_at) at from public.items i group by 1) l on l.user_id = u.id where u.id <> all (hide);

  -- a course or task that came from a school system carries that system's short name (only whether it's there is read)
  with s as (
    select distinct i.user_id, x.name from public.items i
      cross join (values ('cv', 'canvas'), ('bs', 'brightspace'), ('bb', 'blackboard'), ('md', 'moodle'), ('sg', 'schoology'), ('gc', 'classroom')) x(f, name)
    where i.kind in ('course', 'task') and jsonb_typeof(i.data -> x.f) = 'object' and i.user_id <> all (hide))
  select coalesce((select jsonb_object_agg(name, n) from (select name, count(*) n from s group by 1) y), '{}'::jsonb), (select count(distinct user_id) from s) into lms, any_lms;
  con := con || jsonb_build_object('school_sync', any_lms);

  if to_regclass('public.studyboard_devices') is not null then
    execute 'select count(*) from (select 1 from public.studyboard_devices where user_id <> all ($1) group by user_id having count(*) > 1) x' into k using hide; con := con || jsonb_build_object('two_devices', k);
  end if;
  if to_regclass('public.calsync_accounts') is not null then
    execute 'select count(distinct user_id) from public.calsync_accounts where user_id <> all ($1)' into k using hide; con := con || jsonb_build_object('calendar_sync', k);
  end if;
  if to_regclass('public.capture_tokens') is not null then
    execute 'select count(distinct user_id) from public.capture_tokens where use_count > 0 and user_id <> all ($1)' into k using hide; con := con || jsonb_build_object('quick_capture', k);
  end if;
  if to_regclass('public.friendships') is not null then
    execute 'select count(distinct p) from public.friendships f, unnest(array[f.a, f.b]) p where f.accepted_at is not null and p <> all ($1)' into k using hide; con := con || jsonb_build_object('friend', k);
  end if;
  if to_regclass('public.shared_items') is not null then
    execute 'select count(distinct owner_id) from public.shared_items where owner_id <> all ($1)' into k using hide; con := con || jsonb_build_object('shared', k);
  end if;
  return jsonb_build_object('recent', rec, 'connect', con, 'lms', lms);
end $$;
revoke all on function public.studyboard_more_counts() from public, anon, authenticated;

create or replace function public.studyboard_more_stats(p_days int default 30) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare c text := nullif(current_setting('request.jwt.claims', true), ''); em text; nd int := least(greatest(coalesce(p_days, 30), 7), 400);
        t0 timestamptz; signin jsonb := '[]'::jsonb; d1 date; d2 date;
        hide uuid[] := public.studyboard_stats_hidden();
begin
  if c is not null and coalesce((c::jsonb) ->> 'role', '') in ('anon', 'authenticated') then
    select lower(u.email) into em from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null;
    if em is null or not exists (select 1 from public.studyboard_config k, jsonb_array_elements_text(case when jsonb_typeof(k.value) = 'array' then k.value else '[]'::jsonb end) v
                                 where k.key = 'stats_viewers' and lower(v) = em) then
      raise exception 'not allowed' using errcode = '42501';
    end if;
  end if;
  t0 := (current_date - nd)::timestamptz;
  perform public.studyboard_more_save();   -- if last night's job didn't run
  select max(s.day), min(s.day) into d1, d2 from public.studyboard_stats_snap s where s.day >= current_date - nd;
  -- (an account can have more than one way to sign in, so these can add up to more than the accounts)
  if to_regclass('auth.identities') is not null then
    execute 'select coalesce(jsonb_agg(jsonb_build_object(''provider'', p, ''n'', a, ''new'', w)), ''[]''::jsonb) from (
               select i.provider p, count(distinct i.user_id) a, count(distinct i.user_id) filter (where u.created_at >= $1) w
               from auth.identities i join auth.users u on u.id = i.user_id where u.id <> all ($2) group by 1) x' into signin using t0, hide;
  end if;
  return jsonb_build_object(
    'days', nd,
    'previous', (select jsonb_build_object('days', count(*), 'signups', coalesce(sum(s.signups), 0), 'active_accounts', coalesce(sum(s.active_accounts), 0),
                   'people_studied', coalesce(sum(s.people_studied), 0), 'decks_studied', coalesce(sum(s.decks_studied), 0), 'quizzes', coalesce(sum(s.quizzes), 0))
                 from public.studyboard_stats_daily s where s.day >= current_date - 2 * nd and s.day < current_date - nd),
    'journey', (select jsonb_build_object('signups', count(*), 'confirmed', count(*) filter (where a.ok), 'added', count(*) filter (where a.added), 'set_up', count(*) filter (where a.su),
                  'week_of', count(*) filter (where a.made <= now() - interval '7 days'), 'week', count(*) filter (where a.last >= a.made + interval '7 days'),
                  'month_of', count(*) filter (where a.made <= now() - interval '30 days'), 'month', count(*) filter (where a.last >= a.made + interval '30 days'),
                  'paying', count(*) filter (where a.paid))
                from (select u.created_at made, u.email_confirmed_at is not null ok,
                        exists (select 1 from public.items i where i.user_id = u.id and i.kind in ('course', 'task', 'deck', 'note', 'event')) added,
                        public.studyboard_set_up(u.id, u.created_at) su,
                        (select max(i.updated_at) from public.items i where i.user_id = u.id) last,
                        exists (select 1 from public.studyboard_entitlements e where e.user_id = u.id and (e.plan = 'lifetime' or (e.plan = 'pro' and (e.pro_until is null or e.pro_until > now())))) paid
                      from auth.users u where u.created_at >= t0 and u.id <> all (hide)) a),
    'signin', signin,
    -- each account whose free weeks ended in the period is in exactly one of these
    'after', (select jsonb_build_object('ended', count(*), 'paying', count(*) filter (where a.paid), 'gifted', count(*) filter (where not a.paid and a.gift),
                'active', count(*) filter (where not a.paid and not a.gift and a.act), 'quiet', count(*) filter (where not a.paid and not a.gift and not a.act))
              from (select (e.plan = 'lifetime' or (e.plan = 'pro' and (e.pro_until is null or e.pro_until > now()))) paid,
                      coalesce(e.grant_lifetime or e.grant_until > now() or e.promo_lifetime or e.promo_until > now(), false) gift,
                      exists (select 1 from public.items i where i.user_id = e.user_id and i.updated_at > now() - interval '14 days') act
                    from public.studyboard_entitlements e where e.user_id <> all (hide) and e.trial_until >= t0 and e.trial_until <= now()) a),
    'plan', public.studyboard_more_plan(),
    -- last night's totals, and the first ones kept in the period (to show the change)
    'now_day', d1, 'then_day', d2,
    'now', coalesce((select jsonb_object_agg(g.grp, g.v) from (select s.grp, jsonb_object_agg(s.key, s.n) v from public.studyboard_stats_snap s where s.day = d1 group by 1) g), '{}'::jsonb),
    'then', coalesce((select jsonb_object_agg(g.grp, g.v) from (select s.grp, jsonb_object_agg(s.key, s.n) v from public.studyboard_stats_snap s where s.day = d2 group by 1) g), '{}'::jsonb));
end $$;
revoke all on function public.studyboard_more_stats(int) from public, anon;
grant execute on function public.studyboard_more_stats(int) to authenticated;
