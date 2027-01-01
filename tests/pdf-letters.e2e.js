// node tests/pdf-letters.e2e.js   (PDE_SHOTS=<folder> also saves screenshots)
// On a desktop and a phone: letters and signs a PDF's built-in fonts don't have (\u0141, \u0394, \u2264, \u2713, Cyrillic) typed into a line, a text box and a
// form, and converted from Word; lists in a form that take several choices; files saved before edits were marked, read in order; and
// the different ways an AI writes its answers (Ask, Teacher Feedback, an outline)
/* global state */
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp");
const L = require("pdf-lib");
const root = path.join(__dirname, "..");
const SHOTS = process.env.PDE_SHOTS || "";
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const ext = path.extname(f), mime = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".woff2": "font/woff2"};
  res.writeHead(200, {"content-type": mime[ext] || "application/octet-stream"});
  if (p === "/index.html" || /^\/bundle\/[^/]+\.js$/.test(p)) { res.end((/\.html$/.test(p) ? csp.apply : String)(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;"))); return; }
  fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };


const NAME = "\u0141ukasz Nguy\u1EC5n: \u0394G \u2264 0 \u2713", RU = "\u042E\u043B\u0438\u044F";
// answers the way AI models really write them: Markdown, several pages in one bracket, a page that isn't there, lists sent as text
const ANSWER = {answer: "## Main idea\nThe essay says the **river is never empty** [p. 1, 2].\n- It's full of small details (pages 1-2)\n* Light matters most [Page 2]\nSee also [p. 99] and (p. 1 and p. 2).", found: true, cites: [{page: "1", quote: "the narrator fills it"}]};
const FEEDBACK = {summary: "A clear start.", strengths: "- Strong opening\n- Good detail", next: "1. Check the ending", comments: [{page: 1, quote: "uses photosynthesis to grow", comment: "Say how.", kind: "evidence"}, {page: 1, quote: "\u201Cfills it with small details\u201D", comment: "Nice image.", kind: "praise"}]};
const OUTLINE = {title: "The River", sections: [{heading: "Opening", page: 1, points: "The river is full\nLight matters"}, {heading: "Ending", page: 40, points: ["It ends quietly"]}]};

async function essay(){
  const d = await L.PDFDocument.create(), f = await d.embedFont(L.StandardFonts.TimesRoman);
  for (let i = 1; i <= 2; i++) { const pg = d.addPage([612, 792]);
    for (let k = 0; k < 14; k++) pg.drawText(k === 3 ? "A plant beside the river uses photo-" : k === 4 ? "synthesis to grow, and nobody there notices it." : `Line ${k + 1} of page ${i}: the narrator fills it with small details.`, {x: 72, y: 690 - k * 30, size: 14, font: f}); }
  return Buffer.from(await d.save());
}
async function form(){
  const d = await L.PDFDocument.create(), f = await d.embedFont(L.StandardFonts.Helvetica), pg = d.addPage([612, 792]), fm = d.getForm(), N = L.PDFName.of;
  pg.drawText("Club sign-up", {x: 72, y: 740, size: 16, font: f}); fm.createTextField("Name").addToPage(pg, {x: 72, y: 690, width: 300, height: 22});
  const ls = fm.createOptionList("Days"); ls.setOptions(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]); ls.enableMultiselect(); ls.addToPage(pg, {x: 72, y: 560, width: 180, height: 100}); ls.setFontSize(11);
  ls.acroField.dict.set(N("Opt"), d.context.obj(["mo", "tu", "we", "th", "fr"].map((c, i) => [L.PDFString.of(c), L.PDFString.of(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"][i])]))); ls.acroField.dict.set(N("V"), L.PDFString.of("fr"));
  return Buffer.from(await d.save({updateFieldAppearances: false}));
}
// a PDF Studyboard saved before edited lines were marked: the new line is drawn after the rest of the page
async function older(){
  const d = await L.PDFDocument.create(), f = await d.embedFont(L.StandardFonts.Helvetica), pg = d.addPage([612, 792]); d.setProducer("Studyboard (pdf-lib)");
  [0, 1, 3, 4, 5].forEach(k => pg.drawText(`Sentence number ${k} stands here.`, {x: 72, y: 700 - k * 24, size: 13, font: f})); pg.drawText("Sentence number two was edited.", {x: 72, y: 652, size: 13, font: f});
  return Buffer.from(await d.save());
}
// a stored-only .zip, for a small Word file made here
function zipStore(files){
  const crcT = Array.from({length: 256}, (_, i) => { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }), crc = b => { let c = 0xFFFFFFFF; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const parts = [], dir = []; let at = 0;
  for (const f of files) { const nm = Buffer.from(f.name), data = Buffer.from(f.data), h = Buffer.alloc(30), c = Buffer.alloc(46), k = crc(data);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt32LE(k, 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(nm.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt32LE(k, 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(nm.length, 28); c.writeUInt32LE(at, 42);
    parts.push(h, nm, data); dir.push(c, nm); at += 30 + nm.length + data.length; }
  const cd = Buffer.concat(dir), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, cd, e]);
}
function word(){
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', p = (t, b) => `<w:p><w:r>${b ? "<w:rPr><w:b/></w:rPr>" : ""}<w:t xml:space="preserve">${t}</w:t></w:r></w:p>`;
  return zipStore([{name: "[Content_Types].xml", data: "<Types/>"}, {name: "word/document.xml", data: `<?xml version="1.0"?><w:document ${W}><w:body>${p(NAME)}${p(RU + " \u03B1\u03B2\u03B3 \u221A2 \u2192 \u221E", true)}${p("Done")}</w:body></w:document>`}]);
}

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const docs = [["a1", await essay()], ["a2", await form()], ["a3", await older()]], wordFile = word(), errs = [];
  const file = (id, name, a, size) => ({id, name, courseId: "c1", folderId: "other", kind: "file", taskIds: [], desc: "", url: "", revs: [{assetId: a, name, size, type: "application/pdf", at: 1}]});
  const seed = {v: 2, updated: 1, decks: [], notes: [], settings: {}, courses: [{id: "c1", name: "English", code: "ENG102", color: "#3B6FE0"}], tasks: [],
    files: [file("f1", "River.pdf", "a1", docs[0][1].length), file("f2", "Sign-Up.pdf", "a2", docs[1][1].length), file("f3", "Older.pdf", "a3", docs[2][1].length)]};
  async function walk(w, h){
    const phone = w < 600, tag = phone ? "phone: " : "desktop: ";
    const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: phone, isMobile: phone, deviceScaleFactor: 1, serviceWorkers: "block", acceptDownloads: true});
    await ctx.addInitScript(seed => { try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "1"); localStorage.setItem("studyboard:pdrView", "page"); } } catch (e) {} }, seed);
    await ctx.addInitScript(() => { window.__SB_TEST = true; window.__SB_ADULT = true; try { localStorage.setItem("studyboard:aiKeys", JSON.stringify({gemini: "AIzaTESTTESTTESTTESTTESTTEST12345"})); localStorage.setItem("studyboard:aiConsent", JSON.stringify({gemini: {v: 1, at: 1}})); } catch (e) {} });
    const asked = []; await ctx.route(/generativelanguage\.googleapis\.com/, route => { const b = route.request().postData() || ""; asked.push(b); const r = /marking up a student/.test(b) ? FEEDBACK : /study outline/.test(b) ? OUTLINE : ANSWER;
      return route.fulfill({status: 200, contentType: "application/json", body: JSON.stringify({candidates: [{content: {parts: [{text: JSON.stringify(r)}]}, finishReason: "STOP"}]})}); });
    const page = await ctx.newPage(); page.setDefaultTimeout(15000);
    page.on("pageerror", e => errs.push(tag + e.message)); page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(tag + m.text()); });
    await page.goto(base); await page.waitForFunction(() => window.__sbProStudy);
    await page.evaluate(() => { const T = window.__sbProStudy; Object.defineProperty(window, "state", {get: () => T.state(), configurable: true}); });
    await page.waitForTimeout(400);
    await page.evaluate(async files => { for (const [k, b] of files) await window.__sbProStudy.idbSet("pdf:" + k, new Blob([new Uint8Array(b)], {type: "application/pdf"})); }, docs.map(([k, b]) => [k, [...b]]));
    const act = (a, id) => page.evaluate(([a, id]) => { const b = document.createElement("button"); b.dataset.act = a; if (id) b.dataset.id = id; document.body.appendChild(b); b.click(); b.remove(); }, [a, id]);
    const open = async (fid, page2) => { await act("pdr-open", fid); await page.waitForSelector(".pdr-page .pdr-cv", {timeout: 20000}); await page.waitForTimeout(500); if (!page2) { await page.click("#pdeBtn"); await page.waitForFunction(() => !!window.PDFLib); await page.waitForTimeout(400); } };
    const tool = async id => { const b = page.locator(`.pde-tools > .pde-tool[data-id="${id}"]`); if (await b.count() && await b.isVisible()) await b.click(); else { await page.click('[data-act="pde-more"]'); if (await page.locator(`.pde-menu .pde-mi[data-id="${id}"]`).count()) await page.click(`.pde-menu .pde-mi[data-id="${id}"]`); else { await page.click('.pde-menu [data-act="pde-ptools"]'); await page.click(`.pde-ptl[data-id="${id}"]`); } } await page.waitForTimeout(300); };
    const shot = async name => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await page.screenshot({path: path.join(SHOTS, `${name}-${w}.png`)}); } };
    const edits = f => page.evaluate(f => state.files[f].pe || [], f), close = () => page.click('.pde-ph [data-act="pde-panel-close"]');
    const dl = async go => { const [d] = await Promise.all([page.waitForEvent("download", {timeout: 30000}), go()]), p = await d.path(); return {name: d.suggestedFilename(), bytes: fs.readFileSync(p)}; };
    const box = sel => page.locator(sel).first().boundingBox();
    const ck = (c, m) => ok(c, tag + m);

    const press = async (x, y) => phone ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
    const at = word => page.evaluate(word => { const s = [...document.querySelectorAll(".pdr-page .textLayer span")].find(s => s.textContent.includes(word)); if (!s) return null; s.scrollIntoView({block: "center"}); const r = document.createRange(), i = s.firstChild.textContent.indexOf(word); r.setStart(s.firstChild, i); r.setEnd(s.firstChild, i + word.length); const b = r.getBoundingClientRect(); return {x: b.left + b.width / 2, y: b.top + b.height / 2}; }, word);
    const textOf = bytes => page.evaluate(async b => { const d = await window.pdfjsLib.getDocument({data: new Uint8Array(b), isEvalSupported: false}).promise, fonts = []; let t = ""; for (let p = 1; p <= d.numPages; p++) { const pg = await d.getPage(p); t += (await pg.getTextContent()).items.map(i => i.str).join("") + "\n"; }
      return {t, form: Object.fromEntries((await (await d.getPage(1)).getAnnotations()).filter(a => a.fieldName).map(a => [a.fieldName, a.fieldValue])), fonts}; }, [...bytes]);
    const shutPanel = () => page.evaluate(() => { window.SBPDE.closePanel(); window.__sbProStudy.dlg().close(); });

    /* Letters a built-in font doesn't have, typed into a line of the PDF */
    await page.evaluate(() => localStorage.setItem("studyboard:tv", "page")); await open("f1"); if (await page.locator('.pdr-tvbox').count()) await act("pdr-tv"); await page.waitForTimeout(300);
    const q = await at("narrator"); await press(q.x, q.y); await page.waitForSelector(".pde-e.editing .pde-t"); await page.keyboard.press("Control+A"); await page.keyboard.type(NAME); await page.waitForTimeout(500);
    const warn = await page.evaluate(() => ({bad: !!document.querySelector(".pde-e.editing .bad,.pde-t.bad"), msg: (document.querySelector(".pde-note") || {}).textContent || ""})); await shot("letters-typing");
    // what shows of the old lines on screen, around the covers of the lines that aren't under the box being typed in
    const pic = (await page.screenshot()).toString("base64"), tips = await page.evaluate(async b64 => { const im = new Image(); im.src = "data:image/png;base64," + b64; await im.decode(); const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const cx = c.getContext("2d"); cx.drawImage(im, 0, 0);
      const k = im.width / innerWidth, ed = document.querySelector(".pde-e.editing"), t = ed.querySelector(".pde-t").getBoundingClientRect(); let n = 0, lines = 0;
      ed.querySelectorAll(".pde-cover").forEach(x => { const b = x.getBoundingClientRect(); if (b.top - 3 < t.bottom + 6 && b.bottom + 3 > t.top - 6) return; lines++; const d = cx.getImageData(Math.round(b.left * k), Math.round((b.top - 3) * k), Math.round(b.width * k), Math.round((b.height + 6) * k)).data; for (let i = 0; i < d.length; i += 4) if (d[i] < 235) n++; }); return {n, lines}; }, pic);
    ck(tips.n === 0 && tips.lines > 1, "none of the old letters' tips show around the covers while it's edited: " + JSON.stringify(tips));
    ck(!warn.bad && !/aren't in|isn't in/.test(warn.msg), "typing \u0141, \u1EC5, \u0394, \u2264 and \u2713 isn't refused"); await page.keyboard.press("Escape"); await page.waitForTimeout(300);
    ck((await edits("f1")).some(e => e.t === NAME), "and it's kept as typed: " + JSON.stringify((await edits("f1")).map(e => e.t)));
    const d1 = await dl(async () => { await act("pde-dl"); await page.waitForSelector('[data-act="pde-dl-go"]'); await page.click('[data-act="pde-dl-go"]'); }), t1 = await textOf(d1.bytes);
    ck(t1.t.replace(/ /g, "").includes(NAME.replace(/ /g, "")), "the downloaded PDF has every one of them");

    /* Ask: the ways an AI writes its answers */
    await act("pde-ask"); await page.waitForSelector("#pdeAskQ"); await page.fill("#pdeAskQ", "What's the main idea?"); await page.keyboard.press("Enter"); await page.waitForSelector(".pde-a b"); await shot("ask");
    const a = await page.evaluate(() => { const e = document.querySelector(".pde-a"); return {text: e.innerText, to: [...e.querySelectorAll(".pde-cite")].map(b => b.dataset.id + ":" + b.textContent), bold: [...e.querySelectorAll("b")].map(b => b.textContent), wide: e.scrollWidth <= e.clientWidth + 1}; });
    ck(!/\*\*|##/.test(a.text) && a.bold.join() === "Main idea,river is never empty" && /\u2022 It's full/.test(a.text) && /\u2022 Light/.test(a.text), "an answer's headings, bold and lists are shown, not their marks: " + JSON.stringify(a.text));
    ck(a.to.join("|") === "1:p. 1|2:p. 2|1:p. 1-2|2:p. 2|1:p. 1|2:p. 2|1:Page 1" && /\[p\. 99\]/.test(a.text) && a.wide, "every page it names is a button, one that isn't there stays words: " + a.to.join("|"));

    /* Teacher Feedback: a quote split by a line's hyphen is found, and lists sent as text are lists */
    await act("pde-pf"); await page.waitForSelector('[data-act="pde-pf-go"]'); await page.click('[data-act="pde-pf-go"]'); await page.waitForSelector(".pde-pf-note"); await page.waitForTimeout(500); await shot("feedback");
    const fb = await page.evaluate(() => ({q: [...document.querySelectorAll(".pde-pf-list q")].map(x => x.textContent), li: [...document.querySelectorAll(".pde-pf-note li")].map(x => x.textContent), hl: (state.files.f1.hl || []).map(h => [h.m || "", h.r.length]), loose: /in the margin/.test(document.querySelector("#pdePfOut").textContent)}));
    ck(fb.li.join("|") === "Strong opening|Good detail|Check the ending" && !fb.loose && fb.hl.length === 2 && fb.hl.some(x => x[1] === 2) && fb.q.includes("fills it with small details"), "its comments land on the words, also across \u201Cphoto-synthesis\u201D: " + JSON.stringify(fb));

    /* An outline: points sent as one text, and a page past the end */
    await act("pde-st"); await page.waitForSelector('input[name="pdeStMake"][value="outline"]'); await page.check('input[name="pdeStMake"][value="outline"]'); await page.click('[data-act="pde-st-go"]'); await page.waitForFunction(() => (Array.isArray(state.notes) ? state.notes : Object.values(state.notes || {})).length > 0);
    const nt = await page.evaluate(() => (Array.isArray(state.notes) ? state.notes : Object.values(state.notes))[0].text); ck(/\u2022 The river is full\n\u2022 Light matters/.test(nt) && /#p2\]\]/.test(nt) && !/#p40/.test(nt), "an outline keeps its points apart and links to pages that are there: " + JSON.stringify(nt));
    await shutPanel(); await page.waitForTimeout(300);

    /* A form: a list with several choices, and an answer with signs in it */
    await open("f2"); await page.waitForSelector('.pde-form select[multiple]'); const sel = '.pde-form select[data-f="Days"]', picked = () => page.$eval(sel, s => [...s.selectedOptions].map(o => o.textContent).join());
    ck(await picked() === "Friday", "a list that allows several choices shows what's picked in the file");
    if (phone) await page.selectOption(sel, ["mo", "we", "fr"]); else for (const v of ["mo", "we"]) { const b = await page.locator(`${sel} option[value="${v}"]`).boundingBox(); await page.mouse.click(b.x + 20, b.y + b.height / 2); await page.waitForTimeout(150); }
    await page.waitForTimeout(500); ck(await picked() === "Monday,Wednesday,Friday", (phone ? "picking more keeps them all: " : "a plain click adds a choice, without holding Ctrl: ") + await picked());
    await page.fill('.pde-form input[data-f="Name"]', RU + " \u2248 \u0141"); await page.keyboard.press("Tab"); await page.waitForTimeout(600); await shot("list");
    const fe = (await edits("f2")).find(e => e.name === "Days"); ck(fe && fe.vs.join() === "mo,we,fr", "they're kept with the file: " + JSON.stringify(fe && fe.vs));
    const d2 = await dl(async () => { await act("pde-dl"); await page.waitForSelector('[data-act="pde-dl-go"]'); await page.click('[data-act="pde-dl-go"]'); }), t2 = await textOf(d2.bytes);
    ck([].concat(t2.form.Days).join() === "mo,we,fr" && t2.form.Name === RU + " \u2248 \u0141", "and in the PDF: " + JSON.stringify(t2.form));
    await shutPanel(); await page.waitForTimeout(300);

    /* A file saved before edits were marked */
    await open("f3", true); await act("pde-ask"); await page.waitForSelector("#pdeAskQ"); await page.fill("#pdeAskQ", "Which sentence was edited?"); const before = asked.length; await page.keyboard.press("Enter"); await page.waitForFunction(() => document.querySelector(".pde-a b"));
    const sent = asked.slice(before).join(""); ck(/number 1 stands here\.\s*Sentence number two was edited\.\s*Sentence number 3/.test(sent), "an edited line in an older saved file is read where it is"); await shutPanel(); await page.waitForTimeout(300);

    /* Word to PDF */
    await act("pdt-convert"); await page.waitForSelector("#pdtConv [data-pdt-in]", {state: "attached"}); await page.setInputFiles("#pdtConv [data-pdt-in]", {name: "Notes.docx", mimeType: "application/octet-stream", buffer: wordFile}); await page.waitForSelector('#pdtConv [data-pdt="go"]');
    const d3 = await dl(() => page.click('#pdtConv [data-pdt="go"]')), t3 = await textOf(d3.bytes), raw = await L.PDFDocument.load(d3.bytes), fonts = raw.context.enumerateIndirectObjects().map(([, o]) => o instanceof L.PDFDict && o.lookup(L.PDFName.of("BaseFont"))).filter(Boolean).map(x => x.decodeText());
    ck(t3.t.replace(/ /g, "").includes(NAME.replace(/ /g, "")) && t3.t.includes(RU) && fonts.some(f => /StudyboardPDF/.test(f)) && !fonts.some(f => /^(Symbol|ZapfDingbats)$/.test(f)), "Word to PDF puts these letters' font in the file, so any PDF app shows them: " + [...new Set(fonts)].join(", "));
    // the fonts can't be loaded: Word to PDF draws those words as a picture, and saving an edit says so and keeps the edit
    await ctx.route(/vendor\/pdffonts/, r => r.abort()); await page.reload(); await page.waitForFunction(() => window.__sbProStudy);
    await page.evaluate(() => { const T = window.__sbProStudy; Object.defineProperty(window, "state", {get: () => T.state(), configurable: true}); }); await page.waitForTimeout(400);
    await open("f1", true); await shutPanel(); await page.waitForTimeout(300);   // (the page's own PDF reader, to check with)
    await act("pdt-convert"); await page.waitForSelector("#pdtConv [data-pdt-in]", {state: "attached"}); await page.setInputFiles("#pdtConv [data-pdt-in]", {name: "Notes.docx", mimeType: "application/octet-stream", buffer: wordFile}); await page.waitForSelector('#pdtConv [data-pdt="go"]');
    const d4 = await dl(() => page.click('#pdtConv [data-pdt="go"]')), off = await L.PDFDocument.load(d4.bytes), pics = off.context.enumerateIndirectObjects().filter(([, o]) => o instanceof L.PDFRawStream && o.dict.get(L.PDFName.of("Subtype")) === L.PDFName.of("Image")).length, t4 = await textOf(d4.bytes);
    ck(pics > 2 && /ukasz/.test(t4.t) && !/\?/.test(t4.t), "offline without those fonts, Word to PDF draws those words as pictures: " + pics); await shutPanel(); await page.waitForTimeout(300);
    await open("f1"); await act("pde-dl"); await page.waitForSelector('[data-act="pde-dl-go"]'); await page.click('[data-act="pde-dl-go"]'); await page.waitForFunction(() => /Check your connection/.test(document.body.innerText), null, {timeout: 8000});
    ck((await edits("f1")).some(e => e.t === NAME), "and a download says what's wrong instead of writing question marks, with the edit kept");
    if (SHOTS) fs.writeFileSync(path.join(SHOTS, `conv-${w}.pdf`), d3.bytes), fs.writeFileSync(path.join(SHOTS, `line-${w}.pdf`), d1.bytes), fs.writeFileSync(path.join(SHOTS, `form-${w}.pdf`), d2.bytes);
    await ctx.close();
  }
  try {
    await Promise.all([walk(1280, 860), walk(390, 844)]);
    ok(errs.length === 0, "no page errors: " + errs.join(" | "));
    console.log(`\n${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error("FAIL:", e && e.stack || e); server.close(); process.exit(1); });
