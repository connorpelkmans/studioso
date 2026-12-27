// Crunch Forecast, as tuned against the workflow sim:
//  1. over your study time most weeks: said once above the weeks, no week shouts Crunch, and Change Study Hours goes to the setting
//  2. pulling work forward says what it did to the week (lighter, or still heavy)
const path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const FILE = "file://" + path.join(__dirname, "..", "index.html");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const NOW = new Date(2027, 2, 1, 9, 0, 0);   // Monday 1 March 2027
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const plus = k => { const d = new Date(NOW); d.setDate(d.getDate() + k); return iso(d); };
const T = (id, title, type, due, hours, o) => Object.assign({id, title, courseId: "hist", type, start: "", due, time: "", priority: "med", status: "todo", notes: "", hours, checklist: [], pct: 0, dependsOn: [], history: [], created: 1, order: 10}, o || {});
const seedOf = (tasks, dh) => ({v: 2, updated: 1, files: [], events: [], notes: [], decks: [], tasks,
  courses: [{id: "hist", name: "Modern History", code: "HIST 210", color: "#3B6FE0"}], settings: {dailyHours: dh}});

async function open(browser, seed){
  const ctx = await browser.newContext({viewport: {width: 1280, height: 900}});
  await ctx.clock.install({time: NOW});
  await ctx.addInitScript(s => {
    window.__SB_TEST = true;
    try { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("coursework:v2", JSON.stringify(s)); } } catch (e) {}
  }, seed);
  const page = await ctx.newPage(), errs = [];
  page.on("pageerror", e => errs.push(e.message));
  await page.goto(FILE);
  await page.waitForFunction(() => window.__sbSync && window.SBCRUNCH);
  await page.evaluate(() => { const S = window.__sbSync; S.ui.tab = "crunch"; S.render(); });
  await page.waitForSelector(".cr");
  return {ctx, page, errs};
}

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    // 1. eight weeks of 30 hours of work against 2 hours a day
    {
      const tasks = []; for (let k = 0; k < 8; k++) tasks.push(T("p" + k, `Problem Set ${k + 1}`, "Assignment", plus(3 + k * 7), k === 5 ? 60 : 30, {start: plus(-3 + k * 7)}));
      const {ctx, page, errs} = await open(browser, seedOf(tasks, 2));
      const m = await page.evaluate(() => { const M = window.SBCRUNCH.model(); return {over: M.overload, lv: M.weeks.filter(w => !w.past && w.demand > 0.25).map(w => [w.level, w.ownLevel])}; });
      ok(m.over && m.over.weeks >= 4, "the model finds you over your study time most weeks: " + JSON.stringify(m.over));
      ok(!m.lv.some(x => x[0] === "crunch") && m.lv.filter(x => x[0] === "busy").length >= 4, "weeks are ranked against the usual week, none shouts Crunch: " + m.lv.map(x => x[0]).join(","));
      const note = (await page.textContent(".cr-over")).replace(/\s+/g, " ");
      ok(/You're over your study time most weeks: \d of the next \d, at about [\d.]+× your study time in a usual week\. Raise your daily study hours or drop something/.test(note), "said once, above the weeks: " + note.slice(0, 120));
      ok(await page.locator(".cr-over").count() === 1, "just once");
      await page.click('.cr-over [data-act="cr-hours"]'); await page.waitForTimeout(300);
      ok(await page.evaluate(() => document.activeElement && document.activeElement.id === "dailyIn"), "Change Study Hours opens the setting, focused");
      ok(!errs.length, "no page errors: " + errs.join("; "));
      await ctx.close();
    }
    // 2. a term paper due next Friday: pulling it forward lightens next week, and the toast says so
    {
      const tasks = [T("paper", "History term paper", "Assignment", plus(11), 14), T("lab", "Archive lab", "Lab", plus(9), 4), T("hw", "Source worksheet", "Assignment", plus(8), 3)];
      const {ctx, page, errs} = await open(browser, seedOf(tasks, 2));
      const ws = plus(7);
      const before = await page.evaluate(w => { const W = window.SBCRUNCH.model().weeks.find(x => x.start === w); return W && W.level; }, ws);
      ok(before === "busy" || before === "heavy", "next week starts busy or heavier: " + before);
      await page.evaluate(w => { const b = document.createElement("button"); b.dataset.act = "cr-week"; b.dataset.id = w; b.id = "openWk"; document.body.appendChild(b); }, ws);
      await page.click("#openWk"); await page.waitForSelector('dialog[open] [data-act="cr-apply"]');
      await page.click('dialog[open] [data-act="cr-apply"]'); await page.waitForTimeout(400);
      const toast = await page.evaluate(() => { const t = document.querySelector("#toast, .toast"); return t ? t.textContent.replace(/\s+/g, " ") : ""; });
      ok(/“History term paper” now starts .*That week is now (Calm|Steady), down from (Busy|Heavy)/.test(toast), "the toast says the week got lighter: " + toast);
      const after = await page.evaluate(w => window.SBCRUNCH.model().weeks.find(x => x.start === w).level, ws);
      const due = await page.evaluate(() => window.__sbSync.state.tasks.paper.due);
      ok(/calm|steady/.test(after) && due === tasks[0].due, "the week is lighter and the real due date didn't move: " + after);
      // under the Calendar tabs: Crunch starts as far below them as Due Dates does, and its Next 6 Weeks / Whole Term switch ends level with them
      const under = (tab, noNote) => page.evaluate(async ([tab, noNote]) => {
        document.querySelectorAll("dialog[open]").forEach(d => d.close()); const S = window.__sbSync; S.ui.tab = "calendar"; S.render(); await new Promise(r => setTimeout(r, 80));
        const vis = e => e.getClientRects().length && e.getBoundingClientRect().height > 4, tabs = () => [...document.querySelectorAll("#view .pview-tabs")].find(vis);
        [...tabs().querySelectorAll("[role=tab]")].find(b => b.textContent.trim().startsWith(tab)).click(); await new Promise(r => setTimeout(r, 300));
        if (noNote) document.querySelectorAll(".cr-over").forEach(e => e.remove());
        const T = tabs().getBoundingClientRect(), sw = document.querySelector(".cr2-range"), s = sw && vis(sw) ? sw.getBoundingClientRect() : null;
        const first = Math.min(...[...document.querySelectorAll("#view > *, #view > .cr > *")].filter(e => vis(e) && !e.matches(".cr, .cr-head")).map(e => e.getBoundingClientRect().top).filter(t => t >= T.bottom - 1));
        return {gap: first - T.bottom, level: s && s.bottom - T.bottom, apart: !s || s.left >= T.right || s.top >= T.bottom};
      }, [tab, noNote]);
      for (const [w, ts] of [[1440, ""], [1100, "xl"], [1024, "xl"], [980, "xl"], [820, ""]]) {
        await page.setViewportSize({width: w, height: 900}); await page.evaluate(t => { if (t) document.documentElement.dataset.ts = t; else delete document.documentElement.dataset.ts; }, ts);
        const d = await under("Due Dates"), c = await under("Crunch"), c2 = await under("Crunch", true), near = (a, b) => Math.abs(a - b) <= 0.6, tag = `${w}px${ts ? " with extra large text" : ""}`;
        ok(c.apart && c2.apart, `${tag}: the switch doesn't touch the tabs`);
        if (ts && w < 1100) ok(c.level > 0 && near(c2.level, c.level), `${tag}: no room beside the tabs, so the switch is on its own row`);
        else ok(near(c.gap, d.gap) && near(c2.gap, d.gap) && near(c.level, 0), `${tag}: Crunch and Due Dates start the same distance under the tabs, and the switch ends level with them: ` + JSON.stringify([d.gap, c.gap, c2.gap, c.level]));
      }
      ok(!errs.length, "no page errors: " + errs.join("; "));
      await ctx.close();
    }
    console.log(`\ncrunch-tuning: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
