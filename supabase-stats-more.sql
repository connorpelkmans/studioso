-- Studyboard: more figures for the stats page (website/stats/). See LAUNCH-STATS.md.
-- NOT applied automatically: run it in the Supabase SQL editor after supabase-launch.sql (whose tables, stats_viewers list and
-- studyboard_set_up it uses). Safe to run again. It changes nothing supabase-launch.sql made.
--
-- Totals only, worked out from what Studyboard already stores for accounts. Nothing new is collected, no one is listed, and
-- no names, schools, titles or text are read. What it adds:
--   journey   of the accounts made in the period: confirmed their email, added something, got set up, still saving a week and
--             a month later, paying
--   signin    how accounts sign in (Google, Apple, Microsoft, email)
--   recent    how long ago accounts last saved something (this week, this month, 1 to 3 months, longer, never)
--   after     what happened to accounts whose free weeks ended in the period: paying, on gifted Pro, still active, or quiet
--   plan      paying accounts by plan length, store and Plus or Pro, how many are set to end, and how many used to pay
--   connect   accounts that use a second device, School Sync, calendar sync, Quick Capture, a friend or a shared item
--   lms       which school systems accounts sync (Canvas, Brightspace...), never which school
--   previous  the same daily totals for the period before, to compare with
--
-- The database only knows how things are now (a plan that ended leaves no trace of when), so a nightly job keeps one total per
-- figure per day in studyboard_stats_snap. That history can't be filled in later: it starts the day this file is run.

create table if not exists public.studyboard_stats_snap (
  day date not null,
  grp text not null check (grp in ('recent', 'plan', 'connect', 'lms')),
  key text not null check (char_length(key) between 1 and 24),
  n   bigint not null default 0,
  primary key (day, grp, key)
);
alter table public.studyboard_stats_snap enable row level security;   -- no policies: only the functions below
revoke all on public.studyboard_stats_snap from public, anon, authenticated;

-- The plan mix right now. "Paying" is the same rule as studyboard_stats_for: Pro, Plus or lifetime, bought.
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

-- The rest of the "right now" totals. These read every account's saves, so they're counted once a night, not on every visit.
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

-- Keeps the night's totals. The first count of a day stands.
create or replace function public.studyboard_more_save(p_day date default current_date - 1) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if exists (select 1 from public.studyboard_stats_snap s where s.day = p_day) then return; end if;
  insert into public.studyboard_stats_snap (day, grp, key, n)
    select p_day, g.key, v.key, v.value::bigint
    from jsonb_each(public.studyboard_more_counts() || jsonb_build_object('plan', public.studyboard_more_plan())) g, jsonb_each_text(g.value) v
  on conflict (day, grp, key) do nothing;
  delete from public.studyboard_stats_snap where day < current_date - 800;   -- two school years, to compare one with the last
end $$;
revoke all on function public.studyboard_more_save(date) from public, anon, authenticated;

-- For the stats page, the last p_days days. Only the emails in studyboard_config 'stats_viewers' (as studyboard_launch_stats).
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

-- The first totals now, then every night at 00:25 UTC (5 minutes after studyboard-stats-snapshot)
select public.studyboard_more_save();
do $$
begin
  begin
    create extension if not exists pg_cron;
  exception when others then
    raise notice 'pg_cron is not available. The stats page keeps the night''s totals whenever you open it, but days you don''t open it are missed.';
    return;
  end;
  perform cron.unschedule(jobid) from cron.job where jobname = 'studyboard-stats-more';
  perform cron.schedule('studyboard-stats-more', '25 0 * * *', 'select public.studyboard_more_save();');
end $$;

notify pgrst, 'reload schema';
