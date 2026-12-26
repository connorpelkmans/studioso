// node tests/class-capture.e2e.js
// What a class turns into, checked end to end (99-pro.js, 99-lecture-chain.js, 01-ai-study.js, 99-pdf-edit.js):
// a recording saved without a transcript gets its summary, notes and cards when it's transcribed later; a date the plan already has is
// said to be there, and one that moved is offered with Update and Undo; Photo to Note checks its dates the same way; an empty file, a
// silent one and an older one are each told apart; a recording that was never saved stays in sight until it's finished; and Ask This
// PDF and Study read a long PDF to its end, say so when they can't, and keep the cards waiting to be checked.
const assert = require("assert"), fs = require("fs"), os = require("os"), path = require("path"), PL = require("pdf-lib");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };

const TR = "Today we look at waves. A wave carries energy from place to place without carrying matter. Wave speed equals frequency times wavelength. The midterm has been moved to Friday October 16th. The lab report on momentum is due on Thursday. Problem set 4 is due this Thursday too.";
const SUM = {overview: "Waves carry energy without carrying matter.", sections: [{heading: "Wave basics", points: ["A wave carries energy without carrying matter", "Wave speed equals frequency times wavelength"]}], terms: [], takeaways: ["Speed equals frequency times wavelength"],
  announcements: [{what: "Midterm", kind: "exam", date: F.plus(12), moved: true, note: "Moved to Friday"}, {what: "Lab report", kind: "lab", date: F.plus(4), note: "Due Thursday"}, {what: "Problem Set 4", kind: "assignment", date: F.plus(4), note: "Due Thursday"}]};
