// Peer Review in the browser (99-peer-review.js), with two people: Connor asks Sam (and Jo) to review an essay and slides; Sam marks
// them up with every tool and sends a review; Connor sees the marks, replies, ticks one Done and turns the rest into to-dos.
// The server (supabase-peer-review.sql) is played by one in-memory stand-in in Node, shared by both browsers.
// node tests/peer-review.e2e.js [shots folder]   (screenshots go to tests-out/peer-review by default)
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const {stubInit} = require("./group-stub");
const csp = require("../scripts/csp");
const root = path.join(__dirname, "..");
const SHOTS = path.resolve(process.argv[2] || path.join(root, "tests-out", "peer-review"));
fs.mkdirSync(SHOTS, {recursive: true});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };

const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const ext = path.extname(f), mime = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".webmanifest": "application/manifest+json"};
  res.writeHead(200, {"content-type": mime[ext] || "application/octet-stream"});
  if (p === "/index.html" || /^\/bundle\/[^/]+\.js$/.test(p)) { res.end((/\.html$/.test(p) ? csp.apply : String)(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;"))); return; }
  fs.createReadStream(f).pipe(res);
});

/* The server, the way supabase-peer-review.sql answers */
const PEOPLE = {u1: ["Connor", "connor.p"], u2: ["Sam", "sam_lee"], u3: ["Jo", "jo.b"]};
const DB = {reviews: [], files: [], people: [], marks: [], blobs: {}};
const iso = () => new Date().toISOString();
function srv(me, op, a){
  a = a || {};
  const canRead = rid => { const r = DB.reviews.find(x => x.id === rid); return !!r && (r.owner_id === me || DB.people.some(p => p.review_id === rid && p.user_id === me && p.status !== "declined")); };
  const visible = (rid, author) => { const r = DB.reviews.find(x => x.id === rid); return canRead(rid) && (author === me || r.owner_id === me || r.open_marks || r.owner_id === author); };
  switch (op) {
    case "my_friends": return Object.keys(PEOPLE).filter(k => k !== me).map(k => ({user_id: k, status: "accepted", mine: true, via: "username", display_name: PEOPLE[k][0], username: PEOPLE[k][1], since: iso()}));
    case "create_peer_review": {
      const rid = a.p_id; DB.reviews.push({id: rid, owner_id: me, title: a.p_title, kind: a.p_kind, ask: a.p_ask, focus: a.p_focus, due: a.p_due, open_marks: a.p_open, status: "open", created_at: iso()});
      a.p_files.forEach((f, i) => { if (!f.path.startsWith(me + "/pr/" + rid + "/")) throw new Error("SB_BAD: That file isn't in this review's folder."); DB.files.push(Object.assign({review_id: rid, role: i ? "extra" : "main", position: i}, f)); });
      a.p_to.forEach(t => DB.people.push({review_id: rid, user_id: t, status: "invited", ratings: {}, works: "", improve: "", invited_at: iso(), sent_at: null}));
      return rid;
    }
    case "my_peer_reviews": return DB.reviews.filter(r => canRead(r.id)).reverse().map(r => ({
      id: r.id, mine: r.owner_id === me, title: r.title, kind: r.kind, ask: r.ask, focus: r.focus, due: r.due, open_marks: r.open_marks, status: r.status, created_at: r.created_at,
      owner_id: r.owner_id, owner_name: PEOPLE[r.owner_id][0], owner_username: PEOPLE[r.owner_id][1], my_status: (DB.people.find(p => p.review_id === r.id && p.user_id === me) || {}).status || null,
      people: DB.people.filter(p => p.review_id === r.id).map(p => ({user_id: p.user_id, name: PEOPLE[p.user_id][0], username: PEOPLE[p.user_id][1], status: p.status, ratings: r.owner_id === me || p.user_id === me ? p.ratings : {}, works: r.owner_id === me || p.user_id === me ? p.works : "", improve: r.owner_id === me || p.user_id === me ? p.improve : "", sent_at: p.sent_at})),
      files: DB.files.filter(f => f.review_id === r.id).map(f => ({id: f.id, name: f.name, mime: f.mime, size: f.size, path: f.path, role: f.role})),
      marks: DB.marks.filter(m => m.review_id === r.id && !m.deleted && visible(r.id, m.user_id)).length}));
    case "answer_peer_review": { const p = DB.people.find(x => x.review_id === a.p_review && x.user_id === me); if (!p) throw new Error("SB_GONE: That review isn't waiting any more."); p.status = a.p_accept ? (p.status === "done" ? "done" : "reviewing") : "declined"; return p.status; }
    case "submit_peer_review": { const p = DB.people.find(x => x.review_id === a.p_review && x.user_id === me); Object.assign(p, {status: "done", ratings: a.p_ratings, works: a.p_works, improve: a.p_improve, sent_at: iso()}); return null; }
    case "close_peer_review": { const r = DB.reviews.find(x => x.id === a.p_review); r.status = a.p_close ? "closed" : "open"; return null; }
    case "marks.list": return DB.marks.filter(m => m.review_id === a.rid && visible(a.rid, m.user_id));
    case "marks.insert": { if (a.row.user_id !== me || !canRead(a.row.review_id)) throw new Error("new row violates row-level security policy"); DB.marks.push(Object.assign({created_at: iso(), updated_at: iso()}, a.row)); return null; }
    case "marks.update": { const m = DB.marks.find(x => x.id === a.id); if (!m) return null; const r = DB.reviews.find(x => x.id === m.review_id); if (m.user_id !== me && r.owner_id !== me) return null; Object.assign(m, a.row, {updated_at: iso()}); return null; }
    case "upload": DB.blobs[a.path] = a.b64; return null;
    case "download": return DB.blobs[a.path] || null;
  }
  throw new Error("unknown " + op);
}

// In the page: the peer review calls go to the server above
function prInit(){
  const S = window.__sbGroupsStub, me = S.user.id, call = (op, a) => window.__prSrv(me, op, a).then(v => JSON.parse(v));
  const OPS = ["my_friends", "create_peer_review", "my_peer_reviews", "answer_peer_review", "submit_peer_review", "close_peer_review"];
  const rpc0 = S.client.rpc, from0 = S.client.from;
  S.client.rpc = (name, a) => OPS.includes(name) ? call(name, a || {}).then(r => r.err ? {error: {message: r.err}} : {data: r.ok}) : rpc0(name, a);
  S.client.from = t => {
    if (t !== "peer_review_marks") return from0(t);
    const st = {op: "select", f: {}, row: null};
    const run = () => (st.op === "select" ? call("marks.list", {rid: st.f.review_id}) : st.op === "insert" ? call("marks.insert", {row: st.row}) : call("marks.update", {id: st.f.id, row: st.row})).then(r => r.err ? {error: {message: r.err}} : {data: r.ok});
    const q = {select(){ return q; }, eq(c, v){ st.f[c] = v; return q; }, insert(r){ st.op = "insert"; st.row = r; return q; }, update(r){ st.op = "update"; st.row = r; return q; }, then(a, b){ return run().then(a, b); }};
    return q;
  };
  const b64 = async blob => { const u = new Uint8Array(await blob.arrayBuffer()); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  S.client.storage = {from: () => ({
    upload: async (p, blob) => { await call("upload", {path: p, b64: await b64(blob)}); return {error: null}; },
    download: async p => { const r = await call("download", {path: p}); if (!r.ok) return {error: {message: "Object not found"}}; const bin = atob(r.ok), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return {data: new Blob([u])}; },
    remove: async () => ({error: null})
  })};
  try { localStorage.setItem("studyboard:age:" + me, "ok"); } catch (e) {}
}

const ESSAY = `<html><body style="margin:72px 84px;font-family:Georgia,serif;color:#111;font-size:15px;line-height:1.75">
<p style="margin:0;font-size:13px">Connor P.<br>ENGL 102, Section 4<br>Prof. Alvarez<br>December 11</p>
<h1 style="text-align:center;font-size:20px;margin:26px 0 18px">Scrolling Past Midnight: How Social Media Steals Teen Sleep</h1>
<p style="text-indent:2.5em;margin:0">Most teenagers know they should sleep more, yet nearly three quarters of high school students get less than the recommended eight hours on a school night. Homework and early start times play a part, but a quieter cause sits on the nightstand. Social media apps are designed to be hard to put down, and for teens the hours they take come straight out of sleep. This essay argues that schools and families should treat late-night social media as a sleep problem, not just a screen-time problem.</p>
<p style="text-indent:2.5em;margin:0">First, the apps themselves are built to keep people scrolling. Infinite feeds, autoplay and streaks remove the natural stopping points that a book chapter or a TV episode once gave. A teen who opens an app "for five minutes" at 11 pm often looks up an hour later. Studies of adolescent phone use show that the later the last screen session, the later the time of falling asleep, and the effect is strongest for interactive apps rather than passive video.</p>
<p style="text-indent:2.5em;margin:0">Second, the light and the emotions matter as much as the minutes. Bright screens delay melatonin, the hormone that tells the body it is night. Social media adds something a film does not: comments, likes and group chats that keep the brain alert and, sometimes, anxious. Fear of missing out is real for teens, and it makes switching off feel like a social cost.</p>
<p style="text-indent:2.5em;margin:0">Some argue that teens simply need more self-control, and that the responsibility lies with them. But willpower is weakest at the end of a long day, and the apps are engineered by teams whose job is to win that contest. Expecting a sixteen-year-old to out-discipline a recommendation algorithm is not a fair fight.</p>
<p style="text-indent:2.5em;margin:0">The answer is not to ban phones but to change the default. Families can agree on a charging spot outside the bedroom. Schools can teach sleep as part of health class, with real data on how sleep affects grades and mood. And platforms can add, and turn on by default, a quiet mode for users under eighteen after 10 pm. When the easiest choice is also the healthy one, teens will make it more often.</p>
<p style="text-indent:2.5em;margin:0">Sleep is not a luxury for teenagers; it is when memory is stored and emotions are reset. If we want students who learn well and feel well, we have to give them back their nights.</p>
<h2 style="font-size:15px;margin:28px 0 6px">Works Cited</h2>
<p style="margin:0;padding-left:2.5em;text-indent:-2.5em">Carter, Ben, et al. "Association Between Portable Screen-Based Media Device Access or Use and Sleep Outcomes." <i>JAMA Pediatrics</i>, 2016.</p>
<p style="margin:0;padding-left:2.5em;text-indent:-2.5em">National Sleep Foundation. "Teens and Sleep." 2023.</p>
</body></html>`;

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const W = Number(process.env.PR_W || 1440), H = Number(process.env.PR_H || 900);
  try {
    const maker = await browser.newPage(); await maker.setContent(ESSAY); const pdf = await maker.pdf({format: "Letter"}); await maker.close();
    const pptx = fs.readFileSync(path.join(__dirname, "fixtures", "present-deck.pptx"));
    const PPTX_T = "application/vnd.openxmlformats-officedocument.presentationml.presentation";
    const seed = {v: 2, updated: 1, decks: [], notes: [], tasks: [], settings: {}, courses: [{id: "c1", name: "English Composition", code: "ENGL 102", color: "#C2417A"}],
      files: [{id: "f1", name: "Essay 2 - Social Media and Sleep.pdf", courseId: "c1", folderId: "other", kind: "file", taskIds: [], desc: "", url: "", created: Date.now() - 3e6, revs: [{assetId: "a-essay", name: "Essay 2.pdf", size: pdf.length, type: "application/pdf", at: 1}]},
              {id: "f2", name: "Essay 2 Presentation.pptx", courseId: "c1", folderId: "other", kind: "file", taskIds: [], desc: "", url: "", created: Date.now() - 4e6, revs: [{assetId: "a-slides", name: "Essay 2 Presentation.pptx", size: pptx.length, type: PPTX_T, at: 1}]}]};
    async function person(uid, withFiles){
      const ctx = await browser.newContext({viewport: {width: W, height: H}, deviceScaleFactor: 2, serviceWorkers: "block", acceptDownloads: true});
      await ctx.exposeFunction("__prSrv", (me, op, a) => { try { return JSON.stringify({ok: srv(me, op, a)}); } catch (e) { return JSON.stringify({err: e.message}); } });
      await ctx.addInitScript(() => { window.__SB_TEST = true; window.__SB_PEER_REVIEW = true; });
      await ctx.addInitScript(stubInit, {me: uid});
      await ctx.addInitScript(prInit);
      await ctx.addInitScript(([seed, on]) => { try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(on ? seed : Object.assign({}, seed, {files: []}))); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); } } catch (e) {} }, [seed, withFiles]);
      const page = await ctx.newPage(), errs = [];
      page.on("pageerror", e => errs.push("pageerror: " + e.message));
      page.on("console", m => {    if (m.type() === "error" && !/Failed to load resource|net::ERR|supabase-js|CORS/.test(m.text())) errs.push(m.text().slice(0, 200)); });
      await page.goto(base); await page.waitForSelector("#view", {state: "attached"}); await page.waitForFunction(() => window.__sbProStudy && window.SBPEER);
      await page.evaluate(() => { const T = window.__sbProStudy; Object.defineProperty(window, "state", {get: () => T.state(), configurable: true}); });
      if (withFiles) await page.evaluate(async ([a, b, t]) => {
        const db = await new Promise((ok, no) => { const r = indexedDB.open("studyboard-files", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => ok(r.result); r.onerror = no; });
        const put = (k, bytes, type) => new Promise(ok => { const blob = new Blob([new Uint8Array(bytes)], {type}); const tx = db.transaction("f", "readwrite"); tx.objectStore("f").put({blob, size: blob.size, type, at: Date.now()}, k); tx.oncomplete = ok; });
        await put("a-essay", a, "application/pdf"); await put("a-slides", b, t);
      }, [[...pdf], [...pptx], PPTX_T]);
      return {ctx, page, errs};
    }
    const act = (page, a, id) => page.evaluate(([a, id]) => { const b = document.createElement("button"); b.dataset.act = a; if (id) b.dataset.id = id; document.body.appendChild(b); b.click(); b.remove(); }, [a, id]);
    const shot = (page, name) => page.screenshot({path: path.join(SHOTS, name + ".png")});
    const txt = async (page, sel) => { const l = page.locator(sel).first(); return (await l.count()) ? (await l.innerText()).replace(/\s+/g, " ") : ""; };

    /* 1. Connor asks for feedback */
    const C = await person("u1", true);
    await C.page.waitForFunction(() => window.__sbSync); await C.page.evaluate(() => { const S = window.__sbSync; S.ui.tab = "files"; S.ui.fCourse = "c1"; S.ui.fFolder = ""; S.render(); });
    await C.page.waitForTimeout(800);
    ok(await C.page.locator('[data-act="prv-hub"]').count() >= 1, "Files has a Peer Review button");
    ok(await C.page.evaluate(() => window.SBPEER.canSend(state.files.f1) && window.SBPEER.canSend(state.files.f2)), "a PDF and a PowerPoint can be sent for review");
    await shot(C.page, "01-files");
    await act(C.page, "prv-ask", "f1"); await C.page.waitForSelector(".prv-ask-sheet"); await C.page.waitForTimeout(300);
    ok(/Paper or Essay/.test(await txt(C.page, ".prv-seg")) && await C.page.isChecked('input[name="kind"][value="paper"]'), "a PDF essay starts as a Paper");
    ok(/Thesis.*Evidence.*Citations/.test(await txt(C.page, "#prFocus")), "with the paper focus areas");
    await C.page.fill('textarea[name="ask"]', "Is my counterargument paragraph convincing? And does the intro hook you, or is it too slow?");
    await C.page.click('#prFocus [aria-label="Remove Grammar"]');
    await C.page.fill("#prFocusIn", "Conclusion"); await C.page.click("#prFocusGo");
    ok(/Conclusion/.test(await txt(C.page, "#prFocus")) && !/Grammar/.test(await txt(C.page, "#prFocus")), "focus areas can be removed and added");
    await C.page.selectOption("#prExtraPick", "f2");
    ok(/Presentation\.pptx/.test(await txt(C.page, "#prExtras")), "the slides go along as an extra file");
    const due = new Date(Date.now() + 4 * 864e5).toISOString().slice(0, 10);
    await C.page.fill('input[name="due"]', due);
    await C.page.check('input[name="to"][value="u2"]'); await C.page.check('input[name="to"][value="u3"]');
    await C.page.click("#prGo"); await C.page.waitForTimeout(200);
    ok(/own work/.test(await txt(C.page, "#prMsg")), "it asks you to confirm it's yours to share first");
    await C.page.check('input[name="mine"]');
    await C.page.evaluate(() => document.querySelector(".prv-ask-sheet .sheet-body").scrollTo(0, 0));
    await shot(C.page, "02-ask-sheet");
    await C.page.click("#prGo");
    await C.page.waitForFunction(() => !document.querySelector("dialog[open] .prv-ask-sheet"), null, {timeout: 15000});
    ok(DB.reviews.length === 1 && DB.files.length === 2 && DB.people.length === 2, "the review is made with two files and two reviewers");
    ok(Object.keys(DB.blobs).every(p => p.startsWith("u1/pr/" + DB.reviews[0].id + "/")) && Object.keys(DB.blobs).length === 2, "the files are uploaded to Connor's own review folder");
    const RID = DB.reviews[0].id;

    /* 2. Sam gets the request and marks it up */
    const Sm = await person("u2", false);
    // (the stand-in has no real sign-in, so the app may open its Sign In sheet first: close it, then look again)
    await Sm.page.waitForFunction(() => window.SBPEER.T.S.rows.length > 0, null, {timeout: 15000});
    await Sm.page.evaluate(() => { const d = document.querySelector("dialog#dlg"); if (d.open && !d.querySelector(".prv-from")) { d.close(); window.SBPEER.T.S.seen.clear(); window.SBPEER.T.S.at = 0; window.SBPEER.check(); } });
    await Sm.page.waitForSelector(".prv-from", {timeout: 12000}); await Sm.page.waitForTimeout(400);
    ok(/Connor asked you to review/.test(await txt(Sm.page, ".prv-from")), "Sam is offered the request when he opens Studyboard");
    ok(/counterargument/.test(await txt(Sm.page, ".prv-ask")), "... with Connor's note");
    await shot(Sm.page, "03-request");
    await Sm.page.click("#prYes");
    await Sm.page.waitForSelector(".prv-ws .prv-page canvas", {timeout: 20000}); await Sm.page.waitForTimeout(600);
    ok(DB.people.find(p => p.user_id === "u2").status === "reviewing", "Start Reviewing tells the server");
    ok(await Sm.page.locator(".prv-page").count() >= 1, "the essay is drawn as pages");
    // a point on page 1 as fractions, scrolled into view first (the page is taller than the window)
    let pg1 = null;
    const see = async (y0) => { await Sm.page.evaluate(y0 => { const box = document.querySelector("#prPages"), el = box.querySelector('.prv-page[data-p="1"]'); box.scrollTop = Math.max(0, el.offsetTop + y0 * el.clientHeight - box.clientHeight / 2); }, y0); await Sm.page.waitForTimeout(60); pg1 = await Sm.page.locator('.prv-page[data-p="1"]').boundingBox(); };
    const at = (x, y) => [pg1.x + x * pg1.width, pg1.y + y * pg1.height];
    const tool = t => Sm.page.click(`.prv-tool[data-tool="${t}"]`);
    const drag = async (a, b, steps) => { await see((a[1] + b[1]) / 2); await Sm.page.mouse.move(...at(...a)); await Sm.page.mouse.down(); await Sm.page.mouse.move(...at(...b), {steps: steps || 8}); await Sm.page.mouse.up(); };
    // a highlight with a comment, tagged
    await tool("hl"); await drag([0.115, 0.245], [0.88, 0.268]);
    await Sm.page.waitForSelector(".prv-pop .prv-cm");
    await Sm.page.fill(".prv-pop .prv-cm", "Strong hook! The \"three quarters\" stat grabs me right away. Can you cite where it's from?");
    await Sm.page.selectOption(".prv-pop .prv-tag", "Evidence");
    await shot(Sm.page, "04-highlight-comment");
    await Sm.page.click('.prv-pop [data-pp="save"]'); await Sm.page.waitForTimeout(300);
    // a comment pin
    await tool("note"); await see(0.545); await Sm.page.mouse.click(...at(0.9, 0.545));
    await Sm.page.fill(".prv-pop .prv-cm", "This counterargument is good, but answer it with evidence too, not just \"not a fair fight\".");
    await Sm.page.selectOption(".prv-pop .prv-tag", "Thesis"); await Sm.page.click('.prv-pop [data-pp="save"]'); await Sm.page.waitForTimeout(300);
    // underline, strike out, box, arrow, pen, text and stamps
    await tool("ul"); await drag([0.18, 0.365], [0.85, 0.37]); await Sm.page.waitForTimeout(150);
    await tool("so"); await drag([0.53, 0.426], [0.70, 0.43]); await Sm.page.waitForTimeout(150);
    await tool("box"); await drag([0.105, 0.735], [0.9, 0.85]);
    await Sm.page.waitForSelector(".prv-pop .prv-cm"); await Sm.page.fill(".prv-pop .prv-cm", "Love these three concrete fixes. Maybe make each its own short paragraph?");
    await Sm.page.selectOption(".prv-pop .prv-tag", "Structure"); await Sm.page.click('.prv-pop [data-pp="save"]'); await Sm.page.waitForTimeout(200);
    await Sm.page.click('.prv-col[data-col="red"]');
    await tool("arrow"); await drag([0.94, 0.62], [0.88, 0.585]); await Sm.page.waitForTimeout(150);
    await tool("ink"); await see(0.89); await Sm.page.mouse.move(...at(0.08, 0.86)); await Sm.page.mouse.down();
    for (let i = 0; i <= 24; i++) await Sm.page.mouse.move(...at(0.08 + 0.004 * Math.sin(i / 3), 0.86 + i * 0.0025)); await Sm.page.mouse.up(); await Sm.page.waitForTimeout(150);
    await tool("text"); await see(0.13); await Sm.page.mouse.click(...at(0.62, 0.13)); await Sm.page.waitForSelector(".prv-txt-in:focus"); await Sm.page.keyboard.type("Great title!"); await Sm.page.keyboard.press("Enter"); await Sm.page.waitForTimeout(150);
    await tool("stamp"); await Sm.page.selectOption("#prStamp", "cite"); await Sm.page.click('.prv-col[data-col="purple"]'); await see(0.9); await Sm.page.mouse.click(...at(0.12, 0.93)); await Sm.page.waitForTimeout(150);
    await Sm.page.selectOption("#prStamp", "good"); await Sm.page.click('.prv-col[data-col="green"]'); await see(0.9); await Sm.page.mouse.click(...at(0.78, 0.89)); await Sm.page.waitForTimeout(300);
    await Sm.page.waitForTimeout(500);
    const mine = DB.marks.filter(m => m.user_id === "u2");
    ok(["hl", "note", "ul", "so", "box", "arrow", "ink", "text", "stamp"].every(k => mine.some(m => m.kind === k)), "every tool makes a mark that reaches the server");
    ok(mine.find(m => m.kind === "hl").body.tag === "Evidence" && /cite/.test(mine.find(m => m.kind === "hl").body.cm), "the highlight keeps its comment and focus area");
    ok(await Sm.page.locator(".prv-page .prv-pin").count() >= 3, "commented marks get numbered pins");
    // undo and redo
    const before = await Sm.page.locator(".prv-stamp").count();
    await Sm.page.click('[data-pr="undo"]'); await Sm.page.waitForTimeout(300);
    ok(await Sm.page.locator(".prv-stamp").count() === before - 1 && DB.marks.find(m => m.kind === "stamp" && m.body.st === "good").deleted, "Undo removes the last stamp everywhere");
    await Sm.page.click('[data-pr="redo"]'); await Sm.page.waitForTimeout(300);
    ok(await Sm.page.locator(".prv-stamp").count() === before && !DB.marks.find(m => m.kind === "stamp" && m.body.st === "good").deleted, "... and Redo puts it back");
    await tool("select");
    await Sm.page.evaluate(() => document.querySelector("#prPages").scrollTo(0, 0));
    await shot(Sm.page, "05-reviewer-markup");
    // the slides
    await Sm.page.click('.prv-tab:has-text("Presentation")'); await Sm.page.waitForSelector('.prv-page .prv-ofc', {timeout: 15000}); await Sm.page.waitForTimeout(700);
    ok(await Sm.page.locator(".prv-page").count() === 6, "the PowerPoint is drawn as 6 slides");
    const s1 = await Sm.page.locator('.prv-page[data-p="2"]').boundingBox();
    await Sm.page.evaluate(() => { const box = document.querySelector("#prPages"), el = box.querySelector('.prv-page[data-p="2"]'); box.scrollTop = el.offsetTop - 20; }); await Sm.page.waitForTimeout(400);
    const s2 = await Sm.page.locator('.prv-page[data-p="2"]').boundingBox();
    await Sm.page.click('.prv-tool[data-tool="note"]'); await Sm.page.mouse.click(s2.x + 0.8 * s2.width, s2.y + 0.3 * s2.height);
    await Sm.page.fill(".prv-pop .prv-cm", "Too much text on this slide. Try one big number and say the rest out loud.");
    await Sm.page.selectOption(".prv-pop .prv-tag", "Clarity"); await Sm.page.click('.prv-pop [data-pp="save"]'); await Sm.page.waitForTimeout(200);
    await Sm.page.click('.prv-tool[data-tool="stamp"]'); await Sm.page.selectOption("#prStamp", "star"); await Sm.page.click('.prv-col[data-col="orange"]'); await Sm.page.mouse.click(s2.x + 0.62 * s2.width, s2.y + 0.12 * s2.height); await Sm.page.waitForTimeout(300);
    ok(s1 && DB.marks.some(m => m.user_id === "u2" && m.file_id === DB.files[1].id && m.page === 2), "marks on a slide are kept with that file and slide");
    await Sm.page.click('.prv-tool[data-tool="select"]');
    await shot(Sm.page, "06-reviewer-slides");
    // Finish: a word on each focus area, then send
    await Sm.page.click('[data-side="finish"]'); await Sm.page.waitForSelector("#prWorks");
    await Sm.page.click('[data-pr="submit"]'); await Sm.page.waitForTimeout(100);
    ok(/Give a word on/.test(await txt(Sm.page, "#prSubMsg")), "Send Review asks for a word on each focus area first");
    for (const [f, v] of [["Thesis", "strong"], ["Evidence", "work"], ["Structure", "okay"], ["Clarity", "strong"], ["Citations", "work"], ["Conclusion", "strong"]]) await Sm.page.click(`[data-rate="${f}"][data-v="${v}"]`);
    await Sm.page.fill("#prWorks", "Your thesis is clear and the voice is great. The ending line about giving teens back their nights really lands.");
    await Sm.page.fill("#prImprove", "Back up the big claims with sources (the stat in the intro, the melatonin point). And answer the self-control argument with evidence.");
    await shot(Sm.page, "07-reviewer-finish");
    await Sm.page.click('[data-pr="submit"]'); await Sm.page.waitForTimeout(500);
    const sp = DB.people.find(p => p.user_id === "u2");
    ok(sp.status === "done" && sp.ratings.Evidence === "work" && /thesis is clear/.test(sp.works), "the review is sent with ratings and both notes");
    ok(/You sent your review/.test(await txt(Sm.page, ".prv-sent")), "Sam sees it's sent");

    /* Jo reviewed too (straight into the server, for a second colour) */
    const fid0 = DB.files[0].id, t0 = Date.now();
    const jo = (id, kind, page, body) => DB.marks.push({id, review_id: RID, file_id: fid0, user_id: "u3", author_name: "Jo", kind, page, body, resolved: false, deleted: false, created_at: new Date(t0).toISOString(), updated_at: new Date(t0).toISOString()});
    jo("mk_jo_0001", "hl", 1, {r: [[0.115, 0.468, 0.78, 0.022]], c: "blue", cm: "This sentence is doing a lot. Split it in two?", tag: "Clarity"});
    jo("mk_jo_0002", "note", 1, {r: [[0.5, 0.2]], cm: "Title is catchy, but maybe say \"teens'\" sleep?", tag: "Thesis"});
    jo("mk_jo_0003", "stamp", 1, {r: [[0.66, 0.955]], st: "cite", c: "purple"});
    Object.assign(DB.people.find(p => p.user_id === "u3"), {status: "done", ratings: {Thesis: "strong", Evidence: "okay", Structure: "okay", Clarity: "okay", Citations: "work", Conclusion: "strong"}, works: "Really readable. The solutions paragraph is the best part.", improve: "Works Cited needs more than two sources, and add page numbers.", sent_at: new Date().toISOString()});

    /* 3. Connor reads the feedback */
    await act(C.page, "prv-hub"); await C.page.waitForSelector(".prv-hub .prv-card", {timeout: 8000}); await C.page.waitForTimeout(400);
    ok(/2 of 2 reviewed/.test(await txt(C.page, ".prv-hub .prv-card")), "Peer Review lists Connor's review as 2 of 2 reviewed");
    await shot(C.page, "08-hub");
    await C.page.click(".prv-hub .prv-card");
    await C.page.waitForSelector(".prv-ws .prv-page canvas", {timeout: 20000}); await C.page.waitForTimeout(900);
    ok(await C.page.locator(".prv-whochip").count() === 3, "chips for Connor, Sam and Jo");
    ok(await C.page.locator('.prv-page[data-p="1"] .prv-pin').count() >= 4, "Connor sees both reviewers' comment pins");
    await C.page.click('[data-side="comments"]'); await C.page.waitForTimeout(200);
    ok(await C.page.locator(".prv-thr > li").count() >= 6, "the Comments list has every comment and stamp");
    await shot(C.page, "09-writer-view");
    // reply and tick Done
    await C.page.click('.prv-thr-b:has-text("Strong hook")'); await C.page.waitForSelector(".prv-pop .prv-rep"); await C.page.waitForTimeout(300);
    await C.page.fill(".prv-pop .prv-rep", "Thanks! It's from the CDC's 2023 survey. Adding the citation now.");
    await C.page.click('.prv-pop [data-pp="reply"]'); await C.page.waitForTimeout(400);
    ok(DB.marks.some(m => m.user_id === "u1" && m.body.re && /CDC/.test(m.body.cm)), "Connor's reply is saved as a reply");
    ok(/CDC/.test(await txt(C.page, ".prv-pop .prv-reps")), "... and shows under the comment");
    await shot(C.page, "10-writer-reply");
    await C.page.click('.prv-pop [data-pp="res"]'); await C.page.waitForTimeout(300);
    ok(DB.marks.find(m => m.kind === "hl" && m.user_id === "u2").resolved, "Done ticks the comment off");
    // hide a reviewer
    await C.page.click('.prv-whochip:has-text("Jo")'); await C.page.waitForTimeout(200);
    ok(!(await C.page.locator('[data-id="mk_jo_0001"]').count()), "hiding Jo hides her marks");
    await C.page.click('.prv-whochip:has-text("Jo")'); await C.page.waitForTimeout(200);
    // the reviews
    await C.page.click('[data-side="finish"]'); await C.page.waitForSelector(".prv-rv"); await C.page.waitForTimeout(300);
    ok(/Sam.*What works.*thesis is clear/.test(await txt(C.page, "#prSide")) && /Jo/.test(await txt(C.page, "#prSide")), "Reviews shows Sam's and Jo's reviews");
    ok(await C.page.locator(".prv-tallies li").count() === 6, "and how each focus area landed");
    await shot(C.page, "11-writer-reviews");
    // to-dos
    await C.page.click('[data-pr="todos"]'); await C.page.waitForSelector(".prv-todo"); await C.page.waitForTimeout(200);
    const nTodo = await C.page.locator(".prv-todo li").count();
    ok(nTodo >= 5 && !/Strong hook/.test(await txt(C.page, ".prv-todo")), "Make To-Dos lists the open comments (not the one ticked Done)");
    await shot(C.page, "12-writer-todos");
    const t0n = await C.page.evaluate(() => Object.keys(state.tasks).length);
    await C.page.click("dialog[open] [data-submit]"); await C.page.waitForTimeout(600);
    ok(await C.page.evaluate(() => Object.values(state.tasks).filter(t => t.courseId === "c1").length) - t0n === nTodo, "each one becomes a to-do in ENGL 102");
    // download the marked-up PDF
    await C.page.waitForSelector(".prv-ws .prv-page canvas", {timeout: 20000}); await C.page.waitForTimeout(500);
    const [dl] = await Promise.all([C.page.waitForEvent("download", {timeout: 20000}), C.page.click('[data-pr="pdf"]')]);
    const out = path.join(SHOTS, "marked-up.pdf"); await dl.saveAs(out);
    ok(fs.statSync(out).size > pdf.length && /feedback\)\.pdf$/.test(dl.suggestedFilename()), "Download Marked-Up makes a PDF with the marks and a feedback page");
    // render its pages, to look at
    const viewer = await browser.newPage({viewport: {width: 820, height: 1060}});
    await viewer.goto(base); await viewer.waitForFunction(() => window.__sbProStudy);
    const pngs = await viewer.evaluate(async bytes => {
      await import(new URL("vendor/pdfjs/pdf.min.mjs", document.baseURI).href).catch(() => null);
      const lib = window.pdfjsLib || (await import(new URL("vendor/pdfjs/pdf.min.mjs", document.baseURI).href)); lib.GlobalWorkerOptions.workerSrc = new URL("vendor/pdfjs/pdf.worker.min.mjs", document.baseURI).href;
      const doc = await lib.getDocument({data: new Uint8Array(bytes)}).promise, outs = [];
      for (const i of [1, doc.numPages]) { const p = await doc.getPage(i), vp = p.getViewport({scale: 1.6}), c = document.createElement("canvas"); c.width = vp.width; c.height = vp.height; await p.render({canvasContext: c.getContext("2d"), viewport: vp}).promise; outs.push(c.toDataURL("image/png")); }
      return outs;
    }, [...fs.readFileSync(out)]).catch(e => { console.log("(pdf preview skipped: " + e.message + ")"); return []; });
    pngs.forEach((d, i) => fs.writeFileSync(path.join(SHOTS, `13-marked-up-pdf-${i ? "feedback" : "page1"}.png`), Buffer.from(d.split(",")[1], "base64")));
    await viewer.close();

    ok(!C.errs.length, "no errors for Connor: " + C.errs.join(" | "));
    ok(!Sm.errs.length, "no errors for Sam: " + Sm.errs.join(" | "));
    console.log(`\n${n} checks passed. Screenshots in ${SHOTS}`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
