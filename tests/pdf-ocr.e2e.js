// node tests/pdf-ocr.e2e.js
// Recognize Text on the device, with the real reader (Tesseract.js) on pages drawn here and turned into pictures: printed pages,
// sideways ones, columns, another language, a blank page, stopping part of the way, and a page that already has text
const L = require("pdf-lib"), {chromium, executablePath} = require("./pw");
const K = require("./pdf-kit");
// each page of words as a JPEG, the way a scanner makes one (1275 by 1650 dots: 150 to the inch); turn: laid sideways
async function pictures(list){
  const b = await chromium.launch({executablePath}), p = await b.newPage({viewport: {width: 1275, height: 1650}}), out = [];
  for (const {html, turn} of list) {
    await p.setContent(`<body style="margin:0;background:#fbfbf8;color:#111;font:25px/40px 'Liberation Serif',serif"><div style="position:absolute;inset:0;padding:130px 150px;box-sizing:border-box">${html}</div></body>`);
    let j = await p.screenshot({type: "jpeg", quality: 80});
    if (turn) { await p.setViewportSize({width: 1650, height: 1275}); await p.setContent(`<body style="margin:0"><img src="data:image/jpeg;base64,${j.toString("base64")}" style="position:absolute;transform-origin:0 0;transform:translate(1650px,0) rotate(90deg)"></body>`); await p.waitForTimeout(150); j = await p.screenshot({type: "jpeg", quality: 80}); await p.setViewportSize({width: 1275, height: 1650}); }
    out.push({j, w: turn ? 792 : 612, h: turn ? 612 : 792});
  }
  await b.close(); return out;
}
const pdfOf = async (list, more) => { const d = await L.PDFDocument.create(); for (const {j, w, h} of list) { const pg = d.addPage([w, h]); pg.drawImage(await d.embedJpg(j), {x: 0, y: 0, width: w, height: h}); } if (more) await more(d); return d.save(); };
const PLANTS = `<div style="font-size:42px;line-height:60px">Chapter 4: Photosynthesis</div><br>Plants make their own food from light, water and<br>carbon dioxide. The process takes place in the<br>chloroplasts, which hold a green pigment called<br>chlorophyll.`;
const SIDE = "The second page was scanned sideways. It is about<br>the water cycle: rain falls, rivers carry it to the sea,<br>and the sun lifts it back into the clouds.";
const COLS = `<div style="position:absolute;left:150px;width:420px">The left column is about<br>gulls, which live along<br>the coast in big groups.</div><div style="position:absolute;left:700px;width:420px">The right column is about<br>owls, which hunt alone<br>in the woods at night.</div>`;
const SPAN = "La niña leyó la lección por la mañana.<br>¿Qué querían los campesinos? Querían tierra,<br>pan y justicia para todo el pueblo.";

