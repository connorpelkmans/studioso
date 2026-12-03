// node tests/ws-head-row.e2e.js (Playwright + Chromium): on phones, Writing Studio's course picker, Library and Zotero sit on one line
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const day = d => { const x = new Date(); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10); };
const SEED = {v: 2, updated: 1, files: [], notes: [], events: [], decks: [], settings: {}, courses: [{id: "c1", name: "English", code: "ENGL 1100", color: "#C9702B", meetings: []}],
  tasks: [{id: "w1", title: "Essay One", due: day(5), courseId: "c1", type: "essay", status: "todo"}]};
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/index.html";
  const browser = await chromium.launch({executablePath});
  try {
    for (const w of [390, 320]) {
      const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: w, height: 760}, hasTouch: true, isMobile: true});
      await ctx.addInitScript(s => { window.__SB_TEST = true; try { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(s)); } catch (e) {} }, SEED);
      const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
      await page.goto(base); await page.waitForFunction(() => window.__sbSync, null, {timeout: 40000}); await page.waitForTimeout(600);
      await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const S = window.__sbSync; S.ui.tab = "courses"; S.ui.courseTab = "writing"; S.render(); });
      await page.waitForSelector('#view .cf-row [data-act="ws-zot"]'); await page.waitForTimeout(300);
      const r = await page.evaluate(() => [".cf-pick", '[data-act="ws-lib"]', '[data-act="ws-zot"]'].map(s => { const b = document.querySelector("#view .cf-row " + s).getBoundingClientRect(); return {t: Math.round(b.top), l: b.left, r: b.right}; }));
      ok(r[0].t === r[1].t && r[1].t === r[2].t, `${w}px: the course picker, Library and Zotero are on one line`);
      ok(r[0].l >= 0 && r[2].r <= w && r[0].r <= r[1].l && r[1].r <= r[2].l, `${w}px: none of them overlap or run off the screen`);
      ok(!errs.length, "no page errors " + errs.join(" | "));
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(`ws-head-row.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
