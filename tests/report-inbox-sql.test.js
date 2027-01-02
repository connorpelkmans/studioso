// node tests/report-inbox-sql.test.js: supabase-report-inbox.sql (the stats page's Reports tab) on a throwaway Postgres, after
// supabase-bug-reports.sql: who may read and mark reports, paging, search (skipped when Postgres isn't installed).
const fs = require("fs"), os = require("os"), path = require("path"), assert = require("assert"), {execFileSync, spawn} = require("child_process");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); console.log("ok -", m); };
const BIN = ["/usr/lib/postgresql/17/bin", "/usr/lib/postgresql/16/bin", "/usr/lib/postgresql/15/bin"].find(d => fs.existsSync(path.join(d, "initdb")));
if (!BIN) { console.log("report-inbox-sql: Postgres isn't installed here; skipped"); process.exit(0); }
const root = process.getuid && process.getuid() === 0, as = root ? ["runuser", "-u", "postgres", "--"] : [];
const run = (cmd, args) => execFileSync(as.length ? as[0] : cmd, as.length ? as.slice(1).concat([cmd], args) : args, {encoding: "utf8", stdio: ["pipe", "pipe", "pipe"]});
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sb-inbox-pg-"));
if (root) execFileSync("chown", ["-R", "postgres", dir]);
const port = String(55300 + Math.floor(Math.random() * 90));
run(path.join(BIN, "initdb"), ["-D", path.join(dir, "data"), "-A", "trust", "-U", "postgres"]);
const pg = spawn(as.length ? as[0] : path.join(BIN, "postgres"), (as.length ? as.slice(1).concat([path.join(BIN, "postgres")]) : []).concat(["-D", path.join(dir, "data"), "-k", dir, "-p", port, "-c", "listen_addresses=", "-c", "timezone=UTC"]), {stdio: "ignore"});
const sql = (q, f) => run("psql", ["-X", "-h", dir, "-p", port, "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-At", "-q"].concat(f ? ["-f", f] : ["-c", q])).trim();
const file = f => { const c = path.join(dir, path.basename(f)); fs.copyFileSync(path.join(__dirname, "..", f), c); if (root) execFileSync("chown", ["postgres", c]); return sql("", c); };
const asUser = (uid, q) => sql(`begin; set local role authenticated; set local request.jwt.claims = '{"role":"authenticated","sub":"${uid}"}'; set local request.jwt.claim.sub = '${uid}'; ${q}; commit;`);
const denied = f => { try { f(); return false; } catch (e) { return /permission denied|not allowed/.test(String(e.stderr)); } };
const id = k => `00000000-0000-4000-8000-0000000000${String(k).padStart(2, "0")}`;
(async () => {
  try {
    for (let i = 0; i < 100; i++) { try { sql("select 1"); break; } catch (e) { await new Promise(r => setTimeout(r, 100)); } }
    file("tests/sql/supabase-stub.sql"); sql("grant usage on schema public, auth to anon, authenticated"); file("supabase-bug-reports.sql");
    file("supabase-report-inbox.sql"); file("supabase-report-inbox.sql"); ok(true, "loads, and again over itself");
    sql(`insert into auth.users (id, email, email_confirmed_at) values ('${id(1)}', 'Owner@example.com', now()), ('${id(2)}', 'student@example.com', now()), ('${id(3)}', 'second@example.com', null);
      insert into public.studyboard_config (key, value) values ('stats_viewers', '["owner@example.com", "second@example.com"]')`);
    const SHOT = "data:image/jpeg;base64,/9j/AAAA";
    // sent the way the app sends them, then spread over the last days
    asUser(id(2), `insert into public.bug_reports (category, message, steps, contact_email, screenshot, diagnostics) values ('bug', 'Timer stops at 50% <b>', '1. Start it', 'student@example.com', '${SHOT}', '{"version": "1.15.11", "errors": [{"m": "boom"}]}')`);
    sql("begin; set local role anon; insert into public.bug_reports (category, message) values ('idea', 'Please add a dark calendar'); commit;");
    sql("update public.bug_reports set created_at = now() - interval '1 hour' where category = 'idea'");
    sql(`alter table public.bug_reports disable trigger bug_reports_guard; insert into public.bug_reports (id, category, message, status, created_at) select ('00000000-0000-4000-9000-' || lpad(k::text, 12, '0'))::uuid, 'other', 'Old one ' || k, 'fixed', now() - interval '2 days' from generate_series(1, 30) k; alter table public.bug_reports enable trigger bug_reports_guard`);
    const J = (q, who) => JSON.parse(asUser(id(who || 1), q).split("\n").pop());
    const a = J("select public.studyboard_reports()"), r = a.reports[0];
    eq([a.reports.length, a.more, a.status, a.category], [25, true, {new: 2, fixed: 30}, {bug: 1, idea: 1, other: 30}], "25 at a time, with the totals by status and kind");
    eq([r.message, r.steps, r.email, r.account, r.shot, r.info.version, r.info.errors[0].m], ["Timer stops at 50% <b>", "1. Start it", "student@example.com", true, true, "1.15.11", "boom"], "a report in full, newest first");
    eq([a.reports[1].category, a.reports[1].account, a.reports[1].email, a.reports[1].shot], ["idea", false, null, false], "one sent without an account");
    ok(!JSON.stringify(a).includes(id(2)) && !/user_id|client_id|base64/.test(JSON.stringify(a)), "no account id or device id, and no picture until it's asked for");
    const b = J(`select public.studyboard_reports(p_after => '${a.reports[24].id}')`), all = a.reports.concat(b.reports).map(x => x.id);
    eq([b.reports.length, b.more, new Set(all).size], [7, false, 32], "the next page has the rest, none twice or skipped, even when sent at the same moment");
    eq(J("select public.studyboard_reports(p_status => 'new', p_category => 'idea')").reports.map(x => x.message), ["Please add a dark calendar"], "by status and kind");
    eq([J("select public.studyboard_reports(p_search => ' 50% ')").reports.length, J("select public.studyboard_reports(p_search => 'STUDENT@')").reports.length, J("select public.studyboard_reports(p_search => '_')").reports.length], [1, 1, 0], "search: any case, and % and _ are just characters");
    eq(asUser(id(1), `select public.studyboard_report_shot('${r.id}')`).split("\n").pop(), SHOT, "its screenshot");
    eq([asUser(id(1), `select public.studyboard_report_mark('${r.id}', 'fixed')`).split("\n").pop(), sql(`select status || message from public.bug_reports where id = '${r.id}'`), asUser(id(1), `select public.studyboard_report_mark('${id(9)}', 'seen')`).split("\n").pop()], ["t", "fixedTimer stops at 50% <b>", "f"], "marked fixed, nothing else changed; one that's gone says so");
    let bad = ""; try { asUser(id(1), `select public.studyboard_report_mark('${r.id}', 'x')`); } catch (e) { bad = String(e.stderr); } ok(/not a status/.test(bad), "only the four statuses");
    for (const q of ["select public.studyboard_reports()", `select public.studyboard_report_shot('${r.id}')`, `select public.studyboard_report_mark('${r.id}', 'new')`]) {
      ok(denied(() => asUser(id(2), q)) && denied(() => asUser(id(3), q)) && denied(() => sql(`begin; set local role anon; ${q}; commit;`)), "refused for a student, an unconfirmed email on the list, and anyone signed out: " + q.slice(14, 40)); }
    ok(denied(() => asUser(id(1), "select message from public.bug_reports")) && denied(() => asUser(id(1), "select public.studyboard_report_gate()")), "the table itself stays closed to everyone");
    eq(sql(`select status from public.bug_reports where id = '${r.id}'`), "fixed", "and nothing they tried changed it");
    const wf = fs.readFileSync(path.join(__dirname, "../.github/workflows/deploy-supabase-sql.yml"), "utf8"); ok(wf.indexOf("supabase-report-inbox.sql") > wf.indexOf("supabase-bug-reports.sql"), "put in by itself on main, after the table it reads");
  } catch (e) { console.error(e.stderr || e); process.exitCode = 1; }
  finally { try { run(path.join(BIN, "pg_ctl"), ["-D", path.join(dir, "data"), "-m", "immediate", "stop"]); } catch (e) {} pg.kill(); fs.rmSync(dir, {recursive: true, force: true}); }
})();
