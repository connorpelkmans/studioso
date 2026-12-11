// Run: node tests/companion-dock-tap.e2e.js
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
// Browser test: on a phone, tapping the companion in the tab bar opens its tab at once and says nothing; tapped on its tab it talks
(async () => {
  await new Promise(r => server.listen(0, r));
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
    await ctx.addInitScript(() => { try { if (localStorage.getItem("coursework:v2")) return; localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("coursework:v2", JSON.stringify({v: 2, courses: [], tasks: [], decks: [], notes: [], files: [], events: [], settings: {}, updated: 1})); } catch (e) {} });
    const page = await ctx.newPage(), errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto("http://localhost:" + server.address().port + "/"); await page.waitForFunction(() => window.SBCOMP); await page.waitForTimeout(6000);
    const bubble = () => page.evaluate(() => [...document.querySelectorAll(".cp-b-t")].some(e => e.offsetWidth && getComputedStyle(e).visibility !== "hidden" && e.textContent.trim()));
    // let any greeting go away first
    await page.evaluate(() => document.querySelectorAll(".cp-b-t").forEach(e => { const b = e.closest("[class*='cp-b']"); if (b) b.remove(); }));
    ok(await page.evaluate(() => (document.querySelector("[data-spot]") || {dataset: {}}).dataset.spot === "dock" && !document.querySelector(".cpt-log")), "it sits in the tab bar, off its tab");
    const r = await page.evaluate(() => { const b = document.querySelector("[data-spot] .cp-move") || document.querySelector("[data-spot]"), q = b.getBoundingClientRect(); return {x: q.left + q.width / 2, y: q.top + q.height / 2}; });
    await page.evaluate(() => { window.__t = null; const t0 = performance.now(); const tick = () => { if (document.querySelector(".cpt-log")) { window.__t = performance.now() - t0; return; } if (performance.now() - t0 < 3000) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
    await page.touchscreen.tap(r.x, r.y);
    await page.waitForTimeout(1500);
    const t = await page.evaluate(() => window.__t);
    ok(t !== null && t < 150, `tapping it opens the Companion tab at once (${t === null ? "never" : Math.round(t) + " ms"})`);

    ok(!(await bubble()), "and it says nothing on the way");
    const r2 = await page.evaluate(() => { const b = document.querySelector("[data-spot] .cp-move") || document.querySelector("[data-spot]"), q = b.getBoundingClientRect(); return {x: q.left + q.width / 2, y: q.top + q.height / 2}; });
    await page.touchscreen.tap(r2.x, r2.y); await page.waitForTimeout(700);
    ok(await bubble(), "tapped on its own tab, it talks");
    ok(!errs.length, "no page errors " + errs.join(" | "));
    console.log(`companion-dock-tap.e2e: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
