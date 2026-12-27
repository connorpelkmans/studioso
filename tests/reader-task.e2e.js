// node tests/reader-task.e2e.js (Playwright + Chromium; see tests/pw.js)
// The Reader opens from its task: "Open Reading" / "Continue Reading, p. N of M" on the task's row in Today's Plan and at the top of
// its sheet; the furthest page read is saved on the task and sets its progress; the last page asks "Finished?". One reading mode
// (Read, with Edit PDF separate), PDF Tools behind one entry, Study anchored to the course's main deck and next exam, and a Text
// View on phones so body text is readable without pinching.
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
const PARA = "The cell membrane is a thin, flexible barrier that surrounds every cell. It is made of a double layer of phospholipids with proteins set into it. Small uncharged molecules such as oxygen cross it freely, while ions and large molecules need channel or carrier proteins.";
const READING = pages => `<html><body style="margin:0;font-family:Georgia,serif">${Array.from({length: pages}, (_, i) => `<section style="padding:72px 80px;${i < pages - 1 ? "page-break-after:always" : ""}">
<h1 style="font:700 22px Arial;margin:0 0 6px">${i ? `Section ${i + 1}` : "Chapter 4: The Cell Membrane"}</h1>
${Array.from({length: 5}, () => `<p style="font-size:14.6px;line-height:1.5;text-align:justify;margin:0 0 12px">${PARA}</p>`).join("")}</section>`).join("")}</body></html>`;
const iso = d => { const z = new Date(Date.now() + d * 864e5); return `${z.getFullYear()}-${String(z.getMonth() + 1).padStart(2, "0")}-${String(z.getDate()).padStart(2, "0")}`; };
const SEED = () => ({v: 2, updated: 1, notes: [], settings: {},
  courses: [{id: "c1", name: "Cell Biology", code: "BIOL 1200", color: "#3B6FE0"}],
  decks: [{id: "d1", name: "BIOL 1200 Lectures", courseId: "c1", created: 1, cards: [{id: "k1", front: "What is ATP?", back: "Energy."}], origins: [{k: "lecture", id: "x"}]}],
  tasks: [{id: "t1", title: "Read Chapter 4: The Cell Membrane", courseId: "c1", type: "Reading", due: iso(1), status: "todo", hours: 1.5},
    {id: "t2", title: "Midterm 2", courseId: "c1", type: "Exam", due: iso(9), status: "todo", weight: 20,
      prep: {v: 1, topics: [{id: "tp1", name: "Cell Membrane", conf: "ok", links: []}, {id: "tp2", name: "Glycolysis", conf: "ok", links: []}]}}],
  files: [{id: "f1", name: "Chapter 4 Cell Membrane.pdf", courseId: "c1", folderId: "other", kind: "file", taskIds: ["t1"], desc: "", url: "",
    revs: [{assetId: "a-ch4", name: "Chapter 4 Cell Membrane.pdf", size: 90000, type: "application/pdf", at: 1}]}]});

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  let bytes;
  { const p = await browser.newPage(); await p.setContent(READING(6)); bytes = [...await p.pdf({format: "Letter"})]; await p.close(); }
  const mk = async (w, h, free) => {
    const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: w < 600, serviceWorkers: "block"});
    await ctx.addInitScript(([seed, free]) => { try {
      if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); }
      if (free) localStorage.setItem("studyboard:paywall-test", "1");
    } catch (e) {} }, [SEED(), free]);
    const page = await ctx.newPage(), errs = [];
    page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await page.goto(base); await page.waitForSelector("#view", {state: "attached"}); await page.waitForFunction(() => window.__sbProStudy && window.SBPRO);
    await page.evaluate(() => { const T = window.__sbProStudy; Object.defineProperty(window, "state", {get: () => T.state(), configurable: true}); });
    await page.waitForTimeout(600);
    await page.evaluate(async b => { await window.__sbProStudy.idbSet("pdf:a-ch4", new Blob([new Uint8Array(b)], {type: "application/pdf"})); }, bytes);
    const act = (a, id) => page.evaluate(([a, id]) => { const b = document.createElement("button"); b.dataset.act = a; if (id) b.dataset.id = id; b.style.display = "none"; document.body.appendChild(b); b.click(); b.remove(); }, [a, id || ""]);
    return {ctx, page, errs, act};
  };
  const selectWord = (page, word) => page.evaluate(word => { const span = [...document.querySelectorAll(".pdr-page .textLayer span, .pdr-tv span[data-i]")].find(s => s.textContent.includes(word)); const tn = span.firstChild, i = tn.textContent.indexOf(word), r = document.createRange(); r.setStart(tn, i); r.setEnd(tn, i + word.length); const s = getSelection(); s.removeAllRanges(); s.addRange(r); span.dispatchEvent(new MouseEvent("mouseup", {bubbles: true})); }, word);
  try {
    /* Pro, desktop */
    {
      const {ctx, page, errs, act} = await mk(1280, 900, false);
      const row = await page.evaluate(() => [...document.querySelectorAll('#view [data-act="pdr-task"][data-id="t1"]')].map(b => [b.textContent.trim(), b.classList.contains("primary")]));
      ok(row.length && row[0][0] === "Open Reading" && row[0][1], "Today's Plan: the reading's row has one primary Open Reading: " + JSON.stringify(row));
      await act("edit-task", "t1"); await page.waitForSelector("dialog .tv-next");
      const sheet = await page.evaluate(() => ({go: document.querySelector('dialog .tv-next [data-act="pdr-task"]').textContent.trim(), prim: [...document.querySelectorAll("dialog[open] .btn.primary")].map(b => b.textContent.trim())}));
      ok(sheet.go === "Open Reading" && sheet.prim.length === 1 && sheet.prim[0] === "Open Reading", "task sheet: Open Reading at the top is its one primary button: " + JSON.stringify(sheet));
      await page.click('dialog .tv-next [data-act="pdr-task"]');
      await page.waitForSelector(".pdr-page .textLayer span", {timeout: 20000}); await page.waitForTimeout(400);
      ok(await page.evaluate(() => SBPRO.reader().task === "t1"), "the reader opened from the task counts its pages for that task");
      // one reading mode: Read and Edit PDF; the reading tools have words; Compare is not in the reading toolbar
      const tb = await page.evaluate(() => ({modes: [...document.querySelectorAll(".pdr-modes > button")].map(b => b.textContent.trim()), tools: [...document.querySelectorAll(".pdr-bar2 .btn")].filter(b => b.offsetWidth).map(b => b.textContent.trim()), cmp: !!document.querySelector('.pdr-bar2 [data-act="pde-cmp"], .pdr-bar [data-act="pde-cmp"]'), markUp: /Mark Up/.test(document.querySelector(".pdr-sheet").textContent)}));
      ok(tb.modes.length === 2 && tb.modes[0] === "Read" && /^Edit PDF/.test(tb.modes[1]) && !tb.markUp, "one reading mode: Read, and Edit PDF: " + JSON.stringify(tb.modes));
      ok(tb.tools.includes("Read Aloud") && tb.tools.includes("Find") && tb.tools.some(t => /^Comment/.test(t)) && !tb.cmp, "the reading row: Read Aloud, Find, Comment; no Compare: " + JSON.stringify(tb.tools));
      // selecting text offers the colours, Comment, Note and Card
      await selectWord(page, "phospholipids"); await page.waitForSelector(".pdr-pop");
      ok(await page.evaluate(() => { const t = document.querySelector(".pdr-pop").textContent; return /Comment/.test(t) && /Note/.test(t) && /Card/.test(t) && document.querySelectorAll(".pdr-pop .pdr-col").length >= 4; }), "a selection offers colours, Comment, Note and Card in Read");
      await page.keyboard.press("Escape");
      // progress: page 3 of 6 → the task keeps it, and its progress moves
      await page.click('.pdr-nav [data-act="pdr-go"][data-id="1"]'); await page.waitForTimeout(300); await page.click('.pdr-nav [data-act="pdr-go"][data-id="1"]'); await page.waitForFunction(() => (state.tasks.t1.read || {}).p === 3, null, {timeout: 6000}).catch(() => {});
      const rd = await page.evaluate(() => ({read: state.tasks.t1.read, pct: state.tasks.t1.pct, status: state.tasks.t1.status}));
      ok(rd.read && rd.read.f === "f1" && rd.read.p === 3 && rd.read.n === 6 && rd.pct === 33 && rd.status === "doing", "the furthest page read is saved on the task and sets its progress: " + JSON.stringify(rd));
      // More: Turn In and PDF Tools; PDF Tools lists the file tools
      await page.click('[data-act="pde-dlmenu"]'); await page.waitForTimeout(150);
      ok(await page.evaluate(() => /PDF Tools/.test(document.querySelector(".pdr-dlmenu").textContent)), "the reader's More has PDF Tools");
      await page.click('.pdr-dlmenu [data-act="pde-ptools"]'); await page.waitForSelector(".pde-ptlist");
      const pt = await page.evaluate(() => [...document.querySelectorAll(".pde-ptlist .pde-ptl b")].map(b => b.textContent));
      ok(["Stamp", "Watermark", "Make Fillable", "Bookmarks", "Password", "Compare Versions", "Convert"].every(x => pt.includes(x)), "PDF Tools: stamps, watermark, fields, bookmarks, password, compare, convert: " + JSON.stringify(pt));
      ok(await page.evaluate(() => { const r = [...document.querySelectorAll(".pde-ptlist .pde-ptl")].map(b => b.getBoundingClientRect().top); return r.every((t, i) => !i || t > r[i - 1]); }), "PDF Tools are listed one under another");
      await page.keyboard.press("Escape");
      // Study: the course's main deck (not its Lectures deck), the exam it counts toward and the matching topic
      await act("pde-st"); await page.waitForSelector("#pdeStDeck");
      const st = await page.evaluate(() => ({deck: document.querySelector("#pdeStDeck").selectedOptions[0].textContent, topic: (document.querySelector("#pdeStTopic") || {}).value, line: (document.querySelector(".pde-st-for") || {}).textContent || ""}));
      ok(st.deck === "New deck: BIOL 1200 Cards", "Study defaults to the course's cards deck, not the Lectures deck: " + st.deck);
      ok(/Midterm 2/.test(st.line) && st.topic === "tp1", "Study names the exam it counts toward and picks the matching topic: " + JSON.stringify(st));
      const saved = await page.evaluate(() => { const P = SBPRO, f = state.files.f1, a = P.readerAnchor(f, ""), d = {id: "dNew", name: a.newName, courseId: "c1", created: Date.now(), cards: []};
        P.readerSaveCards(d, [{id: "kx", front: "Q", back: "A"}], a, "tp1", "1 card added");
        const k = state.decks.dNew.cards[0], l = state.tasks.t2.prep.topics[0].links.find(x => x.k === "deck"); return {k, l}; });
      ok(saved.k.topicId === "tp1" && saved.k.examId === "t2" && saved.l && saved.l.id === "dNew" && saved.l.cardIds.includes("kx"), "new cards are tagged to the topic and its link counts them: " + JSON.stringify(saved));
      await page.keyboard.press("Escape");
      // the last page: Finished? Mark Done and Make Cards, naming the exam
      await page.evaluate(() => { const b = document.querySelector("#pdrPages"); b.scrollTop = b.scrollHeight; }); await page.waitForTimeout(1600);
      const done = await page.evaluate(() => (document.querySelector(".pdr-done") || {}).textContent || "");
      ok(/Finished\?/.test(done) && /Mark Done/.test(done) && /Make Cards/.test(done) && /Midterm 2/.test(done), "the last page asks Finished? with Mark Done and Make Cards, naming the exam: " + done.replace(/\s+/g, " "));
      ok(await page.evaluate(() => state.tasks.t1.read.p === 6 && state.tasks.t1.pct === 100), "reaching the last page sets progress to 100%");
      await page.click('.pdr-done [data-act="pdr-done"]'); await page.waitForTimeout(400);
      ok(await page.evaluate(() => state.tasks.t1.status === "done"), "Mark Done finishes the task");
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); await page.waitForTimeout(200);
      // Files: one PDF Tools entry, which opens the list of tools for any PDF
      ok(await page.evaluate(() => !!(window.SBPDFT && /PDF Tools/.test(SBPDFT.filesBtns()))), "Files has one PDF Tools entry");
      await act("pdt-tools"); await page.waitForSelector("#pdtTools[open]");
      const ft = await page.evaluate(() => document.querySelector("#pdtTools").textContent);
      ok(/Convert/.test(ft) && /Stamp/.test(ft) && /Password/.test(ft), "the Files PDF Tools sheet lists Convert and the one-PDF tools");
      ok(!errs.length, "no errors (Pro, desktop): " + errs.join(" | "));
      await ctx.close();
    }
    /* Continue Reading carries the page */
    {
      const {ctx, page, errs, act} = await mk(1280, 900, false);
      await page.evaluate(() => { const T = state.tasks.t1; T.read = {f: "f1", p: 4, n: 6, last: 4, at: 1}; });
      await act("edit-task", "t1"); await page.waitForSelector("dialog .tv-next");
      const lbl = await page.evaluate(() => document.querySelector('dialog .tv-next [data-act="pdr-task"]').textContent.trim());
      ok(lbl === "Continue Reading, p. 4 of 6", "a reading begun on another device says where to carry on: " + lbl);
      await page.click('dialog .tv-next [data-act="pdr-task"]'); await page.waitForSelector(".pdr-page .textLayer span", {timeout: 20000}); await page.waitForTimeout(600);
      ok(await page.evaluate(() => SBPRO.reader().cur === 4), "Continue Reading opens on that page");
      ok(!errs.length, "no errors (continue): " + errs.join(" | "));
      await ctx.close();
    }
    /* Pro and free, phone: Text View, and words on the controls */
    for (const free of [false, true]) {
      const {ctx, page, errs, act} = await mk(390, 844, free);
      await act("pdr-task", "t1"); await page.waitForSelector(".pdr-tv span[data-i]", {timeout: 20000}); await page.waitForTimeout(400);
      const L = await page.evaluate(() => {
        const sp = [...document.querySelectorAll(".pdr-tv-p span[data-i]")].find(s => s.textContent.length > 20);
        const lbl = sel => [...document.querySelectorAll(sel)].map(b => b.textContent.replace(/\bPro\b/g, "").trim());
        return {fs: parseFloat(getComputedStyle(sp).fontSize), docW: document.documentElement.scrollWidth, pagesW: document.querySelector("#pdrPages").scrollWidth, boxW: document.querySelector("#pdrPages").clientWidth,
          modes: lbl(".pdr-modes > button"), ai: lbl(".pdr-ai .ai-btn"), free: (document.querySelector(".pdr-sheet").textContent.match(/free this term/gi) || []).length};
      });
      ok(L.fs >= 14 && L.docW <= 390 && L.pagesW <= L.boxW + 1, `${free ? "free" : "Pro"} phone: the reading opens in Text View with ${L.fs}px body text and nothing off to the side`);
      ok(L.modes[0] === "Read" && /^Edit PDF/.test(L.modes[1]) && L.ai.join() === "Ask,Study", `${free ? "free" : "Pro"} phone: the mode, Ask and Study controls have words: ` + JSON.stringify(L));
      ok(L.free <= 1, `${free ? "free" : "Pro"} phone: the free edit is mentioned at most once`);
      // a highlight made in Text View lands on the page
      await selectWord(page, "phospholipids"); await page.waitForSelector(".pdr-pop");
      await page.click('.pdr-pop [data-act="pdr-hl-add"][data-id="green"]'); await page.waitForTimeout(300);
      const h = await page.evaluate(() => { const x = state.files.f1.hl.slice(-1)[0]; return {t: x.t, r: x.r, marks: [...document.querySelectorAll(".pdr-tv mark")].map(m => m.textContent).join("|")}; });
      ok(h.t === "phospholipids" && h.r.length === 1 && h.r[0][0] > 0.05 && h.r[0][0] < 0.3 && h.marks === "phospholipids", "a highlight in Text View is kept as a place on the page: " + JSON.stringify(h));
      await page.click("#pdrTvBtn"); await page.waitForSelector(".pdr-page .textLayer span", {timeout: 20000}); await page.waitForTimeout(600);
      ok(await page.evaluate(() => document.querySelectorAll(".pdr-page .pdr-hl i").length === 1), "Page View shows the same highlight on the page");
      ok(!errs.length, "no errors (phone): " + errs.join(" | "));
      await ctx.close();
    }
    // the feature's names
    const src = fs.readFileSync(path.join(root, "src/js/99-pro.js"), "utf8");
    ok(/id: "reader", name: "Reader"/.test(src) && /id: "pdftools", name: "PDF Tools"/.test(src) && !/PDF Editor/.test(src), "the Pro list names Reader and PDF Tools");
    console.log(`${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
