// Work that used to be lost while writing and studying: text typed in a note when a photo or task is undone, words spoken into Teach It
// Back, a source being filled in when the style is changed, a concept map changed (or another one opened) while the AI is still answering,
// and the scrapbook's progress when Start a New Term is undone
const path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const file = path.resolve(__dirname, "..", "index.html");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const maps = [{id: "mA", name: "Cells", auto: false, created: 1, at: 1, add: [{id: "a1", label: "Nucleus"}, {id: "a2", label: "Ribosome"}], links: [{a: "root", b: "idea:a1", label: "has"}, {a: "root", b: "idea:a2", label: "makes", col: "#E03131", w: 3}]}];
const mapsB = [{id: "mB", name: "Revolutions", auto: false, created: 1, at: 1, add: [{id: "b1", label: "Bastille"}, {id: "b2", label: "Debt"}], links: [{a: "root", b: "idea:b1", label: "x"}]}];
const T = (id, title, due, courseId, x) => Object.assign({id, title, courseId, type: "Assignment", start: "2026-10-01", due, time: "", priority: "med", status: "todo", notes: "", hours: 2, checklist: [], pct: 0, dependsOn: [], history: [], created: 1, order: 0}, x || {});
const DATA = {v: 2, updated: 1, files: [], events: [],
  courses: [{id: "c1", name: "Biology 101", code: "BIO101", color: "#4F8A5B", maps}, {id: "c2", name: "History 100", code: "HIS100", color: "#8A4F5B", maps: mapsB}],
  tasks: [T("t1", "History Essay", "2026-10-20", "c2"), T("x1", "Midterm 1", "2026-10-14", "c1", {type: "Exam", prep: {createdAt: 1, topics: [{id: "tp1", name: "Mitosis", conf: "ok", links: [{k: "deck", id: "d1", title: "Mitosis"}]}]}})],
  notes: [{id: "n1", text: "Old line", x: 40, y: 40, z: 1, color: "yellow", rot: 0, created: 1}],
  decks: [{id: "d1", name: "Mitosis", courseId: "c1", created: Date.parse("2026-09-20"), cards: [["What happens in prophase?", "Chromosomes condense"], ["What happens in anaphase?", "Chromatids separate"], ["What happens in telophase?", "Nuclei form"]].map(([front, back], i) => ({id: "k" + i, front, back, q: front, a: back, box: 1, due: "2026-10-10", seen: 1, right: 1, wrong: 0, last: "2026-10-04"}))}],
  settings: {capacity: 15, dailyHours: 4, scrap: {v: 1, cur: {id: "pg", n: "Fall 2026", s: "2026-09-01", g: {"term-start": 29000000}, p: {}, d: [], pp: "cream"}, past: [], db: {d1: 7}, hi: {rv: 300}, f: {rs: 29700000}, toast: true}}};
