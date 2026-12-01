// node tests/sfx-volume.e2e.js: Settings › Appearance › Sound Effects Volume (01-sfx.js, 99-motion-a11y-tz.js): the slider starts a
// little above the middle (60%), moving it sets the level on this device (and what's playing), and it's greyed out while Sound
// Effects are off. Alarm Volume, its own slider next to it, sets the Focus timer alarm's volume (the one in Timer Settings).
// Also: a quiz question answered right plays the "correct" sound, a wrong one the quieter "wrong" one.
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
    await p.waitForFunction(() => window.SBSFX && SBSFX.volume, null, {timeout: 30000}); await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    ok(await p.evaluate(() => SBSFX.volume()) === 0.6, "the level starts a little above the middle (60%)");
    await p.locator('[data-act="menu"]:visible').first().click(); await p.waitForSelector(".us-cat");
    await p.evaluate(() => { const c = document.querySelector('.us-cat[data-us="appearance"]'); if (c) c.click(); });
    await p.waitForSelector("#sfxVol");
    ok(await p.evaluate(() => document.getElementById("sfxVol").value === "60" && /60%/.test(document.querySelector("[data-sfx-vol-out]").textContent)), "the slider shows 60%");
    // the alarm has its own slider: 80% by default, and moving it sets the Focus timer's alarm volume (and rings it once)
    ok(await p.evaluate(() => document.getElementById("alarmVol").value === "80" && /80%/.test(document.querySelector("[data-alarm-vol-out]").textContent)), "Alarm Volume has its own slider, at 80%");
    await p.evaluate(() => { const r = document.getElementById("alarmVol"); r.value = "40"; r.dispatchEvent(new Event("input", {bubbles: true})); r.dispatchEvent(new Event("change", {bubbles: true})); });
    ok(await p.evaluate(() => window.__sbSync.state.settings.pomo.volume === 0.4 && /40%/.test(document.querySelector("[data-alarm-vol-out]").textContent)), "moving it to 40% sets the Focus alarm's volume");
    ok(await p.evaluate(() => SBSFX.volume() === 0.6), "and leaves the sound effects' level alone");
    await p.evaluate(() => { const r = document.getElementById("sfxVol"); r.value = "20"; r.dispatchEvent(new Event("input", {bubbles: true})); r.dispatchEvent(new Event("change", {bubbles: true})); });
    ok(await p.evaluate(() => SBSFX.volume() === 0.2 && localStorage.getItem("studyboard:sfxvol") === "0.2" && /20%/.test(document.querySelector("[data-sfx-vol-out]").textContent)), "moving it to 20% sets the level and keeps it on this device");
    await p.evaluate(() => { const r = document.getElementById("sfxVol"); r.value = "0"; r.dispatchEvent(new Event("input", {bubbles: true})); });
    ok(await p.evaluate(() => SBSFX.play("coinLand") === false), "at 0% nothing plays");
    await p.evaluate(() => document.querySelector('[data-act="sfx"]').click());
    ok(await p.evaluate(() => document.getElementById("sfxVol").disabled), "turning Sound Effects off greys the slider out");
    await p.evaluate(() => document.querySelector('[data-act="sfx"]').click());
    ok(await p.evaluate(() => !document.getElementById("sfxVol").disabled), "and turning them on again brings it back");
    // a quiz question right plays the "correct" sound (two kalimba notes); a wrong one doesn't
    await p.evaluate(() => { SBSFX.setVolume(0.5); document.querySelectorAll("dialog[open]").forEach(d => d.close()); window.__sfxLog = []; const S = window.__sbSync;
      S.state.decks = S.state.decks || {}; S.ui.tab = "flashcards"; S.ui.fc = {mode: "quiz", deckIds: ["dq"], i: 0, ans: [], qs: [{type: "tf", truth: true, deckId: "dq", cardId: "x", front: "Sky is blue?", back: "Yes"}, {type: "tf", truth: true, deckId: "dq", cardId: "y", front: "Grass is green?", back: "Yes"}]}; S.render(); });
    const answer = v => p.evaluate(v => { const x = document.createElement("button"); x.dataset.act = "fc-answer"; x.dataset.val = v; document.body.appendChild(x); x.click(); x.remove(); }, v);
    await answer("true"); await p.waitForTimeout(150);
    ok(await p.evaluate(() => (window.__sfxLog || []).includes("correct")), "a right quiz answer plays the correct sound: " + JSON.stringify(await p.evaluate(() => window.__sfxLog)));
    await p.evaluate(() => { window.__sfxLog = []; const S = window.__sbSync; S.ui.fc.i = 1; S.render(); });
    await answer("false"); await p.waitForTimeout(150);
    ok(await p.evaluate(() => (window.__sfxLog || []).includes("wrong") && !(window.__sfxLog || []).includes("correct")), "a wrong one plays the quieter wrong sound instead: " + JSON.stringify(await p.evaluate(() => window.__sfxLog)));
    ok(fs.statSync(path.join(ROOT, "sounds", "wrong.mp3")).size > 3000, "and its recording ships too");
    ok(fs.statSync(path.join(ROOT, "sounds", "correct.mp3")).size > 5000, "and its recording ships in sounds/");
    ok(!errs.length, "no page errors: " + errs.join(" | "));
  } finally { await b.close(); server.close(); }
  console.log(fails ? `sfx-volume: ${fails} of ${n} checks FAILED` : `sfx-volume: ${n} of ${n} checks passed`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
