-- Studyboard: peer review self-test
-- Run it in the SQL Editor after supabase-peer-review.sql. It makes test accounts, checks the rules and rolls everything
-- back. Expect "ALL n PEER REVIEW CHECKS PASSED".

begin;
create table public.sbx_log (n serial, name text);
grant all on public.sbx_log to public;
grant usage on sequence public.sbx_log_n_seq to public;
create function public.sbx_ok(c boolean, name text) returns void language plpgsql as $f$
begin if c is not true then raise exception 'PEER REVIEW TEST FAILED: %', name; end if; insert into public.sbx_log (name) values (name); end $f$;
create function public.sbx_try(q text) returns text language plpgsql as $f$
declare n bigint; begin execute q; get diagnostics n = row_count; return 'ok:' || n; exception when others then return 'err:' || sqlstate || ':' || sqlerrm; end $f$;
create function public.sbx_val(q text) returns text language plpgsql as $f$
declare v text; begin execute q into v; return v; exception when others then return 'err:' || sqlerrm; end $f$;
create function public.sbx_as(uid text) returns void language plpgsql as $f$
begin perform set_config('request.jwt.claim.sub', uid, true); perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true); end $f$;
grant execute on function public.sbx_ok(boolean, text), public.sbx_try(text), public.sbx_val(text), public.sbx_as(text) to public;

-- Ann asks Bob and Dan for feedback. Cat is a stranger. Eve is Ann's friend but not asked.
insert into auth.users (id, email) values
  ('a3000000-0000-4000-8000-00000000000a', 'a-pr-test@example.com'), ('b3000000-0000-4000-8000-00000000000b', 'b-pr-test@example.com'),
  ('c3000000-0000-4000-8000-00000000000c', 'c-pr-test@example.com'), ('d3000000-0000-4000-8000-00000000000d', 'd-pr-test@example.com'),
  ('e3000000-0000-4000-8000-00000000000e', 'e-pr-test@example.com');
insert into public.study_profiles (user_id, display_name, birth_date) values
  ('a3000000-0000-4000-8000-00000000000a', 'Ann', '2004-01-01'), ('b3000000-0000-4000-8000-00000000000b', 'Bob', '2004-01-01'),
  ('c3000000-0000-4000-8000-00000000000c', 'Cat', '2004-01-01'), ('d3000000-0000-4000-8000-00000000000d', 'Dan', '2004-01-01'),
  ('e3000000-0000-4000-8000-00000000000e', 'Eve', '2004-01-01')
on conflict (user_id) do update set display_name = excluded.display_name, birth_date = excluded.birth_date;
insert into public.friendships (a, b, requested_by, status, accepted_at) values
  ('a3000000-0000-4000-8000-00000000000a', 'b3000000-0000-4000-8000-00000000000b', 'a3000000-0000-4000-8000-00000000000a', 'accepted', now()),
  ('a3000000-0000-4000-8000-00000000000a', 'd3000000-0000-4000-8000-00000000000d', 'a3000000-0000-4000-8000-00000000000a', 'accepted', now()),
  ('a3000000-0000-4000-8000-00000000000a', 'e3000000-0000-4000-8000-00000000000e', 'a3000000-0000-4000-8000-00000000000a', 'accepted', now());

set local role authenticated;

-- Asking
select public.sbx_as('a3000000-0000-4000-8000-00000000000a');
select public.sbx_ok(public.sbx_try($$select public.create_peer_review('Essay', 'paper', '', '[]', null, false,
  '[{"id":"f1000000-0000-4000-8000-000000000001","name":"essay.pdf","path":"c3000000-0000-4000-8000-00000000000c/pr/r1000000/x.pdf"}]', array['b3000000-0000-4000-8000-00000000000b']::uuid[], 'aa000000-0000-4000-8000-0000000000a1')$$) like 'err:%folder%',
  'A file outside your own review folder is refused');
