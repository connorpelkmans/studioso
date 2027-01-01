// node tests/pdf-redact-more.e2e.js : how Redact fits with everything else in the PDF editor, on a desktop and a phone: a locked PDF keeps
// its password, edits that aren't saved yet are redacted too, marks come along to a new version, two fingers still move the page, your own
// details, a long document, and the free plan. PDE_SHOTS=<folder> keeps pictures.
const {run, read, main} = require("./pdf-kit"), {dump, L} = require("./redact-pdf"), LC = require("../vendor/pdflib/pdf-lib-crypt.min.js");
async function doc(pages, each){ const d = await L.PDFDocument.create(), f = await d.embedFont("Helvetica"); for (let i = 1; i <= pages; i++) { const p = d.addPage([612, 792]); (each(i) || []).forEach(([t, y, x]) => p.drawText(t, {x: x || 72, y, size: 12, font: f})); } return d.save(); }
const two = i => [[`Report ${i} by Maya Ortiz`, 720], ["Maya wrote this with Sam Lee in May.", 700], ["Student B00771234", 680], ["Nothing else here.", 660]];
main((async () => {
  const lock = await LC.PDFDocument.load(await doc(2, two)); lock.encrypt({algorithm: "AES-256", userPassword: "open1", ownerPassword: "open1", permissions: {printing: "highResolution", modifying: true, copying: true, annotating: true, fillingForms: true, contentAccessibility: true, documentAssembly: true}});
  const files = [["mine", "Report.pdf", await doc(2, two)], ["pw", "Locked.pdf", await lock.save()], ["long", "Long.pdf", await doc(80, i => Array.from({length: 30}, (_, k) => [`Page ${i} line ${k + 1}: the committee met and ${k === 12 && i % 10 === 0 ? "Maya Ortiz" : "somebody"} spoke for a while.`, 740 - k * 22]))]];
  await run(files, async K => {
    const {page, phone, ok, ask, act, toast} = K, press = s => phone ? page.tap(s) : page.click(s);
    const open = async id => { await page.evaluate(() => { const d = window.__sbProStudy.dlg(); if (d.open) d.close(); }); await page.evaluate(id => { const b = document.createElement("button"); b.dataset.act = "pde-ptools-open"; b.dataset.id = id; b.dataset.tool = "redact"; document.body.appendChild(b); b.click(); b.remove(); }, id); };
    const ready = async () => { await page.waitForSelector("#pdeRdQ"); await page.waitForTimeout(300); }, say = re => page.waitForFunction(s => new RegExp(s).test((document.querySelector("#pdeRdSay") || {}).textContent || ""), re.source, {timeout: 30000});
    const find = async t => { await page.fill("#pdeRdQ", t); await press('[data-act="pde-rd-find"]'); }, rows = () => page.$$eval("#pdeRdList li", l => l.map(x => x.textContent));
    const where = (n, x, y) => page.evaluate(([n, x, y]) => { const b = document.querySelector(`.pdr-page[data-p="${n}"]`).getBoundingClientRect(); return [b.left + x / 612 * b.width, b.top + (792 - y) / 792 * b.height]; }, [n, x, y]);
    const go = async () => { await press("#pdeRdGo"); await ask(/Redact .* for Good/); await page.click("#askYes"); };

    /* Your own details, and a name that's also a word */
    await open("mine"); await ready(); await press('[data-act="pde-rd-me"]'); await page.waitForSelector("#pdeMeName"); await page.fill("#pdeMeName", "Maya Ortiz"); await page.fill("#pdeMeId", "B00771234"); await press('[data-act="pde-me-save"]');
    await page.waitForSelector("#pdeRdQ"); await say(/found/); const r1 = await rows(); ok(r1.length === 6 && !r1.some(t => /Sam|May\./.test((t.match(/\bin May\b/) || [""])[0])), "your name, first name and student number are found once you've said what they are: " + r1.length); await K.shot("redact-me");
    ok(await page.getAttribute('[data-act="pde-rd-kind"][data-id="me"]', "aria-pressed") === "true", "and stay behind one button");
    await press('[data-act="pde-rd-kind"][data-id="me"]'); await page.waitForFunction(() => !document.querySelector("#pdeRdList li"));

    /* Edits that aren't saved yet: looked through and redacted like the rest */
    await page.evaluate(() => { const f = state.files.mine; f.pe = [{id: "e1", a: "a-mine", k: "n", p: 1, o: [72, 500], r: 0, fs: 14, f: "h", t: "Signed: Sam Lee", w: 110, c: "#111111"}]; window.SBPDE.repaint && window.SBPDE.repaint(); });
    await find("Sam Lee"); await say(/3 found/); ok((await rows()).length === 3, "words in an edit that isn't saved yet are found too: " + (await rows()).join(" | "));
    if (!phone) { await page.locator("#pdeRdList .pde-rdg").nth(2).click(); await page.waitForSelector(".pde-rd.sel"); await page.keyboard.press("Delete"); ok((await rows()).length === 2, "Delete takes the picked mark off"); await find("Sam Lee"); await page.waitForFunction(() => document.querySelectorAll("#pdeRdList li").length === 3); }

    /* Saved without redacting: asked about, and the marks come along */
    await act("pde-save"); await ask(/3 Marks Aren't Redacted Yet/); await page.click("#askAlt"); await ask(/Save Your Edits/); await page.click("#askYes"); await K.waitRev("mine", 2);
    await open("mine"); await ready(); await page.waitForFunction(() => document.querySelectorAll("#pdeRdList li").length === 3); ok(true, "saving the other edits first keeps the marks, in the new version");
    await go(); await K.waitRev("mine", 3); await page.waitForSelector(".pde-rdone"); const b1 = await K.bytes("mine"), t1 = await read(b1); ok(!/Sam Lee/.test(await dump(b1)) && /Signed:/.test(t1.pages[0].text) && /Maya wrote this with/.test(t1.pages[0].text) && /Nothing else here/.test(t1.pages[1].text), "then it's gone from the text and from the edit: " + t1.pages[0].text);
    ok(/The earlier versions still have everything/.test(await page.textContent(".pde-rdold")), "both earlier versions are named as still having it");

    /* A locked PDF */
    await open("pw"); await ask(/Has a Password/); await page.fill("#askIn", "open1"); await page.click("#askYes"); await ready(); await find("Maya Ortiz"); await say(/2 found/); await press("#pdeRdGo"); await ask(/Keep the Password/); await page.click("#askYes"); await ask(/for Good/); await page.click("#askYes"); await K.waitRev("pw", 2); await page.waitForSelector(".pde-rdone");
    const b2 = await K.bytes("pw"); let shut = false; try { await read(b2); } catch (e) { shut = /password/i.test(e.message); } const t2 = await read(b2, "open1"); ok(shut && !/Maya Ortiz/.test(t2.pages[0].text + t2.pages[1].text) && /Report 1 by/.test(t2.pages[0].text), "a locked PDF is redacted and stays locked");

    /* Two fingers move the page while one draws */
    if (phone) {
      await open("long"); await ready(); await press(".pde-panel .pde-ph .icon-btn"); await page.waitForSelector('[data-act="pde-rd-open"]'); const cdp = await K.ctx.newCDPSession(page), top = () => page.evaluate(() => document.querySelector("#pdrPages").scrollTop), t0 = await top();
      const touch = (type, pts) => cdp.send("Input.dispatchTouchEvent", {type, touchPoints: pts.map(([x, y], id) => ({x, y, id}))}); await touch("touchStart", [[150, 500]]); await touch("touchStart", [[150, 500], [230, 500]]); for (let y = 490; y >= 300; y -= 10) await touch("touchMove", [[150, y], [230, y]]); await touch("touchEnd", []); await page.waitForTimeout(400);
      const t3 = await top(); ok(t3 - t0 > 120 && await page.locator(".pde-rd").count() === 0, `two fingers move the page and mark nothing: ${Math.round(t3 - t0)}px`);
      await page.evaluate(() => { document.querySelector("#pdrPages").scrollTop = 0; }); await page.waitForTimeout(300); const a = await where(1, 70, 745), b = await where(1, 300, 730); await touch("touchStart", [a]); for (let k = 1; k <= 6; k++) await touch("touchMove", [[a[0] + (b[0] - a[0]) * k / 6, a[1] + (b[1] - a[1]) * k / 6]]); await touch("touchEnd", []); await page.waitForSelector(".pde-rd"); await page.waitForTimeout(500); ok(true, "and one finger still draws"); 
      // (a finger lifted while it's still moving isn't a flick of the page: the next tap, soon after, still counts)
      await press('[data-act="pde-rd-open"]'); await page.waitForSelector("#pdeRdList li"); ok(true, "a button tapped right after drawing works"); await press('[data-act="pde-rd-clear"]');
    } else { await open("long"); await ready(); }

    /* A long document */
    const s0 = Date.now(); await find("Maya Ortiz"); await say(/8 found/); const s1 = Date.now(); ok(s1 - s0 < 20000 && (await rows()).length === 8, `80 pages are looked through in ${((s1 - s0) / 1000).toFixed(1)} s`);
    await page.locator("#pdeRdList .pde-rdg").nth(7).click(); await page.waitForSelector('.pdr-page[data-p="80"] .pde-rd.sel'); ok(true, "picking one 70 pages on goes there"); await K.shot("redact-long");
    const s2 = Date.now(); await go(); await K.waitRev("long", 2); await page.waitForSelector(".pde-rdone"); ok(true, `and redacted and checked in ${((Date.now() - s2) / 1000).toFixed(1)} s`); ok(!/Maya Ortiz/.test(await dump(await K.bytes("long"))), "with none left in the file");
  }, {init: () => { window.__SB_TEST = true; }});

  /* The free plan: one PDF's tools are free, as for the other PDF Tools */
  await run(files.slice(0, 1), async ({page, ok}) => {
    await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "pde-ptools-open"; b.dataset.id = "mine"; b.dataset.tool = "redact"; document.body.appendChild(b); b.click(); b.remove(); }); await page.waitForTimeout(1200);
    const st = await page.evaluate(() => ({tool: !!document.querySelector("#pdeRdQ"), sheet: [...document.querySelectorAll("dialog[open]")].map(d => d.textContent.replace(/\s+/g, " ").slice(0, 400)).join(" || ")})); ok(!st.tool && /redacting/.test(st.sheet), "on the free plan Redact explains it's part of Pro: " + st.sheet.slice(0, 200));
  }, {pro: false, sizes: [[1280, 900]]});
})());
