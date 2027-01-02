-- Studyboard: the stats page's Reports tab (website/stats/, LAUNCH-STATS.md): reads the bug reports and feedback people send, shows a
-- report's screenshot, and marks one seen, fixed or won't fix. Run after supabase-launch.sql (whose stats_viewers list it uses) and
-- supabase-bug-reports.sql. Safe to run again. It makes no table.
--
-- Only the emails in studyboard_config 'stats_viewers' get an answer; the app and everyone else still can't read a report.
-- Who sent a report isn't given: only whether they were signed in, and their email when they ticked "You can email me about this".

-- Refuses anyone who isn't on the list (the same check as studyboard_launch_stats). Only the functions below call it.
create or replace function public.studyboard_report_gate() returns void
language plpgsql stable security definer set search_path = '' as $$
declare c text := nullif(current_setting('request.jwt.claims', true), ''); em text;
begin
  if c is not null and coalesce((c::jsonb) ->> 'role', '') in ('anon', 'authenticated') then
    select lower(u.email) into em from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null;
    if em is null or not exists (select 1 from public.studyboard_config k, jsonb_array_elements_text(case when jsonb_typeof(k.value) = 'array' then k.value else '[]'::jsonb end) v
                                 where k.key = 'stats_viewers' and lower(v) = em) then
      raise exception 'not allowed' using errcode = '42501';
    end if;
  end if;
end $$;
revoke all on function public.studyboard_report_gate() from public, anon, authenticated;

-- Newest first, p_limit at a time. p_after is the id of the last report shown, for the ones after it.
-- counts: every report kept, by status and by kind, whatever is being looked at.
create or replace function public.studyboard_reports(p_status text default null, p_category text default null, p_search text default null, p_after uuid default null, p_limit int default 25) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare lim int := greatest(1, least(coalesce(p_limit, 25), 100)); q text := nullif(lower(btrim(left(coalesce(p_search, ''), 200))), ''); res jsonb;
begin
  perform public.studyboard_report_gate();
  with hit as (
    select b.* from public.bug_reports b
    where (p_status is null or b.status = p_status) and (p_category is null or b.category = p_category)
      and (q is null or strpos(lower(concat_ws(' ', b.message, b.steps, b.contact_email, b.diagnostics ->> 'version', b.id::text)), q) > 0)
      and (p_after is null or (b.created_at, b.id) < (select a.created_at, a.id from public.bug_reports a where a.id = p_after))
    order by b.created_at desc, b.id desc limit lim + 1),
  page as (select * from hit order by created_at desc, id desc limit lim)
  select jsonb_build_object(
    'reports', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'at', p.created_at, 'status', p.status, 'category', p.category, 'message', p.message, 'steps', p.steps,
        'email', p.contact_email, 'account', p.user_id is not null, 'shot', p.screenshot is not null, 'info', p.diagnostics) order by p.created_at desc, p.id desc) from page p), '[]'::jsonb),
    'more', (select count(*) > lim from hit),
    'status', coalesce((select jsonb_object_agg(status, n) from (select b.status, count(*) n from public.bug_reports b group by 1) x), '{}'::jsonb),
    'category', coalesce((select jsonb_object_agg(category, n) from (select b.category, count(*) n from public.bug_reports b group by 1) x), '{}'::jsonb)) into res;
  return res;
end $$;
revoke all on function public.studyboard_reports(text, text, text, uuid, int) from public, anon;
grant execute on function public.studyboard_reports(text, text, text, uuid, int) to authenticated;

-- One report's screenshot (a data: address), asked for only when it's opened: each can be 300 KB
create or replace function public.studyboard_report_shot(p_id uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.studyboard_report_gate();
  return (select b.screenshot from public.bug_reports b where b.id = p_id);
end $$;
revoke all on function public.studyboard_report_shot(uuid) from public, anon;
grant execute on function public.studyboard_report_shot(uuid) to authenticated;

-- Marks a report; true when it's still there. Nothing else about it can be changed from the page.
create or replace function public.studyboard_report_mark(p_id uuid, p_status text) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
begin
  perform public.studyboard_report_gate();
  if p_status is null or p_status not in ('new', 'seen', 'fixed', 'wontfix') then raise exception 'not a status' using errcode = '22023'; end if;
  update public.bug_reports set status = p_status where id = p_id;
  return found;
end $$;
revoke all on function public.studyboard_report_mark(uuid, text) from public, anon;
grant execute on function public.studyboard_report_mark(uuid, text) to authenticated;

notify pgrst, 'reload schema';
