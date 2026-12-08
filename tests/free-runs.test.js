// node tests/free-runs.test.js
// The free plan's free uses, counted on the server (supabase-free-runs.sql), on a real local Postgres: a throwaway database is
// made, tests/sql/supabase-stub.sql stands in for Supabase's auth schema, supabase-plans.sql gives studyboard_is_pro and
// studyboard_paywall, then supabase-free-runs.sql is loaded as it would be in the SQL Editor. It also checks that the rules in
// the SQL and in src/js/10-plan.js (RUN_RULES) agree.
// Needs psql and a Postgres server it can create databases on (PGHOST / PGPORT / PGUSER); without PGHOST set, the database part
// is skipped (and says so).
const {execFileSync} = require("child_process"), fs = require("fs"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, "..");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); console.log("ok -", m); };

/* The rules agree */
const sql = fs.readFileSync(path.join(root, "supabase-free-runs.sql"), "utf8");
const sqlRules = {};
// supabase-free-plan.sql (the free plan's "one of each", written but not applied yet) replaces studyboard_run_rules when it's run
// after supabase-free-runs.sql, so when it's there its rules are the ones the app must match
const planSql = path.join(root, "supabase-free-plan.sql");
const rulesSql = fs.existsSync(planSql) ? fs.readFileSync(planSql, "utf8") : sql;
for (const m of rulesSql.matchAll(/\('([a-z]+)',\s*(\d+),\s*'([a-z0-9]+)',\s*(true|false),\s*(-?\d+)\)/g)) sqlRules[m[1]] = {n: +m[2], per: /^\d+$/.test(m[3]) ? +m[3] : m[3], each: m[4] === "true", reuse: +m[5]};
ok(/NOT APPLIED/.test(fs.existsSync(planSql) ? fs.readFileSync(planSql, "utf8").slice(0, 600) : "NOT APPLIED"), "supabase-free-plan.sql says at the top that it is not applied");
const js = fs.readFileSync(path.join(root, "src/js/10-plan.js"), "utf8");
const block = js.slice(js.indexOf("const RUN_RULES = {"), js.indexOf("};", js.indexOf("const RUN_RULES = {")) + 2);
// (E1: present's count is the named constant FREE_PRESENTATIONS, declared just above RUN_RULES)
const fp = (js.match(/const FREE_PRESENTATIONS = (\d+);/) || [])[1];
ok(fp === "1", "FREE_PRESENTATIONS is 1 in 10-plan.js");
const RUN_RULES = Function(`"use strict"; const FREE_PRESENTATIONS = ${fp}; ${block} return RUN_RULES;`)();
ok(RUN_RULES.present.n === 1 && RUN_RULES.present.per === "term" && RUN_RULES.present.reuse === true && !RUN_RULES.talk, "Rehearse: 1 free presentation a term, reopening all term (no separate talk kind)");
ok(/'present',\s*1,\s*'term'/.test(rulesSql) && /FREE_PRESENTATIONS/.test(rulesSql) && /studyboard_present_claims/.test(rulesSql) && /due_at_claim/.test(rulesSql), "the SQL has 1 presentation a term, names FREE_PRESENTATIONS and has the claim's fields");
eq(Object.keys(sqlRules).sort(), Object.keys(RUN_RULES).sort(), "the same kinds in the SQL and in RUN_RULES");
for (const k of Object.keys(RUN_RULES)) {
  const a = RUN_RULES[k], b = sqlRules[k];
  // reuse: true in the app is -1 in the SQL (all period), -2 with keep (for good), a number is hours, none is 0
  ok(a.n === b.n && a.per === b.per && !!a.each === b.each && (a.reuse === true ? (a.keep ? -2 : -1) : a.reuse || 0) === b.reuse, `${k}: the same rule in both (${JSON.stringify(a)} / ${JSON.stringify(b)})`);
}

if (!process.env.PGHOST) { console.log(`free-runs: ${n} checks passed (the database part skipped: set PGHOST, PGPORT and PGUSER to a Postgres server to run it)`); process.exit(0); }
const DB = "sb_free_runs_" + process.pid;
const psql = (q, db = DB) => execFileSync("psql", ["-X", "-q", "-tA", "-v", "ON_ERROR_STOP=1", "-d", db, "-c", q], {encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]}).trim();
const file = (f, stop = true) => execFileSync("psql", ["-X", "-q", "-v", "ON_ERROR_STOP=" + (stop ? 1 : 0), "-d", DB, "-f", path.join(root, f)], {encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]});
// as a signed-in person: the role and request.jwt.claim.sub Supabase sets from the request's token
const as = (who, q) => psql(`set role authenticated; select set_config('request.jwt.claim.sub', '${who || ""}', false); ${q}`).split("\n").pop();
const take = (who, kind, item = "") => JSON.parse(as(who, `select public.studyboard_take_run('${kind}', '${item}')::text`));
const state = who => JSON.parse(as(who, `select public.studyboard_free_runs()::text`));

