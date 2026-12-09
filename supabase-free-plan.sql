-- Studyboard: the free plan's "one of each".
--
-- APPLIED to production on 2026-12-09 (with supabase-lean.sql's updated studyboard_delete_user_data). Notes below that say "not applied" are
-- from before then.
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
--      it and studyboard_present_claims_mine() to read this term's back. It only accepts a claim whose item has this term's
--      'present' free use, and it binds the item to its presentation: the 'present' count is kept against the item (the talk's
--      task id) and reopens all term, so another presentation on the same task (one answered "It's a Different Talk", say)
--      would look like the same free talk to studyboard_take_run; here it is refused ('bound', with the presentation that holds
--      it). The swaps only grow. The claim needs a due date in this term; the first claim's claimed_at (the server's clock)
--      and due_at_claim are kept and never moved by later calls; a later due date moves the window only 14 days past
--      due_at_claim (REHEARSE_EXTEND_MAX_DAYS), and the window's end (plus REHEARSE_GRACE_DAYS) and the server's clock go back
--      to the app, which checks the window by them, not by its synced settings or the device's clock. The app keeps the same record in the account's settings (presClaims, 99-present.js) and sends
--      it here when a signed-in free student claims the talk and on each "Yes, Same Talk" swap; on sign-in (a new device) it
--      reads the claim back, so a second device can't claim a second free talk. While this file isn't applied the calls fail
--      ("function not found") and the app keeps its own record, trying again later.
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

-- 2. Rehearse's free talk: the claim and its slide swaps (the count itself is the 'present' row in studyboard_free_runs)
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
-- the account that wrote it (row level security: a signed-in person reads their own rows, and nothing else), and the due date
-- now as the server follows it (due_now: a later one only up to 14 days past due_at_claim, REHEARSE_EXTEND_MAX_DAYS)
alter table public.studyboard_present_claims add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.studyboard_present_claims add column if not exists due_now date;
create index if not exists studyboard_present_claims_item_idx on public.studyboard_present_claims (who, term, (coalesce(nullif(task_id, ''), presentation_id)));
alter table public.studyboard_present_claims enable row level security;
revoke all on table public.studyboard_present_claims from public, anon, authenticated;
grant select on table public.studyboard_present_claims to authenticated;
drop policy if exists "own present claims" on public.studyboard_present_claims;
create policy "own present claims" on public.studyboard_present_claims for select to authenticated using (user_id = auth.uid());

-- A claim as the app reads it. The window's end is the server's: due_now plus REHEARSE_GRACE_DAYS (1); "now" is the server's
-- clock (ms), so the app checks the window against the server's day, not the device's.
create or replace function public.studyboard_present_claim_json(c public.studyboard_present_claims) returns jsonb
language sql stable set search_path = public, pg_temp as $$
  select jsonb_build_object('taskId', c.task_id, 'presentationId', c.presentation_id,
    'claimedAt', floor(extract(epoch from c.claimed_at) * 1000)::bigint,
    'dueAtClaim', coalesce(to_char(c.due_at_claim, 'YYYY-MM-DD'), ''),
    'dueNow', coalesce(to_char(coalesce(c.due_now, c.due_at_claim), 'YYYY-MM-DD'), ''),
    'windowEnd', coalesce(to_char(coalesce(c.due_now, c.due_at_claim) + 1, 'YYYY-MM-DD'), ''),
    'swaps', c.swaps)
$$;
revoke all on function public.studyboard_present_claim_json(public.studyboard_present_claims) from public, anon, authenticated;

-- Records (or updates the swaps and due date of) this term's free talk.
-- {"ok": true, "claimedAt", "dueAtClaim", "dueNow", "windowEnd", "swaps", "now"} | {"ok": false, "why": "signin" | "none" | "due" | "bound",
-- "presentationId": the one that holds the item, for "bound"}
-- "none": no 'present' free use on its item this term. "due": no due date, or one outside this term (a free talk needs one: its
-- window ends the day after it). "bound": the item is this term's free talk on another presentation.
-- The first claim wins: claimed_at is the server's clock and due_at_claim the due date then; later calls never move them. A later
-- p_due moves due_now: earlier as it likes, later only up to due_at_claim + 14 days.
drop function if exists public.studyboard_record_present_claim(text, text, date, jsonb);
create function public.studyboard_record_present_claim(p_task text, p_presentation text, p_due date, p_swaps jsonb)
returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare u uuid := auth.uid(); w text; p text := public.studyboard_run_period('term'); today date := (now() at time zone 'UTC')::date;
        it text := left(btrim(coalesce(nullif(p_task, ''), p_presentation, '')), 200); other text; row public.studyboard_present_claims;
        sw jsonb := case when jsonb_typeof(p_swaps) = 'array' and jsonb_array_length(p_swaps) <= 20 then p_swaps else '[]'::jsonb end;
