// Browser test for Starter AI (01-ai-starter.js): node tests/starter-ai.e2e.js
// A new free account's first 2 months include some Studyboard AI for the Pro tools' AI steps. The app against the real Worker logic
// (cloudflare/ai-pro/src/pro.js, STARTER_AI on), with Anthropic faked:
//   - only a Pro tool's AI step goes there (Mock Exam sends X-Studyboard-Tool: exam, its exam as X-Studyboard-Item, and its date)
//   - the Starter AI card in AI Features: whole percentages only (never money), the 2 months' dates, each share, the setup bonus
//     line until it's earned, and how much more Pro gives (about 40x as much AI)
//   - a tool's line only when it matters; the first use's note once; the weekly popup at most once a week, and not within a day of
//     another offer; all used and 7 days left as offers; the setup bonus said once; Pro's sheet says how much more
//   - paid Pro and guests see none of it; what was made stays after it ends
// Screenshots (desktop 1280x900 and phone 390x844, at 2x) go to SHOTS (default: the system temp folder).
const path = require("path"), fs = require("fs"), os = require("os"), assert = require("assert"), {pathToFileURL} = require("url");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
const ROOT = path.join(__dirname, ".."), APP = "https://app.test", PRO = "https://pro.test";
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), "starter-ai-shots");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const TYPES = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml"};
const UID = "0b6f2a1c-1d2e-4f50-8a9b-0c1d2e3f4a5b", DAY = 864e5;
// the shared physics fixture, with its midterm 10 days from today (this test runs on the real clock)
const isoD = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const EXAM = isoD(new Date(Date.now() + 10 * 864e5));
const SEED = () => { const s = F.SEED(); s.tasks.forEach(t => { if (t.id === "ex1") { t.due = t.start = EXAM; t.prep.examDue = EXAM; } }); return s; };
const txt = (page, q) => page.evaluate(q => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; }, q);
const T = ["Kinematics", "Kinematics", "Kinematics", "Forces", "Forces", "Forces", "Forces", "Waves", "Waves", "Waves"];
const STEMS = ["A cyclist speeds up steadily from rest along a straight road. Which graph shape shows her displacement?", "A ball is thrown straight upward. What is true at the highest point of its flight?", "Two runners finish a lap at different times. Which quantity is zero for both of them?",
  "A crate slides down a rough ramp at constant speed. What can be said about the resultant force?", "A rocket engine pushes exhaust gas backward. Why does the rocket move forward?", "An elevator accelerates upward while a passenger stands on a scale. How does the reading compare with her weight?", "A parachutist reaches terminal velocity. Which pair of forces is balanced then?",
  "A guitar string is tightened while its length stays fixed. What happens to the pitch of the note?", "Ripples pass from deep water into shallow water in a tank. Which property stays the same?", "A sound wave travels from air into water. Which of its properties changes the most?"];
const PAPER = {format: "", questions: T.map((topic, i) => ({type: "single", stem: STEMS[i], options: [`Right idea ${i + 1}`, `Common slip ${i + 1}`, `Sign error ${i + 1}`, `Unit error ${i + 1}`], correct: [0], answer: "", rationale: `Idea ${i + 1} follows from the definition.`, optionNotes: ["", "", "", ""], topic, source: "", hint: ""}))};
const STUB = () => {
  const empty = () => { const b = new Proxy(function () {}, {get(_, m) { if (m === "then") return (ok) => Promise.resolve({data: [], error: null, count: 0}).then(ok); return () => b; }, apply() { return b; }}); return b; };
  const user = {id: "0b6f2a1c-1d2e-4f50-8a9b-0c1d2e3f4a5b", email: "student@example.com", email_confirmed_at: "2026-10-01T00:00:00Z", created_at: new Date(Date.now() - 3 * 864e5).toISOString()};
  if (window.__ANON) Object.assign(user, {email: "", email_confirmed_at: null, is_anonymous: true});
  window.supabase = {createClient: () => ({
    auth: {getSession: async () => ({data: {session: window.__GUEST ? null : {user, access_token: "t"}}}), onAuthStateChange: () => ({data: {subscription: {unsubscribe() {}}}}),
      signOut: async () => ({}), getUser: async () => ({data: {user: window.__GUEST ? null : user}}), refreshSession: async () => ({data: {session: {user, access_token: "t"}}})},
    // the free plan's server count (studyboard_take_run): the app's own takes are listed in window.__TAKES
    from: () => empty(), rpc: async (fn, a) => { if (fn === "studyboard_take_run") { (window.__TAKES = window.__TAKES || []).push(a && a.p_kind); return {data: Object.assign({ok: true, left: 0, take: (window.__TAKES || []).length}, a && a.p_due ? {due: a.p_due} : {}), error: null}; } return {data: fn === "my_age" ? 20 : null, error: null}; },
    channel: () => { const ch = {on() { return ch; }, subscribe() { return ch; }}; return ch; }, removeChannel() {},
    storage: {from: () => ({upload: async () => ({error: {message: "no storage"}}), remove: async () => ({}), download: async () => ({error: {message: "no storage"}})})},
    functions: {invoke: async () => ({data: null, error: {message: "none"}})}
  })};
};