select public.sbx_ok(public.sbx_try($$select public.create_peer_review('Essay', 'paper', '', '[]', null, false, '[{"name":"x","path":"a3000000-0000-4000-8000-00000000000a/pr/aa000000-0000-4000-8000-0000000000a2/x.pdf"}]', array['c3000000-0000-4000-8000-00000000000c']::uuid[], 'aa000000-0000-4000-8000-0000000000a2')$$) like 'err:%friends%',
  'Only friends can be asked');
select public.sbx_ok(public.create_peer_review('My Essay', 'paper', 'Is section 2 convincing?', '["Thesis","Evidence"]', null, false,
  '[{"id":"f1000000-0000-4000-8000-000000000001","name":"essay.pdf","mime":"application/pdf","size":1000,"path":"a3000000-0000-4000-8000-00000000000a/pr/aa000000-0000-4000-8000-0000000000aa/f1-essay.pdf"},
    {"id":"f1000000-0000-4000-8000-000000000002","name":"rubric.pdf","path":"a3000000-0000-4000-8000-00000000000a/pr/aa000000-0000-4000-8000-0000000000aa/f2-rubric.pdf"}]',
  array['b3000000-0000-4000-8000-00000000000b', 'c3000000-0000-4000-8000-00000000000c', 'd3000000-0000-4000-8000-00000000000d']::uuid[], 'aa000000-0000-4000-8000-0000000000aa') = 'aa000000-0000-4000-8000-0000000000aa',
  'Ann asks Bob, Dan (and Cat, who is skipped)');
select public.sbx_ok(public.sbx_val($$select count(*) from public.peer_review_people where review_id = 'aa000000-0000-4000-8000-0000000000aa'$$) = '2', 'Two people asked: the stranger was left out');
select public.sbx_ok(public.sbx_val($$select role from public.peer_review_files where id = 'f1000000-0000-4000-8000-000000000002'$$) = 'extra', 'The second file is an extra');
select public.sbx_ok(public.sbx_val($$select mine::text || '/' || jsonb_array_length(people) || '/' || jsonb_array_length(files) from public.my_peer_reviews()$$) = 'true/2/2', 'Ann sees her review with two people and two files');
select public.sbx_ok(public.sbx_try($$insert into public.peer_reviews (owner_id, title) values ('a3000000-0000-4000-8000-00000000000a', 'x')$$) like 'err:42501%', 'No making reviews around the function');

-- Who can see it
select public.sbx_as('c3000000-0000-4000-8000-00000000000c');
select public.sbx_ok(public.sbx_val($$select count(*) from public.my_peer_reviews()$$) = '0', 'Cat sees nothing');
select public.sbx_ok(public.sbx_val($$select count(*) from public.peer_review_files$$) = '0', 'Cat can''t read the files list');
select public.sbx_ok(not public.sbpr_file_ok('a3000000-0000-4000-8000-00000000000a/pr/aa000000-0000-4000-8000-0000000000aa/f1-essay.pdf'), 'Cat can''t download the file');
select public.sbx_as('e3000000-0000-4000-8000-00000000000e');
select public.sbx_ok(public.sbx_val($$select count(*) from public.my_peer_reviews()$$) = '0', 'Eve, a friend who wasn''t asked, sees nothing');
select public.sbx_as('b3000000-0000-4000-8000-00000000000b');
select public.sbx_ok(public.sbx_val($$select mine::text || '/' || my_status || '/' || owner_name from public.my_peer_reviews()$$) = 'false/invited/Ann', 'Bob sees he''s asked, by Ann');
select public.sbx_ok(public.sbpr_file_ok('a3000000-0000-4000-8000-00000000000a/pr/aa000000-0000-4000-8000-0000000000aa/f1-essay.pdf'), 'Bob can download the file');
select public.sbx_ok(not public.sbpr_file_ok('a3000000-0000-4000-8000-00000000000a/pr/aa000000-0000-4000-8000-0000000000aa/other.pdf'), '... but nothing else in that folder');
select public.sbx_ok(public.answer_peer_review('aa000000-0000-4000-8000-0000000000aa', true) = 'reviewing', 'Bob starts reviewing');

