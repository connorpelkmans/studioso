// node tests/calsync-trial.test.js
// Two-Way Calendar Sync's free month in supabase-calsync.sql (calsync_trials, calsync_trial_start, calsync_trial_status, and
// calsync_allowed letting the month through), run on a real local Postgres: a throwaway database is made,
// tests/sql/supabase-stub.sql stands in for Supabase's auth schema, then supabase-calsync.sql is loaded as in the SQL Editor.
// studyboard_paywall() and studyboard_is_pro() (supabase-plans.sql) are stood in for here, so the paywall and Pro can be set.
// Needs psql and a Postgres server it can create databases on (PGHOST / PGPORT / PGUSER); without PGHOST set, it skips.
const {execFileSync} = require("child_process"), path = require("path"), fs = require("fs"), assert = require("assert");
const root = path.join(__dirname, "..");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); console.log("ok -", m); };
// account deletion (supabase-lean.sql) takes the free month's row with the account
ok(/\['calsync_trials','user_id'\]/.test(fs.readFileSync(path.join(root, "supabase-lean.sql"), "utf8")), "supabase-lean.sql deletes calsync_trials with the account");
if (!process.env.PGHOST) { console.log("calsync-trial: SQL part skipped (set PGHOST, PGPORT and PGUSER to a Postgres server to run it)"); process.exit(0); }
const DB = "sb_calsync_trial_" + process.pid;
const psql = (sql, db = DB) => execFileSync("psql", ["-X", "-q", "-tA", "-v", "ON_ERROR_STOP=1", "-d", db, "-c", sql], {encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]}).trim();
const file = f => execFileSync("psql", ["-X", "-q", "-v", "ON_ERROR_STOP=1", "-d", DB, "-f", path.join(root, f)], {encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]});
const as = (who, sql, role = "authenticated") => psql(`set role ${role}; select set_config('request.jwt.claim.sub', '${who || ""}', false); ${sql}`).split("\n").pop();
const denied = fn => { try { fn(); return false; } catch (e) { return /permission denied/.test(String(e.stderr)); } };

