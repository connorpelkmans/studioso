-- Studyboard: the free plan's free uses of Pro tools (Quiz Me, Rubric Check, Edit PDF, Photo to Note…), counted on the server.
-- 'smart' is the Smart Reminders trial: taken once, ever; 'since' (when it was taken) is when the two weeks started.
--
-- The app used to keep these counts in the account's settings, which a student can change (or reset by clearing the app's data,
-- signing out, or turning the device's clock). Here the server keeps them:
--   * studyboard_free_runs: one row for each free use. Clients can't read or write it (row level security on, no policies);
--     only the functions below touch it.
--   * Uses are counted against the account's email (plans_email_hash: Gmail dots and +tags count as one address), so deleting the
--     account and signing up again with the same email doesn't start the counts again. Anonymous accounts get none.
--   * The period (two weeks, a month, a term, ever) is worked out from the server's clock in UTC, never the device's.
--   * Pro, the free weeks and a paywall that's off have no count (studyboard_is_pro, studyboard_paywall in supabase-plans.sql).
--   * A use is taken before the work starts (studyboard_take_run), under a lock, so two devices at once can't both take the last one.
--   * One use a period can be given back (studyboard_refund_run), for a lecture thrown away in its first minutes or a job that
--     failed; one only, so giving back can't become a way round the count.
--
-- The same rules are in src/js/10-plan.js (RUN_RULES), which shows them; tests/free-runs.test.js checks the two agree.
-- studyboard_config free_runs ({"quiz": 2}) changes how many, here and in the app.
--
-- Run after supabase-plans.sql. Safe to run again.

create table if not exists public.studyboard_free_runs (
  id        bigserial primary key,
  user_id   uuid references auth.users(id) on delete set null,
  who       text not null check (char_length(who) between 1 and 80),           -- the email hash, or u:<id> for an account with no email
  kind      text not null check (kind ~ '^[a-z]{2,12}$'),
  period    text not null check (char_length(period) between 1 and 20),
  item      text not null default '' check (char_length(item) <= 200),        -- what it was used on (a course, an exam, a PDF), when it matters
  refunded  boolean not null default false,
  at        timestamptz not null default now()
);
create index if not exists studyboard_free_runs_who_idx on public.studyboard_free_runs (who, kind, period);
alter table public.studyboard_free_runs enable row level security;
revoke all on table public.studyboard_free_runs from public, anon, authenticated;
revoke all on sequence public.studyboard_free_runs_id_seq from public, anon, authenticated;

