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
    start(arg){ if (typeof arg === "string") return; if (this.on) throw new DOMException("already started", "InvalidStateError"); this.on = true; window.__SR.starts++; const t0 = Date.now(); let text = "";
      setTimeout(() => this.onstart && this.onstart(), 0);
      this.iv = setInterval(() => {
        if (!this.on) return;
        const fin = Date.now() - t0 >= SESSION; text = (text ? text + " " : "") + `words said at ${Math.round(performance.now())} ms in the page`;
        // every other session ends with its error before its result is made final (what it heard must not be lost)
        const r = [{transcript: text, confidence: 0.9}]; r.isFinal = fin; const send = !(fin && window.__SR.starts % 2 === 0);
        if (send) { this.onresult && this.onresult({resultIndex: 0, results: [r]}); this.sent = text; }
        if (fin) window.__SR.said = (window.__SR.said || []).concat([this.sent]);
        if (fin) { clearInterval(this.iv); this.on = false; window.__SR.errors++; this.onerror && this.onerror({error: "network"}); this.onend && this.onend(); }
      }, 500);
    }
    stop(){ if (!this.on) return; this.on = false; clearInterval(this.iv); setTimeout(() => this.onend && this.onend(), 30); }
    abort(){ this.stop(); }
  }
  window.SpeechRecognition = window.webkitSpeechRecognition = FakeSR;
}
// A speaker for the session's own restarts: phrases of about 2 s, each made final, then a 1 s pause ("pauses"), or talk that never
// pauses and is never made final ("nonstop"). Sessions don't end by themselves; stop() makes what was heard final, as Chrome's does.
function fakeSpeaker(mode){
  window.__SR = {starts: 0, stops: [], said: []};
  class FakeSR {
    start(arg){ if (typeof arg === "string") return; if (this.on) throw new DOMException("already started", "InvalidStateError"); this.on = true; window.__SR.starts++; this.t0 = Date.now(); this.text = ""; this.idx = 0;
      setTimeout(() => this.onstart && this.onstart(), 0);
      let k = 0; this.iv = setInterval(() => {
        if (!this.on) return; k++;
        const phase = mode === "pauses" ? k % 12 : 1;            // 250 ms steps: 8 of talk, then final, then 3 quiet
        this.quiet = mode === "pauses" && phase >= 9;
        if (this.quiet) return;
        if (phase === 0 || (mode === "pauses" && phase === 8)) { this.send(true); return; }
        this.text = (this.text ? this.text + " " : "") + "w" + Math.round(performance.now()); this.send(false);
      }, 250);
    }
    send(fin){ if (!this.text) return; const r = [{transcript: this.text, confidence: 0.9}]; r.isFinal = fin; const ev = {resultIndex: this.idx, results: []}; ev.results[this.idx] = r;
      for (let i = 0; i < this.idx; i++) ev.results[i] = Object.assign([{transcript: "", confidence: 1}], {isFinal: true});
      this.onresult && this.onresult(ev); if (fin) { window.__SR.said.push(this.text); this.text = ""; this.idx++; } }
    stop(){ if (!this.on) return; window.__SR.stops.push({age: Date.now() - this.t0, quiet: !!this.quiet || !this.text}); this.on = false; clearInterval(this.iv); this.send(true); setTimeout(() => this.onend && this.onend(), 30); }
    abort(){ this.stop(); }
  }
  window.SpeechRecognition = window.webkitSpeechRecognition = FakeSR;
}
// Chrome's newer speech features, as a fake: on-device recognition (available/install, processLocally), word boosting
// (SpeechRecognitionPhrase, phrases) and a microphone it can't get. Sessions of 3 s, each ending by itself. Every session's settings
// are kept in __SR.runs; whether it was started straight from onend in __SR.sync.
function fakeChrome(o){
  window.__SR = {starts: 0, sync: 0, runs: [], installs: 0};
  let local = o.avail, inEnd = false;
  window.SpeechRecognitionPhrase = class { constructor(phrase, boost){ if (typeof phrase !== "string") throw new TypeError("phrase"); this.phrase = phrase; this.boost = boost; } };
  class FakeSR {
    constructor(){ this.processLocally = false; this.phrases = []; }
    static available(q){ return Promise.resolve(q && q.processLocally ? local : "available"); }
    static install(q){ window.__SR.installs++; return new Promise(r => setTimeout(() => { local = "available"; r(true); }, 300)); }
    start(arg){ if (typeof arg === "string") return; if (this.on) throw new DOMException("already started", "InvalidStateError"); this.on = true; const S = window.__SR; S.starts++; if (inEnd) S.sync++;
      const run = {local: !!this.processLocally, phrases: (this.phrases || []).map(p => p.phrase)}; S.runs.push(run);
      setTimeout(() => this.onstart && this.onstart(), 0);
      const err = o.captureErr ? "audio-capture" : run.local && o.localErr && !S.localErred ? (S.localErred = true, o.localErr) : run.phrases.length && o.phrasesErr && !S.phrasesErred ? (S.phrasesErred = true, "phrases-not-supported") : "";
      if (err) { setTimeout(() => { if (!this.on) return; this.on = false; this.onerror && this.onerror({error: err}); this.end(); }, 200); return; }
      let k = 0; this.iv = setInterval(() => { if (!this.on) return; k++;
        const r = [{transcript: "word " + k, confidence: 0.9}]; r.isFinal = true; this.onresult && this.onresult({resultIndex: k - 1, results: Object.assign([], {[k - 1]: r})});
        if (k >= 6) { clearInterval(this.iv); this.on = false; this.end(); } }, 500);
    }
    end(){ inEnd = true; try { this.onend && this.onend(); } finally { inEnd = false; } }
    stop(){ if (!this.on) return; this.on = false; clearInterval(this.iv); setTimeout(() => this.end(), 30); }
    abort(){ this.stop(); }
  }
  window.SpeechRecognition = window.webkitSpeechRecognition = FakeSR;
}
// A speech service that can listen to a microphone track (Chrome's start(track)): anything else given to start() is refused,
// as the real one does; what it was given is kept in __SR.got
function fakeTrackSR(){
  window.__SR = {starts: 0, got: []};
  class FakeSR {
    start(t){ if (t !== undefined && !(t instanceof MediaStreamTrack)) throw new TypeError("Failed to execute 'start' on 'SpeechRecognition': parameter 1 is not of type 'MediaStreamTrack'.");
      if (this.on) throw new DOMException("already started", "InvalidStateError"); this.on = true; window.__SR.starts++;
      window.__SR.got.push(t ? {id: t.id, kind: t.kind, state: t.readyState} : null); setTimeout(() => this.onstart && this.onstart(), 0); }
    stop(){ if (!this.on) return; this.on = false; setTimeout(() => this.onend && this.onend(), 30); }
    abort(){ this.stop(); }
  }
  window.SpeechRecognition = window.webkitSpeechRecognition = FakeSR;
  // what the microphone was asked for
  const gum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.__asked = [];
  navigator.mediaDevices.getUserMedia = c => { window.__asked.push(JSON.parse(JSON.stringify(c))); return gum(c); };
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
    const open = () => page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "lec-open"; b.dataset.go = "rec"; b.dataset.course = "c1"; document.body.appendChild(b); b.click(); b.remove(); });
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
    const kept = await page.evaluate(() => window.__sbProStudy.rec().pieces.map(p => p.s).join(" ")), said = await page.evaluate(() => window.__SR.said);
    ok(said.length >= 4 && said.every(x => kept.includes(x.split(" ").slice(-12).join(" "))), "what every session heard is kept, also those that ended with an error before their text was final");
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

    /* 4. Starting again before the speech service cuts it: at a pause once a session is old enough, else at the deadline */
    for (const mode of ["pauses", "nonstop"]) {
      const c3 = await browser.newContext({viewport: {width: 1200, height: 900}, permissions: ["microphone"], serviceWorkers: "block"});
      await c3.addInitScript(seed => { window.__SB_TEST = true; if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); } }, SEED);
      await c3.addInitScript(fakeSpeaker, mode);
      const p3 = await c3.newPage(), e3 = []; p3.on("pageerror", e => e3.push(e.message));
      await p3.goto(base); await p3.waitForTimeout(900);
      await p3.evaluate(() => Object.assign(window.__sbProStudy.lecture.capTurn, {soft: 3000, hard: 6000, quiet: 700}));
      await p3.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "lec-open"; b.dataset.go = "rec"; b.dataset.course = "c1"; document.body.appendChild(b); b.click(); b.remove(); });
      await p3.waitForSelector('[data-act="lec-start"]', {timeout: 8000}); await p3.check("#lecCap"); await p3.click('[data-act="lec-start"]');
      await p3.waitForTimeout(16000);
      const S = await p3.evaluate(() => window.__SR), kept = await p3.evaluate(() => window.__sbProStudy.rec().pieces.map(p => p.s).join(" "));
      const R3 = await p3.evaluate(() => { const R = window.__sbProStudy.rec(); return {captions: !!R.captions, fail: !!R.capFail}; });
      if (mode === "pauses") ok(S.stops.length >= 2 && S.stops.every(x => x.quiet && x.age >= 3000 && x.age < 6000), "a session old enough starts again at a pause, not mid-phrase: " + JSON.stringify(S.stops));
      else ok(S.stops.length >= 2 && S.stops.every(x => x.age >= 5800 && x.age < 7500), "with no pause, it starts again at the deadline: " + JSON.stringify(S.stops));
      ok(S.starts === S.stops.length + 1 && R3.captions && !R3.fail, `and goes on each time (${mode}): ${S.starts} sessions`);
      ok(S.said.length >= 2 && S.said.every(x => kept.includes(x)), `nothing heard is lost (${mode}): ${S.said.length} phrases`);
      ok(!e3.length, "no page errors: " + e3.join(" | "));
      await c3.close();
    }

    /* 5. Chrome's newer features, used only where it has them; phones that can't caption and record at once */
    const SLIDES = "Membrane Transport\nSodium Potassium Pump\nThe Sodium Potassium Pump moves three sodium ions out\nFacilitated Diffusion\nFacilitated Diffusion uses channel proteins\nOsmosis and Tonicity\nOsmosis moves water toward solute";
    const run5 = async (o, secs, then) => {
      const c5 = await browser.newContext({viewport: {width: 1200, height: 900}, permissions: ["microphone"], serviceWorkers: "block"});
      const seed = Object.assign({}, SEED, {files: [{id: "F1", name: "Week 3 Slides.txt", courseId: "c1", folderId: "", kind: "file", taskIds: [], desc: "", url: "", created: 1, updated: 2, revs: [{assetId: "u/test/w3.txt", size: SLIDES.length, type: "text/plain", at: 1, name: "Week 3 Slides.txt"}]}]});
      await c5.addInitScript(([seed, txt]) => { window.__SB_TEST = true; if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); }
        const q = indexedDB.open("studyboard-files", 1); q.onupgradeneeded = () => q.result.createObjectStore("f");
        q.onsuccess = () => { const b = new Blob([txt], {type: "text/plain"}); q.result.transaction("f", "readwrite").objectStore("f").put({blob: b, size: b.size, type: b.type, at: Date.now()}, "u/test/w3.txt"); }; }, [seed, SLIDES]);
      await c5.addInitScript(fakeChrome, o);
      const p5 = await c5.newPage(), e5 = []; p5.on("pageerror", e => e5.push(e.message));
      await p5.goto(base); await p5.waitForTimeout(900);
      const openRec = async () => { await p5.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "lec-open"; b.dataset.go = "rec"; b.dataset.course = "c1"; document.body.appendChild(b); b.click(); b.remove(); }); await p5.waitForSelector('[data-act="lec-start"]', {timeout: 8000}); };
      await openRec(); await p5.check("#lecCap"); await p5.click('[data-act="lec-start"]');
      await p5.waitForTimeout(secs * 1000);
      const out = await p5.evaluate(() => { const R = window.__sbProStudy.rec(); return {S: window.__SR, captions: !!R.captions, clash: R.capClash || "", pieces: R.pieces.length, toast: (document.querySelector("#toastMsg") || {}).textContent || "", flag: localStorage.getItem("studyboard:capClash")}; });
      if (then) await then(p5, openRec, out);
      ok(!e5.length, "no page errors: " + e5.join(" | ")); await c5.close(); return out;
    };
    // on-device: downloadable, asked for at Start; captions move on device at a restart once it's there
    let o5 = await run5({avail: "downloadable"}, 12);
    ok(o5.S.installs === 1 && !o5.S.runs[0].local && o5.S.runs.slice(-2).every(x => x.local), "on-device recognition is downloaded once and used from the next session: " + o5.S.runs.map(x => x.local ? "L" : "c").join(""));
    ok(o5.S.sync >= 2 && o5.captions, "each session starts again straight from the last one's end, not after a timer (so a tab in the background isn't left without captions)");
    ok(o5.S.runs.some(x => x.phrases.includes("Sodium Potassium Pump") && x.phrases.includes("Facilitated Diffusion")), "the course's slides boost their terms: " + JSON.stringify((o5.S.runs.find(x => x.phrases.length) || {}).phrases || []).slice(0, 200));
    // on-device that fails, and boosting Chrome refuses: both off, captions go on
    o5 = await run5({avail: "available", localErr: "language-not-supported", phrasesErr: true}, 14);
    const lr = o5.S.runs.map(x => (x.local ? "L" : "c") + (x.phrases.length ? "p" : ""));
    ok(o5.captions && o5.pieces > 4 && o5.S.runs.slice(-2).every(x => !x.local && !x.phrases.length), "on-device or boosting that fail are turned off and captions go on: " + lr.join(" "));
    // this phone can't caption and record at once
    o5 = await run5({captureErr: true}, 3, async (p5, openRec) => {
      await p5.evaluate(() => { indexedDB.deleteDatabase("studyboard-lecture-drafts"); }); await p5.reload(); await p5.waitForTimeout(900);
      await p5.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); }); await openRec();
      ok(!(await p5.isChecked("#lecCap")) && /took the microphone from the recording/.test(await p5.textContent(".lec-capwarn")), "next time on this device, captions start off and say why");
    });
    ok(o5.clash === "busy" && !o5.captions && o5.flag === "1" && /can't show live captions and record at the same time/.test(o5.toast), "a microphone the captions can't get: captions off, the recording goes on, and it says so: " + o5.toast);
    // the recording's microphone muted by the speech service
    o5 = await run5({avail: "no"}, 2, async p5 => {
      await p5.evaluate(() => window.__sbProStudy.rec().stream.getAudioTracks()[0].dispatchEvent(new Event("mute"))); await p5.waitForTimeout(400);
      const r = await p5.evaluate(() => { const R = window.__sbProStudy.rec(); return {clash: R.capClash, view: R.view, mr: R.mr && R.mr.state, captions: !!R.captions}; });
      ok(r.clash === "muted" && r.view === "rec" && r.mr === "recording" && !r.captions, "the recording's microphone going quiet under captions: captions off, still recording " + JSON.stringify(r));
    });

    /* 6. The microphone, as far as a page can choose: one channel, no voice-call clean-up, no voice isolation; live captions hear
          the recording's own microphone (a boosted copy) where the browser takes a track; the microphone picked is used; a
          lecturer who is barely there gets a hint */
    {
      const c6 = await browser.newContext({viewport: {width: 1200, height: 900}, permissions: ["microphone"], serviceWorkers: "block"});
      await c6.addInitScript(seed => { window.__SB_TEST = true; if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); } }, SEED);
      await c6.addInitScript(fakeTrackSR);
      const p6 = await c6.newPage(), e6 = []; p6.on("pageerror", e => e6.push(e.message));
      await p6.goto(base); await p6.waitForTimeout(900);
      const open6 = async () => { await p6.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "lec-open"; b.dataset.go = "rec"; b.dataset.course = "c1"; document.body.appendChild(b); b.click(); b.remove(); }); await p6.waitForSelector('[data-act="lec-start"]', {timeout: 8000}); };
      await open6(); await p6.check("#lecCap"); await p6.click('[data-act="lec-start"]'); await p6.waitForTimeout(2500);
      const m6 = await p6.evaluate(() => { const R = window.__sbProStudy.rec(), t = R.stream.getAudioTracks()[0]; return {asked: window.__asked[0].audio, ch: t.getSettings().channelCount, bits: R.mr.audioBitsPerSecond, raw: t.id, cap: R.capIn && R.capIn.id, got: window.__SR.got, via: !!(R.sr && R.sr.viaTrack)}; });
      ok(m6.asked.echoCancellation === false && m6.asked.noiseSuppression === false && m6.asked.autoGainControl === false && m6.asked.voiceIsolation === false && m6.asked.channelCount.exact === 1 && m6.bits === (m6.ch > 1 ? 64000 : 48000), "the microphone is asked for in one channel with no voice-call clean-up or voice isolation (opened in " + m6.ch + ", recorded at " + m6.bits + " bit/s): " + JSON.stringify(m6.asked));
      ok(m6.via && m6.got.length >= 1 && m6.got[0] && m6.got[0].kind === "audio" && m6.got[0].id === m6.cap && m6.cap !== m6.raw, "live captions hear the recording's microphone, as a boosted copy (not a second microphone)");
      // a lecturer barely there: the hint (watched over a short window here)
      await p6.evaluate(() => { const L = window.__sbProStudy.lecture.lvl; L.wait = 0; L.min = 5; const R = window.__sbProStudy.rec(); R.lvl = {n: Array(250).fill(1), at: 0}; });
      await p6.waitForFunction(() => { const h = document.querySelector(".lec-lvlhint"); return h && !h.hidden; }, null, {timeout: 5000}).catch(() => {});
      const far = await p6.evaluate(() => { const h = document.querySelector(".lec-lvlhint"); return h && !h.hidden ? h.textContent : ""; });
      ok(/sounds far away/.test(far), "a lecturer who is barely heard gets a hint: " + far);
      await p6.click('[data-act="lec-stop"]'); await p6.waitForTimeout(1200);
      await p6.evaluate(() => { indexedDB.deleteDatabase("studyboard-lecture-drafts"); }); await p6.reload(); await p6.waitForTimeout(900);
      await p6.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); });
      // the microphones, by name now the browser has allowed one: picked, and used next time
      await open6(); await p6.waitForSelector("#lecMic", {timeout: 4000});
      const opts = await p6.$$eval("#lecMic option", o => o.map(x => ({v: x.value, t: x.textContent})));
      ok(opts.length >= 3 && opts[0].v === "" && /Automatic/.test(opts[0].t), "the recorder offers this device's microphones by name: " + opts.map(o => o.t).join(", "));
      await p6.selectOption("#lecMic", opts[2].v); await p6.click('[data-act="lec-start"]'); await p6.waitForTimeout(1200);
      const a2 = await p6.evaluate(() => window.__asked[window.__asked.length - 1].audio);
      ok(a2.deviceId && a2.deviceId.exact === opts[2].v && /Fake Audio Input/.test(await p6.evaluate(() => window.__sbProStudy.rec().stream.getAudioTracks()[0].label)), "the microphone picked is the one recorded with");
      ok(!e6.length, "no page errors: " + e6.join(" | "));
      await c6.close();
    }

    /* 7. Continue Recording: stopped for a quiz, then more recorded onto it; joined as one file, the transcript and marks going on
          from where it stopped, one draft. Discard while continuing throws away only the new part. */
    {
      const c7 = await browser.newContext({viewport: {width: 1200, height: 900}, permissions: ["microphone"], serviceWorkers: "block"});
      await c7.addInitScript(seed => { window.__SB_TEST = true; if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); } }, SEED);
      const p7 = await c7.newPage(), e7 = []; p7.on("pageerror", e => e7.push(e.message));
      await p7.goto(base); await p7.waitForTimeout(900);
      await p7.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "lec-open"; b.dataset.go = "rec"; b.dataset.course = "c1"; document.body.appendChild(b); b.click(); b.remove(); });
      await p7.waitForSelector('[data-act="lec-start"]', {timeout: 8000});
      if (await p7.isChecked("#lecCap").catch(() => false)) await p7.uncheck("#lecCap");
      await p7.click('[data-act="lec-start"]'); await p7.waitForTimeout(1500);
      await p7.evaluate(() => { const R = window.__sbProStudy.rec(); R.pieces.push({t: 500, s: "Part one about osmosis."}); });
      await p7.click('[data-act="lec-mark"]'); await p7.waitForTimeout(1600);
      await p7.click('[data-act="lec-stop"]'); await p7.waitForSelector('[data-act="lec-cont"]', {timeout: 8000});
      const one = await p7.evaluate(() => { const R = window.__sbProStudy.rec(); return {dur: R.dur, id: R.draftId, text: R.text}; });
      ok(one.dur > 2500 && one.dur < 4500 && /Part one/.test(one.text), "stopped: the review screen offers Continue Recording");
      // a quiz: back later, more recorded onto it
      await p7.click('[data-act="lec-cont"]'); await p7.waitForSelector('[data-act="lec-stop"]', {timeout: 8000});
      const rec2 = await p7.evaluate(() => { const R = window.__sbProStudy.rec(); return {view: R.view, el: Date.now() - R.t0 - R.pausedMs, title: R.title}; });
      ok(rec2.view === "rec" && rec2.el >= one.dur, "recording again, the clock going on from " + Math.round(one.dur) + " ms");
      // Discard while continuing: only the new part goes
      await p7.waitForTimeout(800); await p7.click('[data-act="lec-discard"]'); await p7.waitForSelector("#askDlg[open]", {timeout: 4000});
      ok(/Throw Away the New Part/.test(await p7.textContent("#askDlg")), "Discard while continuing asks about the new part only");
      await p7.click("#askYes"); await p7.waitForSelector('[data-act="lec-cont"]', {timeout: 6000});
      const back = await p7.evaluate(() => { const R = window.__sbProStudy.rec(); return {view: R.view, dur: R.dur, id: R.draftId, text: R.text}; });
      ok(back.view === "review" && back.dur === one.dur && back.id === one.id && /Part one/.test(back.text), "and the recording before it is back as it was");
      // continue for real
      await p7.click('[data-act="lec-cont"]'); await p7.waitForSelector('[data-act="lec-stop"]', {timeout: 8000}); await p7.waitForTimeout(800);
      await p7.evaluate(() => { const R = window.__sbProStudy.rec(); R.pieces.push({t: R.contOff + 400, s: "Part two after the quiz."}); });
      await p7.click('[data-act="lec-mark"]'); await p7.waitForTimeout(1800);
      await p7.click('[data-act="lec-stop"]'); await p7.waitForSelector('[data-act="lec-cont"]', {timeout: 8000}); await p7.waitForTimeout(1200);
      const j = await p7.evaluate(async () => { const R = window.__sbProStudy.rec();
        let dec = 0; try { const ac = new OfflineAudioContext(1, 48000, 48000); dec = (await ac.decodeAudioData(await R.blob.arrayBuffer())).duration * 1000; } catch (e) { dec = -1; }
        const ds = await new Promise(res => { const q = indexedDB.open("studyboard-lecture-drafts"); q.onsuccess = () => { const db = q.result, names = [...db.objectStoreNames], out = {}; let left = names.length; if (!left) res(out);
          names.forEach(n => { const g = db.transaction(n).objectStore(n).getAllKeys(); g.onsuccess = () => { out[n] = g.result; if (!--left) res(out); }; }); }; });
        return {dur: R.dur, dec, id: R.draftId, text: R.text, marks: R.marks, tp: R.tp.map(p => p.t), toast: (document.querySelector("#toastMsg") || {}).textContent || "", ds, type: R.blob.type}; });
      ok(j.dur > one.dur + 2000 && j.dur < one.dur + 4500, "the review shows the whole length: " + Math.round(j.dur) + " ms");
      ok(j.dec > j.dur - 1200 && j.dec < j.dur + 1200, "the joined file plays all of it: decodes to " + Math.round(j.dec) + " ms (" + j.type + ")");
      ok(/Part one[\s\S]*Part two/.test(j.text) && j.marks.length === 2 && j.marks[1] > one.dur && j.tp.length === 2 && j.tp[1] > one.dur, "the transcript and marks go on from where it stopped: " + JSON.stringify({marks: j.marks, tp: j.tp}));
      ok(/Joined: 0:0\d in all/.test(j.toast) && j.id === one.id, "it says so, and it's still the same recording: " + j.toast);
      const keys = Object.values(j.ds).flat().map(String);
      ok(!keys.some(k => k.indexOf(one.id) < 0 && /^ld/.test(k)), "one draft, the joined one: " + keys.join(","));
      // saved, it's one class with all of it
      await p7.click('[data-act="lec-save"]'); await p7.waitForFunction(() => Object.values(window.__sbProStudy.state().files).some(f => f.tr && /Part two/.test(f.tr.text)), null, {timeout: 10000}).catch(() => {});
      const sv = await p7.evaluate(() => Object.values(window.__sbProStudy.state().files).filter(f => f.tr && /Part one/.test(f.tr.text)).map(f => ({dur: f.dur, two: /Part two/.test(f.tr.text)})));
      ok(sv.length === 1 && sv[0].two, "saved as one class: " + JSON.stringify(sv));
      ok(!e7.length, "no page errors: " + e7.join(" | "));
      await c7.close();
    }

    /* 3. A class saved before this fix (live captions that stopped after a minute, all stamped at 0:59): Transcribe with AI from its
          More menu transcribes the whole recording again, with the times through it */
    const OLD = ["Describe the evolution of therapies for psychiatric disorders.", "Distinguish between dominant theories and associated therapies.", "Identify how theories and therapies are applied in nursing care."];
    const oldText = OLD.join(" "), oldAt = []; { let i = 0; OLD.forEach((l, k) => { oldAt.push([i, k ? 59000 : 1000]); i += l.length + 1; }); }
    const L1 = {id: "L1", name: "NUR 210 Lecture, Dec 14", courseId: "c1", folderId: "lectures", kind: "file", taskIds: [], desc: "", url: "", dur: 30, created: Date.now() - 864e5, updated: Date.now() - 864e5,
      revs: [{assetId: "u/test/lec1.wav", size: 480044, type: "audio/wav", at: 1, name: "lec1.wav"}], tr: {text: oldText, by: "live", at: 1, tAt: oldAt}, lec: {org: "", sum: "", at: 1, marks: [12000]}};
    const ctx2 = await browser.newContext({viewport: {width: 1200, height: 900}, serviceWorkers: "block"}); ctx2.aiBodies = [];
    await ctx2.route(/generativelanguage\.googleapis\.com/, route => { const body = route.request().postData() || ""; ctx2.aiBodies.push(body);
      const reply = /summary of a university lecture/.test(body) ? {overview: "Therapies for psychiatric disorders.", sections: [{heading: "Therapies", points: ["Therapies changed over time."]}], takeaways: ["Theory shapes care."],
        qa: [{question: "Is ECT still used today?", answer: "Yes, for severe depression that hasn't responded to medication, under anesthesia."}, {question: "", answer: "dropped"}]}
        : /inline_data/.test(body) ? {text: "Welcome back. Today we cover therapies for psychiatric disorders. Then we compare the dominant theories. Last, how nurses apply them in care."} : {text: ""};
      route.fulfill({status: 200, contentType: "application/json", body: JSON.stringify({candidates: [{content: {parts: [{text: JSON.stringify(reply)}]}, finishReason: "STOP"}]})}); });
    await ctx2.addInitScript(seed => {
      window.__SB_TEST = true; window.__SB_ADULT = true;
      localStorage.setItem("studyboard:aiKeys", JSON.stringify({gemini: "AIzaTESTTESTTESTTESTTESTTEST12345"})); localStorage.setItem("studyboard:aiConsent", JSON.stringify({gemini: {v: 1, at: 1}}));
      if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); }
      const rate = 8000, len = rate * 30, buf = new ArrayBuffer(44 + len * 2), v = new DataView(buf), w = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
      w(0, "RIFF"); v.setUint32(4, 36 + len * 2, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, len * 2, true);
      const pcm = new Int16Array(buf, 44); for (let i = 0; i < len; i++) pcm[i] = Math.round(Math.sin(i / 8) * 600);
      const r = indexedDB.open("studyboard-files", 1); r.onupgradeneeded = () => r.result.createObjectStore("f");
      r.onsuccess = () => { const b = new Blob([buf], {type: "audio/wav"}); r.result.transaction("f", "readwrite").objectStore("f").put({blob: b, size: b.size, type: b.type, at: Date.now()}, "u/test/lec1.wav"); };
    }, Object.assign({}, SEED, {files: [L1]}));
    const p2 = await ctx2.newPage(), errs2 = [];
    p2.on("pageerror", e => errs2.push(e.message)); p2.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs2.push(m.text()); });
    await p2.goto(base); await p2.waitForTimeout(900);
    await p2.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "lec-view"; b.dataset.id = "L1"; document.body.appendChild(b); b.click(); b.remove(); });
    await p2.waitForSelector('.lec-more [data-act="lec-retr"]', {state: "attached", timeout: 6000});
    ok(/Transcribe with AI/.test(await p2.textContent('[data-act="lec-retr"]')), "a saved class with live captions offers Transcribe with AI under More");
    await p2.click(".lec-more summary"); await p2.click('[data-act="lec-retr"]');
    await p2.waitForFunction(() => { const f = window.__sbProStudy.state().files.L1; return f.tr && f.tr.by === "ai"; }, null, {timeout: 15000});
    const f2 = await p2.evaluate(() => window.__sbProStudy.state().files.L1);
    ok(/therapies for psychiatric disorders/.test(f2.tr.text) && /★ 0:12/.test(f2.tr.text) && !/Describe the evolution/.test(f2.tr.text), "the transcript is replaced by the AI's, keeping the marks");
    ok(ctx2.aiBodies.some(b => /inline_data/.test(b) && /audio\/wav/.test(b)), "the saved recording is what was sent");
    // (it had no summary yet, so that is written before it says it's done)
    await p2.waitForFunction(() => /transcribed/.test((document.querySelector("#toastMsg") || {}).textContent || ""), null, {timeout: 15000}).catch(() => {});
    ok(/Transcribe Again/.test(await p2.textContent('[data-act="lec-retr"]')) && /transcribed, with times/i.test(await p2.textContent("#toastMsg")), "and it says so: " + await p2.textContent("#toastMsg"));
    // the summary: a student's question the lecturer answered gets its own Questions and Answers section after it
    await p2.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "lec-make"; b.dataset.id = "L1"; b.dataset.doc = "sum"; document.body.appendChild(b); b.click(); b.remove(); });
    await p2.waitForFunction(() => { const f = window.__sbProStudy.state().files.L1; return f.lec && f.lec.sum; }, null, {timeout: 15000});
    const sumBody = ctx2.aiBodies.find(b => /summary of a university lecture/.test(b)) || "", sum = await p2.evaluate(() => window.__sbProStudy.state().files.L1.lec.sum);
    ok(/rhetorical questions they answer themselves/.test(sumBody) && /"qa"/.test(sumBody), "the summary asks for students' questions the lecturer answered, not the lecturer's own rhetorical ones");
    ok(/## Takeaways[\s\S]*## Questions and Answers\n• Q: Is ECT still used today\? A: Yes, for severe depression/.test(sum) && !/dropped/.test(sum), "they come after the summary, as Q and A: " + JSON.stringify(sum.slice(-160)));
    await p2.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); const b = document.createElement("button"); b.dataset.act = "lec-view"; b.dataset.id = "L1"; document.body.appendChild(b); b.click(); b.remove(); });
    await p2.waitForSelector(".lec-sumv .lec-q", {timeout: 6000}).catch(() => {});
    const qa = await p2.evaluate(() => { const q = document.querySelector(".lec-sumv .lec-q"), a = document.querySelector(".lec-sumv .lec-a"); return q && a ? [q.textContent, a.textContent] : null; });
    ok(qa && /^Q Is ECT/.test(qa[0]) && /^A Yes/.test(qa[1]), "shown with the question and answer on lines of their own: " + JSON.stringify(qa));
    ok(!errs2.length, "no page errors: " + errs2.slice(0, 3).join(" | "));
  } finally { await browser.close(); server.close(); }
  console.log(`lecture-recording e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
