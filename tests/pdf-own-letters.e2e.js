// node tests/pdf-own-letters.e2e.js   (SHOTS=<folder> saves pictures; PDF_OUT=<folder> the saved PDF)
// Editing a line keeps its look: a PDF as Chrome writes it, whose one bold font is cut into several unnamed pieces (Type 3), is typed in
// and saved in its own letters, at the same size and width, not in plain Helvetica
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const L = require("pdf-lib"), root = path.join(__dirname, ".."), SHOTS = process.env.SHOTS || "";
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const mime = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".woff2": "font/woff2"};
  res.writeHead(200, {"content-type": mime[path.extname(f)] || "application/octet-stream"});
  res.end(/^\/bundle\/[^/]+\.js$/.test(p) ? fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;") : fs.readFileSync(f));
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const N = L.PDFName.of, HEAD = "4. Enrichment for when the kitten is alone";
// letters made of a stem and a bar, thick (bold) or thin, each with its own width; every font piece has a third of them
async function chromeLike(){
  const d = await L.PDFDocument.create(), ctx = d.context, page = d.addPage([612, 792]), fonts = {}, pieces = {};
  const chars = " abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:-";
  for (const [style, thick] of [["Bold", 300], ["Regular", 130]]) for (let m = 0; m < 3; m++) {
    const procs = {}, diff = [], widths = [], map = [], res = (style === "Bold" ? "B" : "R") + m;
    [...chars].forEach((ch, i) => { if (i % 3 !== m) return; const code = widths.length, w = ch === " " ? 500 : 900 + (i * 37) % 400, name = "g" + i;
      procs[name] = ctx.register(ctx.flateStream(ch === " " ? `${w} 0 0 0 0 0 d1` : `${w} 0 100 -1400 ${w - 60} 0 d1\n100 0 m ${100 + thick} 0 l ${100 + thick} -1400 l 100 -1400 l h f\n100 ${-700 - (i % 5) * 120} ${w - 160} ${-thick} re f`));
      diff.push(N(name)); widths.push(w); map.push(`<${code.toString(16).padStart(2, "0")}> <${ch.charCodeAt(0).toString(16).padStart(4, "0")}>`); (pieces[style] = pieces[style] || {})[ch] = [res, code]; });
    const f = ctx.obj({Type: "Font", Subtype: "Type3", FontBBox: [0, -1500, 1400, 300], FontMatrix: [1 / 2048, 0, 0, -1 / 2048, 0, 0], FirstChar: 0, LastChar: widths.length - 1, Widths: widths, Resources: {}});
    f.set(N("CharProcs"), ctx.obj(procs)); f.set(N("Encoding"), ctx.obj({Type: "Encoding", Differences: [0, ...diff]}));
    f.set(N("ToUnicode"), ctx.register(ctx.flateStream(`/CIDInit /ProcSet findresource begin 12 dict begin begincmap 1 begincodespacerange <00> <FF> endcodespacerange ${map.length} beginbfchar ${map.join("\n")} endbfchar endcmap end end`)));
    f.set(N("FontDescriptor"), ctx.register(ctx.obj({Type: "FontDescriptor", FontName: "AAAAAA+Inter-" + style, Flags: 4, ItalicAngle: 0, Ascent: 1900, Descent: -400, StemV: 80, CapHeight: 1400})));
    fonts[res] = ctx.register(f);
  }
  const wide = (style, fs, t) => [...t].reduce((n, ch) => { const i = chars.indexOf(ch); return n + (ch === " " ? 500 : 900 + (i * 37) % 400) / 2048 * fs; }, 0);
  const line = (style, fs, x, y, t) => { let s = `BT 1 0 0 1 ${x} ${y} Tm `, cur = ""; for (const ch of t) { const [r, c] = pieces[style][ch]; if (r !== cur) { s += `/${r} ${fs} Tf `; cur = r; } s += `<${c.toString(16).padStart(2, "0")}> Tj `; } return s + "ET\n"; };
  page.node.set(N("Resources"), ctx.obj({Font: fonts}));
  page.node.set(N("Contents"), ctx.register(ctx.flateStream(line("Bold", 17, 72, 600, HEAD) + line("Regular", 11, 72, 560, "Ranked by impact for an intelligent, active, people-oriented breed:")
    + line("Bold", 11, 90, 500, "Never punish.") + line("Regular", 11, 90 + wide("Bold", 11, "Never punish."), 500, " Stress in cats often shows up as scratching, or") + line("Regular", 11, 90, 484, "litter issues that many of their owners then wrongly take for") + line("Regular", 11, 90, 468, "a kind of spite, which it is not."))));
  return [...await d.save()];
}
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/", bytes = process.env.PDF_IN ? [...fs.readFileSync(process.env.PDF_IN)] : await chromeLike();
  const seed = {v: 2, updated: 1, decks: [], notes: [], settings: {}, courses: [], tasks: [], files: [{id: "f1", name: "Kitten.pdf", courseId: "", folderId: "other", kind: "file", taskIds: [], desc: "", url: "", revs: [{assetId: "a1", name: "Kitten.pdf", size: bytes.length, type: "application/pdf", at: 1}]}]};
  const browser = await chromium.launch({executablePath}), errs = [];
  try {
    const ctx = await browser.newContext({viewport: {width: 1100, height: 900}, deviceScaleFactor: 2, serviceWorkers: "block"});
    await ctx.addInitScript(s => { if (localStorage.getItem("coursework:v2")) return; localStorage.setItem("coursework:v2", JSON.stringify(s)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); }, seed);
    const page = await ctx.newPage(); page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if (/pdf letters|OTS|decode downloaded font/i.test(m.text())) errs.push(m.text()); });
    await page.goto(base); await page.waitForFunction(() => window.__sbProStudy && window.SBPDE); await page.waitForTimeout(400);
    await page.evaluate(async b => { await window.__sbProStudy.idbSet("pdf:a1", new Blob([new Uint8Array(b)], {type: "application/pdf"})); window.__made = [];
      window.__sbProStudy.caps.assets = {upload: async (file, o) => { const id = "up-" + (window.__made.length + 1), u = new Uint8Array(await file.arrayBuffer()); window.__made.push(id); await window.__sbProStudy.idbSet("pdf:" + id, new Blob([u])); return {id, sizeBytes: u.length, contentType: o.type}; }}; }, bytes);
    await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "pdr-open"; b.dataset.id = "f1"; document.body.appendChild(b); b.click(); b.remove(); }); await page.waitForSelector(".pdr-page .textLayer span", {timeout: 15000}); await page.waitForTimeout(400); await page.click("#pdeBtn"); await page.waitForSelector(".pde-layer"); await page.waitForTimeout(1200);
    const at = await page.evaluate(async H => { const el = document.querySelector(".pde-layer"), r = el.getBoundingClientRect(), cv = document.querySelector(".pdr-cv").getBoundingClientRect(); const u = new Uint8Array(await (await window.__sbProStudy.idbGet("pdf:a1")).arrayBuffer()), d = await window.pdfjsLib.getDocument({data: u}).promise, pg = await d.getPage(1), its = (await pg.getTextContent()).items; const i0 = its.findIndex(i => i.str.startsWith("4") || i.str.startsWith(H)), a = its[i0]; const y = a.transform[5]; const same = its.filter(i => Math.abs(i.transform[5] - y) < 2 && i.str.trim()); const k = cv.width / pg.view[2]; const end = Math.max(...same.map(i => i.transform[4] + i.width)); return {k, x: cv.left + a.transform[4] * k, w: (end - a.transform[4]) * k, y: cv.top + (pg.view[3] - y) * k}; }, HEAD);
    const clip = {x: at.x - 8, y: at.y - 26, width: at.w + 40, height: 38};
    // how dark the line is and how far it reaches, from a picture of it
    const ink = async name => { const png = await page.screenshot({clip, caret: "hide"}); if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); fs.writeFileSync(path.join(SHOTS, name + ".png"), png); }
      return page.evaluate(async b => { const im = await createImageBitmap(await (await fetch("data:image/png;base64," + b)).blob()), c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const x = c.getContext("2d"); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0, lo = 1e9, hi = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 60 && d[i + 1] < 60 && d[i + 2] < 60) { n++; const q = i / 4 % c.width; if (q < lo) lo = q; if (q > hi) hi = q; } return {n, lo, hi}; }, png.toString("base64")); };
    const was = await ink("1-page");
    await page.mouse.click(at.x + at.w / 2, at.y - 5); await page.waitForSelector(".pde-e.editing .pde-t"); await page.waitForTimeout(600);
    const look = await page.evaluate(() => { const t = document.querySelector(".pde-e.editing .pde-t"), s = getComputedStyle(t); return {t: t.textContent, fam: s.fontFamily, w: s.fontWeight, tr: s.transform, size: s.fontSize}; });
    const now = await ink("2-tapped");
    ok(look.t === HEAD && /pdeG-/.test(look.fam) && look.w === "700", `a tapped heading is typed in with the PDF's own letters: ${look.fam.slice(0, 30)} ${look.w} ${look.size}`);
    ok(look.tr === "none" || Math.abs(parseFloat(look.tr.slice(7)) - 1) < 0.02, "and isn't stretched or squeezed: " + look.tr);
    ok(Math.abs(now.n / was.n - 1) < 0.12 && Math.abs(now.hi - was.hi) <= 8 && Math.abs(now.lo - was.lo) <= 4, `it's as bold and as wide as on the page: ${JSON.stringify(was)} -> ${JSON.stringify(now)}`);
    // changed and saved
    await page.keyboard.press("End"); for (let k = 0; k < 5; k++) await page.keyboard.press("Backspace"); await page.keyboard.type("bored"); await page.waitForTimeout(300); await ink("3-typed");
    await page.evaluate(() => document.activeElement.blur()); await page.waitForTimeout(500);
    const kept = await page.evaluate(() => { const t = document.querySelector(".pde-layer .pde-e.k-t .pde-t, .pde-layer .pde-e.k-p .pde-t"); return t && {t: t.textContent, fam: getComputedStyle(t).fontFamily, w: getComputedStyle(t).fontWeight}; });
    ok(kept && /is bored$/.test(kept.t) && /pdeG-/.test(kept.fam) && kept.w === "700", "after typing it still looks the same: " + JSON.stringify(kept));
    // a bullet that starts with bold words, over three lines: one paragraph, its bold words bold while it's typed in
    if (!process.env.PDF_IN) {
      await page.keyboard.press("Escape"); await page.mouse.click(at.x + 60, at.y + 100 * at.k - 4); await page.waitForSelector(".pde-e.k-p.editing .pde-t"); await page.waitForTimeout(500);
      const faces = () => page.evaluate(() => { const t = document.querySelector(".pde-e.k-p .pde-t"), w = document.createTreeWalker(t, 4), o = {}; let x; while ((x = w.nextNode())) { const k = getComputedStyle(x.parentElement).fontWeight; o[k] = (o[k] || "") + x.data; } return o; });
      const f0 = await faces(); ok(/^Neverpunish\.$/.test((f0[700] || "").replace(/\s/g, "")) && /which it is not\.$/.test(f0[400]), "a bullet's bold words are bold in the box: " + JSON.stringify(f0));
      await page.keyboard.press("Control+Home"); for (let k = 0; k < 5; k++) await page.keyboard.press("ArrowRight"); await page.keyboard.type(" ever"); await page.keyboard.press("Control+End"); await page.keyboard.type(" Be kind."); await page.waitForTimeout(300);
      await page.evaluate(() => document.activeElement.blur()); await page.waitForTimeout(500);
      const f1 = await faces(); ok(/^Nevereverpunish\.$/.test((f1[700] || "").replace(/\s/g, "")) && /it is not\. Be kind\.$/.test(f1[400].trim()), "words typed among them are bold too, and the end is plain: " + JSON.stringify(f1));
    }
    await page.click('[data-act="pde-save"]'); await page.waitForSelector("#askDlg[open] #askYes"); await page.click("#askDlg #askYes"); await page.waitForFunction(() => window.__made.length > 0, null, {timeout: 20000});
    const out = await page.evaluate(async () => { const b = new Uint8Array(await (await window.__sbProStudy.idbGet("pdf:" + window.__made[0])).arrayBuffer()), d = await window.pdfjsLib.getDocument({data: b.slice(), fontExtraProperties: true}).promise, pg = await d.getPage(1); await pg.getOperatorList(); const its = (await pg.getTextContent()).items.filter(i => i.str.trim()); const y = its.filter(i => /bo|red/.test(i.str)).map(i => i.transform[5]); return {all: its.map(i => i.str).join(""), fonts: [...new Set(its.map(i => pg.commonObjs.get(i.fontName).name))], bytes: [...b]}; });
    if (process.env.PDF_OUT) { fs.mkdirSync(process.env.PDF_OUT, {recursive: true}); fs.writeFileSync(path.join(process.env.PDF_OUT, "own-letters.pdf"), Buffer.from(out.bytes)); }
    ok(/kitten *is *bored/.test(out.all) && !/alone/.test(out.all), "the saved PDF has the new words as text: " + out.all.slice(0, 60));
    ok(out.fonts.length && out.fonts.every(f => /Inter-(Bold|Regular)$/.test(f)), "in the PDF's own fonts, no Helvetica: " + out.fonts.join(", "));
    ok(!errs.length, "no errors " + errs.join(" | "));
    console.log(`\npdf-own-letters: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
