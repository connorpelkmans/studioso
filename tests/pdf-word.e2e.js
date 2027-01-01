// node tests/pdf-word.e2e.js
// Convert, PDF to Word, in the app on a desktop and a phone: Easy to Edit and Looks the Same, a page that's a scan (read on the device),
// some pages only, and a PDF with a password
const L = require("pdf-lib"), {chromium, executablePath} = require("./pw"), K = require("./pdf-kit"), {rgb} = L;
// the stored (uncompressed) zip the app writes: name -> bytes
function unzip(u){ const b = Buffer.from(u), out = {}; let p = 0; while (p + 30 <= b.length && b.readUInt32LE(p) === 0x04034b50) { const size = b.readUInt32LE(p + 18), nl = b.readUInt16LE(p + 26), xl = b.readUInt16LE(p + 28); out[b.slice(p + 30, p + 30 + nl).toString()] = b.slice(p + 30 + nl + xl, p + 30 + nl + xl + size); p += 30 + nl + xl + size; } return out; }
const words = x => x.replace(/<\/w:p>/g, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&");
K.main((async () => {
  // a scanned page with a ruled table and a line in its heading, as a picture
  const b = await chromium.launch({executablePath}), p = await b.newPage({viewport: {width: 1275, height: 1650}});
  await p.setContent(`<body style="margin:0;background:#f4f4f2;color:#1a1a1a;font:26px/40px 'Liberation Serif',serif"><div style="position:absolute;left:150px;top:130px;width:960px"><p style="margin:0 0 30px">The boats came back with the catch below, counted on the dock before noon by the harbor master.</p><table style="border-collapse:collapse;width:960px">${[["Boat", "Owner", "Catch"], ["Heron", "Ana", "412"], ["Otter", "Carla", "438"], ["Falcon", "Ben", "451"]].map(r => `<tr>${r.map(c => `<td style="border:2px solid #222;padding:6px 14px;width:33%">${c}</td>`).join("")}</tr>`).join("")}</table></div></body>`);
  const jpg = await p.screenshot({type: "jpeg", quality: 82}); await p.setContent(`<body style="margin:0;background:linear-gradient(120deg,#2b6,#06a)"></body>`); const pic = await p.screenshot({type: "jpeg", clip: {x: 0, y: 0, width: 300, height: 180}}); await b.close();
  const d = await L.PDFDocument.create(), f = await d.embedFont("Helvetica"), fb = await d.embedFont("Helvetica-Bold"), pg = d.addPage([612, 792]), say = (t, x, y, o) => pg.drawText(t, Object.assign({x, y, size: 11, font: f}, o)), line = (a, c, e, g) => pg.drawLine({start: {x: a, y: c}, end: {x: e, y: g}, thickness: 0.7});
  say("Lab Report: Energy in Cells", 72, 720, {size: 20, font: fb}); say("The cells were weighed before and after the hour, and the numbers in the", 72, 690); say("table show how much of the sugar was used up by each of the groups.", 72, 676); say("Warning", 72, 652, {color: rgb(0.8, 0, 0)}); say("1. Weigh the sample", 72, 628); say("2. Add the buffer", 72, 613); say("3. Spin it", 72, 598);
  pg.drawRectangle({x: 72, y: 560, width: 360, height: 20, color: rgb(0.85, 0.9, 1)}); [580, 560, 540, 520].forEach(y => line(72, y, 432, y)); [72, 192, 312, 432].forEach(x => line(x, 580, x, 520)); [["Group", "Before", "After"], ["Control", "12.5", "12.4"], ["Group A", "12.6", "8.1"]].forEach((r, i) => r.forEach((c, j) => say(c, 78 + j * 120, 566 - i * 20)));
  pg.drawImage(await d.embedJpg(Uint8Array.from(pic)), {x: 200, y: 360, width: 200, height: 120}); say("Figure 1. A cell seen from above.", 215, 344, {size: 9});
  d.addPage([612, 792]).drawImage(await d.embedJpg(Uint8Array.from(jpg)), {x: 0, y: 0, width: 612, height: 792}); d.addPage([612, 792]).drawText("The last page has one line.", {x: 72, y: 700, size: 12, font: f});
  const report = Buffer.from(await d.save()), LC = require("../vendor/pdflib/pdf-lib-crypt.min.js"), ld = await LC.PDFDocument.load(report); ld.encrypt({userPassword: "open1", ownerPassword: "open1"}); const locked = Buffer.from(await ld.save());
  await K.run([["f1", "Lab Report.pdf", report]], async T => {
    const {page, ok, act} = T, sent = []; page.on("request", r => { if (!r.url().startsWith(T.base) && !/^(blob|data):/.test(r.url()) && r.method() === "POST") sent.push(r.url()); });
    const go = async () => { const g = await T.down(() => page.click('#pdtConv [data-pdt="go"]')); await page.waitForFunction(() => /^Made/.test(document.querySelector("#pdtConvMsg").textContent)); return Object.assign(g, {z: unzip(g.bytes), said: await page.textContent("#pdtConvMsg")}); };
    await act("pdt-convert"); await page.waitForSelector("#pdtConv[open]"); await page.setInputFiles("#pdtConv [data-pdt-in]", {name: "Lab Report.pdf", mimeType: "application/pdf", buffer: report}); await page.waitForSelector('#pdtConv input[name="pdtHow"]');
    const wide = await page.evaluate(() => { const s = document.querySelector("#pdtConv .sheet-body") || document.querySelector("#pdtConv"); return s.scrollWidth - s.clientWidth; }); ok(wide <= 1, "the choices fit the screen");
    ok(await page.isChecked('input[name="pdtHow"][value="flow"]') && /[Tt]ables/.test(await page.textContent("#pdtHowNote")), "Easy to Edit is picked, and it says what comes along"); await T.shot("1-options");
    /* Easy to Edit */
    let g = await go(), x = g.z["word/document.xml"].toString(), t = words(x); await T.shot("2-made");
    ok(g.name === "Lab Report.docx" && /with 2 tables and 1 picture/.test(g.said) && /Page 2 was a scan, read on this device: check names and numbers/.test(g.said), "it says what it made, and which page was a scan: " + g.said);
    ok((x.match(/<w:tbl>/g) || []).length === 2 && (x.match(/<w:tc>/g) || []).length === 9 + 12, "both tables are real ones, the scanned one too"); ok(/Heron\s+Ana\s+412/.test(t) && /Falcon\s+Ben\s+451/.test(t), "the scan's table has its words, row by row");
    ok(/w:val="Heading1"/.test(x) && /numbers in the(\s|<[^>]+>)*table show/.test(x) && (x.match(/<w:numPr>/g) || []).length === 3 && /w:color w:val="CC0000"/i.test(x), "a heading, whole paragraphs, a numbered list and a colored word"); ok(Object.keys(g.z).some(k => /^word\/media\/.+\.(png|jpe?g)$/.test(k)) && /<w:drawing>/.test(x), "and the picture");
    ok(!sent.length, "nothing was sent anywhere");
    /* Looks the Same */
    await page.check('input[name="pdtHow"][value="same"]'); ok(/one picture behind the text/.test(await page.textContent("#pdtHowNote")), "Looks the Same says what can't be changed"); g = await go(); x = g.z["word/document.xml"].toString();
    ok(/with every line in its place/.test(g.said) && /Page 2 is a scan, so it's a picture/.test(g.said) && (x.match(/<w:framePr /g) || []).length > 12 && Object.keys(g.z).filter(k => /^word\/media\//.test(k)).length >= 2, "each line in its place over the page's picture: " + g.said);
    /* Some pages */
    await page.check('input[name="pdtHow"][value="flow"]'); await page.fill('#pdtConv [data-pdt="pages"]', "3"); g = await go(); t = words(g.z["word/document.xml"].toString()); ok(/The last page has one line/.test(t) && !/Lab Report/.test(t) && !/scan/.test(g.said), "only the pages asked for");
    /* A PDF with a password */
    await page.setInputFiles("#pdtConv [data-pdt-in]", {name: "Locked.pdf", mimeType: "application/pdf", buffer: locked}); await page.waitForSelector('#pdtConv input[name="pdtHow"]');
    await page.fill('#pdtConv [data-pdt="pages"]', "1"); const down = page.waitForEvent("download"); await page.click('#pdtConv [data-pdt="go"]'); await page.waitForSelector("dialog[open] input[type=password]"); await T.shot("3-password"); await page.fill("dialog[open] input[type=password]", "open1"); await page.keyboard.press("Enter"); ok((await down).suggestedFilename() === "Locked.docx", "a PDF with a password asks for it, then converts");
  });
})());
