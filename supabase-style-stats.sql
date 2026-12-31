-- Studyboard: the stats page's Themes and Companions (website/stats/, LAUNCH-STATS.md): how many accounts use each one. Run after
-- supabase-launch.sql (whose stats_viewers list and studyboard_stats_hidden it uses). Safe to run again. It makes no table and changes nothing.
--
-- Totals only: no one is listed. Counted from what each account already keeps in its own settings:
--   settings.style.skin   the theme in use ("ph-..." is someone's own photo: all of those are counted together, as "photo")
--   settings.comp.on      false when the companion is turned off
--   settings.comp.pick    {"ocean": 1, "plain": 0}  the companion last picked in each theme, by its place in the theme's set (0 is the
--                         first). Themes without companions of their own use the plain set
-- The page puts the names on (website/stats/names.js), and knows which themes have companions of their own.
create or replace function public.studyboard_style_stats() returns jsonb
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
  with raw as (
    select i.user_id u, i.data -> 'settings' -> 'style' ->> 'skin' skin, i.data -> 'settings' -> 'comp' comp
    from public.items i where i.kind = 'meta' and i.id = 'planner' and jsonb_typeof(i.data -> 'settings') = 'object' and i.user_id <> all (hide)),
  act as (select distinct i.user_id u from public.items i where i.updated_at > now() - interval '30 days'),
  st as (
    select r.u, case when r.skin like 'ph-%' then 'photo' when r.skin ~ '^[A-Za-z0-9_-]{1,40}$' then r.skin else 'classic' end skin,
      r.skin is not null chose, exists (select 1 from act where act.u = r.u) active, r.u = any (pay) paying,
      coalesce(r.comp ->> 'on', '') = 'false' off, case when jsonb_typeof(r.comp -> 'pick') = 'object' then r.comp -> 'pick' else '{}'::jsonb end pick
    from raw r),
  -- the pick that counts for the theme in use: the theme's own, or the plain set's (-1: never picked one, so it's the first)
  cur as (
    select s.*, case when s.pick ->> s.skin ~ '^\d{1,2}$' then (s.pick ->> s.skin)::int else -1 end own, case when s.pick ->> 'plain' ~ '^\d{1,2}$' then (s.pick ->> 'plain')::int else -1 end plain from st s),
  themes as (select skin, count(*) n, count(*) filter (where active) active, count(*) filter (where paying) paying, count(*) filter (where chose) chose from st group by skin),
  comps as (select skin, own, case when own >= 0 then -1 else plain end plain, count(*) n, count(*) filter (where active) active, count(*) filter (where paying) paying from cur where not off group by 1, 2, 3),
  picked as (select e.key theme, e.value::int slot, count(*) n from st, jsonb_each_text(st.pick) e where e.key ~ '^[a-z0-9]{1,40}$' and e.value ~ '^\d{1,2}$' group by 1, 2)
  select jsonb_build_object('accounts', (select count(*) from st), 'active', (select count(*) from st where active), 'off', (select count(*) from st where off),
    'themes', coalesce((select jsonb_agg(to_jsonb(t) order by t.n desc, t.skin) from themes t), '[]'::jsonb),
    'companions', coalesce((select jsonb_agg(to_jsonb(k) order by k.n desc, k.skin) from comps k), '[]'::jsonb),
    'picked', coalesce((select jsonb_agg(to_jsonb(p) order by p.n desc, p.theme) from picked p), '[]'::jsonb)) into res;
  return res;
end $$;
revoke all on function public.studyboard_style_stats() from public, anon;
grant execute on function public.studyboard_style_stats() to authenticated;

notify pgrst, 'reload schema';
