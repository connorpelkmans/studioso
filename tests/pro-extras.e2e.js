// node tests/pro-extras.e2e.js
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
const pad = x => String(x).padStart(2, "0");
const day = off => { const d = new Date(); d.setDate(d.getDate() + off); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const at = off => { const d = new Date(); d.setDate(d.getDate() + off); d.setHours(12, 0, 0, 0); return d.getTime(); };
const T = (id, title, course, due, extra) => Object.assign({id, title, courseId: course, type: "Assignment", due, start: due, status: "todo", priority: "med", created: 1000 + Number(id.replace(/\D/g, ""))}, extra || {});
const done = (id, title, course, due, doneOff, mark, w) => T(id, title, course, due, {status: "done", doneAt: at(doneOff), weight: w || null, mark: mark == null ? undefined : {got: mark, outOf: 100}});
// A one-page PDF with a drawing (12 separate strokes) and four short labels spread around it
function diagramPdf(){
  const lines = []; for (let i = 0; i < 12; i++) lines.push(`${200 + i * 10} 300 m ${260 + i * 10} 480 l S`);
  const label = (x, y, t) => `BT /F1 14 Tf ${x} ${y} Td (${t}) Tj ET`;
  const content = ["1 w", ...lines, label(60, 520, "Nucleus"), label(420, 520, "Ribosome"), label(60, 260, "Cell membrane"), label(420, 260, "Mitochondria"), label(250, 700, "An animal cell")].join("\n");
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>", `<< /Length ${content.length} >>\nstream\n${content}\nendstream`];
  let out = "%PDF-1.4\n"; const offs = [];
  objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length; out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
  return [...Buffer.from(out, "latin1")];
}
function SEED(){
  const tasks = [
    done("1", "Quiz 1", "c1", day(-60), -61, 70, 10), done("2", "Lab 1", "c1", day(-40), -42, 78, 10), done("3", "Quiz 2", "c1", day(-20), -21, 85, 10), done("4", "Lab 2", "c1", day(-4), -6, 92, 10),
    done("5", "Essay 1", "c2", day(-50), -50, 88, 20), done("6", "Essay 2", "c2", day(-30), -29, 80, 20), done("7", "Essay 3", "c2", day(-3), -3, 71, 20),
    done("8", "Reading 1", "c2", day(-9), -9), done("9", "Reading 2", "c1", day(-10), -11), done("10", "Reading 3", "c1", day(-12), -14)
  ];
  const focusLog = [];
  // one session today, so the week (Monday to Sunday) has focus time even when the test runs on a Monday
  [[-1, 15, 50, "c1"], [-2, 14, 60, "c1"], [-3, 16, 45, "c1"], [-4, 9, 15, "c2"], [-5, 10, 20, "c2"], [-2, 20, 30, "c1"], [-6, 13, 55, "c1"], [0, 8, 20, "c1"]].forEach(([o, h, m, c]) => focusLog.push({d: day(o), h, m, c, t: ""}));
  const card = (id, f, bk, box, due) => ({id, front: f, back: bk, box, due, seen: box ? 3 : 0, right: box ? 2 : 0, wrong: box ? 1 : 0, last: box ? day(-2) : ""});
  const decks = [{id: "d1", name: "Cell Biology", courseId: "c1", created: 1, cards: [card("k1", "ATP", "Energy currency", 2, day(0)), card("k2", "Osmosis", "Water moves", 3, day(2)), card("k3", "Lipid", "Fat", 0, "")], quizzes: []}];
  return {v: 2, updated: 1, decks, settings: {focusLog, fcDays: {[day(-2)]: 30, [day(-30)]: 40}}, courses: [
    {id: "c1", name: "Calculus II", code: "CALC2", color: "#3B6FE0"}, {id: "c2", name: "Psychology", code: "PSYC110", color: "#B86A00"}], tasks};
}
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const mkCtx = async (seed, free) => {
    const ctx = await browser.newContext({viewport: {width: 390, height: 844}});
    await ctx.addInitScript(([seed, free]) => {
      try {
        if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); }
        if (free) localStorage.setItem("studyboard:paywall-test", "1");
      } catch (e) {}
    }, [seed, !!free]);
    return ctx;
  };
  const open = async ctx => { const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message)); page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) page.errs.push(m.text()); }); await page.goto(base); await page.waitForSelector("#view", {state: "attached"}); await page.waitForTimeout(900); return page; };
  const act = (page, a, id) => page.evaluate(([a, id]) => { const b = document.createElement("button"); b.dataset.act = a; if (id) b.dataset.id = id; b.style.display = "none"; document.body.appendChild(b); b.click(); b.remove(); }, [a, id || ""]);
  const noOverflow = async (page, what) => { const o = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(o <= 0, "no horizontal scroll " + what + " (" + o + ")"); };
  try {
    // Pro
    const page = await open(await mkCtx(SEED()));
    await act(page, "wkr-open"); await page.waitForTimeout(400);
    // Coach (was Insights) lives in the Weekly Review: moves from the student's own week, each with one Apply
    ok(await page.locator(".wkr-sheet #wkrCoach").count() === 1, "Weekly Review has Coach");
    const line = (await page.locator("#wkrCoach").textContent()).replace(/\s+/g, " ");
    ok(/PSYC110 got .*study time (this|last) week.*its grade has gone from/.test(line) && await page.locator('#wkrCoach [data-act="coach-apply"]').count() >= 1, "Coach's first move says something real, with Apply: " + line);
    await page.keyboard.press("Escape"); await page.waitForTimeout(200);
    await act(page, "pro-ins-open"); await page.waitForTimeout(400);
    ok(await page.locator(".pro-ins-body").count() === 0 && await page.locator("#dlg #wkrCoach").count() === 1, "the old Insights button opens Coach in the Weekly Review");
    await noOverflow(page, "in Coach");
    await page.keyboard.press("Escape"); await page.waitForTimeout(200);

    await act(page, "plan-open"); await page.waitForTimeout(400);
    const sheet = await page.locator(".plan-sheet").textContent();
    // (E1: one grouped list replaces the long feature list; on Pro the sheet opens on Your Pro This Term)
    ok(/Your Pro This Term/.test(sheet) && /Autopilot/.test(sheet) && /Term Recap/.test(sheet), "the Pro sheet shows Your Pro This Term (Term Recap among the free things)");
    ok(/Try New Features First/.test(sheet) && /Show My Badge in Groups/.test(sheet), "early access and the supporter badge are offered");
    await page.click('[data-act="pro-early"]'); await page.waitForTimeout(250);
    ok(await page.evaluate(() => JSON.parse(localStorage.getItem("coursework:v2")).settings.early === true), "early access is saved in settings");
    await page.keyboard.press("Escape"); await page.waitForTimeout(200);

    // Focus timer: routines and Focus History
    await act(page, "pomo-open"); await page.waitForTimeout(400);
    ok(await page.locator('#pomoDlg .rt-chip[data-act="pro-rt"]').count() === 3, "the Focus timer offers three routines");
    await page.click('#pomoDlg .rt-chip[data-id="deep"]'); await page.waitForTimeout(300);
    ok(await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("coursework:v2")).settings; return s.pomo.focus === 50 && s.pomo.every === 3 && s.routine === "deep"; }), "Deep Work sets 50 minute sessions, a long break after 3");
    ok(await page.locator('#pomoDlg .rt-chip.on[data-id="deep"]').count() === 1 && /50:00/.test(await page.locator("#pomoDlg .pomo-time").textContent()), "the dial shows 50:00 and Deep Work is marked");
    await page.click('#pomoDlg [data-act="pro-rt-new"]'); await page.waitForTimeout(300);
    // "+" saves the timer's current settings (Deep Work's, here) as a routine of your own: a name, no second form of numbers
    ok(await page.locator('#dlg input[type="number"]').count() === 0 && /Save Current Settings as a Routine/.test(await page.locator("#dlg .sheet").textContent()), "a new routine is the current settings, saved");
    await page.fill('#dlg input[name="name"]', "Reading");
    await page.click('#dlg [data-submit]'); await page.waitForTimeout(300);
    ok(await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("coursework:v2")).settings; return s.routines.length === 1 && s.routines[0].name === "Reading" && s.routines[0].focus === 50 && s.routines[0].every === 3 && s.routine === s.routines[0].id; }), "a routine of your own is saved and chosen");
    ok(await page.locator('#pomoDlg .pomo-today [data-act="pro-fh-open"]').count() === 1, "the Focus timer links to Focus History");
    await act(page, "pro-fh-open"); await page.waitForTimeout(400);
    ok(await page.locator("#dlg .fh-chart .fh-col").count() === 7, "Focus History shows the week day by day");
    ok(/CALC2/.test(await page.locator("#dlg .fh-legend").textContent()), "the legend names the courses");
    await page.click('#dlg [data-act="pro-fh-kind"][data-id="month"]'); await page.waitForTimeout(250);
    ok(await page.locator("#dlg .fh-chart .fh-col").count() === 30, "Month shows 30 days");
    await noOverflow(page, "in Focus History");
    await page.keyboard.press("Escape"); await page.waitForTimeout(300);
    ok(await page.evaluate(() => document.querySelector("#pomoDlg").open), "closing Focus History goes back to the Focus timer it came from");
    await page.evaluate(() => document.querySelector("#pomoDlg").close()); await page.waitForTimeout(200);

    // Flashcards: deck stats, Smart scheduling, image cards
    await page.click('nav.tabs [data-tab="flashcards"]').catch(() => {}); await page.waitForTimeout(300);
    await act(page, "fc-open", "d1"); await page.waitForTimeout(300);
    ok(await page.locator('.dk-prog [data-act="pro-dk-stats"]').count() === 1, "the deck page's progress panel has More Stats");
    await act(page, "fc-add", "d1"); await page.waitForTimeout(300);
    ok(await page.locator('#dlg .fc-pic-add [data-act="pro-cf-open"]').count() === 1, "picture cards: From Slides or a Photo, beside Add Card");
    await page.keyboard.press("Escape"); await page.waitForTimeout(200);
    await act(page, "pro-dk-stats", "d1"); await page.waitForTimeout(400);
    ok(/known/.test(await page.locator(".pro-dk-body").textContent()) && await page.locator(".pro-dk-body .dk-heat span").count() === 84, "More Stats shows % known and 12 weeks of reviews");
    ok(await page.locator('.pro-dk-body [data-act="pro-dk-sched"], .pro-dk-body [data-dk-ret]').count() === 0 && await page.locator('.pro-dk-body [data-act="pro-dk-timing"]').count() === 1, "no per-deck Classic/Smart switch: Review Timing is one setting");
    await page.keyboard.press("Escape"); await page.waitForTimeout(200);
    await act(page, "fc-study", "d1"); await page.waitForTimeout(300); { const due = page.locator('#dlg[open] [data-act="fc-study-due"]'); if (await due.count()) await due.click(); await page.waitForTimeout(200); }
    await page.click('[data-act="fc-flip"]'); await page.waitForTimeout(200);
    const goodLbl = (await page.locator('.rate-btn.good span').textContent()).trim();
    await page.click('.rate-btn.good'); await page.waitForTimeout(300);
    const rated = await page.evaluate(() => { const st = JSON.parse(localStorage.getItem("coursework:v2")); const d = (Array.isArray(st.decks) ? st.decks : Object.values(st.decks)).find(x => x.id === "d1"); return d.cards.find(c => c.fs); });
    ok(rated && rated.fs.s > 0 && rated.fs.d >= 1 && rated.due > day(0), "a Smart rating gives the card its own stability and a later due date (" + (rated && rated.due) + ", button said " + goodLbl + ")");
    await page.click('[data-act="fc-exit"]').catch(() => {}); await page.waitForTimeout(200);
    const found = await page.evaluate(async bytes => { const items = await window.SBPRO.scanPdf(new Uint8Array(bytes), "Lecture 7"); return items.map(x => ({n: x.boxes.length, t: x.boxes.map(b => b.t), w: x.w, h: x.h, ok: x.boxes.every(b => b.x >= 0 && b.y >= 0 && b.x + b.w <= 1.02 && b.y + b.h <= 1.02)})); }, diagramPdf());
    ok(found.length === 1 && found[0].n === 4 && !found[0].t.includes("An animal cell") && found[0].t.includes("Mitochondria") && found[0].t.includes("Cell membrane") && found[0].ok, "the diagram page and its labels are found: " + JSON.stringify(found));
    await page.evaluate(async bytes => { const items = await window.SBPRO.scanPdf(new Uint8Array(bytes), "Lecture 7"); items.forEach(x => { x.found = true; }); window.SBPRO.openImageEditor("d1", items); }, diagramPdf());
    await page.waitForTimeout(500);
    ok(await page.locator(".oc-stage .oc-box").count() >= 4 && await page.locator(".oc-list input").count() >= 4, "the editor shows a box and an answer for each label");
    await page.locator('.oc-list [data-act="pro-oc-del"]').first().click(); await page.waitForTimeout(200);
    const left = await page.locator(".oc-list input").count();
    await page.click("#ocKeep"); await page.waitForTimeout(800);
    const ic = await page.evaluate(() => { const st = JSON.parse(localStorage.getItem("coursework:v2")); const d = (Array.isArray(st.decks) ? st.decks : Object.values(st.decks)).find(x => x.id === "d1"); return d.cards.filter(c => c.img); });
    ok(ic.length === left && ic.every(c => c.img.k && c.img.m.length === left && c.back), "keeping makes one image card per box (" + ic.length + ")");
    await page.evaluate(ids => window.__sbAvail && true, []);
    await act(page, "fc-open", "d1"); await page.waitForTimeout(300);
    await page.evaluate(id => { const b = document.createElement("button"); b.dataset.act = "fc-study"; b.dataset.id = "d1"; document.body.appendChild(b); b.click(); b.remove(); }, ""); await page.waitForTimeout(300); { const due = page.locator('#dlg[open] [data-act="fc-study-due"]'); if (await due.count()) await due.click(); }
    await page.waitForTimeout(300);
    for (let i = 0; i < 8 && !(await page.locator(".ic-study").count()); i++) { await page.click('[data-act="fc-flip"]').catch(() => {}); await page.waitForTimeout(100); await page.click(".rate-btn.easy").catch(() => {}); await page.waitForTimeout(150); }
    ok(await page.locator(".ic-study button.ci-box.me").count() === 1, "studying an image card covers its own label on the front");
    await page.waitForTimeout(400);
    ok(await page.locator(".ic-study .ci-wrap img").count() === 1, "the picture loads from this device's copy");
    await page.click('[data-act="fc-exit"]').catch(() => {}); await page.waitForTimeout(200);

    // Print and PDF
    await act(page, "pro-pr-open"); await page.waitForTimeout(400);
    ok(await page.locator("#dlg .pr-kind").count() === 5 && await page.locator('#dlg .pr-kind[data-id="sheet"]').textContent().then(t => /Last Look/.test(t)) && await page.locator("#dlg .pr-prev .pp-day").count() === 8, "Print offers five layouts (the fifth is Last Look); the week agenda preview has 7 days and a notes box");
    await page.click('#dlg [data-act="pro-pr-kind"][data-id="grades"]'); await page.waitForTimeout(250);
    ok(await page.locator("#dlg .pr-prev .pp-gc").count() === 2 && /CALC2|Calculus/.test(await page.locator("#dlg .pr-prev").textContent()), "the grade report has a section per graded course");
    await page.click('#dlg [data-act="pro-pr-kind"][data-id="term"]'); await page.waitForTimeout(250);
    ok(await page.locator("#dlg .pr-prev .pp-cal").count() >= 1, "the term calendar draws month grids");
    await page.click('#dlg [data-act="pro-pr-kind"][data-id="week"]'); await page.waitForTimeout(250);
    await page.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
    await page.click('#dlg [data-act="pro-pr-go"]'); await page.waitForTimeout(400);
    ok(await page.evaluate(() => window.__printed) === 1 && await page.locator("#sbPrint .pp-day").count() === 8, "Print fills the print area and opens the print dialog");
    await noOverflow(page, "after printing");

    await page.evaluate(() => { localStorage.setItem("pro-e2e", "1"); });
    ok(page.errs.length === 0, "no console errors so far: " + page.errs.join(" | "));

    // Term Recap: a term closed with Start a New Term five days ago
    const seed2 = SEED(); seed2.settings.scrap = {v: 1, cur: {id: "p2", n: "Winter", s: day(-4), g: {}, p: {}, d: [], pp: "cream"}, past: [{id: "p1", n: "Fall 2026", s: day(-70), e: day(-5), lab: "Fall 2026", g: {}, p: {}, d: [], pp: "cream"}]};
    const p2 = await open(await mkCtx(seed2));
    await p2.click('nav.tabs [data-tab="board"]').catch(() => {}); await p2.waitForTimeout(300);
    ok(await p2.locator(".pro-recap-card").count() === 1, "Today shows the term recap card");
    await p2.click('.pro-recap-card [data-act="pro-recap-open"]'); await p2.waitForTimeout(400);
    const n1 = await p2.locator(".prc-dots i").count();
    ok(n1 >= 3, "the recap has several cards (" + n1 + ")");
    ok(/Your Term, Wrapped/i.test(await p2.locator(".prc-k").textContent()), "the first card opens the recap"); await p2.click("#proRcNext"); await p2.waitForTimeout(200); ok(/TIME FOCUSED|Time Focused/i.test(await p2.locator(".prc-k").textContent()), "then time focused"); await p2.click("#proRcBack"); await p2.waitForTimeout(200);
    await p2.click("#proRcNext"); await p2.waitForTimeout(200);
    ok(await p2.locator(".prc-dots i.on").count() === 2, "Next steps to the second card");
    await noOverflow(p2, "in the recap");
    await p2.keyboard.press("Escape"); await p2.waitForTimeout(300);
    ok(await p2.locator(".pro-recap-card").count() === 0, "after opening it, the card doesn't come back");
    ok(p2.errs.length === 0, "no console errors in the recap: " + p2.errs.join(" | "));

    // Start a New Term, done in the app: every course and task goes to the Archive, and the recap card is still on Today, above the empty plan
    const seed4 = SEED(); seed4.settings.scrap = {v: 1, cur: {id: "p1", n: "Fall", s: day(-70), g: {}, p: {}, d: [], pp: "cream"}, past: []};
    const p4 = await open(await mkCtx(seed4));
    await act(p4, "new-term"); await p4.waitForSelector('#dlg input[name="term"]');
    await p4.fill('#dlg input[name="term"]', "Fall 2026"); await p4.click("#dlg [data-submit]"); await p4.waitForTimeout(600);
    await p4.click('nav.tabs [data-tab="board"]').catch(() => {}); await p4.waitForTimeout(300);
    ok(await p4.evaluate(() => Object.values(JSON.parse(localStorage.getItem("coursework:v2")).tasks).every(t => t.archivedTerm === "Fall 2026")) && await p4.locator(".bpane-plan .bview-empty").count() === 1, "Start a New Term archives the term's tasks, so Today's Plan is empty");
    ok(await p4.locator(".bpane-plan .pro-recap-card").count() === 1 && /Fall 2026/.test(await p4.textContent(".pro-recap-card .prc-t")), "the term recap card shows on Today after Start a New Term, above the empty plan");
    await p4.click('.pro-recap-card [data-act="pro-recap-open"]'); await p4.waitForTimeout(400);
    ok(await p4.locator(".pro-recap .prc-dots i").count() >= 3 && /Fall 2026/.test(await p4.textContent(".pro-recap .prc-slide")), "and it opens the archived term's recap");
    // Save Image, and the recap closed before its picture is ready: it's still saved, and nothing breaks
    const [saved] = await Promise.all([p4.waitForEvent("download", {timeout: 15000}), p4.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "pro-recap-img"; document.querySelector(".pro-recap").append(b); b.click(); document.getElementById("dlg").close(); })]);
    ok(saved.suggestedFilename() === "studyboard-recap-1.png", "the recap's picture is saved even if the recap is closed first: " + saved.suggestedFilename());
    await p4.keyboard.press("Escape"); await p4.waitForTimeout(300);
    await noOverflow(p4, "on Today after Start a New Term");
    ok(p4.errs.length === 0, "no console errors after Start a New Term: " + p4.errs.join(" | "));

    // A term where everything was handed in late: no card calls it Right on Time, and the study type doesn't say "never misses a due date"
    const seed5 = SEED(); seed5.tasks.forEach(t => { t.doneAt += 3 * 864e5; });
    seed5.settings.scrap = {v: 1, cur: {id: "p2", n: "Winter", s: day(0), g: {}, p: {}, d: [], pp: "cream"}, past: [{id: "p1", n: "Fall 2026", s: day(-70), e: day(0), lab: "Fall 2026", g: {}, p: {}, d: [], pp: "cream"}]};
    const p5 = await open(await mkCtx(seed5));
    await p5.click('.pro-recap-card [data-act="pro-recap-open"]'); await p5.waitForTimeout(400);
    const lateCards = [];
    for (let i = await p5.locator(".prc-dots i").count(); i > 0; i--) { lateCards.push((await p5.locator(".pro-recap .prc-slide").innerText()).replace(/\s+/g, " ")); await p5.click("#proRcNext"); await p5.waitForTimeout(150); }
    ok(lateCards.some(t => /WORK DONE/i.test(t) && /\b0 of them on time/.test(t)), "all late: Work Done says 0 of them on time: " + lateCards.find(t => /WORK DONE/i.test(t)));
    ok(!lateCards.some(t => /Right on Time|before the deadline|never misses a due date/i.test(t)), "all late: no card says Right on Time or never misses a due date: " + lateCards.filter(t => /DEADLINE STYLE|STUDY TYPE/i.test(t)).join(" | "));
    await p5.keyboard.press("Escape"); await p5.waitForTimeout(200);
    ok(p5.errs.length === 0, "no console errors in a late term's recap: " + p5.errs.join(" | "));

    // Hiding the card: the notice names a place the recap really is (the Courses page), and the term is kept so it stays there
    const p6 = await open(await mkCtx(seed2));
    await p6.click('.pro-recap-card [data-act="pro-recap-hide"]'); await p6.waitForTimeout(300);
    const hid = await p6.evaluate(() => ({says: [...document.querySelectorAll('[class*="toast"]')].map(x => x.textContent).filter(t => /^Hidden\./.test(t)).pop() || "", last: (JSON.parse(localStorage.getItem("coursework:v2")).settings.recapLast || {}).key || ""}));
    ok(await p6.locator(".pro-recap-card").count() === 0 && /Courses/.test(hid.says) && !/Settings/.test(hid.says), "Hide takes the card off Today and says where the recap is now: " + hid.says);
    await act(p6, "plan-open"); await p6.waitForTimeout(400);
    ok(await p6.locator('#dlg .plan-sheet').count() === 1 && await p6.locator('#dlg [data-act="pro-recap-open"]').count() === 0, "(Settings, Studyboard Pro has no way into the recap)");
    await p6.keyboard.press("Escape"); await p6.waitForTimeout(200);
    await p6.click('nav.tabs [data-tab="courses"]'); await p6.waitForTimeout(400);
    ok(await p6.locator('#view [data-act="pro-recap-open"]').count() === 1 && hid.last === "p:p1", "the Courses page has Term Recap, and the hidden term is kept for it: " + hid.last);
    await p6.click('#view [data-act="pro-recap-open"]'); await p6.waitForTimeout(400);
    ok(/Fall 2026/.test(await p6.textContent(".pro-recap .prc-slide")), "which opens the hidden recap");
    await p6.keyboard.press("Escape"); await p6.waitForTimeout(200);
    ok(p6.errs.length === 0, "no console errors hiding the recap: " + p6.errs.join(" | "));

    // Free plan (enforcement on, not Pro)
    const p3 = await open(await mkCtx(seed2, true));
    // Term Recap is free on every plan: every card, Save as Image ("Made with Studyboard"), and a line to Coach (PRO on free)
    ok(await p3.locator(".pro-recap-card").count() === 1, "free: the term recap card shows on Today's Plan too");
    await p3.click('.pro-recap-card [data-act="pro-recap-open"]'); await p3.waitForTimeout(400);
    const nSlides = await p3.locator(".pro-recap .prc-dots i").count();
    for (let i = 1; i < nSlides; i++) { await p3.click('.pro-recap [data-act="pro-recap-step"][data-id="1"]'); await p3.waitForTimeout(150); }
    ok(nSlides >= 2 && await p3.locator(".pro-recap .prc-slide").count() === 1 && await p3.locator(".pro-recap .pro-peek").count() === 0 && await p3.locator('.pro-recap .sheet-foot [data-act="pro-recap-share"]').count() === 1, "free: every recap card is clear, to the last, and can be shared");
    ok(await p3.locator('.pro-recap .prc-ins[data-act="pro-ins-open"] .pro-badge').count() === 1 && /See your moves for next week in Coach/.test(await p3.textContent(".pro-recap .prc-ins")), "free: the recap links to Coach, tagged PRO");
    // no picture sharing in this browser: Share opens the menu (save, copy a caption, send or post it)
    // (Share draws the card as a picture first, which takes a moment longer on a slow runner: wait for the menu, not a fixed time)
    await p3.click('.pro-recap [data-act="pro-recap-share"]'); await p3.waitForSelector(".pro-recap .prc-share", {timeout: 10000}).catch(() => {}); await p3.waitForTimeout(200);
    const sh = await p3.evaluate(() => { const m = document.querySelector(".pro-recap .prc-share"); return m ? {t: m.innerText, hrefs: [...m.querySelectorAll("a")].map(a => a.href), img: !!m.querySelector("img.prc-sh-prev")} : null; });
    ok(sh && /Save Image/.test(sh.t) && /Copy Caption/.test(sh.t) && /Messages/.test(sh.t) && /WhatsApp/.test(sh.t) && sh.img && sh.hrefs.some(h => /wa\.me/.test(h) && /studyboardapp\.com/.test(decodeURIComponent(h))), "free: Share offers save, copy, messages and social links, with a preview of the card: " + (sh ? sh.t.replace(/\s+/g, " ").slice(0, 160) : "no menu"));
    const drawn = await p3.evaluate(() => new Promise(res => { const P = CanvasRenderingContext2D.prototype, of = P.fillText, od = P.drawImage, seen = {t: [], img: []};
      P.fillText = function (t) { seen.t.push(String(t)); return of.apply(this, arguments); }; P.drawImage = function (im) { seen.img.push(String(im && im.src || "").slice(0, 22)); return od.apply(this, arguments); };
      document.querySelector('.pro-recap [data-act="pro-recap-img"]').click(); setTimeout(() => { P.fillText = of; P.drawImage = od; res(seen); }, 400); }));
    ok(drawn.img.some(s => s.startsWith("data:image/webp")) && !drawn.t.some(t => /Made with/.test(t)), "free: the saved image is signed with the Studyboard logo");
    await p3.click('.pro-recap [data-act="pro-recap-share-x"]'); await p3.waitForTimeout(200);
    ok(await p3.locator(".pro-recap .prc-share").count() === 0, "free: the share menu closes");
    await p3.click('.pro-recap .prc-ins'); await p3.waitForTimeout(400);
    ok(await p3.locator("#dlg .wkr-sheet #wkrCoach").count() === 1 && await p3.locator(".pro-ins-body").count() === 0, "free: the recap's Coach line opens Coach in the Weekly Review (the Insights sheet is retired)");
    // free: the first move in full; any others are the student's own, blurred and inert, with one button
    ok(await p3.locator('#wkrCoach .cch-list [data-act="coach-apply"]').count() >= 1, "free: Coach's first move is in full, with Apply");
    ok(await p3.evaluate(() => [...document.querySelectorAll("#wkrCoach .pro-peek")].every(c => { const i = c.querySelector(".pro-peek-in"); return i && i.inert && i.getAttribute("aria-hidden") === "true" && /blur/.test(getComputedStyle(i).filter); })), "free: Coach's other moves, if any, are blurred and inert");
    ok(await p3.locator(".wkr-sheet .cch-pro").count() === 0, "free: no Pro This Week line");
    await noOverflow(p3, "in Coach (free)");
    await p3.keyboard.press("Escape"); await p3.waitForTimeout(200);
    await act(p3, "pomo-open"); await p3.waitForTimeout(400);
    const nOwn = await p3.evaluate(() => ((JSON.parse(localStorage.getItem("coursework:v2")).settings || {}).routines || []).length);
    ok(await p3.locator('#pomoDlg .rt-chip:is([data-id="classic"],[data-id="deep"],[data-id="cram"]) .pro-badge').count() === 0 && await p3.locator('#pomoDlg .rt-chip.pr-new .pro-badge').count() === (nOwn ? 1 : 0), "free: Classic, Deep Work and Exam Cram are free, and so is one routine of your own");
    await p3.click('#pomoDlg .rt-chip[data-id="deep"]'); await p3.waitForTimeout(400);
    ok(await p3.locator("#dlg[open] .plan-sheet").count() === 0 && await p3.locator('#pomoDlg .rt-chip.on[data-id="deep"]').count() === 1, "free: Deep Work just switches the timer to it");
    if (!nOwn) {
      await p3.click('#pomoDlg .rt-chip.pr-new'); await p3.waitForTimeout(400);
      ok(await p3.locator('#dlg[open] input[name="name"]').count() === 1, "free: the first routine of your own can be made without Pro");
      await p3.fill('#dlg input[name="name"]', "Free One"); await p3.click('#dlg [data-submit]'); await p3.waitForTimeout(400);
      if (!(await p3.locator("#pomoDlg").evaluate(d => d.open))) { await act(p3, "pomo-open"); await p3.waitForTimeout(400); }
      ok(await p3.locator('#pomoDlg .rt-chip.on .pro-badge').count() === 0 && await p3.locator('#pomoDlg .rt-chip.pr-new .pro-badge').count() === 1, "free: it's saved and in use, and New now carries the PRO badge");
    }
    await p3.click('#pomoDlg .rt-chip.pr-new'); await p3.waitForTimeout(400);
    ok(await p3.locator('#dlg[open] input[name="name"]').count() === 0 && await p3.locator('#dlg[open] [data-act="pro-rt-more"]').count() === 1, "free: a second routine of your own isn't offered, Get More With Pro is");
    await p3.click('#dlg [data-act="pro-rt-more"]'); await p3.waitForTimeout(400);
    ok(await p3.locator("#dlg[open] .plan-sheet").count() === 1, "free: Get More With Pro opens the Pro sheet");
    await p3.keyboard.press("Escape"); await p3.waitForTimeout(200);
    const pd = p3.locator("#pomoDlg"); if (await pd.evaluate(d => d.open)) await pd.evaluate(d => d.close());
    await p3.click('nav.tabs [data-tab="flashcards"]').catch(() => {}); await p3.waitForTimeout(300);
    await act(p3, "fc-open", "d1"); await p3.waitForTimeout(300);
    const reviewed = await p3.evaluate(() => ((ds => Array.isArray(ds) ? ds.find(d => d.id === "d1") : ds.d1)(JSON.parse(localStorage.getItem("coursework:v2")).decks) || {cards: []}).cards.some(c => c.seen > 0 && !c.draft));
    ok(await p3.locator('#view .row-actions [data-act="pro-cf-open"]').count() === 0 && await p3.locator('.dk-prog [data-act="pro-dk-stats"]').count() === 1, "free: the deck page has the progress panel with More Stats, and no Picture Cards button in its header");
    await act(p3, "pro-dk-stats", "d1"); await p3.waitForTimeout(300);
    ok(await p3.locator('.pro-dk-body [data-act="pro-dk-sched"]').count() === 0 && /1, 3, 7, 14 and 30 days/.test(await p3.textContent(".pro-dk-body .dk-timing")), "free: reviews on the Classic steps, said plainly, with no per-deck switch");
    ok(reviewed ? await p3.locator(".pro-dk-body .pro-peek .pro-peek-in[inert] .dk-heat").count() === 1 && await p3.locator(".pro-dk-body .dk-heat").count() === 1 : await p3.locator(".pro-dk-body .dk-heat").count() === 0, "free: deck stats are a peek of this deck's own stats (blurred and inert), and only once a card's been reviewed");
    if (reviewed) { await p3.click('.pro-dk-body [data-act="pro-peek"]'); await p3.waitForTimeout(400); ok(/Deck stats are part of Studyboard Pro/.test(await p3.textContent(".plan-sheet")), "free: See My Stats opens the Pro sheet with the reason"); await p3.keyboard.press("Escape"); await p3.waitForTimeout(200); await act(p3, "pro-dk-stats", "d1"); await p3.waitForTimeout(300); }
    await p3.keyboard.press("Escape"); await p3.waitForTimeout(200);
    await p3.evaluate(() => { const b = document.querySelector('nav.tabs [data-tab="courses"]'); if (b) b.click(); }); await p3.waitForTimeout(300);
    ok(await p3.locator('.pro-tab-btn:not([data-act="pro-ins-open"]):not([data-act="pro-recap-open"])').count() === 0 && await p3.locator('.pro-tab-btn[data-act="pro-ins-open"] .pro-badge').count() === 1, "free: only Coach, tagged PRO, on courses");
    // Print lives on its tab for free users too, with what's left of the free plan (tests/print.e2e.js has the rest)
    for (const t of ["timeline", "schedule"]) { await act(p3, "plan-view", t); await p3.waitForTimeout(300); const pb = await p3.locator('#view .pro-tab-btn:not([data-act="pro-ins-open"]):not([data-act="pro-recap-open"])').evaluateAll(bs => bs.map(b => (c => (c.querySelectorAll(".pr-ft-s").forEach(x => x.remove()), c.textContent))(b.cloneNode(true)))); ok(pb.length === 1 && /^Print\s*\d Free This Term$/.test(pb[0].trim()), `free: the only Pro button on ${t} is Print, with its free count: ` + JSON.stringify(pb)); }
    // Focus History on the free plan: with focus time logged, a link in the timer (PRO) to the student's own history as a peek
    {
      const has = await p3.evaluate(() => window.SBPRO.historyData("term").total > 0);
      await act(p3, "pomo-open"); await p3.waitForTimeout(400);
      ok(await p3.locator('#pomoDlg .pomo-today [data-act="pro-fh-open"]').count() === (has ? 1 : 0), "free: the Focus timer links to Focus History once there's focus time to show");
      if (has) {
        await p3.click('#pomoDlg .pomo-today [data-act="pro-fh-open"]'); await p3.waitForTimeout(400);
        ok(await p3.locator(".pro-fh-body .pro-peek .pro-peek-in[inert][aria-hidden=\"true\"] .fh-tot").count() === 1, "free: Focus History opens as a peek of the student's own history");
        await noOverflow(p3, "in the Focus History peek");
        await p3.click('.pro-fh-body [data-act="pro-peek"]'); await p3.waitForTimeout(400);
        ok(/Focus History is part of Studyboard Pro/.test(await p3.textContent(".plan-sheet")), "free: See My Focus History opens the Pro sheet with the reason");
        await p3.keyboard.press("Escape"); await p3.waitForTimeout(200);
      }
      const pd2 = p3.locator("#pomoDlg"); if (await pd2.evaluate(d => d.open)) await pd2.evaluate(d => d.close());
    }
    await act(p3, "pro-cf-open", "d1"); await p3.waitForTimeout(400);
    ok(await p3.locator("#dlg .plan-sheet").count() === 1, "free: Image Cards opens the Pro sheet");
    ok(p3.errs.length === 0, "no console errors on the free plan: " + p3.errs.join(" | "));
    if (process.env.SHOTS) { }
    console.log("\npro-extras.e2e: " + n + " checks passed");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
