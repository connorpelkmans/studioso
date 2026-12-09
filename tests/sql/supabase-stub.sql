-- A minimal stand-in for the parts of a Supabase project that supabase-launch.sql relies on, for tests on a plain local Postgres.
-- Not for a real project.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key, email text, email_confirmed_at timestamptz, created_at timestamptz not null default now(), is_anonymous boolean default false);
-- auth.uid() reads the test's "signed in" user from a setting, as Supabase reads it from the request's token
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table if not exists public.items (user_id uuid not null, kind text not null, id text not null, data jsonb not null default '{}', updated_at timestamptz not null default now(), primary key (user_id, kind, id));
create table if not exists public.app_flags (key text primary key, value jsonb, note text, updated_at timestamptz default now());
create table if not exists public.studyboard_config (key text primary key, value jsonb, updated_at timestamptz default now());
create table if not exists public.group_members (group_id uuid, user_id uuid, role text, joined_at timestamptz default now());
create table if not exists public.share_saves (user_id uuid, created_at timestamptz default now());
create table if not exists public.studyboard_entitlements (user_id uuid primary key, plan text not null default 'free', pro_until timestamptz, trial_until timestamptz);
create table if not exists public.studyboard_usage (user_id uuid primary key, data_bytes bigint default 0, file_bytes bigint default 0, backup_bytes bigint default 0);
create or replace function public.plans_deny_clients() returns void language sql as $$ select $$;
