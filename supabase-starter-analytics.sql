-- Studyboard Starter AI: the owner's figures for the stats page (NOT applied automatically; run it in the Supabase SQL editor
--
-- APPLIED to production on 2026-12-09 (with supabase-lean.sql's updated studyboard_delete_user_data). Notes below that say "not applied" are
-- from before then.
-- after supabase-launch.sql, whose stats_viewers list it uses).
--
-- Totals only. No prompts, no course or task names, no student ids, no per-student rows. The AI Worker (cloudflare/ai-pro) adds
-- each day's counts here with the service role key (Worker secret SUPABASE_SERVICE_KEY; without it, only the Worker's own
-- owner summary has them). Students can't read or write any of it.
--
-- studyboard_starter_daily: one row per (day, metric, key), n added up, cost in micro-dollars
--   metric job:      key tool:<tool>, task:<job type>, bucket:<exam|paper|shared>, platform:<kind of device>; n jobs, cost
--   metric event:    key <week|total|reserve|ended|refused>:<tool>; n times a student met that limit moment
--   metric students: key all, band:<b0|b2|b4|b6|b8|b10>, bonus:<yes|no>, why:<term|first>, rolled; n distinct students that day
--   metric pct:      key sum; n = the sum of those students' % of budget used (for the average)
--   metric cohort:   day = the Monday of the week their 2 months ended; key <all|band:..|bonus:..|exam:..|paper:..>:<ended|paid>;
--                    n students whose window ended, and of them those who became paid Pro within it or 14 days after
create table if not exists public.studyboard_starter_daily (
  day    date not null,
  metric text not null check (metric in ('job', 'event', 'students', 'pct', 'cohort')),
  key    text not null check (char_length(key) between 1 and 40 and key ~ '^[a-z0-9:<_-]+$'),
  n      bigint not null default 0 check (n >= 0),
  cost   bigint not null default 0 check (cost >= 0),
  primary key (day, metric, key)
);
alter table public.studyboard_starter_daily enable row level security;
revoke all on public.studyboard_starter_daily from public, anon, authenticated;

-- The Worker's adds: [{day, metric, key, n, cost}], at most 50 rows a call. Service role only.
create or replace function public.studyboard_starter_add(p_rows jsonb) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 50 then raise exception 'bad rows'; end if;
  insert into public.studyboard_starter_daily as d (day, metric, key, n, cost)
    select (r ->> 'day')::date, r ->> 'metric', r ->> 'key', greatest(0, coalesce((r ->> 'n')::bigint, 0)), greatest(0, coalesce((r ->> 'cost')::bigint, 0))
    from jsonb_array_elements(p_rows) r
  on conflict (day, metric, key) do update set n = d.n + excluded.n, cost = d.cost + excluded.cost;
end $$;
revoke all on function public.studyboard_starter_add(jsonb) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.studyboard_starter_add(jsonb) to service_role; end if;
end $$;

-- A count as shown on the stats page: under 5 (but not 0) is "<5", so no small group stands out
create or replace function public.studyboard_starter_hide(p numeric) returns jsonb
language sql immutable set search_path = '' as $$ select case when p > 0 and p < 5 then '"<5"'::jsonb else to_jsonb(coalesce(p, 0)) end $$;

-- The stats page's Starter AI section, for the last p_days days. Only the emails in studyboard_config 'stats_viewers' (as
-- studyboard_launch_stats). Every count under 5 is "<5"; a rate is null when its group is under 5.
create or replace function public.studyboard_starter_stats(p_days int default 30) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c text := nullif(current_setting('request.jwt.claims', true), ''); em text; nd int := least(greatest(coalesce(p_days, 30), 7), 400);
  last_day date; total_cost numeric;
