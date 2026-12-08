-- Studyboard Starter AI: one Starter budget per email (NOT applied automatically; run it in the Supabase SQL editor).
-- Needs supabase-plans.sql first (plans_email_hash: Gmail dots and +tags count as one address).
--
-- One Starter AI budget a person, not an account. The AI Worker (cloudflare/ai-pro) calls studyboard_starter_claim() with the
-- student's own sign-in and keeps the Starter ledger under the key it answers: a hash of the account's FIRST email (recorded the
-- first time; an email change later doesn't change it). An account deleted and made again with that email, or another account
-- changed to it, gets the same key, so it continues the same budget and never a fresh one. When the database has an owner key
-- for the account (a stable key across email changes: public.studyboard_owner_key(uuid) returning text, if it is installed), that
-- is used instead. Only one-way hashes are kept, and they stay after the account is deleted (as studyboard_trial_uses does),
-- which is the point. Until this is applied the Worker gives each account its own budget (the device meter and the monthly
-- ceiling still limit re-made accounts) and logs once.

create table if not exists public.studyboard_starter_uses (
  email_hash text primary key,
  user_id    uuid not null,                       -- the account that claimed it first (no foreign key: kept when it's deleted)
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
-- The ledger key: 'e:<email hash>' (or 'o:<owner key>'); null for no confirmed email. p_peek: only look, record nothing.
create or replace function public.studyboard_starter_claim(p_peek boolean default false) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid(); em text; ok boolean; eh text; ok_key text;
begin
  if me is null then return null; end if;
  select u.email, u.email_confirmed_at is not null into em, ok from auth.users u where u.id = me;
  -- the account owner's stable key, when the database has one
  if to_regprocedure('public.studyboard_owner_key(uuid)') is not null then
    execute 'select public.studyboard_owner_key($1)' into ok_key using me;
    if ok_key is not null and ok_key ~ '^[A-Za-z0-9_-]{8,128}$' then return 'o:' || ok_key; end if;
  end if;
  select f.email_hash into eh from public.studyboard_starter_firsts f where f.user_id = me;
  if eh is null then
    if not coalesce(ok, false) then return null; end if;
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
