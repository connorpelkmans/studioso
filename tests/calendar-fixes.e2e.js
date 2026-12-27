// node tests/calendar-fixes.e2e.js: calendar and task edits that used to lose or change something the student had put in.
//  - Clear Everything and Restore a Backup, undone: shifts, day settings and everything else come back, and what was done since is kept
//  - an all-day repeating event can be moved for one week; moving an event of several days moves its last day; All Day turned off ends it that day
//  - importing the same calendar file again keeps the week you deleted, and follows the calendar's own later move
//  - an exam or quiz marked Taken keeps how ready you said you felt, and so does taking it back
//  - a corrected class time keeps its skipped weeks, class names and notes
//  - a new term's course doesn't take last term's dates
const path = require("path"), assert = require("assert"), http = require("http"), fs = require("fs");
const {chromium, executablePath} = require("./pw");
const ROOT = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)}`);
const day = d => new Date(d + "T12:00:00").getTime();
const T = (id, title, due, x) => Object.assign({id, title, courseId: "c1", type: "Assignment", due, time: "", status: "todo", hours: 2, pct: 0, created: day("2026-10-01")}, x);
const C1 = x => Object.assign({id: "c1", name: "Biology", code: "BIO 101", color: "#3B6FE0", created: day("2026-08-20"), meetings: [{id: "m1", kind: "Lecture", days: [1, 3], start: "10:00", end: "11:00", where: ""}]}, x);

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r)); const BASE = "http://127.0.0.1:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const errs = [];
  const open = async (at, data) => {
    const ctx = await browser.newContext({viewport: {width: 1180, height: 860}, locale: "en-US", serviceWorkers: "block"});
    await ctx.route("**/*", r => r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url()) ? r.continue() : r.abort());
    await ctx.clock.install({time: new Date(at)});
    await ctx.addInitScript(d => { window.__SB_TEST = true; if (localStorage.getItem("coursework:v2")) return;
      localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:tour", "done"); localStorage.setItem("studyboard:tour", "1");
      localStorage.setItem("coursework:v2", JSON.stringify(Object.assign({v: 2, courses: [], tasks: [], files: [], notes: [], decks: [], events: [], settings: {capacity: 15, dailyHours: 4}, updated: 1}, d))); }, data);
    const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message));
    await p.goto(BASE); await p.waitForFunction(() => window.__sbSync && window.__sbAvail && window.SBCLS && document.readyState === "complete", null, {timeout: 30000});
    p.act = async (a, d) => { await p.evaluate(([a, d]) => { const b = document.createElement("button"); b.dataset.act = a; Object.assign(b.dataset, d || {}); b.style.display = "none"; document.body.append(b); b.click(); b.remove(); }, [a, d]); await p.waitForTimeout(400); };
    p.item = (k, id) => p.evaluate(([k, id]) => window.__sbSync.state[k][id] || null, [k, id]);
    p.press = async re => { await p.locator("dialog[open] button", {hasText: re}).first().click(); await p.waitForTimeout(500); };
    p.undo = async () => { await p.locator("#toast button", {hasText: /undo/i}).first().click(); await p.waitForTimeout(500); };
    p.done = () => ctx.close();
    return p;
  };

  { // Clear Everything and Restore, both undone
    const shift = {id: "b1", kind: "work", title: "Library shift", days: [1, 3], start: "17:00", end: "21:00"};
    const p = await open("2026-10-14T15:00:00", {courses: [C1()], tasks: [T("t1", "Homework 1", "2026-10-19")]});
    const look = () => p.evaluate(() => [Object.keys(window.__sbSync.state.courses).length, Object.keys(window.__sbSync.state.tasks).length, window.__sbAvail.state().blocks.map(b => b.title), window.__sbSync.state.settings.capacity]);
    await p.act("backup-now"); await p.waitForTimeout(600);   // (a copy without the shift)
    await p.evaluate(b => { const S = window.__sbSync, a = Object.assign({}, S.state.settings.avail, {blocks: [b]}); S.state.settings = Object.assign({}, S.state.settings, {avail: a, capacity: 22}); S.saveSettings(); }, shift);
    eq(await look(), [1, 1, ["Library shift"], 22], "a course, a task, a shift and a setting");
    await p.act("clear-all"); await p.press(/^\s*Clear Everything/i);
    eq((await look()).slice(0, 3), [0, 0, []], "Clear Everything clears them");
    await p.undo(); eq(await look(), [1, 1, ["Library shift"], 22], "Undo brings back the shift and the setting with the rest");
    await p.act("clear-all"); await p.press(/^\s*Clear Everything/i);
    await p.evaluate(() => { const S = window.__sbSync; S.state.settings = Object.assign({}, S.state.settings, {weekStart: 1}); S.saveSettings(); });
    await p.undo(); eq([await look(), await p.evaluate(() => window.__sbSync.state.settings.weekStart)], [[1, 1, ["Library shift"], 22], 1], "a setting changed in between is kept");
    await p.act("restore"); await p.waitForTimeout(400); await p.locator("dialog[open] .backup-list button").last().click(); await p.waitForTimeout(300); await p.press(/^\s*Restore\s*$/i);
    eq(await look(), [1, 1, [], 15], "Restore a Backup puts back the copy, from before the shift");
    await p.undo(); eq(await look(), [1, 1, ["Library shift"], 22], "and Undo brings back the shift and the setting");
    await p.done();
  }

  { // Events
    const all = {allDay: true, date: "2026-10-12", endDate: "2026-10-15"};
    const p = await open("2026-10-06T15:00:00", {events: [{id: "ad", title: "Trash day", date: "2026-10-06", allDay: true, repeat: {days: [2], every: 1, until: ""}}, Object.assign({id: "trip", title: "Field Trip"}, all), Object.assign({id: "conf", title: "Conference"}, all)]});
    await p.act("sch-occ", {type: "event", id: "ad", key: "2026-10-13"}); await p.click("#occEdit"); await p.waitForTimeout(300);
    ok(await p.locator('dialog[open] input[type="time"]').count() === 0 && /Usually Tuesdays, all day/.test(await p.innerText("dialog[open]")), "one week of an all-day event asks for a day, not times");
    await p.fill('dialog[open] input[name="date"]', "2026-10-14"); await p.click("dialog[open] [data-submit]"); await p.waitForTimeout(300);
    eq((await p.item("events", "ad")).moved, {"2026-10-13": {date: "2026-10-14"}}, "Save This Week moves it");
    const edit = async id => { await p.act("sch-occ", {type: "event", id, key: "2026-10-12"}); await p.click("#occEdit"); await p.waitForTimeout(300); };
    await edit("trip"); await p.fill('dialog[open] input[name="date"]', "2026-10-20"); await p.click("dialog[open] [data-submit]"); await p.waitForTimeout(300);
    eq(await p.item("events", "trip").then(e => [e.date, e.endDate]), ["2026-10-20", "2026-10-23"], "a four-day trip moved to Oct 20 is still four days");
    await edit("conf"); await p.uncheck('dialog[open] input[name="allDay"]'); await p.click("dialog[open] [data-submit]"); await p.waitForTimeout(300);
    eq(await p.item("events", "conf").then(e => [e.date, e.endDate || "", e.allDay]), ["2026-10-12", "", false], "with All Day turned off it's on its first day only");
    // the same calendar file, twice
    const E = (...l) => ["BEGIN:VEVENT", ...l, "END:VEVENT"].join("\r\n"), at = (k, d, t) => `${k};TZID=America/New_York:202610${d}T${t}00`;
    const W = E("UID:3", at("DTSTART", "06", "0900"), at("DTEND", "06", "0950"), "RRULE:FREQ=WEEKLY;UNTIL=20261212T045959Z;BYDAY=TU", "SUMMARY:Seminar");
    const mv = d => W + "\r\n" + E("UID:3", at("RECURRENCE-ID", "20", "0900"), at("DTSTART", d, "0900"), at("DTEND", d, "0950"), "SUMMARY:Seminar");
    const imp = async body => { await p.act("sch-ics"); const [ch] = await Promise.all([p.waitForEvent("filechooser"), p.locator("dialog[open] [data-cs=\"upload\"]").click()]);
      await ch.setFiles({name: "school.ics", mimeType: "text/calendar", buffer: Buffer.from("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n" + body + "\r\nEND:VCALENDAR\r\n")}); await p.waitForSelector("#icsList"); await p.waitForTimeout(200);
      await p.click("dialog[open] [data-submit]"); await p.waitForTimeout(400); await p.evaluate(() => { const d = window.__sbSync.dlg; if (d.open) d.close(); }); await p.waitForTimeout(200); };
    const sem = () => p.evaluate(() => { const e = Object.values(window.__sbSync.state.events).filter(x => x.title === "Seminar"); return [e.length, e[0].id, (e[0].exdates || []).join(), Object.entries(e[0].moved || {}).map(([k, v]) => k + ">" + v.date).join()]; });
    await imp(W); const id = (await sem())[1];
    await p.act("sch-occ", {type: "event", id, key: "2026-10-13"}); await p.click("#occDel"); await p.click("#occDelOne"); await p.waitForTimeout(300);
    await imp(W); eq(await sem(), [1, id, "2026-10-13", ""], "the same file imported again keeps the week that was deleted");
    await imp(mv("21")); await imp(mv("22")); eq(await sem(), [1, id, "2026-10-13", "2026-10-20>2026-10-22"], "and follows the calendar when it moves a week, twice");
    await p.done();
  }

  { // Exams and quizzes: percent is how ready the student feels
    const p = await open("2026-10-14T15:00:00", {courses: [C1()], tasks: [T("ex", "Midterm", "2026-10-13", {type: "Exam", pct: 40}), T("qz", "Quiz 1", "2026-10-13", {type: "Quiz"}), T("lab", "Lab 1", "2026-10-13", {pct: 30})]});
    const st = async () => Object.fromEntries(await Promise.all(["ex", "qz", "lab"].map(async i => [i, await p.item("tasks", i).then(t => [t.status, t.pct || 0])])));
    for (const i of ["ex", "qz", "lab"]) await p.act("toggle", {id: i});
    eq(await st(), {ex: ["done", 40], qz: ["done", 0], lab: ["done", 100]}, "ticked off: the exam still says 40% ready, the lab is 100% done");
    for (const i of ["ex", "qz", "lab"]) await p.act("toggle", {id: i});
    eq(await st(), {ex: ["todo", 40], qz: ["todo", 0], lab: ["todo", 0]}, "and brought back, nothing is left at 100%");
    await p.act("g-mark", {id: "ex"}); await p.locator('dialog[open] input[id^="gm"]').first().fill("75"); await p.click("dialog[open] [data-submit]"); await p.waitForTimeout(600);
    eq(await p.item("tasks", "ex").then(t => [t.status, t.pct, !!t.mark]), ["done", 40, true], "an exam's first mark finishes it and leaves how ready it felt");
    await p.done();
  }

  { // A class time corrected
    const p = await open("2026-10-14T15:00:00", {courses: [C1({classDates: {from: "2026-09-07", until: "2026-12-11"}, meetMoves: {"2026-11-04|10:00|Lecture": {skip: true}}, clsNames: {"2026-11-02|10:00|Lecture": "Photosynthesis"}})],
      notes: [{id: "n1", text: "Light reactions", courseId: "c1", cls: "2026-11-02|10:00|Lecture", created: day("2026-10-02")}, {id: "n2", text: "Elsewhere", courseId: "c1", created: day("2026-10-02")}]});
    const cls = () => p.evaluate(() => window.SBCLS.classesOf(window.__sbSync.state.courses.c1).filter(x => /2026-11-0[24]/.test(x.date)).map(x => [x.key, !!x.skipped, window.SBCLS.itemsOf("c1", x.key).notes.length, /Photosynthesis/.test(x.title + x.name)]));
    eq(await cls(), [["2026-11-02|10:00|Lecture", false, 1, true], ["2026-11-04|10:00|Lecture", true, 0, false]], "a class with a name and notes, and one that's skipped");
    await p.act("edit-course", {id: "c1"}); await p.fill('dialog[open] input[data-k="start"]', "10:05"); await p.click("dialog[open] [data-submit]"); await p.waitForTimeout(400);
    const after = [["2026-11-02|10:05|Lecture", false, 1, true], ["2026-11-04|10:05|Lecture", true, 0, false]];
    eq(await cls(), after, "start changed to 10:05: the name, the notes and the skipped week go along");
    await p.undo(); eq((await cls())[0], ["2026-11-02|10:00|Lecture", false, 1, true], "Undo puts all of it back");
    await p.done();
  }

  { // Which term's dates a course uses
    const M = {id: "m2", kind: "Lecture", days: [2, 4], start: "13:00", end: "14:15"};
    const p = await open("2027-01-20T15:00:00", {courses: [C1({classDates: {from: "2026-08-31", until: "2026-12-11"}}), {id: "old", name: "History", code: "HIST 1", created: day("2026-09-02"), meetings: []}, {id: "spr", name: "Chemistry", code: "CHEM 201", created: day("2027-01-08"), meetings: [M]}],
      tasks: [T("h1", "Homework 1", "2027-01-19", {courseId: "spr"}), T("h2", "Homework 2", "2027-01-26", {courseId: "spr"}), T("o1", "Essay", "2026-12-08", {courseId: "old"})]});
    const r = await p.evaluate(() => { const S = window.__sbSync.state, f = window.SBCLS.overOf("2027-01-20"); return {spr: window.SBCLS.termOf(S.courses.spr).from, first: window.SBCLS.classesOf(S.courses.spr)[0].date, hist: window.SBCLS.endOf(S.courses.old).until, over: ["h1", "o1"].map(i => !!f(S.tasks[i])), ended: f.ended.map(c => c.id).sort()}; });
    eq(r, {spr: "2027-01-08", first: "2027-01-12", hist: "2026-12-11", over: [false, true], ended: ["c1", "old"]}, "the new course starts its own term and its overdue work still counts; last term's course with no dates shares its term and has ended");
    await p.done();
  }
  eq(errs, [], "no errors on the page");
  console.log(`calendar-fixes: ${n} checks passed`);
  await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