-- Marks
select public.sbx_ok(public.sbx_try($$insert into public.peer_review_marks (id, review_id, file_id, user_id, author_name, kind, page, body) values
  ('mk_bob_001', 'aa000000-0000-4000-8000-0000000000aa', 'f1000000-0000-4000-8000-000000000001', 'b3000000-0000-4000-8000-00000000000b', 'Bob', 'hl', 1, '{"r":[[0.1,0.1,0.3,0.02]],"cm":"Strong opening"}')$$) = 'ok:1', 'Bob adds a highlight with a comment');
select public.sbx_ok(public.sbx_try($$insert into public.peer_review_marks (id, review_id, file_id, user_id, kind, page) values ('mk_bob_002', 'aa000000-0000-4000-8000-0000000000aa', 'f1000000-0000-4000-8000-000000000001', 'd3000000-0000-4000-8000-00000000000d', 'note', 1)$$) like 'err:42501%', 'Bob can''t add a mark as Dan');
select public.sbx_ok(public.sbx_try($$insert into public.peer_review_marks (id, review_id, file_id, user_id, kind, page) values ('mk_bob_003', 'aa000000-0000-4000-8000-0000000000aa', 'f1000000-0000-4000-8000-000000000001', 'b3000000-0000-4000-8000-00000000000b', 'laser', 1)$$) like 'err:23514%', 'Only known kinds of mark');
select public.sbx_as('d3000000-0000-4000-8000-00000000000d');
select public.answer_peer_review('aa000000-0000-4000-8000-0000000000aa', true);
select public.sbx_ok(public.sbx_val($$select count(*) from public.peer_review_marks$$) = '0', 'Dan doesn''t see Bob''s marks (marks aren''t open)');
select public.sbx_ok(public.sbx_try($$update public.peer_review_marks set body = '{"cm":"x"}' where id = 'mk_bob_001'$$) = 'ok:0', 'Dan can''t change Bob''s mark');
select public.sbx_ok(public.sbx_try($$insert into public.peer_review_marks (id, review_id, file_id, user_id, author_name, kind, page, body) values
  ('mk_dan_001', 'aa000000-0000-4000-8000-0000000000aa', 'f1000000-0000-4000-8000-000000000001', 'd3000000-0000-4000-8000-00000000000d', 'Dan', 'stamp', 2, '{"r":[[0.5,0.5,0,0]],"st":"cite"}')$$) = 'ok:1', 'Dan adds a stamp');
select public.sbx_as('a3000000-0000-4000-8000-00000000000a');
select public.sbx_ok(public.sbx_val($$select count(*) from public.peer_review_marks$$) = '2', 'Ann sees both reviewers'' marks');
select public.sbx_ok(public.sbx_try($$update public.peer_review_marks set resolved = true where id = 'mk_bob_001'$$) = 'ok:1', 'Ann ticks Bob''s comment Done');
select public.sbx_ok(public.sbx_try($$update public.peer_review_marks set body = '{"cm":"rewritten"}' where id = 'mk_bob_001'$$) like 'err:%tick Done%', 'Ann can''t rewrite Bob''s comment');
select public.sbx_ok(public.sbx_try($$insert into public.peer_review_marks (id, review_id, file_id, user_id, author_name, kind, page, body) values
  ('mk_ann_001', 'aa000000-0000-4000-8000-0000000000aa', 'f1000000-0000-4000-8000-000000000001', 'a3000000-0000-4000-8000-00000000000a', 'Ann', 'note', 1, '{"r":[[0.1,0.1,0,0]],"cm":"Thanks!","re":"mk_bob_001"}')$$) = 'ok:1', 'Ann replies');
