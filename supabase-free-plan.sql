-- Studyboard: the free plan's "one of each" and AI in the free taste.
--
-- NOT APPLIED. This file is written for review and has not been run on any Supabase project. Run it in the SQL Editor only
-- after the owner approves the free-plan limits below, and after supabase-plans.sql and supabase-free-runs.sql. Safe to run again.
--
-- What it changes on the server (the app side is src/js/10-plan.js: RUN_RULES, PLAN.unlocked, PLAN.aiFree):
--   1. studyboard_run_rules() gains two kinds and changes one:
--        'talk'    1 a term, reuse all term: the term's free presentation (every Pro tool for it until its due date)
--        'week'    1 a month: Autopilot's Fix My Week, after the two free weeks
--        'lecture' 2 a month (was 1 every two weeks): Capture This Class
--      The term's free exam is the existing 'forecast' kind (one exam a term, reused all term) and the term's free paper is the
--      existing 'writing' kind (one paper a term, kept for good), so they need no change here. tests/free-runs.test.js reads the
--      rules from this file when it is present, so the app and this file have to agree.
--   2. studyboard_item_ai: Studyboard AI Pro jobs used on a free unlocked item (an exam, paper or presentation), with
--      studyboard_take_item_ai(p_item) for the AI server (cloudflare/ai-pro) to call before it runs a free job. A free account may
--      use Studyboard AI Pro only on an item it unlocked this term ('forecast' / 'writing' / 'talk' taken on that item), up to the
--      fair-use cap AI_ITEM_CAP (40 jobs an item, the same number as PLAN.AI_ITEM_CAP in 10-plan.js; studyboard_config
--      free_runs {"itemai": n} changes it). The AI server sends the item as the X-Studyboard-Item header. The Worker change that
--      calls this function is not written yet.

-- 1. The rules (the same list as supabase-free-runs.sql, with 'talk' and 'week' added and 'lecture' at 2 a month)
create or replace function public.studyboard_run_rules()
returns table (kind text, n int, per text, each boolean, reuse int)
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare o jsonb; v jsonb;
begin
  select c.value into o from public.studyboard_config c where c.key = 'free_runs';
  for kind, n, per, each, reuse in
    select * from (values
      ('quiz',     1, '14',    false,  0),
      ('teach',    1, 'ever',  true,   0),
      ('rubric',   1, 'month', false,  0),
      ('lecture',  2, 'month', false,  0),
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
      ('smart',    1, 'ever',  false,  0),
      ('talk',     1, 'term',  false, -1),
      ('week',     1, 'month', false,  0)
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
revoke all on function public.studyboard_run_rules() from public, anon, authenticated;

-- 2. AI in the free taste: one row for each Studyboard AI Pro job on a free unlocked item
create table if not exists public.studyboard_item_ai (
  id       bigserial primary key,
  who      text not null check (char_length(who) between 1 and 80),     -- the same email hash studyboard_free_runs uses
  item     text not null check (char_length(item) between 1 and 200),   -- the exam, paper or presentation's task id
  period   text not null check (char_length(period) between 1 and 20),  -- the term it was unlocked in
  at       timestamptz not null default now()
);
create index if not exists studyboard_item_ai_who_idx on public.studyboard_item_ai (who, item, period);
alter table public.studyboard_item_ai enable row level security;
revoke all on table public.studyboard_item_ai from public, anon, authenticated;
revoke all on sequence public.studyboard_item_ai_id_seq from public, anon, authenticated;

-- The fair-use cap: AI jobs for each unlocked item (studyboard_config free_runs {"itemai": n} overrides, 0 to 500)
create or replace function public.studyboard_item_ai_cap() returns int
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((select case when jsonb_typeof(c.value -> 'itemai') = 'number' and (c.value ->> 'itemai')::numeric between 0 and 500
                               then (c.value ->> 'itemai')::int end
                   from public.studyboard_config c where c.key = 'free_runs'), 40)
$$;

-- Called by the AI server with the student's token, before a free job runs on p_item.
-- {"ok": true, "pro": true} | {"ok": true, "left": n} | {"ok": false, "why": "signin" | "locked" | "cap"}
create or replace function public.studyboard_take_item_ai(p_item text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare u uuid := auth.uid(); w text; it text := left(btrim(coalesce(p_item, '')), 200); p text := public.studyboard_run_period('term');
        used int; cap int := public.studyboard_item_ai_cap();
begin
  if u is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  if not public.studyboard_paywall() or public.studyboard_is_pro(u) then return jsonb_build_object('ok', true, 'pro', true); end if;
  w := public.studyboard_run_who(u);
  if w is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  -- unlocked: this term's free exam or presentation, or a paper kept by the writing kind
  if it = '' or not exists (select 1 from public.studyboard_free_runs f where f.who = w and f.item = it and not f.refunded
      and ((f.kind in ('forecast', 'talk') and f.period = p) or f.kind = 'writing')) then
    return jsonb_build_object('ok', false, 'why', 'locked');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('sbitemai|' || w || '|' || it, 0));
  select count(*) into used from public.studyboard_item_ai a where a.who = w and a.item = it and a.period = p;
  if used >= cap then return jsonb_build_object('ok', false, 'why', 'cap', 'left', 0, 'cap', cap); end if;
  insert into public.studyboard_item_ai (who, item, period) values (w, it, p);
  return jsonb_build_object('ok', true, 'left', cap - used - 1, 'cap', cap);
end $$;

revoke all on function public.studyboard_item_ai_cap(), public.studyboard_take_item_ai(text) from public, anon, authenticated;
grant execute on function public.studyboard_take_item_ai(text) to authenticated;
