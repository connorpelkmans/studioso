// node tests/exam-stretch.test.js
// The free weeks, stretched once through an exam (supabase-plans.sql: studyboard_exam_stretch and
// studyboard_extend_free_weeks_for_exam), run on a real local Postgres. tests/sql/supabase-stub.sql stands in for Supabase's auth
// schema, a table stands in for the entitlements, and the free weeks' own section is loaded from the file as it is.
// Needs psql and a Postgres server it can create databases on (PGHOST / PGPORT / PGUSER); without PGHOST set, it skips.
const {execFileSync} = require("child_process"), fs = require("fs"), path = require("path"), os = require("os"), assert = require("assert");
const root = path.join(__dirname, "..");
if (!process.env.PGHOST) { console.log("exam-stretch: skipped (set PGHOST, PGPORT and PGUSER to a Postgres server to run it)"); process.exit(0); }
const DB = "sb_exam_stretch_" + process.pid;
const psql = (sql, db = DB) => execFileSync("psql", ["-X", "-q", "-tA", "-v", "ON_ERROR_STOP=1", "-d", db, "-c", sql], {encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]}).trim();
const file = f => execFileSync("psql", ["-X", "-q", "-v", "ON_ERROR_STOP=1", "-d", DB, "-f", f], {encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); console.log("ok -", m); };

const sql = fs.readFileSync(path.join(root, "supabase-plans.sql"), "utf8");
const from = sql.indexOf("-- Two free weeks of Pro for every new account"), to = sql.indexOf("create table if not exists public.studyboard_upgrade_stats");
assert(from > 0 && to > from, "the free weeks' section is where this test expects it");
const part = path.join(os.tmpdir(), DB + ".sql"); fs.writeFileSync(part, sql.slice(from, to));

