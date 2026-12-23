-- Studyboard: Peer Review. Send your own paper, slides or other files to friends; they mark them up and send a review back.
-- See PEER-REVIEW-PLAN.md. Run it after supabase-friends.sql and supabase-friend-shares.sql. Safe to run again.

do $$
begin
  if to_regclass('public.friendships') is null then raise exception 'Run supabase-friends.sql first, then run this file again.'; end if;
  if to_regprocedure('public.sbfs_friends(uuid,uuid)') is null then raise exception 'Run supabase-friend-shares.sql first, then run this file again.'; end if;
end $$;

create table if not exists public.peer_reviews (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  kind text not null default 'paper' check (kind in ('paper', 'slides', 'other')),
  ask text not null default '' check (char_length(ask) <= 1500),
  focus jsonb not null default '[]'::jsonb check (jsonb_typeof(focus) = 'array' and jsonb_array_length(focus) <= 8 and octet_length(focus::text) < 1200),
  due date,
  open_marks boolean not null default false,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create index if not exists peer_reviews_owner_idx on public.peer_reviews (owner_id, created_at desc);

create table if not exists public.peer_review_files (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.peer_reviews(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  mime text not null default '' check (char_length(mime) <= 120),
  size bigint not null default 0 check (size between 0 and 52428800),
  path text not null check (char_length(path) <= 400),
  role text not null default 'main' check (role in ('main', 'extra')),
  position int not null default 0 check (position between 0 and 9)
);
create index if not exists peer_review_files_review_idx on public.peer_review_files (review_id, position);

create table if not exists public.peer_review_people (
  review_id uuid not null references public.peer_reviews(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'invited' check (status in ('invited', 'reviewing', 'done', 'declined')),
  ratings jsonb not null default '{}'::jsonb check (jsonb_typeof(ratings) = 'object' and octet_length(ratings::text) < 2000),
  works text not null default '' check (char_length(works) <= 4000),
  improve text not null default '' check (char_length(improve) <= 4000),
  invited_at timestamptz not null default now(),
  sent_at timestamptz,
  primary key (review_id, user_id)
);
create index if not exists peer_review_people_user_idx on public.peer_review_people (user_id, invited_at desc);

create table if not exists public.peer_review_marks (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{6,64}$'),
  review_id uuid not null references public.peer_reviews(id) on delete cascade,
  file_id uuid not null references public.peer_review_files(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null default '' check (char_length(author_name) <= 60),
  kind text not null check (kind in ('note', 'hl', 'ul', 'so', 'ink', 'box', 'arrow', 'text', 'stamp')),
  page int not null check (page between 1 and 9999),
  body jsonb not null default '{}'::jsonb check (jsonb_typeof(body) = 'object' and pg_column_size(body) < 32000),
  resolved boolean not null default false,
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists peer_review_marks_review_idx on public.peer_review_marks (review_id, updated_at);

alter table public.peer_reviews enable row level security;
alter table public.peer_review_files enable row level security;
alter table public.peer_review_people enable row level security;
alter table public.peer_review_marks enable row level security;
revoke all on public.peer_reviews, public.peer_review_files, public.peer_review_people, public.peer_review_marks from public, anon, authenticated;

/* Who may see what */
-- the owner, or someone asked who hasn't said no, and isn't blocked either way
create or replace function public.sbpr_can_read(p_review uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.peer_reviews r where r.id = p_review and r.owner_id = auth.uid())
    or exists (select 1 from public.peer_review_people p join public.peer_reviews r on r.id = p.review_id
               where p.review_id = p_review and p.user_id = auth.uid() and p.status <> 'declined' and not public.sbf_blocked(r.owner_id, auth.uid()))
$$;
create or replace function public.sbpr_is_owner(p_review uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.peer_reviews r where r.id = p_review and r.owner_id = auth.uid())
$$;
-- may add marks now: the owner (replies) or a reviewer who hasn't said no, while it's open
create or replace function public.sbpr_can_mark(p_review uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.peer_reviews r where r.id = p_review and r.status = 'open') and public.sbpr_can_read(p_review)
$$;
-- may read this mark: everyone in the review when marks are open; otherwise the owner reads all, a reviewer their own and the owner's
create or replace function public.sbpr_mark_visible(p_review uuid, p_author uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.sbpr_can_read(p_review) and (
    p_author = auth.uid() or public.sbpr_is_owner(p_review)
    or exists (select 1 from public.peer_reviews r where r.id = p_review and (r.open_marks or r.owner_id = p_author)))
$$;

grant select on public.peer_reviews, public.peer_review_files to authenticated;
-- who is in a review and how far along they are; what each reviewer wrote (ratings, works, improve) comes only through
-- my_peer_reviews, which shows it to the people meant to see it
revoke select on public.peer_review_people from authenticated;
grant select (review_id, user_id, status, invited_at, sent_at) on public.peer_review_people to authenticated;
grant select, insert, update on public.peer_review_marks to authenticated;
drop policy if exists "peer review read" on public.peer_reviews;
create policy "peer review read" on public.peer_reviews for select to authenticated using (public.sbpr_can_read(id));
drop policy if exists "peer review files read" on public.peer_review_files;
create policy "peer review files read" on public.peer_review_files for select to authenticated using (public.sbpr_can_read(review_id));
drop policy if exists "peer review people read" on public.peer_review_people;
create policy "peer review people read" on public.peer_review_people for select to authenticated using (public.sbpr_can_read(review_id));
drop policy if exists "peer review marks read" on public.peer_review_marks;
create policy "peer review marks read" on public.peer_review_marks for select to authenticated using (public.sbpr_mark_visible(review_id, user_id));
drop policy if exists "peer review marks add" on public.peer_review_marks;
create policy "peer review marks add" on public.peer_review_marks for insert to authenticated
  with check (user_id = auth.uid() and public.sbpr_can_mark(review_id) and exists (select 1 from public.peer_review_files f where f.id = file_id and f.review_id = peer_review_marks.review_id));
drop policy if exists "peer review marks edit" on public.peer_review_marks;
create policy "peer review marks edit" on public.peer_review_marks for update to authenticated
  using (public.sbpr_can_mark(review_id) and (user_id = auth.uid() or public.sbpr_is_owner(review_id)))
  with check (public.sbpr_can_mark(review_id));

-- An owner may only tick Done or remove someone else's mark; nobody moves a mark to another review, file or author
create or replace function public.sbpr_mark_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if tg_op = 'INSERT' then
    select count(*) into n from public.peer_review_marks where review_id = new.review_id and user_id = new.user_id;
    if n >= 3000 then raise exception 'SB_BIG: That''s a lot of marks. Send your review, then add more.'; end if;
    if octet_length(coalesce(new.body ->> 'cm', '')) > 8000 then raise exception 'SB_BAD: That comment is too long.'; end if;
    new.created_at := now(); new.updated_at := now();
    return new;
  end if;
  if new.id <> old.id or new.review_id <> old.review_id or new.file_id <> old.file_id or new.user_id <> old.user_id or new.created_at <> old.created_at then
    raise exception 'SB_BAD: A mark can''t be moved to another review.';
  end if;
  if old.user_id <> auth.uid() and (new.body <> old.body or new.kind <> old.kind or new.page <> old.page or (old.deleted and not new.deleted)) then
    raise exception 'SB_BAD: You can only tick Done or remove someone else''s mark.';
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists peer_review_marks_guard on public.peer_review_marks;
create trigger peer_review_marks_guard before insert or update on public.peer_review_marks for each row execute function public.sbpr_mark_guard();

/* Starting a review: the files are uploaded first, to the owner's own folder (studioso-files/<owner>/pr/<review>/...) */
create or replace function public.create_peer_review(p_title text, p_kind text, p_ask text, p_focus jsonb, p_due date, p_open boolean, p_files jsonb, p_to uuid[], p_id uuid default null)
returns uuid
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); rid uuid := coalesce(p_id, gen_random_uuid()); f jsonb; i int := 0; t uuid; n int := 0;
begin
  if me is null then raise exception 'Sign in first'; end if;
  if not public.sbf_eligible(me) then raise exception 'SB_FRIENDS_OFF: Peer review isn''t available on this account.'; end if;
  if p_to is null or cardinality(p_to) = 0 then raise exception 'SB_BAD: Pick a friend first.'; end if;
  if cardinality(p_to) > 10 then raise exception 'SB_BAD: Up to 10 friends for one review.'; end if;
  if p_files is null or jsonb_typeof(p_files) <> 'array' or jsonb_array_length(p_files) = 0 then raise exception 'SB_BAD: Add a file first.'; end if;
  if jsonb_array_length(p_files) > 5 then raise exception 'SB_BAD: Up to 5 files for one review.'; end if;
  if not public.sbf_rate('peer-review', 20, 86400) then raise exception 'SB_SLOW: You''ve asked for a lot of reviews today. Try again tomorrow.'; end if;
  insert into public.peer_reviews (id, owner_id, title, kind, ask, focus, due, open_marks)
    values (rid, me, left(coalesce(nullif(btrim(p_title), ''), 'Untitled'), 200), case when p_kind in ('paper', 'slides', 'other') then p_kind else 'other' end,
            left(coalesce(p_ask, ''), 1500), coalesce(p_focus, '[]'::jsonb), p_due, coalesce(p_open, false));
  for f in select * from jsonb_array_elements(p_files) loop
    -- only files in this review's folder of the sender's own storage
    if coalesce(f ->> 'path', '') not like me::text || '/pr/' || rid::text || '/%' then raise exception 'SB_BAD: That file isn''t in this review''s folder.'; end if;
    insert into public.peer_review_files (id, review_id, name, mime, size, path, role, position)
      values (coalesce((f ->> 'id')::uuid, gen_random_uuid()), rid, left(coalesce(nullif(f ->> 'name', ''), 'File'), 200), left(coalesce(f ->> 'mime', ''), 120),
              greatest(0, least(52428800, coalesce((f ->> 'size')::bigint, 0))), f ->> 'path', case when i = 0 then 'main' else 'extra' end, i);
    i := i + 1;
  end loop;
  for t in select distinct x from unnest(p_to) x loop
    if not public.sbfs_friends(me, t) then continue; end if;
    insert into public.peer_review_people (review_id, user_id) values (rid, t) on conflict do nothing;
    n := n + 1;
  end loop;
  if n = 0 then raise exception 'SB_BAD: None of them are your friends any more.'; end if;
  return rid;
end $$;

-- Ask more friends later
create or replace function public.invite_peer_review(p_review uuid, p_to uuid[]) returns int
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); t uuid; n int := 0;
begin
  if not public.sbpr_is_owner(p_review) then raise exception 'SB_BAD: Only the writer can ask more people.'; end if;
  if (select count(*) from public.peer_review_people where review_id = p_review) + cardinality(coalesce(p_to, '{}')) > 10 then raise exception 'SB_BAD: Up to 10 friends for one review.'; end if;
  for t in select distinct x from unnest(coalesce(p_to, '{}')) x loop
    if not public.sbfs_friends(me, t) then continue; end if;
    insert into public.peer_review_people (review_id, user_id) values (p_review, t) on conflict do nothing;
    n := n + 1;
  end loop;
  return n;
end $$;

-- Both lists at once: what I asked for (mine = true) and what I'm asked to review, newest first, with names and counts
create or replace function public.my_peer_reviews()
returns table (id uuid, mine boolean, title text, kind text, ask text, focus jsonb, due date, open_marks boolean, status text, created_at timestamptz,
               owner_id uuid, owner_name text, owner_username text, my_status text, people jsonb, files jsonb, marks int)
language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  return query
    select r.id, r.owner_id = me, r.title, r.kind, r.ask, r.focus, r.due, r.open_marks, r.status, r.created_at,
      r.owner_id, coalesce(op.display_name, 'A friend')::text, op.username::text,
      (select p.status from public.peer_review_people p where p.review_id = r.id and p.user_id = me),
      coalesce((select jsonb_agg(jsonb_build_object('user_id', p.user_id, 'name', coalesce(sp.display_name, 'Friend'), 'username', sp.username, 'status', p.status,
                 'ratings', case when r.owner_id = me or p.user_id = me then p.ratings else '{}'::jsonb end,
                 'works', case when r.owner_id = me or p.user_id = me then p.works else '' end,
                 'improve', case when r.owner_id = me or p.user_id = me then p.improve else '' end, 'sent_at', p.sent_at) order by p.invited_at)
                from public.peer_review_people p left join public.study_profiles sp on sp.user_id = p.user_id where p.review_id = r.id), '[]'::jsonb),
      coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'name', f.name, 'mime', f.mime, 'size', f.size, 'path', f.path, 'role', f.role) order by f.position)
                from public.peer_review_files f where f.review_id = r.id), '[]'::jsonb),
      (select count(*)::int from public.peer_review_marks m where m.review_id = r.id and not m.deleted and public.sbpr_mark_visible(r.id, m.user_id))
    from public.peer_reviews r left join public.study_profiles op on op.user_id = r.owner_id
    where public.sbpr_can_read(r.id) and (r.owner_id = me or r.created_at > now() - interval '120 days')
    order by r.created_at desc limit 60;
