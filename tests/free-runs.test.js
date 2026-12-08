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
  ok(take(B, "teach", "e1").why === "none", "a kind set to 0 has none");
  psql(`update public.studyboard_config set value = 'false' where key = 'paywall'`);
  eq(take(B, "teach"), {ok: true, pro: true}, "with the paywall off: no count");
  psql(`update public.studyboard_config set value = 'true' where key = 'paywall'`);

  /* Periods */
  ok(/^f:\d+$/.test(psql(`select public.studyboard_run_period('14')`)) && /^t:\d{4}-[123]$/.test(psql(`select public.studyboard_run_period('term')`)) && psql(`select public.studyboard_run_period('ever')`) === "e", "period keys from the server's clock");
  ok(psql(`select extract(isodow from public.studyboard_run_ends('14'))`) === "1", "two weeks end on a Monday");

  /* Two devices at once */
  const C = "66666666-6666-6666-6666-666666666666";
  psql(`insert into auth.users (id, email) values ('${C}', 'cy@example.edu')`);
  const {spawn} = require("child_process");
  const one = () => new Promise(res => { const p = spawn("psql", ["-X", "-q", "-tA", "-d", DB, "-c", `set role authenticated; select set_config('request.jwt.claim.sub', '${C}', false); select public.studyboard_take_run('mock', '')::text`]); let o = ""; p.stdout.on("data", d => o += d); p.on("close", () => res(o.trim().split("\n").pop())); });
  Promise.all(Array.from({length: 8}, one)).then(outs => {
    ok(outs.filter(o => /"ok": true/.test(o)).length === 1, "8 tries at once for the last Mock Exam: exactly 1 taken");
    hardening();
    psql(`drop database if exists ${DB}`, "postgres");
    console.log(`\nfree-runs: ${n} checks passed`);
  }).catch(e => { try { psql(`drop database if exists ${DB}`, "postgres"); } catch (x) {} console.error(e.stderr ? String(e.stderr) : e); process.exit(1); });
} catch (e) { try { psql(`drop database if exists ${DB}`, "postgres"); } catch (x) {} console.error(e.stderr ? String(e.stderr) : e); process.exit(1); }