let hear = TR;
function reply(body){
  const s = JSON.stringify(body || {});
  if (/Turn these class photos into study notes/.test(s)) return {title: "Waves", notes: "Waves\n• A wave carries energy", course: "PHYS 101", dates: [{title: "Midterm", type: "Exam", due: F.plus(12)}, {title: "Lab report", type: "Lab", due: F.plus(4)}, {title: "Reading Response", type: "Assignment", due: F.plus(9)}]};
  if (/Transcribe it/.test(s) || /inline_data/.test(s)) return {text: hear};
  if (/tidy the raw transcript/.test(s)) return {text: "## Waves\n\n" + TR};
  if (/detailed but compact summary/.test(s)) return SUM;
  if (/lecture study notes into flashcards/.test(s)) return {cards: [{front: "What does a wave carry?", back: "Energy, not matter", quote: "A wave carries energy from place to place without carrying matter"}]};
  if (/flashcards from a student's reading/.test(s)) return {cards: [1, 2, 3].map(i => ({front: `Question ${i}?`, back: `Answer ${i}`, page: i}))};
  if (/answer a student's question about their PDF/.test(s)) return {answer: "It covers waves [p. 1].", found: true, cites: [{page: 1, quote: "Page 1 opens here."}]};
  return {};
}
const wav = secs => { const rate = 8000, len = rate * secs, b = Buffer.alloc(44 + len * 2); b.write("RIFF", 0); b.writeUInt32LE(36 + len * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(len * 2, 40); for (let i = 0; i < len; i++) b.writeInt16LE(Math.round(Math.sin(i / 8) * 600), 44 + i * 2); return b; };
async function pdf(pages, lines){
  const d = await PL.PDFDocument.create(), f = await d.embedFont(PL.StandardFonts.Helvetica);
  for (let i = 1; i <= pages; i++) { const p = d.addPage([612, 792]); for (let k = 0; k < lines; k++) p.drawText(k ? "Filler words go on and on here, line after line, so that the page is a full one to read." : `Page ${i} opens here.`, {x: 50, y: 750 - k * 18, size: 11, font: f}); }
  return Buffer.from(await d.save());
}
const file = (id, name, type, x) => Object.assign({id, name, courseId: "c1", folderId: "", kind: "file", taskIds: [], desc: "", url: "", created: F.NOW.getTime() - 9e8, updated: 1, revs: [{assetId: "u/test/" + id, size: 1000, type, at: 1, name}]}, x || {});
const put = (page, list) => page.evaluate(list => new Promise((res, rej) => { const r = indexedDB.open("studyboard-files", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onerror = () => rej(r.error);
  r.onsuccess = () => { const t = r.result.transaction("f", "readwrite"), o = t.objectStore("f"); list.forEach(([id, b64, type]) => { const blob = new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], {type}); o.put({blob, size: blob.size, type, at: Date.now()}, "u/test/" + id); }); t.oncomplete = () => { r.result.close(); res(); }; }; }), list.map(([id, b, type]) => [id, b.toString("base64"), type]));
const TASKS = [{id: "lab1", title: "Lab Report: Momentum", courseId: "c1", type: "Lab", due: F.plus(4), start: F.plus(1), status: "todo", priority: "med", hours: 2}];
// PHYS 101 meets Sun, Tue, Thu 9:55 to 10:45; the fixture's now is Sunday 10:00, so a class is on, and Thursday's was Oct 1
const seed = files => { const s = F.SEED(); s.courses[0].meetings = [{id: "m1", kind: "Lecture", days: [0, 2, 4], start: "09:55", end: "10:45", where: "Hall A"}]; s.courses[0].classDates = {from: F.plus(-40), until: F.plus(40)}; s.tasks = s.tasks.filter(t => t.id === "ex1").concat(TASKS); s.files = files || []; return s; };
const mk = async (browser, w, h, o) => { const r = await F.mk(browser, w, h, Object.assign({ai: true}, o)); r.ctx.aiReply = () => reply(r.ctx.aiCalls[r.ctx.aiCalls.length - 1]); await r.ctx.grantPermissions(["microphone"]); return r; };
const S = page => page.evaluate(() => JSON.parse(JSON.stringify(window.__sbProStudy.state())));
const due = async (page, id) => ((await S(page)).tasks[id] || {}).due;
const txt = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; }, sel);
const toast = page => txt(page, "#toast"), undo = async page => { await page.waitForFunction(() => [...document.querySelectorAll("#toast button")].some(b => /Undo/.test(b.textContent)), null, {timeout: 5000}); await page.evaluate(() => [...document.querySelectorAll("#toast button")].find(b => /Undo/.test(b.textContent)).click()); await page.waitForTimeout(300); };
const shut = async page => { await page.evaluate(() => { const d = document.querySelector("#dlg"); if (d.open) d.close(); }); await page.waitForTimeout(250); };
const classes = async page => { await shut(page); await page.evaluate(() => { const T = window.__sbSync; T.ui.tab = "courses"; T.ui.courseId = "c1"; T.ui.courseTab = "lectures"; T.ui.courseTabFor = "c1"; T.render(); }); await page.waitForSelector(".cls-tab"); };
const sent = (ctx, rx) => ctx.aiCalls.map(b => JSON.stringify(b)).filter(s => rx.test(s));
const marks = s => [...s.matchAll(/\[Page (\d+)\]/g)].map(m => Number(m[1]));

