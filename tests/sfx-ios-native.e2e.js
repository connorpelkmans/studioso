// node tests/sfx-ios-native.e2e.js: in the iPhone app the sound effects are played by the app (StudyboardSounds in
// ios-wrapper/native/MainViewController.swift), not the page: iOS mutes a page's sound while the phone is on silent, so they were
// never heard there. Recordings go by name with their level, rate, delay and side; a sound made in the page (the wheel's ticks)
// is sent as a WAV once and then by its key; the wheel's sounds are sent ahead to be kept, not played; a recording the app can't
// find falls back to the page-made version; and the page's own sound system is never started.
const {chromium, executablePath} = require("./pw");
const path = require("path"), fs = require("fs"), http = require("http"), assert = require("assert");
const ROOT = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".mp3": "audio/mpeg"};
const server = http.createServer((req, res) => {
  let f; try { f = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname)); } catch (e) { res.writeHead(400); res.end(); return; }
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const b = await chromium.launch({executablePath});
  try {
    const ctx = await b.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, serviceWorkers: "block"});
    await ctx.addInitScript(() => {
      window.__SB_TEST = true; localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done");
      // the app's sound player: notes each call; keeps what it's sent; "has" no recording named in __noFile
      window.__calls = []; const kept = new Set(); window.__noFile = [];
      const Sounds = {play: async ({parts}) => {
        window.__calls.push(JSON.parse(JSON.stringify(parts)));
        let played = 0; const missing = [];
        for (const p of parts) {
          if (p.file) { if (!window.__noFile.includes(p.file)) played++; continue; }
          if (p.wav) kept.add(p.key); if (!kept.has(p.key)) { missing.push(p.key); continue; }
          if (!p.prime) played++;
        }
        return {played, missing};
      }};
      window.Capacitor = {isNativePlatform: () => true, getPlatform: () => "ios", isPluginAvailable: n => n === "StudyboardSounds", Plugins: {StudyboardSounds: Sounds}};
      window.__made = 0; const Real = window.AudioContext;
      window.AudioContext = class extends Real { constructor(...a){ super(...a); window.__made++; } };
    });
    const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    await p.waitForFunction(() => window.SBSFX && SBSFX.volume, null, {timeout: 30000}); await p.waitForTimeout(800);
    await p.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); window.__calls = []; });
    const calls = () => p.evaluate(() => window.__calls);
    const clear = () => p.evaluate(() => { window.__calls = []; });

    // a recording: by name, at the page's level (17 dB under, times the slider: 0.125 x 1.2 at the default 60%)
    ok(await p.evaluate(() => SBSFX.play("coinLand")) === true, "play() says the sound played");
    await p.waitForTimeout(150);
    let c = await calls();
    ok(c.length === 1 && c[0].length === 1 && c[0][0].file === "coinLand" && Math.abs(c[0][0].gain - 0.15) < 0.001, "a recording is sent to the app by name, at the page's level");

    // several parts: their delays, levels and rates
    await clear(); await p.evaluate(() => SBSFX.play("win", {coins: 5})); await p.waitForTimeout(150);
    c = await calls();
    ok(c.length === 1 && c[0].length === 5 && c[0][1].file === "coin2" && Math.abs(c[0][1].delay - 0.14) < 1e-6 && Math.abs(c[0][1].gain - 0.12) < 0.001 && c[0][2].rate === 1.03, "a sound of several recordings keeps each one's delay, level and rate");

    // an animation's event: heard on its side of the screen
    await clear(); await p.evaluate(() => SBSFX.play("ev", {n: "plop", i: 0, x: 1})); await p.waitForTimeout(150);
    c = await calls();
    ok(c.length === 1 && /^ev\/plop/.test(c[0][0].file) && Math.abs(c[0][0].pan - 0.6) < 1e-6, "an animation's event is placed on its side (pan)");

    // the wheel: its tick and whoosh are sent ahead to be kept, not played
    await clear(); await p.evaluate(() => SBSFX.ready()); await p.waitForTimeout(1500);
    c = await calls();
    ok(c.length === 2 && c.every(x => x[0].prime && x[0].wav && x[0].wav.length > 100) && c.map(x => x[0].key.split(":")[0]).sort().join() === "tick,whoosh", "getting the wheel ready sends its tick and whoosh ahead, to be kept and not played");
    await clear(); await p.evaluate(() => { SBSFX.play("tick"); }); await p.waitForTimeout(150);
    c = await calls();
    ok(c.length === 1 && c[0][0].key === "tick:{}" && !c[0][0].wav && !c[0][0].prime, "then a tick is played by its key alone, nothing to make or send");

    // a sound made in the page, not sent before: made once and sent with its WAV, then by key
    await clear(); await p.evaluate(() => SBSFX.play("whoosh", {gap: 0, extra: 1})); await p.waitForTimeout(1200);
    await p.evaluate(() => SBSFX.play("whoosh", {gap: 0, extra: 1})); await p.waitForTimeout(200);
    c = await calls();
    ok(c.length === 2 && c[0][0].wav && !c[1][0].wav && c[0][0].key === c[1][0].key, "a sound made in the page is sent as a WAV the first time, then by its key");

    await clear();
    // a recording the app doesn't have: its page-made version plays instead
    await p.evaluate(() => { window.__noFile = ["correct"]; SBSFX.play("correct"); }); await p.waitForTimeout(1200);
    c = await calls();
    ok(c.length === 2 && c[0][0].file === "correct" && /^correct:/.test(c[1][0].key) && c[1][0].wav, "a recording the app can't find falls back to the page-made version");

    // the readiness chime and the like (playFile): through the app too
    await clear(); await p.evaluate(() => SBSFX.playFile("ready", 0.5)); await p.waitForTimeout(150);
    c = await calls();
    ok(c.length === 1 && c[0][0].file === "ready" && Math.abs(c[0][0].gain - 0.075) < 0.001, "playFile goes through the app too, at its level");

    ok(await p.evaluate(() => window.__made) === 0, "the page's own sound system is never started in the app");
    ok(!errs.length, "no page errors" + (errs.length ? ": " + errs.join("; ") : ""));
    console.log(`sfx-ios-native.e2e.js: ${n} checks passed`);
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
