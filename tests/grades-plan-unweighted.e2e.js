// node tests/grades-plan-unweighted.e2e.js (Playwright + Chromium; see tests/pw.js)
// Target GPA with an unweighted course (marks, no weights): it counts at its letter now in the projected GPA, so the planner counts
// it the same way. Before, the planner left it out, and "the most still possible" could come out under the forecast it shows.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const {SEED, SEED_INIT, day} = require("./grade-insights-seed");
const root = path.join(__dirname, "..");
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const mime = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".webmanifest": "application/manifest+json"};
  res.writeHead(200, {"content-type": mime[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const txt = async loc => ((await loc.textContent()) || "").replace(/\s+/g, " ");
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  try {
    // like a real term: a weighted course nearly finished at 91% (an A-, and still an A- with full marks on the 10% to come), and a course with one
    // mark and no weights anywhere (an unweighted average, 100%: A+)
    const seed = SEED();
    seed.settings.grades.terms = [];
    seed.decks = [];
    seed.courses = [{id: "c1", name: "Practice of Nursing", code: "BSNC1030", color: "#DC2626", credits: 3},
      {id: "c5", name: "Role Clarification", code: "HSIP0100", color: "#0EA5E9", credits: 3}];
    const T = (id, c, w, got, k) => Object.assign({id, title: "Work " + id, courseId: c, type: "Assignment", due: day(k), start: day(k), time: "23:59", status: got != null ? "done" : "todo", priority: "med", created: 9000 + k}, w != null ? {weight: w} : {}, got != null ? {mark: {got, outOf: 100}} : {});
    seed.tasks = [T("a1", "c1", 30, 91, -40), T("a2", "c1", 30, 91, -25), T("a3", "c1", 30, 91, -12), T("a4", "c1", 10, null, 8), T("u1", "c5", null, 100, -10)];
    const ctx = await browser.newContext({viewport: {width: 1100, height: 900}});
    await ctx.addInitScript(SEED_INIT, seed);
    await ctx.addInitScript(() => { window.__SB_TEST = true; });
    const page = await ctx.newPage(); const errs = [];
    page.on("pageerror", e => errs.push(e.message));
    await page.goto(base); await page.waitForSelector("#view", {state: "attached"}); await page.waitForTimeout(900);
    await page.click('nav.tabs [data-tab="courses"]'); await page.waitForTimeout(150);
    await page.evaluate(() => document.querySelector('[data-act="cf-view"][data-id="grades"]').click()); await page.waitForTimeout(500);
    await page.click('.gp-tabs [data-id="forecast"]'); // Target GPA is in the Forecast tab
    await page.waitForSelector(".gi-plan");
    const proj = Number((await txt(page.locator(".gi-plan h3"))).match(/forecast (\d\.\d\d)/)[1]);
    await page.fill("#giPlanT", "4"); await page.dispatchEvent("#giPlanT", "change"); await page.waitForTimeout(300);
    const plan = await txt(page.locator(".gi-plan"));
    const most = Number((plan.match(/most still possible is (\d\.\d\d)/) || [])[1]);
    ok(most >= proj, `the most still possible (${most}) is at least the GPA forecast (${proj})`);
    ok(/HSIP0100 counts at its A\+ now/.test(plan), "it says the unweighted course counts at its letter now");
    // a reachable target lists the unweighted course as it is, with no letter to pick
    await page.fill("#giPlanT", String(Math.min(most, proj + 0.05).toFixed(2))); await page.dispatchEvent("#giPlanT", "change"); await page.waitForTimeout(300);
    const row = await txt(page.locator(".gi-plan-list li", {hasText: "HSIP0100"}));
    ok(/counted at its A\+ now: add weights to plan it/.test(row) && !(await page.locator('.gi-plan-list select[data-plan-c="c5"]').count()), "the unweighted course is in the plan at its letter now, not a pick: " + row);
    // the projection and the planner's top agree once it's counted: the same courses in both
    const S = await page.evaluate(() => window.SBGRADES.summary());
    const strip = await txt(page.locator(".gp-gpa"));
    ok(Math.abs(S.fc.mid - proj) < 0.006 && strip.includes(proj.toFixed(2)), `the header shows the same GPA forecast (${proj}): ${strip}`);
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    await ctx.close();
  } finally { await browser.close(); server.close(); }
  console.log(`\n${n} checks passed.`);
})().catch(e => { console.error(e); process.exit(1); });
