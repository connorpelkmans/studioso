// node tests/course-times.e2e.js: "what times is Biol 1200 at" is answered by the app from the course's own class times (98-facts.js),
// every meeting with its days, times and room, and the next one. The AI was left to it and answered from two tasks ("runs in Room 214
// on Thursday, December 3, and in Gym A on Saturday", a Final Exam and a lab due Saturday). Task questions still get the task.
const {chromium, executablePath} = require("./pw");
const path = require("path"), fs = require("fs"), http = require("http"), assert = require("assert");
const ROOT = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".webp": "image/webp"};
const server = http.createServer((req, res) => {
  let f; try { f = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname)); } catch (e) { res.writeHead(400); res.end(); return; }
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const b = await chromium.launch({executablePath});
  try {
    const ctx = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: "block"});
    await ctx.addInitScript(() => { window.__SB_TEST = true; localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1");
      const d = k => { const x = new Date(); x.setDate(x.getDate() + k); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
      localStorage.setItem("coursework:v2", JSON.stringify({v: 2, updated: 1, files: [], notes: [], events: [{id: "e1", title: "Weekend Shift", date: d(2), start: "10:00", end: "15:00", where: "Bookstore"}], decks: [], settings: {},
        courses: [{id: "c1", name: "Anatomy & Physiology I", code: "BIOL 1200", color: "#2E9E6E", instructor: "Dr. Priya Raman",
          meetings: [{id: "m1", kind: "Lecture", days: [2, 4], start: "09:00", end: "10:20", where: "Room 214"}, {id: "m2", kind: "Lab", days: [4], start: "13:30", end: "16:20", where: "Science Lab B"}, {id: "m3", kind: "Office Hours", days: [3], start: "14:00", end: "15:00", where: "Office 5"}]},
          {id: "c2", name: "English Composition", code: "ENGL 1101", color: "#3B6FE0", meetings: []}],
        tasks: [{id: "t1", title: "Final Exam", due: d(12), status: "todo", type: "Exam", courseId: "c1", notes: "Room 214"}, {id: "t2", title: "Lab 5: Special Senses", due: d(2), time: "23:59", status: "todo", type: "Lab", courseId: "c1", notes: "Gym A"}]})); });
    const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    await p.waitForFunction(() => window.SBTRUTH && window.__sbSync, null, {timeout: 30000}); await p.waitForTimeout(500);
    const ask = q => p.evaluate(q => { const r = window.SBTRUTH.facts(q); return r ? r.answer : null; }, q);

    let a = await ask("What times is Biol 1200 at");
    ok(a && /BIOL 1200/.test(a) && /Lecture: Tuesdays and Thursdays, 9:00\s?AM–10:20\s?AM, Room 214/.test(a) && /Lab: Thursdays, 1:30\s?PM–4:20\s?PM, Science Lab B/.test(a), "\"What times is Biol 1200 at\": every class time, from the course:\n" + a);
    ok(!/Final Exam|Lab 5|Gym A|Office/.test(a), "no tasks in it, and no office hours");
    ok(/\nNext: /.test(a), "and the next one");
    a = await ask("when does a&p meet?");
    ok(a && /Lecture: Tuesdays and Thursdays/.test(a) && /Lab: Thursdays/.test(a), "\"when does a&p meet\": the same, by its nickname");
    a = await ask("what days is bio lab");
    ok(a && /Lab: Thursdays/.test(a) && !/Lecture/.test(a), "\"what days is bio lab\": just the lab:\n" + a);
    a = await ask("what's the biol 1200 schedule");
    ok(a && /meets:/.test(a), "\"what's the biol 1200 schedule\": the class times");
    a = await ask("what times is engl 1101 at");
    ok(a && /doesn't have class times in Studyboard yet/.test(a), "a course with no class times says so, instead of guessing");
    a = await ask("when is the biol 1200 final exam");
    ok(!a || (/Final Exam/.test(a) && !/meets:/.test(a)), "a task question (the final exam) isn't answered with class times: " + a);
    a = await ask("when is my next biol 1200 class");
    ok(a && /^Your next BIOL 1200 class: /.test(a) && !/office/i.test(a), "\"when is my next ... class\" still gives the next one, not office hours: " + a);
    // the cloud AI (Pro) is given the class times for it too, not just the course's tasks and grades
    { const src = fs.readFileSync(path.join(ROOT, "src", "js", "01-ai.js"), "utf8"), m = /\n\s*schedule: (\/.*\/i),\n/.exec(src), re = m && new Function("return " + m[1])();
      ok(re && ["What times is Biol 1200 at", "when does a&p meet", "what days is bio lab"].every(q => re.test(q)), "the cloud AI gets the class schedule with these questions (aiNeeds), not only tasks"); }
    ok(!errs.length, "no page errors" + (errs.length ? ": " + errs.join("; ") : ""));
    console.log(`course-times.e2e.js: ${n} checks passed`);
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
