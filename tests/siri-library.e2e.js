// node tests/siri-library.e2e.js (Playwright + Chromium; see tests/pw.js)
// Ask Studyboard's library (src/js/96-siri.js siriLibrary, written for the iPhone app): built from the real app, it holds the student's
// notes, calendar events (with where and notes), tasks with what the school site said (feedback, mark), the school's announcements,
// files' summaries, the text read from inside a PDF page by page, and flashcards; and the main Siri copy carries the calendar events.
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
function textPdf(){
  const page = lines => lines.map((l, i) => `BT /F1 14 Tf 72 ${700 - i * 24} Td (${l}) Tj ET`).join("\n");
  const c1 = page(["Chapter 4: The Cell", "Mitochondria produce most of the cell's ATP."]);
  const c2 = page(["Chapter 4, continued", "Osmosis moves water across a membrane."]);
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R 5 0 R] /Count 2 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 6 0 R >>", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 7 0 R >>",
    `<< /Length ${c1.length} >>\nstream\n${c1}\nendstream`, `<< /Length ${c2.length} >>\nstream\n${c2}\nendstream`];
  let out = "%PDF-1.4\n"; const offs = [];
  objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length; out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
  return [...Buffer.from(out, "latin1")];
}
const iso = d => d.toISOString().slice(0, 10), day = k => iso(new Date(Date.now() + k * 864e5));
const SEED = () => ({v: 2, updated: 1, settings: {canvas: {map: {"77": "c1"}, newsItems: [{ou: "77", id: "5", title: "Lab moved", text: "Thursday's lab is in room 12 this week.", date: day(-1) + "T09:00:00Z"}]}},
  courses: [{id: "c1", name: "Biology", code: "BIO101", color: "#3B6FE0", instructor: "Dr. Ruiz", cv: {ou: "77"}}],
  notes: [{id: "n1", text: "# Mitosis\nCells divide in prophase, metaphase, anaphase and telophase.", color: "yellow", x: 40, y: 40, z: 1, courseId: "c1"}],
  events: [{id: "e1", title: "Study group", courseId: "c1", where: "Library room 3", date: day(2), allDay: false, start: "19:00", end: "20:30", repeat: null, notes: "Bring chapter 4 questions", exdates: [], moved: {}}],
  tasks: [{id: "t1", title: "Lab report", courseId: "c1", type: "Assignment", due: day(-3), time: "", status: "done", doneAt: 1, priority: "med", notes: "Used the template", mark: {got: 18, outOf: 20}, weight: 20,
    cv: {key: "cv:a1", ou: "77", st: {subAt: day(-4)}, fb: {sc: 18, of: 20, c: [{t: "Great discussion section.", by: "Dr. Ruiz"}]}}}],
  decks: [{id: "d1", name: "Cell terms", courseId: "c1", cards: [{id: "k1", front: "What makes ATP?", back: "Mitochondria"}]}],
  files: [{id: "f1", name: "Chapter 4.pdf", courseId: "c1", folderId: "other", kind: "file", taskIds: [], desc: "The cell", url: "", summary: {overview: "How cells make energy", keyPoints: [], keyTerms: [{term: "ATP", definition: "the cell's energy"}]},
    revs: [{assetId: "a-ch4", name: "Chapter 4.pdf", size: 1200, type: "application/pdf", at: 1}]}]});

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const ctx = await browser.newContext({viewport: {width: 1100, height: 900}, serviceWorkers: "block"});
  await ctx.addInitScript(([seed, pdf]) => {
    window.__SB_TEST = true;
    localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local"));
    // the iPhone app's bridge, as far as Siri's copies go
    window.__saved = {snap: null, lib: null, libs: 0};
    window.StudyboardNative = {siriData: {save: async s => { window.__saved.snap = s; return true; }, saveLibrary: async l => { window.__saved.lib = l; window.__saved.libs++; return true; },
      clear: async () => true, drainUpdates: async () => [], ackUpdates: async () => true}};
    window.__sxBytes = async assetId => assetId === "a-ch4" ? new Uint8Array(pdf) : null;
  }, [SEED(), textPdf()]);
  const page = await ctx.newPage(), errs = [];
  page.on("pageerror", e => errs.push(e.message));
  await page.goto(base); await page.waitForSelector("#view", {state: "attached"}); await page.waitForFunction(() => window.__sbSiri, null, {timeout: 20000});
  await page.waitForTimeout(800);

  const snap = await page.evaluate(() => window.__sbSiri.snap());
  const ev = (snap.events || [])[0];
  ok(ev && ev.title === "Study group" && ev.where === "Library room 3" && ev.notes === "Bring chapter 4 questions" && ev.start === "19:00" && ev.course === "c1", "the Siri copy has the calendar event, with where and its notes: " + JSON.stringify(ev));
  ok(snap.courses[0].instructor === "Dr. Ruiz", "and the course's teacher");
  ok(/^BIO101: current 90%/.test(snap.courses[0].standing || "") && /pass mark/.test(snap.courses[0].standing), "and where the course stands, worked out by the grade calculator: " + snap.courses[0].standing);

  // first library: starts reading the PDF; the next one has its pages
  await page.evaluate(() => window.__sbSiri.lib());
  let lib = await page.evaluate(() => window.__saved.lib);
  ok(lib && lib.v === 1 && Array.isArray(lib.docs), "the library is handed to the app");
  for (let i = 0; i < 40 && !(lib.docs || []).some(d => d.k === "page"); i++) { await page.waitForTimeout(500); await page.evaluate(() => window.__sbSiri.lib()); lib = await page.evaluate(() => window.__saved.lib); }
  const k = kind => lib.docs.filter(d => d.k === kind), all = JSON.stringify(lib.docs);
  ok(k("note").some(d => d.t === "Mitosis" && /anaphase/.test(d.x)), "a note, by its heading, with its text");
  ok(k("event").some(d => /Where: Library room 3/.test(d.x) && /Notes: Bring chapter 4 questions/.test(d.x) && /19:00 to 20:30/.test(d.x)), "the event with when, where and its notes");
  const lab = k("task").find(d => d.id === "t1");
  ok(lab && /Comment from Dr. Ruiz: Great discussion section\./.test(lab.x) && /Mark: 18 \/ 20/.test(lab.x) && /Submitted/.test(lab.x) && /Used the template/.test(lab.x), "the task with the school's comment, the mark and that it was submitted: " + (lab && lab.x));
  ok(k("news").some(d => /room 12/.test(d.x) && d.c === "c1" && /Canvas/.test(d.s)), "Canvas's announcement, under its course");
  ok(k("file").some(d => /ATP: the cell's energy/.test(d.x)), "the file's summary and key terms");
  ok(k("card").some(d => /Mitochondria/.test(d.x)), "flashcards");
  const pages = k("page");
  ok(pages.some(d => /Mitochondria produce most/.test(d.x) && d.s === "Chapter 4.pdf, page 1") && pages.some(d => /Osmosis/.test(d.x) && /page 2/.test(d.s)), "the text inside the PDF, page by page: " + pages.map(d => d.s).join(", "));
  ok(!/coursework:v2|sb:onboarded/.test(all), "nothing but the student's things");

  // grades off for Siri: no marks in either copy
  await page.evaluate(() => localStorage.setItem("studyboard:siriGrades", "0"));
  await page.evaluate(() => window.__sbSiri.lib());
  lib = await page.evaluate(() => window.__saved.lib);
  ok(!/Mark: 18/.test(JSON.stringify(lib.docs)) && /Great discussion/.test(JSON.stringify(lib.docs)), "grades off: the mark is left out, the comment stays");
  const libs = await page.evaluate(() => window.__saved.libs);
  await page.evaluate(() => window.__sbSiri.lib());
  ok(await page.evaluate(() => window.__saved.libs) === libs, "an unchanged library isn't handed over again");
  ok(!errs.length, "no page errors: " + errs.join(" | "));
  await browser.close(); server.close();
  console.log(`siri-library.e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