begin
  if u is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  w := public.studyboard_run_who(u);
  if w is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  if it = '' or coalesce(p_presentation, '') = '' then return jsonb_build_object('ok', false, 'why', 'none'); end if;
  -- one at a time for this account's free talk (the same lock studyboard_take_run takes for 'present')
  perform pg_advisory_xact_lock(hashtextextended('sbrun|' || w || '|present', 0));
  if not exists (select 1 from public.studyboard_free_runs f where f.who = w and f.kind = 'present' and f.period = p and f.item = it and not f.refunded) then
    return jsonb_build_object('ok', false, 'why', 'none');
  end if;
  select c.presentation_id into other from public.studyboard_present_claims c
    where c.who = w and c.term = p and coalesce(nullif(c.task_id, ''), c.presentation_id) = it and c.presentation_id <> left(p_presentation, 200)
    order by c.claimed_at limit 1;
  if other is not null then return jsonb_build_object('ok', false, 'why', 'bound', 'presentationId', other); end if;
  select * into row from public.studyboard_present_claims c where c.who = w and c.term = p and c.presentation_id = left(p_presentation, 200);
  if not found then
    -- the first claim: it needs a due date, from the day before today (the grace day) to the end of this term
    if p_due is null or p_due < today - 1 or p_due >= public.studyboard_run_ends('term') then
      return jsonb_build_object('ok', false, 'why', 'due');
    end if;
    insert into public.studyboard_present_claims (who, user_id, term, task_id, presentation_id, claimed_at, due_at_claim, due_now, swaps)
      values (w, u, p, left(coalesce(p_task, ''), 200), left(p_presentation, 200), now(), p_due, p_due, sw)
      returning * into row;
  else
    update public.studyboard_present_claims c
       -- the swaps only grow (sending fewer can't win back the "Yes, Same Talk" answers)
       set swaps = case when jsonb_array_length(sw) >= jsonb_array_length(c.swaps) then sw else c.swaps end,
           -- the due date follows: earlier freely, later at most 14 days past the one at the claim; none sent keeps it
           due_now = case when p_due is null then c.due_now
                          when c.due_at_claim is null then p_due
                          when p_due > c.due_at_claim then least(p_due, c.due_at_claim + 14)
                          else p_due end,
           user_id = u
     where c.who = w and c.term = p and c.presentation_id = row.presentation_id
     returning * into row;
  end if;
  return public.studyboard_present_claim_json(row) || jsonb_build_object('ok', true, 'now', floor(extract(epoch from now()) * 1000)::bigint);
end $$;
revoke all on function public.studyboard_record_present_claim(text, text, date, jsonb) from public, anon, authenticated;
grant execute on function public.studyboard_record_present_claim(text, text, date, jsonb) to authenticated;

-- This term's free talks for the signed-in account (any device it signed in on, and an account made again with the same email):
-- {"term": "t:2026-3", "now": ms, "claims": [{"taskId", "presentationId", "claimedAt", "dueAtClaim", "dueNow", "windowEnd", "swaps"}]}.
-- Only claims whose item still has this term's 'present' free use (one given back doesn't count).
create or replace function public.studyboard_present_claims_mine()
returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare u uuid := auth.uid(); w text; p text := public.studyboard_run_period('term');
begin
  if u is null then return jsonb_build_object('signin', true); end if;
  w := public.studyboard_run_who(u);
  if w is null then return jsonb_build_object('signin', true); end if;
  return jsonb_build_object('term', p, 'now', floor(extract(epoch from now()) * 1000)::bigint, 'claims', coalesce((
    select jsonb_agg(public.studyboard_present_claim_json(c) order by c.claimed_at)
      from public.studyboard_present_claims c
     where c.who = w and c.term = p
       and exists (select 1 from public.studyboard_free_runs f where f.who = w and f.kind = 'present' and f.period = p
                     and f.item = coalesce(nullif(c.task_id, ''), c.presentation_id) and not f.refunded)), '[]'::jsonb));
end $$;
revoke all on function public.studyboard_present_claims_mine() from public, anon, authenticated;
grant execute on function public.studyboard_present_claims_mine() to authenticated;