(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    const errs = [], open = async ai => {
    const page = await browser.newPage({viewport: {width: 1280, height: 900}, timezoneId: "America/New_York"}); page.on("pageerror", e => errs.push(e.message));
    await page.route(/^https?:/, r => r.abort());
    await page.clock.install({time: new Date("2026-10-06T15:00:00-04:00")});
    await page.addInitScript(([d, ai]) => { window.__SB_TEST = window.__SB_ADULT = window.__SB_OWN_KEYS = window.__SB_DEVICE_AI_TEST = true;
      // an AI that answers when it's told to, and speech to text that hears what it's given
      window.__ans = "{}"; window.__calls = 0; window.__recs = [];
      if (ai) window.LanguageModel = {availability: async () => "available", create: async () => ({contextWindow: 6000, contextUsage: 100, destroy(){}, clone: async function(){ return this; }, async prompt(){ window.__calls++; await new Promise(r => { window.__go = r; }); return window.__ans; }})};
      window.SpeechRecognition = window.webkitSpeechRecognition = class { constructor(){ window.__recs.push(this); } start(){} stop(){ setTimeout(() => this.onend && this.onend(), 10); } };
      localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:tour", "done");
      if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(d)); }, [DATA, ai]);
    await page.goto("file://" + file); await page.waitForFunction(() => window.__sbSync && window.SBCMAP && window.SBWRITE, null, {timeout: 40000});
    await page.evaluate(() => { if (window.SBPRO) SBPRO.locked = () => false; }); await page.clock.resume(); await page.waitForTimeout(3000);
    return page; };
    let page = await open(false);
    const act = (a, id, d) => page.evaluate(([a, id, d]) => { const b = document.createElement("button"); b.dataset.act = a; b.dataset.id = id; Object.assign(b.dataset, d || {}); document.body.appendChild(b); b.click(); b.remove(); }, [a, id, d]);
    const S = f => page.evaluate(`(${f})(__sbSync.state)`), close = async () => { await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); }); await page.waitForTimeout(300); };
    const answer = async () => { await page.waitForFunction(() => window.__calls > 0 && window.__go, null, {timeout: 10000}); return page.evaluate(() => { window.__calls = 0; const g = window.__go; window.__go = null; g(); }); };

    // Undo on "Note attached to…" takes back the task, not the typing
    await page.click('nav.tabs button[data-tab="notes"]'); await page.click('.note[data-note="n1"]'); await page.click("#noteText"); await page.keyboard.press("Control+End"); await page.keyboard.type("\nParagraphs typed since");
    await page.selectOption(".note-task", "t1"); await page.waitForTimeout(300);
    ok(await S(s => s.notes.n1.taskId) === "t1", "the note is attached");
    await page.click("#toastUndo"); await page.waitForTimeout(300);
    ok(!(await S(s => s.notes.n1.taskId)) && /Paragraphs typed since/.test(await S(s => s.notes.n1.text)), "Undo detaches it and keeps what was typed: " + JSON.stringify(await S(s => s.notes.n1.text)));
    await page.keyboard.press("Escape");

    // Teach It Back: spoken words show in the box, and stay after Stop
    await page.evaluate(() => { localStorage.setItem("studyboard:tbScope", JSON.stringify({d: "2026-10-06", ids: ["x1"]})); SBTEACH.open("x1", "tp1"); });
    await page.waitForSelector(".tb-a, #tbText", {timeout: 20000}); const box = (await page.locator(".tb-a").count()) ? "#tbA0" : "#tbText";
    await page.fill(box, "Typed first."); await page.click('[data-tb="mic"]'); await page.waitForTimeout(200);
    await page.evaluate(() => window.__recs[0].onresult({resultIndex: 0, results: [Object.assign([{transcript: "the chromosomes condense"}], {isFinal: true})]}));
    ok(await page.inputValue(box) === "Typed first. the chromosomes condense", "spoken words go in the box: " + JSON.stringify(await page.inputValue(box)));
    await page.click('[data-tb="mic"]'); await page.waitForTimeout(300);
    ok(await page.inputValue(box) === "Typed first. the chromosomes condense", "and are still there after Stop");
    await close();

    // Writing Studio: picking another style keeps the source, and the quote, being filled in
    await page.evaluate(() => SBWRITE.open("t1", "sources")); await page.locator("[data-ws-manual]").first().click();
    await page.fill('[data-wf="author"]', "Smith, Jordan A."); await page.fill('[data-wf="title"]', "Urban parks and heat"); await page.fill('[data-wf="y"]', "20");
    await page.selectOption("[data-ws-style]", "modern-language-association"); await page.waitForTimeout(400);
    const F = k => page.inputValue(`[data-wf="${k}"]`);
    ok(await F("title") === "Urban parks and heat" && await F("author") === "Smith, Jordan A." && await F("y") === "20", "a source being added keeps its boxes when the style changes");
    await page.fill('[data-wf="title"]', ""); await page.selectOption('[data-wf="type"]', "book"); await page.waitForTimeout(300);
    ok(await F("title") === "" && await F("author") === "Smith, Jordan A." && await F("type") === "book", "and when its type changes, a box that was cleared stays clear");
    await page.fill('[data-wf="title"]', "Urban parks"); await page.fill('[data-wf="y"]', "2020"); await page.click("[data-ws-esave]"); await page.waitForTimeout(300);
    ok(await S(s => s.tasks.t1.ws.src.map(x => x.title + x.type).join()) === "Urban parksbook", "it saves as typed");
    await page.locator("[data-ws-manual]").first().click(); ok(await F("title") === "", "the next one starts empty");
    await page.click("[data-ws-cancel]"); await page.click('[data-ws-tab="quotes"]'); await page.click("[data-ws-qnew]"); await page.fill("[data-wq-t]", "A long quote typed by hand"); await page.fill("[data-wq-p]", "12");
    await page.selectOption("[data-ws-style]", "apa"); await page.waitForTimeout(300);
    ok(await page.inputValue("[data-wq-t]") === "A long quote typed by hand" && await page.inputValue("[data-wq-p]") === "12", "a quote being added too");
    await close();

    // Undoing Start a New Term puts the scrapbook's counts back with its page
    const sc = () => page.evaluate(() => { const s = __sbScrap.state(); return JSON.stringify([s.cur.n, s.db, s.hi, s.f, s.past.length]); }), was = await sc();
    await act("new-term", ""); await page.waitForSelector("dialog[open] [name=term]"); await page.click("dialog[open] [data-submit]"); await page.waitForTimeout(400);
    ok(await sc() !== was, "a new term starts a new page"); await page.click("#toastUndo"); await page.waitForTimeout(500);
    ok(await sc() === was, "Undo brings back the page and its counts: " + await sc());
    await page.close(); page = await open(true);

    // "Add more to that map" in the chat: the map as it is when the answer comes
    const N = c => page.evaluate(c => __sbSync.state.courses[c].maps.map(m => m.add.map(i => i.label).join()).join(), c);
    await page.evaluate(() => { window.__ans = JSON.stringify({center: "Cells", concepts: [{name: "Golgi"}], links: [{from: "Cells", to: "Golgi", label: "has"}, {from: "Cells", to: "Ribosome", label: ""}]}); window.__p = SBCMAP.expandFrom("c1", "mA", "add more").then(() => "ok", e => e.message); });
    await page.waitForFunction(() => window.__calls > 0, null, {timeout: 10000});
    await page.evaluate(() => { const c = __sbSync.state.courses.c1, a = JSON.parse(JSON.stringify(c)); a.maps[0].add.push({id: "mine", label: "My own idea"}); __sbSync.applyChanges([{kind: "course", id: "c1", after: a}], "x"); });
    await answer(); ok(await page.evaluate(() => window.__p) === "ok" && await N("c1") === "Nucleus,Ribosome,My own idea,Golgi", "an idea added while the AI worked stays: " + await N("c1"));
    const rib = await page.evaluate(() => __sbSync.state.courses.c1.maps[0].links.filter(l => l.b === "idea:a2"));
    ok(rib.length === 1 && rib[0].label === "makes" && rib[0].w === 3 && rib[0].col === "#E03131", "and a line that was already there keeps its words, colour and thickness");

    // Describe More on one map, then another map opened: the ideas don't land there
    const cm = a => page.evaluate(a => { const b = document.createElement("button"); b.dataset.cm = a; SBCMAP.state().el.appendChild(b); b.click(); b.remove(); }, a);
    await page.evaluate(() => { window.__calls = 0; window.__go = null; }); await act("cm-open", "c1", {kind: "course", map: "mA"}); await page.waitForSelector('.cm-node[data-n="root"]'); await page.waitForTimeout(900); await cm("desc");
    await page.evaluate(() => { window.__ans = JSON.stringify({center: "Cells", concepts: [{name: "Mitochondria"}], links: [{from: "Cells", to: "Mitochondria"}]}); });
    await page.fill("#cmDescIn", "The mitochondria makes energy for the cell. It uses sugar that came from food and it was once its own organism."); await page.click(".cm-descf [type=submit]");
    await page.waitForFunction(() => window.__calls > 0, null, {timeout: 10000}); await close(); await act("cm-open", "c2", {kind: "course", map: "mB"}); await page.waitForTimeout(500);
    await answer(); await page.waitForTimeout(700);
    ok(await N("c2") === "Bastille,Debt", "ideas described for one map aren't added to the one opened since: " + await N("c2"));
    await close();

    // A new map cancelled while it's being drawn isn't made, and the form opened since stays
    await page.evaluate(() => { window.__calls = 0; window.__go = null; }); await act("cm-new", "", {course: "c1"}); await page.waitForSelector("#cmName"); await page.check('[name="cmStart"][value="describe"]');
    await page.fill("#cmDesc", "The mitochondria makes energy for the cell. It uses sugar that came from food and it was once its own organism."); await page.click("#dlg[open] [data-submit]");
    await page.waitForFunction(() => window.__calls > 0, null, {timeout: 10000}); await page.click('#dlg[open] .sheet-foot [data-act="close"]'); await page.locator("#askDlg button", {hasText: "Discard"}).click(); await page.waitForTimeout(400);
    await act("new-task", ""); await page.waitForSelector("#dlg[open] input[type=text]"); await page.waitForTimeout(500); await page.locator("#dlg[open] input[type=text]").first().fill("Half typed"); await answer(); await page.waitForTimeout(700);
    const left = await page.evaluate(() => [((document.querySelector("#dlg[open] input[type=text]") || {}).value), __sbSync.state.courses.c1.maps.map(m => m.name).join()]);
    ok(left[0] === "Half typed" && left[1] === "Cells", "a cancelled map isn't made, and the task being typed stays open: " + left.join(" | "));
    await close();
    ok(!errs.length, "no page errors: " + errs.join(" | "));
  } finally { await browser.close(); }
  console.log(`writing-lost-work.e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
