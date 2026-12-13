// node tests/free-weeks-setup.test.js
// When the two free weeks of Pro start (supabase-plans.sql: plans_trial_start, plans_is_set_up, studyboard_begin_free_weeks and
// the sign-up trigger), run on a real local Postgres. tests/sql/supabase-stub.sql stands in for Supabase's auth schema, a few
// tables stand in for the rest of supabase-plans.sql, and the free weeks' own section is loaded from the file as it is.
// Needs psql and a Postgres server it can create databases on (PGHOST / PGPORT / PGUSER); without PGHOST set, it skips.
const {execFileSync} = require("child_process"), fs = require("fs"), path = require("path"), os = require("os"), assert = require("assert");
const root = path.join(__dirname, "..");
if (!process.env.PGHOST) { console.log("free-weeks-setup: skipped (set PGHOST, PGPORT and PGUSER to a Postgres server to run it)"); process.exit(0); }
const DB = "sb_free_weeks_" + process.pid;
const psql = (sql, db = DB) => execFileSync("psql", ["-X", "-q", "-tA", "-v", "ON_ERROR_STOP=1", "-d", db, "-c", sql], {encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]}).trim();
const file = f => execFileSync("psql", ["-X", "-q", "-v", "ON_ERROR_STOP=1", "-d", DB, "-f", f], {encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); console.log("ok -", m); };

// the free weeks' section of supabase-plans.sql, as written
const sql = fs.readFileSync(path.join(root, "supabase-plans.sql"), "utf8");
const from = sql.indexOf("-- Two free weeks of Pro for every new account"), to = sql.indexOf("create table if not exists public.studyboard_upgrade_stats");
assert(from > 0 && to > from, "the free weeks' section is where this test expects it");
const part = path.join(os.tmpdir(), DB + ".sql"); fs.writeFileSync(part, sql.slice(from, to));

psql(`drop database if exists ${DB}`, "postgres"); psql(`create database ${DB}`, "postgres");
try {
  file(path.join(root, "tests/sql/supabase-stub.sql"));
  psql(`create table public.studyboard_entitlements (user_id uuid primary key, plan text not null default 'free', pro_until timestamptz, trial_until timestamptz,
      source text, external_id text, will_renew boolean default false, updated_at timestamptz default now(), grant_until timestamptz, grant_lifetime boolean default false, billing_event_at timestamptz);
    create table public.studyboard_trial_uses (email_hash text primary key, used_at timestamptz not null default now());
    create function public.plans_email_hash(p text) returns text language sql immutable as $$ select case when p is null then null else md5(lower(p)) end $$;
    insert into public.studyboard_config (key, value) values ('prices', '{"monthly": "$6.99", "trialDays": 14}')`);
  file(part); file(part);
  ok(true, "the free weeks' section loads, and loads again over itself");
  eq(psql(`select value ->> 'trialStart' from public.studyboard_config where key = 'prices'`), "setup", "loading it chooses \"setup\" when nothing was chosen");
  psql(`update public.studyboard_config set value = to_jsonb(now() - interval '1 hour') where key = 'welcome_trial_since'`);

  const A = "00000000-0000-0000-0000-00000000000a", B = "00000000-0000-0000-0000-00000000000b", C = "00000000-0000-0000-0000-00000000000c";
  const user = (id, email) => psql(`insert into auth.users (id, email, email_confirmed_at, created_at) values ('${id}', '${email}', now(), now())`);
  const trial = id => psql(`select coalesce((select (trial_until > now() + interval '13 days' and trial_until < now() + interval '15 days')::text || ' ' || source from public.studyboard_entitlements where user_id = '${id}'), 'none')`);
  // the app's call, as that signed-in account
  const begin = id => psql(`begin; set local role authenticated; set local request.jwt.claim.sub = '${id}'; select coalesce(public.studyboard_begin_free_weeks()::text, 'null'); commit;`);
  const item = (id, kind, key, data) => psql(`insert into public.items (user_id, kind, id, data) values ('${id}', '${kind}', '${key}', '${JSON.stringify(data)}')`);

  // "setup": nothing at sign-up
  user(A, "ana@school.edu");
  eq(trial(A), "none", "setup: confirming the email address starts no free weeks");
  eq(begin(A), "null", "setup: asking with nothing saved starts none");
  item(A, "course", "c1", {name: "PHYS 101"});
  item(A, "task", "t1", {title: "Lab 1", due: "2026-12-20", type: "Lab"}); item(A, "task", "t2", {title: "Quiz", due: "2026-12-21", type: "Quiz"});
  item(A, "task", "s1", {title: "Study", due: "2026-12-19", type: "Study"}); item(A, "task", "n1", {title: "Someday", type: "Other"});
  eq(begin(A), "null", "setup: a course and two deadlines aren't enough (a Study session and a task with no due date don't count)");
  eq(trial(A), "none", "and nothing was given");
  item(A, "task", "t3", {title: "Essay", due: "2026-12-22", type: "Assignment"});
  ok(/^\d{4}-/.test(begin(A)), "setup: with a course and three deadlines, asking starts the free weeks and answers when they end");
  eq(trial(A), "true welcome", "two weeks, marked as the welcome weeks");
  eq(begin(A), "null", "asking again gives nothing more");
  eq(psql(`select count(*) from public.studyboard_trial_uses`), "1", "and the email address is remembered once");

  // three deadlines without a course
  user(B, "ben@school.edu");
  ["t1", "t2", "t3"].forEach(k => item(B, "task", k, {title: k, due: "2026-12-20", type: "Quiz"}));
  eq(begin(B), "null", "setup: three deadlines without a course start none");

  // signed out, and other people's accounts
  eq(psql(`begin; set local role authenticated; select coalesce(public.studyboard_begin_free_weeks()::text, 'null'); commit;`), "null", "signed out: nothing");
  let refused = false; try { psql(`begin; set local role authenticated; select public.plans_welcome_trial('${B}'); commit;`); } catch (e) { refused = /permission denied/.test(String(e.stderr || e.message)); }
  ok(refused, "a signed-in account can't call plans_welcome_trial for anyone");
  refused = false; try { psql(`begin; set local role anon; select public.studyboard_begin_free_weeks(); commit;`); } catch (e) { refused = /permission denied/.test(String(e.stderr || e.message)); }
  ok(refused, "and someone not signed in can't call studyboard_begin_free_weeks at all");

  // back to "signup": the rule before
  psql(`update public.studyboard_config set value = value || '{"trialStart": "signup"}'::jsonb where key = 'prices'`);
  file(part);
  eq(psql(`select value ->> 'trialStart' from public.studyboard_config where key = 'prices'`), "signup", "\"signup\", once chosen, stays when the file is run again");
  user(C, "cy@school.edu");
  eq(trial(C), "true welcome", "signup: confirming the email address starts the free weeks, as before");
  ok(/^\d{4}-/.test(begin(B)), "signup: asking still works for an account without them");
  eq(trial(B), "true welcome", "signup: an account that waited gets its weeks without being set up");
  console.log(`\nfree-weeks-setup: ${n} checks passed`);
} finally {
  try { psql(`drop database if exists ${DB}`, "postgres"); } catch (e) {}
  try { fs.unlinkSync(part); } catch (e) {}
}
