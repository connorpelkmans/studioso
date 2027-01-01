// node tests/pdf-locked.e2e.js   (PDE_SHOTS=<folder> also saves screenshots)
// Locked PDFs in the editor, on a desktop and a phone: one with a password is edited and keeps it (or not), one whose owner limited it
// asks for the owner's password, a form its owner lets people fill in can be filled in and nothing else, and a wrong password changes nothing
/* global state */
const L = require("pdf-lib"), LC = require("../vendor/pdflib/pdf-lib-crypt.min.js"), K = require("./pdf-kit");
const ALL = {printing: "highResolution", modifying: true, copying: true, annotating: true, fillingForms: true, contentAccessibility: true, documentAssembly: true};
async function make(lock, form){
  const d = await L.PDFDocument.create(), f = await d.embedFont(L.StandardFonts.Helvetica);
  for (let i = 1; i <= 2; i++) { const pg = d.addPage([612, 792]); pg.drawText(`Reading page ${i}`, {x: 72, y: 700, size: 16, font: f}); pg.drawText("The quiz is on Friday.", {x: 72, y: 660, size: 14, font: f}); }
  if (form) d.getForm().createTextField("Student Name").addToPage(d.getPage(0), {x: 72, y: 600, width: 240, height: 20});
  const b = await d.save(); if (!lock) return Buffer.from(b);
  const e = await LC.PDFDocument.load(b); e.encrypt(lock); return Buffer.from(await e.save());
}
const shut = async (b, pw) => { try { await K.read(b, pw); return false; } catch (e) { return /password/i.test(e.message); } };
// (but for screen readers, which are always let in)
const perms = async b => { const d = await LC.PDFDocument.load(b, {ignoreEncryption: true}), e = d.context.lookup(d.context.trailerInfo.Encrypt); return e ? e.get(LC.PDFName.of("P")).asNumber() | 512 : null; };

