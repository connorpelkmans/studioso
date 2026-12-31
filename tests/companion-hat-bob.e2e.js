// node tests/companion-hat-bob.e2e.js
// Hilo's cap bobs as one of his moves: a hat sitting on it bobs with it, at the same angle, round the same point. Without a hat,
// and on a companion whose moving piece isn't under the hat, nothing extra moves.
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
(async () => {
  await new Promise(r => server.listen(0, r));
  const browser = await chromium.launch({executablePath});
  try {
    const page = await (await browser.newContext({viewport: {width: 1300, height: 900}, serviceWorkers: "block"})).newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto("http://localhost:" + server.address().port + "/"); await page.waitForFunction(() => window.SBCOMP && SBCOMP._actor && SBCOMP.drawn("plain-hilo"));
    const run = (id, wear) => page.evaluate(async ([id, wear]) => {
      const d = document.createElement("div"); d.style.cssText = "position:fixed;left:0;top:0;width:200px;height:200px"; d.innerHTML = SBCOMP.rigSvg(id, {wear}); document.body.appendChild(d);
      SBCOMP._actor(id, d).motion("topBob");
      const ang = s => { const e = d.querySelector(s); return e ? parseFloat(getComputedStyle(e).getPropertyValue("--cp-r")) || 0 : null; }, seen = [];
      const at = s => { const e = d.querySelector(s); return e && e.style.transformOrigin; };
      for (const t of [200, 600, 900]) { d.querySelectorAll(".cp-p").forEach(e => e.getAnimations().forEach(a => { a.pause(); a.currentTime = t; })); seen.push([ang(".cp-top"), ang(".cp-topw")]); }
      const out = {seen, same: at(".cp-top") === at(".cp-topw"), hatIn: !!d.querySelector(".cp-topw .cp-acc-hat"), scarfIn: !!d.querySelector(".cp-topw .cp-acc-scarf")}; d.remove(); return out;
    }, [id, wear]);
    const a = await run("plain-hilo", ["hat", "scarf"]);
    ok(a.hatIn && !a.scarfIn, "Hilo's hat is on the piece that bobs, his scarf isn't");
    ok(a.seen.every(([t, h]) => t === h) && a.seen.some(([t]) => Math.abs(t) > 4), "the hat turns exactly as the cap does: " + JSON.stringify(a.seen));
    ok(a.same, "round the same point");
    const wig = await page.evaluate(() => { return ["dupatta", "glitterlocks"].map(id => { const d = document.createElement("div"); d.innerHTML = SBCOMP.rigSvg("plain-hilo", {wear: [id]}); return [id, d.querySelectorAll(".cp-acc-" + id).length, d.querySelectorAll(".cp-topw .cp-acc-" + id).length]; }); });
    ok(wig.every(w => w[1] === 2 && w[2] === 2), "a veil or hair drawn behind him goes with the front of it: " + JSON.stringify(wig));
    const b = await run("plain-hilo", []);
    ok(b.seen.every(([, h]) => h === null) && b.seen.some(([t]) => Math.abs(t) > 4), "with no hat, only the cap bobs");
    const c = await run("plain-mochi", ["hat"]);
    ok(c.seen.every(([, h]) => h === null), "Mochi's sprout goes away under a hat, so nothing bobs");
    const cov = await page.evaluate(() => ["hat", "crown"].map(h => { const d = document.createElement("div"); d.innerHTML = SBCOMP.rigSvg("plain-hilo", {wear: [h]}); return d.querySelectorAll(".cp-topw .cp-acc-" + h).length; }));
    ok(cov.join() === "1,1", "a crown rides as a hat does");
    ok(!errs.length, "no page errors: " + errs.join("; "));
    console.log("companion-hat-bob: " + n + " checks passed");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
