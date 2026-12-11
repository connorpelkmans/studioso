-- Self-test for supabase-bucks-grant.sql. Changes nothing: it always ends with an error so everything is rolled back.
-- Success reads: BUCKS GRANT SELF-TEST PASSED (n checks). Anything else, especially EXPLOIT SUCCEEDED, means stop and fix.
do $$
declare
  a uuid := gen_random_uuid(); em text := 'bucks-selftest-' || a || '@example.invalid';
  t text; n int := 0; bal int; blocked boolean; cnt int; who text;
  calls text[] := array[
    'select public.studyboard_grant_bucks(''' || em || ''', 500, null)',
    'select public.studyboard_grant_credits(''' || em || ''', 500, null)',
    'select * from public.studyboard_bucks_of(''' || em || ''')',
    'select public.bucks_editor_only()'];
begin
  insert into auth.users (id, email, aud, role, instance_id) values (a, em, 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000');

  -- 1. Nobody the app or its servers act as can give Bucks: a signed-in person, the public key, the service role
  foreach who in array array['authenticated', 'anon', 'service_role'] loop
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', who)::text, true);
    execute 'set local role ' || who;
    foreach t in array calls loop
      blocked := false;
      begin execute t; exception when others then blocked := true; end;
      if not blocked then raise exception 'EXPLOIT SUCCEEDED: % was allowed as %', t, who; end if;
      n := n + 1;
    end loop;
    execute 'reset role';
  end loop;

  -- 2. An API request is refused even when it reaches the function as the owner (claims present, whatever the role)
  perform set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
  blocked := false;
  begin perform public.studyboard_grant_bucks(em, 500, null); exception when others then blocked := true; end;
  if not blocked then raise exception 'EXPLOIT SUCCEEDED: an API request with service-role claims gave Bucks'; end if; n := n + 1;
  perform set_config('request.jwt.claims', '', true);

  select coalesce((select balance from public.studyboard_credit_balances where user_id = a), 0) into bal;
  if bal <> 0 then raise exception 'EXPLOIT SUCCEEDED: a refused call still changed the balance to %', bal; end if; n := n + 1;

  -- 3. From the SQL Editor: give, refuse to go below zero, take, look up
  t := public.studyboard_grant_bucks(em, 300, 'self-test');
  if t not like '%now has 300 Bucks%' then raise exception 'FAILED: grant said %', t; end if; n := n + 1;
  t := public.studyboard_grant_bucks(em, -500, 'too much');
  if t not like '%take at most 300%' then raise exception 'FAILED: taking more than the balance said %', t; end if; n := n + 1;
  select balance into bal from public.studyboard_credit_balances where user_id = a;
  if bal <> 300 then raise exception 'FAILED: a refused take changed the balance to %', bal; end if; n := n + 1;
  t := public.studyboard_grant_bucks(em, -100, 'self-test take');
  if t not like '%now has 200 Bucks%' then raise exception 'FAILED: take said %', t; end if; n := n + 1;
  t := public.studyboard_grant_credits(em, 50, 'old name');
  if t not like '%now has 250 Bucks%' then raise exception 'FAILED: studyboard_grant_credits said %', t; end if; n := n + 1;
  if public.studyboard_grant_bucks(em, 0, null) not like 'Give an amount%' or public.studyboard_grant_bucks(em, 100001, null) not like 'Give an amount%' then
    raise exception 'FAILED: 0 or an amount over 100000 was accepted'; end if; n := n + 1;
  if public.studyboard_grant_bucks('nobody-' || a || '@example.invalid', 5, null) <> 'No account has that email' then raise exception 'FAILED: an unknown email'; end if; n := n + 1;
  select count(*) into cnt from public.studyboard_credit_ledger where user_id = a and (reason like 'owner grant by %' or reason like 'owner take by %');
  if cnt <> 3 then raise exception 'FAILED: % ledger lines, expected 3', cnt; end if; n := n + 1;
  select count(*), max(balance) into cnt, bal from public.studyboard_bucks_of(em);
  if cnt <> 3 or bal <> 250 then raise exception 'FAILED: studyboard_bucks_of gave % rows, balance %', cnt, bal; end if; n := n + 1;

  raise exception 'BUCKS GRANT SELF-TEST PASSED (% checks)', n;
end $$;
