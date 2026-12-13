// node tests/classtimes-sql.test.js
// Class Times (supabase-classtimes.sql) on a real local Postgres: a throwaway database is made, tests/sql/supabase-stub.sql
// stands in for Supabase's auth schema, small stand-ins for the study profile and groups tables are added, then
// supabase-classmates.sql and supabase-classtimes.sql are loaded as in the SQL Editor.
// Needs psql and a Postgres server it can create databases on (PGHOST / PGPORT / PGUSER); without PGHOST set, the SQL part skips.
const {execFileSync} = require("child_process"), path = require("path"), fs = require("fs"), assert = require("assert");
const root = path.join(__dirname, "..");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); console.log("ok -", m); };

const SQL = fs.readFileSync(path.join(root, "supabase-classtimes.sql"), "utf8");
ok(/\['class_times','user_id'\], \['classtimes_settings','user_id'\]/.test(fs.readFileSync(path.join(root, "supabase-lean.sql"), "utf8")), "Delete My Account takes Class Times rows with the account");
ok(/\('class_times', 'false'/.test(SQL), "the app switch is added switched off");
ok(!/\btitle\b/i.test(SQL.replace(/--.*$/gm, "")), "no assignment title is sent or stored (only the school site's ids, hashed)");
if (!process.env.PGHOST) { console.log(`classtimes-sql: ${n} checks passed; SQL part skipped (set PGHOST, PGPORT and PGUSER to a Postgres server to run it)`); process.exit(0); }

const DB = "sb_classtimes_" + process.pid;
const psql = (sql, db = DB) => execFileSync("psql", ["-X", "-q", "-tA", "-v", "ON_ERROR_STOP=1", "-d", db, "-c", sql], {encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]}).trim();
const file = f => execFileSync("psql", ["-X", "-q", "-v", "ON_ERROR_STOP=1", "-d", DB, "-f", path.join(root, f)], {encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]});
const as = (who, sql, role = "authenticated") => psql(`set role ${role}; select set_config('request.jwt.claim.sub', '${who || ""}', false); ${sql}`).split("\n").filter(Boolean).pop() || "";
const asAll = (who, sql) => psql(`set role authenticated; select set_config('request.jwt.claim.sub', '${who}', false); ${sql}`).split("\n").slice(1).filter(Boolean);
const err = fn => { try { fn(); return ""; } catch (e) { return String(e.stderr || e.message); } };

