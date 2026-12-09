// node tests/student-sim.e2e.js (Playwright + Chromium; see tests/pw.js)
// A usage simulation: 20 fictional students (tests/student-sim/personas.js) live through a whole term with Studyboard, one day at a
// time. On the days a student opens the app, the harness reloads it with the clock set to that day and that hour, records what the
// app shows (Do This Next, Today's Plan and its minutes, Time Today, Heads Up, pop-ups, Pro sheets) and acts the way that student
// would: adds newly announced work in the quick-add bar, logs time or runs Focus, marks work done, enters marks, makes and studies
// flashcards, plans exam prep, opens the Writing Studio and Rubric Check, reacts to paywalls. Work done off the app happens too.
// The harness knows the true schedule, weights, effort and grades, so it measures how well the app's plan matched reality.
// Env: SIM_DAYS (days to simulate, default the whole term, at least 28), SIM_STUDENTS (a count, or ids separated by commas),
//      SIM_PAR (students run at once, default 5), SIM_OUT (where the logs go; default <tmp>/student-sim)
const http = require("http"), fs = require("fs"), path = require("path"), os = require("os"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const {personas, WEEKS} = require("./student-sim/personas");
const T = require("./student-sim/truth");
const report = require("./student-sim/report");

const root = path.join(__dirname, "..");
const OUT = process.env.SIM_OUT || path.join(os.tmpdir(), "student-sim");
fs.mkdirSync(OUT, {recursive: true});
const FULL = WEEKS * 7;
const DAYS = Math.max(28, Math.min(FULL, Number(process.env.SIM_DAYS) || FULL));
const PAR = Math.max(1, Number(process.env.SIM_PAR) || 5);
// SIM_TRIAL: days of free Pro for every student (a new account's free weeks), then the free plan. SIM_NOAPP=1: the same term
// lived without the app (the student's own way every day), as a baseline to compare against
const TRIAL = Math.max(0, Number(process.env.SIM_TRIAL) || 0);
const NOAPP = process.env.SIM_NOAPP === "1";
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".woff": "font/woff", ".wasm": "application/wasm", ".mp3": "audio/mpeg"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
const COLORS = ["#3B6FE0", "#E0563B", "#2E9E6A", "#8A4FD6", "#D69A2E", "#2BA3B5"];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const r2 = x => Math.round(x * 100) / 100;

/* ---------- the browser side: small helpers run in the page ---------- */
const act = (page, a, id, extra) => page.evaluate(([a, i, x]) => { const b = document.createElement("button"); b.dataset.act = a; if (i) b.dataset.id = i; x && Object.entries(x).forEach(([k, v]) => { b.dataset[k] = v; }); b.style.display = "none"; document.body.appendChild(b); b.click(); b.remove(); }, [a, id || "", extra || null]);
const dialogs = page => page.evaluate(() => [...document.querySelectorAll("dialog[open]")].map(d => {
  const h = d.querySelector("h2, h1, .sheet-head, .al-title, .qod-eyebrow");
  return {id: d.id || "", cls: ((d.querySelector(".sheet, .alarm-card, .qod, form, div") || {}).className || "").toString().slice(0, 60), head: h ? h.innerText.replace(/\s+/g, " ").trim().slice(0, 80) : "",
    text: (d.innerText || "").replace(/\s+/g, " ").trim().slice(0, 240), pro: !!d.querySelector(".plan-sheet"), aiPro: !!d.querySelector(".ai-pro-first"), reason: ((d.querySelector(".plan-reason") || {}).innerText || "").replace(/\s+/g, " ").trim().slice(0, 240)};
}));
const toastText = page => page.evaluate(() => { const t = document.querySelector("#toast"); return t && t.classList.contains("show") ? t.innerText.replace(/\s+/g, " ").trim().slice(0, 200) : ""; });
const appState = page => page.evaluate(() => { const s = window.__sbProStudy.state(); return {tasks: Object.values(s.tasks).map(t => ({id: t.id, title: t.title, type: t.type, due: t.due, time: t.time, courseId: t.courseId, status: t.status, weight: t.weight, hours: t.hours, prepFor: t.prepFor || "", focusMin: t.focusMin || 0, mark: t.mark || null, created: t.created})), courses: Object.values(s.courses).map(c => ({id: c.id, code: c.code, archived: c.archived || null})), decks: Object.values(s.decks || {}).map(d => ({id: d.id, courseId: d.courseId, n: (d.cards || []).length}))}; });
// What Today's Plan shows right now (DOM) and the plan behind it (window.__sbPlan)
const snapshot = page => page.evaluate(() => {
  const txt = el => el ? el.innerText.replace(/\s+/g, " ").trim() : "";
  const nu = document.querySelector(".focus .next-up");
  const nuId = nu ? ((nu.querySelector('[data-act="toggle"]') || nu.querySelector(".nu-title[data-id]") || nu.querySelector("[data-act=pomo-task]") || nu.querySelector("[data-act=log-time]") || {}).dataset || {}).id || "" : "";
  const rows = [...document.querySelectorAll(".focus > .plan-list > li.plan-row, .focus .plan-list:not(#plan-more .plan-list) > li.plan-row")].filter(li => !li.closest("#plan-more")).map(li => ({
    id: ((li.querySelector('[data-act="log-time"]') || li.querySelector('[data-act="toggle"]') || {}).dataset || {}).id || "", title: txt(li.querySelector(".task-title")), alloc: txt(li.querySelector(".alloc")), lead: txt(li.querySelector(".pr-lead"))}));
  const notes = [...document.querySelectorAll(".plan-notes li")].map(li => ({k: (li.className.match(/pn-(\w+)/) || [])[1] || "", text: txt(li.querySelector(".pn-main")).slice(0, 260), ids: [...li.querySelectorAll("[data-id]")].map(b => b.dataset.act + ":" + b.dataset.id)}));
  const prep = [...document.querySelectorAll(".pp-today-row")].map(r => ({kind: r.dataset.kind, text: txt(r.querySelector(".pp-today-t")).slice(0, 200), id: ((r.querySelector("[data-act]") || {}).dataset || {}).id || ""}));
  const cal = [...document.querySelectorAll(".plan-fixed li")].map(li => txt(li).slice(0, 100));
  const past = [...document.querySelectorAll(".plan-past li")].map(li => ({text: txt(li).slice(0, 120), id: ((li.querySelector('[data-act="toggle"]') || {}).dataset || {}).id || ""}));
  let P = null; try { P = window.__sbPlan(); } catch (e) { P = {err: String(e && e.message || e)}; }
  const plan = P && !P.err ? {th: P.th, thSet: P.thSet, doneToday: P.doneToday, gapWhy: P.gapWhy, next: P.next, busyAhead: P.busyAhead ? {add: P.busyAhead.add, to: P.busyAhead.to} : null, drop: P.drop,
    ranked: P.ranked.slice(0, 40).map(x => ({id: x.id, t: x.title.slice(0, 60), due: x.due, a: x.alloc, R: Math.round(x.R * 100) / 100, W: x.W, s: x.score, fixed: x.fixed, past: x.past, r0: (x.reasons || [])[0] || ""})), later: P.later} : P;
  return {
    nu: nu ? {id: nuId, title: txt(nu.querySelector(".nu-tt")), alloc: txt(nu.querySelector(".nu-alloc")), why: txt(nu.querySelector(".nu-why")).slice(0, 240), step: txt(nu.querySelector(".nu-step")).slice(0, 160), study: nu.classList.contains("nu-nochk"),
      planBtn: !!nu.querySelector('[data-act="exam-plan"]'), cardsBtn: !!nu.querySelector('[data-act="fc-study-course"]'), aiBtn: !!nu.querySelector('[data-act="nu-ai"]')} : null,
    rows, notes, prep, cal, past, sum: txt(document.querySelector(".focus .focus-sum")).slice(0, 200), gap: txt(document.querySelector(".focus .plan-gap")).slice(0, 240),
    hours: txt(document.querySelector(".hours-ctl b")), extra: txt(document.querySelector("#planExtra .pe-s")), autopilot: txt(document.querySelector(".ap-line")).slice(0, 200),
    term: txt(document.querySelector(".plan-term")).slice(0, 200), plan};
});

/* ---------- one student's term ---------- */
async function simulate(browser, base, p){
  const R = T.rng("sim:" + p.id), start = p.start;
  const log = {id: p.id, name: p.name, blurb: p.blurb, plan: p.plan, device: p.device, style: p.prof.style, start, days: [], quickAdds: [], paywalls: [], proSeen: [], proActs: [], timeAsk: {shown: 0, answered: 0, h: 0}, owl: null, errors: [], friction: [], tools: [], grades: [], marksEntered: [], warnings: {}, actionsFailed: [], blockedHosts: {}, timing: []};
  const fr = (d, what, detail) => log.friction.push({d, date: T.addDaysIso(start, d), what, detail: detail || ""});
  const sts = p.items.map(it => ({it, due: it.d, known: it.known === "syl", appId: it.known === "syl" ? "t-" + it.key : null, inApp: it.known === "syl" ? "seeded" : null,
    prog: 0, studied: 0, submitted: null, completeDay: null, lateDays: 0, score: null, returnDay: null, entered: false, markedDone: false, dropped: false, offH: 0, logged: 0, fc: false, prepPlan: false}));
  const byApp = new Map(sts.filter(s => s.appId).map(s => [s.appId, s]));
  const courseByCode = new Map(p.courses.map(c => [c.code, c]));
  const pendingAdd = [], pendingMove = [], pendingDrop = [];
  const ui = {decks: new Set(), wsFreeUsed: null, prepOpened: new Set(), rubricTried: new Set(), wsTried: new Set(), fixTried: new Set(), dismissedPopups: {}, shiftsAdded: false, examSeen: new Set()};
  const surprises = (p.surprises || []).map(s => Object.assign({}, s));
  const lastDay = DAYS - 1;

  // the data the student brings in on day 0 (as if from the syllabus import)
  const careful = p.prof.careful;
  const seed = {v: 2, updated: 1, notes: [], decks: [], files: [], events: [],
    settings: {dailyHours: p.prof.stated, grades: {prompt: true}},
    courses: p.courses.map((c, i) => {
      const days = (c.meet[0] || []).map(k => k % 7), g = {};
      if (c.mode === "cats") g.cats = Object.entries(c.cats).map(([k, v]) => ({cat: v[1], w: v[0], by: "eq"})).filter(x => x.w > 0);
      if (c.goal) g.goal = c.goal;
      return Object.assign({id: c.id, name: c.name, code: c.code, color: COLORS[i % COLORS.length], meetings: days.length ? [{id: c.id + "m", kind: "Lecture", days, start: c.meet[1], end: c.meet[2]}] : [], links: [], classDates: {from: start, until: T.addDaysIso(start, FULL - 1)}},
        Object.keys(g).length ? {grading: g} : {});
    }),
    tasks: sts.filter(s => s.appId).map((s, k) => {
      const c = courseByCode.get(s.it.course);
      const own = !s.it.exam && R() < careful * 0.6 ? Math.max(0.5, Math.round(s.it.E * (0.7 + 0.6 * R()) * 2) / 2) : null;
      return {id: s.appId, title: s.it.title, courseId: c.id, type: s.it.type, due: T.addDaysIso(start, s.it.d), time: s.it.time || "", start: "", priority: "med", status: "todo", notes: "", hours: own,
        weight: c.mode === "items" && !s.it.ungraded && s.it.wt > 0 ? s.it.wt : null, checklist: [], pct: 0, dependsOn: [], history: [], created: 1 + k, order: 10 * (k + 1)};
    })};

  const ctx = await browser.newContext({viewport: p.device === "phone" ? {width: 390, height: 844} : {width: 1366, height: 900}, isMobile: p.device === "phone", hasTouch: p.device === "phone", timezoneId: "UTC", locale: "en-US", serviceWorkers: "block"});
  await ctx.route(url => !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(url.toString()), route => { let h = "?"; try { h = new URL(route.request().url()).hostname; } catch (e) {} log.blockedHosts[h] = (log.blockedHosts[h] || 0) + 1; return route.fulfill({status: 503, body: ""}); });
  await ctx.routeWebSocket(/./, ws => ws.close());
  await ctx.addInitScript(([seedS]) => {
    window.__SB_TEST = true; window.__sbTrackSink = window.__sbTrackSink || [];
    try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", seedS); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:sb", JSON.stringify("local")); } } catch (e) {}
  }, [JSON.stringify(seed)]);
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  let curDay = 0;
  page.on("pageerror", e => log.errors.push({d: curDay, kind: "pageerror", msg: String(e.message).slice(0, 300)}));
  page.on("console", m => { if (m.type() === "error") { const t = m.text(); log.errors.push({d: curDay, kind: /Failed to load resource|ERR_|503/.test(t) ? "network" : "console", msg: t.slice(0, 300)}); } });
  const at = (d, h) => new Date(Date.parse(T.addDaysIso(start, d) + "T00:00:00Z") + Math.round(h * 60) * 60000);
  let installed = false;

  const fail = (d, what, e) => log.actionsFailed.push({d, what, err: String(e && e.message || e).slice(0, 200)});
  // pop-ups in the way: recorded, then closed the way a student would (Escape, then the close button)
  // a second stream for choices the earlier rounds didn't have, so the rest of each student's semester stays comparable
  const R2 = T.rng("sim2:" + p.id);
  const clearDialogs = async (d, why) => {
    for (let i = 0; i < 3; i++) {
      const ds = await dialogs(page); if (!ds.length) return;
      // AI setup opened from a feature leads with Studyboard AI Pro: some students look (a Pro sheet view); the rest close it
      const ai = i === 0 && ds.find(x => x.aiPro);
      if (ai) {
        const look = R2() < 0.25 + 0.35 * p.prof.ai;
        log.proSeen.push({d, kinds: ["aisetup"], urgent: false});
        if (look && await page.locator('dialog[open] .ai-pro-first [data-act="plan-open"]').first().click({timeout: 2000}).then(() => true, () => false)) {
          await sleep(400); const pw = (await dialogs(page)).find(x => x.pro);
          if (pw) log.paywalls.push({d, date: T.addDaysIso(start, d), context: "AI setup: " + why, reason: pw.reason, head: pw.head});
          log.proActs.push({d, k: "aisetup", a: "open"}); continue;
        }
        log.proActs.push({d, k: "aisetup", a: "ignore"});
      }
      ds.forEach(x => { if (x.pro) log.paywalls.push({d, date: T.addDaysIso(start, d), context: why, reason: x.reason, head: x.head, auto: true}); });
      await page.keyboard.press("Escape").catch(() => {}); await sleep(150);
      if (i === 2) { const left = await dialogs(page); if (left.length) { fr(d, "dialog would not close with Escape", left.map(x => x.head || x.cls).join(" | ")); await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(x => x.close())).catch(() => {}); } }
    }
  };
  const proCheck = async (d, context, extra) => {
    const ds = await dialogs(page), pro = ds.find(x => x.pro);
    if (pro) { log.paywalls.push(Object.assign({d, date: T.addDaysIso(start, d), context, reason: pro.reason, head: pro.head}, extra || {})); return pro; }
    return null;
  };
  const sink = () => page.evaluate(() => (window.__sbTrackSink || []).splice(0)).catch(() => []);

  /* --- quick add: type the student's own phrase, check what the app read --- */
  async function quickAdd(d, st, phrase){
    const before = new Set((await appState(page)).tasks.map(t => t.id));
    const rec = {d, date: T.addDaysIso(start, d), key: st ? st.it.key : null, typed: phrase, want: st ? {title: st.it.title, due: T.addDaysIso(start, st.due), course: st.it.course, type: st.it.type, time: st.it.time || ""} : null, preview: null, created: null, fixed: [], steps: 2};
    try {
      await page.fill("#qaIn", phrase); await page.press("#qaIn", "Enter"); await sleep(650);
      const prev = await page.evaluate(() => [...document.querySelectorAll(".qa-item")].map(li => ({title: li.querySelector("[data-qa=title]").value, courseId: li.querySelector("[data-qa=courseId]").value, type: li.querySelector("[data-qa=type]").value, due: li.querySelector("[data-qa=due]").value, time: li.querySelector("[data-qa=time]").value})));
      const cmap = Object.fromEntries(p.courses.map(c => [c.id, c.code]));
      if (prev.length) {
        rec.preview = prev.map(x => Object.assign({}, x, {course: cmap[x.courseId] || ""}));
        // a careful student fixes a wrong date or course in the preview before adding
        if (st && prev.length === 1 && R() < careful) {
          const x = prev[0], want = rec.want;
          if (x.due !== want.due) { await page.fill(".qa-item [data-qa=due]", want.due); await page.dispatchEvent(".qa-item [data-qa=due]", "change"); rec.fixed.push("due"); rec.steps++; }
          const cid = courseByCode.get(want.course).id;
          if (x.courseId !== cid) { await page.selectOption(".qa-item [data-qa=courseId]", cid); rec.fixed.push("course"); rec.steps++; await sleep(150); }
          if (/^(Quiz|Exam)$/.test(want.type) !== /^(Quiz|Exam)$/.test(x.type)) { await page.selectOption(".qa-item [data-qa=type]", want.type); rec.fixed.push("type"); rec.steps++; await sleep(150); }
        }
        await page.click("#qaAddBtn"); rec.steps++; await sleep(450);
      }
      // "Where is it taken?" for a new exam or quiz
      const ds = await dialogs(page);
      const rx = ds.find(x => /Where Is It Taken/i.test(x.head + x.text));
      if (rx) { rec.asked = "Where Is It Taken?"; rec.steps++; const home = st && st.it.time === "23:59"; await page.click(`dialog[open] [data-rx="${home ? "yes" : "no"}"]`).catch(() => {}); await sleep(250); }
      const after = await appState(page), fresh = after.tasks.filter(t => !before.has(t.id) && !t.prepFor);
      rec.toast = await toastText(page);
      if (fresh.length) {
        const t = fresh[0]; rec.created = {id: t.id, title: t.title, type: t.type, due: t.due, time: t.time, course: cmap[t.courseId] || "", weight: t.weight, n: fresh.length};
        if (st) {
          st.appId = t.id; st.inApp = "added"; byApp.set(t.id, st);
          // a careful student who sees a wrong date or course in the toast fixes it in the task (desktop adds without a preview)
          const want = rec.want, cid = courseByCode.get(want.course).id;
          if (!prev.length && (t.due !== want.due || t.courseId !== cid) && R() < careful * 0.8) {
            try {
              await act(page, "edit-task", t.id, {edit: "1"}); await sleep(350);
              if (t.due !== want.due) { await page.fill("dialog[open] input[name=due]", want.due); rec.fixed.push("due(edit)"); }
              if (t.courseId !== cid) { await page.selectOption("dialog[open] select[name=courseId]", cid).catch(() => {}); rec.fixed.push("course(edit)"); }
              await page.click("dialog[open] [data-submit]"); await sleep(350); rec.steps += 3;
              await clearDialogs(d, "quick add fix");
            } catch (e) { fail(d, "fix quick-added task", e); await clearDialogs(d, "quick add fix"); }
          }
        }
      } else rec.created = null;
    } catch (e) { fail(d, "quick add", e); }
    await clearDialogs(d, "quick add");
    log.quickAdds.push(rec);
    return rec;
  }

  /* --- log time / focus / mark done --- */
  async function logTime(d, appId, mins, when){
    try {
      await act(page, "log-time", appId); await sleep(220);
      if (!(await page.locator("dialog[open] .lt-sheet").count())) { fail(d, "log time sheet did not open", appId); await clearDialogs(d, "log time"); return false; }
      await page.fill("#ltMin", mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60 ? (mins % 60) + "m" : ""}`.trim() : `${mins}m`);
      if (when === "yest") await page.check('dialog[open] input[name="ltDay"][value="yest"]').catch(() => {});
      await page.click("dialog[open] [data-submit]"); await sleep(250);
      if (await page.locator("dialog[open] .lt-sheet").count()) { fail(d, "log time not accepted", (await toastText(page)) || mins); await clearDialogs(d, "log time"); return false; }
      return true;
    } catch (e) { fail(d, "log time", e); await clearDialogs(d, "log time"); return false; }
  }
  async function focusOn(d, appId, mins, study){
    try {
      await clearDialogs(d, "before focus");
      await act(page, "pomo-task", appId, Object.assign({mins: String(mins)}, study ? {study: "1"} : {})); await sleep(350);
      const running = await page.evaluate(() => !!(window.__sbPomo && __sbPomo.pomo.running && __sbPomo.pomo.mode === "focus"));
      if (!running) { fail(d, "focus did not start", appId + " " + (await toastText(page))); await clearDialogs(d, "focus"); return false; }
      await page.clock.fastForward(mins * 60000 + 20000); await sleep(500);
      const ds = await dialogs(page), alarm = ds.find(x => /Session Complete|Focus Session/i.test(x.text));
      if (!alarm) fr(d, "no 'session complete' after a focus session ran out", ds.map(x => x.head).join(" | "));
      // stop the break that starts by itself, then put the timer away
      await page.evaluate(() => { try { const P = window.__sbPomo; if (P && P.pomo) { P.pomo.running = false; P.pomo.left = 0; P.pomo.mode = "focus"; P.save(); P.render(); } } catch (e) {} });
      await clearDialogs(d, "focus done");
      return true;
    } catch (e) { fail(d, "focus", e); await clearDialogs(d, "focus"); return false; }
  }
  async function markDone(d, st, how){
    if (!st.appId || st.markedDone) return;
    try {
      const cur = (await appState(page)).tasks.find(t => t.id === st.appId);
      if (cur && cur.status === "done") { st.markedDone = true; st.markedDay = d; st.markedFrom = "already"; return; }   // e.g. adding its mark ticked it off
      const sel = `.focus [data-act="toggle"][data-id="${st.appId}"]`;
      const vis = await page.locator(sel + ":visible").count();   // ticks under the collapsed "more" list are in the DOM but 0x0
      let clicked = false;
      if (vis) clicked = await page.locator(sel + ":visible").first().click({timeout: 2500}).then(() => true, () => false);
      if (!clicked) { if (vis) fr(d, "the done tick on the board was there but could not be clicked (hidden/covered)", st.it.title); await act(page, "toggle", st.appId); }
      await sleep(300);
      const ds = await dialogs(page);
      if (ds.length) {
        // marking an exam done may ask for the mark straight away; it isn't back yet
        const mk = ds.find(x => /Your Mark/i.test(x.head));
        if (mk && st.score != null && st.returnDay != null && st.returnDay <= d) { await enterMark(d, st, true); }
        else { if (mk) fr(d, "marking an exam done asked for its mark before it was returned", st.it.title); await clearDialogs(d, "mark done"); }
      }
      const now = (await appState(page)).tasks.find(t => t.id === st.appId);
      if (now && now.status === "done") { st.markedDone = true; st.markedDay = d; st.markedFrom = vis ? "plan" : "elsewhere"; }
      else fail(d, "mark done did not stick", st.it.title);
      // "About how long did it take?": one tap, roughly the real time, by students who'd bother (more than log time themselves)
      await sleep(500);
      const asked = await page.locator("#timeAsk:not([hidden])").count().catch(() => 0);
      if (asked) {
        log.timeAsk.shown++;
        const worked = st.it.exam ? 0 : Math.max(0, st.prog - st.logged);
        if (worked > 0 && R() < 0.35 + 0.5 * p.prof.log) {
          const opts = [0.25, 0.5, 1, 2, 4], pick = opts.reduce((b, o) => Math.abs(o - worked) < Math.abs(b - worked) ? o : b, opts[0]);
          const okd = await page.click(`#timeAsk [data-ta="${pick * 60}"]`, {timeout: 2000}).then(() => true, () => false);
          if (okd) { log.timeAsk.answered++; log.timeAsk.h += pick; st.logged += pick; }
        } else await page.click('#timeAsk [data-ta="x"]', {timeout: 1500}).catch(() => {});
      }
    } catch (e) { fail(d, "mark done", e); await clearDialogs(d, "mark done"); }
  }
  async function enterMark(d, st, inSheet){
    try {
      if (!inSheet) { await act(page, "g-mark", st.appId); await sleep(300); }
      if (!(await page.locator("#gmIn").count())) { fail(d, "mark sheet did not open", st.it.title); await clearDialogs(d, "mark"); return; }
      const asPct = R() < 0.5;
      await page.fill("#gmIn", asPct ? `${st.score}%` : `${Math.round(st.score / 2 * 10) / 10}/50`);
      await page.click("dialog[open] [data-submit]"); await sleep(400);
      const ds = await dialogs(page), wrap = ds.find(x => !x.pro && x.head && !/Your Mark/.test(x.head));
      if (wrap) { log.tools.push({d, tool: "after-mark popup", item: st.it.title, head: wrap.head}); }
      await proCheck(d, "after entering a mark", {item: st.it.title});
      await clearDialogs(d, "after mark");
      const now = (await appState(page)).tasks.find(t => t.id === st.appId);
      if (now && now.mark) { st.entered = true; st.enteredDay = d; log.marksEntered.push({d, title: st.it.title, course: st.it.course, score: st.score, mark: now.mark}); }
      else fail(d, "mark not saved", st.it.title);
    } catch (e) { fail(d, "enter mark", e); await clearDialogs(d, "mark"); }
  }

  /* --- tools --- */
  async function examPrep(d, st, from){
    const rec = {d, tool: "Exam Prep", item: st.it.title, course: st.it.course, daysBefore: st.due - d, from, steps: from === "offer" ? 1 : 2};
    try {
      if (from === "offer") await page.click(`.pp-today-row [data-act="exam-plan"][data-id="${st.appId}"]`).catch(() => act(page, "exam-plan", st.appId));
      else if (from === "nu") await page.click('.next-up [data-act="exam-plan"]').catch(() => act(page, "exam-plan", st.appId));
      else await act(page, "exam-plan", st.appId);
      await sleep(500);
      const t = await toastText(page);
      if (await page.locator('#ppBody [data-pp="pick-auto"]').count()) { await page.click('#ppBody [data-pp="pick-auto"]'); await sleep(350); rec.steps++; }
      const pro = await proCheck(d, "Exam Prep", {item: st.it.title}); if (pro) rec.pro = pro.reason;
      if (await page.locator("#ppAdd").count()) {
        const topics = ["Unit review", "Key terms", "Practice problems", "Lecture notes " + (1 + Math.floor(R() * 3))].slice(0, 3);
        await page.fill("#ppAdd", topics.join("\n")); await page.click("[data-pp=add]"); await sleep(200); rec.steps += 2;
        if (await page.locator("#ppCreate").count()) { await page.click("#ppCreate"); await sleep(500); rec.steps++; rec.toast = await toastText(page); }
        const n = (await appState(page)).tasks.filter(x => x.prepFor === st.appId).length;
        rec.sessions = n; if (n) st.prepPlan = true; else rec.blocked = "no sessions created";
      } else { rec.blocked = "no topic box (" + ((await dialogs(page))[0] || {}).head + ")"; rec.toast = t; }
    } catch (e) { fail(d, "exam prep", e); rec.err = String(e.message || e).slice(0, 120); }
    await clearDialogs(d, "exam prep");
    log.tools.push(rec);
  }
  async function flashcards(d, st){
    const c = courseByCode.get(st.it.course), rec = {d, tool: "Flashcards", item: st.it.title, course: st.it.course, daysBefore: st.due - d, steps: 0};
    try {
      if (!ui.decks.has(c.id)) {
        await act(page, "fc-new"); await sleep(300);
        await page.fill("dialog[open] input[name=name]", `${c.nick} ${st.it.title}`); await page.selectOption("dialog[open] select[name=courseId]", c.id).catch(() => {});
        await page.click("dialog[open] [data-submit]"); await sleep(400);
        const dk = (await appState(page)).decks.find(x => x.courseId === c.id);
        if (!dk) { rec.blocked = "deck not created"; await clearDialogs(d, "fc"); log.tools.push(rec); return; }
        await act(page, "fc-bulk", dk.id); await sleep(250);
        const cards = Array.from({length: 12}, (_, i) => `${c.nick} term ${i + 1} - definition ${i + 1}`).join("\n");
        await page.fill("#bkText", cards); await sleep(150); await page.click("#bkAdd"); await sleep(350);
        ui.decks.add(c.id); rec.made = 12; rec.steps += 5;
      }
      await clearDialogs(d, "fc");
      await act(page, "fc-study-course", null, {course: c.id}); await sleep(400); rec.steps++;
      let n = 0;
      for (let i = 0; i < 10; i++) {
        if (!(await page.locator('[data-act="fc-flip"]').count())) break;
        await act(page, "fc-flip"); await sleep(80);
        await act(page, "fc-rate", R() < p.prof.ability ? "good" : "again"); await sleep(110); n++;
      }
      rec.reviewed = n; rec.steps += n * 2;
      rec.after = (await page.evaluate(() => (document.querySelector("#view") || {}).innerText || "")).replace(/\s+/g, " ").slice(0, 80);
      await act(page, "fc-exit").catch(() => {}); await sleep(200);
      await page.evaluate(() => { const b = document.querySelector('nav [data-tab="board"], [data-tab="board"]'); if (b) b.click(); }); await sleep(250);
      if (n) { st.fc = true; st.studied += 0.25; }
      await proCheck(d, "Flashcards", {item: st.it.title});
    } catch (e) { fail(d, "flashcards", e); rec.err = String(e.message || e).slice(0, 120); }
    await clearDialogs(d, "fc");
    log.tools.push(rec);
  }
  async function writingStudio(d, st, from){
    const rec = {d, tool: "Writing Studio", item: st.it.title, course: st.it.course, daysBefore: st.due - d, from, steps: from === "offer" ? 1 : 2};
    try {
      if (from === "offer") await page.click(`.plan-notes [data-act="ws-open"][data-id="${st.appId}"]`); else await act(page, "ws-open", st.appId);
      await sleep(500);
      let ds = await dialogs(page);
      const ask = ds.find(x => /Use Your Free Paper/i.test(x.head + x.text));
      if (ask) {
        rec.asked = "Use Your Free Paper?"; rec.steps++;
        // told a bigger paper is still to come, most students keep the free paper for it
        const full = await page.evaluate(() => [...document.querySelectorAll("dialog[open]")].map(x => x.innerText).join(" ")).catch(() => "");
        if (/is worth more and still to come/.test(full) && R2() < 0.75) {
          rec.saved = true; await page.locator("dialog[open] button").filter({hasText: /^Save It$/}).first().click().catch(() => {}); await sleep(300);
          await clearDialogs(d, "writing studio"); log.tools.push(rec); return;
        }
        const btn = page.locator("dialog[open] button").filter({hasText: /^Use It|Use It on|Use My Free|Use Free/i});
        if (await btn.count()) { await btn.first().click(); await sleep(600); ui.wsFreeUsed = st.it.key; rec.usedFree = true; } else { rec.blocked = "no button to use the free paper: " + ask.text.slice(0, 160); }
        ds = await dialogs(page);
      }
      const pro = ds.find(x => x.pro); if (pro) { rec.pro = pro.reason; log.paywalls.push({d, date: T.addDaysIso(start, d), context: "Writing Studio" + (from === "offer" ? " (Heads Up offer)" : ""), reason: pro.reason, head: pro.head, item: st.it.title, daysBefore: st.due - d}); }
      rec.opened = await page.evaluate(() => !!document.querySelector(".ws-tabs, [data-ws-tab]"));
      rec.view = ds.map(x => x.head).join(" | ").slice(0, 120);
    } catch (e) { fail(d, "writing studio", e); rec.err = String(e.message || e).slice(0, 120); }
    await clearDialogs(d, "writing studio");
    log.tools.push(rec);
  }
  async function rubric(d, st){
    const rec = {d, tool: "Rubric Check", item: st.it.title, course: st.it.course, daysBefore: st.due - d, steps: 2};
    try {
      await act(page, "rb-check", st.appId); await sleep(500);
      const ds = await dialogs(page);
      rec.view = ds.map(x => x.head + ": " + x.text.slice(0, 160)).join(" | ");
      const pro = ds.find(x => x.pro); if (pro) { rec.pro = pro.reason; log.paywalls.push({d, date: T.addDaysIso(start, d), context: "Rubric Check", reason: pro.reason, head: pro.head, item: st.it.title, daysBefore: st.due - d}); }
      rec.opened = !pro && ds.length > 0;
    } catch (e) { fail(d, "rubric check", e); rec.err = String(e.message || e).slice(0, 120); }
    await clearDialogs(d, "rubric");
    log.tools.push(rec);
  }
  async function fixGrade(d, c, why){
    const rec = {d, tool: "Fix This Grade", course: c.code, why, steps: 3};
    try {
      await page.evaluate(() => { const b = document.querySelector('nav [data-tab="courses"], [data-tab="courses"]'); if (b) b.click(); }); await sleep(250);
      await act(page, "open-course", c.id); await sleep(300);
      await act(page, "course-tab", "grades"); await sleep(400);
      rec.gradeCard = (await page.evaluate(() => ((document.querySelector(".gr-card, .gr-need, #view") || {}).innerText || "").replace(/\s+/g, " ").slice(0, 300)));
      const btn = page.locator(".fx-btn");
      rec.offered = await btn.count() > 0;
      if (rec.offered) {
        await btn.first().click(); await sleep(600); rec.steps++;
        const ds = await dialogs(page);
        rec.view = ds.map(x => x.head + ": " + x.text.slice(0, 200)).join(" | ");
        const pro = ds.find(x => x.pro); if (pro) { rec.pro = pro.reason; log.paywalls.push({d, date: T.addDaysIso(start, d), context: "Fix This Grade", reason: pro.reason, head: pro.head, course: c.code}); }
      }
    } catch (e) { fail(d, "fix this grade", e); rec.err = String(e.message || e).slice(0, 120); }
    await clearDialogs(d, "fix grade");
    await page.evaluate(() => { const b = document.querySelector('nav [data-tab="board"], [data-tab="board"]'); if (b) b.click(); }).catch(() => {}); await sleep(250);
    log.tools.push(rec);
  }
  async function appGrades(){
    try { return await page.evaluate(() => window.SBGRADES ? SBGRADES.lines() : []); } catch (e) { return []; }
  }

  /* --- truth bookkeeping --- */
  const sick = d => surprises.some(s => s.kind === "sick" && d >= s.from && d <= s.to);
  const away = d => (p.away || []).includes(d);
  const dowOf = d => T.isoDow(start, d);
  const availH = d => { let h = p.prof.hours[dowOf(d) - 1]; if (sick(d)) h *= 0.25; if (away(d)) h *= 0.35; const wk = Math.floor(d / 7); if (wk === p.brk) h *= 0.5; return h; };
  const statedCap = d => p.prof.stated;
  const remOf = st => st.it.exam ? Math.max(0, st.it.E - st.studied) : Math.max(0, st.it.E - st.prog);
  function applyWork(d, st, h){
    if (st.it.exam) { st.studied += (st.due === d ? 0.5 : 1) * h; }
    else { st.prog += h; if (st.prog >= st.it.E - 1e-6 && st.completeDay == null) st.completeDay = d; }
  }
  function endOfDay(d){
    sts.forEach(st => {
      if (st.dropped || st.submitted != null) return;
      if (st.it.exam && st.due === d) {
        st.submitted = d; st.score = T.examScore(st, p, R, sick(d)); st.returnDay = d + (st.it.type === "Quiz" ? 2 + Math.floor(R() * 4) : 5 + Math.floor(R() * 6));
        return;
      }
      if (st.it.exam) return;
      if (st.completeDay != null && st.completeDay <= d && st.due >= d - 0) { st.submitted = Math.min(d, st.due); st.score = T.assignmentScore(st, p, R); st.returnDay = st.submitted + 4 + Math.floor(R() * 8); return; }
      if (st.due === d) {
        const frac = st.prog / st.it.E;
        if (frac >= 0.55 || p.prof.style === "planner" && frac >= 0.3) { st.submitted = d; st.partial = true; st.score = T.assignmentScore(st, p, R); st.returnDay = d + 4 + Math.floor(R() * 8); }
        else st.lateFrom = d;
      } else if (st.due < d) {
        st.lateDays = d - st.due;
        if (st.completeDay != null || st.lateDays >= 3) {
          if (st.prog / st.it.E < 0.3 && st.completeDay == null) { st.submitted = d; st.missed = true; st.score = 0; st.returnDay = d + 5; }
          else { st.submitted = d; st.late = true; st.score = T.assignmentScore(st, p, R); st.returnDay = d + 4 + Math.floor(R() * 8); }
        }
      }
    });
  }
  function surprisesOn(d){
    surprises.filter(s => s.d === d && !s.done).forEach(s => {
      s.done = true;
      if (s.kind === "popquiz" || s.kind === "extra") {
        const c = courseByCode.get(s.course), due = s.kind === "popquiz" ? d + (s.lead || 1) : s.due;
        const it = {key: c.id + "-x" + d, course: c.code, cid: c.id, title: s.title, type: s.type || "Quiz", cat: s.kind === "popquiz" ? "Quizzes" : "Extra", d: due, time: s.kind === "popquiz" ? c.meet[1] : "23:59", E: s.effort || 1.5, wt: s.w, known: 0, phrase: s.phrase, big: false, exam: (s.type || "Quiz") === "Quiz", surprise: s.kind};
        const st = {it, due, known: true, knownDay: d, appId: null, inApp: null, prog: 0, studied: 0, submitted: null, completeDay: null, lateDays: 0, score: null, returnDay: null, entered: false, markedDone: false, dropped: false, offH: 0, logged: 0};
        sts.push(st); pendingAdd.push({st, since: d});
      } else if (s.kind === "move") {
        const st = sts.find(x => x.it.course === s.course && x.it.title === s.title);
        if (st && st.submitted == null) { const from = st.due; st.due = Math.max(d + 1, st.due + s.by); pendingMove.push({st, from, to: st.due, since: d}); }
      } else if (s.kind === "drop") {
        sts.filter(x => x.it.course === s.course && x.submitted == null).forEach(x => { x.dropped = true; });
        pendingDrop.push({course: s.course, since: d});
      }
    });
    surprises.filter(s => s.kind === "gradeDrop" && !s.done).forEach(s => { const st = sts.find(x => x.it.course === s.course && x.it.title === s.title); if (st) { st.gradeDrop = s.by; s.done = true; } });
    sts.forEach(st => { if (!st.known && st.it.known !== "syl" && typeof st.it.known === "number" && st.due - st.it.known <= d && !st.dropped) { st.known = true; st.knownDay = d; pendingAdd.push({st, since: d}); } });
  }

  /* --- one open of the app --- */
  let openStreak = true, prevTop = null, prevSig = null;
  async function session(d){
    const t0 = Date.now(), rec = {d, date: T.addDaysIso(start, d), dow: dowOf(d), avail: r2(availH(d)), sick: sick(d), away: away(d)};
    const hr = p.prof.openHour[0] + R() * Math.max(0.5, p.prof.openHour[1] - p.prof.openHour[0] - 0.5);
    rec.hour = r2(hr);
    const when = at(d, hr);
    if (!installed) { await page.clock.install({time: when}); installed = true; await page.goto(base); }
    else { await page.clock.setSystemTime(when); await page.reload(); }
    const tl = Date.now();
    await page.waitForFunction(() => window.__sbPlan && window.__sbProStudy && document.querySelector(".focus, #view"), null, {timeout: 60000});
    // SIM_TRIAL=N: every student is a new account with N free days of Pro (the welcome weeks), then the free plan
    const proNow = TRIAL ? d < TRIAL : p.plan === "pro";
    rec.tier = proNow ? (TRIAL ? "trial" : "pro") : "free";
    if (TRIAL && d === TRIAL) log.paywalls.push({d, date: T.addDaysIso(start, d), context: "Free weeks ended (popup)", reason: "trial end", head: "Your free weeks of Pro have ended", auto: true, trialEnd: true});
    if (proNow) await page.evaluate(() => { const P = window.__sbPlanObj && window.__sbPlanObj(); if (P) { P.isPro = () => true; P.takeRun = async () => true; P.runsLeft = () => Infinity; P.freeLabel = () => ""; } try { window.render && render(); } catch (e) {} });
    await sleep(450);
    rec.loadMs = Date.now() - tl;
    rec.appToday = await page.evaluate(() => window.__sbHaptic ? __sbHaptic.today() : "");
    if (rec.appToday !== rec.date) log.errors.push({d, kind: "harness", msg: `app today ${rec.appToday} != simulated ${rec.date}`});
    const ds0 = await dialogs(page);
    rec.popups = ds0.map(x => ({head: x.head, cls: x.cls, text: x.text.slice(0, 160), pro: x.pro}));
    rec.prompt = await page.evaluate(() => { const e = document.querySelector("#grPrompt"); return e && !e.hidden ? e.innerText.replace(/\s+/g, " ").slice(0, 120) : ""; });
    await clearDialogs(d, "on open");
    rec.first = (await snapshot(page)).nu;
    rec.acts = [];
    // 1. course dropped: the student takes it off (there's no "drop course", so: delete it, or leave it)
    while (pendingDrop.length) {
      const pd = pendingDrop.shift(), c = courseByCode.get(pd.course);
      if (R() < 0.6) {
        try {
          await act(page, "delete-course", c.id); await sleep(300);
          const ds = await dialogs(page); rec.acts.push("drop " + c.code + ": " + (ds[0] ? ds[0].head : "no sheet"));
          const ok = page.locator("dialog[open] [data-submit], dialog[open] button.primary, dialog[open] button.danger").filter({hasText: /Delete/i});
          if (await ok.count()) { await ok.first().click(); await sleep(350); } else await page.locator("dialog[open] [data-submit]").first().click().catch(() => {});
          const gone = !(await appState(page)).courses.some(x => x.id === c.id);
          fr(d, "dropping a course means deleting it (and its grades); there is no 'dropped/withdrawn' state", `${c.code}: deleted=${gone}`);
          if (gone) sts.filter(x => x.it.course === c.code).forEach(x => { x.inApp = "deleted"; });
        } catch (e) { fail(d, "drop course", e); }
        await clearDialogs(d, "drop course");
      } else { fr(d, "dropped course left in the app; its work stays in the plan", c.code); sts.filter(x => x.it.course === c.code && x.appId).forEach(x => { x.ghost = true; }); }
    }
    // 2. a date that moved: the student edits the task
    for (let i = pendingMove.length - 1; i >= 0; i--) {
      const m = pendingMove[i]; if (!m.st.appId) continue;
      if (R() < 0.5 + careful * 0.5) {
        try {
          await act(page, "edit-task", m.st.appId, {edit: "1"}); await sleep(350);
          await page.fill("dialog[open] input[name=due]", T.addDaysIso(start, m.to)); await page.click("dialog[open] [data-submit]"); await sleep(500);
          const t = (await appState(page)).tasks.find(x => x.id === m.st.appId);
          m.updated = t && t.due === T.addDaysIso(start, m.to); rec.acts.push(`moved ${m.st.it.title} to ${T.addDaysIso(start, m.to)}: ${m.updated}`);
          const after = await dialogs(page); if (after.length) rec.acts.push("after move: " + after.map(x => x.head).join(" | "));
          const tt = await toastText(page); if (tt) rec.acts.push("toast: " + tt);
          log.tools.push({d, tool: "Move date", item: m.st.it.title, from: T.addDaysIso(start, m.from), to: T.addDaysIso(start, m.to), ok: m.updated, toast: tt, steps: 3});
        } catch (e) { fail(d, "move date", e); }
        await clearDialogs(d, "move date");
        pendingMove.splice(i, 1);
      } else if (d - m.since > 6) pendingMove.splice(i, 1);
    }
    // 3. newly announced work: typed into the quick-add bar (or forgotten after a few days)
    for (let i = 0; i < pendingAdd.length; i++) {
      const pa = pendingAdd[i];
      if (pa.st.appId || pa.st.dropped) { pendingAdd.splice(i--, 1); continue; }
      if (pa.st.due < d) { pa.st.inApp = "never"; pendingAdd.splice(i--, 1); continue; }
      const addP = 0.55 + careful * 0.4;
      if (R() < addP) {
        let ph = pa.st.it.phrase || `${courseByCode.get(pa.st.it.course).nick} ${pa.st.it.title.toLowerCase()} due DAY`;
        ph = ph.replace("DAY", T.dayPhrase(R, start, d, pa.st.due));
        if (!/\b(today|tomorrow|tmrw|mon|tue|wed|thu|fri|sat|sun|next|\d+\/\d+|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|in \d+ days)/i.test(ph)) ph += " " + T.dayPhrase(R, start, d, pa.st.due);
        await quickAdd(d, pa.st, ph);
        rec.acts.push("quick add: " + ph);
        pendingAdd.splice(i--, 1);
      } else if (d - pa.since >= 3) { pa.st.inApp = "never"; pendingAdd.splice(i--, 1); fr(d, "announced work never added to the app (student forgot)", pa.st.it.title); }
    }
    // shifts and other availability (the part-time workers say when they work, in the add bar)
    if (p.shiftPhrase && !ui.shiftsAdded) {
      ui.shiftsAdded = true;
      try {
        await page.fill("#qaIn", p.shiftPhrase); await sleep(200);
        const live = await page.evaluate(() => (document.querySelector("#qaLive") || {}).textContent || "");
        await page.press("#qaIn", "Enter"); await sleep(600);
        const ds = await dialogs(page);
        const rec2 = {d, tool: "Availability from add bar", typed: p.shiftPhrase, live, sheet: ds.map(x => x.head + ": " + x.text.slice(0, 200)).join(" | ")};
        const save = page.locator("dialog[open] [data-submit]");
        if (await save.count()) { await save.first().click(); await sleep(500); }
        rec2.after = await page.evaluate(() => { try { const a = window.__sbAvail.state(); return JSON.stringify((a && a.blocks || []).map(b => ({t: b.type, title: b.title, days: b.days, s: b.start, e: b.end})).slice(0, 4)); } catch (e) { return "?"; } });
        log.tools.push(rec2);
      } catch (e) { fail(d, "availability", e); }
      await clearDialogs(d, "availability");
    }
    // 4. work finished off the app gets ticked off; exams that happened get "Did you take it?" answered
    for (const st of sts) {
      if (!st.appId || st.markedDone || st.inApp === "deleted") continue;
      const finished = st.it.exam ? st.submitted != null : (st.completeDay != null || st.submitted != null);
      if (finished && R() < p.prof.markDone) { await markDone(d, st); rec.acts.push("done (catch-up): " + st.it.title); }
    }
    // 5. marks that came back
    for (const st of sts) {
      if (!st.appId || st.entered || st.returnDay == null || st.returnDay > d || st.inApp === "deleted" || st.it.ungraded) continue;
      if (st.gradeAskedDay == null) { st.gradeAskedDay = d; st.willEnter = R() < p.prof.grade; }
      if (st.willEnter) { await enterMark(d, st); rec.acts.push(`mark ${st.it.title}: ${st.score}`); if (st.gradeDrop) st.gradeDropSeen = d; }
    }
    // 6. yesterday's off-app work, logged after the fact by some
    for (const st of sts) {
      if (st.offH >= 0.25 && st.appId && st.inApp !== "deleted" && R() < p.prof.log * 0.45) { if (await logTime(d, st.appId, Math.round(st.offH * 60 / 5) * 5, "yest")) { st.logged += st.offH; rec.acts.push(`logged yesterday ${st.it.title} ${st.offH}h`); } }
      st.offH = 0;
    }
    // 7. what the app shows now
    let snap = await snapshot(page);
    rec.view = snap;
    // Time Today vs the time really free today
    if (snap.plan && !snap.plan.err && Math.abs(snap.plan.thSet - rec.avail) >= 1 && R() < p.prof.adjustToday) {
      const steps = Math.min(8, Math.round(Math.abs(rec.avail - snap.plan.thSet) / 0.5));
      const sel = `.hours-ctl [data-act="today-h"][data-id="${rec.avail > snap.plan.thSet ? "0.5" : "-0.5"}"]`;
      for (let i = 0; i < steps; i++) { if (await page.locator(sel).count()) await page.locator(sel).first().click().catch(() => {}); else await act(page, "today-h", rec.avail > snap.plan.thSet ? "0.5" : "-0.5"); await sleep(90); }
      rec.adjusted = {from: snap.plan.thSet, steps};
      snap = await snapshot(page); rec.view = snap;
    }
    // oracle and agreement
    const capByDay = k => k === d ? Math.max(0, (snap.plan && snap.plan.th) || rec.avail) : statedCap(k);
    const orc = T.oracle(p, sts, d, hr, capByDay);
    rec.oracle = orc.slice(0, 3).map(o => ({key: o.st.it.key, title: o.st.it.title, course: o.st.it.course, L: o.L, rem: r2(o.rem), W: r2(o.W), s: r2(o.score)}));
    const mapId = id => { if (!id) return null; if (/^study:/.test(id)) id = id.slice(6); if (byApp.has(id)) return byApp.get(id); const pr = snap.plan && snap.plan.ranked ? null : null; return pr; };
    let prepMap = {};
    try { prepMap = Object.fromEntries((await appState(page)).tasks.filter(t => t.prepFor).map(t => [t.id, t.prepFor])); } catch (e) {}
    const toSt = id => { if (!id) return null; const x = mapId(id); if (x) return x; if (prepMap[id]) return byApp.get(prepMap[id]) || null; return null; };
    const nuSt = snap.nu ? toSt(snap.nu.id) : null;
    rec.nuKey = nuSt ? nuSt.it.key : null;
    if (snap.nu && orc.length) {
      const pos = nuSt ? orc.findIndex(o => o.st === nuSt) : -1;
      rec.agree = {top1: pos === 0, top3: pos >= 0 && pos < 3, pos, nuScore: pos >= 0 ? r2(orc[pos].score) : 0, best: r2(orc[0].score)};
    }
    // churn: the top changed although nothing about the old top changed
    const sig = sts.map(s => `${s.appId}|${s.markedDone}|${s.inApp}`).join(",");
    if (prevTop && snap.nu) {
      const was = byApp.get(prevTop.id) || null;
      rec.churn = {changed: prevTop.id !== snap.nu.id, prev: prevTop.title, now: snap.nu.title, prevStillOpen: !!(was && !was.markedDone && was.submitted == null && !was.dropped), prevDay: prevTop.d, gapDays: d - prevTop.d};
    }
    if (snap.nu) prevTop = {id: snap.nu.id, title: snap.nu.title, d};
    prevSig = sig;
    // warnings: when the app first gave a big item time, or named it
    const planTxt = JSON.stringify([snap.nu && snap.nu.title, snap.rows.map(r => r.title), snap.notes.map(n => n.text), snap.prep.map(x => x.text), snap.cal]);
    sts.filter(s => s.it.big && s.appId && s.submitted == null && !s.dropped && s.due >= d).forEach(s => {
      const w = log.warnings[s.it.key] || (log.warnings[s.it.key] = {title: s.it.title, course: s.it.course, type: s.it.type, wt: s.it.wt, due: s.due, firstSeen: null, firstTime: null, firstNamed: null, firstPrepOffer: null});
      w.due = s.due;
      const ranked = (snap.plan && snap.plan.ranked) || [];
      const timeToday = ranked.some(x => (x.id === s.appId || x.id === "study:" + s.appId || prepMap[x.id] === s.appId) && x.a > 0) || (snap.nu && (snap.nu.id === s.appId || prepMap[snap.nu.id] === s.appId));
      if (timeToday && w.firstTime == null) w.firstTime = d;
      if (planTxt.includes(s.it.title) && w.firstNamed == null) w.firstNamed = d;
      if (snap.prep.some(x => x.id === s.appId) && w.firstPrepOffer == null) w.firstPrepOffer = d;
      if (w.firstSeen == null) w.firstSeen = d;
    });
    // 8. tools, as this student would use them
    const soonEx = sts.filter(s => s.it.exam && s.appId && s.inApp !== "deleted" && !s.dropped && s.submitted == null && s.due > d);
    for (const s of soonEx) {
      const L = s.due - d;
      if (s.it.type === "Exam" && L >= 3 && L <= 12 && !ui.prepOpened.has(s.it.key) && !s.prepPlan) {
        const offered = snap.prep.some(x => x.id === s.appId && x.kind === "offer"), nuOffer = snap.nu && snap.nu.planBtn && (nuSt === s);
        if (offered || nuOffer) ui.examSeen.add(s.it.key);
        if (R() < p.prof.prep * (offered || nuOffer ? 0.8 : 0.35)) { ui.prepOpened.add(s.it.key); await examPrep(d, s, offered ? "offer" : nuOffer ? "nu" : "task"); rec.acts.push("exam prep: " + s.it.title); }
      }
      if (L >= 1 && L <= 6 && R() < p.prof.fc * 0.45) { await flashcards(d, s); rec.acts.push("flashcards: " + s.it.title); }
    }
    const essays = sts.filter(s => !s.it.exam && s.appId && s.inApp !== "deleted" && s.submitted == null && /essay|paper|thesis|review|bibliograph|brief|commentary|analysis/i.test(s.it.title) && s.due - d >= 1 && s.due - d <= 21);
    for (const s of essays) {
      const offer = snap.notes.find(n => n.ids.includes("ws-open:" + s.appId));
      if (offer) s.wsOffered = s.wsOffered || d;
      if (!ui.wsTried.has(s.it.key) && R() < p.prof.ws * (offer ? 0.7 : 0.25)) { ui.wsTried.add(s.it.key); await writingStudio(d, s, offer ? "offer" : "task"); rec.acts.push("writing studio: " + s.it.title); }
      if (!ui.rubricTried.has(s.it.key) && s.due - d <= 5 && s.prog >= s.it.E * 0.5 && R() < p.prof.ai * 0.5) { ui.rubricTried.add(s.it.key); await rubric(d, s); rec.acts.push("rubric check: " + s.it.title); }
    }
    // a grade that slipped: a student with a goal looks for help on the course's grades
    for (const c of p.courses) {
      const slipped = sts.find(s => s.it.course === c.code && s.gradeDropSeen === d);
      if (slipped && !ui.fixTried.has(c.code)) { ui.fixTried.add(c.code); await fixGrade(d, c, "mark came back low: " + slipped.it.title); rec.acts.push("fix this grade: " + c.code); }
    }
    // 8b. Heads Up rows the fixes added, and every Pro suggestion on screen today (for the pacing report)
    snap = await snapshot(page);
    {
      const pro = await page.evaluate(() => {
        const out = [];
        document.querySelectorAll(".plan-notes li").forEach(li => { const k = (li.className.match(/pn-(\w+)/) || [])[1] || "", acts = [...li.querySelectorAll("[data-act]")].map(b => b.dataset.act);
          if (k === "ftg") out.push(acts.includes("ftg-pro") ? "up:ftg" : "ftg"); if (k === "ws" && acts.includes("ws-open")) out.push("ws"); if (k === "ws" && acts.includes("ws-pro")) out.push("up:ws"); if (k === "finals") out.push(acts.includes("mock-open") ? "finals" : "up:finals"); });
        document.querySelectorAll(".offer-card").forEach(c => out.push("offer:" + (c.dataset.offer || "?")));
        document.querySelectorAll(".pm-btn, [data-moment]").forEach(b => out.push("moment:" + (b.dataset.kind || b.dataset.moment || "?")));
        document.querySelectorAll('#view [data-act="tb-open"]').forEach(() => out.push("moment:teach"));
        return [...new Set(out)];
      }).catch(() => []);
      if (pro.length) log.proSeen.push({d, kinds: pro, urgent: sts.some(x => !x.it.exam && x.appId && x.submitted == null && x.due === d && x.prog < x.it.E)});
      const row = k => snap.notes.find(n => n.k === k);
      const press = async (sel, what) => {
        const loc = page.locator(sel).filter({visible: true}).first();
        let okd = await loc.click({timeout: 2500}).then(() => true, () => false);
        if (!okd) { const why = await page.evaluate(s0 => { const els = [...document.querySelectorAll(s0)]; if (!els.length) return "not in page"; const b = els.find(e => e.offsetParent) || els[0]; const r = b.getBoundingClientRect(), top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !b.offsetParent ? "hidden" : top && !b.contains(top) ? "covered by " + (top.id || top.className || top.tagName) : "not clickable"; }, sel).catch(() => "?");
          fr(d, "a Heads Up or Pro button could not be clicked", what + ": " + why); okd = await page.evaluate(s0 => { const b = [...document.querySelectorAll(s0)].find(e => e.offsetParent) || document.querySelector(s0); if (!b) return false; b.click(); return true; }, sel).catch(() => false); if (!okd) fail(d, what, "button not clickable: " + why); }
        await sleep(400); return okd;
      };
      const ftg = row("ftg");
      if (ftg) {
        const up = ftg.ids.some(x => /^ftg-pro:/.test(x)), cid = (ftg.ids.find(x => /^(fix-grade|ftg-pro):/.test(x)) || "").split(":")[1];
        const want = R() < (up ? 0.25 : 0.25 + 0.5 * p.prof.ai);
        if (want && await press(`.plan-notes [data-act="${up ? "ftg-pro" : "fix-grade"}"][data-id="${cid}"]`, "Heads Up Fix This Grade")) {
          const ds = await dialogs(page), pw = ds.find(x => x.pro);
          if (pw) log.paywalls.push({d, date: T.addDaysIso(start, d), context: up ? "Fix This Grade (Heads Up, Pro)" : "Fix This Grade (Heads Up)", reason: pw.reason, head: pw.head});
          log.proActs.push({d, k: up ? "up:ftg" : "ftg", a: "open", view: ds.map(x => x.head).join(" | ").slice(0, 120)}); rec.acts.push("heads up: fix this grade");
          if (!up && p.courses.some(c => c.id === cid)) ui.fixTried.add(p.courses.find(c => c.id === cid).code);
          await clearDialogs(d, "heads up fix grade");
        } else if (R() < 0.5) { if (await press(`.plan-notes [data-act="ftg-hide"][data-id="${cid}"]`, "Heads Up Fix This Grade Not Now")) log.proActs.push({d, k: up ? "up:ftg" : "ftg", a: "no"}); }
        else log.proActs.push({d, k: up ? "up:ftg" : "ftg", a: "ignore"});
      }
      const wsUp = snap.notes.find(n => n.k === "ws" && n.ids.some(x => /^ws-pro:/.test(x)));
      if (wsUp) {
        const id = (wsUp.ids.find(x => /^ws-pro:/.test(x)) || "").split(":")[1];
        if (R() < 0.3) { if (await press(`.plan-notes [data-act="ws-pro"][data-id="${id}"]`, "Writing Studio Pro")) { const pw = (await dialogs(page)).find(x => x.pro); if (pw) log.paywalls.push({d, date: T.addDaysIso(start, d), context: "Writing Studio (Heads Up, Pro)", reason: pw.reason, head: pw.head}); log.proActs.push({d, k: "up:ws", a: "open"}); await clearDialogs(d, "ws pro"); } }
        else if (R() < 0.5) { if (await press(`.plan-notes [data-act="ws-free-hide"][data-id="${id}"]`, "Writing Studio Not Now")) log.proActs.push({d, k: "up:ws", a: "no"}); }
        else log.proActs.push({d, k: "up:ws", a: "ignore"});
      }
      // finals season (once a term): the free Mock Exam, or Pro once it's spent
      const fin = row("finals");
      if (fin) {
        const up = !fin.ids.some(x => /^mock-open:/.test(x)), k = up ? "up:finals" : "finals", id = (fin.ids.find(x => /^mock-open:/.test(x)) || "").split(":")[1];
        if (R2() < (up ? 0.3 : 0.3 + 0.4 * p.prof.ai)) {
          if (await press(up ? '.plan-notes .pn-finals [data-act="plan-open"]' : `.plan-notes [data-act="mock-open"][data-id="${id}"]`, "Heads Up finals")) {
            await sleep(400); const ds = await dialogs(page), pw = ds.find(x => x.pro);
            if (pw) log.paywalls.push({d, date: T.addDaysIso(start, d), context: up ? "Finals (Heads Up, Pro)" : "Finals: Mock Exam (Heads Up)", reason: pw.reason, head: pw.head});
            log.proActs.push({d, k, a: "open", view: ds.map(x => x.head).join(" | ").slice(0, 120)}); rec.acts.push("heads up: finals");
            await clearDialogs(d, "heads up finals");
          }
        } else if (R2() < 0.5) { if (await press('.plan-notes [data-act="finals-hide"]', "Heads Up finals Not Now")) log.proActs.push({d, k, a: "no"}); }
        else log.proActs.push({d, k, a: "ignore"});
      }
      const owl = row("owl");
      if (owl && !log.owl) {
        const late = (p.prof.openHour || [0, 0])[1] >= 21;
        const id = (owl.ids.find(x => /^owl-move:/.test(x)) || "").split(":")[1];
        if (late && R() < 0.75) { if (await press(`.plan-notes [data-act="owl-move"][data-id="${id}"]`, "night owl move")) { log.owl = {d, a: "move", to: Number(id)}; rec.acts.push("moved end of day"); } }
        else if (await press('.plan-notes [data-act="owl-hide"]', "night owl not now")) log.owl = {d, a: "no"};
      }
      // the Pro buttons in the plan's own rows (Mock Exam, Solve, Record, Teach It Back) and the Quiz Me offer: a student who likes
      // AI tools tries one now and then, which spends free uses and, once they're gone, meets the Pro sheet
      {
        const btns = await page.evaluate(() => [...document.querySelectorAll('#view .pm-btn[data-act="pm-go"], #view [data-act="tb-open"], #view .offer-card [data-act="offer-go"], .plan-notes [data-act="offer-go"]')]
          .filter(b => b.offsetParent).map(b => ({act: b.dataset.act, kind: b.dataset.kind || (b.dataset.act === "tb-open" ? "teach" : "offer"), id: b.dataset.id || ""}))).catch(() => []);
        if (btns.length && R() < 0.15 + 0.35 * p.prof.ai) {
          const b = btns[Math.floor(R() * btns.length)];
          const sel = `[data-act="${b.act}"]${b.id ? `[data-id="${b.id.replace(/"/g, '\\"')}"]` : ""}`;
          if (await press(`#view ${sel}, .plan-notes ${sel}`, "Pro button " + b.kind)) {
            await sleep(500); const ds = await dialogs(page), pw = ds.find(x => x.pro);
            if (pw) log.paywalls.push({d, date: T.addDaysIso(start, d), context: "Pro button: " + b.kind, reason: pw.reason, head: pw.head});
            log.proActs.push({d, k: "moment:" + b.kind, a: pw ? "paywall" : "open", view: ds.map(x => x.head).join(" | ").slice(0, 100)}); rec.acts.push("pro button: " + b.kind);
            await clearDialogs(d, "pro button");
          }
        }
      }
      // a tidy student deals with "How did it go?" now and then: Skip (reflecting is its own flow)
      const wrap = row("wrap");
      if (wrap && R() < p.prof.careful * 0.35) { const id = (wrap.ids.find(x => /^ewr-skip:/.test(x)) || "").split(":")[1]; if (id) await press(`.plan-notes [data-act="ewr-skip"][data-id="${id}"]`, "wrap skip"); }
    }
    snap = await snapshot(page);
    // 9. work: follow the app (Do This Next, then the plan's rows) or the student's own way
    let budget = rec.avail;
    if (p.prof.style === "inconsistent" && R() < 0.3) budget *= 0.2;
    const follow = R() < p.prof.comply;
    rec.follow = follow;
    const chunks = [];
    const plan = snap.plan && snap.plan.ranked ? snap.plan.ranked : [];
    if (follow && snap.nu) {
      const seq = [];
      const nuAlloc = (plan.find(x => x.id === snap.nu.id || x.id === "study:" + snap.nu.id) || {}).a || 0;
      seq.push({id: snap.nu.id, h: nuAlloc || 0.5, nu: true, study: snap.nu.study});
      plan.filter(x => x.a > 0 && x.id !== snap.nu.id && x.id !== "study:" + snap.nu.id).forEach(x => seq.push({id: x.id, h: x.a}));
      for (const s of seq) {
        if (budget < 0.25) break;
        const st = toSt(s.id); if (!st || st.submitted != null && !st.it.exam) continue;
        const h = Math.min(s.h, budget, remOf(st) + (st.it.exam ? 0.5 : 0)); if (h < 0.25) continue;
        chunks.push({st, h: Math.round(h * 4) / 4, appTarget: /^study:/.test(s.id) ? s.id.slice(6) : s.id, nu: !!s.nu, study: !!s.study || /^study:/.test(s.id)}); budget -= h;
      }
      if (budget >= 0.5) T.ownPlan(p, sts, d, budget * 0.6, R).forEach(c => { if (!chunks.some(x => x.st === c.st)) chunks.push({st: c.st, h: c.h, appTarget: c.st.appId, study: !!c.st.it.exam}); });
    } else T.ownPlan(p, sts, d, budget, R).forEach(c => chunks.push({st: c.st, h: c.h, appTarget: c.st.appId, study: !!c.st.it.exam}));
    let focusUsed = false;
    rec.work = [];
    for (const c of chunks) {
      applyWork(d, c.st, c.h);
      const w = {key: c.st.it.key, title: c.st.it.title, h: c.h, logged: false, how: ""};
      if (c.appTarget && c.st.inApp !== "deleted" && R() < p.prof.log) {
        const mins = Math.round(c.h * 60 / 5) * 5;
        if (!focusUsed && R() < p.prof.focus && mins >= 20) {
          focusUsed = true;
          const fm = Math.min(50, mins);
          if (await focusOn(d, c.appTarget, fm, c.study)) { w.logged = true; w.how = "focus " + fm + "m"; c.st.logged += fm / 60; if (mins - fm >= 10 && await logTime(d, c.appTarget, mins - fm)) { w.how += " + log"; c.st.logged += (mins - fm) / 60; } }
        } else if (await logTime(d, c.appTarget, mins)) { w.logged = true; w.how = "log"; c.st.logged += c.h; }
      } else if (c.appTarget) c.st.offH += 0;
      rec.work.push(w);
      // finished: tick it off where it shows
      if (!c.st.it.exam && c.st.completeDay != null && !c.st.markedDone && R() < p.prof.markDone) await markDone(d, c.st);
    }
    // prep sessions due today that the student just covered get ticked
    const studiedEx = new Set(chunks.filter(c => c.st.it.exam).map(c => c.st.appId));
    if (studiedEx.size) {
      const sess = (await appState(page)).tasks.filter(t => t.prepFor && studiedEx.has(t.prepFor) && t.status !== "done" && t.due <= T.addDaysIso(start, d));
      for (const t of sess.slice(0, 2)) { try { await act(page, "toggle", t.id); await sleep(200); await clearDialogs(d, "prep session done"); } catch (e) { fail(d, "prep session done", e); } }
    }
    rec.workedH = r2(chunks.reduce((s, c) => s + c.h, 0)); rec.loggedH = r2(rec.work.filter(w => w.logged).reduce((s, w) => s + w.h, 0));
    rec.toast = await toastText(page);
    const tr = await sink(); if (tr.length) rec.track = tr;
    rec.grades = await appGrades();
    rec.ms = Date.now() - t0;
    log.timing.push({d, ms: rec.ms, loadMs: rec.loadMs});
    log.days.push(rec);
  }

  try {
    for (let d = 0; d <= lastDay; d++) {
      curDay = d;
      surprisesOn(d);
      // does the student open the app today?
      let pOpen = p.prof.open;
      const dueSoon = sts.some(s => s.known && !s.submitted && !s.dropped && s.due - d >= 0 && s.due - d <= 1);
      if ((p.prof.style === "procrastinator" || p.prof.style === "crammer") && dueSoon) pOpen = Math.min(0.95, pOpen + 0.25);
      if (sick(d)) pOpen *= 0.4;
      if (p.prof.style === "inconsistent") { if (R() < 0.3) openStreak = !openStreak; pOpen = openStreak ? Math.min(0.9, pOpen + 0.3) : pOpen * 0.3; }
      const open = !NOAPP && (d === 0 || R() < pOpen);
      if (open) {
        try { await session(d); }
        catch (e) { fail(d, "session", e); log.errors.push({d, kind: "harness", msg: "session failed: " + String(e.message || e).slice(0, 200)}); try { await clearDialogs(d, "after failure"); } catch (x) {} }
      } else {
        // a day without the app: work happens anyway, the student's own way, and none of it is logged
        const chunks = T.ownPlan(p, sts, d, availH(d) * (p.prof.style === "inconsistent" && R() < 0.4 ? 0.2 : 1), R);
        chunks.forEach(c => { applyWork(d, c.st, c.h); c.st.offH += c.h; });
        log.days.push({d, date: T.addDaysIso(start, d), open: false, avail: r2(availH(d)), workedH: r2(chunks.reduce((s, c) => s + c.h, 0)), work: chunks.map(c => ({key: c.st.it.key, title: c.st.it.title, h: c.h}))});
      }
      endOfDay(d);
    }
    // end of the run: the app's grades, against the truth
    const last = await appGrades();
    log.finalAppGrades = last;
  } finally {
    log.truth = sts.map(s => ({key: s.it.key, course: s.it.course, title: s.it.title, type: s.it.type, wt: s.it.wt, E: s.it.E, due: s.due, d0: s.it.d, known: s.it.known, big: s.it.big, surprise: s.it.surprise || null, inApp: s.inApp, appId: s.appId,
      prog: r2(s.prog), studied: r2(s.studied), logged: r2(s.logged), completeDay: s.completeDay, submitted: s.submitted, late: !!s.late, lateDays: s.lateDays, partial: !!s.partial, missed: !!s.missed, score: s.score, returnDay: s.returnDay,
      entered: s.entered, markedDone: s.markedDone, markedDay: s.markedDay, markedFrom: s.markedFrom, dropped: s.dropped, fc: !!s.fc, prepPlan: !!s.prepPlan, wsOffered: s.wsOffered || null, ungraded: !!s.it.ungraded, gradeDrop: s.gradeDrop || 0}));
    log.courses = p.courses.map(c => ({id: c.id, code: c.code, name: c.name, mode: c.mode, cats: c.cats, goal: c.goal}));
    log.profile = p.prof; log.daysSimulated = DAYS;
    try { log.finalState = await appState(page); } catch (e) {}
    await ctx.close().catch(() => {});
  }
  return log;
}

