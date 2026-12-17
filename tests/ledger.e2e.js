// node tests/ledger.e2e.js  Planned vs Happened (Check-Ins): the record written when the plan is looked at, passed blocks on the
// day strip, the one question a day (Done / Did Some / Not Yet), tracked time answering a block with no question, the wider
// "left" range for a block nobody answered, the stuck line on Do This Next, Wrap Up's "Planned today" rows with one Undo, the
// check-in reminders, and the setting. Phone (402 px) and desktop (1300 px). The clock is fixed on Tuesday 24 November 2026.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp"};
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
const SHOTS = process.env.LEDGER_SHOTS || "";
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const DAY = "2026-11-24";
const at = (d, h, m) => new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10), h, m || 0);
function seed(o){
  window.__SB_TEST = true;
  if (localStorage.getItem("led-seeded")) return; localStorage.setItem("led-seeded", "1");
  const p = n => String(n).padStart(2, "0"), iso = d => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  const D = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); }, now = Date.now();
  const T = (id, title, c, type, due, x) => Object.assign({id, title, courseId: c, type, start: D(-3), due, time: "23:59", priority: "med", status: "todo", notes: "", hours: 2, checklist: [], pct: 0, dependsOn: [], history: [], created: now - 36e5, order: 10}, x || {});
  localStorage.setItem("coursework:v2", JSON.stringify({v: 2, updated: 1,
    courses: [{id: "bio", name: "Anatomy & Physiology", code: "BIOL 1200", color: "#1E9E74"}, {id: "psy", name: "Intro to Psychology", code: "PSYC 1010", color: "#3B6FE0"}, {id: "eng", name: "Academic Writing", code: "ENGL 1100", color: "#D9661F"}],
    tasks: [T("t1", "Research Essay Draft", "eng", "Assignment", D(4), {weight: 20, hours: 5}), T("t2", "Lab Report 4", "bio", "Assignment", D(2), {weight: 10, hours: 3}), T("t3", "Read Chapter 7", "psy", "Reading", D(3), {hours: 1.5}), T("t5", "Discussion Post", "psy", "Assignment", D(1), {hours: 0.5})],
    events: [], notes: [], decks: [], files: [], settings: Object.assign({dailyHours: 4}, o && o.off ? {checkIns: {off: true}} : {})}));
  localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("studyboard:tour", "done");
  // two days running the Discussion Post was planned at 2 PM and the answer was Not Yet
  if (o && o.stuck) localStorage.setItem("studyboard:ledger", JSON.stringify({days: {[D(-1)]: {b: [{h: "t5", id: "t5", s: 840, e: 870, pin: 0, at: now - 864e5, o: "no"}]}, [D(-2)]: {b: [{h: "t5", id: "t5", s: 840, e: 870, pin: 0, at: now - 2 * 864e5, o: "no"}]}}}));
}
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const store = page => page.evaluate(() => JSON.parse(localStorage.getItem("coursework:v2")));
  const task = async (page, id) => (await store(page)).tasks.find(t => t.id === id);
  const blocks = page => page.evaluate(d => { __sbLedger.reset(); return (__sbLedger.load().days[d] || {b: []}).b; }, DAY);
  const chip = page => page.evaluate(() => { const c = document.getElementById("accChip"); return c && !c.hidden ? c.innerText.replace(/\s+/g, " ").trim() : ""; });
  const strip = page => page.$$eval(".dtl-c", l => l.map(c => c.className + ": " + c.innerText.replace(/\s+/g, " ").trim()));
  try {
    for (const [W, H, mob] of [[402, 874, true], [1300, 860, false]]) {
      const tag = mob ? "phone" : "desktop";
      const open = async (when, o) => {
        const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: W, height: H}, isMobile: mob, hasTouch: mob, deviceScaleFactor: 1});
        await ctx.addInitScript(require("./consent-ok")); await ctx.routeWebSocket(/supabase\.co/, ws => ws.close()); await ctx.route(/supabase\.co/, r => r.abort());
        const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message));
        await page.clock.setFixedTime(when); await page.addInitScript(seed, o || null);
        page.load = async t => { if (t) await page.clock.setFixedTime(t); await page.goto(base); await page.waitForSelector("section.plan .next-up", {timeout: 40000}); await page.waitForTimeout(600); };
        page.shot = async name => { if (SHOTS) await page.screenshot({path: path.join(SHOTS, `${tag}-${name}.png`)}); };
        await page.load(); return page;
      };

      // 1. 2 PM: the plan is written down, and nothing is asked
      let page = await open(at(DAY, 14, 0));
      let b = await blocks(page);
      ok(b.length === 4 && b.every(x => x.o === "") && b[0].h === "t5" && b[0].s === 840 && b[0].e === 870, `${tag}: at 2 PM today's four planned blocks are written down: ` + b.map(x => `${x.h} ${x.s}-${x.e}`).join(", "));
      ok(b.find(x => x.h === "t1").e - b.find(x => x.h === "t1").s === 130, `${tag}: the essay's two sessions around a short break are one block`);
      ok(await chip(page) === "" && await page.locator(".dtl-c.pb").count() === 0, `${tag}: no question and no passed block yet`);
      const rem = await page.evaluate(() => { studyboardReminders.refresh(); return studyboardReminders.list().filter(r => r.kind === "checkin").map(r => ({id: r.id, at: r.at, title: r.title, taskId: r.taskId})); });
      ok(rem.length === 2 && rem[0].taskId === "t5" && rem[0].at === at(DAY, 14, 35).getTime() && /Did you get to Discussion Post\?/.test(rem[0].title), `${tag}: two check-in reminders at most, five minutes after a block ends: ` + rem.map(r => r.title + " @" + new Date(r.at).toTimeString().slice(0, 5)).join("; "));

      // 2. 6 PM, nothing tracked: the passed blocks stay on the strip, and one question comes by itself
      await page.load(at(DAY, 18, 0));
      const past = (await strip(page)).filter(c => /\bpb\b/.test(c));
      ok(past.length === 3 && past.every(c => /pb-ask/.test(c)) && /Discussion Post/.test(past[0]) && /Did you get to it\?/.test(past[0]), `${tag}: at 6 PM the three passed blocks stay on the day strip, each open to an answer`);
      const q = await chip(page);
      ok(/Did you get to/.test(q) && /Done/.test(q) && /Did Some/.test(q) && /Not Yet/.test(q) && /Planned/.test(q), `${tag}: one question shows by itself: ` + q);
      ok(await page.evaluate(() => !document.querySelector("#dlg[open]")), `${tag}: as a chip, not a popup`);
      await page.shot("asked");
      const asked = (await blocks(page)).filter(x => x.asked);
      ok(asked.length === 1, `${tag}: one block is marked as asked`);
      await page.click('#accChip [data-act="led-ans"][data-v="no"]'); await page.waitForTimeout(400);
      b = await blocks(page);
      ok(b.find(x => x.asked).o === "no" && await chip(page) === "", `${tag}: Not Yet is written down and the chip goes away`);
      const hNo = asked[0].h, before = await task(page, hNo);
      ok(before.status === "todo" && !(before.workLog || []).length, `${tag}: Not Yet changes nothing on the task`);
      // tap another passed block: the question for that one; Did Some logs time
      // (the lab's block ended at 6:00; it can be answered once its 15 minutes of grace are over)
      ok(await page.locator(".dtl-c.pb", {hasText: "Lab Report 4"}).first().getAttribute("data-act") !== "led-ask", `${tag}: a block that just ended isn't open to an answer yet`);
      await page.load(at(DAY, 18, 20));
      ok(await chip(page) === "", `${tag}: after one question today, no second one shows by itself`);
      const other = b.find(x => x.h === "t2" && x.s < 1080);
      await page.locator(".dtl-c.pb.pb-ask", {hasText: "Lab Report 4"}).first().click(); await page.waitForTimeout(400);
      ok(/Lab Report 4/.test(await chip(page)), `${tag}: tapping a passed block asks about that one`);
      await page.click('#accChip [data-act="led-ans"][data-v="some"]'); await page.waitForTimeout(500);
      const lab = await task(page, "t2"); b = await blocks(page);
      ok((lab.workLog || []).some(e => e.k === "log" && e.m === 60) && lab.status !== "done", `${tag}: Did Some logs the block's hour on the task: ` + JSON.stringify(lab.workLog));
      ok(b.find(x => x.h === "t2" && x.s === other.s).o === "some" && b.filter(x => x.h === "t2" && x.o === "worked").length === 0, `${tag}: and the block says so (that log isn't counted a second time)`);
      ok(await page.locator(".dtl-c.pb.pb-yes", {hasText: "Lab Report 4"}).count() === 1, `${tag}: the strip shows it as worked on`);
      // one question a day
      await page.load(at(DAY, 18, 30));
      ok(await chip(page) === "", `${tag}: and still none half an hour later`);
      ok(!page.errs.length, `${tag}: no page errors: ` + page.errs.join(" | ")); await page.context().close();

      // 3. Time tracked during a block answers it with no question; a block nobody answered widens the range
      page = await open(at(DAY, 14, 0));
      const left0 = await page.evaluate(() => { const r = __sbLedger.left("t2"); return [r.lo, r.h]; });
      await page.clock.setFixedTime(at(DAY, 14, 25));
      await page.evaluate(() => SBACC.logTime("t5", 20, "focus", "Focused 20m"));
      // 5:20 PM: the lab's reading is opened during its block, and nothing is logged
      await page.clock.setFixedTime(at(DAY, 17, 20)); await page.evaluate(() => { __sbLedger.observe(null); __sbLedger.touch("t2"); });
      await page.load(at(DAY, 19, 0));
      b = await blocks(page);
      const first = h => b.filter(x => x.h === h).sort((x, y) => x.s - y.s)[0];
      const disc = first("t5");
      ok(disc.o === "worked" && disc.how === "time" && disc.m === 20, `${tag}: 20 minutes of focus during the 2:00 block marks it worked on, with no question: ` + JSON.stringify(disc));
      ok(b.filter(x => x.h === "t5" && x.o === "worked").length === 1, `${tag}: that session counts for one block only`);
      ok(!/Discussion Post/.test(await chip(page)) && await page.locator(".dtl-c.pb.pb-yes", {hasText: "Discussion Post"}).count() === 1, `${tag}: it isn't asked about, and shows as worked on`);
      ok(b.filter(x => x.asked).length <= 1, `${tag}: a check-in that came due and the day's question never show as two questions at once`);
      const left1 = await page.evaluate(() => { const r = __sbLedger.left("t2"); return [r.lo, r.h]; });
      ok(first("t2").o === "likely" && first("t1").o === "", `${tag}: the lab's material was opened during its block: likely worked on; the essay's block has no sign at all`);
      ok(left1[1] === left0[1] && left1[0] < left0[0], `${tag}: the lab's estimate stays ${left1[1]}h and the low end of its range drops (${left0[0]} to ${left1[0]})`);
      // 10:55 PM, long after the essay's last block: time typed in now is about earlier today
      await page.clock.setFixedTime(at(DAY, 22, 55));
      await page.evaluate(() => SBACC.logTime("t1", 45, "log", "Logged 45m")); await page.waitForTimeout(400);
      b = await blocks(page);
      const essays = b.filter(x => x.h === "t1").sort((x, y) => x.s - y.s), typed = essays.filter(x => x.how === "log");
      ok(typed.length === 1 && typed[0] === essays[essays.length - 1] && typed[0].o === "worked", `${tag}: time typed in later goes to the latest passed block of that task, and only that one: ` + essays.map(x => `${x.s}-${x.e} ${x.o || "?"}`).join(", "));
      // a check-in reminder answered from its notification
      const rid = `r:k:t2:${DAY}:${first("t2").s}`;
      ok(await page.evaluate(id => __sbLedger.live(id), rid), `${tag}: the lab's check-in is still open`);
      ok(await page.evaluate(id => __sbLedger.answerRid(id, "done"), rid) && (await task(page, "t2")).status === "done", `${tag}: Done on the reminder ticks the task off`);
      ok(!(await page.evaluate(id => __sbLedger.live(id), rid)), `${tag}: and the check-in is closed`);
      ok(!page.errs.length, `${tag}: no page errors: ` + page.errs.join(" | ")); await page.context().close();

      // 4. Planned twice, Not Yet twice: Do This Next offers a smaller start
      page = await open(at(DAY, 14, 0), {stuck: true});
      const st = page.locator(".next-up .nu-stuck");
      ok(await st.count() === 1 && /Just 10 Minutes/.test(await st.innerText()), `${tag}: a task that slipped twice gets a line on Do This Next: ` + (await st.innerText()).replace(/\s+/g, " "));
      await page.shot("stuck");
      await st.locator('[data-act="pomo-task"][data-mins="10"]').click(); await page.waitForTimeout(600);
      const pomo = await page.evaluate(k => JSON.parse(localStorage.getItem(k) || "{}"), "studioso:pomo");
      ok(pomo.running && pomo.taskId === "t5" && Math.round(pomo.len / 60000) === 10, `${tag}: Just 10 Minutes starts a 10-minute focus session on it`);
      ok(!page.errs.length, `${tag}: no page errors: ` + page.errs.join(" | ")); await page.context().close();

      // 5. Wrap Up Today: "Planned today" rows, Done on one, one Undo
      page = await open(at(DAY, 14, 0));
      await page.load(at(DAY, 22, 15));
      await page.click("button.wu-row"); await page.waitForSelector("#dlg .wu-body .wu-sec"); await page.waitForTimeout(250);
      const rows = page.locator("#dlg .wu-planned .wu-pl");
      ok(await rows.count() >= 3 && await page.locator('#dlg .wu-planned .wu-mv[data-v="done"][aria-pressed="true"]').count() === 0, `${tag}: Wrap Up lists what was planned today, and never guesses Done`);
      await page.shot("wrap");
      await rows.filter({hasText: "Read Chapter 7"}).first().locator('[data-v="done"]').click();
      await rows.filter({hasText: "Lab Report 4"}).first().locator('[data-v="some"]').click();
      await page.click('#dlg [data-act="wrap-done"]'); await page.waitForTimeout(500);
      let s = await store(page);
      ok(s.tasks.find(t => t.id === "t3").status === "done" && (s.tasks.find(t => t.id === "t2").workLog || []).some(e => e.k === "log"), `${tag}: Done ticks the reading off and Did Some logs time on the lab`);
      b = await blocks(page);
      ok(b.some(x => x.h === "t3" && x.o === "done") && b.some(x => x.h === "t2" && x.o === "some") && !b.some(x => x.h === "t2" && x.how === "log"), `${tag}: the answers are in the record`);
      await page.click("#toastUndo"); await page.waitForTimeout(500);
      s = await store(page); b = await blocks(page);
      ok(s.tasks.find(t => t.id === "t3").status === "todo" && !(s.tasks.find(t => t.id === "t2").workLog || []).length && !b.some(x => x.o === "done" || x.o === "some"), `${tag}: one Undo puts the tasks and the record back`);
      ok(!page.errs.length, `${tag}: no page errors: ` + page.errs.join(" | ")); await page.context().close();

      // 6. Check-Ins off: nothing is written, shown or asked
      page = await open(at(DAY, 14, 0), {off: true});
      await page.load(at(DAY, 18, 0));
      ok((await blocks(page)).length === 0 && await page.locator(".dtl-c.pb").count() === 0 && await chip(page) === "", `${tag}: with Check-Ins off there's no record, no passed block and no question`);
      ok(await page.evaluate(() => { studyboardReminders.refresh(); return studyboardReminders.list().filter(r => r.kind === "checkin").length; }) === 0, `${tag}: and no check-in reminders`);
      ok(!page.errs.length, `${tag}: no page errors: ` + page.errs.join(" | ")); await page.context().close();
    }
    console.log(`\nledger.e2e: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
