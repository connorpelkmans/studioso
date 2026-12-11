-- Studyboard: hardening of the free plan's server-counted free uses (after the December 2026 security audit).
--
-- APPLIED to production on 2026-12-09 (with supabase-lean.sql's updated studyboard_delete_user_data). Notes below that say "not applied" are
-- from before then.
--
-- NOT APPLIED. Written for review; it has not been run on any Supabase project. It goes on top of supabase-free-runs.sql, which
-- IS live in production, and replaces some of its functions in place. Run it in the SQL Editor after supabase-free-runs.sql (and
-- before or after supabase-free-plan.sql: the two don't touch the same functions). Safe to run again.
--
-- What it changes:
--   1. One stable owner for each account's free uses. supabase-free-runs.sql counted against the account's CURRENT email hash, so
--      changing the email gave a fresh set of every free use. Now:
--        * studyboard_email_links keeps every email hash an account has had (plans_email_hash: Gmail dots and +tags count as one
--          address). A trigger on auth.users records it at sign-up and at every email change; the rows outlive the account, so
--          deleting it and signing up again with any address it ever had still counts as the same person.
--        * studyboard_run_keys(uid): every key whose uses count for this account: its own hashes, the hashes of any other account
--          that shared one of them, and u:<id>. Every count matches any of them.
--        * studyboard_run_who(uid) (the key new uses are written under) is the account's first linked hash, so it never changes
--          when the email does. studyboard_run_owner(uid) returns it for the AI Worker (service role only).
--   2. Giving a use back. studyboard_refund_run(kind, take) is for the kinds the app itself must be able to give back, because no
--      server takes part in the work: 'lecture' (a recording thrown away in its first minutes, or a capture that couldn't be
--      saved), 'wbpic' (a whiteboard picture that couldn't be stored) and 'present' (a free talk deleted before any run counted).
--      Only the take it names (or the last one), only within 10 minutes, once a period. Every other kind (the AI-powered ones:
--      quiz, teach, rubric, solve, mock, photo, link, and the rest) can be given back only by the service role
--      (studyboard_refund_run_for: the AI Worker, when its own job failed).
--   3. The free exam, paper and PDF are bound at the claim:
--        * 'forecast' (the term's free exam) and 'writing' (the term's free paper) need a due date to be claimed (why "due"). It's
--          kept with the take, clamped by the server to no earlier than yesterday and no later than the last day of the term. The
--          unlock ends the day after it (a day's grace), by the server's date; renaming or re-dating the task changes nothing.
--          Asked again after that: {"ok": false, "why": "ended"}. Takes made before this file have no date: they end on the last
--          day of the term they were taken in.
--        * 'pdfedit' keeps the file revision (asset id) it was claimed on. Another revision is a new PDF (a new term's free one, or
--          Pro). The editor's own save moves the claim along (p_prev: the revision it was opened on). A take made before this file
--          is bound to the first revision it's opened on after it.
--        * studyboard_free_runs() returns them for each kind that reopens ("claims": [{item, due, rev, at}]) and the server's time
--          ("now"), which the app uses instead of the device's clock.
--   4. Terms follow real semesters: January 1 to May 31, June 1 to July 31, August 1 to December 31 (were January to April, May
--      to August, September to December, so an August-to-December semester spanned two terms). The period keys keep their shape
--      ('t:2026-3'), so rows already written stay valid; src/js/10-plan.js (runPeriod) counts terms the same way.
--
-- Order to apply: supabase-plans.sql, supabase-free-runs.sql (live), then this file. tests/free-runs.test.js loads them in that
-- order on a throwaway Postgres and checks all of the above.

-- ---------------------------------------------------------------------------------------------------------------------------
-- 1. Every email an account has had
-- ---------------------------------------------------------------------------------------------------------------------------
create table if not exists public.studyboard_email_links (
  user_id    uuid not null,                                                  -- no foreign key: kept after the account is deleted
  email_hash text not null check (email_hash ~ '^[0-9a-f]{64}$'),
  at         timestamptz not null default now(),
  primary key (user_id, email_hash)
);
create index if not exists studyboard_email_links_hash_idx on public.studyboard_email_links (email_hash);
alter table public.studyboard_email_links enable row level security;
revoke all on table public.studyboard_email_links from public, anon, authenticated;

create or replace function public.studyboard_link_email() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare h text;
begin
  h := public.plans_email_hash(new.email);
  if h is not null then
    insert into public.studyboard_email_links (user_id, email_hash) values (new.id, h) on conflict do nothing;
  end if;
  return new;
exception when others then
  -- never stop a sign-up or an email change over this
  return new;
end $$;
revoke all on function public.studyboard_link_email() from public, anon, authenticated;
drop trigger if exists studyboard_link_email on auth.users;
create trigger studyboard_link_email after insert or update of email on auth.users
  for each row execute function public.studyboard_link_email();

-- what's already there: every account's email now, and the hash each free use was written under (the email it had then)
insert into public.studyboard_email_links (user_id, email_hash, at)
  select u.id, public.plans_email_hash(u.email), coalesce(u.created_at, now()) from auth.users u
  where public.plans_email_hash(u.email) is not null
on conflict do nothing;
insert into public.studyboard_email_links (user_id, email_hash, at)
  select f.user_id, f.who, min(f.at) from public.studyboard_free_runs f
  where f.user_id is not null and f.who ~ '^[0-9a-f]{64}$' group by f.user_id, f.who
on conflict do nothing;

-- When an account is deleted (supabase-lean.sql, studyboard_delete_user_data), its user id goes from studyboard_email_links, but
-- every other email it had is kept here as hashes only, pointing at its first email's hash: so deleting an account that changed
-- its email, then signing up again with the later email, doesn't give a fresh set. Hashes only, no account id (like the welcome
-- trial's kept hash); students can't read or write it.
create table if not exists public.studyboard_email_aliases (
  alias_hash text primary key check (alias_hash ~ '^[0-9a-f]{64}$'),
  owner_hash text not null check (owner_hash ~ '^[0-9a-f]{64}$'),
  at         timestamptz not null default now()
);
alter table public.studyboard_email_aliases enable row level security;
revoke all on table public.studyboard_email_aliases from public, anon, authenticated;

-- for the delete worker: keep the account's other emails as aliases of its first, then the links can go
create or replace function public.studyboard_keep_email_aliases(p_uid uuid) returns void
language sql volatile security definer set search_path = public, pg_temp as $$
  insert into public.studyboard_email_aliases (alias_hash, owner_hash)
  select l.email_hash, f.h from public.studyboard_email_links l
    cross join (select coalesce(a.owner_hash, l0.email_hash) h from public.studyboard_email_links l0
                left join public.studyboard_email_aliases a on a.alias_hash = l0.email_hash
                where l0.user_id = p_uid order by l0.at, l0.email_hash limit 1) f
  where l.user_id = p_uid and l.email_hash <> f.h
  on conflict (alias_hash) do nothing
$$;
revoke all on function public.studyboard_keep_email_aliases(uuid) from public, anon, authenticated;

-- every key whose free uses count for this account (null for nobody or an anonymous account)
create or replace function public.studyboard_run_keys(p_uid uuid) returns text[]
language sql stable security definer set search_path = public, pg_temp as $$
  with u as (select x.id from auth.users x where x.id = p_uid and not coalesce(x.is_anonymous, false)),
  mine as (select l.email_hash h from public.studyboard_email_links l where l.user_id in (select id from u)
           union select public.plans_email_hash(x.email) from auth.users x where x.id in (select id from u)),
  peers as (select l.user_id from public.studyboard_email_links l where l.email_hash in (select h from mine))
  select case when not exists (select 1 from u) then null else array(select distinct k from (
    select h as k from mine
    union select a.owner_hash from public.studyboard_email_aliases a where a.alias_hash in (select h from mine)
    union select l.email_hash from public.studyboard_email_links l where l.user_id in (select user_id from peers)
    union select 'u:' || p_uid::text) z where k is not null order by 1) end
$$;

-- the key new uses are written under: the account's first email (it doesn't change with the email), else u:<id>
create or replace function public.studyboard_run_who(p_uid uuid) returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select case when u.id is null or coalesce(u.is_anonymous, false) then null
              else (select coalesce(a.owner_hash, k.h) from (select coalesce((select l.email_hash from public.studyboard_email_links l where l.user_id = u.id order by l.at, l.email_hash limit 1),
                            public.plans_email_hash(u.email), 'u:' || u.id::text) h) k left join public.studyboard_email_aliases a on a.alias_hash = k.h) end
  from (select p_uid as id) x left join auth.users u on u.id = x.id
$$;

-- For the AI Worker (service role only): the stable key for an account's free uses
create or replace function public.studyboard_run_owner(p_uid uuid) returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select public.studyboard_run_who(p_uid)
$$;

-- ---------------------------------------------------------------------------------------------------------------------------
-- 4. Terms: January 1 to May 31, June 1 to July 31, August 1 to December 31 (UTC)
-- ---------------------------------------------------------------------------------------------------------------------------
-- the first day of the term after the one this day is in
create or replace function public.studyboard_term_end(d date) returns date
language sql immutable set search_path = pg_temp as $$
  select case when extract(month from d) <= 5 then make_date(extract(year from d)::int, 6, 1)
              when extract(month from d) <= 7 then make_date(extract(year from d)::int, 8, 1)
              else make_date(extract(year from d)::int + 1, 1, 1) end
$$;

create or replace function public.studyboard_run_period(p_per text) returns text
language sql stable set search_path = pg_temp as $$
  select case p_per
    when 'ever'  then 'e'
    when 'month' then 'm:' || to_char(d, 'YYYY-MM')
    when 'term'  then 't:' || extract(year from d)::int || '-' || case when extract(month from d) <= 5 then 1 when extract(month from d) <= 7 then 2 else 3 end
    else 'f:' || floor((d - date '2026-01-05')::numeric / greatest(1, p_per::int))::int end
  from (select (now() at time zone 'UTC')::date as d) q
$$;

create or replace function public.studyboard_run_ends(p_per text) returns date
language sql stable set search_path = public, pg_temp as $$
  select case p_per
    when 'ever'  then null
    when 'month' then (date_trunc('month', d) + interval '1 month')::date
    when 'term'  then public.studyboard_term_end(d)
    else date '2026-01-05' + (floor((d - date '2026-01-05')::numeric / greatest(1, p_per::int))::int + 1) * greatest(1, p_per::int) end
  from (select (now() at time zone 'UTC')::date as d) q
$$;

-- ---------------------------------------------------------------------------------------------------------------------------
-- 3. What a claim is bound to
-- ---------------------------------------------------------------------------------------------------------------------------
alter table public.studyboard_free_runs add column if not exists due date;
alter table public.studyboard_free_runs add column if not exists rev text;
alter table public.studyboard_free_runs drop constraint if exists studyboard_free_runs_rev_len;
alter table public.studyboard_free_runs add constraint studyboard_free_runs_rev_len check (rev is null or char_length(rev) between 1 and 200);

-- the last day a claim's unlock is open before its day of grace: the date kept at the claim, or (taken before there was one)
-- the last day of the term it was taken in
create or replace function public.studyboard_claim_due(p_due date, p_at timestamptz) returns date
language sql immutable set search_path = public, pg_temp as $$
  select coalesce(p_due, public.studyboard_term_end((p_at at time zone 'UTC')::date) - 1)
$$;

-- Everything the app shows: {"pro": true}, or {"now": "...", "kinds": {"quiz": {"n": 1, "used": 0, "items": [...], "per": "14",
-- "ends": "2026-12-14", "claims": [...]}}}
create or replace function public.studyboard_free_runs() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare u uuid := auth.uid(); ks text[]; res jsonb := '{}'::jsonb; r record; p text;
begin
  if u is null then return jsonb_build_object('signin', true); end if;
  if not public.studyboard_paywall() or public.studyboard_is_pro(u) then return jsonb_build_object('pro', true); end if;
  ks := public.studyboard_run_keys(u);
  if ks is null then return jsonb_build_object('signin', true); end if;
  for r in select * from public.studyboard_run_rules() loop
    p := public.studyboard_run_period(r.per);
    res := res || jsonb_build_object(r.kind, jsonb_build_object(
      'n', r.n, 'per', r.per, 'each', r.each, 'ends', public.studyboard_run_ends(r.per),
      'used', (select count(*) from public.studyboard_free_runs f where f.who = any(ks) and f.kind = r.kind and f.period = p and not f.refunded),
      'items', coalesce((select jsonb_agg(f.item order by f.at) from public.studyboard_free_runs f where f.who = any(ks) and f.kind = r.kind and f.period = p and not f.refunded and f.item <> ''), '[]'::jsonb),
      'since', (select min(f.at) from public.studyboard_free_runs f where f.who = any(ks) and f.kind = r.kind and f.period = p and not f.refunded),
      'kept', case when r.reuse = -2 then coalesce((select jsonb_agg(distinct f.item) from public.studyboard_free_runs f
                where f.who = any(ks) and f.kind = r.kind and not f.refunded and f.item <> ''), '[]'::jsonb) else '[]'::jsonb end,
      -- what each claim is bound to (a kind that reopens: this period's, or every period's for one kept for good)
      'claims', case when r.reuse < 0 then coalesce((select jsonb_agg(jsonb_build_object('item', f.item, 'at', f.at,
                  'due', case when f.kind in ('forecast', 'writing') then public.studyboard_claim_due(f.due, f.at) end, 'rev', f.rev) order by f.at)
                from public.studyboard_free_runs f where f.who = any(ks) and f.kind = r.kind and not f.refunded and f.item <> ''
                  and (r.reuse = -2 or f.period = p)), '[]'::jsonb) else '[]'::jsonb end));
  end loop;
  return jsonb_build_object('kinds', res, 'now', now());
end $$;

-- Take one free use of p_kind (on p_item: the course, exam, paper or PDF, where it matters). Call it before the work starts.
-- p_due: the exam's or paper's due date ('forecast' and 'writing' need one). p_rev: the PDF's revision ('pdfedit'); p_prev: the
-- revision the editor opened, when it saves a new one (the claim moves along with it).
-- {"ok": true, "left": 1, "take": 12, "due": "2026-12-14"} | {"ok": true, "reused": true, "due": ...} | {"ok": true, "pro": true}
-- | {"ok": false, "why": "none" | "signin" | "kind" | "item" | "due" | "ended"}
drop function if exists public.studyboard_take_run(text, text);
create or replace function public.studyboard_take_run(p_kind text, p_item text default '', p_due date default null, p_rev text default null, p_prev text default null)
returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare u uuid := auth.uid(); w text; ks text[]; r record; p text; used int; it text := left(btrim(coalesce(p_item, '')), 200);
        rv text := nullif(left(btrim(coalesce(p_rev, '')), 200), ''); pv text := nullif(left(btrim(coalesce(p_prev, '')), 200), '');
        today date := (now() at time zone 'UTC')::date; dated boolean := p_kind in ('forecast', 'writing');
        f record; d date; nid bigint;
begin
  if u is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  select * into r from public.studyboard_run_rules() x where x.kind = p_kind;
  if not found then return jsonb_build_object('ok', false, 'why', 'kind'); end if;
  if not public.studyboard_paywall() or public.studyboard_is_pro(u) then return jsonb_build_object('ok', true, 'pro', true); end if;
  w := public.studyboard_run_who(u); ks := public.studyboard_run_keys(u);
  if w is null or ks is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  if r.each and it = '' then return jsonb_build_object('ok', false, 'why', 'item'); end if;
  p := public.studyboard_run_period(r.per);
  -- one at a time for this person and kind: two devices can't both take the last one
  perform pg_advisory_xact_lock(hashtextextended('sbrun|' || ks[1] || '|' || p_kind, 0));
  if r.reuse <> 0 and it <> '' then
    select * into f from public.studyboard_free_runs x where x.who = any(ks) and x.kind = p_kind and x.item = it and not x.refunded
      and (r.reuse = -2 or x.period = p) and (r.reuse < 0 or x.at > now() - make_interval(hours => r.reuse))
      order by x.at desc limit 1;
    if found then
      if dated then
        d := public.studyboard_claim_due(f.due, f.at);
        if today > d + 1 then return jsonb_build_object('ok', false, 'why', 'ended', 'due', d); end if;
        return jsonb_build_object('ok', true, 'reused', true, 'due', d);
      end if;
      if p_kind <> 'pdfedit' then return jsonb_build_object('ok', true, 'reused', true); end if;
      -- the PDF: the revision it was claimed on (or the editor's own save of it), else it's a new PDF
      if f.rev is null and rv is not null then update public.studyboard_free_runs set rev = rv where id = f.id; f.rev := rv; end if;
      if f.rev is not distinct from rv then return jsonb_build_object('ok', true, 'reused', true, 'rev', f.rev); end if;
      if rv is not null and pv is not null and f.rev = pv then
        update public.studyboard_free_runs set rev = rv where id = f.id;
        return jsonb_build_object('ok', true, 'reused', true, 'rev', rv);
      end if;
    end if;
  end if;
  if dated and p_due is null then return jsonb_build_object('ok', false, 'why', 'due'); end if;
  select count(*) into used from public.studyboard_free_runs x
    where x.who = any(ks) and x.kind = p_kind and x.period = p and not x.refunded and (not r.each or x.item = it);
  if used >= r.n then return jsonb_build_object('ok', false, 'why', 'none', 'left', 0, 'n', r.n, 'ends', public.studyboard_run_ends(r.per)); end if;
  -- the date the unlock runs to: no earlier than yesterday, no later than the last day of this term
  if dated then d := least(greatest(p_due, today - 1), public.studyboard_term_end(today) - 1); end if;
  insert into public.studyboard_free_runs (user_id, who, kind, period, item, due, rev)
    values (u, w, p_kind, p, it, d, case when p_kind = 'pdfedit' then rv end) returning id into nid;
  return jsonb_build_object('ok', true, 'left', r.n - used - 1, 'n', r.n, 'ends', public.studyboard_run_ends(r.per), 'take', nid)
    || case when dated then jsonb_build_object('due', d) else '{}'::jsonb end
    || case when p_kind = 'pdfedit' and rv is not null then jsonb_build_object('rev', rv) else '{}'::jsonb end;
end $$;

-- ---------------------------------------------------------------------------------------------------------------------------
-- 2. Giving a use back
-- ---------------------------------------------------------------------------------------------------------------------------
-- the shared part: give back take p_take (or the last one) of p_kind, taken by p_uid in the last p_mins minutes; p_once: only one
-- a period for each kind
create or replace function public.studyboard_refund_do(p_uid uuid, p_kind text, p_take bigint, p_mins int, p_once boolean) returns boolean
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare ks text[]; r record; p text; last_id bigint;
begin
  if p_uid is null then return false; end if;
  select * into r from public.studyboard_run_rules() x where x.kind = p_kind;
  if not found then return false; end if;
  ks := public.studyboard_run_keys(p_uid);
  if ks is null then return false; end if;
  p := public.studyboard_run_period(r.per);
  perform pg_advisory_xact_lock(hashtextextended('sbrun|' || ks[1] || '|' || p_kind, 0));
  if p_once and exists (select 1 from public.studyboard_free_runs f where f.who = any(ks) and f.kind = p_kind and f.period = p and f.refunded) then return false; end if;
  select f.id into last_id from public.studyboard_free_runs f
    where f.who = any(ks) and f.kind = p_kind and f.period = p and not f.refunded and f.user_id = p_uid
      and f.at > now() - make_interval(mins => p_mins) and (p_take is null or f.id = p_take)
      -- a use the AI Worker took (its item starts "ai:") is only ever given back by the Worker, never by the app
      and not (p_once and f.item like 'ai:%')
    order by f.at desc limit 1;
  if last_id is null then return false; end if;
  update public.studyboard_free_runs set refunded = true where id = last_id;
  return true;
end $$;

-- For the app: only the kinds whose work no server takes part in, once a period, within 10 minutes of the take
drop function if exists public.studyboard_refund_run(text);
create or replace function public.studyboard_refund_run(p_kind text, p_take bigint default null) returns boolean
language plpgsql volatile security definer set search_path = public, pg_temp as $$
begin
  if p_kind not in ('lecture', 'wbpic', 'present') then return false; end if;
  return public.studyboard_refund_do(auth.uid(), p_kind, p_take, 10, true);
end $$;

-- For the AI Worker (service role only): give back a use of any kind whose job failed, within 30 minutes of the take
create or replace function public.studyboard_refund_run_for(p_uid uuid, p_kind text, p_take bigint default null) returns boolean
language plpgsql volatile security definer set search_path = public, pg_temp as $$
begin
  return public.studyboard_refund_do(p_uid, p_kind, p_take, 30, false);
end $$;

revoke all on function public.studyboard_run_keys(uuid), public.studyboard_run_who(uuid), public.studyboard_run_owner(uuid),
  public.studyboard_term_end(date), public.studyboard_run_period(text), public.studyboard_run_ends(text), public.studyboard_claim_due(date, timestamptz),
  public.studyboard_free_runs(), public.studyboard_take_run(text, text, date, text, text), public.studyboard_refund_do(uuid, text, bigint, int, boolean),
  public.studyboard_refund_run(text, bigint), public.studyboard_refund_run_for(uuid, text, bigint) from public, anon, authenticated;
grant execute on function public.studyboard_free_runs(), public.studyboard_take_run(text, text, date, text, text), public.studyboard_refund_run(text, bigint) to authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.studyboard_run_owner(uuid), public.studyboard_refund_run_for(uuid, text, bigint) to service_role;
  end if;
end $$;
