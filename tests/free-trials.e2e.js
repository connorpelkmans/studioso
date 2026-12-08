// node tests/free-trials.e2e.js (Playwright + Chromium; see tests/pw.js)
// Free-plan tastes of three Pro tools, after the free weeks (RUN_RULES in 10-plan.js), and the free month of Two-Way Calendar Sync:
//  - Print and PDF: 2 in all, for good. The sheet opens and previews while one is left; a use is counted when Print is pressed;
//    once both are used, tapping it opens the Pro sheet with the reason. A later year doesn't bring them back.
//  - Presentation practice extras: one run-through a term. Record Me (or the Phone Remote) asks for it, it's counted when that run
//    starts, the run is marked trial and keeps its stats; the next run is locked again (the Pro sheet only on a tap).
//  - Two-Way Calendar Sync: "Try Two-Way Sync Free for a Month" (signed-in accounts, not guests), days left while it runs, and a
//    plain "ended" pane (with what stays in the Studyboard calendar) once it's over; syncing stops.
// Pro and the free weeks count nothing and show none of it. Whiteboard pictures are in tests/whiteboard-pro.e2e.js.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const SEED = {v: 2, updated: 1, tasks: [{id: "t1", title: "Essay", courseId: "c1", type: "Assignment", due: "2026-12-10", status: "todo", priority: "med", created: 1}], files: [], notes: [], events: [], decks: [], settings: {},
  courses: [{id: "c1", name: "Composition", code: "ENGL 102", color: "#7A4FD6"}]};