K.main((async () => {
  const [a, b, c, e, blank] = await pictures([{html: PLANTS}, {html: SIDE, turn: true}, {html: COLS}, {html: SPAN}, {html: ""}]);
  const scan = await pdfOf([a, b, c, blank]), span = await pdfOf([e]);
  // real text, and a picture with words on the same page
  const both = await pdfOf([], async d => { const pg = d.addPage([612, 792]), f = await d.embedFont("Helvetica"); pg.drawText("This line is real text already.", {x: 72, y: 740, size: 14, font: f}); pg.drawText("And so is this one, which stays.", {x: 72, y: 720, size: 14, font: f}); pg.drawText("A third line of it.", {x: 72, y: 700, size: 14, font: f}); pg.drawImage(await d.embedJpg(a.j), {x: 72, y: 200, width: 400, height: 517}); });
  await K.run([["f1", "Scan.pdf", scan], ["f2", "Leccion.pdf", span], ["f3", "Handout.pdf", both], ["f4", "Long Scan.pdf", await pdfOf([a, b, c, a, b, c])]], async T => {
    const {page, ok, act} = T, sent = []; page.on("request", r => { if (!r.url().startsWith(T.base) && !/^(blob|data):/.test(r.url()) && r.method() === "POST") sent.push(r.url()); });
    const opened = async id => { await T.open(id); await page.waitForSelector(".pdr-page canvas"); await page.waitForFunction(() => { const c = document.querySelector(".pdr-page .pdr-cv"); return c && c.width > 50; }); };
    const panel = async () => { for (let i = 0; i < 12 && !(await page.$("#pdeOcrGo")); i++) { await act("pde-ocr"); await page.waitForTimeout(400); } await page.waitForSelector("#pdeOcrGo"); };   // (the reader may still be opening)

    /* A scan: every page, read here */
    await opened("f1"); await panel();
    ok(/Read on this device\. Nothing is sent anywhere/.test((await page.textContent(".pde-panel")).replace(/\s+/g, " ")) && !(await page.$('input[name="pdeOcrBy"]')), "without AI set up, Recognize Text works: it reads on this device and says so");
    ok(await page.isChecked('input[name="pdeOcrWhich"][value="none"]') || await page.isChecked('input[name="pdeOcrWhich"][value="cur"]'), "a page is picked to start with");
    await page.check('input[name="pdeOcrWhich"][value="all"]'); await T.shot("1-panel");
    await page.click("#pdeOcrGo"); await page.waitForFunction(() => /Reading page/.test((document.querySelector("#pdeOcrMsg") || {}).textContent || "")); await T.shot("2-reading");
    ok(await page.evaluate(() => document.querySelector("#pdeOcrGo").textContent === "Stop" && !document.querySelector("#pdeOcrBar").hidden), "while it reads there's a bar, the page it's on and a Stop button");
    await T.waitRev("f1", 2); await T.toast(/No text was found on page 4/);
    const r = await K.read(await T.bytes("f1")), t = r.pages.map(p => p.text.replace(/\s+/g, " "));
    ok(/Chapter 4: Photosynthesis/.test(t[0]) && /Plants make their own food from light, water and/.test(t[0]) && /chloroplasts, which hold a green pigment called/.test(t[0]), "a printed page's words are in the PDF: " + t[0].slice(0, 60));
    const h = r.pages[0].items.find(i => /Chapter 4/.test(i.s)), l1 = r.pages[0].items.find(i => /Plants make/.test(i.s));
    ok(h && Math.abs(h.x - 72) < 4 && Math.abs(h.fs - 20) < 3 && Math.abs(l1.x - 72) < 4 && Math.abs(l1.fs - 12) < 1.8 && l1.w > 210 && l1.w < 280, `they sit where they're printed, at their size: ${JSON.stringify([h, l1].map(x => [x.x, x.y, x.w, x.fs].map(Math.round)))}`);
    ok(/second page was scanned sideways/.test(t[1]) && /lifts it back into the clouds/.test(t[1]), "a page scanned sideways is read too: " + t[1].slice(0, 60));
    ok(t[2].indexOf("big groups") < t[2].indexOf("right column") && /hunt alone in the woods/.test(t[2]), "two columns are read one after the other: " + t[2].slice(0, 90));
    ok(!t[3], "a blank page gets nothing");
    await T.ready(); ok(await page.evaluate(() => [...document.querySelectorAll(".pdr-page .textLayer span")].some(s => /Photosynthesis/.test(s.textContent))), "and the words can be selected in the reader straight away");
    ok(!sent.some(u => /generat|messages|completions/.test(u)), "nothing was sent to an AI");

    /* Another language */
    await opened("f2"); await panel(); await page.selectOption("#pdeOcrLang", "spa"); await page.click("#pdeOcrGo"); await T.waitRev("f2", 2);
    const sp = (await K.read(await T.bytes("f2"))).pages[0].text; ok(/niña leyó la lección por la mañana/.test(sp) && /¿Qué querían/.test(sp), "a page in Spanish keeps its accents: " + sp.slice(0, 60));
    await opened("f3"); await panel(); ok(await page.inputValue("#pdeOcrLang") === "spa", "the language is remembered"); await page.selectOption("#pdeOcrLang", "eng");

    /* Text that's already there isn't doubled */
    ok(/already has real text/.test(await page.textContent(".pde-panel")), "a page with text says so");
    await page.click("#pdeOcrGo"); await T.waitRev("f3", 2); const bt = (await K.read(await T.bytes("f3"))).pages[0].text;
    ok(bt.split("real text already").length === 2 && /green pigment/.test(bt), "only the words in its picture are added, not the ones it had");

    /* Stopping part of the way keeps what was read */
    await opened("f4"); await panel(); await page.check('input[name="pdeOcrWhich"][value="all"]'); await page.click("#pdeOcrGo");
    await page.waitForFunction(() => /Reading page [3-6]/.test((document.querySelector("#pdeOcrMsg") || {}).textContent || ""), null, {timeout: 30000}); await page.click("#pdeOcrGo");
    await T.ask(/Keep the \d Pages Read So Far/); await T.shot("3-stop"); await act("ask-yes"); await page.click("#askDlg [data-yes], #askDlg .btn.primary").catch(() => {});
    await T.waitRev("f4", 2); const lg = await K.read(await T.bytes("f4")), have = lg.pages.filter(p => p.items.length).length; ok(have >= 2 && have < 6, `stopped, the ${have} pages already read are kept`);
  });
})());
