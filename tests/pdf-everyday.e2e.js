// node tests/pdf-everyday.e2e.js
// Everyday use of the PDF reader and editor, on a computer and a phone: finding a phrase, the usual keys, saving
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
const gap = s => s.replace(/\s+/g, " ").trim();
(async () => {
  const es = await essay();
  await run([["essay", "Essay.pdf", es], ["two", "Second.pdf", es]], async K => {
    const {page, phone, ok} = K, press = s => phone ? page.locator(s).first().tap() : page.locator(s).first().click(), pe = id => page.evaluate(id => state.files[id].pe || [], id);
    const st = () => page.evaluate(() => { const s = window.__sbProStudy.pde(); return {on: s.on, tool: s.tool, k: s.ed && s.ed.e.k, t: s.ed && s.ed.e.t}; });
    const at = (n, x, y) => page.evaluate(async ([n, x, y]) => { const el = document.querySelector(`.pdr-page[data-p="${n}"]`), box = document.querySelector("#pdrPages"), g = () => { const r = el.getBoundingClientRect(); return [r.left + x / 612 * r.width, r.top + (792 - y) / 792 * r.height]; }; let p = g(); const b = box.getBoundingClientRect(); box.scrollBy(p[0] - b.left - b.width / 2, p[1] - b.top - b.height * 0.35); await new Promise(r => setTimeout(r, 250)); return g(); }, [n, x, y]);
    const tap = async (n, x, y) => { const [a, b] = await at(n, x, y); await (phone ? page.touchscreen.tap(a, b) : page.mouse.click(a, b)); };
    const marks = () => page.evaluate(() => [...document.querySelectorAll('.pdr-page[data-p="1"] .pde-fm')].map(x => { const r = x.getBoundingClientRect(), p = x.closest(".pdr-page").getBoundingClientRect(); return [Math.round((r.left - p.left) / p.width * 612), Math.round(792 - (r.bottom - p.top) / p.height * 792), Math.round(r.width / p.width * 612)]; }));
    const edit = async id => { await K.open(id); await K.ready(); await press("#pdeBtn"); await page.waitForSelector(".pde-tools"); await page.waitForFunction(() => window.__sbProStudy.pde().on && window.PDFLib); };
    const tool = async id => { const s = `.pde-tools > .pde-tool[data-id="${id}"]`; if (await page.locator(s).count()) return press(s); await press('[data-act="pde-more"]'); await press(`.pde-menu .pde-mi[data-id="${id}"]`); };

    /* Find: in the reader, then in Edit, with Replace */
    await K.open("essay"); await K.ready(); if (phone) await press(`[data-act="pde-dlmenu"]`); await press(phone ? `.pdr-dlmenu [data-act="pde-rfind"]` : "#pdeFindBtn"); await page.waitForSelector("#pdrFindQ");
    const rfind = async (q, re) => { await page.fill("#pdrFindQ", q); await page.waitForFunction(re => new RegExp(re).test(document.querySelector("#pdrFindN").textContent), re.source); };
    await rfind("precise details about", /1 of 1/); await rfind("wear goggles and closed", /1 of 1/); await rfind("measurement", /1 of 1/); await rfind("isn't empty", /1 of 1/);
    let m = await marks(); ok(m.length === 1 || m.length === 2, "the reader finds phrases over two lines, with bold in them, and words broken by a hyphen: " + JSON.stringify(m));
    await rfind("zzz", /No matches/); await rfind("measurement", /1 of 1/); await page.waitForTimeout(200); m = await marks(); ok(m.length === 2 && Math.abs(m[0][0] - 128) < 12 && Math.abs(m[1][0] - 71) < 4 && m[1][1] < m[0][1], "both halves of the broken word are marked, each on its line: " + JSON.stringify(m)); await K.shot("find-two-lines");
    // what you type is shown where it is, from the page you're on
    const cur = () => page.evaluate(() => window.__sbProStudy.reader().cur), seen = () => page.evaluate(() => { const c = document.querySelector(".pde-fm.cur"), bar = document.querySelector(".pde-rfind").getBoundingClientRect(), b = document.querySelector("#pdrPages").getBoundingClientRect(); if (!c) return false; const r = c.getBoundingClientRect(); return r.top >= (r.right > bar.left ? bar.bottom : b.top) && r.bottom <= b.bottom; });
    await rfind("page 5", /1 of 1/); await page.waitForTimeout(700); ok(await cur() === 5 && await seen(), "typing in Find goes to the page with the words, and they're in view: page " + await cur() + " " + await page.evaluate(() => { const g = q => { const e = document.querySelector(q); if (!e) return q + " none"; const r = e.getBoundingClientRect(); return q + " " + [r.left, r.top, r.right, r.bottom].map(Math.round); }; return [g(".pde-fm.cur"), g(".pde-rfind"), g("#pdrPages")].join("; "); }));
    await page.fill("#pdrFindQ", ""); await rfind("page", /^\d+ of \d+/); await page.waitForTimeout(600); const p5 = await cur(); await rfind("page 2", /1 of 1/); await page.waitForTimeout(600); ok(p5 === 5 && await cur() === 2, `it starts from the page you're on, not from page 1 (page ${p5}, then ${await cur()})`);
    await press('.pde-rfind [data-act="pde-rfind"]');
    await edit("essay"); await tool("find"); await page.waitForSelector("#pdeFindQ");
    const find = async (q, r, re) => { await page.fill("#pdeFindQ", q); await page.fill("#pdeFindR", r); await page.waitForFunction(re => new RegExp(re).test(document.querySelector("#pdeFindN").textContent), re.source); };
    await find("measurement", "result", /1 match/); await press('[data-act="pde-find-all"]'); await page.waitForFunction(() => (state.files.essay.pe || []).length === 2); let e = await pe("essay");
    ok(e.map(x => x.t).join("|") === "Write the result|in your notebook.", "Replace puts the new word in where the broken one started, and takes the rest off the next line: " + e.map(x => x.t).join("|"));
    await find("goggles and closed", "gloves and open", /1 match/); await press('[data-act="pde-find-all"]'); await page.waitForFunction(() => (state.files.essay.pe || []).length >= 4); e = await pe("essay");
    ok(gap(e.slice(2).map(x => x.t).join(" ")) === "gloves and open shoes.", "and one that is part bold: " + JSON.stringify(e.slice(2).map(x => x.t)));
    await page.fill("#pdeFindQ", "gloves and open shoes"); await page.waitForFunction(() => /1 match/.test(document.querySelector("#pdeFindN").textContent)); ok(true, "what was just replaced is found again, across the two changed lines"); await K.shot("find-replaced");

    /* Keys while typing, one line, and saving */
    await edit("two"); await page.waitForTimeout(300); await tap(1, 200, 648 + 3); await page.waitForFunction(() => window.__sbProStudy.pde().ed); let s = await st();
    ok(s.k === "p" && s.t.replace(/\s+/g, " ") === P1, "the whole paragraph opens, past a line that ends with a period: " + String(s.t).slice(-60)); await K.shot("paragraph");
    ok(await page.locator('.pde-bar [data-act="pde-line"]').isVisible(), "Edit One Line is offered before anything's typed");
    const caret = () => page.evaluate(() => { const t = document.querySelector(".pde-e.editing .pde-t"), r = getSelection().getRangeAt(0), q = document.createRange(); q.selectNodeContents(t); q.setEnd(r.endContainer, r.endOffset); return q.toString().length; });
    await page.evaluate(() => { const t = document.querySelector(".pde-e.editing .pde-t"), w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT).nextNode(), r = document.createRange(); r.setStart(w, 2); r.collapse(true); const q = getSelection(); q.removeAllRanges(); q.addRange(r); });
    await page.keyboard.type(" surely"); ok(!(await page.locator('.pde-bar [data-act="pde-line"]').isVisible()), "and not after, so what's typed can't be thrown away with it");
    const c0 = await caret(); await page.keyboard.press("Control+b"); await page.waitForTimeout(150); ok((await page.evaluate(() => window.__sbProStudy.pde().ed.e.b)) === 1 && (await caret()) === c0, "Ctrl+B makes it bold, and the caret stays put"); await page.keyboard.press("Control+b");
    await page.keyboard.press("Control+i"); await page.waitForTimeout(100); ok((await page.evaluate(() => window.__sbProStudy.pde().ed.e.i)) === 1, "Ctrl+I makes it italic"); await page.keyboard.press("Control+i");
    await page.keyboard.press("Control+s"); await K.ask(/Save Your Edits/); e = await pe("two"); ok(e.length === 1 && /^It surely is worth/.test(e[0].t), "Ctrl+S finishes what's being typed and saves"); await press("#askDlg .primary"); await K.waitRev("two", 2); await page.waitForTimeout(400);
    const saved = (await read(await K.bytes("two"))).pages[0].text || (await read(await K.bytes("two"))).pages[0].items.map(x => x.s).join(" "); ok(/It surely is worth/.test(gap(saved)) && /small his own plans have become/.test(gap(saved)) && gap(saved).split("It surely").length === 2, "it's in the saved file once");

    /* Print */
    await page.evaluate(() => { window.__prints = 0; window.print = () => { window.__prints++; }; });
    await K.open("essay"); await K.ready(); if (phone) { await press(`[data-act="pde-dlmenu"]`); await K.shot("more-menu"); await press(`.pdr-dlmenu [data-act="pde-print"]`); } else await page.keyboard.press("Control+p"); await page.waitForSelector('[data-act="pde-print-go"]'); await K.shot("print");
    await page.fill("#pdePrSome", "40"); await press('[data-act="pde-print-go"]'); ok(/This PDF has 6/.test(await page.textContent("#pdePrMsg")), "a page that isn't there is asked about");
    await page.fill("#pdePrSome", "1, 3-4"); await press('[data-act="pde-print-go"]'); await page.waitForFunction(() => window.__prints === 1);
    // (what's new on a page fades in, and on paper that would print it before it can be seen)
    ok(await page.evaluate(() => [...document.querySelectorAll("#sbPrint, #sbPrint *")].every(x => !x.classList.contains("sm-in"))), "nothing on the paper fades in");
    const pr = await page.evaluate(() => ({n: document.querySelectorAll("#sbPrint .pp-sheet img").length, done: [...document.querySelectorAll("#sbPrint img")].every(i => i.complete && i.naturalWidth > 2000), css: document.getElementById("sbPrintPage").textContent, on: document.body.classList.contains("sb-printing")}));
    ok(pr.n === 3 && pr.done && /size:letter;margin:0/.test(pr.css) && pr.on, "three sharp pages go to the printer, with no extra margin: " + JSON.stringify(pr));
    if (!phone) { const out = await page.pdf({preferCSSPageSize: true}), d = await L.PDFDocument.load(out), z = d.getPage(0).getSize(); if (process.env.PDE_SHOTS) require("fs").writeFileSync(process.env.PDE_SHOTS + "/printed.pdf", out); ok(d.getPageCount() === 3 && out.length > 20000 && Math.round(z.width) === 612 && Math.round(z.height) === 792, `the paper: ${d.getPageCount()} letter pages, and not blank ones (${out.length} bytes)`); }
    await page.waitForFunction(() => !document.body.classList.contains("sb-printing")); ok(await page.evaluate(() => window.__sbProStudy.dlg().open), "the reader is still open after");
  });
})().catch(e => { console.error("FAIL:", e && e.stack || e); process.exit(1); });
