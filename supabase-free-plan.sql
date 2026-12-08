-- Studyboard: the free plan's "one of each".
--
-- NOT APPLIED. This file is written for review and has not been run on any Supabase project. Run it in the SQL Editor only
-- after the owner approves the free-plan limits below, and after supabase-plans.sql and supabase-free-runs.sql. Safe to run again.
--
-- What it changes on the server (the app side is src/js/10-plan.js: RUN_RULES, PLAN.unlocked):
--   1. studyboard_run_rules() gains two kinds and changes one:
--        'talk'    1 a term, reuse all term: the term's free presentation (every Pro tool for it until its due date)
--        'week'    1 a month: Autopilot's Fix My Week, after the two free weeks
--        'lecture' 2 a month (was 1 every two weeks): Capture This Class
--      The term's free exam is the existing 'forecast' kind (one exam a term, reused all term) and the term's free paper is the
--      existing 'writing' kind (one paper a term, kept for good), so they need no change here. tests/free-runs.test.js reads the
--      rules from this file when it is present, so the app and this file have to agree.
--
-- No Studyboard AI Pro for free students outside the 2-week trial (owner decision): an unlocked exam, paper or presentation
-- unlocks the Pro tools, not the paid server AI, so there is no per-item AI count here.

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
