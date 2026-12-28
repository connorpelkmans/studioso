-- Studyboard: group calls self-test. Run it in the SQL Editor after supabase-calls.sql. It changes nothing: it rolls back.
-- Each check that fails stops it with "CALLS TEST FAILED: <which one>". At the end it lists every check that passed.

begin;
create table public.sbc_log (n serial, name text);
grant all on public.sbc_log to public;
grant usage on sequence public.sbc_log_n_seq to public;
create function public.sbc_ok(c boolean, name text) returns void language plpgsql as $f$
begin
  if c is not true then raise exception 'CALLS TEST FAILED: %', name; end if;
  insert into public.sbc_log (name) values (name);
end $f$;
-- runs a statement; 'ok' or the error's text
create function public.sbc_try(q text) returns text language plpgsql as $f$
begin execute q; return 'ok'; exception when others then return 'err:' || sqlstate || ':' || sqlerrm; end $f$;
create function public.sbc_val(q text) returns text language plpgsql as $f$
declare v text;
begin execute q into v; return v; exception when others then return 'err:' || sqlstate || ':' || sqlerrm; end $f$;
grant execute on function public.sbc_ok(boolean, text), public.sbc_try(text), public.sbc_val(text) to public;
create table public.sbc_ids (k text primary key, v uuid);
grant all on public.sbc_ids to public;

-- People and a group (as the database owner). Ann owns "Bio Calls"; Bob and Dee are members; Cat isn't; Eve is banned later.
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-4000-8000-0000000000c1', 'ann-calls-test@example.com'), ('bbbbbbbb-0000-4000-8000-0000000000c2', 'bob-calls-test@example.com'),
  ('cccccccc-0000-4000-8000-0000000000c3', 'cat-calls-test@example.com'), ('dddddddd-0000-4000-8000-0000000000c4', 'dee-calls-test@example.com'),
  ('eeeeeeee-0000-4000-8000-0000000000c5', 'eve-calls-test@example.com');
insert into public.study_profiles (user_id, display_name) values
  ('aaaaaaaa-0000-4000-8000-0000000000c1', 'Ann'), ('bbbbbbbb-0000-4000-8000-0000000000c2', 'Bob'), ('cccccccc-0000-4000-8000-0000000000c3', 'Cat'),
  ('dddddddd-0000-4000-8000-0000000000c4', 'Dee'), ('eeeeeeee-0000-4000-8000-0000000000c5', 'Eve')
  on conflict (user_id) do update set display_name = excluded.display_name;
insert into public.study_groups (id, name, course, owner_id, invite_code) values ('99999999-0000-4000-8000-0000000000c9', 'Bio Calls', 'BIOL 201', 'aaaaaaaa-0000-4000-8000-0000000000c1', 'CALL-TEST');
insert into public.group_members (group_id, user_id, role, display_name) values
  ('99999999-0000-4000-8000-0000000000c9', 'aaaaaaaa-0000-4000-8000-0000000000c1', 'owner', 'Ann'), ('99999999-0000-4000-8000-0000000000c9', 'bbbbbbbb-0000-4000-8000-0000000000c2', 'member', 'Bob'),
  ('99999999-0000-4000-8000-0000000000c9', 'dddddddd-0000-4000-8000-0000000000c4', 'member', 'Dee'), ('99999999-0000-4000-8000-0000000000c9', 'eeeeeeee-0000-4000-8000-0000000000c5', 'member', 'Eve');

set local role authenticated;

-- Nobody writes the tables directly, and the Worker's functions are the Worker's
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
select public.sbc_ok(public.sbc_try('insert into public.group_calls (group_id) values (''99999999-0000-4000-8000-0000000000c9'')') like 'err:42501%', 'calls can''t be made directly');
select public.sbc_ok(public.sbc_try('insert into public.call_segments (call_id, group_id, user_id, start_ms, end_ms, text) values (gen_random_uuid(), ''99999999-0000-4000-8000-0000000000c9'', auth.uid(), 0, 1, ''hi'')') like 'err:42501%', 'transcript lines can''t be written directly');
select public.sbc_ok(public.sbc_try('select public.call_add_segment(gen_random_uuid(), auth.uid(), 0, 1, ''hi'')') like 'err:42501%', 'only the Worker can add transcript lines');
select public.sbc_ok(public.sbc_try('select public.call_attach_session(gen_random_uuid(), auth.uid(), ''abcdefgh1'')') like 'err:42501%', 'only the Worker can attach a session');
select public.sbc_ok(public.sbc_try('select public.call_recap_save(gen_random_uuid(), ''{}''::jsonb, auth.uid())') like 'err:42501%', 'only the Worker can save a recap');
select public.sbc_ok(public.sbc_try('select * from public.call_auth(gen_random_uuid(), auth.uid())') like 'err:42501%', 'only the Worker can check who''s in a call');
select public.sbc_ok(public.sbc_try('select * from public.call_sessions(gen_random_uuid(), auth.uid())') like 'err:42501%', 'only the Worker can list sessions');

-- Not a member: no call
select set_config('request.jwt.claim.sub', 'cccccccc-0000-4000-8000-0000000000c3', true);
select public.sbc_ok(public.sbc_try('select public.call_start(''99999999-0000-4000-8000-0000000000c9'')') like '%SB_CALL_MEMBER%', 'someone outside the group can''t start a call');

-- Ann starts a call; starting again gives the same call
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
insert into public.sbc_ids values ('call', (public.call_start('99999999-0000-4000-8000-0000000000c9') ->> 'id')::uuid);
select public.sbc_ok((select status from public.group_calls where id = (select v from public.sbc_ids where k = 'call')) = 'live', 'Ann starts a call');
select public.sbc_ok((public.call_start('99999999-0000-4000-8000-0000000000c9') ->> 'id')::uuid = (select v from public.sbc_ids where k = 'call'), 'starting again joins the same call');
select public.sbc_ok((select count(*) from public.group_calls where group_id = '99999999-0000-4000-8000-0000000000c9' and status = 'live') = 1, 'one live call per group');
select public.sbc_ok(public.call_start('99999999-0000-4000-8000-0000000000c9') -> 'limits' ->> 'max_people' is not null, 'the call comes with the group''s limits');

