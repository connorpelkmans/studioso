// node tests/theme-packs-sql.test.js
// The previews of Pro collections, counted on the server (supabase-theme-packs.sql), on a real local Postgres: a throwaway database
// is made, tests/sql/supabase-stub.sql stands in for Supabase's auth schema, then supabase-plans.sql, supabase-free-runs.sql,
// supabase-free-runs-hardening.sql and supabase-theme-packs.sql are loaded as they would be in the SQL Editor.
// Needs psql and a Postgres server it can create databases on (PGHOST / PGPORT / PGUSER); without PGHOST set, it's skipped.
const {execFileSync} = require("child_process"), path = require("path"), assert = require("assert"), fs = require("fs");
const root = path.join(__dirname, "..");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); console.log("ok -", m); };

const sql = fs.readFileSync(path.join(root, "supabase-theme-packs.sql"), "utf8");
ok(/NOT APPLIED/.test(sql.slice(0, 400)), "supabase-theme-packs.sql says at the top that it is not applied");
// the app's numbers (01-style-shop.js) and the edge function's are the same
const shop = fs.readFileSync(path.join(root, "src/js/01-style-shop.js"), "utf8"), fn = fs.readFileSync(path.join(root, "supabase-functions/theme-pack/index.ts"), "utf8");
ok(/const CP_MAX = 3, CP_MS = 5 \* 60000/.test(shop) && /PREVIEW_SECS = 300, PREVIEW_MAX = 3/.test(fn), "3 previews of 5 minutes in the app and in the edge function");

if (!process.env.PGHOST) { console.log(`theme-packs-sql: ${n} checks passed (the database part skipped: set PGHOST, PGPORT and PGUSER to a Postgres server to run it)`); process.exit(0); }
const DB = "sb_theme_packs_" + process.pid;
const psql = (q, db = DB) => execFileSync("psql", ["-X", "-q", "-tA", "-v", "ON_ERROR_STOP=1", "-d", db, "-c", q], {encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]}).trim();
const file = (f, stop = true) => execFileSync("psql", ["-X", "-q", "-v", "ON_ERROR_STOP=" + (stop ? 1 : 0), "-d", DB, "-f", path.join(root, f)], {encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]});
const svc = q => psql(`set role service_role; ${q}`).split("\n").pop();
const pv = (uid, guest, item, net = null) => JSON.parse(svc(`select public.studyboard_theme_preview(${uid ? `'${uid}'` : "null"}, ${guest ? `'${guest}'` : "null"}, ${net ? `'${net}'` : "null"}, '${item}')::text`));
const running = (uid, guest) => Number(svc(`select public.studyboard_theme_preview_running(${uid ? `'${uid}'` : "null"}, ${guest ? `'${guest}'` : "null"})`));
const g = c => "g:" + c.repeat(64), net = c => "n:" + c.repeat(64);

