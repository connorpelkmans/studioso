// node tests/pdf-review-fixes.e2e.js   (PDE_SHOTS=<folder> also saves screenshots)
// Fixes from the full review of the PDF editor and PDF Tools, on a desktop and a phone: the header is made beside the page and stays
// on it, details go back to where they were asked for, History says what changed, Find matches curly quotes and replaces one at a time,
// links can be changed, pages can be dragged, signatures keep what was typed, Turn In doesn't print a second header, files keep the
// name shown in Studyboard, a scan's name survives the next photo, and Word files keep shading, page numbers and columns' order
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

// an essay the way Word makes one: a header with the name and page number, straight and curly quotes, wide margins
async function essay(){
  const d = await L.PDFDocument.create(), f = await d.embedFont(L.StandardFonts.TimesRoman);
  for (let i = 1; i <= 3; i++) { const pg = d.addPage([612, 792]);
    pg.drawText(`Garcia ${i}`, {x: 500, y: 750, size: 12, font: f});
    for (let k = 0; k < 20; k++) pg.drawText(k % 5 === 0 ? `The \u201Cbig river\u201D isn\u2019t empty on line ${k + 1} of page ${i}.` : `Line ${k + 1} of page ${i}: the narrator fills it with small details about light.`, {x: 72, y: 690 - k * 28, size: 12, font: f});
  }
  return Buffer.from(await d.save());
}
async function form(){
  const d = await L.PDFDocument.create(), f = await d.embedFont(L.StandardFonts.Helvetica), fm = d.getForm(); for (let i = 0; i < 6; i++) d.addPage([612, 792]).drawText(`Sheet ${i + 1}`, {x: 72, y: 740, size: 16, font: f});
  [["First Name", 0, 640], ["Last Name", 0, 600], ["Student Name", 5, 640]].forEach(([nm, pg, y]) => { d.getPage(pg).drawText(nm, {x: 72, y: y + 4, size: 11, font: f}); fm.createTextField(nm).addToPage(d.getPage(pg), {x: 180, y, width: 240, height: 18}); });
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
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"', p = t => `<w:p><w:r><w:t xml:space="preserve">${t}</w:t></w:r></w:p>`;
  const cell = (t, fill) => `<w:tc><w:tcPr><w:tcW w:w="4000" w:type="dxa"/>${fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : ""}</w:tcPr>${p(t)}</w:tc>`;
  return zipStore([{name: "[Content_Types].xml", data: "<Types/>"},
    {name: "word/document.xml", data: `<?xml version="1.0"?><w:document ${W}><w:body>${p("Results so far")}<w:tbl><w:tblGrid><w:gridCol w:w="4000"/><w:gridCol w:w="4000"/></w:tblGrid><w:tr>${cell("Sample", "FFF2CC")}${cell("Growth", "FFF2CC")}</w:tr><w:tr>${cell("A")}${cell("12 mm")}</w:tr></w:tbl>${p("After the table")}<w:sectPr><w:headerReference w:type="default" r:id="rId1"/><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720"/></w:sectPr></w:body></w:document>`},
    // the page number the way some programs write it: no "separate" part, so no stored number
    {name: "word/header1.xml", data: `<w:hdr ${W}><w:p><w:pPr><w:jc w:val="right"/></w:pPr><w:r><w:t xml:space="preserve">Garcia </w:t></w:r><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText>PAGE</w:instrText></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:hdr>`},
    {name: "word/_rels/document.xml.rels", data: '<Relationships><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/></Relationships>'}]);
}

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const docs = [["a1", await essay()], ["a2", await form()]], wordFile = word(), errs = [];
  const file = (id, name, a, up, size, extra) => Object.assign({id, name, courseId: "c1", folderId: "other", kind: "file", taskIds: [], desc: "", url: "", revs: [{assetId: a, name: up, size, type: "application/pdf", at: 1}]}, extra);
  const seed = {v: 2, updated: 1, decks: [], notes: [], settings: {}, courses: [{id: "c1", name: "English", code: "ENG102", color: "#3B6FE0"}], tasks: [{id: "t1", title: "Essay 2", courseId: "c1", due: "2026-11-09", status: "todo"}],
    files: [file("f1", "Silence on the River.pdf", "a1", "upload-7731.pdf", docs[0][1].length, {taskIds: ["t1"]}), file("f2", "Club Form.pdf", "a2", "Club Form.pdf", docs[1][1].length)]};
  // the whole walk on one screen size (both sizes run side by side)
  async function walk(w, h){
    const phone = w < 600, tag = phone ? "phone: " : "desktop: ";
    const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: phone, isMobile: phone, deviceScaleFactor: 1, serviceWorkers: "block", acceptDownloads: true});
    await ctx.addInitScript(seed => { try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "1"); localStorage.setItem("studyboard:pdrView", "page"); } } catch (e) {} }, seed);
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

    /* The header: beside the page, on the page, and Your Details comes back to it */
    await open("f1"); const y0 = (await box(".pdr-page")).y; await tool("header");
    const pg = Object.assign(await box(".pdr-page"), {y0}), pn = await box(".pde-panel");
    ck(phone ? pn.y > 200 && pg.x >= 0 && pg.x + pg.width <= w : pn.x >= pg.x + pg.width - 2, phone ? "the header is a sheet under the page, with the page's whole width showing" : "the header's settings sit beside the page, not over it");
    await page.click('.pde-chips [data-act="pde-me"] >> nth=0'); await page.fill("#pdeMeName", "Maria Elena Garcia"); await page.click('[data-act="pde-me-save"]'); await page.waitForSelector("#pdeHdText");
    ck(true, "Your Details, opened from the header, goes back to the header");
    await page.fill("#pdeHdText", "Maria Elena Garcia, English Composition and Literature, Section 14, Professor Lee, Fall Semester 2026, Draft Two of the Second Essay"); await page.waitForTimeout(500); await shot("header");
    const hd = await box(".pde-hd"), pg1 = await box(".pdr-page");
    ck(hd.x >= pg1.x && hd.x + hd.width <= pg1.x + pg1.width + 1, "a long header is made to fit the page");
    await page.click(".pde-pf .btn.primary"); await page.waitForTimeout(500); const pg2 = await box(".pdr-page");
    ck(!(await page.locator(".pde-panel").count()) && Math.abs(pg2.y - pg.y0) < 2, "Done closes it, and the page is where it was: " + [pg.y0, pg2.y]);

    /* History names the change and goes back to the start */
    await tool("history"); const hist = await page.locator(".pde-panel").innerText();
    ck(/Header added/.test(hist) && /As you opened it/.test(hist), "History says what changed, down to how it was opened");
    await page.click('.pde-panel [data-act="pde-hist-go"][data-id="-1"]').catch(() => page.click('.pde-panel [data-act="pde-hist-go"] >> nth=-1')); await page.waitForTimeout(300);
    ck(!(await edits("f1")).length, "and goes back to it"); await page.evaluate(() => window.SBPDE.closePanel());

    /* Find: straight quotes find curly ones, one at a time, and $ is only a $ */
    await tool("find"); await page.fill("#pdeFindQ", '"big river" isn\'t'); await page.waitForFunction(() => /of 12|12 /.test((document.getElementById("pdeFindN") || {}).textContent || ""));
    await page.fill("#pdeFindR", "$& costs $5"); await page.click('[data-act="pde-find-one"]'); await page.waitForFunction(() => /^1 of 12/.test(document.getElementById("pdeFindN").textContent)); const none = (await edits("f1")).length;
    await page.click('[data-act="pde-find-one"]'); await page.waitForFunction(() => (state.files.f1.pe || []).length === 1);
    const rep = await edits("f1"); ck(!none && rep.length === 1 && rep[0].t.includes("$& costs $5"), "Find matches curly quotes from straight ones, and Replace shows the first match, then changes only that one, typed as it is: " + JSON.stringify(rep.map(e => e.t)));

    /* Links: Enter adds, typing a page picks it, and one can be changed */
    await tool("link"); { const b = await box(".pdr-page"), x = Math.max(b.x, 0) + 60, y = b.y + 230; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 60, y + 15, {steps: 3}); await page.mouse.move(x + 120, y + 30, {steps: 3}); await page.mouse.up(); }
    await page.waitForSelector("#pdeLkUrl"); await page.fill("#pdeLkPage", "2"); await page.press("#pdeLkPage", "Enter"); await page.waitForTimeout(300);
    const link = async () => (await edits("f1")).filter(e => e.k === "l").map(e => [e.page || 0, e.url || ""]); const l1 = await link();
    await page.click('[data-act="pde-link-edit"]'); await page.fill("#pdeLkUrl", "example.edu/reading"); await page.press("#pdeLkUrl", "Enter"); await page.waitForTimeout(300);
    ck(JSON.stringify([l1, await link()]) === '[[[2,""]],[[0,"https://example.edu/reading"]]]', "a link to a page, added with Enter, is changed to a web address (still one link)");

    /* Signature: the name is there already, in each style, and stays when you look at Photo */
    await tool("sign"); await page.click('.pde-tab[data-id="Type"]'); const styles = await page.locator(".pde-sigstyle").allInnerTexts();
    await page.fill("#pdeSigName", "M. Garcia"); await page.click(".pde-sigstyle >> nth=2"); await page.click('.pde-tab[data-id="Photo"]'); await page.click('.pde-tab[data-id="Type"]');
    ck(styles.every(t => t === "Maria Elena Garcia") && await page.inputValue("#pdeSigName") === "M. Garcia" && await page.locator(".pde-sigstyle >> nth=2").getAttribute("aria-pressed") === "true", "a typed signature starts with your name in each style, and keeps the name and style across tabs");
    // a photo of ink on gray paper in poor light: only the ink stays
    await page.click('.pde-tab[data-id="Photo"]');
    const photo = await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 900; c.height = 400; const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 900, 0); g.addColorStop(0, "#77736c"); g.addColorStop(1, "#b3afa6"); x.fillStyle = g; x.fillRect(0, 0, 900, 400); x.font = "italic 110px serif"; x.fillStyle = "#1a1a30"; x.fillText("M. Garcia", 200, 230); return c.toDataURL("image/jpeg", 0.9).split(",")[1]; });
    await page.setInputFiles("#pdeSigFile", {name: "sig.jpg", mimeType: "image/jpeg", buffer: Buffer.from(photo, "base64")}); await page.waitForSelector("#pdeSigPrev canvas"); await shot("signature");
    const ink = await page.evaluate(() => { const c = document.querySelector("#pdeSigPrev canvas"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let on = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 60) on++; return [on / (d.length / 4), c.width]; });
    ck(ink[0] > 0.03 && ink[0] < 0.5 && ink[1] < 760, "a photo taken in poor light shows only the ink, before it's placed: " + ink.map(v => v.toFixed(2))); await close();

    /* Pages: dragged into place (desktop), and Escape at the question does nothing */
    await tool("pages"); await page.waitForSelector("#pdeGrid img[src]"); await shot("pages");
    if (!phone) { await page.dragAndDrop('.pde-card[data-i="0"] .pde-thumb', '.pde-card[data-i="2"]', {targetPosition: {x: 100, y: 60}}); await page.waitForTimeout(200); ck((await page.locator(".pde-card > .mini").allInnerTexts()).join("|").replace(/[^\d|]+/g, " ").trim() === "1 2|2 3|3 1", "a page is dragged to the end"); }
    await page.click('.pde-card[data-i="0"] .pde-thumb'); await page.click('.pde-card[data-i="1"] .pde-thumb');
    await page.evaluate(() => { window.__sbProStudy.caps.assets = {upload: async () => ({id: "up-1", sizeBytes: 9, contentType: "application/pdf"})}; }); let got = 0; const seen = () => got++; page.on("download", seen);
    await page.click('[data-act="pde-pages-extract"]'); await page.waitForSelector("#askDlg[open]"); const ask = await page.locator("#askDlg p").innerText(); await page.keyboard.press("Escape"); await page.waitForTimeout(500);
    ck(!got && await page.evaluate(() => Object.keys(state.files).length) === 2 && ask.includes(phone ? "Silence on the River (pages 1-2).pdf" : "Silence on the River (pages 2-3).pdf"), "Escape neither saves nor downloads, and the copy has the file's name and page range: " + ask);
    page.off("download", seen); await page.evaluate(() => { delete window.__sbProStudy.caps.assets; }); await close(); if (await page.locator("#askDlg[open]").count()) await page.click("#askYes"); await page.waitForTimeout(200);

    /* Turn In sees the essay's own header; downloads have the name shown in Studyboard */
    await act("pde-ti"); await page.waitForFunction(() => /already has/.test((document.getElementById("pdeTiHeadSay") || {}).textContent || "")); await shot("turnin");
    ck(!(await page.isChecked("#pdeTiHead")) && !(await page.isChecked("#pdeTiNum")), "Turn In doesn't put a second header or page number on an essay that has them"); await close();
    await act("pde-dl"); await page.waitForSelector('[data-act="pde-dl-go"]'); const d1 = await dl(() => page.click('[data-act="pde-dl-go"]'));
    ck(d1.name === "Silence on the River (edited).pdf", "a download has the name shown in Studyboard, not the upload's: " + d1.name); await page.waitForTimeout(300);

    /* Read Aloud: the changed words, not the header on every page, and its bar above a phone's tools */
    await page.evaluate(() => { window.__said = []; window.speechSynthesis.speak = u => { window.__said.push(u.text); }; window.speechSynthesis.cancel = () => {}; });
    await act("pde-say"); await page.click('.pde-ptl[data-act="pde-say-go"][data-id="page"]'); await page.waitForFunction(() => window.__said.length > 0);
    const said = await page.evaluate(() => window.__said[0]), bar = await box(".pde-saybar"), tools = await box(".pde-tools"); await shot("say");
    ck(said === "The $& costs $5 empty on line 1 of page 1." && (phone ? bar.y + bar.height <= tools.y : bar.y > tools.y) && bar.x >= 0 && bar.x + bar.width <= w && bar.height < 70, "Read Aloud reads what the line says now, skips the running header, and its bar covers no tools: " + said);
    await page.click('[data-act="pde-say-stop"]');

    /* A password typed two ways says so where it can be seen */
    await act("pde-ptools"); await page.click('.pde-ptl[data-id="pw"]'); await page.fill("#pdeDlPw1", "secret9"); await page.fill("#pdeDlPw2", "secretX"); await page.click('[data-act="pde-dl-go"]'); await page.waitForTimeout(300); await shot("password");
    ck(await page.evaluate(() => { const m = document.getElementById("pdeDlMsg"), r = m.getBoundingClientRect(), b = m.closest(".pde-pb").getBoundingClientRect(); return /don't match/.test(m.textContent) && r.bottom <= b.bottom + 1 && r.top >= b.top && document.activeElement.id === "pdeDlPw2"; }), "passwords that don't match say so in view, with the second one ready to retype"); await close(); await page.waitForTimeout(200);

    /* Saved as a new version, Compare shows one word changed where it is, not a line gone and another at the end */
    await page.evaluate(() => { window.__sbProStudy.caps.assets = {upload: async (file, o) => { const b = new Uint8Array(await file.arrayBuffer()); await window.__sbProStudy.idbSet("pdf:up-v2", new Blob([b])); return {id: "up-v2", sizeBytes: b.length, contentType: o.type}; }}; });
    await page.click('[data-act="pde-save"]'); await page.click('#askDlg >> text="Save as New Version"').catch(() => page.click('text="Save as New Version"')); await page.waitForFunction(() => state.files.f1.revs.length === 2); await page.waitForTimeout(900);
    await act("pde-ptools"); await page.click('.pde-ptl[data-id="cmp"]'); await page.click('[data-act="pde-cmp-go"]'); await page.waitForSelector(".pde-diff li"); const diff = await page.locator(".pde-diff li").allInnerTexts(); await shot("compare");
    ck(diff.length === 1 && /The .*big river.*costs \$5 empty on line 1/s.test(diff[0]), "Compare shows an edited line as one change, in its place: " + JSON.stringify(diff));
    await close(); await page.evaluate(() => { delete window.__sbProStudy.caps.assets; }); await page.waitForTimeout(200);

    /* Fill Matching Fields does every page, and first and last names */
    await page.evaluate(() => window.__sbProStudy.dlg().close()); await page.waitForTimeout(300); await open("f2"); await tool("fill"); await page.click('[data-act="pde-fill-fields"]');
    await page.waitForFunction(() => (state.files.f2.pe || []).length === 3); const fills = (await edits("f2")).map(e => [e.p, e.v]).sort();
    ck(JSON.stringify(fills) === '[[1,"Garcia"],[1,"Maria"],[6,"Maria Elena Garcia"]]', "Fill Matching Fields fills the name in parts, and the field on page 6 not scrolled to yet: " + JSON.stringify(fills));

    /* Nothing hangs over the edge: the More menus on both rows */
    for (const b of ['[data-act="pde-more"]', '.pdr-split [data-act="pde-dlmenu"]']) { await page.click(b); await page.waitForTimeout(150); const m = await page.evaluate(() => { const m = document.querySelector(".pde-menu,.pdr-dlmenu"), r = m.getBoundingClientRect(), d = m.closest("dialog").getBoundingClientRect(); return r.left >= d.left && r.right <= d.right; }); ck(m, "the menu under " + b + " stays inside the reader"); await page.keyboard.press("Escape"); await page.mouse.click(w / 2, h / 2); await page.waitForTimeout(150); }

    /* Scan: the name typed stays when another photo lands, and the page buttons stay in their cards */
    await page.evaluate(() => { window.SBPDE.closePanel(); window.__sbProStudy.dlg().close(); }); await page.waitForTimeout(300); await act("pde-scan"); await page.waitForSelector("#pdeScanDlg[open]");
    const snap = {name: "p.jpg", mimeType: "image/jpeg", buffer: Buffer.from(photo, "base64")}, inp = '#pdeScanDlg input[type="file"] >> nth=-1';
    await page.setInputFiles(inp, [snap]); await page.waitForSelector(".pde-scanlist li"); await page.fill('#pdeScanDlg [data-scan="name"]', "Lab Homework"); await page.setInputFiles(inp, [snap]); await page.waitForFunction(() => document.querySelectorAll(".pde-scanlist li").length === 2); await shot("scan");
    const inCard = await page.evaluate(() => [...document.querySelectorAll(".pde-scanlist li")].every(l => { const r = l.getBoundingClientRect(); return [...l.querySelectorAll("button")].every(b => { const q = b.getBoundingClientRect(); return q.left >= r.left && q.right <= r.right; }); }));
    const sc = await dl(() => page.click('#pdeScanDlg [data-scan="make"]')); ck(inCard && sc.name === "Lab Homework.pdf", "a scan keeps the name you typed as pages are added, with its buttons inside the cards: " + sc.name);
    await page.evaluate(() => { const d = document.getElementById("pdeScanDlg"); if (d && d.open) d.close(); });

    /* Convert: a Word file's shaded cells stay light, and a page number with no stored value shows */
    await act("pdt-convert"); await page.waitForSelector("#pdtConv [data-pdt-in]", {state: "attached"}); await page.setInputFiles("#pdtConv [data-pdt-in]", {name: "Results.docx", mimeType: "application/octet-stream", buffer: wordFile});
    await page.waitForSelector('#pdtConv [data-pdt="go"]'); await shot("convert"); const small = await box("#pdtDrop"); const cv = await dl(() => page.click('#pdtConv [data-pdt="go"]'));
    const looks = await page.evaluate(async b => { const d = await window.pdfjsLib.getDocument({data: new Uint8Array(b)}).promise, pg = await d.getPage(1), v = pg.getViewport({scale: 1}), c = document.createElement("canvas"); c.width = v.width; c.height = v.height; const x = c.getContext("2d", {willReadFrequently: true}); await pg.render({canvasContext: x, viewport: v}).promise;
      const its = (await pg.getTextContent()).items.filter(i => i.str.trim()), t = its.find(i => /Sample/.test(i.str)), px = [...x.getImageData(Math.round(t.transform[4] + t.width + 12), Math.round(v.height - t.transform[5] - 3), 1, 1).data]; return {text: its.map(i => i.str).join(" ").replace(/\s+/g, " "), px}; }, [...cv.bytes]);
    ck(looks.px[0] > 240 && looks.px[1] > 225 && looks.px[2] > 180 && looks.px[2] < 225 && /Garcia 1/.test(looks.text) && /After the table/.test(looks.text), "Word to PDF keeps a cell's pale shading and the header's page number: " + JSON.stringify(looks));
    ck(small.height < (phone ? 150 : 80), "once a file is chosen, the drop area shrinks out of the way: " + Math.round(small.height));
    await ctx.close();
  }
  try {
    await Promise.all([walk(1280, 860), walk(390, 844)]);
    ok(errs.length === 0, "no page errors: " + errs.join(" | "));
    console.log(`\n${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error("FAIL:", e && e.stack || e); server.close(); process.exit(1); });