psql(`drop database if exists ${DB}`, "postgres"); psql(`create database ${DB}`, "postgres");
try {
  file("tests/sql/supabase-stub.sql");
  file("supabase-plans.sql", false);   // only its first part (entitlements, studyboard_is_pro) is needed here; the rest needs more of Supabase
  ok(psql(`select to_regprocedure('public.studyboard_is_pro(uuid)') is not null and to_regprocedure('public.plans_email_hash(text)') is not null`) === "t", "supabase-plans.sql's Pro checks are there");
  file("supabase-free-runs.sql"); file("supabase-free-runs.sql");
  ok(true, "supabase-free-runs.sql loads, and loads again");
  psql(`insert into public.studyboard_config (key, value) values ('paywall', 'true') on conflict (key) do update set value = excluded.value`);
  const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222", A2 = "33333333-3333-3333-3333-333333333333",
    P = "44444444-4444-4444-4444-444444444444", ANON = "55555555-5555-5555-5555-555555555555";
  psql(`insert into auth.users (id, email, is_anonymous) values ('${A}', 'Sam.Lee+school@gmail.com', false), ('${B}', 'bo@example.edu', false),
    ('${P}', 'pro@example.edu', false), ('${ANON}', null, true)`);
  psql(`insert into public.studyboard_entitlements (user_id, plan, pro_until) values ('${P}', 'pro', now() + interval '30 days')`);

  /* Locked away from clients */
  for (const q of [`select count(*) from public.studyboard_free_runs`, `insert into public.studyboard_free_runs (who, kind, period) values ('x', 'quiz', 'e')`,
    `delete from public.studyboard_free_runs`, `update public.studyboard_free_runs set refunded = true`]) {
    let threw = false; try { as(A, q); } catch (e) { threw = /permission denied/.test(String(e.stderr || e.message)); }
    ok(threw, "a signed-in person can't touch the table: " + q.slice(0, 40));
  }
  { let threw = false; try { psql(`set role anon; select public.studyboard_take_run('quiz', '')`); } catch (e) { threw = /permission denied/.test(String(e.stderr || e.message)); } ok(threw, "the public key can't call it"); }

  /* Counting */
  eq(take(null, "quiz"), {ok: false, why: "signin"}, "nobody signed in: refused");
  eq(take(ANON, "quiz"), {ok: false, why: "signin"}, "an anonymous account: refused");
  eq(take(A, "nope"), {ok: false, why: "kind"}, "an unknown kind: refused");
  const q1 = take(A, "quiz");
  ok(q1.ok === true && q1.left === 0 && q1.n === 1, "the first Quiz Me of the two weeks: taken, none left");
  const q2 = take(A, "quiz");
  ok(q2.ok === false && q2.why === "none", "the second: refused");
  ok(take(B, "quiz").ok === true, "someone else's count is their own");
  eq(take(P, "quiz"), {ok: true, pro: true}, "Pro: no count");
  eq(state(P), {pro: true}, "Pro: the state says Pro");
  for (let i = 0; i < 5; i++) take(P, "solve");
  eq(as(A, `select 1`) && psql(`select count(*) from public.studyboard_free_runs where user_id = '${P}'`), "0", "Pro uses aren't written down");

  /* Same email, new account */
  psql(`delete from auth.users where id = '${A}'`);
  psql(`insert into auth.users (id, email, is_anonymous) values ('${A2}', 'samlee@gmail.com', false)`);
  ok(take(A2, "quiz").why === "none", "the account deleted and made again with the same Gmail address (dots and +tags aside): still used");

  /* Each and reuse */
  ok(take(B, "fix", "").why === "item", "Fix This Grade needs a course");
  ok(take(B, "fix", "c1").ok && take(B, "fix", "c2").ok, "Fix This Grade: one for each course");
  eq(take(B, "fix", "c1"), {ok: true, reused: true}, "Fix This Grade: the same course opens again for free within the day");
  ok(psql(`select count(*) from public.studyboard_free_runs where kind = 'fix'`) === "2", "Fix This Grade: still 2 counted");
  psql(`update public.studyboard_free_runs set at = now() - interval '25 hours' where kind = 'fix' and item = 'c1'`);
  ok(take(B, "fix", "c1").why === "none", "Fix This Grade: the next day, the same course needs Pro");
  ok(take(B, "pdfedit", "f1").left === 0, "Edit PDF: one PDF a term, taken");
  eq(take(B, "pdfedit", "f1"), {ok: true, reused: true}, "Edit PDF: that PDF opens again for free, as often as they like");
  ok(take(B, "pdfedit", "f2").why === "none", "Edit PDF: a second PDF this term is refused");
  ok(take(B, "writing", "p1").left === 0 && take(B, "writing", "p1").reused === true && take(B, "writing", "p2").why === "none", "Writing Studio: one paper a term, opened again for free; a second refused");
  ok(take(B, "print").left === 0 && take(B, "print").why === "none", "Print: one a term");
  let st = state(B).kinds;
  ok(st.pdfedit.used === 1 && JSON.stringify(st.pdfedit.items) === '["f1"]' && JSON.stringify(st.pdfedit.kept) === '["f1"]' && /^\d{4}-\d{2}-01$/.test(st.pdfedit.ends), "the state lists the PDF, kept, with the term's end");
  ok(st.print.per === "term" && st.writing.n === 1 && JSON.stringify(st.writing.kept) === '["p1"]' && JSON.stringify(st.quiz.kept) === "[]", "print a term; the Writing Studio paper kept; other kinds keep nothing");
  // next term: the PDF and the paper from last term stay open, and there's a new one of each
  psql(`update public.studyboard_free_runs set period = 't:2001-1' where kind in ('pdfedit', 'writing', 'print')`);
  eq(take(B, "pdfedit", "f1"), {ok: true, reused: true}, "Edit PDF: last term's PDF stays editable for good");
  eq(take(B, "writing", "p1"), {ok: true, reused: true}, "Writing Studio: last term's paper stays open for good");
  ok(take(B, "pdfedit", "f2").left === 0 && take(B, "pdfedit", "f3").why === "none", "Edit PDF: a new term brings one new PDF");
  ok(take(B, "print").ok === true, "Print: a new term brings a new print");
  st = state(B).kinds;
  ok(JSON.stringify(st.pdfedit.kept.sort()) === '["f1","f2"]' && st.pdfedit.used === 1, "kept lists every term's PDF; used counts this term's");
  ok(st.photo.n === 3 && st.photo.per === "month" && /^\d{4}-\d{2}-01$/.test(st.photo.ends), "Photo to Note: 3 a month, ending on the 1st");

  /* Giving one back */
  ok(take(B, "photo").ok, "a Photo to Note taken");
  ok(as(B, `select public.studyboard_refund_run('photo')`) === "t", "and given back (the job failed)");
  ok(state(B).kinds.photo.used === 0, "a given-back use doesn't count");
  ok(take(B, "photo").ok && as(B, `select public.studyboard_refund_run('photo')`) === "f", "only one is given back a period");
  psql(`update public.studyboard_free_runs set at = now() - interval '11 minutes' where kind = 'lecture'`);
  ok(take(B, "lecture").ok, "a lecture taken");
  psql(`update public.studyboard_free_runs set at = now() - interval '11 minutes' where kind = 'lecture'`);
  ok(as(B, `select public.studyboard_refund_run('lecture')`) === "f", "not given back after 10 minutes");

  /* The server's settings */
  psql(`insert into public.studyboard_config (key, value) values ('free_runs', '{"quiz": 3, "teach": {"n": 0}, "solve": 99}') on conflict (key) do update set value = excluded.value`);
  const s2 = state(B).kinds;
  ok(s2.quiz.n === 3 && s2.teach.n === 0 && s2.solve.n === 2, "free_runs changes how many (0 to 20; anything else is ignored)");
  ok(take(B, "teach", "ex1").why === "none", "a kind set to 0 has none");   // (Teach It Back is counted for each exam: it needs one)
  psql(`update public.studyboard_config set value = 'false' where key = 'paywall'`);
  eq(take(B, "teach", "ex1"), {ok: true, pro: true}, "with the paywall off: no count");
  psql(`update public.studyboard_config set value = 'true' where key = 'paywall'`);

  /* Periods */
  ok(/^f:\d+$/.test(psql(`select public.studyboard_run_period('14')`)) && /^t:\d{4}-[123]$/.test(psql(`select public.studyboard_run_period('term')`)) && psql(`select public.studyboard_run_period('ever')`) === "e", "period keys from the server's clock");
  ok(psql(`select extract(isodow from public.studyboard_run_ends('14'))`) === "1", "two weeks end on a Monday");

  /* supabase-free-plan.sql (not applied in production yet): Rehearse's free talk, its claim held on the server */
  psql(`delete from public.studyboard_config where key = 'free_runs'`);
  file("supabase-free-plan.sql"); file("supabase-free-plan.sql");
  ok(true, "supabase-free-plan.sql loads on top of supabase-free-runs.sql, and loads again");
  const D = "77777777-7777-7777-7777-777777777777", E2 = "88888888-8888-8888-8888-888888888888", D2 = "99999999-9999-9999-9999-999999999999";
  psql(`insert into auth.users (id, email) values ('${D}', 'dee@example.edu'), ('${E2}', 'eve@example.edu')`);
  const rec = (who, task, pres, due, swaps) => JSON.parse(as(who, `select public.studyboard_record_present_claim(${task == null ? "null" : `'${task}'`}, '${pres}', ${due ? `'${due}'` : "null"}, '${JSON.stringify(swaps || [])}'::jsonb)::text`));
  const mine = who => JSON.parse(as(who, `select public.studyboard_present_claims_mine()::text`));
  // dates from the server's clock: today, and this term's end
  const T0 = psql(`select (now() at time zone 'UTC')::date`), TEND = psql(`select public.studyboard_run_ends('term')`);
  const dd = k => { const d = new Date(T0 + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10); };
  const due = dd(1), pick = (o, ks) => Object.fromEntries(ks.map(k => [k, o[k]]));
  eq(rec(null, "t1", "pA", due), {ok: false, why: "signin"}, "claim: nobody signed in: refused");
  eq(rec(D, "t1", "pA", due), {ok: false, why: "none"}, "claim: no free talk taken on that task this term: refused");
  ok(take(D, "present", "t1").left === 0, "the term's free talk taken on task t1");
  eq(take(D, "present", "t1"), {ok: true, reused: true}, "the same task opens again all term (reuse -1)");
  ok(take(D, "present", "t2").why === "none", "a second task: none left");
  // a free talk needs a due date, in this term
  eq(rec(D, "t1", "pA", null), {ok: false, why: "due"}, "claim: no due date: refused (a free talk needs one)");
  eq(rec(D, "t1", "pA", dd(-5)), {ok: false, why: "due"}, "claim: a due date already past: refused");
  eq(rec(D, "t1", "pA", TEND), {ok: false, why: "due"}, "claim: a due date past this term: refused");
  const r1 = rec(D, "t1", "pA", due);
  ok(r1.ok === true && r1.dueAtClaim === due && r1.dueNow === due && r1.windowEnd === dd(2) && Math.abs(r1.claimedAt - Date.now()) < 120000 && Math.abs(r1.now - Date.now()) < 120000,
    "claim: recorded; the server's own claimedAt and dueAtClaim, the window's end (due + 1 grace day) and its clock come back " + JSON.stringify(r1));
  const r2 = rec(D, "t1", "pA", due);
  ok(r2.ok && r2.claimedAt === r1.claimedAt, "claim: recording it again keeps the first claimedAt");
  eq(rec(D, "t1", "pB", due), {ok: false, why: "bound", presentationId: "pA"}, "claim: another presentation on the same task is refused (bound to pA), not taken as the same talk");
  eq(rec(D, "t2", "pC", due), {ok: false, why: "none"}, "claim: another task with no free use: refused");
  // the due date at the claim never moves; a later due date moves the window at most 14 days past it, an earlier one freely
  let r = rec(D, "t1", "pA", dd(10));
  eq(pick(r, ["dueAtClaim", "dueNow", "windowEnd"]), {dueAtClaim: due, dueNow: dd(10), windowEnd: dd(11)}, "due moved 9 days later: followed; dueAtClaim stays");
  r = rec(D, "t1", "pA", dd(60));
  eq(pick(r, ["dueAtClaim", "dueNow", "windowEnd"]), {dueAtClaim: due, dueNow: dd(15), windowEnd: dd(16)}, "due moved far later: capped at 14 days past the due date at the claim");
  r = rec(D, "t1", "pA", dd(0));
  eq(pick(r, ["dueAtClaim", "dueNow", "windowEnd"]), {dueAtClaim: due, dueNow: dd(0), windowEnd: dd(1)}, "due moved earlier: the window shrinks");
  r = rec(D, "t1", "pA", null);
  eq(pick(r, ["dueAtClaim", "dueNow"]), {dueAtClaim: due, dueNow: dd(0)}, "no due date sent later: kept as it was");
  r = rec(D, "t1", "pA", due);
  const sw1 = [{swapAt: 1, overlap: 0.05, titles: 0, answeredSame: true}], sw2 = sw1.concat([{swapAt: 2, overlap: 0.1, titles: 0.1, answeredSame: true}]);
  ok(rec(D, "t1", "pA", due, sw2).swaps.length === 2, "claim: a \"Yes, Same Talk\" swap list sent");
  ok(rec(D, "t1", "pA", due, []).swaps.length === 2, "claim: a shorter list doesn't win the answers back (the swaps only grow)");
  const m = mine(D);
  ok(/^t:\d{4}-[123]$/.test(m.term) && m.claims.length === 1 && Math.abs(m.now - Date.now()) < 120000, "read back: this term's one claim, with the server's clock " + JSON.stringify(m));
  const c0 = m.claims[0];
  ok(c0.taskId === "t1" && c0.presentationId === "pA" && c0.dueAtClaim === due && c0.windowEnd === dd(2) && c0.claimedAt === r1.claimedAt && c0.swaps.length === 2, "read back with the server's fields " + JSON.stringify(c0));
  eq(mine(null), {signin: true}, "read back: nobody signed in");
  ok(JSON.stringify(mine(E2).claims) === "[]", "read back: someone else has none of it");
  // the same email, a new account (as a second device signing in would): the claim follows the account's email
  psql(`delete from auth.users where id = '${D}'`); psql(`insert into auth.users (id, email) values ('${D2}', 'dee@example.edu')`);
  eq(mine(D2).claims.map(c => c.presentationId), ["pA"], "read back: an account made again with the same email still has the claim (no second free talk)");
  eq(rec(D2, "t1", "pB", due), {ok: false, why: "bound", presentationId: "pA"}, "claim: still bound to pA for the new account");
  // Row level security: the table can be read directly, own rows only, and never written
  psql(`insert into public.studyboard_present_claims (who, user_id, term, task_id, presentation_id) values ('x', '${E2}', 't:2001-1', '', 'pE')`);
  ok(as(E2, `select string_agg(presentation_id, ',') from public.studyboard_present_claims`) === "pE", "RLS: a signed-in person sees their own rows only");
  ok(as(D2, `select count(*) from public.studyboard_present_claims where user_id is distinct from '${D2}'`) === "0", "RLS: nobody else's rows are readable directly");
  for (const q of [`insert into public.studyboard_present_claims (who, term, presentation_id) values ('y', 't', 'p')`, `update public.studyboard_present_claims set swaps = '[]'`, `delete from public.studyboard_present_claims`]) {
    let threw = false; try { as(E2, q); } catch (e) { threw = /permission denied/.test(String(e.stderr || e.message)); }
    ok(threw, "RLS: the claims can't be written directly: " + q.slice(0, 40));
  }
  { let threw = false; try { psql(`set role anon; select public.studyboard_present_claims_mine()`); } catch (e) { threw = /permission denied/.test(String(e.stderr || e.message)); } ok(threw, "the public key can't read claims"); }
  // a free talk given back (deleted before any run counted) isn't read back
  psql(`update public.studyboard_free_runs set refunded = true where kind = 'present' and item = 't1'`);
  eq(mine(D2).claims, [], "read back: a free talk given back isn't a claim any more");

  /* Two devices at once */
  const C = "66666666-6666-6666-6666-666666666666";
  psql(`insert into auth.users (id, email) values ('${C}', 'cy@example.edu')`);
  const {spawn} = require("child_process");
  const one = () => new Promise(res => { const p = spawn("psql", ["-X", "-q", "-tA", "-d", DB, "-c", `set role authenticated; select set_config('request.jwt.claim.sub', '${C}', false); select public.studyboard_take_run('mock', '')::text`]); let o = ""; p.stdout.on("data", d => o += d); p.on("close", () => res(o.trim().split("\n").pop())); });
  Promise.all(Array.from({length: 8}, one)).then(outs => {
    ok(outs.filter(o => /"ok": true/.test(o)).length === 1, "8 tries at once for the last Mock Exam: exactly 1 taken");
    psql(`drop database if exists ${DB}`, "postgres");
    console.log(`\nfree-runs: ${n} checks passed`);
  }).catch(e => { console.error(e); process.exit(1); });
} catch (e) { try { psql(`drop database if exists ${DB}`, "postgres"); } catch (x) {} console.error(e.stderr ? String(e.stderr) : e); process.exit(1); }
