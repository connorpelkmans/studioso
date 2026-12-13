-- Studyboard Pro

do $outer$
begin
  execute $q$
create table public.sbt_log (n serial, name text)
  $q$;
  execute $q$
grant all on public.sbt_log to public
  $q$;
  execute $q$
grant usage on sequence public.sbt_log_n_seq to public
  $q$;
  execute $q$
create function public.sbt_try(q text) returns text language plpgsql as $f$
declare n bigint;
begin execute q; get diagnostics n = row_count; return 'ok:' || n; exception when others then return 'err:' || sqlstate; end $f$
  $q$;
  execute $q$
create function public.sbt_count(q text) returns bigint language plpgsql as $f$
declare n bigint;
begin execute 'select count(*) from (' || q || ') s' into n; return n; exception when others then return -1; end $f$
  $q$;
  execute $q$
create function public.sbt_blocked(r text, name text) returns void language plpgsql as $f$
begin
  if r like 'ok:%' and r <> 'ok:0' then raise exception 'EXPLOIT SUCCEEDED: %', name; end if;
  insert into public.sbt_log (name) values (name);
end $f$
  $q$;
  execute $q$
create function public.sbt_ok(cond boolean, name text) returns void language plpgsql as $f$
begin
  if cond is not true then raise exception 'EXPLOIT SUCCEEDED / CHECK FAILED: %', name; end if;
  insert into public.sbt_log (name) values (name);
end $f$
  $q$;
  execute $q$
grant execute on function public.sbt_try(text), public.sbt_count(text), public.sbt_blocked(text, text), public.sbt_ok(boolean, text) to public
  $q$;
  execute $q$
create function public.sbt_main() returns void language plpgsql as $sbtmain$
declare
  ua uuid := gen_random_uuid();   -- an ordinary free account (the "attacker")
  ub uuid := gen_random_uuid();   -- another account, with a gift from you
  r text; n bigint; f record; t text; msg text;
  tables text[] := array['studyboard_config', 'studyboard_entitlements', 'studyboard_devices', 'studyboard_usage', 'studyboard_billing_customers',
                         'studyboard_billing_events', 'studyboard_pro_grants', 'studyboard_plan_rate', 'studyboard_device_removals', 'studyboard_trial_uses', 'studyboard_trial_blocked_domains',
                         'studyboard_promo_codes', 'studyboard_promo_redemptions', 'studyboard_early_supporters', 'studyboard_early_codes', 'studyboard_founder_themes'];
  secret_tables text[] := array['studyboard_early_supporters', 'studyboard_early_codes', 'studyboard_founder_themes', 'studyboard_promo_codes', 'studyboard_promo_redemptions', 'studyboard_billing_customers', 'studyboard_billing_events', 'studyboard_pro_grants', 'studyboard_plan_rate', 'studyboard_device_removals', 'studyboard_trial_uses', 'studyboard_trial_blocked_domains'];
  allowed_fn text[] := array['studyboard_paywall', 'studyboard_start_trial', 'studyboard_redeem_code', 'studyboard_early_status', 'studyboard_my_early', 'founder_theme_save'];
  gid uuid := gen_random_uuid();
