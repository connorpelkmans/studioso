// node tests/lecture-recording.e2e.js
/* Record This Class over the whole class (99-pro.js): live captions go on when the speech service ends a session with an error
   (it used to stop them about a minute in), each part of a long caption result keeps the time it was said (not all at the time
   it was made final), the recording keeps every second, and a microphone taken away mid-class saves what was recorded and says so */
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp");
const root = path.join(__dirname, "..");
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const ext = path.extname(f), mime = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".webmanifest": "application/manifest+json"};
  res.writeHead(200, {"content-type": mime[ext] || "application/octet-stream"});
  if (p === "/index.html" || /^\/bundle\/[^/]+\.js$/.test(p)) { res.end((/\.html$/.test(p) ? csp.apply : String)(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;"))); return; }
  fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };

// The speech service, as Chrome's behaves but faster: one result written over a whole session, final only as the session ends,
// then a "network" error. A session lasts SESSION ms here (about a minute in Chrome).
function fakeSpeech(SESSION){
  window.__SR = {starts: 0, errors: 0};
  class FakeSR {
    start(){ if (this.on) throw new DOMException("already started", "InvalidStateError"); this.on = true; window.__SR.starts++; const t0 = Date.now(); let text = "";
      setTimeout(() => this.onstart && this.onstart(), 0);
      this.iv = setInterval(() => {
        if (!this.on) return;
        const fin = Date.now() - t0 >= SESSION; text = (text ? text + " " : "") + `words said at ${Math.round(performance.now())} ms in the page`;
        const r = [{transcript: text, confidence: 0.9}]; r.isFinal = fin; this.onresult && this.onresult({resultIndex: 0, results: [r]});
        if (fin) { clearInterval(this.iv); this.on = false; window.__SR.errors++; this.onerror && this.onerror({error: "network"}); this.onend && this.onend(); }
      }, 500);
    }
    stop(){ if (!this.on) return; this.on = false; clearInterval(this.iv); setTimeout(() => this.onend && this.onend(), 30); }
    abort(){ this.stop(); }
  }
  window.SpeechRecognition = window.webkitSpeechRecognition = FakeSR;
}
const SEED = {v: 2, updated: 1, decks: [], notes: [], tasks: [], files: [], settings: {capacity: 15}, courses: [{id: "c1", name: "Nursing", code: "NUR 210", color: "#3B6FE0"}]};

(async () => {
  // the caption pieces of one long result, timed by how its text grew
  const src = require("../scripts/app-files").source(), a = src.indexOf("  function capSplit("), b = src.indexOf("  function joinTranscript(");
  const capSplit = new Function(src.slice(a, b) + "; return capSplit;")();
  const words = "describe the evolution of therapies for psychiatric disorders and conditions distinguish between dominant theories and associated therapies for psychotic alterations identify how theories and therapies are applied in nursing care".split(" ");
  const text = words.join(" "), cps = []; let len = 0; words.forEach((w, i) => { len += w.length + (i ? 1 : 0); if (i % 3 === 2 || i === words.length - 1) cps.push([len, 1000 + i * 1800]); });
  const P = capSplit(text, cps, 59000, 0);
  ok(P.length >= 3 && P[0].t <= 6000 && P[P.length - 1].t < 59000 && P.every((p, i) => !i || p.t > P[i - 1].t) && P.map(p => p.s).join(" ") === text, "a minute-long result is split, each part at when it was said: " + P.map(p => p.t).join(","));
  const Q = capSplit(text, [[text.length, 59000]], 59000, 20000);
  ok(Q.length >= 3 && Q[0].t >= 20000 && Q[0].t < Q[Q.length - 1].t && Q[Q.length - 1].t <= 59000, "made final at once: spread back at speaking pace, not before the last part: " + Q.map(p => p.t).join(","));
  ok(capSplit("", [], 1000, 0).length === 0, "nothing said, nothing kept");

  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath, args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"]});
  try {
    const ctx = await browser.newContext({viewport: {width: 1200, height: 900}, permissions: ["microphone"], serviceWorkers: "block"});
    await ctx.addInitScript(seed => { window.__SB_TEST = true; try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); } } catch (e) {} }, SEED);
    await ctx.addInitScript(fakeSpeech, 4000);
    const page = await ctx.newPage(), errs = [];
    page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await page.goto(base); await page.waitForTimeout(900);
    const open = () => page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "lec-open"; b.dataset.course = "c1"; document.body.appendChild(b); b.click(); b.remove(); });
    const R = () => page.evaluate(() => { const R = window.__sbProStudy.rec(); return R ? {view: R.view, captions: !!R.captions, fail: !!R.capFail, pieces: R.pieces.map(p => p.t), mr: R.mr && R.mr.state, dur: R.dur || 0} : null; });

    /* 1. Twenty seconds with captions: five speech sessions, each ended by a network error */
    await open(); await page.waitForSelector('[data-act="lec-start"]', {timeout: 8000});
    ok(await page.locator("#lecCap").count() === 1, "live captions can be turned on");
    await page.check("#lecCap"); await page.click('[data-act="lec-start"]');
    await page.waitForFunction(() => { const R = window.__sbProStudy.rec(); return R && R.view === "rec"; }, null, {timeout: 10000});
    await page.waitForTimeout(21000);
    let r = await R(), sr = await page.evaluate(() => window.__SR);
    ok(r.captions && !r.fail && sr.errors >= 4 && sr.starts >= sr.errors, "live captions go on after the speech service's errors: " + JSON.stringify(sr));
    ok(r.mr === "recording", "the recorder is still recording");
    await page.click('[data-act="lec-stop"]'); await page.waitForFunction(() => { const R = window.__sbProStudy.rec(); return R && R.view === "review"; }, null, {timeout: 20000});
    r = await R();
    const lateCaps = r.pieces.filter(t => t > 15000).length, distinct = new Set(r.pieces.map(t => Math.round(t / 1000))).size;
    ok(lateCaps > 0, "captions from the end of the recording are kept: " + r.pieces.map(t => Math.round(t / 100) / 10).join(","));
    ok(distinct >= r.pieces.length * 0.6 && r.pieces.every((t, i) => !i || t >= r.pieces[i - 1]), "each caption part has its own time, in order (not all at the end of its session)");
    const audio = await page.evaluate(async () => { const R = window.__sbProStudy.rec(), ac = new AudioContext(); const b = await ac.decodeAudioData(await R.blob.arrayBuffer()); return {sec: b.duration, rec: R.dur / 1000}; });
    ok(audio.sec >= audio.rec - 1.5 && audio.sec >= 19, "the saved recording has every second of it: " + JSON.stringify(audio));
    await page.click('[data-act="lec-discard"]'); await page.waitForTimeout(200); if (await page.locator('.ask-yes, [data-ask="yes"]').count()) await page.click('.ask-yes, [data-ask="yes"]');
    await page.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); });
    await page.waitForTimeout(400);

    /* 2. The microphone taken away mid-class: what was recorded is kept, and it says so */
    await page.evaluate(() => { window.SpeechRecognition = window.webkitSpeechRecognition = undefined; });
    await page.reload(); await page.waitForTimeout(900);
    await open(); await page.waitForSelector('[data-act="lec-start"]', {timeout: 8000});
    if (await page.locator("#lecCap:checked").count()) await page.uncheck("#lecCap");
    await page.click('[data-act="lec-start"]'); await page.waitForFunction(() => { const R = window.__sbProStudy.rec(); return R && R.view === "rec"; }, null, {timeout: 10000});
    await page.waitForTimeout(4000);
    await page.evaluate(() => window.__sbProStudy.rec().stream.getAudioTracks()[0].dispatchEvent(new Event("ended")));
    await page.waitForFunction(() => { const R = window.__sbProStudy.rec(); return R && R.view === "review"; }, null, {timeout: 15000});
    const lost = await page.evaluate(() => ({dur: window.__sbProStudy.rec().dur, size: window.__sbProStudy.rec().blob.size, toast: (document.querySelector("#toastMsg") || {}).textContent || ""}));
    ok(lost.dur >= 3500 && lost.size > 1000 && /microphone stopped at 0:0\d/.test(lost.toast), "a microphone taken away stops the recording there, keeps it and says so: " + JSON.stringify(lost));
    ok(!errs.length, "no page errors: " + errs.slice(0, 3).join(" | "));
  } finally { await browser.close(); server.close(); }
  console.log(`lecture-recording e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
