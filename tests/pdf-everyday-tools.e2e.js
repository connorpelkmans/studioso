// node tests/pdf-everyday-tools.e2e.js
// Everyday use of the PDF tools, on a computer and a phone: picking pages, numbering them, contents, comparing versions, making a worksheet fillable
const L = require("pdf-lib"), {run, read} = require("./pdf-kit");
const P1 = "It is worth noticing that nobody in the scene speaks for almost a full page. The silence isn\u2019t empty, however, because the narrator fills it with small, precise details about the light. When Marlow describes the water he is already admitting how small his own plans have become.";
const P2 = "Critics have often read this passage as simple nostalgia, but the rhythm of the sentence suggests something less comfort-able. Few of them say why, and the ones who do disagree with each other.";
async function essay(){
  const d = await L.PDFDocument.create(), f = await d.embedFont("Times-Roman"), fb = await d.embedFont("Times-Bold");
  const flow = (pg, t, y) => { let cur = "", k = 0; const put = s => { pg.drawText(s, {x: k ? 72 : 108, y: y - k * 24, size: 12, font: f}); k++; };
    for (const w of t.split(" ")) { const nx = cur ? cur + " " + w : w; if (cur && f.widthOfTextAtSize(nx, 12) > 464 - (k ? 0 : 36)) { put(cur); cur = w; } else cur = nx; } put(cur); return y - k * 24; };
  const a = d.addPage([612, 792]); a.drawText("Maria Garcia", {x: 72, y: 720, size: 12, font: f}); a.drawText("Professor Lee", {x: 72, y: 696, size: 12, font: f});
  flow(a, P2, flow(a, P1, 648));
  a.drawText("Students must wear ", {x: 72, y: 300, size: 12, font: f}); const w = f.widthOfTextAtSize("Students must wear ", 12); a.drawText("goggles", {x: 72 + w, y: 300, size: 12, font: fb}); a.drawText(" and closed shoes.", {x: 72 + w + fb.widthOfTextAtSize("goggles", 12), y: 300, size: 12, font: f});
  a.drawText("Write the measure-", {x: 72, y: 250, size: 12, font: f}); a.drawText("ment in your notebook.", {x: 72, y: 236, size: 12, font: f});
  for (let p = 2; p <= 6; p++) { const g = d.addPage([612, 792]); g.drawText(`Chapter ${p}`, {x: 72, y: 700, size: 20, font: fb}); g.drawText(`What happens on page ${p}.`, {x: 72, y: 660, size: 12, font: f}); }
  return d.save();
}
// a flat worksheet: typed blanks, lines to write on that go further right than any words
async function sheet(){
  const d = await L.PDFDocument.create(), f = await d.embedFont("Times-Roman"), p = d.addPage([612, 792]); p.drawText("Name: ______________   Date: ________", {x: 72, y: 700, size: 12, font: f});
  p.drawText("1. Where does it take place?", {x: 72, y: 650, size: 12, font: f}); p.drawText("2. What is released?", {x: 72, y: 590, size: 12, font: f});
  for (const y of [628, 610, 568, 550]) p.drawLine({start: {x: 72, y}, end: {x: 540, y}, thickness: 1}); return d.save();
}
// a scan: one picture of a page, on each of two pages
async function scanned(){
  const d = await L.PDFDocument.create(), im = await d.embedPng(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==", "base64"));
  for (let p = 0; p < 2; p++) d.addPage([612, 792]).drawImage(im, {x: 0, y: 0, width: 612, height: 792}); return d.save();
}
const gap = s => s.replace(/\s+/g, " ").trim();
(async () => {
  const es = await essay(), ws = await sheet(), sc = await scanned();
  await run([["two", "Second.pdf", es], ["ws", "Worksheet.pdf", ws], ["sc", "Scanned.pdf", sc]], async K => {
    const {page, phone, ok} = K, press = s => phone ? page.locator(s).first().tap() : page.locator(s).first().click();
    const pe = id => page.evaluate(id => state.files[id].pe || [], id);
    const edit = async id => { await K.open(id); await K.ready(); await press("#pdeBtn"); await page.waitForSelector(".pde-tools"); await page.waitForFunction(() => window.__sbProStudy.pde().on && window.PDFLib); };
    const tool = async id => { const s = `.pde-tools > .pde-tool[data-id="${id}"]`; if (await page.locator(s).count()) return press(s); await press('[data-act="pde-more"]'); await press(`.pde-menu .pde-mi[data-id="${id}"]`); };

    /* Pages: a run picked with Shift; numbers from another number; contents three levels deep, in the saved file */
    await edit("two"); await tool("pages"); await page.waitForSelector(".pde-card img[src]");
    const pgs = () => page.evaluate(() => [...document.querySelectorAll(".pde-card.picked")].map(c => Number(c.dataset.i) + 1).join());
    await press('.pde-card[data-i="1"] .pde-thumb'); ok((await pgs()) === "2" && await page.evaluate(() => document.activeElement && document.activeElement.dataset.pick != null), "a page is picked, and keeps the focus");
    await page.locator('.pde-card[data-i="4"] .pde-thumb').click({modifiers: ["Shift"]}); ok((await pgs()) === "2,3,4,5", "Shift+click picks the ones between: " + (await pgs())); const plan = () => page.evaluate(() => window.__sbProStudy.pde().pp.plan.map(x => x.p + (x.rot ? "r" + x.rot : "")).join()), pgm = id => press(`[data-act="pde-pgm"][data-id="${id}"]`);
    await pgm("r"); ok((await plan()) === "1,2r90,3r90,4r90,5r90,6", "Turn Right turns every picked page: " + (await plan())); await pgm("x"); ok((await plan()) === "1,6", "Take Out takes out every picked page"); await K.shot("pages");
    await pgm("undo"); await pgm("undo"); ok((await plan()) === "1,2,3,4,5,6" && await page.locator('[data-act="pde-pgm"][data-id="undo"]').isDisabled(), "Undo goes back through both");
    if (!phone) { await press('.pde-card[data-i="0"] .pde-thumb'); await page.keyboard.press("Delete"); ok((await plan()) === "2,3,4,5,6", "Delete takes out the picked page"); await page.keyboard.press("Control+z"); ok((await plan()) === "1,2,3,4,5,6" && (await pe("two")).length === 0, "and Ctrl+Z puts it back"); }
    await pgm("all"); ok((await pgs()) === "1,2,3,4,5,6", "Select All picks them all"); await pgm("x"); ok((await plan()) === "1,2,3,4,5,6", "the last page can't be taken out"); await pgm("all"); ok((await pgs()) === "", "and Select None lets go of them");
    await press('.pde-card[data-i="0"] .pde-thumb'); await page.setInputFiles("#pdePagesFile", {name: "Extra.pdf", mimeType: "application/pdf", buffer: Buffer.from(ws)}); await page.waitForFunction(() => window.__sbProStudy.pde().pp.plan.length === 7); ok(await page.evaluate(() => window.__sbProStudy.pde().pp.plan[1].s === 1) && (await pgs()) === "2", "another PDF's pages go in after the picked page, picked"); await press('.pde-ph [data-act="pde-panel-close"]'); await K.ask(/./); await press('#askDlg button:has-text("Discard")');
    await tool("sign"); await page.waitForSelector("#pdeSigPad"); const pad = await page.locator("#pdeSigPad").boundingBox(), line = async y => { await page.mouse.move(pad.x + 30, pad.y + y); await page.mouse.down(); await page.mouse.move(pad.x + 120, pad.y + y + 8, {steps: 4}); await page.mouse.up(); }, ink = () => page.evaluate(() => { const c = document.querySelector("#pdeSigPad"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
    await line(20); const one = await ink(); await line(50); const two = await ink(); await press('[data-act="pde-sig-undo"]'); ok(one > 0 && two > one * 1.5 && Math.abs((await ink()) - one) < 20, "Undo takes back the signature's last stroke"); await press('.pde-ph [data-act="pde-panel-close"]');
    const ptool = async id => { await press('[data-act="pde-more"]'); await press('.pde-menu [data-act="pde-ptools"]'); await page.waitForSelector(".pde-ptlist"); await press(`.pde-ptl[data-id="${id}"]`); };
    await ptool("header"); await page.waitForSelector("#pdeHdNum"); await page.selectOption("#pdeHdNum", "bc"); await page.selectOption("#pdeHdFmt", "n"); await page.check("#pdeHdSkip"); await page.fill("#pdeHdStart", "0"); await page.waitForFunction(() => (state.files.two.pe || []).some(e => e.k === "h" && e.start === 0)); await press('.pde-pf .primary');
    await ptool("toc"); await page.waitForSelector('[data-act="pde-toc-add"]');
    const rows = [["Part One", 1], ["Chapter 2", 2], ["Aims", 3]]; for (let i = 0; i < 3; i++) { await press('[data-act="pde-toc-add"]'); const at = await page.evaluate(() => Number(document.activeElement.dataset.toct)); await page.fill(`[data-toct="${at}"]`, rows[i][0]); await page.fill(`[data-tocp="${at}"]`, String(rows[i][1])); if (i < 2) { await press('[data-act="pdr-go"][data-id="1"]'); await page.waitForFunction(n => window.SBPRO.reader().cur === n, rows[i + 1][1]); } }
    await press('[data-id="in:1"]'); await press('[data-id="in:2"]'); await press('[data-id="in:2"]'); await K.shot("contents"); await press('[data-act="pde-toc-save"]');
    await press('[data-act="pde-save"]'); await K.ask(/Save Your Edits/); await press("#askDlg .primary"); await K.waitRev("two", 2); await page.waitForTimeout(300);
    const s3 = await read(await K.bytes("two")), nums = s3.pages.map(p => p.items.filter(i => /^\d+$/.test(i.s.trim())).map(i => i.s.trim()).join()); ok(nums.join("|") === "|1|2|3|4|5", "the title page has no number, and the next is 1: " + nums.join("|"));
    const ol = await page.evaluate(async b => { const d = await window.pdfjsLib.getDocument({data: new Uint8Array(b)}).promise, o = await d.getOutline(), f = l => l.map(x => x.title + (x.items.length ? `(${f(x.items)})` : "")).join(); const r = f(o); d.destroy(); return r; }, [...await K.bytes("two")]); ok(ol === "Part One(Chapter 2(Aims))", "contents three levels deep are in the saved file: " + ol);

    /* Compare */
    await ptool("cmp"); await page.waitForSelector('[data-act="pde-cmp-go"]'); await page.selectOption("#pdeCmpA", "0"); await page.selectOption("#pdeCmpB", "1"); await press('[data-act="pde-cmp-go"]'); await page.waitForSelector(".pde-diff li"); ok((await page.locator(".pde-diff li").count()) === 1 && /On every page.*1/.test(gap(await page.textContent(".pde-diff"))), "Compare says the page numbers once, not page by page: " + gap(await page.textContent(".pde-diff"))); await K.shot("compare");

    /* Redact: Ctrl+Z takes back the last thing marked */
    await press('.pde-ph [data-act="pde-panel-close"]'); await ptool("redact"); await page.waitForSelector("#pdeRdQ"); const marked = () => page.evaluate(() => document.querySelectorAll("#pdeRdList li").length), look = async q => { await page.fill("#pdeRdQ", q); await press('[data-act="pde-rd-find"]'); await page.waitForFunction(() => /found/.test((document.querySelector("#pdeRdSay") || {}).textContent || "")); return marked(); };
    const m1 = await look("What happens on page 2"), m2 = await look("Chapter"); await page.evaluate(() => document.activeElement.blur()); await page.keyboard.press("Control+z"); const m3 = await marked(); await page.keyboard.press("Control+z"); ok(m1 > 0 && m2 > m1 && m3 === m1 && (await marked()) === 0, `Ctrl+Z takes back what was just marked, then what was before it: ${[m1, m2, m3]}`);

    // one that's found on a far page: picking it in the list brings it on screen
    await look("Chapter 6"); await press('[data-act="pdr-go"][data-id="-1"]'); await page.evaluate(() => { document.querySelector("#pdrPages").scrollTo({top: 0, behavior: "instant"}); }); await page.waitForTimeout(400); await press('#pdeRdList [data-act="pde-rd-show"]');
    await page.waitForFunction(() => { const el = document.querySelector('.pdr-page[data-p="6"] .pde-rd'), b = document.querySelector("#pdrPages").getBoundingClientRect(); if (!el) return false; const r = el.getBoundingClientRect(); return r.top > b.top && r.bottom < b.bottom; }, null, {timeout: 6000}); ok(true, "picking something found on a far page brings it on screen");
    await page.evaluate(() => document.activeElement.blur()); await page.keyboard.press("Control+z");

    /* Convert, from a PDF that's open: it's that one */
    await K.open("ws"); await K.ready(); await press('[data-act="pde-dlmenu"]'); await press('.pdr-dlmenu [data-act="pde-ptools"]'); await press('.pde-ptl[data-id="convert"]'); await page.waitForSelector('#pdtConv [data-pdt="go"]'); ok(/^Worksheet\.pdf$/.test((await page.textContent("#pdtConv .pdt-file")).trim()), "Convert starts with the PDF that's open");
    await page.waitForFunction(() => { const b = document.querySelector('#pdtConv [data-pdt="go"]').getBoundingClientRect(); return b.top > 0 && b.bottom <= innerHeight; }, null, {timeout: 4000}); ok(true, "and its button is on screen (once the sheet has slid in)"); await K.shot("convert"); await press('#pdtConv [data-pdt="close"]');
    // a photo kept as a PNG: the PDF made from it isn't the size of the PNG (a drawing stays as it is)
    const pics = await page.evaluate(async () => { const mk = async noisy => { const c = document.createElement("canvas"); c.width = 1200; c.height = 900; const x = c.getContext("2d"), d = x.createImageData(1200, 900); for (let i = 0; i < d.data.length; i += 4) { const p = i / 4, v = 90 + 80 * Math.sin(p % 1200 / 90) + 40 * Math.cos(p / 1200 / 70) + (noisy ? Math.random() * 14 : 0); d.data[i] = noisy ? v : 255; d.data[i + 1] = noisy ? v * 0.8 : 255; d.data[i + 2] = noisy ? 200 - v * 0.5 : 255; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); if (!noisy) x.fillRect(100, 100, 300, 200); return [...new Uint8Array(await (await new Promise(r => c.toBlob(r, "image/png"))).arrayBuffer())]; }; return [await mk(true), await mk(false)]; });
    for (const [k, nm] of [[0, "Photo.png"], [1, "Drawing.png"]]) {
      await page.evaluate(() => window.SBPDFT.convert()); await page.setInputFiles("#pdtConv input[type=file]", {name: nm, mimeType: "image/png", buffer: Buffer.from(pics[k])}); await press('#pdtConv [data-pdt="go"]');
      const id = await page.waitForFunction(nm => (Object.values(state.files).find(f => f.name === nm.replace(".png", ".pdf")) || {}).id, nm, {timeout: 20000}).then(h => h.jsonValue()), b = Buffer.from(await K.bytes(id)), jpg = b.includes("DCTDecode");
      ok(k ? !jpg : jpg && b.length < pics[0].length * 0.5, k ? "a drawing stays sharp" : `a PDF made from a photo isn't huge: ${Math.round(pics[0].length / 1000)} KB of PNG, ${Math.round(b.length / 1000)} KB of PDF`); if (await page.locator('#pdtConv [data-pdt="close"]').count()) await press('#pdtConv [data-pdt="close"]');
    }

    /* A comment on a highlight: its marker can be seen and opens it */
    const h = {id: "cm1", a: await page.evaluate(() => window.__sbProStudy.reader().rev), p: 1, t: "Where does it take place?", c: "yellow", r: [[0.14, 0.165, 0.25, 0.02]], cm: "Ask about this", at: 1};
    await page.evaluate(h => { state.files.ws = Object.assign({}, state.files.ws, {hl: [h], updated: Date.now()}); }, h); await K.open("ws"); await K.ready(); await page.waitForSelector(".pdr-cm svg");
    ok(await page.evaluate(() => { const b = document.querySelector(".pdr-cm"), r = b.getBoundingClientRect(); return r.width >= 15 && !b.closest("i"); }), "a comment's marker is a note, not faded with its highlight"); await page.locator(".pdr-cm").scrollIntoViewIfNeeded(); await page.waitForTimeout(500); await press(".pdr-cm"); await page.waitForSelector(".pdr-pop textarea, .pdr-pop [contenteditable]"); ok(/Ask about this/.test(await page.evaluate(() => { const x = document.querySelector(".pdr-pop textarea, .pdr-pop [contenteditable]"); return x.value || x.textContent; })), "and opens it"); await K.shot("comment-marker"); await page.keyboard.press("Escape");

    /* A scan: Edit says so at once, and reads every page of it */
    await K.open("sc"); await page.waitForSelector(".pdr-page canvas"); await press("#pdeBtn"); await page.waitForFunction(() => /This page is a scan/.test((document.querySelector("#pdeMsg") || {}).textContent || "")); await press('.pde-chips [data-act="pde-tool"][data-id="ocr"]'); await page.waitForSelector('[name="pdeOcrWhich"]'); ok(await page.isChecked('[name="pdeOcrWhich"][value="none"]'), "a scan says it's one as soon as Edit opens, and Recognize Text starts with all its pages");

    /* A flat worksheet: seen whole on a phone, made fillable without covering its questions */
    await K.open("ws"); await K.ready(); await page.waitForTimeout(300);
    const fit = await page.evaluate(() => { const b = document.querySelector("#pdrPages").getBoundingClientRect(), p = document.querySelector(".pdr-page").getBoundingClientRect(); return [p.left + 72 / 612 * p.width - b.left, b.right - (p.left + 540 / 612 * p.width)].map(Math.round); });
    ok(fit.every(v => v >= 0), "the lines to write on are all on the screen: " + fit);
    await press("#pdeBtn"); await page.waitForFunction(() => window.__sbProStudy.pde().on && window.PDFLib); await ptool("fields"); await page.waitForSelector(".pde-fdlist li"); ok(await page.evaluate(() => { const p = document.querySelector(".pde-panel").getBoundingClientRect(), b = document.querySelector(".pde-found").getBoundingClientRect(); return b.width > 0 && (b.right <= p.left + 1 || b.bottom <= p.top + 1); }), "what's found shows on the page, beside the list"); await K.shot("fillable");
    await page.locator('[data-fd="1"]').uncheck(); ok(await page.locator('[data-fd-box="1"].off').count() === 1, "one that's unticked fades on the page"); await page.locator('[data-fd="1"]').check();
    await press('[data-act="pde-fd-add"]'); await page.waitForFunction(() => (state.files.ws.pe || []).length === 6); await page.waitForTimeout(300);
    const fl = await page.evaluate(() => [...document.querySelectorAll(".pde-e.k-q")].map(e => { const i = e.querySelector(".pde-qf").getBoundingClientRect(), b = e.querySelector(".pde-fld").getBoundingClientRect(), p = document.querySelector(".pdr-page").getBoundingClientRect(); return {x: Math.round((b.left - p.left) / p.width * 612), tall: i.height <= b.height + 1, tag: getComputedStyle(e.querySelector(".pde-fld-tag")).visibility, name: e.querySelector(".pde-qf").placeholder}; }));
    const nameX = 72 + 33, near = fl.find(x => x.name === "Name"); ok(fl.every(x => x.tall && x.tag === "hidden") && near && Math.abs(near.x - nameX) < 4, "each field is as tall as its line, with its name inside it, and starts where its blank does: " + JSON.stringify(fl)); await K.shot("fillable-added");
  });
})().catch(e => { console.error("FAIL:", e && e.stack || e); process.exit(1); });
