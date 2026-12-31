-- Studyboard: official Course Hubs, one for a whole course at a school (every section together)
-- Run it after supabase-groups.sql, supabase-usernames.sql, supabase-sharing.sql, supabase-classmates.sql and the seed
-- sets. Safe to run again: it also brings the shared sets up to date.
--
-- An ordinary Course Hub (supabase-classmates.sql) belongs to one course page on a school site, and is empty until
-- someone starts it. An official hub is made here ahead of time, with Studyboard's own sets for the course in it.
--
-- Who can join: anyone signed in, with a birthday saved. The app offers it for a course synced from the school site, a
-- course added by hand or from a syllabus when the student's school is this one, and from an invite link
-- (?hub=ubc.ca/BIOL121). There's no proof that they take the course, so nothing private belongs in a hub.
--
--   * Ages never mix: every hub is a pair, one for 13 to 17 and one for 18 and older. Which one you get is decided here.
--   * Joining doesn't turn on Classmates. Members see your display name and what you post there.
--   * Up to 300 members each, like every Course Hub.
--   * The number of members is only told once there are 10.

create table if not exists public.official_hubs (
  hub text primary key check (hub ~ '^[a-z0-9.-]{2,80}/[A-Z0-9]{2,24}$'),   -- "ubc.ca/BIOL121", as in the invite link
  school_key text not null,
  school text not null,
  course text not null,                         -- "BIOL121"
  label text not null,                          -- "BIOL 121"
  title text not null default '',
  origins text[] not null default '{}',         -- the school sites whose synced courses belong to this school
  live boolean not null default true,           -- false: not offered and can't be joined (its members keep it)
  created_at timestamptz not null default now()
);
alter table public.official_hubs enable row level security;   -- no policies: only the functions below read it
revoke all on public.official_hubs from public, anon, authenticated;

-- The hubs the app can offer. Signed in: whether you're in it, and its group's id if you are
drop function if exists public.official_hubs_list();
create or replace function public.official_hubs_list()
returns table (hub text, school_key text, school text, course text, label text, title text, origins text[], sets int, group_id uuid, members int)
language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid(); v_band text := coalesce(public.sbcm_band(auth.uid()), 'adult');
begin
  return query
    select h.hub, h.school_key, h.school, h.course, h.label, h.title, h.origins,
      (select count(*)::int from public.group_items i where i.group_id = g.id and i.kind = 'deck' and i.user_id = g.owner_id),
      case when me is not null and exists (select 1 from public.group_members m where m.group_id = g.id and m.user_id = me) then g.id end,
      case when c.n >= 10 then c.n end
    from public.official_hubs h
    join public.study_groups g on g.kind = 'course' and g.course_key = 'official:' || h.hub and g.course_band = v_band and g.deleted_at is null
    cross join lateral (select count(*)::int as n from public.group_members m where m.group_id = g.id) c
    where h.live
    order by h.hub limit 200;
end $$;

-- Join one, by its name. Returns the group's id.
create or replace function public.official_hub_join(p_hub text) returns uuid
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); h record; g uuid; v_band text; k text;
begin
  if me is null then raise exception 'Sign in first'; end if;
  select * into h from public.official_hubs o where lower(o.hub) = lower(btrim(coalesce(p_hub, ''))) and o.live;
  if h is null then raise exception 'SB_NO_HUB: That Course Hub isn''t open any more.'; end if;
  v_band := public.sbcm_band(me);
  if v_band is null then raise exception 'SB_AGE_NEEDED: Add your birthday first.'; end if;
  if public.sbcm_suspended(me) then
    raise exception 'Your account can''t use study groups after a report was reviewed. The rest of Studyboard works as usual.';
  end if;
  k := 'official:' || h.hub;
  perform pg_advisory_xact_lock(hashtextextended('sb-hub:' || k || ':' || v_band, 0));
  select x.id into g from public.study_groups x where x.kind = 'course' and x.course_key = k and x.course_band = v_band and x.deleted_at is null;
  if g is null then raise exception 'SB_NO_HUB: That Course Hub isn''t open any more.'; end if;
  -- removed from one age group's hub is removed from both
  if exists (select 1 from public.group_bans b join public.study_groups x on x.id = b.group_id where b.user_id = me and x.kind = 'course' and x.course_key = k) then
    raise exception 'You were removed from this Course Hub, so you can''t rejoin it.';
  end if;
  -- turned 18 since joining: out of the younger hub
  delete from public.group_members m using public.study_groups x
    where m.group_id = x.id and m.user_id = me and x.kind = 'course' and x.course_key = k and x.course_band <> v_band;
  if not exists (select 1 from public.group_members where group_id = g and user_id = me) then
    if (select count(*) from public.group_members where group_id = g) >= 300 then raise exception 'This Course Hub is full (300 members).'; end if;
    insert into public.group_members (group_id, user_id, role, display_name) values (g, me, 'member', public.sbg_my_name());
  end if;
  return g;
end $$;

