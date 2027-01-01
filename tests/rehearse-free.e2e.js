// node tests/rehearse-free.e2e.js (Playwright + Chromium, fake microphone, speech recognition and AI stood in for)
// Rehearse on the free plan, from a presentation task (owner decision; the rules are in 99-present.js, the numbers in 10-plan.js):
// - FREE_PRESENTATIONS (1) a term: the first counted run of a talk claims it, bound to its task ({term, taskId, presentationId,
//   claimedAt, dueAtClaim}); that talk gets every Rehearse tool with unlimited runs: recording, stats, Since your last run,
//   coaching, Check Against Rubric and booking
// - a second talk keeps timing, the slide plan, the Ready card and booking; its recording stats, coaching, Since your last run and
//   Check Against Rubric are behind the shared locked look, over that run's real tile labels
// - a claimed talk can't be re-linked to another task; new slides for it are a new version ("New version: <date>"); slides that
//   look like another talk are asked about once ("Yes, Same Talk" / "It's a Different Talk"), at most 2 "same" answers
// - REHEARSE_FREE_BASICS false: a talk set up after the claim opens the locked look instead of the stage
// Screenshots: SHOTS=<folder> node tests/rehearse-free.e2e.js (deviceScaleFactor 2)
const assert = require("assert"), path = require("path"), fs = require("fs");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
const FX = path.join(__dirname, "fixtures"), SHOTS = process.env.SHOTS || "";
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const shot = async (page, name) => { if (SHOTS) { await page.evaluate(() => { const t = document.querySelector("#toast"); if (t) t.style.visibility = "hidden"; }); await page.waitForTimeout(100); fs.mkdirSync(SHOTS, {recursive: true}); await page.screenshot({path: path.join(SHOTS, name + ".png")}); await page.evaluate(() => { const t = document.querySelector("#toast"); if (t) t.style.visibility = ""; }); } };
const txt = (page, q) => page.evaluate(q => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; }, q);
const seed = () => { const s = F.SEED();
  s.tasks.push({id: "pr1", title: "Final Presentation", courseId: "c1", type: "Assignment", start: F.plus(0), due: F.plus(5), hours: 1, status: "todo", priority: "high",
    notes: "Talk on teen sleep, 5 to 7 minutes.", rubricText: "- A clear opening that says what the talk covers (5 points)\n- Uses evidence for each claim (10 points)"});
  s.tasks.push({id: "pr2", title: "Seminar Talk", courseId: "c1", type: "Assignment", start: F.plus(0), due: F.plus(8), hours: 1, status: "todo", priority: "med",
    notes: "Seminar presentation, 5 to 7 minutes.", rubricText: "- Clear structure (5 points)\n- Good evidence (5 points)"});
  return s; };
