-- Remote switches for the apps (read by anyone, changed only from the Supabase dashboard or SQL editor)
create table if not exists public.app_flags (
  key text primary key,
  value jsonb not null default 'true'::jsonb,
  note text,
  updated_at timestamptz not null default now()
);
alter table public.app_flags enable row level security;
drop policy if exists "app flags are public" on public.app_flags;
create policy "app flags are public" on public.app_flags for select to anon, authenticated using (true);
grant select on public.app_flags to anon, authenticated;
insert into public.app_flags (key, value, note) values
  ('bb_internal', 'true', 'Blackboard internal endpoints (/learn/api/v1): fallbacks and rubrics. Set to false to use only the public API.'),
  ('marks_quiz_page', 'true', 'Brightspace: read a quiz''s mark from its Submissions page when Grades has none.'),
  ('marks_attempt_score', 'true', 'Blackboard: take a graded attempt''s score when the gradebook cell is empty.'),
  ('marks_assignment_feedback', 'true', 'Brightspace: take the score in an assignment''s published feedback when Grades has none.'),
  ('marks_assignments_page', 'true', 'Brightspace: read the Score column of the Assignments page when Grades has none.'),
  ('marks_discussion_page', 'true', 'Brightspace: read a discussion topic''s mark from its page when Grades has none.'),
  -- Apple's own models in the iPhone app (cloudflare/ai-pro/README.md, "Apple's models"): created off; set to true to turn on
  ('apple_pro', 'false', 'Paid Pro: Studyboard AI jobs Apple''s models do well go to them in the iPhone app (src/js/01-ai-apple.js).'),
  ('apple_starter', 'false', 'Starter AI: the same, for Starter AI jobs.'),
  ('apple_cloud', 'false', 'No Studyboard AI or key: long requests go to Apple''s cloud model instead of being cut (01-ai-device.js).')
on conflict (key) do nothing;
-- Turn on Apple's models (after the Worker with /v1/apple is deployed): update public.app_flags set value = 'true', updated_at = now() where key in ('apple_pro', 'apple_starter');
-- Switch off:  update public.app_flags set value = 'false', updated_at = now() where key = 'bb_internal';
