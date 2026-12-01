// node tests/note-toolbar.e2e.js
// The formatting toolbar (B, I, S, H, x², x₂, Equation) while typing in a note. On a computer, a note near the board's corner no longer
// puts it over the zoom control. On a phone the note is a sheet in the top layer: the toolbar used to be drawn under it, out of sight;
// it now floats just above the sheet, on top, and its buttons work.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp");
const root = path.join(__dirname, "..");
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const mime = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css"};
  res.writeHead(200, {"content-type": mime[path.extname(f)] || "application/octet-stream"});
  if (p === "/index.html") { res.end(csp.apply(fs.readFileSync(f, "utf8"))); return; }
  fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const SEED = {v: 2, updated: 1, tasks: [], files: [], settings: {}, courses: [], decks: [], notes: [{id: "n1", text: "Ask about the final", color: "yellow", x: 0, y: 0, z: 1, rot: 0, created: 1}, {id: "n2", text: "Second", color: "blue", x: 300, y: 200, z: 2, rot: 0, created: 2}]};
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  try {
    for (const [w, h, mob] of [[1280, 820, false], [390, 844, true]]) {
      const ctx = await browser.newContext({viewport: {width: w, height: h}, isMobile: mob, hasTouch: mob, serviceWorkers: "block"});
      await ctx.addInitScript(seed => { window.__SB_TEST = true; try { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "1"); } catch (e) {} }, SEED);
      const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
      await page.goto(base); await page.waitForFunction(() => window.__sbSync); await page.waitForTimeout(800);
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
      await page.click('nav.tabs [data-tab="notes"]'); await page.waitForTimeout(800);
      const nb = await (await page.$('.note[data-note="n1"]')).boundingBox();
      await page.mouse.click(nb.x + nb.width / 2, nb.y + nb.height / 2); await page.waitForTimeout(700);
      const tb = await (await page.$("#noteText")).boundingBox();
      await page.mouse.click(tb.x + tb.width / 2, tb.y + tb.height / 2); await page.waitForTimeout(1100);
      const r = await page.evaluate(() => { const b = document.querySelector(".rb-bar"), c = b.getBoundingClientRect(), at = document.elementFromPoint(c.left + 20, c.top + c.height / 2);
        const hit = [...document.querySelectorAll("#view .nb-zoom, #view .nb-targets, #view .nb-max")].filter(z => { const q = z.getBoundingClientRect(); return q.width && c.left < q.right && q.left < c.right && c.top < q.bottom && q.top < c.bottom; }).map(z => z.className);
        const s = document.querySelector(".note.editing"), f = document.getElementById("noteText").getBoundingClientRect();
        return {shown: !b.hidden && b.contains(at), hit, coversText: c.top < f.bottom && f.top < c.bottom, top: Math.round(c.bottom), sheetTop: Math.round(s.getBoundingClientRect().top), sheet: s.classList.contains("n-sheet")}; });
      ok(r.shown, `${w}px: the toolbar shows on top while typing in a note`);
      ok(!r.coversText, `${w}px: it doesn't cover the text`);
      if (!mob) ok(!r.hit.length, `${w}px: a note in the board's corner doesn't put it over the zoom control (${r.hit.join(",")})`);
      else ok(r.sheet && r.top <= r.sheetTop, `${w}px: on a phone it floats just above the note's sheet (${r.top} ≤ ${r.sheetTop})`);
      await page.evaluate(() => { const t = document.getElementById("noteText"); t.focus(); t.setSelectionRange(0, 3); });
      const bb = await page.locator(".rb-bar [data-rb=b]").boundingBox(); await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.waitForTimeout(300);
      ok(await page.evaluate(() => !!document.querySelector(".note.editing") && document.getElementById("noteText").value.startsWith("**Ask**")), `${w}px: Bold works and the note stays open`);
      ok(!errs.length, "no page errors: " + errs.join(" | "));
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(`\nnote-toolbar.e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
