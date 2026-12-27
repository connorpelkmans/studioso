// Core of tests/workflow-sim.e2e.js: one student's term in the real app, one day at a time, with their workflows.
//
// A workflow is a module in tests/workflow-sim/wf/<id>.js:
//   module.exports = {
//     id: "flashcards",
//     seed(seed, S) {},        // optional: change the day-0 data before the first load (seed = the coursework:v2 object)
//     init: async S => {},     // optional: after the first load on day 0 (e.g. an import)
//     day: async S => {},      // on every day the student opens the app, after the core's own steps (S.d is the day)
//     offDay(S) {},            // optional: a day the app isn't opened (no page access; S.d is the day)
//     end: async S => {},      // optional: once, on the last day, with the app open
//     summary(S) { return {} } // optional: numbers for the report (how well the workflow worked for this student)
//   };
// S (the student context) is documented on makeContext() below. Findings go through S.finding(), never thrown.
"use strict";
const http = require("http"), fs = require("fs"), path = require("path");
const T = require("../student-sim/truth");

const ROOT = path.join(__dirname, "..", "..");
const WF_DIR = path.join(__dirname, "wf");
const COLORS = ["#3B6FE0", "#E0563B", "#2E9E6A", "#8A4FD6", "#D69A2E", "#2BA3B5"];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const r2 = x => Math.round(x * 100) / 100;
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".woff": "font/woff", ".wasm": "application/wasm", ".mp3": "audio/mpeg", ".jpg": "image/jpeg", ".gif": "image/gif", ".pdf": "application/pdf", ".txt": "text/plain"};

function startServer(){
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
    const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
    res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => server.listen(0, "127.0.0.1", () => r({server, base: "http://127.0.0.1:" + server.address().port + "/"})));
}

function loadWorkflow(id){
  const f = path.join(WF_DIR, id + ".js");
  if (!fs.existsSync(f)) return null;
  delete require.cache[require.resolve(f)];
  return require(f);
}

