// node tests/coach.e2e.js  Coach (was Insights), the one study-time record, Pro This Week and Focus History, on a seeded week
// (tests/coach-seed.js; the clock is Sunday Dec 13 2026, 4pm, New York).
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp");
const {SEED, NOW, TZ} = require("./coach-seed");
const root = path.join(__dirname, "..");
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const ext = path.extname(f), mime = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
  res.writeHead(200, {"content-type": mime[ext] || "application/octet-stream"});
  if (p === "/index.html" || /^\/bundle\/[^/]+\.js$/.test(p)) { res.end((/\.html$/.test(p) ? csp.apply : String)(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;"))); return; }
  fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
// SHOTS=<folder>: the locked look saved at 390x844 and 1280x900, deviceScaleFactor 2
const SHOTS = process.env.SHOTS || "";
async function twoShots(page, name, sel){
  if (!SHOTS) return; require("fs").mkdirSync(SHOTS, {recursive: true});
  const vp = page.viewportSize();
  for (const [w, h, t] of [[390, 844, "phone"], [1280, 900, "desktop"]]) {
    await page.setViewportSize({width: w, height: h}); await page.waitForTimeout(500);
    if (sel) await page.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({block: "center"}); }, sel); await page.waitForTimeout(300);
    await page.screenshot({path: require("path").join(SHOTS, `${name}-${t}.png`)});
  }
  await page.setViewportSize(vp); await page.waitForTimeout(300);
}
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const open = async (free, w = 1280, h = 900, ready, mod) => {
    const seed = SEED(); if (mod) mod(seed);
    const ctx = await browser.newContext({viewport: {width: w, height: h}, timezoneId: TZ, locale: "en-US", deviceScaleFactor: SHOTS ? 2 : 1});
    await ctx.addInitScript(([seed, free, t, ready]) => {
      try {
        if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done");
          localStorage.setItem("studyboard:pace", JSON.stringify({day: "2026-12-13", n: 1})); if (ready) localStorage.setItem("studyboard:coach:ready", JSON.stringify(ready)); }
        if (free) localStorage.setItem("studyboard:paywall-test", "1");
        if (!localStorage.getItem("__fakeNow")) localStorage.setItem("__fakeNow", String(t));
        const T0 = Number(localStorage.getItem("__fakeNow")), RD = Date, off = T0 - RD.now();
        class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + off); } static now() { return RD.now() + off; } }
        window.Date = FD;
      } catch (e) {}
    }, [seed, !!free, +new Date(NOW), ready || null]);
    const page = await ctx.newPage(); page.errs = []; page.setDefaultTimeout(30000);
    page.on("pageerror", e => page.errs.push(e.message));
    await page.goto(base); await page.waitForSelector("#view", {state: "attached"}); await page.waitForFunction(() => window.SBREVIEW && window.SBCOACH); await page.waitForTimeout(900);
    return {ctx, page};
  };
  const act = (page, a, id) => page.evaluate(([a, id]) => { const b = document.createElement("button"); b.dataset.act = a; if (id) b.dataset.id = id; b.style.display = "none"; document.body.appendChild(b); b.click(); b.remove(); }, [a, id || ""]);
  const txt = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ") : ""; }, sel);
  const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem("coursework:v2")));
  try {
    /* Pro */
    {
      const {ctx, page} = await open(false, 1280, 900, {cx: {"2026-12-08": 10}});
      // one study-time record: Monday to Sunday, the same figures everywhere
      const rec = await page.evaluate(() => ({wk: SBTIME.week("2026-12-13"), by: SBTIME.byCourse("2026-12-07", "2026-12-13"), st: SBTIME.study("2026-12-07", "2026-12-13"), plan: SBTIME.planned("2026-12-07", "2026-12-13")}));
      ok(rec.wk.from === "2026-12-07" && rec.wk.to === "2026-12-13", "a week is Monday to Sunday: " + JSON.stringify(rec.wk));
      ok(rec.by.c2 === 180 && rec.by.c1 === 25 && rec.by.c3 === 90, "study time by course: task work logs and course-only focus sessions: " + JSON.stringify(rec.by));
      ok(rec.st.total === 295 && Object.values(rec.st.byDay).reduce((a, b) => a + b, 0) === 295, "per day and per course add up to the same total");
      ok(rec.plan.c3 === 180 && !rec.plan.c2, "planned study time by course comes from Study sessions dated that week: " + JSON.stringify(rec.plan));

      await act(page, "wkr-open"); await page.waitForTimeout(500);
      const time = await txt(page, ".wkr-sheet");
      ok(/4h 55m/.test(time), "Weekly Review's Time studied shows the record's total");
      ok(await page.locator(".wkr-sheet .pro-ins-card").count() === 0 && !/This Week's Insight/.test(time), "the old one-line insight (a different week, different numbers) is gone");
      ok(await page.locator(".wkr-sheet .wkr-idea").count() === 0, "Coach replaces the gentle idea when it has moves");
      const coach = await txt(page, "#wkrCoach");
      ok(/3 Moves for Next Week/.test(coach), "Coach: 3 Moves for Next Week");
      ok(/BIOL 1200 got 25m of study time this week, the least of your courses, and its grade has gone from 86% to 78%/.test(coach), "move 1: least-studied course with a falling grade, in figures from the student's own data");
      ok(/afternoon last about 50m, against 20m in the morning \(8 sessions/.test(coach) && /CHEM Final: Kinetics/.test(coach), "move 2: best focus hours and tomorrow's session");
      ok(/PSYC Midterm is in 9 days/.test(coach) && /no Prep Plan/.test(coach), "move 3: an exam within 3 weeks with no Prep Plan");
      ok(/You added 2 BIOL 1200 sessions and did 1 of them\. BIOL 1200 got 25m of study time this week, up from 20m\./.test(coach), "it reports back on last week's move: " + coach.slice(coach.indexOf("How your")));
      ok(/BIOL Midterm: 74%, down from 76% on Lab 1/.test(coach), "...with the next real mark against the one before");
      const pw = await txt(page, ".cch-pro");
      ok(/2 classes captured/.test(pw) && /12 cards made/.test(pw) && /Autopilot moved 3 sessions/.test(pw) && /Quick Check on 2 topics/.test(pw) && /Teach It Back on 1 topic/.test(pw), "Pro This Week counts real activity: " + pw);
      ok(/BIOL Midterm: forecast 78%, you got 74%/.test(pw), "Pro This Week shows a forecast against its result");
      ok(!/ 0 /.test(pw), "no zero counts");

      // Apply: one undoable batch
      const before = Object.keys((await saved(page)).tasks).length;
      await page.click('#wkrCoach [data-act="coach-apply"][data-id="course:c1"]'); await page.waitForTimeout(500);
      let s = await saved(page);
      const added = s.tasks.filter(t => t.coach === "course" && t.courseId === "c1" && t.due > "2026-12-13");
      ok(s.tasks.length === before + 2 && added.length === 2 && added.every(t => t.type === "Study" && t.hours === 0.75), "Add 2 BIOL 1200 Sessions adds two 45 minute sessions in the coming week: " + added.map(t => t.due).join(","));
      ok(s.settings.coach.applied.some(r => r.key === "course:c1" && r.wk === "2026-12-07" && r.base.min === 25), "the move is kept with what was true when it was applied");
      ok(/Added 2 BIOL 1200 sessions/.test(await txt(page, "#wkrCoach")) && await page.locator('#wkrCoach [data-act="coach-undo"]').count() === 1, "the move shows as applied, with Undo");
      await page.click('#wkrCoach [data-act="coach-undo"]'); await page.waitForTimeout(400);
      s = await saved(page);
      ok(s.tasks.length === before && !s.settings.coach.applied.some(r => r.wk === "2026-12-07"), "Undo takes the sessions back out");
      await page.click('#wkrCoach [data-act="coach-apply"][data-id="hours:cs1"]'); await page.waitForTimeout(400);
      s = await saved(page);
      const cs1 = s.tasks.find(t => t.id === "cs1");
      ok(cs1.slot === "14:00" && cs1.pins.some(p => p.date === "2026-12-14" && p.s === 840 && p.e === 885), "Move It to 2:00 PM Tomorrow pins tomorrow's session in the afternoon");
      const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      ok(ov <= 0, "no sideways scroll");
      await page.keyboard.press("Escape"); await page.waitForTimeout(200);

      // every Insights door opens Coach
      await act(page, "pro-ins-open"); await page.waitForTimeout(500);
      ok(await page.locator("#dlg .wkr-sheet #wkrCoach").count() === 1 && await page.locator(".pro-ins-body").count() === 0, "Insights opens Coach in the Weekly Review (the Insights sheet is retired)");
      await page.keyboard.press("Escape"); await page.waitForTimeout(200);
      await act(page, "plan-open"); await page.waitForTimeout(400);
      const sheet = await txt(page, ".plan-sheet");
      // (E1: the Pro sheet has one grouped list, the four products, in place of the long feature list; Coach is under Autopilot)
      ok(/Coach/.test(sheet) && !/\bInsights\b/.test(sheet), "the Pro sheet names Coach, not Insights");
      await page.keyboard.press("Escape"); await page.waitForTimeout(200);

      // Grades: the same finding in Your Patterns, with the same button and Fix This Grade when under goal
      await page.evaluate(() => { const b = document.querySelector('[data-tab="courses"]'); if (b) b.click(); }); await page.waitForTimeout(300);
      await page.click('nav.tabs [data-tab="courses"]').catch(() => page.evaluate(() => { const b = document.querySelector('[data-tab="courses"]'); if (b) b.click(); })); await page.waitForTimeout(200);
      await page.evaluate(() => { const b = document.querySelector('[data-act="cf-view"][data-id="grades"]'); if (b) b.click(); }); await page.waitForTimeout(600);
      const row = await txt(page, ".gi-hab .cch-row");
      ok(/Study Time and Grade/.test(row) && /BIOL 1200 got 25m of study time this week/.test(row) && await page.locator('.gi-hab .cch-row [data-act="coach-apply"]').count() === 1, "Your Patterns has the time-against-grade row with Add 2 BIOL 1200 Sessions");
      ok(await page.locator('.pro-tab-btn[data-act="pro-coach-grades"]').count() === 1, "Grades has a Coach button");
      ok(!page.errs.length, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    /* Pro: a move only books time that is free, names what to study, and leads with the course in most trouble */
    {
      const {ctx, page} = await open(false, 1280, 900, null, s => {
        // every afternoon next week from 1 to 6 is taken
        s.events = [{id: "evb", title: "Work", kind: "event", rrule: "", date: "2026-12-14", days: [], start: "13:00", end: "18:00"}].concat(["2026-12-15", "2026-12-16", "2026-12-17"].map((d, i) => ({id: "evb" + i, title: "Work", kind: "event", date: d, days: [], start: "13:00", end: "18:00"})));
        // PSYC dips one point with no study time at all: ordinary marking, so BIOL (86% to 78%) still leads
        const w = s.settings.focusLog; s.settings.focusLog = w.filter(x => !(x.c === "c3" && x.d >= "2026-12-07"));
        s.tasks.find(t => t.id === "ps1").status = "todo"; s.tasks.find(t => t.id === "p2").mark.got = 79;
        // BIOL has a deck with cards kept missing
        s.decks.push({id: "dbio", name: "Cell Signalling", courseId: "c1", created: 1, quizzes: [], cards: Array.from({length: 6}, (_, i) => ({id: "bk" + i, front: "Term " + i, back: "Meaning " + i, box: 1, due: "2026-12-12", seen: 4, right: 1, wrong: 3}))});
      });
      await act(page, "wkr-open"); await page.waitForTimeout(500);
      const first = await page.evaluate(() => { const b = document.querySelector('#wkrCoach [data-act="coach-apply"]'); return b ? b.dataset.id : ""; });
      ok(first === "course:c1", "the course whose grade fell most comes first, not the one with the least study time and a 1 point dip: " + first);
      await page.click('#wkrCoach [data-act="coach-apply"][data-id="course:c1"]'); await page.waitForTimeout(500);
      let s = await saved(page);
      const add = s.tasks.filter(t => t.coach === "course" && t.courseId === "c1" && t.due > "2026-12-13");
      ok(add.length === 2 && add.every(t => t.title === "Study BIOL 1200: Cell Signalling" && (t.studyDecks || []).includes("dbio")), "the added sessions name the deck to study: " + add.map(t => t.title).join(" | "));
      const hrs = await page.evaluate(() => { const b = document.querySelector('#wkrCoach [data-act="coach-apply"][data-id="hours:cs1"]'); return b ? b.textContent.trim() : ""; });
      if (hrs) { await page.click('#wkrCoach [data-act="coach-apply"][data-id="hours:cs1"]'); await page.waitForTimeout(400); s = await saved(page); }
      const pin = (s.tasks.find(t => t.id === "cs1").pins || []).find(x => x.date === "2026-12-14");
      ok(!pin || pin.e <= 780 || pin.s >= 1080, "a session never moves on top of something in the calendar: " + JSON.stringify(pin || "not moved"));
      // Plan My Prep, then closing the plan without making it, leaves the move there to do
      const prep = await page.locator('#wkrCoach [data-act="coach-apply"][data-id^="prep:"]').count();
      ok(prep === 1, "Plan My Prep is offered for the midterm with no plan");
      await page.click('#wkrCoach [data-act="coach-apply"][data-id^="prep:"]'); await page.waitForTimeout(900);
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); await page.waitForTimeout(300);
      await act(page, "wkr-open"); await page.waitForTimeout(500);
      ok(await page.locator('#wkrCoach [data-act="coach-apply"][data-id^="prep:"]').count() === 1, "a Prep Plan opened but not made isn't counted as done: the move is still there");
      ok(!page.errs.length, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    /* Free */
    {
      const {ctx, page} = await open(true, 390, 844);
      await act(page, "wkr-open"); await page.waitForTimeout(500);
      ok(await page.locator('#wkrCoach .cch-list [data-act="coach-apply"]').count() === 1, "free: the first move in full, with Apply");
      ok(await page.locator("#wkrCoach .pro-peek .pro-peek-in[inert]").count() === 1 && /2 more moves/.test(await txt(page, "#wkrCoach .pro-peek-cta")), "free: the other moves as a blurred peek of the student's own");
      await twoShots(page, "locked-coach-free", "#wkrCoach .pro-peek");
      ok(await page.locator(".cch-pro").count() === 0, "free: no Pro This Week line");
      const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      ok(ov <= 0, "phone: no sideways scroll");
      ok(!page.errs.length, "free: no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    /* Focus: routines wrap, New Routine saves the current settings, Focus History on the same record */
    {
      const {ctx, page} = await open(false, 390, 844, null, s => { s.settings.routines = [{id: "r1", name: "Reading", focus: 35, short: 5, long: 15, every: 4}, {id: "r2", name: "Problem Sets", focus: 45, short: 10, long: 20, every: 3}]; });
      await act(page, "pomo-open"); await page.waitForTimeout(400);
      const chips = await page.evaluate(() => { const box = document.querySelector("#pomoDlg .pr-chips").getBoundingClientRect(); return [...document.querySelectorAll("#pomoDlg .pr-chips .rt-chip")].map(c => { const r = c.getBoundingClientRect(); return {l: r.left >= box.left - 1, r: r.right <= box.right + 1, w: r.width}; }); });
      ok(chips.length === 6 && chips.every(c => c.l && c.r && c.w > 40), "phone: all six routine chips fit inside the row (they wrap): " + JSON.stringify(chips.map(c => Math.round(c.w))));
      ok(/^\+\s*New Routine$/.test((await txt(page, '#pomoDlg [data-act="pro-rt-new"]')).trim()), "New Routine has its name beside the +");
      await page.click('#pomoDlg [data-act="pro-rt-new"]'); await page.waitForTimeout(300);
      const f = await txt(page, "#dlg .sheet");
      ok(/Save Current Settings as a Routine/.test(f) && await page.locator('#dlg input[type="number"]').count() === 0, "New Routine saves the current settings, with no second form of numbers");
      await page.fill('#dlg input[name="name"]', "Evenings"); await page.click("#dlg [data-submit]"); await page.waitForTimeout(400);
      const s = await saved(page);
      ok(s.settings.routines.length === 3 && s.settings.routines[2].name === "Evenings" && s.settings.routines[2].focus === s.settings.pomo.focus, "the routine is saved from the timer's settings");
      await page.waitForTimeout(300);
      if (!(await page.evaluate(() => document.querySelector("#pomoDlg").open))) await act(page, "pomo-open");
      await page.waitForTimeout(300);
      await page.click('#pomoDlg [data-act="pro-fh-open"]'); await page.waitForTimeout(400);
      ok(await page.locator("#dlg .fh-chart .fh-col").count() === 7 && /Dec 7 to Dec 13/.test(await txt(page, "#dlg .fh-range")), "Focus History's week is Monday to Sunday");
      ok(/4h 55m/.test(await txt(page, "#dlg .fh-tot")), "Focus History's total matches the Weekly Review");
      const pl = await txt(page, "#dlg .fh-pl");
      ok(/PSYC 1100/.test(pl) && /1h 30m of 3h planned/.test(pl) && await page.locator('#dlg .fh-pl [data-act="edit-task"]').count() > 0, "planned against actual per course, each with its tasks: " + pl);
      const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      ok(ov <= 0, "Focus History: no sideways scroll");
      ok((await txt(page, '#dlg .sheet-foot [data-act="close"]')).trim() === "Back to Timer", "opened from the timer, the button says Back to Timer");
      await page.click('#dlg .sheet-foot [data-act="close"]'); await page.waitForTimeout(400);
      ok(await page.evaluate(() => document.querySelector("#pomoDlg").open), "...and goes back to the timer");
      ok(!page.errs.length, "focus: no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(`\ncoach.e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
