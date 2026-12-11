// node tests/launch-setup.test.js
// The "set up" measure (studyboard_set_up and studyboard_stats_setup) and the product-market-fit survey in supabase-launch.sql,
// run on a real local Postgres: a throwaway database is made, tests/sql/supabase-stub.sql stands in for Supabase's auth schema,
// then supabase-launch.sql is loaded as it would be in the SQL Editor.
// Needs psql and a Postgres server it can create databases on. Point it at one with the usual PGHOST / PGPORT / PGUSER
// variables; without PGHOST set, it skips (and says so) rather than fail.
const {execFileSync} = require("child_process"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, "..");
if (!process.env.PGHOST) { console.log("launch-setup: skipped (set PGHOST, PGPORT and PGUSER to a Postgres server to run it)"); process.exit(0); }
const DB = "sb_launch_setup_" + process.pid;
const psql = (sql, db = DB) => execFileSync("psql", ["-X", "-q", "-tA", "-v", "ON_ERROR_STOP=1", "-d", db, "-c", sql], {encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]}).trim();
const file = f => execFileSync("psql", ["-X", "-q", "-v", "ON_ERROR_STOP=1", "-d", DB, "-f", path.join(root, f)], {encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); console.log("ok -", m); };

psql(`drop database if exists ${DB}`, "postgres"); psql(`create database ${DB}`, "postgres");
try {
  file("tests/sql/supabase-stub.sql");
  // the stats queries also read these (from supabase-plans.sql), so they get stand-ins here
  psql(`create table public.studyboard_entitlements (user_id uuid primary key, plan text not null default 'free', pro_until timestamptz, trial_until timestamptz);
    create table public.studyboard_usage (user_id uuid primary key, data_bytes bigint default 0, file_bytes bigint default 0, backup_bytes bigint default 0)`);
  file("supabase-launch.sql");
  ok(true, "supabase-launch.sql loads on a fresh database");
  file("supabase-launch.sql");
  ok(true, "and loads again over itself (it can be re-run)");
  eq(psql(`select count(*) from public.studyboard_stats_setup`), "0", "with no accounts, there's nothing to fill in for earlier days");

  // Accounts made 8 days ago (the cohort), and one made today
  const A = "00000000-0000-0000-0000-00000000000a", B = "00000000-0000-0000-0000-00000000000b", C = "00000000-0000-0000-0000-00000000000c", T = "00000000-0000-0000-0000-00000000000d";
  psql(`insert into auth.users (id, email, email_confirmed_at, created_at) values
    ('${A}', 'a@example.com', now(), (current_date - 8) + time '10:00'), ('${B}', 'b@example.com', now(), (current_date - 8) + time '11:00'),
    ('${C}', 'c@example.com', now(), (current_date - 8) + time '12:00'), ('${T}', 't@example.com', now(), now())`);
  // ms since the epoch, some hours after the account was made
  const at = (who, h) => `((extract(epoch from (select created_at from auth.users where id = '${who}')) + ${h} * 3600) * 1000)::bigint::text`;
  const task = (who, id, h, extra = "") => `('${who}', 'task', '${id}', jsonb_build_object('created', ${at(who, h)}, 'due', '2026-12-20'${extra}))`;
  const course = (who, id, h) => `('${who}', 'course', '${id}', jsonb_build_object('created', ${at(who, h)}))`;
  psql(`insert into public.items (user_id, kind, id, data) values
    ${course(A, "c1", 0.1)}, ${task(A, "t1", 0.2)}, ${task(A, "t2", 0.3)}, ${task(A, "t3", 5)},
    ${course(B, "c1", 0.1)}, ${task(B, "t1", 0.2)}, ${task(B, "t2", 0.3)}, ${task(B, "t3", 0.4, ", 'type', 'Study'")},
    ${course(C, "c1", 0.1)}, ${task(C, "t1", 0.2)}, ${task(C, "t2", 0.3)}, ${task(C, "t3", 30)},
    ('${C}', 'task', 't4', jsonb_build_object('created', ${at(C, 1)}, 'due', ''))`);
  const setUp = who => psql(`select public.studyboard_set_up('${who}', (select created_at from auth.users where id = '${who}'))`);
  eq(setUp(A), "t", "a course and three real deadlines within 24 hours: set up");
  eq(setUp(B), "f", "a Study session isn't a deadline: not set up");
  eq(setUp(C), "f", "a third deadline added after the first 24 hours, or a task with no due date, doesn't count: not set up");

  // Re-running the file fills in earlier days that weren't saved yet
  file("supabase-launch.sql");
  eq(psql(`select signups || '/' || set_up from public.studyboard_stats_setup where cohort = current_date - 8`), "3/1", "re-running the file fills in an earlier day's set-up count from what was saved");
  psql(`delete from public.studyboard_stats_setup`);
  // The day after the cohort is saved: 3 new accounts, 1 set up
  psql(`select public.studyboard_stats_save(current_date - 7)`);
  eq(psql(`select signups || '/' || set_up from public.studyboard_stats_setup where cohort = current_date - 8`), "3/1", "the day after, the cohort's row has 3 new accounts and 1 set up");
  // 7 days on: A (set up) and B (not) are active, C isn't
  psql(`insert into public.studyboard_active_days (user_id, day) values ('${A}', current_date - 1), ('${B}', current_date - 1)`);
  psql(`select public.studyboard_stats_save(current_date - 1)`);
  eq(psql(`select d7_set_up || '/' || d7_other from public.studyboard_stats_setup where cohort = current_date - 8`), "1/1", "7 days on: 1 of the set-up accounts and 1 of the others were back");
  eq(psql(`select signups || '/' || set_up from public.studyboard_stats_setup where cohort = current_date - 8`), "3/1", "saving a later day leaves the cohort's sign-up counts as they were");
  eq(psql(`select count(*) from public.studyboard_active_days`), "0", "the per-account 'was active' notes are still deleted once the day is saved");
  ok(!/"setup"/.test(psql(`select public.studyboard_stats_save(current_date - 2)::text`)), "the saved day's summary stays totals only");

  // The survey: only the account itself answers, once, and only after 14 days
  const as = (who, sql) => psql(`set role authenticated; select set_config('request.jwt.claim.sub', '${who}', false); ${sql}`).split("\n").pop();
  eq(as(T, `select public.studyboard_pmf_submit('very', 'x')`), "too_new", "an account under 14 days old can't answer yet");
  psql(`update auth.users set created_at = now() - interval '20 days' where id in ('${A}', '${B}')`);
  eq(as(A, `select public.studyboard_pmf_done()`), "f", "not answered yet");
  eq(as(A, `select public.studyboard_pmf_submit('very', '  Knowing what to do tonight  ', null, true)`), "ok", "an older account answers");
  eq(as(A, `select public.studyboard_pmf_submit('not', 'changed my mind')`), "ok", "a second answer is taken without an error…");
  eq(psql(`select answer || '|' || benefit || '|' || call_ok from public.studyboard_pmf_responses where user_id = '${A}'`), "very|Knowing what to do tonight|true", "…but the first answer stands, trimmed");
  eq(as(A, `select public.studyboard_pmf_done()`), "t", "answered, so the app won't ask again on any device");
  eq(as(B, `select public.studyboard_pmf_submit('maybe')`), "bad_answer", "only the four answers are accepted");
  eq(as(B, `select public.studyboard_pmf_submit('somewhat', null, 'Canvas sync is slow')`), "ok", "another account answers");
  const r = JSON.parse(psql(`select public.studyboard_pmf_results()`));
  eq([r.answers, r.very, r.somewhat, r.not], [2, 1, 1, 0], "results count each answer");
  eq(r.calls.map(c => c.email), ["a@example.com"], "only people who agreed to a call are listed with their email");
  eq(r.benefits.length, 2, "what people named as the benefit or what's missing is listed");
  let denied = false; try { as(A, `select public.studyboard_pmf_results()`); } catch (e) { denied = /permission denied/.test(String(e.stderr)); }
  ok(denied, "a signed-in student can't read the survey results");
  denied = false; try { as(A, `select count(*) from public.studyboard_pmf_responses`); } catch (e) { denied = /permission denied/.test(String(e.stderr)); }
  ok(denied, "nor the answers table");
  denied = false; try { as(A, `select count(*) from public.studyboard_stats_setup`); } catch (e) { denied = /permission denied/.test(String(e.stderr)); }
  ok(denied, "nor the set-up totals");
  const stats = JSON.parse(psql(`select public.studyboard_launch_stats(30)`));
  ok(Array.isArray(stats.setup) && stats.setup.some(x => x.set_up === 1 && x.d7_set_up === 1) && stats.survey.very === 1, "the stats page gets the set-up rows and the survey results");
  psql(`delete from auth.users where id = '${A}'`);
  eq(psql(`select count(*) from public.studyboard_pmf_responses where user_id = '${A}'`), "0", "deleting the account deletes its answer");
  // Studying in the evening (the student's date is a day behind UTC), and a group joined then left the same day
  const E = "00000000-0000-0000-0000-0000000000ee";
  psql(`insert into auth.users (id, email, created_at) values ('${E}', 'e@example.com', now() - interval '20 days')`);
  psql(`insert into public.items (user_id, kind, id, data, updated_at) values ('${E}', 'deck', 'dk', jsonb_build_object('cards', jsonb_build_array(jsonb_build_object('last', (current_date - 2)::text))), (current_date - 1)::timestamptz + interval '1 hour')`);
  psql(`insert into public.group_members (group_id, user_id, role) values (gen_random_uuid(), '${E}', 'member'); delete from public.group_members where user_id = '${E}'`);
  psql(`insert into public.share_saves (user_id) values ('${E}'); delete from public.share_saves where user_id = '${E}'`);
  const today = JSON.parse(psql(`select public.studyboard_stats_for(current_date)`));
  ok(today.group_joins >= 1 && today.deck_adds >= 1, "a group joined and left, and a shared deck added and removed, the same day still count: " + JSON.stringify([today.group_joins, today.deck_adds]));
  const y = JSON.parse(psql(`select public.studyboard_stats_for(current_date - 1)`));
  ok(y.decks_studied >= 1 && y.people_studied >= 1, "evening study (the student's date a day behind UTC) counts as decks studied");
  console.log(`\nlaunch-setup: ${n} checks passed`);
} finally {
  try { psql(`drop database if exists ${DB}`, "postgres"); } catch (e) {}
}
