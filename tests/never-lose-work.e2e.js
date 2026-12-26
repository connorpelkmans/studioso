// node tests/never-lose-work.e2e.js   (ONLY=quiz,merge runs just those)
// Ways a student's work used to go missing without a word: each one is played out here, and the work has to still be there
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, ".."), ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".woff2": "font/woff2"};
let fail = null;   // a path the server refuses
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (p === fail || !f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"});
  if (/^\/bundle\/[^/]+\.js$/.test(p)) { res.end(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;")); return; }   // (Writing Studio is Pro)
  fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const DAY = 864e5, iso = d => new Date(Date.now() + d * DAY).toISOString(), day = d => iso(d).slice(0, 10);
const C = (id, name, code, x) => Object.assign({id, created: 1, name, code, color: "#3b82f6", links: [], meetings: []}, x || {});
const T = (id, title, cid, x) => Object.assign({id, created: 1, title, courseId: cid, type: "Assignment", due: day(6), time: "", status: "todo", order: 1, checklist: [], history: []}, x || {});
const quiz = (id, name) => ({id, name, due: iso(5), start: iso(4), end: null, done: false});
const bsC = (ou, code, name, quizzes, x) => Object.assign({ou, code, name, folders: [], grades: [], news: [], discussions: [], staff: [], events: [], quizzes: quizzes || [], marks: []}, x || {});
const read = list => ({ok: true, origin: "https://learn.example.edu", me: {name: "Ana"}, all: [], errors: [], items: [], completions: [], courses: list});
const bs = (map, x) => ({brightspace: Object.assign({host: "learn.example.edu", mode: "api", name: "Ana", map, courses: {}}, x || {})});

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://127.0.0.1:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const open = async (seed, o = {}) => {
    const ctx = await browser.newContext({viewport: {width: 1200, height: 900}, serviceWorkers: "block", acceptDownloads: true});
    await ctx.routeWebSocket(/supabase\.co/, ws => ws.close());
    await ctx.route(u => !/127\.0\.0\.1/.test(u.host) && !/^(blob|data):/.test(u.href), r => r.abort());
    await ctx.addInitScript(s => { window.__SB_TEST = true; try { if (!localStorage.getItem("seeded")) { localStorage.setItem("seeded", "1"); localStorage.setItem("coursework:v2", JSON.stringify(s)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1");
      localStorage.setItem("studioso:tour", "done"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:sb", JSON.stringify("local")); } } catch (e) {} }, Object.assign({v: 2, updated: 1, courses: [], tasks: [], files: [], notes: [], decks: [], events: [], settings: {capacity: 15}}, seed));
    const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message));
    await page.goto(base); if (!o.raw) await ready(page); return page;
  };
  const ready = async page => { await page.waitForFunction(() => window.SBLMS && SBLMS.brightspace && window.__sbSync && __sbSync.state, null, {timeout: 40000}); await page.waitForTimeout(3000); };
  const again = async page => { await page.reload(); await ready(page); };
  const act = (page, a, ds = {}) => page.evaluate(([a, ds]) => { const b = document.createElement("button"); b.dataset.act = a; Object.assign(b.dataset, ds); b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); }, [a, ds]);
  const state = (page, k) => page.evaluate(k => JSON.parse(JSON.stringify(Object.values(__sbSync.state[k]))), k);
  const toast = page => page.evaluate(() => __sbSync.toastText());
  const sync = (page, h) => page.evaluate(h => { const L = SBLMS.brightspace, d = L.fromApi(h), p = L.plan(d); L.applyPlan(d, p, "grab", true); const x = document.querySelector("#dlg"); if (x && x.open) x.close(); }, h).then(() => page.waitForTimeout(400));
  const run = async (name, fn) => { if (ONLY && !ONLY.includes(name)) return; await fn(); };
  try {
    await run("voice", async () => {
      const page = await open({courses: [C("c1", "Biology", "BIO 101")]});
      const r = await page.evaluate(async () => { const rows = [{id: "a1", ref: "a1", text: "Read chapter 4 for bio", due: "2027-01-15", source: "siri"}, {id: "a2", ref: "a2", text: "Call my advisor", due: "", source: "siri"}, {id: "a3", ref: "a3", text: "读第四章", due: "", source: "siri"}];
        for (let i = 0; i < 30; i++) rows.push({id: "b" + i, ref: "b" + i, text: "Practice set number " + (i + 1), due: "", source: "siri"});
        return SBCAPTURE.ingest(rows, {source: "siri"}); });
      await page.waitForTimeout(500);
      const ts = (await state(page, "tasks")).map(t => t.title);
      ok(ts.some(t => /chapter 4/i.test(t)) && ts.some(t => /advisor/i.test(t)) && ts.includes("读第四章"), "spoken tasks become tasks, with or without a date, in any language: " + ts.slice(0, 3).join(" | "));
      ok(ts.length === 33 && r.stored.length === 33 && r.tasks.length === 33, `all 33 waiting tasks are added, and only those are reported as received (${ts.length} tasks, ${r.stored.length} received)`);
      const twice = await page.evaluate(() => SBCAPTURE.ingest([{id: "a1", ref: "a1", text: "Read chapter 4 for bio", due: "2027-01-15"}], {source: "siri"}));
      ok(twice.stored.includes("a1") && (await state(page, "tasks")).length === 33, "one pulled a second time isn't added twice");
      await page.context().close();
    });

    await run("retake", async () => {
      let page = await open({courses: [C("bsc_old", "Chemistry", "CHEM 101", {archived: "Fall 2026", bs: {ou: "10", home: 1}}), C("win", "Chemistry", "CHEM 101", {created: 5})],
        tasks: [T("o1", "Fall Midterm", "bsc_old", {status: "done", mark: {got: 40, outOf: 100}, archivedTerm: "Fall 2026"})], settings: bs({10: "bsc_old"})});
      ok((await state(page, "courses")).length === 2 && (await state(page, "tasks"))[0].courseId === "bsc_old", "last term's archived course isn't folded into the one being taken again, and its marks stay out of it");
      await page.context().close();
      page = await open({courses: [C("bsc_old", "Chemistry", "CHEM 101", {dropped: day(-60), bs: {ou: "10", home: 1}})], settings: bs({10: "bsc_old"})});
      await sync(page, read([bsC("900", "CHEM101", "CHEM-101 Winter - Chemistry", [quiz("1", "Winter Quiz")])]));
      const cs = await state(page, "courses"), q = (await state(page, "tasks")).find(t => t.title === "Winter Quiz"), c = q && cs.find(x => x.id === q.courseId);
      ok(cs.length === 2 && c && !c.dropped && !c.archived, "a dropped course taken again syncs into a course of its own, in sight");
      await page.context().close();
      page = await open({courses: [C("fall", "Chemistry", "CHEM 101", {archived: "Fall 2026"})], settings: bs({})});
      await sync(page, read([bsC("900", "CHEM101", "CHEM-101 - Chemistry", [quiz("1", "Winter Quiz")])])); await page.waitForTimeout(3200);
      ok(/archived/.test(await toast(page)), "new work that goes to an archived course says so: " + await toast(page));
      await page.evaluate(() => [...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Restore Course" && b.offsetParent).click()); await page.waitForTimeout(400);
      ok(!(await state(page, "courses"))[0].archived, "and Restore Course brings it back");
      await page.context().close();
      // two current copies are still folded together, folders and maps included; Undo keeps them apart for good
      page = await open({courses: [C("mine", "Physics", "PHYS 101", {folders: [{id: "f1", name: "Mine"}]}), C("bsc_dup", "Physics", "PHYS 101", {created: 5, bs: {ou: "10", home: 1}, folders: [{id: "f2", name: "Theirs"}], maps: [{id: "m2", name: "Their Map", add: [], links: []}]})], settings: bs({10: "bsc_dup"})});
      let all = await state(page, "courses");
      ok(all.length === 1 && all[0].folders.length === 2 && all[0].maps.length === 1, "a duplicate made by a sync is folded in with its folders and concept maps");
      await page.evaluate(() => { const b = document.querySelector("#toastUndo") || [...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Undo" && b.offsetParent); b.click(); }); await page.waitForTimeout(1500);
      await again(page); all = await state(page, "courses");
      ok(all.length === 2, "undone, they stay apart the next time the app opens");
      await page.context().close();
    });

    await run("merge", async () => {
      const page = await open({courses: [C("c1", "Chemistry", "CHEM 101")], tasks: [
        T("copy", "Lab Report 1 Due", "c1", {checklist: [{id: "k1", text: "my step", done: true}], hours: 4, notes: "my own words", mark: {got: 9, outOf: 10}, focusMin: 50, docs: [{url: "https://docs.google.com/document/d/abc123abc123abc123/edit", title: "My draft"}],
          due: day(5), bs: {key: "900|labreport1due", ou: "900", last: {title: "Lab Report 1 Due", courseId: "c1", due: day(5), notes: ""}, seen: {feed: 1}, ss: "todo"}}),
        T("kid", "Outline", "c1", {breakdownOf: "copy", step: "1"})],
        notes: [{id: "n1", text: "note for lab", taskId: "copy", courseId: "c1"}], files: [{id: "f1", name: "draft", kind: "link", url: "https://x.y", courseId: "c1", taskIds: ["copy"]}], settings: bs({900: "c1"}, {merges: {}})});
      const r = await page.evaluate(() => { const st = __sbSync.state, keep = {id: "keep", title: "Lab Report 1", courseId: "c1", checklist: [{id: "z", text: "theirs", done: false}], docs: [], focusMin: 5, dependsOn: []};
        return {keep: SBLMS_CARRY(keep, st.tasks.copy), ch: SBLMS_REPOINT("copy", "keep").map(c => [c.kind, c.id, c.after.taskId || c.after.breakdownOf || c.after.taskIds])}; });
      ok(r.keep.checklist.length === 2 && r.keep.hours === 4 && r.keep.mark.got === 9 && r.keep.docs.length === 1 && r.keep.focusMin === 55, "merging two copies of a task keeps your steps, hours, mark, docs and study time: " + JSON.stringify(r.keep));
      ok(JSON.stringify(r.ch.sort()) === JSON.stringify([["file", "f1", ["keep"]], ["note", "n1", "keep"], ["task", "kid", "keep"]]), "and its note, file and steps follow it: " + JSON.stringify(r.ch));
      await page.context().close();
    });

    await run("limits", async () => {
      const add = [], links = []; for (let i = 0; i < 80; i++) { add.push({id: "i" + i, label: "Idea " + i}); links.push({a: "root", b: "idea:i" + i, label: ""}); }
      const items = []; for (let i = 0; i < 300; i++) items.push({id: "w" + i, k: "t", x: (i % 20) * 60, y: Math.floor(i / 20) * 60, s: "t" + i, c: "ink", f: 20, at: i + 1});
      const page = await open({courses: [C("c1", "Chem", "CHEM 1", {maps: [{id: "m1", name: "Big Map", auto: false, created: 1, at: 1, add, links, pos: {}, hide: [], cut: [], names: {}, styles: {}}]})], notes: [{id: "b1", text: "Board", x: 0, y: 0, z: 1, wb: {v: 1, tpl: "blank"}, wbItems: items}]});
      await page.evaluate(() => SBCMAP.open("course", "c1", "m1")); await page.waitForTimeout(800);
      await page.evaluate(() => { const b = document.createElement("button"); b.dataset.cm = "idea"; document.querySelector("#dlg .cm-tools, #dlg .cm-panel").appendChild(b); b.click(); }); await page.waitForTimeout(400);
      await page.keyboard.type("Idea eighty-one"); await page.keyboard.press("Enter"); await page.waitForTimeout(700);
      const m = (await state(page, "courses"))[0].maps[0];
      ok(m.add.length === 81 && m.add[0].label === "Idea 0", "the 81st idea on a concept map doesn't push out the first");
      await page.evaluate(() => { const d = document.querySelector("#dlg"); if (d.open) d.close(); SBWB.open("b1"); }); await page.waitForTimeout(1000);
      await page.evaluate(() => SBWB.set("i", "new1", {id: "new1", k: "t", x: 900, y: 800, s: "ONE MORE", c: "ink", f: 30, at: Date.now()})); await page.waitForTimeout(500);
      ok(/full/.test(await toast(page)), "a full whiteboard says so instead of letting go of what's added: " + await toast(page));
      await page.context().close();
    });

    await run("typing", async () => {
      const page = await open({courses: [C("c1", "Chem", "CHEM 1")], decks: [{id: "d1", name: "Deck", courseId: "c1", cards: [{id: "k1", front: "f", back: "b"}]}], tasks: [T("t1", "Research paper: heat", "c1", {ws: {style: "apa", src: [], q: [], out: [{id: "o1", t: "Introduction", n: ""}]}})]});
      for (const [name, a, ds, sel] of [["a new course", "new-course", {}, 'textarea[name="notes"]'], ["pasted cards", "fc-bulk", {id: "d1"}, "#bkText"]]) {
        await act(page, a, ds); await page.waitForSelector("#dlg[open] " + sel, {state: "attached"});
        await page.evaluate(s => { let p = document.querySelector("#dlg[open] " + s); while (p) { if (p.tagName === "DETAILS") p.open = true; p = p.parentElement; } }, sel);
        await page.locator("#dlg[open] " + sel).fill("Twenty minutes of typed work - that must not vanish"); await page.keyboard.press("Escape"); await page.waitForTimeout(400);
        const v = await page.evaluate(s => { const e = document.querySelector("#dlg[open] " + s); return e && e.value; }, sel);
        ok(v && /Twenty minutes/.test(v) && await page.locator("#askDlg[open]").count() === 1, `Escape asks before throwing away ${name}`);
        await page.locator("#askDlg button", {hasText: "Discard"}).click(); await page.waitForTimeout(300);
        ok(!(await page.evaluate(() => document.querySelector("#dlg").open)), "and Discard closes it");
      }
      await page.evaluate(() => SBWRITE.open("t1")); await page.waitForSelector("#dlg[open] .ws-tabs"); await page.click('[data-ws-tab="outline"]'); await page.click("[data-ws-secn]");
      await page.keyboard.type("My thesis paragraph"); await page.waitForTimeout(1200); await again(page);
      ok((await state(page, "tasks"))[0].ws.out[0].n === "My thesis paragraph", "outline notes typed and never left are there after a reload");
      await page.context().close();
    });

    await run("quiz", async () => {
      const questions = ["one", "two", "three"].map((x, i) => ({id: "q" + i, type: "short", stem: "Say " + x, answer: x, options: [], correct: [], notes: []}));
      const page = await open({courses: [C("c1", "Chem", "CHEM 1")], decks: [{id: "d1", name: "Deck", courseId: "c1", cards: [], aiQuizzes: [{id: "z", title: "Practice", kind: "quiz", questions}]}]});
      await act(page, "ai-quiz-start", {deck: "d1", id: "z"}); await page.waitForSelector("#aiWritten");
      await page.fill("#aiWritten", "half an answer"); await page.evaluate(() => { const S = __sbSync; S.applyChanges([{kind: "task", id: "tx", after: {id: "tx", title: "From another device", created: 1}}], null); S.render(); }); await page.waitForTimeout(500);
      ok(await page.inputValue("#aiWritten") === "half an answer", "an answer being typed stays when a change syncs in");
      const word = async () => (await page.locator(".ai-q").innerText()).match(/Say (\w+)/)[1];
      await page.fill("#aiWritten", await word()); await page.keyboard.press("Enter"); await page.waitForSelector("#aiNext"); await again(page);
      await act(page, "ai-quiz-start", {deck: "d1", id: "z"}); await page.waitForSelector("#aiWritten"); await page.waitForTimeout(500);
      ok(/Question 2 of 3/.test(await page.locator("#view").innerText()), "a quiz cut short by a reload goes on at the next question");
      await page.context().close();
    });

    await run("view", async () => {
      const page = await open({courses: [C("c1", "Chem", "CHEM 1", {meetings: [{id: "m", days: [1, 2, 3, 4, 5], start: "09:00"}, {id: "bad"}, null]})], tasks: [T("t1", "Odd one", "c1", {time: 900, checklist: [null, {id: "a", text: "real step"}]}), T("t2", "Fine", "c1")], decks: [{id: "d1", name: "Deck", courseId: "c1", cards: [{id: "k", front: "f", back: "b", due: ["x"], last: 5}]}]});
      for (const tab of ["board", "schedule", "timeline", "courses", "flashcards"]) { await page.evaluate(t => { __sbSync.ui.tab = t; __sbSync.render(); }, tab); await page.waitForTimeout(250); }
      ok(!page.errs.length && !(await page.locator(".view-failed").count()) && (await state(page, "tasks")).find(t => t.id === "t1").checklist.length === 1, "items with odd values open and draw on every page: " + page.errs.join(" | "));
      // and if a page can't be drawn all the same, only that page is affected
      await page.evaluate(() => { __sbSync.ui.tab = "notes"; Object.defineProperty(__sbSync.state.notes, "boom", {enumerable: true, configurable: true, get(){ throw new Error("test: unreadable note"); }}); __sbSync.render(); }); await page.waitForTimeout(300);
      ok(await page.locator(".view-failed").count() === 1, "a page that can't be drawn says so");
      const dl = page.waitForEvent("download"); await page.evaluate(() => { delete __sbSync.state.notes.boom; }); await page.click('[data-act="view-data"]');
      const file = JSON.parse(fs.readFileSync(await (await dl).path(), "utf8")); ok(file.app === "studyboard" && file.tasks.length === 2, "and offers the student's data as a file");
      await page.click('[data-act="view-again"]'); await page.waitForTimeout(300); ok(!(await page.locator(".view-failed").count()), "Try Again draws it once it can be");
      await page.context().close();
    });

    await run("folder", async () => {
      // the desktop app on two computers, one Studyboard folder between them (OneDrive): the other one's newer copy arrives
      const later = Date.now() + 60000, base0 = {v: 2, courses: [C("c1", "Chem", "CHEM 1")], files: [], notes: [], decks: [], events: [], settings: {capacity: 15}};
      const page = await open({courses: base0.courses, updated: Date.now(), tasks: [T("t1", "Shared essay", "c1", {notes: "from here"}), T("tB", "Lab report typed here", "c1"), T("tX", "Deleted on the other one", "c1")]}, {raw: true});
      const theirs = JSON.stringify(Object.assign({app: "studyboard", updated: later}, base0, {tasks: [T("t1", "Shared essay", "c1", {notes: "from the other computer"}), T("tA", "Added on the other one", "c1")], trash: [{id: "x", kind: "task", label: "Deleted", deletedAt: Date.now(), items: [{kind: "task", id: "tX", data: T("tX", "Deleted on the other one", "c1")}]}]}));
      await page.context().addInitScript(f => { const te = new TextEncoder(), own = {version: "1.15.10", platform: "win32", read: async r => r === "studyboard-latest.json" ? te.encode(f) : null, write: async () => true, dataDir: async () => "C:\\Studyboard", list: async () => [], mkdir: async () => true, exists: async () => false, onFlush(){}, flushed(){}, getDesktopSettings: async () => ({}), getPower: async () => ({})};
        window.studiosoDesktop = new Proxy(own, {get: (t, k) => k in t ? t[k] : k === "then" ? undefined : () => Promise.resolve(null)}); }, theirs);
      await page.reload(); await page.waitForFunction(() => window.__sbSync && Object.keys(__sbSync.state.tasks).length, null, {timeout: 40000}); await page.waitForTimeout(1500);
      const ts = await state(page, "tasks"), ids = ts.map(t => t.id).sort().join(), t1 = ts.find(t => t.id === "t1");
      ok(ids === "t1,tA,tB", "a newer copy from another computer adds to what's here, and what was deleted there stays deleted: " + ids);
      ok(/from here/.test(t1.notes) && /from the other computer/.test(t1.notes), "a task changed on both keeps both notes: " + JSON.stringify(t1.notes));
      await page.context().close();
    });

    await run("start", async () => {
      fail = "/bundle/app.js";
      const page = await open({tasks: [T("t1", "Essay", "")]}, {raw: true}); await page.waitForSelector("#bootFail", {timeout: 8000});
      const dl = page.waitForEvent("download"); await page.click('#bootFail [data-b="data"]');
      const file = JSON.parse(fs.readFileSync(await (await dl).path(), "utf8")); ok(file.app === "studyboard" && file.tasks[0].title === "Essay", "when the app's code can't load, a message says so and offers a copy of the student's data");
      fail = null; await page.click('#bootFail [data-b="again"]'); await page.waitForFunction(() => window.__sbSync && __sbSync.state.tasks.t1, null, {timeout: 40000});
      ok(true, "and Try Again opens the app with everything in it"); await page.context().close();
    });
  } finally { await browser.close(); server.close(); }
  console.log(`\nnever-lose-work.e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