// a PDF of another talk entirely (three pages of text), for a file swap that doesn't look like the same talk
function otherPdf(){
  const pages = [["The Coral Reef Crisis", "BIO 110 seminar"], ["Ocean warming", "Warmer seas stress the coral"], ["Bleaching", "The coral turns white and can die"]];
  const objs = [], add = s => { objs.push(s); return objs.length; };
  const cat = add(""), pagesId = add(""), font = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"), kids = [];
  for (const [a, b] of pages) {
    const st = `BT /F1 36 Tf 60 400 Td (${a}) Tj ET BT /F1 22 Tf 60 340 Td (${b}) Tj ET`;
    const c = add(`<< /Length ${st.length} >>\nstream\n${st}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 960 540] /Contents ${c} 0 R /Resources << /Font << /F1 ${font} 0 R >> >> >>`));
  }
  objs[cat - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objs[pagesId - 1] = `<< /Type /Pages /Kids [${kids.map(k => k + " 0 R").join(" ")}] /Count ${kids.length} >>`;
  let out = "%PDF-1.4\n"; const offs = [];
  objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length; out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<< /Size ${objs.length + 1} /Root ${cat} 0 R >>\nstartxref\n${x}\n%%EOF`;
  return Buffer.from(out, "latin1");
}
const SR = () => { window.SpeechRecognition = class { start(){ const me = this; me.iv = setInterval(() => { const k = (window.__srN = (window.__srN || 0) + 1); const res = [{0: {transcript: (k % 3 ? "" : "um ") + "teens sleep less than they need " + k}, isFinal: true, length: 1}]; me.onresult && me.onresult({resultIndex: 0, results: res}); }, 1200); } stop(){ clearInterval(this.iv); this.onend && this.onend(); } }; };
async function open(browser, w, h, sd){
  const {ctx, page} = await F.mk(browser, w, h, {ai: true, free: true, seed: sd || seed(), dsf: SHOTS ? 2 : 1});
  await ctx.grantPermissions(["microphone"]); await ctx.addInitScript(SR);
  await page.evaluate(() => localStorage.setItem("studyboard:pace", JSON.stringify({seen: [], no: {}})));
  await page.reload(); await page.waitForFunction(() => window.__sbProStudy && window.SBPRESENT && window.SBPRESENT.loaded(), null, {timeout: 20000});
  await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); await page.waitForTimeout(600);
  return {ctx, page};
}
const run = async (page, ms) => {
  await page.click('#prStage [data-act="pr-play"]'); await page.waitForTimeout(ms);
  await page.evaluate(() => document.querySelector('#prStage .pr-th[data-i="5"]').click()); await page.waitForTimeout(300);
  await page.evaluate(() => { const s = window.SBPRESENT.px.stage(); if (s) s.tgt = 4000; });
  await page.evaluate(() => document.querySelector('#prStage [data-act="pr-end"]').click()); await page.waitForSelector(".pr-rrow", {timeout: 20000}); await page.waitForTimeout(900);
  await page.evaluate(() => document.querySelectorAll(".scr-rw").forEach(x => { try { x.hidePopover(); } catch (e) {} x.remove(); }));
};
const setup = async (page, taskId, file) => {
  await F.act(page, "pr-rehearse", taskId); await page.waitForSelector("#prFile", {state: "attached"});
  const note = await txt(page, "dialog[open] .pr-freenote");
  await page.setInputFiles("#prFile", file); await page.waitForSelector(".pr-picked", {timeout: 15000});
  await page.click('[data-act="pr-create"]'); await page.waitForSelector("#prStage .pr-play", {timeout: 15000}); await page.waitForTimeout(500);
  return note;
};
const closeStage = page => page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const x = document.querySelector('#prStage [data-act="pr-close"], #prStage .pr-ready-x'); if (x) x.click(); });
const prims = page => page.evaluate(() => [...document.querySelectorAll("#prStage .btn.primary, dialog[open] .btn.primary")].filter(b => b.offsetParent).map(b => b.textContent.trim()));
// A stand-in server (window.__sbRunsTest, test builds only) answering the free-run calls the way supabase-free-runs.sql does and
// the claim calls the way supabase-free-plan.sql does; srv.missing lists functions that aren't there yet (the SQL not applied)
const standIn = (page, o) => page.evaluate(o => {
  const S = window.__srv = {calls: [], used: o.used || [], claims: o.claims || [], missing: []};
  const rpc = async (fn, a) => {
    S.calls.push([fn, JSON.parse(JSON.stringify(a || {}))]);
    if (S.missing.includes(fn)) return {data: null, error: {code: "PGRST202", message: `Could not find the function public.${fn} in the schema cache`}};
    if (fn === "studyboard_free_runs") return {data: {kinds: {present: {n: 1, per: "term", each: false, ends: "2027-01-01", used: S.used.length, items: S.used.slice(), since: null, kept: []}}}, error: null};
    if (fn === "studyboard_take_run") {
      if (a.p_kind !== "present") return {data: {ok: false, why: "kind"}, error: null};
      if (S.used.includes(a.p_item)) return {data: {ok: true, reused: true}, error: null};
      if (S.used.length >= 1) return {data: {ok: false, why: "none", left: 0}, error: null};
      S.used.push(a.p_item); return {data: {ok: true, left: 0, n: 1}, error: null};
    }
    if (fn === "studyboard_record_present_claim") {
      const it = a.p_task || a.p_presentation; if (!S.used.includes(it)) return {data: {ok: false, why: "none"}, error: null};
      const other = S.claims.find(c => (c.taskId || c.presentationId) === it && c.presentationId !== a.p_presentation); if (other) return {data: {ok: false, why: "bound", presentationId: other.presentationId}, error: null};
      const c = S.claims.find(c => c.presentationId === a.p_presentation);
      const add1 = d => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); };
      let row = c;
      if (c) { if (a.p_swaps.length >= c.swaps.length) c.swaps = a.p_swaps; if (a.p_due) c.dueNow = a.p_due; }
      else { if (!a.p_due) return {data: {ok: false, why: "due"}, error: null}; S.claims.push(row = {taskId: a.p_task, presentationId: a.p_presentation, claimedAt: Date.now() - 1000, dueAtClaim: a.p_due, dueNow: a.p_due, swaps: a.p_swaps}); }
      return {data: Object.assign({ok: true, now: Date.now()}, row, {windowEnd: add1(row.dueNow || row.dueAtClaim)}), error: null};
    }
    if (fn === "studyboard_present_claims_mine") return {data: {term: "t:2026-3", claims: S.claims.filter(c => S.used.includes(c.taskId || c.presentationId))}, error: null};
    return {data: null, error: {message: "not in the stand-in"}};
  };
  window.__sbRunsTest({rpc}, {id: "11111111-1111-1111-1111-111111111111", email: "sam@example.edu"});
  window.__sbPlanObj().loadRuns(true).then(() => { try { scheduleRender(); } catch (e) {} });
}, o || {});
const calls = (page, fn) => page.evaluate(fn => window.__srv.calls.filter(c => c[0] === fn).map(c => c[1]), fn);
const kick = page => page.evaluate(() => { try { scheduleRender(); } catch (e) {} });
// Rehearse's free talk for a guest (signed out on a real build: no server count, the claim on this device only), carried to the
// account on sign-in; the claim sent to the server on the claim and on a "Yes, Same Talk" swap; the server's claim read back on
// a second device; the unlock line's date
async function guestAndDevices(browser, other){
  const tag = "guest";
  {
    const {ctx, page} = await open(browser, 1280, 900);
    await page.evaluate(() => window.__sbRunsTest(null, null, {guest: true}));
    ok(await page.evaluate(() => window.__sbPlanObj().runsGuest() && window.SBPRO.locked()), `${tag}: signed out as on a real build: a guest on the free plan`);
    await setup(page, "pr1", FX + "/present-deck.pptx");
    await run(page, 14000);
    const p1 = await presOf(page, "pr1");
    let cl = await page.evaluate(() => window.SBPRESENT.free.claims());
    ok(cl.length === 1 && cl[0].local === true && cl[0].taskId === "pr1" && cl[0].presentationId === p1, `${tag}: the free talk claimed on this device only: ` + JSON.stringify(cl));
    // unlimited runs, every tool
    await page.click('#prStage [data-act="pr-again"]'); await page.waitForSelector("#prStage .pr-play"); await page.waitForTimeout(400);
    await run(page, 6000);
    await page.click('#prStage [data-act="pr-again"]'); await page.waitForSelector("#prStage .pr-play"); await page.waitForTimeout(400);
    await run(page, 6000);
    const open1 = await page.evaluate(id => ({free: window.SBPRESENT.free.isFree(id), peek: !!document.querySelector(".pr-rv-peek"), stats: [...document.querySelectorAll(".pr-stats .pr-stat > span:first-child")].map(x => x.textContent.trim())}), p1);
    ok(open1.free && !open1.peek && open1.stats.includes("Pace"), `${tag}: runs on the free talk stay unlimited, with every tool: ` + JSON.stringify(open1));
    // the unlock line: the free window's end (the day after the due date), not the due date
    const ul = await page.evaluate(due => { const e = window.SBPRESENT.free.windowEnd(window.SBPRESENT.free.claims()[0]), d = s => new Date(s + "T00:00:00").toLocaleDateString(undefined, {month: "short", day: "numeric"});
      return {line: window.__sbPlanObj().unlockLine("pr1"), end: d(e), dueDay: d(due)}; }, F_PLUS5);
    ok(ul.line === `This presentation is unlocked: Pro tools free until ${ul.end}` && ul.end !== ul.dueDay, `${tag}: the talk's unlock line shows the free window's end (${ul.end}), not the due date (${ul.dueDay}): ${ul.line}`);
    await closeStage(page); await page.waitForTimeout(300);
    // a second talk is locked
    await setup(page, "pr2", FX + "/present-deck.pdf");
    const p2 = await presOf(page, "pr2");
    ok(await page.evaluate(id => !window.SBPRESENT.free.canClaim(id) && !window.SBPRESENT.free.isFree(id), p2) && /\bPRO\b/i.test(await txt(page, "#prReady .pr-tog:has(#prRecOn) b")), `${tag}: a second talk can't be the free one: Record Me is PRO`);
    await run(page, 6000);
    ok(await page.locator(".pr-rv-peek").count() === 1 && (await page.evaluate(() => window.SBPRESENT.free.claims())).length === 1, `${tag}: its results are behind the locked look, and it claimed nothing`);
    await closeStage(page); await page.waitForTimeout(300);
    // signing in carries the claim to the account
    await standIn(page);
    await page.waitForFunction(() => window.__srv.calls.some(c => c[0] === "studyboard_record_present_claim"), null, {timeout: 15000}); await page.waitForTimeout(300);
    eq2(await calls(page, "studyboard_take_run"), [{p_kind: "present", p_item: "pr1"}], `${tag}: signing in takes the account's free talk on the server, on the claimed task`);
    eq2(await calls(page, "studyboard_record_present_claim"), [{p_task: "pr1", p_presentation: p1, p_due: F_PLUS5, p_swaps: []}], `${tag}: and sends the claim with its fields`);
    cl = await page.evaluate(() => window.SBPRESENT.free.claims());
    ok(cl.length === 1 && !cl[0].local && cl[0].sent === "0|" + F_PLUS5 && cl[0].srvEnd === F_PLUS6, `${tag}: the claim is the account's now: ` + JSON.stringify(cl));
    const after = await page.evaluate(([a, b]) => ({a: window.SBPRESENT.free.isFree(a), b: window.SBPRESENT.free.isFree(b), canB: window.SBPRESENT.free.canClaim(b), left: window.__sbPlanObj().runsLeft("present")}), [p1, p2]);
    ok(after.a && !after.b && !after.canB && after.left === 0, `${tag}: signed in, the free talk stays free and there's no second one: ` + JSON.stringify(after));
    // a counted run on the second talk, signed in: nothing taken
    await F.act(page, "pr-rehearse", "pr2"); await page.waitForSelector("#prStage .pr-play", {timeout: 15000}); await page.waitForTimeout(400);
    await run(page, 6000);
    ok((await calls(page, "studyboard_take_run")).length === 1 && await page.locator(".pr-rv-peek").count() === 1, `${tag}: a run of the second talk takes no free talk`);
    await closeStage(page); await page.waitForTimeout(300);
    // a "Yes, Same Talk" swap is sent to the server
    const swapYes = async bytes => {
      await page.evaluate(([b, id]) => { const u8 = Uint8Array.from(atob(b), c => c.charCodeAt(0)); window.__swapRes = undefined; window.SBPRESENT.replaceSlides(window.SBPRESENT.list().find(p => p.id === id), u8, "Coral Reefs.pdf").then(r => { window.__swapRes = r; }); }, [(bytes || other).toString("base64"), p1]);
      await page.waitForSelector("#askDlg[open]", {timeout: 20000}); await page.waitForTimeout(200);
      await page.click("#askDlg #askYes"); await page.waitForFunction(() => window.__swapRes !== undefined, null, {timeout: 20000}); await page.waitForTimeout(600);
    };
    await swapYes();
    await page.waitForFunction(() => window.__srv.calls.filter(c => c[0] === "studyboard_record_present_claim").length === 2, null, {timeout: 10000});
    const r2 = (await calls(page, "studyboard_record_present_claim"))[1];
    ok(r2.p_presentation === p1 && r2.p_swaps.length === 1 && r2.p_swaps[0].answeredSame === true, `${tag}: a "Yes, Same Talk" swap is sent with the claim: ` + JSON.stringify(r2));
    // the function missing (the SQL not applied yet): the swap is kept here, nothing said, nothing blocked
    await page.evaluate(() => { window.__srv.missing = ["studyboard_record_present_claim", "studyboard_present_claims_mine"]; });
    await swapYes(fs.readFileSync(FX + "/present-deck.pdf"));   // (the sleep deck back over the coral one: low overlap again)
    await kick(page); await page.waitForTimeout(600);
    const miss = await page.evaluate(id => ({c: window.SBPRESENT.free.claims()[0], free: window.SBPRESENT.free.isFree(id), toast: (document.querySelector("#toast.show") || {}).textContent || ""}), p1);
    ok(miss.c.swaps.length === 2 && /^1\|/.test(miss.c.sent) && miss.free && !/Couldn't|error/i.test(miss.toast), `${tag}: with the function missing, the claim here keeps its swaps (to send later), the talk stays free, nothing is said: ` + JSON.stringify(miss));
    ok(!page.errs.length, `${tag}: no page errors: ` + page.errs.join(" | "));
    await ctx.close();
  }
  {
    // a second device: the account's claim (made on another device, its presentation not here) is read back on sign-in
    const tag2 = "second device";
    const {ctx, page} = await open(browser, 1280, 900);
    await setup(page, "pr1", FX + "/present-deck.pptx"); await closeStage(page); await page.waitForTimeout(300);
    await setup(page, "pr2", FX + "/present-deck.pdf"); await closeStage(page); await page.waitForTimeout(300);
    const q1 = await presOf(page, "pr1"), q2 = await presOf(page, "pr2");
    ok(await page.evaluate(id => window.SBPRESENT.free.canClaim(id), q2) && !(await page.evaluate(() => window.SBPRESENT.free.claims())).length, `${tag2}: before signing in, no claim here`);
    await standIn(page, {used: ["pr1"], claims: [{taskId: "pr1", presentationId: "p-other-device", claimedAt: Date.now() - 864e5, dueAtClaim: F_PLUS5, dueNow: F_PLUS5, windowEnd: F_PLUS6, swaps: []}]});
    await page.waitForFunction(() => window.SBPRESENT.free.claims().length === 1, null, {timeout: 15000}); await page.waitForTimeout(300);
    const cl = await page.evaluate(() => window.SBPRESENT.free.claims());
    ok(cl[0].presentationId === "p-other-device" && cl[0].taskId === "pr1" && cl[0].dueAtClaim === F_PLUS5 && (await calls(page, "studyboard_present_claims_mine")).length === 1, `${tag2}: the server's claim is read back on sign-in: ` + JSON.stringify(cl));
    const st = await page.evaluate(([a, b]) => ({a: window.SBPRESENT.free.isFree(a), b: window.SBPRESENT.free.isFree(b), canB: window.SBPRESENT.free.canClaim(b)}), [q1, q2]);
    ok(st.a && !st.b && !st.canB, `${tag2}: the same task's talk here is the free one; the other talk can't become a second free talk: ` + JSON.stringify(st));
    await F.act(page, "pr-rehearse", "pr2"); await page.waitForSelector("#prStage .pr-play", {timeout: 15000}); await page.waitForTimeout(400);
    await run(page, 6000);
    ok(!(await calls(page, "studyboard_take_run")).length && (await page.evaluate(() => window.SBPRESENT.free.claims())).length === 1 && await page.locator(".pr-rv-peek").count() === 1, `${tag2}: a full run of the other talk claims nothing`);
    await closeStage(page);
    ok(!page.errs.length, `${tag2}: no page errors: ` + page.errs.join(" | "));
    await ctx.close();
  }
  {
    // a talk with no due date: it can't be the free one until it has one (asked for it at the first counted run)
    const tag3 = "no due date", sd = seed(); sd.tasks.find(t => t.id === "pr1").due = "";
    const {ctx, page} = await open(browser, 1280, 900, sd);
    await setup(page, "pr1", FX + "/present-deck.pptx");
    const q = await presOf(page, "pr1");
    ok(/Add its due date/.test(await txt(page, "#prReady .pr-free-note")) && !(await page.evaluate(id => window.SBPRESENT.free.canClaim(id), q)), `${tag3}: the Ready card asks for its due date; it can't be claimed yet: ` + await txt(page, "#prReady .pr-free-note"));
    await page.click('#prStage [data-act="pr-play"]'); await page.waitForTimeout(6000);
    await page.evaluate(() => document.querySelector('#prStage .pr-th[data-i="5"]').click()); await page.waitForTimeout(300);
    await page.evaluate(() => { const s = window.SBPRESENT.px.stage(); if (s) s.tgt = 4000; });
    await page.evaluate(() => document.querySelector('#prStage [data-act="pr-end"]').click());
    await page.waitForSelector("#prDueDlg[open]", {timeout: 20000});
    ok(/When Is This Talk Due\?/.test(await txt(page, "#prDueDlg")), `${tag3}: a full run asks for the due date first`);
    await page.click("#prDueNo"); await page.waitForTimeout(600);
    ok(!(await page.evaluate(() => window.SBPRESENT.free.claims())).length && !(await page.evaluate(id => window.SBPRESENT.free.isFree(id), q)), `${tag3}: Not Now: no claim, not free`);
    await page.waitForSelector(".pr-rrow", {timeout: 20000}); await page.waitForTimeout(600);
    await page.evaluate(() => document.querySelectorAll(".scr-rw").forEach(x => { try { x.hidePopover(); } catch (e) {} x.remove(); }));
    await page.click('#prStage [data-act="pr-again"]'); await page.waitForSelector("#prStage .pr-play"); await page.waitForTimeout(400);
    await page.click('#prStage [data-act="pr-play"]'); await page.waitForTimeout(6000);
    await page.evaluate(() => document.querySelector('#prStage .pr-th[data-i="5"]').click()); await page.waitForTimeout(300);
    await page.evaluate(() => { const s = window.SBPRESENT.px.stage(); if (s) s.tgt = 4000; });
    await page.evaluate(() => document.querySelector('#prStage [data-act="pr-end"]').click());
    await page.waitForSelector("#prDueDlg[open]", {timeout: 20000});
    await page.fill("#prDueIn", F.plus(4)); await page.click("#prDueYes");
    await page.waitForFunction(() => window.SBPRESENT.free.claims().length === 1, null, {timeout: 15000});
    const cl = await page.evaluate(() => window.SBPRESENT.free.claims());
    ok(cl[0].dueAtClaim === F.plus(4) && await page.evaluate(id => window.SBPRESENT.free.isFree(id), q) && await page.evaluate(id => window.SBPRESENT.free.windowEnd(window.SBPRESENT.free.claims()[0]), q) === F.plus(5), `${tag3}: with the date given, the talk is claimed with it and free until the day after: ` + JSON.stringify(cl));
    ok(!page.errs.length, `${tag3}: no page errors: ` + page.errs.join(" | "));
    await ctx.close();
  }
}
const eq2 = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); console.log("ok -", m); };
const presOf = (page, tid) =>page.evaluate(tid => (window.SBPRESENT.list().find(p => p.taskId === tid) || {}).id || "", tid);

