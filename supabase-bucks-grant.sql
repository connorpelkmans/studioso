-- Studyboard Bucks for the owner: give or take Bucks, and look one account up, from the Supabase SQL Editor. Safe to run again.
-- Needs supabase-credits.sql first (the balances, the ledger and credits_move).
--
--   select public.studyboard_grant_bucks('friend@example.com', 300, 'contest prize');   -- give 300 Bucks
--   select public.studyboard_grant_bucks('friend@example.com', -50, 'mistake');         -- take 50 back (never below 0)
--   select * from public.studyboard_bucks_of('friend@example.com');                     -- balance and the last 20 changes
--
-- Who can run these: only you, in the SQL Editor (or psql with the database password). Three locks:
--   1. No role the app or its servers use may execute them: anon, authenticated and service_role have no EXECUTE.
--   2. Inside, every request that comes in through the API (PostgREST connects as "authenticator" and carries JWT claims) is
--      refused, whatever role it claims, service_role included. So even a leaked service-role key can't give anyone Bucks.
--   3. They run as the owner (security definer) with an empty search_path, so nothing a user creates can stand in for a table or function.
-- Every change is written to studyboard_credit_ledger with "owner grant" or "owner take", the note, and who ran it.

-- the SQL Editor or psql only: not an API request, not any app role
create or replace function public.bucks_editor_only() returns void
language plpgsql stable set search_path = '' as $$
begin
  if nullif(current_setting('request.jwt.claims', true), '') is not null
     or nullif(current_setting('request.jwt.claim.role', true), '') is not null
     or session_user::text in ('authenticator', 'anon', 'authenticated', 'service_role')
     or current_user::text in ('anon', 'authenticated', 'service_role') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
end $$;

create or replace function public.studyboard_grant_bucks(p_email text, p_amount integer, p_note text default null) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare uid uuid; cur integer; b integer; who text := session_user::text;
begin
  perform public.bucks_editor_only();
  if p_amount is null or p_amount = 0 or abs(p_amount) > 100000 then return 'Give an amount between -100000 and 100000 (not 0)'; end if;
  select u.id into uid from auth.users u where lower(u.email) = lower(trim(coalesce(p_email, '')));
  if not found then return 'No account has that email'; end if;
  -- one change at a time per account, so two grants at once can't both read the old balance
  perform pg_advisory_xact_lock(hashtext('studyboard_bucks:' || uid::text));
  select coalesce((select balance from public.studyboard_credit_balances where user_id = uid for update), 0) into cur;
  if p_amount < 0 and cur + p_amount < 0 then
    return trim(p_email) || ' has only ' || cur || ' Bucks: take at most ' || cur;
  end if;
  b := public.credits_move(uid, p_amount,
    (case when p_amount > 0 then 'owner grant' else 'owner take' end) || ' by ' || left(who, 40) || ': ' || coalesce(left(p_note, 150), ''),
    'owner:' || uid::text || ':' || gen_random_uuid()::text);
  return trim(p_email) || ' now has ' || b || ' Bucks (' || (case when p_amount > 0 then '+' else '' end) || p_amount || ')';
end $$;

create or replace function public.studyboard_bucks_of(p_email text)
returns table (email text, balance integer, at timestamptz, change integer, balance_after integer, reason text)
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid; bal integer;
begin
  perform public.bucks_editor_only();
  select u.id into uid from auth.users u where lower(u.email) = lower(trim(coalesce(p_email, '')));
  if not found then raise exception 'No account has that email'; end if;
  select coalesce((select cb.balance from public.studyboard_credit_balances cb where cb.user_id = uid), 0) into bal;
  return query
    select trim(p_email), bal, l.created_at, l.delta, l.balance_after, l.reason
    from public.studyboard_credit_ledger l where l.user_id = uid order by l.created_at desc limit 20;
  if not found then return query select trim(p_email), bal, null::timestamptz, null::integer, null::integer, 'no changes yet'::text; end if;
end $$;

-- Who can run what: nobody but the owner (postgres, the SQL Editor). Supabase grants new functions to anon, authenticated and
-- service_role by default, so all three are revoked by name, as well as public.
revoke all on function public.bucks_editor_only() from public, anon, authenticated, service_role;
revoke all on function public.studyboard_grant_bucks(text, integer, text) from public, anon, authenticated, service_role;
revoke all on function public.studyboard_bucks_of(text) from public, anon, authenticated, service_role;

-- The older studyboard_grant_credits (same Bucks, from supabase-credits.sql) gets the same locks
revoke all on function public.studyboard_grant_credits(text, integer, text) from public, anon, authenticated, service_role;
create or replace function public.studyboard_grant_credits(p_email text, p_amount integer, p_note text default null) returns text
language plpgsql volatile security definer set search_path = '' as $$
begin
  perform public.bucks_editor_only();
  return public.studyboard_grant_bucks(p_email, p_amount, p_note);
end $$;
revoke all on function public.studyboard_grant_credits(text, integer, text) from public, anon, authenticated, service_role;