// a date n days from today (UTC), as the app saves due dates
const day = k => new Date(Date.now() + k * 864e5).toISOString().slice(0, 10);
let seq = 0;
psql(`drop database if exists ${DB}`, "postgres"); psql(`create database ${DB}`, "postgres");
try {
  file(path.join(root, "tests/sql/supabase-stub.sql"));
  psql(`create table public.studyboard_entitlements (user_id uuid primary key, plan text not null default 'free', pro_until timestamptz, trial_until timestamptz,
      source text, external_id text, will_renew boolean default false, updated_at timestamptz default now(), grant_until timestamptz, grant_lifetime boolean default false,
      billing_event_at timestamptz, promo_until timestamptz, promo_lifetime boolean default false);
    create table public.studyboard_trial_uses (email_hash text primary key, used_at timestamptz not null default now());
    create function public.plans_email_hash(p text) returns text language sql immutable as $$ select case when p is null then null else md5(lower(p)) end $$;
    insert into public.studyboard_config (key, value) values ('prices', '{"monthly": "$6.99", "trialDays": 14}')`);
  file(part); file(part);
  ok(true, "the free weeks' section, with the stretch, loads and loads again over itself");

  // an account on its welcome weeks, ending `hours` from now
  const account = (hours, extra = "") => {
    const id = `00000000-0000-0000-0000-${String(++seq).padStart(12, "0")}`;
    psql(`insert into auth.users (id, email, email_confirmed_at) values ('${id}', 'u${seq}@school.edu', now());
      insert into public.studyboard_entitlements (user_id, plan, trial_until, source) values ('${id}', 'free', now() + interval '${hours} hours', 'welcome');
      ${extra.replace(/\$ID/g, id)}`);
    return id;
  };
  const task = (id, key, data) => psql(`insert into public.items (user_id, kind, id, data) values ('${id}', 'task', '${key}', '${JSON.stringify(data)}')`);
  const exam = (id, key, due, more = {}) => task(id, key, Object.assign({title: "Midterm", type: "Exam", due}, more));
  const stretch = id => psql(`begin; set local role authenticated; set local request.jwt.claim.sub = '${id}'; select coalesce(public.studyboard_extend_free_weeks_for_exam()::text, 'null'); commit;`);
  const until = id => psql(`select to_char(trial_until at time zone 'UTC', 'YYYY-MM-DD HH24:MI') from public.studyboard_entitlements where user_id = '${id}'`);
  // what the stretch should end at: noon UTC the day after the exam
  const cover = d => { const t = new Date(d + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + 1); return t.toISOString().slice(0, 16).replace("T", " "); };

  // the usual case
  const A = account(30);
  exam(A, "e1", day(6));
  const before = until(A), got = stretch(A);
  ok(/"exam": "e1"/.test(got) && got.includes(`"day": "${day(6)}"`), "a day before the free weeks end, an exam 5 days after them stretches them");
  eq(until(A), cover(day(6)), "through the exam day wherever the student is: noon UTC the day after it");
  eq(psql(`select item_id || ' ' || exam_day || ' ' || (to_char(was_until at time zone 'UTC', 'YYYY-MM-DD HH24:MI') = '${before}') from public.studyboard_exam_stretch where user_id = '${A}'`), `e1 ${day(6)} true`, "and it's remembered, with when they would have ended");
  exam(A, "e2", day(8));
  eq(stretch(A), "null", "once per account: asking again gives nothing more");
  eq(until(A), cover(day(6)), "and the end stays where it was");

  // when it can be asked
  const B = account(24 * 5); exam(B, "e1", day(7));
  eq(stretch(B), "null", "five days before the end is too early");
  eq(psql(`select count(*) from public.studyboard_exam_stretch where user_id = '${B}'`), "0", "and nothing is spent by asking early");
  psql(`update public.studyboard_entitlements set trial_until = now() + interval '40 hours' where user_id = '${B}'`);
  ok(stretch(B) !== "null", "in the last 2 days it can be asked");

  const C = account(-48); exam(C, "e1", day(3));
  ok(stretch(C) !== "null", "two days after the free weeks ended, an exam still ahead brings them back");
  eq(until(C), cover(day(3)), "through that exam");
  const D = account(-24 * 4); exam(D, "e1", day(2));
  eq(stretch(D), "null", "four days after they ended is too late");

  // which exams count
  const E = account(20);
  eq(stretch(E), "null", "no exam: nothing");
  exam(E, "far", day(13));
  eq(stretch(E), "null", "an exam more than 10 days after the end doesn't count");
  task(E, "quiz", {title: "Quiz 3", type: "Quiz", due: day(3)});
  exam(E, "done", day(3), {status: "done"}); exam(E, "prep", day(3), {prepFor: "far"}); exam(E, "nodate", "");
  exam(E, "past", day(-2)); exam(E, "bad", "2027-02-30x");
  eq(stretch(E), "null", "quizzes, finished exams, Study sessions for an exam, exams with no date and exams already over don't count");
  exam(E, "late", day(9)); exam(E, "soon", day(4));
  ok(stretch(E).includes('"exam": "soon"'), "with two that count, the sooner one is used");
  eq(until(E), cover(day(4)), "and the free weeks end after it");

  const F = account(10); exam(F, "bad", day(2).slice(0, 8) + "32"); exam(F, "good", day(5));
  ok(stretch(F).includes('"exam": "good"'), "a due date that isn't a real date is passed over without an error, for the next exam");

  const G = account(6); exam(G, "today", day(0));
  ok(stretch(G) !== "null", "an exam on the free weeks' last day stretches them to the end of that day");
  eq(until(G), cover(day(0)), "only that far");

  // whose free weeks
  const H = account(20); psql(`update public.studyboard_entitlements set source = 'code' where user_id = '${H}'`); exam(H, "e1", day(4));
  eq(stretch(H), "null", "Pro from a code isn't stretched: only the welcome weeks");
  const I = account(20, `update public.studyboard_entitlements set promo_until = now() + interval '15 days' where user_id = '$ID'`); exam(I, "e1", day(4));
  eq(stretch(I), "null", "nor when Pro carries on after them anyway (a friend's invite stacked after the free weeks)");
  const J = account(20); psql(`update public.studyboard_entitlements set plan = 'pro', external_id = 'sub_1' where user_id = '${J}'`); exam(J, "e1", day(4));
  eq(stretch(J), "null", "nor an account that bought a plan");

  // switched off, signed out, other people
  psql(`update public.studyboard_config set value = value || '{"examStretchDays": 0}'::jsonb where key = 'prices'`);
  const K = account(20); exam(K, "e1", day(4));
  eq(stretch(K), "null", "examStretchDays 0 switches it off");
  psql(`update public.studyboard_config set value = value || '{"examStretchDays": 2}'::jsonb where key = 'prices'`);
  eq(stretch(K), "null", "with examStretchDays 2, an exam 4 days from now (more than 2 days after an end 20 hours away) is too far");
  psql(`update public.studyboard_config set value = value - 'examStretchDays' where key = 'prices'`);
  ok(stretch(K) !== "null", "and back to the 10-day default, it counts");
  eq(psql(`begin; set local role authenticated; select coalesce(public.studyboard_extend_free_weeks_for_exam()::text, 'null'); commit;`), "null", "signed out: nothing");
  let refused = false; try { psql(`begin; set local role anon; select public.studyboard_extend_free_weeks_for_exam(); commit;`); } catch (e) { refused = /permission denied/.test(String(e.stderr || e.message)); }
  ok(refused, "someone not signed in can't call it at all");
  refused = false; try { psql(`begin; set local role authenticated; set local request.jwt.claim.sub = '${A}'; select count(*) from public.studyboard_exam_stretch; commit;`); } catch (e) { refused = /permission denied/.test(String(e.stderr || e.message)); }
  ok(refused || psql(`begin; set local role authenticated; set local request.jwt.claim.sub = '${A}'; select count(*) from public.studyboard_exam_stretch; commit;`) === "0", "the stretch table is closed to the API");
  console.log(`\nexam-stretch: ${n} checks passed`);
} finally {
  try { psql(`drop database if exists ${DB}`, "postgres"); } catch (e) {}
  try { fs.unlinkSync(part); } catch (e) {}
}