-- For you, in the SQL Editor: take someone out of an official hub, for good
create or replace function public.official_hub_remove(p_email text, p_hub text) returns text
language plpgsql security definer set search_path = public as $$
declare uid uuid; n int;
begin
  select id into uid from auth.users where lower(email) = lower(btrim(p_email));
  if uid is null then raise exception 'No account with that email'; end if;
  if not exists (select 1 from public.official_hubs where hub = p_hub) then raise exception 'No official hub named %', p_hub; end if;
  insert into public.group_bans (group_id, user_id) select id, uid from public.study_groups where kind = 'course' and course_key = 'official:' || p_hub
    on conflict (group_id, user_id) do nothing;
  delete from public.group_members m using public.study_groups x
    where m.group_id = x.id and m.user_id = uid and x.kind = 'course' and x.course_key = 'official:' || p_hub;
  get diagnostics n = row_count;
  return case when n > 0 then 'Removed. They can''t rejoin.' else 'They weren''t in it. They can''t join now.' end;
end $$;

-- Makes a hub's two groups, or brings them up to date: Studyboard's published sets for the course, and a first question.
-- p_owner is the Studyboard account, which owns the sets. It isn't a member, so it doesn't show in the members list.
create or replace function public.official_hub_make(p_hub text, p_school text, p_label text, p_title text, p_origins text[], p_owner uuid) returns int
language plpgsql security definer set search_path = public as $$
declare sk text := split_part(p_hub, '/', 1); ck text := split_part(p_hub, '/', 2); b text; g uuid; c text; n int := 0; s record; who text;
begin
  select coalesce(nullif(btrim(display_name), ''), 'Studyboard') into who from public.study_profiles where user_id = p_owner;
  if who is null then raise exception 'That account has no profile'; end if;
  insert into public.official_hubs (hub, school_key, school, course, label, title, origins) values (p_hub, sk, p_school, ck, p_label, p_title, p_origins)
    on conflict (hub) do update set school = excluded.school, label = excluded.label, title = excluded.title, origins = excluded.origins;
  foreach b in array array['adult', 'teen'] loop
    select id into g from public.study_groups where kind = 'course' and course_key = 'official:' || p_hub and course_band = b and deleted_at is null;
    if g is null then
      loop c := public.sbg_new_code(); exit when not exists (select 1 from public.study_groups where invite_code = c); end loop;
      insert into public.study_groups (name, course, owner_id, invite_code, kind, course_key, course_band)
        values (left(p_label || ' at ' || p_school, 80), p_label, p_owner, c, 'course', 'official:' || p_hub, b) returning id into g;
      insert into public.group_items (group_id, user_id, author_name, kind, ref_id, title, data)
        values (g, p_owner, who, 'qa', '', 'Which topics are on your next ' || p_label || ' exam?',
          jsonb_build_object('v', 1, 'body', 'Share the topics your instructor listed and the exam date, so everyone can plan their studying. Please don''t post questions from an exam or answers to graded work.', 'solved', false, 'best', ''));
    end if;
    for s in select d.deck_id, d.name, d.data from public.shared_decks d
             where d.owner_id = p_owner and d.school_key = sk and d.course_key = ck and d.listed and not d.hidden and d.deck_id like 'seed:%' order by d.name loop
      update public.group_items i set title = s.name, data = s.data
        where i.group_id = g and i.kind = 'deck' and i.user_id = p_owner and i.ref_id = s.deck_id and (i.data is distinct from s.data or i.title is distinct from s.name);
      if not exists (select 1 from public.group_items i where i.group_id = g and i.kind = 'deck' and i.user_id = p_owner and i.ref_id = s.deck_id) then
        insert into public.group_items (group_id, user_id, author_name, kind, ref_id, title, data) values (g, p_owner, who, 'deck', s.deck_id, s.name, s.data);
        n := n + 1;
      end if;
    end loop;
  end loop;
  return n;
end $$;

revoke all on function public.official_hub_make(text, text, text, text, text[], uuid), public.official_hub_remove(text, text) from public, anon, authenticated;
revoke all on function public.official_hubs_list(), public.official_hub_join(text) from public, anon;
grant execute on function public.official_hubs_list() to anon, authenticated;
grant execute on function public.official_hub_join(text) to authenticated;

-- The hubs. The account that published the seed sets owns them. sbg_items_stamp writes the signed-in person as the author
-- (nobody is, here) and applies the free plan's share limit, so it's off for the length of this one transaction.
do $$
declare own uuid; n int; ubc text[] := array['https://canvas.ubc.ca'];
begin
  select user_id into own from public.study_profiles where username = 'studyboard';
  if own is null then raise notice 'No @studyboard account, so no hubs were made.'; return; end if;
  alter table public.group_items disable trigger sbg_items_stamp;
  n := public.official_hub_make('ubc.ca/BIOL121', 'UBC', 'BIOL 121', 'Genetics, Evolution and Ecology', ubc, own)
     + public.official_hub_make('ubc.ca/CHEM123', 'UBC', 'CHEM 123', 'Thermodynamics, Kinetics and Organic Chemistry', ubc, own)
     + public.official_hub_make('ubc.ca/PSYC101', 'UBC', 'PSYC 101', 'Introduction to Biological and Cognitive Psychology', ubc, own);
  alter table public.group_items enable trigger sbg_items_stamp;
  raise notice 'Official hubs are ready. Sets added: %', n;
end $$;

notify pgrst, 'reload schema';
