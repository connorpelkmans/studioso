// node tests/grades-buttons-phone.e2e.js
// Grades and Courses on a phone: the page's buttons (Coach, Term Recap, Print, Options) all fit on one line at every phone width, for
// free and Pro, taking short names and then icons as the room runs out. Each keeps its name for screen readers.
const path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const day = k => { const d = new Date(); d.setDate(d.getDate() + k); return d.toISOString().slice(0, 10); };
const SEED = {v: 2, updated: 1, settings: {recapLast: {name: "Fall", from: day(-110), to: day(-5)}}, notes: [], files: [], events: [], decks: [],
  courses: [{id: "c1", name: "Biology", code: "BIOL 260", color: "#1E9E74"}],
  tasks: [{id: "1", title: "Midterm", courseId: "c1", type: "Exam", due: day(-20), start: day(-30), status: "done", priority: "med", weight: 30, created: 1, mark: {got: 81, outOf: 100}},
    {id: "2", title: "Final", courseId: "c1", type: "Exam", due: day(20), start: day(1), status: "todo", priority: "med", weight: 40, created: 2}]};
(async () => {
  const browser = await chromium.launch({executablePath}), errs = [];
  try {
    const ctx = await browser.newContext({viewport: {width: 402, height: 874}, isMobile: true, hasTouch: true, deviceScaleFactor: 2});
    await ctx.addInitScript(seed => { try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:tour", "done"); localStorage.setItem("coursework:v2", JSON.stringify(seed)); } } catch (e) {} }, SEED);
    const page = await ctx.newPage(); page.on("pageerror", e => errs.push(e.message));
    await page.goto("file://" + path.join(__dirname, "..", "index.html")); await page.waitForTimeout(1500);
    await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    await page.evaluate(() => document.querySelector('nav.tabs [data-tab="courses"]').click()); await page.waitForTimeout(500);
    for (const view of ["courses", "grades"]) {
      if (view === "grades") { await page.evaluate(() => document.querySelector('[data-act="cf-view"][data-id="grades"]').click()); await page.waitForTimeout(600); }
      for (const width of [320, 360, 375, 390, 402, 430]) {
        await page.setViewportSize({width, height: 874}); await page.waitForTimeout(250);
        const g = await page.evaluate(() => { const r = document.querySelector('#view [data-act="pro-recap-open"]').parentElement;
          return {w: innerWidth, b: [...r.children].filter(c => c.matches(".btn") && c.getClientRects().length).map(b => { const q = b.getBoundingClientRect(); return {l: q.left, r: q.right, h: q.height, w: q.width, mid: Math.round(q.top + q.height / 2), act: b.dataset.act, name: b.getAttribute("aria-label") || b.innerText.trim(), seen: b.innerText.replace(/\s+/g, " ").trim()}; })}; });
        if (process.env.SHOT) await page.screenshot({path: `${process.env.SHOT}/${view}-${width}.png`, clip: {x: 0, y: 0, width, height: 260}});
        const line = g.b.map(b => b.seen || "(" + b.name + ")").join(" | ");
        ok(g.b.every(b => b.l >= 0 && b.r <= g.w) && g.b.every((b, i) => !i || b.l >= g.b[i - 1].r), `${view} ${width}px: every button is on the screen, none over another: ${line}`);
        ok(Math.max(...g.b.map(b => b.mid)) - Math.min(...g.b.map(b => b.mid)) <= 2 && g.b.every(b => b.h >= 38 && b.w >= 38 && b.name), `${view} ${width}px: one line, big enough to tap, each with a name`);
        if (view === "grades") ok(["pro-coach-grades", "pro-recap-open", "pro-pr-open", "gp-opts"].every(a => g.b.some(b => b.act === a)), `grades ${width}px: all four are there`);
        if (view === "grades") { const by = a => g.b.find(b => b.act === a);
          ok(by("gp-opts").w <= 44 && by("pro-pr-open").w <= 44 && !/Options/.test(by("gp-opts").seen) && /Options/.test(by("gp-opts").name), `grades ${width}px: Options and Print are icons, still named for screen readers`);
          ok(by("pro-coach-grades").l <= 18 && g.b.every(b => b.act === "pro-coach-grades" || b.l > by("pro-coach-grades").r) && by("gp-opts").r >= g.w - 18, `grades ${width}px: Coach is at the left edge, Options at the right`); }
      }
    }
    ok(!errs.length, "no page errors" + (errs.length ? ": " + errs.join(" | ") : ""));
    console.log("grades-buttons-phone.e2e: " + n + " checks passed");
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
