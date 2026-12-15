// Browser test: class pages. A course's Classes tab lists every class of the term; each class has a page with its notes,
// files and recording; the Schedule's class sheet opens it; and the course's Lecture Notes folder in Files shows the same, by class.
// Run: node tests/class-pages.e2e.js [screenshot folder]
const path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const FILE = "file://" + path.join(__dirname, "..", "index.html"), SHOTS = process.argv[2] || "";
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const NOW = new Date(2026, 9, 5, 10, 30, 0); // Monday, during the 10:00 lecture
const at = (d, h, m) => new Date(d + "T" + String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0") + ":00").getTime();
const WED = "2026-09-30", WEDKEY = WED + "|10:00|Lecture", TODAYKEY = "2026-10-05|10:00|Lecture";
const SEED = {v: 2,
  courses: [{id: "c2", name: "Nursing Knowledge 1", code: "BSNC 1000", color: "#1E9E74", created: at("2026-09-01", 9, 0), classDates: {from: "2026-09-07", until: "2026-12-11"}},
    {id: "c1", name: "Biology", code: "BIO 101", color: "#3B6FE0", instructor: "Dr. Alvarez", created: at("2026-09-01", 9, 0), classDates: {from: "2026-09-07", until: "2026-12-11"},
    meetings: [{id: "m1", kind: "Lecture", days: [1, 3], start: "10:00", end: "11:20", where: "Hall B 120"}, {id: "m2", kind: "Lab", days: [4], start: "14:00", end: "16:50", where: "Sci 204"}, {id: "m3", kind: "Office Hours", days: [2], start: "13:00", end: "14:00", where: "Sci 310"}]}],
  tasks: [{id: "hw", title: "Lab report: enzymes", courseId: "c1", type: "Assignment", due: "2026-10-07", status: "todo"}, {id: "ex1", title: "Midterm", courseId: "c1", type: "Exam", due: "2026-10-16", status: "todo"}],
  decks: [],
  notes: [{id: "n1", text: "Cell respiration\n- glycolysis in the cytoplasm\n- Krebs cycle in the matrix", courseId: "c1", cls: WEDKEY, x: 40, y: 40, rot: 0, color: "yellow", z: 1, created: at(WED, 10, 5)},
    {id: "n2", text: "Loose idea\nnot for a class", courseId: "c1", x: 300, y: 40, rot: 0, color: "pink", z: 2}],
  files: [
    {id: "f1", name: "Week 4 slides.pdf", courseId: "c1", folderId: "notes", kind: "link", url: "https://example.com/w4.pdf", cls: WEDKEY, revs: [], taskIds: [], created: at(WED, 9, 0)},
    {id: "f2", name: "Syllabus.pdf", courseId: "c1", folderId: "notes", kind: "link", url: "https://example.com/syl.pdf", revs: [], taskIds: [], created: at("2026-09-07", 9, 0)},
    // a recording saved at the end of Wednesday's lecture, with no class of its own: matched by its time
    {id: "r1", name: "Cell respiration lecture", courseId: "c1", folderId: "lectures", kind: "file", revs: [], taskIds: [], created: at(WED, 11, 24), dur: 4700, tr: {text: "Today we cover cell respiration..."}, lec: {sum: "## Main ideas\n- Glycolysis\n- Krebs cycle"}}],
  events: [
    // BSNC 1000 has no class times of its own: its classes come from the school calendar, as events linked to the course
    {id: "e1", title: "NK1 Module 8, Class 3", courseId: "c2", label: "Lecture", date: "2026-10-06", start: "08:30", end: "10:30", where: "SE12 403"},
    {id: "e2", title: "NK1 Module 8, Class 3", courseId: "c2", label: "Lecture", date: "2026-10-06", start: "12:00", end: "14:00", where: "SE12 403"},
    {id: "e3", title: "NK 1 Module 9, Class 1", courseId: "c2", label: "Lecture", date: "2026-10-09", start: "12:00", end: "14:00", where: "SW3 4675/95"},
    {id: "e4", title: "Clinical orientation", courseId: "c2", label: "", date: "2026-10-08", start: "09:00", end: "11:00"},
    {id: "e5", title: "Pizza night", courseId: "c2", label: "Social", date: "2026-10-08", start: "18:00", end: "20:00"},
    {id: "e6", title: "Reading week", courseId: "c2", label: "", date: "2026-10-12", allDay: true},
    // the student's own weekly study group, linked to the course: it repeats like a class but isn't one
    {id: "e7", title: "NK1 Study Group", courseId: "c2", label: "", date: "2026-10-06", start: "16:00", end: "17:30", repeat: {days: [2], every: 1, until: "2026-10-27"}}],
  settings: {capacity: 15, dailyHours: 3}, updated: 1};

const act = (page, a, id, extra) => page.evaluate(([a, i, x]) => { const b = document.createElement("button"); b.dataset.act = a; if (i) b.dataset.id = i; x && Object.entries(x).forEach(([k, v]) => { b.dataset[k] = v; }); b.style.display = "none"; document.body.appendChild(b); b.click(); b.remove(); }, [a, id, extra]);
const store = page => page.evaluate(() => JSON.parse(localStorage.getItem("coursework:v2")));
const shot = async (page, name, sel) => { if (!SHOTS) return; await page.waitForTimeout(250); await (sel ? page.locator(sel).first() : page).screenshot({path: path.join(SHOTS, name + ".png")}); };

(async () => {
  const browser = await chromium.launch({executablePath});
  const ctx = await browser.newContext({viewport: {width: 430, height: 900}, deviceScaleFactor: SHOTS ? 2 : 1});
  await ctx.clock.install({time: NOW});
  await ctx.addInitScript(seed => {
    try { if (!sessionStorage.getItem("seeded") && !localStorage.getItem("coursework:v2")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "1"); localStorage.setItem("coursework:v2", JSON.stringify(seed)); } } catch (e) {}
  }, SEED);
  const page = await ctx.newPage(), errs = [];
  page.on("pageerror", e => errs.push(e.message));
  await page.goto(FILE); await page.waitForTimeout(1500);

  // 1. Courses > Biology > Lectures: every class of the term, week by week
  await page.evaluate(() => { const b = document.querySelector('[data-tab="courses"]'); if (b) b.click(); }); await page.waitForTimeout(200);
  await act(page, "open-course", "c1"); await page.waitForTimeout(300);
  await act(page, "course-tab", "lectures"); await page.waitForSelector(".cls-tab");
  ok(await page.locator(".cls-fold:not([open])").count() === 3 && await page.locator(".cls-fold[open]").count() === 1 && await page.locator(".cls-week.is-now .cls-row").first().isVisible(), "this week comes first; last week shows under Earlier and the weeks before it are folded");
  const rows = await page.locator(".cls-row").count();
  ok(rows >= 13 * 4 && await page.locator(".cls-wk").count() >= 13, `the term's classes are listed week by week (${rows} classes)`);
  ok(await page.locator('.cls-row:has-text("Lecture 8")').count() === 1 && await page.locator('.cls-row:has-text("Lab 4")').count() === 1 && await page.locator('.cls-row:has-text("Office Hours")').count() >= 13, "lectures and labs are numbered; office hours are listed");
  const wed = page.locator(`.cls-row[data-key="${WEDKEY}"]`);
  ok(/Lecture 8/.test(await wed.textContent()) && await wed.locator(".cls-b").count() === 3, "the class with notes and a summarized recording shows it in its row");
  ok(await page.locator(`.cls-row.is-today[data-key="${TODAYKEY}"]`).count() === 1 && await page.locator(".cls-week.is-now").count() === 1, "today's class and this week are marked");
  ok(!(await page.locator(".lec-tab").count()), "a recording that belongs to a class isn't listed again under Other Recordings");
  ok(await page.locator('[data-act="course-tab"][data-id="lectures"]').textContent() === "Classes", "the tab is called Classes");
  ok(await page.locator('.cls-cap .btn.primary:has-text("Record This Class")').count() === 1 && await page.locator('.cls-cap [data-act="lec-photos"]:has-text("Add Photos")').count() === 1 && await page.locator('.cls-cap [data-act="lec-slides"]:has-text("Add Slides or Notes")').count() === 1, "next to Record This Class: Add Photos and Add Slides or Notes");
  ok(await page.evaluate(() => { const w = document.querySelector(".cls-week"); return !!w && w.classList.contains("is-now"); }), "this week comes first, then earlier weeks");
  ok(await page.locator(".cls-fold").count() >= 1 && await page.locator(".cls-fold:not([open])").count() >= 1, "older weeks fold away");
  await page.click('.cls-kinds [data-k="Lab"]'); await page.waitForTimeout(150);
  ok(await page.locator(".cls-row").count() >= 13 && !(await page.locator('.cls-row:has-text("Lecture")').count()), "the kind chips filter the list");
  await page.click('.cls-kinds [data-k=""]'); await page.waitForTimeout(150);
  await page.evaluate(() => { const w = document.querySelector(".cls-week.is-now"); if (w) w.previousElementSibling.scrollIntoView(); });
  await shot(page, "1-lectures-tab");

  // 2. A class's page
  await wed.click(); await page.waitForSelector("#dlg .cls-sheet");
  const pg = await page.$eval("#dlg .cls-sheet", el => el.textContent);
  ok(/Lecture 8/.test(pg) && /Wednesday, September 30/.test(pg), "the class page names the class and its date");
  ok(/Cell respiration/.test(pg) && /Week 4 slides\.pdf/.test(pg) && /Cell respiration lecture/.test(pg) && /Summary/.test(pg), "it holds the class's note, slides and recording with its summary");
  ok(!/Lab report|Loose idea|Syllabus/.test(pg), "and nothing from other classes or tasks");
  await shot(page, "2-class-page", "#dlg .sheet");
  ok(await page.locator('#dlg .cls-it.k-rec .btn.primary:has-text("Review Notes")').count() === 1, "a summarized recording offers Review Notes");
  await page.click('#dlg .cls-it.k-rec [data-act="lec-view"].btn'); await page.waitForSelector("#dlg .lec-sumv");
  ok(/Glycolysis/.test(await page.$eval("#dlg .lec-sumv", el => el.textContent)), "Review Notes opens the class with its summary shown inline");
  await wed.click().catch(() => {}); await page.evaluate(() => document.querySelector("#dlg").close());
  await act(page, "cls-open", "", {cid: "c1", key: "2026-09-30|10:00|Lecture"}); await page.waitForSelector("#dlg .cls-sheet");
  // once the sheet has finished opening (its top stops moving)
  const top0 = await page.evaluate(async () => { let a = -1, b = -2; for (let i = 0; i < 60 && a !== b; i++) { b = a; await new Promise(r => setTimeout(r, 60)); a = document.querySelector("#dlg .cls-sheet").getBoundingClientRect().top; } return a; });
  await page.evaluate(() => { window.__clsClosed = 0; document.querySelector("#dlg").addEventListener("close", () => window.__clsClosed++); });
  await page.click('#dlg [data-act="cls-go"]:has-text("Lecture 9")'); await page.waitForTimeout(200);
  ok(/Monday, October 5/.test(await page.$eval("#dlg .cls-sheet", el => el.textContent)), "the arrows step to the next class");
  ok(await page.evaluate(() => window.__clsClosed) === 0 && Math.abs(await page.$eval("#dlg .cls-sheet", el => el.getBoundingClientRect().top) - top0) < 1, "stepping to the next class swaps the page in place: the sheet doesn't close or move (" + top0 + ")");
  ok(await page.evaluate(() => document.activeElement && document.activeElement.classList.contains("is-next")), "the next arrow keeps focus");
  await page.click('#dlg [data-act="cls-go"].is-prev'); await page.waitForTimeout(200);
  ok(/Wednesday, September 30/.test(await page.$eval("#dlg .cls-sheet", el => el.textContent)) && Math.abs(await page.$eval("#dlg .cls-sheet", el => el.getBoundingClientRect().top) - top0) < 1, "and back again, still in place");
  await page.click('#dlg [data-act="cls-go"].is-next'); await page.waitForTimeout(200);
  // add a Google Drive file (no Drive connected on this device: a Share link)
  await page.click('#dlg [data-act="cls-drive"]'); await page.waitForSelector('#dlg input[name="url"]');
  await page.fill('#dlg input[name="url"]', "https://docs.google.com/presentation/d/abc123/edit"); await page.click("#dlg [data-submit]"); await page.waitForSelector("#dlg .cls-sheet");
  ok(/Google Slides/.test(await page.$eval("#dlg .cls-sheet", el => el.textContent)), "a Google Drive link is added to the class");
  // OneDrive, not connected: a share link works the same way
  await page.click('#dlg [data-act="cls-onedrive"]'); await page.waitForSelector('#dlg input[name="url"]');
  ok(await page.locator('#dlg [data-act="cls-connect"] svg.od-lg').count() === 1, "OneDrive's link sheet offers Connect OneDrive, with its logo");
  await page.fill('#dlg input[name="url"]', "https://1drv.ms/b/s!abc123"); await page.click("#dlg [data-submit]"); await page.waitForSelector("#dlg .cls-sheet");
  ok(/OneDrive file/.test(await page.$eval("#dlg .cls-sheet", el => el.textContent)), "a OneDrive link is added to the class");
  // OneDrive, connected: browse folders, tick files (ticks kept between folders) and add them as OneDrive files of the class
  await page.evaluate(() => { const C = window.SBCLOUD, I = {root: [{id: "d1", name: "BIO 101", folder: {childCount: 1}}, {id: "a1", name: "Syllabus.docx", size: 2048, file: {mimeType: "x"}, webUrl: "https://onedrive.live.com/a1"}], d1: [{id: "a2", name: "Week 5.pptx", size: 4096, file: {mimeType: "y"}, webUrl: "https://onedrive.live.com/a2"}]};
    window.__odSave = [C.canPickOneDrive, C.msList]; C.canPickOneDrive = () => true; C.msList = async id => I[id] || []; });
  await page.click('#dlg [data-act="cls-onedrive"]'); await page.waitForSelector('#dlg [data-od-file="a1"]');
  await page.check('#dlg [data-od-file="a1"]'); await page.click('#dlg [data-act="cls-od-dir"][data-id="d1"]'); await page.waitForSelector('#dlg [data-od-file="a2"]');
  await page.check('#dlg [data-od-file="a2"]');
  ok(await page.$eval("#clsOdAdd", b => b.textContent) === "Add 2 Files", "ticks are kept while moving between OneDrive folders");
  await page.click("#clsOdAdd"); await page.waitForSelector("#dlg .cls-sheet");
  { const s0 = await store(page), od = s0.files.filter(f => f.kind === "cloud" && f.cloud.p === "microsoft");
    ok(od.length === 2 && od.every(f => f.cls === TODAYKEY && f.folderId === "notes" && f.courseId === "c1" && f.cloud.pin), "picked OneDrive files belong to the class, in Lecture Notes"); }
  ok(await page.locator("#dlg .cls-items .cls-src svg.od-lg").count() === 2, "they show OneDrive's logo on the class page");
  await page.evaluate(() => { const C = window.SBCLOUD; [C.canPickOneDrive, C.msList] = window.__odSave;
    const P = window.__sbProStudy, st = P.state(); P.applyChanges(Object.values(st.files).filter(f => f.kind === "cloud" && f.cloud.p === "microsoft" || f.kind === "link" && /1drv/.test(f.url)).map(f => ({kind: "file", id: f.id, after: null})), null); });
  await page.waitForTimeout(150);
  // The section is named for the kind of class; Upload leads
  const sec = await page.$eval("#dlg .cls-sec h3", el => el.textContent);
  ok(/^Lecture Notes and Files/.test(sec) && await page.locator('#dlg .btn.primary[data-act="cls-upload"]').count() === 1 && await page.locator('#dlg [data-act="cls-newnote"]').count() === 0, "Lecture Notes and Files, with Upload highlighted and no New Note: " + sec);
  const acts = await page.$$eval('#dlg .cls-sec:first-of-type .cls-acts .btn', bs => bs.map(b => b.dataset.act));
  ok(acts.join() === "cls-upload,cls-pick,cls-drive,cls-onedrive", "Upload and From Studyboard on top, Google Drive and OneDrive below: " + acts.join());
  // From Studyboard: lists the course's files, not notes; the syllabus goes with today's class
  await page.click('#dlg [data-act="cls-pick"]'); await page.waitForSelector('#dlg [data-cls="file:f2"]');
  ok(await page.locator('#dlg [data-cls^="note:"]').count() === 0, "From Studyboard lists files, not notes from the note board");
  await page.check('#dlg [data-cls="file:f2"]'); await page.click("#clsPickOk"); await page.waitForSelector("#dlg .cls-sheet");
  let s = await store(page);
  ok(s.files.find(x => x.id === "f2").cls === TODAYKEY && s.files.some(f => f.kind === "link" && f.cls === TODAYKEY && f.folderId === "notes"), "picked files and added links belong to the class, in Lecture Notes");
  await page.click('#dlg [data-act="cls-unlink"][data-id="f2"]'); await page.waitForTimeout(150);
  s = await store(page); ok(!s.files.find(x => x.id === "f2").cls && s.files.some(x => x.id === "f2"), "taking a file off a class keeps the file");
  // an older file that's with this class is listed even past the 80 newest, so it can be unticked
  await page.evaluate(k => { const P = window.__sbProStudy, st = P.state(), ch = Array.from({length: 85}, (_, i) => ({kind: "file", id: "h" + i, after: {id: "h" + i, name: "Handout " + i + ".pdf", courseId: "c1", folderId: "other", kind: "link", url: "https://example.com/h" + i, revs: [], taskIds: [], created: Date.now() - i * 1000}}));
    ch.push({kind: "file", id: "f2", after: Object.assign(P.clone(st.files.f2), {cls: k})}); P.applyChanges(ch, null); }, TODAYKEY);
  await page.click('#dlg [data-act="cls-pick"]'); await page.waitForSelector('#dlg [data-cls="file:h0"]');
  ok(await page.locator('#dlg [data-cls="file:f2"]:checked').count() === 1, "an older file with this class is in the list (ticked), past the 80 newest");
  await page.uncheck('#dlg [data-cls="file:f2"]'); await page.click("#clsPickOk"); await page.waitForSelector("#dlg .cls-sheet");
  ok(!(await store(page)).files.find(x => x.id === "f2").cls, "and can be unticked");
  await page.evaluate(() => window.__sbProStudy.applyChanges(Array.from({length: 85}, (_, i) => ({kind: "file", id: "h" + i, after: null})), null));
  // Record This Class, then closing the recorder without recording: the next recording isn't put with this class
  if (await page.locator('#dlg [data-act="cls-rec"]').count()) {
    await page.click('#dlg [data-act="cls-rec"]'); await page.waitForTimeout(400);
    await page.evaluate(() => { const d = document.querySelector("#dlg"); if (d.open) d.close(); }); await page.waitForTimeout(200);
    await page.evaluate(() => window.__sbProStudy.applyChanges([{kind: "file", id: "r9", after: {id: "r9", name: "Later recording", courseId: "c1", folderId: "lectures", kind: "file", revs: [], taskIds: [], created: Date.now()}}], null));
    await page.waitForTimeout(200);
    ok(!(await store(page)).files.find(x => x.id === "r9").cls, "a recorder closed without recording doesn't tag the next recording with this class");
    await page.evaluate(() => window.__sbProStudy.applyChanges([{kind: "file", id: "r9", after: null}], null));
    await act(page, "sch-occ", "c1", {type: "meet", key: TODAYKEY}); await page.waitForSelector("#dlg .occv-rows"); await page.click('#dlg [data-act="cls-open"]'); await page.waitForSelector("#dlg .cls-sheet");
  } else ok(false, "Record This Class is offered for today's class");
  // Slides or notes added first (a capture from slides) keep Record This Class and Upload a Recording; a recording made then
  // takes the class's slides along, so it plays with them
  await page.evaluate(k => { const P = window.__sbProStudy, ch = [
      {kind: "file", id: "sl1", after: {id: "sl1", name: "Lecture 9 Slides.pdf", courseId: "c1", folderId: "notes", kind: "file", cls: k, revs: [{assetId: "u/sl1.pdf", size: 9, type: "application/pdf", at: 1, name: "Lecture 9 Slides.pdf"}], taskIds: [], created: Date.now()}},
      {kind: "file", id: "sl2", after: {id: "sl2", name: "Handout.pdf", courseId: "c1", folderId: "other", kind: "file", revs: [{assetId: "u/sl2.pdf", size: 9, type: "application/pdf", at: 1, name: "Handout.pdf"}], taskIds: [], created: Date.now()}},
      {kind: "file", id: "r8", after: {id: "r8", name: "Lecture 9 from slides", courseId: "c1", folderId: "lectures", kind: "file", cls: k, revs: [], taskIds: [], created: Date.now(), lec: {src: "slides", org: "", sum: "", at: 1, att: [{k: "file", id: "sl2"}]}}}];
    P.applyChanges(ch, null); }, TODAYKEY);
  await page.evaluate(() => document.querySelector("#dlg").close());
  await act(page, "sch-occ", "c1", {type: "meet", key: TODAYKEY}); await page.waitForSelector("#dlg .occv-rows"); await page.click('#dlg [data-act="cls-open"]'); await page.waitForSelector("#dlg .cls-sheet");
  ok(await page.locator('#dlg .cls-items [data-act="lec-view"][data-id="r8"]').count() === 1 && await page.locator('#dlg [data-act="cls-rec"]').count() === 1 && await page.locator('#dlg [data-act="cls-rec-up"]').count() === 1,
    "with slides captured, the class still offers Record This Class and Upload a Recording");
  await shot(page, "2b-slides-then-record", "#dlg .sheet");
  await page.click('#dlg [data-act="cls-rec"]'); await page.waitForTimeout(400);
  await page.evaluate(() => window.__sbProStudy.applyChanges([{kind: "file", id: "r10", after: {id: "r10", name: "Lecture 9 recording", courseId: "c1", folderId: "lectures", kind: "file", revs: [{assetId: "u/r10.webm", size: 9, type: "audio/webm", at: 1, name: "r10.webm"}], taskIds: [], created: Date.now(), lec: {org: "", sum: "", at: 1}}}], null));
  await page.waitForTimeout(300);
  { const r = (await store(page)).files.find(x => x.id === "r10"), att = ((r.lec || {}).att || []).map(a => a.k + ":" + a.id).sort().join();
    ok(r.cls === TODAYKEY && /file:sl1/.test(att) && /file:sl2/.test(att), "the recording joins the class with its slides and files (the class's own and the capture's): " + JSON.stringify({cls: r.cls, att})); }
  await page.evaluate(() => { const d = document.querySelector("#dlg"); if (d.open) d.close(); });
  await act(page, "sch-occ", "c1", {type: "meet", key: TODAYKEY}); await page.waitForSelector("#dlg .occv-rows"); await page.click('#dlg [data-act="cls-open"]'); await page.waitForSelector("#dlg .cls-sheet");
  ok(await page.locator('#dlg [data-act="cls-rec"]').count() === 0 && await page.locator('#dlg [data-act="cls-rec-up"]').count() === 0, "once it has a recording, the recording buttons go");
  await page.evaluate(() => window.__sbProStudy.applyChanges(["sl1", "sl2", "r8", "r10"].map(id => ({kind: "file", id, after: null})), null));
  await page.evaluate(() => document.querySelector("#dlg").close());

  // 3. The Schedule's class sheet opens the class page
  await act(page, "sch-occ", "c1", {type: "meet", key: TODAYKEY}); await page.waitForSelector("#dlg .occv-rows");
  const occ = await page.$eval("#dlg .occv-rows", el => el.textContent);
  ok(/Open Class Notes/.test(occ) && /Lecture 9 · 1 file/.test(occ) && !/Lab report/.test(occ), "the class on the Schedule links its class page (no task row)");
  await shot(page, "3-schedule-class", "#dlg .sheet");
  await page.click('#dlg [data-act="cls-open"]'); await page.waitForSelector("#dlg .cls-sheet");
  ok(/Monday, October 5/.test(await page.$eval("#dlg .cls-sheet", el => el.textContent)), "the button opens that class's page");

  // 4. Files > Biology > Lecture Notes: the same things, by class
  await act(page, "sch-occ", "c1", {type: "meet", key: TODAYKEY}); await page.waitForSelector("#dlg .occv-rows");
  await page.click('#dlg [data-act="cls-open"]'); await page.waitForSelector("#dlg .cls-sheet");
  await page.click('#dlg [data-act="cls-files"]'); await page.waitForTimeout(400);
  const fx = await page.$eval("#fpane", el => el.textContent);
  ok(/Lecture Notes›Lecture 9, Oct 5/.test(fx) && /Google Slides|docs\.google/.test(fx), "Open in Files opens the class's own folder, with what was added to it: " + fx.replace(/\s+/g, " ").slice(0, 160));
  await page.click('#fpane [data-act="f-cls"][data-key=""]'); await page.waitForTimeout(250);
  const all = await page.$eval("#fpane", el => el.textContent);
  ok(await page.locator(`#fpane .lf-tile[data-key="${WEDKEY}"]`).count() === 1 && await page.locator(`#fpane .lf-tile[data-key="${TODAYKEY}"]`).count() === 1 && /Not Linked to a Class/.test(all) && /Syllabus\.pdf/.test(all),
    "Lecture Notes has a folder for every class, and the rest under Not Linked to a Class");
  await shot(page, "4-files-lecture-notes");
  // dropping a file on a class's folder links it to that class
  await page.evaluate(k => { const t = document.querySelector(`#fpane .lf-tile[data-key="${k}"]`), dt = new DataTransfer(); dt.setData("text/x-file-id", "f2"); t.dispatchEvent(new DragEvent("drop", {bubbles: true, cancelable: true, dataTransfer: dt})); }, WEDKEY);
  await page.waitForTimeout(200);
  ok((await store(page)).files.find(f => f.id === "f2").cls === WEDKEY, "a file dropped on a class's folder is linked to that class");
  await page.click(`#fpane .lf-tile[data-key="${WEDKEY}"]`); await page.waitForTimeout(250);
  const wf = await page.$eval("#fpane", el => el.textContent);
  ok(/Week 4 slides\.pdf/.test(wf) && /Syllabus\.pdf/.test(wf) && /Cell respiration lecture/.test(wf) && /Typed note/.test(wf), "a class's folder holds its files, typed notes and recording");
  await page.click('#fpane [data-act="cls-open"]'); await page.waitForSelector("#dlg .cls-sheet");
  ok(/Wednesday, September 30/.test(await page.$eval("#dlg .cls-sheet", el => el.textContent)), "Open Class Page opens it");

  // 5. A course whose classes come only from calendar events (a school calendar's lectures)
  await page.evaluate(() => document.querySelector("#dlg").open && document.querySelector("#dlg").close());
  await page.evaluate(() => { const u = window.__sbProStudy.ui; u.tab = "courses"; u.courseId = null; window.__sbProStudy.render(); }); await page.waitForTimeout(200);
  await act(page, "open-course", "c2"); await page.waitForTimeout(300);
  await act(page, "course-tab", "lectures");
  await page.waitForSelector(".cls-tab");
  const nk = await page.$eval(".cls-tab", el => el.textContent);
  ok(!/No Class Times Yet/.test(nk) && await page.locator(".cls-row").count() === 4, `the course's calendar lectures are its classes (${await page.locator(".cls-row").count()})`);
  ok(/NK1 Module 8, Class 3/.test(nk) && /NK 1 Module 9, Class 1/.test(nk) && /Clinical orientation/.test(nk) && /Lecture 3/.test(nk), "each shows its own title and is numbered");
  ok(!/Pizza night|Reading week/.test(nk), "a social event and an all-day event aren't classes");
  ok(!/Study Group/.test(nk), "a weekly study group linked to the course isn't a class either");
  await act(page, "sch-occ", "e7", {type: "event", key: "2026-10-13"}); await page.waitForSelector("#dlg .occv-rows");
  ok(!/Add Lecture Notes|Class Notes/.test(await page.$eval("#dlg .occv-rows", el => el.textContent)), "and its Schedule sheet doesn't ask for lecture notes");
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  await act(page, "sch-occ", "e3", {type: "event", key: "2026-10-09"}); await page.waitForSelector("#dlg .occv-rows");
  ok(/Add Class Notes/.test(await page.$eval("#dlg .occv-rows", el => el.textContent)), "the Schedule's sheet for a calendar lecture links its class page");
  await page.click('#dlg [data-act="cls-open"]'); await page.waitForSelector("#dlg .cls-sheet");
  ok(/NK 1 Module 9, Class 1/.test(await page.$eval("#dlg .cls-sheet", el => el.textContent)), "and opens it, with the lecture's title");
  await shot(page, "5-calendar-lectures", "#dlg .sheet");
  ok(!errs.length, "no page errors: " + errs.join(" | "));
  await browser.close();
  console.log(`class-pages.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