select public.sbx_as('b3000000-0000-4000-8000-00000000000b');
select public.sbx_ok(public.sbx_val($$select count(*) from public.peer_review_marks$$) = '2', 'Bob sees his own mark and Ann''s reply, not Dan''s');
select public.sbx_ok(public.sbx_val($$select resolved::text from public.peer_review_marks where id = 'mk_bob_001'$$) = 'true', '... and that Ann ticked it Done');

-- Finishing
select public.sbx_ok(public.sbx_try($$select public.submit_peer_review('aa000000-0000-4000-8000-0000000000aa', '{"Thesis":"amazing"}', '', '')$$) like 'err:%Needs Work%', 'Ratings are Needs Work, Okay or Strong');
select public.submit_peer_review('aa000000-0000-4000-8000-0000000000aa', '{"Thesis":"strong","Evidence":"work"}', 'Clear thesis', 'More sources in section 2');
select public.sbx_ok(public.sbx_val($$select status from public.peer_review_people where user_id = 'b3000000-0000-4000-8000-00000000000b'$$) = 'done', 'Bob sends his review');
select public.sbx_as('d3000000-0000-4000-8000-00000000000d');
select public.sbx_ok(public.sbx_val($$select p ->> 'works' from public.my_peer_reviews(), jsonb_array_elements(people) p where p ->> 'name' = 'Bob'$$) = '', 'Dan can''t read Bob''s written review');
select public.sbx_as('a3000000-0000-4000-8000-00000000000a');
select public.sbx_ok(public.sbx_val($$select p ->> 'improve' from public.my_peer_reviews(), jsonb_array_elements(people) p where p ->> 'name' = 'Bob'$$) = 'More sources in section 2', 'Ann reads Bob''s review');

-- Closing and blocking
select public.close_peer_review('aa000000-0000-4000-8000-0000000000aa', true);
select public.sbx_as('d3000000-0000-4000-8000-00000000000d');
select public.sbx_ok(public.sbx_try($$insert into public.peer_review_marks (id, review_id, file_id, user_id, kind, page, body) values ('mk_dan_002', 'aa000000-0000-4000-8000-0000000000aa', 'f1000000-0000-4000-8000-000000000001', 'd3000000-0000-4000-8000-00000000000d', 'note', 1, '{"cm":"late"}')$$) like 'err:42501%', 'No marks once it''s closed');
reset role;
insert into public.group_blocks (blocker_id, blocked_id) values ('a3000000-0000-4000-8000-00000000000a', 'd3000000-0000-4000-8000-00000000000d');
set local role authenticated;
select public.sbx_as('d3000000-0000-4000-8000-00000000000d');
select public.sbx_ok(public.sbx_val($$select count(*) from public.my_peer_reviews()$$) = '0', 'Once Ann blocks Dan, he can''t see her review');
select public.sbx_ok(not public.sbpr_file_ok('a3000000-0000-4000-8000-00000000000a/pr/aa000000-0000-4000-8000-0000000000aa/f1-essay.pdf'), '... or download its file');
select public.sbx_as('b3000000-0000-4000-8000-00000000000b');
select public.sbx_ok(public.sbx_try($$select public.delete_peer_review('aa000000-0000-4000-8000-0000000000aa')$$) like 'err:%Only the writer%', 'Only the writer can delete it');
select public.sbx_as('a3000000-0000-4000-8000-00000000000a');
select public.sbx_ok(cardinality(public.delete_peer_review('aa000000-0000-4000-8000-0000000000aa')) = 2, 'Deleting it hands back both file paths to remove');
reset role;
select public.sbx_ok(not exists (select 1 from public.peer_review_marks where review_id = 'aa000000-0000-4000-8000-0000000000aa'), '... and its marks are gone');

do $$ begin raise notice 'ALL % PEER REVIEW CHECKS PASSED', (select count(*) from public.sbx_log); end $$;
rollback;
