-- Studyboard Starter AI: one Starter budget per email (NOT applied automatically; run it in the Supabase SQL editor).
-- Needs supabase-plans.sql first (plans_email_hash: Gmail dots and +tags count as one address).
--
-- An account that is deleted and made again with the same email must not get a fresh Starter AI budget. The AI Worker
-- (cloudflare/ai-pro) calls studyboard_starter_claim() with the student's own sign-in the first time an account asks for Starter
-- AI. The first account to claim an email keeps it; any later account with that email gets false, and the Worker gives it none.
-- Only a one-way hash of the email is kept, and it stays after the account is deleted (as studyboard_trial_uses does), which is
-- the point. Until this is applied the Worker allows the claim (the device meter still limits re-made accounts) and logs once.

create table if not exists public.studyboard_starter_uses (
  email_hash text primary key,
  user_id    uuid not null,                       -- the account that claimed it (no foreign key: kept when it's deleted)
  created_at timestamptz not null default now()
);
alter table public.studyboard_starter_uses enable row level security;
revoke all on public.studyboard_starter_uses from public, anon, authenticated;

create or replace function public.studyboard_starter_claim() returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid(); eh text; who uuid;
begin
  if me is null then return false; end if;
  eh := public.plans_email_hash((select u.email from auth.users u where u.id = me));
  -- no email (a phone sign-in): nothing to match on; the Worker's device meter limits it
  if eh is null then return true; end if;
  insert into public.studyboard_starter_uses (email_hash, user_id) values (eh, me) on conflict (email_hash) do nothing;
  select s.user_id into who from public.studyboard_starter_uses s where s.email_hash = eh;
  return who = me;
end $$;
revoke all on function public.studyboard_starter_claim() from public, anon;
grant execute on function public.studyboard_starter_claim() to authenticated;

-- Emails that already had the free weeks' AI taste count as claimed by that account
insert into public.studyboard_starter_uses (email_hash, user_id)
  select distinct on (public.plans_email_hash(u.email)) public.plans_email_hash(u.email), u.id
  from public.studyboard_entitlements e join auth.users u on u.id = e.user_id
  where e.source = 'welcome' and public.plans_email_hash(u.email) is not null
  order by public.plans_email_hash(u.email), u.created_at
on conflict (email_hash) do nothing;
