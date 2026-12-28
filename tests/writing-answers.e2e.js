// Answers and lists that used to be wrong: Ask giving a planner answer to a question about course content, dates it couldn't read answered with
// "the next 7 days", a study session or "Example Problems" counted as an exam, a course picked because "compare" starts like COMP, search in
// other alphabets, what an exam covers, a rubric check shown on another paper, and typed text left out of a note's export
const path = require("path"), fs = require("fs"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const file = path.resolve(__dirname, "..", "index.html");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const T = (id, title, due, courseId, x) => Object.assign({id, title, courseId, type: "Assignment", start: "2026-10-01", due, time: "", priority: "med", status: "todo", notes: "", hours: 2, checklist: [], pct: 0, dependsOn: [], history: [], created: 1, order: 0}, x || {});
const day = s => Date.parse(s + "T18:00:00-04:00"), prep = () => ({createdAt: 1, topics: [{id: "tp1", name: "Mitosis", conf: "ok", links: []}]});
const card = (id, front, back) => ({id, front, back, q: front, a: back, box: 1, due: "2026-10-10", seen: 1, right: 1, wrong: 0, last: "2026-09-10"});
const deck = (id, courseId) => ({id, name: "Deck " + id, courseId, created: day("2026-09-05"), cards: [card(id + "1", "What is a cell?", "The unit of life"), card(id + "2", "What is DNA?", "Genes")]});
const rub = x => `- Clear thesis for ${x} (40 points)\n- Uses good sources for ${x} (60 points)`;
const DATA = {v: 2, updated: 1, events: [], settings: {capacity: 15, dailyHours: 4},
  courses: [["b", "Cell Biology", "BIOL 201"], ["c", "Intro to Computing", "COMP 110"], ["s", "Statistics", "STAT 200"], ["h", "World Civilizations", "HIS 110"], ["a", "Drawing", "ART 100"], ["g", "American Government", "POLS 101"]].map(([id, name, code]) => ({id, name, code, color: "#4F8A5B"})),
  tasks: [T("t1", "Lab Report", "2026-10-08", "b"), T("t2", "Essay 1", "2026-10-30", "g", {notes: rub("trade")}), T("t9", "Essay 2", "2026-11-20", "g", {notes: rub("heat")}), T("t5", "Example Problems", "2026-10-09", "s"), T("t7", "Contest Entry", "2026-10-11", "a"), T("t8", "Problem Set 2", "2026-10-02", "s", {status: "done", doneAt: day("2026-10-02")}),
    // Cell Biology: a midterm done more than two weeks ago, a study session, and the next one
    T("b1", "Midterm 1", "2026-09-20", "b", {type: "Exam", status: "done", doneAt: day("2026-09-20"), history: [{at: day("2026-09-20"), from: "todo", to: "done"}]}), T("b2", "Midterm 2", "2026-10-20", "b", {type: "Exam", prep: prep()}), T("b3", "Midterm 2: Cells (Learn)", "2026-10-12", "b", {type: "Study", prepFor: "b2"}),
    // Statistics: a weekly quiz between September and the first midterm; World Civilizations: a second midterm that isn't cumulative
    T("s1", "Weekly Quiz 5", "2026-10-02", "s", {type: "Quiz"}), T("s2", "Midterm", "2026-10-21", "s", {type: "Exam", prep: prep()}),
    T("h1", "Midterm 1", "2026-09-20", "h", {type: "Exam", status: "done", doneAt: day("2026-09-20")}), T("h2", "Midterm 2", "2026-10-22", "h", {type: "Exam", notes: "Not cumulative: chapters 5 to 8 only.", prep: prep()})],
  decks: [deck("d1", "b"), deck("d2", "s"), deck("d3", "h")],
  files: Array.from({length: 13}, (_, i) => ({id: "f" + i, name: `Slides ${i}.pdf`, kind: "file", courseId: "b", created: day("2026-09-21") + i * 864e5, updated: day("2026-09-21") + i * 864e5, revs: []})),
  notes: [{id: "n1", text: "Mitosis and meiosis\nMitosis makes two identical cells. Meiosis makes four gametes.", courseId: "b", x: 40, y: 40, z: 1, color: "yellow", rot: 0, created: day("2026-10-01"), updated: day("2026-10-01")},
    {id: "n2", text: "Привет мир\nкнига, стол", courseId: "", x: 300, y: 40, z: 2, color: "yellow", rot: 0, created: 1}, {id: "n3", text: "Existentialism\nSøren Kierkegaard and 細胞分裂", courseId: "", x: 560, y: 40, z: 3, color: "yellow", rot: 0, created: 1},
    {id: "n4", text: "World War I\nAllies: France, Britain, Russia\nCentral Powers: Germany, Austria-Hungary\nCauses: militarism, alliances, imperialism", courseId: "", x: 40, y: 340, z: 4, color: "yellow", rot: 0, created: 1}, {id: "n5", text: "Defense mechanisms\nRepression: pushing thoughts away\nProjection: seeing it in others", courseId: "", x: 300, y: 340, z: 5, color: "yellow", rot: 0, created: 1}]};
const PAPER = x => `This is the paper about ${x}. ` + "It argues one thing and then another thing with some evidence from the reading and a few examples. ".repeat(6);
(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    const errs = [], open = async (at, data) => {
      const page = await browser.newPage({viewport: {width: 1280, height: 900}, timezoneId: "America/New_York", locale: "en-US"}); page.on("pageerror", e => errs.push(e.message));
      await page.route(/^https?:/, r => r.abort());
      await page.clock.install({time: new Date(at)});
      await page.addInitScript(d => { window.__SB_TEST = window.__SB_ADULT = window.__SB_OWN_KEYS = true;
        localStorage.setItem("studyboard:aiKeys", JSON.stringify({gemini: "AIzaTESTTESTTESTTESTTESTTEST12345"})); localStorage.setItem("studyboard:aiConsent", JSON.stringify({gemini: {v: 1, at: 1}}));
        localStorage.setItem("studyboard:search:debug", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:tour", "done");
        if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(d)); }, data);
      await page.goto("file://" + file); await page.waitForFunction(() => window.__sbSync && window.__sxDebug && window.SBTEACH && window.SBRUBRIC, null, {timeout: 40000});
      await page.evaluate(() => { if (window.SBPRO) SBPRO.locked = () => false; }); await page.clock.resume(); await page.waitForTimeout(2500);
      return page; };
    let page = await open("2026-10-06T15:00:00-04:00", DATA);

    // questions about course content are left to the notes and the AI
    const plan = qs => page.evaluate(qs => qs.map(q => { const r = __sxDebug.planner(q, ""); return r ? r.text : ""; }), qs);
    const content = ["What is post-op care?", "What was post-war Europe like?", "What is the average resting heart rate?", "What is a grade 2 sprain?", "What marks the end of mitosis?", "What is due process?", "When do you use a t test?", "What is the first test for diabetes?", "What are the late effects of radiation?", "What drug is a patient started on after a heart attack?",
      "How many classes of antibiotics are there?", "How many chromosomes are left after meiosis?", "How many cards are in a standard deck?", "What caused World War I?", "What is a type I error?"];
    const wrong = (await plan(content)).map((a, i) => a && content[i] + " => " + a).filter(Boolean); ok(!wrong.length, "questions about course content get no planner answer: " + wrong.join(" | "));
    // questions about the planner still are, with the date they ask about
    const rows = [["What is due today?", /Nothing is due today/], ["what's due", /Lab Report[\s\S]*Example Problems/], ["What's due this week?", /Lab Report/], ["What is due on October 30?", /^1 thing due on Fri, Oct 30:[\s\S]*Essay 1/], ["What's due 10/30?", /Essay 1/], ["due oct 30", /Essay 1/], ["What's due this month?", /Essay 1/], ["what's due in november", /Essay 2/],
      ["What assignments are due in the next two weeks?", /next 2 weeks[\s\S]*Lab Report/], ["What is due this weekend?", /Contest Entry/], ["when is the lab report due", /October 8/], ["what's overdue", /overdue/i], ["what's 15% of 80", /= 12/], ["any tests coming up?", /Midterm 2/], ["How many assignments have I finished?", /marked 3 tasks done/], ["when is my midterm", /Midterm 2, BIOL 201, Tuesday, October 20/]];
    const got = await plan(rows.map(r => r[0])); rows.forEach(([q, re], i) => ok(re.test(got[i]), `${q} => ${got[i].replace(/\n/g, " / ").slice(0, 110)}`));
    // only real exams count as exams
    const ex = (await page.evaluate(() => (SBTRUTH.facts("what are my exams") || {}).answer)) || ""; ok(/Midterm 2/.test(ex) && !/Learn|Example|Contest/.test(ex), "a study session, Example Problems and Contest Entry aren't exams: " + ex.replace(/\n/g, " / "));
    // the course a question names
    const named = await page.evaluate(() => ["compare", "his", "article", "biology", "biol", "comp", "computing", "history"].map(w => SBTRUTH.codeWord(w, {compare: "comp", his: "his", article: "art", biology: "biol", biol: "biol", comp: "comp", computing: "comp", history: "his"}[w], {compare: "Intro to Computing", article: "Drawing", biology: "Cell Biology"}[w] || "")));
    ok(JSON.stringify(named) === "[false,false,false,true,true,true,true,true]", "\"compare\" isn't COMP 110, \"his\" isn't HIS 110, \"biology\" is BIOL 201: " + JSON.stringify(named));
    // a list in a note answers for its own topic, and only its Causes line for its causes
    const kn = await page.evaluate(async () => { const out = []; for (const q of ["what are the causes of world war i?", "what are the causes of mitosis?", "what are defense mechanisms?"]) { const r = await SBTRUTH.knowledge(q, {noWeb: true}).catch(() => null); out.push(r && r.fromNotes ? r.answer : ""); } return out; });
    ok(/^Causes: militarism/.test(kn[0]) && !/Allies/.test(kn[0]) && !kn[1] && /Repression[\s\S]*Projection/.test(kn[2]), "a note's list: " + JSON.stringify(kn));
    // search in other alphabets
    const find = async q => { await page.keyboard.press("Control+k"); await page.click('#sxDlg [data-sx="mode"][data-id="find"] >> visible=true'); await page.fill("#sxQ", q); await page.waitForTimeout(500); const t = await page.evaluate(() => document.querySelector("#sxList").innerText); await page.keyboard.press("Escape"); await page.keyboard.press("Escape"); await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); return t; };
    ok(/Привет/.test(await find("книга")) && /Existentialism/.test(await find("細胞")) && /Existentialism/.test(await find("soren")) && /Mitosis/.test(await find("gametes")), "search finds Russian, Chinese, \"soren\" for Søren, and English as before");

    // Ctrl+K again the moment Search closed opens it (it still counted as open until the browser's close event, so the press did nothing)
    const again = await page.evaluate(async () => { const d = document.querySelector("#sxDlg"), key = () => document.body.dispatchEvent(new KeyboardEvent("keydown", {key: "k", ctrlKey: true, bubbles: true, cancelable: true})), wait = () => new Promise(r => setTimeout(r, 150)), out = [];
      key(); await wait(); out.push(d.open); d.close(); key(); out.push(d.open); await wait(); out.push(d.open); key(); out.push(d.open); await wait(); return out; });
    ok(JSON.stringify(again) === "[true,true,true,false]", "Search reopens the moment it closed, stays open, and the next Ctrl+K closes it: " + JSON.stringify(again));

    // What's on Your Exam?: since the exam before it, a note among 13 files, and topics keep their numbers
    const scope = async x => { await page.evaluate(x => SBTEACH.scopeSheet(x, null), x); await page.waitForTimeout(400); const r = await page.evaluate(() => ({lead: document.querySelector(".tb-sc-lead").textContent, on: [...document.querySelectorAll("#dlg [data-sc]")].map(i => i.dataset.sc + (i.checked ? "+" : ""))})); return r; };
    const shut = async () => { await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); await page.waitForTimeout(300); };
    let r = await scope("b2"); ok(/since Midterm 1/.test(r.lead) && r.on.includes("deck:d1"), "an exam marked done more than two weeks ago is still the one before: " + r.lead);
    ok(r.on.includes("note:n1"), "with 13 files in the course, the note is still offered: " + r.on.join(" "));
    await page.evaluate(() => { document.querySelector(".tb-sc-guide").open = true; }); await page.fill("#tbGuide", "The 1920s\n1848 Revolutions\n3D geometry\n5 stages of grief\n2nd Law of Thermodynamics\n1. Osmosis\n2) Diffusion\n- 4 chambers of the heart"); await page.waitForTimeout(500);
    const tp = await page.evaluate(() => [...document.querySelectorAll("[data-st]")].map(i => i.dataset.st)); ok(JSON.stringify(tp) === JSON.stringify(["The 1920s", "1848 Revolutions", "3D geometry", "5 stages of grief", "2nd Law of Thermodynamics", "Osmosis", "Diffusion", "4 chambers of the heart"]), "topics keep their numbers, a list's own numbers go: " + JSON.stringify(tp)); await shut();
    r = await scope("s2"); ok(!/Weekly Quiz/.test(r.lead) && r.on.includes("deck:d2+"), "a weekly quiz isn't the exam before the midterm: " + r.lead); await shut();
    r = await scope("h2"); ok(/since Midterm 1/.test(r.lead) && !r.on.includes("deck:d3+"), "\"Not cumulative\" is taken at its word: " + r.lead); await shut();

    // a rubric check answers for the paper it was run on
    let go; const hold = new Promise(x => { go = x; });
    await page.route(/generativelanguage\.googleapis\.com/, async route => { await hold; route.fulfill({status: 200, contentType: "application/json", body: JSON.stringify({candidates: [{content: {parts: [{text: JSON.stringify({summary: "ABOUT HEAT", criteria: [{n: 1, criterion: "Clear thesis for heat", status: "Strong", suggestion: "x"}, {n: 2, criterion: "Uses good sources for heat", status: "Weak", suggestion: "y"}]})}]}, finishReason: "STOP"}]})}); });
    const ws = async (id, to) => { await page.evaluate(([id, to]) => { const b = document.createElement("button"); b.dataset.act = "ws-open"; b.dataset.id = id; b.dataset.wsTo = to; document.body.appendChild(b); b.click(); b.remove(); }, [id, to]); };
    for (const [id, x] of [["t2", "trade"], ["t9", "heat"]]) { await ws(id, "doc"); await page.waitForSelector("[data-ws-draft]"); await page.fill("[data-ws-draft]", PAPER(x)); await page.click("[data-ws-check]"); await page.waitForTimeout(700); if (id === "t2") { await page.keyboard.press("Escape"); await page.waitForTimeout(400); } }
    await page.click('#dlg[open] [data-ws-tab="rubric"]'); await page.waitForFunction(() => { const e = document.querySelector("[data-rb-rub]"); return e && e.value.includes("heat"); }); await page.click("[data-rb-go]"); await page.waitForTimeout(600);
    ok(await page.evaluate(() => SBRUBRIC.state().busy), "the check is running");
    await page.keyboard.press("Escape"); await page.waitForTimeout(400); await ws("t2", "rubric"); await page.waitForTimeout(700);
    ok(await page.evaluate(() => { const g = document.querySelector("[data-rb-go]"); return !!g && !g.disabled && SBRUBRIC.state().tid === "t2"; }), "another paper opened meanwhile can be checked itself");
    go(); await page.waitForTimeout(1500); await page.click('#dlg[open] [data-ws-tab="doc"]'); await page.waitForTimeout(300); await page.click('#dlg[open] [data-ws-tab="rubric"]'); await page.waitForTimeout(400);
    ok(!/HEAT|for heat/.test(await page.evaluate(() => document.querySelector("#dlg[open] .rbx-in").innerText)), "and doesn't get the first paper's result");
    const runs = await page.evaluate(() => { const s = __sbSync.state.tasks, h = SBRUBRIC.RBC.hash; return [(s.t9.rubricRuns || []).length, (s.t2.rubricRuns || []).length, s.t9.rubricRuns && s.t9.rubricRuns[0].h === h(SBWRITE.draftOf("t9").trim())]; });
    ok(JSON.stringify(runs) === "[1,0,true]", "the result is kept with the paper it checked, and matches its text: " + JSON.stringify(runs)); await shut();

    // an outline with no sources yet can be exported, and a character Word doesn't allow in a file is left out
    await page.evaluate(() => { const t = __sbSync.state.tasks.t1; __sbMath.applyChanges([{kind: "task", id: "t1", after: Object.assign(JSON.parse(JSON.stringify(t)), {ws: {src: [], q: [], out: [{id: "o1", t: "Introduction", n: "Line one\u000Bline two"}]}})}], null); });
    await ws("t1", "outline"); await page.waitForSelector("[data-ws-export]"); await page.click("[data-ws-export]"); await page.waitForSelector(".ws-xp [data-ws-x=docx]", {timeout: 5000});
    const [ox] = await Promise.all([page.waitForEvent("download", {timeout: 15000}), page.click(".ws-xp [data-ws-x=docx]")]), od = fs.readFileSync(await ox.path()).toString("latin1"), xml = od.slice(od.indexOf("<w:document"), od.indexOf("</w:document>"));
    ok(/Introduction/.test(xml) && /Line one line two/.test(xml) && !/[\u0000-\u0008\u000B\u000C]/.test(xml), "an outline alone exports to Word, with nothing in it Word can't open"); await shut();

    // formatting that goes around a formula, and marks that aren't formatting
    const M = await page.evaluate(() => { const h = s => { const d = document.createElement("div"), f = __sbMath.richFrag(s); d.appendChild(f || document.createTextNode(s)); d.querySelectorAll(".mth").forEach(e => { e.outerHTML = "[" + e.dataset.tex + "]"; }); return d.innerHTML; }; return [h("**Area: $\\pi r^2$**"), h("$x$**bold**"), h("a $x$ b"), __sbMath.mathPlain("if a == b then **x**"), __sbMath.mathPlain("**Area: $x^2$** and *y*"), __sbMath.mathSpeech("**$x^2$** `c`")]; });
    ok(JSON.stringify(M) === JSON.stringify(["<strong>Area: [\\pi r^2]</strong>", "[x]<strong>bold</strong>", "a [x] b", "if a == b then x", "Area: x² and y", "x squared c"]), "bold around a formula, and == left alone: " + JSON.stringify(M));
    // "the 31st" in a month without one
    const R31 = await page.evaluate(() => [["what is due on the 31st", "2026-11-05"], ["what is due on the 30th", "2026-11-05"], ["what is due on the 3rd", "2026-11-05"], ["what is due on the 30th", "2027-02-10"], ["the 45th president", "2026-11-05"]].map(([q, d]) => (SBTRUTH.range(q, d) || {}).from || "")); ok(JSON.stringify(R31) === JSON.stringify(["2026-12-31", "2026-11-30", "2026-12-03", "2027-03-30", ""]), "the 31st is the next month that has one: " + JSON.stringify(R31));

    // what's just been typed in a note goes in its Word file
    await page.click('nav.tabs button[data-tab="notes"]'); await page.click('.note[data-note="n1"]'); await page.click("#noteText"); await page.keyboard.press("Control+End"); await page.keyboard.type("\nTyped a moment ago");
    await page.click(".note-moredd summary"); await page.click('[data-act="note-export"][data-id="n1"]'); await page.waitForTimeout(300);
    const [dl] = await Promise.all([page.waitForEvent("download", {timeout: 10000}), page.click('[data-nx="word"]')]);
    ok(fs.readFileSync(await dl.path()).toString("latin1").includes("Typed a moment ago"), "an export from an open note has what was just typed");
    await page.close();

    // the scrapbook page a new student gets
    for (const [at, name] of [["2026-05-05", "Spring 2026"], ["2026-06-10", "Summer 2026"], ["2026-08-20", "Fall 2026"], ["2026-10-06", "Fall 2026"]]) {
      page = await open(at + "T12:00:00-04:00", {v: 2, updated: 1, courses: DATA.courses, tasks: [T("t1", "Fall essay", "2026-10-28", "b", {start: "", created: Date.parse(at + "T11:00:00-04:00")})], notes: [], decks: [], files: [], events: [], settings: {}});
      await page.clock.runFor(9000); const got = await page.evaluate(() => { const s = window.__sbScrap && __sbScrap.state(); return s && s.cur.n; }); ok(got === name, `starting on ${at}: ${got}`); await page.close();
    }
    assert(!errs.length, errs.join("\n")); console.log(n + " checks passed");
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