K.main((async () => {
  const files = [["pw", "Reading.pdf", await make({userPassword: "open123", ownerPassword: "open123", permissions: ALL})],
    ["own", "Limited.pdf", await make({userPassword: "", ownerPassword: "boss99", permissions: {printing: "highResolution", modifying: false, copying: false, annotating: false, fillingForms: false, documentAssembly: false}})],
    ["form", "Club Form.pdf", await make({userPassword: "", ownerPassword: "boss99", permissions: {printing: "highResolution", modifying: false, copying: true, annotating: false, fillingForms: true, documentAssembly: false}}, true)],
    ["plain", "Plain.pdf", await make()]];
  await K.run(files, async ({page, act, ok, open, ready, ask, asked, shot, revs, bytes, waitRev, down, toast, phone}) => {
    const pass = async v => { await page.fill("#askIn", v); await page.click("#askYes"); };
    const edit = async () => { await page.click("#pdeBtn"); await page.waitForSelector(".pde-on"); };
    const white = async (x, y, w, h) => { await act("pde-tool", "white"); await page.waitForTimeout(150); const b = await page.locator('.pdr-page[data-page="1"], .pdr-page').first().boundingBox(), k = b.width / 612; await page.mouse.move(b.x + x * k, b.y + (792 - y) * k); await page.mouse.down(); await page.mouse.move(b.x + (x + w) * k, b.y + (792 - y + h) * k, {steps: 4}); await page.mouse.up(); await page.waitForTimeout(150); };
    const save = async () => { await act("pde-save"); await page.waitForSelector("#askDlg[open] #askAlt"); await page.click("#askYes"); };

    /* A PDF with a password: opened once, then edited like any other */
    await open("pw"); await ask(/Has a Password/); ok(await page.getAttribute("#askIn", "type") === "password", "the password isn't shown as it's typed");
    await pass("open123"); await ready(); await edit(); await page.waitForFunction(() => window.__sbProStudy.pde().un);
    await white(70, 676, 180, 22); ok(await page.evaluate(() => window.SBPDE.count()) === 1, "a PDF with a password can be edited once it's open");
    await save(); await ask(/Keep the Password/); await shot("1-keep"); await page.click("#askYes"); await waitRev("pw", 2);
    const kept = await bytes("pw"), t = await K.read(kept, "open123");
    ok(await shut(kept) && /Reading page 1/.test(t.pages[0].text) && !/Friday/.test(t.pages[0].text) && /Friday/.test(t.pages[1].text), "the new version still needs the password, and the covered words are out of it");
    await ready(); ok(!(await asked()), "it opens again without asking for what was just typed");
    await page.waitForFunction(() => window.SBPDE.active() && window.__sbProStudy.pde().un);
    await white(70, 716, 180, 22); await save(); await ask(/Keep the Password/); await page.click("#askAlt"); await waitRev("pw", 3);
    ok(!/Reading page 1/.test((await K.read(await bytes("pw"))).pages[0].text), "or it's saved without one");
    await open("pw"); await ready(); ok(!(await asked()), "and then opens for anyone");

    /* Downloads keep it too, unless asked not to */
    await page.evaluate(() => { const f = state.files.pw; f.revs = f.revs.slice(0, 1); }); await open("pw"); await ask(/Has a Password/); await pass("open123"); await ready();
    await act("pde-dl"); await page.waitForSelector("#pdeDlKeep"); await shot("2-download"); const d1 = await down(() => page.click('[data-act="pde-dl-go"]')); ok(await shut(d1.bytes) && (await K.read(d1.bytes, "open123")).n === 2, "a download keeps its password");
    await act("pde-dl"); await page.waitForSelector("#pdeDlKeep"); await page.uncheck("#pdeDlKeep"); const d2 = await down(() => page.click('[data-act="pde-dl-go"]')); ok(!(await shut(d2.bytes)), "or leaves it off");

    /* Its owner limited it: read it, or type the owner's password */
    await open("own"); await ready(); await page.click("#pdeBtn"); await ask(/Owner Limited/); await shot("3-owner"); await page.click("#askNo");
    await page.waitForFunction(() => !window.SBPDE.active()); ok(await revs("own") === 1, "without the owner's password it stays a PDF to read");
    await page.click("#pdeBtn"); await ask(/Owner Limited/); await pass("guess"); await ask(/Didn't Work/); await pass("boss99"); await page.waitForFunction(() => !document.querySelector("#askDlg[open]") && window.SBPDE.active());
    await white(70, 676, 180, 22); await save(); await ask(/Owner's Limits/); await page.click("#askYes"); await waitRev("own", 2);
    const lim = await bytes("own"); ok(await perms(lim) === await perms(files[1][2]) && !/Friday/.test((await K.read(lim)).pages[0].text), "with it, the PDF is edited, and the new version has the same limits");
    ok((await opensWith(lim, "boss99")), "and the same owner's password");

    /* A form its owner lets people fill in */
    await open("form"); await ready(); await edit(); await page.waitForSelector('[data-act="pde-unlock"]'); await shot("4-form");
    ok(!(await asked()) && /fill in the form/.test(await page.textContent("#pdeMsg")), "a form that can only be filled in says so, and asks for nothing");
    const box = page.locator(".pde-field input, input.pde-field").first(); await box.fill("Maya Ortiz"); await box.blur(); await page.waitForTimeout(200);
    await save(); await waitRev("form", 2); const fb = await bytes("form"); ok(await perms(fb) === await perms(files[2][2]), "filled in, its limits stay");
    ok((await (await K.read(fb)).doc.getPage(1).then(p => p.getAnnotations())).some(a => a.fieldValue === "Maya Ortiz"), "and the answer is in it");
    await page.waitForFunction(() => window.SBPDE.active()); await page.waitForSelector('[data-act="pde-unlock"]'); await act("pde-tool", "white"); await ask(/Owner Limited/); await page.click("#askNo"); ok(!(await page.evaluate(() => window.__sbProStudy.pde().tool === "white")), "any other tool asks for the owner's password");

    /* Pages from a locked PDF added to another */
    await open("plain"); await ready(); await edit(); await act("pde-tool", "pages"); await page.waitForSelector("#pdePagesFrom"); await page.selectOption("#pdePagesFrom", "own");
    // (the newest version has the owner's limits)
    await ask(/Owner Limited/); await pass("boss99"); await page.waitForFunction(() => document.querySelectorAll("#pdeGrid .pde-card").length === 4); await page.click('[data-act="pde-pages-apply"]'); await waitRev("plain", 2);
    ok((await K.read(await bytes("plain"))).n === 4, "a limited PDF's pages are added with its owner's password");

    /* PDF Tools, Password: a version without it */
    await page.evaluate(() => { const f = state.files.pw; f.revs = f.revs.slice(0, 1); }); await open("pw"); await ask(/Has a Password/); await pass("open123"); await ready(); await act("pde-ptools"); await page.click('.pde-ptl[data-id="pw"]'); await page.waitForSelector('[data-act="pde-unlock-save"]'); await shot("5-remove");
    await page.click('[data-act="pde-unlock-save"]'); await waitRev("pw", 2); ok(!(await shut(await bytes("pw"))), "Password in PDF Tools can also save a version without one");
  });
})());
async function opensWith(b, pw){ try { const d = await LC.PDFDocument.load(b, {password: pw}); return d.getPageCount() === 2; } catch (e) { return false; } }