(async () => {
  const all = personas();
  let pick = all;
  const want = process.env.SIM_STUDENTS;
  if (want) pick = /^\d+$/.test(want) ? all.slice(0, Number(want)) : all.filter(p => want.split(",").map(s => s.trim()).includes(p.id));
  await new Promise(r => server.listen(0, "127.0.0.1", r)); const base = "http://127.0.0.1:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const t0 = Date.now(), logs = [];
  console.log(`student-sim: ${pick.length} students, ${DAYS} days each, ${PAR} at a time -> ${OUT}`);
  try {
    const queue = pick.slice();
    await Promise.all(Array.from({length: Math.min(PAR, queue.length)}, async () => {
      while (queue.length) {
        const p = queue.shift(), s0 = Date.now();
        let lg;
        try { lg = await simulate(browser, base, p); }
        catch (e) { lg = {id: p.id, name: p.name, crashed: String(e && e.stack || e).slice(0, 800), days: [], errors: [{kind: "harness", msg: String(e.message || e)}]}; }
        lg.wallMs = Date.now() - s0;
        fs.writeFileSync(path.join(OUT, p.id + ".json"), JSON.stringify(lg, null, 1));
        logs.push(lg);
        const opens = lg.days.filter(x => x.open !== false).length;
        console.log(`  ${p.id.padEnd(8)} ${String(lg.days.length).padStart(3)} days, ${String(opens).padStart(3)} opens, ${Math.round(lg.wallMs / 1000)}s, ${lg.errors.filter(e => e.kind === "pageerror" || e.kind === "console").length} page/console errors${lg.crashed ? " CRASHED: " + lg.crashed.slice(0, 120) : ""}`);
      }
    }));
  } finally { await browser.close(); server.close(); }
  const wall = Date.now() - t0;
  const metrics = report.metrics(logs, {wallMs: wall, days: DAYS, students: pick.length});
  fs.writeFileSync(path.join(OUT, "metrics.json"), JSON.stringify(metrics, null, 1));
  fs.writeFileSync(path.join(OUT, "findings-auto.md"), report.markdown(metrics, logs));
  console.log("\n" + report.summary(metrics));
  // sanity checks, so this works as a regular test
  let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
  ok(logs.length === pick.length && logs.every(l => !l.crashed), `every student was simulated (${logs.length}/${pick.length})`);
  ok(logs.every(l => l.days.length === DAYS), `each student lived all ${DAYS} days`);
  ok(logs.every(l => l.days.some(x => x.open !== false && x.view && x.view.plan && !x.view.plan.err)), "Today's Plan was read on the days the app was open");
  ok(logs.every(l => !l.errors.some(e => e.kind === "harness" && /!= simulated/.test(e.msg))), "the app's today matched the simulated day every time");
  const pe = logs.reduce((s, l) => s + l.errors.filter(e => e.kind === "pageerror").length, 0);
  ok(pe === 0, `no page errors (${pe})`);
  console.log(`\n${n} checks passed in ${Math.round(wall / 1000)}s`);
})().catch(e => { console.error(e); process.exit(1); });