psql(`drop database if exists ${DB}`, "postgres"); psql(`create database ${DB}`, "postgres");
try {
  file("tests/sql/supabase-stub.sql");
  file("supabase-plans.sql", false);
  file("supabase-free-runs.sql"); file("supabase-free-runs-hardening.sql");
  file("supabase-theme-packs.sql"); file("supabase-theme-packs.sql");
  ok(true, "supabase-theme-packs.sql loads, and loads again");
  const A = "11111111-1111-1111-1111-111111111111", A2 = "33333333-3333-3333-3333-333333333333", B = "22222222-2222-2222-2222-222222222222", ANON = "55555555-5555-5555-5555-555555555555";
  psql(`insert into auth.users (id, email, is_anonymous) values ('${A}', 'Sam.Lee@gmail.com', false), ('${A2}', 'samlee+2@gmail.com', false), ('${B}', 'bo@example.edu', false), ('${ANON}', null, true)`);

  /* Locked away from clients */
  for (const role of ["anon", "authenticated"]) {
    let threw = false; try { psql(`set role ${role}; select public.studyboard_theme_preview(null, '${g("a")}', null, 'ocean')`); } catch (e) { threw = /permission denied/.test(String(e.stderr || e.message)); }
    ok(threw, `${role} can't call it (only the edge function, as the service role)`);
    threw = false; try { psql(`set role ${role}; select count(*) from public.studyboard_theme_previews`); } catch (e) { threw = /permission denied/.test(String(e.stderr || e.message)); }
    ok(threw, `${role} can't read the table`);
  }

  /* An account: 3 ever */
  let r = pv(A, null, "ocean");
  ok(r.ok && r.left === 2 && r.again === false && r.ends > Date.now() / 1000 + 290 && r.ends <= Date.now() / 1000 + 301, "the first preview: 5 minutes, 2 left");
  const again = pv(A, null, "ocean");
  ok(again.ok && again.again && again.ends === r.ends && again.left === 2, "asked again while it runs (a reload, a second tab): the same preview, the same end, not counted again");
  ok(running(A, null) === r.ends, "a running preview is known (for the animation sounds)");
  ok(pv(A, null, "galaxy").left === 1 && pv(A, null, "forest").left === 0, "the second and third: 1 left, then none");
  eq(pv(A, null, "sakura"), {ok: false, why: "none", left: 0}, "a fourth: refused");
  eq(pv(A2, null, "japan"), {ok: false, why: "none", left: 0}, "another account with the same Gmail address (dots and +tags): the same count");
  ok(pv(B, null, "japan").ok, "someone else's count is their own");
  psql(`update public.studyboard_theme_previews set ends_at = now() - interval '1 second', started_at = now() - interval '6 minutes' where item = 'ocean'`);
  eq(pv(A, null, "ocean"), {ok: false, why: "used", left: 0}, "after it ended: refused (once each)");
  ok(running(B, null) > 0 && running(A, null) > 0, "running: galaxy and forest still are");
  psql(`update public.studyboard_theme_previews set ends_at = now() - interval '1 second'`);
  ok(running(A, null) === 0, "when every preview has ended: none running");
  eq(pv(ANON, null, "italy"), {ok: false, why: "signin", left: 0}, "an anonymous account: refused");
  eq(pv(A, null, "Bad Id"), {ok: false, why: "bad", left: 0}, "a bad id: refused");

  /* A guest: 3 a month for a device on a network, and a cap for the network */
  ok(pv(null, g("a"), "ocean", net("1")).left === 2 && pv(null, g("a"), "galaxy", net("1")).left === 1 && pv(null, g("a"), "forest", net("1")).left === 0, "a guest: 3 previews");
  eq(pv(null, g("a"), "sakura", net("1")), {ok: false, why: "none", left: 0}, "a guest's fourth this month: refused");
  ok(pv(null, g("a"), "ocean", net("1")).again === true, "a guest's running preview, asked again: the same one");
  for (const c of ["b", "c"]) for (const it of ["ocean", "galaxy", "forest"]) pv(null, g(c), it, net("1"));
  eq(pv(null, g("d"), "ocean", net("1")), {ok: false, why: "none", left: 0}, "a tenth from one network (new device ids each time): refused");
  ok(pv(null, g("d"), "ocean", net("2")).ok, "the same device id on another network: its own count");
  eq(pv(null, "g:nothex", "ocean", net("1")), {ok: false, why: "bad", left: 0}, "a malformed guest key: refused");
  psql(`update public.studyboard_theme_previews set period = '2000-01', started_at = now() - interval '1 year' where who = '${g("a")}'`);
  ok(pv(null, g("a"), "sakura", net("9")).ok, "a new month: a guest's count starts again");
  ok(Number(svc(`select public.studyboard_prune_theme_previews()`)) === 3, "old guest rows are pruned (accounts' stay)");
  ok(Number(psql(`select count(*) from public.studyboard_theme_previews where period = 'ever'`)) === 4, "accounts' rows are kept");
} finally {
  try { psql(`drop database if exists ${DB}`, "postgres"); } catch (e) {}
}
console.log(`theme-packs-sql: ${n} checks passed`);
