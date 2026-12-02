// node tests/companion-sounds.e2e.js: the companion's sounds (98-companion.js, 01-sfx.js). Tapping it is silent for now (its tap and
// five-tap sounds are kept, switched off by TAP_SOUNDS); picking it up and setting it down are heard; the recordings ship and work
// offline.
const {chromium, executablePath} = require("./pw");
const path = require("path"), fs = require("fs"), http = require("http");
const ROOT = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".mp3": "audio/mpeg"};
const server = http.createServer((req, res) => {
  let f; try { f = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname)); } catch (e) { res.writeHead(400); res.end(); return; }
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let fails = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const b = await chromium.launch({executablePath});
  try {
    const ctx = await b.newContext({viewport: {width: 1100, height: 900}, serviceWorkers: "block"});
    await ctx.addInitScript(() => { window.__SB_TEST = true; localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studyboard:whatsNew", JSON.stringify({v: "9.9.9"})); });
    const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    await p.waitForFunction(() => window.SBSFX && window.SBCOMP && SBCOMP.current, null, {timeout: 30000}); await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    const log = () => p.evaluate(() => (window.__sfxLog || []).filter(x => /^comp/.test(x)));
    await p.evaluate(() => { window.__sfxLog = []; });
    for (let i = 0; i < 5; i++) { await p.evaluate(() => SBCOMP.tap()); await p.waitForTimeout(350); }
    ok((await log()).length === 0, "tapping the companion (once or five times) makes no sound for now: " + JSON.stringify(await log()));
    // picked up and dropped somewhere else: a soft lift and a landing
    const c = await p.evaluate(() => { const h = document.querySelector(".cp .cp-hit") || document.querySelector(".cp"); const r = h.getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2}; });
    await p.evaluate(() => { window.__sfxLog = []; });
    await p.mouse.move(c.x, c.y); await p.mouse.down(); await p.waitForTimeout(120);
    for (let i = 1; i <= 20; i++) { await p.mouse.move(c.x - i * 15, c.y - i * 10); await p.waitForTimeout(20); }
    await p.mouse.up(); await p.waitForTimeout(1500);
    ok(JSON.stringify(await log()) === JSON.stringify(["compLift", "compDrop"]), "picking it up and setting it down are heard: " + JSON.stringify(await log()));
    // thrown hard at the side menu: it bumps the wall (a lighter thud on that side) and lands
    { await p.waitForTimeout(600);
      const c2 = await p.evaluate(() => { const h = document.querySelector(".cp .cp-hit"); const r = h.getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2}; });
      await p.evaluate(() => { window.__sfxLog = []; });
      await p.mouse.move(c2.x, c2.y); await p.mouse.down(); await p.mouse.move(c2.x + 20, c2.y - 20, {steps: 2});
      await p.mouse.move(700, 350, {steps: 8}); await p.waitForTimeout(150);
      for (let i = 1; i <= 6; i++) { await p.mouse.move(700 - i * 90, 350 - i * 12); await p.waitForTimeout(16); }
      await p.mouse.up(); await p.waitForTimeout(2500);
      const L = await log();
      ok(L.includes("compBump") && L.includes("compDrop"), "thrown at the side menu, it's heard bumping the wall and landing: " + JSON.stringify(L)); }
    // thrown up at the top of the screen: it bumps the top, then comes down
    { await p.waitForTimeout(600);
      const c3 = await p.evaluate(() => { const h = document.querySelector(".cp .cp-hit"); const r = h.getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2}; });
      await p.evaluate(() => { window.__sfxLog = []; });
      await p.mouse.move(c3.x, c3.y); await p.mouse.down(); await p.mouse.move(c3.x + 20, c3.y - 20, {steps: 2});
      await p.mouse.move(550, 600, {steps: 8}); await p.waitForTimeout(150);
      for (let i = 1; i <= 5; i++) { await p.mouse.move(550 + i * 6, 600 - i * 95); await p.waitForTimeout(16); }
      await p.mouse.up(); await p.waitForTimeout(2500);
      const L = await log();
      ok(L.includes("compBump") && L.includes("compDrop"), "thrown up at the top, it's heard bumping it and landing: " + JSON.stringify(L)); }
    const files = ["comp-tap1", "comp-tap2", "comp-tap3", "comp-tap4", "comp-loved", "comp-lift", "comp-drop"];
    ok(files.every(f => fs.statSync(path.join(ROOT, "sounds", f + ".mp3")).size > 2000) && files.every(f => fs.readFileSync(path.join(ROOT, "sw.js"), "utf8").includes(`"${f}"`)), "its recordings ship and work offline");
    ok(!errs.length, "no page errors: " + errs.join(" | "));
  } finally { await b.close(); server.close(); }
  console.log(fails ? `companion-sounds: ${fails} of ${n} checks FAILED` : `companion-sounds: ${n} of ${n} checks passed`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
