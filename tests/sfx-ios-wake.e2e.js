// node tests/sfx-ios-wake.e2e.js: sound effects come back when the sound system was asleep or stuck (01-sfx.js). In the iPhone app
// it's put to sleep after a few quiet seconds, and iOS can leave it stuck ("interrupted" for good) after a call, Siri, another
// app's sound or the app being in the background; sounds used to go silent until the app was restarted. Here a stuck one is
// replaced by a new one, a slow start (iOS can take most of a second) still plays, and a recording that wasn't loaded yet is
// loaded and played rather than dropped.
const {chromium, executablePath} = require("./pw");
const path = require("path"), fs = require("fs"), http = require("http"), assert = require("assert");
const ROOT = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".mp3": "audio/mpeg"};
// the confetti recording is held back until the test lets it through, so it's still on its way when it's played asleep
let held = [], holding = true;
const release = () => { holding = false; held.forEach(f => f()); held = []; };
const server = http.createServer((req, res) => {
  if (holding && req.url.split("?")[0] === "/sounds/confetti.mp3") { held.push(() => serve(req, res)); return; }
  serve(req, res);
});
function serve(req, res){
  let f; try { f = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname)); } catch (e) { res.writeHead(400); res.end(); return; }
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
}
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const b = await chromium.launch({executablePath, args: ["--autoplay-policy=no-user-gesture-required"]});
  try {
    const ctx = await b.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, serviceWorkers: "block"});
    await ctx.addInitScript(() => {
      window.__SB_TEST = true; localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done");
      // the iPhone app
      window.Capacitor = {isNativePlatform: () => true, getPlatform: () => "ios", isPluginAvailable: () => false, Plugins: {}};
      // an AudioContext that can be made stuck (as iOS leaves one) or slow to start; each sound started is noted with its context
      const Real = window.AudioContext; let id = 0;
      window.__made = 0; window.__starts = [];
      class AC extends Real {
        constructor(...a){ super(...a); this.__id = ++id; window.__made++; this.__stuck = !!window.__stuckNext; window.__stuckNext = false; }
        get state(){ return this.__stuck ? "interrupted" : super.state; }
        resume(){ if (this.__stuck) return new Promise(() => {}); const d = window.__slowResume || 0; window.__slowResume = 0; return d ? new Promise(r => setTimeout(r, d)).then(() => super.resume()) : super.resume(); }
      }
      window.AudioContext = AC;
      // (recordings start through AudioBufferSourceNode's own start, the Web Audio tones through the shared one)
      [AudioBufferSourceNode.prototype, AudioScheduledSourceNode.prototype].forEach(P => {
        const st = P.start; P.start = function(...a){ if (this.context && this.context.__id) { window.__starts.push({ctx: this.context.__id, stuck: this.context.__stuck, at: performance.now()}); window.__live = this.context; } return st.apply(this, a); };
      });
    });
    const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    await p.waitForFunction(() => window.SBSFX && SBSFX.volume, null, {timeout: 30000}); await p.waitForTimeout(800);
    await p.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    const startsSince = t => p.evaluate(t => window.__starts.filter(s => s.at >= t), t);
    const now = () => p.evaluate(() => performance.now());

    // 1. the sound system is stuck the moment it's made: a new one plays the sound
    await p.evaluate(() => SBSFX.load("coinLand"));
    let t = await now();
    await p.evaluate(() => { window.__stuckNext = true; SBSFX.play("coinLand"); });
    await p.waitForTimeout(1600);
    let s = await startsSince(t);
    ok(s.length > 0 && s.every(x => !x.stuck), "a stuck sound system is replaced and the sound plays on the new one");
    ok(await p.evaluate(() => window.__made) >= 2, "a new sound system was made for it");

    // 2. put to sleep (as after a few quiet seconds in the iPhone app), then a sound whose recording isn't loaded yet
    await p.evaluate(() => window.__live.suspend());
    ok(await p.evaluate(() => window.__live.state) === "suspended", "the sound system is asleep");
    t = await now();
    // (the confetti of a task done on a plain theme: a recording from sounds/ with no Web Audio version, so only the recording can
    // play. The first sound started loading every recording; this one is still on its way. The themes' own sounds, which this
    // used to play, come in their server packs now: tests/theme-sounds.e2e.js)
    ok(await p.evaluate(() => SBSFX.buffer("confetti") === null), "the confetti recording isn't loaded yet");
    await p.evaluate(() => SBSFX.play("confetti"));
    release();
    await p.waitForTimeout(1300);
    s = await startsSince(t);
    ok(s.length > 0, "waking it, a sound whose recording wasn't loaded still plays (loaded meanwhile)");

    // 3. asleep again, and slow to wake (iOS can take most of a second): the sound still plays
    await p.evaluate(async () => { await new Promise(r => setTimeout(r, 400)); await window.__live.suspend(); window.__slowResume = 800; });
    await p.evaluate(() => SBSFX.load("correct"));
    t = await now();
    await p.evaluate(() => SBSFX.play("correct"));
    await p.waitForTimeout(1300);
    s = await startsSince(t);
    ok(s.length > 0, "a sound system slow to wake (0.8 s) still plays the sound");

    ok(!errs.length, "no page errors" + (errs.length ? ": " + errs.join("; ") : ""));
    console.log(`sfx-ios-wake.e2e.js: ${n} checks passed`);
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
