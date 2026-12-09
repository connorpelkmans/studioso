-- Studyboard Starter AI: one Starter budget per email (NOT applied automatically; run it in the Supabase SQL editor).
--
-- APPLIED to production on 2026-12-09 (with supabase-lean.sql's updated studyboard_delete_user_data). Notes below that say "not applied" are
-- from before then.
-- Needs supabase-plans.sql first (plans_email_hash: Gmail dots and +tags count as one address).
--
-- One Starter AI budget a person, not an account. The AI Worker (cloudflare/ai-pro) calls studyboard_starter_claim() with the
-- student's own sign-in and keeps the Starter ledger under the key it answers. When supabase-free-runs-hardening.sql is applied,
-- that is the account's stable owner (public.studyboard_run_owner(uuid): the first email hash the account ever had, which an email
-- change doesn't move and which an account deleted and made again with any address it had still gets). Until then it is a hash of
-- the account's FIRST email, recorded here the first time. Either way a re-made account continues the same budget and never gets a
-- fresh one. Only confirmed-email accounts get a key (anonymous accounts and unconfirmed emails get none, so no Starter AI). The
-- AI server keeps the allowance used under the hash after the account is deleted, which is the point; these rows (the account's
-- link to its hash) go with the account (supabase-lean.sql). Until this is applied the Worker gives each account its own budget
-- (the device meter and the monthly ceiling still limit re-made accounts) and logs once.

create table if not exists public.studyboard_starter_uses (
  email_hash text primary key,
  user_id    uuid not null,                       -- the account that claimed it first (deleted with it: supabase-lean.sql)
  created_at timestamptz not null default now()
);
-- each account's first email (its own claim), so an email change keeps the same key
create table if not exists public.studyboard_starter_firsts (
  user_id    uuid primary key,
  email_hash text not null,
  created_at timestamptz not null default now()
);
alter table public.studyboard_starter_uses enable row level security;
alter table public.studyboard_starter_firsts enable row level security;
revoke all on public.studyboard_starter_uses from public, anon, authenticated;
revoke all on public.studyboard_starter_firsts from public, anon, authenticated;

-- An earlier version answered true/false
drop function if exists public.studyboard_starter_claim();
-- The ledger key: 'e:<email hash>'; null for no confirmed email or an anonymous account. p_peek: only look, record nothing.
create or replace function public.studyboard_starter_claim(p_peek boolean default false) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid(); em text; ok boolean; anon boolean; eh text; ok_key text;
begin
  if me is null then return null; end if;
  select u.email, u.email_confirmed_at is not null, coalesce(u.is_anonymous, false) into em, ok, anon from auth.users u where u.id = me;
  -- no Starter AI without a confirmed email (anonymous accounts never have one)
  if not found or anon or not coalesce(ok, false) or em is null then return null; end if;
  -- the account's stable owner, when supabase-free-runs-hardening.sql is applied
  if to_regprocedure('public.studyboard_run_owner(uuid)') is not null then
    execute 'select public.studyboard_run_owner($1)' into ok_key using me;
    if ok_key ~ '^[0-9a-f]{64}$' then return 'e:' || ok_key; end if;
  end if;
  select f.email_hash into eh from public.studyboard_starter_firsts f where f.user_id = me;
  if eh is null then
    eh := public.plans_email_hash(em);
    if eh is null then return null; end if;
    if p_peek then return 'e:' || eh; end if;
    insert into public.studyboard_starter_firsts (user_id, email_hash) values (me, eh) on conflict (user_id) do nothing;
    insert into public.studyboard_starter_uses (email_hash, user_id) values (eh, me) on conflict (email_hash) do nothing;
    select f.email_hash into eh from public.studyboard_starter_firsts f where f.user_id = me;
  end if;
  return 'e:' || eh;
end $$;
revoke all on function public.studyboard_starter_claim(boolean) from public, anon;
grant execute on function public.studyboard_starter_claim(boolean) to authenticated;

-- Accounts that exist already: their email now is their first one
insert into public.studyboard_starter_firsts (user_id, email_hash)
  select u.id, public.plans_email_hash(u.email) from auth.users u
  where u.email_confirmed_at is not null and public.plans_email_hash(u.email) is not null
on conflict (user_id) do nothing;