begin
  -- Set-up (as you, the owner)
  insert into auth.users (id, instance_id, aud, role, email, created_at, updated_at)
    values (ua, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'selftest-a-' || ua || '@example.invalid', now(), now()),
           (ub, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'selftest-b-' || ub || '@example.invalid', now(), now());
  insert into public.studyboard_entitlements (user_id) values (ua);
  perform public.studyboard_grant_pro_uid(ub, 365, 'selftest');
  insert into public.studyboard_usage (user_id, data_bytes, file_bytes) values (ub, 111, 222);
  insert into public.studyboard_devices (user_id, device_id, name) values (ub, 'selftest-device-b-1', 'B phone');
  insert into public.studyboard_billing_customers (user_id, stripe_customer_id) values (ub, 'cus_selftest_b');

  -- 1. Signed in as account A
  perform set_config('request.jwt.claims', jsonb_build_object('sub', ua, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  r := public.sbt_try(format('insert into public.studyboard_entitlements (user_id, plan) values (%L, ''pro'')', gen_random_uuid()));
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user inserted an entitlement row'); execute 'set local role authenticated';
  r := public.sbt_try(format('update public.studyboard_entitlements set plan = ''lifetime'' where user_id = %L', ua));
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user upgraded their own plan'); execute 'set local role authenticated';
  r := public.sbt_try(format('update public.studyboard_entitlements set pro_until = now() + interval ''100 years'', trial_until = now() + interval ''100 years'' where user_id = %L', ua));
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user extended their own pro_until / trial_until'); execute 'set local role authenticated';
  r := public.sbt_try(format('update public.studyboard_entitlements set grant_lifetime = true where user_id = %L', ua));
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user set their own grant_lifetime'); execute 'set local role authenticated';
  r := public.sbt_try(format('update public.studyboard_entitlements set plan = ''lifetime'' where user_id = %L', ub));
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user changed another person''s plan'); execute 'set local role authenticated';
  r := public.sbt_try(format('delete from public.studyboard_entitlements where user_id = %L', ub));
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user deleted another person''s entitlement'); execute 'set local role authenticated';
  r := public.sbt_try('delete from public.studyboard_entitlements');
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user deleted entitlement rows'); execute 'set local role authenticated';
  r := public.sbt_try('truncate public.studyboard_entitlements');
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user truncated the entitlements table');
  execute 'set local role authenticated';
  n := public.sbt_count('select 1 from public.studyboard_entitlements where user_id <> ' || quote_literal(ua));
  execute 'reset role'; perform public.sbt_ok(n = 0, 'a signed-in user can read someone else''s plan row (saw ' || n || ')'); execute 'set local role authenticated';
  n := public.sbt_count('select 1 from public.studyboard_entitlements where user_id = ' || quote_literal(ua));
  execute 'reset role'; perform public.sbt_ok(n = 1, 'a signed-in user can read their own plan row');
  perform public.sbt_ok((select plan = 'free' and pro_until is null and trial_until is null and not grant_lifetime and grant_until is null
                           from public.studyboard_entitlements where user_id = ua), 'account A is still free after every attempt');
  perform public.sbt_ok((select grant_until > now() + interval '300 days' from public.studyboard_entitlements where user_id = ub), 'account B''s grant is untouched');

  -- 2. Signed in as account A
  execute 'set local role authenticated';
  r := public.sbt_try('select public.studyboard_grant_pro(''selftest-a-' || ua || '@example.invalid'', 365)');
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user ran studyboard_grant_pro (by email)'); execute 'set local role authenticated';
  r := public.sbt_try(format('select public.studyboard_grant_pro_uid(%L, null)', ua));
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user ran studyboard_grant_pro_uid'); execute 'set local role authenticated';
  r := public.sbt_try(format('select public.studyboard_revoke_pro_uid(%L)', ub));
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user ran studyboard_revoke_pro_uid'); execute 'set local role authenticated';
  r := public.sbt_try('select public.studyboard_revoke_pro(''x@example.com'')');
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user ran studyboard_revoke_pro'); execute 'set local role authenticated';
  r := public.sbt_try(format('select public.studyboard_apply_billing(jsonb_build_object(''event_id'',''evil1'',''family'',''stripe'',''source'',''stripe'',''state'',''active'',''uid_hint'',%L,''trust_hint'',true,''pro_until'',now() + interval ''10 years''))', ua));
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user ran studyboard_apply_billing'); execute 'set local role authenticated';
  r := public.sbt_try('select public.studyboard_plan_rate_hit(''x'', 1, 1)');
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user ran studyboard_plan_rate_hit'); execute 'set local role authenticated';
  r := public.sbt_try(format('select public.plans_welcome_trial(%L)', ua));
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user gave themselves the free week of Pro (plans_welcome_trial)'); execute 'set local role authenticated';
  r := public.sbt_try(format('select public.studyboard_is_pro(%L)', ub));
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user ran studyboard_is_pro for someone else'); execute 'set local role authenticated';
  r := public.sbt_try(format('select public.studyboard_limit(%L, ''devices'')', ub));
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user ran studyboard_limit for someone else'); execute 'set local role authenticated';
  r := public.sbt_try(format('select public.plans_add_usage(%L, -1000000000, -1000000000, -1000000000)', ua));
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user ran plans_add_usage'); execute 'set local role authenticated';
  r := public.sbt_try('select public.studyboard_prune_group_messages()');
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user ran the group message clean-up'); execute 'set local role authenticated';
  r := public.sbt_try('select public.studyboard_prune_billing()');
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user ran the billing clean-up');
  perform set_config('request.jwt.claims', jsonb_build_object('sub', ua, 'role', 'service_role')::text, true);
  execute 'set local role authenticated';
  r := public.sbt_try(format('select public.studyboard_grant_pro_uid(%L, null)', ua));
  execute 'reset role'; perform public.sbt_blocked(r, 'a forged service_role claim ran studyboard_grant_pro_uid');
  perform public.sbt_ok((select not grant_lifetime from public.studyboard_entitlements where user_id = ua), 'account A got no grant from any attempt');
  perform set_config('request.jwt.claims', jsonb_build_object('sub', ua, 'role', 'authenticated')::text, true);
  r := public.sbt_try('select public.plans_deny_clients()');
  perform public.sbt_ok(r like 'err:%', 'the in-function guard refuses an authenticated sign-in');
  perform set_config('request.jwt.claims', jsonb_build_object('role', 'service_role')::text, true);
  r := public.sbt_try('select public.plans_deny_clients()');
  perform public.sbt_ok(r like 'ok:%', 'the in-function guard lets the service role through');
  perform set_config('request.jwt.claims', '', true);
  r := public.sbt_try('select public.plans_deny_clients()');
  perform public.sbt_ok(r like 'ok:%', 'the in-function guard lets the SQL Editor through');

  -- 3. Settings (studyboard_config)
  perform set_config('request.jwt.claims', jsonb_build_object('sub', ua, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  r := public.sbt_try('update public.studyboard_config set value = ''true'' where key = ''paywall''');
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user updated studyboard_config'); execute 'set local role authenticated';
  r := public.sbt_try('insert into public.studyboard_config (key, value) values (''evil'', ''1'')');
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user inserted into studyboard_config'); execute 'set local role authenticated';
  r := public.sbt_try('delete from public.studyboard_config');
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user deleted from studyboard_config'); execute 'set local role anon';
  r := public.sbt_try('update public.studyboard_config set value = ''"https://evil.example"'' where key = ''site_url''');
  execute 'reset role'; perform public.sbt_blocked(r, 'the anon key updated studyboard_config'); execute 'set local role anon';
  r := public.sbt_try('insert into public.studyboard_config (key, value) values (''evil'', ''1'')');
  execute 'reset role'; perform public.sbt_blocked(r, 'the anon key inserted into studyboard_config');
  perform public.sbt_ok(not exists (select 1 from public.studyboard_config where key ~* '(secret|private|password|service_role|signing)'
                                     or value::text ~ '(sk_live|sk_test|rk_live|rk_test|whsec_|PRIVATE KEY|eyJhbGci)'),
                         'studyboard_config holds nothing that looks like a secret');
  r := public.sbt_try('insert into public.studyboard_config (key, value) values (''stripe_secret_key'', ''"x"'')');
  perform public.sbt_ok(r like 'err:%', 'even the owner can''t store a secret-looking key in the public config table');
  r := public.sbt_try('insert into public.studyboard_config (key, value) values (''oops'', ''"sk_live_123"'')');
  perform public.sbt_ok(r like 'err:%', 'even the owner can''t store a secret-looking value in the public config table');
  execute 'set local role anon';
  n := public.sbt_count('select 1 from public.studyboard_config');
  execute 'reset role'; perform public.sbt_ok(n > 0, 'the app can still read the settings (prices and limits)');

  -- 4. Usage, devices and the server-only tables
  perform set_config('request.jwt.claims', jsonb_build_object('sub', ua, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  r := public.sbt_try(format('insert into public.studyboard_usage (user_id, data_bytes) values (%L, 0) on conflict (user_id) do update set data_bytes = 0', ua));
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user wrote their own usage row'); execute 'set local role authenticated';
  r := public.sbt_try(format('update public.studyboard_usage set data_bytes = 0, file_bytes = 0, backup_bytes = 0 where user_id = %L', ub));
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user reset another person''s usage'); execute 'set local role authenticated';
  r := public.sbt_try('delete from public.studyboard_usage');
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user deleted usage rows');
  perform public.sbt_ok((select data_bytes = 111 and file_bytes = 222 from public.studyboard_usage where user_id = ub), 'usage totals are unchanged by every attempt');
  execute 'set local role authenticated';
  n := public.sbt_count('select 1 from public.studyboard_usage where user_id <> ' || quote_literal(ua));
  execute 'reset role'; perform public.sbt_ok(n = 0, 'a signed-in user can read another person''s usage');
  execute 'set local role authenticated';
  r := public.sbt_try(format('insert into public.studyboard_devices (user_id, device_id, name) values (%L, ''selftest-evil-device'', ''x'')', ub));
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user added a device to another account'); execute 'set local role authenticated';
  r := public.sbt_try(format('update public.studyboard_devices set name = ''hacked'' where user_id = %L', ub));
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user renamed another account''s device'); execute 'set local role authenticated';
  r := public.sbt_try(format('update public.studyboard_devices set user_id = %L where user_id = %L', ua, ub));
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user took over another account''s device row'); execute 'set local role authenticated';
  r := public.sbt_try(format('delete from public.studyboard_devices where user_id = %L', ub));
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user deleted another account''s device');
  perform public.sbt_ok((select count(*) = 1 from public.studyboard_devices where user_id = ub), 'account B''s device row is intact');
  execute 'set local role authenticated';
  n := public.sbt_count('select 1 from public.studyboard_devices where user_id <> ' || quote_literal(ua));
  execute 'reset role'; perform public.sbt_ok(n = 0, 'a signed-in user can read another account''s devices');
  foreach t in array secret_tables loop
    execute 'set local role authenticated';
    r := public.sbt_try(format('select * from public.%I', t));
    execute 'reset role'; perform public.sbt_ok(r like 'err:%', 'a signed-in user can read ' || t); execute 'set local role authenticated';
    r := public.sbt_try(format('delete from public.%I', t));
    execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user deleted from ' || t); execute 'set local role anon';
    r := public.sbt_try(format('select * from public.%I', t));
    execute 'reset role'; perform public.sbt_ok(r like 'err:%', 'the anon key can read ' || t);
  end loop;
  execute 'set local role authenticated';
  r := public.sbt_try(format('insert into public.studyboard_pro_grants (user_id, action, forever) values (%L, ''grant'', true)', ua));
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user wrote the grants log');
  execute 'set local role authenticated';
  r := public.sbt_try(format('insert into public.studyboard_billing_customers (user_id, stripe_customer_id) values (%L, ''cus_evil'')', ua));
  execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user linked a Stripe customer to themselves');

  -- 5. The public key alone (not signed in)
  execute 'set local role anon';
  r := public.sbt_try('select * from public.studyboard_entitlements');
  execute 'reset role'; perform public.sbt_ok(r like 'err:%' or r = 'ok:0', 'the anon key can read entitlements'); execute 'set local role anon';
  r := public.sbt_try(format('insert into public.studyboard_entitlements (user_id, plan) values (%L, ''pro'')', ua));
  execute 'reset role'; perform public.sbt_blocked(r, 'the anon key inserted an entitlement'); execute 'set local role anon';
  r := public.sbt_try(format('update public.studyboard_entitlements set plan = ''pro'' where user_id = %L', ua));
  execute 'reset role'; perform public.sbt_blocked(r, 'the anon key updated an entitlement'); execute 'set local role anon';
  r := public.sbt_try('select public.studyboard_start_trial()');
  execute 'reset role'; perform public.sbt_blocked(r, 'the anon key started a trial'); execute 'set local role anon';
  r := public.sbt_try(format('select public.studyboard_grant_pro_uid(%L, null)', ua));
  execute 'reset role'; perform public.sbt_blocked(r, 'the anon key ran studyboard_grant_pro_uid'); execute 'set local role anon';
  r := public.sbt_try('select public.studyboard_paywall()');
  execute 'reset role'; perform public.sbt_ok(r like 'ok:%', 'the app can still ask whether the paywall is on');

  -- 6. Table privileges, function privileges, views, realtime
  foreach t in array tables loop
    perform public.sbt_ok(not has_table_privilege('anon', 'public.' || t, 'insert,update,delete,truncate'), 'anon has write privileges on ' || t);
    perform public.sbt_ok(not has_table_privilege('authenticated', 'public.' || t, 'insert,update,delete,truncate'), 'signed-in users have write privileges on ' || t)
      from (select 1) x where t <> 'studyboard_devices';
    perform public.sbt_ok((select relrowsecurity from pg_class where oid = ('public.' || t)::regclass), 'row level security is off on ' || t);
  end loop;
  perform public.sbt_ok(not has_table_privilege('authenticated', 'public.studyboard_devices', 'truncate'), 'signed-in users can truncate studyboard_devices');
  foreach t in array secret_tables loop
    perform public.sbt_ok(not has_table_privilege('authenticated', 'public.' || t, 'select'), 'signed-in users can select ' || t);
    perform public.sbt_ok(not exists (select 1 from pg_policy where polrelid = ('public.' || t)::regclass), t || ' has a policy (it should have none: service only)');
  end loop;
  perform public.sbt_ok(not exists (select 1 from pg_policy where polrelid = 'public.studyboard_entitlements'::regclass and polcmd <> 'r'),
                         'studyboard_entitlements has a policy that allows writes');
  perform public.sbt_ok(not exists (select 1 from pg_policy where polrelid = 'public.studyboard_usage'::regclass and polcmd <> 'r'), 'studyboard_usage has a policy that allows writes');
  perform public.sbt_ok(not exists (select 1 from pg_policy where polrelid = 'public.studyboard_config'::regclass and polcmd <> 'r'), 'studyboard_config has a policy that allows writes');
  for f in
    select p.oid, p.proname, p.oid::regprocedure as sig, p.prosecdef, p.proconfig, p.proacl, p.proowner
    from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
    where ns.nspname = 'public'
      and (p.proname like 'plans\_%' or p.proname in ('studyboard_is_pro', 'studyboard_limit', 'studyboard_prune_group_messages', 'studyboard_prune_billing', 'studyboard_prune_backups',
           'studyboard_apply_billing', 'studyboard_plan_rate_hit', 'studyboard_grant_pro', 'studyboard_grant_pro_uid', 'studyboard_revoke_pro', 'studyboard_revoke_pro_uid',
           'studyboard_paywall', 'studyboard_start_trial', 'studyboard_make_code', 'studyboard_make_codes', 'studyboard_list_codes', 'studyboard_disable_code',
           'studyboard_revoke_promo', 'studyboard_redeem_code', 'studyboard_early_status', 'studyboard_my_early', 'founder_theme_save', 'studyboard_early_program',
           'studyboard_early_list', 'studyboard_early_add', 'studyboard_early_remove', 'studyboard_founder_themes', 'studyboard_founder_theme_pick', 'studyboard_founder_theme_unpick'))
  loop
    if not (f.proname = any (allowed_fn)) then
      perform public.sbt_ok(not has_function_privilege('anon', f.oid, 'execute'), 'anon can execute ' || f.sig::text);
      perform public.sbt_ok(not has_function_privilege('authenticated', f.oid, 'execute'), 'signed-in users can execute ' || f.sig::text);
      perform public.sbt_ok(not exists (select 1 from aclexplode(coalesce(f.proacl, acldefault('f', f.proowner))) a where a.grantee = 0 and a.privilege_type = 'EXECUTE'),
                             'PUBLIC can execute ' || f.sig::text);
    end if;
    if f.prosecdef then
      perform public.sbt_ok(exists (select 1 from unnest(coalesce(f.proconfig, '{}')) c where c like 'search_path=%'), f.sig::text || ' is SECURITY DEFINER without a fixed search_path');
    end if;
  end loop;
  perform public.sbt_ok(not has_function_privilege('anon', 'public.studyboard_start_trial()', 'execute'), 'anon can start a trial');
  perform public.sbt_ok(has_function_privilege('authenticated', 'public.studyboard_start_trial()', 'execute'), 'signed-in users can still start a trial (the app needs this)');
  perform public.sbt_ok((select count(*) = 1 from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace where ns.nspname = 'public' and p.proname = 'studyboard_grant_pro'),
                         'studyboard_grant_pro has a leftover older version (overload)');
  perform public.sbt_ok(not exists (select 1 from pg_depend d join pg_rewrite w on w.oid = d.objid join pg_class v on v.oid = w.ev_class
                                    where d.classid = 'pg_rewrite'::regclass and d.refobjid in (select ('public.' || x)::regclass from unnest(tables) x) and v.relkind in ('v', 'm') and v.oid <> d.refobjid),
                         'a view or materialized view exposes one of the plan tables');
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    perform public.sbt_ok(not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = any (tables)),
                           'a plan table is published over Realtime');
  end if;

  -- 7. The limits cannot be walked around (the paywall is switched on for this test only)
  update public.studyboard_config set value = 'true' where key = 'paywall';
  update public.studyboard_config set value = '{"free": {"devices": 2, "fileMB": 1, "dataMB": 1, "groupMembers": 3, "groupMsgDays": 60, "cloudBackupDays": 0},
                                                "pro":  {"devices": null, "fileMB": 10, "dataMB": 5, "groupMembers": 100, "groupMsgDays": null, "cloudBackupDays": 30, "backupMB": 3}}'::jsonb where key = 'limits';
  perform set_config('request.jwt.claims', jsonb_build_object('sub', ua, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  r := public.sbt_try(format('insert into public.studyboard_devices (user_id, device_id, name) values (%L, ''selftest-dev-a-1'', ''1'')', ua)); perform public.sbt_ok(r = 'ok:1', 'free device 1 is allowed');
  r := public.sbt_try(format('insert into public.studyboard_devices (user_id, device_id, name) values (%L, ''selftest-dev-a-2'', ''2'')', ua)); perform public.sbt_ok(r = 'ok:1', 'free device 2 is allowed');
  r := public.sbt_try(format('insert into public.studyboard_devices (user_id, device_id, name) values (%L, ''selftest-dev-a-3'', ''3'')', ua));
  perform public.sbt_blocked(r, 'a free account added a 3rd device');
  r := public.sbt_try(format('insert into public.studyboard_devices (user_id, device_id, name) values (%L, ''selftest-dev-a-1'', ''again'') on conflict (user_id, device_id) do update set last_seen = now()', ua));
  perform public.sbt_ok(r = 'ok:1', 'a known device can sign in again');
  for n in 1..4 loop
    r := public.sbt_try(format('delete from public.studyboard_devices where user_id = %L and device_id = ''selftest-dev-a-2''', ua)); perform public.sbt_ok(r = 'ok:1', 'a device can be removed');
    r := public.sbt_try(format('insert into public.studyboard_devices (user_id, device_id, name) values (%L, ''selftest-dev-a-2'', ''2'')', ua));
    if n < 4 then perform public.sbt_ok(r = 'ok:1', 'swapping a device works a few times'); end if;
  end loop;
  perform public.sbt_blocked(r, 'a free account swapped devices without end (churn limit)');
  execute 'reset role';
  perform public.sbt_ok((select count(*) <= 2 from public.studyboard_devices where user_id = ua), 'a free account ended up with more than 2 devices');

  execute 'set local role authenticated';
  r := public.sbt_try(format('insert into public.items (user_id, kind, id, data) values (%L, ''task'', ''t1'', jsonb_build_object(''x'', repeat(''a'', 600000)))', ua));
  perform public.sbt_ok(r = 'ok:1', 'a free account can store some data');
  r := public.sbt_try(format('insert into public.items (user_id, kind, id, data) values (%L, ''task'', ''t2'', jsonb_build_object(''x'', repeat(''a'', 600000)))', ua));
  perform public.sbt_blocked(r, 'a free account went over the synced data limit');
  r := public.sbt_try(format('update public.items set data = jsonb_build_object(''x'', repeat(''a'', 1200000)) where user_id = %L and id = ''t1''', ua));
  perform public.sbt_blocked(r, 'a free account grew an item past the synced data limit');
  r := public.sbt_try(format('insert into public.items (user_id, kind, id, data) values (%L, ''backup'', ''b1'', jsonb_build_object(''x'', ''small''))', ua));
  perform public.sbt_blocked(r, 'a free account wrote an online backup');
  r := public.sbt_try(format('update public.items set kind = ''backup'' where user_id = %L and id = ''t1''', ua));
  perform public.sbt_blocked(r, 'a free account turned an item into an online backup');
  execute 'reset role';
  perform public.sbt_ok((select data_bytes = (select coalesce(sum(octet_length(data::text)) filter (where kind <> 'backup'), 0) from public.items where user_id = ua)
                                and backup_bytes = (select coalesce(sum(octet_length(data::text)) filter (where kind = 'backup'), 0) from public.items where user_id = ua)
                         from public.studyboard_usage where user_id = ua), 'the usage totals match the real data after kind changes');
  -- The reserve: the last dataReserveMB is kept for the planner (pictures inside items and Recently Deleted stop first)
  update public.studyboard_config set value = jsonb_set(jsonb_set(value, '{free,dataMB}', '2'), '{free,dataReserveMB}', '1') where key = 'limits';
  delete from public.items where user_id = ua and id <> 't1';   -- t1 (about 0.6 MB of text) stays
  execute 'set local role authenticated';
  r := public.sbt_try(format('insert into public.items (user_id, kind, id, data) values (%L, ''note'', ''rn1'', jsonb_build_object(''text'', ''hi'', ''pic'', ''data:image/png;base64,'' || repeat(''QUJD'', 75000)))', ua));
  perform public.sbt_ok(r = 'ok:1', 'a picture inside a note syncs while the account is outside the reserve (got ' || r || ')');
  r := public.sbt_try(format('insert into public.items (user_id, kind, id, data) values (%L, ''note'', ''rn2'', jsonb_build_object(''text'', ''hi'', ''pic'', ''data:image/png;base64,'' || repeat(''QUJD'', 75000)))', ua));
  perform public.sbt_blocked(r, 'a picture inside a note went into the reserve kept for the planner');
  r := public.sbt_try(format('insert into public.items (user_id, kind, id, data) values (%L, ''trash'', ''rt1'', jsonb_build_object(''x'', repeat(''a'', 300000)))', ua));
  perform public.sbt_blocked(r, 'Recently Deleted went into the reserve kept for the planner');
  r := public.sbt_try(format('insert into public.items (user_id, kind, id, data) values (%L, ''task'', ''rt2'', jsonb_build_object(''title'', repeat(''a'', 300000)))', ua));
  perform public.sbt_ok(r = 'ok:1', 'a task can use the reserve (got ' || r || ')');
  r := public.sbt_try(format('update public.items set data = data || jsonb_build_object(''text'', repeat(''b'', 5000)) where user_id = %L and id = ''rn1''', ua));
  perform public.sbt_ok(r = 'ok:1', 'typing in a note that already has a picture still syncs inside the reserve (got ' || r || ')');
  r := public.sbt_try(format('update public.items set data = data || jsonb_build_object(''pic2'', ''data:image/jpeg;base64,'' || repeat(''QUJD'', 1000)) where user_id = %L and id = ''rn1''', ua));
  perform public.sbt_blocked(r, 'a note added a picture inside the reserve');
  r := public.sbt_try(format('update public.items set data = data - ''pic'' where user_id = %L and id = ''rn1''', ua));
  perform public.sbt_ok(r = 'ok:1', 'taking a picture out of a note is always fine (got ' || r || ')');
  r := public.sbt_try(format('insert into public.items (user_id, kind, id, data) values (%L, ''task'', ''rt3'', jsonb_build_object(''title'', repeat(''a'', 1200000)))', ua));
  perform public.sbt_blocked(r, 'a task went over the synced data limit through the reserve');
  execute 'reset role';
  perform public.sbt_ok(public.plans_media_bytes('{"a": "data:image/png;base64,QUJD", "b": "plain data: text"}') = octet_length('data:image/png;base64,QUJD'),
                        'pictures inside an item are measured exactly');
  perform public.sbt_ok((select data_bytes = (select coalesce(sum(octet_length(data::text)) filter (where kind <> 'backup'), 0) from public.items where user_id = ua)
                         from public.studyboard_usage where user_id = ua), 'the usage totals match the real data after the reserve tests');
  delete from public.items where user_id = ua and id <> 't1';
  update public.studyboard_config set value = jsonb_set(value #- '{free,dataReserveMB}', '{free,dataMB}', '1') where key = 'limits';
  perform set_config('request.jwt.claims', '', true);
  insert into storage.objects (bucket_id, name, metadata) values ('studioso-files', ua || '/one.bin', '{"size": 600000}');
  begin
    insert into storage.objects (bucket_id, name, metadata) values ('studioso-files', ua || '/two.bin', '{"size": 600000}');
    raise exception 'EXPLOIT SUCCEEDED: a free account went over the file storage limit' using errcode = 'XX999';
  exception when sqlstate 'P0001' then insert into public.sbt_log (name) values ('a free account went over the file storage limit (refused)');
  end;
  update public.studyboard_config set value = 'false' where key = 'paywall';
  begin
    insert into storage.objects (bucket_id, name, metadata) values ('studioso-files', ua || '/three.bin', '{"size": 600000}');
    raise exception 'EXPLOIT SUCCEEDED: a free account went over the file storage limit with the paywall off' using errcode = 'XX999';
  exception when sqlstate 'P0001' then insert into public.sbt_log (name) values ('the file storage limit holds with the paywall off (refused)');
  end;
  update public.studyboard_config set value = 'true' where key = 'paywall';
  begin
    insert into storage.objects (bucket_id, name, metadata) values ('studioso-files', 'no-owner-folder/x.bin', '{"size": 10}');
    raise exception 'EXPLOIT SUCCEEDED: a file outside any account folder was accepted' using errcode = 'XX999';
  exception when sqlstate 'P0001' then insert into public.sbt_log (name) values ('a file outside any account folder is refused');
  end;
  insert into public.study_groups (id, owner_id, name, invite_code) values (gid, ua, 'selftest', 'TST-' || substr(gid::text, 1, 3));
  insert into public.group_members (group_id, user_id) values (gid, ua);
  insert into auth.users (id, instance_id, aud, role, email) select u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'selftest-m-' || u || '@example.invalid'
    from (select gen_random_uuid() u from generate_series(1, 3)) g;
  r := 'ok';
  for f in select id from auth.users where email like 'selftest-m-%' order by id loop
    begin
      insert into public.group_members (group_id, user_id) values (gid, f.id);
    exception when sqlstate 'P0001' then r := 'blocked';
    end;
  end loop;
  perform public.sbt_ok(r = 'blocked' and (select count(*) = 3 from public.group_members where group_id = gid), 'a free group has more than 3 members');
  perform public.sbt_ok(not public.studyboard_is_pro(ua), 'account A is wrongly Pro');
  perform public.studyboard_grant_pro_uid(ua, 30, 'selftest');
  perform public.sbt_ok(public.studyboard_is_pro(ua) and public.studyboard_limit(ua, 'dataMB') = 5, 'a grant should make the account Pro');
  perform set_config('request.jwt.claims', jsonb_build_object('sub', ua, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  r := public.sbt_try(format('insert into public.items (user_id, kind, id, data) values (%L, ''backup'', ''b1'', jsonb_build_object(''x'', repeat(''a'', 2000000)))', ua));
  execute 'reset role'; perform public.sbt_ok(r = 'ok:1', 'a Pro account can keep an online backup (got ' || r || ')'); execute 'set local role authenticated';
  r := public.sbt_try(format('insert into public.items (user_id, kind, id, data) values (%L, ''backup'', ''b2'', jsonb_build_object(''x'', repeat(''a'', 2000000)))', ua));
  execute 'reset role'; perform public.sbt_blocked(r, 'a Pro account used backup rows as unlimited storage');
  perform set_config('request.jwt.claims', '', true);
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'items' and column_name = 'updated_at') then
    if exists (select 1 from pg_trigger where tgrelid = 'public.items'::regclass and tgname = 'lean_items_touch') then execute 'alter table public.items disable trigger lean_items_touch'; end if;
    update public.items set updated_at = now() - interval '70 days' where user_id = ua and kind = 'backup';
    perform public.sbt_ok(public.studyboard_prune_backups() = 0, 'backups are kept for 30 days after the plan last changed');
    update public.studyboard_entitlements set updated_at = now() - interval '40 days' where user_id = ua;
    if exists (select 1 from pg_trigger where tgrelid = 'public.items'::regclass and tgname = 'lean_items_touch') then execute 'alter table public.items enable trigger lean_items_touch'; end if;
    perform public.sbt_ok(public.studyboard_prune_backups() = 1, 'backups past the Pro window (30 days plus 30 days of grace) are removed');
  end if;
  perform public.studyboard_revoke_pro_uid(ua, 'selftest');
  perform public.sbt_ok(not public.studyboard_is_pro(ua), 'revoking a grant should end Pro');
  perform public.sbt_ok((select count(*) >= 3 from public.studyboard_pro_grants where user_id = ua or user_id = ub), 'grants and revokes are written to the log');

  -- 8. Payments: replays, order, mixed sources, grants
  perform public.studyboard_grant_pro_uid(ua, null, 'selftest forever');
  r := public.studyboard_apply_billing(jsonb_build_object('event_id', 'e1', 'family', 'stripe', 'source', 'stripe', 'type', 'customer.subscription.updated', 'state', 'active',
          'uid_hint', ua, 'trust_hint', true, 'customer', 'cus_a', 'pro_until', now() + interval '30 days', 'event_at', now()));
  perform public.sbt_ok(r = 'pro', 'a verified purchase turns Pro on (got ' || r || ')');
  r := public.studyboard_apply_billing(jsonb_build_object('event_id', 'e1', 'family', 'stripe', 'source', 'stripe', 'state', 'active', 'uid_hint', ua, 'trust_hint', true, 'customer', 'cus_a', 'pro_until', now() + interval '99 days'));
  perform public.sbt_ok(r = 'duplicate', 'a replayed event is ignored (got ' || r || ')');
  r := public.studyboard_apply_billing(jsonb_build_object('event_id', 'e0', 'family', 'stripe', 'source', 'stripe', 'type', 'customer.subscription.updated', 'state', 'ended',
          'customer', 'cus_a', 'event_at', now() - interval '1 hour'));
  perform public.sbt_ok(r = 'stale', 'an older event can''t undo a newer one (got ' || r || ')');
  perform public.sbt_ok((select plan = 'pro' and pro_until > now() + interval '25 days' from public.studyboard_entitlements where user_id = ua), 'the stale/replayed events changed nothing');
  r := public.studyboard_apply_billing(jsonb_build_object('event_id', 'e2', 'family', 'stripe', 'source', 'stripe', 'type', 'customer.subscription.deleted', 'state', 'ended', 'customer', 'cus_a', 'event_at', now() + interval '1 minute'));
  perform public.sbt_ok(r = 'ended', 'cancel ends the subscription (got ' || r || ')');
  perform public.sbt_ok(public.studyboard_is_pro(ua), 'a Stripe cancel must not wipe a manual grant');
  perform public.studyboard_revoke_pro_uid(ua, 'selftest');
  perform public.sbt_ok(not public.studyboard_is_pro(ua), 'after the grant is revoked and the subscription ended, the account is free');
  r := public.studyboard_apply_billing(jsonb_build_object('event_id', 'e3', 'family', 'stripe', 'source', 'stripe', 'state', 'active', 'uid_hint', ub, 'customer', 'cus_unknown', 'pro_until', now() + interval '30 days'));
  perform public.sbt_ok(r like 'ignored%', 'an id with no trust is not believed (got ' || r || ')');
  r := public.studyboard_apply_billing(jsonb_build_object('event_id', 'e4', 'family', 'stripe', 'source', 'stripe', 'state', 'active', 'uid_hint', gen_random_uuid(), 'trust_hint', true, 'customer', 'cus_ghost', 'pro_until', now() + interval '30 days'));
  perform public.sbt_ok(r like 'ignored%', 'an id that is not a real account gets nothing (got ' || r || ')');
  r := public.studyboard_apply_billing(jsonb_build_object('event_id', 'e5', 'family', 'stripe', 'source', 'stripe', 'state', 'active', 'uid_hint', ua, 'trust_hint', true, 'customer', 'cus_b', 'pro_until', now() + interval '30 days'));
  perform public.sbt_ok(r like 'rejected%', 'a second Stripe customer can''t be attached to an account (got ' || r || ')');
  r := public.studyboard_apply_billing(jsonb_build_object('event_id', 'e5c', 'family', 'stripe', 'source', 'stripe', 'state', 'active', 'uid_hint', ub, 'trust_hint', true, 'customer', 'cus_a', 'pro_until', now() + interval '30 days'));
  perform public.sbt_ok(r like 'rejected%', 'someone else''s customer id can''t be moved to another account (got ' || r || ')');
  r := public.studyboard_apply_billing(jsonb_build_object('event_id', 'r1', 'family', 'revenuecat', 'source', 'apple', 'state', 'active', 'uid_hint', ub, 'pro_until', now() + interval '60 days', 'fresh', true, 'event_at', now() + interval '2 minutes'));
  perform public.sbt_ok(r = 'pro', 'a store purchase turns Pro on (got ' || r || ')');
  r := public.studyboard_apply_billing(jsonb_build_object('event_id', 'e6', 'family', 'stripe', 'source', 'stripe', 'state', 'ended', 'customer', 'cus_selftest_b', 'event_at', now() + interval '3 minutes'));
  perform public.sbt_ok(r = 'kept other source', 'a Stripe cancel must not end an App Store subscription (got ' || r || ')');
  r := public.studyboard_apply_billing(jsonb_build_object('event_id', 'r2', 'family', 'revenuecat', 'source', 'apple', 'state', 'revoke', 'uid_hint', ub, 'event_at', now() + interval '4 minutes'));
  perform public.sbt_ok(r = 'revoked', 'a refund switches Pro off (got ' || r || ')');
  perform public.sbt_ok((select plan = 'free' from public.studyboard_entitlements where user_id = ub) and public.studyboard_is_pro(ub), 'account B keeps the owner''s grant after a refund of their purchase');
  r := public.studyboard_apply_billing(jsonb_build_object('event_id', 'r3', 'family', 'revenuecat', 'source', 'apple', 'state', 'active', 'uid_hint', ub, 'pro_until', now() + interval '60 days', 'event_at', now() + interval '5 minutes'));
  perform public.sbt_ok(r = 'ignored: revoked', 'a renewal after a refund doesn''t switch Pro back on (got ' || r || ')');
  r := public.studyboard_apply_billing(jsonb_build_object('event_id', 'r4', 'family', 'revenuecat', 'source', 'apple', 'state', 'active', 'uid_hint', ub, 'pro_until', now() + interval '60 days', 'fresh', true, 'event_at', now() + interval '6 minutes'));
  perform public.sbt_ok(r = 'pro', 'a brand new purchase after a refund works (got ' || r || ')');
  r := public.studyboard_apply_billing(jsonb_build_object('event_id', 'r5', 'family', 'revenuecat', 'source', 'apple', 'state', 'lifetime', 'uid_hint', ub, 'fresh', true, 'event_at', now() + interval '7 minutes'));
  r := public.studyboard_apply_billing(jsonb_build_object('event_id', 'r6', 'family', 'revenuecat', 'source', 'apple', 'state', 'ended', 'uid_hint', ub, 'event_at', now() + interval '8 minutes'));
  perform public.sbt_ok(r = 'kept lifetime', 'an ended subscription does not remove paid Pro for good (got ' || r || ')');

  -- 9. Project Tasks (groups.sql 1.13)
  if to_regclass('public.group_tasks') is null then
    raise notice 'Project Tasks tables not found (run supabase-groups.sql, then this test again): section 9 skipped.';
  else
  declare
    uc uuid := gen_random_uuid();   -- not in any group
    ud uuid := gen_random_uuid();   -- an ordinary member
    g1 uuid := gen_random_uuid();   -- group owned by A; members A, B, D
    g2 uuid := gen_random_uuid();   -- another group owned by B (A is not in it)
    l1 uuid; l2 uuid; lcap uuid; lx uuid; t1 uuid; t2 uuid; tx uuid; i int;
    gt_fn text[] := array['create_task_list', 'update_task_list', 'delete_task_list', 'add_group_task', 'update_group_task', 'move_group_task', 'delete_group_task'];
  begin
    perform set_config('request.jwt.claims', '', true);
    insert into auth.users (id, instance_id, aud, role, email, created_at, updated_at)
      values (uc, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'selftest-c-' || uc || '@example.invalid', now(), now()),
             (ud, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'selftest-d-' || ud || '@example.invalid', now(), now());
    insert into public.study_groups (id, owner_id, name, invite_code) values (g1, ua, 'tasks-1', 'TK1-' || substr(g1::text, 1, 3)), (g2, ub, 'tasks-2', 'TK2-' || substr(g2::text, 1, 3));
    insert into public.group_members (group_id, user_id, role) values (g1, ua, 'owner'), (g1, ub, 'member'), (g1, ud, 'member'), (g2, ub, 'owner');

    perform set_config('request.jwt.claims', jsonb_build_object('sub', ua, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    select id into l1 from public.create_task_list(g1, 'BIOL 201 Poster', 'BIOL 201');
    execute 'reset role'; perform public.sbt_ok(l1 is not null, 'a member can create a task list');
    perform set_config('request.jwt.claims', jsonb_build_object('sub', ub, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    select id into t1 from public.add_group_task(l1, 'Draft the intro', ud, current_date + 3, 'two paragraphs', 'high');
    select id into t2 from public.add_group_task(l1, 'Find three figures', null, null, '', null);
    select id into l2 from public.create_task_list(g2, 'Other group list', '');
    select id into tx from public.add_group_task(l2, 'Secret task in another group', null, null, '', null);
    execute 'reset role';
    perform public.sbt_ok(t1 is not null and t2 is not null, 'a member can add tasks (with and without an assignee)');
    perform public.sbt_ok((select created_by = ub and updated_by = ub and position = 1 and status = 'todo' from public.group_tasks where id = t1), 'the server stamps who added the task and where it sits');

    perform set_config('request.jwt.claims', jsonb_build_object('sub', uc, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    n := public.sbt_count('select 1 from public.group_task_lists where group_id = ' || quote_literal(g1));
    execute 'reset role'; perform public.sbt_ok(n = 0, 'a non-member can read a group''s task lists (saw ' || n || ')'); execute 'set local role authenticated';
    n := public.sbt_count('select 1 from public.group_tasks where group_id = ' || quote_literal(g1));
    execute 'reset role'; perform public.sbt_ok(n = 0, 'a non-member can read a group''s tasks (saw ' || n || ')'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.create_task_list(%L, %L, %L)', g1, 'x', ''));
    execute 'reset role'; perform public.sbt_blocked(r, 'a non-member created a task list'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.add_group_task(%L, %L, null, null, %L, null)', l1, 'x', ''));
    execute 'reset role'; perform public.sbt_blocked(r, 'a non-member added a task'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.update_group_task(%L, %L)', t1, '{"status":"done"}'));
    execute 'reset role'; perform public.sbt_blocked(r, 'a non-member changed a task'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.move_group_task(%L, 1)', t2));
    execute 'reset role'; perform public.sbt_blocked(r, 'a non-member reordered a task'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.delete_group_task(%L)', t1));
    execute 'reset role'; perform public.sbt_blocked(r, 'a non-member removed a task'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.update_task_list(%L, %L)', l1, '{"archived":true}'));
    execute 'reset role'; perform public.sbt_blocked(r, 'a non-member archived a list'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.delete_task_list(%L)', l1));
    execute 'reset role'; perform public.sbt_blocked(r, 'a non-member deleted a list');
    perform public.sbt_ok((select count(*) = 2 from public.group_tasks where list_id = l1 and not deleted) and exists (select 1 from public.group_task_lists where id = l1),
                           'the list and its tasks are untouched by the outsider');

    perform set_config('request.jwt.claims', jsonb_build_object('sub', ub, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    r := public.sbt_try(format('insert into public.group_tasks (list_id, group_id, title) values (%L, %L, %L)', l1, g1, 'sneaky'));
    execute 'reset role'; perform public.sbt_blocked(r, 'a member inserted a task directly'); execute 'set local role authenticated';
    r := public.sbt_try(format('update public.group_tasks set title = %L, assignee_id = %L where id = %L', 'pwned', ub, t1));
    execute 'reset role'; perform public.sbt_blocked(r, 'a member edited a task directly'); execute 'set local role authenticated';
    r := public.sbt_try(format('update public.group_tasks set deleted = true where id = %L', t1));
    execute 'reset role'; perform public.sbt_blocked(r, 'a member soft-deleted a task directly'); execute 'set local role authenticated';
    r := public.sbt_try(format('delete from public.group_tasks where id = %L', t1));
    execute 'reset role'; perform public.sbt_blocked(r, 'a member deleted a task directly'); execute 'set local role authenticated';
    r := public.sbt_try(format('insert into public.group_task_lists (group_id, title) values (%L, %L)', g1, 'sneaky'));
    execute 'reset role'; perform public.sbt_blocked(r, 'a member inserted a list directly'); execute 'set local role authenticated';
    r := public.sbt_try(format('update public.group_task_lists set title = %L where id = %L', 'pwned', l1));
    execute 'reset role'; perform public.sbt_blocked(r, 'a member renamed a list directly'); execute 'set local role authenticated';
    r := public.sbt_try(format('delete from public.group_task_lists where id = %L', l1));
    execute 'reset role'; perform public.sbt_blocked(r, 'a member deleted a list directly'); execute 'set local role authenticated';
    r := public.sbt_try('truncate public.group_tasks');
    execute 'reset role'; perform public.sbt_blocked(r, 'a member truncated the tasks table'); execute 'set local role anon';
    r := public.sbt_try('select * from public.group_tasks');
    execute 'reset role'; perform public.sbt_ok(r like 'err:%', 'the anon key can read group tasks'); execute 'set local role anon';
    r := public.sbt_try(format('select public.add_group_task(%L, %L, null, null, %L, null)', l1, 'x', ''));
    execute 'reset role'; perform public.sbt_blocked(r, 'the anon key added a group task');
    perform public.sbt_ok((select title = 'Draft the intro' from public.group_tasks where id = t1), 'direct attempts left the task unchanged');

    execute 'set local role authenticated';
    r := public.sbt_try(format('select public.add_group_task(%L, %L, %L, null, %L, null)', l1, 'for a stranger', uc, ''));
    execute 'reset role'; perform public.sbt_blocked(r, 'a member assigned a new task to a non-member'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.update_group_task(%L, jsonb_build_object(%L, %L))', t2, 'assignee_id', uc));
    execute 'reset role'; perform public.sbt_blocked(r, 'a member assigned an existing task to a non-member'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.update_group_task(%L, jsonb_build_object(%L, %L))', t2, 'assignee_id', ub));
    execute 'reset role'; perform public.sbt_ok(r = 'ok:1', 'anyone can claim an unassigned task (got ' || r || ')');
    perform set_config('request.jwt.claims', jsonb_build_object('sub', ud, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    r := public.sbt_try(format('select public.update_group_task(%L, jsonb_build_object(%L, %L))', t2, 'assignee_id', ud));
    execute 'reset role'; perform public.sbt_blocked(r, 'a member took over a task that was assigned to someone else'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.update_group_task(%L, %L)', t2, '{"assignee_id": null}'));
    execute 'reset role'; perform public.sbt_blocked(r, 'a member unassigned someone else''s task');
    perform public.sbt_ok((select assignee_id = ub from public.group_tasks where id = t2), 'the task is still assigned to B');
    execute 'set local role authenticated';
    r := public.sbt_try(format('select public.update_group_task(%L, %L)', t2, '{"status":"done","notes":"found them"}'));
    execute 'reset role'; perform public.sbt_ok(r = 'ok:1', 'any member can mark a task done (got ' || r || ')');
    perform public.sbt_ok((select status = 'done' and completed_by = ud and completed_at is not null and updated_by = ud from public.group_tasks where id = t2), 'completion is stamped with who and when');
    perform set_config('request.jwt.claims', jsonb_build_object('sub', ua, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    r := public.sbt_try(format('select public.update_group_task(%L, jsonb_build_object(%L, %L, %L, %L))', t2, 'assignee_id', ud, 'status', 'todo'));
    execute 'reset role'; perform public.sbt_ok(r = 'ok:1', 'the group owner can reassign a task (got ' || r || ')');
    perform public.sbt_ok((select assignee_id = ud and completed_at is null and completed_by is null from public.group_tasks where id = t2), 'reopening clears the completion stamp');

    execute 'set local role authenticated';
    r := public.sbt_try(format('select public.update_group_task(%L, %L)', tx, '{"title":"hijacked"}'));
    execute 'reset role'; perform public.sbt_blocked(r, 'a member edited a task in a group they are not in'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.delete_group_task(%L)', tx));
    execute 'reset role'; perform public.sbt_blocked(r, 'a member deleted a task in a group they are not in'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.move_group_task(%L, -1)', tx));
    execute 'reset role'; perform public.sbt_blocked(r, 'a member reordered a task in a group they are not in'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.add_group_task(%L, %L, null, null, %L, null)', l2, 'x', ''));
    execute 'reset role'; perform public.sbt_blocked(r, 'a member added a task to another group''s list'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.delete_task_list(%L)', l2));
    execute 'reset role'; perform public.sbt_blocked(r, 'a member deleted another group''s list');
    perform set_config('request.jwt.claims', '', true);
    r := public.sbt_try(format('insert into public.group_tasks (list_id, group_id, title) values (%L, %L, %L)', l2, g1, 'mismatch'));
    perform public.sbt_ok(r like 'err:%', 'a task can''t sit in a list of a different group');
    r := public.sbt_try(format('insert into public.group_tasks (list_id, group_id, title, assignee_id) values (%L, %L, %L, %L)', l1, g1, 'stranger', uc));
    perform public.sbt_ok(r like 'err:%', 'the database refuses an assignee who is not a member, even from the SQL Editor');
    perform public.sbt_ok((select title = 'Secret task in another group' and not deleted from public.group_tasks where id = tx), 'the other group''s task is untouched');

    perform set_config('request.jwt.claims', jsonb_build_object('sub', ud, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    r := public.sbt_try(format('select public.delete_group_task(%L)', t1));
    execute 'reset role'; perform public.sbt_blocked(r, 'a member who is not the author or the owner removed a task'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.delete_task_list(%L)', l1));
    execute 'reset role'; perform public.sbt_blocked(r, 'a member who is not the creator or the owner deleted a list');
    perform set_config('request.jwt.claims', jsonb_build_object('sub', ub, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    perform public.move_group_task(t2, -1);
    execute 'reset role';
    perform public.sbt_ok((select position from public.group_tasks where id = t2) = 1 and (select position from public.group_tasks where id = t1) = 2, 'a member can move a task up');
    execute 'set local role authenticated';
    r := public.sbt_try(format('select public.delete_group_task(%L)', t1));
    execute 'reset role'; perform public.sbt_ok(r = 'ok:1', 'the author can remove their task (got ' || r || ')');
    perform public.sbt_ok((select deleted from public.group_tasks where id = t1), 'removal is a soft delete');

    execute 'set local role authenticated';
    r := public.sbt_try(format('select public.add_group_task(%L, repeat(%L, 201), null, null, %L, null)', l1, 'x', ''));
    execute 'reset role'; perform public.sbt_blocked(r, 'a task title over 200 characters was accepted'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.add_group_task(%L, %L, null, null, %L, null)', l1, '   ', ''));
    execute 'reset role'; perform public.sbt_blocked(r, 'an empty task title was accepted'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.create_task_list(%L, repeat(%L, 81), %L)', g1, 'x', ''));
    execute 'reset role'; perform public.sbt_blocked(r, 'a list title over 80 characters was accepted'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.add_group_task(%L, %L, null, null, %L, %L)', l1, 'odd priority', '', 'bogus'));
    execute 'reset role'; perform public.sbt_blocked(r, 'an unknown priority was accepted');
    execute 'set local role authenticated';
    perform public.add_group_task(l1, 'long notes', null, null, repeat('n', 5000), null);
    execute 'reset role';
    perform public.sbt_ok((select max(char_length(notes)) <= 1000 from public.group_tasks where list_id = l1), 'notes are capped at 1000 characters');
    perform set_config('request.jwt.claims', '', true);
    insert into public.group_task_lists (group_id, title) values (g1, 'cap list') returning id into lcap;
    insert into public.group_tasks (list_id, group_id, title, position) select lcap, g1, 'bulk ' || x, x from generate_series(1, 200) x;
    perform set_config('request.jwt.claims', jsonb_build_object('sub', ub, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    r := public.sbt_try(format('select public.add_group_task(%L, %L, null, null, %L, null)', lcap, 'one too many', ''));
    execute 'reset role'; perform public.sbt_blocked(r, 'a list took a 201st task');
    perform public.sbt_ok((select count(*) = 200 from public.group_tasks where list_id = lcap), 'a list holds exactly 200 tasks');
    perform set_config('request.jwt.claims', '', true);
    insert into public.group_task_lists (group_id, title) select g1, 'filler ' || x from generate_series(1, 18) x;
    perform set_config('request.jwt.claims', jsonb_build_object('sub', ub, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    r := public.sbt_try(format('select public.create_task_list(%L, %L, %L)', g1, '21st', ''));
    execute 'reset role'; perform public.sbt_blocked(r, 'a group got a 21st active task list'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.update_task_list(%L, %L)', lcap, '{"archived": true}'));
    execute 'reset role'; perform public.sbt_ok(r = 'ok:1', 'a member can archive a list (got ' || r || ')'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.add_group_task(%L, %L, null, null, %L, null)', lcap, 'into archived', ''));
    execute 'reset role'; perform public.sbt_blocked(r, 'a task was added to an archived list'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.create_task_list(%L, %L, %L)', g1, 'after archiving', ''));
    execute 'reset role'; perform public.sbt_ok(r = 'ok:1', 'archiving frees a slot for a new list (got ' || r || ')'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.update_task_list(%L, %L)', lcap, '{"archived": false}'));
    execute 'reset role'; perform public.sbt_blocked(r, 'a restored list pushed the group past 20 active lists');
    perform set_config('request.jwt.claims', '', true);
    insert into public.group_task_lists (group_id, title) values (g2, 'flood list') returning id into lx;
    perform set_config('request.jwt.claims', jsonb_build_object('sub', ub, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    r := 'ok';
    for i in 1..60 loop
      begin
        perform public.add_group_task(lx, 'flood ' || i, null, null, '', null);
      exception when others then r := 'blocked'; exit;
      end;
    end loop;
    execute 'reset role';
    perform public.sbt_ok(r = 'blocked' and (select count(*) < 50 from public.group_tasks where list_id = lx), 'one account added more than 40 tasks in a minute');

    perform set_config('request.jwt.claims', '', true);
    perform public.sbt_ok((select assignee_id = ud from public.group_tasks where id = t2), 'D holds a task before leaving');
    delete from public.group_members where group_id = g1 and user_id = ud;
    perform public.sbt_ok((select assignee_id is null from public.group_tasks where id = t2), 'a task becomes unassigned when its assignee leaves the group');
    if to_regclass('public.group_blocks') is not null
       and exists (select 1 from pg_policy where polrelid = 'public.group_tasks'::regclass and polname = 'gtask member read' and pg_get_expr(polqual, polrelid) like '%group_blocks%') then
      insert into public.group_blocks (blocker_id, blocked_id) values (ua, ub);
      perform set_config('request.jwt.claims', jsonb_build_object('sub', ua, 'role', 'authenticated')::text, true);
      execute 'set local role authenticated';
      n := public.sbt_count('select 1 from public.group_tasks where created_by = ' || quote_literal(ub) || ' and group_id = ' || quote_literal(g1));
      execute 'reset role'; perform public.sbt_ok(n = 0, 'tasks added by someone you blocked are hidden (saw ' || n || ')'); execute 'set local role authenticated';
      n := public.sbt_count('select 1 from public.group_tasks where created_by is distinct from ' || quote_literal(ub) || ' and group_id = ' || quote_literal(g1));
      execute 'reset role'; perform public.sbt_ok(n > 0, 'tasks from everyone else are still visible');
      perform set_config('request.jwt.claims', '', true);
      delete from public.group_blocks where blocker_id = ua;
    else
      raise notice 'supabase-moderation.sql (task rules) is not installed: the blocked-people check was skipped.';
    end if;

    perform public.sbt_ok(not has_table_privilege('anon', 'public.group_tasks', 'select,insert,update,delete,truncate')
                          and not has_table_privilege('anon', 'public.group_task_lists', 'select,insert,update,delete,truncate'), 'anon has privileges on the task tables');
    perform public.sbt_ok(not has_table_privilege('authenticated', 'public.group_tasks', 'insert,update,delete,truncate')
                          and not has_table_privilege('authenticated', 'public.group_task_lists', 'insert,update,delete,truncate'), 'signed-in users have write privileges on the task tables');
    perform public.sbt_ok((select relrowsecurity from pg_class where oid = 'public.group_tasks'::regclass) and (select relrowsecurity from pg_class where oid = 'public.group_task_lists'::regclass),
                          'row level security is off on a task table');
    perform public.sbt_ok(not exists (select 1 from pg_policy where polrelid in ('public.group_tasks'::regclass, 'public.group_task_lists'::regclass) and polcmd <> 'r'), 'a task table has a policy that allows writes');
    for f in
      select p.oid, p.oid::regprocedure as sig, p.proname, p.prosecdef, p.proconfig, p.proacl, p.proowner
      from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
      where ns.nspname = 'public' and (p.proname = any (gt_fn) or p.proname in ('sbg_task_stamp', 'sbg_task_member_left'))
    loop
      perform public.sbt_ok(not has_function_privilege('anon', f.oid, 'execute'), 'anon can execute ' || f.sig::text);
      perform public.sbt_ok(not exists (select 1 from aclexplode(coalesce(f.proacl, acldefault('f', f.proowner))) a where a.grantee = 0 and a.privilege_type = 'EXECUTE'), 'PUBLIC can execute ' || f.sig::text);
      perform public.sbt_ok(f.proname = any (gt_fn) or not has_function_privilege('authenticated', f.oid, 'execute'), 'signed-in users can execute the trigger function ' || f.sig::text);
      perform public.sbt_ok(f.proname <> all (gt_fn) or has_function_privilege('authenticated', f.oid, 'execute'), 'signed-in users can''t execute ' || f.sig::text || ' (the app needs it)');
      perform public.sbt_ok(f.prosecdef and exists (select 1 from unnest(coalesce(f.proconfig, '{}')) c where c like 'search_path=%'), f.sig::text || ' is not SECURITY DEFINER with a fixed search_path');
    end loop;
    perform public.sbt_ok((select count(*) = 9 from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace where ns.nspname = 'public' and (p.proname = any (gt_fn) or p.proname in ('sbg_task_stamp', 'sbg_task_member_left'))),
                          'a task function has a leftover older version (overload) or is missing');
    if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
      perform public.sbt_ok((select count(*) = 2 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename in ('group_tasks', 'group_task_lists')),
                            'the task tables are not published over Realtime (members would not see live updates)');
    end if;
  end;
  end if;

  declare tx uuid := gen_random_uuid(); ty uuid := gen_random_uuid(); em text := 'selftest.trial-' || substr(gen_random_uuid()::text, 1, 8) || '@gmail.com';
  begin
    update public.studyboard_config set value = 'true'::jsonb where key = 'app_trial';
    insert into auth.users (id, instance_id, aud, role, email) values (tx, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', em);
    perform set_config('request.jwt.claims', jsonb_build_object('sub', tx, 'role', 'authenticated')::text, true);
    perform public.studyboard_start_trial();
    perform public.sbt_ok(exists (select 1 from public.studyboard_trial_uses where email_hash = public.plans_email_hash(em)), 'starting a trial is not remembered by email hash');
    perform public.sbt_ok(not exists (select 1 from public.studyboard_trial_uses where email_hash = em or email_hash like '%@%'), 'the trial record holds the email itself');
    if to_regprocedure('public.studyboard_delete_user_data(uuid)') is not null then perform public.studyboard_delete_user_data(tx); end if;
    delete from public.studyboard_entitlements where user_id = tx;
    delete from auth.users where id = tx;
    insert into auth.users (id, instance_id, aud, role, email) values (ty, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', upper(replace(em, '@', '+again@')));
    perform set_config('request.jwt.claims', jsonb_build_object('sub', ty, 'role', 'authenticated')::text, true);
    r := 'ok';
    begin perform public.studyboard_start_trial(); exception when others then r := sqlerrm; end;
    perform public.sbt_ok(r like 'SB_TRIAL_USED%', 'a second free trial was started by deleting the account and signing up again (got ' || r || ')');
    perform set_config('request.jwt.claims', '', true);
  end;

  if to_regclass('public.group_pro') is null then
    raise notice 'Pro groups not found (run supabase-plans.sql again): section 11 skipped.';
  else
  declare
    gp uuid := gen_random_uuid(); gq uuid := gen_random_uuid(); gx uuid; i int; ue uuid := gen_random_uuid(); uf uuid := gen_random_uuid(); ug uuid := gen_random_uuid(); uh uuid := gen_random_uuid();
  begin
    update public.studyboard_config set value = 'true' where key = 'paywall';
    perform set_config('request.jwt.claims', '', true);
    insert into auth.users (id, instance_id, aud, role, email, created_at, updated_at)
      values (ue, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'selftest-e-' || ue || '@example.invalid', now(), now()),
             (uf, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'selftest-f-' || uf || '@example.invalid', now(), now()),
             (ug, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'selftest-g-' || ug || '@example.invalid', now(), now()),
             (uh, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'selftest-h-' || uh || '@example.invalid', now(), now());
    insert into public.study_groups (id, owner_id, name, invite_code) values (gp, ua, 'pro-1', 'PG1-' || substr(gp::text, 1, 3)), (gq, ua, 'pro-2', 'PG2-' || substr(gq::text, 1, 3));
    insert into public.group_members (group_id, user_id, role) values (gp, ua, 'owner'), (gp, ub, 'member'), (gq, ua, 'owner');
    perform public.sbt_ok(not public.plans_group_is_pro(gp), 'a group of a free owner starts as a free group');

    perform set_config('request.jwt.claims', jsonb_build_object('sub', ua, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    r := public.sbt_try(format('select public.group_pro_set(%L, true)', gp));
    execute 'reset role'; perform public.sbt_blocked(r, 'a free account made a Pro group'); execute 'set local role authenticated';
    r := public.sbt_try(format('insert into public.group_pro (group_id, user_id) values (%L, %L)', gp, ua));
    execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user wrote group_pro directly'); execute 'set local role authenticated';
    r := public.sbt_try(format('insert into public.group_pro (group_id, user_id) values (%L, %L)', gq, ub));
    execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user made someone else unlock a group'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.plans_group_is_pro(%L)', gp));
    execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user ran plans_group_is_pro'); execute 'set local role authenticated';
    r := public.sbt_try('select public.plans_badge_tidy()');
    execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user ran plans_badge_tidy'); execute 'set local role authenticated';
    perform public.set_supporter_badge(true);
    execute 'reset role';
    perform public.sbt_ok(not exists (select 1 from public.group_members where user_id = ua and badge), 'a free account turned on the supporter badge');
    execute 'set local role authenticated';
    r := public.sbt_try(format('update public.group_members set badge = true where user_id = %L', ua));
    execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user wrote their badge directly');
    perform public.sbt_ok(not exists (select 1 from public.group_members where user_id = ua and badge), 'the badge is still off');

    perform set_config('request.jwt.claims', jsonb_build_object('sub', ub, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    perform public.group_pro_set(gp, true);
    r := public.sbt_try(format('select public.group_pro_set(%L, true)', gq));
    execute 'reset role'; perform public.sbt_blocked(r, 'unlocked a group they are not in');
    perform public.sbt_ok(public.plans_group_is_pro(gp), 'a Pro member made the group a Pro group');
    perform public.sbt_ok(public.set_supporter_badge(true) is not null, 'set_supporter_badge runs');
    execute 'set local role authenticated';
    n := public.sbt_count(format('select 1 from public.group_pro_status(array[%L, %L]::uuid[]) where active', gp, gq));
    execute 'reset role'; perform public.sbt_ok(n = 1, 'group_pro_status shows only your groups (saw ' || n || ')');
    perform set_config('request.jwt.claims', jsonb_build_object('sub', ue, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    n := public.sbt_count('select 1 from public.group_pro where group_id = ' || quote_literal(gp));
    execute 'reset role'; perform public.sbt_ok(n = 0, 'someone outside the group can read who unlocked it (saw ' || n || ')');
    perform set_config('request.jwt.claims', '', true);
    insert into public.group_members (group_id, user_id, role) values (gp, ug, 'member'), (gp, uh, 'member');
    perform public.sbt_ok((select count(*) from public.group_members where group_id = gp) = 4, 'a Pro group holds more than 3 members');
    r := 'ok'; begin insert into public.group_members (group_id, user_id, role) values (gq, ug, 'member'), (gq, uh, 'member'), (gq, ue, 'member'); exception when others then r := sqlerrm; end;
    perform public.sbt_ok(r like 'This group is full%', 'a free group still stops at 3 members (got ' || r || ')');
    for i in 1..5 loop
      gx := gen_random_uuid();
      insert into public.study_groups (id, owner_id, name, invite_code) values (gx, uf, 'cap-' || i, 'CP' || i || '-' || substr(gx::text, 1, 3));
      insert into public.group_members (group_id, user_id, role) values (gx, uf, 'owner'), (gx, ub, 'member');
      perform set_config('request.jwt.claims', jsonb_build_object('sub', ub, 'role', 'authenticated')::text, true);
      r := 'ok'; begin perform public.group_pro_set(gx, true); exception when others then r := sqlerrm; end;
      perform set_config('request.jwt.claims', '', true);
    end loop;
    perform public.sbt_ok(r like 'SB_PRO_GROUPS_FULL%', 'a 6th Pro group was allowed (got ' || r || ')');
    perform public.sbt_ok((select count(*) from public.group_pro where user_id = ub) = 5, 'one account holds at most 5 Pro groups');
    delete from public.group_members where user_id = ub and group_id = (select p.group_id from public.group_pro p where p.user_id = ub and p.group_id <> gp limit 1);
    gx := gen_random_uuid();
    insert into public.study_groups (id, owner_id, name, invite_code) values (gx, ub, 'cap-own', 'CPO-' || substr(gx::text, 1, 3));
    insert into public.group_members (group_id, user_id, role) values (gx, ub, 'owner');
    perform public.sbt_ok(not public.plans_group_is_pro(gx), 'a Pro owner''s group was Pro without being assigned');
    perform set_config('request.jwt.claims', jsonb_build_object('sub', ub, 'role', 'authenticated')::text, true);
    r := 'ok'; begin perform public.group_pro_set(gx, true); exception when others then r := sqlerrm; end;
    perform set_config('request.jwt.claims', '', true);
    perform public.sbt_ok(r = 'ok' and public.plans_group_is_pro(gx), 'a group left behind still held one of the 5 places (got ' || r || ')');
    update public.studyboard_entitlements set plan = 'free', pro_until = null, trial_until = null, grant_lifetime = false, grant_until = null where user_id = ub;
    perform public.sbt_ok(not public.plans_group_is_pro(gp), 'the group stops being Pro when the member who unlocked it loses Pro');
    perform public.plans_badge_tidy();
    perform public.sbt_ok(not exists (select 1 from public.group_members where user_id = ub and badge), 'a badge outlived Pro');
    perform public.sbt_ok(not has_table_privilege('authenticated', 'public.group_pro', 'insert,update,delete,truncate') and not has_table_privilege('anon', 'public.group_pro', 'select'), 'group_pro is writable by signed-in users or readable by anon');
    perform public.sbt_ok(not has_function_privilege('anon', 'public.group_pro_set(uuid, boolean)', 'execute') and not has_function_privilege('anon', 'public.set_supporter_badge(boolean)', 'execute'), 'anon can run a Pro group function');
    if to_regclass('storage.objects') is not null and exists (select 1 from pg_trigger where tgname = 'plans_group_upload') then
      perform set_config('request.jwt.claims', jsonb_build_object('sub', ua, 'role', 'authenticated')::text, true);
      r := 'ok'; begin insert into storage.objects (bucket_id, name, owner, metadata) values ('studioso-files', ua || '/g/' || gq || '/x.pdf', ua, '{"size": 10}'); raise exception 'SBT_UNDO'; exception when others then r := sqlerrm; end;
      perform public.sbt_ok(r = 'SBT_UNDO', 'a member couldn''t upload to a free group, from their own storage (got ' || r || ')');
      r := 'ok'; begin insert into storage.objects (bucket_id, name, owner, metadata) values ('studioso-files', ub || '/g/' || gp || '/x.pdf', ua, '{"size": 10}'); exception when others then r := sqlerrm; end;
      perform public.sbt_ok(r like 'SB_STORAGE_PATH%', 'a file was put in someone else''s folder (got ' || r || ')');
      perform set_config('request.jwt.claims', '', true);
    end if;
  end;
  end if;

  -- The free week of Pro for new accounts (plans_welcome_trial)
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
  if to_regprocedure('public.plans_welcome_trial(uuid)') is not null then
  declare
    tag text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
    w1 uuid := gen_random_uuid(); w2 uuid := gen_random_uuid(); w3 uuid := gen_random_uuid(); w4 uuid := gen_random_uuid(); w5 uuid := gen_random_uuid();
    tu timestamptz;
  begin
    insert into public.studyboard_config (key, value) values ('welcome_trial', 'true'::jsonb) on conflict (key) do update set value = 'true'::jsonb;
    insert into public.studyboard_config (key, value) values ('welcome_trial_since', to_jsonb(now() - interval '1 minute')) on conflict (key) do update set value = to_jsonb(now() - interval '1 minute');
    insert into public.studyboard_config (key, value) values ('welcome_trial_daily_cap', '1000000'::jsonb) on conflict (key) do update set value = '1000000'::jsonb;
    -- these checks are about the weeks themselves, so they start at sign-up here (prices.trialStart "signup"; nothing in this
    -- self-test is saved). The "setup" rule has its own test: tests/free-weeks-setup.test.js
    update public.studyboard_config set value = value || '{"trialStart": "signup"}'::jsonb where key = 'prices';
    insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, created_at, updated_at)
      values (w1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sbt.welcome.' || tag || '@gmail.com', now(), now(), now());
    select trial_until into tu from public.studyboard_entitlements where user_id = w1;
    perform public.sbt_ok(tu > now() + interval '6 days' and tu < now() + interval '15 days', 'a new confirmed account did not get its free week');
    perform public.sbt_ok(public.studyboard_is_pro(w1), 'the free week does not count as Pro');
    perform public.sbt_ok(not public.studyboard_limits_pro(w1), 'the free week counted for Pro amounts (storage, devices, group size)');
    perform public.sbt_ok(public.studyboard_limit(w1, 'fileMB') = public.studyboard_limit(ua, 'fileMB')
                          and public.studyboard_limit(w1, 'dataMB') = public.studyboard_limit(ua, 'dataMB')
                          and public.studyboard_limit(w1, 'groupMembers') = public.studyboard_limit(ua, 'groupMembers')
                          and coalesce(public.studyboard_limit(w1, 'devices'), -1) = coalesce(public.studyboard_limit(ua, 'devices'), -1)
                          and coalesce(public.studyboard_limit(w1, 'cloudBackupDays'), -1) = coalesce(public.studyboard_limit(ua, 'cloudBackupDays'), -1),
                          'the free week raised a storage, data, device, group or backup limit above the free plan');
    if public.studyboard_paywall() then
      insert into public.studyboard_devices (user_id, device_id, name) values (w1, 'sbt-welcome-dev-1', 'one'), (w1, 'sbt-welcome-dev-2', 'two');
      r := 'ok'; begin insert into public.studyboard_devices (user_id, device_id, name) values (w1, 'sbt-welcome-dev-3', 'three'); exception when others then r := sqlerrm; end;
      perform public.sbt_ok(r like 'SB_DEVICE_LIMIT%', 'the free week synced on more devices than the free plan (got ' || r || ')');
    end if;
    delete from auth.users where id = w1;
    insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, created_at, updated_at)
      values (w2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sbtwelcome' || tag || '+again@gmail.com', now(), now(), now());
    perform public.sbt_ok(not exists (select 1 from public.studyboard_entitlements where user_id = w2 and trial_until is not null), 'deleting the account and signing up again (Gmail dots and +tag) gave a second free week');
    insert into auth.users (id, instance_id, aud, role, email, created_at, updated_at)
      values (w3, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sbt.unconfirmed.' || tag || '@example.org', now(), now());
    perform public.sbt_ok(not exists (select 1 from public.studyboard_entitlements where user_id = w3 and trial_until is not null), 'an unconfirmed email got the free week');
    insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, created_at, updated_at)
      values (w4, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sbt.' || tag || '@mailinator.com', now(), now(), now());
    perform public.sbt_ok(not exists (select 1 from public.studyboard_entitlements where user_id = w4 and trial_until is not null), 'a throw-away mail address got the free week');
    perform set_config('request.jwt.claims', jsonb_build_object('sub', w3, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    r := public.sbt_try(format('select public.plans_welcome_trial(%L)', w3));
    execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user granted their own free week');
    perform set_config('request.jwt.claims', '', true);
    insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, created_at, updated_at)
      values (w5, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sbt.first.' || tag || '@example.org', now(), now(), now());
    select trial_until into tu from public.studyboard_entitlements where user_id = w5;
    update auth.users set email = 'sbt.second.' || tag || '@example.org', email_confirmed_at = now() where id = w5;
    perform public.sbt_ok((select trial_until = tu from public.studyboard_entitlements where user_id = w5), 'changing the email gave the account another free week');
  end;
  end if;

  declare
    p1 uuid := gen_random_uuid(); p2 uuid := gen_random_uuid(); p3 uuid := gen_random_uuid();
    cm text; cf text; j jsonb; u timestamptz; k int;
  begin
    perform set_config('request.jwt.claims', '', true);
    insert into auth.users (id, instance_id, aud, role, email, created_at, updated_at)
      values (p1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sbt-promo-1-' || p1 || '@example.invalid', now(), now()),
             (p2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sbt-promo-2-' || p2 || '@example.invalid', now(), now()),
             (p3, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sbt-promo-3-' || p3 || '@example.invalid', now(), now());
    select code into cm from public.studyboard_make_codes('month');
    select code into cf from public.studyboard_make_codes('forever');
    perform public.sbt_ok(cm ~ '^SB-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$', 'a made code looks like SB-XXXX-XXXX-XXXX');
    perform public.sbt_ok(not exists (select 1 from public.studyboard_promo_codes where code_hash = cm or code_hash = public.plans_promo_norm(cm)), 'codes are stored in plain text');
    perform set_config('request.jwt.claims', jsonb_build_object('sub', p1, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    r := public.sbt_try('select public.studyboard_make_code(''MYOWNCODE'', ''forever'', null)');
    execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user made their own promo code'); execute 'set local role authenticated';
    r := public.sbt_try('select * from public.studyboard_make_codes(''forever'')');
    execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user made promo codes'); execute 'set local role authenticated';
    r := public.sbt_try('select * from public.studyboard_list_codes()');
    execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user listed the promo codes'); execute 'set local role authenticated';
    r := public.sbt_try(format('update public.studyboard_entitlements set promo_lifetime = true where user_id = %L', p1));
    execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user set their own promo_lifetime'); execute 'set local role authenticated';
    r := public.sbt_try(format('insert into public.studyboard_entitlements (user_id, promo_until) values (%L, now() + interval ''10 years'')', p1));
    execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user gave themselves promo time'); execute 'set local role authenticated';
    j := public.studyboard_redeem_code('SB-AAAA-AAAA-AAAA');
    execute 'reset role'; perform public.sbt_ok(j ->> 'error' = 'invalid' and not public.studyboard_is_pro(p1), 'a made-up code was accepted'); execute 'set local role authenticated';
    j := public.studyboard_redeem_code(lower(replace(cm, '-', ' ')));
    execute 'reset role';
    perform public.sbt_ok((j ->> 'ok')::boolean and j ->> 'kind' = 'month', 'a month code (typed in lower case with spaces) was refused: ' || j::text);
    select promo_until into u from public.studyboard_entitlements where user_id = p1;
    perform public.sbt_ok(u = now() + interval '1 month', 'a month code does not end exactly one month after redeeming: ' || coalesce(u::text, 'null'));
    perform public.sbt_ok(public.studyboard_is_pro(p1), 'a month code did not give Pro');
    perform public.sbt_ok(not public.studyboard_limits_pro(p1), 'a month code gave Pro''s bigger limits');
    perform public.sbt_ok(public.studyboard_limit(p1, 'fileMB') = public.studyboard_limit(p3, 'fileMB') and public.studyboard_limit(p1, 'dataMB') = public.studyboard_limit(p3, 'dataMB')
                          and coalesce(public.studyboard_limit(p1, 'devices'), -1) = coalesce(public.studyboard_limit(p3, 'devices'), -1), 'a month code changed storage, data or device limits');
    update public.studyboard_entitlements set promo_until = now() - interval '1 second' where user_id = p1;
    perform public.sbt_ok(not public.studyboard_is_pro(p1), 'a month code was still Pro after its month ended');
    update public.studyboard_entitlements set promo_until = u where user_id = p1;
    execute 'set local role authenticated';
    j := public.studyboard_redeem_code(cm);
    execute 'reset role'; perform public.sbt_ok(j ->> 'error' = 'already', 'the same account redeemed a code twice: ' || j::text);
    perform set_config('request.jwt.claims', jsonb_build_object('sub', p2, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    j := public.studyboard_redeem_code(cm);
    execute 'reset role'; perform public.sbt_ok(j ->> 'error' = 'used_up' and not public.studyboard_is_pro(p2), 'a single-use code worked for a second account: ' || j::text);
    execute 'set local role authenticated';
    j := public.studyboard_redeem_code(cf);
    execute 'reset role';
    perform public.sbt_ok((j ->> 'ok')::boolean and j ->> 'until' is null and public.studyboard_is_pro(p2) and not public.studyboard_limits_pro(p2), 'a forever code didn''t give lasting Pro without the bigger limits: ' || j::text);
    perform set_config('request.jwt.claims', '', true);
    perform public.studyboard_make_code('SBTMONTHTWO', 'month', 10);
    perform set_config('request.jwt.claims', jsonb_build_object('sub', p1, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated'; j := public.studyboard_redeem_code('sbt-month-two'); execute 'reset role';
    perform public.sbt_ok((select promo_until from public.studyboard_entitlements where user_id = p1) = u + interval '1 month', 'a second month code didn''t add one month to the time left');
    perform set_config('request.jwt.claims', '', true);
    perform public.studyboard_make_code('SBTDISABLED', 'forever', 10); perform public.studyboard_disable_code('SBTDISABLED');
    perform public.studyboard_make_code('SBTEXPIRED', 'forever', 10); update public.studyboard_promo_codes set valid_until = now() - interval '1 day' where hint = 'IRED' and kind = 'forever';
    perform set_config('request.jwt.claims', jsonb_build_object('sub', p3, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated'; j := public.studyboard_redeem_code('SBTDISABLED'); execute 'reset role';
    perform public.sbt_ok(j ->> 'error' = 'invalid' and not public.studyboard_is_pro(p3), 'a disabled code still worked');
    execute 'set local role authenticated'; j := public.studyboard_redeem_code('SBTEXPIRED'); execute 'reset role';
    perform public.sbt_ok(j ->> 'error' = 'expired' and not public.studyboard_is_pro(p3), 'an expired code still worked');
    execute 'set local role authenticated';
    for k in 1 .. 12 loop j := public.studyboard_redeem_code('SB-WRONG-' || k); end loop;
    execute 'reset role'; perform public.sbt_ok(j ->> 'error' = 'slow_down', 'codes can be guessed without a limit: ' || j::text);
    perform set_config('request.jwt.claims', '', true);
    perform public.sbt_ok(public.studyboard_redeem_code(cf) ->> 'error' = 'sign_in', 'a code was redeemed without signing in');
    perform public.studyboard_revoke_promo('sbt-promo-2-' || p2 || '@example.invalid');
    perform public.sbt_ok(not public.studyboard_is_pro(p2), 'revoking promo Pro left Pro on');
  end;

  -- 13. Founders and Early Supporters
  if to_regclass('public.studyboard_early_supporters') is null then
    raise notice 'Founders and Early Supporters not found (run supabase-plans.sql again): section 13 skipped.';
  else
  declare
    f1 uuid := gen_random_uuid(); f2 uuid := gen_random_uuid(); f3 uuid := gen_random_uuid(); m1 uuid := gen_random_uuid(); m2 uuid := gen_random_uuid();
    t1 uuid := gen_random_uuid(); x1 uuid := gen_random_uuid(); fr uuid := gen_random_uuid(); g13 uuid := gen_random_uuid();
    j jsonb; k int; code1 text; tag text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
    pay constant text := 'select public.studyboard_apply_billing(jsonb_build_object(''event_id'', %L, ''family'', ''stripe'', ''source'', ''stripe'', ''state'', ''active'', ''uid_hint'', %L, ''trust_hint'', true, ''customer'', %L, ''pro_until'', now() + interval ''30 days'', ''paid'', %s, ''term'', %L, ''event_at'', now() + interval ''20 minutes''))';
  begin
    perform set_config('request.jwt.claims', '', true);
    update public.studyboard_config set value = 'true' where key = 'paywall';
    delete from public.studyboard_early_supporters;
    insert into auth.users (id, instance_id, aud, role, email, created_at, updated_at)
      select v.u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sbt-early-' || v.nm || '-' || tag || '@example.invalid', now(), now()
      from unnest(array[f1, f2, f3, m1, m2, t1, x1, fr], array['f1', 'f2', 'f3', 'm1', 'm2', 't1', 'x1', 'fr']) as v(u, nm);

    -- Off by default: a paid sign-up gets nothing
    perform public.sbt_ok(not coalesce((public.plans_early_cfg() ->> 'on')::boolean, false) or exists (select 1 from public.studyboard_config where key = 'early_program' and (value ->> 'on')::boolean),
                          'the early program reads its switch');
    update public.studyboard_config set value = value || '{"on": false}' where key = 'early_program';
    execute format(pay, 'sbt-early-off', f1, 'cus_sbt_f1', 'true', 'yearly');
    perform public.sbt_ok(not exists (select 1 from public.studyboard_early_supporters where user_id = f1), 'a payment took a place while the program was off');
    perform public.sbt_ok(public.studyboard_early_status() = '{"on": false}'::jsonb, 'the status said the program was on while it was off');

    -- On, with small limits for the test: 2 Founders, 3 Early Supporters, 2 friend codes each
    perform public.studyboard_early_program(true);
    update public.studyboard_config set value = value || '{"founders": 2, "supporters": 3, "friendCodes": 2}' where key = 'early_program';
    perform public.sbt_ok((select value ? 'since' from public.studyboard_config where key = 'early_program'), 'turning the program on recorded when');
    execute format(pay, 'sbt-early-t1', t1, 'cus_sbt_t1', 'false', 'yearly');
    perform public.sbt_ok(not exists (select 1 from public.studyboard_early_supporters where user_id = t1), 'a trial (no payment) took a place');
    execute format(pay, 'sbt-early-m1', m1, 'cus_sbt_m1', 'true', 'monthly');
    execute format(pay, 'sbt-early-f1', f1, 'cus_sbt_f1', 'true', 'yearly');
    perform public.sbt_ok(public.plans_early_kind(m1) = 'early' and public.plans_early_kind(f1) = 'founder', 'monthly made an Early Supporter and yearly a Founder');
    perform public.sbt_ok((select founder_no from public.studyboard_early_supporters where user_id = f1) = 1, 'the first Founder isn''t Founder No. 1');
    execute format(pay, 'sbt-early-f1b', f1, 'cus_sbt_f1', 'true', 'yearly');
    perform public.sbt_ok((select count(*) from public.studyboard_early_supporters where user_id = f1) = 1 and (select count(*) from public.studyboard_early_codes where user_id = f1) = 2,
                          'a renewal took a second place or more friend codes');
    perform public.sbt_ok((select bool_and(p.owner_id = f1 and p.kind = 'month' and p.max_uses = 1) from public.studyboard_early_codes c join public.studyboard_promo_codes p on p.id = c.code_id where c.user_id = f1),
                          'friend codes are single-use one-month codes owned by their supporter');
    -- Only a yearly plan leads to a Founder place: quarterly doesn't
    execute format(pay, 'sbt-early-m1q', m1, 'cus_sbt_m1', 'true', 'quarterly');
    perform public.sbt_ok(public.plans_early_kind(m1) = 'early' and (select founder_no is null and long_at is null from public.studyboard_early_supporters where user_id = m1),
                          'a quarterly plan made a Founder (Founders are yearly only)');
    -- An Early Supporter who moves to yearly becomes a Founder while a Founder place is left
    execute format(pay, 'sbt-early-m1y', m1, 'cus_sbt_m1', 'true', 'yearly');
    perform public.sbt_ok(public.plans_early_kind(m1) = 'founder', 'an Early Supporter on a yearly plan didn''t become a Founder');
    perform public.sbt_ok((select founder_no from public.studyboard_early_supporters where user_id = m1) = 2, 'the second Founder isn''t Founder No. 2');
    execute format(pay, 'sbt-early-f2', f2, 'cus_sbt_f2', 'true', 'yearly');
    perform public.sbt_ok(public.plans_early_kind(f2) = 'early', 'a 3rd yearly payment became a Founder past the limit of 2');
    perform public.sbt_ok((select founder_no is null from public.studyboard_early_supporters where user_id = f2), 'someone past the limit got a Founder number');
    -- Numbers can't be doubled or set on someone who isn't a Founder, even directly
    r := public.sbt_try(format('update public.studyboard_early_supporters set founder_no = 1 where user_id = %L', m1));
    perform public.sbt_ok(r like 'err:%', 'two Founders could share a number');
    r := public.sbt_try(format('update public.studyboard_early_supporters set founder_no = 3 where user_id = %L', f2));
    perform public.sbt_ok(r like 'err:%', 'a number was set on someone who isn''t a Founder');
    perform public.sbt_ok(not public.plans_early_make_founder(f2) and public.plans_early_kind(f2) = 'early', 'a Founder place was given past the limit');
    execute format(pay, 'sbt-early-x1', x1, 'cus_sbt_x1', 'true', 'monthly');
    perform public.sbt_ok(public.plans_early_kind(x1) is null, 'a 4th payment took an Early Supporter place past the limit of 3');
    perform public.sbt_ok((select waiting from public.studyboard_early_supporters where user_id = x1), 'a 4th payment didn''t join the line');
    j := public.studyboard_early_status();
    perform public.sbt_ok((j ->> 'foundersLeft')::int = 0 and (j ->> 'supportersLeft')::int = 0, 'the places-left counts are wrong: ' || j::text);
    -- Unknown plan length can't make a Founder
    perform public.sbt_ok(public.plans_early_claim(t1, 'weekly', 'stripe') = 'waiting' and public.plans_early_kind(t1) is null, 'an unknown plan length was accepted');
    perform public.plans_early_revoke(t1);

    -- The app, signed in
    perform set_config('request.jwt.claims', jsonb_build_object('sub', f1, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    j := public.studyboard_my_early();
    execute 'reset role';
    perform public.sbt_ok((j ->> 'member')::boolean and (j ->> 'founder')::boolean and (j ->> 'number')::int = 2 and (j ->> 'founderNumber')::int = 1 and (j ->> 'founders')::int = 2
                          and jsonb_array_length(j -> 'codes') = 2, 'studyboard_my_early is wrong for a Founder: ' || j::text);
    code1 := j -> 'codes' -> 0 ->> 'code';
    execute 'set local role authenticated';
    j := public.studyboard_redeem_code(code1);
    execute 'reset role'; perform public.sbt_ok(j ->> 'error' = 'own_code', 'a supporter redeemed their own friend code: ' || j::text);
    execute 'set local role authenticated';
    r := public.sbt_try('select * from public.studyboard_early_codes');
    execute 'reset role'; perform public.sbt_ok(r like 'err:%', 'a signed-in user read the friend code table'); execute 'set local role authenticated';
    r := public.sbt_try(format('select public.plans_early_claim(%L, ''yearly'', ''stripe'', true, true)', ua));
    execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user gave themselves a place'); execute 'set local role authenticated';
    r := public.sbt_try('select public.studyboard_early_add(''x@example.com'', true)');
    execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user ran studyboard_early_add'); execute 'set local role authenticated';
    r := public.sbt_try('select public.studyboard_early_program(true)');
    execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user switched the early program'); execute 'set local role authenticated';
    r := public.sbt_try('select public.studyboard_founder_theme_pick(1, ''evil'')');
    execute 'reset role'; perform public.sbt_blocked(r, 'a signed-in user picked a founder theme');
    perform set_config('request.jwt.claims', jsonb_build_object('sub', fr, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    j := public.studyboard_redeem_code(code1);
    execute 'reset role';
    perform public.sbt_ok((j ->> 'ok')::boolean and public.studyboard_is_pro(fr), 'a friend couldn''t redeem a friend code: ' || j::text);
    execute 'set local role authenticated';
    j := public.studyboard_my_early();
    execute 'reset role'; perform public.sbt_ok(not (j ->> 'member')::boolean and j -> 'codes' is null, 'a non-member saw member details: ' || j::text);
    perform set_config('request.jwt.claims', '', true);
    execute 'set local role anon';
    r := public.sbt_try('select public.studyboard_early_status()');
    execute 'reset role'; perform public.sbt_ok(r like 'ok:%', 'the public key can''t read the places left'); execute 'set local role anon';
    r := public.sbt_try('select public.studyboard_my_early()');
    execute 'reset role'; perform public.sbt_ok(r like 'err:%', 'the public key ran studyboard_my_early'); execute 'set local role anon';
    r := public.sbt_try('select public.founder_theme_save(1, ''x'', ''y'')');
    execute 'reset role'; perform public.sbt_ok(r like 'err:%', 'the public key saved a founder theme');

    -- Theme suggestions: Founders only, 3 slots, final once one is picked
    perform set_config('request.jwt.claims', jsonb_build_object('sub', f2, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    r := public.sbt_try('select public.founder_theme_save(1, ''Not a founder'', ''Should fail'')');
    execute 'reset role'; perform public.sbt_blocked(r, 'an Early Supporter (not a Founder) saved a theme suggestion');
    perform set_config('request.jwt.claims', jsonb_build_object('sub', f1, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    perform public.founder_theme_save(1, '  Ocean   Glass ', E'Sea glass greens\r\nwith soft waves.');
    perform public.founder_theme_save(2, 'Library at Night', 'Warm lamps and dark wood.');
    perform public.founder_theme_save(3, 'Cherry Blossom Rain', 'Pink petals falling.');
    r := public.sbt_try('select public.founder_theme_save(4, ''Fourth'', ''Too many'')');
    execute 'reset role'; perform public.sbt_blocked(r, 'a 4th theme suggestion was saved'); execute 'set local role authenticated';
    r := public.sbt_try('select public.founder_theme_save(2, ' || quote_literal(repeat('x', 41)) || ', ''Long'')');
    execute 'reset role'; perform public.sbt_blocked(r, 'a 41-character theme name was saved'); execute 'set local role authenticated';
    r := public.sbt_try('select public.founder_theme_save(2, ''No description'', ''  '')');
    execute 'reset role'; perform public.sbt_blocked(r, 'a theme without a description was saved'); execute 'set local role authenticated';
    r := public.sbt_try(format('update public.studyboard_founder_themes set status = ''picked'', theme_id = ''mine'' where user_id = %L', f1));
    execute 'reset role'; perform public.sbt_blocked(r, 'a Founder picked their own theme directly');
    perform public.sbt_ok((select name = 'Ocean Glass' and description = E'Sea glass greens\nwith soft waves.' from public.studyboard_founder_themes where user_id = f1 and slot = 1),
                          'a theme name or description wasn''t tidied');
    perform public.sbt_ok((select count(*) from public.studyboard_founder_themes where user_id = f1) = 3, 'a Founder couldn''t save 3 suggestions');
    perform set_config('request.jwt.claims', '', true);
    perform public.sbt_ok((select count(*) from public.studyboard_founder_themes() where email like 'sbt-early-f1-%') = 3, 'studyboard_founder_themes() doesn''t list the suggestions');
    perform public.studyboard_founder_theme_pick((select id from public.studyboard_founder_themes where user_id = f1 and slot = 2), 'founder-library-night');
    perform set_config('request.jwt.claims', jsonb_build_object('sub', f1, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    r := public.sbt_try('select public.founder_theme_save(1, ''Changed'', ''After the pick'')');
    execute 'reset role'; perform public.sbt_blocked(r, 'a Founder changed suggestions after one was picked'); execute 'set local role authenticated';
    j := public.studyboard_my_early();
    execute 'reset role';
    perform public.sbt_ok(j -> 'keep' = '["founder-library-night"]'::jsonb, 'the picked theme isn''t kept: ' || j::text);

    -- Badges: a Founder keeps theirs without Pro; a refund gives the place back
    if to_regclass('public.group_members') is not null and to_regclass('public.study_groups') is not null then
      perform set_config('request.jwt.claims', '', true);
      insert into public.study_groups (id, owner_id, name, invite_code) values (g13, f1, 'early', 'EA-' || substr(g13::text, 1, 4));
      update public.studyboard_config set value = 'false' where key = 'paywall';   -- a free group holds 3; this one needs 4
      insert into public.group_members (group_id, user_id, role) values (g13, f1, 'owner'), (g13, f2, 'member'), (g13, x1, 'member'), (g13, t1, 'member');
      update public.studyboard_config set value = 'true' where key = 'paywall';
      -- f1 (Founder) cancelled without a refund and their Pro ran out; t1 never paid
      update public.studyboard_entitlements set plan = 'free', pro_until = now() - interval '1 day', trial_until = null where user_id in (f1, t1);
      perform set_config('request.jwt.claims', jsonb_build_object('sub', f1, 'role', 'authenticated')::text, true);
      execute 'set local role authenticated'; perform public.set_supporter_badge(true); execute 'reset role';
      perform set_config('request.jwt.claims', jsonb_build_object('sub', f2, 'role', 'authenticated')::text, true);
      execute 'set local role authenticated'; perform public.set_supporter_badge(true); execute 'reset role';
      perform set_config('request.jwt.claims', jsonb_build_object('sub', x1, 'role', 'authenticated')::text, true);
      execute 'set local role authenticated'; perform public.set_supporter_badge(true); execute 'reset role';
      perform set_config('request.jwt.claims', jsonb_build_object('sub', t1, 'role', 'authenticated')::text, true);
      execute 'set local role authenticated'; perform public.set_supporter_badge(true); execute 'reset role';
      perform set_config('request.jwt.claims', '', true);
      perform public.sbt_ok((select badge and badge_kind = 'founder' from public.group_members where user_id = f1 and group_id = g13), 'a Founder who cancelled (no refund) lost the Founder badge');
      perform public.sbt_ok(public.plans_early_kind(f1) = 'founder', 'a Founder who cancelled (no refund) lost their place');
      perform public.sbt_ok((select badge and badge_kind = 'early' from public.group_members where user_id = f2 and group_id = g13), 'an Early Supporter has no Early Supporter badge');
      perform public.sbt_ok((select badge and badge_kind = 'pro' from public.group_members where user_id = x1 and group_id = g13), 'someone waiting in line (with Pro) doesn''t show the plain Pro star');
      perform public.sbt_ok((select not badge and badge_kind is null from public.group_members where user_id = t1 and group_id = g13), 'someone with no place and no Pro got a badge');
      perform public.plans_badge_tidy();
      perform public.sbt_ok((select badge from public.group_members where user_id = f1 and group_id = g13), 'the nightly tidy took a Founder''s badge');
      perform public.studyboard_apply_billing(jsonb_build_object('event_id', 'sbt-early-refund', 'family', 'stripe', 'source', 'stripe', 'state', 'revoke', 'customer', 'cus_sbt_f1', 'event_at', now() + interval '30 minutes'));
      perform public.sbt_ok(public.plans_early_kind(f1) is null, 'a refunded Founder kept their place');
      perform public.sbt_ok((select not badge from public.group_members where user_id = f1 and group_id = g13), 'a refunded Founder kept their badge');
      perform public.sbt_ok((select count(*) from public.studyboard_early_codes c join public.studyboard_promo_codes p on p.id = c.code_id where c.user_id = f1 and not p.disabled) = 1,
                            'a refund didn''t stop the unused friend codes (or stopped a used one)');
      -- The next in line: f2 (an Early Supporter on yearly) becomes a Founder, and x1 (waiting) gets f2's... the freed Early Supporter place
      perform public.sbt_ok(public.plans_early_kind(f2) = 'founder', 'the freed Founder place didn''t go to the Early Supporter next in line');
      -- Numbers stay put: the next Founder takes the freed No. 1, and No. 2 keeps theirs
      perform public.sbt_ok((select founder_no from public.studyboard_early_supporters where user_id = f2) = 1
                            and (select founder_no from public.studyboard_early_supporters where user_id = m1) = 2
                            and (select founder_no is null from public.studyboard_early_supporters where user_id = f1),
                            'Founder numbers moved after a refund (the freed number should go to the next Founder, others keep theirs)');
      perform public.sbt_ok((select badge_kind = 'founder' from public.group_members where user_id = f2 and group_id = g13), 'the promoted Founder''s badge didn''t change');
      perform public.sbt_ok(public.plans_early_kind(x1) = 'early', 'the freed Early Supporter place didn''t go to the first person waiting');
      perform public.sbt_ok((select count(*) from public.studyboard_early_codes where user_id = x1) = 2 and (select badge_kind = 'early' from public.group_members where user_id = x1 and group_id = g13),
                            'the person promoted from the line didn''t get friend codes and the Early Supporter badge');
      perform public.sbt_ok((public.studyboard_early_status() ->> 'foundersLeft')::int = 0 and (public.studyboard_early_status() ->> 'supportersLeft')::int = 0, 'places were left open while people waited');
      -- Someone waiting who stops paying is skipped
      execute format(pay, 'sbt-early-f3', f3, 'cus_sbt_f3', 'true', 'yearly');
      execute format(pay, 'sbt-early-m2', m2, 'cus_sbt_m2', 'true', 'monthly');
      perform public.sbt_ok(public.plans_early_kind(f3) is null and public.plans_early_kind(m2) is null, 'a payment took a place while every place was full');
      update public.studyboard_entitlements set plan = 'free', pro_until = now() - interval '1 day' where user_id = f3;
      perform public.studyboard_apply_billing(jsonb_build_object('event_id', 'sbt-early-refund2', 'family', 'stripe', 'source', 'stripe', 'state', 'revoke', 'customer', 'cus_sbt_x1', 'event_at', now() + interval '31 minutes'));
      perform public.sbt_ok(public.plans_early_kind(f3) is null and public.plans_early_kind(m2) = 'early', 'the place didn''t skip someone in line who stopped paying');
    end if;

    -- By hand
    perform public.sbt_ok(public.studyboard_early_add('sbt-early-fr-' || tag || '@example.invalid', true) like 'Every Founder place is taken%', 'studyboard_early_add added a Founder past the limit');
    perform public.sbt_ok(public.plans_early_kind(fr) is null, 'studyboard_early_add gave a place when every Founder place was taken');
    update public.studyboard_config set value = value || '{"founders": 3}' where key = 'early_program';
    perform public.sbt_ok(public.studyboard_early_add('sbt-early-fr-' || tag || '@example.invalid', true) like '%is Founder No. 3', 'studyboard_early_add didn''t add a Founder with the next number');
    perform public.sbt_ok(public.studyboard_early_remove('sbt-early-fr-' || tag || '@example.invalid') like 'Removed%', 'studyboard_early_remove didn''t answer');
    perform public.sbt_ok(public.plans_early_kind(fr) is null, 'studyboard_early_remove didn''t remove');
    perform public.sbt_ok((select count(*) from public.studyboard_early_supporters where founder) <= 3
                          and (select count(*) = count(distinct founder_no) from public.studyboard_early_supporters where founder), 'more Founders than places, or two with the same number');
    perform public.sbt_ok((select count(*) from public.studyboard_early_list() where email like 'sbt-early-%' || tag || '%') >= 5, 'studyboard_early_list doesn''t list everyone');
    perform public.studyboard_early_program(false);
    perform public.sbt_ok(public.plans_early_kind(m1) = 'founder', 'switching the program off took places away');
    perform set_config('request.jwt.claims', '', true);
  end;
  end if;

  -- Done
  select count(*) into n from public.sbt_log;
  raise notice 'ALL % SECURITY CHECKS PASSED. Nothing was changed for real (the test ends with a rollback).', n;
end
$sbtmain$
  $q$;
  perform public.sbt_main();
  raise exception 'SELF-TEST PASSED: ALL % SECURITY CHECKS HELD. Nothing was saved (this error is on purpose, it undoes the test).', (select count(*) from public.sbt_log);
end
$outer$;
