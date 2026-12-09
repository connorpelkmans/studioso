// node tests/free-runs-app.e2e.js (Playwright + Chromium; see tests/pw.js)
// The app's side of the free uses counted on the server (supabase-free-runs.sql, PLAN.takeRun in src/js/10-plan.js), with the
// paywall on as in a real build (PRO_ENFORCED left true): a free use is only taken by asking the server first; nothing is taken
// signed out, offline, when the server can't be reached or when it says none are left; a "was Pro last time" hint on the device
// doesn't skip the server; the labels and the Smart Reminders trial follow what the server says.
// A stand-in server (window.__sbRunsTest, test builds only) answers the calls the way supabase-free-runs.sql does.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp");
const root = path.join(__dirname, "..");
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const ext = path.extname(f), mime = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".webmanifest": "application/manifest+json"};
  res.writeHead(200, {"content-type": mime[ext] || "application/octet-stream"});
  if (p === "/index.html") { res.end(csp.apply(fs.readFileSync(f, "utf8"))); return; }
  fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const UID = "11111111-1111-1111-1111-111111111111";

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({viewport: {width: 1100, height: 900}, serviceWorkers: "block"});
    await ctx.route(/supabase\.co|workers\.dev/, r => r.fulfill({status: 503, body: ""}));
    await ctx.addInitScript(([uid]) => {
      window.__SB_TEST = true;
      try {
        if (!localStorage.getItem("coursework:v2")) {
          localStorage.setItem("coursework:v2", JSON.stringify({v: 2, updated: 1, tasks: [{id: "ex9", title: "Final Exam", courseId: "c1", type: "Exam", due: "2026-12-31", status: "todo", priority: "high"}], notes: [], decks: [], files: [], courses: [{id: "c1", name: "Biology", code: "BIO101", color: "#3B6FE0"}], settings: {}}));
          localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:sb", JSON.stringify("local"));
          // a forged "was Pro last time" hint for this account
          localStorage.setItem("studyboard:planHint", JSON.stringify({uid, pro: true}));
        }
      } catch (e) {}
    }, [UID]);
    const page = await ctx.newPage(); const errs = [];
    page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if (m.type() === "error" && !/Failed to load resource|503/.test(m.text())) errs.push(m.text()); });
    await page.goto(base); await page.waitForSelector("#view", {state: "attached"}); await page.waitForFunction(() => window.__sbRunsTest && window.StudyboardPlan && window.SBPRO);
    await page.waitForTimeout(400);
    const dlgText = () => page.evaluate(() => (document.querySelector("dialog[open]") || {}).textContent || "");
    const toastText = () => page.evaluate(() => (document.getElementById("toastMsg") || {}).textContent || "");
    const closeAll = () => page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    ok(await page.evaluate(() => StudyboardPlan.paywall() && SBPRO.locked()), "a real build's paywall, on a free account");

    /* Signed out, in a real build (no test hooks at all): none */
    {
      const c2 = await browser.newContext({viewport: {width: 1100, height: 900}, serviceWorkers: "block"});
      await c2.route(/supabase\.co|workers\.dev/, r => r.fulfill({status: 503, body: ""}));
      await c2.addInitScript(() => { try { localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:sb", JSON.stringify("local"));
        localStorage.setItem("coursework:v2", JSON.stringify({v: 2, updated: 1, tasks: [], notes: [], decks: [], files: [], courses: [], settings: {freeRuns: {quiz: {p: "x", n: 0, ids: []}}}})); } catch (e) {} });
      const p2 = await c2.newPage();
      await p2.goto(base); await p2.waitForSelector("#view", {state: "attached"}); await p2.waitForFunction(() => window.StudyboardPlan && window.SBPRO); await p2.waitForTimeout(400);
      ok(await p2.evaluate(() => !window.__sbRunsTest && SBPRO.locked()), "a real build: no test hook, the paywall on");
      ok(await p2.evaluate(() => StudyboardPlan.runsLeft("quiz")) === 0, "signed out: no free uses to show");
      ok(await p2.evaluate(() => StudyboardPlan.takeRun("quiz")) === false && /Sign in to use your free Quick Check\./.test(await p2.evaluate(() => document.getElementById("toastMsg").textContent)), "signed out: none taken, and it says to sign in");
      await c2.close();
    }

    /* A stand-in server */
    await page.evaluate(uid => {
      const S = window.__srv = {calls: [], used: {}, items: {}, since: {}, claims: {}, takes: {}, mode: "ok", pro: false, now: null, nextTake: 100};
      const N = {quiz: 1, photo: 3, pdfedit: 3, smart: 1, fix: 1, lecture: 2, forecast: 1};
      const rpc = async (fn, args) => {
        S.calls.push([fn, args]);
        if (S.mode === "down") throw new Error("Failed to fetch");
        if (S.mode === "error") return {data: null, error: {message: "boom"}};
        if (fn === "studyboard_free_runs") {
          if (S.pro) return {data: {pro: true}, error: null};
          const kinds = {}; Object.keys(N).forEach(k => { kinds[k] = {n: N[k], per: "month", each: k === "fix", ends: "2027-01-01", used: S.used[k] || 0, items: S.items[k] || [], since: S.since[k] || null, claims: S.claims[k] || []}; });
          return {data: Object.assign({kinds}, S.now ? {now: S.now} : {}), error: null};
        }
        if (fn === "studyboard_take_run") {
          if (S.pro) return {data: {ok: true, pro: true}, error: null};
          const k = args.p_kind, it = args.p_item, used = S.used[k] || 0;
          if ((k === "pdfedit" || k === "fix") && it && (S.items[k] || []).includes(it)) return {data: {ok: true, reused: true}, error: null};
          if (used >= N[k]) return {data: {ok: false, why: "none", left: 0}, error: null};
          S.used[k] = used + 1; if (it) S.items[k] = (S.items[k] || []).concat([it]); if (!S.since[k]) S.since[k] = "2026-12-01T10:00:00Z";
          const take = S.nextTake++; S.takes[take] = k;
          return {data: {ok: true, left: N[k] - used - 1, take}, error: null};
        }
        // as supabase-free-runs-hardening.sql: only lecture, wbpic and present, and only the take named
        if (fn === "studyboard_refund_run") { const k = args.p_kind; if (!["lecture", "wbpic", "present"].includes(k) || !S.used[k] || S.takes[args.p_take] !== k) return {data: false, error: null}; delete S.takes[args.p_take]; S.used[k] -= 1; return {data: true, error: null}; }
        return {data: null, error: {message: "unknown"}};
      };
      window.__sbRunsTest({rpc}, {id: uid});
    }, UID);
    const calls = fn => page.evaluate(fn => window.__srv.calls.filter(c => c[0] === fn).length, fn);

    /* The forged hint doesn't skip the server */
    const t0 = await calls("studyboard_take_run");
    ok(await page.evaluate(() => StudyboardPlan.takeRun("quiz", null, {quiet: true})) === true && await calls("studyboard_take_run") === t0 + 1, "a free use is taken by asking the server (a Pro hint on the device skips nothing)");
    ok(await page.evaluate(() => window.__srv.used.quiz) === 1, "the server counted it");

    /* None left: the Pro sheet, nothing taken */
    ok(await page.evaluate(() => StudyboardPlan.takeRun("quiz")) === false, "the server says none are left: refused");
    await page.waitForTimeout(300);
    ok(await page.locator("dialog[open] .plan-sheet").count() === 1 && /used your 1 free Quick Check/.test(await dlgText()), "and the Pro sheet says so");
    await closeAll();
    ok(await page.evaluate(() => StudyboardPlan.runsLeft("quiz")) === 0, "the label follows the server: 0 left");

    /* The server can't be reached, or answers with an error: refused */
    await page.evaluate(() => { window.__srv.mode = "down"; });
    ok(await page.evaluate(() => StudyboardPlan.takeRun("photo")) === false && /Couldn't reach Studyboard/.test(await toastText()), "the server can't be reached: refused, and it says so");
    await page.evaluate(() => { window.__srv.mode = "error"; });
    ok(await page.evaluate(() => StudyboardPlan.takeRun("photo")) === false, "the server answers with an error: refused");
    await page.evaluate(() => { window.__srv.mode = "ok"; });
    ok(await page.evaluate(() => window.__srv.used.photo || 0) === 0, "nothing was counted");

    /* Offline: refused without asking */
    await ctx.setOffline(true);
    const t1 = await calls("studyboard_take_run");
    ok(await page.evaluate(() => StudyboardPlan.takeRun("photo")) === false && await calls("studyboard_take_run") === t1 && /Connect to the internet/.test(await toastText()), "offline: refused, and nothing is asked");
    await ctx.setOffline(false);

    /* Taking and giving back */
    ok(await page.evaluate(() => StudyboardPlan.takeRun("photo", null, {quiet: true})) === true && await page.evaluate(() => window.__srv.used.photo) === 1, "Photo to Note: one taken");
    await page.waitForTimeout(100);
    ok(await page.evaluate(() => StudyboardPlan.runsLeft("photo")) === 2, "Photo to Note: 2 left, as the server says");
    const r0 = await calls("studyboard_refund_run");
    ok(await page.evaluate(() => window.__sbPlanObj().refundRun("photo")) === false && await calls("studyboard_refund_run") === r0 && await page.evaluate(() => window.__srv.used.photo) === 1, "an AI-powered use (Photo to Note) isn't given back from the app (the AI Worker does that)");
    ok(await page.evaluate(() => StudyboardPlan.takeRun("lecture", null, {quiet: true})) === true, "Capture This Class: one taken");
    ok(await page.evaluate(() => window.__sbPlanObj().refundRun("lecture")) === true && await page.evaluate(() => window.__srv.used.lecture) === 0, "a recording that couldn't be saved is given back on the server");
    ok(await page.evaluate(() => { const c = window.__srv.calls.filter(x => x[0] === "studyboard_refund_run").pop(); return c && Number.isInteger(c[1].p_take) && c[1].p_take === window.__srv.nextTake - 1; }), "naming the take it gives back");

    /* For each thing: the server's list */
    ok(await page.evaluate(() => StudyboardPlan.takeRun("pdfedit", "f1", {quiet: true})) === true, "Edit PDF: a PDF taken");
    await page.waitForTimeout(100);
    ok(await page.evaluate(() => window.__sbPlanObj().runUsedOn("pdfedit", "f1") && !window.__sbPlanObj().runUsedOn("pdfedit", "f2")), "the PDFs that used one come from the server");
    ok(await page.evaluate(() => window.SBPDE.freeEdit("f1")) === "open" && await page.evaluate(() => window.SBPDE.freeEdit("f2")) === "left", "so that PDF stays editable");

    /* Smart Reminders: the trial's start comes from the server */
    ok(await page.evaluate(() => window.SBSMART.inTrial()) === false, "Smart Reminders: no trial yet");
    ok(await page.evaluate(() => window.SBSMART.startTrial()) === true, "the trial is taken on the server");
    await page.waitForTimeout(150);
    ok(await page.evaluate(() => window.__sbPlanObj().runSince("smart")) === Date.parse("2026-12-01T10:00:00Z"), "its start is the server's");
    await page.evaluate(() => { const T = window.__sbProStudy; T.state().settings.smartTrial = "2099-01-01"; });
    ok(await page.evaluate(() => window.__srv.since.smart === "2026-12-01T10:00:00Z") && await page.evaluate(() => window.SBSMART.startTrial()) === false, "a start day changed on the device changes nothing, and there's no second trial");

    /* What a claim is bound to, and the server's clock */
    ok(await page.evaluate(() => { const L = window.__sbPlanObj(); return L.termOf("2026-05-31").from === "2026-01-01" && L.termOf("2026-06-01").from === "2026-06-01" && L.termOf("2026-07-31").ends === "2026-08-01"
      && L.termOf("2026-08-01").from === "2026-08-01" && L.termOf("2026-12-31").ends === "2027-01-01"; }), "terms: January to May, June and July, August to December, as the server counts them");
    await page.evaluate(() => { const S = window.__srv; S.items.forecast = ["ex9"]; S.used.forecast = 1; S.claims.forecast = [{item: "ex9", due: "2026-12-10"}];
      S.items.pdfedit = (S.items.pdfedit || []).concat(["f9"]); S.claims.pdfedit = [{item: "f9", rev: "asset-a"}]; S.now = "2026-12-11T12:00:00Z"; });
    await page.evaluate(() => window.__sbPlanObj().loadRuns(true));
    ok(await page.evaluate(() => window.__sbPlanObj().srvToday()) === "2026-12-11", "the app's date is the server's, not the device's");
    ok(await page.evaluate(() => window.__sbPlanObj().freeOn("ex9") && StudyboardPlan.unlocked("ex9")), "the free exam: open the day after the date kept at the claim (its day of grace), though the task now says Dec 31");
    ok(/Dec 10/.test(await page.evaluate(() => StudyboardPlan.unlockLine("ex9"))), "the unlock line gives the kept date, not the task's: " + await page.evaluate(() => StudyboardPlan.unlockLine("ex9")));
    await page.evaluate(() => { window.__srv.now = "2026-12-12T12:00:00Z"; }); await page.evaluate(() => window.__sbPlanObj().loadRuns(true));
    ok(await page.evaluate(() => !window.__sbPlanObj().freeOn("ex9") && window.__sbPlanObj().freeEnded("ex9") && !StudyboardPlan.canUnlock("ex9")), "the day after that, by the server's clock, it has ended (re-dating the task doesn't move it)");
    ok(await page.evaluate(() => window.__sbPlanObj().pdfFree("f9", "asset-a")) === "open" && await page.evaluate(() => window.__sbPlanObj().pdfFree("f9", "asset-b")) === "other", "the free PDF: only the revision it was claimed on");
    const td = await page.evaluate(() => { window.__srv.calls = []; return StudyboardPlan.takeRun("pdfedit", "f9", {quiet: true, rev: "asset-c", prev: "asset-a"}).then(() => window.__srv.calls.filter(c => c[0] === "studyboard_take_run").pop()[1]); });
    ok(td.p_rev === "asset-c" && td.p_prev === "asset-a", "the editor's save sends the new revision and the one it came from");
    await page.evaluate(() => { window.__srv.now = null; });

    /* Pro on the server, free in the signed token */
    await page.evaluate(() => { window.__srv.pro = true; });
    ok(await page.evaluate(() => StudyboardPlan.takeRun("quiz", null, {quiet: true})) === false && /Couldn't check your plan/.test(await toastText()), "the server says Pro but the signed token says free: an error, not a yes");

    ok(errs.length === 0, "no console errors: " + errs.join(" | "));
    console.log(`\nfree-runs-app.e2e: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
