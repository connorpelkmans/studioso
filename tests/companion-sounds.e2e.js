// node tests/companion-sounds.e2e.js: the companion's sounds (98-companion.js, 01-sfx.js): a tap plays a soft pluck, never faster
// than one every 0.3 s however fast it's tapped, five taps (hearts) a short chime instead, and they ship and work offline.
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
    await p.evaluate(() => { window.__sfxLog = []; SBCOMP.tap(); }); await p.waitForTimeout(100);
    ok(JSON.stringify(await log()) === JSON.stringify(["compTap"]), "a tap on the companion plays its soft pluck: " + JSON.stringify(await log()));
    await p.evaluate(() => { window.__sfxLog = []; SBCOMP.tap(); }); await p.waitForTimeout(50);
    await p.evaluate(() => SBCOMP.tap()); await p.waitForTimeout(50);
    ok((await log()).length === 0, "taps in quick succession stay quiet (one every 0.3 s at most): " + JSON.stringify(await log()));
    await p.waitForTimeout(5200);
    await p.evaluate(() => { window.__sfxLog = []; });
    for (let i = 0; i < 5; i++) { await p.evaluate(() => SBCOMP.tap()); await p.waitForTimeout(350); }
    const L = await log();
    ok(L[L.length - 1] === "compLoved" && L.filter(x => x === "compLoved").length === 1, "five taps: the hearts get a short chime instead: " + JSON.stringify(L));
    await p.evaluate(() => SBSFX.set(false)); await p.waitForTimeout(400);
    await p.evaluate(() => { window.__sfxLog = []; SBCOMP.tap(); }); await p.waitForTimeout(100);
    ok((await log()).length === 0, "with Sound Effects off it's silent");
    const files = ["comp-tap1", "comp-tap2", "comp-tap3", "comp-tap4", "comp-loved", "comp-lift", "comp-drop"];
    ok(files.every(f => fs.statSync(path.join(ROOT, "sounds", f + ".mp3")).size > 2000) && files.every(f => fs.readFileSync(path.join(ROOT, "sw.js"), "utf8").includes(`"${f}"`)), "its recordings ship and work offline");
    ok(!errs.length, "no page errors: " + errs.join(" | "));
  } finally { await b.close(); server.close(); }
  console.log(fails ? `companion-sounds: ${fails} of ${n} checks FAILED` : `companion-sounds: ${n} of ${n} checks passed`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