(async () => {
  fs.mkdirSync(SHOTS, {recursive: true});
  const P = await import(pathToFileURL(path.join(ROOT, "cloudflare", "ai-pro", "src", "pro.js")).href);
  const mem = () => { const m = new Map(); return {get: async k => m.get(k), put: async (k, v) => { if (typeof k === "object") Object.entries(k).forEach(([x, y]) => m.set(x, y)); else m.set(k, v); },
    deleteAll: async () => m.clear(), getAlarm: async () => null, setAlarm: async () => {}}; };
  const env = {CF_ACCOUNT_ID: "acct", AI_GATEWAY_ID: "gw", CF_AIG_TOKEN: "cf", SUPABASE_URL: "https://sb.test", SUPABASE_KEY: "k", STARTER_AI: "1"};
  const sc = P.starterConfig(env), created = Date.now() - 3 * DAY;
  const W = {tier: "none", setup: false, skew: 0, meters: new Map(), ledgers: new Map(), sent: [], reply: () => PAPER};
  const ledger = () => { const k = "u:" + UID; if (!W.ledgers.has(k)) W.ledgers.set(k, new P.Starter(mem(), () => Date.now() + W.skew)); return W.ledgers.get(k); };
  const deps = {
    user: async tok => tok === "t" ? {id: UID, confirmed: true, anonymous: !!W.anon, created, email: !W.anon} : null,
    plan: async () => W.tier,
    meter: id => { if (!W.meters.has(id)) W.meters.set(id, new P.Meter(mem())); return W.meters.get(id); },
    starter: k => { if (!W.ledgers.has(k)) W.ledgers.set(k, new P.Starter(mem(), () => Date.now() + W.skew)); return W.ledgers.get(k); },
    claim: async (t, uid) => "u:" + uid,
    setup: async () => W.setup,
    trialEnd: async () => W.trialEnd || "",
    claude: {create: async req => { W.sent.push(req); return {content: [{type: "text", text: JSON.stringify(W.reply(req))}], stop_reason: "end_turn", usage: {input_tokens: 3000, output_tokens: 1500}}; }, count: async () => 4000}
  };
  const html = require("../scripts/csp").apply(require("../scripts/app-files").source().replace('const AI_PRO = "https://ai.studyboardapp.com";', `const AI_PRO = "${PRO}";`));
  ok(html.includes(`const AI_PRO = "${PRO}";`), "test copy of the app points at the test AI server");
  const browser = await chromium.launch({executablePath});
  const device = async ({w = 1280, h = 900, guest = false, anon = false, seed} = {}) => {
    const ctx = await browser.newContext({viewport: {width: w, height: h}, deviceScaleFactor: 2, serviceWorkers: "block"});
    await ctx.addInitScript({content: `
      window.__SB_ADULT = true; window.__SB_TEST = true; ${guest ? "window.__GUEST = true;" : ""}${anon ? "window.__ANON = true;" : ""}
      try { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1");
        localStorage.setItem("coursework:v2", ${JSON.stringify(JSON.stringify(seed || SEED()))}); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:tour", "done"); localStorage.setItem("studyboard:uname:${UID}", "student");
        localStorage.setItem("studyboard:paywall-test", "1");
        localStorage.setItem("studyboard:aiConsent", JSON.stringify({studyboard: {v: 99, at: 1}})); } } catch (e) {}
      (${STUB.toString()})();`});
    await ctx.route(`${APP}/**`, route => {
      const p = decodeURIComponent(new URL(route.request().url()).pathname);
      if (p === "/" || p === "/index.html") return route.fulfill({status: 200, contentType: "text/html", body: html});
      const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({status: 404, body: ""});
      route.fulfill({status: 200, contentType: TYPES[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f)});
    });
    ctx.calls = [];
    await ctx.route(`${PRO}/**`, async route => {
      const r = route.request(), u = new URL(r.url()), body = r.postDataBuffer();
      let j = null; try { j = body ? JSON.parse(body.toString()) : null; } catch (e) {}
      ctx.calls.push({path: u.pathname, h: r.headers(), body: j});
      const res = await P.handle(new Request(r.url(), {method: r.method(), headers: r.headers(), body: ["GET", "OPTIONS", "DELETE"].includes(r.method()) ? undefined : body}), env, deps);
      route.fulfill({status: res.status, headers: Object.fromEntries(res.headers), body: res.status === 204 ? "" : Buffer.from(await res.arrayBuffer())});
    });
    await ctx.route(/generativelanguage\.googleapis\.com|api\.anthropic\.com/, route => { ctx.outside = (ctx.outside || 0) + 1; route.fulfill({status: 500, body: "{}"}); });
    const page = await ctx.newPage(); page.errs = [];
    page.on("pageerror", e => { page.errs.push(e.message); console.error("page error:", e.message, String(e.stack).split("\n").slice(0, 4).join(" / ")); });
    await page.goto(APP + "/"); await page.waitForSelector("#view", {state: "attached"});
    return {ctx, page};
  };
  const shot = async (page, name, sel) => { await page.waitForTimeout(700); const f = path.join(SHOTS, name + ".png"); if (sel) await (await page.$(sel)).screenshot({path: f}); else await page.screenshot({path: f}); console.log("  shot:", f); };
  const closeAll = page => page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const q = document.getElementById("qod"); if (q) q.remove(); document.querySelectorAll(".toast").forEach(t => t.remove()); });
  const openAi = async page => { await closeAll(page); await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "ai-setup"; document.body.appendChild(b); b.click(); b.remove(); }); await page.waitForSelector("#dlg[open] #stCard"); await page.waitForTimeout(400); };
  const refresh = page => page.evaluate(() => __SB_STARTER.refresh());
  const setSt = (page, st) => page.evaluate(st => { const t = __SB_STARTER.pro(); t.st = Object.assign({}, t.st, st); localStorage.setItem("studyboard:aiPro", JSON.stringify(t)); }, st);
  const money = s => /\$|¢|\bcents?\b/i.test(s);
  const iso = t => new Date(t).toISOString();
  const lim = (o = {}) => P.starterLimits(sc, created, Object.assign({bonus: W.setup, item: "ex1"}, o));
  const spend = async (micro, bucket) => { const L = ledger(), g = await L.reserve(micro, bucket, lim()); assert(g.ok, "spent " + JSON.stringify(g)); await L.settle(g.id, micro); };

  try {
    // 1. A new free account: Starter AI, only for the Pro tools' AI steps
    const A = await device();
    await A.page.waitForFunction(() => { try { return __SB_STARTER.on(); } catch (e) { return false; } }, null, {timeout: 15000});
    ok(A.ctx.calls.some(c => c.path === "/v1/status"), "the app asked the AI server, which said Starter AI");
    ok(await A.page.evaluate(() => !__SB_STARTER.avail() && __SB_STARTER.cfg().provider !== "studyboard" && __SB_STARTER.cfg("exam").provider === "studyboard" && __SB_STARTER.cfg("paper").provider === "studyboard"), "Starter AI is only for a Pro tool's AI step (chat and everyday AI don't use it)");
    ok(await A.page.evaluate(() => __SB_STARTER.cfg("icon").provider === "studyboard"), "Starter AI makes course icons with AI too");
    { const r = await A.page.evaluate(async () => { window.__sbAnyColor.course(null); await new Promise(r => setTimeout(r, 300)); const b = document.querySelector('[data-act="ci-ai"]'); const badge = !!(b && b.querySelector(".pro-badge")); b.click(); await new Promise(r => setTimeout(r, 300)); const box = document.querySelector("#ciAi"); const res = {btn: !!b, badge, open: !!box && !box.hidden}; document.querySelectorAll("dialog[open]").forEach(d => { try { d.close(); } catch (e) {} }); return res; });
      ok(r.btn && !r.badge && r.open, "the course editor's Create icon button: no PRO badge, and it opens instead of the Pro paywall: " + JSON.stringify(r)); }
    await openAi(A.page);
    let card = await txt(A.page, "#stCard");
    ok(/Starter AI/.test(card) && /Starts when your term does, or when you first use a Pro tool/.test(card) && /0%/.test(card), "the card before any use: 0%, and when the 2 months start: " + card);
    ok(/Add your courses or sync your school for more/.test(card), "the setup bonus line, while it isn't earned");
    ok(/Starter AI is Studyboard AI Pro, free for your first 2 months\./.test(card) && /Pro gives you about 40x as much Studyboard AI Pro, and no limits on Pro tools\./.test(card) && await A.page.isVisible("#stCard [data-st-pro]"), "how much more Pro gives, with See Pro");
    ok(!money(card), "no dollars or cents in the card");
    await shot(A.page, "card-no-bonus-desktop", "#dlg[open] form");

    // 2. Mock Exam on the free plan: the exam's saved share, with the exam and its date
    await closeAll(A.page);
    await F.act(A.page, "mock-open", "ex1"); await A.page.waitForSelector(".mock-setup");
    let t = await txt(A.page, ".mock-setup");
    ok(/AI saved for this exam: 100% left/.test(t), "Mock Exam says how much of the exam's saved AI is left: " + t.slice(-160));
    ok(!money(t), "in percentages");
    await A.page.click('[data-mk-n="10"]').catch(() => {});
    await A.page.click("#mkGo"); await A.page.waitForSelector("#mkStart", {timeout: 20000}).catch(async e => { console.log("DBG", await txt(A.page, "#mkStatus"), JSON.stringify(A.ctx.calls.slice(-3).map(c => [c.path, c.body && c.body.task, c.h["x-studyboard-tool"]]))); throw e; });
    const job = A.ctx.calls.find(c => c.path === "/v1/ai" && c.body && c.body.task === "quiz");
    ok(job && job.h["x-studyboard-tool"] === "exam" && job.h["x-studyboard-item"] === "ex1" && job.h["x-studyboard-item-due"] === EXAM, "the Mock Exam went to Starter AI as the exam tool, with its exam and date: " + JSON.stringify(job && {t: job.h["x-studyboard-tool"], i: job.h["x-studyboard-item"], d: job.h["x-studyboard-item-due"]}));
    ok(!A.ctx.outside, "nothing went to Google or Anthropic from the app");
    await A.page.waitForFunction(() => /You have AI for Pro tools for your first 2 months\. See how much is left in AI Features\./.test(document.body.innerText), null, {timeout: 5000});
    ok(true, "the first use's note: once, pointing at AI Features");
    const st1 = await A.page.evaluate(() => __SB_STARTER.get());
    ok(st1.started && st1.examUsed > 0 && st1.totalUsed > 0 && st1.sharedUsed === 0, "the server's percentages came back: the exam's share used, the shared part untouched: " + JSON.stringify(st1));

    await closeAll(A.page); await A.page.waitForFunction(() => !/You have AI for Pro tools/.test(document.body.innerText), null, {timeout: 20000});
    await A.page.evaluate(() => __SB_STARTER.call({task: "summary", tool: "capture", system: "x", parts: [{text: "Notes about waves and how they move."}], schema: {type: "OBJECT", properties: {ok: {type: "INTEGER"}}}}));
    await A.page.waitForTimeout(1200);
    ok(!/You have AI for Pro tools/.test(await A.page.evaluate(() => document.body.innerText)), "the first use's note isn't said again on the next job");
    // the card now: the 2 months' end, each share
    await A.page.click("#mkStart").catch(() => {});
    await spend(15000, "shared"); await spend(6000, "exam"); await refresh(A.page);
    await openAi(A.page);
    card = await txt(A.page, "#stCard");
    const st2 = await A.page.evaluate(() => __SB_STARTER.get());
    ok(new RegExp(`Ends ${new Date(st2.windowEnds).toLocaleDateString("en-US", {month: "short", day: "numeric"})}`).test(card), "once started, when the 2 months end: " + card.slice(0, 80));
    ok(new RegExp(`${st2.totalUsed}%usedintotal`).test(card.replace(/\s/g, "")) && new RegExp(`Any Pro tool: ${st2.sharedUsed}% used`).test(card) && new RegExp(`${st2.weekLeft}% of this week's left`).test(card) && new RegExp(`Saved for one exam: ${st2.examUsed}% used`).test(card) && /Saved for one paper: 0% used/.test(card) && /Mock Exam and Prep Plan/.test(card), "the card: the whole budget, the shared part with this week's, each saved share, as the server's percentages");
    ok(!money(card), "still no money");
    await shot(A.page, "card-with-pro-line-desktop", "#dlg[open] form");

    // 3. A tool's line only at 25% or less (or the free exam's saved share)
    await setSt(A.page, {weekLeft: 60, sharedLeft: 70});
    ok(await A.page.evaluate(() => __SB_STARTER.line("solve") === "" && __SB_STARTER.line("capture") === ""), "no line in other tools while this week has more than 25% left");
    await setSt(A.page, {weekLeft: 15});
    ok(await A.page.evaluate(() => __SB_STARTER.line("solve")) === "This week's AI for Pro tools: 15% left", "at 25% or less: This week's AI for Pro tools: 15% left");
    await refresh(A.page);

    // 6. The setup bonus: checked by the server; said once when it comes in; the card's bonus line goes
    await setSt(A.page, {bonus: false});
    const before = await A.page.evaluate(() => __SB_STARTER.get().totalUsed);
    W.setup = true; await refresh(A.page);
    await A.page.waitForFunction(() => /Your setup bonus added more AI\./.test(document.body.innerText), null, {timeout: 5000}).catch(async e => { console.log("DBG", JSON.stringify(await A.page.evaluate(() => [__SB_STARTER.get(), localStorage.getItem("studyboard:starter"), document.getElementById("toast") && document.getElementById("toast").innerText]))); throw e; });
    const after = await A.page.evaluate(() => __SB_STARTER.get());
    ok(after.bonus === true && after.totalUsed < before, `the bonus raises the student's total, so the same use is a smaller share (${before}% to ${after.totalUsed}%)`);
    await shot(A.page, "setup-bonus-line-desktop");
    await openAi(A.page); card = await txt(A.page, "#stCard");
    ok(!/Add your courses or sync your school/.test(card), "the card's bonus line is gone once it's earned");
    await A.page.setViewportSize({width: 390, height: 844}); await A.page.waitForTimeout(300);
    await shot(A.page, "card-phone", "#dlg[open] form");
    await A.page.setViewportSize({width: 1280, height: 900});
    await closeAll(A.page); await refresh(A.page);

    // 4. The weekly limit: a popup at most once a week, and not within a day of another offer
    await closeAll(A.page);
    // this week's share used (the shared part still has room)
    { const L0 = ledger(); for (let k = 0; k < 200; k++) { const g = await L0.reserve(1000, "shared", lim()); if (!g.ok && g.reason === "rate") { W.skew += 61000; continue; } if (!g.ok) { ok(g.reason === "week", "this week's share is used, the shared part isn't: " + g.reason); break; } await L0.settle(g.id, 1000); } W.skew += 61000; }
    await A.page.evaluate(() => { localStorage.removeItem("studyboard:proShownAt"); localStorage.removeItem("studyboard:offerPopAt"); localStorage.removeItem("studyboard:pace"); });
    const r1 = await A.page.evaluate(async () => { try { await __SB_STARTER.call({task: "summary", tool: "capture", system: "x", parts: [{text: "Notes about waves and their speed in water."}], schema: {type: "OBJECT", properties: {ok: {type: "INTEGER"}}}}); return "ran"; } catch (e) { return e.message; } });
    ok(/That's this week's AI for Pro tools\. More on \w+, or get Pro for much more\./.test(r1), "the tool's error line: this week's AI, when more comes, or Pro: " + r1);
    await A.page.waitForSelector("#qod .st-pop.st-week, #qod.st-week", {timeout: 5000}).catch(async e => { console.log("DBG", JSON.stringify(await A.page.evaluate(() => [__SB_STARTER.pace.ok(), localStorage.getItem("studyboard:starter"), localStorage.getItem("studyboard:reviewQuietUntil"), !!document.getElementById("qod"), __SB_STARTER.cfg("capture").provider, __SB_STARTER.get()]))); throw e; });
    let pop = await txt(A.page, "#qod");
    ok(/That's This Week's AI for Pro Tools/.test(pop) && /It comes back \w+day\. Your saved AI for your exam and paper is still there\./.test(pop) && /With Pro you get about 40x as much AI every week, and no limits on Pro tools\./.test(pop), "the weekly popup: when it comes back, the saved shares, and Pro's 40 times: " + pop);
    ok(/See Pro/.test(pop) && /Not Now/.test(pop) && /See Your AI/.test(pop) && await A.page.locator("#qod .btn.primary").count() === 1, "one primary button (See Pro), Not Now, and See Your AI");
    ok(!money(pop), "no money in the weekly popup");
    await shot(A.page, "weekly-popup-desktop", "#qod .qod");
    await closeAll(A.page);
    await A.page.evaluate(async () => { try { await __SB_STARTER.call({task: "summary", tool: "capture", system: "x", parts: [{text: "More notes."}], schema: {type: "OBJECT", properties: {ok: {type: "INTEGER"}}}}); } catch (e) {} });
    await A.page.waitForTimeout(500);
    ok(!(await A.page.$("#qod")), "the same week again: no popup, only the tool's line");
    await A.page.evaluate(() => { const S = window.__SB_STARTER; const t = __SB_STARTER.pro(); t.st.weekResets = new Date(Date.now() + 9 * 864e5).toISOString(); localStorage.setItem("studyboard:aiPro", JSON.stringify(t)); localStorage.setItem("studyboard:offerPopAt", "0"); localStorage.removeItem("studyboard:pace"); localStorage.setItem("studyboard:proShownAt", String(Date.now() - 3600e3)); S.out("week"); });
    ok(!(await A.page.$("#qod")), "a new week, but the Pro sheet was shown an hour ago: no popup (offers pace themselves)");
    await A.page.evaluate(() => { localStorage.setItem("studyboard:proShownAt", String(Date.now() - 2 * 864e5)); window.__SB_STARTER.out("week"); });
    ok(!!(await A.page.$("#qod .st-pop.st-week, #qod.st-week")), "a day later, in a new week: the popup again");
    await closeAll(A.page);

    // 5. All used, and 7 days before the 2 months end: offers with what they made, the next exam, Pro's 40 times and the yearly price a month
    await A.page.evaluate(() => { localStorage.setItem("studyboard:offerPopAt", "0"); localStorage.removeItem("studyboard:pace"); localStorage.setItem("studyboard:proShownAt", "0"); window.__SB_STARTER.out("used_up"); });
    await A.page.waitForSelector("#qod .st-pop.st-all, #qod.st-all");
    pop = await txt(A.page, "#qod");
    ok(/You've Used 100% of Your AI for Pro Tools/.test(pop) && /Everything you made stays yours\./.test(pop), "all used: 100%, and everything made stays theirs");
    ok(/With your AI for Pro tools you made 1 Mock Exam and summarised 1 class\./.test(pop), "what they did with it, counted on this device: " + pop);
    ok(/For Midterm on .+, Pro gives you a Mock Exam and a Prep Plan with no limits\./.test(pop) && /about 40x as much AI every week/.test(pop) && /Pro Yearly works out to \$3\.75 a month\./.test(pop), "the next exam, Pro's 40 times, and the yearly price as a month");
    ok(await A.page.evaluate(() => { const ps = [...document.querySelectorAll("#qod p, #qod li")].filter(p => /x as much AI/.test(p.textContent)); return ps.length > 0 && ps.every(p => !/\$|¢|\bcents?\b|\d+\.\d\d/.test(p.textContent)); }), "the 40 times line stands on its own: no price or cents in the same sentence");
    await shot(A.page, "all-used-offer-desktop", "#qod .qod");
    await closeAll(A.page);
    await setSt(A.page, {windowEnds: iso(Date.now() + 5 * DAY), ended: false, started: true});
    await A.page.evaluate(() => { localStorage.setItem("studyboard:offerPopAt", "0"); localStorage.removeItem("studyboard:pace"); window.__SB_STARTER.soon(); });
    await A.page.waitForSelector("#qod .st-pop.st-soon, #qod.st-soon");
    pop = await txt(A.page, "#qod");
    ok(/Your First 2 Months End \w+ \d+/.test(pop) && /about 40x as much AI/.test(pop) && /Everything you make stays yours\./.test(pop), "7 days before the end: when, how much is used, Pro's 40 times: " + pop);
    await shot(A.page, "seven-days-left-offer-desktop", "#qod .qod");
    await closeAll(A.page);
    await A.page.evaluate(() => { localStorage.setItem("studyboard:offerPopAt", "0"); localStorage.removeItem("studyboard:pace"); window.__SB_STARTER.soon(); });
    ok(!(await A.page.$("#qod")), "and only once");

    // 7. Pro's sheet says how much more
    await A.page.evaluate(() => StudyboardPlan.openSheet("Starter"));
    await A.page.waitForSelector("#dlg[open] .plan-sheet, #dlg[open]");
    ok(/About 40x as much AI as your first 2 months/.test(await A.page.evaluate(() => document.querySelector("#dlg[open]").textContent)), "the Pro sheet's AI row: about 40x as much AI as your first 2 months");
    await closeAll(A.page);

    // 8. Everything made stays: the 2 months over, the Mock Exam is still there to open
    await A.page.evaluate(() => { const t = __SB_STARTER.pro(); t.st.ended = true; localStorage.setItem("studyboard:aiPro", JSON.stringify(t)); });
    const ex = await F.exam(A.page);
    const st0 = await F.store(A.page), decks0 = Array.isArray(st0.decks) ? st0.decks : Object.values(st0.decks || {});
    ok(ex.mock || decks0.some(d => (d.aiQuizzes || []).some(q => (q.questions || q.qs || []).length)), "the Mock Exam paper made with Starter AI is kept: " + JSON.stringify(decks0.map(d => (d.aiQuizzes || []).length)));
    const errLine = await A.page.evaluate(() => __SB_STARTER.words().ended.err);
    ok(/Everything you made stays yours\./.test(errLine), "the ended words say everything made stays theirs");
    ok(A.page.errs.length === 0, "no page errors: " + A.page.errs.join(" | "));
    await A.ctx.close();

    // 9. Paid Pro: none of it
    W.tier = "paid";
    const B = await device();
    await B.page.waitForFunction(() => { try { return __SB_STARTER.avail(); } catch (e) { return false; } }, null, {timeout: 15000});
    ok(await B.page.evaluate(() => !__SB_STARTER.on() && __SB_STARTER.card() === "" && __SB_STARTER.line("exam") === "" && __SB_STARTER.line("solve") === ""), "paid Pro: no Starter card or lines");
    await B.ctx.close();
    // a guest: none of it
    W.tier = "none";
    const G = await device({guest: true});
    await G.page.waitForTimeout(1500);
    ok(await G.page.evaluate(() => !__SB_STARTER.on() && __SB_STARTER.card() === "" && __SB_STARTER.line("exam") === ""), "a guest: no Starter card or lines");
    await G.ctx.close();
    // signed out, or a Supabase anonymous session: no free AI from Studyboard at all. Mock Exam, Photo to Note and Capture This
    // Class make no request to the Studyboard AI server, and no Starter card, line, bonus note or offer shows
    for (const who of ["guest", "anon"]) {
      W.anon = who === "anon";
      const D = await device(who === "guest" ? {guest: true} : {anon: true});
      await D.page.waitForTimeout(2500);
      const tries = [["mock-open", "ex1"], ["note-photo", ""], ["lec-photos", "", {course: "c1"}]];
      for (const [a, id, x] of tries) {
        await closeAll(D.page); await F.act(D.page, a, id, x); await D.page.waitForTimeout(700);
        if (a === "mock-open" && await D.page.$("#mkGo")) { await D.page.click("#mkGo").catch(() => {}); await D.page.waitForTimeout(800); }
      }
      const ai = D.ctx.calls.filter(c => c.path !== "/v1/status" || who === "guest");
      const anyStarter = await D.page.evaluate(() => __SB_STARTER.on() || !!__SB_STARTER.card() || !!__SB_STARTER.line("exam") || ["exam", "photo", "capture"].some(t => __SB_STARTER.cfg(t).provider === "studyboard" || __SB_STARTER.room(t)) || !!document.querySelector("#stCard, .st-line, #qod.st-week, #qod.st-out"));
      ok(!ai.some(c => c.path === "/v1/ai") && (who === "guest" ? D.ctx.calls.length === 0 : true), `${who === "guest" ? "signed out" : "an anonymous session"}: Mock Exam, Photo to Note and Capture This Class made no request to the Studyboard AI server (${JSON.stringify(D.ctx.calls.map(c => c.path))})`);
      ok(!anyStarter, `${who === "guest" ? "signed out" : "an anonymous session"}: no Starter AI route, card, line or offer`);
      if (who === "anon") { const st = D.ctx.calls.filter(c => c.path === "/v1/status"); ok(st.length === 0, "an anonymous session doesn't even ask the AI server"); }
      await D.ctx.close();
    }
    W.anon = false;

    // 10. Phone: the Mock Exam's line and the weekly popup
    W.ledgers.clear(); W.setup = false;
    const C = await device({w: 390, h: 844});
    await C.page.waitForFunction(() => { try { return __SB_STARTER.on(); } catch (e) { return false; } }, null, {timeout: 15000});
    await spend(9000, "exam"); await spend(9000, "shared"); await refresh(C.page);
    await F.act(C.page, "mock-open", "ex1"); await C.page.waitForSelector(".mock-setup");
    ok(/AI saved for this exam: \d+% left/.test(await txt(C.page, ".mock-setup")), "on a phone too");
    await shot(C.page, "mock-exam-line-phone");
    await C.page.setViewportSize({width: 1280, height: 900}); await C.page.waitForTimeout(300);
    await shot(C.page, "mock-exam-line-desktop");
    await C.page.setViewportSize({width: 390, height: 844});
    await openAi(C.page); await shot(C.page, "card-40pct-phone", "#dlg[open] form");
    await C.page.setViewportSize({width: 1280, height: 900}); await openAi(C.page); await shot(C.page, "card-40pct-desktop", "#dlg[open] form");
    await C.page.setViewportSize({width: 390, height: 844}); await closeAll(C.page);
    await setSt(C.page, {weekLeft: 15}); await C.page.evaluate(() => __SB_STARTER.toast("This week's AI for Pro tools: 15% left", null, {label: "See Your AI", fn: () => {}}));
    await C.page.waitForTimeout(400); await shot(C.page, "low-line-phone");
    await C.page.evaluate(() => { localStorage.setItem("studyboard:offerPopAt", "0"); localStorage.removeItem("studyboard:pace"); localStorage.setItem("studyboard:proShownAt", "0"); window.__SB_STARTER.out("week"); });
    await C.page.waitForSelector("#qod .st-pop.st-week, #qod.st-week"); await shot(C.page, "weekly-popup-phone");
    await C.ctx.close();

    // 12. The free weeks (TRIAL_AI off): Starter AI also covers chat and everyday AI, with its own small share; never anything automatic
    { W.ledgers.clear(); W.tier = "none"; W.trialEnd = new Date(Date.now() + 9 * DAY).toISOString(); const replyWas = W.reply; W.reply = () => ({ok: 1});
      const G = await device(); await refresh(G.page); await G.page.waitForTimeout(300);
      const c0 = await G.page.evaluate(() => ({p: __SB_STARTER.cfg().provider, s: __SB_STARTER.cfg().starter, st: __SB_STARTER.get()}));
      ok(c0.p === "studyboard" && c0.s === "everyday" && c0.st.freeWeeks === true && c0.st.everydayLeft === 100, "on the free weeks, chat and everyday AI go to Starter AI: " + JSON.stringify({p: c0.p, s: c0.s}));
      const n0 = G.ctx.calls.length;
      const r = await G.page.evaluate(() => __SB_STARTER.call({task: "chat", system: "You help.", parts: [{text: "What is due?"}], schema: {type: "OBJECT", properties: {ok: {type: "INTEGER"}}, required: ["ok"]}}).then(x => x.data, e => "error: " + e.message));
      const sent = G.ctx.calls.slice(n0).find(c => c.path === "/v1/ai");
      ok(r && r.ok === 1 && sent && sent.h["x-studyboard-tool"] === "everyday", "a chat ran on Studyboard AI Pro, sent as everyday AI: " + JSON.stringify(r));
      await openAi(G.page); const card = await txt(G.page, "#stCard");
      ok(/Chat in your free weeks: \d+% used/.test(card), "the card shows the free weeks' chat share: " + card.slice(0, 200));
      // the chat share used: the device's AI (or nothing) takes over; the Pro tools keep theirs
      await setSt(G.page, {everydayLeft: 0});
      ok(await G.page.evaluate(() => __SB_STARTER.cfg().provider !== "studyboard" && __SB_STARTER.cfg("exam").provider === "studyboard"), "with the chat share used, chat leaves Starter AI while Mock Exam keeps it");
      // the free weeks over: chat is off Starter AI again
      W.trialEnd = ""; await refresh(G.page); await G.page.waitForTimeout(300);
      ok(await G.page.evaluate(() => !__SB_STARTER.get().freeWeeks && __SB_STARTER.cfg().provider !== "studyboard"), "after the free weeks, chat is back on this device's AI");
      await G.ctx.close(); W.reply = replyWas; }

    // 11. When things change under the student (the owner's list)
    W.ledgers.clear(); W.tier = "none";
    const E = await device();
    await E.page.waitForFunction(() => { try { return __SB_STARTER.on(); } catch (e) { return false; } }, null, {timeout: 15000});
    // offline: no request to the AI server, the device's AI or a key instead (or the setup sheet), and the card says it's offline
    await E.ctx.setOffline(true); const n0 = E.ctx.calls.length;
    ok(await E.page.evaluate(() => ["exam", "paper", "photo", "capture"].every(t => __SB_STARTER.cfg(t).provider !== "studyboard")), "offline: no Pro tool sends to Starter AI");
    await openAi(E.page); const off = await txt(E.page, "#stCard");
    ok(/You're offline\. Starter AI works again once you're connected; these figures are as of /.test(off) && /\d+% used/.test(off), "offline: the card shows the last known percentages, as of when: " + off.slice(0, 160));
    await closeAll(E.page); await F.act(E.page, "mock-open", "ex1"); await E.page.waitForTimeout(800);
    ok(!E.ctx.calls.slice(n0).length, "offline: nothing was sent to the AI server: " + JSON.stringify(E.ctx.calls.slice(n0).map(c => c.path)));
    await E.ctx.setOffline(false); await closeAll(E.page);
    // screen readers: every bar says what it shows
    ok(await E.page.evaluate(() => { const d = document.createElement("div"); d.innerHTML = __SB_STARTER.card(); const bars = [...d.querySelectorAll(".sbai-bar")]; return bars.length >= 2 && bars.every(b => b.getAttribute("role") === "img" && /\d+% used/.test(b.getAttribute("aria-label") || "")); }), "the percent bars have labels for screen readers");
    // dark mode and reduced motion: the card is readable, and nothing in it animates
    await E.page.emulateMedia({colorScheme: "dark", reducedMotion: "reduce"}); await openAi(E.page);
    ok(await E.page.evaluate(() => { const c = document.querySelector("#stCard"); const cs = getComputedStyle(c); const bar = c.querySelector(".sbai-bar i"); const v = [cs.color, cs.backgroundColor, getComputedStyle(bar).transitionDuration, getComputedStyle(bar).animationName, document.documentElement.dataset.theme]; window.__v = v; return cs.color !== cs.backgroundColor && getComputedStyle(bar).transitionDuration.split(",").every(x => parseFloat(x) < 0.05) && getComputedStyle(bar).animationName === "none"; }), "dark mode and reduced motion: readable, no animation " + await E.page.evaluate(() => JSON.stringify(window.__v)));
    await shot(E.page, "card-dark-desktop", "#dlg[open] form"); await E.page.emulateMedia({colorScheme: "light", reducedMotion: "no-preference"}); await closeAll(E.page);
    // the time zone: the week's reset is the server's moment, shown as a weekday in the student's own zone
    ok(await E.page.evaluate(() => { const s = __SB_STARTER.get(); return !!s.weekResets && /Z$/.test(s.weekResets) && new RegExp(new Date(s.weekResets).toLocaleDateString(undefined, {weekday: "long"})).test(__SB_STARTER.card()); }), "the week's reset: the server's time, shown on the student's local weekday");
    // switching accounts on this device: another account sees none of this one's percentages, notes or offers
    ok(await E.page.evaluate(() => { const t = __SB_STARTER.pro(); const other = Object.assign({}, t, {uid: "99999999-1d2e-4f50-8a9b-0c1d2e3f4a5b"}); localStorage.setItem("studyboard:aiPro", JSON.stringify(other)); const on = __SB_STARTER.on(), card = __SB_STARTER.card(); localStorage.setItem("studyboard:aiPro", JSON.stringify(t)); return !on && card === "" && __SB_STARTER.on(); }), "another account on this device: none of this one's Starter AI shows");
    // becoming paid Pro mid-week: the Starter card and lines go, Pro's meter shows, and no Starter popup comes after
    W.tier = "paid"; await refresh(E.page); await E.page.waitForTimeout(300);
    ok(await E.page.evaluate(() => !__SB_STARTER.on() && __SB_STARTER.card() === "" && __SB_STARTER.line("exam") === "" && __SB_STARTER.avail()), "paid Pro mid-week: no Starter card or lines, Studyboard AI Pro instead");
    await E.page.evaluate(() => { localStorage.setItem("studyboard:offerPopAt", "0"); localStorage.removeItem("studyboard:pace"); localStorage.setItem("studyboard:proShownAt", "0"); __SB_STARTER.out("week"); __SB_STARTER.soon(); });
    await E.page.waitForTimeout(500); ok(!(await E.page.$("#qod.st-week, #qod.st-out, #qod .st-pop")), "and no Starter popup afterwards");
    await closeAll(E.page); await E.page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "ai-setup"; document.body.appendChild(b); b.click(); b.remove(); }); await E.page.waitForSelector("#dlg[open]"); await E.page.waitForTimeout(500);
    ok(!(await E.page.$("#stCard")) && !!(await E.page.$("#dlg[open] .sbai-use")), "the AI sheet shows Pro's meter, not the Starter card");
    // Pro lapsed after the 2 months: no Starter AI again
    W.tier = "none"; W.skew = 200 * DAY; deps.user = async tok => tok === "t" ? {id: UID, confirmed: true, anonymous: false, created: created - 200 * DAY, email: true} : null;
    await refresh(E.page); await E.page.waitForTimeout(300);
    ok(await E.page.evaluate(() => !__SB_STARTER.on() && __SB_STARTER.card() === ""), "Pro lapsed after the window: no Starter AI");
    await E.ctx.close();
  } finally { await browser.close(); }
  console.log(`\nstarter-ai: ${n} checks passed (screenshots in ${SHOTS})`);
})().catch(e => { console.error(e); process.exit(1); });
