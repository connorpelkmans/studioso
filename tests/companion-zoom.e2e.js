// node tests/companion-zoom.e2e.js (Playwright + Chromium): pinching the page bigger and smaller, or zooming with Ctrl and +, leaves the
// companion standing where it was on the page. Safari's innerWidth and innerHeight shrink to the part in view while pinched: on a page
// without the Add button it jumped up into that. Also the Focus timer's routine bar: the chosen routine's box stays inside its corners
"use strict";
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
async function run(browser, base, kind, view, tab, sub) {
  const ctx = await browser.newContext({serviceWorkers: "block", viewport: view}), name = `${kind}, ${sub || tab} at ${view.width}`;
  await ctx.addInitScript(safari => {
    window.__SB_TEST = true;
    try { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); } catch (e) {}
    if (!safari) return;
    for (const k of ["innerWidth", "innerHeight"]) { const get = Object.getOwnPropertyDescriptor(window, k).get; Object.defineProperty(window, k, {configurable: true, get() { return Math.round(get.call(window) / visualViewport.scale); }}); }
    visualViewport.addEventListener("resize", () => window.dispatchEvent(new Event("resize")));
  }, kind === "Safari");
  const page = await ctx.newPage(), errs = []; page.on("pageerror", e => errs.push(e.message));
  await page.goto(base); await page.waitForFunction(() => window.__sbApp && document.querySelector("#compFront .cp"), null, {timeout: 40000});
  await page.evaluate(([t, s]) => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const ui = window.__sbApp.ui; ui.tab = t; if (s) ui.courseTab = s; window.__sbApp.render(); }, [tab, sub]);
  const at = () => page.evaluate(() => { const r = document.querySelector("#compFront .cp").getBoundingClientRect(), f = document.getElementById("fab"), b = f && f.getBoundingClientRect(); return [r.left + scrollX, r.top + scrollY, r.width, b ? b.left : 0, b ? b.top : 0].map(Math.round); });
  const rest = async () => { let was = "", same = 0; for (let i = 0; i < 40 && same < 5; i++) { await page.waitForTimeout(250); const k = String(await at()); same = k === was ? same + 1 : 0; was = k; } return at(); };
  await page.waitForTimeout(1200); const home = await rest(), near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 1);
  if (kind === "Ctrl") {
    for (const z of [1.1, 1.25, 1, 0.8, 1]) { await page.setViewportSize({width: Math.round(view.width / z), height: Math.round(view.height / z)}); await page.waitForTimeout(400); const p = await rest(); if (z === 1) ok(near(p, home), `${name}: zoomed and back, it stands where it did: ${p} (${home})`); }
  } else {
    const cdp = await ctx.newCDPSession(page), pinch = async (a, b) => { for (let i = 1; i <= 8; i++) { await cdp.send("Emulation.setPageScaleFactor", {pageScaleFactor: a + (b - a) * i / 8}); await page.waitForTimeout(40); } };
    await pinch(1, 2.4); let far = 0; for (let i = 0; i < 14; i++) { await page.waitForTimeout(200); const p = await at(); if (!near(p, home)) far = p; }
    ok((await page.evaluate(() => visualViewport.scale)) > 2 && !far, `${name}: pinched in, it stays put: ${far || home} (${home})`);
    await page.mouse.move(600, 300); await page.mouse.wheel(260, 180); await page.waitForTimeout(900); const p = await rest(); ok(near(p, home), `${name}: moving about while pinched too: ${p}`);
    await pinch(2.4, 1); for (let i = 0; i < 8; i++) { await page.waitForTimeout(200); const q = await at(); if (!near(q, home)) far = q; } ok(!far, `${name}: and pinched back out: ${far || home}`);
  }
  if (kind === "Ctrl") {
    await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "pomo-open"; document.body.appendChild(b); b.click(); b.remove(); }); await page.waitForSelector(".pr-chips.segb .rt-chip.on");
    const r = await page.evaluate(() => { const o = document.querySelector(".pr-chips.segb"), i = o.querySelector(".rt-chip.on"), a = o.getBoundingClientRect(), b = i.getBoundingClientRect(), R = parseFloat(getComputedStyle(o).borderTopLeftRadius), q = parseFloat(getComputedStyle(i).borderTopLeftRadius);
      // how far the box's rounded corner reaches past the bar's, from the bar's own corner centre
      const cx = Math.min(R, a.height / 2), qq = Math.min(q, b.height / 2), dx = cx - (b.left - a.left + qq), dy = cx - (b.top - a.top + qq); return {R, q, out: Math.hypot(Math.max(0, dx), Math.max(0, dy)) + qq - cx}; });
    ok(r.out <= 0, `${name}: the chosen routine's box stays inside the bar's corners: ` + JSON.stringify(r));
  }
  ok(!errs.length, `${name}: no page errors ${errs.join(" | ")}`); await ctx.close();
}
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/index.html", browser = await chromium.launch({executablePath});
  try {
    const V = {width: 1640, height: 900};
    await Promise.all([run(browser, base, "Safari", V, "courses", "writing"), run(browser, base, "Chrome", V, "courses", "writing"), run(browser, base, "Ctrl", V, "courses", "writing")]);
    await Promise.all([run(browser, base, "Safari", {width: 1240, height: 800}, "board"), run(browser, base, "Safari", {width: 1240, height: 800}, "notes")]);
  } finally { await browser.close(); server.close(); }
  console.log(`companion-zoom.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
