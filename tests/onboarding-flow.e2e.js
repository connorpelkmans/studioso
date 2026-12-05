// node tests/onboarding-flow.e2e.js (Playwright + Chromium; no network)
// The first run is short and has one job: Mochi's welcome, then two steps (What Do You Study, and Your Courses and Deadlines, where
// Canvas and Brightspace lead), then a last page with the next 7 days made from what was added, whose one main button opens Today's
// Plan (or, with nothing added, makes adding a first deadline the next thing). Syllabi are read one after another from the courses
// step; Skip Setup ends on the last page; no tour starts by itself. The setup milestones are kept in the synced settings
// (settings.setup), and the first run never comes back for a student who finished it or already has work.
const http = require("http"), fs = require("fs"), path = require("path"), os = require("os"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const day = k => { const d = new Date(); d.setDate(d.getDate() + k); return d.toLocaleDateString("en-US", {month: "long", day: "numeric"}); };
const iso = k => { const d = new Date(); d.setDate(d.getDate() + k); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/index.html";
  const browser = await chromium.launch({executablePath});
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sb-ob-"));
  const bio = path.join(dir, "bio.txt"), psy = path.join(dir, "psyc.txt");
  fs.writeFileSync(bio, `BIOL 101 Biology\nCourse syllabus\nLab report 1 due ${day(4)}\nMidterm exam ${day(20)}\n`);
  fs.writeFileSync(psy, `PSYC 1010 Intro to Psychology\nSyllabus\nReading response due ${day(4)}\nFinal paper due ${day(20)}\n`);
  const fresh = async (w = 390, h = 844) => {
    const ctx = await browser.newContext({viewport: {width: w, height: h}}); const page = await ctx.newPage(); page.errs = [];
    page.on("pageerror", e => page.errs.push(e.message));
    await page.goto(base); await page.waitForSelector('.sb-welc [data-sbm="signin"]', {timeout: 20000});
    return {ctx, page};
  };
  const intoSetup = async page => { await page.click('dialog[open] .sheet-head [data-act="close"]'); await page.waitForSelector(".sheet.ob", {timeout: 10000}); };
  const setup = page => page.evaluate(() => (JSON.parse(localStorage.getItem("coursework:v2") || "{}").settings || {}).setup || {});
  const step = page => page.getAttribute(".sheet.ob", "data-step");
  try {
    /* Skip Setup */
    {
      const {ctx, page} = await fresh();
      ok(/Let's plan your semester\. No account needed\./.test(await page.textContent(".sb-welc")) && !/crash reports|Custom Server/.test(await page.textContent(".sb-welc")), "Mochi's welcome says no account is needed, with no crash report or server note");
      await intoSetup(page);
      ok(await step(page) === "area" && /Step 1 of 2/.test(await page.textContent(".ob-count")), "the first run is two steps, starting at What Do You Study");
      ok(/Welcome! What Do You Study\?/.test(await page.textContent("#obH")) && /plan for each day/.test(await page.textContent(".ob-lead")), "the first step says hello and what Studyboard is for");
      ok((await setup(page)).firstRunAt > 0 && !(await setup(page)).firstRunDoneAt, "opening the first run is kept in the synced settings");
      await page.click('[data-ob="skip"]'); await page.waitForTimeout(300);
      ok(await step(page) === "done" && /No Problem/.test(await page.textContent(".sheet.ob")), "Skip Setup ends on the last page");
      ok(await page.locator(".ob-sum li.later").count() === 2 && await page.locator(".ob-later").first().textContent() === "Later", "what was skipped says Later (courses and deadlines, and the area of study)");
      ok(await page.locator(".ob-foot .btn.primary").count() === 1 && (await page.textContent(".ob-go")).trim() === "Add My First Deadline" && await page.locator('[data-ob="apptour"]').count() === 1, "with nothing added, the one main button is Add My First Deadline, with a quiet tour link");
      ok(/Today's Plan is made from your deadlines/.test(await page.textContent(".sheet.ob")) && await page.locator(".ob-qa").count() === 1, "and it says why, with an example to type");
      ok(!/Study Hours|Pick a Theme|Reminders|Backups|Two Free Weeks/.test(await page.textContent(".sheet.ob")), "no study hours, theme, reminders, backups or Pro in the first run");
      ok((await setup(page)).firstRunDoneAt > 0, "skipping counts as done in the synced settings, so it doesn't come back on another device");
      await page.click(".ob-go"); await page.waitForTimeout(500);
      ok(await page.evaluate(() => document.activeElement && document.activeElement.id) === "qaIn", "Add My First Deadline goes to the quick-add bar");
      await page.reload(); await page.waitForTimeout(2500);
      ok(await page.locator("dialog[open] .sheet.ob").count() === 0, "after Skip, the setup doesn't come back on reload");
      ok(await page.locator(".sem-card-b").count() === 0 && !(await page.evaluate(() => window.SBTOUR && SBTOUR.active())), "no semester card and no tour on their own");
      ok(!(await setup(page)).readyAt && !(await setup(page)).planAt, "no milestones without work");
      ok(!page.errs.length, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    /* Two syllabi, Check Them, See My Plan, Open Today's Plan */
    {
      const {ctx, page} = await fresh();
      await intoSetup(page);
      await page.click(".ob-go"); await page.waitForTimeout(300);
      ok(await step(page) === "courses" && /Your Courses and Deadlines/.test(await page.textContent(".sheet.ob")), "step 2 is Your Courses and Deadlines");
      await page.setInputFiles("#obPdf", [bio, psy]);
      for (let k = 0; k < 2; k++) {
        await page.waitForFunction(() => /Import a Syllabus/.test((document.querySelector("dialog[open] .sheet") || {}).textContent || ""), null, {timeout: 15000});
        await page.waitForTimeout(400);
        await page.locator("dialog[open] [data-submit], dialog[open] button.primary").last().click();
        await page.waitForTimeout(700);
      }
      await page.waitForSelector("dialog[open] .sheet.ob", {timeout: 10000});
      const txt = await page.textContent(".sheet.ob");
      ok(await step(page) === "courses" && /4 items found/.test(txt) && /BIOL 101/.test(txt) && /PSYC 1010/.test(txt), "both syllabi are read in turn and the setup comes back to the courses step");
      ok((await setup(page)).readyAt > 0, "1+ course and 3+ real deadlines is kept as a milestone, the moment it happens");
      await page.click('[data-ob="check"]'); await page.waitForSelector("dialog[open] .sem-sheet");
      ok(await page.locator("dialog[open] .sem-r").count() === 4 && await page.locator("dialog[open] .sem-steps").count() === 0, "Check Them shows just the review list");
      await page.click('[data-sem="solo-done"]'); await page.waitForSelector("dialog[open] .sheet.ob", {timeout: 5000});
      ok(await step(page) === "courses", "Done goes back to the setup");
      ok((await page.textContent(".ob-go")).trim() === "See My Plan", "with deadlines in, the courses step's button says See My Plan");
      await page.click(".ob-go"); await page.waitForTimeout(400);
      const end = await page.textContent(".sheet.ob");
      ok(/Your Next 7 Days/.test(await page.textContent("#obH")) && /2 courses and 4 deadlines added/.test(end), "the last page is Your Next 7 Days, and sums up what was added");
      const wk = await page.textContent(".ob-days"); ok(await page.locator(".ob-days > li").count() === 1 && await page.locator(".ob-days ul li").count() === 2 && /Lab/.test(wk) && /Reading response/.test(wk) && !/Midterm/.test(wk), "it lists what's due in the next 7 days by day, and nothing later: " + wk.replace(/\s+/g, " "));
      ok(/Today's Plan starts you on/.test(end), "and says where Today's Plan starts today");
      ok((await page.textContent(".ob-go")).trim() === "Open Today's Plan", "the main button opens Today's Plan");
      ok(!(await setup(page)).planAt, "Today's Plan isn't counted as opened while the setup is still showing");
      await page.evaluate(() => localStorage.setItem("studyboard:bview", "board"));
      await page.click(".ob-go"); await page.waitForTimeout(800);
      ok(await page.locator('#view .bview[data-bview="plan"]').count() === 1 && await page.locator('.bview-tabs [data-id="plan"][aria-selected="true"]').count() === 1, "Open Today's Plan opens the Board on Today's Plan, even if the Task Board was last");
      const s = await setup(page);
      ok(s.planAt > 0 && s.planAt >= s.readyAt && s.firstRunDoneAt > 0, "opening Today's Plan is kept as a milestone too: " + JSON.stringify(s));
      const ts = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("coursework:v2")).tasks));
      ok(ts.filter(t => !/exam|midterm/i.test(t.title)).every(t => Number(t.hours) > 0), "imported work gets a suggested time on Finish");
      ok(!page.errs.length, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    /* Typing a course and its deadlines by hand */
    {
      const {ctx, page} = await fresh(1280, 900);
      await intoSetup(page);
      await page.click('[data-ob-area="cs"]'); await page.waitForTimeout(200);
      await page.click(".ob-go"); await page.waitForTimeout(300);
      ok(await page.getAttribute("#obCode", "placeholder") === "e.g. CS 101" && await page.getAttribute("#obName", "placeholder") === "e.g. Intro to Programming" && await page.getAttribute("#obDTitle", "placeholder") === "e.g. Project milestone", "the examples follow the chosen area");
      ok(await page.evaluate(() => document.activeElement && document.activeElement.id) === "obH", "the courses step starts at its heading");
      await page.fill("#obCode", "CS 201"); await page.press("#obCode", "Enter"); await page.waitForTimeout(200);
      ok(await page.evaluate(() => document.activeElement && document.activeElement.id) === "obName" && await page.locator(".ob-clist li").count() === 0, "Enter in Course Code moves to Course Name without adding a course");
      await page.fill("#obName", "Data Structures"); await page.press("#obName", "Enter"); await page.waitForTimeout(300);
      const cs = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("coursework:v2")).courses || {}).map(c => [c.code, c.name]));
      ok(cs.length === 1 && cs[0][0] === "CS 201" && cs[0][1] === "Data Structures", "Enter in Course Name adds one course with both: " + JSON.stringify(cs));
      ok(await page.locator("#obDCourse option").count() === 2, "the deadline row offers the new course");
      await page.fill("#obDTitle", "Lab 3"); await page.click('[data-ob="add-deadline"]'); await page.waitForTimeout(200);
      ok(/Pick a due date/.test(await page.textContent("#obCMsg")) && await page.evaluate(() => document.activeElement && document.activeElement.id) === "obDDue", "a deadline needs a date, and the date box gets focus");
      await page.fill("#obDDue", iso(2)); await page.selectOption("#obDCourse", {label: "CS 201"}); await page.press("#obDDue", "Enter"); await page.waitForTimeout(300);
      ok(/Added Lab 3/.test(await page.textContent("#obCMsg")) && await page.locator(".ob-dlist li").count() === 1 && await page.evaluate(() => document.activeElement && document.activeElement.id) === "obDTitle", "Enter adds it, lists it, and goes back to What's Due for the next one");
      await page.fill("#obDTitle", "Exam 1"); await page.fill("#obDDue", iso(5)); await page.click('[data-ob="add-deadline"]'); await page.waitForTimeout(300);
      ok(!(await setup(page)).readyAt, "two deadlines aren't the milestone yet");
      await page.fill("#obDTitle", "Study for exam 1"); await page.fill("#obDDue", iso(3)); await page.click('[data-ob="add-deadline"]'); await page.waitForTimeout(300);
      ok(!(await setup(page)).readyAt, "a study session isn't a real deadline");
      await page.fill("#obDTitle", "Project proposal"); await page.fill("#obDDue", iso(12)); await page.click('[data-ob="add-deadline"]'); await page.waitForTimeout(300);
      const ts = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("coursework:v2")).tasks));
      const lab = ts.find(t => t.title === "Lab 3"), exam = ts.find(t => t.title === "Exam 1");
      ok(lab && lab.due === ts.find(t => t.title === "Lab 3").due && lab.courseId && lab.courseId === exam.courseId && exam.type === "Exam" && ts.find(t => /^Study/.test(t.title)).type === "Study", "deadlines keep their course (the next starts on the last one's) and type: " + JSON.stringify(ts.map(t => [t.title, t.type, t.due, !!t.courseId])));
      ok((await setup(page)).readyAt > 0, "the third real deadline reaches the milestone");
      await page.click(".ob-go"); await page.waitForTimeout(400);
      ok(/1 course and 3 deadlines added/.test(await page.textContent(".ob-lead")) && await page.locator(".ob-days ul li").count() === 2 && !/Project proposal|Study for/.test(await page.textContent(".ob-days")), "the last page counts them and shows the two due this week (study sessions aren't deadlines)");
      ok(!page.errs.length, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    /* Connecting the school's site: Canvas and Brightspace lead, with a calendar link and where to find it */
    {
      const {ctx, page} = await fresh(1280, 900);
      await intoSetup(page);
      await page.click(".ob-go"); await page.waitForTimeout(300);
      const order = await page.$$eval(".ob-lmsb", b => b.map(x => x.dataset.id + (x.classList.contains("main") ? "*" : "")));
      ok(order.join() === "canvas*,brightspace*" && /Does Your School Use Canvas or Brightspace\?/.test(await page.textContent(".ob-lms-h")), "Canvas and Brightspace come first, both prominent: " + order.join());
      ok(await page.locator('.sheet.ob [data-ob="lms"]').count() === 1 && await page.locator('.sheet.ob [data-ob="pdf"]').count() === 1, "other school sites and syllabi are still there");
      const how = await page.textContent(".ob-how");
      ok(/Calendar Feed/.test(how) && /\.ics/.test(how) && /Subscribe/.test(how) && /All Courses/.test(how) && await page.locator(".ob-how video, .ob-how iframe").count() === 0, "Where to Find Your Calendar Link says where, for Canvas and for Brightspace, in words");
      ok(await page.getAttribute(".ob-how", "open") === null, "and stays folded until asked for");
      await page.fill("#obFeed", "https://example.com/not-a-calendar"); await page.press("#obFeed", "Enter"); await page.waitForTimeout(200);
      ok(/doesn't look like a Canvas or Brightspace calendar link/.test(await page.textContent("#obCMsg")) && await step(page) === "courses", "a link that isn't a calendar link says so and stays on the step");
      await page.fill("#obFeed", "https://school.instructure.com/feeds/calendars/user_abc123.ics"); await page.click('[data-ob="feed"]');
      await page.waitForFunction(() => /Connect Canvas/.test((document.querySelector("dialog[open] .sheet-head") || {}).textContent || ""), null, {timeout: 5000});
      ok(/free Studyboard account/.test(await page.textContent("dialog[open] .sheet")), "a Canvas link without an account opens Connect Canvas, which explains the free account");
      await page.click('dialog[open] .sheet-foot [data-act="close"]'); await page.waitForSelector("dialog[open] .sheet.ob", {timeout: 5000});
      ok(await step(page) === "courses", "closing it comes back to the setup's courses step");
      await page.evaluate(() => { window.SBLMS_PICKED.lms = "brightspace"; });
      await page.click('.ob-seg[data-id="0"]'); await page.waitForTimeout(200); await page.click(".ob-go"); await page.waitForTimeout(300);
      const order2 = await page.$$eval(".ob-lmsb", b => b.map(x => x.dataset.id + (x.classList.contains("main") ? "*" : "")));
      ok(order2.join() === "brightspace*,canvas" && /Your School Uses Brightspace/.test(await page.textContent(".ob-lms-h")), "when the school is known to use Brightspace, it leads: " + order2.join());
      await page.click('.ob-lmsb[data-id="brightspace"]');
      await page.waitForFunction(() => /Connect Brightspace/.test((document.querySelector("dialog[open] .sheet-head") || {}).textContent || ""), null, {timeout: 5000});
      ok(true, "Connect Brightspace opens its own Connect sheet");
      await page.click('dialog[open] .sheet-foot [data-act="close"]'); await page.waitForSelector("dialog[open] .sheet.ob", {timeout: 5000});
      ok(!page.errs.length, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    /* Never again: a student who already has work, or whose account finished the first run on another device */
    {
      const mk = async seed => {
        const ctx = await browser.newContext({viewport: {width: 1280, height: 900}});
        await ctx.addInitScript(s => { try { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("coursework:v2", JSON.stringify(s)); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); } } catch (e) {} }, seed);
        const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message));
        await page.goto(base); await page.waitForSelector("#view", {state: "attached"}); await page.waitForTimeout(3000);
        return {ctx, page};
      };
      const old = await mk({v: 2, updated: 1, settings: {dailyHours: 3}, courses: [{id: "c1", name: "Chem", code: "CHE101", color: "#3B6FE0"}],
        tasks: ["Lab 1", "Lab 2", "Quiz 1"].map((t, i) => ({id: "t" + i, title: t, courseId: "c1", type: "Lab", due: iso(2 + i), start: iso(0), hours: 2, status: "todo", priority: "med", created: Date.now() - 864e5}))});
      ok(await old.page.locator("dialog[open] .sheet.ob").count() === 0, "someone who already has work never sees the first run");
      ok(JSON.stringify(await setup(old.page)) === "{}", "and gets no setup record or milestones (existing students are left as they were)");
      ok(await old.page.locator(".ob-rm-b").count() === 0, "nor the new reminders card, though a deadline is due soon");
      ok(!old.page.errs.length, "no page errors: " + old.page.errs.join(" | "));
      await old.ctx.close();
      const back = await mk({v: 2, updated: 1, settings: {setup: {firstRunAt: Date.now() - 864e5, firstRunDoneAt: Date.now() - 864e5}}, courses: [], tasks: []});
      ok(await back.page.locator("dialog[open] .sheet.ob").count() === 0, "an account that finished (or skipped) the first run elsewhere doesn't see it again, even with nothing in it yet");
      ok(!back.page.errs.length, "no page errors: " + back.page.errs.join(" | "));
      await back.ctx.close();
    }
    /* Reminders come when a deadline is first within 48 hours */
    {
      const now = Date.now();
      const ctx = await browser.newContext({viewport: {width: 1280, height: 900}});
      await ctx.addInitScript(s => { try { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("coursework:v2", JSON.stringify(s)); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("sb:gs", JSON.stringify({hide: 1})); } } catch (e) {} },
        {v: 2, updated: 1, settings: {setup: {firstRunAt: now - 3 * 864e5, firstRunDoneAt: now - 3 * 864e5}}, courses: [{id: "c1", name: "Chem", code: "CHE101", color: "#3B6FE0"}],
          tasks: [{id: "t1", title: "Lab report", courseId: "c1", type: "Lab", due: iso(6), start: iso(0), hours: 2, status: "todo", priority: "med", created: now - 864e5}]});
      const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message));
      await page.goto(base); await page.waitForSelector("#view", {state: "attached"}); await page.waitForTimeout(2500);
      ok(await page.locator(".ob-rm-b").count() === 0, "no reminders card while nothing is due within 48 hours");
      await page.fill("#qaIn", "Chem quiz tomorrow"); await page.press("#qaIn", "Enter"); await page.waitForTimeout(500);
      if (await page.evaluate(() => document.querySelector("#dlg").open)) { await page.keyboard.press("Escape"); await page.waitForTimeout(200); }
      if (await page.locator("#qaAddBtn").count()) { await page.click("#qaAddBtn"); await page.waitForTimeout(400); }
      if (await page.evaluate(() => document.querySelector("#dlg").open)) { await page.keyboard.press("Escape"); await page.waitForTimeout(200); }
      await page.click('nav.tabs [data-tab="courses"]'); await page.waitForTimeout(150); await page.click('nav.tabs [data-tab="board"]'); await page.waitForTimeout(300);
      ok(await page.locator('.ob-rm-b [data-act="ob-remind"]').count() === 1 && /Get a Heads-Up Before It's Due/.test(await page.textContent(".ob-rm-b")) && /due tomorrow/i.test(await page.textContent(".ob-rm-b")), "once a deadline is due within 48 hours, a card offers reminders");
      await page.click('.ob-rm-b [data-act="ob-remind"]');
      await page.waitForFunction(() => /Reminders/.test((document.querySelector("dialog[open] .sheet-head") || {}).textContent || ""), null, {timeout: 5000});
      ok(await page.locator("dialog[open] .rm-sheet").count() === 1 || /Reminders/.test(await page.textContent("dialog[open]")), "Turn On Reminders opens the reminders sheet");
      await page.keyboard.press("Escape"); await page.waitForTimeout(300);
      ok(await page.locator(".ob-rm-b").count() === 0, "and the card doesn't come back");
      ok(!page.errs.length, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    /* No account (so no free weeks of Pro): the course colour dot offers only the standard course colours (signup-colors.e2e.js: an account on its free weeks picks any colour) */
    {
      const ctx = await browser.newContext({viewport: {width: 390, height: 844}}); const page = await ctx.newPage(); page.errs = [];
      page.on("pageerror", e => page.errs.push(e.message));
      await ctx.addInitScript(() => { try { localStorage.setItem("studyboard:paywall-test", "1"); } catch (e) {} });
      await page.goto(base); await page.waitForSelector('.sb-welc [data-sbm="signin"]', {timeout: 20000});
      await page.click('dialog[open] .sheet-head [data-act="close"]'); await page.waitForSelector(".sheet.ob", {timeout: 10000});
      await page.click(".ob-go"); await page.waitForTimeout(300);
      ok(await page.locator('.ob-code input[type="color"]').count() === 0 && await page.locator('.ob-colpick[data-ob="colors"]').count() === 1, "on the free plan the course colour dot has no any-colour picker");
      await page.click(".ob-colpick"); await page.waitForTimeout(150);
      const STD = ["#DC2626", "#9F1239", "#D6386F", "#7A1F6E", "#9A4FD1", "#1E3A8A", "#3B6FE0", "#1D9BB8", "#0F766E", "#1E9E74", "#65A30D", "#CDB022", "#B7860B", "#E0673B", "#5E6B7E"];   // COURSE_COLORS, 01-calendar.js
      const sw = await page.$$eval(".ob-colmenu:not([hidden]) .ob-colsw", b => b.map(x => x.dataset.id));
      ok(sw.length === 15 && sw.every(x => STD.includes(x)), "the dot opens the 15 standard course colours");
      await page.click('.ob-colsw[data-id="#0F766E"]'); await page.waitForTimeout(150);
      ok(await page.locator(".ob-colmenu[hidden]").count() === 1, "picking a colour closes the swatches");
      await page.fill("#obCode", "BIO 101"); await page.fill("#obName", "Biology"); await page.press("#obName", "Enter"); await page.waitForTimeout(300);
      await page.fill("#obCode", "HIS 110"); await page.press("#obCode", "Enter"); await page.fill("#obName", "History"); await page.press("#obName", "Enter"); await page.waitForTimeout(300);
      const cols = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("coursework:v2")).courses || {}).map(c => c.color));
      ok(cols[0] === "#0F766E" && cols.length === 2 && cols.every(c => STD.includes(c)), "the picked colour is saved, and auto-picked colours are standard ones too: " + cols.join(", "));
      ok(!page.errs.length, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); fs.rmSync(dir, {recursive: true, force: true}); }
  console.log(`onboarding-flow.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