const NOW = new Date(2026, 11, 8, 9, 0);
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r)); const base = "http://127.0.0.1:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath, args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"]});
  // o.pro: Pro (or the free weeks); o.settings: settings to start with; o.when: the clock
  const open = async (o = {}) => {
    const ctx = await browser.newContext({viewport: {width: 1280, height: 860}, serviceWorkers: "block", permissions: ["microphone"]});
    await ctx.routeWebSocket(/supabase\.co/, ws => ws.close());
    await ctx.route(/supabase\.co|googleapis\.com/, r => r.abort());
    await ctx.addInitScript(([seed]) => {
      window.__SB_TEST = true;   // signed out, the free uses are counted in settings (as the server does)
      window.__sbTrackSink = [];
      window.SpeechRecognition = class { start(){ const me = this; me.iv = setInterval(() => { window.__srN = (window.__srN || 0) + 1; me.onresult && me.onresult({resultIndex: 0, results: [{0: {transcript: "um so the main point " + window.__srN}, isFinal: true, length: 1}]}); }, 400); } stop(){ clearInterval(this.iv); this.onend && this.onend(); } };
      try {
        if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); }
        localStorage.setItem("studyboard:paywall-test", "1");
      } catch (e) {}
    }, [Object.assign({}, SEED, {settings: o.settings || {}})]);
    const page = await ctx.newPage(); page.errs = [];
    page.on("pageerror", e => page.errs.push(e.message)); page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) page.errs.push(m.text()); });
    await page.clock.setFixedTime(o.when || NOW);
    await page.goto(base); await page.waitForFunction(() => window.__sbPlanObj && window.__sbPlanObj() && window.SBPRO && window.SBPRESENT && window.__sbProStudy, null, {timeout: 20000});
    await page.waitForTimeout(800);
    if (o.pro) await page.evaluate(() => { window.__sbPlanObj().isPro = () => true; });
    await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
    page.ctx = ctx; return page;
  };
  const act = (page, a, id) => page.evaluate(([a, id]) => { const b = document.createElement("button"); b.dataset.act = a; if (id) b.dataset.id = id; b.style.display = "none"; document.body.appendChild(b); b.click(); b.remove(); }, [a, id || ""]);
  const runs = (page, k) => page.evaluate(k => { const r = (window.__sbProStudy.state().settings.freeRuns || {})[k]; return r ? r.n : 0; }, k);
  const proOpen = page => page.locator("dialog[open] .plan-sheet").count();
  const reason = page => page.locator("dialog[open] .plan-reason").textContent().catch(() => "");
  const closeDlg = page => page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
  try {
    /* 1. Print and PDF on the free plan */
    {
      const page = await open();
      ok(await page.evaluate(() => SBPRO.locked() && StudyboardPlan.runsLeft("print") === 1), "free plan: 1 free print a term");
      ok(await page.locator("dialog[open]").count() === 0, "nothing opens by itself");
      await act(page, "pro-pr-open", "week"); await page.waitForTimeout(300);
      ok(await page.locator("dialog[open] .pr-body .pr-prev").count() === 1 && await proOpen(page) === 0, "the Print sheet opens, with its preview");
      ok(/1 free print left this term\./.test(await page.textContent("dialog[open] .pr-free")), "it says 1 free print left this term");
      await act(page, "pro-pr-kind", "term"); await page.waitForTimeout(150);
      await closeDlg(page);
      ok(await runs(page, "print") === 0, "opening and previewing it uses nothing");
      await act(page, "pro-pr-open", "week"); await page.waitForTimeout(250);
      await page.click('dialog[open] [data-act="pro-pr-go"]'); await page.waitForTimeout(900);
      ok(await runs(page, "print") === 1 && await page.evaluate(() => window.__printed) === 1, "pressing Print prints, and counts one");
      ok(await page.locator("dialog[open]").count() === 0, "spent: nothing opens by itself");
      await act(page, "pro-pr-open", "week"); await page.waitForTimeout(300);
      ok(await page.locator("dialog[open] .pr-body").count() === 0 && await proOpen(page) === 1, "spent: tapping Print opens the Pro sheet instead");
      const r = await reason(page);
      ok(/free print/.test(r) && /next term/i.test(r) && /Print and Save as PDF/.test(r), "with the reason, and when the next one comes: " + r.trim());
      ok(!page.errs.length, "no page errors (print, free): " + page.errs.join(" | "));
      await page.ctx.close();
    }
    {
      // a print used in an earlier term: a new term brings a new one
      const page = await open({settings: {freeRuns: {print: {p: "t:2020-01-01", n: 1, ids: []}}}});
      ok(await page.evaluate(() => StudyboardPlan.runsLeft("print")) === 1, "a new term brings a new free print");
      await page.ctx.close();
    }
    {
      const page = await open({pro: true});
      await act(page, "pro-pr-open", "week"); await page.waitForTimeout(250);
      ok(await page.locator("dialog[open] .pr-free").count() === 0, "Pro / the free weeks: no free count on the Print sheet");
      await page.click('dialog[open] [data-act="pro-pr-go"]'); await page.waitForTimeout(800);
      ok(await runs(page, "print") === 0 && await page.evaluate(() => window.__printed) === 1, "Pro / the free weeks: printing counts nothing");
      await page.ctx.close();
    }

    /* 2. Presentation practice extras: one run-through a term */
    const newDeck = async page => {
      await page.evaluate(() => { const S = window.__sbProStudy; S.ui.tab = "flashcards"; S.render(); }); await page.waitForTimeout(300);
      await page.click('.rv-tabs [data-id="present"]'); await page.waitForTimeout(300);
      await page.click('#view [data-act="pr-new"]'); await page.waitForSelector("#prFile", {state: "attached"});
      await page.setInputFiles("#prFile", path.join(__dirname, "fixtures", "present-deck.pptx"));
      await page.waitForSelector(".pr-picked", {timeout: 15000});
      await page.click('[data-act="pr-create"]'); await page.waitForSelector("#prStage .pr-play", {timeout: 15000}); await page.waitForTimeout(500);
    };
    const runThrough = async page => {
      await page.click('#prStage [data-act="pr-play"]'); await page.waitForTimeout(1200);
      for (let i = 0; i < 5; i++) { await page.keyboard.press("ArrowRight"); await page.waitForTimeout(350); }
      await page.waitForTimeout(600);
      // a test run is seconds long: under a quarter of the real target it wouldn't count (and the free run would be given back)
      await page.evaluate(() => { const s = window.SBPRESENT.px.stage(); if (s) s.tgt = 1000; });
      await page.click('#prStage [data-act="pr-end"]'); await page.waitForSelector(".pr-rrow", {timeout: 15000}); await page.waitForTimeout(400);
      // the Studyboard Credits note for the run (98-0study-credits.js) sits on top: out of the way
      await page.waitForTimeout(1200); await page.evaluate(() => document.querySelectorAll(".scr-rw").forEach(x => { try { x.hidePopover(); } catch (e) {} x.remove(); }));
    };
    {
      const page = await open();
      await newDeck(page);
      const recLbl = () => page.textContent("#prReady .pr-tog:has(#prRecOn) b");
      ok(!(await page.evaluate(() => document.querySelector("#prRecOn").checked)), "free plan: Record Me starts off");
      ok(/1 free this term/.test(await recLbl()) && !/PRO/.test(await recLbl()), "Record Me says 1 free this term");
      // the one free run-through is told once on the Ready screen (on Record Me), not again on the Phone Remote
      ok(!/free this term/.test(await page.textContent('#prReady [data-act="pr-remote"]')) && (await page.textContent("#prReady")).match(/free this term/g).length === 1, "the free run-through shows once, on Record Me, not again on the Phone Remote");
      ok(await page.locator("dialog[open]").count() === 0, "nothing opens by itself");
      await page.click("#prRecOn"); await page.waitForTimeout(200);
      ok(await page.evaluate(() => document.querySelector("#prRecOn").checked) && await page.locator("#prReady .pr-trial-note").count() === 1 && await proOpen(page) === 0, "switching Record Me on asks for the free run-through (and says what it covers)");
      ok(await runs(page, "present") === 0, "not counted before the run starts");
      await runThrough(page);
      ok(await runs(page, "present") === 1, "counted once the run started with Record Me on");
      const r1 = await page.evaluate(() => window.SBPRESENT.list()[0].runs[0]);
      ok(r1 && r1.trial === true && (r1.tr || []).length > 0, "the run is marked as the free one, with its transcript");
      ok(await page.locator(".pr-stats .pr-stat-pro").count() === 0 && /wpm|—/.test(await page.textContent(".pr-stats")) && /Filler words/.test(await page.textContent(".pr-stats")), "its pace and filler words show");
      ok(!/PRO/.test(await page.textContent(".pr-coach-btn")), "and Coach Feedback is open for it");
      await page.click(".pr-coach-btn"); await page.waitForTimeout(300);
      ok(await proOpen(page) === 0, "tapping Coach Feedback for the free run doesn't open the Pro sheet");
      await closeDlg(page);
      // the next run-through: locked again
      await page.click('#prStage [data-act="pr-again"]'); await page.waitForSelector("#prStage .pr-play", {timeout: 15000}); await page.waitForTimeout(400);
      ok(/PRO/.test(await recLbl()) && !(await page.evaluate(() => document.querySelector("#prRecOn").checked)), "the next run-through: Record Me is locked again (PRO)");
      ok(await page.locator("dialog[open]").count() === 0, "and nothing opens by itself");
      await page.click("#prRecOn"); await page.waitForTimeout(300);
      const rr = await reason(page);
      ok(await proOpen(page) === 1 && !(await page.evaluate(() => document.querySelector("#prRecOn").checked)) && /^You've used this term's free run-through with extras\. The next one comes next term, or get the extras on every run-through with Pro\./.test(rr.trim()), "tapping it opens the Pro sheet with the reason: " + rr.trim());
      await closeDlg(page);
      await page.click('#prReady [data-act="pr-remote"]'); await page.waitForTimeout(300);
      ok(await proOpen(page) === 1 && /phone as a remote/.test(await reason(page)), "the Phone Remote too");
      await closeDlg(page);
      await runThrough(page);
      ok(await runs(page, "present") === 1, "a run without extras counts nothing");
      const r2 = await page.evaluate(() => window.SBPRESENT.list()[0].runs[0]);
      ok(r2 && !r2.trial && !(r2.tr || []).length, "and isn't recorded");
      // the free run's results stay open afterwards
      await page.evaluate(id => { document.querySelector("#prStage [data-act=pr-close]").click(); }, null); await page.waitForTimeout(300);
      await page.evaluate(() => { const L = window.SBPRESENT.list()[0]; const b = document.createElement("button"); b.dataset.act = "pr-hist"; b.dataset.id = L.id; document.body.appendChild(b); b.click(); b.remove(); }); await page.waitForTimeout(500);
      ok(await page.locator("#prStage").count() === 1, "History opens");
      await act(page, "pr-hrun", r1.id); await page.waitForTimeout(600);
      ok(await page.locator(".pr-stats .pr-stat-pro").count() === 0 && /Filler words/.test(await page.textContent(".pr-stats")) && !/PRO/.test(await page.textContent(".pr-coach-btn")), "later, the free run's pace, filler words and coach feedback are still open");
      ok(!page.errs.length, "no page errors (present, free): " + page.errs.join(" | "));
      await page.ctx.close();
    }
    {
      // a stats tap on an older recorded run while the term's free run-through is still left: a hint, not the Pro sheet
      const page = await open();
      await newDeck(page);
      await page.click('#prStage [data-act="pr-close"]').catch(() => {}); await page.waitForTimeout(200);
      await page.evaluate(() => { const L = window.SBPRESENT.list()[0]; L.runs = [{id: "old", at: Date.now() - 864e5, total: 60000, times: [10000, 10000, 10000, 10000, 10000, 10000], budgets: [10000, 10000, 10000, 10000, 10000, 10000], target: 60, seg: [[0, 0, 10000]], tr: [{t: 0, e: 2000, s: "um hello"}], audio: false, sec: null}]; });
      await page.evaluate(() => { const L = window.SBPRESENT.list()[0]; const b = document.createElement("button"); b.dataset.act = "pr-open"; b.dataset.id = L.id; document.body.appendChild(b); b.click(); b.remove(); }); await page.waitForTimeout(800);
      ok(/1 free this term/.test(await page.textContent(".pr-stats .pr-stat-pro")), "an older recorded run's locked stats say a free run-through is left");
      await page.click(".pr-stats .pr-stat-pro"); await page.waitForTimeout(300);
      ok(await proOpen(page) === 0, "tapping them shows how to use it, without the Pro sheet");
      await page.ctx.close();
    }
    {
      const page = await open({pro: true});
      await newDeck(page);
      ok(await page.evaluate(() => document.querySelector("#prRecOn").checked) && !/free|PRO/.test(await page.textContent("#prReady .pr-tog:has(#prRecOn) b")), "Pro / the free weeks: Record Me is on, with no free count or badge");
      await runThrough(page);
      ok(await runs(page, "present") === 0 && !(await page.evaluate(() => window.SBPRESENT.list()[0].runs[0].trial)), "Pro / the free weeks: nothing counted, no trial mark");
      ok(!page.errs.length, "no page errors (present, Pro): " + page.errs.join(" | "));
      await page.ctx.close();
    }

    /* 3. Two-Way Calendar Sync: a free month, once per account */
    const fakeCal = (page, user, trial) => page.evaluate(([user, trial]) => {
      const C = window.__sbProStudy.calsync, srv = window.__srv = {syncs: [], rpc: [], trial};
      C.T.user = user;
      C.T.transport = async body => {
        if (body.action === "status") return {ok: true, status: 200, data: {accounts: [{provider: "google", account: "student@gmail.com", status: "ok", last_sync: null, sent: 3}], providers: {google: true, microsoft: false}}};
        if (body.action === "start") return {ok: true, status: 200, data: {url: "https://accounts.google.com/o/oauth2/v2/auth?state=test"}};
        if (body.action === "sync") { srv.syncs.push(body); return {ok: true, status: 200, data: {ok: true, changes: [], busy: null, more: false, stats: {created: 0, updated: 0, removed: 0}}}; }
        return {ok: false, status: 400, data: {}};
      };
      C.T.rpc = async fn => {
        srv.rpc.push(fn);
        if (fn === "calsync_trial_start") { if (!srv.trial) srv.trial = {s: Date.now()}; return new Date(srv.trial.s + 30 * 864e5).toISOString(); }
        if (fn === "calsync_trial_status") return srv.trial ? {started_at: new Date(srv.trial.s).toISOString(), ends_at: new Date(srv.trial.s + 30 * 864e5).toISOString(), active: srv.trial.s + 30 * 864e5 > Date.now()} : null;
        return null;
      };
    }, [user, trial || null]);
    const twoWay = async page => { await closeDlg(page); await act(page, "cal-sync"); await page.waitForTimeout(300); ok(await page.locator('#csPane .cs-pick[data-cs-tab="two"]').count() === 2, "Calendar Sync opens on Where's your calendar?"); await page.click('[data-cs-tab="two"]'); await page.waitForTimeout(500); };
    {
      const page = await open();
      await fakeCal(page, {id: "u1"});
      await twoWay(page);
      ok(/Two-Way/.test(await page.textContent("dialog[open] .sheet-head")) && await page.locator('#csPane [data-cs-tab="choose"]').count() === 1, "free plan: Google in the chooser leads to the two-way page, with a way back");
      ok(await page.evaluate(() => { const b = document.querySelector('#csPane [data-cs-tab="choose"]').getBoundingClientRect(), d = document.querySelector("dialog[open]").getBoundingClientRect(); return b.width > 0 && b.left >= d.left && b.right <= d.right && b.top >= d.top && b.bottom <= d.bottom; }), "and the way back sits inside the sheet");
      ok(await page.locator('#csPane [data-act="csy-trial"]').count() === 1 && /Try Two-Way Sync Free for a Month/.test(await page.textContent('#csPane [data-act="csy-trial"]')), "the pane offers Try Two-Way Sync Free for a Month");
      ok(await proOpen(page) === 0, "nothing opens by itself");
      ok(await page.evaluate(() => window.__srv.rpc.filter(x => x === "calsync_trial_start").length) === 0, "and nothing starts until it's tapped");
      ok(await page.evaluate(() => window.__sbProStudy.calsync.syncAll({provider: "google", quiet: true})) === null, "before the trial, it doesn't sync");
      await page.click('#csPane [data-act="csy-trial"]'); await page.waitForTimeout(800);
      ok(await page.evaluate(() => window.__srv.rpc.filter(x => x === "calsync_trial_start").length) === 1, "tapping it starts the free month on the server");
      ok(/Free Trial: 30 Days Left/.test(await page.textContent("#csPane")), "the pane says Free trial: 30 days left");
      ok(await page.locator('#csPane [data-act="csy-trial"]').count() === 0 && await page.locator('#csPane [data-act="csy-sync"], #csPane a[data-csy-go]').count() >= 1, "and goes on into the normal pane, ready to connect and sync");
      await page.evaluate(() => window.__sbProStudy.calsync.syncAll({provider: "google", quiet: true}));
      ok(await page.evaluate(() => window.__srv.syncs.length) === 1, "during the free month it syncs");
      ok(!page.errs.length, "no page errors (calendar, trial): " + page.errs.join(" | "));
      await page.ctx.close();
    }
    {
      // the month is over
      const page = await open();
      await fakeCal(page, {id: "u1"}, {s: NOW.getTime() - 31 * 864e5});
      await twoWay(page); await page.waitForTimeout(300);
      const tx = await page.textContent("#csPane");
      ok(/Your Free Month Has Ended/.test(tx) && /stays there/.test(tx) && /Studyboard Pro/.test(tx), "after the month: the pane says it ended, that what's in the Studyboard calendar stays, and offers Pro");
      ok(await page.locator('#csPane [data-act="csy-trial"]').count() === 0, "no second free month");
      ok(await page.evaluate(() => window.__sbProStudy.calsync.syncAll({provider: "google", quiet: true})) === null && await page.evaluate(() => window.__srv.syncs.length) === 0, "and syncing stops");
      ok(await proOpen(page) === 0, "nothing opens by itself");
      await page.click('#csPane [data-act="csy-pro"]'); await page.waitForTimeout(300);
      ok(await proOpen(page) === 1, "See Studyboard Pro opens the Pro sheet on a tap");
      await page.ctx.close();
    }
    {
      // a guest account: no free month offered
      const page = await open();
      await fakeCal(page, {id: "g1", is_anonymous: true});
      await twoWay(page);
      ok(await page.locator('#csPane [data-act="csy-trial"]').count() === 0, "a guest account isn't offered the free month");
      await page.ctx.close();
    }
    {
      const page = await open({pro: true});
      await fakeCal(page, {id: "u1"});
      await twoWay(page);
      const noTrial = await page.locator('#csPane [data-act="csy-trial"]').count() === 0 && !/Free Trial/.test(await page.textContent("#csPane"));
      await page.click('#csPane [data-cs-tab="choose"]'); await page.waitForTimeout(200);
      ok(noTrial && !/PRO/.test(await page.textContent("#csPane .cs-choose")), "Pro / the free weeks: no badge in the chooser, no free month, no trial note");
      ok(await page.evaluate(() => window.__srv.rpc.length) === 0, "and the free month isn't asked about");
      await page.ctx.close();
    }
    console.log(`free-trials.e2e: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