(async () => {
  const browser = await chromium.launch({executablePath, args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"]});
  const other = otherPdf();
  try {
    for (const [w, h, tag] of [[1280, 900, "desktop"], [390, 844, "phone"]]) {
      const {ctx, page} = await open(browser, w, h);
      ctx.aiReply = {summary: "A clear run with good evidence.", clarity: "Your opening said what the talk covers.", rushed: [{slide: 4, why: "The research slide went by fast."}], cuts: [{slide: 5, cut: "Drop the second example."}], tip: "Pause after each claim."};
      // ---------- the free talk ----------
      const note1 = await setup(page, "pr1", FX + "/present-deck.pptx");
      ok(/Your free presentation this term/.test(note1), `${tag}: setup says the first talk rehearsed all the way through is the free one: ${note1}`);
      ok(/becomes your free presentation this term/.test(await txt(page, "#prReady .pr-free-note")), `${tag}: the Ready card says so once`);
      await run(page, 14000);
      const p1 = await presOf(page, "pr1");
      const cl = await page.evaluate(() => window.SBPRESENT.free.claims());
      ok(cl.length === 1 && cl[0].taskId === "pr1" && cl[0].presentationId === p1 && cl[0].dueAtClaim === F_PLUS5, `${tag}: claimed on the task: ` + JSON.stringify(cl));
      await page.click('#prStage [data-act="pr-again"]'); await page.waitForSelector("#prStage .pr-play"); await page.waitForTimeout(400);
      ok(/every Rehearse tool until/.test(await txt(page, "#prReady .pr-free-note")) && /Book 2 Rehearsals/.test(await txt(page, "#prReady .pr-book")), `${tag}: the free talk's Ready card: every tool until its date, and booking: ` + await txt(page, "#prReady .pr-free-note"));
      await run(page, 14000);
      await page.click(".pr-coach-btn"); await page.waitForSelector("#prCoach:not([hidden]) .pr-coach-h", {timeout: 15000}); await page.waitForTimeout(400);
      const all = await page.evaluate(() => ({stats: [...document.querySelectorAll(".pr-stats .pr-stat > span:first-child")].map(x => x.textContent.trim()), since: !!document.querySelector(".pr-since:not(.pr-peek-since)"), coach: !!document.querySelector("#prCoach .pr-coach-h"), rub: !!document.querySelector(".pr-rub-btn"), book: !!document.querySelector(".pr-book"), peek: !!document.querySelector(".pr-rv-peek")}));
      ok(all.stats.includes("Pace") && all.stats.includes("Filler words") && all.since && all.coach && all.rub && !all.peek, `${tag}: the free talk's results: stats, Since your last run, coaching and Check Against Rubric: ` + JSON.stringify(all));
      ok((await prims(page)).length === 1 && await F.noHScroll(page), `${tag}: one primary button, nothing scrolls sideways`);
      await page.evaluate(() => { const s = document.querySelector("#prStage"); if (s) s.scrollTop = 0; });
      await shot(page, `rehearse-free-talk-results-${tag}`);
      await page.evaluate(() => { const e = document.querySelector(".pr-stats"); if (e) e.scrollIntoView({block: "start"}); }); await page.waitForTimeout(200);
      await shot(page, `rehearse-free-talk-results-tools-${tag}`);
      // bound to its task
      ok(await page.evaluate(id => window.SBPRESENT.relink(id, "pr2") === false && window.SBPRESENT.list().find(p => p.id === id).taskId === "pr1", p1), `${tag}: the free talk can't be re-linked to another task`);
      await closeStage(page); await page.waitForTimeout(300);
      // ---------- a second talk ----------
      const note2 = await setup(page, "pr2", FX + "/present-deck.pdf");
      ok(/Timing, the slide plan and booking rehearsals are free/.test(note2), `${tag}: the second talk's setup says what stays free: ${note2}`);
      ok(/\bPRO\b/i.test(await txt(page, "#prReady .pr-tog:has(#prRecOn) b")) && await page.locator('#prReady [data-act="pr-plan"]').count() === 1 && /Book 2 Rehearsals/.test(await txt(page, "#prReady .pr-book")), `${tag}: Record Me is PRO; the plan and booking stay`);
      await shot(page, `rehearse-second-talk-ready-${tag}`);
      await run(page, 6000);
      await page.click('#prStage [data-act="pr-again"]'); await page.waitForSelector("#prStage .pr-play"); await page.waitForTimeout(400);
      await run(page, 6000);
      const lk = await page.evaluate(() => { const p = document.querySelector(".pr-rv-peek"); return p ? {btns: [...p.querySelectorAll(".pro-peek-cta button")].map(b => b.textContent.trim()), labels: [...p.querySelectorAll(".pr-stat > span:first-child, .pr-stat > b, .pr-since > b")].map(x => x.textContent.trim()), badge: !!p.querySelector(".pro-peek-cta .pro-badge, .pro-peek-cta [class*=badge]"), inert: p.querySelector(".pro-peek-in").hasAttribute("inert")} : null; });
      ok(lk && lk.inert && lk.btns.length === 1 && ["Pace", "Filler words", "Words", "Since your last run", "Coach Feedback", "Check Against Rubric"].every(l => lk.labels.includes(l)), `${tag}: the second talk's results: the shared locked look over its tiles, with one button: ` + JSON.stringify(lk));
      ok(await page.locator(".pr-rrow").count() === 6 && (await prims(page)).length === 1 && await F.noHScroll(page), `${tag}: the time on each slide stays, one primary button, it fits`);
      await page.evaluate(() => { const e = document.querySelector(".pr-rv-peek"); if (e) e.scrollIntoView({block: "start"}); }); await page.waitForTimeout(200);
      await shot(page, `rehearse-second-talk-locked-${tag}`);
      await closeStage(page); await page.waitForTimeout(300);
      // ---------- file swaps on the free talk ----------
      const b64 = other.toString("base64"), same = fs.readFileSync(FX + "/present-deck.pdf").toString("base64");
      const swap = (bytes, name) => page.evaluate(([b, nm, id]) => { const u8 = Uint8Array.from(atob(b), c => c.charCodeAt(0)); window.__swapRes = undefined; window.__swap = window.SBPRESENT.replaceSlides(window.SBPRESENT.list().find(p => p.id === id), u8, nm); window.__swap.then(r => { window.__swapRes = r; }); }, [bytes, name, p1]);
      // the question, or (when nothing is asked) the swap's result
      const asked = async () => { await page.waitForFunction(() => document.querySelector("#askDlg[open]") || window.__swapRes !== undefined, null, {timeout: 20000}); await page.waitForTimeout(300); return page.evaluate(() => document.querySelector("#askDlg[open]") ? "asked" : "result " + window.__swapRes + " " + ((document.querySelector("#toast") || {}).textContent || "")); };
      await swap(same, "Teen Sleep v2.pdf");
      const a0 = await asked();
      ok(a0.startsWith("result same"), `${tag}: a new version of the same talk: no question: ` + a0);
      await swap(b64, "Coral Reefs.pdf");
      const a1 = await asked(); ok(a1 === "asked", `${tag}: slides of another talk: asked (${a1})`);
      const q = await page.evaluate(() => ({t: document.querySelector("#askDlg .sheet-body").innerText.trim(), b: [...document.querySelectorAll("#askDlg button")].map(b => b.textContent.trim()), prim: [...document.querySelectorAll("#askDlg .btn.primary")].length}));
      ok(q.t === "This looks like a different talk from Final Presentation. Is it a new version of the same talk?" && q.b.join("|") === "It's a Different Talk|Yes, Same Talk" && q.prim === 1, `${tag}: a deck that looks like another talk is asked about: ` + JSON.stringify(q));
      await shot(page, `rehearse-different-talk-question-${tag}`);
      await page.click("#askDlg #askNo"); await page.waitForSelector("#prStage .pr-play", {timeout: 15000}); await page.waitForTimeout(400);
      const nw = await page.evaluate(id => { const L = window.SBPRESENT.list(); return {n: L.length, newFree: window.SBPRESENT.free.isFree(L[0].id), task: L[0].taskId, oldFree: window.SBPRESENT.free.isFree(id)}; }, p1);
      ok(nw.n === 3 && !nw.newFree && nw.oldFree && nw.task === "", `${tag}: It's a Different Talk: a new presentation under the normal rules; the free talk stays free: ` + JSON.stringify(nw));
      await closeStage(page); await page.waitForTimeout(300);
      for (let k = 0; k < 2; k++) {
        // (the coral deck over the sleep talk, then the sleep deck over the coral one: low overlap each time)
        if (k === 0) await swap(b64, "Coral Reefs.pdf"); else await swap(same, "Teen Sleep.pdf");
        ok(await asked() === "asked", `${tag}: asked again (${k + 1})`);
        await page.click("#askDlg #askYes"); await page.waitForFunction(() => window.__swapRes !== undefined, null, {timeout: 20000}); await page.waitForTimeout(300);
      }
      const sw = await page.evaluate(() => window.SBPRESENT.free.claims()[0].swaps);
      ok(sw.length === 2 && sw.every(x => x.answeredSame && x.swapAt > 0 && typeof x.overlap === "number" && x.overlap < 0.2), `${tag}: Yes, Same Talk keeps it free and records {swapAt, overlap, answeredSame}: ` + JSON.stringify(sw));
      await swap(b64, "Coral Reefs.pdf");   // a third low-overlap deck
      ok(await asked() === "asked", `${tag}: asked a third time`);
      ok(/Start a New Presentation\?/.test(await txt(page, "#askDlg")), `${tag}: after 2 "same" answers, the student is asked to start a new presentation: ` + await txt(page, "#askDlg"));
      await page.click("#askDlg #askNo"); await page.waitForTimeout(400);
      ok(await page.evaluate(id => window.SBPRESENT.free.isFree(id), p1), `${tag}: the free talk is still free, with its history`);
      await page.evaluate(id => { const b = document.createElement("button"); b.dataset.act = "pr-hist"; b.dataset.id = id; document.body.appendChild(b); b.click(); b.remove(); }, p1); await page.waitForTimeout(600);
      ok(/New version: /.test(await txt(page, ".pr-hlist")) && (await page.locator(".pr-hlist [data-act=pr-hrun]").count()) === 2, `${tag}: the history keeps its runs, marked New version: <date>`);
      await shot(page, `rehearse-free-talk-history-${tag}`);
      await closeStage(page); await page.waitForTimeout(300);
      // ---------- REHEARSE_FREE_BASICS off ----------
      await page.evaluate(() => { window.__sbPlanObj().REHEARSE_FREE_BASICS = false; });
      const p2 = await presOf(page, "pr2");
      ok(await page.evaluate(id => { const p = window.SBPRESENT.list().find(x => x.id === id); p.created = Date.now(); return true; }, p2), "(the second talk set up after the claim)");
      await F.act(page, "pr-rehearse", "pr2"); await page.waitForTimeout(900);
      const st = await page.evaluate(() => ({stage: !!document.querySelector("#prStage .pr-play"), look: !!document.querySelector('dialog[open] .sb-locked[data-locked="rehearse-talk"]'), btns: [...document.querySelectorAll("dialog[open] .btn.primary")].map(b => b.textContent.trim())}));
      ok(!st.stage && st.look && st.btns.length === 1, `${tag}: with the free basics off, a talk set up after the claim opens the locked look: ` + JSON.stringify(st));
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
      await F.act(page, "pr-rehearse", "pr1"); await page.waitForSelector("#prStage .pr-play", {timeout: 15000});
      ok(true, `${tag}: the free talk still opens its stage`);
      await closeStage(page);
      ok(!page.errs.length, `${tag}: no page errors: ` + page.errs.join(" | "));
      await ctx.close();
    }
    await guestAndDevices(browser, other);
    console.log(`\nrehearse-free: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
const F_PLUS5 = F.plus(5), F_PLUS6 = F.plus(6);
