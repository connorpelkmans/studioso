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
    /* The recorder: Take Notes at the bottom, with its two ways */
    await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "lec-open"; b.dataset.course = "c1"; document.body.appendChild(b); b.click(); b.remove(); });
    await page.waitForSelector('[data-act="lec-start"]', {timeout: 8000});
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
    await page.fill("#pdrSn", "Osmosis demo: red blood cells"); await page.waitForTimeout(300);
    await page.evaluate(() => window.SBPRO.readerGo(2)); await page.waitForTimeout(3600);
    ok(await page.inputValue("#pdrSn") === "" && await page.textContent("#pdrSnN") === "2", "turning the page, the note box is that slide's");
    await page.fill("#pdrSn", "carrier proteins are specific");
    await page.evaluate(() => window.SBPRO.readerGo(3)); await page.waitForTimeout(1200);
    await page.evaluate(() => window.SBPRO.readerGo(1)); await page.waitForTimeout(400);
    ok(await page.inputValue("#pdrSn") === "Osmosis demo: red blood cells", "back on slide 1, its note is there");
    await shot("tn-3-slides");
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
    ok(sv.note && /<h1[^>]*>Membranes/.test(sv.note.doc || "") && Object.keys(sv.note.k).length >= 6, "the note keeps the page, and the times of its lines: " + Object.keys(sv.note.k || {}).length);

    // opened again from the note: the page, to edit, with no recording bar
    await page.evaluate(id => { if (window.__sbProStudy.dlg().open) window.__sbProStudy.dlg().close(); const b = document.createElement("button"); b.dataset.act = "ln-open"; b.dataset.id = id; document.body.appendChild(b); b.click(); b.remove(); }, sv.note.id);
    await page.waitForSelector(".ln-sheet #lnDoc h1", {timeout: 4000});
    ok(await page.locator(".ln-rec").count() === 0 && /Membranes/.test(await page.textContent("#lnDoc h1")), "the saved note opens as its page");
    await page.click("#lnDoc h1"); await page.keyboard.press("End"); await page.keyboard.type(" and Transport"); await page.waitForTimeout(900);
    ok(await page.evaluate(id => /Membranes and Transport/.test(window.__sbProStudy.state().notes[id].doc) && /Membranes and Transport/.test(window.__sbProStudy.state().notes[id].text), sv.note.id), "edits to it are saved to the note");
    await page.click('[data-act="ln-done"]');

    /* The slides now match the lecture: inside the stretch followed, the turned pages */
    await page.waitForTimeout(400);
    ok(!errs.length, "no page errors: " + errs.map(e => e.slice(0, 200)).join(" | "));

    // a phone: the menu and the page fit
    await page.setViewportSize({width: 390, height: 844});
    console.log(n + " passed");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
