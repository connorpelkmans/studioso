// node tests/replay.e2e.js
/* Lecture Replay: the player, times on the transcript, a note's lines and marks, the playing line lighting up, Fix Times,
   the pill after the sheet closes, Hear It on a card made from the lecture, and notes typed while recording */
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
const src = require("../scripts/app-files").source(), a = src.indexOf("/*REPLAY-START*/"), b = src.indexOf("/*REPLAY-END*/");
const R = new Function(src.slice(a, b) + "; return RPLAY;")();

// A 60-second lecture, a sentence every 6 seconds, saved with its timings
const SAID = ["Welcome everyone, today is about membranes.", "Osmosis moves water across a semipermeable membrane toward more solute.", "Tonicity compares the solute on both sides of the membrane.",
  "Diffusion moves particles from high concentration to low concentration.", "Facilitated diffusion uses channel proteins and carrier proteins.", "Active transport spends ATP to pump ions against the gradient.",
  "The sodium potassium pump sends three sodium out and two potassium in.", "Endocytosis wraps the plasma membrane around large particles.", "Phagocytosis is cell eating by white blood cells.", "Next week we start cell signaling and receptors."];
const pieces = SAID.map((s, i) => ({t: i * 6000, s})), TEXT = SAID.join(" "), TAT = R.anchorsFor(TEXT, pieces);
const NOTE = "Membranes lecture\n- osmosis: water goes to more solute\n- Na/K pump = 3 sodium out, 2 potassium in\n- phagocytosis: cell eating (white blood cells)\nask TA about lab 4";
function SEED(){
  const L1 = {id: "L1", name: "BIO101 Lecture, Membranes", courseId: "c1", folderId: "lectures", kind: "file", taskIds: [], desc: "", url: "", dur: 60, created: Date.now() - 864e5, updated: Date.now() - 864e5,
    revs: [{assetId: "u/test/lec1.wav", size: 960044, type: "audio/wav", at: 1, name: "lec1.wav"}],
    tr: {text: TEXT, by: "live", at: 1, tAt: TAT}, lec: {org: "## Membranes\n\n" + SAID.slice(0, 5).join(" ") + "\n\n## Transport\n\n" + SAID.slice(5).join(" "), sum: "", at: 1, marks: [36500], att: [{k: "note", id: "n1"}]}};
  const notes = [{id: "n1", text: NOTE, color: "yellow", x: 40, y: 40, z: 1, courseId: "c1", created: Date.now() - 864e5}];
  const decks = [{id: "d1", name: "BIO101 Lectures", courseId: "c1", created: 1, quizzes: [], cards: [
    {id: "k1", front: "What does the sodium potassium pump do?", back: "Sends three sodium out and two potassium in", box: 0, due: "", seen: 0, right: 0, wrong: 0, last: "", from: {k: "lecture", id: "L1", at: "2026-01-01"}}]}];
  // a second recording of the same lecture with its slides (a 4-page PDF) kept with it
  const L2 = Object.assign(JSON.parse(JSON.stringify(L1)), {id: "L2", name: "BIO101 Lecture, With Slides", created: Date.now() - 1000, lec: {org: "", sum: "", at: 1, att: [{k: "file", id: "F1"}]}});
  const F1 = {id: "F1", name: "Membranes Slides.pdf", courseId: "c1", folderId: "", kind: "file", taskIds: [], desc: "", url: "", created: Date.now() - 864e5, updated: Date.now() - 864e5,
    revs: [{assetId: "u/test/slides.pdf", size: 9000, type: "application/pdf", at: 1, name: "Membranes Slides.pdf"}]};
  // and a third, whose slides have one page nothing said matches (for Studyboard AI Pro to place)
  const L3 = Object.assign(JSON.parse(JSON.stringify(L2)), {id: "L3", name: "BIO101 Lecture, Unsure Slide", lec: {org: "", sum: "", at: 1, att: [{k: "file", id: "F2"}]}});
  const F2 = Object.assign(JSON.parse(JSON.stringify(F1)), {id: "F2", name: "Odd Slides.pdf", revs: [{assetId: "u/test/odd.pdf", size: 9000, type: "application/pdf", at: 1, name: "Odd Slides.pdf"}]});
  return {v: 2, updated: 1, decks, notes, tasks: [], files: [L1, L2, F1, L3, F2], settings: {capacity: 15}, courses: [{id: "c1", name: "Biology", code: "BIO101", color: "#3B6FE0"}]};
}
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath, args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"]});
  try {
    // the slides: four pages, each about part of what was said (paraphrased, as slides are)
    const mk = await browser.newPage();
    await mk.setContent(["Osmosis and Tonicity: water crosses a semipermeable membrane toward solute", "Diffusion: high to low concentration, facilitated by channel and carrier proteins",
      "Active Transport: ATP pumps ions against the gradient, the sodium potassium pump", "Endocytosis: phagocytosis by white blood cells wraps the plasma membrane"].map(t => `<div style="page-break-after:always;font:28px sans-serif">${t}</div>`).join(""));
    const PDF = (await mk.pdf({format: "A5"})).toString("base64");
    await mk.setContent(["Osmosis and Tonicity: water crosses a semipermeable membrane toward solute", "Quantum chromodynamics: quarks bound by gluon exchange",
      "Endocytosis: phagocytosis by white blood cells wraps the plasma membrane"].map(t => `<div style="page-break-after:always;font:28px sans-serif">${t}</div>`).join(""));
    const ODD = (await mk.pdf({format: "A5"})).toString("base64"); await mk.close();
    const ctx = await browser.newContext({viewport: {width: 1200, height: 900}, permissions: ["microphone"], serviceWorkers: "block"});
    await ctx.addInitScript(seed => {
      window.__SB_TEST = true;
      // live captions while recording, without Chrome's speech service (as the other recording tests do): the headless browser
      // CI runs freezes the page when SpeechRecognition.available() asks it about on-device captions
      class FakeSR { constructor(){ this.lang = ""; this.continuous = false; this.interimResults = false; }
        start(){ this.on = true; } stop(){ if (this.on) { this.on = false; setTimeout(() => this.onend && this.onend(), 0); } } abort(){ this.stop(); }
        addEventListener(){} removeEventListener(){}
        static available(){ return Promise.resolve("unavailable"); } }
      window.SpeechRecognition = window.webkitSpeechRecognition = FakeSR;
      try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); } } catch (e) {}
      // the recording, already on this device: a quiet 60-second tone
      const wav = () => { const rate = 8000, len = rate * 60, buf = new ArrayBuffer(44 + len * 2), v = new DataView(buf), w = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
        w(0, "RIFF"); v.setUint32(4, 36 + len * 2, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, len * 2, true);
        const pcm = new Int16Array(buf, 44); for (let i = 0; i < len; i++) pcm[i] = Math.round(Math.sin(i / 8) * 600); return new Blob([buf], {type: "audio/wav"}); };
      const r = indexedDB.open("studyboard-files", 1); r.onupgradeneeded = () => r.result.createObjectStore("f");
      r.onsuccess = () => { const b = wav(), os = r.result.transaction("f", "readwrite").objectStore("f"); os.put({blob: b, size: b.size, type: b.type, at: Date.now()}, "u/test/lec1.wav");
        const pdf = new Blob([Uint8Array.from(atob(seed.pdf), c => c.charCodeAt(0))], {type: "application/pdf"}); os.put({blob: pdf, size: pdf.size, type: pdf.type, at: Date.now()}, "u/test/slides.pdf");
        const odd = new Blob([Uint8Array.from(atob(seed.odd), c => c.charCodeAt(0))], {type: "application/pdf"}); os.put({blob: odd, size: odd.size, type: odd.type, at: Date.now()}, "u/test/odd.pdf"); };
    }, Object.assign(SEED(), {pdf: PDF, odd: ODD}));
    const page = await ctx.newPage(); const errs = [];
    page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await page.goto(base); await page.waitForTimeout(900);
    await page.evaluate(() => { const T = window.__sbProStudy; Object.defineProperty(window, "state", {get: () => T.state(), configurable: true}); Object.defineProperty(window, "dlg", {get: () => T.dlg(), configurable: true}); ["ui", "render"].forEach(k => { window[k] = T[k]; }); });
    const act = (x, id, data) => page.evaluate(([x, id, data]) => { const b = document.createElement("button"); b.dataset.act = x; if (id) b.dataset.id = id; Object.assign(b.dataset, data || {}); b.style.display = "none"; document.body.appendChild(b); b.click(); b.remove(); }, [x, id, data]);
    const st = () => page.evaluate(() => window.SBREPLAY.state());

    /* A concept map idea linked to 0:30 of the lecture: going there opens the lecture's view and plays from 0:30 */
    await page.evaluate(() => { const st = window.__sbProStudy.state(), c = st.courses.c1; c.maps = [{id: "mm", name: "Map", auto: false, created: 1, at: 1, add: [{id: "q", label: "Tone", at: {f: "L1", t: 30000}}], links: [{a: "root", b: "idea:q", label: ""}]}]; });
    await act("cm-open", "c1", {kind: "course", map: "mm"}); await page.waitForSelector('.cm-node[data-n="idea:q"]');
    await page.evaluate(() => { const S = SBCMAP.state(); S.sel = "idea:q"; }); await page.focus('.cm-node[data-n="idea:q"]'); await page.keyboard.press("Enter"); await page.keyboard.press("Enter");
    await page.waitForSelector(".lec-sheet .rp-dock", {timeout: 6000});
    await page.waitForFunction(() => { const s = window.SBREPLAY.state(); return s.fid === "L1" && s.playing && s.now >= 29000; }, null, {timeout: 8000});
    ok(true, "a concept map link to 0:30 opens the lecture and plays it from 0:30");
    await page.evaluate(() => { window.SBREPLAY.stop(); const d = document.querySelector("dialog[open]"); if (d) d.close(); }); await page.waitForTimeout(300);

    /* The lecture's sheet */
    await act("lec-view", "L1"); await page.waitForSelector(".lec-sheet .rp-dock", {timeout: 5000});
    ok(await page.locator(".lec-audio").count() === 0 && await page.locator(".rp-slot .rp-dock").count() === 1, "the lecture has one player under its views, in place of the plain audio control");
    ok(await page.locator('.rp-marks [data-act="rp-at"]').count() === 1 && /★ 0:36/.test(await page.textContent(".rp-marks")), "the ★ mark plays from its moment");
    ok(/Replay/.test(await page.textContent(".lec-att-list")), "each of Slides and Notes has Replay");
    await page.waitForFunction(() => window.SBREPLAY.state().fid === "L1", null, {timeout: 8000});
    ok(true, "the recording loads in the background");

    /* The transcript with times */
    await act("lec-doc", "L1", {doc: "org"}); await page.waitForSelector(".rp-doc", {timeout: 4000});
    // (each sentence now plays from its own moment too, and the ★ mark sits in the text: the paragraph chips are the plain .rp-chip buttons)
    const chips = await page.$$eval('.rp-doc button.rp-chip:not(.rp-star)', bs => bs.map(b => Number(b.dataset.t)));
    ok(chips.length === 2 && chips[0] === 0 && Math.abs(chips[1] - 30000) <= 1000, "each paragraph of the tidied transcript has its time: " + chips.join());
    const sents = await page.$$eval(".rp-doc .rp-sent", xs => xs.map(x => Number(x.dataset.t)));
    ok(sents.length >= 8 && sents.every((t, i) => i === 0 || t >= sents[i - 1]), "every sentence has its own time, in order: " + sents.join());
    ok(await page.locator(".rp-doc .rp-star").count() === 1, "the ★ mark shows in the transcript");
    await page.locator('.rp-doc button.rp-chip:not(.rp-star)').nth(1).click();
    await page.waitForFunction(() => window.SBREPLAY.state().playing, null, {timeout: 5000});
    let s = await st(); ok(s.now >= 27500 && s.now < 31500, "a time plays from just before it: " + Math.round(s.now));
    await page.waitForFunction(() => window.SBREPLAY.state().now > 30500, null, {timeout: 5000}); await page.waitForTimeout(300);
    ok(await page.evaluate(() => { const on = document.querySelector(".rp-doc .rp-on"); return !!on && /Active transport/.test(on.textContent); }), "the paragraph being said lights up");
    ok(await page.evaluate(() => /0:3\d/.test(document.querySelector(".rp-dock .rp-now").textContent)), "the player shows where it is");
    await page.click('.rp-dock [data-act="rp-skip"][data-d="-10"]'); s = await st();
    ok(s.now >= 18000 && s.now < 22500, "back 10 seconds: " + Math.round(s.now));
    await page.click('.rp-dock [data-act="rp-rate"]');
    ok(await page.evaluate(() => /1\.25×/.test(document.querySelector(".rp-rate").textContent) && localStorage.getItem("studyboard:replayRate") === "1.25"), "the speed changes and is remembered");
    await page.click('.rp-dock [data-act="rp-rate"]'); await page.click('.rp-dock [data-act="rp-rate"]'); await page.click('.rp-dock [data-act="rp-rate"]'); await page.click('.rp-dock [data-act="rp-rate"]'); await page.click('.rp-dock [data-act="rp-rate"]');
    ok(await page.evaluate(() => localStorage.getItem("studyboard:replayRate") === "1"), "and goes round to 1×");

    /* A note's lines */
    await act("lec-doc", "L1", {doc: ""}); await page.waitForSelector(".rp-row", {timeout: 4000});
    await page.click(".rp-row"); await page.waitForSelector(".rp-lines", {timeout: 4000});
    const lines = await page.$$eval(".rp-line", ls => ls.map(l => ({t: l.dataset.rpT == null ? null : Number(l.dataset.rpT), s: l.querySelector(".rp-txt").textContent})));
    const at = w => (lines.find(l => l.s.includes(w)) || {}).t;
    ok(Math.abs(at("osmosis") - 6000) <= 6000 && Math.abs(at("Na/K") - 36000) <= 6000 && Math.abs(at("phagocytosis") - 48000) <= 6000, "each line of a note written afterwards lands where it was said: " + JSON.stringify(lines));
    ok(at("ask TA") == null && await page.locator(".rp-line.untimed").count() >= 1, "a line about something else stays untimed");
    ok(at("Membranes lecture") === at("osmosis"), "the note's title takes the time of the first line under it");
    ok(/matched to the lecture/.test(await page.textContent(".rp-ihead")), "it says how many lines matched");
    await page.locator(".rp-line", {hasText: "Na/K"}).locator('[data-act="rp-at"]').click();
    await page.waitForFunction(t => window.SBREPLAY.state().now > t + 300, at("Na/K"), {timeout: 9000}); await page.waitForTimeout(300);
    ok(await page.evaluate(() => { const on = document.querySelector(".rp-lines .rp-on"); return !!on && /Na\/K/.test(on.textContent); }), "playing from a line lights it up");

    /* Fix Times */
    await page.click('[data-act="rp-fix"]'); await page.waitForSelector(".rp-set", {timeout: 3000});
    await page.evaluate(() => window.SBREPLAY.seek("L1", 12000, {lead: 0})); await page.waitForTimeout(300);
    await page.locator(".rp-set").last().click(); await page.waitForTimeout(300);
    const pins = await page.evaluate(() => state.files.L1.lec.pins && state.files.L1.lec.pins.n1);
    ok(pins && Object.keys(pins).length === 1 && Math.abs(Object.values(pins)[0] - 13000) < 2500, "Fix Times sets a line to the moment playing: " + JSON.stringify(pins));
    ok(await page.locator(".rp-line.fix").last().locator('[data-act="rp-unpin"]').count() === 1, "and it can be cleared");
    await page.click('[data-act="rp-fix"]'); await page.waitForTimeout(200);
    ok(await page.locator(".rp-chip.pinned").count() === 1, "a time set by hand shows as set");

    /* The pill */
    await page.evaluate(() => window.SBREPLAY.seek("L1", 20000, {lead: 0})); await page.waitForTimeout(200);
    await page.evaluate(() => dlg.close()); await page.waitForTimeout(400);
    ok(await page.locator("#rpPill").count() === 1 && /BIO101 Lecture, Membranes/.test(await page.textContent("#rpPill")), "closing the sheet while it plays leaves a small pill");
    await page.click('#rpPill [data-act="rp-toggle"]'); await page.waitForTimeout(200);
    ok(!(await st()).playing, "the pill pauses");
    await page.click('#rpPill [data-act="rp-stop"]'); await page.waitForTimeout(200);
    ok(await page.locator("#rpPill").count() === 0 && !(await st()).fid, "and stops");

    /* Hear It */
    await page.evaluate(() => { ui.tab = "flashcards"; render(); }); await page.waitForTimeout(200);
    await act("fc-study", "d1"); await page.waitForTimeout(300);
    await page.click('.rate [data-act="fc-flip"]'); await page.waitForSelector(".rp-hear", {timeout: 3000});
    ok(/BIO101 Lecture, Membranes/.test(await page.textContent(".rp-hear-row")), "a card from a lecture offers Hear It after its answer");
    await page.click(".rp-hear"); await page.waitForFunction(() => window.SBREPLAY.state().playing, null, {timeout: 8000});
    s = await st(); ok(s.fid === "L1" && s.now >= 30000 && s.now < 38000 && s.clipEnd > 0, "Hear It plays 30 seconds from where the card's words were said: " + Math.round(s.now));
    await page.evaluate(() => window.SBREPLAY.stop());

    /* The slides in the reader, with the lecture */
    await page.evaluate(() => window.SBPRO.openReader("F1", 1)); await page.waitForSelector("#rpRBar", {timeout: 8000});
    await page.waitForFunction(() => /Slide 1: /.test((document.querySelector("#rpRBar .rp-rb-st") || {}).textContent || ""), null, {timeout: 15000});
    const map = await page.evaluate(async () => { const m = await window.SBREPLAY.slideMap(state.files.L2, state.files.F1); return {n: m.n, t: m.slides.map(x => x.t), how: m.how}; });
    ok(map.n === 4 && map.how === "words" && [6000, 18000, 30000, 42000].every((t, i) => Math.abs(map.t[i] - t) <= 6000), "each slide is found where it was talked about: " + JSON.stringify(map));
    ok(/BIO101 Lecture, With Slides/.test(await page.textContent("#rpRBar")), "the reader shows the lecture the slides go with");
    await page.click('#rpRBar [data-act="rp-rb-slide"]');
    await page.waitForFunction(() => { const s = window.SBREPLAY.state(); return s.fid === "L2" && s.playing; }, null, {timeout: 8000});
    s = await st(); ok(Math.abs(s.now - Math.max(0, map.t[0] - 1500)) < 1500 && s.clipEnd > 0, "Play This Slide plays what was said about it: " + Math.round(s.now));
    await page.evaluate(() => window.SBPRO.readerGo(3));
    await page.waitForFunction(t => { const s = window.SBREPLAY.state(); return s.playing && Math.abs(s.now - t) < 2500; }, map.t[2] - 1500, {timeout: 6000});
    s = await st(); ok(s.clipEnd * 1000 > map.t[2] && s.clipEnd * 1000 <= map.t[3] + 3000, "turning to slide 3 plays its part of the lecture, and stops at its end: " + Math.round(s.now) + " to " + Math.round(s.clipEnd * 1000));
    await page.click('#rpRBar [data-act="rp-rb-follow"]');
    await page.evaluate(t => window.SBREPLAY.seek("L2", t, {lead: 0}), map.t[3] + 1000);
    await page.waitForFunction(() => window.SBPRO.reader().cur === 4, null, {timeout: 6000});
    ok(true, "Turn With Lecture turns to the slide being talked about");
    s = await st(); ok(s.playing && s.now >= map.t[3], "and the lecture keeps playing");
    await page.evaluate(() => window.SBREPLAY.seek("L2", 20000, {lead: 0})); await page.waitForTimeout(300);
    await page.click('#rpRBar [data-act="rp-rb-follow"]'); await page.evaluate(() => window.SBREPLAY.stop());
    const cur = await page.evaluate(() => window.SBPRO.reader().cur);
    await page.evaluate(() => window.SBREPLAY.seek("L2", 50000, {lead: 0})); await page.waitForTimeout(300);
    await page.click('#rpRBar [data-act="rp-rb-set"]'); await page.waitForTimeout(400);
    const pin = await page.evaluate(c => (state.files.L2.lec.pins || {}).F1 && state.files.L2.lec.pins.F1["p" + c], cur);
    ok(pin > 48000 && pin < 52000, `Set This Slide Here keeps slide ${cur} at the moment playing: ${pin}`);
    await page.waitForFunction(c => /set by you/.test(document.querySelector("#rpRBar .rp-rb-st").textContent), cur, {timeout: 5000});
    ok(true, "and the bar says so");
    await page.evaluate(() => { window.SBREPLAY.stop(); dlg.close(); }); await page.waitForTimeout(300);
    await act("lec-view", "L2"); await page.waitForSelector(".rp-row", {timeout: 5000}); await page.click(".rp-row"); await page.waitForSelector(".rp-lines .rp-line.page", {timeout: 8000});
    ok(await page.locator(".rp-lines .rp-line.page").count() === 4, "the lecture's view of the slides lists every page with its time");
    await page.waitForFunction(() => document.querySelectorAll(".rp-slide img[data-rp-thumb][src^='data:image']").length >= 2, null, {timeout: 10000});
    ok(true, "each slide shows its picture");
    ok(await page.locator(".rp-slide").nth(1).locator(".rp-marks-on").count() === 0, "a slide with nothing marked shows no marks");
    await page.locator(".rp-slide").nth(2).locator(".rp-snote-ta").fill("Remember: pump = 3 Na out, 2 K in");
    await page.locator(".rp-slide").nth(2).locator(".rp-snote-ta").blur(); await page.waitForTimeout(300);
    const sn = await page.evaluate(() => (state.files.F1.hl || []).filter(h => h.m === "n" && h.lec === "L2"));
    ok(sn.length === 1 && sn[0].p === 3 && /pump = 3 Na/.test(sn[0].cm) && sn[0].a === "u/test/slides.pdf", "a note typed beside a slide is kept on that slide: " + JSON.stringify(sn));
    await page.locator(".rp-slide").nth(2).locator("button.rp-annot").click();
    await page.waitForSelector("#rpRBar .rp-rb-back", {timeout: 8000});
    await page.waitForFunction(() => window.SBPRO.reader() && window.SBPRO.reader().cur === 3 && window.SBPRO.reader().fid === "F1", null, {timeout: 8000});
    ok(/With Slides/.test(await page.textContent("#rpRBar")), "Highlight and Draw on It opens the slides at that page, with this lecture's bar");
    await page.waitForSelector('.pdr-page[data-p="3"] .pdr-note', {timeout: 8000});
    ok(true, "and the slide's note shows on the page in the reader");
    await page.click("#rpRBar .rp-rb-back"); await page.waitForSelector(".rp-slide", {timeout: 8000});
    ok(/pump = 3 Na/.test(await page.locator(".rp-slide").nth(2).locator(".rp-snote-ta").inputValue()), "Back to the Lecture returns to the slides, note and all");
    await page.evaluate(() => { const f = state.files.F1; f.hl = (f.hl || []).concat([{id: "hx", a: "u/test/slides.pdf", p: 2, r: [[0.1, 0.1, 0.3, 0.05]], t: "channel and carrier proteins", cm: "GLUT1 is a carrier", c: "green", at: 1}]); });
    await act("rp-item", "L2", {k: "file", a: "F1"}); await page.waitForSelector(".rp-slide .rp-marks-on", {timeout: 8000});
    ok(/channel and carrier proteins/.test(await page.locator(".rp-slide").nth(1).locator(".rp-marks-on").textContent()) && /GLUT1 is a carrier/.test(await page.locator(".rp-slide").nth(1).textContent()), "what's highlighted and commented on a slide in the reader shows beside it");

    /* Slideshow: the slides full screen, the lecture playing */
    await page.evaluate(() => window.SBREPLAY.stop());
    await page.click('.rp-ihead [data-act="rp-show"]'); await page.waitForSelector("#rpShow[open] .rp-show-pic img[src^='data:image']", {timeout: 10000});
    await page.waitForFunction(() => window.SBREPLAY.state().fid === "L2" && window.SBREPLAY.state().playing, null, {timeout: 8000});
    ok(/Slide 1 of 4/.test(await page.textContent("#rpShow .rp-show-n")) && (await st()).now < 3000, "Slideshow opens on the first slide with the lecture playing from it");
    const smap = await page.evaluate(async () => (await window.SBREPLAY.slideMap(state.files.L2, state.files.F1)).slides.map(x => x.spans));
    await page.keyboard.press("ArrowRight"); await page.waitForTimeout(700);
    s = await st(); ok(/Slide 2 of 4/.test(await page.textContent("#rpShow .rp-show-n")) && s.playing && s.clipEnd === 0 && Math.abs(s.now - Math.max(0, smap[1][0][0] - 1500)) < 2000, "the next slide takes the lecture there and it keeps playing: " + Math.round(s.now));
    const away = await page.evaluate(async () => (await window.SBREPLAY.slideMap(state.files.L2, state.files.F1)).order.find(o => o.i !== 1 && o.b - o.a > 3000));
    await page.waitForTimeout(1600); await page.evaluate(t => window.SBREPLAY.seek("L2", t, {lead: 0}), away.a + 1000);
    await page.waitForFunction(n => new RegExp("Slide " + n + " of 4").test(document.querySelector("#rpShow .rp-show-n").textContent), away.i + 1, {timeout: 6000});
    ok(true, `the slides turn with the lecture (to slide ${away.i + 1})`);
    await page.keyboard.press(" "); await page.waitForTimeout(250); const paused = !(await st()).playing;
    await page.keyboard.press(" "); await page.waitForTimeout(250);
    ok(paused && (await st()).playing, "the space bar pauses and plays");
    await page.click('#rpShow [data-act="rp-ss-follow"]'); await page.evaluate(() => { window.SBREPLAY.stop(); });
    await page.keyboard.press("End"); await page.keyboard.press("ArrowLeft"); await page.waitForTimeout(300);
    await page.click('#rpShow [data-act="rp-ss-notes"]');
    ok(/Slide 3 of 4/.test(await page.textContent("#rpShow .rp-show-n")) && /pump = 3 Na/.test(await page.inputValue("#rpShow .rp-snote-ta")), "My Notes shows the slide's notes, to add to while listening");
    await page.click('#rpShow [data-act="rp-ss-go"][data-d="-1"]'); await page.waitForTimeout(300);
    ok(/Slide 2 of 4/.test(await page.textContent("#rpShow .rp-show-n")), "the arrows go between slides");
    s = await st(); ok(s.fid === "L2" && s.playing, "going to a slide plays the lecture from there even when it was stopped");
    await page.click('#rpShow [data-act="rp-ss-close"]'); await page.waitForTimeout(300);
    ok(await page.locator("#rpShow[open]").count() === 0 && (await st()).playing && await page.locator(".lec-view .rp-slide").count() === 4, "closing the slideshow goes back to the slides, still listening");
    await page.evaluate(() => { window.SBREPLAY.stop(); dlg.close(); }); await page.waitForTimeout(300);

    /* Studyboard AI Pro, only for the slide the words couldn't place */
    const plain = await page.evaluate(async () => { const m = await window.SBREPLAY.slideMap(state.files.L3, state.files.F2); return m.slides.map(x => [x.how, x.conf]); });
    ok(plain[1][0] === "est" && plain[0][0] === "words" && plain[2][0] === "words", "without AI, the slide nothing said matches is estimated: " + JSON.stringify(plain));
    await page.evaluate(() => { window.__ai = []; window.__sbReplayAi = async o => { window.__ai.push(o); return {data: {slides: [{slide: 2, sentence: 4}]}}; }; });
    await page.evaluate(() => window.SBPRO.openReader("F2", 2)); await page.waitForSelector("#rpRBar", {timeout: 8000});
    await page.waitForFunction(() => /Studyboard AI Pro/.test((document.querySelector("#rpRBar .rp-rb-st") || {}).textContent || ""), null, {timeout: 15000});
    const calls = await page.evaluate(() => window.__ai.map(o => ({task: o.task, text: o.parts[0].text})));
    ok(calls.length === 1 && calls[0].task === "slidemap" && /Slide 2: Quantum/.test(calls[0].text) && !/Slide 1: Osmosis/.test(calls[0].text) && !/Slide 3:/.test(calls[0].text), "only the unsure slide goes to Studyboard AI Pro, in one request");
    const ai = await page.evaluate(async () => { const m = await window.SBREPLAY.slideMap(state.files.L3, state.files.F2); return {sl: m.slides[1], kept: state.files.L3.lec.aiSlides.F2}; });
    ok(ai.sl.how === "ai" && Math.abs(ai.sl.t - 24000) <= 1000 && ai.kept && ai.kept.at[1] === ai.sl.t, "its answer places the slide and is kept with the lecture: " + JSON.stringify(ai));
    await page.evaluate(() => dlg.close()); await page.waitForTimeout(200);
    await page.evaluate(() => window.SBPRO.openReader("F2", 1)); await page.waitForSelector("#rpRBar", {timeout: 8000}); await page.waitForTimeout(1500);
    ok(await page.evaluate(() => window.__ai.length) === 1, "and it isn't asked again");
    await page.evaluate(() => dlg.close()); await page.waitForTimeout(200);

    /* On the free plan: a lecture made with a free capture keeps the slides with it; the others offer Pro */
    await page.evaluate(() => { localStorage.setItem("studyboard:paywall-test", "1"); state.files.L3.lec = Object.assign({}, state.files.L3.lec, {taste: true}); });
    ok(await page.evaluate(() => window.__sbProStudy && window.SBPRO.locked()), "(the free plan is on)");
    await page.evaluate(() => window.SBPRO.openReader("F1", 1)); await page.waitForSelector(".rp-rbar.locked", {timeout: 8000});
    ok(await page.locator('.rp-rbar [data-act="rp-rb-pro"] .pro-badge').count() === 1 && await page.locator("#rpRBar").count() === 0, "slides with a lecture recorded on Pro offer Pro, and play nothing");
    await page.evaluate(() => dlg.close()); await page.waitForTimeout(200);
    await page.evaluate(() => window.SBPRO.openReader("F2", 1)); await page.waitForSelector("#rpRBar", {timeout: 8000});
    ok(true, "slides with a lecture made with a free capture keep the lecture bar");
    await page.evaluate(() => dlg.close()); await page.waitForTimeout(200);
    await act("lec-view", "L2"); await page.waitForSelector(".rp-row", {timeout: 5000});
    ok(await page.locator(".rp-row .pro-badge").count() >= 1, "and in a Pro lecture's sheet, Review shows it's Pro");
    // a class a friend sent: its slide sync plays on the free plan; setting times yourself stays Pro
    await page.evaluate(() => { dlg.close(); state.files.L2.lec = Object.assign({}, state.files.L2.lec, {from: "Sam"}); }); await page.waitForTimeout(200);
    await act("lec-view", "L2"); await page.waitForSelector(".rp-row", {timeout: 5000});
    ok(await page.locator(".rp-row .pro-badge").count() === 0, "a class from a friend: Review isn't Pro on the free plan");
    await page.locator(".rp-row").first().click(); await page.waitForSelector('[data-act="rp-fix"]', {timeout: 5000});
    ok(await page.locator('[data-act="rp-fix"] .pro-badge').count() === 1 && await page.locator(".rp-line").count() > 0, "it opens with its times, and Fix Times shows it's Pro");
    await page.click('[data-act="rp-fix"]'); await page.waitForTimeout(500);
    ok(await page.locator('[data-act="rp-pin"]').count() === 0 && /Setting slide times yourself/.test(await page.evaluate(() => document.body.innerText)), "Fix Times explains it's Pro instead of changing the times");
    await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); }); await page.waitForTimeout(200);
    await page.evaluate(() => window.SBPRO.openReader("F1", 1)); await page.waitForSelector("#rpRBar", {timeout: 8000}).catch(() => {});
    ok(await page.locator("#rpRBar").count() === 1, "and the slides play along with it in the reader");
    await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); state.files.L2.lec = Object.assign({}, state.files.L2.lec); delete state.files.L2.lec.from; }); await page.waitForTimeout(200);
    await page.evaluate(() => { dlg.close(); localStorage.removeItem("studyboard:paywall-test"); }); await page.waitForTimeout(300);

    /* Notes typed while recording */
    await page.evaluate(() => { ui.tab = "courses"; render(); }); await act("lec-open", "", {course: "c1", go: "rec"}); await page.waitForTimeout(400);
    await page.click('[data-act="lec-start"]'); await page.waitForSelector("#rpRecNotes", {timeout: 8000});
    await page.click("#rpRecNotes"); await page.keyboard.type("Osmosis: water to more solute"); await page.waitForTimeout(1200);
    await page.keyboard.press("Enter"); await page.keyboard.type("Pump: 3 Na out 2 K in");
    // the slides turned in the reader while recording are kept with the lecture
    await page.evaluate(() => window.SBLEC.turn("F1", 1)); await page.waitForTimeout(600); await page.evaluate(() => { window.SBLEC.turn("F1", 2); window.SBLEC.turn("F1", 2); });
    await page.click('[data-act="lec-pause"]'); await page.waitForTimeout(150);
    ok(await page.inputValue("#rpRecNotes") === "Osmosis: water to more solute\nPump: 3 Na out 2 K in", "the notes box keeps its text when the recorder redraws");
    await page.click('[data-act="lec-pause"]'); await page.waitForTimeout(400);
    await page.click('[data-act="lec-stop"]'); await page.waitForSelector("#lecName", {timeout: 8000});
    ok(/Pump: 3 Na out/.test(await page.inputValue("#rpRecNotes")), "the typed notes show when the recording stops");
    await page.fill("#lecName", "Typed Notes Day"); await page.click('[data-act="lec-save"]'); await page.waitForSelector(".lec-done", {timeout: 10000});
    const saved = await page.evaluate(() => { const f = Object.values(state.files).find(x => x.name === "Typed Notes Day"); const nn = Object.values(state.notes).find(x => x.rp && x.rp.f === (f && f.id)); return {f, nn}; });
    const ks = saved.nn ? Object.values(saved.nn.rp.k) : [];
    ok(!!saved.f && !!saved.nn && /Typed Notes Day: My Notes\nOsmosis: water to more solute\nPump/.test(saved.nn.text) && saved.nn.courseId === "c1", "the typed notes are saved as a note with the lecture");
    ok(ks.length === 2 && ks[1] > ks[0] + 800 && ks[0] >= 0, "each line keeps when it was written: " + JSON.stringify(saved.nn && saved.nn.rp.k));
    ok(saved.f.lec.att.some(x => x.k === "note" && x.id === saved.nn.id), "and the note is on the lecture's Slides and Notes");
    const tu = saved.f.lec.turns && saved.f.lec.turns.F1;
    ok(tu && tu.length === 2 && tu[0][1] === 0 && tu[1][1] === 1 && tu[1][0] >= tu[0][0] + 400 && saved.f.lec.att.some(x => x.k === "file" && x.id === "F1"), "the slides turned while recording are kept with the lecture: " + JSON.stringify(tu));
    const tm = await page.evaluate(async id => { const m = await window.SBREPLAY.slideMap(state.files[id], state.files.F1); return {how: m.how, t: m.slides.map(x => x.t)}; }, saved.f.id);
    ok(tm.how === "shown" && tm.t[0] === null && tm.t[1] === 0, "and they set the slides' times exactly (a page shown under 3 seconds doesn't count; the first page has what was said before it): " + JSON.stringify(tm));
    ok(!errs.length, "no errors: " + errs.join(" | "));
    console.log(`\n${n} passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