end $$;

-- A reviewer: start (accept) or Not Now (decline)
create or replace function public.answer_peer_review(p_review uuid, p_accept boolean) returns text
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); s text;
begin
  select status into s from public.peer_review_people where review_id = p_review and user_id = me for update;
  if s is null then raise exception 'SB_GONE: That review isn''t waiting any more.'; end if;
  if not coalesce(p_accept, false) then update public.peer_review_people set status = 'declined' where review_id = p_review and user_id = me; return 'declined'; end if;
  if s in ('invited', 'declined') then update public.peer_review_people set status = 'reviewing' where review_id = p_review and user_id = me; return 'reviewing'; end if;
  return s;
end $$;

-- A reviewer sends the review: a word per focus area, what works, what to improve
create or replace function public.submit_peer_review(p_review uuid, p_ratings jsonb, p_works text, p_improve text) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); k text; v text;
begin
  if not public.sbpr_can_mark(p_review) or public.sbpr_is_owner(p_review) then raise exception 'SB_BAD: That review is closed.'; end if;
  if p_ratings is null or jsonb_typeof(p_ratings) <> 'object' then p_ratings := '{}'::jsonb; end if;
  for k, v in select * from jsonb_each_text(p_ratings) loop
    if v not in ('work', 'okay', 'strong') or char_length(k) > 40 then raise exception 'SB_BAD: Pick Needs Work, Okay or Strong.'; end if;
  end loop;
  update public.peer_review_people set status = 'done', ratings = p_ratings, works = left(coalesce(p_works, ''), 4000), improve = left(coalesce(p_improve, ''), 4000), sent_at = now()
    where review_id = p_review and user_id = me;
