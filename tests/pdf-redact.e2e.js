// node tests/pdf-redact.e2e.js : Redact in a real browser, on a desktop and a phone: finding names and numbers, drawing and tapping marks,
// taking them out (words, pictures, drawings, comments, answers), what it says afterwards, and deleting the earlier versions. What was saved
// is read by other code than the code that made it. PDE_SHOTS=<folder> keeps pictures.
const {run, read, main} = require("./pdf-kit"), {make, dump, pixels, L} = require("./redact-pdf");
const N = L.PDFName.of;
// a scan: one gray picture with "JOHN" as thick strokes in it, and its recognized words, hidden
async function scan(hidden){
  const d = await L.PDFDocument.create(), f = await d.embedFont("Helvetica"), p = d.addPage([612, 792]), img = d.context.register(d.context.flateStream(pixels(612, 792, 1, (x, y) => y > 90 && y < 104 && x > 72 && x < 130 ? 20 : 250), {Type: "XObject", Subtype: "Image", Width: 612, Height: 792, ColorSpace: "DeviceGray", BitsPerComponent: 8})), nm = p.node.newXObject("Im", img);
  p.pushOperators(L.pushGraphicsState(), L.concatTransformationMatrix(612, 0, 0, 792, 0, 0), L.drawObject(nm), L.popGraphicsState());
  if (hidden) { p.pushOperators(L.PDFOperator.of("BT"), L.PDFOperator.of("Tr", [L.PDFNumber.of(3)])); p.drawText("John Smith wrote this", {x: 72, y: 690, size: 12, font: f}); }
  return d.save({useObjectStreams: false});
}
// words drawn by a pattern, which can't be taken apart: the page has to become a picture
async function odd(){
  const d = await L.PDFDocument.create(), f = await d.embedFont("Helvetica"), p = d.addPage([612, 792]), q = d.addPage([612, 792]); p.drawText("Plain words at the top", {x: 72, y: 720, size: 12, font: f}); p.drawText("Private line here", {x: 72, y: 600, size: 12, font: f}); q.drawText("Second page", {x: 72, y: 720, size: 12, font: f});
  const pat = d.context.register(d.context.flateStream("BT /F1 10 Tf 2 4 Td (Hidden name) Tj ET", {Type: "Pattern", PatternType: 1, PaintType: 1, TilingType: 1, BBox: [0, 0, 80, 20], XStep: 80, YStep: 20, Resources: {Font: {F1: f.ref}}}));
  p.node.setFontDictionary(N("F1"), f.ref); const r = p.node.lookup(N("Resources")); r.set(N("Pattern"), d.context.obj({P1: pat})); p.node.addContentStream(d.context.register(d.context.stream("q /Pattern cs /P1 scn 60 590 300 30 re f Q")));
  return d.save({useObjectStreams: false});
}
main((async () => {
  const secret = await make(), plain = await make(), files = [["hearing", "John Smith hearing.pdf", secret], ["notes", "Notes.pdf", plain], ["scan", "Scan.pdf", await scan(true)], ["photo", "Photo.pdf", await scan(false)], ["odd", "Odd.pdf", await odd()]];
  await run(files, async K => {
    const {page, phone, ok, ask, act} = K, press = s => phone ? page.tap(s) : page.click(s);
    const open = async id => { await page.evaluate(() => { const d = window.__sbProStudy.dlg(); if (d.open) d.close(); }); await page.evaluate(id => { const b = document.createElement("button"); b.dataset.act = "pde-ptools-open"; b.dataset.id = id; b.dataset.tool = "redact"; document.body.appendChild(b); b.click(); b.remove(); }, id); await page.waitForSelector("#pdeRdQ"); await page.waitForTimeout(400); };
    const say = re => page.waitForFunction(s => new RegExp(s).test((document.querySelector("#pdeRdSay") || {}).textContent || ""), re.source), said = () => page.textContent("#pdeRdSay");
    const rows = () => page.$$eval("#pdeRdList li", l => l.map(x => x.textContent)), go = () => page.textContent("#pdeRdGo"), marks = () => page.locator(".pde-rd").count();
    const where = (n, x, y) => page.evaluate(([n, x, y]) => { const el = document.querySelector(`.pdr-page[data-p="${n}"]`), b = el.getBoundingClientRect(); return [b.left + x / 612 * b.width, b.top + (792 - y) / 792 * b.height]; }, [n, x, y]);
    const drag = async (a, b) => { await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, {steps: 3}); await page.mouse.move(...b, {steps: 3}); await page.mouse.up(); };
    const done = async n => { await press("#pdeRdGo"); await ask(/Redact .* for Good/); await K.shot("redact-ask"); await page.click("#askYes"); };

    /* Finding */
    await open("hearing");
    ok(/Nothing is marked yet/.test(await page.textContent("#pdeRdList")) && await page.isDisabled("#pdeRdGo"), "Redact opens from PDF Tools with nothing marked, and nothing to press yet");
    await K.shot("redact-empty");
    await page.fill("#pdeRdQ", "John Smith"); await page.press("#pdeRdQ", "Enter"); await say(/found on/);
    const r1 = await rows(); ok(r1.length === 11 && /11 found on pages 1-2/.test(await said()), "a name is found in the text, split over two lines, in two fonts, sideways, in a group, hidden, in a comment and in an answer: " + r1.length + " " + await said());
    ok(r1.some(t => /A form answer/.test(t)) && r1.some(t => /A comment/.test(t)) && r1.some(t => /On a scan/.test(t)) && !r1.some(t => /Smithson/.test(t)), "the list says which are in a comment, an answer or a scan's hidden words, and leaves Smithson alone");
    for (const k of ["email", "phone", "id"]) { await press(`[data-act="pde-rd-kind"][data-id="${k}"]`); await page.waitForFunction(k => document.querySelector(`[data-act="pde-rd-kind"][data-id="${k}"]`).getAttribute("aria-pressed") === "true", k); }
    const r2 = await rows(); ok(r2.length === 15 && r2.some(t => /john\.smith@example\.edu/.test(t)) && r2.some(t => /\(902\) 555-0147/.test(t)) && r2.some(t => /20123456/.test(t)), "emails, phone numbers and ID numbers are found with one tap each: " + r2.length);
    await press('[data-act="pde-rd-kind"][data-id="id"]'); ok((await rows()).length === 14, "tapping one again takes its marks off"); await press('[data-act="pde-rd-kind"][data-id="id"]'); await page.waitForFunction(() => document.querySelectorAll("#pdeRdList li").length === 15);
    await K.shot("redact-found");
    // unticking keeps something; its mark leaves the page
    const m0 = await marks(), first = page.locator("#pdeRdList input").nth(0); await first.uncheck(); ok(/Redact 14 Things/.test(await go()) && await marks() === m0 - 1, "unticking one keeps it: " + await go()); await first.check();
    // showing one
    await page.locator("#pdeRdList .pde-rdg").nth(3).click(); await page.waitForSelector(".pde-rd.sel .pde-rd-x"); ok(true, "picking one in the list shows it on the page"); await page.waitForTimeout(700); await K.shot("redact-picked");
    await page.keyboard.press("Escape"); ok(!(await page.$(".pde-rd.sel")) && await page.$("#pdeRdQ"), "Escape lets go of it and leaves the panel");

    /* Drawing and tapping. On a phone the panel is closed first, to see the whole page */
    if (phone) { await press(".pde-panel .pde-ph .icon-btn"); await page.waitForSelector('[data-act="pde-rd-open"]'); ok(/Redact 15 Things/.test(await page.textContent('.pde-bar [data-act="pde-rd-go"]')), "with the panel closed, the row under the tools has Find and Review and Redact"); await K.shot("redact-closed");
      const strip = await page.evaluate(() => { const b = document.querySelector(".pde-sub"), m = document.querySelector("#pdeMsg").getBoundingClientRect(), r = b.getBoundingClientRect(); return {solid: getComputedStyle(b).maskImage === "none", cut: m.width > 2 && m.right > r.right + 1, over: b.scrollWidth - b.clientWidth, said: document.querySelector("#pdeMsg").textContent}; }); ok(strip.solid && !strip.cut && strip.over <= 2 && /Drag over/.test(strip.said), "that row is solid, and its hint isn't cut off at the edge: " + JSON.stringify(strip)); }
    const look = async y => { await page.evaluate(y => { const el = document.querySelector('.pdr-page[data-p="1"]'), box = document.querySelector("#pdrPages"); const b = el.getBoundingClientRect(), v = box.getBoundingClientRect(); box.scrollBy(0, b.top + (792 - y) / 792 * b.height - v.top - 120); }, y); await page.waitForTimeout(250); };
    await look(520); await drag(await where(1, 325, 515), await where(1, 395, 440)); await page.waitForTimeout(300);
    await look(470); await drag(await where(1, 60, 470), await where(1, 150, 340)); await drag(await where(1, 300, 450), await where(1, 330, 335)); await drag(await where(1, 395, 450), await where(1, 440, 335));
    const spot = await where(1, 90, 744); await look(760); const at = await where(1, 130, 744); if (phone) await page.touchscreen.tap(...at); else await page.mouse.click(...at); await page.waitForTimeout(500);
    if (phone) { await press('[data-act="pde-rd-open"]'); await page.waitForSelector("#pdeRdList li"); }
    const r3 = await rows(); ok(r3.length === 20 && r3.filter(t => /An area with no words/.test(t)).length === 4 && r3.some(t => /^Conduct/.test(t)), "dragging marks an area, a tap marks a word: " + r3.length);
    ok(await page.locator('[data-act="pde-rd-every"]').count() === 1 && /Find every “Conduct”/.test(await page.textContent('[data-act="pde-rd-every"]')), "and a word that was tapped can be found everywhere else");
    await K.shot("redact-marked");

    /* Saving with marks waiting */
    await act("pde-dl"); await page.waitForSelector("#pdeDlSize"); await press('[data-act="pde-dl-go"]'); await ask(/20 Marks Aren't Redacted Yet/); ok(true, "downloading with marks waiting says they aren't redacted yet"); await page.click("#askYes"); await page.waitForSelector("#pdeRdGo");

    /* Redacting */
    await page.evaluate(() => { const f = state.files.hearing; f.hl = [{id: "h1", a: "a-hearing", p: 1, m: "h", c: "y", r: [[0.19, 0.105, 0.1, 0.02]], t: "John Smith", cm: "", at: 1}, {id: "h2", a: "a-hearing", p: 1, m: "h", c: "y", r: [[0.12, 0.24, 0.3, 0.02]], t: "Smithson and Johnny", cm: "ask John Smith", at: 1}]; });
    await done(); await K.waitRev("hearing", 2); await page.waitForSelector(".pde-rdone"); await page.waitForTimeout(500); await K.shot("redact-done");
    const sum = await page.textContent(".pde-rdone"); ok(/nothing is left under the boxes/.test(sum) && /letters/.test(sum) && /title/.test(sum) && /attached file/.test(sum) && /bookmark/.test(sum), "afterwards it says what was taken out and what was checked: " + sum.replace(/\s+/g, " ").slice(0, 400));
    ok(/The file's name says it too/.test(sum) && /Your own notes on page 1 say it too/.test(sum), "and that the file's name, and a note of the student's own, still say it");
    const out = await K.bytes("hearing"), got = await read(out), t1 = got.pages[0].text, all = await dump(out);
    ok(!/John Smith|20123456|john\.smith|555-0|Conduct/.test(t1 + got.pages[1].text) && /42 Elm Street, Halifax/.test(t1) && /Smithson and Johnny/.test(t1) && /heard on Monday in room 12/.test(t1) && /Hearing/.test(t1), "the words are gone for PDF.js and the rest is still there: " + t1.slice(0, 200));
    ok(!/John Smith|J\u0000?o\u0000?h\u0000?n\u0000? \u0000?S|20123456|john\.smith@|902.{0,3}555|\bSmith\b/.test(all), "and gone from everything inside the file: its details, bookmarks, descriptions, attachment, scripts, comment and answer");
    ok(/A comment to keep/.test(all) && /Twelve/.test(all) && /Second page/.test(all), "what wasn't marked is kept");
    const hl = await page.evaluate(() => state.files.hearing.hl.map(h => [h.id, h.a === state.files.hearing.revs[1].assetId])); ok(JSON.stringify(hl) === '[["h1",false],["h2",true]]', "a highlight over what was taken out stays with the old version, the other comes along: " + JSON.stringify(hl));
    // the drawn page: solid black where the boxes are, and the pictures' own pixels are black under them
    const pic = await page.evaluate(async b64 => {
      const d = await window.pdfjsLib.getDocument({data: Uint8Array.from(atob(b64), c => c.charCodeAt(0)), isEvalSupported: false}).promise, pg = await d.getPage(1), vp = pg.getViewport({scale: 1}), cv = document.createElement("canvas"); cv.width = 612; cv.height = 792; const cx = cv.getContext("2d"); await pg.render({canvasContext: cx, viewport: vp}).promise;
      const at = (x, y) => [...cx.getImageData(x, 792 - y, 1, 1).data].slice(0, 3); return [at(100, 400), at(315, 400), at(420, 400), at(360, 480), at(170, 440), at(500, 485)];
    }, Buffer.from(out).toString("base64"));
    ok(pic.slice(0, 4).every(c => c.every(v => v === 0)) && pic[4][1] > 150 && pic[5][0] > 100, "the boxes are black, and the rest of each picture and drawing is as it was: " + JSON.stringify(pic));
    const X = await L.PDFDocument.load(out), imgs = X.context.enumerateIndirectObjects().map(x => x[1]).filter(o => o instanceof L.PDFRawStream && o.dict.get(N("Subtype")) === N("Image"));
    const rgb = imgs.filter(o => String(o.dict.get(N("ColorSpace"))) === "/DeviceRGB" && String(o.dict.get(N("Width"))) === "60").map(o => L.decodePDFRawStream(o).decode()); const black = b => { let n = 0; for (let y = 0; y < 40; y++) for (let x = 0; x < 20; x++) if (b[(y * 60 + x) * 3] < 10) n++; return n; };
    ok(rgb.length === 2 && rgb.some(b => black(b) === 740) && rgb.some(b => black(b) === 0), "the part of the red third that was marked on page 1's picture is black in the picture itself; page 2's copy, which wasn't marked, is as it was: " + rgb.map(black));

    /* The file's name, and the earlier version */
    await press('[data-act="pde-rd-name"]'); await ask(/Rename This File/); await page.fill("#askIn", "Hearing"); await page.click("#askYes"); await page.waitForFunction(() => state.files.hearing.name === "Hearing.pdf"); ok(!/file's name says it too/.test(await page.textContent(".pde-rdone")), "the file can be renamed from there");
    await press('[data-act="pde-rd-forget"]'); await ask(/Delete the Earlier Version/); await K.shot("redact-forget"); await page.click("#askYes"); await page.waitForFunction(() => state.files.hearing.revs.length === 1); await page.waitForFunction(() => (window.__gone || []).includes("a-hearing"));
    const left = await page.evaluate(async () => [!!(await window.__sbProStudy.idbGet("pdf:a-hearing").catch(() => null)), state.files.hearing.hl.length, !!document.querySelector(".pde-rdold")]); ok(!left[0] && left[1] === 1 && !left[2], "the earlier version, its copy on this device and its highlights are deleted: " + JSON.stringify(left));
    await press('.pde-panel [data-act="pde-panel-close"].primary'); await page.keyboard.press("Control+z"); await page.waitForTimeout(300); ok(await K.revs("hearing") === 1, "and Undo doesn't bring it back");

    /* Only one of several: it says what's left */
    await open("notes"); const a2 = async (x, y) => { if (phone) { await press(".pde-panel .pde-ph .icon-btn"); await page.waitForSelector('[data-act="pde-rd-open"]'); } await look(y + 30); const q = await where(1, x, y); if (phone) await page.touchscreen.tap(...q); else await page.mouse.click(...q); await page.waitForTimeout(500); if (phone) { await press('[data-act="pde-rd-open"]'); await page.waitForSelector("#pdeRdList li"); } };
    await a2(135, 660); await page.waitForSelector("#pdeRdList li"); ok(/902/.test((await rows())[0]), "a tapped word: " + (await rows())[0]);
    await press('[data-act="pde-rd-clear"]'); ok(/Nothing is marked/.test(await page.textContent("#pdeRdList")), "Clear All takes every mark off");
    await page.fill("#pdeRdQ", "Smithson, 20123456"); await press('[data-act="pde-rd-find"]'); await say(/2 found/); await page.locator("#pdeRdList input").nth(1).uncheck(); await page.fill("#pdeRdQ", "Nowhere"); await press('[data-act="pde-rd-find"]'); await say(/Nothing found/); ok(true, "what isn't there isn't found");
    await page.fill("#pdeRdQ", "John Smith"); await press('[data-act="pde-rd-find"]'); await say(/11 found/); await page.evaluate(() => [...document.querySelectorAll("#pdeRdList section")].slice(1).forEach(s => s.querySelectorAll("input").forEach(x => { if (x.checked) x.click(); }))); for (let i = 0; i < 4; i++) await page.evaluate(() => { const s = document.querySelectorAll("#pdeRdList section")[1]; const x = s && [...s.querySelectorAll("input")].find(x => x.checked); if (x) x.click(); });
    await done(); await K.waitRev("notes", 2); await page.waitForSelector(".pde-rdone"); const s2 = (await page.textContent(".pde-rdone")).replace(/\s+/g, " "); ok(/“John Smith” is still on page 2, where you didn't mark it/.test(s2), "a name left on another page is pointed out: " + s2.slice(0, 500));
    await press('[data-act="pde-rd-more"]'); await page.waitForSelector("#pdeRdQ"); await say(/2 found on page 2/); ok(/Redact 2 Things/.test(await go()), "and can be marked from there"); await K.shot("redact-more");

    /* A scan with its words recognized, and one without */
    await open("scan"); await page.fill("#pdeRdQ", "John Smith"); await press('[data-act="pde-rd-find"]'); await say(/1 found/); await done(); await K.waitRev("scan", 2); await page.waitForSelector(".pde-rdone"); const sc = await K.bytes("scan"), st = (await read(sc)).pages[0].text; ok(!/John/.test(st) && /wrote this/.test(st), "a scan's hidden words go: " + st);
    const sx = await L.PDFDocument.load(sc), si = sx.context.enumerateIndirectObjects().map(x => x[1]).filter(o => o instanceof L.PDFRawStream && o.dict.get(N("Subtype")) === N("Image")); const gray = L.decodePDFRawStream(si[0]).decode(); ok(si.length === 1 && gray.length === 612 * 792 && gray[98 * 612 + 100] === 0 && gray[400 * 612 + 300] === 250, "and so do the picture's pixels, still gray and the same size");
    await open("photo"); await page.fill("#pdeRdQ", "John"); await press('[data-act="pde-rd-find"]'); await say(/Page 1 is a picture of text, so words there can't be found/); ok(await page.locator('#pdeRdSay [data-act="pde-tool"][data-id="ocr"]').count() === 1, "a scan that wasn't recognized says so, and offers Recognize Text"); await K.shot("redact-scan");

    /* A page that can't be taken apart */
    await open("odd"); await page.fill("#pdeRdQ", "Private line"); await press('[data-act="pde-rd-find"]'); await say(/1 found/); await done(); await ask(/Turn Page 1 Into a Picture/); await K.shot("redact-picture"); await page.click("#askYes"); await K.waitRev("odd", 2); await page.waitForSelector(".pde-rdone"); ok(/Page 1 is a picture now/.test(await page.textContent(".pde-rdone")), "a page that can't be taken apart becomes a picture, asked first");
    const od = await K.bytes("odd"), ot = await read(od); ok(!/Private/.test(ot.pages[0].text) && /Plain words at the top/.test(ot.pages[0].text) && /here/.test(ot.pages[0].text) && /Second page/.test(ot.pages[1].text) && !/Hidden name/.test(await dump(od)), "its words can still be searched, without what was taken out: " + ot.pages[0].text);

    /* White-Out points to it */
    await open("photo"); await act("pde-panel-close"); await act("pde-tool", "white"); await page.waitForTimeout(200); await look(700); await drag(await where(1, 70, 705), await where(1, 135, 685)); await K.toast(/White-Out is for tidying up/); ok(true, "the first White-Out says what it isn't for"); await K.shot("redact-white");
    await act("pde-rd-white"); await page.waitForSelector("#pdeRdList li"); ok((await page.evaluate(() => (state.files.photo.pe || []).length)) === 0 && /Redact 1 Thing…/.test(await go()), "and turns into a mark to redact");
  }, {init: () => { window.__SB_TEST = true; }});
})());
