// node tests/pdf-edit-student-files.e2e.js   (PDE_SHOTS=<folder> also saves screenshots)
// The PDF editor on the files students have: a double-spaced essay with indented paragraphs, italic titles and a hanging Works Cited entry.
// Paragraphs open whole and keep their indent and italics (on the page and in the saved PDF), the More menu opens over the page,
// and Text View keeps each paragraph in one piece
/* global state, dlg */
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp");
const root = path.join(__dirname, "..");
const SHOTS = process.env.PDE_SHOTS || "";
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const ext = path.extname(f), mime = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".webmanifest": "application/manifest+json"};
  res.writeHead(200, {"content-type": mime[ext] || "application/octet-stream"});
  if (p === "/index.html" || /^\/bundle\/[^/]+\.js$/.test(p)) { res.end((/\.html$/.test(p) ? csp.apply : String)(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;"))); return; }
  fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };

// an MLA essay: Times, double-spaced, half-inch first-line indents, an italic title in the first paragraph, a hanging entry at the end
const ESSAY = `<html><body style="margin:96px;font-family:'Times New Roman',Times,serif;font-size:16px;line-height:2;color:#000">
<p style="margin:0">Jordan Alvarez</p><p style="margin:0">Professor Whitfield</p>
<p style="margin:0;text-align:center">The Green Light and the Cost of Wanting</p>
<p style="margin:0;text-indent:48px">In F. Scott Fitzgerald's <i>The Great Gatsby</i>, the green light at the end of Daisy's dock is often read as a simple symbol of hope. A closer look shows that the light measures distance as much as desire: every time Gatsby reaches for it, the novel reminds the reader how far away it remains.</p>
<p style="margin:0;text-indent:48px">The first time Nick sees Gatsby, he is alone on his lawn, reaching toward the dark water. Nick looks across the bay and sees nothing except a single green light, minute and far away. Before the reader knows anything about Daisy, the light is already defined by its smallness.</p>
<p style="margin:0;text-align:center">Works Cited</p>
<p style="margin:0;padding-left:48px;text-indent:-48px">Bewley, Marius. "Scott Fitzgerald's Criticism of America." <i>The Sewanee Review</i>, vol. 62, no. 2, 1954, pp. 223 to 246. Reprinted in a later collection of essays.</p>
</body></html>`;

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  try {
    const maker = await browser.newPage(); await maker.setContent(ESSAY); const pdf = await maker.pdf({format: "Letter"}); await maker.close();
    const seed = {v: 2, updated: 1, decks: [], notes: [], tasks: [], settings: {}, courses: [{id: "c1", name: "English", code: "ENGL102", color: "#3B6FE0"}],
      files: [{id: "f1", name: "Gatsby Essay.pdf", courseId: "c1", folderId: "other", kind: "file", taskIds: [], desc: "", url: "", revs: [{assetId: "a-syl", name: "Gatsby Essay.pdf", size: pdf.length, type: "application/pdf", at: 1}]}]};
    const ctx = await browser.newContext({viewport: {width: 1280, height: 900}, deviceScaleFactor: 1, serviceWorkers: "block", acceptDownloads: true});
    await ctx.addInitScript(seed => { try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "1"); } } catch (e) {} }, seed);
    const page = await ctx.newPage(); const errs = [];
    page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await page.goto(base); await page.waitForSelector("#view", {state: "attached"}); await page.waitForFunction(() => window.__sbProStudy);
    await page.evaluate(() => { const T = window.__sbProStudy; Object.defineProperty(window, "state", {get: () => T.state(), configurable: true}); Object.defineProperty(window, "dlg", {get: () => T.dlg(), configurable: true}); });
    await page.waitForTimeout(500);
    // every toast shown, in order
    const toasts = []; await page.exposeFunction("__toast", t => toasts.push(t));
    await page.evaluate(() => { const m = document.getElementById("toastMsg"); new MutationObserver(() => window.__toast(m.textContent)).observe(m, {childList: true, characterData: true, subtree: true}); });
    const lastToast = () => toasts[toasts.length - 1] || "";
    const shot = async name => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await page.screenshot({path: path.join(SHOTS, name + ".png")}); } };
    const tool = async id => { if (await page.locator(`.pde-tools > .pde-tool[data-id="${id}"]`).count()) await page.click(`.pde-tools > .pde-tool[data-id="${id}"]`); else { await page.click('[data-act="pde-more"]'); if (await page.locator(`.pde-menu .pde-mi[data-id="${id}"]`).count()) await page.click(`.pde-menu .pde-mi[data-id="${id}"]`); else { await page.click('.pde-menu [data-act="pde-ptools"]'); await page.click(`.pde-ptl[data-id="${id}"]`); } }  /* a PDF Tool: More, then PDF Tools */ await page.waitForTimeout(250); };
    const wordAt = word => page.evaluate(word => {
      const span = [...document.querySelectorAll(".pdr-page .textLayer span")].find(s => s.textContent.includes(word)); if (!span) return null;
      span.scrollIntoView({block: "center"});
      const tn = span.firstChild, i = tn.textContent.indexOf(word), r = document.createRange(); r.setStart(tn, i); r.setEnd(tn, i + word.length);
      const b = r.getBoundingClientRect(); return {x: b.left + b.width / 2, y: b.top + b.height / 2, l: b.left, r: b.right, t: b.top, b: b.bottom};
    }, word);
    const clickWord = async word => { const p = await wordAt(word); assert(p, "on the page: " + word); await page.mouse.click(p.x, p.y); await page.waitForTimeout(450); };
    const selectInEditor = word => page.evaluate(word => {
      const t = document.querySelector(".pde-e.editing .pde-t"), w = document.createTreeWalker(t, 4), r = document.createRange(); let tn, i = -1; while ((tn = w.nextNode()) && (i = tn.data.indexOf(word)) < 0);
      if (i < 0) return false;   // (its words are in pieces where some are in italics)
      r.setStart(tn, i); r.setEnd(tn, i + word.length); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return i >= 0;
    }, word);
    const S = () => page.evaluate(() => { const s = window.__sbProStudy.pde(); return {on: s.on, tool: s.tool, sel: s.sel, lineOnly: !!s.lineOnly, k: s.ed && s.ed.e.k, t: s.ed && s.ed.e.t, open: dlg.open, hist: ((s.hist || {}).undo || []).map(x => x.label), findAt: s.find && s.find.at}; });
    const edits = () => page.evaluate(() => state.files.f1.pe || []);
    const msg = () => page.evaluate(() => (document.getElementById("pdeMsg") || {}).textContent || "");
    const blank = async () => { const p = await wordAt("Draft copy"); await page.mouse.click(p.r + 150, p.y + 60); await page.waitForTimeout(400); };
    const pdfText = bytes => page.evaluate(async bytes => {
      const doc = await window.pdfjsLib.getDocument({data: new Uint8Array(bytes), disableFontFace: true, isEvalSupported: false}).promise, out = [];
      for (let p = 1; p <= doc.numPages; p++) { const tc = await (await doc.getPage(p)).getTextContent(); out.push(tc.items.filter(i => i.str.trim()).map(i => ({s: i.str, x: Math.round(i.transform[4]), y: Math.round(i.transform[5])}))); }
      return out;
    }, [...bytes]);
    const download = async () => {
      await page.click('[data-act="pde-dl"]'); await page.waitForSelector('[data-act="pde-dl-go"]');
      const [dl] = await Promise.all([page.waitForEvent("download", {timeout: 30000}), page.click('[data-act="pde-dl-go"]')]);
      return fs.readFileSync(await dl.path());
    };
    await page.evaluate(async bytes => { await window.__sbProStudy.idbSet("pdf:a-syl", new Blob([new Uint8Array(bytes)], {type: "application/pdf"})); }, [...pdf]);
    await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "pdr-open"; b.dataset.id = "f1"; document.body.appendChild(b); b.click(); b.remove(); });
    await page.waitForSelector(".pdr-page .textLayer span", {timeout: 15000}); await page.waitForTimeout(400);
    await page.click("#pdeBtn"); await page.waitForFunction(() => !!window.PDFLib, null, {timeout: 10000}); await page.waitForTimeout(400);

    /* A double-spaced, indented paragraph with an italic title opens whole */
    await clickWord("measures distance");
    let s = await S(), e0 = await page.evaluate(() => { const e = window.__sbProStudy.pde().ed.e; return {k: e.k, ind: e.ind, lh: e.lh, fs: e.fs, n: (e.lines || []).length, runs: e.runs, sty: (e.sty || []).length}; });
    ok(s.k === "p" && /^In F\. Scott Fitzgerald's The Great Gatsby, the green light/.test(s.t) && /how far away it remains\.$/.test(s.t), "a double-spaced paragraph opens whole, with a space on each side of its italic title: " + s.t);
    ok(e0.ind > 25 && e0.ind < 45 && e0.lh > e0.fs * 1.7 && e0.n >= 3, "it knows its first-line indent and its line spacing: " + JSON.stringify(e0));
    ok(Array.isArray(e0.runs) && e0.runs.some(r => r[1] === 1) && e0.sty >= 2, "and which of its words are italic");
    const slant = await page.evaluate(() => [...document.querySelectorAll(".pde-e.editing .pde-t span")].filter(x => getComputedStyle(x).fontStyle === "italic").map(x => x.textContent).join(" "));
    ok(/Great/.test(slant) && /Gatsby/.test(slant) && !/green/.test(slant), "its title is in italics while it's typed in: " + slant);
    await selectInEditor("simple symbol of hope"); await page.keyboard.type("plain emblem of optimism and of the future that Gatsby wants"); await page.keyboard.press("Control+Enter"); await page.waitForTimeout(500);
    let ed = (await edits())[0];
    ok(ed && ed.k === "p" && ed.ind > 25 && ed.runs && /emblem of optimism/.test(ed.t), "the changed paragraph keeps its indent and its italics: " + JSON.stringify(ed && {k: ed.k, ind: ed.ind, runs: ed.runs}));
    const look = await page.evaluate(() => { const p = document.querySelector(".pde-e.k-p"), it = [...p.querySelectorAll("*")].filter(x => getComputedStyle(x).fontStyle === "italic" && x.children.length === 0).map(x => x.textContent).join(" "); const ls = [...p.querySelectorAll(".pde-pl")].map(x => x.getBoundingClientRect().left); return {it, d: ls.length > 1 ? ls[0] - ls[1] : 0}; });
    ok(/Great/.test(look.it) && /Gatsby/.test(look.it) && !/green|Fitzgerald/.test(look.it) && look.d > 20, "on the page the title is still italic and the first line still starts further in: " + JSON.stringify(look));
    await shot("1-essay-paragraph");
    // words typed before the title: the italics stay on the title, not on the letters where it used to be
    await clickWord("measures distance"); await page.waitForFunction(() => { const e = window.__sbProStudy.pde(); return e && e.ed; }, null, {timeout: 5000});
    await page.keyboard.press("Control+Home"); await page.keyboard.type("Looking closer, "); await page.keyboard.press("Control+Enter"); await page.waitForTimeout(500);
    const itOf = e => { const o = []; let k = 0; for (const [n, st] of e.runs || []) { if (st) o.push(e.t.slice(k, k + n)); k += n; } return o.join("|"); };
    ed = (await edits())[0];
    ok(/^Looking closer, In F\./.test(ed.t) && itOf(ed).trim() === "The Great Gatsby", "typing before the title leaves the italics on the title: " + itOf(ed));
    await page.click('.pde-ur [data-id="-1"]'); await page.waitForTimeout(400);
    ok(/^In F\./.test((await edits())[0].t), "and Undo takes just that typing back");
    await clickWord("measures distance");   // (Undo leaves nothing picked: this picks the paragraph again, as it was)

    /* A paragraph that grew a line: Shrink to Fit makes it as many lines as it was, still in the PDF's fonts */
    await clickWord("measures distance"); await page.waitForTimeout(300);
    ok(await page.locator('[data-act="pde-fit"]').count() === 0, "a paragraph that still fits isn't offered Shrink to Fit");
    await page.keyboard.press("Control+End"); await page.keyboard.type(" That distance is the subject of the whole book, from its first chapter to the last line, and it never closes."); await page.waitForTimeout(700);
    ok(await page.locator('[data-act="pde-fit"]').count() === 1 && /Shrink to Fit/.test(await msg()), "one that now runs into the next paragraph is: " + await msg());
    await page.click('[data-act="pde-fit"]'); await page.waitForTimeout(900);
    const fit = await page.evaluate(() => { const e = window.__sbProStudy.pde().ed.e; return {fs: e.fs, s0: e.s0, keep: e.keep, n: document.querySelectorAll(".pde-e.editing .pde-pl, .pde-e.editing .pde-t").length}; });
    ok(fit.fs < fit.s0 && fit.fs >= fit.s0 * 0.75 && fit.keep !== false && await page.locator('[data-act="pde-fit"]').count() === 0, "it gets a little smaller, keeps the PDF's fonts, and the button goes: " + JSON.stringify(fit));
    ok(/Same fonts as the PDF/.test(await msg()), "the bar still says it's in the PDF's fonts: " + await msg());
    await page.keyboard.press("Control+Enter"); await page.waitForTimeout(500);
    ed = (await edits())[0];
    ok(ed.fs === fit.fs && ed.keep !== false && /never closes\.$/.test(ed.t), "and it's saved that way");

    /* Bold for the words that are selected, in a paragraph with italics of its own */
    await clickWord("measures distance"); await page.waitForTimeout(300); await selectInEditor("whole book"); await page.click('.pde-fmt [data-act="pde-b"]'); await page.waitForTimeout(500);
    const wordsIn = k => page.evaluate(k => { const e = window.__sbProStudy.pde().ed.e, o = []; let q = 0; for (const [n, st] of e.runs || []) { if (e.sty[st][k]) o.push(e.t.slice(q, q + n).trim()); q += n; } return {w: o.join("|"), keep: e.keep, sel: String(getSelection())}; }, k);
    let bw = await wordsIn("b"); const iw = await wordsIn("i");
    ok(bw.w === "whole book" && bw.sel === "whole book" && bw.keep !== false && iw.w === "The Great Gatsby", "only they turn bold, they stay selected, and the title stays italic: " + JSON.stringify([bw, iw]));
    ok(await page.getAttribute('.pde-fmt [data-act="pde-b"]', "aria-pressed") === "true" && /similar one for the words you restyled/.test(await msg()), "the B is lit for them, and the bar says which font they're in: " + await msg());
    await selectInEditor("first chapter"); await page.keyboard.press("Control+i"); await page.waitForTimeout(400); ok((await wordsIn("i")).w === "The Great Gatsby|first chapter" && await page.evaluate(() => window.__sbProStudy.pde().ed.e.sty.length) === 3, "Ctrl+I does the same, in the PDF's own italics");
    await selectInEditor("first chapter"); await page.keyboard.press("Control+i"); await page.waitForTimeout(300); ok((await wordsIn("i")).w === "The Great Gatsby", "and again puts them back");
    await page.keyboard.press("Control+Enter"); await page.waitForTimeout(500);
    // all of it: bold over its italics, and Original Font brings back the PDF's own look
    await page.keyboard.press("Control+b"); await page.waitForTimeout(500); ed = (await edits())[0]; ok(ed.b === 1 && ed.sty.every(x => x.b) && ed.sty.some(x => x.i) && itOf({t: ed.t, runs: ed.runs.map(([n, st]) => [n, ed.sty[st].i])}) === "The Great Gatsby", "with nothing selected the whole paragraph turns bold, its title still italic too");
    await page.selectOption("#pdeFam", "o"); await page.waitForTimeout(900); ed = (await edits())[0]; ok(ed.keep !== false && !ed.b && ed.sty.some(x => x.i) && ed.runs, "Original Font puts it back in the PDF's fonts: " + JSON.stringify({b: ed.b, sty: ed.sty.map(x => [x.b, x.i])}));
    await page.keyboard.press("Escape"); await page.waitForTimeout(200);

    /* The hanging entry, and a centred title, are told apart */
    await clickWord("Reprinted"); s = await S();
    const hang = await page.evaluate(() => { const e = window.__sbProStudy.pde().ed.e; return {k: e.k, ind: e.ind}; });
    ok(hang.k === "p" && hang.ind < -25 && /^Bewley, Marius\./.test(s.t) && /collection of essays\.$/.test(s.t), "a hanging entry opens whole, its first line further out: " + JSON.stringify(hang) + " " + s.t);
    await page.keyboard.press("Escape"); await page.waitForTimeout(250);
    await clickWord("Cost of Wanting"); s = await S();
    ok(s.k === "t" && s.t === "The Green Light and the Cost of Wanting", "the centred title is a line of its own: " + s.k + " " + s.t);
    await page.keyboard.press("Escape"); await page.waitForTimeout(250);

    /* The More menu opens over the page, not under it */
    await page.click('[data-act="pde-more"]'); await page.waitForTimeout(350);
    const over = await page.evaluate(() => { const items = [...document.querySelectorAll(".pde-more-wrap .pde-menu .pde-mi")].filter(x => x.offsetParent); const last = items[items.length - 1], b = last.getBoundingClientRect(), at = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return {n: items.length, on: !!at && last.contains(at)}; });
    ok(over.n >= 3 && over.on, "every item of the More menu can be clicked: " + JSON.stringify(over));
    await page.keyboard.press("Escape"); await page.waitForTimeout(250);

    /* The saved PDF */
    const out = await download();
    const info = await page.evaluate(async bytes => {
      const doc = await window.pdfjsLib.getDocument({data: new Uint8Array(bytes), disableFontFace: true, isEvalSupported: false}).promise, tc = await (await doc.getPage(1)).getTextContent();
      const items = tc.items.filter(i => i.str.trim()).map(i => ({s: i.str, x: i.transform[4], y: Math.round(i.transform[5]), f: i.fontName}));
      const lineOf = re => { const it = items.find(i => re.test(i.s)); return it ? items.filter(i => Math.abs(i.y - it.y) <= 2) : []; };
      const first = lineOf(/^In F\./), second = lineOf(/emblem|optimism/).filter(i => !first.includes(i));
      const plain = (first.find(i => /^In F/.test(i.s)) || {}).f, ital = (items.find(i => /Great|Gatsby,?$/.test(i.s) && first.includes(i)) || {}).f;
      const end = items.find(i => /never closes/.test(i.s)), nextTop = items.find(i => /^The first time Nick/.test(i.s));
      return {below: end && nextTop && end.y > nextTop.y + 8 ? 0 : 1, text: items.map(i => i.s).join(" "), x1: first.length ? Math.min(...first.map(i => i.x)) : 0, x2: second.length ? Math.min(...second.map(i => i.x)) : 0, plain, ital, first: first.map(i => i.s + "@" + i.f)};
    }, [...out]);
    ok(/plain emblem of optimism and of the future that Gatsby wants/.test(info.text.replace(/\s+/g, " ")) && !/simple symbol/.test(info.text), "the saved PDF has the new words");
    ok(/never closes\./.test(info.text) && info.below === 0, "the longer paragraph ends above the one after it: " + info.below);
    ok(info.x2 > 0 && info.x1 - info.x2 > 25, "its first line is still indented: " + JSON.stringify([info.x1, info.x2]));
    { const {PDFDocument} = require("pdf-lib"), d = await PDFDocument.load(out), names = JSON.stringify(d.context.enumerateIndirectObjects().map(([, o]) => String(o)).filter(x => /BaseFont/.test(x))); ok(/Times-Bold/.test(names), "the words made bold are in a bold font there"); }
    ok(info.plain && info.ital && info.plain !== info.ital, "and its title is still in the italic font: " + JSON.stringify([info.plain, info.ital, info.first]));

    /* Text View: each paragraph in one piece */
    await page.click('[data-act="pdr-mode"][data-id="read"]'); await page.waitForTimeout(400);
    if (await page.locator("dialog#askDlg[open]").count()) { await page.click("#askDlg button:has-text(\"Cancel\")").catch(() => {}); }
    await page.evaluate(() => document.querySelector("#pdrTvBtn").click());   /* the button is in the bar on a phone, in More on a computer */ await page.waitForSelector(".pdr-tv-p", {timeout: 8000}); await page.waitForTimeout(500);
    const tv = await page.evaluate(() => [...document.querySelectorAll('.pdr-page[data-p="1"] .pdr-tv-p')].map(p => p.textContent));
    ok(tv.some(t => /^In F\. Scott Fitzgerald's The Great Gatsby, the green light/.test(t) && /how far away it remains\.$/.test(t)) && tv.some(t => /^The first time Nick/.test(t) && /smallness\.$/.test(t)), "Text View keeps each double-spaced paragraph whole, with the space before its italic title: " + JSON.stringify(tv.map(t => t.slice(0, 30))));
    ok(tv.some(t => t === "Works Cited") && tv.some(t => /^Bewley, Marius\./.test(t) && /essays\.$/.test(t)), "and a hanging entry is one paragraph, apart from its heading");
    ok(!errs.length, "no errors: " + errs.join(" | "));
    console.log(`\n${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error("FAIL:", e && e.stack || e); process.exit(1); });
