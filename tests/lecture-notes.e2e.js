// node tests/lecture-notes.e2e.js
/* Take Notes while a class records (99-pro.js, 99-lecture-notes.js): the recorder's Take Notes button offers Write New Notes (a
   page with styles, lists, callouts, tables and drawings, each paragraph kept with its moment in the lecture) and Write on Slides
   (the class's slides with the pen on any device, a note for each slide, and the pages turned timing the recording to the slides
   while they're open). Saved, the page is a note that opens as a page again, and the lecture keeps when the slides were followed. */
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
const OUT = process.env.SHOTS || "";
const S1 = {id: "S1", name: "Membranes Slides.pdf", courseId: "c1", folderId: "notes", kind: "file", taskIds: [], desc: "", url: "", created: Date.now() - 864e5, updated: Date.now() - 864e5,
  revs: [{assetId: "u/test/slides.pdf", size: 9000, type: "application/pdf", at: 1, name: "Membranes Slides.pdf"}]};
const SEED = {v: 2, updated: 1, decks: [], notes: [], tasks: [], files: [S1], settings: {capacity: 15}, courses: [{id: "c1", name: "Biology", code: "BIO101", color: "#3B6FE0"}]};

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath, args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"]});
  try {
    const mk = await browser.newPage();
    await mk.setContent(["Osmosis and Tonicity", "Diffusion and carrier proteins", "Active Transport: the sodium potassium pump"].map(t => `<div style="page-break-after:always;font:28px sans-serif">${t}</div>`).join(""));
    const PDF = (await mk.pdf({format: "A5", landscape: true})).toString("base64"); await mk.close();
    const ctx = await browser.newContext({viewport: {width: 1200, height: 900}, permissions: ["microphone"], serviceWorkers: "block"});
    await ctx.addInitScript(seed => {
      window.__SB_TEST = true;
      try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); } } catch (e) {}
      const r = indexedDB.open("studyboard-files", 1); r.onupgradeneeded = () => r.result.createObjectStore("f");
      r.onsuccess = () => { const pdf = new Blob([Uint8Array.from(atob(seed.pdf), c => c.charCodeAt(0))], {type: "application/pdf"}); r.result.transaction("f", "readwrite").objectStore("f").put({blob: pdf, size: pdf.size, type: pdf.type, at: Date.now()}, "u/test/slides.pdf"); };
    }, Object.assign({}, SEED, {pdf: PDF}));
    const page = await ctx.newPage(), errs = [];
    page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await page.goto(base); await page.waitForTimeout(900);
    const shot = async name => { if (OUT) await page.screenshot({path: path.join(OUT, name + ".png")}); };
    const rec = () => page.evaluate(() => { const R = window.__sbProStudy.rec(); return R ? JSON.parse(JSON.stringify({view: R.view, ln: R.ln, typed: R.typed, turns: R.turns, follow: R.follow, sn: R.sn, el: R.t0 ? Date.now() - R.t0 - R.pausedMs : 0})) : null; });

    if (process.env.DBG) console.log("ERRS before clean", errs.length);
    /* Pure: what's kept of a page coming in is only the page */
    const cl = await page.evaluate(() => window.SBLNOTES.clean('<h1 onclick="x()">T</h1><script>alert(1)</script><img src="https://evil/x" onerror="a()" data-file="F1"><a href="javascript:alert(1)">j</a><a href="https://ok.example">o</a><p style="color:#c00;position:fixed;background-color:#ff0">c</p><iframe src="x"></iframe><svg viewBox="0 0 8 8"><path d="M0 0L5 5" stroke="url(javascript:x)" onload="y()"/></svg>'));
    ok(!/script|onerror|onclick|onload|javascript|iframe|position|evil/i.test(cl) && /<h1>T<\/h1>/.test(cl) && /href="https:\/\/ok\.example"/.test(cl) && /data-file="F1"/.test(cl) && /color:#c00/.test(cl), "a page is cleaned as it comes in: " + cl);

    if (process.env.DBG) console.log("ERRS after clean", errs.length);
    /* Lecture Capture: three ways in */
    const capture = () => page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "lec-open"; b.dataset.course = "c1"; document.body.appendChild(b); b.click(); b.remove(); });
    await capture(); await page.waitForSelector(".lcap-sheet .lcap-opt", {timeout: 8000});
    const opts = await page.$$eval(".lcap-sheet .lcap-opt b", bs => bs.map(b => b.textContent));
    ok(opts.join("|") === "Record Lecture|Take Notes|Record and Take Notes" && /Lecture Capture/.test(await page.textContent(".lcap-sheet .sheet-head")), "Lecture Capture offers " + opts.join(", "));
    await page.waitForTimeout(300); await shot("lc-1-choose");
    /* The recorder: Take Notes at the bottom, with its two ways */
    await page.click('[data-act="lcap-rec"]');
    await page.waitForSelector('[data-act="lec-start"]', {timeout: 8000});
    ok(await page.locator(".lec-how").count() === 0, "Record Lecture goes straight to the recorder, with no notes question");
    if (await page.isChecked("#lecCap").catch(() => false)) await page.uncheck("#lecCap");
    await page.click('[data-act="lec-start"]'); await page.waitForSelector('.lec-foot [data-act="lec-tn"]', {timeout: 8000});
    ok(/Take Notes/.test(await page.textContent('.lec-foot [data-act="lec-tn"]')), "recording: a Take Notes button at the bottom");
    await page.click('.lec-foot [data-act="lec-tn"]');
    const menu = await page.$$eval(".lec-tn-pop:not([hidden]) [role=menuitem] b", bs => bs.map(b => b.textContent));
    ok(menu.join("|") === "Write New Notes|Write on Slides", "it offers " + menu.join(" and "));
    await page.waitForTimeout(500); await shot("tn-1-menu");
    if (process.env.DBG) console.log("POP", await page.evaluate(() => { const p = document.querySelector(".lec-tn-pop"), r = p.getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), cs = getComputedStyle(p);
      let a = p, ops = []; while (a) { const c = getComputedStyle(a); if (c.opacity !== "1" || c.transform !== "none" || c.filter !== "none") ops.push(a.tagName + "." + a.className + " o=" + c.opacity + " t=" + c.transform); a = a.parentElement; }
      return {bg: cs.backgroundColor, top: top && top.tagName + "." + top.className, ops, foot: getComputedStyle(p.closest(".lec-foot, footer, .sheet-foot") || p).zIndex}; }));

    /* Write New Notes: a page, its paragraphs timed */
    await page.click('[data-act="lec-tn-page"]'); await page.waitForSelector(".ln-sheet #lnDoc", {timeout: 4000});
    ok(await page.locator(".ln-rec #lnClock").count() === 1 && await page.locator('[data-act="ln-mark"]').count() === 1, "the page shows the recording's time, with Mark and Pause");
    await page.click("#lnDoc"); await page.keyboard.type("# Membranes"); await page.keyboard.press("Enter");
    await page.keyboard.type("Water moves toward "); await page.keyboard.press("Control+b"); await page.keyboard.type("solute"); await page.keyboard.press("Control+b"); await page.keyboard.press("Enter");
    await page.waitForTimeout(1100);
    await page.keyboard.type("- isotonic: no net flow"); await page.keyboard.press("Enter"); await page.keyboard.type("hypertonic: cell shrinks"); await page.keyboard.press("Enter"); await page.keyboard.press("Enter");
    await page.keyboard.type("[] review tonicity for the quiz"); await page.keyboard.press("Enter"); await page.keyboard.press("Enter");
    if (process.env.DBG) console.log("DBG", await page.evaluate(() => ({sheet: !!document.querySelector(".ln-sheet"), n: document.querySelectorAll(".ln-bar summary").length, titles: [...document.querySelectorAll(".ln-bar summary")].map(x => x.title), html: (window.__sbProStudy.dlg().innerHTML || "").slice(0, 200)})));
    await page.click('.ln-bar summary[aria-label="Callout"]'); await page.click('[data-act="ln-callout"][data-id="def"]'); await page.keyboard.type("Osmosis: water across a membrane");
    await page.click('[data-act="ln-table"]'); await page.keyboard.type("Solution");
    await page.click('[data-act="ln-draw"]'); await page.waitForSelector("figure.ln-sketch > svg");
    const bx = await page.locator("figure.ln-sketch > svg").boundingBox();
    await page.mouse.move(bx.x + 40, bx.y + 40); await page.mouse.down(); for (let i = 1; i <= 8; i++) await page.mouse.move(bx.x + 40 + i * 25, bx.y + 40 + i * 9); await page.mouse.up();
    await page.click('[data-act="ln-pen"][data-id="arrow"]'); await page.locator("figure.ln-sketch > svg").scrollIntoViewIfNeeded(); await page.waitForTimeout(200); const b2 = await page.locator("figure.ln-sketch > svg").boundingBox(); await page.mouse.move(b2.x + 300, b2.y + 120); await page.mouse.down(); await page.mouse.move(b2.x + 420, b2.y + 60, {steps: 4}); await page.mouse.up();
    if (process.env.DBG) console.log("MARKS", await page.evaluate(() => [...document.querySelectorAll('[data-act="ln-mark"]')].map(b => { const r = b.getBoundingClientRect(); let p = b, path = []; while (p && path.length < 6) { path.push(p.tagName + "." + p.className); p = p.parentElement; } return {r: [r.x, r.y, r.width, r.height], path: path.join(" < ")}; })));
    await page.click('[data-act="ln-mark"]'); await page.waitForTimeout(900);
    await page.evaluate(() => { document.querySelector(".ln-scroll").scrollTop = 0; }); await page.waitForTimeout(200); await shot("tn-2a-top");
    await shot("tn-2-page");
    let r = await rec();
    const doc = r.ln && r.ln.doc || "";
    if (process.env.DBG) console.log("DOC", doc);
    ok(/<h1[^>]*>Membranes<\/h1>/.test(doc) && /<ul[^>]*>[\s\S]*isotonic[\s\S]*hypertonic/.test(doc) && /class="ln-todo"/.test(doc) && /ln-callout ln-c-def/.test(doc) && /<table class="ln-tbl">/.test(doc) && /<path[^>]*d="M/.test(doc) && /<path[^>]*class="ln-arw"[^>]*d="M[\d ]+L[\d ]+M[\d ]+L[\d ]+L[\d ]+"/.test(doc), "the page keeps a heading, a list, a checklist, a callout, a table and a drawing");
    ok(/font-weight: bold|font-weight:bold|<b>solute<\/b>|<strong>solute/.test(doc), "and bold text");
    const lines = r.typed.filter(l => l.s);
    ok(lines.length >= 6 && lines[0].s === "## Membranes" && lines.some(l => l.s === "• isotonic: no net flow") && lines.some(l => /^☐ review tonicity/.test(l.s)) && lines.some(l => /^📘 Definition: Osmosis/.test(l.s)), "its paragraphs are the recording's notes: " + lines.map(l => l.s).join(" / "));
    ok(lines.every(l => Number.isFinite(l.t)) && lines[lines.length - 1].t >= lines[0].t && lines[0].t > 0, "each kept with when it was written: " + lines.map(l => l.t).join(","));
    ok(await page.locator('#lnDoc [data-tc]').count() >= 5, "and the time shows beside each paragraph");
    const marks = await page.evaluate(() => window.__sbProStudy.rec().marks.length);
    ok(marks === 1 && /★ 0:0\d/.test(await page.textContent("#lnDoc")), "★ marks the moment in the recording and on the page");

    // back to the recorder: the page is a card there (no box to type in as well)
    await page.click('[data-act="ln-back"]'); await page.waitForSelector(".lec-body .lec-tncard", {timeout: 4000});
    ok(await page.locator("#rpRecNotes").count() === 0 && /Open Notes/.test(await page.textContent(".lec-tncard")), "back in the recorder, the notes page is a card that opens again");

    /* Write on Slides: the course's slides, the pen, a note on each slide, pages turned */
    await page.click('.lec-foot [data-act="lec-tn"]'); await page.click('[data-act="lec-tn-slides"]');
    const files = await page.$$eval('.lec-tn-pop [data-act="lec-tn-open"] b', bs => bs.map(b => b.textContent));
    ok(files.includes("Membranes Slides.pdf") && await page.locator('.lec-tn-pop [data-act="lec-tn-up"]').count() === 1, "Write on Slides offers the course's slides, or to upload them: " + files.join(", "));
    await page.waitForTimeout(500); await shot("tn-2b-pick");
    await page.click('[data-act="lec-tn-open"][data-id="S1"]'); await page.waitForSelector(".pdr-recbar", {timeout: 6000});
    await page.waitForFunction(() => { const R = window.SBPRO.reader(); return R && R.doc && R.pages && R.pages[0] && R.pages[0].done; }, null, {timeout: 10000}).catch(() => {});
    await page.waitForTimeout(600);
    ok(await page.locator("#inkBar").count() === 1 && await page.getAttribute("#inkModeBtn", "aria-pressed") === "true", "the slides open with the pen on (on a computer too)");
    ok(await page.locator("#lecPill").count() === 0, "the recording's time is in the slides' own bar, not the floating button");
    const pg = await page.locator(".pdr-page").first().boundingBox();
    await page.mouse.move(pg.x + 60, pg.y + 80); await page.mouse.down(); for (let i = 1; i <= 10; i++) await page.mouse.move(pg.x + 60 + i * 20, pg.y + 80 + i * 4); await page.mouse.up();
    await page.waitForTimeout(300);
    const strokes = await page.evaluate(() => { const s = window.__sbInk.session(); return s && s.store ? s.store.list().length : -1; });
    ok(strokes >= 1, "writing on a slide with the pen: " + strokes + " stroke");
    // like a presentation: the one slide, arrows either side, the slides in a strip below with this one marked
    const deck = () => page.evaluate(() => ({shown: [...document.querySelectorAll(".pdr-page")].filter(p => p.offsetParent).map(p => p.dataset.p), thumbs: document.querySelectorAll("#pdrStrip .pdr-th").length,
      cur: (document.querySelector('#pdrStrip .pdr-th[aria-current="true"]') || {dataset: {}}).dataset.id, left: document.querySelector(".pdr-arr-l").disabled, right: document.querySelector(".pdr-arr-r").disabled,
      drawn: document.querySelectorAll("#pdrStrip .pdr-th canvas").length}));
    await page.waitForTimeout(600);
    let D = await deck();
    ok(D.shown.join() === "1" && D.thumbs === 3 && D.cur === "1" && D.left && !D.right && D.drawn === 3, "the slides show one at a time, with a strip of all three below: " + JSON.stringify(D));
    await page.fill("#pdrSn", "Osmosis demo: red blood cells"); await page.waitForTimeout(300);
    await page.click(".pdr-arr-r"); await page.waitForTimeout(3600);
    D = await deck();
    ok(D.shown.join() === "2" && D.cur === "2" && !D.left, "the arrow on the right goes to the next slide: " + JSON.stringify(D));
    ok(await page.inputValue("#pdrSn") === "" && await page.textContent("#pdrSnN") === "2", "turning the page, the note box is that slide's");
    await page.fill("#pdrSn", "carrier proteins are specific");
    await page.click('#pdrStrip [data-id="3"]'); await page.waitForTimeout(1200);
    D = await deck();
    ok(D.shown.join() === "3" && D.cur === "3" && D.right, "a slide in the strip goes to it: " + JSON.stringify(D));
    await page.keyboard.press("Home"); await page.waitForTimeout(200); await page.click('#pdrStrip [data-id="1"]'); await page.waitForTimeout(400);
    ok(await page.inputValue("#pdrSn") === "Osmosis demo: red blood cells", "back on slide 1, its note is there");
    await shot("tn-3-slides");
    // a flag made while recording keeps the moment it was made, so it can play the lecture from there afterwards
    await page.click('#pdrAnno [data-id="fl"]'); await page.click('.pdr-pop [data-act="pdr-flag"][data-id="e"]'); await page.waitForTimeout(200); await page.keyboard.press("Escape");
    const fm = await page.evaluate(() => { const R = window.__sbProStudy.rec(), h = (window.__sbProStudy.state().files.S1.hl || []).find(x => x.m === "f"); return h && {fk: h.fk, p: h.p, rs: h.rs === R.t0, rt: h.rt}; });
    ok(fm && fm.fk === "e" && fm.p === 1 && fm.rs && fm.rt > 0, "a slide flagged On the Exam while recording keeps when in the lecture it was flagged: " + JSON.stringify(fm));
    await page.click('[data-act="lec-tn-back"]'); await page.waitForSelector(".lec-body .lec-tncards", {timeout: 4000});
    r = await rec();
    ok(r.turns.S1 && r.turns.S1.map(x => x[1]).join(",") === "0,1,2,0", "the pages turned are kept: " + JSON.stringify(r.turns.S1));
    ok(r.follow.S1 && r.follow.S1.length === 1 && r.follow.S1[0][1] > r.follow.S1[0][0] && r.follow.S1[0][0] <= r.turns.S1[0][0], "and when the slides were open to follow: " + JSON.stringify(r.follow.S1));
    ok(r.sn.S1 && r.sn.S1["1"].s === "Osmosis demo: red blood cells" && r.sn.S1["2"].s === "carrier proteins are specific" && Number.isFinite(r.sn.S1["2"].t), "a note for each slide, kept with its time");
    ok(/2 slides? followed|3 slides followed/.test(await page.textContent(".lec-tncards")) && /2 slide notes/.test(await page.textContent(".lec-tncards")), "the recorder shows the slides written on: " + (await page.textContent(".lec-tncards")).replace(/\s+/g, " "));
    await shot("tn-4-recorder");

    /* Stopped and saved: the page is a note that opens as a page; the lecture keeps the turns and when the slides were followed */
    await page.waitForTimeout(800);
    await page.click('[data-act="lec-stop"]'); await page.waitForSelector('[data-act="lec-save"]', {timeout: 10000});
    ok(await page.locator(".lec-body .lec-tncard").count() === 2, "the review shows the notes page and the slides");
    await shot("tn-5-review");
    await page.click('[data-act="lec-save"]');
    await page.waitForFunction(() => Object.values(window.__sbProStudy.state().files).some(f => f.folderId === "lectures"), null, {timeout: 10000});
    const sv = await page.evaluate(() => { const st = window.__sbProStudy.state(), f = Object.values(st.files).find(x => x.folderId === "lectures"), note = Object.values(st.notes).find(x => x.rp && x.rp.f === f.id);
      return {lec: f.lec, note: note && {id: note.id, text: note.text, doc: note.doc, k: note.rp.k}}; });
    ok(sv.lec.follow && sv.lec.follow.S1 && sv.lec.follow.S1.length === 1 && sv.lec.turns.S1.length === 4 && sv.lec.att.some(a => a.k === "file" && a.id === "S1"), "the saved class keeps the turns and when the slides were followed");
    ok(sv.note && /^BIO101[^\n]*: Notes\n## Membranes/.test(sv.note.text) && /Slide 1: Osmosis demo/.test(sv.note.text) && /Slide 2: carrier proteins/.test(sv.note.text), "one note: the page's paragraphs, then the notes on the slides: " + JSON.stringify(sv.note && sv.note.text.slice(0, 160)));
    ok(await page.evaluate(() => { const st = window.__sbProStudy.state(), L = Object.values(st.files).find(x => x.folderId === "lectures"), h = st.files.S1.hl.find(x => x.m === "f"); return !!L.lec.t0 && L.lec.t0 === h.rs; }), "the saved class keeps when it began, which ties the flag to it");
    ok(sv.note && /<h1[^>]*>Membranes/.test(sv.note.doc || "") && Object.keys(sv.note.k).length >= 6, "the note keeps the page, and the times of its lines: " + Object.keys(sv.note.k || {}).length);

    // opened again from the note: the page, to edit, with no recording bar
    await page.evaluate(id => { if (window.__sbProStudy.dlg().open) window.__sbProStudy.dlg().close(); const b = document.createElement("button"); b.dataset.act = "ln-open"; b.dataset.id = id; document.body.appendChild(b); b.click(); b.remove(); }, sv.note.id);
    await page.waitForSelector(".ln-sheet #lnDoc h1", {timeout: 4000});
    ok(await page.locator(".ln-rec").count() === 0 && /Membranes/.test(await page.textContent("#lnDoc h1")), "the saved note opens as its page");
    await page.click("#lnDoc h1"); await page.keyboard.press("End"); await page.keyboard.type(" and Transport"); await page.waitForTimeout(900);
    ok(await page.evaluate(id => /Membranes and Transport/.test(window.__sbProStudy.state().notes[id].doc) && /Membranes and Transport/.test(window.__sbProStudy.state().notes[id].text), sv.note.id), "edits to it are saved to the note");
    await page.click('[data-act="ln-done"]');

    /* Lecture Capture, Take Notes: no recording */
    await page.waitForTimeout(400);
    await capture(); await page.waitForSelector('[data-act="lcap-notes"]', {timeout: 4000}); await page.click('[data-act="lcap-notes"]');
    const how = await page.$$eval(".lcap-sheet .lcap-opt b", bs => bs.map(b => b.textContent));
    ok(how.join("|") === "Write New Notes|Write on Slides", "Take Notes offers " + how.join(" and "));
    const nNotes = () => page.evaluate(() => Object.keys(window.__sbProStudy.state().notes).length), before = await nNotes();
    await page.click('[data-act="lcap-page"]'); await page.waitForSelector(".ln-sheet #lnDoc", {timeout: 4000}); await page.waitForTimeout(800);
    ok(await page.locator(".ln-rec").count() === 0 && await nNotes() === before && /^BIO101 Notes/.test(await page.inputValue("#lnTitle")), "Write New Notes opens a page with no recording, and makes no note till something is written");
    await page.click("#lnDoc"); await page.keyboard.type("Kidney nephron: filtration then reabsorption"); await page.waitForTimeout(1000);
    const made = await page.evaluate(() => Object.values(window.__sbProStudy.state().notes).filter(n => /Kidney nephron/.test(n.text || "")).map(n => ({c: n.courseId, doc: !!n.doc, rp: !!n.rp})));
    ok(made.length === 1 && made[0].c === "c1" && made[0].doc && !made[0].rp, "written on, it's a note in the course that opens as its page: " + JSON.stringify(made));
    await page.click("#lnDoc"); await page.keyboard.type(" (cortex)"); await page.waitForTimeout(900);
    ok(await page.evaluate(() => Object.values(window.__sbProStudy.state().notes).filter(n => /Kidney nephron/.test(n.text || "")).length) === 1, "and more writing goes to the same note");
    await page.click('[data-act="ln-done"]'); await page.waitForTimeout(300);
    await capture(); await page.waitForSelector('[data-act="lcap-notes"]'); await page.click('[data-act="lcap-notes"]'); await page.click('[data-act="lcap-slides"]');
    ok(await page.locator('.lcap-sheet [data-act="lcap-open"][data-id="S1"]').count() === 1 && await page.locator('.lcap-sheet [data-act="lcap-up"]').count() === 1, "Write on Slides lists the course's slides, or uploads them");
    await page.click('[data-act="lcap-back"]'); ok(await page.locator('[data-act="lcap-page"]').count() === 1, "Back goes back a step"); await page.click('[data-act="lcap-slides"]');
    await page.click('[data-act="lcap-open"][data-id="S1"]'); await page.waitForSelector("#pdrStrip .pdr-th", {timeout: 6000}); await page.waitForTimeout(600);
    D = await deck();
    ok(D.thumbs === 3 && D.shown.length === 1 && await page.locator(".pdr-recbar").count() === 0, "the slides open like a presentation, with no recording bar: " + JSON.stringify(D));
    await page.keyboard.press("ArrowRight"); await page.waitForTimeout(400); D = await deck();
    ok(D.cur === String(Number(D.shown[0])) && D.shown.length === 1, "the arrow keys move between slides: " + JSON.stringify(D));
    // one row of annotation tools: Read and Edit PDF together, without the tools a student doesn't use in a lecture
    const anno = () => page.evaluate(() => { const vis = q => { const e = document.querySelector(q); return !!(e && e.offsetParent); };
      return {tools: [...document.querySelectorAll('#pdrAnno [data-act="pdr-anno"]')].map(b => b.dataset.id), on: (document.querySelector('#pdrAnno [aria-pressed="true"]') || {dataset: {}}).dataset.id,
        modes: vis(".pdr-bar .pdr-modes"), bar2: vis(".pdr-bar2"), ink: vis("#inkBar"), inkTools: vis('#inkBar [data-act="ink-tool"]'), pde: !!(window.SBPDE && SBPDE.active()), pdeBar: vis(".pde-bar"), pdeTools: vis(".pde-bar .pde-tools"),
        save: vis(".pdr-save"), marks: vis(".pde-marks"), noting: !!window.SBPRO.reader().noting, cols: vis("#pdrAnnoSub .pdr-col")}; });
    let A = await anno();
    ok(A.tools.join() === "pick,sel,pen,erase,add,mark,eq,pic,fl,pg" && !A.modes && !A.bar2, "one row of tools, with Equation and no Sign or Read / Edit switch: " + JSON.stringify(A));
    ok(A.on === "sel" && A.cols && await page.locator("#pdrAnnoSub .pdr-seg button").count() === 2, "Highlight is on to start, with its colours and its two ways (Select Text, Draw): " + JSON.stringify(A));
    await page.click('#pdrAnno [data-id="pen"]'); await page.waitForTimeout(200); A = await anno();
    ok(A.on === "pen" && A.ink && !A.inkTools && !A.pde, "Pen: its colours and sizes show under the row: " + JSON.stringify(A));
    await page.click('#pdrAnno [data-id="add"]'); await page.waitForTimeout(300); A = await anno();
    ok(A.on === "add" && A.pde && !A.ink && A.pdeBar && !A.pdeTools && !A.save, "Text turns Edit PDF on, with only its options showing: " + JSON.stringify(A));
    await page.click('#pdrAnno [data-id="mark"]'); await page.waitForTimeout(200); A = await anno();
    ok(A.on === "mark" && A.marks, "Shapes shows the shapes: " + JSON.stringify(A));
    await page.click('#pdrAnno [data-id="sel"]'); await page.waitForTimeout(200); A = await anno();
    ok(A.on === "sel" && !A.pde && !A.noting && !A.pdeBar && A.cols, "Highlight turns Edit PDF off: " + JSON.stringify(A));
    await page.click('#pdrAnnoSub .pdr-seg [data-id="hl"]'); await page.waitForTimeout(200); A = await anno();
    ok(A.on === "sel" && A.ink && !A.noting && await page.locator('#inkBar .pdr-seg [data-id="hl"][aria-pressed="true"]').count() === 1 && await page.evaluate(() => document.querySelector('#inkBar [data-act="ink-tool"][data-id="hl"]').getAttribute("aria-pressed")) === "true", "Highlight's Draw is the pen's highlighter, still under Highlight: " + JSON.stringify(A));
    await shot("lc-4-tools");
    const big = () => page.evaluate(() => { const c = document.querySelector(".pdr-page.on canvas"), r = c && c.getBoundingClientRect(); return {h: r ? Math.round(r.height) : 0, head: !!document.querySelector(".pdr-sheet > .sheet-head").offsetParent, strip: !!document.querySelector("#pdrStrip").offsetParent}; });
    const B0 = await big();
    await page.click('[data-act="pdr-deckv"][data-id="full"]:visible'); await page.waitForTimeout(900); const B1 = await big();
    await page.click('[data-act="pdr-deckv"][data-id="prev"]:visible'); await page.waitForTimeout(900); const B2 = await big();
    ok(!B1.head && B1.h > B0.h && !B2.strip && B2.h > B1.h, "Full Screen and hiding the previews make the slide bigger: " + JSON.stringify([B0, B1, B2]));
    await page.click('[data-act="pdr-deckv"][data-id="prev"]:visible'); await page.click('[data-act="pdr-deckv"][data-id="full"]:visible'); await page.waitForTimeout(600);
    ok((await big()).strip && (await big()).head, "and both come back");
    await page.click('#inkBar .pdr-seg [data-id="sel"]'); await page.waitForTimeout(200); A = await anno();
    ok(A.on === "sel" && !A.ink && !A.pde && !A.noting, "Select Text turns the rest off: " + JSON.stringify(A));
    /* The lecture tools: Select, flags, a page added after a slide, shapes on it, a note for each slide, All Slides, Export */
    const tool = id => page.click(`#pdrAnno [data-id="${id}"]`), rd = () => page.evaluate(() => { const R = window.SBPRO.reader(), f = window.__sbProStudy.state().files.S1;
      return {cur: R.cur, label: document.querySelector("#pdrPg").value, thumbs: [...document.querySelectorAll("#pdrStrip .pdr-th-n")].map(x => x.textContent).join(), tools: [...document.querySelectorAll('#pdrAnno [data-act="pdr-anno"]')].map(b => b.dataset.id).join(),
        blank: !!document.querySelector(".pdr-page.on .pdr-blank"), xp: (f.xp || []).length, hl: (f.hl || []).map(h => (h.m || "hl") + (h.fk || h.g || "") + "@" + h.p)}; });
    await tool("pick"); A = await anno();
    ok(A.on === "pick" && !A.cols && !A.ink && !A.pde, "Select is its own tool, above Highlight: " + JSON.stringify(A));
    await tool("sel");
    await tool("fl"); await page.waitForSelector('.pdr-pop [data-act="pdr-flag"]');
    const canPlay = await page.evaluate(() => { const L = Object.values(window.__sbProStudy.state().files).find(x => x.folderId === "lectures"); return !!(window.SBREPLAY && SBREPLAY.hasAudio(L)); });
    await page.keyboard.press("Home"); await page.waitForTimeout(300); await tool("fl");
    ok(await page.getAttribute('.pdr-pop [data-act="pdr-flag"][data-id="e"]', "aria-pressed") === "true" && await page.locator('.pdr-pop [data-act="pdr-play"]').count() === (canPlay ? 1 : 0) && await page.locator(".pdr-page.on .pdr-flag").count() === 1,
      "the flag from class shows on its slide" + (canPlay ? ", with Play From Here" : ""));
    await page.click('.pdr-pop [data-act="pdr-flag"][data-id="c"]'); await page.waitForTimeout(200); await page.keyboard.press("Escape");
    ok(await page.locator(".pdr-page.on .pdr-flag").count() === 2 && await page.locator('#pdrStrip .pdr-th[data-id="1"] .pdr-th-fl i').count() === 2, "Confused Here is added beside it, and the preview shows both");
    await page.keyboard.press("ArrowRight"); await page.waitForTimeout(300);
    await tool("pg"); await page.waitForTimeout(800); let X = await rd();
    ok(X.cur === 4 && X.label === "2a" && X.thumbs === "1,2,2a,3" && X.blank && X.xp === 1, "Add Page puts a blank page after the slide on screen, only when asked: " + JSON.stringify(X));
    ok(X.tools === "pick,sel,pen,erase,tx,sh,ph,fl,pg", "on the added page a PDF's tools are the ones kept beside it (Text, Shapes, Picture): " + X.tools);
    await tool("sh"); const pb = await page.locator(".pdr-page.on").boundingBox();
    await page.mouse.move(pb.x + pb.width * 0.3, pb.y + pb.height * 0.6); await page.mouse.down(); await page.mouse.move(pb.x + pb.width * 0.5, pb.y + pb.height * 0.4, {steps: 4}); await page.mouse.up(); await page.waitForTimeout(200);
    X = await rd();
    ok(X.hl.includes("garrow@4") && await page.locator(".pdr-page.on .pdr-shape.sel svg path").count() >= 2, "an arrow drawn on it is kept, and selected to move or resize: " + X.hl.join());
    await page.keyboard.press("ArrowLeft"); await page.waitForTimeout(300); X = await rd();
    ok(X.cur === 2 && X.tools === "pick,sel,pen,erase,add,mark,eq,pic,fl,pg", "the arrow keys step through the pages in order, and the PDF's own tools come back on its slides: " + JSON.stringify([X.cur, X.tools]));
    await page.click('[data-act="pdr-notes"]:visible'); await page.waitForSelector("#pdrNt"); await page.fill("#pdrNt", "Working: flux = P x dC");
    await page.click(".pdr-arr-r"); await page.waitForTimeout(500); X = await rd();
    ok(X.cur === 4 && X.hl.includes("sn@2") && await page.inputValue("#pdrNt") === "", "Notes keeps a note for each slide: " + X.hl.join());
    await page.click('[data-act="pdr-grid"]:visible'); await page.waitForSelector("#pdrGridList .pdr-gt");
    ok(await page.locator("#pdrGridList .pdr-gt").count() === 4, "All Slides shows every slide and the added page");
    await page.click('[data-act="pdr-grid-f"][data-id="flag"]'); await page.waitForTimeout(200);
    const flagged = await page.$$eval("#pdrGridList .pdr-gt:not([hidden])", a => a.map(b => b.dataset.id).join());
    await page.click('[data-act="pdr-grid-f"][data-id="all"]'); await page.fill("#pdrGridQ", "flux"); await page.waitForTimeout(900);
    const found = await page.$$eval("#pdrGridList .pdr-gt:not([hidden])", a => a.map(b => b.dataset.id).join());
    ok(flagged === "1" && found === "2", "it filters to the flagged slides, and searches the slides and your notes: " + flagged + " / " + found);
    await page.keyboard.press("Enter"); await page.waitForTimeout(300); X = await rd();
    ok(X.cur === 2 && await page.locator("#pdrGrid").count() === 0, "Enter opens the slide found");
    await page.evaluate(() => { window.__print = window.print; window.print = () => { window.__pdx = [...document.querySelectorAll("#sbPrint .pdx-pg .pdx-cap")].map(x => x.textContent.trim().replace(/\s+/g, " ")); }; });
    await page.click('[data-act="pdr-export"]:visible'); await page.click('.pdr-pop [data-act="pdr-export-go"][data-id="mine"]'); await page.waitForFunction(() => window.__pdx, null, {timeout: 15000});
    const pdx = await page.evaluate(() => { window.print = window.__print; return {caps: window.__pdx, note: /flux = P x dC/.test(document.querySelector("#sbPrint").textContent), arrow: document.querySelectorAll("#sbPrint .pdr-shape").length, open: !!window.SBPRO.reader()}; });
    ok(/^Slide 1 .*On the Exam/.test(pdx.caps[0]) && pdx.caps[1] === "Slide 2" && pdx.caps[2] === "Page 2a" && pdx.note && pdx.arrow === 1 && pdx.open, "Export makes a PDF of the slides that were marked, with the flags, the note and the added page: " + JSON.stringify(pdx));
    await page.waitForTimeout(1700);
    await page.click(".pdr-arr-r"); await page.waitForTimeout(400); await page.click(".pdr-page.on .pdr-blank-x"); await page.click('.pdr-pop [data-act="pdr-xp-del2"]'); await page.waitForTimeout(700); X = await rd();
    ok(X.cur === 2 && X.thumbs === "1,2,3" && X.xp === 0 && !X.hl.some(h => /@4$/.test(h)), "Remove Page takes the page and what was on it, after asking: " + JSON.stringify(X));
    await page.click('[data-act="pdr-notes"]:visible'); await page.waitForTimeout(400);
    await page.evaluate(() => window.__sbProStudy.dlg().close()); await page.waitForTimeout(300);
    /* Record and Take Notes: the recorder asks how, and opens that as it starts */
    await capture(); await page.waitForSelector('[data-act="lcap-both"]'); await page.click('[data-act="lcap-both"]');
    await page.waitForSelector(".lec-how", {timeout: 4000});
    ok(await page.isChecked('input[name="lecHow"][value="page"]'), "Record and Take Notes asks how, Write New Notes first");
    await page.check('input[name="lecHow"][value="slides"]'); await page.waitForTimeout(200); await shot("lc-2-both");
    if (await page.isChecked("#lecCap").catch(() => false)) await page.uncheck("#lecCap");
    ok(await page.isChecked('input[name="lecSlide"][value="S1"]') && await page.locator('input[name="lecSlide"][value="up"]').count() === 1, "Write on Slides lists the course's slides in setup, the first picked, with Upload Slides");
    ok(/Record and Take Notes/.test(await page.textContent(".lec-sheet .sheet-head")), "the recorder is titled after the option picked");
    await page.click('[data-act="lec-start"]'); await page.waitForSelector(".pdr-recbar", {timeout: 8000});
    ok(await page.locator('.lec-tn-pop:not([hidden])').count() === 0, "as recording starts, the slides picked open straight away, with nothing to ask");
    await page.waitForTimeout(800); await shot("lc-3-deck");
    ok(await page.getAttribute('#pdrAnno [data-id="pen"]', "aria-pressed") === "true", "recording, the slides open with Pen on in the row");
    await page.click('[data-act="lec-tn-back"]'); await page.waitForSelector('[data-act="lec-discard"]'); await page.click('[data-act="lec-discard"]');
    await page.waitForSelector("#askDlg[open]", {timeout: 4000}).then(() => page.click("#askYes")).catch(() => {}); await page.waitForTimeout(400);
    await page.waitForTimeout(400);
    ok(!errs.length, "no page errors: " + errs.map(e => e.slice(0, 200)).join(" | "));

    // a phone: the menu and the page fit
    await page.setViewportSize({width: 390, height: 844});
    await capture(); await page.waitForSelector('[data-act="lcap-notes"]'); await page.click('[data-act="lcap-notes"]'); await page.click('[data-act="lcap-page"]');
    await page.waitForSelector(".ln-sheet #lnDoc", {timeout: 4000}); await page.click("#lnDoc"); await page.keyboard.type("# Cell transport"); await page.keyboard.press("Enter"); await page.keyboard.type("Passive: no energy needed"); await page.waitForTimeout(300);
    const fit = await page.evaluate(() => { const d = document.querySelector("dialog[open]").getBoundingClientRect(), p = document.querySelector(".ln-paper").getBoundingClientRect(); return {vw: document.documentElement.clientWidth, dw: Math.round(d.width), pr: Math.round(p.right), bold: document.querySelector('.ln-bar [data-id="bold"]').getAttribute("aria-pressed")}; });
    ok(fit.dw >= fit.vw - 16 && fit.pr <= fit.vw, "on a phone the notes page fills the screen (less the scroll bar's room the test browser keeps): " + JSON.stringify(fit));
    await shot("tn-6-phone");
    await page.click('[data-act="ln-done"]'); await page.waitForTimeout(300);
    console.log(n + " passed");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