-- Cat can't join or read it; Bob and Dee join
select set_config('request.jwt.claim.sub', 'cccccccc-0000-4000-8000-0000000000c3', true);
select public.sbc_ok(public.sbc_try('select public.call_join(''' || (select v from public.sbc_ids where k = 'call') || ''')') like '%SB_CALL_MEMBER%', 'someone outside the group can''t join');
select public.sbc_ok((select count(*) from public.group_calls) = 0, '... or see the call');
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-0000000000c2', true);
select public.sbc_ok(public.sbc_try('select public.call_join(''' || (select v from public.sbc_ids where k = 'call') || ''')') = 'ok', 'Bob joins');
select set_config('request.jwt.claim.sub', 'dddddddd-0000-4000-8000-0000000000c4', true);
select public.sbc_ok(public.sbc_try('select public.call_join(''' || (select v from public.sbc_ids where k = 'call') || ''')') = 'ok', 'Dee joins');
select public.sbc_ok((select count(*) from public.call_people where call_id = (select v from public.sbc_ids where k = 'call') and here) = 3, 'members see three people in the call');
select public.sbc_ok(public.sbc_try('select sfu_session from public.call_people') like 'err:42501%', 'members can''t read anyone''s SFU session');
select public.sbc_ok(public.call_ping((select v from public.sbc_ids where k = 'call'), true), 'a ping keeps Dee in the call');
select public.sbc_ok((select muted from public.call_people where call_id = (select v from public.sbc_ids where k = 'call') and user_id = auth.uid()), '... and says she''s muted');

-- The Worker attaches each person's SFU session, and knows whose a session is
reset role; set local role service_role;
select public.sbc_ok(public.call_attach_session((select v from public.sbc_ids where k = 'call'), 'aaaaaaaa-0000-4000-8000-0000000000c1', 'sessAnn001'), 'the Worker attaches Ann''s session');
select public.sbc_ok(public.call_attach_session((select v from public.sbc_ids where k = 'call'), 'bbbbbbbb-0000-4000-8000-0000000000c2', 'sessBob001'), 'the Worker attaches Bob''s session');
select public.sbc_ok(not public.call_attach_session((select v from public.sbc_ids where k = 'call'), 'cccccccc-0000-4000-8000-0000000000c3', 'sessCat001'), 'no session for someone who isn''t in the call');
select public.sbc_ok(public.sbc_try('select public.call_attach_session(''' || (select v from public.sbc_ids where k = 'call') || ''', ''bbbbbbbb-0000-4000-8000-0000000000c2'', ''bad session!'')') like 'err:23514%', 'a session id has to look like one');
select public.sbc_ok(public.call_session_owner((select v from public.sbc_ids where k = 'call'), 'sessBob001') = 'bbbbbbbb-0000-4000-8000-0000000000c2', 'a session belongs to its person');
select public.sbc_ok(public.call_session_owner((select v from public.sbc_ids where k = 'call'), 'sessNope01') is null, 'an unknown session belongs to nobody');
select public.sbc_ok((select array_agg(session order by session) from public.call_sessions((select v from public.sbc_ids where k = 'call'), 'aaaaaaaa-0000-4000-8000-0000000000c1')) = array['sessBob001'], 'Ann is told only Bob''s session (Dee has none yet)');
-- Someone taken out of the group mid-call isn't listened to, and can't stay in by pinging (put back after)
reset role;
savepoint sbc_left;
delete from public.group_members where group_id = '99999999-0000-4000-8000-0000000000c9' and user_id = 'bbbbbbbb-0000-4000-8000-0000000000c2';
set local role service_role;
select public.sbc_ok(not exists (select 1 from public.call_sessions((select v from public.sbc_ids where k = 'call'), 'aaaaaaaa-0000-4000-8000-0000000000c1')), 'someone out of the group isn''t offered to listen to');
select public.sbc_ok(public.call_session_owner((select v from public.sbc_ids where k = 'call'), 'sessBob001') is null, '... and their mic can''t be pulled');
select public.sbc_ok(not public.sbc_in_call((select v from public.sbc_ids where k = 'call'), 'bbbbbbbb-0000-4000-8000-0000000000c2'), '... and they''re not counted as in the call');
reset role; set local role authenticated;
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-0000000000c2', true);
select public.sbc_ok(not public.call_ping((select v from public.sbc_ids where k = 'call'), false), '... and a ping doesn''t keep them in');
reset role;
select public.sbc_ok(not (select here from public.call_people where call_id = (select v from public.sbc_ids where k = 'call') and user_id = 'bbbbbbbb-0000-4000-8000-0000000000c2'), '... it takes them out');
rollback to savepoint sbc_left;
set local role service_role;
select public.sbc_ok((select count(*) from public.call_auth((select v from public.sbc_ids where k = 'call'), 'cccccccc-0000-4000-8000-0000000000c3')) = 0, 'call_auth knows nothing for someone outside the group');
select public.sbc_ok((select here and not notes_on and not included from public.call_auth((select v from public.sbc_ids where k = 'call'), 'bbbbbbbb-0000-4000-8000-0000000000c2')), 'call_auth: Bob is here, notes are off');

-- Notes: off until someone asks; then each person decides for themselves
select public.sbc_ok(public.call_add_segment((select v from public.sbc_ids where k = 'call'), 'aaaaaaaa-0000-4000-8000-0000000000c1', 0, 1000, 'before notes') is null, 'no line while notes are off');
reset role; set local role authenticated;
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-0000000000c2', true);
select public.sbc_ok((public.call_set_notes((select v from public.sbc_ids where k = 'call'), true) ->> 'notes_on')::boolean, 'Bob turns notes on');
reset role; set local role service_role;
select public.sbc_ok(public.call_add_segment((select v from public.sbc_ids where k = 'call'), 'aaaaaaaa-0000-4000-8000-0000000000c1', 0, 1000, 'not asked yet') is null, 'no line for Ann before she says Include Me');
reset role; set local role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
select public.sbc_ok(public.call_consent((select v from public.sbc_ids where k = 'call'), true), 'Ann says Include Me');
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-0000000000c2', true);
select public.sbc_ok(public.call_consent((select v from public.sbc_ids where k = 'call'), false), 'Bob says Not Me');
reset role; set local role service_role;
select public.sbc_ok(public.call_add_segment((select v from public.sbc_ids where k = 'call'), 'aaaaaaaa-0000-4000-8000-0000000000c1', 2000, 5000, 'I''ll do the intro slides by Thursday') is not null, 'Ann''s line is kept');
select public.sbc_ok(public.call_add_segment((select v from public.sbc_ids where k = 'call'), 'bbbbbbbb-0000-4000-8000-0000000000c2', 6000, 8000, 'Bob said no') is null, 'Bob''s line is never kept');
select public.sbc_ok(public.call_add_segment((select v from public.sbc_ids where k = 'call'), 'aaaaaaaa-0000-4000-8000-0000000000c1', 9000, 9000, '   ') is null, 'an empty line is dropped');
select public.sbc_ok((select speaker_name from public.call_segments where text like 'I''ll do%') = 'Ann', 'a line carries who said it');
select public.sbc_ok((public.call_recap_input((select v from public.sbc_ids where k = 'call')) -> 'segments' -> 0 ->> 'text') like 'I''ll do%', 'the recap input has the transcript');
select public.sbc_ok(jsonb_array_length(public.call_recap_input((select v from public.sbc_ids where k = 'call')) -> 'members') = 4, 'the recap input has the group''s members');
select public.sbc_ok((select bool_or((p ->> 'included')::boolean) and not bool_and((p ->> 'included')::boolean) from jsonb_array_elements(public.call_recap_input((select v from public.sbc_ids where k = 'call')) -> 'people') p), 'the recap input says who''s in the notes');

-- Changing your mind stops your lines from then on
reset role; set local role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
select public.call_consent((select v from public.sbc_ids where k = 'call'), false);
reset role; set local role service_role;
select public.sbc_ok(public.call_add_segment((select v from public.sbc_ids where k = 'call'), 'aaaaaaaa-0000-4000-8000-0000000000c1', 10000, 11000, 'after Not Me') is null, 'Not Me stops Ann''s lines straight away');
reset role; set local role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
select public.call_consent((select v from public.sbc_ids where k = 'call'), true);

-- Members read the transcript; others don't
select public.sbc_ok((select count(*) from public.call_segments) = 1, 'members read the call''s transcript');
select set_config('request.jwt.claim.sub', 'cccccccc-0000-4000-8000-0000000000c3', true);
select public.sbc_ok((select count(*) from public.call_segments) = 0, 'someone outside the group reads none of it');
select public.sbc_ok(public.sbc_try('select public.call_consent(''' || (select v from public.sbc_ids where k = 'call') || ''', true)') like '%SB_CALL_MEMBER%', '... and can''t answer for the call');

-- The recap, its tasks and their answers
reset role; set local role service_role;
select public.sbc_ok(public.call_recap_save((select v from public.sbc_ids where k = 'call'),
  '{"summary": "Planned the poster.", "actionItems": [{"key": "k-intro", "title": "Draft the intro slides", "assignee": null}, {"key": "k-logo", "title": "Make a logo", "assignee": null}]}'::jsonb, 'aaaaaaaa-0000-4000-8000-0000000000c1'), 'the Worker saves the recap');
reset role;
insert into public.group_task_lists (id, group_id, title, created_by) values ('77777777-0000-4000-8000-0000000000c7', '99999999-0000-4000-8000-0000000000c9', 'From Calls', 'aaaaaaaa-0000-4000-8000-0000000000c1');
insert into public.group_tasks (id, list_id, group_id, title, assignee_id, created_by) values ('66666666-0000-4000-8000-0000000000c6', '77777777-0000-4000-8000-0000000000c7', '99999999-0000-4000-8000-0000000000c9', 'Draft the intro slides', 'bbbbbbbb-0000-4000-8000-0000000000c2', 'aaaaaaaa-0000-4000-8000-0000000000c1');
set local role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
select public.sbc_ok(public.call_task_link((select v from public.sbc_ids where k = 'call'), 'k-intro', '66666666-0000-4000-8000-0000000000c6'), 'Ann links the recap''s item to the task she added');
select public.sbc_ok((select recap -> 'actionItems' -> 0 ->> 'answer' = 'waiting' and recap -> 'actionItems' -> 0 ->> 'assignee' = 'bbbbbbbb-0000-4000-8000-0000000000c2' from public.call_recaps), '... and it waits for Bob');
select public.sbc_ok(not public.call_task_link((select v from public.sbc_ids where k = 'call'), 'k-none', '66666666-0000-4000-8000-0000000000c6'), 'an item that isn''t in the recap links nothing');
select public.sbc_ok(public.call_task_dismiss((select v from public.sbc_ids where k = 'call'), 'k-logo', true), 'Ann sets "Make a logo" aside: Not a Task');
select public.sbc_ok(not public.call_task_dismiss((select v from public.sbc_ids where k = 'call'), 'k-intro', true), 'a task already added can''t be set aside');
select set_config('request.jwt.claim.sub', 'cccccccc-0000-4000-8000-0000000000c3', true);
select public.sbc_ok(public.sbc_try('select public.call_task_dismiss(''' || (select v from public.sbc_ids where k = 'call') || ''', ''k-logo'', false)') like '%SB_CALL_MEMBER%', 'someone outside the group can''t');
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
-- the list is made again while the call goes on: what people did with it stays
reset role; set local role service_role;
select public.sbc_ok(public.call_recap_save((select v from public.sbc_ids where k = 'call'),
  '{"summary": "Planned more.", "actionItems": [{"key": "k-new", "title": "Book the printer", "assignee": null}, {"key": "k-logo", "title": "Make a logo", "assignee": null}, {"key": "k-intro", "title": "Draft intro", "assignee": "aaaaaaaa-0000-4000-8000-0000000000c1"}]}'::jsonb, 'aaaaaaaa-0000-4000-8000-0000000000c1'), 'the Worker saves the list again');
reset role;
select public.sbc_ok((select jsonb_array_length(recap -> 'actionItems') = 3 from public.call_recaps), 'still three items, nothing doubled');
select public.sbc_ok((select x ->> 'taskId' = '66666666-0000-4000-8000-0000000000c6' and x ->> 'assignee' = 'bbbbbbbb-0000-4000-8000-0000000000c2' and x ->> 'title' = 'Draft the intro slides' and x ->> 'answer' = 'waiting'
  from public.call_recaps, jsonb_array_elements(recap -> 'actionItems') x where x ->> 'key' = 'k-intro'), 'the added task keeps its task, person, title and answer');
select public.sbc_ok((select (x ->> 'dismissed')::boolean from public.call_recaps, jsonb_array_elements(recap -> 'actionItems') x where x ->> 'key' = 'k-logo'), 'Not a Task stays set aside');
reset role; set local role service_role;
select public.sbc_ok(public.call_recap_save((select v from public.sbc_ids where k = 'call'),
  '{"summary": "Shorter.", "actionItems": [{"key": "k-new", "title": "Book the printer", "assignee": null}]}'::jsonb, 'aaaaaaaa-0000-4000-8000-0000000000c1'), 'a list that leaves items out');
reset role;
select public.sbc_ok((select count(*) = 3 and bool_or(x ->> 'key' = 'k-intro') from public.call_recaps, jsonb_array_elements(recap -> 'actionItems') x), '... still keeps the added task and the one set aside');
select public.sbc_ok((select recap ->> 'summary' = 'Shorter.' from public.call_recaps), '... with the new summary');
reset role; set local role service_role;
select public.sbc_ok(public.call_recap_save((select v from public.sbc_ids where k = 'call'),
  '{"summary": "Again.", "actionItems": [{"key": "k-poster", "title": "Print the poster", "assignee": null}]}'::jsonb, 'aaaaaaaa-0000-4000-8000-0000000000c1'), 'the next list leaves out "Book the printer", which nobody has added or set aside yet');
reset role;
select public.sbc_ok((select count(*) = 4 and bool_or(x ->> 'key' = 'k-new' and x ->> 'title' = 'Book the printer' and not x ? 'dismissed') from public.call_recaps, jsonb_array_elements(recap -> 'actionItems') x),
  '... and it stays in the list, still waiting for someone to add it (a task heard once never disappears by itself)');
set local role authenticated;
select public.sbc_ok(public.sbc_try('select public.call_task_answer(''' || (select v from public.sbc_ids where k = 'call') || ''', ''66666666-0000-4000-8000-0000000000c6'', false)') like '%SB_CALL_TASK%', 'Ann can''t answer for Bob');
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-0000000000c2', true);
select public.sbc_ok(public.call_task_answer((select v from public.sbc_ids where k = 'call'), '66666666-0000-4000-8000-0000000000c6', false), 'Bob says Not Mine');
reset role;
select public.sbc_ok((select assignee_id is null from public.group_tasks where id = '66666666-0000-4000-8000-0000000000c6'), '... and the task is unassigned');
select public.sbc_ok((select x ->> 'answer' = 'not_mine' from public.call_recaps, jsonb_array_elements(recap -> 'actionItems') x where x ->> 'key' = 'k-intro'), '... and the recap says so');
set local role authenticated;

-- Deleting your own lines marks the recap for making again
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
select public.sbc_ok(public.call_delete_my_lines((select v from public.sbc_ids where k = 'call')) = 1, 'Ann deletes her lines');
select public.sbc_ok((select count(*) from public.call_segments) = 0 and (select stale from public.call_recaps), '... they''re gone and the recap is marked');

-- What someone said and then deleted doesn't come back from the last recap when it's made again
reset role;
insert into public.call_segments (call_id, group_id, user_id, speaker_name, start_ms, end_ms, text)
  select v, '99999999-0000-4000-8000-0000000000c9', u.id, u.n, u.at, u.at + 1000, u.t from public.sbc_ids,
    (values ('aaaaaaaa-0000-4000-8000-0000000000c1'::uuid, 'Ann', 20000, 'I will do the slides'), ('dddddddd-0000-4000-8000-0000000000c4'::uuid, 'Dee', 22000, 'I will print it')) u(id, n, at, t) where k = 'call';
update public.call_recaps set stale = false, recap = '{"summary": "S", "actionItems": [
  {"key": "a1", "title": "Do the slides", "evidence": "I will do the slides", "speaker": "aaaaaaaa-0000-4000-8000-0000000000c1"},
  {"key": "a2", "title": "Added already", "evidence": "I will do the intro", "speaker": "aaaaaaaa-0000-4000-8000-0000000000c1", "taskId": "66666666-0000-4000-8000-0000000000c6"},
  {"key": "d1", "title": "Print it", "evidence": "I will print it", "speaker": "dddddddd-0000-4000-8000-0000000000c4"}]}'::jsonb;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
select public.sbc_ok(public.call_delete_my_lines((select v from public.sbc_ids where k = 'call')) = 1, 'Ann deletes her lines again');
reset role;
select public.sbc_ok((select string_agg(x ->> 'key' || ':' || (x ->> 'evidence'), ',' order by i) = 'a1:,a2:,d1:I will print it' from public.call_recaps, jsonb_array_elements(recap -> 'actionItems') with ordinality t(x, i)),
  'her words go from the recap''s tasks at once; Dee''s stay');
-- (Ann says something else after: her deleted words still don't count)
insert into public.call_segments (call_id, group_id, user_id, speaker_name, start_ms, end_ms, text)
  select v, '99999999-0000-4000-8000-0000000000c9', 'aaaaaaaa-0000-4000-8000-0000000000c1', 'Ann', 30000, 31000, 'Hello again' from public.sbc_ids where k = 'call';
set local role service_role;
select public.sbc_ok(public.call_recap_save((select v from public.sbc_ids where k = 'call'), '{"summary": "Again.", "actionItems": []}'::jsonb, 'bbbbbbbb-0000-4000-8000-0000000000c2'), 'the recap is made again');
reset role;
select public.sbc_ok((select string_agg(x ->> 'key' || ':' || (x ->> 'evidence'), ',' order by x ->> 'key') = 'a2:,d1:I will print it' from public.call_recaps, jsonb_array_elements(recap -> 'actionItems') x),
  '... and what she said is not brought back: only the task already added (without her words) and Dee''s item stay');
delete from public.call_segments;
set local role authenticated;

-- Hosts: only whoever started the call or the owner can remove someone or end it
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-0000000000c2', true);
select public.sbc_ok(public.sbc_try('select public.call_remove(''' || (select v from public.sbc_ids where k = 'call') || ''', ''dddddddd-0000-4000-8000-0000000000c4'')') like '%SB_CALL_HOST%', 'Bob can''t remove Dee');
select public.sbc_ok(public.sbc_try('select public.call_end(''' || (select v from public.sbc_ids where k = 'call') || ''')') like '%SB_CALL_HOST%', 'Bob can''t end it for everyone');
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
select public.sbc_ok(public.call_remove((select v from public.sbc_ids where k = 'call'), 'bbbbbbbb-0000-4000-8000-0000000000c2'), 'Ann removes Bob');
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-0000000000c2', true);
select public.sbc_ok(public.sbc_try('select public.call_join(''' || (select v from public.sbc_ids where k = 'call') || ''')') like '%SB_CALL_REMOVED%', 'Bob can''t come back into that call');
reset role; set local role service_role;
select public.sbc_ok(public.call_session_owner((select v from public.sbc_ids where k = 'call'), 'sessBob001') is null, 'the Worker no longer accepts Bob''s session');
select public.sbc_ok(not public.call_attach_session((select v from public.sbc_ids where k = 'call'), 'bbbbbbbb-0000-4000-8000-0000000000c2', 'sessBob002'), '... or gives him a new one');
select public.sbc_ok((select count(*) from public.call_sessions((select v from public.sbc_ids where k = 'call'), 'aaaaaaaa-0000-4000-8000-0000000000c1')) = 0, '... and nobody is told to listen to him');

-- Banned from the group: no calls
reset role;
insert into public.group_bans (group_id, user_id) values ('99999999-0000-4000-8000-0000000000c9', 'eeeeeeee-0000-4000-8000-0000000000c5');
set local role authenticated;
select set_config('request.jwt.claim.sub', 'eeeeeeee-0000-4000-8000-0000000000c5', true);
select public.sbc_ok(public.sbc_try('select public.call_join(''' || (select v from public.sbc_ids where k = 'call') || ''')') like '%SB_CALL_BLOCKED%', 'a banned member can''t join');
select public.sbc_ok(not public.sbc_topic_ok('sbcall:99999999-0000-4000-8000-0000000000c9'), '... or listen on the call''s channel');
select set_config('request.jwt.claim.sub', 'dddddddd-0000-4000-8000-0000000000c4', true);
select public.sbc_ok(public.sbc_topic_ok('sbcall:99999999-0000-4000-8000-0000000000c9'), 'a member can use the call''s channel');
select public.sbc_ok(not public.sbc_topic_ok('sbcall:not-a-group'), 'a made-up channel name is refused');

-- Blocks: Dee is told before joining that someone she blocked is in the call
reset role;
insert into public.group_blocks (blocker_id, blocked_id) values ('dddddddd-0000-4000-8000-0000000000c4', 'aaaaaaaa-0000-4000-8000-0000000000c1');
set local role authenticated;
select set_config('request.jwt.claim.sub', 'dddddddd-0000-4000-8000-0000000000c4', true);
select public.sbc_ok(public.call_blocked_here((select v from public.sbc_ids where k = 'call')) = 1, 'Dee is told someone she blocked is in the call');

-- A full call
reset role;
update public.group_calls set max_people = 2 where id = (select v from public.sbc_ids where k = 'call');
update public.call_people set here = false where user_id = 'dddddddd-0000-4000-8000-0000000000c4';
delete from public.group_bans where user_id = 'eeeeeeee-0000-4000-8000-0000000000c5';
update public.call_people set here = true, removed = false, seen_at = now() where user_id = 'bbbbbbbb-0000-4000-8000-0000000000c2';
set local role authenticated;
select set_config('request.jwt.claim.sub', 'eeeeeeee-0000-4000-8000-0000000000c5', true);
select public.sbc_ok(public.sbc_try('select public.call_join(''' || (select v from public.sbc_ids where k = 'call') || ''')') like '%SB_CALL_FULL%', 'a full call says so');

-- Leaving: the last one out ends the call
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-0000000000c2', true);
select public.call_leave((select v from public.sbc_ids where k = 'call'));
select public.sbc_ok((select status from public.group_calls where id = (select v from public.sbc_ids where k = 'call')) = 'live', 'the call goes on while Ann is still in it');
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
select public.call_leave((select v from public.sbc_ids where k = 'call'));
select public.sbc_ok((select status from public.group_calls where id = (select v from public.sbc_ids where k = 'call')) = 'ended', 'the last one out ends it');
select public.sbc_ok(public.sbc_try('select public.call_set_notes(''' || (select v from public.sbc_ids where k = 'call') || ''', true)') like '%SB_CALL_MEMBER%', 'notes can''t be turned on in an ended call');

-- A call everyone dropped out of (no pings for 2 minutes) ends by itself
insert into public.sbc_ids values ('call2', (public.call_start('99999999-0000-4000-8000-0000000000c9') ->> 'id')::uuid);
reset role;
update public.call_people set seen_at = now() - interval '5 minutes' where call_id = (select v from public.sbc_ids where k = 'call2');
select public.sbc_ok(public.call_cleanup() >= 1, 'the cleanup ends a call nobody is pinging');
select public.sbc_ok((select status from public.group_calls where id = (select v from public.sbc_ids where k = 'call2')) = 'ended', '... and it''s ended');

-- Free groups: notes in 2 calls a month, 8 people a call (where the paywall is on; with it off every group gets Pro's)
do $$
begin
  if to_regclass('public.studyboard_config') is not null and to_regprocedure('public.plans_group_is_pro(uuid)') is not null then
    insert into public.studyboard_config (key, value) values ('paywall', 'true'::jsonb) on conflict (key) do update set value = 'true'::jsonb;
  end if;
end $$;
create table public.sbc_flags (pro boolean);
grant select on public.sbc_flags to public;
insert into public.sbc_flags select public.sbc_group_pro('99999999-0000-4000-8000-0000000000c9');
set local role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
insert into public.sbc_ids values ('call3', (public.call_start('99999999-0000-4000-8000-0000000000c9') ->> 'id')::uuid);
select public.sbc_ok((select max_people from public.group_calls where id = (select v from public.sbc_ids where k = 'call3')) = case when (select pro from public.sbc_flags) then 25 else 8 end, 'a free group''s call holds 8, a Pro group''s 25');
select public.sbc_ok((select pro from public.sbc_flags)
  or public.sbc_try('select public.call_set_notes(''' || (select v from public.sbc_ids where k = 'call3') || ''', true)') = 'ok', 'a free group''s second call with notes is allowed');
reset role;
update public.group_calls set status = 'ended' where id = (select v from public.sbc_ids where k = 'call3');
set local role authenticated;
insert into public.sbc_ids values ('call4', (public.call_start('99999999-0000-4000-8000-0000000000c9') ->> 'id')::uuid);
select public.sbc_ok((select pro from public.sbc_flags)
  or public.sbc_try('select public.call_set_notes(''' || (select v from public.sbc_ids where k = 'call4') || ''', true)') like '%SB_CALL_NOTES_LIMIT%', 'a free group''s third call with notes this month is refused');
select public.sbc_ok(public.sbc_try('select public.sbc_group_pro(''99999999-0000-4000-8000-0000000000c9'')') like 'err:42501%', 'the helpers can''t be run directly');

-- What a group's calls get, how long a call lasts, and how far back recaps go (free: 4 hours, 60 days, 5 questions a day)
select public.sbc_ok((select (x ->> 'max_minutes')::int = case when f.pro then 480 else 240 end and (x ->> 'history_days')::int = case when f.pro then 0 else 60 end
  and (x ->> 'asks_per_day')::int = case when f.pro then 40 else 5 end from (select public.call_group_info('99999999-0000-4000-8000-0000000000c9') x) y, public.sbc_flags f),
  'call_group_info: a free group''s calls last 4 hours, show 60 days of recaps and answer 5 questions a day (Pro: 8 hours, all, 40)');
select set_config('request.jwt.claim.sub', 'cccccccc-0000-4000-8000-0000000000c3', true);
select public.sbc_ok(public.sbc_try('select public.call_group_info(''99999999-0000-4000-8000-0000000000c9'')') like '%SB_CALL_MEMBER%', '... only for its members');
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
reset role;
savepoint sbc_long;
update public.group_calls set started_at = now() - interval '9 hours' where id = (select v from public.sbc_ids where k = 'call4');
insert into public.call_recaps (call_id, group_id, started_at, recap) values ((select v from public.sbc_ids where k = 'call4'), '99999999-0000-4000-8000-0000000000c9', now() - interval '90 days', '{"summary": "Old."}');
set local role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
select public.sbc_ok((select pro from public.sbc_flags) or not exists (select 1 from public.call_recaps where call_id = (select v from public.sbc_ids where k = 'call4')), 'a free group doesn''t see recaps older than 60 days');
select public.sbc_ok((select pro from public.sbc_flags) or (public.call_group_info('99999999-0000-4000-8000-0000000000c9') ->> 'hidden_recaps')::int = 1, '... and is told how many it keeps for when it goes Pro');
select public.sbc_ok(not public.call_ping((select v from public.sbc_ids where k = 'call4'), false), 'a call past its group''s longest ends at the next ping');
select public.sbc_ok((select status = 'ended' and not exists (select 1 from public.call_people p where p.call_id = c.id and p.here) from public.group_calls c where c.id = (select v from public.sbc_ids where k = 'call4')), '... for everyone');
reset role;
rollback to savepoint sbc_long;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);

-- Quiz Together, in Ann's call (call4): Bob joins; Dee is in the group but not in the call; Cat isn't in the group
reset role;
insert into public.group_items (id, group_id, user_id, author_name, kind, ref_id, title, data)
  values ('77777777-0000-4000-8000-0000000000c7', '99999999-0000-4000-8000-0000000000c9', 'aaaaaaaa-0000-4000-8000-0000000000c1', 'Ann', 'deck', 'd1', 'Cell Bio', '{"cards": []}');
create table public.sbc_q (q jsonb);
grant all on public.sbc_q to public;
insert into public.sbc_q values ('[{"id": "c1", "kind": "card", "stem": "Powerhouse of the cell?", "options": ["Ribosome", "Mitochondria", "Nucleus"], "correct": 1},
  {"id": "q2", "kind": "question", "stem": "ATP stands for?", "options": ["Adenosine triphosphate", "Amino tri-protein"], "correct": 0, "answer": "Adenosine triphosphate"}]');
set local role authenticated;
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-0000000000c2', true);
select public.call_join((select v from public.sbc_ids where k = 'call4'));
select set_config('request.jwt.claim.sub', 'cccccccc-0000-4000-8000-0000000000c3', true);
select public.sbc_ok(public.sbc_try('select public.call_quiz_start(''' || (select v from public.sbc_ids where k = 'call4') || ''', null, ''x'', (select q from public.sbc_q))') like '%SB_CALL_MEMBER%', 'someone outside the group can''t start a quiz');
select set_config('request.jwt.claim.sub', 'dddddddd-0000-4000-8000-0000000000c4', true);
select public.sbc_ok(public.sbc_try('select public.call_quiz_start(''' || (select v from public.sbc_ids where k = 'call4') || ''', null, ''x'', (select q from public.sbc_q))') like '%SB_CALL_MEMBER%', '... nor a member who isn''t in the call');
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
select public.sbc_ok(public.sbc_try('select public.call_quiz_start(''' || (select v from public.sbc_ids where k = 'call4') || ''', null, ''x'', ''[{"stem": "One answer only", "options": ["A"], "correct": 0}]'')') like '%SB_CALL_QUIZ%', 'a question with one answer is refused');
select public.sbc_ok(public.sbc_try('select public.call_quiz_start(''' || (select v from public.sbc_ids where k = 'call4') || ''', null, ''x'', ''[{"stem": "Out of range", "options": ["A", "B"], "correct": 2}]'')') like '%SB_CALL_QUIZ%', '... and one whose right answer isn''t there');
select public.sbc_ok(public.sbc_try('select public.call_quiz_start(''' || (select v from public.sbc_ids where k = 'call4') || ''', gen_random_uuid(), ''x'', (select q from public.sbc_q))') like '%SB_CALL_QUIZ%', '... and a deck that isn''t the group''s');
insert into public.sbc_ids values ('quiz', public.call_quiz_start((select v from public.sbc_ids where k = 'call4'), '77777777-0000-4000-8000-0000000000c7', 'Cell Bio', (select q from public.sbc_q)));
select public.sbc_ok((select v from public.sbc_ids where k = 'quiz') is not null, 'Ann starts a quiz from the group''s deck');
select public.sbc_ok(public.sbc_try('select public.call_quiz_start(''' || (select v from public.sbc_ids where k = 'call4') || ''', null, ''x'', (select q from public.sbc_q))') like '%SB_CALL_QUIZ%', 'one quiz at a time in a call');
select public.sbc_ok(public.sbc_try('select * from public.call_quizzes') like 'err:42501%' and public.sbc_try('select * from public.call_quiz_answers') like 'err:42501%', 'the quiz tables can''t be read directly');
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-0000000000c2', true);
select public.sbc_ok((select x -> 'q' ->> 'stem' = 'Powerhouse of the cell?' and not (x -> 'q' ? 'correct') and x ->> 'phase' = 'ask' and (x ->> 'total')::int = 2
  from (select public.call_quiz_state((select v from public.sbc_ids where k = 'call4')) x) y), 'Bob sees the first question, without its answer');
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
select public.sbc_ok(public.call_quiz_answer((select v from public.sbc_ids where k = 'quiz'), 0, 1), 'Ann answers');
select public.sbc_ok(not public.call_quiz_answer((select v from public.sbc_ids where k = 'quiz'), 0, 0), '... and her first answer is the one that counts');
select public.sbc_ok(not public.call_quiz_answer((select v from public.sbc_ids where k = 'quiz'), 1, 0), 'nobody can answer a question before it''s asked');
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-0000000000c2', true);
select public.sbc_ok((select jsonb_array_length(x -> 'answered') = 1 and jsonb_array_length(x -> 'picks') = 0 and jsonb_array_length(x -> 'scores') = 0 and (x -> 'mine') = '[]'::jsonb
  from (select public.call_quiz_state((select v from public.sbc_ids where k = 'call4')) x) y), 'Bob sees that Ann answered, but not what she picked, and no scores yet');
select set_config('request.jwt.claim.sub', 'dddddddd-0000-4000-8000-0000000000c4', true);
select public.sbc_ok(public.sbc_try('select public.call_quiz_answer(''' || (select v from public.sbc_ids where k = 'quiz') || ''', 0, 1)') like '%SB_CALL_MEMBER%', 'Dee, not in the call, can''t answer');
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-0000000000c2', true);
select public.sbc_ok(public.sbc_try('select public.call_quiz_answer(''' || (select v from public.sbc_ids where k = 'quiz') || ''', 0, 7)') like '%SB_CALL_QUIZ%', 'an answer that isn''t one of the choices is refused');
select public.sbc_ok(public.call_quiz_answer((select v from public.sbc_ids where k = 'quiz'), 0, 0), 'Bob answers (wrong)');
select public.sbc_ok((select x ->> 'phase' = 'reveal' and (x -> 'q' ->> 'correct')::int = 1 and jsonb_array_length(x -> 'picks') = 2
    and x -> 'scores' -> 0 ->> 'name' = 'Ann' and (x -> 'scores' -> 0 ->> 'right')::int = 1 and (x -> 'scores' -> 1 ->> 'right')::int = 0 and (x -> 'mine' -> 0 ->> 'correct')::boolean = false
  from (select public.call_quiz_state((select v from public.sbc_ids where k = 'call4')) x) y), 'everyone in the call answered, so the answer shows, with who picked what and the scores');
select public.sbc_ok(public.call_quiz_step((select v from public.sbc_ids where k = 'quiz'), 0, 'next'), 'Bob moves on to the next question');
select public.sbc_ok(not public.call_quiz_step((select v from public.sbc_ids where k = 'quiz'), 0, 'next'), '... and a second Next on the same question does nothing');
select public.sbc_ok((select (x ->> 'at')::int = 1 and x ->> 'phase' = 'ask' and jsonb_array_length(x -> 'answered') = 0 from (select public.call_quiz_state((select v from public.sbc_ids where k = 'call4')) x) y), 'question 2 is asked');
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
select public.sbc_ok(not public.call_quiz_step((select v from public.sbc_ids where k = 'quiz'), 1, 'next'), 'Next needs the answer shown first');
select public.sbc_ok(public.call_quiz_step((select v from public.sbc_ids where k = 'quiz'), 1, 'reveal'), 'Ann shows the answer before everyone has answered');
select public.sbc_ok(public.call_quiz_step((select v from public.sbc_ids where k = 'quiz'), 1, 'next'), 'Next after the last question ...');
select public.sbc_ok((select x ->> 'phase' = 'done' and jsonb_array_length(x -> 'questions') = 2 and x -> 'questions' -> 1 ->> 'answer' = 'Adenosine triphosphate'
  from (select public.call_quiz_state((select v from public.sbc_ids where k = 'call4')) x) y), '... ends the quiz, and its questions and answers are there to review');
select public.sbc_ok(public.call_quiz_start((select v from public.sbc_ids where k = 'call4'), null, 'Again', (select q from public.sbc_q)) is not null, 'a new quiz can start once the last one is done');
select set_config('request.jwt.claim.sub', 'cccccccc-0000-4000-8000-0000000000c3', true);
select public.sbc_ok(public.sbc_try('select public.call_quiz_state(''' || (select v from public.sbc_ids where k = 'call4') || ''')') like '%SB_CALL_MEMBER%', 'someone outside the group can''t see the quiz');
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
-- Show a Board: in Ann's call (call4), with Bob in it; Dee is in the group but not the call
reset role;
insert into public.group_boards (id, group_id, created_by, name) values ('88888888-0000-4000-8000-0000000000b1', '99999999-0000-4000-8000-0000000000c9', 'aaaaaaaa-0000-4000-8000-0000000000c1', 'Cell Diagram');
insert into public.group_boards (id, group_id, created_by, name, deleted) values ('88888888-0000-4000-8000-0000000000b2', '99999999-0000-4000-8000-0000000000c9', 'aaaaaaaa-0000-4000-8000-0000000000c1', 'Old Board', true);
insert into public.group_maps (id, group_id, created_by, name) values ('88888888-0000-4000-8000-0000000000b3', '99999999-0000-4000-8000-0000000000c9', 'aaaaaaaa-0000-4000-8000-0000000000c1', 'Krebs Cycle');
set local role authenticated;
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-0000000000c2', true);
select public.sbc_ok((select x -> 'shared' ->> 'name' = 'Cell Diagram' and x -> 'shared' ->> 'kind' = 'board' and x -> 'shared' ->> 'by' = 'bbbbbbbb-0000-4000-8000-0000000000c2'
  from (select public.call_share((select v from public.sbc_ids where k = 'call4'), 'board', '88888888-0000-4000-8000-0000000000b1') x) y), 'Bob shows the group''s whiteboard in the call');
select public.sbc_ok((select shared ->> 'id' from public.group_calls where id = (select v from public.sbc_ids where k = 'call4')) = '88888888-0000-4000-8000-0000000000b1', '... and everyone in the group sees what''s showing');
select public.sbc_ok(public.sbc_try('select public.call_share(''' || (select v from public.sbc_ids where k = 'call4') || ''', ''board'', ''88888888-0000-4000-8000-0000000000b2'')') like '%SB_CALL_SHARE%', 'a deleted board can''t be shown');
select public.sbc_ok(public.sbc_try('select public.call_share(''' || (select v from public.sbc_ids where k = 'call4') || ''', ''board'', ''88888888-0000-4000-8000-0000000000b3'')') like '%SB_CALL_SHARE%', '... nor a concept map passed off as a board');
select public.sbc_ok(public.sbc_try('select public.call_share(''' || (select v from public.sbc_ids where k = 'call4') || ''', ''deck'', ''88888888-0000-4000-8000-0000000000b1'')') like '%SB_CALL_SHARE%', '... nor anything that isn''t a board or a map');
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
select public.sbc_ok((public.call_share((select v from public.sbc_ids where k = 'call4'), 'map', '88888888-0000-4000-8000-0000000000b3') -> 'shared' ->> 'name') = 'Krebs Cycle', 'Ann switches to the group''s concept map');
select set_config('request.jwt.claim.sub', 'dddddddd-0000-4000-8000-0000000000c4', true);
select public.sbc_ok(public.sbc_try('select public.call_share(''' || (select v from public.sbc_ids where k = 'call4') || ''', null, null)') like '%SB_CALL_MEMBER%', 'someone not in the call can''t change what''s showing');
select set_config('request.jwt.claim.sub', 'cccccccc-0000-4000-8000-0000000000c3', true);
select public.sbc_ok(public.sbc_try('select public.call_share(''' || (select v from public.sbc_ids where k = 'call4') || ''', ''board'', ''88888888-0000-4000-8000-0000000000b1'')') like '%SB_CALL_MEMBER%', '... nor someone outside the group');
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-0000000000c2', true);
select public.sbc_ok(public.call_share((select v from public.sbc_ids where k = 'call4'), null, null) -> 'shared' = 'null'::jsonb, 'anyone in the call can stop showing it');
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
select public.sbc_ok(public.sbc_try('select public.call_ask_input(''99999999-0000-4000-8000-0000000000c9'', auth.uid())') like 'err:42501%', 'only the Worker can read the calls for Ask Our Calls');

-- Ask Our Calls (the Worker)
reset role; set local role service_role;
select public.sbc_ok(public.call_ask_input('99999999-0000-4000-8000-0000000000c9', 'cccccccc-0000-4000-8000-0000000000c3') is null, 'Ask Our Calls: nothing for someone outside the group');
select public.sbc_ok((select x -> 'group' ->> 'name' = 'Bio Calls' and jsonb_array_length(x -> 'calls') >= 1 and x -> 'calls' -> -1 -> 'recap' ->> 'summary' = 'Again.' and not (x -> 'calls' -> -1 -> 'recap' ? 'model')
  from (select public.call_ask_input('99999999-0000-4000-8000-0000000000c9', 'bbbbbbbb-0000-4000-8000-0000000000c2') x) y), 'a member gets the group''s calls with their recaps');
reset role;
update public.call_asks set n = 40 where user_id = 'bbbbbbbb-0000-4000-8000-0000000000c2';
set local role service_role;
select public.sbc_ok(public.call_ask_input('99999999-0000-4000-8000-0000000000c9', 'bbbbbbbb-0000-4000-8000-0000000000c2') ->> 'error' = 'limit', '... up to a number of questions a day');
reset role;
insert into public.group_bans (group_id, user_id) values ('99999999-0000-4000-8000-0000000000c9', 'dddddddd-0000-4000-8000-0000000000c4');
set local role service_role;
select public.sbc_ok(public.call_ask_input('99999999-0000-4000-8000-0000000000c9', 'dddddddd-0000-4000-8000-0000000000c4') ->> 'error' = 'blocked', '... and not for someone banned from the group');
reset role;

-- Calls never cost anything: what each person receives is counted, and the Worker can pause calls (a new group, "Pause Calls")
reset role;
create table public.sbc_num (k text primary key, v bigint);
grant all on public.sbc_num to public;
insert into public.study_groups (id, name, course, owner_id, invite_code) values ('77777777-0000-4000-8000-0000000000c7', 'Pause Calls', 'BIOL 201', 'aaaaaaaa-0000-4000-8000-0000000000c1', 'CALL-PAUSE');
insert into public.group_members (group_id, user_id, role, display_name) values
  ('77777777-0000-4000-8000-0000000000c7', 'aaaaaaaa-0000-4000-8000-0000000000c1', 'owner', 'Ann'), ('77777777-0000-4000-8000-0000000000c7', 'bbbbbbbb-0000-4000-8000-0000000000c2', 'member', 'Bob'),
  ('77777777-0000-4000-8000-0000000000c7', 'cccccccc-0000-4000-8000-0000000000c3', 'member', 'Cat');
insert into public.study_groups (id, name, course, owner_id, invite_code) values ('66666666-0000-4000-8000-0000000000c6', 'Quiet Group', 'BIOL 201', 'bbbbbbbb-0000-4000-8000-0000000000c2', 'CALL-QUIET');
insert into public.group_members (group_id, user_id, role, display_name) values ('66666666-0000-4000-8000-0000000000c6', 'bbbbbbbb-0000-4000-8000-0000000000c2', 'owner', 'Bob');
set local role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
insert into public.sbc_ids values ('call5', (public.call_start('77777777-0000-4000-8000-0000000000c7') ->> 'id')::uuid);
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-0000000000c2', true);
select public.sbc_ok(public.sbc_try('select public.call_join(''' || (select v from public.sbc_ids where k = 'call5') || ''')') = 'ok', 'Bob joins Ann''s call in Pause Calls');
select public.sbc_ok(public.sbc_try('select * from public.call_usage') like 'err:42501%' and public.sbc_try('select * from public.call_pause') like 'err:42501%', 'members can''t read or change the calls'' usage or the pause');
select public.sbc_ok(public.sbc_try('select public.call_pause_set(''none'', null, ''me'', 0)') like 'err:42501%' and public.sbc_try('select * from public.call_usage_days(31)') like 'err:42501%', '... and only the Worker sets the pause and reads the usage');
reset role; set local role service_role;
select public.call_attach_session((select v from public.sbc_ids where k = 'call5'), 'aaaaaaaa-0000-4000-8000-0000000000c1', 'sessAnn005');
select public.call_attach_session((select v from public.sbc_ids where k = 'call5'), 'bbbbbbbb-0000-4000-8000-0000000000c2', 'sessBob005');
insert into public.sbc_num values ('base', coalesce((select bytes from public.call_usage_days(31) where day = (now() at time zone 'UTC')::date), 0));
reset role;
update public.call_people set seen_at = now() - interval '30 seconds' where call_id = (select v from public.sbc_ids where k = 'call5') and user_id = 'aaaaaaaa-0000-4000-8000-0000000000c1';
set local role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
select public.sbc_ok(public.call_ping((select v from public.sbc_ids where k = 'call5'), false, 50000), 'Ann pings, saying what she received');
reset role;
select public.sbc_ok((select sum(bytes) from public.call_usage where day = (now() at time zone 'UTC')::date) = (select v from public.sbc_num where k = 'base') + 50000, '... and exactly that is counted');
update public.call_people set seen_at = now() - interval '10 seconds' where call_id = (select v from public.sbc_ids where k = 'call5') and user_id = 'aaaaaaaa-0000-4000-8000-0000000000c1';
set local role authenticated;
select public.sbc_ok(public.call_ping((select v from public.sbc_ids where k = 'call5'), false), 'a ping that can''t say what it received (a phone)');
reset role;
select public.sbc_ok((select sum(bytes) from public.call_usage where day = (now() at time zone 'UTC')::date) - (select v from public.sbc_num where k = 'base') - 50000 between 79000 and 82000, '... counts 64 kbit/s for the one voice she hears (10 s: 80 kB)');
update public.sbc_num set v = (select sum(bytes) from public.call_usage where day = (now() at time zone 'UTC')::date) where k = 'base';
update public.call_people set seen_at = now() - interval '10 seconds' where call_id = (select v from public.sbc_ids where k = 'call5') and user_id = 'aaaaaaaa-0000-4000-8000-0000000000c1';
set local role authenticated;
select public.call_ping((select v from public.sbc_ids where k = 'call5'), false, 999999999999);
reset role;
select public.sbc_ok((select sum(bytes) from public.call_usage where day = (now() at time zone 'UTC')::date) - (select v from public.sbc_num where k = 'base') between 158000 and 164000, 'an app can''t claim more than 128 kbit/s a voice');
update public.sbc_num set v = (select sum(bytes) from public.call_usage where day = (now() at time zone 'UTC')::date) where k = 'base';
update public.call_people set seen_at = now() - interval '1 hour' where call_id = (select v from public.sbc_ids where k = 'call5') and user_id = 'aaaaaaaa-0000-4000-8000-0000000000c1';
set local role authenticated;
select public.call_ping((select v from public.sbc_ids where k = 'call5'), false);
reset role;
select public.sbc_ok((select sum(bytes) from public.call_usage where day = (now() at time zone 'UTC')::date) - (select v from public.sbc_num where k = 'base') between 950000 and 970000, 'a ping after a long gap counts at most 2 minutes');
set local role service_role;
select public.sbc_ok((select bytes from public.call_usage_days(31) where day = (now() at time zone 'UTC')::date) = (select sum(bytes) from public.call_usage where day = (now() at time zone 'UTC')::date), 'the Worker reads each day''s total');

-- Paused for new calls: nobody starts one or joins, but the call already going carries on
select public.sbc_ok(public.call_pause_set('new', now() + interval '3 days', 'meter', 950.5), 'the Worker pauses new calls');
reset role; set local role authenticated;
select set_config('request.jwt.claim.sub', 'cccccccc-0000-4000-8000-0000000000c3', true);
select public.sbc_ok(public.sbc_try('select public.call_join(''' || (select v from public.sbc_ids where k = 'call5') || ''')') like '%SB_CALL_PAUSED: Calls are paused for now%They''re back on%', 'Cat can''t join while calls are paused, and is told when they''re back');
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-0000000000c2', true);
select public.sbc_ok(public.sbc_try('select public.call_start(''66666666-0000-4000-8000-0000000000c6'')') like '%SB_CALL_PAUSED%', '... and nobody starts a new call');
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
select public.sbc_ok(public.call_ping((select v from public.sbc_ids where k = 'call5'), false), 'Ann''s call carries on (nobody is cut off)');
select public.sbc_ok(public.sbc_try('select public.call_join(''' || (select v from public.sbc_ids where k = 'call5') || ''')') = 'ok', '... and she can still reconnect to it');
select public.sbc_ok(public.call_group_info('77777777-0000-4000-8000-0000000000c7') ->> 'paused' = 'new' and (public.call_group_info('77777777-0000-4000-8000-0000000000c7') ->> 'paused_until') is not null, 'the group page knows calls are paused, and until when');
-- once "until" has passed it's over by itself
reset role; update public.call_pause set until = now() - interval '1 minute'; set local role authenticated;
select set_config('request.jwt.claim.sub', 'cccccccc-0000-4000-8000-0000000000c3', true);
select public.sbc_ok(public.sbc_try('select public.call_join(''' || (select v from public.sbc_ids where k = 'call5') || ''')') = 'ok', 'when the pause runs out, Cat joins');
-- Paused all the way: calls going on end at the next ping
reset role; set local role service_role;
select public.call_pause_set('all', now() + interval '2 days', 'count', 890);
reset role; set local role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-0000000000c1', true);
select public.sbc_ok(not public.call_ping((select v from public.sbc_ids where k = 'call5'), false, 1000), 'paused all the way: the next ping ends the call');
reset role;
select public.sbc_ok((select status from public.group_calls where id = (select v from public.sbc_ids where k = 'call5')) = 'ended'
  and not exists (select 1 from public.call_people where call_id = (select v from public.sbc_ids where k = 'call5') and here), '... with everyone out of it');
set local role authenticated;
select public.sbc_ok(public.sbc_try('select public.call_start(''77777777-0000-4000-8000-0000000000c7'')') like '%SB_CALL_PAUSED%', '... and no new one starts');
reset role; set local role service_role;
select public.sbc_ok(public.call_pause_set('none', null, 'meter', 12) and not public.call_pause_set('maybe', null, 'x', 0), 'the Worker turns calls back on (and only sets a pause it knows)');
reset role; set local role authenticated;
select public.sbc_ok(public.sbc_try('select public.call_start(''77777777-0000-4000-8000-0000000000c7'')') = 'ok', 'calls start again');
reset role;

-- Signed out: nothing
reset role;
set local role anon;
select public.sbc_ok(public.sbc_try('select * from public.group_calls') like 'err:42501%', 'signed-out visitors can''t see calls');
select public.sbc_ok(public.sbc_try('select public.call_start(''99999999-0000-4000-8000-0000000000c9'')') like 'err:42501%', '... or start one');
reset role;

select n, name as passed from public.sbc_log order by n;
select pro as group_was_pro_in_free_checks from public.sbc_flags;
rollback;
