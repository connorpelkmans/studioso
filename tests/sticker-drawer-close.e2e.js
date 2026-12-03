// node tests/sticker-drawer-close.e2e.js (Playwright + Chromium): on a phone, closing the sticker drawer brings the Stickers button
// back at once while the drawer sinks away over it, so there is never a moment with neither showing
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
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/index.html";
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true});
    await ctx.addInitScript(() => { window.__SB_TEST = true; try { localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:env", "0"); } catch (e) {} });
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto(base); await page.waitForFunction(() => window.__sbApp, null, {timeout: 40000}); await page.waitForTimeout(800);
    await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); window.__sbApp.ui.tab = "notes"; window.__sbApp.render(); }); await page.waitForTimeout(500);
    await page.tap(".env-head"); await page.waitForTimeout(700);
    ok(await page.locator(".nb-wrap .env:not(.closed)").count() === 1, "the drawer opens");
    // Draw slowly, like a busy phone: every render takes 250ms. The button must still be there as soon as the drawer starts to close.
    await page.evaluate(() => { const A = window.__sbApp, r = A.render; A.render = function(){ const t = performance.now() + 250; while (performance.now() < t) {} return r.apply(this, arguments); }; });
    const seen = page.evaluate(() => new Promise(res => { const t0 = performance.now(), out = []; const f = () => {
      const real = document.querySelector(".nb-wrap .env"), ghost = document.querySelector(".env-ghost");
      out.push({closed: !!(real && real.classList.contains("closed")), open: !!(real && !real.classList.contains("closed") && +getComputedStyle(real).opacity > 0.05), ghost: !!ghost});
      if (performance.now() - t0 < 700) requestAnimationFrame(f); else res(out); }; requestAnimationFrame(f); }));
    await page.tap(".env-head");
    const fr = await seen;
    ok(fr.every(x => x.closed || x.open || x.ghost), "in every frame either the drawer or the Stickers button shows");
    ok(fr.some(x => x.closed && x.ghost), "the button is back while the drawer is still sinking away");
    ok(fr[fr.length - 1].closed && !fr[fr.length - 1].ghost, "afterwards just the Stickers button is left");
    ok(!errs.length, "no page errors " + errs.join(" | "));
  } finally { await browser.close(); server.close(); }
  console.log(`sticker-drawer-close.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
