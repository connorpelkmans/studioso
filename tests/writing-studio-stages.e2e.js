// node tests/writing-studio-stages.e2e.js
// Writing Studio's stages and Rubric Check as one component: the stage line on the task sheet, Today's Plan and Do This Next; Writing
// Studio opening on the stage; the length asked once; progress from the draft's words (not over progress set by hand); Ready to
// Submit; Check Against Rubric on the task sheet for free and Pro with a likely score, the mark needed (SBNEED), the change since the
// last check, a saved result after a reload, and the estimate kept beside the mark. AI is stubbed. Phone and desktop.
const ROOT = require("path").join(__dirname, "..");
const http = require("http"), fs = require("fs"), path = require("path");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp");
const assert = require("assert");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const ext = path.extname(f), mime = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".xml": "application/xml", ".csl": "application/xml"};
  res.writeHead(200, {"content-type": mime[ext] || "application/octet-stream"});
  if (p === "/index.html" || /^\/bundle\/[^/]+\.js$/.test(p)) { res.end((/\.html$/.test(p) ? csp.apply : String)(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;"))); return; }
  fs.createReadStream(f).pipe(res);
});
const pad = x => String(x).padStart(2, "0");
const day = off => { const d = new Date(); d.setDate(d.getDate() + off); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const RUBRIC = "Write a 1,200 word argumentative essay. Cite at least 3 sources in MLA.\nRubric (100 points)\n- Clear, arguable thesis in the introduction (20 points)\n- Uses at least 3 scholarly sources, cited in MLA (20 points)\n- Addresses a counterargument (20 points)\n- Organization and transitions between paragraphs (20 points)\n- Grammar, spelling and mechanics (20 points)";
const DRAFT = `Cooling Cities With Parks

Every summer, cities get hotter than the countryside around them. In this essay I argue that urban green space is the cheapest and fastest way to cool a city, and that city councils should fund new parks before they fund new cooling centers.

Parks in Phoenix are about four degrees cooler than the blocks around them (Smith 21). Shade from street trees also lowers the temperature of sidewalks, which matters for people who walk or wait for buses. When neighborhoods are cooler, people use less air conditioning, so their bills go down and the power grid is under less strain during heat waves.

Green space also helps in other ways. It soaks up rain, gives people a place to exercise and makes neighborhoods nicer to live in (Lee 4). Some cities have already started planting thousands of trees every year, and early results look good.

In conclusion, parks and trees are a smart investment. Cities should plant first and build later, because every new park makes the whole city a little cooler.

Works Cited
Lee, Ann. "Green Space and Rain." Urban Water, vol. 3, no. 1, 2020, pp. 1-9.
Smith, John. "Parks and Heat." Journal of Cities, vol. 12, no. 2, 2021, pp. 20-30.`;
const SRC = [
  {id: "s1", type: "article-journal", title: "Parks and Heat", "container-title": "Journal of Cities", volume: "12", issue: "2", page: "20-30", author: [{family: "Smith", given: "John"}], issued: {"date-parts": [[2021]]}},
  {id: "s2", type: "article-journal", title: "Green Space and Rain", "container-title": "Urban Water", volume: "3", issue: "1", page: "1-9", author: [{family: "Lee", given: "Ann"}], issued: {"date-parts": [[2020]]}}];
const OLD = Date.now() - 2 * 864e5;
const prevRun = {at: OLD, h: "old.1", w: 700, sc: {pts: true, exact: true, max: 100, lo: 50, hi: 68, mid: 59, pct: {lo: 50, hi: 68, mid: 59}}, rows: [
  {n: 1, t: "Clear, arguable thesis in the introduction", pts: 20, s: "OK"}, {n: 2, t: "Uses at least 3 scholarly sources, cited in MLA", pts: 20, s: "Weak"}, {n: 3, t: "Addresses a counterargument", pts: 20, s: "Missing"},
  {n: 4, t: "Organization and transitions between paragraphs", pts: 20, s: "OK"}, {n: 5, t: "Grammar, spelling and mechanics", pts: 20, s: "Strong"}]};
function SEED(){
  return {v: 2, updated: 1, settings: {}, courses: [{id: "c2", name: "Writing and Rhetoric", code: "ENG102", color: "#E0563B"}],
    tasks: [
      {id: "t1", title: "Argumentative essay: urban heat", courseId: "c2", type: "Assignment", due: day(6), start: day(0), status: "todo", priority: "high", notes: RUBRIC, weight: 30, hours: 8, created: 5,
        ws: {v: 2, style: "modern-language-association", src: SRC, q: [{id: "q1", sid: "s1", t: "Parks were four degrees cooler", p: "21"}], out: [{id: "o1", t: "Introduction"}, {id: "o2", t: "Body"}, {id: "o3", t: "Conclusion"}], draft: {t: DRAFT, from: "Pasted", at: OLD}},
        rubricRuns: [prevRun]},
      {id: "t2", title: "Research paper: water policy", courseId: "c2", type: "Assignment", due: day(12), start: day(0), status: "todo", priority: "med", notes: "A 2,000-word research paper with at least 5 scholarly sources.", weight: 25, hours: 10, created: 6},
      {id: "t4", title: "Reflection essay", courseId: "c2", type: "Assignment", due: day(10), status: "todo", priority: "med", notes: "Reflect on the field trip.", created: 8,
        ws: {v: 2, src: [], q: [], out: [], draft: {t: "I learned a lot on the field trip to the park. ".repeat(20), from: "Pasted", at: OLD}}},
      {id: "t3", title: "Reading response 4", courseId: "c2", type: "Assignment", due: day(9), status: "todo", priority: "med", notes: "Rubric: Summary (10): accurate. Response (10): your own view.", created: 7}],
    notes: [], decks: [], files: [], events: []};
}
const textOf = body => { try { const out = []; const walk = v => { if (typeof v === "string") out.push(v); else if (v && typeof v === "object") Object.values(v).forEach(walk); }; walk(JSON.parse(body)); return out.join("\n"); } catch (e) { return String(body || ""); } };
const REPLY = {summary: "The thesis is clear and the essay is well organized, but it uses only two sources and never answers a counterargument.", criteria: [
  {n: 1, criterion: "Thesis", status: "Strong", evidence: "I argue that urban green space is the cheapest and fastest way to cool a city", suggestion: "Keep the thesis where it is; tie each body paragraph back to it."},
  {n: 2, criterion: "Sources", status: "Weak", evidence: "Parks in Phoenix are about four degrees cooler than the blocks around them", suggestion: "Add a third scholarly source; the assignment asks for at least 3."},
  {n: 3, criterion: "Counterargument", status: "Missing", evidence: "", suggestion: "Name the strongest objection, such as the water parks use, and answer it in its own paragraph."},
  {n: 4, criterion: "Organization", status: "OK", evidence: "Green space also helps in other ways.", suggestion: "Use transitions that say how each paragraph builds on the one before."},
  {n: 5, criterion: "Grammar", status: "Strong", evidence: "Every summer, cities get hotter than the countryside around them.", suggestion: "Read it aloud once more before you submit."}]};

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const mk = async (o, vp) => {
    const ctx = await browser.newContext({viewport: vp || {width: 1280, height: 900}, serviceWorkers: "block"}); ctx.bodies = [];
    await ctx.route(/generativelanguage\.googleapis\.com/, route => {
      const t = textOf(route.request().postData() || ""); ctx.bodies.push(t);
      const reply = /review a student's draft against their assignment's rubric/.test(t) ? REPLY : {};
      route.fulfill({status: 200, contentType: "application/json", body: JSON.stringify({candidates: [{content: {parts: [{text: JSON.stringify(reply)}]}, finishReason: "STOP"}]})});
    });
    await ctx.route(/\/v1\/ai$/, route => route.fulfill({status: 500, body: "{}"}));
    await ctx.addInitScript(([seed, o]) => {
      try {
        if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); }
        window.__SB_TEST = true; window.__SB_ADULT = true; localStorage.setItem("studyboard:aiKeys", JSON.stringify({gemini: "AIzaTESTTESTTESTTESTTESTTEST12345"})); localStorage.setItem("studyboard:aiConsent", JSON.stringify({gemini: {v: 1, at: 1}}));
        if (o.free) localStorage.setItem("studyboard:paywall-test", "1");
      } catch (e) {}
    }, [SEED(), o]);
    const page = await ctx.newPage(); page.errs = [];
    page.on("pageerror", e => page.errs.push(e.message));
    page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) page.errs.push(m.text()); });
    await page.goto(base); await page.waitForSelector("#view", {state: "attached"}); await page.waitForFunction(() => window.SBRUBRIC && window.SBWRITE && window.__sbProStudy);
    await page.waitForTimeout(800); return {ctx, page};
  };
  const act = (page, a, id, extra) => page.evaluate(([a, id, extra]) => { const b = document.createElement("button"); b.dataset.act = a; if (id) b.dataset.id = id; Object.assign(b.dataset, extra || {}); b.style.display = "none"; document.body.appendChild(b); b.click(); b.remove(); }, [a, id || "", extra || null]);
  const task = (page, id) => page.evaluate(id => window.__sbProStudy.state().tasks[id], id);
  const txt = async (page, sel) => (await page.textContent(sel)).replace(/\s+/g, " ").trim();
  const fits = page => page.evaluate(() => { const w = document.documentElement, d = document.querySelector("dialog[open]"); return w.scrollWidth <= w.clientWidth + 1 && (!d || [...d.querySelectorAll(".sheet-body, .sheet-foot, .ws-stages, .rbx-item, .ws-rdy")].every(x => x.scrollWidth <= x.clientWidth + 1)); });
  const selTab = page => page.evaluate(() => { const b = document.querySelector('#dlg[open] .ws-tab[aria-selected="true"]'); return b ? b.dataset.wsTab : ""; });
  const runRubric = async page => {
    // Check Again: a draft that changed since the last check is checked straight away; the same draft opens the form
    if (await page.locator("#dlg[open] [data-rb-back]").count()) {
      const last = () => { const r = window.__sbProStudy.state().tasks.t1.rubricRuns || []; return r.length ? r[r.length - 1].at : 0; }, was = await page.evaluate(last);
      await page.click("#dlg[open] [data-rb-back]");
      await page.waitForFunction(was => { const r = window.__sbProStudy.state().tasks.t1.rubricRuns || []; return document.querySelector("#dlg[open] [data-rb-go]") || (r.length && r[r.length - 1].at !== was); }, was);
      if (!await page.locator("#dlg[open] [data-rb-go]").count()) { await page.waitForSelector("#dlg[open] .rbx-score"); return; }
    }
    await page.waitForFunction(() => { const r = document.querySelector("[data-rb-rub]"); return r && r.value.length > 20; });
    await page.click("#dlg[open] [data-rb-go]"); await page.waitForSelector("#dlg[open] .rbx-score");
  };

  /* Pro, desktop */
  let {ctx, page} = await mk({});
  // Today's Plan: a big paper's row says its stage, with a way in on it; Do This Next too
  const r2 = page.locator(".plan-row", {hasText: "Research paper: water policy"}).first();
  ok(/Research: 0 of 5 sources\s*Start Research/.test(await r2.innerText()), "Today's Plan: a big paper's row says its stage: " + (await r2.innerText()).replace(/\s+/g, " "));
  ok(/Draft: 176 of 1,200 words/.test(await page.textContent("body")) && await page.locator('[data-act="ws-open"][data-id="t1"][data-ws-to="doc"]').count() >= 1, "Do This Next names the essay's stage (Draft: 176 of 1,200 words) and opens it");
  await r2.locator('[data-act="ws-open"]').click(); await page.waitForSelector("#dlg[open] .ws-stages");
  ok(await selTab(page) === "sources", "Start Research opens Writing Studio on Sources");
  await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  // the task sheet: the stage line and Check Against Rubric
  await act(page, "edit-task", "t1"); await page.waitForSelector("#dlg[open] .tv");
  ok((await txt(page, "#dlg[open] .ws-tsk-l")) === "Draft: 176 of 1,200 words", "the task sheet has the stage in one line");
  ok(await page.locator('#dlg[open] .tv-tools [data-act="rb-check"]').count() === 1 && !/\bPro\b|free/i.test(await page.textContent('#dlg[open] [data-act="rb-check"]')), "and Check Against Rubric (a rubric is in its notes)");
  await act(page, "edit-task", "t2"); await page.waitForTimeout(300);
  ok(await page.locator('#dlg[open] [data-act="rb-check"]').count() === 0, "no rubric found: no Check Against Rubric button");
  await act(page, "edit-task", "t1"); await page.waitForSelector("#dlg[open] .ws-tsk-l");
  await page.click("#dlg[open] .ws-tsk-l"); await page.waitForSelector("#dlg[open] .ws-stages");
  ok(await selTab(page) === "doc", "the stage line opens Writing Studio on the stage's tab (My Doc)");
  ok((await page.$$eval("#dlg[open] .ws-tab", x => x.map(e => e.dataset.wsTab + ":" + e.className.match(/is-(done|now|todo)/)[1]))).join() === "sources:todo,quotes:todo,outline:todo,doc:now,check:todo,rubric:todo,submit:todo" && /Draft\s*176 of 1,200 words/.test(await page.textContent("#dlg[open] .ws-stg-line")), "the tracker: Draft now (2 of 3 sources: Research not done; the outline has no quotes placed)");
  ok(await page.locator("#dlg[open] [data-ws-style]").count() === 1 && /Citations/.test(await page.textContent('#dlg[open] [data-ws-tab="check"]')), "the citation tab is called Citations, with the style picker");
  // progress from the words, on the citation check that saves the draft's check
  await page.click('#dlg[open] [data-ws-tab="check"]'); await page.click("#dlg[open] [data-ws-check]"); await page.waitForTimeout(1200);
  let t1 = await task(page, "t1");
  ok(t1.pct === 15 && t1.status === "doing", "the draft's words against the length set the task's progress (176 of 1,200, without the Works Cited: 15%): " + t1.pct);
  // progress set by hand after the draft last changed is left alone
  await page.evaluate(() => { const S = window.__sbProStudy, t = S.clone(S.state().tasks.t1); t.pct = 40; t.pctAt = Date.now(); S.applyChanges([{kind: "task", id: "t1", after: t}], null); });
  await page.click("#dlg[open] [data-ws-check]"); await page.waitForTimeout(800);
  ok((await task(page, "t1")).pct === 40, "progress set by hand after the draft changed isn't overwritten");
  // Rubric: no style picker; the check leads with the likely score and the change since the last one
  await page.click('#dlg[open] [data-ws-tab="rubric"]'); await page.waitForTimeout(300);
  ok(await page.locator("#dlg[open] [data-ws-style]").count() === 0 && await page.locator("#dlg[open] .ws-stg-line").count() === 0, "the Rubric tab hides the style picker and the counts line");
  await runRubric(page);
  const sc = await txt(page, "#dlg[open] .rbx-score");
  ok(/Likely score around 70 of 100/.test(sc) && /Up 11 points since your last check 2 days ago \(it was around 59\)/.test(sc), "a likely score, and the change since the last check: " + sc);
  ok((await page.$$eval("#dlg[open] .rbx-fixes .rbx-item b", x => x.map(e => e.textContent))).join("|") === "Addresses a counterargument|Uses at least 3 scholarly sources, cited in MLA|Organization and transitions between paragraphs", "fixes, most points at risk first");
  t1 = await task(page, "t1");
  ok(t1.rubricRuns.length === 2 && t1.rubricRuns[1].sc.mid === 70 && t1.rubricRuns[0].sc.mid === 59, "each check is kept on the task");
  // Ready to Submit
  await page.click('#dlg[open] [data-ws-tab="submit"]'); await page.waitForSelector("#dlg[open] .ws-ready");
  const rdy = await page.$$eval("#dlg[open] .ws-rdy", x => x.map(e => e.className.replace("ws-rdy ", "") + ":" + e.querySelector("b").textContent));
  ok(rdy.length === 4 && /^todo:\d+ citations? to fix$|^ok:Every citation/.test(rdy[0]) && rdy[1] === "ok:Your Works Cited has every source" && rdy[2] === "todo:176 words" && rdy[3] === "todo:Likely around 70 of 100", "Ready to Submit, from the paper: " + rdy.join(" | "));
  ok(/2 criteria still weak or missing\./.test(await txt(page, "#dlg[open] .ws-ready")), "a check with criteria still weak isn't ready: it says how many");
  ok(/1,024 short of 1,200/.test(await page.textContent("#dlg[open] .ws-ready")) && (await txt(page, "#dlg[open] .sheet-foot .btn.primary")) === "Mark Done", "how far short of the length, then Mark Done");
  ok(await fits(page), "Ready to Submit fits at 1280px");
  // the need from the Grades maths sits beside the likely score (when that part of the app is there)
  await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  await page.evaluate(() => { window.SBNEED = {for: id => id === "t1" ? {need: 85, goalPct: 85, goalLabel: "A-", weightPct: 30, courseId: "c2"} : null}; });
  await act(page, "rb-check", "t1"); await page.waitForSelector("#dlg[open] .rbx-sheet .rbx-need");
  ok(/You need 85 for your A- in ENG102\. This draft is likely around 70\./.test(await txt(page, "#dlg[open] .rbx-need")), "the mark needed beside the likely score: " + await txt(page, "#dlg[open] .rbx-need"));
  ok(await page.locator("#dlg[open] .ws-tabs").count() === 0, "from the task sheet it is its own sheet (the same component)");
  // asked once: the length, when the instructions don't say
  await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  await act(page, "ws-open", "t4", {wsTo: "doc"}); await page.waitForSelector("#dlg[open] [data-ws-wt]");
  await page.fill("#dlg[open] [data-ws-wt]", "500"); await page.click("#dlg[open] [data-ws-wtset]"); await page.waitForTimeout(400);
  ok(/Draft\s*220 of 500 words/.test(await page.textContent("#dlg[open] .ws-stg-line")) && await page.locator("#dlg[open] [data-ws-wt]").count() === 0 && (await task(page, "t4")).ws.wt === 500 && (await task(page, "t4")).pct === 44, "the length is asked once, then counts (220 of 500 words, 44%)");
  ok(page.errs.length === 0, "no console errors (Pro): " + page.errs.join(" | "));
  // after a reload: the check is still there; and its estimate is kept beside the mark, shown on the next check in the course
  await page.reload(); await page.waitForFunction(() => window.SBRUBRIC && window.__sbProStudy); await page.waitForTimeout(600);
  await act(page, "ws-open", "t1", {wsTo: "rubric"}); await page.waitForSelector("#dlg[open] .rbx-score");
  ok(/around 70 of 100/.test(await page.textContent("#dlg[open] .rbx-score")), "the result is still there after the app is closed and opened");
  await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  await page.evaluate(() => { const S = window.__sbProStudy, t = S.clone(S.state().tasks.t1); t.mark = {got: 74, outOf: 100}; t.status = "done"; S.applyChanges([{kind: "task", id: "t1", after: t}], null); });
  await page.waitForTimeout(400);
  t1 = await task(page, "t1");
  ok(t1.rubricResult && t1.rubricResult.got === 74 && t1.rubricResult.estimate.lo === 61 && t1.rubricResult.estimate.hi === 78, "the estimate is kept beside the mark: " + JSON.stringify(t1.rubricResult));
  await act(page, "rb-check", "t3"); await page.waitForSelector("#dlg[open] .rbx-last");
  ok(/Last time \(Argumentative essay: urban heat\): estimated 61 to 78, you got 74\./.test(await txt(page, "#dlg[open] .rbx-last")), "the next Rubric Check in the course: " + await txt(page, "#dlg[open] .rbx-last"));
  await ctx.close();

  /* Pro, phone */
  ({ctx, page} = await mk({}, {width: 390, height: 844}));
  await act(page, "edit-task", "t1"); await page.waitForSelector("#dlg[open] .ws-tsk-l");
  ok(await fits(page), "the task sheet fits at 390px");
  await act(page, "ws-open", "t1"); await page.waitForSelector("#dlg[open] .ws-stages");
  ok(await fits(page) && await page.locator("#dlg[open] .ws-stg, #dlg[open] .ws-stages ol").count() === 0 && await page.locator("#dlg[open] .ws-stg-line").isVisible(), "at 390px there's one row of tabs and the line that says where the paper is");
  await page.click('#dlg[open] [data-ws-tab="rubric"]'); await runRubric(page);
  ok(await fits(page) && await page.evaluate(() => { const r = document.querySelector("#dlg[open] .rbx-score").getBoundingClientRect(); return r.top < 400; }), "the likely score is near the top of the Rubric tab on a phone");
  await page.click('#dlg[open] [data-ws-tab="submit"]'); await page.waitForSelector("#dlg[open] .ws-ready");
  ok(await fits(page) && await page.isVisible("#dlg[open] [data-ws-markdone]"), "Ready to Submit fits at 390px, Mark Done in view");
  await page.click("#dlg[open] [data-ws-markdone]"); await page.waitForTimeout(400);
  ok((await task(page, "t1")).status === "done", "Mark Done marks the paper done");
  ok(page.errs.length === 0, "no console errors (phone): " + page.errs.join(" | "));
  await ctx.close();

  /* Free: the same button and the same check, with its free-use line */
  ({ctx, page} = await mk({free: true}, {width: 390, height: 844}));
  await act(page, "edit-task", "t3"); await page.waitForSelector("#dlg[open] .tv");
  ok(/Check Against Rubric\s*1 Free This Month/.test(await page.textContent('#dlg[open] [data-act="rb-check"]')) && await fits(page), "free: Check Against Rubric on the task sheet, with 1 Free This Month, fitting at 390px");
  await act(page, "rb-check", "t1"); await page.waitForSelector("#dlg[open] .rbx-sheet .rbx-score");
  ok(/around 59 of 100/.test(await page.textContent("#dlg[open] .rbx-score")), "free: a saved check opens again");
  await runRubric(page);
  ok(/Likely score around 70 of 100/.test(await txt(page, "#dlg[open] .rbx-score")) && ctx.bodies.filter(x => /review a student's draft/.test(x)).length === 1, "free: the same result, likely score first");
  ok(await fits(page), "free: the result fits at 390px");
  ok(page.errs.length === 0, "no console errors (free): " + page.errs.join(" | "));
  await ctx.close();
  await browser.close(); server.close();
  console.log(`\nwriting-studio-stages e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
