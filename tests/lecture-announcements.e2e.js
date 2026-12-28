// node tests/lecture-announcements.e2e.js
// What a lecturer announces in a recorded class shows up in Class Announcements, labelled with the lecture it came from.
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
const ms = off => new Date(day(off) + "T10:00:00").getTime();
const TR = "Today we talk about osmosis. Osmosis is water moving across a membrane toward the side with more solute. A membrane that lets water through but not solute is semipermeable. Before you go: the midterm is moved to next week, it covers chapters 4 to 6. Lab report two is due Friday. Bring a calculator to every lab.";
const NOTE = {title: "Osmosis and Membranes", summary: "How water crosses membranes toward more solute.",
  sections: [{heading: "Osmosis", points: ["Osmosis is water moving across a membrane toward more solute", "A semipermeable membrane lets water through but not solute"]}],
  terms: [{term: "Osmosis", definition: "Water moving across a membrane toward more solute"}], questions: [],
  announcements: [{what: "Midterm", kind: "exam", date: day(6), moved: true, note: "Moved to next week. Covers chapters 4 to 6."},
    {what: "Lab report 2", kind: "assignment", date: day(3), moved: false, note: "Due Friday."},
    {what: "Calculator", kind: "other", date: "", moved: false, note: "Bring a calculator to every lab."}]};