-- The rules: how many (n), how often (per: a number of days, 'month', 'term' or 'ever'), counted for each thing it's used on (each),
-- and whether opening the same thing again is free (reuse: -1 all period, like an exam's forecast; -2 for good, in later periods
-- too, like the PDF being edited or the paper in the Writing Studio; a number of hours, like Fix This Grade opened again the same
-- day; 0 never)
create or replace function public.studyboard_run_rules()
returns table (kind text, n int, per text, each boolean, reuse int)
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare o jsonb; v jsonb;
begin
  select c.value into o from public.studyboard_config c where c.key = 'free_runs';
  for kind, n, per, each, reuse in
    select * from (values
      ('quiz',     1, '14',    false,  0),
      ('teach',    1, '14',    false,  0),
      ('rubric',   1, 'month', false,  0),
      ('lecture',  1, '14',    false,  0),
      ('forecast', 1, 'term',  false, -1),
      ('solve',    2, '14',    false,  0),
      ('mock',     1, 'term',  false,  0),
      ('fix',      1, 'month', true, 24),
      ('wbpic',    2, 'term',  false,  0),
      ('print',    1, 'term',  false,  0),
      ('present',  1, 'term',  false,  0),
      ('link',     1, 'term',  false,  0),
      ('pdfedit',  1, 'term',  false, -2),
      ('writing',  1, 'term',  false, -2),
      ('photo',    3, 'month', false,  0),
      ('smart',    1, 'ever',  false,  0)
    ) r(k, n, per, each, reuse)
  loop
    v := case when o is null or jsonb_typeof(o) <> 'object' then null
              when jsonb_typeof(o -> kind) = 'number' then o -> kind
              when jsonb_typeof(o -> kind) = 'object' then o -> kind -> 'n' end;
    if v is not null and jsonb_typeof(v) = 'number' and (v #>> '{}')::numeric between 0 and 20 and (v #>> '{}')::numeric = trunc((v #>> '{}')::numeric) then
      n := (v #>> '{}')::int;
    end if;
    return next;
  end loop;
end $$;

-- This period's key for a rule, from the server's clock (UTC). Terms are January to April, May to August, September to December.
-- Two weeks start on Mondays, every other one from January 5, 2026.
create or replace function public.studyboard_run_period(p_per text) returns text
language sql stable set search_path = pg_temp as $$
  select case p_per
    when 'ever'  then 'e'
    when 'month' then 'm:' || to_char(d, 'YYYY-MM')
    when 'term'  then 't:' || extract(year from d)::int || '-' || case when extract(month from d) <= 4 then 1 when extract(month from d) <= 8 then 2 else 3 end
    else 'f:' || floor((d - date '2026-01-05')::numeric / greatest(1, p_per::int))::int end
  from (select (now() at time zone 'UTC')::date as d) q
$$;

-- When this period ends (the first day of the next one, UTC); null for 'ever'
create or replace function public.studyboard_run_ends(p_per text) returns date
language sql stable set search_path = pg_temp as $$
  select case p_per
    when 'ever'  then null
    when 'month' then (date_trunc('month', d) + interval '1 month')::date
    when 'term'  then case when extract(month from d) <= 4 then make_date(extract(year from d)::int, 5, 1)
                           when extract(month from d) <= 8 then make_date(extract(year from d)::int, 9, 1)
                           else make_date(extract(year from d)::int + 1, 1, 1) end
    else date '2026-01-05' + (floor((d - date '2026-01-05')::numeric / greatest(1, p_per::int))::int + 1) * greatest(1, p_per::int) end
  from (select (now() at time zone 'UTC')::date as d) q
$$;

-- Who the counts belong to: null for nobody signed in or an anonymous account
create or replace function public.studyboard_run_who(p_uid uuid) returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select case when u.id is null or coalesce(u.is_anonymous, false) then null
              else coalesce(public.plans_email_hash(u.email), 'u:' || u.id::text) end
  from (select p_uid as id) x left join auth.users u on u.id = x.id
$$;

-- Everything the app shows: {"pro": true}, or {"kinds": {"quiz": {"n": 1, "used": 0, "items": [...], "per": "14", "ends": "2026-12-14"}}}
create or replace function public.studyboard_free_runs() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare u uuid := auth.uid(); w text; res jsonb := '{}'::jsonb; r record; p text;
begin
  if u is null then return jsonb_build_object('signin', true); end if;
  if not public.studyboard_paywall() or public.studyboard_is_pro(u) then return jsonb_build_object('pro', true); end if;
  w := public.studyboard_run_who(u);
  if w is null then return jsonb_build_object('signin', true); end if;
  for r in select * from public.studyboard_run_rules() loop
    p := public.studyboard_run_period(r.per);
    res := res || jsonb_build_object(r.kind, jsonb_build_object(
      'n', r.n, 'per', r.per, 'each', r.each, 'ends', public.studyboard_run_ends(r.per),
      'used', (select count(*) from public.studyboard_free_runs f where f.who = w and f.kind = r.kind and f.period = p and not f.refunded),
      'items', coalesce((select jsonb_agg(f.item order by f.at) from public.studyboard_free_runs f where f.who = w and f.kind = r.kind and f.period = p and not f.refunded and f.item <> ''), '[]'::jsonb),
      'since', (select min(f.at) from public.studyboard_free_runs f where f.who = w and f.kind = r.kind and f.period = p and not f.refunded),
      -- what a kind kept for good was used on in any period (the PDFs and papers that stay open)
      'kept', case when r.reuse = -2 then coalesce((select jsonb_agg(distinct f.item) from public.studyboard_free_runs f
                where f.who = w and f.kind = r.kind and not f.refunded and f.item <> ''), '[]'::jsonb) else '[]'::jsonb end));
  end loop;
  return jsonb_build_object('kinds', res);
end $$;

-- Take one free use of p_kind (on p_item: the course, exam or PDF, where it matters). Call it before the work starts.
-- {"ok": true, "left": 1} | {"ok": true, "reused": true} | {"ok": true, "pro": true} | {"ok": false, "why": "none" | "signin" | "kind" | "item"}
create or replace function public.studyboard_take_run(p_kind text, p_item text default '') returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare u uuid := auth.uid(); w text; r record; p text; used int; it text := left(btrim(coalesce(p_item, '')), 200);
begin
  if u is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  select * into r from public.studyboard_run_rules() x where x.kind = p_kind;
  if not found then return jsonb_build_object('ok', false, 'why', 'kind'); end if;
  if not public.studyboard_paywall() or public.studyboard_is_pro(u) then return jsonb_build_object('ok', true, 'pro', true); end if;
  w := public.studyboard_run_who(u);
  if w is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  if r.each and it = '' then return jsonb_build_object('ok', false, 'why', 'item'); end if;
  p := public.studyboard_run_period(r.per);
  -- one at a time for this account and kind: two devices can't both take the last one
  perform pg_advisory_xact_lock(hashtextextended('sbrun|' || w || '|' || p_kind, 0));
  if r.reuse <> 0 and it <> '' and exists (select 1 from public.studyboard_free_runs f where f.who = w and f.kind = p_kind and f.item = it and not f.refunded
      and (r.reuse = -2 or f.period = p) and (r.reuse < 0 or f.at > now() - make_interval(hours => r.reuse))) then
    return jsonb_build_object('ok', true, 'reused', true);
  end if;
  select count(*) into used from public.studyboard_free_runs f
    where f.who = w and f.kind = p_kind and f.period = p and not f.refunded and (not r.each or f.item = it);
  if used >= r.n then return jsonb_build_object('ok', false, 'why', 'none', 'left', 0, 'n', r.n, 'ends', public.studyboard_run_ends(r.per)); end if;
  insert into public.studyboard_free_runs (user_id, who, kind, period, item) values (u, w, p_kind, p, it);
  return jsonb_build_object('ok', true, 'left', r.n - used - 1, 'n', r.n, 'ends', public.studyboard_run_ends(r.per));
end $$;

-- Give back the last use of p_kind, taken in the last 10 minutes: a lecture thrown away in its first minutes, or a job that failed.
-- Once a period for each kind, so it can't become a way round the count.
create or replace function public.studyboard_refund_run(p_kind text) returns boolean
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare u uuid := auth.uid(); w text; r record; p text; last_id bigint;
begin
  if u is null then return false; end if;
  select * into r from public.studyboard_run_rules() x where x.kind = p_kind;
  if not found then return false; end if;
  w := public.studyboard_run_who(u);
  if w is null then return false; end if;
  p := public.studyboard_run_period(r.per);
  perform pg_advisory_xact_lock(hashtextextended('sbrun|' || w || '|' || p_kind, 0));
  if exists (select 1 from public.studyboard_free_runs f where f.who = w and f.kind = p_kind and f.period = p and f.refunded) then return false; end if;
  select f.id into last_id from public.studyboard_free_runs f
    where f.who = w and f.kind = p_kind and f.period = p and not f.refunded and f.user_id = u and f.at > now() - interval '10 minutes'
    order by f.at desc limit 1;
  if last_id is null then return false; end if;
  update public.studyboard_free_runs set refunded = true where id = last_id;
  return true;
end $$;

revoke all on function public.studyboard_run_rules(), public.studyboard_run_period(text), public.studyboard_run_ends(text), public.studyboard_run_who(uuid),
  public.studyboard_free_runs(), public.studyboard_take_run(text, text), public.studyboard_refund_run(text) from public, anon, authenticated;
grant execute on function public.studyboard_free_runs(), public.studyboard_take_run(text, text), public.studyboard_refund_run(text) to authenticated;
