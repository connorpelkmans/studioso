// node tests/rubric-check.e2e.js
// Rubric Check (Pro, AI): the rubric fills itself in, a draft is checked per criterion (mocked Gemini), weak spots become steps with Undo;
// no key, AI errors and garbled replies, the locked path, phone width
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp");
const root = path.join(__dirname, "..");
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const ext = path.extname(f), mime = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".webmanifest": "application/manifest+json"};
  res.writeHead(200, {"content-type": mime[ext] || "application/octet-stream"});
  if (p === "/index.html" || /^\/bundle\/[^/]+\.js$/.test(p)) { res.end((/\.html$/.test(p) ? csp.apply : String)(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;"))); return; }
  fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
// SHOTS=<folder>: the locked look saved at 390x844 and 1280x900, deviceScaleFactor 2
const SHOTS = process.env.SHOTS || "";
async function twoShots(page, name, sel){
  if (!SHOTS) return; require("fs").mkdirSync(SHOTS, {recursive: true});
  const vp = page.viewportSize();
  for (const [w, h, t] of [[390, 844, "phone"], [1280, 900, "desktop"]]) {
    await page.setViewportSize({width: w, height: h}); await page.waitForTimeout(500);
    if (sel) await page.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({block: "center"}); }, sel); await page.waitForTimeout(300);
    await page.screenshot({path: require("path").join(SHOTS, `${name}-${t}.png`)});
  }
  await page.setViewportSize(vp); await page.waitForTimeout(300);
}
const pad = x => String(x).padStart(2, "0");
const day = off => { const d = new Date(); d.setDate(d.getDate() + off); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const RUBRIC = "Argumentative Essay Rubric (100 points)\n- Clear, arguable thesis in the introduction (20 points)\n- Uses at least 4 scholarly sources, cited in MLA (20 points)\n- Addresses a counterargument (20 points)\n- Organization and transitions between paragraphs (20 points)\n- Grammar, spelling and mechanics (20 points)\nSubmit as a PDF on Canvas.";
const DRAFT = `Cooling Cities With Parks

Every summer, cities get hotter than the countryside around them. In this essay I argue that urban green space is the cheapest and fastest way to cool a city, and that city councils should fund new parks before they fund new cooling centers.

Parks in Phoenix are about four degrees cooler than the blocks around them (Smith 2021). Shade from street trees also lowers the temperature of sidewalks, which matters for people who walk or wait for buses. When neighborhoods are cooler, people use less air conditioning, so their bills go down and the power grid is under less strain during heat waves.

Green space also helps in other ways. It soaks up rain, gives people a place to exercise and makes neighborhoods nicer to live in. Some cities have already started planting thousands of trees every year, and early results look good.

In conclusion, parks and trees are a smart investment. Cities should plant first and build later, because every new park makes the whole city a little cooler.`;
function SEED(){
  return {v: 2, updated: 1, settings: {}, courses: [{id: "c2", name: "Writing and Rhetoric", code: "ENG102", color: "#E0563B"}],
    tasks: [
      {id: "t1", title: "Argumentative essay: urban heat", courseId: "c2", type: "Assignment", due: day(6), start: day(0), status: "todo", priority: "high", notes: RUBRIC, checklist: [{id: "s1", text: "Find 2 more sources", done: false}], created: 5},
      {id: "t2", title: "Policy memo", courseId: "c2", type: "Assignment", due: day(9), start: day(1), status: "todo", priority: "med", notes: "", created: 6,
        cv: {id: "77", url: "https://canvas.example/courses/2/assignments/77", rub: {name: "Memo Rubric", pts: 30, cr: [{t: "Recommendation is stated first", d: "One sentence, in the opening paragraph", pts: 10, lv: []}, {t: "Evidence supports the recommendation", d: "", pts: 20, lv: []}]}}},
      {id: "t3", title: "Midterm", courseId: "c2", type: "Exam", due: day(12), status: "todo", priority: "med", created: 7},
      {id: "t5", title: "Op-ed final draft", courseId: "c2", type: "Assignment", due: day(8), status: "todo", priority: "med", created: 9,
        notes: "Final draft (900-1100 words). Rubric: Thesis (20): clear and arguable. Evidence (25): at least 3 sources. Style & mechanics (15)."},
      {id: "t4", title: "Reading response 3", courseId: "c2", type: "Assignment", due: day(-2), status: "done", priority: "med", created: 8}],
    notes: [], decks: [], files: [], events: []};
}
const textOf = body => { try { const out = []; const walk = v => { if (typeof v === "string") out.push(v); else if (v && typeof v === "object") Object.values(v).forEach(walk); }; walk(JSON.parse(body)); return out.join("\n"); } catch (e) { return String(body || ""); } };
const REPLY = {summary: "The thesis is clear and the organization works, but the essay needs more scholarly sources and never answers a counterargument.", criteria: [
  {n: 1, criterion: "Thesis", status: "Strong", evidence: "I argue that urban green space is the cheapest and fastest way to cool a city", suggestion: "Keep the thesis where it is; make sure each body paragraph ties back to it."},
  {n: 2, criterion: "Sources", status: "Weak", evidence: "Parks in Phoenix are about four degrees cooler than the blocks around them (Smith 2021).", suggestion: "Add at least three more peer-reviewed sources and a Works Cited page in MLA format."},
  {n: 3, criterion: "Counterargument", status: "Missing", evidence: "", suggestion: "Name the strongest objection, such as the water parks use, and answer it in its own paragraph."},
  {n: 4, criterion: "Organization", status: "OK", evidence: "Green space also helps in other ways.", suggestion: "Use transitions that say how each paragraph builds on the one before."},
  {n: 5, criterion: "Grammar", status: "Strong", evidence: "Every summer, cities get hotter than the countryside around them.", suggestion: "Proofread once more aloud before submitting."}]};
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const mkCtx = async (o, viewport) => {
    const ctx = await browser.newContext({viewport: viewport || {width: 1280, height: 900}, serviceWorkers: "block", deviceScaleFactor: SHOTS ? 2 : 1});
    Object.assign(ctx, {bodies: [], mode: "ok"});
    await ctx.route(/generativelanguage\.googleapis\.com/, route => {
      const t = textOf(route.request().postData() || ""); ctx.bodies.push(t);
      if (ctx.mode === "500") return route.fulfill({status: 500, contentType: "application/json", body: JSON.stringify({error: {message: "Internal error"}})});
      const reply = ctx.mode === "bad" ? {summary: "Looks fine", criteria: [{criterion: "All", status: "Excellent"}]} : /review a student's draft against their assignment's rubric/.test(t) ? REPLY : {};
      route.fulfill({status: 200, contentType: "application/json", body: JSON.stringify({candidates: [{content: {parts: [{text: JSON.stringify(reply)}]}, finishReason: "STOP"}]})});
    });
    await ctx.route(/\/v1\/ai$/, route => route.fulfill({status: 500, body: "{}"}));
    await ctx.addInitScript(([seed, o]) => {
      if (o.key) { window.__SB_TEST = true; window.__SB_ADULT = true; window.__SB_OWN_KEYS = true; }   // the own Gemini key belongs to an allowed adult account
      try {
        if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); }
        if (o.key) { localStorage.setItem("studyboard:aiKeys", JSON.stringify({gemini: "AIzaTESTTESTTESTTESTTESTTEST12345"})); localStorage.setItem("studyboard:aiConsent", JSON.stringify({gemini: {v: 1, at: 1}})); }
        if (o.free) localStorage.setItem("studyboard:paywall-test", "1");
      } catch (e) {}
    }, [SEED(), o]);
    return ctx;
  };
  const open = async ctx => {
    const page = await ctx.newPage(); page.errs = [];
    page.on("pageerror", e => page.errs.push(e.message));
    page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) page.errs.push(m.text()); });
    await page.goto(base); await page.waitForSelector("#view", {state: "attached"}); await page.waitForFunction(() => window.__sbProStudy && window.SBRUBRIC);
    await page.waitForTimeout(700); return page;
  };
  const act = (page, a, id) => page.evaluate(([a, id]) => { const b = document.createElement("button"); b.dataset.act = a; if (id) b.dataset.id = id; b.style.display = "none"; document.body.appendChild(b); b.click(); b.remove(); }, [a, id || ""]);
  const task = (page, id) => page.evaluate(id => window.__sbProStudy.state().tasks[id], id);
  const fits = page => page.evaluate(() => { const d = document.querySelector("dialog[open]"), w = document.documentElement; return w.scrollWidth <= w.clientWidth + 1 && (!d || [...d.querySelectorAll(".sheet-body, .sheet-foot, .rbx-item, .rbx-row")].every(x => x.scrollWidth <= x.clientWidth + 1)); });
  // Rubric Check is Writing Studio's Rubric tab (after Outline): the paper on My Doc is the draft it reads
  const openRub = (page, id) => page.evaluate(id => { const b = document.createElement("button"); b.dataset.act = "ws-open"; b.dataset.id = id; b.dataset.wsTo = "rubric"; b.style.display = "none"; document.body.appendChild(b); b.click(); b.remove(); }, id);
  const addDoc = async (page, text) => { await page.click('#dlg[open] [data-ws-tab="doc"]'); await page.fill("[data-ws-draft]", text); await page.click("[data-ws-check]"); await page.waitForSelector("#dlg[open] .ws-res"); await page.click('#dlg[open] [data-ws-tab="rubric"]'); await page.waitForSelector("#dlg[open] .rbx-from"); };

  /* Pro with a key */
  const ctx = await mkCtx({key: true}), page = await open(ctx);
  await act(page, "edit-task", "t1"); await page.waitForSelector('#dlg[open] [data-act="ws-open"]');
  ok(await page.locator('#dlg[open] [data-act="rb-check"]').count() === 1, "a task with a rubric has Check Against Rubric in its sheet (beside Writing Studio)");
  await openRub(page, "t1"); await page.waitForSelector("#dlg[open] .ws-tabs [data-rb-rub], #dlg[open] [data-rb-rub]");
  const tabs = await page.$$eval("#dlg[open] .ws-tab", x => x.map(e => e.textContent.replace(/\s*\d+$/, "").trim()));
  ok(tabs.join() === "Sources,Quotes,Outline,My Doc,Citations,Rubric,Submit" && await page.getAttribute('#dlg[open] [data-ws-tab="rubric"]', "aria-selected") === "true", "Writing Studio has a Rubric tab, after Citations: " + tabs.join());
  await page.waitForFunction(() => /Clear, arguable thesis/.test(document.querySelector("[data-rb-rub]").value));
  ok(/From this task's notes/.test(await page.textContent("[data-rb-rubsrc]")) && (await page.textContent("[data-rb-cr]")).trim() === "5 criteria found", "the rubric fills in from the task's notes");
  ok(/sent only to Google \(Gemini\), with your own AI key/.test(await page.textContent("#dlg[open] .rbx-priv")), "it says the draft goes only to the student's own AI provider");
  ok(/never writes or rewrites your work/.test(await page.textContent("#dlg[open] .ws-body")), "and that it never writes the student's work");
  ok(/Add your paper on My Doc first/.test(await page.textContent("#dlg[open] .ws-body")) && await page.locator("#dlg[open] [data-rb-draft]").count() === 0, "no paper yet: it points to My Doc (no second place to paste it)");
  await page.click("[data-rb-go]"); await page.waitForSelector(".rbx-err");
  ok(/Add your draft first/.test(await page.textContent(".rbx-err")) && ctx.bodies.length === 0, "no draft: it asks for one and sends nothing");
  await addDoc(page, DRAFT);
  ok(/Checking your paper from My Doc \(about \d+ words\)/.test(await page.textContent("#dlg[open] .rbx-from")), "with the paper on My Doc, that's what it checks");
  await page.click("[data-rb-go]"); await page.waitForSelector("#dlg[open] .rbx-list .rbx-item");
  const sent = ctx.bodies.join("\n");
  ok(/Cooling Cities With Parks/.test(sent) && /1\. Clear, arguable thesis in the introduction \(20 points\)/.test(sent) && /5\. Grammar, spelling and mechanics/.test(sent), "the prompt has the paper and the numbered criteria");
  ok(/Never write, rewrite, complete or paraphrase/.test(sent) && /feedback only/.test(sent), "the system prompt forbids writing the student's work");
  const items = await page.$$eval("#dlg[open] .rbx-item", x => x.map(e => ({st: e.querySelector(".rbx-st").textContent, t: e.querySelector("b").textContent, q: (e.querySelector(".rbx-q") || {}).textContent || "", tip: (e.querySelector(".rbx-tip") || {}).textContent || ""})));
  ok(items.length === 5 && items.map(x => x.st).join() === "Missing,Weak,OK,Strong,Strong", "one result per criterion, the fixes first, most points at risk first: " + items.map(x => x.st).join());
  ok(items[3].t === "Clear, arguable thesis in the introduction" && /From your draft: “I argue that urban green space/.test(items[3].q), "with the rubric's wording and a quote from the draft");
  ok(items[0].q === "Not found in your draft." && /Name the strongest objection/.test(items[0].tip), "a missing criterion has no quote and one suggestion");
  ok(/Likely score\s*around 70 of 100/.test(await page.textContent("#dlg[open] .rbx-score")) && /Between 61 and 78/.test(await page.textContent("#dlg[open] .rbx-score")), "the result leads with a likely score from the levels and points: " + (await page.textContent("#dlg[open] .rbx-score")).replace(/\s+/g, " ").trim());
  ok(/Fix These 3/.test(await page.textContent("#dlg[open] .rbx-h")) && /about 17 of 20 points at risk/.test(await page.textContent("#dlg[open] .rbx-fixes .rbx-item")), "each fix says the points at risk, and each criterion's points show once");
  ok(await page.evaluate(() => { const t = window.__sbProStudy.state().tasks.t1; return t.rubricRuns.length === 1 && t.rubricRuns[0].sc.mid === 70 && t.rubricRuns[0].rows[2].tip; }), "the check is saved on the task");
  ok(/needs more scholarly sources/.test(await page.textContent("#dlg[open] .rbx-sum")), "a short summary on top");
  ok(await fits(page), "the results fit at 1280px");
  const save = "#dlg[open] [data-rb-save]";
  ok((await page.textContent(save)).trim() === "Add 2 Steps to This Task", "Weak and Missing can be added as steps");
  await page.click(save); await page.waitForTimeout(300);
  let t1 = await task(page, "t1");
  ok(t1.checklist.length === 3 && /^Uses at least 4 scholarly sources, cited in MLA: Add at least three more/.test(t1.checklist[1].text) && /^Addresses a counterargument: /.test(t1.checklist[2].text), "two steps added, each with its suggestion");
  ok((await page.textContent(save)).trim() === "Added 2 Steps" && await page.isDisabled(save), "the button says they were added");
  await page.click("#toastUndo"); await page.waitForTimeout(300);
  t1 = await task(page, "t1");
  ok(t1.checklist.length === 1, "Undo takes the steps back off");
  await page.click('#dlg[open] [data-ws-tab="sources"]'); await page.click('#dlg[open] [data-ws-tab="rubric"]'); await page.waitForSelector("#dlg[open] .rbx-list");
  ok(true, "the result is still there after switching tabs");
  await page.click("#dlg[open] [data-rb-back]"); await page.waitForSelector("[data-rb-go]");
  ctx.mode = "bad"; await page.click("[data-rb-go]"); await page.waitForSelector(".rbx-err");
  ok(/didn't make sense/.test(await page.textContent(".rbx-err")) && await page.locator("[data-rb-rub]").count() === 1, "a garbled reply says so and keeps what was entered");
  ctx.mode = "500"; await page.click("[data-rb-go]"); await page.waitForFunction(() => { const e = document.querySelector(".rbx-err"); return e && /busy/.test(e.textContent); }, null, {timeout: 30000});
  ok(true, "an AI error shows the AI's message: " + await page.textContent(".rbx-err"));
  ok(page.errs.length === 0, "no console errors (Pro): " + page.errs.join(" | "));

  /* A rubric from the school site */
  await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  await openRub(page, "t2"); await page.waitForFunction(() => { const r = document.querySelector("[data-rb-rub]"); return r && /Recommendation is stated first \(10 points\)/.test(r.value); });
  ok(/school site/.test(await page.textContent("[data-rb-rubsrc]")), "a Canvas rubric fills the rubric in");
  // a rubric pasted in one run into the task's notes, as school sites often give it
  await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  await openRub(page, "t5"); await page.waitForFunction(() => { const r = document.querySelector("[data-rb-rub]"); return r && /Evidence \(25 points\)/.test(r.value); });
  ok(/rubric in this task's notes/.test(await page.textContent("[data-rb-rubsrc]")) && (await page.textContent("[data-rb-cr]")).trim() === "3 criteria found" && !/900-1100/.test(await page.inputValue("[data-rb-rub]")), "an inline rubric in the notes fills in, one criterion a line, without the instructions before it");
  // Check Against Rubric (the task sheet's button, a notice, a step) opens the same check on its own, with the saved result and the paper from My Doc
  await page.keyboard.press("Escape"); await page.waitForTimeout(200); await act(page, "rb-check", "t1"); await page.waitForSelector("#dlg[open] .rbx-sheet .rbx-score");
  ok(await page.locator("#dlg[open] .ws-tabs").count() === 0, "Check Against Rubric opens Rubric Check on its own sheet, with the saved result");
  await page.click("#dlg[open] [data-rb-back]"); await page.waitForSelector("#dlg[open] [data-rb-draft]");
  ok(/Cooling Cities With Parks/.test(await page.inputValue("#dlg[open] [data-rb-draft]")) && /from Writing Studio/.test(await page.textContent("#dlg[open] [data-rb-draftsrc]")), "its draft is the paper on My Doc");
  await ctx.close();

  /* Phone */
  const pctx = await mkCtx({key: true}, {width: 390, height: 844}), pp = await open(pctx);
  await openRub(pp, "t1"); await pp.waitForFunction(() => /Clear, arguable/.test((document.querySelector("[data-rb-rub]") || {}).value || ""));
  ok(await fits(pp), "the Rubric tab fits at 390px");
  await addDoc(pp, DRAFT); await pp.click("[data-rb-go]"); await pp.waitForSelector("#dlg[open] .rbx-item");
  ok(await fits(pp), "the results fit at 390px");
  ok(pp.errs.length === 0, "no console errors (phone): " + pp.errs.join(" | "));
  await pctx.close();

  /* No key */
  const nctx = await mkCtx({key: false}), np = await open(nctx);
  await openRub(np, "t1"); await np.waitForSelector("#dlg[open] [data-rb-setup]");
  ok(/Rubric Check needs AI/.test(await np.textContent("#dlg[open] .ws-body")) && !/Gemini/.test(await np.textContent("#dlg[open] .ws-body")) && nctx.bodies.length === 0, "without AI it explains (the free AI on the computer, or Pro; no Gemini key for someone new) and offers Set Up AI, sending nothing");
  await np.click("#dlg[open] [data-rb-setup]"); await np.waitForTimeout(300);
  ok(/^Turn On AI/.test(await np.evaluate(() => { const h = document.querySelector("dialog[open] .sheet-head h2"); return h ? h.textContent : ""; })), "Set Up AI opens Turn On AI");
  ok(np.errs.length === 0, "no console errors (no key): " + np.errs.join(" | "));
  await nctx.close();

  /* Free (after the free weeks): Writing Studio is Pro, but there's one free Rubric Check a month, in its own sheet */
  const fctx = await mkCtx({key: true, free: true}), fp = await open(fctx);
  await act(fp, "edit-task", "t1"); await fp.waitForSelector('#dlg[open] [data-act="ws-open"]');
  ok(/1 free this term/.test(await fp.textContent('#dlg[open] [data-act="ws-open"]')) && /1 free this month/.test(await fp.textContent('#dlg[open] [data-act="rb-check"]')), "free: Writing Studio has its free paper this term, and Rubric Check sits beside it with 1 free this month");
  ok(await fp.evaluate(() => StudyboardPlan.runsLeft("rubric", "t1") === 1 && StudyboardPlan.runsLeft("rubric", "t2") === 1), "one free check a month");
  await openRub(fp, "t1"); await fp.waitForSelector("#dlg[open] .rbx-sheet [data-rb-rub]");
  ok(await fp.locator("#dlg[open] .ws-tabs").count() === 0 && await fp.locator("#dlg[open] [data-rb-draft]").count() === 1, "the Rubric tab link opens Rubric Check on its own, not Writing Studio");
  await fp.waitForFunction(() => /Clear, arguable thesis/.test(document.querySelector("[data-rb-rub]").value));
  await fp.fill("[data-rb-draft]", DRAFT); await fp.click("[data-rb-go]"); await fp.waitForSelector("#dlg[open] .rbx-list .rbx-item");
  ok(fctx.bodies.filter(x => /review a student's draft/.test(x)).length === 1, "the free check runs");
  ok(await fp.evaluate(() => StudyboardPlan.runsLeft("rubric", "t1") === 0 && StudyboardPlan.runsLeft("rubric", "t2") === 0), "it's counted for the month, on any paper");
  await fp.keyboard.press("Escape"); await fp.waitForTimeout(200);
  await openRub(fp, "t1"); await fp.waitForSelector("#dlg[open] .rbx-list .rbx-item");
  ok(true, "its result can be opened again");
  await fp.click("#dlg[open] [data-rb-back]"); await fp.waitForSelector("[data-rb-go]");
  const sentBefore = fctx.bodies.filter(x => /review a student's draft/.test(x)).length;
  // (E1: spent, it shows the shared locked look over this rubric's own criteria, in place of the Pro sheet)
  await fp.click("[data-rb-go]"); await fp.waitForSelector('#dlg[open] .sb-locked[data-locked="rubric"]'); await fp.waitForTimeout(300);
  ok(/used this month.s free Rubric Check/.test(await fp.textContent('#dlg[open] .sb-locked[data-locked="rubric"] .pro-peek-cta')) && await fp.locator('#dlg[open] .sb-locked[data-locked="rubric"] .pro-peek-in[inert] .rbx-lk li').count() >= 1 && fctx.bodies.filter(x => /review a student's draft/.test(x)).length === sentBefore, "a second check that month shows the locked look and sends nothing");
  await twoShots(fp, "locked-rubric-check-free", '#dlg[open] .sb-locked[data-locked="rubric"]');
  await fp.keyboard.press("Escape"); await fp.waitForTimeout(200);
  await act(fp, "ws-open", "t2"); await fp.waitForSelector("#askDlg[open]");
  ok(/one free paper a term/.test(await fp.textContent("#askDlg")), "Writing Studio offers its one free paper a term");
  await fp.click("#askDlg #askNo"); await fp.waitForTimeout(200);
  ok(fp.errs.length === 0, "no console errors (free): " + fp.errs.join(" | "));
  await fctx.close();

  await browser.close(); server.close();
  console.log(`\nrubric-check e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
