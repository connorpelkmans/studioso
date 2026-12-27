// node tests/present-phonemic.e2e.js: a laptop with no microphone records a practice run through the phone. Record Me offers
// "Use Your Phone as the Mic"; the phone remote page (present-remote.html) turns its mic on, records while the run goes (pausing
// with it), and sends the recording a piece a second, with what was said, over the encrypted link. The run on the laptop then
// has the recording (played back per slide) and the transcript. The realtime channel is relayed between the two pages here, since a
// websocket may not reach the server from a test box; the phone's speech recognition is stood in for.
const {chromium, executablePath} = require("./pw");
const path = require("path"), fs = require("fs"), http = require("http");
const ROOT = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let f; try { f = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname)); } catch (e) { res.writeHead(400); res.end(); return; }
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
const FX = path.join(__dirname, "fixtures"), OUT = require("os").tmpdir() + "/sbphonemic";
const SEED = {v: 2, updated: 1, tasks: [], files: [], notes: [], events: [], decks: [], settings: {}, courses: [{id: "c1", name: "Composition", code: "ENGL 102", color: "#7A4FD6"}]};
const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) process.exitCode = 1; };
// the realtime channel, relayed between the pages (any client either page makes)
const RELAY = () => {
  const chans = new Map();
  window.__rtRecv = (name, ev, payload) => { const c = chans.get(name); if (c) (c.h[ev] || []).forEach(f => f({payload})); };
  const fake = () => ({channel: name => { const c = {h: {}, on: (t, f, cb) => { (c.h[f.event] = c.h[f.event] || []).push(cb); return c; },
    subscribe: cb => { chans.set(name, c); setTimeout(() => cb && cb("SUBSCRIBED"), 50); return c; }, send: m => { window.__rtSend(name, m.event, m.payload); return Promise.resolve("ok"); }}; return c; },
    removeChannel: c => { chans.forEach((v, k) => { if (v === c) chans.delete(k); }); }});
  let lib; Object.defineProperty(window, "supabase", {configurable: true, get: () => lib, set: v => { lib = v && Object.assign({}, v, {createClient: (u, k, o) => (o && o.auth && /^sb-present-(rt|remote)$/.test(o.auth.storageKey)) ? fake() : v.createClient(u, k, o)}); }});
};
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;
  const b = await chromium.launch({executablePath, args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"]});
  const PAGES = [], errs = [], drops = {n: 0, on: true};
  async function page(who, vp, init, arg){
    const ctx = await b.newContext({viewport: vp, serviceWorkers: "block", permissions: ["microphone"]});
    // one piece of the phone's recording goes missing on the way, so the laptop has to ask for it again
    await ctx.exposeFunction("__rtSend", (name, ev, payload) => { if (who === "phone" && ev === "a" && drops.on && drops.n++ === 2) return; PAGES.forEach(q => { if (q.who !== who) q.p.evaluate(a => window.__rtRecv && window.__rtRecv(a[0], a[1], a[2]), [name, ev, payload]).catch(() => {}); }); });
    await ctx.addInitScript(RELAY);
    await ctx.addInitScript(init, arg);
    const p = await ctx.newPage(); PAGES.push({who, p});
    p.on("pageerror", e => errs.push(who + ": " + e.message)); p.on("console", m => { if (m.type() === "error" && !/Failed to load resource|WebSocket|realtime|supabase/i.test(m.text())) errs.push(who + ": " + m.text()); });
    return p;
  }
  // the laptop: no microphone at all
  const L = await page("laptop", {width: 1280, height: 800}, s => { window.__SB_TEST = true;
    const md = navigator.mediaDevices; md.enumerateDevices = async () => [{kind: "videoinput", deviceId: "cam", label: ""}];
    md.getUserMedia = async () => { const e = new Error("Requested device not found"); e.name = "NotFoundError"; throw e; };
    localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(s)); }, SEED);
  await L.goto("http://127.0.0.1:" + port + "/index.html");
  await L.waitForFunction(() => window.__sbSync && window.SBPRESENT && document.readyState === "complete", null, {timeout: 20000}); await L.waitForTimeout(800);
  await L.evaluate(() => { window.__sbPlanObj().isPro = () => true; const S = window.__sbSync; S.ui.tab = "flashcards"; S.render(); });
  await L.waitForTimeout(400); await L.click('.rv-tabs [data-id="present"]'); await L.waitForTimeout(300);
  await L.click('#view [data-act="pr-new"]'); await L.waitForSelector("#prFile", {state: "attached"});
  await L.setInputFiles("#prFile", FX + "/present-deck.pptx"); await L.waitForSelector(".pr-picked", {timeout: 15000});
  await L.fill("#prName", "Teen Sleep Talk"); await L.selectOption("#prCourse", "c1");
  await L.click('[data-act="pr-create"]'); await L.waitForSelector("#prStage .pr-play", {timeout: 15000}); await L.waitForTimeout(800);
  if (!(await L.isChecked("#prRecOn"))) { await L.check("#prRecOn"); await L.waitForTimeout(300); }
  await L.waitForSelector(".pr-micline", {timeout: 5000});
  const line = await L.textContent(".pr-micline");
  ok(/Recording through your phone|No microphone/.test(line), "with no microphone here, Record Me records through the phone: " + line.replace(/\s+/g, " "));
  // the QR code for the phone: opened as the remote and the mic
  ok(await L.locator('.pr-micline [data-act="pr-mic-phone"]').count() === 1, "it offers to connect the phone");
  await L.click('.pr-micline [data-act="pr-mic-phone"]');
  await L.waitForSelector(".pr-rm-qr[data-link]", {timeout: 15000});
  const link = await L.getAttribute(".pr-rm-qr", "data-link");
  ok(/present-remote\.html#/.test(link) && /records you/.test(await L.textContent("#prRemote")), "the phone remote's code is shown, saying it records you");
  await L.waitForTimeout(900); await L.screenshot({path: OUT + "-ready.png"});
  // the phone: its speech recognition stood in for (it hears a sentence every 1.2 seconds while running)
  const P = await page("phone", {width: 390, height: 844}, () => {
    window.SpeechRecognition = window.webkitSpeechRecognition = class { start(){ const me = this; me.iv = setInterval(() => { window.__phN = (window.__phN || 0) + 1; const txt = window.__phN % 2 ? "teens sleep about seven hours" : "but they need nine hours of sleep"; me.onresult && me.onresult({resultIndex: 0, results: [Object.assign({0: {transcript: txt}}, {isFinal: true})]}); }, 1200); } stop(){ clearInterval(this.iv); const me = this; setTimeout(() => me.onend && me.onend(), 10); } };
  });
  await P.goto(link.replace(/^https?:\/\/[^/]+/, "http://127.0.0.1:" + port));
  await P.waitForSelector("#mic:not([hidden]) #micb:not([hidden])", {timeout: 15000}).catch(async e => {
    // (fails now and then on a CI runner's first try, never here: say what each side showed, to find out why)
    const ph = await P.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 300)).catch(() => "?"), lp = await L.evaluate(() => ((document.querySelector("#prRemote") || {}).innerText || "").replace(/\s+/g, " ").slice(0, 300)).catch(() => "?");
    console.log("# phone showed: " + ph + "\n# laptop's remote panel: " + lp); throw e; });
  ok(/Use this phone as the mic/.test(await P.textContent("#mic")), "the phone offers to be the mic");
  await P.click("#micb"); await P.waitForTimeout(1200);
  ok(/Mic ready/.test(await P.textContent("#mic")), "its mic turns on, ready for the run: " + (await P.textContent("#mic")).replace(/\s+/g, " "));
  await L.waitForFunction(() => /Its mic is on/.test((document.querySelector(".pr-micline") || {}).textContent || ""), null, {timeout: 8000}).catch(() => {});
  ok(/Its mic is on/.test(await L.textContent(".pr-micline")), "the laptop shows the phone's mic is on");
  await P.screenshot({path: OUT + "-phone-ready.png"});
  // the run: the phone records, pauses with the run, and sends what was said
  await L.click('#prStage [data-act="pr-play"]'); await L.waitForTimeout(3500);
  ok(/Recording on this phone/.test(await P.textContent("#mic")), "the phone records while the run goes");
  await L.click('#prStage [data-act="pr-pp"]').catch(() => L.keyboard.press("p")); await L.waitForTimeout(1500);
  const paused = await P.textContent("#mic");
  await L.click('#prStage [data-act="pr-pp"]').catch(() => L.keyboard.press("p")); await L.waitForTimeout(800);
  ok(/Paused with the run/.test(paused), "and pauses with it: " + paused.replace(/\s+/g, " "));
  for (let k = 0; k < 5; k++) { await L.keyboard.press("ArrowRight"); await L.waitForTimeout(900); }
  const live = await L.evaluate(() => { const S = window.SBPRESENT.px.stage(); return {parts: S.pm ? S.pm.parts.filter(Boolean).length : 0, tr: S.tr.length, cap: (document.querySelector("#prCap") || {}).textContent || ""}; });
  ok(live.parts >= 5 && live.tr >= 3, "the recording and the words come in from the phone as the run goes: " + JSON.stringify(live));
  await L.evaluate(() => { const s = window.SBPRESENT.px.stage(); if (s) s.tgt = 1000; });
  await L.click('#prStage [data-act="pr-end"]');
  await L.waitForFunction(() => window.SBPRESENT.px.review(), null, {timeout: 20000});
  await L.waitForTimeout(800);
  const run = await L.evaluate(() => { const R = window.SBPRESENT.px.review(), r = R.run; return {audio: r.audio, phone: r.phoneMic, aOff: r.aOff, tr: (r.tr || []).length, words: (r.tr || []).map(x => x.s).join(" ").slice(0, 80), player: !!document.querySelector("#prStage .pr-player"), dur: R.audio ? R.audio.duration : 0, size: 0}; });
  const blobSize = await L.evaluate(async () => { const R = window.SBPRESENT.px.review(); const b = await window.SBPRESENT.px.get("audio:" + R.run.id); return b ? b.size : 0; });
  ok(run.audio && run.phone && blobSize > 4000, "the run keeps the phone's recording (a missed piece asked for again): " + blobSize + " bytes, starts " + run.aOff + " ms in");
  ok(run.tr >= 3 && /sleep/.test(run.words), "and what was said: " + run.words);
  ok(run.player, "the review plays it back");
  const segs = await L.evaluate(() => { const R = window.SBPRESENT.px.review(); return [R.run.seg[0], R.run.aOff]; });
  ok(Array.isArray(segs[0]) && segs[1] >= 0 && segs[1] < 3000, "the recording lines up with the run (it began " + segs[1] + " ms after the clock)");
  ok(/Recording sent|That run is over/.test(await P.textContent("body")), "the phone says the run is over");
  await L.screenshot({path: OUT + "-review.png"});
  ok(!errs.length, "no page errors: " + errs.join(" | "));
  console.log("present-phonemic.e2e: done" + (process.exitCode ? " with failures" : ", all passed"));
  await b.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