begin
  if c is not null and coalesce((c::jsonb) ->> 'role', '') in ('anon', 'authenticated') then
    select lower(u.email) into em from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null;
    if em is null or not exists (select 1 from public.studyboard_config k, jsonb_array_elements_text(case when jsonb_typeof(k.value) = 'array' then k.value else '[]'::jsonb end) v
                                 where k.key = 'stats_viewers' and lower(v) = em) then
      raise exception 'not allowed' using errcode = '42501';
    end if;
  end if;
  select max(d.day) into last_day from public.studyboard_starter_daily d where d.metric = 'students' and d.key = 'all' and d.day >= current_date - nd;
  select coalesce(sum(d.cost), 0) into total_cost from public.studyboard_starter_daily d where d.metric = 'job' and d.key like 'tool:%' and d.day >= current_date - nd;
  return jsonb_build_object(
    'days', nd,
    -- the latest day's students, their average % of budget used, and the share who earned the setup bonus
    'students_now', public.studyboard_starter_hide((select d.n from public.studyboard_starter_daily d where d.day = last_day and d.metric = 'students' and d.key = 'all')),
    'avg_used_pct', (select case when a.n >= 5 then round(p.n::numeric / a.n) end from public.studyboard_starter_daily a
                       left join public.studyboard_starter_daily p on p.day = a.day and p.metric = 'pct' and p.key = 'sum'
                       where a.day = last_day and a.metric = 'students' and a.key = 'all'),
    'bonus_pct', (select case when sum(d.n) filter (where d.key in ('bonus:yes', 'bonus:no')) >= 5
                    then round(100.0 * coalesce(sum(d.n) filter (where d.key = 'bonus:yes'), 0) / sum(d.n) filter (where d.key in ('bonus:yes', 'bonus:no'))) end
                  from public.studyboard_starter_daily d where d.metric = 'students' and d.day >= current_date - nd),
    -- use and cost by tool (cost in dollars, for the owner), with its share of Starter AI's spend
    'tools', coalesce((select jsonb_agg(jsonb_build_object('tool', substr(t.key, 6), 'jobs', public.studyboard_starter_hide(t.n),
                         'cost', case when t.n >= 5 then round(t.cost / 1e6, 4) end, 'share_pct', case when t.n >= 5 and total_cost > 0 then round(100 * t.cost / total_cost) end) order by t.n desc)
                       from (select d.key, sum(d.n) n, sum(d.cost) cost from public.studyboard_starter_daily d where d.metric = 'job' and d.key like 'tool:%' and d.day >= current_date - nd group by d.key) t), '[]'::jsonb),
    -- limit moments by tool: week used, all used, saved share used, window ended, refused (chat, Ask, automatic)
    'moments', coalesce((select jsonb_agg(jsonb_build_object('tool', m.tool, 'week', public.studyboard_starter_hide(m.week), 'total', public.studyboard_starter_hide(m.total),
                           'reserve', public.studyboard_starter_hide(m.reserve), 'ended', public.studyboard_starter_hide(m.ended), 'refused', public.studyboard_starter_hide(m.refused)) order by m.tool)
                         from (select split_part(d.key, ':', 2) tool, sum(d.n) filter (where split_part(d.key, ':', 1) = 'week') week, sum(d.n) filter (where split_part(d.key, ':', 1) = 'total') total,
                                 sum(d.n) filter (where split_part(d.key, ':', 1) = 'reserve') reserve, sum(d.n) filter (where split_part(d.key, ':', 1) = 'ended') ended,
                                 sum(d.n) filter (where split_part(d.key, ':', 1) = 'refused') refused
                               from public.studyboard_starter_daily d where d.metric = 'event' and d.day >= current_date - nd group by 1) m), '[]'::jsonb),
    -- spend bands, start reasons and rollover: student-days over the period
    'bands', coalesce((select jsonb_object_agg(substr(b.key, 6), public.studyboard_starter_hide(b.n)) from (select d.key, sum(d.n) n from public.studyboard_starter_daily d
                         where d.metric = 'students' and d.key like 'band:%' and d.day >= current_date - nd group by d.key) b), '{}'::jsonb),
    'starts', coalesce((select jsonb_object_agg(substr(b.key, 5), public.studyboard_starter_hide(b.n)) from (select d.key, sum(d.n) n from public.studyboard_starter_daily d
                         where d.metric = 'students' and d.key like 'why:%' and d.day >= current_date - nd group by d.key) b), '{}'::jsonb),
    'rolled', public.studyboard_starter_hide((select sum(d.n) from public.studyboard_starter_daily d where d.metric = 'students' and d.key = 'rolled' and d.day >= current_date - nd)),
    -- conversion: windows that ended in the period, and of them those who became paid Pro within it or 14 days after
    'conversion', coalesce((select jsonb_agg(jsonb_build_object('group', g.grp, 'ended', public.studyboard_starter_hide(g.ended), 'paid', public.studyboard_starter_hide(g.paid),
                              'rate_pct', case when g.ended >= 5 and g.paid >= 5 then round(100.0 * g.paid / g.ended) when g.ended >= 5 and g.paid = 0 then 0 end) order by g.grp)
                            from (select regexp_replace(d.key, ':(ended|paid)$', '') grp, sum(d.n) filter (where d.key like '%:ended') ended, coalesce(sum(d.n) filter (where d.key like '%:paid'), 0) paid
                                  from public.studyboard_starter_daily d where d.metric = 'cohort' and d.day >= current_date - nd group by 1) g), '[]'::jsonb)
  );
end $$;
revoke all on function public.studyboard_starter_stats(int) from public, anon;
grant execute on function public.studyboard_starter_stats(int) to authenticated;