psql(`drop database if exists ${DB}`, "postgres"); psql(`create database ${DB}`, "postgres");
try {
  file("tests/sql/supabase-stub.sql");
  psql(`create schema if not exists extensions; grant usage on schema extensions to public;
    create table if not exists public.study_profiles (user_id uuid primary key, birth_date date, display_name text);
    create table if not exists public.study_groups (id uuid primary key default gen_random_uuid(), name text, course text, owner_id uuid, invite_code text,
      kind text not null default 'study', created_at timestamptz default now(), deleted_at timestamptz);
    alter table public.study_groups add constraint study_groups_kind_check check (kind in ('study', 'project'));
    create table if not exists public.group_bans (group_id uuid, user_id uuid);
    create or replace function public.sbg_new_code() returns text language sql as $$ select md5(random()::text) $$;
    create or replace function public.sbg_my_name() returns text language sql as $$ select 'x' $$;`);
  file("supabase-classmates.sql");
  file("supabase-classtimes.sql");
  ok(true, "supabase-classtimes.sql loads after supabase-classmates.sql on a fresh database");
  file("supabase-classtimes.sql");
  ok(true, "and loads again over itself (it can be re-run)");
  eq(psql(`select value::text from public.app_flags where key = 'class_times'`), "false", "app_flags.class_times is false: the app keeps it hidden");

  // A..G adults in the same course; T a 15-year-old in it; U no birthday; X an adult who doesn't share
  const id = c => `00000000-0000-4000-8000-0000000000${c}`;
  const adults = ["a1", "b1", "c1", "d1", "e1", "f1", "a2"], T = id("71"), U = id("75"), X = id("78");
  psql(`insert into auth.users (id, email) select ('00000000-0000-4000-8000-0000000000' || x)::uuid, x || '@example.com' from unnest(array['a1','b1','c1','d1','e1','f1','a2','71','75','78']) x;
    insert into public.study_profiles (user_id, birth_date) select ('00000000-0000-4000-8000-0000000000' || x)::uuid, date '2000-01-01' from unnest(array['a1','b1','c1','d1','e1','f1','a2','78']) x;
    insert into public.study_profiles (user_id, birth_date) values ('${T}', current_date - interval '15 years')`);
  const A = id("a1");
  const item = (it, extra) => Object.assign({platform: "bs", origin: "https://school.example.edu", ou: "6606", item: it}, extra || {});
  const J = v => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
  const lookup = (who, items) => asAll(who, `select ref || ':' || n || ':' || p25 || ':' || p50 || ':' || p75 from public.classtimes_lookup(${J(items)})`);

  ok(/permission denied/.test(err(() => as(A, `select public.classtimes_me()`, "anon"))), "signed out (anon): can't call it");
  ok(/permission denied/.test(err(() => as(A, `select count(*) from public.class_times`))), "nobody can read the times table directly");
  ok(/permission denied/.test(err(() => as(A, `select public.sbct_item_key('x', 'y')`))), "nor make an item key (no probing the hash)");
  eq(as(A, `select public.classtimes_me()::text`), '{"band": "adult", "share": false}', "off until the student turns it on");
  eq(as(A, `select public.classtimes_submit(${J([item("dropbox:1", {minutes: 90})])})`), "0", "while off, nothing is sent");
  eq(psql(`select count(*) from public.class_times`), "0", "and nothing stored");
  ok(/Add your birthday/.test(err(() => as(U, `select public.classtimes_set_share(true)`))), "no birthday: it can't be turned on");

  adults.concat(["78"]).forEach(u => as(id(u), `select public.classtimes_set_share(true)`));
  as(T, `select public.classtimes_set_share(true)`);
  // 4 other adults time dropbox:1 — under 5, so the class says nothing yet
  const mins = {b1: 60, c1: 80, d1: 100, e1: 120, f1: 600};
  ["b1", "c1", "d1", "e1"].forEach(u => eq(as(id(u), `select public.classtimes_submit(${J([item("dropbox:1", {minutes: mins[u]})])})`), "1", `${u} shares ${mins[u]} min`));
  eq(lookup(A, [item("dropbox:1", {ref: "t1"})]), [], "4 others timed it: nothing comes back (5 or more needed)");
  as(id("f1"), `select public.classtimes_submit(${J([item("dropbox:1", {minutes: 600})])})`);
  eq(lookup(A, [item("dropbox:1", {ref: "t1"})]), ["t1:5:80:100:120"], "5 others: the middle half and the median, rounded to 5 minutes (one 10-hour outlier barely moves it)");
  as(A, `select public.classtimes_submit(${J([item("dropbox:1", {minutes: 5})])})`);
  eq(lookup(A, [item("dropbox:1", {ref: "t1"})]), ["t1:5:80:100:120"], "your own time is never in what you see");
  eq(lookup(id("b1"), [item("dropbox:1", {ref: "t1"})]), ["t1:5:80:100:120"], "another student sees the others, A's 5 minutes included");
  as(id("b1"), `select public.classtimes_submit(${J([item("dropbox:1", {minutes: 70})])})`);
  eq(psql(`select count(*) || ':' || max(minutes) from public.class_times where user_id = '${id("b1")}'`), "1:70", "a second time from the same student replaces the first (one each)");

  eq(lookup(T, [item("dropbox:1", {ref: "t1"})]), [], "a teen sees nothing from adults (and adults nothing from teens)");
  eq(lookup(A, [item("dropbox:1", {ref: "t1", ou: "6607"})]), [], "the same item id in another course is another assignment");
  eq(lookup(A, [item("dropbox:1", {ref: "t1", origin: "https://other.example.edu"})]), [], "and at another school too");
  eq(lookup(A, [item("DROPBOX:1", {ref: "t1"})]), [], "item ids are matched exactly");
  eq(lookup(A, [item("dropbox:1", {ref: "t1", origin: "https://school.example.edu"}), item("dropbox:1", {ref: "t1"})]).length, 1, "a ref asked twice comes back once");

  // give to get, and turning it off deletes
  as(id("c1"), `select public.classtimes_set_share(false)`);
  eq(psql(`select count(*) from public.class_times where user_id = '${id("c1")}'`), "0", "turning it off deletes every time you shared, at once");
  eq(lookup(id("c1"), [item("dropbox:1", {ref: "t1"})]), [], "and you see nothing while off (give to get)");
  eq(lookup(A, [item("dropbox:1", {ref: "t1"})]), [], "so A is back under 5 others: nothing shown");
  as(id("c1"), `select public.classtimes_set_share(true)`);
  as(id("c1"), `select public.classtimes_submit(${J([item("dropbox:1", {minutes: 80})])})`);
  as(X, `select public.classtimes_submit(${J([item("dropbox:1", {minutes: 90})])})`);
  as(X, `select public.classtimes_set_share(false)`);
  eq(lookup(A, [item("dropbox:1", {ref: "t1"})]), ["t1:5:80:100:120"], "someone who stopped sharing isn't counted");

  // bad input
  const bad = [item("q:1", {minutes: 2}), item("q:2", {minutes: 2401}), item("q:3", {minutes: "60"}), item("q:4", {minutes: 60, platform: "xx"}),
    item("q:5", {minutes: 60, origin: "http://school.example.edu"}), item("", {minutes: 60}), item("q:7", {minutes: 60, ou: ""})];
  eq(as(A, `select public.classtimes_submit(${J(bad)})`), "0", "under 3 minutes, over 40 hours, text minutes, unknown sites, plain http, empty ids: all skipped");
  ok(/Up to 50/.test(err(() => as(A, `select public.classtimes_submit(${J(Array.from({length: 51}, (_, i) => item("z:" + i, {minutes: 30})))})`))), "more than 50 in one send is refused");
  ok(/Up to 200/.test(err(() => as(A, `select count(*) from public.classtimes_lookup(${J(Array.from({length: 201}, (_, i) => item("z:" + i, {ref: "r" + i})))})`))), "more than 200 in one look-up is refused");

  // anti-probing: new courses per 30 days (shared with Classmates' key log)
  const many = Array.from({length: 50}, (_, i) => item("hw:1", {ou: String(9000 + i), minutes: 30}));
  const D = id("d1");
  eq(as(D, `select public.classtimes_submit(${J(many)})`), "50", "50 courses at once (as many as one send takes)");
  eq(as(D, `select public.classtimes_submit(${J(many.map((x, i) => Object.assign({}, x, {ou: String(9100 + i)})))})`), "29", "then only up to 80 different courses in 30 days (1 was already in the log)");
  eq(lookup(D, [item("hw:1", {ref: "p", ou: "9200"})]), [], "and a look-up for a course past the limit says nothing");
  // rate limits
  const E = id("e1");
  psql(`update public.classtimes_settings set send_n = 30, look_n = 60, send_start = now(), look_start = now() where user_id = '${E}'`);
  ok(/SB_SLOW/.test(err(() => as(E, `select public.classtimes_submit(${J([item("dropbox:1", {minutes: 50})])})`))), "31st send in an hour: refused");
  ok(/SB_SLOW/.test(err(() => as(E, `select count(*) from public.classtimes_lookup(${J([item("dropbox:1", {ref: "t"})])})`))), "61st look-up in an hour: refused");
  psql(`update public.classtimes_settings set send_start = now() - interval '61 minutes', look_start = now() - interval '61 minutes' where user_id = '${E}'`);
  eq(as(E, `select public.classtimes_submit(${J([item("dropbox:1", {minutes: 50})])})`), "1", "an hour later: allowed again");

  // purge and account deletion
  psql(`update public.class_times set at = now() - interval '401 days' where user_id = '${id("f1")}'`);
  psql(`select public.classtimes_purge()`);
  eq(psql(`select count(*) from public.class_times where user_id = '${id("f1")}'`), "0", "times older than 400 days are removed by the nightly purge");
  psql(`delete from auth.users where id = '${id("a2")}'`);
  eq(psql(`select count(*) from public.classtimes_settings where user_id = '${id("a2")}'`), "0", "deleting the account removes its setting");
  eq(psql(`select count(*) from pg_stat_user_tables where relname in ('class_times', 'classtimes_settings') and schemaname = 'public'`), "2", "both tables exist");
  eq(psql(`select bool_and(relrowsecurity) from pg_class where relname in ('class_times', 'classtimes_settings')`), "t", "row level security is on for both");
  console.log(`classtimes-sql: ${n} checks passed`);
} finally {
  try { psql(`drop database if exists ${DB}`, "postgres"); } catch (e) {}
}