/* supabase-free-runs-hardening.sql, applied over the live supabase-free-runs.sql (with the rows the checks above left in it) */
function hardening(){
  const lit = v => v == null ? "null" : `'${v}'`;
  const takeX = (who, kind, item, due, rev, prev) => JSON.parse(as(who, `select public.studyboard_take_run('${kind}', '${item || ""}', ${lit(due)}::date, ${lit(rev)}, ${lit(prev)})::text`));
  const refund = (who, kind, takeId) => as(who, `select public.studyboard_refund_run('${kind}'${takeId != null ? `, ${takeId}` : ""})`);
  const B = "22222222-2222-2222-2222-222222222222";
  const usedBefore = state(B).kinds;
  file("supabase-free-runs-hardening.sql"); file("supabase-free-runs-hardening.sql");
  ok(true, "hardening: loads over the live file and its rows, and loads again");
  const after = state(B).kinds;
  ok(Object.keys(usedBefore).every(k => after[k].used === usedBefore[k].used) && JSON.stringify(after.pdfedit.kept.sort()) === JSON.stringify(usedBefore.pdfedit.kept.sort()), "hardening: every count from before is still counted");
  ok(typeof state(B).now === "string" && Math.abs(Date.parse(state(B).now) - Date.now()) < 60000, "hardening: the state carries the server's time");
  ok(as(B, `select public.studyboard_take_run('print', '') ->> 'ok'`) === "false", "hardening: the app's two-argument call still works");
  psql(`delete from public.studyboard_config where key = 'free_runs'`);   // the default counts again

  /* 1. One owner for each account, whatever its email */
  const E = "77777777-7777-7777-7777-777777777777", G = "88888888-8888-8888-8888-888888888888", H = "99999999-9999-9999-9999-999999999999", I = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
  psql(`insert into auth.users (id, email) values ('${E}', 'kim.park@gmail.com')`);
  ok(psql(`select count(*) from public.studyboard_email_links where user_id = '${E}'`) === "1", "owner: the sign-up's email is recorded");
  const owner0 = psql(`select public.studyboard_run_who('${E}')`);
  ok(takeX(E, "quiz").ok, "owner: a Quick Check taken");
  psql(`update auth.users set email = 'kp-new@example.edu' where id = '${E}'`);
  ok(psql(`select count(*) from public.studyboard_email_links where user_id = '${E}'`) === "2", "owner: the new email is recorded too");
  eq(psql(`select public.studyboard_run_who('${E}')`), owner0, "owner: the key doesn't change with the email");
  ok(takeX(E, "quiz").why === "none" && state(E).kinds.quiz.used === 1, "owner: a new email gives no fresh set");
  psql(`insert into auth.users (id, email) values ('${G}', 'kimpark+again@googlemail.com')`);
  ok(takeX(G, "quiz").why === "none", "owner: a new account on an alias of the old address shares the count");
  psql(`insert into auth.users (id, email) values ('${H}', 'hal@example.edu')`);
  ok(takeX(H, "link").ok, "owner: Cards From a Link taken");
  psql(`update auth.users set email = 'hal2@example.edu' where id = '${H}'`); psql(`delete from auth.users where id = '${H}'`);
  psql(`insert into auth.users (id, email) values ('${I}', 'hal2@example.edu')`);
  ok(takeX(I, "link").why === "none", "owner: the account deleted and made again with its later email: still used");
  { let threw = false; try { as(E, `select public.studyboard_run_owner('${E}')`); } catch (e) { threw = /permission denied/.test(String(e.stderr || e.message)); } ok(threw, "owner: a student can't ask for the key"); }
  eq(psql(`set role service_role; select public.studyboard_run_owner('${E}')`), owner0, "owner: the AI Worker (service role) gets the stable key");
  { let threw = false; try { as(E, `select count(*) from public.studyboard_email_links`); } catch (e) { threw = /permission denied/.test(String(e.stderr || e.message)); } ok(threw, "owner: the email links can't be read by a student"); }

  /* 2. Giving back */
  const J = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
  psql(`insert into auth.users (id, email) values ('${J}', 'jo@example.edu')`);
  const qj = takeX(J, "quiz");
  ok(qj.ok && Number.isInteger(qj.take), "refund: a take says which one it was");
  eq(refund(J, "quiz", qj.take), "f", "refund: an AI-powered kind (Quick Check) can't be given back by the student");
  ok(takeX(J, "quiz").why === "none", "refund: so it stays used");
  { let threw = false; try { as(J, `select public.studyboard_refund_run_for('${J}', 'quiz', ${qj.take})`); } catch (e) { threw = /permission denied/.test(String(e.stderr || e.message)); } ok(threw, "refund: a student can't call the AI Worker's give-back"); }
  eq(psql(`set role service_role; select public.studyboard_refund_run_for('${J}', 'quiz', ${qj.take})`), "t", "refund: the AI Worker gives back a failed job's use");
  eq(psql(`set role service_role; select public.studyboard_refund_run_for('${J}', 'quiz', ${qj.take})`), "f", "refund: …once for that take");
  for (const k of ["photo", "rubric", "solve", "mock", "teach", "link", "print"]) eq(refund(J, k), "f", `refund: ${k} can't be given back by the student`);
  const l1 = takeX(J, "lecture");
  eq(refund(J, "lecture", l1.take + 999), "f", "refund: a lecture: not some other take");
  eq(refund(J, "lecture", l1.take), "t", "refund: a lecture that couldn't be saved is given back");
  eq(refund(J, "lecture", l1.take), "f", "refund: not twice for one take");
  const l2 = takeX(J, "lecture");
  eq(refund(J, "lecture", l2.take), "f", "refund: one a period");
  const w1 = takeX(J, "wbpic");
  eq(refund(J, "wbpic", w1.take), "t", "refund: a whiteboard picture that couldn't be stored is given back");

  /* 3. Claims: the date and the revision */
  const K = "cccccccc-cccc-cccc-cccc-cccccccccccc", L = "dddddddd-dddd-dddd-dddd-dddddddddddd";
  psql(`insert into auth.users (id, email) values ('${K}', 'kay@example.edu'), ('${L}', 'lu@example.edu')`);
  const today = psql(`select (now() at time zone 'UTC')::date`), termLast = psql(`select public.studyboard_term_end((now() at time zone 'UTC')::date) - 1`);
  eq(takeX(K, "forecast", "ex1"), {ok: false, why: "due"}, "claim: an exam with no due date can't be the free exam");
  ok(takeX(K, "writing", "p1").why === "due", "claim: nor a paper with no due date");
  const fx = takeX(K, "forecast", "ex1", "2099-06-01");
  ok(fx.ok && fx.due === termLast, "claim: a due date after the term is clamped to the term's last day");
  const wx = takeX(K, "writing", "p1", "2001-01-01");
  ok(wx.ok && wx.due === psql(`select (now() at time zone 'UTC')::date - 1`), "claim: a due date in the past is clamped to yesterday");
  eq(takeX(K, "writing", "p1", "2099-01-01"), {ok: true, reused: true, due: wx.due}, "claim: re-dating the paper doesn't move its window");
  ok(state(K).kinds.writing.claims.length === 1 && state(K).kinds.writing.claims[0].due === wx.due && state(K).kinds.forecast.claims[0].item === "ex1", "claim: the state returns each claim's date");
  psql(`update public.studyboard_free_runs set due = (now() at time zone 'UTC')::date - 2 where who = public.studyboard_run_who('${K}') and kind = 'writing'`);
  eq(takeX(K, "writing", "p1", "2099-01-01"), {ok: false, why: "ended", due: psql(`select (now() at time zone 'UTC')::date - 2`)}, "claim: after the due date and its day of grace, the paper's free Pro work has ended");
  ok(takeX(K, "writing", "p2", "2099-01-01").why === "none", "claim: and no other paper this term");
  psql(`update public.studyboard_free_runs set due = null where who = public.studyboard_run_who('${K}') and kind = 'forecast'`);
  ok(state(K).kinds.forecast.claims[0].due === termLast && takeX(K, "forecast", "ex1").reused === true, "claim: a claim from before the dates ends on the last day of its term");
  ok(today <= termLast, "claim: (today is in the term)");
  // the PDF
  const p1 = takeX(L, "pdfedit", "f1", null, "asset-r1");
  ok(p1.ok && p1.rev === "asset-r1", "claim: the free PDF keeps the revision it was claimed on");
  eq(takeX(L, "pdfedit", "f1", null, "asset-r1"), {ok: true, reused: true, rev: "asset-r1"}, "claim: that revision opens again");
  ok(takeX(L, "pdfedit", "f1", null, "asset-uploaded").why === "none", "claim: a new uploaded version of it is a new PDF (none left this term)");
  eq(takeX(L, "pdfedit", "f1", null, "asset-r2", "asset-r1"), {ok: true, reused: true, rev: "asset-r2"}, "claim: the editor's own save moves the claim along");
  ok(takeX(L, "pdfedit", "f1", null, "asset-r1").why === "none", "claim: and the old revision is no longer the free one");
  ok(state(L).kinds.pdfedit.claims[0].rev === "asset-r2", "claim: the state returns the revision");
  psql(`update public.studyboard_free_runs set rev = null where who = public.studyboard_run_who('${L}') and kind = 'pdfedit'`);
  eq(takeX(L, "pdfedit", "f1", null, "asset-x"), {ok: true, reused: true, rev: "asset-x"}, "claim: a claim from before the revisions is bound to the first one it opens");
  ok(takeX(L, "pdfedit", "f1", null, "asset-y").why === "none", "claim: …and then only that one");
  // next term: a new claim on the new version
  psql(`update public.studyboard_free_runs set period = 't:2001-1' where who = public.studyboard_run_who('${L}') and kind = 'pdfedit'`);
  ok(takeX(L, "pdfedit", "f1", null, "asset-y").left === 0 && takeX(L, "pdfedit", "f1", null, "asset-y").reused === true, "claim: next term, the new version can be the new free PDF");

  /* 4. Terms */
  const te = d => psql(`select public.studyboard_term_end('${d}')`);
  eq(["2026-01-01", "2026-05-31", "2026-06-01", "2026-07-31", "2026-08-01", "2026-12-31"].map(te), ["2026-06-01", "2026-06-01", "2026-08-01", "2026-08-01", "2027-01-01", "2027-01-01"], "terms: January to May, June and July, August to December");
  const m = Number(today.slice(5, 7)), y = today.slice(0, 4);
  eq(psql(`select public.studyboard_run_period('term')`), `t:${y}-${m <= 5 ? 1 : m <= 7 ? 2 : 3}`, "terms: this term's key, in the same shape as before");
  eq(psql(`select public.studyboard_run_ends('term')`), te(today), "terms: this term ends when the next begins");

  /* supabase-free-plan.sql (not applied yet) goes on top of it */
  file("supabase-free-plan.sql");
  ok(takeX(J, "week").ok && state(J).kinds.week.used === 1 && state(J).kinds.lecture.n === 2, "free plan: its rules load over the hardened functions");
}
