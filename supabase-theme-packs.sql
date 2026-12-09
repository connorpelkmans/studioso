-- Studyboard: Pro content packs, the 5-minute previews of Pro collections counted on the server (THEME-PACKS.md)
--
-- APPLIED to production on 2026-12-09 (with supabase-lean.sql's updated studyboard_delete_user_data). Notes below that say "not applied" are
-- from before then.
--
-- NOT APPLIED. Written for review; it has not been run on any Supabase project. Run it in the SQL Editor after
-- supabase-plans.sql, supabase-free-runs.sql and supabase-free-runs-hardening.sql (it uses studyboard_run_who and
-- studyboard_run_keys from the hardening file). Safe to run again. tests/theme-packs-sql.test.js loads it on a throwaway Postgres.
--
-- Only the theme-pack edge function (the service role) calls these. A preview is counted once per collection:
--   * an account: 3 ever, under the same stable owner key as the free uses (studyboard_run_who), so a second account with the
--     same email (or one it ever had) shares the count; every key in studyboard_run_keys counts
--   * a guest (no account): 3 a calendar month (UTC) for one device on one network ('g:' + SHA-256 of device id and IP, made by
--     the edge function), and at most p_net_max a month from one network whatever device ids it sends
-- Asking again for a collection whose preview is still running gives the same preview with the same end (a reload, a second tab):
-- not counted again. Asked again after it ended: {"ok": false, "why": "used"}.

create table if not exists public.studyboard_theme_previews (
  who        text not null,                 -- studyboard_run_who(uid), or 'g:<hash>' for a guest device on a network
  net        text,                          -- a guest's network ('n:<hash>'), for its monthly cap
  period     text not null,                 -- 'ever' for an account, 'YYYY-MM' for a guest
  item       text not null check (item ~ '^[a-z0-9-]{1,40}$'),
  started_at timestamptz not null default now(),
  ends_at    timestamptz not null,
  primary key (who, period, item)
);
create index if not exists studyboard_theme_previews_net on public.studyboard_theme_previews (net, period) where net is not null;
alter table public.studyboard_theme_previews enable row level security;   -- no policies: only the functions below read it
revoke all on public.studyboard_theme_previews from public, anon, authenticated;

-- Starts (or picks up) a preview. Returns {"ok": true, "ends": <unix seconds>, "left": n, "again": bool}
-- or {"ok": false, "why": "none" | "used" | "signin" | "bad", "left": n}
create or replace function public.studyboard_theme_preview(p_uid uuid, p_guest text, p_net text, p_item text,
  p_secs int default 300, p_max int default 3, p_net_max int default 9) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  w text; ks text[]; per text; n int; nn int; r record; t timestamptz := now();
begin
  if p_item is null or p_item !~ '^[a-z0-9-]{1,40}$' or p_secs not between 30 and 900 or p_max not between 0 and 20 then
    return jsonb_build_object('ok', false, 'why', 'bad', 'left', 0);
  end if;
  if p_uid is not null then
    w := public.studyboard_run_who(p_uid);
    if w is null then return jsonb_build_object('ok', false, 'why', 'signin', 'left', 0); end if;
    ks := coalesce(public.studyboard_run_keys(p_uid), array[]::text[]) || w;
    per := 'ever';
  elsif p_guest ~ '^g:[0-9a-f]{64}$' then
    w := p_guest; ks := array[w]; per := to_char(t at time zone 'utc', 'YYYY-MM');
  else
    return jsonb_build_object('ok', false, 'why', 'bad', 'left', 0);
  end if;
  -- one at a time for each person (two tabs asking at once count once)
  perform pg_advisory_xact_lock(hashtext('studyboard-theme-preview|' || w));

  select count(distinct item)::int into n from public.studyboard_theme_previews where who = any(ks) and period = per;
  select p.ends_at into r from public.studyboard_theme_previews p where p.who = any(ks) and p.period = per and p.item = p_item
    order by p.ends_at desc limit 1;
  if found then
    if r.ends_at > t then
      return jsonb_build_object('ok', true, 'ends', floor(extract(epoch from r.ends_at))::bigint, 'left', greatest(0, p_max - n), 'again', true);
    end if;
    return jsonb_build_object('ok', false, 'why', 'used', 'left', greatest(0, p_max - n));
  end if;
  if n >= p_max then return jsonb_build_object('ok', false, 'why', 'none', 'left', 0); end if;
  if p_uid is null and p_net is not null then
    select count(*)::int into nn from public.studyboard_theme_previews where net = p_net and period = per;
    if nn >= p_net_max then return jsonb_build_object('ok', false, 'why', 'none', 'left', 0); end if;
  end if;

  insert into public.studyboard_theme_previews (who, net, period, item, started_at, ends_at)
  values (w, case when p_uid is null then p_net end, per, p_item, t, t + make_interval(secs => p_secs))
  on conflict (who, period, item) do nothing;
  return jsonb_build_object('ok', true, 'ends', floor(extract(epoch from t + make_interval(secs => p_secs)))::bigint, 'left', greatest(0, p_max - n - 1), 'again', false);
end $$;

-- When this person's running preview ends (unix seconds), or 0: the shared animation sounds ("sfx" pack) go with a preview
create or replace function public.studyboard_theme_preview_running(p_uid uuid, p_guest text) returns bigint
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare ks text[]; e timestamptz;
begin
  if p_uid is not null then ks := coalesce(public.studyboard_run_keys(p_uid), array[]::text[]) || public.studyboard_run_who(p_uid);
  elsif p_guest ~ '^g:[0-9a-f]{64}$' then ks := array[p_guest];
  else return 0; end if;
  select max(ends_at) into e from public.studyboard_theme_previews where who = any(ks) and ends_at > now();
  return coalesce(floor(extract(epoch from e))::bigint, 0);
end $$;

-- Guests' rows older than three months aren't needed (their count is by month); accounts' are kept (their count is for good)
create or replace function public.studyboard_prune_theme_previews() returns integer
language sql volatile security definer set search_path = public, pg_temp as $$
  with d as (delete from public.studyboard_theme_previews where period <> 'ever' and started_at < now() - interval '3 months' returning 1)
  select count(*)::int from d
$$;

revoke all on function public.studyboard_theme_preview(uuid, text, text, text, int, int, int), public.studyboard_theme_preview_running(uuid, text),
  public.studyboard_prune_theme_previews() from public, anon, authenticated;
do $$ declare t text; begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant all on public.studyboard_theme_previews to service_role;
    grant execute on function public.studyboard_theme_preview(uuid, text, text, text, int, int, int), public.studyboard_theme_preview_running(uuid, text),
      public.studyboard_prune_theme_previews(), public.studyboard_paywall() to service_role;
    -- what the edge function reads to decide who gets a pack
    for t in select unnest(array['studyboard_entitlements', 'studyboard_founder_themes', 'studyboard_owned_items', 'studyboard_theme_access']) loop
      if to_regclass('public.' || t) is not null then execute format('grant select on public.%I to service_role', t); end if;
    end loop;
  end if;
end $$;
