-- Studyboard: invite rewards, hardened (after the December 2026 security audit).
--
-- APPLIED to production on 2026-12-09 (with supabase-lean.sql's updated studyboard_delete_user_data). Notes below that say "not applied" are
-- from before then.
--
-- NOT APPLIED. Written for review; it has not been run on any Supabase project. It goes on top of supabase-launch.sql (which may
-- already be live) and replaces two of its functions in place. Run it after supabase-launch.sql, and again after any later re-run
-- of supabase-launch.sql (which would put the older versions back). Safe to run again.
--
-- What it changes:
--   1. studyboard_claim_invite: a join only counts when the app sends the device it was made on (p_device, which the app always
--      sends). With none, it's recorded and held ('no_device'). A join made on a device that already gave a counting join to any
--      inviter (another friend's account, for this inviter or someone else) is held too ('device_used'), as are the existing
--      holds (an alias of the inviter, a +tag or second account of the same address, the inviter's own device).
--   2. studyboard_ref_settle: when it hands out a month, it skips any join without a device, and any join whose device an
--      earlier qualified join already used (for whichever inviter): one device, one friend, ever. Joins recorded before this
--      file are checked the same way when they qualify.

create or replace function public.studyboard_claim_invite(p_code text, p_via text default 'link', p_device text default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid(); who uuid; made timestamptz; em text; key text; via text := lower(coalesce(p_via, 'link'));
        dev text := public.studyboard_dev_hash(p_device); hold text;
begin
  if me is null then return jsonb_build_object('error', 'signin'); end if;
  if via not in ('link', 'group', 'deck', 'map', 'rehearse') then via := 'link'; end if;
  select user_id into who from public.studyboard_ref_codes where code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  if who is null then return jsonb_build_object('error', 'invalid'); end if;
  if who = me then return jsonb_build_object('error', 'own'); end if;
  if exists (select 1 from public.studyboard_referrals where referred = me) then return jsonb_build_object('error', 'already'); end if;
  select u.created_at, lower(u.email) into made, em from auth.users u where u.id = me;
  if made < now() - interval '14 days' then return jsonb_build_object('error', 'not_new'); end if;
  if exists (select 1 from public.studyboard_trial_blocked_domains d where d.domain = split_part(em, '@', 2)) then return jsonb_build_object('error', 'blocked'); end if;
  key := public.studyboard_email_key(em);
  -- the inviter's own address in disguise (maya+2@, m.aya@gmail.com), or an address with a +tag, or a second account
  -- for an address that already has one: recorded, never counted
  if key = (select public.studyboard_email_key(u.email) from auth.users u where u.id = who) then hold := 'alias';
  elsif split_part(split_part(em, '@', 1), '+', 2) <> '' then hold := 'alias';
  elsif exists (select 1 from auth.users u where u.id <> me and public.studyboard_email_key(u.email) = key) then hold := 'alias';
  -- no device: it can't be told apart from the inviter's own, so it doesn't count
  elsif dev is null then hold := 'no_device';
  -- made on a device the inviter uses, or on the same device as another friend they invited
  elsif exists (select 1 from public.studyboard_ref_codes c where c.user_id = who and dev = any(c.devices))
       or exists (select 1 from public.studyboard_devices d where d.user_id = who and public.studyboard_dev_hash(d.device_id) = dev)
       or exists (select 1 from public.studyboard_referrals f where f.referrer = who and f.device = dev) then hold := 'same_device';
  -- the device already made a join that counts (or still can) for anyone
  elsif exists (select 1 from public.studyboard_referrals f where f.device = dev and f.referred <> me and f.hold is null) then hold := 'device_used';
  end if;
  insert into public.studyboard_referrals (referred, referrer, via, device, hold) values (me, who, via, dev, hold) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.studyboard_claim_invite(text, text, text) from public, anon;
grant execute on function public.studyboard_claim_invite(text, text, text) to authenticated;

-- (days: how long the reward was; kind: 'inviter' for the person who shared the link, 'friend' for the one who joined from it)
alter table public.studyboard_ref_rewards add column if not exists days int;
alter table public.studyboard_ref_rewards add column if not exists kind text not null default 'inviter';

-- Each friend who counts (a join that qualified, with a device of its own that no earlier qualified join used, for anyone)
-- adds the rule's days of promo Pro to the person who invited them AND to the friend. Promo Pro is Pro's themes and features
-- only: no Studyboard AI Pro and the free plan's storage, so a reward costs next to nothing. The inviter's rewards stop at
-- the rule's cap in any 365 days (then the friend gets none either, so the cap also limits what made-up accounts can get).
create or replace function public.studyboard_ref_add(p_user uuid, p_days int) returns timestamptz
language plpgsql volatile security definer set search_path = '' as $$
declare base timestamptz; until timestamptz;
begin
  -- added after any promo time and any free weeks still running, so no reward is used up while Pro is free anyway
  select greatest(coalesce(e.promo_until, now()), coalesce(e.trial_until, now()), now()) into base from public.studyboard_entitlements e where e.user_id = p_user;
  until := coalesce(base, now()) + make_interval(days => p_days);
  insert into public.studyboard_entitlements as e (user_id, plan, will_renew, promo_until, updated_at) values (p_user, 'free', false, until, now())
    on conflict (user_id) do update set promo_until = until, updated_at = now();
  return until;
end $$;
revoke all on function public.studyboard_ref_add(uuid, int) from public, anon, authenticated;

create or replace function public.studyboard_ref_settle(p_referrer uuid) returns int
language plpgsql volatile security definer set search_path = '' as $$
declare rule jsonb := public.studyboard_ref_rule(); need int := (rule ->> 'need')::int; cap int := (rule ->> 'cap')::int;
        days int := coalesce((rule ->> 'days')::int, 30); fdays int := coalesce((rule ->> 'friendDays')::int, 0);
        got int := 0; ids uuid[]; fid uuid;
begin
  loop
    if (select count(*) from public.studyboard_ref_rewards r where r.user_id = p_referrer and r.kind = 'inviter' and r.created_at > now() - interval '365 days') >= cap then exit; end if;
    select array_agg(referred) into ids from (select f.referred from public.studyboard_referrals f
      where f.referrer = p_referrer and f.qualified_at is not null and f.hold is null and not f.rewarded and f.device is not null
        and not exists (select 1 from public.studyboard_referrals g where g.device = f.device and g.referred <> f.referred and g.qualified_at is not null
                          and (g.qualified_at < f.qualified_at or (g.qualified_at = f.qualified_at and g.referred < f.referred)))
      order by f.qualified_at limit need) x;
    if coalesce(array_length(ids, 1), 0) < need then exit; end if;
    insert into public.studyboard_ref_rewards (user_id, until, days, kind) values (p_referrer, public.studyboard_ref_add(p_referrer, days), days, 'inviter');
    update public.studyboard_referrals set rewarded = true where referred = any(ids);
    if fdays > 0 then
      foreach fid in array ids loop
        insert into public.studyboard_ref_rewards (user_id, until, days, kind) values (fid, public.studyboard_ref_add(fid, fdays), fdays, 'friend');
      end loop;
    end if;
    got := got + 1;
  end loop;
  return got;
end $$;
revoke all on function public.studyboard_ref_settle(uuid) from public, anon, authenticated;