const SEED = () => ({v: 2, updated: 1, decks: [], notes: [], settings: {capacity: 15}, courses: [{id: "c1", name: "Biology", code: "BIO101", color: "#3B6FE0"}],
  tasks: [{id: "mt1", title: "Midterm", courseId: "c1", type: "Exam", due: day(4), start: day(4), status: "todo", priority: "high", created: ms(-9)}],
  files: [{id: "L1", name: "BIO101 Lecture, Osmosis", courseId: "c1", folderId: "lectures", kind: "file", taskIds: [], desc: "", url: "", revs: [], dur: 3000, created: ms(-1), updated: ms(-1), tr: {text: TR, by: "ai", at: ms(-1)}, lec: {org: ""}},
    {id: "L0", name: "BIO101 Lecture, Cells", courseId: "c1", folderId: "lectures", kind: "file", taskIds: [], desc: "", url: "", revs: [], dur: 3000, created: ms(-3), updated: ms(-3), tr: {text: "Cells.", by: "ai", at: ms(-3)}, lec: {org: ""}}]});
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const ctx = await browser.newContext({viewport: {width: 1200, height: 900}, serviceWorkers: "block"});
  await ctx.route(/generativelanguage\.googleapis\.com/, route => {
    const body = route.request().postData() || "", reply = /into a student's study notes/.test(body) ? NOTE : {};
    route.fulfill({status: 200, contentType: "application/json", body: JSON.stringify({candidates: [{content: {parts: [{text: JSON.stringify(reply)}]}, finishReason: "STOP"}]})});
  });
  await ctx.addInitScript(seed => {
    window.__SB_TEST = true; window.__SB_ADULT = true;
    try { if (!localStorage.getItem("coursework:v2")) {
      localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done");
      localStorage.setItem("studyboard:aiKeys", JSON.stringify({gemini: "AIzaTESTTESTTESTTESTTESTTEST12345"})); localStorage.setItem("studyboard:aiConsent", JSON.stringify({gemini: {v: 1, at: 1}}));
    } } catch (e) {}
  }, SEED());
  const page = await ctx.newPage(); const errs = [];
  page.on("pageerror", e => errs.push(e.message));
  const act = (a, d) => page.evaluate(([a, d]) => { const b = document.createElement("button"); b.hidden = true; b.dataset.act = a; Object.entries(d || {}).forEach(([k, v]) => { b.dataset[k] = v; }); document.body.appendChild(b); b.click(); b.remove(); }, [a, d || {}]);
  const bell = () => page.evaluate(() => { const b = document.querySelector(".ann-btn"); return {hidden: b.hidden, label: b.getAttribute("aria-label")}; });
  try {
    await page.goto(base); await page.waitForFunction(() => window.SBANN && window.SBLEC, null, {timeout: 20000});
    ok((await bell()).hidden, "no school site and nothing announced in class: no bell");
    await act("ann-open"); await page.waitForSelector(".ann-sheet");
    ok(/Anything a lecturer announces in a class you record shows up here too/.test(await page.innerText(".ann-sheet")), "the empty sheet says lecture announcements land here");
    await page.evaluate(() => document.querySelector("dialog[open]").close());

    // what 99-lecture-chain.js saves on the lecture once its study notes are written (the AI step is covered by lecture-chain tests)
    await page.evaluate(ann => { const s = JSON.parse(localStorage.getItem("coursework:v2")), F = Array.isArray(s.files) ? s.files : Object.values(s.files), f = F.find(x => x.id === "L1"); f.lec = Object.assign({}, f.lec, {ann, annAt: Date.now()}); f.updated = Date.now(); s.updated = Date.now(); localStorage.setItem("coursework:v2", JSON.stringify(s)); }, NOTE.announcements);
    await page.reload(); await page.waitForFunction(() => window.SBANN && window.SBLEC, null, {timeout: 20000});
    const items = await page.evaluate(() => SBANN.items());
    ok(items.length === 3 && items.every(x => x.lec === "L1" && x.lecName === "BIO101 Lecture, Osmosis" && x.plat === "Said in class"), "all three things announced in the lecture are announcements, each naming the lecture");
    ok(items.every(x => x.cid === "c1" && x.course === "BIO101"), "they sit under the lecture's class");
    const b1 = await bell(); ok(!b1.hidden && /3 unread/.test(b1.label), "the bell shows up with 3 unread");

    await act("ann-open"); await page.waitForSelector(".ann-sheet .ann-list li");
    const rows = await page.$$eval(".ann-sheet .ann-list li", L => L.map(li => li.innerText.replace(/\s+/g, " ")));
    ok(rows.length === 3 && rows.every(r => /Said in class · from the lecture “BIO101 Lecture, Osmosis”, /.test(r)), "every row reads: Said in class, from the lecture, its name and its date");
    ok(rows.some(r => /^BIO101 Midterm · now /.test(r) && /Moved to next week\. Covers chapters 4 to 6\./.test(r) && /Exam/.test(r)), "the moved midterm shows its new date and what was said");
    ok(rows.some(r => /Calculator/.test(r) && /Bring a calculator to every lab/.test(r)), "an announcement with no date is listed too");
    ok(!/No School Site Connected/.test(await page.innerText(".ann-sheet")) && /These came from your recorded lectures/.test(await page.innerText(".ann-sheet")), "no empty state over real announcements");
    ok(await page.$('.ann-sheet [data-act="ann-readall"]') && !(await page.$('.ann-sheet [data-act="ann-check"]')), "Mark All Read is offered; Sync is not (nothing to sync)");

    await page.click('.ann-sheet .ann-list li:first-child [data-act="ann-read"]');
    ok(/2 unread/.test((await bell()).label), "Mark Read works on a lecture announcement");
    await page.click('.ann-sheet .ann-lec [data-act="ann-lec"]'); await page.waitForSelector(".lc-chain", {timeout: 8000});
    ok(/Osmosis/.test(await page.innerText("dialog[open]")), "the lecture's name opens that lecture");

    await page.reload(); await page.waitForFunction(() => window.SBANN, null, {timeout: 20000});
    ok((await page.evaluate(() => SBANN.items().length)) === 3 && /2 unread/.test((await bell()).label), "they are still there after a reload, and what was read stays read");

    // the notes are written, and the planner offers what was announced: tapped later, it changes the planner as it is by then
    await act("close"); await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); window.SBLC.makeNotes("L1"); });
    await page.waitForFunction(() => { const b = window.SBLC.bar(); return b && /Update My Planner \(2\)/.test(b.go || ""); }, null, {timeout: 20000});
    await page.evaluate(() => { const P = window.__sbProStudy, t = P.state().tasks.mt1; P.applyChanges([{kind: "task", id: "mt1", after: Object.assign(P.clone(t), {notes: "Bring the formula sheet", priority: "low"})}], ""); });
    await act("lc-go"); await page.waitForTimeout(400);
    const plan = await page.evaluate(() => Object.values(window.__sbProStudy.state().tasks).map(t => ({title: t.title, due: t.due, notes: t.notes || "", priority: t.priority})));
    const mid = plan.find(t => t.title === "Midterm"); ok(mid.due === day(6) && /Bring the formula sheet/.test(mid.notes) && mid.priority === "low", "the midterm moves, and keeps what was typed on it after the offer: " + JSON.stringify(mid));
    ok(plan.some(t => t.title === "Lab report 2" && t.due === day(3)) && plan.length === 2, "the lab report is added");
    ok(!errs.length, "no page errors" + (errs.length ? ": " + errs.join(" | ") : ""));
    console.log(`lecture-announcements.e2e: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