psql(`drop database if exists ${DB}`, "postgres"); psql(`create database ${DB}`, "postgres");
try {
  file("tests/sql/supabase-stub.sql");
  // stand-ins for supabase-plans.sql: the paywall switch and who's Pro
  psql(`create table public.t_pro (user_id uuid primary key);
    create or replace function public.studyboard_paywall() returns boolean language sql stable as $$ select coalesce((select (value)::text::boolean from public.studyboard_config where key = 'paywall'), false) $$;
    create or replace function public.studyboard_is_pro(p_uid uuid) returns boolean language sql stable security definer as $$ select exists (select 1 from public.t_pro where user_id = p_uid) $$;
    create or replace function public.plans_email_hash(e text) returns text language sql immutable as $$ select case when e is null then null else md5(lower(e)) end $$;`);
  file("supabase-calsync.sql");
  ok(true, "supabase-calsync.sql loads on a fresh database");
  file("supabase-calsync.sql");
  ok(true, "and loads again over itself (it can be re-run)");

  const A = "00000000-0000-0000-0000-0000000000a1", B = "00000000-0000-0000-0000-0000000000b1", P = "00000000-0000-0000-0000-0000000000c1", G = "00000000-0000-0000-0000-0000000000d1";
  psql(`insert into auth.users (id, email, is_anonymous) values ('${A}', 'a@example.com', false), ('${B}', 'b@example.com', false), ('${P}', 'p@example.com', false), ('${G}', null, true);
    insert into public.t_pro values ('${P}')`);
  const allowed = u => psql(`select public.calsync_allowed('${u}')`);

  eq(allowed(A), "t", "no paywall: two-way sync is open to everyone");
  psql(`insert into public.studyboard_config (key, value) values ('paywall', 'true')`);
  eq(allowed(A), "f", "paywall on, free plan: not allowed");
  eq(allowed(P), "t", "paywall on, Pro: allowed");

  ok(denied(() => as(A, `select public.calsync_trial_start()`, "anon")), "a signed-out (anon) caller can't start a free month");
  ok(denied(() => as(A, `select public.calsync_trial_status()`, "anon")), "nor read one");
  eq(as("", `select coalesce(public.calsync_trial_start()::text, 'null')`), "null", "no signed-in account: nothing starts (null)");
  eq(as(G, `select coalesce(public.calsync_trial_start()::text, 'null')`), "null", "a guest (anonymous) account: nothing starts");
  eq(as(P, `select coalesce(public.calsync_trial_start()::text, 'null')`), "null", "a Pro account already has it: its free month isn't spent");
  eq(psql(`select count(*) from public.calsync_trials`), "0", "so no free month was recorded for them");

  eq(as(A, `select coalesce(public.calsync_trial_status()::text, 'null')`), "null", "before starting: no free month");
  const end1 = as(A, `select extract(epoch from public.calsync_trial_start())::bigint`);
  const want = Number(psql(`select extract(epoch from now() + interval '30 days')::bigint`));
  ok(Math.abs(Number(end1) - want) < 5, "starting it returns when it ends: 30 days from now");
  eq(allowed(A), "t", "during the free month, calsync_allowed lets it sync (so the edge function needs no change)");
  eq(allowed(B), "f", "another free account still can't");
  const st = JSON.parse(as(A, `select public.calsync_trial_status()::text`));
  ok(st.active === true && st.started_at && st.ends_at, "status: started, ends, active");
  eq(as(A, `select extract(epoch from public.calsync_trial_start())::bigint`), end1, "starting again changes nothing: the same end");
  eq(psql(`select count(*) from public.calsync_trials where user_id = '${A}'`), "1", "one row per account");

  // the month is over
  psql(`update public.calsync_trials set started_at = now() - interval '31 days' where user_id = '${A}'`);
  eq(allowed(A), "f", "after 30 days: not allowed any more");
  ok(Number(as(A, `select extract(epoch from public.calsync_trial_start())::bigint`)) < Date.now() / 1000, "starting again doesn't give a second month (it returns the past end)");
  eq(JSON.parse(as(A, `select public.calsync_trial_status()::text`)).active, false, "status: not active");
  psql(`update public.calsync_trials set started_at = now() - interval '29 days 23 hours' where user_id = '${A}'`);
  eq(allowed(A), "t", "an hour before the 30 days are up, still allowed");

  // the table is the server's own
  ok(denied(() => as(A, `select count(*) from public.calsync_trials`)), "a signed-in student can't read the table");
  ok(denied(() => as(A, `insert into public.calsync_trials (user_id, started_at) values ('${A}', now() + interval '1 year')`)), "nor write it (no moving the start)");
  ok(denied(() => as(A, `select public.calsync_allowed('${A}')`)), "nor call calsync_allowed (only the edge function's service role)");
  eq(psql(`select relrowsecurity from pg_class where oid = 'public.calsync_trials'::regclass`), "t", "row level security is on");

  // paywall off again: open to all, whatever the trial
  psql(`update public.studyboard_config set value = 'false' where key = 'paywall'`);
  eq(allowed(B), "t", "paywall off: allowed");
  // deleting the account takes its row
  psql(`delete from auth.users where id = '${A}'`);
  eq(psql(`select count(*) from public.calsync_trials`), "0", "deleting the account deletes its free month row");
  // the same email again, on a new account: no second month
  psql(`update public.studyboard_config set value = 'true' where key = 'paywall'`);
  const A2 = "00000000-0000-0000-0000-0000000000a2";
  eq(psql(`select count(*) from public.calsync_trial_emails`), "1", "the deleted account's month is still kept against its email (only a hash)");
  psql(`update public.calsync_trial_emails set started_at = now() - interval '40 days'`);   // its month, long over
  psql(`insert into auth.users (id, email, is_anonymous) values ('${A2}', 'A@example.com', false)`);
  ok(Number(as(A2, `select extract(epoch from public.calsync_trial_start())::bigint`)) < Date.now() / 1000, "the account made again with the same email gets the old month back (over), not a new one");
  eq(allowed(A2), "f", "so two-way sync stays closed to it");
  ok(denied(() => as(A2, `select count(*) from public.calsync_trial_emails`)), "the email list can't be read by the app");
  console.log(`calsync-trial: ${n} checks passed`);
} finally {
  try { psql(`drop database if exists ${DB}`, "postgres"); } catch (e) {}
}
