// node tests/callink.e2e.js
// Linked calendars (Calendar Sync > Linked Calendar, 99-pro.js) in the browser, with a stand-in for reading the link
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp");
const root = path.join(__dirname, "..");
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const ext = path.extname(f), mime = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".webmanifest": "application/manifest+json"};
  res.writeHead(200, {"content-type": mime[ext] || "application/octet-stream"});
  if (p === "/index.html" || /^\/bundle\/[^/]+\.js$/.test(p)) { res.end((/\.html$/.test(p) ? csp.apply : String)(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;").replace('const CAPTURE_EMAIL_DOMAIN = "";', 'const CAPTURE_EMAIL_DOMAIN = "in.studyboard.test";')
    // Quick Capture (and with it Email to Studyboard) is switched off for now in 01-helpers.js; switched on here so it stays tested for when it's back
    .replace("const CAPTURE_OFF = true;", "const CAPTURE_OFF = false;"))); return; }
  fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const pad = x => String(x).padStart(2, "0");
const day = off => { const d = new Date(); d.setDate(d.getDate() + off); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
function SEED(){
  const card = (id, f, bk, box, due, extra) => Object.assign({id, front: f, back: bk, box, due, seen: box ? 3 : 0, right: box ? 2 : 0, wrong: box ? 1 : 0, last: box ? day(-2) : ""}, extra || {});
  const decks = [{id: "d1", name: "Cell Biology", courseId: "c1", created: 1, quizzes: [], cards: [
    card("k1", "ATP", "Energy currency of the cell", 2, day(0)), card("k2", "Osmosis", "Water moving across a membrane", 3, day(5)),
    card("k3", "Lipid", "A fat", 0, ""), card("k4", "Ribosome", "Makes proteins", 1, day(-1), {wrong: 3, right: 0, seen: 3}),
    card("k5", "Nucleus", "", 1, day(0), {img: {k: "i:x", w: 4, h: 3, m: [[0.1, 0.1, 0.2, 0.1]], i: 0, mode: "one"}})]}];
  const notes = [
    {id: "n1", text: "Photosynthesis\nLight reactions feed the [[Calvin cycle]]. See [[Lab report 3]] and [[Cell Biology]].", color: "yellow", x: 40, y: 40, z: 1, courseId: "c1"},
    {id: "n2", text: "Calvin cycle\nFixes carbon.", color: "blue", x: 320, y: 40, z: 2, courseId: "c1"},
    {id: "n3", text: "Exam topics\n[[Calvin cycle]] and [[Krebs cycle]]", color: "pink", x: 40, y: 300, z: 3, courseId: "c1"}];
  const tasks = [{id: "t1", title: "Lab report 3", courseId: "c1", type: "Lab", due: day(4), start: day(1), status: "todo", priority: "med", created: 5}];
  const files = [{id: "f2", name: "BIO101 Lecture, Oct 2.webm", courseId: "c1", folderId: "notes", kind: "file", taskIds: [], desc: "", url: "", dur: 3000, tr: {text: "Cells are the unit of life.", by: "ai", at: 1},
      revs: [{assetId: "local:a-lec", name: "BIO101 Lecture, Oct 2.webm", size: 900000, type: "audio/webm", at: 1}]},
    {id: "f1", name: "Reading 4.pdf", courseId: "c1", folderId: "other", kind: "file", taskIds: [], desc: "", url: "", revs: [{assetId: "a-read4", name: "Reading 4.pdf", size: 1200, type: "application/pdf", at: 1}]}];
  tasks.push({id: "t2", title: "Canvas Quiz 2", courseId: "c1", type: "Quiz", due: day(6), start: day(3), status: "todo", priority: "med", created: 6, cv: {id: "1234", url: "https://canvas.example/courses/1/quizzes/2"}});
  return {v: 2, updated: 1, decks, notes, tasks, files, settings: {}, courses: [{id: "c1", name: "Biology", code: "BIO101", color: "#3B6FE0", meetings: [{days: [1, 2, 3, 4, 5], start: "10:00", end: "11:20", kind: "Lecture", where: "Hall B"}]}]};
}
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath, args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"]});
  const mkCtx = async (seed, free, ai) => {
    const ctx = await browser.newContext({viewport: {width: 1200, height: 900}, permissions: ["microphone"], serviceWorkers: "block"});
    ctx.aiBodies = [];
    ctx.luHits = 0;
    await ctx.route(/cdn\.jsdelivr\.net\/npm\/lucide-static@[\d.]+\/(tags|icon-nodes)\.json/, route => { ctx.luHits++;
      const tags = {"flask-conical": ["lab", "chemistry", "experiment"], "test-tube": ["lab", "science"], "beaker": ["lab", "chemistry"], "heart": ["love", "health"], "car": ["vehicle"]};
      const nodes = {"flask-conical": [["path", {d: "M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"}], ["path", {d: "M6.453 15h11.094"}], ["path", {d: "M8.5 2h7"}]],
        "test-tube": [["path", {d: "M14.5 2v17.5c0 1.4-1.1 2.5-2.5 2.5c-1.4 0-2.5-1.1-2.5-2.5V2Z"}], ["path", {d: "M8.5 2h7"}], ["path", {d: "M14.5 16h-5"}]],
        "beaker": [["path", {d: "M4.5 3h15"}], ["path", {d: "M6 3v16a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V3Z"}], ["path", {d: "M6 14h12"}]], "heart": [["path", {d: "M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5Z"}]], "car": [["circle", {cx: "7", cy: "17", r: "2"}]]};
      route.fulfill({status: 200, contentType: "application/json", body: JSON.stringify(/tags/.test(route.request().url()) ? tags : nodes)}); });
    // Tabler: one icon of its own ("microscope") and one with a Lucide name ("heart"), which stays Lucide's
    ctx.tbHits = 0;
    await ctx.route(/cdn\.jsdelivr\.net\/npm\/@tabler\/icons@[\d.]+\/(icons|tabler-nodes-outline)\.json/, route => { ctx.tbHits++;
      const info = {microscope: {name: "microscope", category: "Health", tags: ["lab", "science", "biology"]}, heart: {name: "heart", tags: ["love"]}};
      const nodes = {microscope: [["path", {d: "M5 21h14"}], ["path", {d: "M6 18h2"}], ["path", {d: "M7 18v3"}], ["path", {d: "M9 11l3 3l6 -6l-3 -3z"}], ["path", {d: "M10.5 12.5l-1.5 1.5"}], ["path", {d: "M17 3l3 3"}], ["path", {d: "M12 21a6 6 0 0 0 3.715 -10.712"}]],
        heart: [["path", {d: "M19.5 12.572l-7.5 7.428l-7.5 -7.428a5 5 0 1 1 7.5 -6.566a5 5 0 1 1 7.5 6.572"}]]};
      route.fulfill({status: 200, contentType: "application/json", body: JSON.stringify(/icons\.json/.test(route.request().url()) ? info : nodes)}); });
    await ctx.route(/generativelanguage\.googleapis\.com/, async route => {
      const body = route.request().postData() || ""; ctx.aiBodies.push(body);
      const em = /forwarded to their planner/.test(body) && /Subject: Fwd: Lab 4 moved/.test(body);
      const reply = em ? {items: [{title: "Lab 4", dueDate: ctx.emailDue, dueTime: "17:00", course: "BIO101", type: "Lab", notes: "Bring goggles", confidence: 0.92}], rawText: ""}
        : /help find icons in an icon library/.test(body) ? {words: ["beaker", "lab"]}
        : /You pick icons for a student/.test(body) ? {picks: [{icon: "flask-conical", name: "Lab Flask"}, {icon: "tb:microscope", badge: "heart", name: "Microscope"}, {icon: "beaker", name: "Beaker"}]}
        : /professional icon designer/.test(body) ? {icons: [1, 2, 3].map(k => ({idea: "a flask", name: (/three drafts/.test(body) ? "Polished " : "Flask ") + k, svg: '<path class="b" d="M10 3v6l-5 9h14l-5-9V3z"/><circle class="a" cx="12" cy="16" r="' + (1 + k) + '"/>'}))}
        : /inline_data/.test(body) ? {text: "Today we talk about osmosis. Water moves across a membrane toward the side with more solute."}
        : /tidy the raw transcript/.test(body) ? {text: "## Osmosis\n\nToday we talk about osmosis.\n\nWater moves toward more solute."}
        : /detailed but compact summary/.test(body) ? {overview: "How water and solutes cross membranes.", sections: [{heading: "Osmosis", points: ["Water moves toward more solute", "Needs a membrane"]}],
            terms: [{term: "Osmosis", definition: "Water moving across a membrane"}], takeaways: ["Water follows solute"]}
        : /study notes/.test(body) ? {title: "Osmosis and Diffusion", summary: "How water and solutes cross membranes.", sections: [{heading: "Osmosis", points: ["Water moves toward more solute", "Needs a membrane"]}],
            terms: [{term: "Osmosis", definition: "Water moving across a membrane"}], questions: ["Which way does water move in osmosis?"]}
        : {front: "Q", back: "A"};
      route.fulfill({status: 200, contentType: "application/json", body: JSON.stringify({candidates: [{content: {parts: [{text: JSON.stringify(reply)}]}, finishReason: "STOP"}]})});
    });
    await ctx.addInitScript(([seed, free, ai]) => {
      if (ai) { localStorage.setItem("studyboard:aiKeys", JSON.stringify({gemini: "AIzaTESTTESTTESTTESTTESTTEST12345"})); localStorage.setItem("studyboard:aiConsent", JSON.stringify({gemini: {v: 1, at: 1}})); }
      window.SpeechRecognition = window.webkitSpeechRecognition = function(){ const me = this; window.__sr = me; this.start = () => { me.on = true; }; this.stop = () => { me.on = false; setTimeout(() => me.onend && me.onend(), 0); }; };
      window.__say = text => { const r = window.__sr; if (!r || !r.on || !r.onresult) return false; const res = [{transcript: text}]; res.isFinal = true; r.onresult({resultIndex: 0, results: [res]}); return true; };
      try {
        if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); }
        if (free) localStorage.setItem("studyboard:paywall-test", "1");
      } catch (e) {}
      window.__said = [];
      const fake = {speaking: false, cancel(){}, pause(){}, resume(){}, getVoices: () => [{name: "Test Voice", lang: "en-US", voiceURI: "test", default: true}],
        speak(u){ window.__said.push(u.text); setTimeout(() => u.onend && u.onend(), 5); }};
      Object.defineProperty(window, "speechSynthesis", {value: fake, configurable: true});
      window.SpeechSynthesisUtterance = function(t){ this.text = t; };
    }, [seed, !!free, !!ai]);
    return ctx;
  };
  const open = async ctx => { const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message)); page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) page.errs.push(m.text()); }); await page.goto(base); await page.waitForSelector("#view", {state: "attached"}); await page.waitForFunction(() => window.__sbProStudy);
    await page.evaluate(() => { const T = window.__sbProStudy; Object.defineProperty(window, "state", {get: () => T.state(), configurable: true}); Object.defineProperty(window, "dlg", {get: () => T.dlg(), configurable: true}); Object.defineProperty(window, "noteEditing", {get: () => T.editing(), configurable: true}); ["ui", "render", "applyChanges", "clone", "saveNoteText"].forEach(k => { window[k] = T[k]; }); });
    await page.waitForTimeout(900); return page; };
  const act = (page, a, id, data) => page.evaluate(([a, id, data]) => { const b = document.createElement("button"); b.dataset.act = a; if (id) b.dataset.id = id; Object.assign(b.dataset, data || {}); b.style.display = "none"; document.body.appendChild(b); b.click(); b.remove(); }, [a, id || "", data || null]);
  try {
    const ymd = s => s.replace(/-/g, "");
    // A calendar file the way iCloud, Google or Outlook serve one
    const ics = (name, evs) => ["BEGIN:VCALENDAR", "VERSION:2.0", "X-WR-CALNAME:" + name].concat(...evs.map(e => ["BEGIN:VEVENT", "UID:" + e.uid, "SUMMARY:" + e.title,
      e.allDay ? "DTSTART;VALUE=DATE:" + ymd(e.date) : "DTSTART:" + ymd(e.date) + "T" + e.start.replace(":", "") + "00", e.allDay ? "DTEND;VALUE=DATE:" + ymd(e.end) : "DTEND:" + ymd(e.date) + "T" + e.end.replace(":", "") + "00"]
      .concat(e.rrule ? ["RRULE:" + e.rrule] : [], e.where ? ["LOCATION:" + e.where] : [], ["END:VEVENT"]))).concat("END:VCALENDAR").join("\r\n");
    const HOME = "webcal://p52-caldav.icloud.com/published/2/HOME", GOOG = "https://calendar.google.com/calendar/ical/me%40gmail.com/private-abc/basic.ics";
    const feeds = {
      "https://p52-caldav.icloud.com/published/2/HOME": ics("Home", [{uid: "shift-1", title: "Shift at the cafe", date: day(1), start: "17:00", end: "21:00", where: "Main St"},
        {uid: "gym", title: "Gym", date: day(0), start: "07:00", end: "08:00", rrule: "FREQ=WEEKLY"}, {uid: "task-t1@studyboard", title: "Due: Lab report 3", date: day(4), allDay: true, end: day(5)}]),
      "https://calendar.google.com/calendar/ical/me%40gmail.com/private-abc/basic.ics": ics("Work", [{uid: "w1", title: "Team meeting", date: day(2), start: "10:00", end: "11:00"},
        {uid: "dup", title: "Shift at the cafe", date: day(1), start: "17:00", end: "21:00"}])};
    // as if the links were last read `min` minutes ago
    const age = (pg, min) => pg.evaluate(min => { const k = "studyboard:calsyncLinks", o = JSON.parse(localStorage.getItem(k) || "{}"); Object.values(o).forEach(v => { if (v.at) v.at -= min * 60000; if (v.tried) v.tried -= min * 60000; }); localStorage.setItem(k, JSON.stringify(o)); window.__sbProStudy.calsync.LN.at = 0; }, min);
    const page = await open(await mkCtx(SEED(), false, true));
    // signed out on the web, with nothing to read the link with: it says to sign in
    await act(page, "cal-sync"); await page.waitForTimeout(300);
    const picks = await page.locator('#csPane .cs-pick').evaluateAll(b => b.map(x => x.dataset.csTab + ":" + (x.dataset.csProv || x.dataset.csApp) + ":" + x.querySelector("b").textContent));
    ok(picks.join() === "two:google:Google Calendar,two:microsoft:Outlook,link:icloud:Apple Calendar,link:other:School, work or another calendar", "Where's your calendar? on the web: Google, Outlook, then Apple Calendar and others linked: " + picks.join(" | "));
    await page.click('[data-cs-app="icloud"]'); await page.waitForTimeout(300);
    ok(await page.locator(".cs-sheet .sheet-head h2").textContent() === "Calendar Sync: Linked Calendar", "the Linked Calendar page");
    ok(/Sign In First/.test(await page.locator(".cl-step").first().textContent()), "signed out on the web, step 1 asks to sign in");
    // a stand-in for the server (or the desktop app) reading the link
    await page.evaluate(feeds => {
      window.__reads = [];
      window.__feeds = feeds;
      window.__sbProStudy.calsync.LN.fetcher = async (url, memo) => { window.__reads.push(url); const f = window.__feeds[url]; if (f === undefined) return {error: "fetch"}; if (typeof f === "object") return f; return {text: f, hash: "h" + f.length}; };
      // the live link is on (normally the server says so)
      window.SBCALOPTS.liveTest({token: "tok123"});
    }, feeds);
    await page.click('[data-cs-tab="choose"]'); await page.waitForTimeout(150); await page.click('[data-cs-app="icloud"]'); await page.waitForTimeout(300);
    const pane = () => page.locator("#csPane").textContent();
    ok(await page.locator('.cl-app[aria-pressed="true"]').textContent() === "Apple (iCloud)" && /Public Calendar/.test(await pane()), "Apple Calendar picked: the iCloud steps");
    const firstAdd = await page.locator(".cl-step").nth(1).locator(".cs-add a.btn").first().evaluate(a => a.dataset.csLink + (a.classList.contains("primary") ? " primary" : ""));
    ok(firstAdd === "apple primary", "step 2: Add to Apple Calendar first (the live link): " + firstAdd);
    ok(/calendar-feed\?token=tok123/.test(await page.locator('.cl-step #csUrl').getAttribute("value")), "with Studyboard's link to copy");
    await page.click('.cl-app[data-id="google"]'); await page.waitForTimeout(100);
    ok(/Secret address in iCal format/.test(await pane()) && await page.locator(".cl-step").nth(1).locator(".cs-add a.btn.primary").getAttribute("data-cs-link") === "google", "Google picked: its steps, and Add to Google Calendar first");
    await page.click('.cl-app[data-id="icloud"]'); await page.waitForTimeout(100);
    // a wrong link: said straight away, nothing read
    await page.fill("#clUrl", "https://calendar.google.com/calendar/u/0?cid=abc"); await page.click('[data-act="csy-link-add"]'); await page.waitForTimeout(150);
    ok(/Copy the Secret address in iCal format instead/.test(await page.locator(".cl-add .csy-warn").textContent()) && (await page.evaluate(() => window.__reads.length)) === 0, "a Google page link is explained, not read");
    await page.fill("#clUrl", "https://abc.supabase.co/functions/v1/calendar-feed?token=tok123"); await page.keyboard.press("Enter"); await page.waitForTimeout(150);
    ok(/Studyboard's own calendar link/.test(await page.locator(".cl-add .csy-warn").textContent()), "Studyboard's own link isn't read back in");
    if (process.env.SHOTS) { await page.setViewportSize({width: 390, height: 1500}); await page.waitForTimeout(150); await page.locator(".cs-sheet").screenshot({path: process.env.SHOTS + "/callink-phone.png"}); await page.setViewportSize({width: 1200, height: 900}); }
    // pasting iCloud's link brings it in at once
    await page.fill("#clUrl", "");
    await page.evaluate(u => { const i = document.getElementById("clUrl"); i.focus(); i.value = u; i.dispatchEvent(new Event("input", {bubbles: true})); i.dispatchEvent(new ClipboardEvent("paste", {bubbles: true})); }, HOME);
    await page.waitForFunction(() => window.__sbProStudy.calsync.prefs().links.length === 1, null, {timeout: 4000}); await page.waitForTimeout(300);
    const evs = () => page.evaluate(() => Object.values(state.events).filter(e => e.src === "linkcal").map(e => e.date + " " + (e.start || "") + " " + e.title + (e.where ? " @" + e.where : "")).sort());
    let got = await evs();
    ok(got.includes(`${day(1)} 17:00 Shift at the cafe @Main St`) && got.filter(x => /Gym/.test(x)).length === 6 && !got.some(x => /Lab report/.test(x)), "pasted: the shift and six weeks of Gym are on the Schedule, Studyboard's own deadline isn't: " + got.length);
    const card = await page.locator(".cl-step .csy-card").first().textContent();
    ok(/Home/.test(card) && /Apple Calendar, linked/.test(card) && /Read just now · 7 events in the next 6 weeks/.test(card), "the calendar's card: its name, when it was read, what it has: " + card.replace(/\s+/g, " "));
    ok(/Found \d+ busy blocks? this week in your linked calendar\./.test(await page.locator("#csPane .csy-benefit").textContent()), "the top line says what came in this week");
    ok(await page.locator('input[name="csyBring"]').count() === 3 && await page.locator('[data-act="csy-link-more"]').count() === 1, "Bring In My Events, and Link Another Calendar");
    // what came in never goes back out through the live link
    ok(await page.evaluate(() => { const t = window.SBCALOPTS.feedText(); return /BEGIN:VCALENDAR/.test(t) && !/Shift at the cafe|Gym/.test(t); }), "linked events aren't in Studyboard's own calendar link (no copies in the calendar app)");
    if (process.env.SHOTS) { await page.setViewportSize({width: 1200, height: 1400}); await page.waitForTimeout(150); await page.locator(".cs-sheet").screenshot({path: process.env.SHOTS + "/callink-one.png"}); await page.setViewportSize({width: 1200, height: 900}); }
    // a second calendar, with one event that's in both
    await page.click('[data-act="csy-link-more"]'); await page.waitForTimeout(100);
    await page.click('.cl-app[data-id="google"]'); await page.fill("#clUrl", GOOG); await page.click('[data-act="csy-link-add"]');
    await page.waitForFunction(() => window.__sbProStudy.calsync.prefs().links.length === 2, null, {timeout: 4000}); await page.waitForTimeout(300);
    got = await evs();
    ok(got.includes(`${day(2)} 10:00 Team meeting`) && got.filter(x => /Shift at the cafe/.test(x)).length === 1, "Work's events come in too; the shift that's in both calendars comes in once");
    await page.click('[data-act="csy-link-more"]'); await page.waitForTimeout(100);
    await page.fill("#clUrl", GOOG); await page.click('[data-act="csy-link-add"]'); await page.waitForTimeout(150);
    ok(/already linked/.test(await pane()), "the same link twice is caught");
    // the calendar changes: Read Now follows it
    await page.evaluate(([u, f]) => { window.__feeds[u] = f; }, ["https://calendar.google.com/calendar/ical/me%40gmail.com/private-abc/basic.ics", ics("Work", [{uid: "w1", title: "Team meeting", date: day(3), start: "13:00", end: "14:00"}])]);
    const workId = await page.evaluate(() => window.__sbProStudy.calsync.prefs().links[1].id);
    await page.click(`[data-act="csy-link-read"][data-id="${workId}"]`); await page.waitForTimeout(400);
    got = await evs();
    ok(got.includes(`${day(3)} 13:00 Team meeting`) && !got.includes(`${day(2)} 10:00 Team meeting`) && got.filter(x => /Shift at the cafe/.test(x)).length === 1, "moved in the calendar: moved in Studyboard; Home's shift stays");
    // a link that stops working: it says how to fix it, and the events stay
    await page.evaluate(u => { window.__feeds[u] = {error: "refused"}; }, "https://p52-caldav.icloud.com/published/2/HOME");
    await age(page, 16); await page.evaluate(() => window.__sbProStudy.calsync.syncAll({quiet: true})); await page.waitForTimeout(300);
    ok(/iCloud stopped sharing this calendar \(Public Calendar may be off\)/.test(await page.locator(".cl-step .csy-card").first().textContent()) && (await evs()).filter(x => /Gym/.test(x)).length === 6, "refused: iCloud's fix is shown, Home's events stay");
    // read on its own about every 20 minutes, not on every change
    const before = await page.evaluate(() => window.__reads.length);
    await page.evaluate(() => window.__sbProStudy.calsync.syncAll({quiet: true})); await page.waitForTimeout(200);
    ok(await page.evaluate(() => window.__reads.length) === before, "read just now: not read again yet");
    await age(page, 16); await page.evaluate(() => window.__sbProStudy.calsync.syncAll({quiet: true})); await page.waitForTimeout(200);
    ok(await page.evaluate(() => window.__reads.length) === before + 2, "after a while both links are read again");
    // busy time only
    await page.check('input[name="csyBring"][value="busy"]'); await page.waitForTimeout(200);
    got = await evs();
    ok(got.length > 0 && got.every(x => / Busy$/.test(x)), "busy time only: no titles or places");
    await page.check('input[name="csyBring"][value="titles"]'); await page.waitForTimeout(200);
    // opening one: read-only, and where it's from
    await page.evaluate(() => { const e = Object.values(state.events).find(x => x.src === "linkcal" && x.title === "Team meeting"); window.SBPRO.extEventSheet(e); }); await page.waitForTimeout(150);
    ok(/From your linked calendar\. Change it in your calendar app/.test(await page.locator("dialog .sheet-body").last().textContent()), "a linked event opens read-only and says where to change it");
    await act(page, "cal-sync"); await page.waitForTimeout(250);
    ok(await page.locator('.cs-pick[data-cs-app="icloud"] .cs-on').count() === 1 && await page.locator('.cs-pick[data-cs-app="other"] .cs-on').count() === 1, "Where's your calendar? shows both as Linked");
    await page.click('[data-cs-app="icloud"]'); await page.waitForTimeout(250);
    // unlinking takes its events away
    const homeId = await page.evaluate(() => window.__sbProStudy.calsync.prefs().links[0].id);
    await page.click(`[data-act="csy-link-off"][data-id="${homeId}"]`); await page.waitForTimeout(300);
    got = await evs();
    ok(!got.some(x => /Gym|Shift/.test(x)) && got.some(x => /Team meeting/.test(x)), "unlinking Home takes its events off; Work's stay");
    const lastId = await page.evaluate(() => window.__sbProStudy.calsync.prefs().links[0].id);
    await page.click(`[data-act="csy-link-off"][data-id="${lastId}"]`); await page.waitForTimeout(300);
    ok((await evs()).length === 0 && await page.locator("#clUrl").count() === 1, "the last one unlinked: nothing left, and the paste box is back");
    ok(page.errs.length === 0, "no console errors: " + page.errs.join(" | "));

    // On the free plan: one calendar comes in, a few times a day; more is Pro
    const free = await open(await mkCtx(SEED(), true));
    await free.evaluate(feeds => {
      window.__reads = []; window.__feeds = feeds;
      window.__sbProStudy.calsync.LN.fetcher = async url => { window.__reads.push(url); const f = window.__feeds[url]; return f === undefined ? {error: "fetch"} : {text: f, hash: "h" + f.length}; };
      window.SBCALOPTS.liveTest({token: "tok123"});
    }, feeds);
    await act(free, "cal-sync"); await free.waitForTimeout(250);
    ok(await free.locator('.cs-pick[data-cs-app="icloud"] .pro-badge').count() === 0 && /One calendar free\./.test(await free.locator('.cs-pick[data-cs-app="icloud"]').textContent()) && await free.locator('.cs-pick[data-cs-tab="two"] .pro-badge').count() === 2,
      "free: Apple Calendar by link says one calendar is free; Google and Outlook two-way are PRO");
    await free.click('[data-cs-app="icloud"]'); await free.waitForTimeout(250);
    await free.fill("#clUrl", HOME); await free.click('[data-act="csy-link-add"]');
    await free.waitForFunction(() => window.__sbProStudy.calsync.prefs().links.length === 1, null, {timeout: 4000}); await free.waitForTimeout(300);
    const fev = () => free.evaluate(() => Object.values(state.events).filter(e => e.src === "linkcal").map(e => e.title));
    ok((await fev()).filter(t => t === "Gym").length === 6, "free: one linked calendar comes in");
    const fcard = await free.locator(".cl-step .csy-card").first().textContent();
    ok(/Free: read a few times a day\. With Pro it's read every 20 minutes, and all your calendars come in\./.test(fcard), "free: its card says what Pro adds");
    ok(/They're read-only in your calendar app\. With Studyboard Pro in the iPhone and iPad app, Apple Calendar syncs both ways/.test(await free.locator(".cl-step").nth(1).textContent()), "free: step 2 says where both ways comes from");
    ok(await free.locator('[data-act="csy-link-more"] .pro-badge').count() === 1, "free: Link Another Calendar is marked PRO");
    await free.click('[data-act="csy-link-more"]'); await free.waitForTimeout(300);
    ok(/brings in all your calendars, read every 20 minutes/.test(await free.locator("body").textContent()) && (await free.evaluate(() => window.__sbProStudy.calsync.prefs().links.length)) === 1, "free: a second calendar opens Studyboard Pro, nothing more is linked");
    await free.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); }); await free.waitForTimeout(150);
    // read a few times a day, not every 20 minutes
    let n0 = await free.evaluate(() => window.__reads.length);
    await age(free, 30); await free.evaluate(() => window.__sbProStudy.calsync.syncAll({quiet: true})); await free.waitForTimeout(200);
    ok(await free.evaluate(() => window.__reads.length) === n0, "free: 30 minutes later it isn't read again");
    await age(free, 200); await free.evaluate(() => window.__sbProStudy.calsync.syncAll({quiet: true})); await free.waitForTimeout(300);
    ok(await free.evaluate(() => window.__reads.length) === n0 + 1, "free: a few hours later it is");
    // calendars linked during a free month wait; the student picks which one comes in
    await free.evaluate(u => { state.settings.calsync.links.push({id: "l0123456789", url: u, app: "google", name: "Work"}); }, "https://calendar.google.com/calendar/ical/me%40gmail.com/private-abc/basic.ics");
    await act(free, "cal-sync"); await free.waitForTimeout(250); await free.click('[data-cs-app="other"]'); await free.waitForTimeout(250);
    ok(/Work.*paused.*The free plan brings in one calendar/.test((await free.locator(".cl-step .csy-card").nth(1).textContent()).replace(/\s+/g, " ")), "free: a second calendar from a free month is paused");
    await age(free, 200); await free.evaluate(() => window.__sbProStudy.calsync.syncAll({quiet: true})); await free.waitForTimeout(300);
    ok(!(await free.evaluate(() => window.__reads)).includes("https://calendar.google.com/calendar/ical/me%40gmail.com/private-abc/basic.ics"), "free: a paused calendar isn't read");
    await free.click('[data-act="csy-link-first"][data-id="l0123456789"]'); await free.waitForTimeout(500);
    const fe = await fev();
    ok(fe.includes("Team meeting") && !fe.includes("Gym"), "free: Bring In This One Instead swaps which calendar comes in: " + fe.join(", "));
    ok(free.errs.length === 0, "no console errors (free): " + free.errs.join(" | "));
  } finally { await browser.close(); server.close(); }
  console.log(`\ncallink e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
