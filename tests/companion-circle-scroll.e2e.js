// node tests/companion-circle-scroll.e2e.js: on a phone's Companion tab, the companion stays put in its circle while the page
// scrolls. It used to jump up a few pixels at the first step of a scroll and drop back once it stopped.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const server = http.createServer((req, res) => { const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html"; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } const mime = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json"}; res.writeHead(200, {"content-type": mime[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res); });
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  await new Promise(r => server.listen(0, r));
  const b = await chromium.launch({executablePath});
  try {
    const ctx = await b.newContext({viewport: {width: 402, height: 874}, isMobile: true, hasTouch: true});
    const seed = {v: 2, updated: 1, settings: {}, courses: [], tasks: [], notes: []};
    await ctx.addInitScript(s => { window.__SB_TEST = true; try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(s)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); } } catch (e) {} }, seed);
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto("http://localhost:" + server.address().port + "/"); await page.waitForFunction(() => window.SBCOMP); await page.waitForTimeout(1800);
    await page.evaluate(() => document.querySelector('nav.tabs .in [data-tab="companion"]').click()); await page.waitForTimeout(2500);
    await page.evaluate(() => { const w = [...document.querySelectorAll("#view button")].find(b => b.textContent.trim() === "Wardrobe"); w && w.click(); }); await page.waitForTimeout(1500);
    // the companion's place in its circle, at every frame of a scroll down and back up, and until it has settled after
    const g = await page.evaluate(async () => {
      const at = () => { const c = document.querySelector(".cp-front .cp").getBoundingClientRect(), s = document.querySelector(".cpt-face-slot").getBoundingClientRect(); return [c.left - s.left, c.top - s.top]; };
      const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))), base = at(), off = []; let max = 0;
      const see = () => { const a = at(); off.push(Math.hypot(a[0] - base[0], a[1] - base[1])); max = Math.max(max, scrollY); };
      for (const step of [7.5, 23.3, -23.3, -7.5]) for (let i = 0; i < 20; i++) { scrollBy(0, step); await frame(); see(); }
      scrollTo(0, 40.4); for (const t0 = performance.now(); performance.now() - t0 < 1200;) { await frame(); see(); }
      return {spot: document.querySelector(".cp-front .cp").dataset.spot, max, n: off.length, worst: Math.max(...off)};
    });
    ok(g.spot === "slot" && g.max > 200, "on the Companion tab it sits in its circle, and the page scrolls: " + JSON.stringify(g));
    ok(g.worst < 0.6, "it stays at the same place in its circle all through a scroll and after it (moved at most " + g.worst.toFixed(2) + "px)");
    ok(!errs.length, "no page errors " + errs.join(" | "));
    console.log("\ncompanion-circle-scroll.e2e: " + n + " checks passed");
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
