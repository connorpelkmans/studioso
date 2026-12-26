// node tests/ipad-steady.e2e.js: on an iPad and on a computer nothing jumps after it's drawn. A sheet's title is its final size in the first
// frame (it opened on two lines, then snapped to one), and a redraw behind it keeps the page's buttons where they were (they flashed
// over the tabs for a frame). Schedule and Due Dates: their switches are in the bar on top of the calendar, the rest level with the tabs.
const assert = require("assert"); let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const http = require("http"), fs = require("fs"), path = require("path");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => { let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html"; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res); });
const SEED = JSON.parse(fs.readFileSync(path.join(root, "sample-data/studyboard-backup-sample.json"), "utf8"));
async function run(b, name, w, h, touch, reducedMotion){
  const ctx = await b.newContext({viewport: {width: w, height: h}, isMobile: touch, hasTouch: touch, serviceWorkers: "block", reducedMotion});
  await ctx.addInitScript(seed => {
    window.__SB_TEST = true;
    try { localStorage.setItem("coursework:v2", JSON.stringify(seed)); for (const [k, v] of [["sb:onboarded", "1"], ["studioso:welcomed", "1"], ["studioso:sb", '"local"'], ["studyboard:tour", "done"]]) localStorage.setItem(k, v); } catch (e) {}
    // what's on screen after each drawn frame, then once settled
    window.__frames = async (go, look, k) => { const out = []; go(); for (let i = 0; i < k; i++) { await new Promise(r => requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); })); out.push(look()); } await new Promise(r => setTimeout(r, 400)); out.push(look()); return out; };
  }, SEED);
  const page = await ctx.newPage(), errs = []; page.on("pageerror", e => errs.push(e.message));
  await page.goto("http://localhost:" + server.address().port + "/"); await page.waitForFunction(() => window.__sbSync && window.__sbSync.ui); await page.waitForTimeout(2000);
  const go = async set => { await page.evaluate(set => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const S = window.__sbSync; Object.assign(S.ui, set); S.render(); }, set); await page.waitForTimeout(700); };
  const steady = a => a.every(x => x === a[a.length - 1]);

  // every page with buttons beside its tabs, redrawn the way a change in the background does it (queued, not at once)
  for (const [t, set] of [["Schedule", {tab: "schedule", schMode: "week"}], ["Due Dates", {tab: "timeline", tlMode: "calendar"}], ["Flashcards", {tab: "flashcards"}], ["Files", {tab: "files"}], ["Notes", {tab: "notes"}]]) {
    await go(set);
    const s = await page.evaluate(() => window.__frames(() => window.SBThemes.fake(null, null), () => JSON.stringify([...document.querySelectorAll("#view button, #view h2, #view .pg-right")].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width)]; })), 4));
    ok(s[0].length > 50 && steady(s), `${name}: ${t} doesn't move when it's redrawn`);
  }

  // a title that just wraps at full size
  await go({tab: "flashcards"});
  const title = await page.evaluate(() => window.__frames(() => document.querySelector("#fab").click(), () => { const h = document.querySelector("dialog[open] .sheet-head > h2"); return h ? h.offsetHeight + "@" + getComputedStyle(h).fontSize : ""; }, 4));
  ok(title[0] && steady(title), `${name}: a sheet's title is its final size from the first frame (${title.join(", ")})`);
  await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const d = document.getElementById("dlg"), set = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML"); Object.defineProperty(d, "innerHTML", {configurable: true, get(){ return set.get.call(this); }, set(v){ set.set.call(this, v); const h = this.querySelector(".sheet-head > h2"); if (h) h.textContent = "AI Settings for Quiz From Slides or Notes and"; }}); });
  const long = await page.evaluate(() => window.__frames(() => document.querySelector("#fab").click(), () => { const h = document.querySelector("dialog[open] .sheet-head > h2"); return h ? h.offsetHeight + "@" + getComputedStyle(h).fontSize : ""; }, 4));
  ok(long[0] && steady(long), `${name}: and so is a long one (${long.join(", ")})`);
  await page.evaluate(() => { delete document.getElementById("dlg").innerHTML; });

  const look = () => page.evaluate(() => { const R = e => { const r = e.getBoundingClientRect(); return {l: r.left, r: r.right, t: r.top, b: r.bottom}; }, all = s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length); const bar = document.querySelector("#view .sch-bar"), acts = s => all(s).map(e => e.dataset.act);
    return {tabs: R(document.querySelector("#view .pg-tabs")), top: all("#view .sch-nav > *").map(R), topActs: acts("#view .sch-nav > *"), pick: !!document.querySelector("#view .sch-nav > .cf-pick"), bar: bar && R(bar), barActs: acts("#view .sch-bar [data-act]"), last: bar && R(bar.lastElementChild), fits: bar && bar.scrollWidth <= bar.clientWidth + 1}; });
  const level = x => x.top.length && x.top.every(r => Math.abs(r.b - x.tabs.b) <= 1.5 && r.l > x.tabs.r) && x.bar.t > x.tabs.b && x.fits;
  for (const m of ["week", "month"]) {
    await go({tab: "schedule", schMode: m}); const x = await look();
    ok(level(x), `${name}: Schedule (${m}): the buttons' bottoms are level with the tabs'`);
    ok(["sch-notices", "cal-sync"].every(a => x.topActs.includes(a)) && !x.topActs.includes("sch-settings") && x.barActs.filter(a => a === "sch-mode").length === 2 && x.barActs[x.barActs.length - 1] === "sch-settings" && x.bar.r - x.last.r < 20, `${name}: Schedule (${m}): Week / Month and the settings gear (far right) are in the bar`);
  }
  await page.click(".sch-gear"); await page.waitForSelector("dialog[open] .sst-tabs"); ok(true, `${name}: the gear opens Schedule Settings`);
  await go({tab: "timeline", tlMode: "calendar"}); let x = await look();
  ok(level(x) && x.pick && ["cal-prev", "cal-next", "cal-today", "tl-mode"].every(a => x.barActs.includes(a)), `${name}: Due Dates (month): arrows, Today and Timeline / Month in the bar, the course filter and Print beside the tabs`);
  await page.click('.sch-bar [data-act="cal-next"]'); await page.waitForTimeout(200);
  ok(!(await page.locator('.sch-bar [data-act="cal-today"]').isDisabled()), `${name}: the next month's arrow works, and Today comes on`);
  await page.click('.sch-bar [data-act="tl-mode"][data-id="bars"]'); await page.waitForTimeout(400); x = await look();
  ok(level(x) && x.pick && ["tl-today", "tl-mode", "tl-zoom"].every(a => x.barActs.includes(a)), `${name}: Due Dates (timeline): Today, Timeline / Month and Days / Weeks / Term in the bar`);
  // every page's buttons are on the tabs' line, readable or labelled, and the tabs are the same on each page of a set
  const names = {};
  for (const [t, set, tabs] of [["Courses", {tab: "courses", courseTab: ""}, "c"], ["Grades", {tab: "courses", courseTab: "grades"}, "c"], ["Writing Studio", {tab: "courses", courseTab: "writing"}, "c"], ["Files", {tab: "files", courseTab: ""}, "c"], ["Flashcards", {tab: "flashcards", rvView: "cards"}, "r"], ["Quizzes", {tab: "flashcards", rvView: "quizzes"}, "r"], ["Concept Maps", {tab: "flashcards", rvView: "maps"}, "r"], ["Presentations", {tab: "flashcards", rvView: "present"}, "r"], ["Notes", {tab: "notes"}, "n"]]) {
    await go(set);
    const y = await page.evaluate(() => { const T = document.querySelector("#view .pg-tabs"), t = T.getBoundingClientRect(), v = document.getElementById("view").getBoundingClientRect(); return {tabs: T.innerText.replace(/\s+/g, " ").trim() + "@" + Math.round(t.width), btns: [...document.querySelectorAll("#view .pg-rwrap .pg-right > *")].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return {n: e.innerText.trim() || e.getAttribute("aria-label") || "", ok: r.width > 30 && r.left > t.right && r.right <= v.right + 1 && r.bottom <= t.bottom + 2 && r.top > t.top - 4}; })}; });
    ok(y.btns.length && y.btns.every(q => q.ok && q.n), `${name}: ${t}: its buttons are beside the tabs (${y.btns.map(q => q.n.replace(/\s+/g, " ")).join(", ")})`);
    if (names[tabs]) ok(names[tabs] === y.tabs, `${name}: ${t}: the same tabs as the pages beside it (${y.tabs})`); names[tabs] = y.tabs;
  }
  if (touch) ok(/Maps Present@/.test(names.r) && !/Concept/.test(names.r) && /Studio/.test(names.c) && !/Writing/.test(names.c), `${name}: the tabs have the phone's short names`);
  ok(!errs.length, `${name}: no page errors ${errs.join(" | ")}`);
  await ctx.close();
}
(async () => {
  await new Promise(r => server.listen(0, r)); const b = await chromium.launch({executablePath});
  try {
    await Promise.all([run(b, "iPad sideways", 1194, 834, true, "no-preference"), run(b, "iPad upright, Reduce Motion", 834, 1194, true, "reduce"), run(b, "iPad mini upright", 744, 1133, true, "no-preference"), run(b, "small iPad sideways", 1024, 768, true, "no-preference"), run(b, "computer", 1366, 860, false, "no-preference")]);
    console.log(`ipad-steady.e2e: ${n} checks passed`);
  } catch (e) { console.error(e); process.exitCode = 1; }
  finally { await b.close(); server.close(); }
})();