/* ---------- a fake Gemini: answers every request with JSON shaped like its responseSchema ---------- */
// Workflows can register their own answers: S.ai.on(/regex on the prompt/, (prompt, body) => object|string|{status, error}).
function synth(schema, name, ctx, depth){
  depth = depth || 0;
  if (!schema || depth > 6) return "Sample";
  const t = String(schema.type || "").toUpperCase();
  if (schema.enum && schema.enum.length) return schema.enum[0];
  if (t === "OBJECT") { const o = {}; Object.entries(schema.properties || {}).forEach(([k, v]) => { o[k] = synth(v, k, ctx, depth + 1); }); return o; }
  if (t === "ARRAY") { const n = /card|question|item|step|topic|task|event|term|milestone/i.test(name || "") ? 4 : 2; return Array.from({length: n}, (_, i) => synth(schema.items, (name || "") + "#" + i, ctx, depth + 1)); }
  if (t === "NUMBER" || t === "INTEGER") return /conf|score|prob/i.test(name || "") ? 0.8 : /hour|h$/i.test(name || "") ? 2 : /page/i.test(name || "") ? 1 : 1;
  if (t === "BOOLEAN") return false;
  const n = String(name || "").toLowerCase(), i = (/#(\d+)/.exec(n) || [0, 0])[1];
  if (/date|due|day/.test(n)) return ctx.isoPlus(7 + Number(i));
  if (/time/.test(n)) return "23:59";
  if (/correct|answer/.test(n)) return "Option A";
  if (/option|choice/.test(n)) return "Option " + "ABCD"[Number(i) % 4];
  if (/front|term|question|q$/.test(n)) return `Sample question ${Number(i) + 1} about ${ctx.topic || "this topic"}`;
  if (/back|definition|explan/.test(n)) return `Sample answer ${Number(i) + 1}`;
  if (/title|name|step/.test(n)) return `Sample ${n.replace(/#.*/, "")} ${Number(i) + 1}`;
  return `Sample ${n.replace(/#.*/, "") || "text"} ${Number(i) + 1}`;
}

/* ---------- the browser side ---------- */
const actIn = (page, a, id, extra) => page.evaluate(([a, i, x]) => { const b = document.createElement("button"); b.dataset.act = a; if (i) b.dataset.id = i; x && Object.entries(x).forEach(([k, v]) => { b.dataset[k] = v; }); b.style.display = "none"; document.body.appendChild(b); b.click(); b.remove(); }, [a, id || "", extra || null]);
const dialogsIn = page => page.evaluate(() => [...document.querySelectorAll("dialog[open]")].map(d => {
  const h = d.querySelector("h2, h1, .sheet-head, .al-title, .qod-eyebrow");
  return {id: d.id || "", head: h ? h.innerText.replace(/\s+/g, " ").trim().slice(0, 80) : "", text: (d.innerText || "").replace(/\s+/g, " ").trim().slice(0, 300), pro: !!d.querySelector(".plan-sheet"), aiPro: !!d.querySelector(".ai-pro-first")};
}));
const toastIn = page => page.evaluate(() => { const t = document.querySelector("#toast"); return t && t.classList.contains("show") ? t.innerText.replace(/\s+/g, " ").trim().slice(0, 200) : ""; });

/* ---------- one student ---------- */
async function simulateStudent(browser, base, p, opts){
  const DAYS = opts.days, OUT = opts.out, start = p.start;
  const R = T.rng("wsim:" + p.id);
  const log = {id: p.id, name: p.name, blurb: p.blurb, device: p.device, plan: p.plan, workflows: p.workflows, start, days: [], findings: [], metrics: {}, journal: [], errors: [], actionsFailed: [], blockedHosts: {}, ai: {calls: 0, byFeature: {}}, missingWorkflows: []};
  const wfs = p.workflows.map(id => ({id, m: loadWorkflow(id)}));
  wfs.filter(w => !w.m).forEach(w => log.missingWorkflows.push(w.id));
  const live = wfs.filter(w => w.m);
  const courseByCode = new Map(p.courses.map(c => [c.code, c]));

  // the truth: every item and what happens to it off the app
  const sts = p.items.map(it => ({it, key: it.key, due: it.d, appId: null, inApp: null, done: false, doneDay: null, late: false, missed: false, score: null, returnDay: null, markedDone: false, entered: false}));
  const byKey = new Map(sts.map(s => [s.key, s]));
  sts.forEach(s => {
    const lateRoll = R(), dil = p.prof.diligence;
    if (s.it.exam) { s.doneDay = s.due; }
    else if (lateRoll < dil) { s.doneDay = Math.max(0, s.due - Math.floor(R() * 3)); }
    else if (lateRoll < dil + (1 - dil) * 0.7) { s.doneDay = s.due + 1 + Math.floor(R() * 3); s.late = true; }
    else { s.doneDay = null; s.missed = true; }
    const q = Math.max(0.3, Math.min(1, p.prof.ability + (R() - 0.5) * 0.16 - (s.late ? 0.1 : 0)));
    s.score = s.missed ? 0 : Math.round(q * 1000) / 10;
    s.returnDay = s.missed ? s.due + 7 : (s.doneDay != null ? Math.max(s.doneDay, s.due) : s.due) + 5 + Math.floor(R() * 5);
  });
  const surprises = (p.surprises || []).map(s => Object.assign({}, s));

  // day-0 data
  const seedMode = p.seedMode || "syllabus";
  const seed = {v: 2, updated: 1, notes: [], decks: [], files: [], events: [], tasks: [],
    settings: Object.assign({dailyHours: p.prof.stated, grades: {prompt: true}}, p.ai ? {ai: {provider: "gemini", model: "auto", ownKey: true}} : {}),
    courses: seedMode === "empty" ? [] : p.courses.map((c, i) => {
      const days = (c.meet[0] || []).map(k => k % 7), g = {};
      if (c.mode === "cats") g.cats = Object.entries(c.cats).map(([k, v]) => ({cat: v[1] === "Final" ? "Exam" : v[1], name: k, w: v[0], by: "eq"})).filter(x => x.w > 0);
      if (c.goal) g.goal = c.goal;
      return Object.assign({id: c.id, name: c.name, code: c.code, color: COLORS[i % COLORS.length], meetings: days.length ? [{id: c.id + "m", kind: "Lecture", days, start: c.meet[1], end: c.meet[2]}] : [], links: [], classDates: {from: start, until: T.addDaysIso(start, 7 * 15 - 1)}}, Object.keys(g).length ? {grading: g} : {});
    })};
  if (seedMode === "syllabus") {
    sts.filter(s => s.it.known === "syl").forEach((s, k) => {
      const c = courseByCode.get(s.it.course);
      s.appId = "t-" + s.key; s.inApp = "seeded";
      seed.tasks.push({id: s.appId, title: s.it.title, courseId: c.id, type: s.it.type, due: T.addDaysIso(start, s.it.d), time: s.it.time || "", start: "", priority: "med", status: "todo", notes: "", hours: null,
        weight: c.mode === "items" && s.it.wt > 0 ? s.it.wt : null, checklist: [], pct: 0, dependsOn: [], history: [], created: 1 + k, order: 10 * (k + 1)});
    });
  }

  // the context every workflow gets
  const store = {};
  const ai = {handlers: [], calls: []};
  const ctxObj = {isoPlus: n => T.addDaysIso(start, S.d + n), topic: ""};
  const S = {
    p, R, log, sts, byKey, courseByCode, start, DAYS, OUT, d: 0, hour: 0, page: null, ctx: null, open: false,
    iso: d => T.addDaysIso(start, d == null ? S.d : d),
    dow: d => T.isoDow(start, d == null ? S.d : d),          // 1 Mon .. 7 Sun
    at: (d, h) => new Date(Date.parse(T.addDaysIso(start, d) + "T00:00:00Z") + Math.round(h * 60) * 60000),
    sleep, r2,
    store: id => store[id] || (store[id] = {}),
    wfp: id => (p.wfp && p.wfp[id]) || {},
    // findings: kind = bug | missing | integration | usefulness | ux | perf | a11y. sev = 1 (minor) .. 3 (blocks the workflow)
    finding(wf, kind, sev, title, detail, evidence){
      const key = wf + "|" + title;
      const f = log.findings.find(x => x.key === key);
      if (f) { f.count++; f.lastDay = S.d; return f; }
      const nf = {key, wf, kind, sev, title, detail: detail || "", evidence: evidence || null, firstDay: S.d, lastDay: S.d, date: S.iso(), count: 1};
      log.findings.push(nf); return nf;
    },
    metric(wf, k, v, how){ const m = log.metrics[wf] || (log.metrics[wf] = {}); if (how === "max") m[k] = Math.max(m[k] || 0, v); else if (how === "set") m[k] = v; else if (how === "push") (m[k] = m[k] || []).push(v); else m[k] = (m[k] || 0) + (v == null ? 1 : v); },
    // the student's diary: what they did and how it felt
    journal(wf, text){ log.journal.push({d: S.d, date: S.iso(), wf, text}); },
    fail(wf, what, e){ log.actionsFailed.push({d: S.d, wf, what, err: String(e && e.message || e).slice(0, 300)}); },
    // page helpers
    act: (a, id, extra) => actIn(S.page, a, id, extra),
    dialogs: () => dialogsIn(S.page),
    toast: () => toastIn(S.page),
    // run fn(A) in the page, where A = {state, ui, render, dlg, undoLast, toast} (window.__sbApp)
    app: (fn, arg) => S.page.evaluate(([src, a]) => { const A = window.__sbApp; return (0, eval)("(" + src + ")")(A, a); }, [fn.toString(), arg === undefined ? null : arg]),
    state: () => S.page.evaluate(() => JSON.parse(JSON.stringify(window.__sbApp.state))),
    // click something a student can see; if it's hidden or covered, record it and fall back to a script click
    async click(sel, wf, what){
      const loc = S.page.locator(sel).filter({visible: true}).first();
      if (await loc.click({timeout: 2500}).then(() => true, () => false)) { await sleep(250); return true; }
      const why = await S.page.evaluate(s0 => { const els = [...document.querySelectorAll(s0)]; if (!els.length) return "not in page"; const b = els.find(e => e.offsetParent) || els[0]; const r = b.getBoundingClientRect(), top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !b.offsetParent ? "hidden" : top && !b.contains(top) ? "covered by " + (top.id || String(top.className).slice(0, 40) || top.tagName) : "not clickable"; }, sel).catch(() => "?");
      if (why === "not in page") return false;
      S.finding(wf || "core", "ux", 1, `${what || sel}: a button a student needs can't be clicked`, why);
      const ok = await S.page.evaluate(s0 => { const b = [...document.querySelectorAll(s0)].find(e => e.offsetParent) || document.querySelector(s0); if (!b) return false; b.click(); return true; }, sel).catch(() => false);
      await sleep(250); return ok;
    },
    // close every pop-up the way a student would (Escape, then force); returns what was open
    async clear(why){
      const seen = [];
      for (let i = 0; i < 3; i++) {
        const ds = await S.dialogs(); if (!ds.length) break;
        seen.push(...ds.map(x => x.head || x.id));
        await S.page.keyboard.press("Escape").catch(() => {}); await sleep(150);
        if (i === 2) { const left = await S.dialogs(); if (left.length) { S.finding("core", "ux", 1, "a pop-up would not close with Escape", left.map(x => x.head || x.id).join(" | ") + " (" + why + ")"); await S.page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(x => x.close())).catch(() => {}); } }
      }
      return seen;
    },
    shot: async name => { try { const f = path.join(OUT, "shots", `${p.id}-d${S.d}-${name}.png`); fs.mkdirSync(path.dirname(f), {recursive: true}); await S.page.screenshot({path: f}); return f; } catch (e) { return null; } },
    // tasks in the app right now
    tasks: () => S.page.evaluate(() => Object.values(window.__sbApp.state.tasks || {}).map(t => ({id: t.id, title: t.title, type: t.type, due: t.due, time: t.time, courseId: t.courseId, status: t.status, weight: t.weight, hours: t.hours, prepFor: t.prepFor || "", pages: t.pages || null, focusMin: t.focusMin || 0, mark: t.mark == null ? null : t.mark}))),
    // type a sentence into the quick-add bar; returns the tasks it made
    async quickAdd(phrase, wf){
      const before = new Set((await S.tasks()).map(t => t.id));
      try {
        const has = await S.page.locator("#qaIn").count();
        if (!has) { S.finding(wf || "core", "ux", 2, "the quick-add bar isn't on the page", "#qaIn missing on " + p.device); return []; }
        await S.page.fill("#qaIn", phrase); await S.page.press("#qaIn", "Enter"); await sleep(650);
        if (await S.page.locator(".qa-item").count()) { await S.page.click("#qaAddBtn").catch(() => {}); await sleep(450); }
        const ds = await S.dialogs();
        if (ds.some(x => /Where Is It Taken/i.test(x.head + x.text))) { await S.page.click('dialog[open] [data-rx="no"]').catch(() => {}); await sleep(250); }
      } catch (e) { S.fail(wf || "core", "quick add: " + phrase, e); }
      await S.clear("quick add");
      return (await S.tasks()).filter(t => !before.has(t.id) && !t.prepFor);
    },
    ai: {on: (re, fn) => ai.handlers.push({re, fn}), calls: ai.calls},
    // the item that matches an app task (by id, or by title for tasks the student added themselves)
    stOf: id => sts.find(s => s.appId === id) || null,
    courseId: code => (courseByCode.get(code) || {}).id,
  };

  // browser
  const ctx = await browser.newContext({viewport: p.device === "phone" ? {width: 390, height: 844} : {width: 1366, height: 900}, isMobile: p.device === "phone", hasTouch: p.device === "phone", timezoneId: "UTC", locale: "en-US", serviceWorkers: "block", acceptDownloads: true});
  await ctx.route(/generativelanguage\.googleapis\.com/, route => {
    let body = {}; try { body = JSON.parse(route.request().postData() || "{}"); } catch (e) {}
    const prompt = [((body.systemInstruction || {}).parts || []).map(x => x.text || "").join("\n"), ...(body.contents || []).flatMap(c => c.parts || []).map(x => x.text || "")].join("\n");
    log.ai.calls++;
    const rec = {d: S.d, len: prompt.length, head: prompt.slice(0, 160).replace(/\s+/g, " ")}; ai.calls.push(rec);
    let out = null;
    for (const h of ai.handlers) if (h.re.test(prompt)) { try { out = h.fn(prompt, body); } catch (e) { out = null; } if (out != null) break; }
    if (out && out.status) return route.fulfill({status: out.status, contentType: "application/json", body: JSON.stringify({error: {code: out.status, message: out.error || "error"}})});
    if (out == null) { const sc = body.generationConfig && body.generationConfig.responseSchema; out = sc ? synth(sc, "", ctxObj) : {answer: "Okay."}; rec.synth = true; }
    const text = typeof out === "string" ? out : JSON.stringify(out);
    route.fulfill({status: 200, contentType: "application/json", body: JSON.stringify({candidates: [{content: {parts: [{text}]}, finishReason: "STOP"}]})});
  });
  await ctx.route(url => { const u = url.toString(); return !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(u) && !/generativelanguage\.googleapis\.com/.test(u); }, route => { let h = "?"; try { h = new URL(route.request().url()).hostname; } catch (e) {} log.blockedHosts[h] = (log.blockedHosts[h] || 0) + 1; return route.fulfill({status: 503, body: ""}); });
  await ctx.routeWebSocket(/./, ws => ws.close());
  for (const w of live) if (w.m.seed) { try { w.m.seed(seed, S); } catch (e) { S.fail(w.id, "seed", e); } }
  const init = {seed: JSON.stringify(seed), ai: !!p.ai, minor: !!p.minor, extraLs: p.localStorage || {}};
  await ctx.addInitScript(o => {
    window.__SB_TEST = true; window.__sbTrackSink = window.__sbTrackSink || [];
    if (o.ai) { window.__SB_ADULT = true; window.__SB_OWN_KEYS = true; }
    try { if (!localStorage.getItem("coursework:v2")) {
      localStorage.setItem("coursework:v2", o.seed); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:sb", JSON.stringify("local"));
      if (o.ai) { localStorage.setItem("studyboard:aiKeys", JSON.stringify({gemini: "AIzaTESTTESTTESTTESTTESTTEST12345"})); localStorage.setItem("studyboard:aiConsent", JSON.stringify({gemini: {v: 1, at: 1}})); }
      Object.entries(o.extraLs).forEach(([k, v]) => localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v)));
    } } catch (e) {}
  }, init);
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  S.page = page; S.ctx = ctx;
  page.on("pageerror", e => log.errors.push({d: S.d, kind: "pageerror", msg: String(e.message).slice(0, 300), stack: String(e.stack || "").slice(0, 600)}));
  page.on("console", m => { if (m.type() === "error") { const t = m.text(); log.errors.push({d: S.d, kind: /Failed to load resource|ERR_|503/.test(t) ? "network" : "console", msg: t.slice(0, 300)}); } });
  page.on("dialog", dg => { log.errors.push({d: S.d, kind: "native-dialog", msg: dg.type() + ": " + dg.message().slice(0, 200)}); dg.accept().catch(() => {}); });
  let installed = false;

  async function openApp(d, hr){
    const when = S.at(d, hr);
    if (!installed) { await page.clock.install({time: when}); installed = true; await page.goto(base); }
    else { await page.clock.setSystemTime(when); await page.reload(); }
    await page.waitForFunction(() => window.__sbApp && window.__sbPlan && document.querySelector("#view"), null, {timeout: 60000});
    const proNow = p.plan === "pro" || (p.plan === "trial" && d < (p.trialDays || 14));
    if (proNow) await page.evaluate(() => { const P = window.__sbPlanObj && window.__sbPlanObj(); if (P) { P.isPro = () => true; P.takeRun = async () => true; P.runsLeft = () => Infinity; P.freeLabel = () => ""; } try { window.__sbApp.render(); } catch (e) {} });
    await sleep(450);
    const appToday = await page.evaluate(() => window.__sbHaptic ? __sbHaptic.today() : "");
    if (appToday && appToday !== S.iso(d)) log.errors.push({d, kind: "harness", msg: `app today ${appToday} != simulated ${S.iso(d)}`});
  }
  S.reopen = async hr => { await openApp(S.d, hr == null ? S.hour : hr); };

  /* --- the core's own steps on an open: newly announced work, ticks, a moved exam --- */
  async function coreSteps(d, rec){
    // 1. newly announced items (known: N days before due) -> quick add, unless a workflow brings them in (S.store("core").announceBy)
    const by = S.store("core").announceBy;
    const fresh = sts.filter(s => !s.appId && !s.inApp && typeof s.it.known === "number" && s.due - s.it.known <= d && s.due >= d);
    if (!by) for (const s of fresh.slice(0, 4)) {
      const phrase = (s.it.phrase || `${(courseByCode.get(s.it.course) || {}).nick || s.it.course} ${s.it.title} due DAY`).replace("DAY", T.dayPhrase(R, start, d, s.due));
      const made = await S.quickAdd(phrase, "core");
      if (made.length) { s.appId = made[0].id; s.inApp = "added"; rec.acts.push("added: " + phrase); }
      else { s.inApp = "failed"; S.finding("core", "bug", 2, "a quick-add sentence made no task", phrase); }
    }
    // 2. surprises: a moved exam
    for (const sp of surprises.filter(x => x.d <= d && !x.done)) {
      sp.done = true;
      if (sp.kind === "move") { const s = sts.find(x => x.it.course === sp.course && x.it.title === sp.title); if (s) { s.due += sp.by; s.doneDay = s.due; s.returnDay += sp.by; if (s.appId) { try { await S.act("edit-task", s.appId, {edit: "1"}); await sleep(350); await page.fill("dialog[open] input[name=due]", S.iso(s.due)); await page.click("dialog[open] [data-submit]"); await sleep(300); rec.acts.push("moved: " + sp.title); } catch (e) { S.fail("core", "move exam", e); } await S.clear("move exam"); } } }
    }
    // 3. tick off what got done since the last open
    const toTick = sts.filter(s => s.appId && !s.markedDone && s.doneDay != null && s.doneDay <= d && !s.it.exam);
    for (const s of toTick) {
      if (R() > p.prof.markDone) continue;
      const t = (await S.tasks()).find(x => x.id === s.appId);
      if (!t) continue;
      if (t.status !== "done") { try { await S.act("toggle", s.appId); await sleep(180); } catch (e) { S.fail("core", "toggle", e); } }
      s.markedDone = true; s.markedDay = d;
      const ds = await S.dialogs();
      if (ds.length) { rec.popups.push(...ds.map(x => "after tick: " + (x.head || x.id))); await S.clear("after tick"); }
    }
    // exams and quizzes: ticked the day after
    for (const s of sts.filter(x => x.appId && x.it.exam && !x.markedDone && x.due < d)) { if (R() < p.prof.markDone) { try { await S.act("toggle", s.appId); await sleep(150); } catch (e) {} s.markedDone = true; await S.clear("after exam tick"); } }
  }

  try {
    let curOpenStreak = true;
    for (let d = 0; d < DAYS; d++) {
      S.d = d; S.open = false;
      let pOpen = p.prof.open;
      const away = (p.away || []).includes(d);
      if (away) pOpen *= 0.3;
      if (p.prof.bursty) { if (R() < 0.25) curOpenStreak = !curOpenStreak; const dueSoon = sts.some(s => !s.done && s.due - d >= 0 && s.due - d <= 1); pOpen = curOpenStreak ? Math.min(0.9, pOpen + 0.35) : pOpen * 0.3; if (dueSoon) pOpen = Math.min(0.95, pOpen + 0.3); }
      const opens = d === 0 || d === DAYS - 1 || R() < pOpen;
      sts.forEach(s => { if (s.doneDay != null && s.doneDay <= d) s.done = true; });
      if (!opens) {
        for (const w of live) if (w.m.offDay) { try { w.m.offDay(S); } catch (e) { S.fail(w.id, "offDay", e); } }
        log.days.push({d, date: S.iso(), open: false});
        continue;
      }
      const t0 = Date.now(), hr = p.prof.openHour[0] + R() * Math.max(0.5, p.prof.openHour[1] - p.prof.openHour[0]);
      S.hour = Math.min(23.9, hr); S.open = true;
      const rec = {d, date: S.iso(), dow: S.dow(), hour: r2(S.hour), open: true, popups: [], acts: [], wf: {}};
      try {
        await openApp(d, S.hour);
        rec.popups.push(...(await S.clear("on open")));
        await coreSteps(d, rec);
        if (d === 0) for (const w of live) if (w.m.init) { const t1 = Date.now(); try { await w.m.init(S); } catch (e) { S.fail(w.id, "init", e); } await S.clear(w.id + " init"); rec.wf[w.id + ":init"] = Date.now() - t1; }
        for (const w of live) {
          const t1 = Date.now();
          try { await w.m.day(S); } catch (e) { S.fail(w.id, "day", e); }
          const left = await S.clear(w.id + " day").catch(() => []);
          if (left.length) rec.popups.push(...left.map(x => w.id + " left open: " + x));
          rec.wf[w.id] = Date.now() - t1;
        }
        if (d === DAYS - 1) for (const w of live) if (w.m.end) { try { await w.m.end(S); } catch (e) { S.fail(w.id, "end", e); } await S.clear(w.id + " end").catch(() => {}); }
      } catch (e) { S.fail("core", "session", e); log.errors.push({d, kind: "harness", msg: "session failed: " + String(e.message || e).slice(0, 300)}); await S.clear("after failure").catch(() => {}); }
      rec.ms = Date.now() - t0;
      log.days.push(rec);
    }
  } finally {
    for (const w of live) if (w.m.summary) { try { log.metrics[w.id] = Object.assign(log.metrics[w.id] || {}, w.m.summary(S) || {}); } catch (e) { S.fail(w.id, "summary", e); } }
    log.truth = sts.map(s => ({key: s.key, course: s.it.course, title: s.it.title, type: s.it.type, wt: s.it.wt, due: s.due, known: s.it.known, appId: s.appId, inApp: s.inApp, doneDay: s.doneDay, late: s.late, missed: s.missed, score: s.score, markedDone: s.markedDone, entered: s.entered}));
    try { const st = await S.state(); log.finalCounts = {tasks: Object.keys(st.tasks || {}).length, notes: (st.notes || []).length, decks: Object.keys(st.decks || {}).length || (st.decks || []).length, files: (st.files || []).length, events: (st.events || []).length, courses: Object.keys(st.courses || {}).length}; } catch (e) {}
    await ctx.close().catch(() => {});
  }
  return log;
}

module.exports = {startServer, simulateStudent, loadWorkflow, synth, sleep, r2, ROOT, WF_DIR};