end $$;

-- The writer closes it (no more marks) or reopens it; files go 60 days after closing (peer_reviews_purge)
create or replace function public.close_peer_review(p_review uuid, p_close boolean default true) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.sbpr_is_owner(p_review) then raise exception 'SB_BAD: Only the writer can close it.'; end if;
  update public.peer_reviews set status = case when p_close then 'closed' else 'open' end, closed_at = case when p_close then now() else null end where id = p_review;
end $$;

-- The writer deletes it: returns the file paths so the app removes them from storage
create or replace function public.delete_peer_review(p_review uuid) returns text[]
language plpgsql security definer set search_path = public as $$
declare paths text[];
begin
  if not public.sbpr_is_owner(p_review) then raise exception 'SB_BAD: Only the writer can delete it.'; end if;
  select coalesce(array_agg(path), '{}') into paths from public.peer_review_files where review_id = p_review;
  delete from public.peer_reviews where id = p_review;
  return paths;
end $$;

/* Storage: the people asked may read the review's files in the owner's folder (<owner>/pr/<review>/<file>) */
create or replace function public.sbpr_file_ok(p_name text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare rid uuid;
begin
  if split_part(p_name, '/', 2) <> 'pr' then return false; end if;
  begin rid := split_part(p_name, '/', 3)::uuid; exception when others then return false; end;
  return exists (select 1 from public.peer_review_files f where f.review_id = rid and f.path = p_name) and public.sbpr_can_read(rid);
end $$;
do $$
begin
  begin
    execute 'drop policy if exists "peer review files reader" on storage.objects';
    execute 'create policy "peer review files reader" on storage.objects for select to authenticated using (bucket_id = ''studioso-files'' and public.sbpr_file_ok(name))';
  exception when insufficient_privilege then
    raise notice 'Skipped the storage read rule for peer review (no permission on storage.objects). Add it in the dashboard: select on storage.objects using (bucket_id = ''studioso-files'' and public.sbpr_file_ok(name)).';
  end;
end $$;

/* Tidying up: closed for 60 days, or open and untouched for 180 */
create or replace function public.peer_reviews_purge() returns setof text
language plpgsql security definer set search_path = public as $$
begin
  return query select f.path from public.peer_review_files f join public.peer_reviews r on r.id = f.review_id
    where (r.status = 'closed' and r.closed_at < now() - interval '60 days') or (r.status = 'open' and r.created_at < now() - interval '180 days');
  delete from public.peer_reviews r where (r.status = 'closed' and r.closed_at < now() - interval '60 days') or (r.status = 'open' and r.created_at < now() - interval '180 days');
end $$;

revoke all on function public.peer_reviews_purge() from public, anon, authenticated;   -- the cleanup job's, not a member's
revoke all on function public.sbpr_can_read(uuid), public.sbpr_is_owner(uuid), public.sbpr_can_mark(uuid), public.sbpr_mark_visible(uuid, uuid), public.sbpr_file_ok(text), public.sbpr_mark_guard(), public.peer_reviews_purge() from public, anon;
grant execute on function public.sbpr_can_read(uuid), public.sbpr_is_owner(uuid), public.sbpr_can_mark(uuid), public.sbpr_mark_visible(uuid, uuid), public.sbpr_file_ok(text) to authenticated;
revoke all on function public.create_peer_review(text, text, text, jsonb, date, boolean, jsonb, uuid[], uuid), public.invite_peer_review(uuid, uuid[]), public.my_peer_reviews(),
  public.answer_peer_review(uuid, boolean), public.submit_peer_review(uuid, jsonb, text, text), public.close_peer_review(uuid, boolean), public.delete_peer_review(uuid) from public, anon;
grant execute on function public.create_peer_review(text, text, text, jsonb, date, boolean, jsonb, uuid[], uuid), public.invite_peer_review(uuid, uuid[]), public.my_peer_reviews(),
  public.answer_peer_review(uuid, boolean), public.submit_peer_review(uuid, jsonb, text, text), public.close_peer_review(uuid, boolean), public.delete_peer_review(uuid) to authenticated;

-- Live: marks and finished reviews reach everyone in the review at once
do $$
declare t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then return; end if;
  foreach t in array array['peer_review_marks', 'peer_review_people'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

notify pgrst, 'reload schema';
