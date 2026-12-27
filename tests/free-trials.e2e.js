// node tests/free-trials.e2e.js (Playwright + Chromium; see tests/pw.js)
// Free-plan tastes of three Pro tools, after the free weeks (RUN_RULES in 10-plan.js), and the free month of Two-Way Calendar Sync:
//  - Print and PDF: 2 in all, for good. The sheet opens and previews while one is left; a use is counted when Print is pressed;
//    once both are used, tapping it opens the Pro sheet with the reason. A later year doesn't bring them back.
//  - Rehearse: 1 free presentation a term. The first counted run claims it (kind present, {term, taskId, presentationId,
//    claimedAt, dueAtClaim}); that talk keeps every Rehearse tool, with unlimited runs; another talk keeps timing, the slide plan
//    and the Ready card, with recording, stats, coaching and Since your last run behind the shared locked look; the Phone Remote
//    never needs Pro; after the window the free talk's history stays open; deleting it after a counted run gives nothing back.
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

    /* 2. Rehearse: 1 free presentation a term, with every tool; other talks keep the basics */
    const newDeck = async page => {
      await page.evaluate(() => { const S = window.__sbProStudy; S.ui.tab = "flashcards"; S.render(); }); await page.waitForTimeout(300);
      await page.click('.rv-tabs [data-id="present"]'); await page.waitForTimeout(300);
      await page.evaluate(() => window.SBPRESENT.add("")); await page.waitForSelector("#prFile", {state: "attached"});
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
      await page.click('#prStage [data-act="pr-end"]');
      // a talk with no due date: its first counted run asks for the date before it can be the free one
      await page.waitForSelector(".pr-rrow, #prDueDlg[open]", {timeout: 15000});
      if (await page.locator("#prDueDlg[open]").count()) { await page.fill("#prDueIn", await page.evaluate(() => { const d = new Date(Date.now() + 9 * 864e5); return d.toISOString().slice(0, 10); })); await page.click("#prDueYes"); }
      await page.waitForSelector(".pr-rrow", {timeout: 15000}); await page.waitForTimeout(400);
      // the Studyboard Credits note for the run (98-0study-credits.js) sits on top: out of the way
      await page.waitForTimeout(1200); await page.evaluate(() => document.querySelectorAll(".scr-rw").forEach(x => { try { x.hidePopover(); } catch (e) {} x.remove(); }));
    };
    {
      const page = await open();
      await newDeck(page);
      const recLbl = () => page.textContent("#prReady .pr-tog:has(#prRecOn) b");
      // before this term's free presentation is claimed, every Rehearse tool is open on a talk, and nothing is counted yet
      ok(await page.evaluate(() => document.querySelector("#prRecOn").checked) && !/\bPro\b|free/i.test(await recLbl()), "free plan, nothing claimed yet: Record Me is on, with no badge");
      // the free presentation is told once on the Ready card, not on the Phone Remote
      ok(!/free/.test(await page.textContent('#prReady [data-act="pr-remote"]')) && (await page.textContent("#prReady")).match(/free presentation this term/g).length === 1, "the free presentation is said once on the Ready card: " + await page.textContent("#prReady .pr-free-note"));
      ok(await page.locator("dialog[open]").count() === 0 && await runs(page, "present") === 0, "nothing opens by itself, and nothing is counted before a run");
      await runThrough(page);
      const pid = await page.evaluate(() => window.SBPRESENT.list()[0].id);
      ok(await runs(page, "present") === 1, "the first counted run claims this term's free presentation (kind present, counted once)");
      const cl = await page.evaluate(() => window.SBPRESENT.free.claims());
      ok(cl.length === 1 && cl[0].presentationId === pid && cl[0].taskId === "" && /^t:/.test(cl[0].term) && cl[0].claimedAt > 0 && /^\d{4}-\d{2}-\d{2}$/.test(cl[0].dueAtClaim) && Array.isArray(cl[0].swaps), "the claim: {term, taskId, presentationId, claimedAt, dueAtClaim}: " + JSON.stringify(cl));
      const r1 = await page.evaluate(() => window.SBPRESENT.list()[0].runs[0]);
      ok(r1 && r1.free === true && (r1.tr || []).length > 0, "the run is marked free, with its transcript");
      ok(await page.locator(".pr-rv-peek").count() === 0 && /wpm|—/.test(await page.textContent(".pr-stats")) && /Filler words/.test(await page.textContent(".pr-stats")), "its pace and filler words show");
      ok(!/\bPro\b/.test(await page.textContent(".pr-coach-btn")), "and Coach Feedback is open for it");
      await page.click(".pr-coach-btn"); await page.waitForTimeout(300);
      ok(await proOpen(page) === 0, "tapping Coach Feedback on the free talk doesn't open the Pro sheet");
      await closeDlg(page);
      // unlimited runs on the free talk
      await page.click('#prStage [data-act="pr-again"]'); await page.waitForSelector("#prStage .pr-play", {timeout: 15000}); await page.waitForTimeout(400);
      ok(await page.evaluate(() => document.querySelector("#prRecOn").checked) && !/\bPro\b/.test(await recLbl()), "the next run of the free talk: Record Me still on, no badge");
      ok(/Your free presentation this term: every Rehearse tool/.test(await page.textContent("#prReady .pr-free-note")), "the Ready card says it's the free presentation");
      await page.click('#prReady [data-act="pr-remote"]'); await page.waitForTimeout(300);
      ok(await proOpen(page) === 0, "the Phone Remote never needs Pro");
      await page.evaluate(() => { const x = document.querySelector('#prRemote [data-act="pr-remote-off"]'); if (x) x.click(); });
      await runThrough(page);
      ok(await runs(page, "present") === 1, "a second run of the free talk counts nothing more");
      ok(/Since your last run/.test(await page.textContent(".pr-since")) && /Slides on time/.test(await page.textContent(".pr-since")), "Since your last run shows on the free talk: " + await page.textContent(".pr-since"));
      await page.evaluate(() => document.querySelector("#prStage [data-act=pr-close]").click()); await page.waitForTimeout(300);
      // a second talk: the basics stay free, the rest is Pro
      await newDeck(page);
      ok(!(await page.evaluate(() => document.querySelector("#prRecOn").checked)) && /\bPro\b/.test(await recLbl()), "a second talk: Record Me is off, tagged PRO");
      ok(await page.locator("#prReady .pr-free-note").count() === 0 && await page.locator('#prReady [data-act="pr-plan"]').count() === 1, "no free line, and the slide plan is there");
      await page.click("#prRecOn"); await page.waitForTimeout(300);
      const rr = await reason(page);
      ok(await proOpen(page) === 1 && !(await page.evaluate(() => document.querySelector("#prRecOn").checked)) && /^You've used this term's free presentation\./.test(rr.trim()), "tapping it opens the Pro sheet with the reason: " + rr.trim());
      await closeDlg(page);
      await page.click('#prReady [data-act="pr-remote"]'); await page.waitForTimeout(300);
      ok(await proOpen(page) === 0, "the Phone Remote on the second talk: still no Pro sheet");
      await page.evaluate(() => { const x = document.querySelector('#prRemote [data-act="pr-remote-off"]'); if (x) x.click(); });
      await runThrough(page);
      ok(await runs(page, "present") === 1, "a run of the second talk counts nothing");
      const r2 = await page.evaluate(() => window.SBPRESENT.list()[0].runs[0]);
      ok(r2 && !r2.free && !r2.trial && !(r2.tr || []).length, "and isn't recorded or free");
      const pk = await page.evaluate(() => { const p = document.querySelector(".pr-rv-peek"); return p ? {inert: p.querySelector(".pro-peek-in").hasAttribute("inert"), btns: [...p.querySelectorAll(".pro-peek-cta button")].map(b => b.textContent.trim()), labels: [...p.querySelectorAll(".pr-stat > span:first-child, .pr-stat > b")].map(x => x.textContent.trim()), digits: /\d/.test([...p.querySelectorAll(".pr-stat b")].map(b => b.textContent).join(""))} : null; });
      ok(pk && pk.inert && pk.btns.length === 1 && pk.btns[0] === "Unlock with Pro" && ["Pace", "Filler words", "Words", "Coach Feedback"].every(l => pk.labels.includes(l)) && !pk.digits, "its results: the shared locked look over its real tile labels, no figures, one button: " + JSON.stringify(pk));
      ok(await page.locator(".pr-rrow").count() === 6 && await page.locator(".pr-stats:not(.pr-peek-stats)").count() === 0, "the time on each slide stays free; pace, fillers and coaching are behind it");
      await page.click('#prStage [data-act="pr-again"]'); await page.waitForSelector("#prStage .pr-play", {timeout: 15000}); await page.waitForTimeout(400);
      await runThrough(page);
      ok(await page.locator(".pr-rv-peek .pr-peek-since").count() === 1 && await page.locator(".pr-since:not(.pr-peek-since)").count() === 0, "Since your last run is behind the locked look too");
      // talks set up before: a run made under the old free run-through keeps its results
      await page.evaluate(() => { const L = window.SBPRESENT.list()[0]; L.runs = L.runs.concat([{id: "old", at: Date.now() - 864e5, total: 60000, times: [10000, 10000, 10000, 10000, 10000, 10000], budgets: [10000, 10000, 10000, 10000, 10000, 10000], target: 60, seg: [[0, 0, 10000]], tr: [{t: 0, e: 2000, s: "um hello there"}], audio: false, sec: null, trial: true}]); });
      await act(page, "pr-hrun", "old"); await page.waitForTimeout(600);
      ok(await page.locator(".pr-rv-peek").count() === 0 && /Filler words/.test(await page.textContent(".pr-stats")), "an older run that used the free run-through keeps its pace and filler words");
      // the free talk after its window: the history stays viewable, new runs follow the non-free rules
      await page.evaluate(() => document.querySelector("#prStage [data-act=pr-close]").click()); await page.waitForTimeout(300);
      await page.evaluate(() => { const S = window.__sbProStudy, st = S.state(); st.settings = Object.assign({}, st.settings, {presClaims: st.settings.presClaims.map(c => Object.assign({}, c, {dueAtClaim: "2026-11-01"}))}); });
      ok(await page.evaluate(id => !window.SBPRESENT.free.isFree(id), pid), "the free talk's window closed (due Nov 1, plus a day)");
      await act(page, "pr-hist", pid); await page.waitForTimeout(500);
      await act(page, "pr-hrun", r1.id); await page.waitForTimeout(600);
      ok(await page.locator(".pr-rv-peek").count() === 0 && /Filler words/.test(await page.textContent(".pr-stats")), "after the window, the free talk's runs still show their pace and filler words");
      ok(/\bPro\b/.test(await page.textContent(".pr-coach-btn")), "but new coaching on it is Pro");
      await page.click('#prStage [data-act="pr-again"]'); await page.waitForSelector("#prStage .pr-play", {timeout: 15000}); await page.waitForTimeout(400);
      ok(/\bPro\b/.test(await recLbl()), "and a new run of it: Record Me tagged PRO");
      await page.evaluate(() => document.querySelector("#prStage [data-act=pr-close], #prStage .pr-ready-x").click()); await page.waitForTimeout(300);
      // deleting the free talk after a counted run doesn't give it back
      await page.evaluate(id => { window.__sbProStudy.ui.tab = "flashcards"; window.__sbProStudy.render(); }, pid); await page.waitForTimeout(200);
      await act(page, "pr-del", pid); await page.waitForTimeout(300);
      await page.evaluate(() => { const b = document.querySelector("dialog[open] [data-submit]"); if (b) b.click(); }); await page.waitForTimeout(400);
      ok(await page.evaluate(id => !window.SBPRESENT.list().some(p => p.id === id), pid) && await runs(page, "present") === 1 && await page.evaluate(() => window.SBPRESENT.free.claims().length) === 1, "deleting the free talk after a run counted: the free presentation stays used");
      ok(!page.errs.length, "no page errors (present, free): " + page.errs.join(" | "));
      await page.ctx.close();
    }
    {
      // deleting a talk that claimed nothing gives nothing back (there's nothing to give); a claim with no counted run is refunded
      const page = await open({settings: {freeRuns: {present: {p: "", n: 0, ids: []}}}});
      await newDeck(page);
      await page.evaluate(() => document.querySelector("#prStage [data-act=pr-close], #prStage .pr-ready-x").click()); await page.waitForTimeout(200);
      const pid = await page.evaluate(() => window.SBPRESENT.list()[0].id);
      ok(await runs(page, "present") === 0 && await page.evaluate(id => window.SBPRESENT.free.open(id), pid), "set up but never run: nothing counted, it can still be the free one (its due date is asked for when it claims)");
      await page.ctx.close();
    }
    {
      const page = await open({pro: true});
      await newDeck(page);
      ok(await page.evaluate(() => document.querySelector("#prRecOn").checked) && !/free|\bPro\b/i.test(await page.textContent("#prReady .pr-tog:has(#prRecOn) b")), "Pro / the free weeks: Record Me is on, with no free count or badge");
      await runThrough(page);
      ok(await runs(page, "present") === 0 && !(await page.evaluate(() => { const r = window.SBPRESENT.list()[0].runs[0]; return r.trial || r.free; })) && await page.evaluate(() => window.SBPRESENT.free.claims().length) === 0, "Pro / the free weeks: nothing counted, no claim, no free mark");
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
      ok(noTrial && !/\bPro\b/.test(await page.textContent("#csPane .cs-choose")), "Pro / the free weeks: no badge in the chooser, no free month, no trial note");
      ok(await page.evaluate(() => window.__srv.rpc.length) === 0, "and the free month isn't asked about");
      await page.ctx.close();
    }
    console.log(`free-trials.e2e: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
