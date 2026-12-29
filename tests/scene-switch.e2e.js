// node tests/scene-switch.e2e.js (Playwright + Chromium): changing the theme in the Style Shop leaves the new one moving. It used to come up
// paused until the page was refreshed: the page behind rests while the Shop's live preview plays, and closing the Shop with the preview
// still open never woke it. Tried the ways people do it (waiting for the preview or not, closing at once or not), on a computer and a phone,
// and the canvases are asked for at the screen's own pixels (within the budget in src/js/20-scenes.js).
"use strict";
const fs = require("fs"), path = require("path"), http = require("http"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp"), ENT = require("./ent-token-fixture"), PS = require("./pack-server");
const root = path.join(__dirname, ".."), FREE = s => s.replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const mime = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".svg": "image/svg+xml"}[path.extname(f)];
  res.writeHead(200, {"content-type": mime || "application/octet-stream"});
  if (p === "/index.html") { res.end(csp.apply(FREE(fs.readFileSync(f, "utf8")))); return; }
  if (p === "/bundle/app.js") { res.end(ENT.patchApp(FREE(fs.readFileSync(f, "utf8")))); return; }
  fs.createReadStream(f).pipe(res);
});

const WAYS = [
  // [what's done, theme, wait before the preview is worn (ms), wait before the Shop is closed (ms)]
  ["waiting for the preview, then closing", "ocean", 2200, 1000],
  ["wearing it at once, closing at once", "sakura", 100, 60],
  ["waiting for the preview, closing at once", "winter", 2200, 40]
];
async function device(browser, base, name, opt) {
  const ctx = await browser.newContext(Object.assign({serviceWorkers: "block"}, opt)); await PS.route(ctx, () => ({kind: "session", ttl: 3600}));
  await ctx.addInitScript(() => {
    try { if (!sessionStorage.getItem("seeded")) { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); sessionStorage.setItem("seeded", "1"); } } catch (e) {}
    // what the page tells the scene's worker: the last "run" says whether it's drawing, a "build" what it draws and how sharp
    window.__say = {on: null, build: null}; const pm = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (m) { if (m && m.t === "run") window.__say.on = !!m.on; if (m && m.t === "build") window.__say.build = {sc: m.sc, W: m.W, H: m.H, k: m.k, d: m.d}; return pm.apply(this, arguments); };
  });
  const page = await ctx.newPage(), errors = []; page.on("pageerror", e => errors.push(String(e && e.message || e)));
  const act = (a, data) => page.evaluate(([a, data]) => { const b = document.createElement("button"); b.dataset.act = a; Object.assign(b.dataset, data || {}); document.body.appendChild(b); b.click(); b.remove(); }, [a, data]);
  await page.goto(base); await page.waitForFunction(() => window.SBMotion && window.SBSCENE, null, {timeout: 40000}); await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
  for (const [how, id, wear, close] of WAYS) {
    await act("shop"); await page.waitForSelector("dialog[open] .sheet.shop"); await act("sbh-try", {kind: "skin", id}); await page.waitForSelector('[data-act="sbh-wear"]', {state: "attached"});
    await page.waitForTimeout(wear); await page.evaluate(() => document.querySelector('[data-act="sbh-wear"]').click()); await page.waitForTimeout(close); await page.keyboard.press("Escape");
    const on = await page.waitForFunction(id => document.documentElement.dataset.skin === id && !document.querySelector("dialog[open]") && SBMotion.live() && !SBSCENE.previewing() && window.__say.on === true && (window.__say.build || {}).sc === id, id, {timeout: 12000}).then(() => true, () => false);
    ok(on, `${name}: ${id} moves after ${how}` + (on ? "" : " " + JSON.stringify(await page.evaluate(() => ({say: window.__say, live: SBMotion.live(), why: SBMotion.why(), prev: SBSCENE.previewing()})))));
    const a = await page.screenshot(); await page.waitForTimeout(900); ok(!a.equals(await page.screenshot()), `${name}: ${id} is seen moving`);
    const b = await page.evaluate(() => window.__say.build), dpr = opt.deviceScaleFactor, want = Math.min(dpr, opt.hasTouch ? 2 : 3, Math.sqrt(9e6 / (b.W * b.H * b.k * b.k)));
    ok(Math.abs(b.d[0] - want) < 0.12, `${name}: ${id} is drawn at the screen's own pixels, 2 a point at most on a phone (${b.d[0].toFixed(2)} for a ${dpr}x screen)`);
  }
  // the page zoomed out or resized: the scene covers it at once, before it's drawn again (it kept its old size, with bare blocks beside it)
  const {width: w0, height: h0} = opt.viewport;
  for (const z of [1.6, 1]) {
    await page.evaluate(() => { window.__bare = null; addEventListener("resize", () => requestAnimationFrame(() => requestAnimationFrame(() => { const old = document.querySelectorAll("#sceneArt"), r = old[old.length - 1].getBoundingClientRect(); window.__bare = [Math.round(innerWidth - r.right), Math.round(innerHeight - r.bottom), old[old.length - 1].style.transform !== ""]; })), {once: true}); });
    await page.setViewportSize({width: Math.round(w0 * z), height: Math.round(h0 * z)}); await page.waitForFunction(() => window.__bare);
    // (a phone's menu bar covers the bottom: the scene stops at its top)
    const [r, b, held] = await page.evaluate(() => window.__bare); ok(held && r <= 1 && b <= (opt.isMobile ? 100 : 1), `${name}: resized to ${z}x, the scene covers the page at once: ${r}, ${b}`);
    await page.waitForFunction(() => { const x = document.querySelectorAll("#sceneArt"); return x.length === 1 && !x[0].style.transform && x[0].style.visibility !== "hidden"; }, null, {timeout: 12000}); ok(true, `${name}: and it's drawn again at its new size`);
  }
  ok(!errors.length, `${name}: no page errors ${errors.join(" | ")}`); await ctx.close();
}
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/", browser = await chromium.launch({executablePath});
  try { await Promise.all([device(browser, base, "computer", {viewport: {width: 1280, height: 800}, deviceScaleFactor: 2}), device(browser, base, "phone", {viewport: {width: 390, height: 844}, deviceScaleFactor: 3, hasTouch: true, isMobile: true})]); }
  finally { await browser.close(); server.close(); }
  console.log(`scene-switch.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
