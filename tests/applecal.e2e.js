// node tests/applecal.e2e.js
// Two-way sync with Apple Calendar (iPhone and iPad app) in the browser, with a stand-in for StudyboardCalendar.swift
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
    const page = await open(await mkCtx(SEED(), false, true));

    const FAKE = () => {
      const now = Date.now(), dayMs = 86400000, t0 = new Date(); t0.setHours(14, 0, 0, 0);
      const cal = window.__cal = {access: "notDetermined", grant: "full", cals: [
          {id: "home", name: "Home", source: "iCloud", sourceType: "calDAV", type: "calDAV", writable: true, primary: true},
          {id: "work", name: "Work", source: "student@gmail.com", sourceType: "calDAV", type: "calDAV", writable: true, primary: false},
          {id: "hol", name: "US Holidays", source: "Other", sourceType: "subscribed", type: "subscription", writable: false, primary: false}],
        ev: [{id: "e1", ext: "x1", cal: "home", title: "Shift at the cafe", where: "Main St", allDay: false, s: "T" + (t0.getTime() + dayMs), e: "T" + (t0.getTime() + dayMs + 3 * 3600000), free: false},
             {id: "e2", ext: "x2", cal: "hol", title: "Some Holiday", allDay: true, s: "D2030-01-01", e: "D2030-01-02", free: false},
             {id: "e3", ext: "x3", cal: "work", title: "Team meeting", allDay: false, s: "T" + (t0.getTime() + 2 * dayMs), e: "T" + (t0.getTime() + 2 * dayMs + 3600000), free: false}],
        n: 10, writes: [], removed: []};
      const nx = d => { const x = new Date(d + "T12:00"); x.setDate(x.getDate() + 1); const p = v => String(v).padStart(2, "0"); return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`; };
      const toEv = o => ({title: o.title, where: o.where, allDay: o.allDay, free: !o.busy, s: o.allDay ? "D" + o.date : "T" + o.sMs, e: o.allDay ? "D" + nx(o.endDate || o.date) : "T" + o.eMs});
      const inRange = (e, from, to) => { const s = e.s[0] === "T" ? +e.s.slice(1) : Date.parse(e.s.slice(1) + "T00:00"); return s < to && s >= from - 2 * dayMs; };
      window.__sbProStudy.calsync.AP.plugin = {
        access: async () => ({access: cal.access}),
        requestAccess: async () => { cal.access = cal.grant; return {access: cal.access}; },
        openSettings: async () => { cal.settings = (cal.settings || 0) + 1; return {}; },
        calendars: async () => ({calendars: cal.cals}),
        ensureCalendar: async ({id}) => { let c = cal.cals.find(x => x.name === "Studyboard"); if (!c) { c = {id: "sb", name: "Studyboard", source: "iCloud", sourceType: "calDAV", type: "calDAV", writable: true}; cal.cals.push(c); } return {id: c.id, made: true}; },
        events: async ({calendars, from, to, ids}) => (cal.reads = (cal.reads || 0) + 1, {events: cal.ev.filter(e => calendars.includes(e.cal) && (inRange(e, from, to) || (ids || []).includes(e.id)))}),
        write: async ({calendar, ops}) => { cal.writes.push(ops); return {results: ops.map(o => {
          if (o.op === "create") { const id = "w" + cal.n++; cal.ev.push(Object.assign({id, ext: "x" + id, cal: calendar, key: o.k}, toEv(o))); return {k: o.k, op: o.op, id, ok: true}; }
          const i = cal.ev.findIndex(e => e.id === o.id);
          if (o.op === "update") { if (i >= 0) Object.assign(cal.ev[i], toEv(o)); return {k: o.k, op: o.op, id: o.id, ok: i >= 0}; }
          if (i >= 0) cal.ev.splice(i, 1); return {k: o.k, op: o.op, id: o.id, ok: true}; })}; },
        removeCalendar: async ({id}) => { cal.removed.push(id); cal.ev = cal.ev.filter(e => e.cal !== id); cal.cals = cal.cals.filter(c => c.id !== id); return {ok: true}; }
      };
    };
    await page.evaluate(FAKE);
    await act(page, "cal-sync"); await page.waitForTimeout(300);
    const picks = await page.locator('#csPane .cs-pick b').allTextContents();
    ok(picks[0] === "Apple Calendar" && picks.includes("School, work or another calendar") && picks.filter(p => p === "Apple Calendar").length === 1, "Apple Calendar first in Where's your calendar?: " + picks.join(", "));
    await page.click('[data-cs-prov="apple"]'); await page.waitForTimeout(500);
    const paneTxt = await page.locator("#csPane").textContent();
    ok(/Connect Apple Calendar/.test(paneTxt) && !/Sign In First/.test(paneTxt) && /Google Calendar or Outlook\?/.test(paneTxt), "signed out, the Apple card shows, with sign in only for Google and Outlook");
    await page.click('[data-act="csy-apple-on"]');
    await page.waitForFunction(() => window.__sbProStudy.calsync.aState().at, null, {timeout: 5000}); await page.waitForTimeout(400);
    const r1 = await page.evaluate(() => ({w: window.__cal.writes, sb: window.__cal.ev.filter(e => e.cal === "sb"), st: window.__sbProStudy.calsync.aState()}));
    ok(r1.sb.length > 3 && r1.sb.some(e => /Lab report/.test(e.title)) && r1.st.on && r1.st.calId === "sb", "connecting writes deadlines and classes into the Studyboard calendar: " + r1.sb.length);
    const busy = await page.evaluate(() => Object.values(state.events).filter(e => e.src === "applecal").map(e => e.title));
    ok(busy.includes("Shift at the cafe") && busy.includes("Team meeting") && !busy.includes("Some Holiday") && !busy.some(t => /Lab report/.test(t)), "own events come in from every calendar, holidays off, Studyboard's own left out: " + busy.join(", "));
    const p2 = await page.locator("#csPane").textContent();
    ok(/Synced (just now|\d+ min ago) · \d+ items in the Studyboard calendar/.test(p2), "the card says it synced: " + (p2.match(/Synced[^·]*·[^.]*calendar/) || [""])[0]);
    ok(await page.locator('input[name="csyCal"][data-p="apple"]').count() === 3 && await page.locator('input[data-cal="hol"]:checked').count() === 0 && await page.locator('input[data-cal="home"]:checked').count() === 1, "the calendar picker lists Home, Work and Holidays (off)");
    ok(/Found \d+ busy blocks? this week in your Apple Calendar/.test(p2), "found line names Apple Calendar");
    // no-op second sync
    const nW = await page.evaluate(() => window.__cal.writes.length);
    await page.evaluate(() => window.__sbProStudy.calsync.syncAll({provider: "apple", quiet: true})); await page.waitForTimeout(400);
    ok(await page.evaluate(() => window.__cal.writes.length) === nW, "a second sync writes nothing");
    // move the lab report in Calendar
    const moved = await page.evaluate(() => { const e = window.__cal.ev.find(e => e.cal === "sb" && /Lab report/.test(e.title)); const d = new Date(); d.setDate(d.getDate() + 9); const p = x => String(x).padStart(2, "0"); const iso = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; const d2 = new Date(d); d2.setDate(d2.getDate() + 1); e.s = "D" + iso; e.e = `D${d2.getFullYear()}-${p(d2.getMonth() + 1)}-${p(d2.getDate())}`; return iso; });
    await page.evaluate(() => window.__sbProStudy.calsync.syncAll({provider: "apple", quiet: true})); await page.waitForTimeout(500);
    ok(await page.evaluate(() => Object.values(state.tasks).find(t => t.id === "t1").due) === moved, "moving the deadline in Apple Calendar moves it in Studyboard");
    // a hidden calendar: turn Work off
    await page.click('input[data-cal="work"]'); await page.waitForTimeout(100);
    await page.evaluate(() => window.__sbProStudy.calsync.syncAll({provider: "apple", quiet: true})); await page.waitForTimeout(400);
    ok(!(await page.evaluate(() => Object.values(state.events).filter(e => e.src === "applecal").map(e => e.title))).includes("Team meeting"), "turning Work off takes its events off the Schedule");
    // access taken away
    await page.evaluate(() => { window.__cal.access = "denied"; });
    await page.evaluate(() => window.__sbProStudy.calsync.syncAll({provider: "apple", quiet: true})); await page.waitForTimeout(300);
    ok(/isn't allowed to use your calendars/.test(await page.locator("#csPane").textContent()), "access turned off: it says so");
    await page.click('[data-act="csy-apple-settings"]'); await page.waitForTimeout(100);
    ok(await page.evaluate(() => window.__cal.settings) === 1, "Open Settings asks the plugin");
    await page.evaluate(() => { window.__cal.access = "full"; });
    await page.evaluate(() => window.__sbProStudy.calsync.syncAll({provider: "apple", quiet: true})); await page.waitForTimeout(300);
    // disconnect and delete
    await page.click('[data-act="csy-ask-off"][data-id="apple"]'); await page.waitForTimeout(100);
    await page.click('[data-act="csy-off"][data-id="apple"][data-remove="1"]'); await page.waitForTimeout(400);
    const after = await page.evaluate(() => ({rm: window.__cal.removed, busy: Object.values(state.events).filter(e => e.src === "applecal").length, on: window.__sbProStudy.calsync.aState().on}));
    ok(after.rm.join() === "sb" && after.busy === 0 && !after.on && /Connect Apple Calendar/.test(await page.locator("#csPane").textContent()), "disconnect and delete removes the calendar and its events: " + JSON.stringify(after));
    // denied at connect
    await page.evaluate(() => { window.__cal.access = "notDetermined"; window.__cal.grant = "denied"; });
    await page.click('[data-act="csy-apple-on"]'); await page.waitForTimeout(300);
    ok(/isn't allowed to use your calendars/.test(await page.locator("#csPane").textContent()) && !(await page.evaluate(() => window.__sbProStudy.calsync.aState().on)), "denied at connect: it says so, stays off");
    ok(page.errs.length === 0, "no console errors: " + page.errs.join(" | "));

    /* The free plan on an iPhone: one calendar comes in, read-only; both ways is Pro */
    const free = await open(await mkCtx(SEED(), true));
    await free.evaluate(FAKE);
    await act(free, "cal-sync"); await free.waitForTimeout(300);
    const ap = free.locator('.cs-pick[data-cs-prov="apple"]');
    ok(await ap.locator(".pro-badge").count() === 0 && /One calendar free; every calendar, both ways, with Pro\./.test(await ap.textContent()) && await free.locator('.cs-pick[data-cs-prov="google"] .pro-badge').count() === 1, "free: Apple Calendar says one calendar is free; Google is PRO");
    await ap.click(); await free.waitForTimeout(400);
    let ft = await free.locator("#csPane").textContent();
    ok(/One calendar on this iPhone comes in free/.test(ft) && /Both Ways With Studyboard Pro/.test(ft) && await free.locator('[data-csy-go]').count() === 0, "free: the Apple card, what Pro adds, and no Google or Outlook connect");
    await free.click('[data-act="csy-apple-on"]');
    await free.waitForFunction(() => window.__sbProStudy.calsync.aState().at, null, {timeout: 5000}); await free.waitForTimeout(400);
    const fr = await free.evaluate(() => ({w: window.__cal.writes.length, sb: window.__cal.cals.some(c => c.name === "Studyboard"), ev: Object.values(state.events).filter(e => e.src === "applecal").map(e => e.title)}));
    ok(fr.w === 0 && !fr.sb, "free: nothing is written to Calendar, and no Studyboard calendar is made");
    ok(fr.ev.includes("Shift at the cafe") && !fr.ev.includes("Team meeting"), "free: only the main calendar comes in: " + fr.ev.join(", "));
    ft = await free.locator("#csPane").textContent();
    ok(/“Home” comes in/.test(ft) && await free.locator('input[name="csyCalOne"]').count() === 3 && await free.locator('input[name="csyCalOne"][data-cal="home"]:checked').count() === 1, "free: the card names it, and the student can pick which one");
    await free.check('input[name="csyCalOne"][data-cal="work"]'); await free.waitForTimeout(500);
    const fe2 = await free.evaluate(() => Object.values(state.events).filter(e => e.src === "applecal").map(e => e.title));
    ok(fe2.includes("Team meeting") && !fe2.includes("Shift at the cafe"), "free: picking Work brings it in instead");
    const r0 = await free.evaluate(() => window.__cal.reads);
    await free.evaluate(() => window.__sbProStudy.calsync.syncAll({quiet: true})); await free.waitForTimeout(200);
    ok(await free.evaluate(() => window.__cal.reads) === r0, "free: not read again straight away (a few times a day)");
    await free.click('[data-act="csy-ask-off"][data-id="apple"]'); await free.waitForTimeout(100);
    ok(await free.locator('[data-act="csy-off"][data-remove="1"]').count() === 0 && await free.locator('[data-act="csy-off"][data-id="apple"]').count() === 1, "free: Disconnect only (there's no Studyboard calendar to delete)");
    await free.click('[data-act="csy-off"][data-id="apple"]'); await free.waitForTimeout(300);
    ok(await free.evaluate(() => Object.values(state.events).filter(e => e.src === "applecal").length) === 0, "free: disconnecting takes its events off");
    ok(free.errs.length === 0, "no console errors (free): " + free.errs.join(" | "));
  } finally { await browser.close(); server.close(); }
  console.log(`\napple e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
