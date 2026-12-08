-- Studyboard: the free plan's "one of each".
--
-- NOT APPLIED. This file is written for review and has not been run on any Supabase project. Run it in the SQL Editor only
-- after the owner approves the free-plan limits below. It goes on top of supabase-plans.sql and supabase-free-runs.sql (both
-- already applied in production: studyboard_free_runs, studyboard_take_run and the other free-run functions are live, with
-- 'present' at 1 a term and no reuse). Safe to run again.
--
-- What it changes on the server (the app side is src/js/10-plan.js: RUN_RULES, PLAN.unlocked; and src/js/99-present.js):
--   1. studyboard_run_rules() gains one kind and changes two:
--        'present' 1 a term (FREE_PRESENTATIONS in 10-plan.js), reuse -1 (was 0): the term's free talk. It's taken when the
--                  talk's first run that counts is saved (its item is the talk's task id, or the presentation's own id when it
--                  has no task), and that item opens again for free all term, so the claimed talk never takes a second use. That
--                  talk gets every Rehearse tool and unlimited runs until the day after its due date (REHEARSE_GRACE_DAYS 1), a
--                  later due date followed by at most 14 days past the one at the claim (REHEARSE_EXTEND_MAX_DAYS). Other talks
--                  keep timing, the slide plan, the Ready card and booking free (REHEARSE_FREE_BASICS). A friend joining a
--                  rehearsal, or the Phone Remote, takes none. studyboard_config free_runs {"present": n} changes the count.
--        'week'    1 a month: Autopilot's Fix My Week, after the two free weeks
--        'lecture' 2 a month (was 1 every two weeks): Capture This Class
--      The term's free exam is the existing 'forecast' kind (one exam a term, reused all term) and the term's free paper is the
--      existing 'writing' kind (one paper a term, kept for good), so they need no change here. tests/free-runs.test.js reads the
--      rules from this file when it is present, so the app and this file have to agree.
--   2. studyboard_present_claims: the free talk's claim {term, taskId, presentationId, claimedAt, dueAtClaim} and the slide swaps
--      the student said were the same talk ({swapAt, overlap, answeredSame}), with studyboard_record_present_claim(...) to write
--      it. It only accepts a claim whose item has this term's 'present' free use. The app keeps the same record in the account's
--      settings (presClaims, 99-present.js); the call that sends it here is not written yet.
--
-- No Studyboard AI Pro for free students outside the 2-week trial (owner decision): an unlocked exam, paper or presentation
-- unlocks the Pro tools, not the paid server AI, so there is no per-item AI count here.

-- 1. The rules (the same list as supabase-free-runs.sql, with 'week' added and 'lecture' at 2 a month)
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
      ('present',  1, 'term',  false, -1),
      ('link',     1, 'term',  false,  0),
      ('pdfedit',  1, 'term',  false, -2),
      ('writing',  1, 'term',  false, -2),
      ('photo',    3, 'month', false,  0),
      ('smart',    1, 'ever',  false,  0),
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

-- 2. Rehearse's free talk: the claim and its slide swaps (audit only; the count itself is the 'present' row in studyboard_free_runs)
create table if not exists public.studyboard_present_claims (
  who             text not null check (char_length(who) between 1 and 80),
  term            text not null check (char_length(term) between 1 and 20),
  task_id         text not null default '' check (char_length(task_id) <= 200),
  presentation_id text not null check (char_length(presentation_id) between 1 and 200),
  claimed_at      timestamptz not null default now(),
  due_at_claim    date,
  swaps           jsonb not null default '[]'::jsonb check (jsonb_typeof(swaps) = 'array' and jsonb_array_length(swaps) <= 20),
  primary key (who, term, presentation_id)
);
alter table public.studyboard_present_claims enable row level security;
revoke all on table public.studyboard_present_claims from public, anon, authenticated;

-- Records (or updates the swaps of) this term's free talk. false when there's no 'present' free use on its item this term.
create or replace function public.studyboard_record_present_claim(p_task text, p_presentation text, p_due date, p_swaps jsonb)
returns boolean
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare u uuid := auth.uid(); w text; p text := public.studyboard_run_period('term');
        it text := left(btrim(coalesce(nullif(p_task, ''), p_presentation, '')), 200);
begin
  if u is null then return false; end if;
  w := public.studyboard_run_who(u);
  if w is null or it = '' or coalesce(p_presentation, '') = '' then return false; end if;
  if not exists (select 1 from public.studyboard_free_runs f where f.who = w and f.kind = 'present' and f.period = p and f.item = it and not f.refunded) then
    return false;
  end if;
  insert into public.studyboard_present_claims (who, term, task_id, presentation_id, due_at_claim, swaps)
    values (w, p, left(coalesce(p_task, ''), 200), left(p_presentation, 200), p_due,
            case when jsonb_typeof(p_swaps) = 'array' and jsonb_array_length(p_swaps) <= 20 then p_swaps else '[]'::jsonb end)
  on conflict (who, term, presentation_id) do update
    set swaps = case when jsonb_typeof(excluded.swaps) = 'array' then excluded.swaps else public.studyboard_present_claims.swaps end;
  return true;
end $$;
revoke all on function public.studyboard_record_present_claim(text, text, date, jsonb) from public, anon, authenticated;
grant execute on function public.studyboard_record_present_claim(text, text, date, jsonb) to authenticated;