(async () => {
  const browser = await chromium.launch({executablePath, args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"]});
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sbcap-"));
  try {
    {
      /* A class saved without its transcript, transcribed later */
      const au = wav(20), {ctx, page} = await mk(browser, 1280, 860, {seed: seed([file("L0", "PHYS 101 Lecture, Oct 1", "audio/wav", {folderId: "lectures", dur: 20, tr: null, lec: {org: "", sum: "", at: 1}, created: new Date(2026, 9, 1, 10, 45).getTime()}), file("A1", "Voice Memo 3.wav", "audio/wav"), file("P1", "Reading.pdf", "application/pdf")])});
      await put(page, [["L0", au, "audio/wav"], ["A1", au, "audio/wav"]]);
      await F.act(page, "lec-view", "L0"); await page.waitForSelector("#dlg .lec-sumv");
      ok(/recording but no transcript yet/.test(await txt(page, "#dlg .lec-sumv")) && await page.locator('#dlg .lec-sumv [data-act="lec-retr"]').count() === 1 && await page.locator('#dlg .lec-more [data-act="lec-retr"]').count() === 0, "a class with no transcript says so at the top, with one Transcribe with AI: " + await txt(page, "#dlg .lec-sumv"));
      ok(/After the transcript/.test(await txt(page, "#dlg .lec-view")) && !sent(ctx, /inline_data|summary/).length, "its study notes come after the transcript, and nothing went to the AI yet");
      await page.click('#dlg .lec-sumv [data-act="lec-retr"]');
      await page.waitForFunction(() => { const f = window.__sbProStudy.state().files.L0, st = window.SBLC.status("L0"); return f.lec.sum && st && st.note && !st.busy && (st.cards || st.drafts); }, null, {timeout: 25000});
      const L = (await S(page)).files.L0;
      ok(L.tr.text.includes("A wave carries energy") && /Waves carry energy/.test(L.lec.sum) && /## Waves/.test(L.lec.org), "transcribing it also writes its summary, study notes and draft cards");
      /* Heard in Class: what's in the plan, what moved, what's new */
      await page.waitForSelector("#dlg .lec-heard");
      let H = await txt(page, "#dlg .lec-heard");
      ok(/Midterm Moves from Oct 14 to Oct 16/.test(H) && await page.locator('.lec-heard [data-act="lec-due-move"]').count() === 1, "a moved exam offers its new date: " + H);
      ok(/Lab [Rr]eport[^✓]*✓ In Plan/.test(H) && /Problem Set 4/.test(H) && !/All in your plan/.test(H), "what's already there says so, and it isn't called done while two aren't");
      ok(await due(page, "ex1") === F.plus(10), "the exam's date doesn't change by itself");
      await page.click('.lec-heard [data-act="lec-due-move"]'); await page.waitForTimeout(300);
      ok(await due(page, "ex1") === F.plus(12) && /Midterm moved to Oct 16/.test(await toast(page)), "Update moves it: " + await toast(page));
      await undo(page); ok(await due(page, "ex1") === F.plus(10), "and Undo puts it back");
      await F.act(page, "lec-view", "L0"); await page.waitForSelector("#dlg .lec-heard"); await page.click('.lec-heard [data-act="lec-due-move"]'); await page.waitForTimeout(300);
      while (await page.locator('.lec-heard [data-act="lec-due-add"]').count()) { await page.locator('.lec-heard [data-act="lec-due-add"]').first().click(); await page.waitForTimeout(300); }
      ok(/All in your plan/.test(await txt(page, "#dlg .lec-heard")), "only then is it all in the plan");
      ok(Object.values((await S(page)).tasks).filter(t => /Midterm|Lab Report/i.test(t.title)).length === 2, "with no second midterm or lab report");
      /* The course's classes, with the ones that have nothing yet marked */
      await classes(page);
      const rows = await page.evaluate(() => [...document.querySelectorAll(".cls-row")].map(r => r.innerText.replace(/\s+/g, " "))), bare = rows.filter(r => /No notes/.test(r)).length, said = Number((/(\d+) (?:has|have) no notes yet/.exec(await txt(page, ".cls-tab")) || [])[1]);
      ok(said > 0 && bare > 0 && bare <= said && !rows.some(r => /No notes/.test(r) && /Card/.test(r)), `the classes with no notes are marked (${bare} in the open weeks, ${said} in all)`);
      /* An audio file kept in Files */
      await F.act(page, "f-open", "P1"); await page.waitForTimeout(400); ok(await page.locator('dialog[open] [data-act="lec-sound"]').count() === 0, "a PDF has no Make Class Notes");
      await shut(page); await F.act(page, "f-open", "A1"); await page.waitForSelector('dialog[open] [data-act="lec-sound"]'); await page.click('dialog[open] [data-act="lec-sound"]');
      await page.waitForSelector("#lecText", {timeout: 15000}); ok(await page.inputValue("#lecName") === "Voice Memo 3", "an audio file in Files opens as a recording, with Make Class Notes");
      ok(!page.errs.length, "no page errors: " + page.errs.join(" | ")); await ctx.close();
    }
    {
      /* Uploads: empty, silent, and from another day */
      const {ctx, page} = await mk(browser, 390, 844, {seed: seed()});
      const at = (name, buf, d) => { const p = path.join(tmp, name); fs.writeFileSync(p, buf); if (d) fs.utimesSync(p, d, d); return p; };
      const up = async p => { const [fc] = await Promise.all([page.waitForEvent("filechooser"), F.act(page, "lec-add-up")]); await fc.setFiles(p); };
      const drop = async () => { await page.click('#dlg [data-act="lec-discard"]'); await page.waitForTimeout(300); await page.evaluate(() => { const b = [...document.querySelectorAll("dialog[open] button")].filter(x => /Throw Away|Discard/.test(x.innerText)).pop(); if (b) b.click(); }); await page.waitForFunction(() => !document.querySelector("#dlg").open); await page.waitForTimeout(200); };
      const picked = () => page.evaluate(() => { const s = document.querySelector("#lecClass"); return s ? s.selectedOptions[0].textContent : ""; });
      await classes(page);
      await up(at("empty.m4a", "")); await page.waitForTimeout(500);
      ok(/That file is empty/.test(await toast(page)) && !(await page.evaluate(() => document.querySelector("#dlg").open)), "an empty file says it's empty");
      hear = ""; await up(at("Memo 1.wav", wav(10), new Date(2026, 9, 1, 10, 50))); await page.waitForSelector("#dlg .lec-err", {timeout: 15000});
      ok(/No speech was heard/.test(await txt(page, "#dlg .lec-err")) && await page.locator("#lecText").count() === 0, "a recording with no speech says so: " + await txt(page, "#dlg .lec-err"));
      await page.waitForSelector("#lecClass"); ok(/Oct 1$/.test(await picked()), "a file made on a class day picks that class: " + await picked());
      await drop(); hear = TR;
      for (const [d, why] of [[new Date(2026, 9, 2, 12, 0), "a day with no class"], [new Date(2027, 1, 2, 10, 50), "a day still ahead"], [new Date(2025, 9, 2, 10, 50), "outside the term"]]) { await up(at("Memo 2.wav", wav(10), d)); await page.waitForSelector("#lecClass", {timeout: 15000}); ok(/today$/.test(await picked()), `a file from ${why} goes under today's class: ` + await picked()); await page.waitForSelector("#lecText", {timeout: 15000}); await drop(); }
      await up(at("Memo 3.wav", wav(10), new Date(2026, 9, 1, 10, 50))); await page.waitForSelector("#lecText", {timeout: 15000});
      ok(await F.dlgScroll(page), "the review screen fits a phone"); await page.click('#dlg [data-act="lec-save"]'); await page.waitForSelector(".lec-done", {timeout: 20000});
      const f = Object.values((await S(page)).files).find(x => x.name === "Memo 3");
      ok(/^2026-10-01\|09:55/.test(f.cls) && new Date(f.created).getDate() === 1 && /Recorded Oct 1\b/.test(f.desc), "saved, it's Thursday's class: " + JSON.stringify([f.cls, f.desc]));
      ok(sent(ctx, /held on Thursday 2026-10-01/).length > 0, "and its dates are read from that day");
      ok(!page.errs.length, "no page errors: " + page.errs.join(" | ")); await ctx.close();
    }
    {
      /* A recording never saved, and Photo to Note's dates, on a phone */
      const {ctx, page} = await mk(browser, 390, 844, {seed: seed()});
      let asked = 0; page.on("dialog", d => { if (d.type() === "beforeunload") asked++; d.accept().catch(() => {}); });
      await F.act(page, "lec-open", "", {course: "c1", go: "rec"}); await page.click('[data-act="lec-start"]'); await page.waitForTimeout(3000);
      const p2 = await ctx.newPage(); await p2.goto(page.url()); await p2.waitForTimeout(1500);
      ok(await p2.locator(".pmo-unsaved").count() === 0, "while it records, another tab doesn't call it unsaved"); await p2.close();
      await page.waitForTimeout(8500); // the first piece of audio is kept every 10 seconds
      await page.reload(); await page.waitForSelector(".pmo-unsaved", {timeout: 12000});
      ok(asked === 1, "leaving while it records asks first");
      ok(/Unsaved recording from PHYS 101/.test(await txt(page, ".pmo-unsaved")) && await page.locator(".pmo-unsaved .primary").count() === 0, "after a reload, Today says there's an unsaved recording: " + await txt(page, ".pmo-unsaved"));
      await classes(page); const top = await page.evaluate(() => { const a = document.querySelector(".lec-draft"), b = document.querySelector(".cls-tab"); return a && b ? a.getBoundingClientRect().top < b.getBoundingClientRect().top : false; });
      ok(top && /Unsaved recording · Oct 4/.test(await txt(page, ".lec-draft")), "and so does the top of the course's Classes: " + await txt(page, ".lec-draft"));
      const before = sent(ctx, /inline_data/).length; await page.click('.lec-draft [data-act="lec-draft-open"]'); await page.waitForSelector("#lecText", {timeout: 15000});
      ok(sent(ctx, /inline_data/).length > before && (await page.inputValue("#lecText")).includes("A wave carries energy"), "Finish writes its transcript, with nothing sent before the tap");
      await page.click('#dlg [data-act="lec-save"]'); await page.waitForSelector(".lec-done", {timeout: 20000}); await shut(page); asked = 0; await page.reload(); await page.waitForTimeout(1500);
      ok(asked === 0 && await page.locator(".pmo-unsaved").count() === 0 && Object.values((await S(page)).files).filter(x => x.folderId === "lectures").length === 1, "saved, it's one class, and nothing is unsaved any more");
      /* Photo to Note */
      const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
      await F.act(page, "note-photo"); await page.waitForSelector("#pnFile", {state: "attached"}); await page.setInputFiles("#pnFile", {name: "board.png", mimeType: "image/png", buffer: png}); await page.waitForTimeout(400); await page.click("#pnGo"); await page.waitForSelector("#pnDates", {timeout: 15000});
      const D = await txt(page, "#pnDates"), T = await page.evaluate(() => [...document.querySelectorAll("#pnDates [data-pd]")].map(x => x.checked));
      ok(/Move Midterm From Wed, Oct 14 to Fri, Oct 16/.test(D) && /Already in your plan/.test(D) && T.join() === "false,false,true", "a photo's dates: the moved exam and the lab report aren't ticked, the new assignment is: " + D);
      const had = Object.keys((await S(page)).tasks).length;
      await page.check('[data-pd="0"]'); await page.click("#pnSave"); await page.waitForTimeout(500);
      ok(await due(page, "ex1") === F.plus(12) && Object.keys((await S(page)).tasks).length === had + 1, "ticked, the exam moves and only the assignment is added: " + await toast(page));
      await undo(page); ok(await due(page, "ex1") === F.plus(10) && Object.keys((await S(page)).tasks).length === had, "one Undo takes it all back");
      ok(!page.errs.length, "no page errors: " + page.errs.join(" | ")); await ctx.close();
    }
    {
      /* A long PDF, and a scan */
      const {ctx, page} = await mk(browser, 1280, 860, {seed: seed([file("LG", "Long.pdf", "application/pdf"), file("SC", "Scan.pdf", "application/pdf")])});
      await put(page, [["LG", await pdf(80, 38), "application/pdf"], ["SC", await pdf(2, 0), "application/pdf"]]);
      const open = async id => { await shut(page); await F.act(page, "pdr-open", id); await page.waitForSelector('#dlg [data-act="pde-ask"]', {state: "attached", timeout: 15000}); await page.waitForTimeout(1200); };
      const tap = a => page.evaluate(a => { const L = [...document.querySelectorAll(`#dlg [data-act="${a}"]`)]; (L.find(x => x.offsetParent) || L[0]).click(); }, a);
      // asked while the PDF is still opening: it waits, and doesn't call it a scan
      let late = 0; await ctx.route(/pdf[^/]*\.m?js/, async r => { late++; await new Promise(z => setTimeout(z, 2500)); await r.continue(); });
      await F.act(page, "pdr-open", "LG"); await page.waitForSelector('#dlg [data-act="pde-ask"]', {state: "attached", timeout: 15000}); await tap("pde-ask");
      await page.fill("#pdeAskQ", "What is this about?"); const early = await page.locator("#pdrPages .pdr-wait .ai-spin").count(); await page.keyboard.press("Enter"); await page.waitForTimeout(300);
      ok(late > 0 && early === 1 && /Reading/.test(await txt(page, "#pdeAskLog")) && !/scan/.test(await txt(page, "#pdeAskLog")), "a question asked while the PDF is still opening waits for it: " + await txt(page, "#pdeAskLog"));
      await page.waitForFunction(() => /It covers waves/.test(document.querySelector("#pdeAskLog").innerText), null, {timeout: 30000}); ok(true, "and is answered from its pages once it's open"); await ctx.unroute(/pdf[^/]*\.m?js/);
      await open("LG"); await tap("pde-ask"); await page.fill("#pdeAskQ", "Summarize this chapter for me"); await page.keyboard.press("Enter"); await page.waitForFunction(() => /It covers waves/.test(document.querySelector("#dlg").innerText), null, {timeout: 15000});
      let M = marks(sent(ctx, /answer a student's question about their PDF/).pop());
      ok(M[0] === 1 && M[M.length - 1] > 70 && M.length > 20 && /comes from the start of \d+ pages/.test(await txt(page, "#dlg")), `Ask on a long PDF reads across it (${M.length} pages, up to ${M[M.length - 1]}) and says so`);
      await tap("pde-st"); await page.waitForTimeout(300); await tap("pde-st-go"); await page.waitForSelector('[data-cp-front="0"]', {timeout: 15000});
      M = marks(sent(ctx, /flashcards from a student's reading/).pop()); const upTo = M[M.length - 1], P = await txt(page, "#dlg .pde-panel");
      ok(new RegExp(`pages 1 to ${upTo} of 80|start of each page`).test(P), `Study says which pages it used (up to ${upTo}): ` + P.slice(0, 160));
      await page.fill('[data-cp-front="0"]', "My own wording");
      await open("LG"); await tap("pde-st"); await page.waitForTimeout(400); ok(/3 cards are waiting/.test(await txt(page, "#dlg .pde-panel")), "cards not checked yet are still waiting after the PDF is closed: " + (await txt(page, "#dlg .pde-panel")).slice(0, 120));
      await tap("pde-st-check"); await page.waitForTimeout(300); ok(await page.inputValue('[data-cp-front="0"]') === "My own wording", "with the edits made to them"); await tap("pde-st-add"); await page.waitForTimeout(500);
      ok(await page.evaluate(() => !JSON.parse(localStorage.getItem("studyboard:pdeCards") || "{}").LG), "once added, they stop waiting");
      const calls = ctx.aiCalls.length; await open("SC"); await tap("pde-ask"); await page.fill("#pdeAskQ", "What is this?"); await page.keyboard.press("Enter"); await page.waitForSelector('#dlg [data-act="pde-ocr"]', {timeout: 8000});
      ok(/there's no text to read yet/.test(await txt(page, "#dlg .pde-panel")) && ctx.aiCalls.length === calls, "a scan offers Recognize Text, and nothing goes to the AI");
      ok(!page.errs.length, "no page errors: " + page.errs.join(" | ")); await ctx.close();
    }
    console.log(`\n${n} checks passed`);
  } finally { fs.rmSync(tmp, {recursive: true, force: true}); await browser.close(); }
  process.exit(0);
})().catch(e => { console.error("FAIL:", e && e.stack || e); process.exit(1); });
