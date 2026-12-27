// node tests/estimate-sources.e2e.js [shotsDir] (Playwright + Chromium)
// Where a time estimate can start from besides the kind of task:
//   1. the course's workload: the hours a week the student sets on the course page, or what the syllabus says;
//   2. the one-time "How long do these usually take you?" question when a new kind of task is added;
//   3. Class Times (off until app_flags.class_times is true): how long classmates took, from a stand-in server.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, ".."), SHOTS = process.argv[2] || "";
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml"};
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addD = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const DAY = 864e5;
const mk = (id, title, type, due, o) => Object.assign({id, title, courseId: "c1", type, due: due == null ? "" : addD(due), start: addD(-3), hours: null, status: "todo", priority: "med", created: Date.now() - 20 * DAY, checklist: [], history: []}, o || {});
const COURSES = [
  {id: "c1", name: "Calculus I", code: "MATH 101", color: "#3B6FE0", cv: {ou: 48213}, links: [{label: "Canvas", url: "https://canvas.test.edu/courses/48213"}]},
  {id: "c2", name: "Physics", code: "PHYS 201", color: "#D9822B", credits: 4, workload: {src: "syllabus", perItem: {lo: 3, hi: 4, what: "pset"}, quote: "Expect each problem set to take 3-4 hours."}},
  {id: "c3", name: "History", code: "HIS 200", color: "#1E9E74"}];
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };

// The stand-in server for Class Times: classtimes_* functions that behave like supabase-classtimes.sql
function stub(o){
  const DB = {share: false, band: o.band === undefined ? "adult" : o.band, submitted: [], times: o.times || {}};
  window.__CT = DB; window.__calls = [];
  const wait = v => new Promise(r => setTimeout(() => r(v), 10));
  const rpc = {
    classtimes_me() { return {data: {share: DB.share, band: DB.band}}; },
    classtimes_set_share(a) { if (a.p_on && !DB.band) return {error: {message: "SB_AGE_NEEDED: Add your birthday first."}}; DB.share = !!a.p_on; if (!a.p_on) DB.submitted = []; return {data: DB.share}; },
    classtimes_submit(a) { if (!DB.share) return {data: 0}; DB.submitted.push(...a.p_items); return {data: a.p_items.length}; },
    classtimes_lookup(a) { if (!DB.share) return {data: []}; return {data: a.p_items.map(q => DB.times[q.platform + "|" + q.origin + "|" + q.ou + "|" + q.item] ? Object.assign({ref: q.ref}, DB.times[q.platform + "|" + q.origin + "|" + q.ou + "|" + q.item]) : null).filter(Boolean)}; }
  };
  const q = {select() { return q; }, eq() { return q; }, in() { return q; }, order() { return q; }, limit() { return q; }, maybeSingle() { return wait({data: null}); }, then(a, b) { return wait({data: []}).then(a, b); }};
  const client = {from: () => q, rpc: (name, a) => { window.__calls.push([name, a]); return wait(rpc[name] ? rpc[name](a) : {data: null}); },
    channel: name => { const c = {name, on() { return c; }, subscribe() { return c; }}; return c; }, removeChannel() {}};
  window.__sbGroupsStub = {user: {id: "u1", email: "u1@x.com"}, client};
}

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const open = async (seed, o) => {
    o = o || {};
    const ctx = await browser.newContext({viewport: {width: 1280, height: 900}});
    await ctx.addInitScript(([seed]) => { window.__SB_TEST = true; try { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("studyboard:tour", "1");
      localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); } } catch (e) {} },
      [Object.assign({v: 2, courses: COURSES, settings: {capacity: 15, dailyHours: 3}, updated: 1, notes: [], files: [], events: []}, seed)]);
    if (o.stub) await ctx.addInitScript(stub, o.stub);
    const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message));
    await page.goto(base); await page.waitForFunction(() => window.__sbPlan && window.__sbSync && document.querySelector(".focus.plan"), null, {timeout: 20000});
    await page.keyboard.press("Escape"); await page.waitForTimeout(200);
    return {ctx, page};
  };
  const shot = async (page, name, sel) => { if (!SHOTS) return; await page.waitForTimeout(250); const el = sel ? page.locator(sel).first() : null; if (el && await el.count()) await el.screenshot({path: path.join(SHOTS, name + ".png")}); else await page.screenshot({path: path.join(SHOTS, name + ".png")}); };
  const done = async (ctx, page) => { ok(page.errs.length === 0, "no page errors " + page.errs.join("; ")); await ctx.close(); };
  const est = (page, id) => page.evaluate(id => { const t = window.__sbSync.state.tasks[id], E = window.__sbPrior, P = E.priorEstimate(t), L = E.localEstimate(t); return {h: P.h, basis: P.basis, local: L.hours, lbasis: L.basis}; }, id);
  const openCourse = (page, id) => page.evaluate(id => { const B = window.__sbBreakdown; B.ui.tab = "courses"; B.ui.courseId = id; B.render(); }, id);
  try {
    { // 1. Course workload
      const {ctx, page} = await open({tasks: [mk("p1", "Problem Set 3", "Assignment", 5, {courseId: "c3"}), mk("p2", "Problem Set 4", "Assignment", 6, {courseId: "c2"}), mk("e1", "Essay on the Reformation", "Assignment", 8, {courseId: "c3"})]});
      const a = await est(page, "p1"), e0 = await est(page, "e1");
      await openCourse(page, "c3"); await page.waitForSelector("#cWeek");
      ok(/2 hours a week is usual|set the hours it takes you a week/.test(await page.textContent(".c2-pace")), "the course page has an Out of class: hours a week box, with a hint of what's usual");
      await shot(page, "course-time-card", ".c2-pace");
      await page.fill("#cWeek", "14"); await page.dispatchEvent("#cWeek", "change"); await page.waitForTimeout(200);
      ok(await page.evaluate(() => window.__sbSync.state.courses.c3.weekHours) === 14, "14 hours a week is saved on the course");
      const b = await est(page, "p1"), e1 = await est(page, "e1");
      ok(b.h > a.h * 1.3, `a problem set in a 14-hour-a-week course is sized up (${a.h.toFixed(2)}h → ${b.h.toFixed(2)}h)`);
      ok(/takes you about 14h a week out of class/.test(b.basis), "and says why: " + b.basis);
      ok(e1.h > e0.h, "an essay in that course too (writing scales with the course's workload)");
      await page.fill("#cWeek", "3"); await page.dispatchEvent("#cWeek", "change"); await page.waitForTimeout(200);
      ok((await est(page, "p1")).h < a.h, "a light course (3 hours a week) sizes it down");
      await page.fill("#cWeek", ""); await page.dispatchEvent("#cWeek", "change"); await page.waitForTimeout(200);
      ok(!(await page.evaluate(() => "weekHours" in window.__sbSync.state.courses.c3)) && Math.abs((await est(page, "p1")).h - a.h) < 1e-9, "emptying the box goes back to the usual estimate");
      const s = await est(page, "p2");
      ok(Math.abs(s.h - Math.sqrt(12)) < 0.01 && /Your syllabus says 3h to 4h per problem set/.test(s.basis), "a syllabus's hours per problem set are the estimate (" + s.h.toFixed(2) + "h): " + s.basis);
      await openCourse(page, "c2"); await page.waitForSelector(".c2-pace");
      ok(/Your syllabus: "Expect each problem set to take 3-4 hours\."/.test(await page.textContent(".c2-pace")), "the course page quotes the syllabus");
      await shot(page, "course-time-syllabus", ".c2-pace");
      await page.click('[data-act="wl-clear"]'); await page.waitForTimeout(200);
      ok(!(await page.evaluate(() => window.__sbSync.state.courses.c2.workload)) && !/syllabus/.test((await est(page, "p2")).basis), "Not right? drops what the syllabus said");
      const W = await page.evaluate(() => [
        window.__sbPrior.parseWorkload("MATH 221 (4 credits). Students should expect to spend 8-10 hours per week outside of class."),
        window.__sbPrior.parseWorkload("Each lab report typically takes 3 to 5 hours to complete."),
        window.__sbPrior.parseWorkload("This course offers extra credit opportunities. Lectures meet 3 hours per week.")]);
      ok(W[0].credits === 4 && W[0].perWeek.lo === 8 && W[0].perWeek.hi === 10, "the syllabus reader finds credits and hours a week");
      ok(W[1].perItem && W[1].perItem.what === "lab" && W[1].perItem.lo === 3 && W[1].perItem.hi === 5, "and hours per lab report");
      ok(!W[2].credits && !W[2].perWeek, "not 'extra credit', and not the hours the class meets");
      await done(ctx, page);
    }
    { // 2. How long do these usually take you?
      const {ctx, page} = await open({tasks: [mk("r0", "Read chapter 2", "Reading", 9, {courseId: "c1"})]});
      const add = (id, title) => page.evaluate(([id, title]) => { const S = window.__sbSync; S.applyChanges([{kind: "task", id, after: {id, title, courseId: "c3", type: "Assignment", due: "", status: "todo", priority: "med", created: Date.now(), checklist: [], history: []}}], "Added"); }, [id, title]);
      await add("n1", "Lab Report 1"); await page.waitForTimeout(700);
      const q = await page.evaluate(() => { const el = document.getElementById("accChip"); return el && !el.hidden ? el.textContent.replace(/\s+/g, " ") : ""; });
      ok(/How long do lab reports usually take you\?/.test(q), "a new kind of task: the app asks once how long these take you: " + q);
      ok(await page.locator('#accChip [data-act="acc-usual"]').count() === 4, "four times to pick from (plus Not Sure)");
      await shot(page, "usual-chip", "#accChip");
      const before = await est(page, "n1");
      await page.click('#accChip [data-act="acc-usual"][data-v="3"]'); await page.waitForTimeout(300);
      const u = await page.evaluate(() => window.__sbSync.state.settings.accuracy.usual);
      ok(u && u.labrep && u.labrep.r === 2.5, "the answer is saved with the student's settings (synced): " + JSON.stringify(u));
      const after = await est(page, "n1");
      ok(after.local > before.local * 1.4, `estimates for lab reports move toward the answer (${before.local}h → ${after.local}h)`);
      await add("n2", "Lab Report 2"); await page.waitForTimeout(700);
      ok(await page.evaluate(() => { const el = document.getElementById("accChip"); return !el || el.hidden; }), "asked once per kind: not again for the next lab report");
      await done(ctx, page);
    }
    { // 0. The time in the task view: what's left leads, and behind Details one range for the whole task adds up with what's focused and left
      const hist = [0.8, 0.85, 0.9, 0.82, 0.88].map((r, i) => mk("h" + i, "Essay " + i, "Assignment", -10 - i, {hours: 3, focusMin: Math.round(180 * r), status: "done", doneAt: Date.now() - (10 + i) * DAY}));
      const {ctx, page} = await open({tasks: hist.concat([mk("a", "Lab Report 4", "Assignment", 3, {hours: 4, focusMin: 98})])});
      await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "edit-task"; b.dataset.id = "a"; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); });
      await page.waitForSelector("dialog[open]"); await page.waitForTimeout(200);
      const row = page.locator("dialog[open] .occv-rows li", {has: page.locator(".tv-tm")}), txt = async () => (await row.innerText()).replace(/\s+/g, " ").trim();
      const v0 = await txt(); ok(/^About (\d+h(?: \d+m)?|\d+m) left 1h 38m focused so far Details$/.test(v0), "the time left leads, with the time focused under it and the rest closed: " + v0);
      await row.locator("summary").click(); await page.waitForTimeout(150);
      const v = await txt(), T = "(\\d+h(?: \\d+m)?|\\d+m)", m0 = v.match(new RegExp(`Likely Left ${T} to ${T} Whole Task ${T} to ${T} You Set 4h`)), m = m0 && [0, m0[3], m0[4], m0[1], m0[2]];
      ok(!!m && /Focused So Far 1h 38m/.test(v), "Details: the whole task is a range, beside the 4h typed, the time focused and the range left: " + v);
      const H = x => { const a = x.match(/(\d+)h/), b = x.match(/(\d+)m/); return (a ? +a[1] : 0) + (b ? +b[1] / 60 : 0); };
      ok(Math.abs(H(m[1]) - (98 / 60 + H(m[3]))) <= 0.25 && Math.abs(H(m[2]) - (98 / 60 + H(m[4]))) <= 0.25, "and it adds up: focused + left = the whole, at each end (to rounding)");
      await shot(page, "hours-needed-range", "dialog[open]");
      await done(ctx, page);
    }
    { // 3. Class Times: off while the switch is off
      const key = "cv|https://canvas.test.edu|48213|assignment:555";
      const times = {[key]: {n: 6, p25: 90, p50: 120, p75: 150}};
      const seed = {tasks: [mk("c1t", "Homework 5", "Assignment", 4, {cv: {key: "assignment:555"}}), mk("c3t", "Homework 6", "Assignment", 6, {cv: {key: "assignment:556"}}),
        mk("d1", "Homework 4", "Assignment", -3, {cv: {key: "assignment:554"}, status: "done", doneAt: Date.now() - 3 * DAY, actualMin: 95}),
        mk("d2", "Homework 3", "Assignment", -6, {cv: {key: "assignment:553"}, status: "done", doneAt: Date.now() - 6 * DAY, focusMin: 20}),
        mk("h1", "Homework by hand", "Assignment", -2, {status: "done", doneAt: Date.now() - 2 * DAY, actualMin: 60})]};
      const {ctx, page} = await open(seed, {stub: {times}});
      const base0 = await est(page, "c1t");
      await page.evaluate(() => window.SBCT.refresh()); await page.waitForTimeout(150);
      ok(await page.evaluate(() => !window.__calls.some(c => /^classtimes_/.test(c[0]))), "switch off: nothing is sent or asked");
      const menu = () => page.evaluate(async () => { window.__sbSync.menuSheet(); await new Promise(r => setTimeout(r, 150)); const d = document.querySelector("dialog[open]"), t = d ? d.textContent : ""; if (d) d.close(); return t; });
      const m0 = await menu();
      ok(/Account|Settings|Sign/i.test(m0) && !/Class Times/.test(m0), "and nothing in the menu");
      // the switch on (as app_flags.class_times = true would)
      await page.evaluate(() => { window.__sbClassTimesOn = true; return window.SBCT.refresh(); }); await page.waitForTimeout(100);
      ok(await page.evaluate(() => window.__calls.map(c => c[0]).filter(c => /^classtimes_/.test(c)).join(",")) === "classtimes_me", "switch on, sharing off: it only asks whether you share");
      ok((await est(page, "c1t")).basis === base0.basis, "the estimate is unchanged until the student turns it on");
      ok(/Class Times\s*Off: estimates from how long classmates took/.test(await menu()), "the menu offers Class Times once the switch is on");
      await page.evaluate(() => window.SBCT.sheet()); await page.waitForSelector("#ctOn");
      ok(/Give to get/.test(await page.textContent(".ct-sheet")) && /5 or more/.test(await page.textContent(".ct-sheet")), "the sheet says what's shared and that only 5 or more classmates' times show");
      await shot(page, "class-times-sheet", ".ct-sheet");
      await page.click("#ctOn"); await page.waitForFunction(() => window.__calls.some(c => c[0] === "classtimes_lookup"), null, {timeout: 5000}); await page.waitForTimeout(200);
      const sub = await page.evaluate(() => window.__CT.submitted);
      ok(sub.length === 1 && sub[0].minutes === 95 && sub[0].item === "assignment:554" && sub[0].ou === "48213" && sub[0].origin === "https://canvas.test.edu", "sends the logged 95 minutes for the finished homework, by the school site's ids: " + JSON.stringify(sub));
      ok(!JSON.stringify(sub).includes("Homework"), "no title is sent");
      ok(!sub.some(s => s.item === "assignment:553"), "a 20-minute timer on a 2-hour homework isn't a whole time: not sent");
      const look = await page.evaluate(() => window.__calls.filter(c => c[0] === "classtimes_lookup").pop()[1].p_items);
      ok(look.length === 2 && look.every(x => x.platform === "cv" && !x.title), "asks for the class's times on the open homeworks only (2)");
      const c = await est(page, "c1t"), plain = await est(page, "c3t");
      ok(/^6 classmates took about 2h \(most 1h 30m to 2h 30m\)/.test(c.basis), "the estimate says where it came from: " + c.basis);
      ok(Math.abs(c.h - Math.exp((6 * Math.log(2) + 2 * Math.log(base0.h)) / 8)) < 1e-6, `and starts from the class's 2h, pulled a little toward the usual ${base0.h.toFixed(2)}h: ${c.h.toFixed(2)}h`);
      ok(plain.basis === base0.basis.replace("Homework 5", "Homework 6") || !/classmates/.test(plain.basis), "a homework fewer than 5 classmates timed keeps the usual estimate");
      const n0 = await page.evaluate(() => window.__calls.length);
      await page.evaluate(() => window.SBCT.refresh()); await page.waitForTimeout(150);
      ok(await page.evaluate(n0 => !window.__calls.slice(n0).some(c => c[0] === "classtimes_submit" || c[0] === "classtimes_lookup"), n0), "asking again soon after sends nothing new (sent times and fresh look-ups are kept)");
      await page.evaluate(() => window.SBCT.sheet()); await page.waitForSelector("#ctOff");
      await page.click("#ctOff"); await page.waitForTimeout(200);
      ok(await page.evaluate(() => window.__CT.share === false && window.__CT.submitted.length === 0), "Turn Off: the server deletes the times shared");
      ok((await est(page, "c1t")).basis === base0.basis, "and estimates go back to the usual");
      await done(ctx, page);
    }
    { // 3b. No birthday: it can't be turned on
      const {ctx, page} = await open({tasks: [mk("r0", "Read chapter 2", "Reading", 9)]}, {stub: {band: null}});
      await page.evaluate(() => { window.__sbClassTimesOn = true; window.SBUNAME = null; return window.SBCT.refresh(); });
      await page.evaluate(() => window.SBCT.sheet()); await page.waitForSelector("#ctOn"); await page.click("#ctOn"); await page.waitForTimeout(200);
      ok(await page.evaluate(() => window.__CT.share === false), "without a birthday (age group) it stays off");
      await done(ctx, page);
    }
    console.log(`estimate-sources: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
