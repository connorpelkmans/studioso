// node tests/present-notes.e2e.js: the review's notes check, in the app. A run of the six-slide fixture talk where the speaker says
// their notes in their own words (and one point a slide late, one not at all); the review marks each point made, partly made, made on
// the next slide or missed, and counts them in a "Your notes" tile. Then, with AI (Pro, a Gemini key here, its replies stood in for),
// the review asks once for the AI's verdict and shows it, with a note on what was missing; a second visit doesn't ask again; a free
// account's free presentation is checked by AI too.
const {chromium, executablePath} = require("./pw");
const path = require("path"), fs = require("fs"), http = require("http");
const ROOT = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".pptx": "application/octet-stream"};
const server = http.createServer((req, res) => {
  let f; try { f = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname)); } catch (e) { res.writeHead(400); res.end(); return; }
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
const FX = path.join(__dirname, "fixtures"), OUT = require("os").tmpdir() + "/sbnotes";
const SEED = {v: 2, updated: 1, tasks: [], files: [], notes: [], events: [], decks: [], settings: {}, courses: [{id: "c1", name: "Health", code: "HLTH 101", color: "#7A4FD6"}]};
const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) process.exitCode = 1; };
// What the speaker says on each slide. The fixture's notes:
// 1 "Hi everyone. Today I want to talk about something most of us do every night."  2 "Start with the numbers: seven hours versus nine."
// 3 "Ask the room: who looks at their phone last thing at night?"  4 "Two studies. The second one is the key: it's about when, not just how long. Pause before 'when'."
// 5 "Explain the chain: later sleep, same wake-up time, less sleep."  6 "End on what people can actually do tonight."
const SAY = [
  "hey everybody so today i'm going to talk about something nearly all of us do every single night",
  "okay so let's look at this chart",                                            // slide 2's point is made on slide 3 instead
  "so teenagers get about seven hours when they need nine hours and hands up who checks their phone right before bed last thing at night",
  "there were two studies and the second one is the important one because it's about when you sleep not just how long",
  "so yeah that's basically what the research says",                             // slide 5's point is never made
  "so to finish here's what you can actually do tonight put the phone in another room"];
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;
  const b = await chromium.launch({executablePath, args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"]});
  const ctx = await b.newContext({viewport: {width: 1280, height: 860}, serviceWorkers: "block", permissions: ["microphone"]});
  const asked = [];
  await ctx.route(/generativelanguage\.googleapis\.com/, route => {
    const body = route.request().postData() || ""; asked.push(body);
    // the AI's verdict: it understands "hands up" as asking the room, and that slide 5's chain wasn't explained
    const reply = /Slide 5/.test(body) ? {slides: [
      {slide: 1, points: [{n: 1, made: "yes", note: ""}]}, {slide: 2, points: [{n: 1, made: "no", note: "You gave the numbers on the next slide instead."}]},
      {slide: 3, points: [{n: 1, made: "yes", note: ""}]}, {slide: 4, points: [{n: 1, made: "yes", note: ""}, {n: 2, made: "yes", note: ""}, {n: 3, made: "partly", note: "You didn't pause before \"when\"."}]},
      {slide: 5, points: [{n: 1, made: "no", note: "You didn't explain the chain from later sleep to less sleep."}]}, {slide: 6, points: [{n: 1, made: "yes", note: ""}]}]} : {slides: []};
    route.fulfill({status: 200, contentType: "application/json", body: JSON.stringify({candidates: [{content: {parts: [{text: JSON.stringify(reply)}]}, finishReason: "STOP"}]})});
  });
  await ctx.addInitScript(seed => { window.__SB_TEST = true; window.__SB_ADULT = true;
    const SR = class { start(){ const me = this; me.iv = setInterval(() => { const txt = window.__say || ""; if (!txt || txt === me.last) return; me.last = txt; me.onresult && me.onresult({resultIndex: 0, results: [{0: {transcript: txt}, isFinal: true, length: 1}]}); }, 250); } stop(){ clearInterval(this.iv); this.onend && this.onend(); } abort(){ this.stop(); } };
    window.SpeechRecognition = SR; window.webkitSpeechRecognition = SR;
    localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1");
    if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(seed));
  }, SEED);
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error" && !/Failed to load resource|WebSocket|realtime|supabase/i.test(m.text())) errs.push(m.text()); });
  await p.goto("http://127.0.0.1:" + port + "/index.html");
  await p.waitForFunction(() => window.__sbSync && window.SBPRESENT && document.readyState === "complete", null, {timeout: 20000}); await p.waitForTimeout(800);
  await p.evaluate(() => { window.__sbPlanObj().isPro = () => true; const S = window.__sbSync; S.ui.tab = "flashcards"; S.render(); });
  await p.waitForTimeout(400); await p.click('.rv-tabs [data-id="present"]'); await p.waitForTimeout(300);
  await p.click('#view [data-act="pr-new"]'); await p.waitForSelector("#prFile", {state: "attached"});
  await p.setInputFiles("#prFile", FX + "/present-deck.pptx"); await p.waitForSelector(".pr-picked", {timeout: 15000});
  await p.fill("#prName", "Teen Sleep Talk"); await p.selectOption("#prCourse", "c1");
  await p.click('[data-act="pr-create"]'); await p.waitForSelector("#prStage .pr-play", {timeout: 15000}); await p.waitForTimeout(500);
  // the speaker turns on Record Me if the ready card offers it
  const rec = p.locator('#prStage [data-act="pr-rec"]'); if (await rec.count()) { const on = await rec.first().getAttribute("aria-pressed"); if (on !== "true") await rec.first().click(); await p.waitForTimeout(300); }
  await p.click('#prStage [data-act="pr-play"]'); await p.waitForTimeout(500);
  await p.evaluate(() => { const s = window.SBPRESENT.px.stage(); if (s) s.tgt = 1000; });
  for (let i = 0; i < SAY.length; i++) {
    await p.evaluate(t => { window.__say = t; }, SAY[i]); await p.waitForTimeout(1300);
    await p.keyboard.press("ArrowRight"); await p.waitForTimeout(400);
  }
  await p.waitForSelector(".pr-rrow", {timeout: 15000}); await p.waitForTimeout(800);
  const pts = async i => { await p.click(`.pr-rrow[data-i="${i}"]`); await p.waitForTimeout(350); return p.$$eval(".pr-check li", ls => ls.map(l => ({cls: l.className, txt: l.textContent.replace(/\s+/g, " ").trim()}))); };
  // the word check, without AI
  const s1 = await pts(0), s2 = await pts(1), s5 = await pts(4), s6 = await pts(5);
  ok(s1.length === 1 && s1[0].cls === "ok", "slide 1: said in other words, made: " + JSON.stringify(s1));
  ok(s2.length === 1 && s2[0].cls === "moved" && /On slide 3/.test(s2[0].txt), "slide 2: made on the next slide, and says so: " + JSON.stringify(s2));
  ok(s5.length === 1 && s5[0].cls === "miss" && /Missed/.test(s5[0].txt), "slide 5: not made: " + JSON.stringify(s5));
  ok(s6.length === 1 && s6[0].cls === "ok", "slide 6: made: " + JSON.stringify(s6));
  ok(/Matched to what you said/.test(await p.textContent(".pr-check-h")), "it says how it was checked (no AI)");
  const tile = (await p.textContent("#prNotesStat").catch(() => "")).replace(/\s+/g, " ");
  ok(/Your notes\s*\d+ of \d+/i.test(tile), "a Your notes tile counts the points made: " + tile);
  await pts(1); await p.click('.pr-check [data-act="pr-rsel"]'); await p.waitForTimeout(300);
  ok(await p.getAttribute('.pr-rrow[data-i="2"]', "aria-pressed") === "true", "On slide 3 opens slide 3");
  ok(asked.length === 0, "no AI was asked without AI set up");
  await p.screenshot({path: OUT + "-words.png"});
  // with AI: a Gemini key; the review asks once and shows its verdict
  // (keys are read when the app starts: the app starts again with one)
  await p.evaluate(() => { localStorage.setItem("studyboard:aiKeys", JSON.stringify({gemini: "AIzaTESTTESTTESTTESTTESTTEST12345"})); localStorage.setItem("studyboard:aiConsent", JSON.stringify({gemini: {v: 1, at: 1}})); });
  await p.reload(); await p.waitForFunction(() => window.__sbSync && window.SBPRESENT && document.readyState === "complete", null, {timeout: 20000}); await p.waitForTimeout(800);
  await p.evaluate(() => { window.__sbPlanObj().isPro = () => true; });
  const reopen = () => p.evaluate(async () => { const P = window.SBPRESENT.px; for (let k = 0; k < 40 && !P.all().length; k++) await new Promise(r => setTimeout(r, 100)); const x = P.all()[0]; return P.reviewOpen(x.id, x.runs[0].id, document.getElementById("prStage")); });
  await reopen(); await p.waitForFunction(() => { const R = window.SBPRESENT.px.review(); return R && R.run.notesAI && R.run.notesAI.at; }, null, {timeout: 15000}); await p.waitForTimeout(500);
  ok(asked.length === 1 && /present-notes|speaker notes/i.test(asked[0]) && /Slide 5/.test(asked[0]) && /Points:/.test(asked[0]), "the review asked the AI once, with each slide's points and words");
  const a5 = await pts(4), a4 = await pts(3), a2 = await pts(1);
  ok(a5[0] && a5[0].cls === "miss" && /explain the chain/i.test(a5[0].txt), "slide 5: the AI's note on what was missing: " + JSON.stringify(a5));
  ok(a4.length === 3 && a4[2].cls === "part" && /pause/i.test(a4[2].txt) && /Partly/.test(a4[2].txt), "slide 4: partly made, with why: " + JSON.stringify(a4));
  ok(a2[0] && /next slide/.test(a2[0].txt), "slide 2: the AI's word on it: " + JSON.stringify(a2));
  ok(/Checked by AI/.test(await p.textContent(".pr-check-h")), "it says the AI checked it");
  ok(/checked by AI/i.test(await p.textContent("#prNotesStat")), "the tile says so too: " + (await p.textContent("#prNotesStat")).replace(/\s+/g, " "));
  await p.screenshot({path: OUT + "-ai.png"});
  await reopen(); await p.waitForTimeout(1200);
  ok(asked.length === 1, "a second visit uses the saved verdict, without asking again");
  // a free account: this talk is its free presentation, which gets the AI check too (while the account has AI)
  await p.evaluate(() => { window.__sbPlanObj().isPro = () => false; window.SBPRESENT.px.all()[0].runs[0].notesAI = null; });
  await reopen(); await p.waitForTimeout(2500);
  ok(asked.length === 2 && /Checked by AI/.test(await p.textContent(".pr-check-h").catch(() => "")), "the free presentation is checked by AI too");
  ok(errs.length === 0, "no errors: " + errs.join(" | "));
  await b.close(); server.close();
  console.log("present-notes.e2e: done" + (process.exitCode ? ", with failures" : ", all passed"));
})().catch(e => { console.error(e); process.exit(1); });
