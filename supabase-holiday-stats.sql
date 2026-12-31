-- Studyboard: the stats page's Holiday Themes and Holiday Gifts (website/stats/, LAUNCH-STATS.md). Run after supabase-launch.sql (whose
-- stats_viewers list and studyboard_usage_daily it uses). Safe to run again. It makes no table and changes nothing.
--
-- Totals only: no one is listed. Accounts are counted from what the app keeps in each account's own settings:
--   settings.holidayLog  {"newyear-2027": "sw", "gift-ny2027": "so"}  s popup shown, w theme worn on its free days, e "it's over"
--                        shown, p Get Pro tapped there, o present opened (src/js/01-holiday-themes.js)
--   settings.sc.own      the accessories an account has: a present's is never sold, so having it means it was opened (this also counts
--                        presents opened before the log was added)
-- Devices without an account are counted from the anonymous usage totals (hol_w_newyear, gift_o_ny2027), once a device.
create or replace function public.studyboard_holiday_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c text := nullif(current_setting('request.jwt.claims', true), ''); em text; pay uuid[] := '{}'; res jsonb;
        hide uuid[] := public.studyboard_stats_hidden();
begin
  if c is not null and coalesce((c::jsonb) ->> 'role', '') in ('anon', 'authenticated') then
    select lower(u.email) into em from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null;
    if em is null or not exists (select 1 from public.studyboard_config k, jsonb_array_elements_text(case when jsonb_typeof(k.value) = 'array' then k.value else '[]'::jsonb end) v
                                 where k.key = 'stats_viewers' and lower(v) = em) then
      raise exception 'not allowed' using errcode = '42501';
    end if;
  end if;
  if to_regclass('public.studyboard_entitlements') is not null then
    execute 'select coalesce(array_agg(e.user_id), ''{}'') from public.studyboard_entitlements e where e.plan = ''lifetime'' or (e.plan = ''pro'' and (e.pro_until is null or e.pro_until > now()))' into pay;
  end if;
  with st as (
    select i.user_id u, i.data -> 'settings' s from public.items i where i.kind = 'meta' and i.id = 'planner' and jsonb_typeof(i.data -> 'settings') = 'object' and i.user_id <> all (hide)),
  logs as (
    select st.u, l.key, l.value f from st, jsonb_each_text(case when jsonb_typeof(st.s -> 'holidayLog') = 'object' then st.s -> 'holidayLog' else '{}'::jsonb end) l
    where l.key ~ '^[a-z0-9]{2,20}-[a-z0-9]{2,10}$' and l.value ~ '^[swepo]{1,5}$'),
  -- each present and what's in it (src/js/98-companion.js GIFTS)
  gift(key, item) as (values ('2026', 'santahat'), ('ny2027', 'newyearhat'), ('val2027', 'candyhearts'), ('stp2027', 'leprechaun'), ('eas2027', 'chickpin'),
    ('jul2027', 'unclesam'), ('hal2027', 'batbowtie'), ('thx2027', 'leafgarland'), ('xm2027', 'treehat')),
  opened as (
    select st.u, g.key from st join gift g on jsonb_typeof(st.s -> 'sc' -> 'own') = 'object' and (st.s -> 'sc' -> 'own') ? g.item
    union select l.u, substr(l.key, 6) from logs l where l.key like 'gift-%' and l.f like '%o%'),
  -- (a theme's free days can start on Dec 31: the day after tells the year)
  guest as (
    select case when d.key like 'gift%' then 'gift-' || substr(d.key, 8) else substr(d.key, 7) || '-' || extract(year from d.day + 1)::int end key, split_part(d.key, '_', 2) f, sum(d.n) n
    from public.studyboard_usage_daily d where d.kind = 'feature' and d.key ~ '^(hol|gift)_[swepo]_[a-z0-9]+$' group by 1, 2),
  themes as (
    select k.key, (select count(*) from logs l where l.key = k.key and l.f like '%s%') seen, (select count(*) from logs l where l.key = k.key and l.f like '%w%') wore,
      (select count(*) from logs l where l.key = k.key and l.f like '%e%') ended, (select count(*) from logs l where l.key = k.key and l.f like '%p%') pro,
      (select count(*) from logs l where l.key = k.key and l.f like '%w%' and l.u = any (pay)) paying,
      coalesce((select sum(g.n) from guest g where g.key = k.key and g.f = 's'), 0) guests_seen, coalesce((select sum(g.n) from guest g where g.key = k.key and g.f = 'w'), 0) guests_wore,
      coalesce((select sum(g.n) from guest g where g.key = k.key and g.f = 'p'), 0) guests_pro
    from (select l.key from logs l where l.key not like 'gift-%' union select g.key from guest g where g.key not like 'gift-%') k),
  gifts as (
    select k.key, (select count(*) from logs l where l.key = 'gift-' || k.key and l.f like '%s%') seen, (select count(*) from opened o where o.key = k.key) opened,
      coalesce((select sum(g.n) from guest g where g.key = 'gift-' || k.key and g.f = 's'), 0) guests_seen, coalesce((select sum(g.n) from guest g where g.key = 'gift-' || k.key and g.f = 'o'), 0) guests_opened
    from (select o.key from opened o union select substr(l.key, 6) from logs l where l.key like 'gift-%' union select substr(g.key, 6) from guest g where g.key like 'gift-%') k)
  select jsonb_build_object('accounts', (select count(*) from st), 'themes', coalesce((select jsonb_agg(to_jsonb(t) order by t.key) from themes t), '[]'::jsonb),
    'gifts', coalesce((select jsonb_agg(to_jsonb(g) order by g.key) from gifts g), '[]'::jsonb)) into res;
  return res;
end $$;
revoke all on function public.studyboard_holiday_stats() from public, anon;
grant execute on function public.studyboard_holiday_stats() to authenticated;

notify pgrst, 'reload schema';
