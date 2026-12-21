// node tests/pdf-reading-tools.e2e.js
// The reader's newer tools: Pull Out a Reading (chapters, pages or a passage as their own PDF, with a reading task), Teacher Feedback
// (AI comments on the words they're about), Read Aloud's choice of what to read, and a line PDF.js split being edited as one
/* global state */
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp");
const L = require("pdf-lib");
const root = path.join(__dirname, "..");
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const ext = path.extname(f), mime = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".woff2": "font/woff2"};
  res.writeHead(200, {"content-type": mime[ext] || "application/octet-stream"});
  if (p === "/index.html" || /^\/bundle\/[^/]+\.js$/.test(p)) { res.end((/\.html$/.test(p) ? csp.apply : String)(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;"))); return; }
  fs.createReadStream(f).pipe(res);
});
const SHOTS = process.env.PDE_SHOTS || "";
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };

async function textbook(){
  const d = await L.PDFDocument.create(), f = await d.embedFont(L.StandardFonts.Helvetica), fb = await d.embedFont(L.StandardFonts.HelveticaBold);
  const pg = (head, lines) => { const p = d.addPage([612, 792]); let y = 700; if (head) { p.drawText(head, {x: 72, y, size: 24, font: fb}); y -= 40; } lines.forEach(t => { p.drawText(t, {x: 72, y, size: 12, font: f}); y -= 20; }); };
  pg("Chapter 1 Cells", ["Cells are the basic unit of life.", "Every living thing is made of cells."]);
  pg("", ["Cell walls protect plant cells."]);
  pg("Chapter 2 Energy", ["Mitochondria produce most of the energy.", "Ribosomes build proteins from amino acids.", "Proteins fold into shapes."]);
  pg("Chapter 3 Genetics", ["Genes are made of DNA."]);
  pg("", ["DNA is copied before a cell divides."]);
  return Buffer.from(await d.save());
}
async function receipt(){
  const d = await L.PDFDocument.create(), f = await d.embedFont(L.StandardFonts.Helvetica), p = d.addPage([612, 792]);
  p.drawText("Total", {x: 72, y: 700, size: 20, font: f});
  p.drawText("US$40.", {x: 400, y: 700, size: 20, font: f}); p.drawText("05", {x: 400 + f.widthOfTextAtSize("US$40.", 20), y: 700, size: 20, font: f});
  return Buffer.from(await d.save());
}
async function paper(){
  const d = await L.PDFDocument.create(), f = await d.embedFont(L.StandardFonts.TimesRoman), p = d.addPage([612, 792]);
  ["The Industrial Revolution changed how people worked.", "Factorys grew quickly in the cities and towns.", "Many workers was children who worked long hours."].forEach((t, k) => p.drawText(t, {x: 72, y: 700 - k * 22, size: 13, font: f}));
  return Buffer.from(await d.save());
}

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  try {
    const book = await textbook(), rc = await receipt(), pp = await paper();
    const rev = (id, name, size) => ({assetId: id, name, size, type: "application/pdf", at: 1});
    const seed = {v: 2, updated: 1, decks: [], notes: [], tasks: [], settings: {}, courses: [{id: "c1", name: "Biology", code: "BIO101", color: "#3B6FE0"}],
      files: [{id: "f1", name: "Biology Textbook.pdf", courseId: "c1", folderId: "other", kind: "file", taskIds: [], desc: "", url: "", revs: [rev("a-book", "Biology Textbook.pdf", book.length)]},
        {id: "f2", name: "Receipt.pdf", courseId: "c1", folderId: "other", kind: "file", taskIds: [], desc: "", url: "", revs: [rev("a-rc", "Receipt.pdf", rc.length)]},
        {id: "f3", name: "History Essay.pdf", courseId: "c1", folderId: "other", kind: "file", taskIds: [], desc: "", url: "", revs: [rev("a-pp", "History Essay.pdf", pp.length)]}]};
    const ctx = await browser.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: "block", acceptDownloads: true});
    const aiBodies = [];
    await ctx.route(/generativelanguage\.googleapis\.com/, async route => {
      const body = route.request().postData() || ""; aiBodies.push(body);
      const reply = /marking up a student's paper/.test(body) ? {summary: "A clear start that needs proofreading.", strengths: ["A clear first sentence"], next: ["Check plurals"],
        comments: [{page: 1, quote: "Factorys grew quickly", comment: "“Factories” is spelled with -ies.", kind: "spelling"}, {page: 1, quote: "Many workers was children", comment: "Use “were” with a plural subject.", kind: "grammar"},
          {page: 1, quote: "words that are not there at all", comment: "Say more about the cities.", kind: "argument"}]} : {};
      route.fulfill({status: 200, contentType: "application/json", body: JSON.stringify({candidates: [{content: {parts: [{text: JSON.stringify(reply)}]}, finishReason: "STOP"}]})});
    });
    await ctx.addInitScript(seed => {
      window.__SB_TEST = true; window.__SB_ADULT = true;
      // speech is recorded, not played
      window.__said = []; const synth = {speaking: false, cancel(){}, pause(){}, resume(){}, getVoices: () => [], speak(u){ window.__said.push(u.text); setTimeout(() => u.onend && u.onend(), 5); }, addEventListener(){}};
      Object.defineProperty(window, "speechSynthesis", {value: synth, configurable: true}); window.SpeechSynthesisUtterance = function(t){ this.text = t; };
      try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "1");
        localStorage.setItem("studyboard:aiKeys", JSON.stringify({gemini: "AIzaTESTTESTTESTTESTTESTTEST12345"})); localStorage.setItem("studyboard:aiConsent", JSON.stringify({gemini: {v: 1, at: 1}})); } } catch (e) {}
    }, seed);
    const page = await ctx.newPage(); const errs = [];
    page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await page.goto(base); await page.waitForSelector("#view", {state: "attached"}); await page.waitForFunction(() => window.__sbProStudy);
    await page.evaluate(() => { const T = window.__sbProStudy; Object.defineProperty(window, "state", {get: () => T.state(), configurable: true}); });
    await page.waitForTimeout(500);
    await page.evaluate(async list => { for (const [k, a] of list) await window.__sbProStudy.idbSet("pdf:" + k, new Blob([new Uint8Array(a)])); }, [["a-book", [...book]], ["a-rc", [...rc]], ["a-pp", [...pp]]]);
    const open = async fid => { await page.evaluate(fid => { const b = document.createElement("button"); b.dataset.act = "pdr-open"; b.dataset.id = fid; document.body.appendChild(b); b.click(); b.remove(); }, fid); await page.waitForSelector(".pdr-page .textLayer span", {timeout: 15000}); await page.waitForTimeout(500); };
    const shot = async name => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await page.screenshot({path: path.join(SHOTS, name + ".png")}); } };
    const act = (a, id) => page.evaluate(([a, id]) => { const b = document.createElement("button"); b.dataset.act = a; if (id) b.dataset.id = id; document.querySelector("dialog[open]").appendChild(b); b.click(); b.remove(); }, [a, id || ""]);
    const pdfPages = id => page.evaluate(async id => { const b = await window.__sbProStudy.idbGet("pdf:" + id), d = await window.pdfjsLib.getDocument({data: new Uint8Array(await b.arrayBuffer())}).promise, out = [];
      for (let p = 1; p <= d.numPages; p++) out.push((await (await d.getPage(p)).getTextContent()).items.map(i => i.str).join(" ")); return out; }, id);

    /* Pull Out a Reading (stored files stand in for a signed-in account's) */
    await page.evaluate(() => { window.__sbProStudy.caps.assets = {upload: async (file, o) => { const id = "up-" + Math.random().toString(36).slice(2, 8), b = new Uint8Array(await file.arrayBuffer()); await window.__sbProStudy.idbSet("pdf:" + id, new Blob([b])); return {id, sizeBytes: b.length, contentType: o.type}; }}; });
    await open("f1");
    await act("pde-ptool", "split");
    await page.waitForSelector("#pdeSpCh:not([hidden])", {timeout: 15000});
    const chs = await page.$$eval("#pdeSpCa option", os => os.map(o => o.textContent));
    ok(chs.length === 3 && /Chapter 1/.test(chs[0]) && /Chapter 3/.test(chs[2]), "a textbook without bookmarks: its chapters are found from their headings: " + chs.join(" | "));
    await page.fill("#pdeSpQ", "chapters 2-3"); await page.press("#pdeSpQ", "Enter"); await page.waitForTimeout(500);
    ok(/PDF pages 3–5 \(3 pages\)/.test(await page.textContent("#pdeSpMsg")), "“chapters 2-3” picks PDF pages 3 to 5: " + await page.textContent("#pdeSpMsg"));
    ok(/Chapters 2–3/.test(await page.inputValue("#pdeSpName")), "it's named for the chapters: " + await page.inputValue("#pdeSpName"));
    await page.selectOption("#pdeSpTask", "new"); await shot("1-pull-out"); await page.fill("#pdeSpDue", "2026-12-20");
    ok(/Read Chapters 2–3/.test(await page.inputValue("#pdeSpTaskT")), "the reading task is named for it");
    await page.click('[data-act="pde-sp-go"]');
    await page.waitForFunction(() => Object.values(state.files).length === 4, null, {timeout: 15000});
    const made = await page.evaluate(() => { const f = Object.values(state.files).find(x => !["f1", "f2", "f3"].includes(x.id)), t = state.tasks[f.taskIds[0]]; return {f, t}; });
    ok(made.t && made.t.type === "Reading" && made.t.due === "2026-12-20" && made.t.courseId === "c1", "a new Reading task is made, due when asked, and the file is attached to it: " + JSON.stringify(made.t && {type: made.t.type, due: made.t.due}));
    const txt1 = await pdfPages(made.f.revs[0].assetId);
    ok(txt1.length === 3 && /Chapter 2 Energy/.test(txt1[0]) && /DNA is copied/.test(txt1[2]) && !txt1.some(t => /Chapter 1/.test(t)), "the new PDF has just chapters 2 and 3");
    // a passage, from words to words: the rest of its page covered (its words taken out)
    await act("pde-ptool", "split"); await page.waitForSelector("#pdeSpCh:not([hidden])");
    await page.fill("#pdeSpQ", "from Ribosomes build to amino acids"); await page.press("#pdeSpQ", "Enter"); await page.waitForTimeout(600);
    ok(/PDF page 3 \(1 page\), with the rest/.test(await page.textContent("#pdeSpMsg")), "“from … to …” finds the passage: " + await page.textContent("#pdeSpMsg"));
    await page.click('[data-act="pde-sp-go"]'); await page.waitForFunction(() => Object.values(state.files).length === 5, null, {timeout: 15000});
    const pas = await page.evaluate(() => Object.values(state.files).filter(x => !["f1", "f2", "f3"].includes(x.id)).sort((a, b) => b.created - a.created)[0]);
    const txt2 = await pdfPages(pas.revs[0].assetId);
    ok(txt2.length === 1 && /Ribosomes build proteins from amino acids/.test(txt2[0]) && !/Mitochondria/.test(txt2[0]) && !/Proteins fold/.test(txt2[0]), "only the passage is left on the page: " + txt2[0]);

    /* Read Aloud: what to read */
    await act("pde-say");
    ok(await page.isVisible('[data-act="pde-say-go"][data-id="page"]') && await page.isDisabled('[data-act="pde-say-go"][data-id="sel"]'), "Read Aloud asks what to read (What I Selected waits for a selection)");
    // the page's text layer is drawn after the page itself: wait for the sentence before selecting it
    await page.waitForFunction(() => [...document.querySelectorAll(".pdr-page .textLayer span")].some(x => /Cells are the basic/.test(x.textContent)), null, {timeout: 15000});
    await page.evaluate(() => { const s = [...document.querySelectorAll(".pdr-page .textLayer span")].find(x => /Cells are the basic/.test(x.textContent)), r = document.createRange(); r.selectNodeContents(s); getSelection().removeAllRanges(); getSelection().addRange(r); });
    await act("pde-panel-close"); await act("pde-say"); await page.waitForTimeout(200);
    ok(!(await page.isDisabled('[data-act="pde-say-go"][data-id="sel"]')), "with words selected, What I Selected can be picked");
    await page.click('[data-act="pde-say-go"][data-id="sel"]'); await page.waitForTimeout(600);
    let said = await page.evaluate(() => window.__said.splice(0));
    ok(said.length === 1 && /Cells are the basic unit of life/.test(said[0]), "only the selected words are read: " + JSON.stringify(said));
    await act("pde-say"); await page.fill("#pdeSayFrom", "2"); await page.fill("#pdeSayTo", "3"); await page.click('#pdeSayRange button[type="submit"]'); await page.waitForTimeout(1500);
    said = await page.evaluate(() => window.__said.splice(0));
    ok(said.some(t => /Cell walls/.test(t)) && said.some(t => /Proteins fold/.test(t)) && !said.some(t => /Genes are made/.test(t)) && !said.some(t => /basic unit/.test(t)), "a page range reads those pages and stops: " + said.length + " sentences");

    /* Teacher Feedback */
    await page.keyboard.press("Escape").catch(() => {}); await page.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); });
    await open("f3");
    await act("pde-pf"); await page.click('[data-act="pde-pf-go"]');
    await page.waitForSelector(".pde-pf-list li", {timeout: 15000});
    await shot("2-teacher-feedback");
    const hl = await page.evaluate(() => (state.files.f3.hl || []).filter(h => h.ai === "proof"));
    const sp = hl.find(h => /Factorys/.test(h.t)), mar = hl.find(h => h.m === "n");
    ok(hl.length === 3 && sp && /^Spelling: /.test(sp.cm) && sp.r.length === 1 && sp.r[0][2] < 0.5, "each teacher comment sits on the words it's about, as a highlight with a comment: " + JSON.stringify(sp && sp.r));
    ok(mar && /Argument: Say more/.test(mar.cm), "a comment whose words aren't on the page goes in the margin");
    ok(/A clear start/.test(await page.textContent("#pdePfOut")), "the overall note shows with the comments");
    await act("pde-pf-clear"); await page.waitForTimeout(200);
    ok(!(await page.evaluate(() => (state.files.f3.hl || []).some(h => h.ai === "proof"))), "Remove Teacher Comments takes them all off");

    /* A line PDF.js split ("US$40." and "05") is edited as one */
    await page.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); });
    await open("f2"); await page.click("#pdeBtn"); await page.waitForTimeout(800);
    const at = await page.evaluate(() => { const s = [...document.querySelectorAll(".pdr-page .textLayer span")].find(x => x.textContent.trim() === "05") || [...document.querySelectorAll(".pdr-page .textLayer span")].find(x => /05/.test(x.textContent)); const b = s.getBoundingClientRect(); return {x: b.right - 4, y: b.top + b.height / 2}; });
    await page.mouse.click(at.x, at.y); await page.waitForTimeout(400); await page.mouse.click(at.x, at.y); await page.waitForTimeout(600);
    const typed = await page.evaluate(() => { const t = document.querySelector(".pde-e.editing .pde-t"); return t ? t.textContent : null; });
    ok(typed === "US$40.05", "clicking “05” edits the whole amount, “US$40.05”: " + typed);
    ok(errs.length === 0, "no errors: " + errs.join(" | "));
    console.log(`\n${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error("FAIL:", e && e.stack || e); process.exit(1); });
