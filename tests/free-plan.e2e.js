// node tests/free-plan.e2e.js (Playwright + Chromium; see tests/pw.js). SHOTS=<dir> also saves screenshots there, at 2x.
// The free plan's "one of each" (PLAN.unlocked), the one locked look, the Pro sheet and the five offer moments (10-plan.js, 99-pro.js,
// 99-offers.js, 99-pro-pace.js), free and Pro, at 1280x900 and 390x844:
// - each term the first exam, paper and presentation get every Pro tool until they're due: the Prep Plan's forecast is behind the
//   locked look with "Try Free on This Exam"; one tap (and a yes) unlocks it, "This exam is unlocked: Pro tools free until Oct 14",
//   and the forecast, Last Look and Mock Exam open in full on it; another exam then shows the locked look with "Unlock with Pro"
// - one locked look everywhere (Forecast, Last Look, Mock Exam, Stuck?): blurred, never readable, one line and one button
// - Mock Exam's button in Today's Plan stays when the free one is spent, tagged PRO
// - the free Pro sheet: a lead line from the calendar, the price and the buy button on a phone's first screen, the four products
//   with their pieces, no compare table, no accuracy figures, "Always free", one primary button
// - the five offer moments, one a day, all paced (SBPACE): an exam 5 to 10 days out with the free one used, a course under its
//   goal, 3+ overdue sessions (after this month's Fix My Week), a class about to start (after this month's 2 free classes), a paper
//   due within a week with no draft; any other automatic upsell is refused by SBPACE
// - Fix My Week: one free Autopilot run a month, with Undo
// - no Studyboard AI Pro for free students outside the 2-week trial: an AI step on the unlocked exam uses the student's own AI
const path = require("path"), fs = require("fs"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const SHOTS = process.env.SHOTS || "";
if (SHOTS) fs.mkdirSync(SHOTS, {recursive: true});
const shot = async (page, name) => { if (SHOTS) await page.screenshot({path: path.join(SHOTS, name + ".png")}); };
const mk = (browser, w, h, o) => F.mk(browser, w, h, Object.assign({dsf: SHOTS ? 2 : 1}, o || {}));
const P = (page, fn, arg) => page.evaluate(fn, arg);
const settle = (page, ms) => page.waitForTimeout(ms || 400);
const close = page => P(page, () => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
const txt = (page, sel) => P(page, s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; }, sel);
const prim = page => P(page, () => { const d = [...document.querySelectorAll("dialog[open]")].pop() || document; return [...d.querySelectorAll(".btn.primary")].filter(b => b.getClientRects().length && getComputedStyle(b).visibility !== "hidden").map(b => b.textContent.trim()); });
// the locked look: blurred and inert, with one line and one button
const looks = page => P(page, () => [...document.querySelectorAll(".sb-locked")].filter(e => e.getClientRects().length).map(e => ({f: e.dataset.locked, inert: e.querySelector(".pro-peek-in").hasAttribute("inert") && e.querySelector(".pro-peek-in").getAttribute("aria-hidden") === "true",
  blur: /blur/.test(getComputedStyle(e.querySelector(".pro-peek-in")).filter), btns: [...e.querySelectorAll(".pro-peek-cta button")].map(b => b.textContent.trim()), badge: !!e.querySelector(".pro-peek-cta .pro-badge")})));
// a fresh day for the offers: what was shown and turned down so far is forgotten, then the app opens again
async function reopen(page){
  await settle(page, 600);
  await P(page, () => {
    for (const k of ["studyboard:pace", "studyboard:proShownAt", "studyboard:reviewQuietUntil", "studyboard:goneAt"]) localStorage.removeItem(k);
    const st = window.__sbProStudy.state(); st.settings = Object.assign({}, st.settings, {offers: {}, moments: {}});
    const s = JSON.parse(localStorage.getItem("coursework:v2")); s.settings = Object.assign({}, s.settings, {offers: {}, moments: {}}); localStorage.setItem("coursework:v2", JSON.stringify(s));
  });
  await page.reload(); await page.waitForSelector("#view", {state: "attached"}); await settle(page, 1800);
}
const take = (page, kind, id) => P(page, ([k, i]) => window.StudyboardPlan.takeRun(k, i, {quiet: true}), [kind, id]);
// the free tastes (a Quick Check, Teach It Back, the finals Mock Exam) used, so a moment has the day to itself
const tastesUsed = async page => { await take(page, "quiz", "q"); await take(page, "teach", "ex1"); await take(page, "mock", "x"); };
const paced = page => P(page, () => window.SBPACE.log().seen.map(x => x.k));

// the sample term: PHYS 101's Midterm in 10 days (with a prep plan), HIST 210's Final Exam in 7 days
const seed = o => { const s = F.SEED(); o = o || {};
  s.courses.push({id: "c2", name: "History", code: "HIST 210", color: "#C79A12", grading: {goal: 90}});
  s.tasks.push({id: "ex2", title: "Final Exam", courseId: "c2", type: "Exam", due: F.plus(7), start: F.plus(7), time: "13:00", status: "todo", priority: "high", weight: 40});
  if (o.marks) s.tasks.push(
    {id: "h1", title: "Source Analysis", courseId: "c2", type: "Assignment", due: F.plus(-20), start: F.plus(-20), status: "done", priority: "med", weight: 15, mark: {got: 68, outOf: 100}},
    {id: "h2", title: "Map Quiz", courseId: "c2", type: "Quiz", due: F.plus(-12), start: F.plus(-12), status: "done", priority: "med", weight: 15, mark: {got: 72, outOf: 100}},
    {id: "h3", title: "Reading Response", courseId: "c2", type: "Assignment", due: F.plus(12), start: F.plus(12), status: "todo", priority: "med", weight: 30});
  if (o.overdue) s.tasks.filter(t => /^s[123]$/.test(t.id)).forEach((t, i) => { t.start = t.due = F.plus(-1 - i); });
  if (o.cls) s.courses[0].meetings = [{id: "m1", kind: "Lecture", days: [0], start: "10:05", end: "10:55", where: "Hall A"}];
  if (o.paper) s.tasks.push(
    {id: "pp1", title: "Research Paper on the Cold War", courseId: "c2", type: "Assignment", due: F.plus(5), start: F.plus(1), hours: 4, status: "todo", priority: "high"},
    {id: "pp0", title: "Argumentative Essay", courseId: "c1", type: "Assignment", due: F.plus(20), start: F.plus(15), hours: 3, status: "todo", priority: "med"});
  return s; };

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    for (const [W, H] of [[390, 844], [1280, 900]]) {
      const tag = W < 600 ? "phone" : "desktop";

      /* ---- The free Pro sheet ---- */
      {
        const {ctx, page} = await mk(browser, W, H, {free: true, seed: seed()});
        await P(page, () => window.StudyboardPlan.openSheet("")); await page.waitForSelector("dialog[open] .plan-sheet"); await settle(page, 500);
        const sh = await P(page, () => { const d = document.querySelector("dialog[open]"), r = s => { const e = d.querySelector(s); return e ? e.getBoundingClientRect() : null; };
          const buy = [...d.querySelectorAll(".plan-prices ~ .btn.primary, .btn.primary")].find(b => /Get Pro/.test(b.textContent));
          return {lead: (d.querySelector(".plan-lead") || {}).textContent || "", price: r(".plan-prices"), buy: buy ? buy.getBoundingClientRect() : null, H: innerHeight,
            prods: [...d.querySelectorAll(".pro-products .pp-prod:not(.pp-also)")].map(p => ({name: p.querySelector("b").textContent.trim(), pieces: [...p.querySelectorAll(".pp-pieces span")].map(x => x.textContent.trim())})),
            table: d.querySelectorAll(".plan-compare, table").length, text: d.innerText}; });
        ok(/^Your HIST 210 Final Exam is in 7 days\./.test(sh.lead), `${tag}: the sheet opens with a line from the calendar (the next exam): ${sh.lead}`);
        ok(sh.price && sh.buy && sh.buy.bottom <= sh.H && sh.price.top < sh.H, `${tag}: the price and the buy button are on the first screen: buy bottom ${sh.buy && Math.round(sh.buy.bottom)} of ${sh.H}`);
        ok(JSON.stringify(sh.prods.map(p => p.name)) === JSON.stringify(["Exam Coach", "Class Capture", "Assignment Coach", "Autopilot"]), `${tag}: four products: ` + sh.prods.map(p => p.name).join(", "));
        const pieces = sh.prods.flatMap(p => p.pieces);
        ok(["Exam Day Forecast", "Mock Exam", "Last Look", "Capture This Class", "Writing Studio", "Rubric Check", "Rehearse", "Stuck?"].every(x => pieces.includes(x)), `${tag}: each lists its pieces by name: ` + pieces.join(", "));
        ok(sh.table === 0 && !/accura|\d+%\s*of the time|Right ~/i.test(sh.text), `${tag}: no compare table and no accuracy figures`);
        ok(/Always free:/.test(sh.text) && /Free each term: one exam, one paper and one presentation/.test(sh.text), `${tag}: "Always free" and the free plan's one of each`);
        const pr = await prim(page);
        ok(pr.length === 1 && /Get Pro/.test(pr[0]), `${tag}: one primary button, the buy button: ` + JSON.stringify(pr));
        ok(!/—|!/.test(sh.text.replace(/Terms of Use[\s\S]*/, "")), `${tag}: no em dashes or exclamation marks`);
        ok(await F.noHScroll(page) && await F.dlgScroll(page), `${tag}: nothing scrolls sideways`);
        await shot(page, `pro-sheet-free-${tag}-first-screen`);
        // the full sheet, in one picture
        const full = await P(page, () => { const d = document.querySelector("dialog[open] .sheet-body") || document.querySelector("dialog[open] .plan-sheet"); return d.scrollHeight + 400; });
        await page.setViewportSize({width: W, height: Math.max(H, Math.min(full + 300, 4000))}); await P(page, () => { const b = document.querySelector("dialog[open] .sheet-body"); if (b) { b.style.maxHeight = "none"; b.style.overflow = "visible"; } const d = document.querySelector("dialog[open]"); d.style.maxHeight = "none"; d.style.top = "0"; d.style.bottom = "auto"; d.style.transform = "none"; d.style.position = "absolute"; }); await settle(page, 300);
        await shot(page, `pro-sheet-free-${tag}-full`);
        await page.setViewportSize({width: W, height: H});
        ok(page.errs.length === 0, `${tag}: no page errors: ` + page.errs.join(" | "));
        await ctx.close();
      }

      /* ---- One of each: the exam, unlocked; the locked look elsewhere ---- */
      {
        const {ctx, page} = await mk(browser, W, H, {free: true, ai: true, seed: seed()});
        ok(await P(page, () => !window.StudyboardPlan.unlocked("ex1") && window.StudyboardPlan.canUnlock("ex1")), `${tag}: free: the Midterm isn't unlocked yet, and can be`);
        await F.act(page, "exam-plan", "ex1"); await page.waitForSelector("#ppBody .sb-locked"); await settle(page, 400);
        let lk = await looks(page);
        const fc = lk.find(x => x.f === "forecast");
        ok(fc && fc.inert && fc.blur && fc.btns.length === 1 && fc.btns[0] === "Try Free on This Exam" && fc.badge, `${tag}: the forecast is behind the locked look, with one button: ` + JSON.stringify(fc));
        ok(await page.locator("#ppBody .pp-fc-today").count() === 0 || await page.locator("#ppBody .sb-locked .pp-fc-today").count() === 0, `${tag}: today's readiness, when there is one, stays readable`);
        await P(page, () => { const e = document.querySelector('#ppBody .sb-locked[data-locked="forecast"]'); e.scrollIntoView({block: "center"}); }); await settle(page, 300);
        await shot(page, `locked-forecast-free-${tag}`);
        await close(page); await settle(page, 300);
        // Last Look, before the unlock: the first few clear, the rest behind the same locked look
        await F.act(page, "look-open", "ex1"); await settle(page, 900);
        lk = await looks(page);
        const ll = lk.find(x => x.f === "lastlook");
        ok(ll && ll.inert && ll.btns.length === 1 && ll.btns[0] === "Try Free on This Exam" && ll.badge, `${tag}: Last Look: the same locked look: ` + JSON.stringify(lk));
        await P(page, () => document.querySelector('.sb-locked[data-locked="lastlook"] .pro-peek-cta').scrollIntoView({block: "center"})); await settle(page, 300);
        await shot(page, `locked-lastlook-free-${tag}`);
        ok(await F.dlgScroll(page) && (await prim(page)).length <= 1, `${tag}: Last Look fits, with one primary button`);
        await close(page); await settle(page, 300);
        await F.act(page, "exam-plan", "ex1"); await page.waitForSelector('#ppBody .sb-locked[data-locked="forecast"]'); await settle(page, 400);
        await page.click('#ppBody .sb-locked[data-locked="forecast"] .sb-lock-btn'); await page.waitForSelector("#askDlg[open]");
        const ask = await txt(page, "#askDlg[open]");
        ok(/Try Pro Free on This Exam\?/.test(ask) && /PHYS 101 Midterm/.test(ask) && /until Oct 14/.test(ask), `${tag}: it asks first, naming the exam and the date: ${ask}`);
        await page.click('#askDlg[open] button[type="submit"]'); await settle(page, 900);
        ok(await P(page, () => window.StudyboardPlan.unlocked("ex1") && window.StudyboardPlan.runsLeft("forecast") === 0), `${tag}: the Midterm is unlocked, and this term's free exam is used`);
        await page.waitForSelector("#ppBody .pp-unlocked");
        const line = await txt(page, "#ppBody .pp-unlocked");
        ok(line === "This exam is unlocked: Pro tools free until Oct 14", `${tag}: the unlocked line: ${line}`);
        ok(!(await looks(page)).some(x => x.f === "forecast") && /Exam Day Forecast/.test(await txt(page, "#ppBody .pp-fc")), `${tag}: the forecast now shows in full`);
        await P(page, () => document.querySelector("#ppBody .pp-unlocked").scrollIntoView({block: "start"})); await settle(page, 300);
        await shot(page, `unlocked-exam-line-free-${tag}`);
        // No Studyboard AI Pro for free students outside the 2-week trial: an AI step on the unlocked exam runs on the student's
        // own AI (here their Gemini key), exactly as before, and nothing goes to Studyboard's AI server
        const proHits = []; await ctx.route(/ai\.studyboardapp\.com/, r => { proHits.push(r.request().url()); r.abort(); });
        const before = ctx.aiCalls.length;
        const aiRes = await P(page, () => ({free: typeof window.StudyboardPlan.aiFree, cap: typeof window.__sbPlanObj().AI_ITEM_CAP, item: typeof window.__sbPlanObj().aiItem}));
        // Quick Check on the unlocked exam's first topic: its questions are written by AI
        await close(page); await settle(page, 200);
        await P(page, () => { const ex = window.__sbProStudy.state().tasks.ex1; window.SBQUICK.open("ex1", ex.prep.topics[0].id); });
        for (let i = 0; i < 40 && ctx.aiCalls.length === before; i++) await settle(page, 200);
        await settle(page, 500);
        ok(aiRes.free === "undefined" && aiRes.cap === "undefined" && aiRes.item === "undefined" && proHits.length === 0 && ctx.aiCalls.length > before,
          `${tag}: the unlocked exam makes no Studyboard AI Pro call: its AI step used the student's own AI: ` + JSON.stringify(Object.assign(aiRes, {proHits: proHits.length, own: ctx.aiCalls.length - before})));
        await close(page); await settle(page, 200);
        await F.act(page, "exam-plan", "ex1"); await page.waitForSelector("#ppBody .pp-unlocked"); await settle(page, 400);
        ok(await F.noHScroll(page) && await F.dlgScroll(page), `${tag}: the unlocked plan fits`);
        await close(page); await settle(page, 300);
        // Last Look on the unlocked exam: every item
        await F.act(page, "look-open", "ex1"); await settle(page, 900);
        ok((await looks(page)).length === 0, `${tag}: Last Look on the unlocked exam has no locked look`);
        await close(page); await settle(page, 300);
        // Mock Exam: this term's free one spent, on another exam: the locked look
        await take(page, "mock", "x"); await settle(page, 300);
        await F.act(page, "mock-open", "ex2"); await settle(page, 900);
        lk = await looks(page);
        const mo = lk.find(x => x.f === "mock");
        ok(mo && mo.inert && mo.btns.length === 1 && mo.btns[0] === "Unlock with Pro" && /Final Exam/.test(await txt(page, "dialog[open]")), `${tag}: Mock Exam, spent: the locked look over the exam's own topics: ` + JSON.stringify(mo));
        ok((await prim(page)).length <= 1, `${tag}: one primary button on the locked Mock Exam`);
        await shot(page, `locked-mock-free-${tag}`);
        await close(page); await settle(page, 300);
        await F.act(page, "mock-open", "ex1"); await settle(page, 900);
        ok(!(await looks(page)).length && await page.locator("dialog[open] form.mock-setup").count() === 1, `${tag}: Mock Exam on the unlocked exam opens in full, with the free one spent: ` + JSON.stringify(await looks(page)) + (await txt(page, "dialog[open]")).slice(0, 300));
        await close(page); await settle(page, 300);
        // Stuck?: the free ones spent: the same locked look
        await take(page, "solve", "a"); await take(page, "solve", "b"); await settle(page, 300);
        await F.act(page, "solve-open"); await settle(page, 900);
        lk = await looks(page);
        const sv = lk.find(x => x.f === "solve");
        ok(sv && sv.inert && sv.btns.length === 1 && sv.btns[0] === "Unlock with Pro", `${tag}: Stuck?, spent: the locked look: ` + JSON.stringify(lk));
        await shot(page, `locked-stuck-free-${tag}`);
        await close(page); await settle(page, 300);
        ok(page.errs.length === 0, `${tag}: no page errors: ` + page.errs.join(" | "));
        await ctx.close();
      }

      /* ---- Mock Exam's button stays, tagged PRO, when the free one is spent ---- */
      {
        const s = seed(); const s3 = s.tasks.find(t => t.id === "s3"); s3.start = s3.due = F.plus(0);
        const {ctx, page} = await mk(browser, W, H, {free: true, seed: s});
        await take(page, "mock", "x"); await P(page, () => window.__sbProStudy.render()); await settle(page, 600);
        const b = await P(page, () => [...document.querySelectorAll('.pm-btn[data-kind="mock"]')].filter(x => x.getClientRects().length).map(x => ({t: x.textContent.trim(), aria: x.getAttribute("aria-label") || "", badge: !!x.querySelector(".pro-badge")})));
        ok(b.length >= 1 && b.every(x => x.badge && /Pro/.test(x.aria)), `${tag}: Mock Exam in Today's Plan stays, tagged PRO: ` + JSON.stringify(b));
        await ctx.close();
      }

      /* ---- The five offer moments ---- */
      // 1. an exam 5 to 10 days out, with this term's free exam used on another
      {
        const {ctx, page} = await mk(browser, W, H, {free: true, seed: seed()});
        await take(page, "forecast", "ex1"); await tastesUsed(page); await reopen(page);
        const c = await txt(page, '.offer-card[data-offer="up"]');
        ok(/HIST 210 Final Exam in 7 days\./.test(c) && /free exam went to your PHYS 101 Midterm/.test(c) && /See Pro/.test(c), `${tag}: moment 1, an exam 5 to 10 days out with the free one used: ${c}`);
        ok((await paced(page)).includes("up:exam"), `${tag}: paced as up:exam`);
        await P(page, () => document.querySelector('.offer-card[data-offer="up"]').scrollIntoView({block: "center"})); await settle(page, 200);
        await shot(page, `moment1-exam-free-${tag}`);
        await page.click('.offer-card[data-offer="up"] [data-act="offer-go"]'); await page.waitForSelector("dialog[open] .plan-sheet");
        ok(/Final Exam: with Pro it gets the Exam Day Forecast/.test(await txt(page, "dialog[open] .plan-reason")), `${tag}: See Pro opens the sheet, saying why`);
        ok(page.errs.length === 0, `${tag}: no page errors: ` + page.errs.join(" | "));
        await ctx.close();
      }
      // 2. a mark puts a course under its goal (this month's free Fix This Grade for it used)
      {
        const {ctx, page} = await mk(browser, W, H, {free: true, seed: seed({marks: true})});
        await take(page, "fix", "c2"); await tastesUsed(page); await reopen(page);
        const r = await P(page, () => { const b = document.querySelector('[data-act="ftg-pro"]'); const row = b && b.closest(".pn-row, li, .plan-note, div"); return row ? row.innerText.replace(/\s+/g, " ") : ""; });
        ok(/HIST 210 is at 70/.test(r) && /under your goal of 90/.test(r), `${tag}: moment 2, a course under its goal: ${r}`);
        ok((await paced(page)).includes("up:ftg"), `${tag}: paced as up:ftg`);
        await P(page, () => document.querySelector('[data-act="ftg-pro"]').scrollIntoView({block: "center"})); await settle(page, 200);
        await shot(page, `moment2-goal-free-${tag}`);
        await ctx.close();
      }
      // 3. 3 or more overdue sessions: first this month's free Fix My Week, then (used) Autopilot with Pro
      {
        const {ctx, page} = await mk(browser, W, H, {free: true, seed: seed({overdue: true})});
        await tastesUsed(page); await reopen(page);
        let pain = await txt(page, ".ap-pain");
        ok(/^3 study sessions are overdue/.test(pain) && /Fix My Week/.test(pain) && /1 free this month/i.test(pain), `${tag}: overdue sessions, with this month's free Fix My Week: ${pain}`);
        await P(page, () => document.querySelector(".ap-pain").scrollIntoView({block: "center"})); await settle(page, 200);
        await shot(page, `fix-my-week-free-${tag}`);
        const before = await P(page, () => ["s1", "s2", "s3"].map(id => window.__sbProStudy.state().tasks[id].due));
        await page.click('.ap-pain [data-act="ap-fixweek"]'); await settle(page, 1200);
        const after = await P(page, () => ["s1", "s2", "s3"].map(id => window.__sbProStudy.state().tasks[id].due));
        const toastT = await txt(page, "#toastMsg");
        ok(after.every(d => d >= "2026-10-04") && JSON.stringify(after) !== JSON.stringify(before), `${tag}: Fix My Week moves the overdue sessions: ${before} -> ${after}`);
        ok(/Autopilot moved/.test(toastT) && /free Fix My Week/.test(toastT) && await P(page, () => window.StudyboardPlan.runsLeft("week") === 0), `${tag}: says so, with this month's free one used: ${toastT}`);
        await ctx.close();
      }
      {
        const {ctx, page} = await mk(browser, W, H, {free: true, seed: seed({overdue: true})});
        await take(page, "week", ""); await tastesUsed(page); await reopen(page);
        const pain = await txt(page, ".ap-pain");
        ok(/^3 study sessions are overdue/.test(pain) && /Let Autopilot Fix It/.test(pain) && await page.locator(".ap-pain .pro-badge").count() === 1, `${tag}: moment 3, overdue sessions with Fix My Week used: ${pain}`);
        ok((await paced(page)).includes("up:autopilot"), `${tag}: paced as up:autopilot`);
        await P(page, () => document.querySelector(".ap-pain").scrollIntoView({block: "center"})); await settle(page, 200);
        await shot(page, `moment3-overdue-free-${tag}`);
        await ctx.close();
      }
      // 4. a class about to start, with this month's 2 free classes used
      {
        const {ctx, page} = await mk(browser, W, H, {free: true, seed: seed({cls: true})});
        await take(page, "lecture", "a"); await take(page, "lecture", "b"); await tastesUsed(page); await reopen(page);
        const c = await P(page, () => { const e = document.querySelector(".pmo-card.pmo-up"); return e ? {t: e.innerText.replace(/\s+/g, " "), prim: [...e.querySelectorAll(".btn")].map(b => b.textContent.trim()), primary: e.querySelectorAll(".btn.primary").length} : null; });
        ok(c && /PHYS 101 .*starts at 10:05/.test(c.t) && /used this month's 2 free classes/.test(c.t) && JSON.stringify(c.prim) === '["Record With Pro"]' && c.primary === 0, `${tag}: moment 4, a class about to start: ` + JSON.stringify(c));
        ok((await paced(page)).includes("up:class"), `${tag}: paced as up:class`);
        await P(page, () => document.querySelector(".pmo-card.pmo-up").scrollIntoView({block: "center"})); await settle(page, 200);
        await shot(page, `moment4-class-free-${tag}`);
        await page.click('.pmo-card.pmo-up [data-act="pm-class-pro"]'); await page.waitForSelector("dialog[open] .plan-sheet");
        ok(/Capture This Class for every class/.test(await txt(page, "dialog[open] .plan-reason")), `${tag}: Record With Pro opens the Pro sheet`);
        ok(await F.noHScroll(page), `${tag}: fits`);
        await ctx.close();
      }
      // 5. a paper due within a week with no draft, this term's free paper used on another
      {
        const {ctx, page} = await mk(browser, W, H, {free: true, seed: seed({paper: true})});
        await take(page, "writing", "pp0"); await tastesUsed(page); await reopen(page);
        const r = await P(page, () => { const b = document.querySelector('[data-act="ws-pro"]'); const row = b && b.closest(".pn-row, li, .plan-note, div"); return row ? row.innerText.replace(/\s+/g, " ") : ""; });
        ok(/Research Paper on the Cold War/.test(r) && /due in 5 days/.test(r) && /no draft yet/.test(r), `${tag}: moment 5, a paper due within a week with no draft: ${r}`);
        ok((await paced(page)).includes("up:ws"), `${tag}: paced as up:ws`);
        await P(page, () => document.querySelector('[data-act="ws-pro"]').scrollIntoView({block: "center"})); await settle(page, 200);
        await shot(page, `moment5-paper-free-${tag}`);
        await ctx.close();
      }
    }

    /* ---- One a day, and nothing else sells Pro by itself ---- */
    {
      const {ctx, page} = await mk(browser, 390, 844, {free: true, seed: seed({overdue: true, paper: true})});
      await take(page, "forecast", "ex1"); await take(page, "week", ""); await take(page, "writing", "pp0"); await tastesUsed(page); await reopen(page);
      const k = await paced(page);
      ok(k.length === 1, "several moments at once: one a day: " + JSON.stringify(k));
      const r = await P(page, () => ({ok: ["up:quiz", "up:term", "up:finals", "up:anything"].map(x => window.SBPACE.ok(x)), list: window.SBPACE.MOMENTS}));
      ok(r.ok.every(x => x === false) && r.list.length === 5, "any other automatic upsell is refused: " + JSON.stringify(r));
      await ctx.close();
    }

    /* ---- Pro: nothing locked, no offers ---- */
    for (const [W, H] of [[390, 844], [1280, 900]]) {
      const tag = W < 600 ? "phone" : "desktop";
      const {ctx, page} = await mk(browser, W, H, {seed: seed({overdue: true, cls: true})});
      await F.act(page, "exam-plan", "ex2"); await settle(page, 900);
      ok((await looks(page)).length === 0 && await page.locator("#ppBody .pp-unlocked").count() === 0, `${tag}: Pro: no locked look and no unlocked line`);
      await close(page); await settle(page, 300);
      ok(await page.locator(".offer-card, .ap-pain, .pmo-up, [data-act=ftg-pro], [data-act=ws-pro]").count() === 0, `${tag}: Pro: none of the offer moments`);
      await P(page, () => window.StudyboardPlan.openSheet("")); await page.waitForSelector("dialog[open] .plan-sheet"); await settle(page, 400);
      ok((await prim(page)).length === 1, `${tag}: Pro: the sheet has one primary button`);
      const term = await P(page, () => { const s = document.querySelector("dialog[open] .pro-term"); return s ? {t: s.innerText.replace(/\s+/g, " "), rows: [...s.querySelectorAll(".pp-prod")].map(r => ({n: r.querySelector("b").textContent, b: [...r.querySelectorAll("button")].filter(b => !b.closest(".pt-fold")).map(b => b.textContent.trim()), tools: r.querySelectorAll('.pt-fold:not([open]) [data-act="pro-tool"]').length}))} : null; });
      // the four products, each with one shortcut and its tools folded under it, then the rest of Pro (tools only)
      const four = term ? term.rows.slice(0, 4) : [], rest = term ? term.rows.slice(4) : [];
      ok(term && /Your Pro This Term/.test(term.t) && four.length === 4 && four.every(r => r.b.length === 1 && r.tools > 0) && rest.length === 1 && rest[0].n === "Also in Your Pro" && !rest[0].b.length && rest[0].tools > 0, `${tag}: Pro: Your Pro This Term, the four products with what they did, a shortcut into each and its tools: ` + JSON.stringify(term));
      ok(await page.locator("dialog[open] .plan-prices, dialog[open] .pro-products:not(.pro-term-list)").count() === 0 && await F.dlgScroll(page), `${tag}: Pro: no prices or product pitch, and it fits`);
      await shot(page, `your-pro-this-term-pro-${tag}`);
      const full = await P(page, () => (document.querySelector("dialog[open] .sheet-body") || document.querySelector("dialog[open] .plan-sheet")).scrollHeight + 400);
      await page.setViewportSize({width: W, height: Math.max(H, Math.min(full + 300, 4000))}); await P(page, () => { const b = document.querySelector("dialog[open] .sheet-body"); if (b) { b.style.maxHeight = "none"; b.style.overflow = "visible"; } const d = document.querySelector("dialog[open]"); d.style.maxHeight = "none"; d.style.top = "0"; d.style.bottom = "auto"; d.style.transform = "none"; d.style.position = "absolute"; }); await settle(page, 300);
      await shot(page, `your-pro-this-term-pro-${tag}-full`);
      await page.setViewportSize({width: W, height: H});
      // a shortcut opens its product
      await close(page); await P(page, () => window.StudyboardPlan.openSheet("")); await page.waitForSelector("dialog[open] .pro-term"); await settle(page, 300);
      await page.click('dialog[open] .pro-term [data-prod="exam"] button'); await settle(page, 700);
      ok(await page.locator("dialog[open] .plan-sheet").count() === 0, `${tag}: Pro: Exam Coach's shortcut leaves the sheet for Exam Prep`);
      ok(page.errs.length === 0, `${tag}: no page errors: ` + page.errs.join(" | "));
      await ctx.close();
    }
    console.log(`\n${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
