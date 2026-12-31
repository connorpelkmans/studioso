// node tests/pdf-panel-kb.e2e.js   (PDE_SHOTS=<folder> also saves screenshots)
// Phones: typing in one of the PDF reader's panels (Pull Out a Reading, Header and Page Numbers, Add a Link...). The panel gets
// everything between the status bar and the keyboard: the title and tool bars step aside, and come back with the keyboard closed
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const L = require("pdf-lib");
const root = path.join(__dirname, ".."), SHOTS = process.env.PDE_SHOTS || "";
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const mime = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".woff2": "font/woff2"};
  res.writeHead(200, {"content-type": mime[path.extname(f)] || "application/octet-stream"});
  res.end(/^\/bundle\/[^/]+\.js$/.test(p) ? fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;") : fs.readFileSync(f));
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const d = await L.PDFDocument.create(), font = await d.embedFont(L.StandardFonts.Helvetica);
  for (let i = 1; i <= 4; i++) d.addPage([612, 792]).drawText(`Sheet ${i}: caring for your kitten`, {x: 72, y: 700, size: 20, font});
  const pdf = [...await d.save()];
  const seed = {v: 2, updated: 1, decks: [], notes: [], settings: {}, courses: [{id: "c1", name: "Biology", code: "BIO101", color: "#3B6FE0"}], tasks: [],
    files: [{id: "f1", name: "Kitten.pdf", courseId: "c1", folderId: "other", kind: "file", taskIds: [], desc: "", url: "", revs: [{assetId: "a1", name: "Kitten.pdf", size: pdf.length, type: "application/pdf", at: 1}]}]};
  const browser = await chromium.launch({executablePath}); const errs = [];
  try {
    for (const [w, h, kb] of [[390, 844, 336], [320, 568, 253]]) {
      const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, deviceScaleFactor: SHOTS ? 2 : 1, serviceWorkers: "block"});
      await ctx.addInitScript(s => { if (localStorage.getItem("coursework:v2")) return; localStorage.setItem("coursework:v2", JSON.stringify(s)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:pdrView", "page"); }, seed);
      const page = await ctx.newPage(); page.on("pageerror", e => errs.push(e.message));
      await page.goto(base); await page.waitForFunction(() => window.__sbProStudy && window.SBPDE); await page.waitForTimeout(400);
      await page.evaluate(b => window.__sbProStudy.idbSet("pdf:a1", new Blob([new Uint8Array(b)], {type: "application/pdf"})), pdf);
      const keyboard = up => page.evaluate(([up, kb]) => { const s = document.documentElement; s.style.setProperty("--kb-h", (up ? kb : 0) + "px"); s.style.setProperty("--vv-h", innerHeight - (up ? kb : 0) + "px"); s.classList.toggle("kb-open", up); }, [up, kb]);
      const look = () => page.evaluate(kb => {
        const q = s => document.querySelector(s), r = e => e.getBoundingClientRect(), P = q(".pde-panel"), b = r(q(".pde-panel .pde-pb")), f = r(q(".pde-panel .pde-pf")), a = r(document.activeElement), end = innerHeight - kb;
        const btns = [...P.querySelectorAll(".pde-pf .btn")].filter(x => x.offsetWidth).map(r);
        return {top: Math.round(r(P).top), sheetEnd: Math.round(r(q(".pdr-main")).bottom), end, body: Math.round(b.height), scroll: q(".pde-panel .pde-pb").scrollHeight, a: [Math.round(a.top - b.top), Math.round(b.bottom - a.bottom)],
          foot: Math.round(f.bottom), btnsIn: btns.length > 0 && btns.every(x => x.top >= f.top - 1 && x.bottom <= f.bottom + 1), bars: [...document.querySelectorAll(".pdr-sheet > :not(.pdr-main)")].filter(x => x.offsetHeight).length}; }, kb);
      for (const [tool, title] of [["split", "Pull Out a Reading"], ["header", "Header and Page Numbers"], ["watermark", "Watermark"]]) {
        await page.evaluate(t => SBPDE.openTool("f1", t), tool);
        await page.waitForSelector(".pde-panel .pde-pb input:not([type=radio]):not([type=checkbox])", {timeout: 20000}); await page.waitForTimeout(400);
        await page.locator(".pde-panel .pde-pb input:not([type=radio]):not([type=checkbox]):not([type=range]):not([type=color])").first().focus();
        await keyboard(true); await page.waitForTimeout(700);
        const k = await look();
        if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await page.screenshot({path: path.join(SHOTS, `kb-${w}-${tool}.png`)}); }
        ok(k.bars === 0 && Math.abs(k.sheetEnd - k.end) <= 1, `${w}px, ${title}: only the panel is left, and it reaches the keyboard: ` + JSON.stringify(k));
        ok(k.body >= Math.min(k.scroll, w < 380 ? 150 : 300) && k.a[0] >= 0 && k.a[1] >= 0, `${w}px, ${title}: room to scroll, with the box being typed in all in view`);
        ok(k.btnsIn && k.foot <= k.end + 1, `${w}px, ${title}: its buttons sit whole, above the keyboard`);
        await keyboard(false); await page.waitForTimeout(500);
        ok((await look()).bars >= 2, `${w}px, ${title}: the bars come back when the keyboard closes`);
        await page.evaluate(() => SBPDE.closePanel()); await page.waitForTimeout(200);
      }
      await ctx.close();
    }
    ok(!errs.length, "no errors " + errs.join(" | "));
    console.log(`\npdf-panel-kb: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
