// node tests/pdf-pullout-flow.e2e.js   (PDF_OUT=<folder> also saves the readings it makes)
// Pull Out a Reading, when the part starts partway down a page: it moves up to the top of the page and the next page's lines follow
// on, as real text, with links moved along; a heading is never left alone at the foot of a page; page numbers don't land mid-text
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const L = require("pdf-lib"), root = path.join(__dirname, ".."), OUT = process.env.PDF_OUT || "";
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const mime = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".woff2": "font/woff2"};
  res.writeHead(200, {"content-type": mime[path.extname(f)] || "application/octet-stream"});
  res.end(/^\/bundle\/[^/]+\.js$/.test(p) ? fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;") : fs.readFileSync(f));
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const N = L.PDFName.of;
// a handout: section 2's heading is the last line of page 1. Each page calls a different font F1 (many real PDFs do)
async function kitten(){
  const d = await L.PDFDocument.create(), h = await d.embedFont(L.StandardFonts.Helvetica), b = await d.embedFont(L.StandardFonts.HelveticaBold), t = await d.embedFont(L.StandardFonts.TimesRoman);
  const page = (fonts, lines, k) => { const p = d.addPage([612, 792]); let ops = ""; for (const [f, size, x, y, s] of lines.concat([["F1", 9, 300, 30, String(k)]])) ops += `BT /${f} ${size} Tf ${x} ${y} Td (${s}) Tj ET\n`;
    p.node.set(N("Resources"), d.context.obj({Font: fonts})); p.node.set(N("Contents"), d.context.register(d.context.flateStream(ops))); return p; };
  const body = (from, count, y0, f, tag) => Array.from({length: count}, (_, k) => [f, 11, 72, y0 - k * 18, `${tag} line ${from + k} about looking after a kitten at home.`]);
  page({F1: h.ref, F2: b.ref}, [["F2", 16, 72, 730, "1. Before you begin"], ...body(1, 32, 700, "F1", "Intro"), ["F2", 16, 72, 84, "2. The transition to nursing school"]], 1);
  const p2 = page({F1: t.ref, F2: b.ref}, [...body(1, 20, 730, "F1", "Transition"), ["F2", 16, 72, 350, "3. Daily foundations"], ...body(1, 12, 320, "F1", "Daily")], 2);
  p2.node.set(N("Annots"), d.context.obj([d.context.register(d.context.obj({Type: "Annot", Subtype: "Link", Rect: [72, 728, 300, 742], Border: [0, 0, 0], A: {S: "URI", URI: L.PDFString.of("https://example.com/")}}))]));
  page({F1: h.ref, F2: b.ref}, [...body(13, 30, 730, "F1", "Daily"), ["F2", 16, 72, 170, "4. The end"]], 3);
  return [...await d.save()];
}
// two columns
async function columns(){
  const d = await L.PDFDocument.create(), h = await d.embedFont(L.StandardFonts.Helvetica);
  for (let k = 1; k <= 2; k++) { const p = d.addPage([612, 792]); for (let j = 0; j < 36; j++) for (const [x, c] of [[60, "Left"], [326, "Right"]]) p.drawText(`${c} ${k}.${j + 1} words of a paper in columns`, {x, y: 730 - j * 18, size: 11, font: h}); }
  return [...await d.save()];
}
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const docs = {a1: await kitten(), a2: await columns()}, file = (id, a, name) => ({id, name, courseId: "", folderId: "other", kind: "file", taskIds: [], desc: "", url: "", revs: [{assetId: a, name, size: docs[a].length, type: "application/pdf", at: 1}]});
  const seed = {v: 2, updated: 1, decks: [], notes: [], settings: {}, courses: [], tasks: [], files: [file("f1", "a1", "Kitten.pdf"), file("f2", "a2", "Columns.pdf")]};
  const browser = await chromium.launch({executablePath}); const errs = [];
  try {
    const ctx = await browser.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: "block"});
    await ctx.addInitScript(s => { if (localStorage.getItem("coursework:v2")) return; localStorage.setItem("coursework:v2", JSON.stringify(s)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); }, seed);
    const page = await ctx.newPage(); page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if (/reading: move up/.test(m.text())) errs.push(m.text()); });
    await page.goto(base); await page.waitForFunction(() => window.__sbProStudy && window.SBPDE); await page.waitForTimeout(400);
    await page.evaluate(async docs => { for (const k in docs) await window.__sbProStudy.idbSet("pdf:" + k, new Blob([new Uint8Array(docs[k])], {type: "application/pdf"}));
      window.__made = []; window.__sbProStudy.caps.assets = {upload: async (file, o) => { const id = "up-" + (window.__made.length + 1), b = new Uint8Array(await file.arrayBuffer()); window.__made.push(id); await window.__sbProStudy.idbSet("pdf:" + id, new Blob([b])); return {id, sizeBytes: b.length, contentType: o.type}; }}; }, docs);
    const pull = async (fid, from, to, name) => {
      const had = await page.evaluate(() => window.__made.length);
      await page.evaluate(f => SBPDE.openTool(f, "split"), fid); await page.waitForSelector("#pdeSpQ", {timeout: 20000}); await page.waitForFunction(() => !document.querySelector("#pdeSpChMsg .ai-spin"));
      await page.click('input[name="pdeSpHow"][value="txt"]'); await page.fill("#pdeSpTa", from); await page.fill("#pdeSpTb", to); await page.waitForTimeout(700);
      await page.click('[data-act="pde-sp-go"]'); await page.waitForFunction(h => window.__made.length > h, had, {timeout: 30000}); await page.waitForTimeout(300);
      const r = await page.evaluate(async () => { const b = new Uint8Array(await (await window.__sbProStudy.idbGet("pdf:" + window.__made[window.__made.length - 1])).arrayBuffer()), d = await window.pdfjsLib.getDocument({data: b.slice()}).promise, pages = [];
        for (let p = 1; p <= d.numPages; p++) { const pg = await d.getPage(p), it = (await pg.getTextContent()).items.filter(i => i.str.trim()); pages.push({h: pg.view[3], lines: it.map(i => ({t: i.str, y: Math.round(i.transform[5]), f: i.fontName})), fonts: new Set(it.map(i => i.fontName)).size, links: (await pg.getAnnotations()).filter(a => a.url).map(a => a.rect.map(Math.round))}); }
        return {pages, bytes: [...b]}; });
      if (OUT) { fs.mkdirSync(OUT, {recursive: true}); fs.writeFileSync(path.join(OUT, name + ".pdf"), Buffer.from(r.bytes)); }
      await page.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); }); await page.waitForTimeout(200);
      return r.pages;
    };
    const all = ps => ps.flatMap(p => p.lines.map(l => l.t));
    // sections 2 and 3's first lines: fit on one page
    const A = await pull("f1", "2. The transition to nursing school", "Daily line 12 about looking after a kitten at home.", "short");
    ok(A.length === 1 && A[0].lines[0].t === "2. The transition to nursing school" && A[0].lines[0].y > 700, `the part that began at the foot of page 1 is at the top of the new page (${A[0].lines[0].y} of 792), and it's one page`);
    const gap = A[0].lines[0].y - A[0].lines[1].y; ok(/^Transition line 1 /.test(A[0].lines[1].t) && gap >= 16 && gap <= 45, `the next page's words follow right under the heading (${gap} points below)`);
    ok(all(A).length === 34 && new Set(all(A)).size === 34 && !all(A).some(t => /Intro|^\d+$/.test(t)), "every line once, in real text; nothing from before it, and no page number in the middle");
    ok(A[0].lines.every((l, i, a) => !i || l.y < a[i - 1].y), "the lines are in order down the page");
    ok(A[0].links.length === 1 && Math.abs(A[0].links[0][1] - (A[0].lines[1].y - 2)) <= 2, "a link moves with its line: " + JSON.stringify(A[0].links));
    // to the end of page 3: two and a bit pages of lines
    const B = await pull("f1", "2. The transition to nursing school", "4. The end", "long");
    ok(B.length === 2 && all(B).length === 65 && new Set(all(B)).size === 65, `a longer part fills page after page: ${B.map(p => p.lines.length).join(" + ")} lines`);
    ok(B[1].lines[0].y > 700 && B[0].lines[B[0].lines.length - 1].y < 110, "with no gap at the foot of the first page or the top of the second");
    ok(B.some(p => p.fonts >= 2), "fonts that share a name between pages stay their own");
    // a heading that would be the last line on its page goes over with its text (section 1 from line 5 pushes it down)
    const C = await pull("f1", "Intro line 12 about looking", "Daily line 30 about looking after a kitten at home.", "heads");
    ok(C.every(p => !/^\d\. /.test(p.lines[p.lines.length - 1].t)), "no page ends on a heading: " + C.map(p => p.lines[p.lines.length - 1].t.slice(0, 22)).join(" | "));
    // a paper in columns: down the left one, then the right one, page after page, with every line there once
    const D = await pull("f2", "Left 1.20 words", "Right 2.36 words of a paper in columns", "columns"), want = [["Left 1", 20], ["Right 1", 1], ["Left 2", 1], ["Right 2", 1]].flatMap(([c, k]) => Array.from({length: 37 - k}, (_, j) => `${c}.${k + j} words of a paper in columns`));
    ok(D[0].lines[0].y > 700 && all(D).join("|") === want.join("|"), `a paper in columns: moved up (${D[0].lines[0].y}) and read down each column, all ${want.length} lines once (${all(D).length})`);
    const D1 = await pull("f2", "Left 1.20 words", "Right 1.4 words of a paper in columns", "columns-short");
    ok(all(D1).length === 21 && /^Left 1\.20 /.test(all(D1)[0]) && /^Right 1\.4 /.test(all(D1)[20]), `a part that starts low in one column and ends high in the next has its words (${all(D1).length} lines)`);
    // ending at a heading takes its section too, not the heading alone
    const E2 = await pull("f1", "2. The transition to nursing school", "3. Daily foundations", "section");
    ok(/^Daily line 42 /.test(all(E2).pop()) && !all(E2).some(t => /^4\. The end/.test(t)), "“to” a heading goes through its section: ends at " + all(E2).pop().slice(0, 20));
    // asked for in words: a heading with "to" in it, and its numbered sections in the list
    await page.evaluate(() => SBPDE.openTool("f1", "split")); await page.waitForSelector("#pdeSpQ"); await page.waitForFunction(() => !document.querySelector("#pdeSpChMsg .ai-spin"));
    const secs = await page.$$eval("#pdeSpCa option", o => o.map(x => x.textContent.trim()));
    ok(secs.length === 4 && /^2\. The transition/.test(secs[1]), "numbered headings are its sections: " + secs.join(" | "));
    await page.fill("#pdeSpQ", "from The transition to nursing school to Daily foundations"); await page.press("#pdeSpQ", "Enter"); await page.waitForTimeout(900);
    const q = await page.evaluate(() => [document.querySelector("#pdeSpTa").value, document.querySelector("#pdeSpTb").value, document.querySelector("#pdeSpMsg").textContent]);
    ok(q[0] === "The transition to nursing school" && q[1] === "Daily foundations" && !/Couldn/.test(q[2]), "a heading with “to” in it is read whole: " + q.join(" / "));
    ok(!errs.length, "no errors " + errs.join(" | "));
    console.log(`\npdf-pullout-flow: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
