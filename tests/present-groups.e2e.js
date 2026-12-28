// node tests/present-groups.e2e.js: presentation practice with a group project. Two members (two browsers) share one group,
// stood in for here by a small in-memory server (group_items with kinds pres, presrun and preslive). Maya links a presentation to
// a task, shares it with the group (speakers from the members; a free group, so no slides upload), practices her part; Sam adds
// his own copy and gets the plan and speakers, sees Maya's progress; Maya leads a live rehearsal over the real encrypted channel,
// Sam joins and moves the slides from his device, and both get the run; Today's Plan and the task sheet offer the practice.
const {chromium, executablePath} = require("./pw");
const path = require("path"), fs = require("fs"), http = require("http");
const ROOT = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let f; try { f = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname)); } catch (e) { res.writeHead(400); res.end(); return; }
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
const FX = path.join(__dirname, "fixtures"), OUT = require("os").tmpdir() + "/sbpgroup";
const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) process.exitCode = 1; };
const iso = d => { const x = new Date(); x.setDate(x.getDate() + d); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
const SEED = {v: 2, updated: 1, tasks: [{id: "t1", title: "Final Presentation", courseId: "c1", due: iso(2), status: "todo", est: 2, created: 1}], files: [], notes: [], events: [], decks: [], settings: {},
  courses: [{id: "c1", name: "Composition", code: "ENGL 102", color: "#7A4FD6"}]};
const USERS = {u1: "Maya", u2: "Sam"};
const FILES = new Map();
const DB = {groups: [{id: "g1", name: "Sleep Project", kind: "project"}], items: [], n: 0};
function db(user, q){
  const now = new Date(Date.now() + (DB.n++)).toISOString();
  if (q.table === "study_groups") return {data: DB.groups, error: null};
  let rows = DB.items;
  const match = r => (q.f || []).every(([op, k, v]) => op === "eq" ? r[k] === v : op === "in" ? v.includes(r[k]) : op === "gte" ? String(r[k] || "") >= v : true);
  if (q.op === "select") { rows = rows.filter(match).sort((a, b) => b.updated_at.localeCompare(a.updated_at)); return {data: q.single ? rows[0] || null : rows, error: null}; }
  if (q.op === "insert") { const r = Object.assign({id: "i" + (DB.n++), user_id: user, author_name: USERS[user], created_at: now, updated_at: now}, q.body); DB.items.push(r); return {data: q.single ? r : [r], error: null}; }
  if (q.op === "update") { const hit = rows.filter(match).filter(r => r.user_id === user); hit.forEach(r => Object.assign(r, q.body, {updated_at: now})); return {data: q.single ? hit[0] || null : hit, error: null}; }
  return {data: null, error: {message: "unsupported"}};
}
// in the page: a stand-in for the Supabase client and the group's members
const FAKE = me => {
  window.__SB_TEST = true; window.__me = me;
  // the companion's unlock celebrations aren't what this test is about: clear them as they appear
  new MutationObserver(() => document.querySelectorAll(".cpu").forEach(x => { try { x.hidePopover(); } catch (e) {} x.remove(); })).observe(document, {childList: true, subtree: true});
  localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1");
  const B = (table) => { const q = {table, op: "select", f: []}; const o = {
    select(){ return o; }, insert(b){ q.op = "insert"; q.body = b; return o; }, update(b){ q.op = "update"; q.body = b; return o; },
    eq(k, v){ q.f.push(["eq", k, v]); return o; }, in(k, v){ q.f.push(["in", k, v]); return o; }, gte(k, v){ q.f.push(["gte", k, v]); return o; }, order(){ return o; }, limit(){ return o; }, single(){ q.single = true; return o; },
    then(res, rej){ return window.__db(JSON.stringify(q)).then(x => JSON.parse(x)).then(res, rej); }}; return o; };
  // file storage: the slides are refused (a free group); rehearsal recordings are kept, shared between the two people
  const b64 = async blob => { const u = new Uint8Array(await blob.arrayBuffer()); let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
  window.__fakeCli = {from: B, storage: {from: () => ({
    upload: async (path, blob, o) => /\/rec-/.test(path) ? (await window.__file("put", path, await b64(blob), (o && o.contentType) || blob.type || ""), {data: {path}, error: null}) : ({error: {message: "SB_GROUP_PRO: uploads need a Pro group"}}),
    download: async path => { const f = await window.__file("get", path); if (!f) return {data: null, error: {message: "Object not found", statusCode: "404"}}; return {data: new Blob([Uint8Array.from(atob(f.d), c => c.charCodeAt(0))], {type: f.t}), error: null}; },
    remove: async paths => { for (const x of paths) await window.__file("del", x); return {data: [], error: null}; }})}};
  window.__installFake = () => Object.assign(window.SBGROUPS.share, {online: () => true, cli: () => window.__fakeCli, myId: () => window.__me, myName: () => ({u1: "Maya", u2: "Sam"})[window.__me],
    loadMembers: async () => true, members: () => [{id: "u1", name: "Maya", color: "#E07A2E"}, {id: "u2", name: "Sam", color: "#1E9E74"}].concat(window.__priya ? [{id: "u3", name: "Priya", color: "#2F6FE4"}] : []), avatar: () => "", matchCourse: () => "c1"});
};
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;
  const b = await chromium.launch({executablePath, args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"]});
  const errs = [];
  const PAGES = [];
  async function person(me){
    const ctx = await b.newContext({viewport: {width: 1280, height: 800}, serviceWorkers: "block", permissions: ["microphone"]});
    await ctx.exposeFunction("__db", s => JSON.stringify(db(me, JSON.parse(s))));
    // each person may only write in their own folder, as the real storage rules say
    await ctx.exposeFunction("__file", (op, path, d, t) => { if (op === "put") { if (!path.startsWith(me + "/")) throw new Error("not your folder"); FILES.set(path, {d, t}); return null; } if (op === "del") { if (path.startsWith(me + "/")) FILES.delete(path); return null; } return FILES.get(path) || null; });
    await ctx.addInitScript(FAKE, me);
    // the live rehearsal's realtime channel: relayed between the two people here, since a websocket may not reach the server from a test box
    await ctx.exposeFunction("__rtSend", (name, ev, payload) => { PAGES.forEach(q => { if (q.me !== me) q.p.evaluate(a => window.__rtRecv && window.__rtRecv(a[0], a[1], a[2]), [name, ev, payload]).catch(() => {}); }); });
    await ctx.addInitScript(() => {
      const chans = new Map();
      window.__rtRecv = (name, ev, payload) => { const c = chans.get(name); if (c) (c.h[ev] || []).forEach(f => f({payload})); };
      const fake = () => ({channel: name => { const c = {h: {}, on: (t, f, cb) => { (c.h[f.event] = c.h[f.event] || []).push(cb); return c; },
        subscribe: cb => { chans.set(name, c); setTimeout(() => cb && cb("SUBSCRIBED"), 50); return c; }, send: m => { window.__rtSend(name, m.event, m.payload); return Promise.resolve("ok"); }}; return c; },
        removeChannel: c => { chans.forEach((v, k) => { if (v === c) chans.delete(k); }); }});
      let lib; Object.defineProperty(window, "supabase", {configurable: true, get: () => lib, set: v => { lib = v && Object.assign({}, v, {createClient: (u, k, o) => (o && o.auth && o.auth.storageKey === "sb-present-rt") ? fake() : v.createClient(u, k, o)}); }});
    });
    await ctx.addInitScript(s => { if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(s)); }, SEED);
    const p = await ctx.newPage(); PAGES.push({me, p});
    p.on("pageerror", e => errs.push(me + ": " + e.message)); p.on("console", m => { if (m.type() === "error" && !/Failed to load resource|WebSocket|realtime|supabase/i.test(m.text())) errs.push(me + ": " + m.text()); });
    await p.goto("http://127.0.0.1:" + port + "/index.html");
    await p.waitForFunction(() => window.__sbSync && window.SBPRESENT && window.SBGROUPS && window.SBGROUPS.share && document.readyState === "complete", null, {timeout: 20000});
    await p.evaluate(() => { window.__installFake(); window.__sbPlanObj().isPro = () => true; }); await p.waitForTimeout(600);
    return p;
  }
  const goPresent = async p => { await p.evaluate(() => { const S = window.__sbSync; if (document.querySelector("dialog[open]")) document.querySelector("dialog[open]").close(); S.ui.tab = "flashcards"; S.ui.rvView = "present"; S.render(); }); await p.waitForTimeout(500); };
  const A = await person("u1"), Bp = await person("u2");

  // 5: the task sheet offers presentation practice for a presentation task
  const taskBtn = await A.evaluate(() => window.SBPRESENT.taskHtml(window.__sbSync.state.tasks.t1));
  ok(/Rehearse It/.test(taskBtn), "the task sheet offers to practice a presentation task");
  await A.evaluate(() => { const S = window.__sbSync; S.ui.tab = "flashcards"; S.ui.rvView = "present"; S.render(); });
  await A.waitForTimeout(400);
  await A.evaluate(() => { const d = document.createElement("button"); d.dataset.act = "prg-task-new"; d.dataset.id = "t1"; d.id = "__tb"; document.body.appendChild(d); });
  await A.click("#__tb"); await A.waitForSelector("#prFile", {state: "attached"});
  ok(await A.$eval("#prTask", e => e.value) === "t1", "starting from the task links the new presentation to it");
  await A.setInputFiles("#prFile", FX + "/present-deck.pptx"); await A.waitForSelector(".pr-picked", {timeout: 15000});
  await A.fill("#prName", "Teen Sleep Talk");
  await A.click('[data-act="pr-create"]'); await A.waitForSelector("#prStage .pr-play", {timeout: 15000}); await A.waitForTimeout(500);

  // 1 + 2: share with the group; speakers are its members
  await A.click('#prStage [data-act="prg-share"]'); await A.waitForSelector(".prg-sheet .prg-m", {timeout: 8000}); await A.waitForTimeout(300);
  ok(await A.locator(".prg-sheet .prg-m").count() === 2, "the share sheet lists the group's members as speakers");
  await A.screenshot({path: OUT + "-share.png"});
  await A.click('[data-act="prg-share-go"]'); await A.waitForTimeout(1200);
  const pres = DB.items.find(i => i.kind === "pres");
  ok(pres && pres.data.sp.length === 2 && pres.data.by.length === 6 && pres.data.sp[0].id === "u1" && pres.data.secret, "the group gets the presentation with two speakers and who presents each slide");
  ok(pres && pres.data.taskTitle === "Final Presentation" && pres.data.due === iso(2), "the shared presentation carries the task and its due date");
  ok(pres && pres.data.path === "", "the slides weren't uploaded: this stand-in server says the group needs the newest SQL");
  ok(/The Team/.test(await A.textContent("#prStage .pr-ready")), "the Ready card shows the team");
  // the owner's plan change reaches the group
  await A.click('[data-act="pr-plan"]'); await A.waitForSelector(".pr-plan-list .pr-pl"); await A.click('[data-act="pr-slide-t"][data-i="0"][data-d="15"]'); await A.waitForTimeout(2200);
  ok(DB.items.find(i => i.kind === "pres").data.plan.custom && DB.items.find(i => i.kind === "pres").data.plan.custom[0] === 75, "changing the plan updates the group's copy");
  await A.click('[data-act="pr-plan"]'); await A.waitForTimeout(200);

  // 3: Maya practices: her own slides' time against her target goes to the group
  await A.click('#prStage [data-act="pr-play"]'); await A.waitForTimeout(1200);
  for (let k = 0; k < 2; k++) { await A.keyboard.press("ArrowRight"); await A.waitForTimeout(600); }
  await A.click('#prStage .pr-th[data-i="5"]'); await A.waitForTimeout(300);
  // a test run is seconds long: under a quarter of the real target it wouldn't count, so the target is made small first
  await A.evaluate(() => { const s = window.SBPRESENT.px.stage(); if (s) s.tgt = 1000; });
  await A.click('#prStage [data-act="pr-end"]'); await A.waitForTimeout(1500);
  const run1 = DB.items.find(i => i.kind === "presrun" && i.user_id === "u1");
  ok(run1 && run1.data.b === 195000 && run1.data.t > 1000, "Maya's practice of her part goes to the group: " + (run1 && JSON.stringify(run1.data)));
  await A.screenshot({path: OUT + "-review.png"});

  // Sam adds his own copy and gets the plan and speakers
  await goPresent(Bp); await Bp.waitForTimeout(800); await goPresent(Bp);
  await Bp.waitForSelector('.prg-new [data-act="prg-add"]', {timeout: 8000});
  ok(/Teen Sleep Talk/.test(await Bp.textContent(".prg-new")) && /Add My Copy/.test(await Bp.textContent(".prg-new")), "Sam sees it under From Your Groups");
  await Bp.screenshot({path: OUT + "-from-groups.png"});
  await Bp.click('.prg-new [data-act="prg-add"]'); await Bp.waitForSelector("#prFile", {state: "attached"});
  ok(await Bp.locator(".pr-linknote").count() === 1, "adding without the slides asks for his copy and says where it's from");
  await Bp.setInputFiles("#prFile", FX + "/present-deck.pptx"); await Bp.waitForSelector(".pr-picked", {timeout: 15000});
  await Bp.click('[data-act="pr-create"]'); await Bp.waitForSelector("#prStage .pr-play", {timeout: 15000}); await Bp.waitForTimeout(800);
  const sp = await Bp.evaluate(() => { const p = window.SBPRESENT.list()[0]; return {name: p.name, g: p.group, share: p.share, custom: p.custom}; });
  ok(sp.name === "Teen Sleep Talk" && sp.g && sp.g.sp.map(s => s.name).join() === "Maya,Sam" && sp.share && !sp.share.own && sp.custom && sp.custom[0] === 75, "Sam's copy has the group's name, plan and speakers");
  ok(/Maya/.test(await Bp.textContent("#prStage .prg-team")) && /Not practiced yet/.test(await Bp.textContent("#prStage .prg-team")), "Sam sees Maya's time and that he hasn't practiced");
  ok(/Shared in Sleep Project/.test(await Bp.textContent("#prStage .pr-ready")), "his Ready card says the plan comes from the group");
  await Bp.screenshot({path: OUT + "-team.png"});
  const todayB = await Bp.evaluate(() => window.SBPRESENT.todayHtml());
  ok(/Rehearse <b>Teen Sleep Talk<\/b>, due/.test(todayB) && /not rehearsed yet/.test(todayB), "Today's Plan suggests Sam practice before it's due: " + todayB.replace(/<[^>]+>/g, "").trim());
  await Bp.keyboard.press("Escape"); await Bp.waitForTimeout(500);

  // 4: live rehearsal: Maya leads, Sam joins and moves the slides
  await A.click('#prStage [data-act="pr-again"]'); await A.waitForSelector('#prStage [data-act="prg-live"]', {timeout: 10000}); await A.waitForTimeout(500);
  await A.click('#prStage [data-act="prg-live"]'); await A.waitForTimeout(2500);
  ok(DB.items.some(i => i.kind === "preslive" && !i.data.ended), "Rehearse Together tells the group a rehearsal is live");
  await goPresent(Bp); await Bp.waitForTimeout(400);
  await Bp.evaluate(() => { const S = window.__sbSync; S.render(); }); await Bp.waitForSelector('.prg-livebar [data-act="prg-join"]', {timeout: 25000});
  await Bp.screenshot({path: OUT + "-livebar.png"});
  // his copy's plan has gone stale (every slide Maya's): following along brings Maya's plan
  await Bp.evaluate(() => { const x = window.SBPRESENT.list()[0]; x.group.by = x.group.by.map(() => "u1"); });
  // a pop-up tells him the rehearsal started, with Join
  await Bp.evaluate(() => { sessionStorage.removeItem("studyboard:prgLiveSeen"); return window.SBPRESENT._groups.liveWatch(); }); await Bp.waitForSelector("#prgLivePop", {timeout: 8000});
  ok(/Maya started a live rehearsal/.test(await Bp.textContent("#prgLivePop")) && /Teen Sleep Talk/.test(await Bp.textContent("#prgLivePop")), "a pop-up tells Sam that Maya started a live rehearsal");
  await Bp.waitForTimeout(500); await Bp.screenshot({path: OUT + "-livepop.png"});
  await Bp.evaluate(() => { window.__nx = []; new MutationObserver(() => { const e = document.getElementById("prNext"); if (e && !e.hidden && !window.__nx.includes(e.textContent)) window.__nx.push(e.textContent); }).observe(document.body, {subtree: true, childList: true, characterData: true, attributes: true}); });
  await Bp.click('#prgLivePop [data-lp="go"]'); await Bp.waitForSelector("#prStage", {timeout: 10000}); await Bp.waitForTimeout(3500);
  ok(!(await Bp.$("#prgLivePop")), "Join closes the pop-up");
  ok(/Leave/.test(await Bp.textContent("#prStage .pr-end")), "Sam follows along (Leave instead of End)");
  await A.click('#prStage [data-act="pr-play"]'); await A.waitForTimeout(3000);
  const sClock = await Bp.textContent("#prStage .pr-clock b, #prStage #prClock").catch(() => "");
  ok(await Bp.evaluate(() => window.SBPRESENT.px.stage() && window.SBPRESENT.px.stage().started), "Sam's stage starts when Maya presses play " + sClock);
  const byA = DB.items.find(i => i.kind === "pres").data.by.join(), byB = await Bp.evaluate(() => window.SBPRESENT.list()[0].group.by.join());
  ok(byA === byB && /u2/.test(byB), "Sam's slides show as his once he follows Maya's rehearsal: " + byB);
  await Bp.keyboard.press("ArrowRight"); await A.waitForTimeout(2000);
  ok(await A.evaluate(() => window.SBPRESENT.px.stage().i) === 1, "Sam moving to the next slide moves Maya's");
  ok(await Bp.evaluate(() => window.SBPRESENT.px.stage().i) === 1, "and his own follows");
  await Bp.screenshot({path: OUT + "-follow.png"});
  await A.keyboard.press("ArrowRight"); await A.waitForTimeout(1200);
  await A.keyboard.press("ArrowRight"); await A.waitForTimeout(1500);
  const nx = await Bp.evaluate(() => window.__nx);
  ok(nx.some(t => /You're up next, Sam/.test(t)) && nx.some(t => /Your turn, Sam/.test(t)), "Sam is told his slides are coming, then that it's his turn: " + nx.join(" | "));
  await Bp.screenshot({path: OUT + "-nextup.png"});
  await A.click('#prStage .pr-th[data-i="5"]'); await A.waitForTimeout(800);
  await A.evaluate(() => { const s = window.SBPRESENT.px.stage(); if (s) s.tgt = 1000; });
  await A.click('#prStage [data-act="pr-end"]'); await A.waitForTimeout(3500);
  const bRuns = await Bp.evaluate(() => (window.SBPRESENT.list()[0].runs || []).map(r => ({live: r.live, ledBy: r.ledBy, n: r.times.length})));
  ok(bRuns.length === 1 && bRuns[0].live && bRuns[0].ledBy === "Maya", "Sam gets the run in his history: " + JSON.stringify(bRuns));
  ok(DB.items.some(i => i.kind === "preslive" && i.data.ended), "ending the run ends the live rehearsal");
  ok(DB.items.some(i => i.kind === "presrun" && i.user_id === "u2" && i.data.live), "Sam's part of the rehearsal goes to the team's progress");
  // each device shares its recording with the group, and everyone's review plays each slide from its own speaker's recording
  await A.waitForTimeout(1500);
  const recs = [...FILES.keys()].filter(k => /\/g\/g1\/rec-/.test(k)).sort();
  ok(recs.some(k => /^u1\/.+\.audio$/.test(k)) && recs.some(k => /^u1\/.+\.json$/.test(k)) && recs.some(k => /^u2\/.+\.audio$/.test(k)), "Maya's and Sam's recordings of the rehearsal are shared with the group: " + recs.join(", "));
  const sRev = await Bp.waitForFunction(() => { const R = window.SBPRESENT.px.review(); return R && R.clips && R.clips.some(c => c.id === "u1") ? true : null; }, null, {timeout: 20000}).then(() => true).catch(() => false);
  ok(sRev, "Sam's review gets Maya's recording");
  const pickd = await Bp.evaluate(() => { const R = window.SBPRESENT.px.review(), by = R.run.sp.by, mi = by.indexOf("u1"), si = by.indexOf("u2"); const btn = i => document.querySelector(`#prStage .pr-rrow[data-i="${i}"]`);
    btn(mi).click(); const a = {maya: R.clip && R.clip.id, from: (document.querySelector("#prStage .pr-from") || {}).textContent || "", player: !!document.querySelector("#prStage .pr-player")};
    btn(si).click(); a.sam = R.clip === R.own ? "own" : R.clip && R.clip.id; return a; });
  ok(pickd.maya === "u1" && /From Maya's recording/.test(pickd.from) && pickd.player && pickd.sam === "own", "Maya's slides play from her recording on Sam's review, his from his own: " + JSON.stringify(pickd));
  await Bp.screenshot({path: OUT + "-review-clips.png"});
  const aRev = await A.waitForFunction(() => { const R = window.SBPRESENT.px.review(); return R && R.clips && R.clips.some(c => c.id === "u2") ? true : null; }, null, {timeout: 20000}).then(() => true).catch(() => false);
  const aPick = aRev && await A.evaluate(() => { const R = window.SBPRESENT.px.review(), si = R.run.sp.by.indexOf("u2"); document.querySelector(`#prStage .pr-rrow[data-i="${si}"]`).click(); return R.clip && R.clip.id; });
  ok(aRev && aPick === "u2", "and Maya, who led it, hears Sam's slides from his recording: " + aPick);

  // a group project's Shared tab: a Presentations card with the team's progress; the section with something shared goes on top
  const gs = await A.evaluate(async () => { const G = window.SBPRESENT._groups; await G.load(true); const h = G.secBody("g1"); const d = document.createElement("div"); d.innerHTML = h;
    return {cards: d.querySelectorAll(".rv-card").length, text: d.textContent.replace(/\s+/g, " "), practice: !!d.querySelector('.rv-cacts [data-act="pr-practice"]')}; });
  ok(gs.cards === 1 && /Teen Sleep Talk/.test(gs.text) && /Maya/.test(gs.text) && /Sam/.test(gs.text) && gs.practice, "the group's Shared tab has a Presentations card with each speaker's progress: " + gs.text.slice(0, 160));
  const ord = await A.evaluate(() => { const pane = document.createElement("div"); pane.className = "grp-pane"; pane.dataset.pane = "boards";
    pane.innerHTML = `<section class="grp-sec" id="wb"><p class="empty">none</p></section><section class="grp-sec" id="cm"><p class="empty">none</p></section><section class="grp-sec" id="pr"><div class="wbg-card"></div></section><p class="grp-room">0 of 10</p>`;
    window.SBPRESENT._groups.orderShared(pane); const a = [...pane.children].map(x => x.id || x.className).join(",");
    pane.querySelector("#cm").innerHTML = `<div class="wbg-card"></div>`; window.SBPRESENT._groups.orderShared(pane); return [a, [...pane.children].map(x => x.id || x.className).join(",")]; });
  ok(ord[0] === "pr,wb,cm,grp-room" && ord[1] === "cm,pr,wb,grp-room", "a section with something shared moves to the top; the rest keep their order: " + ord.join(" | "));
  await A.evaluate(() => { const st = document.getElementById("prStage"); if (st) st.remove(); const b = document.createElement("button"); b.dataset.act = "prg-share-pick"; b.dataset.id = "g1"; b.id = "__sp"; document.body.appendChild(b); b.click(); });
  await A.waitForSelector(".prg-pick-i");
  ok(/already shared here/.test(await A.textContent(".prg-pick")), "Share a Presentation lists yours, marking the one already shared");
  await A.evaluate(() => document.querySelector("dialog[open]").close());
  // someone joins the group after it was shared: the team shows them, and the sharer can make them a speaker
  await A.evaluate(() => { window.__priya = true; const st = document.getElementById("prStage"); if (st) st.remove(); if (document.querySelector("dialog[open]")) document.querySelector("dialog[open]").close(); const x = window.SBPRESENT.list().find(q => q.share); window.SBPRESENT.open(x.id); });
  await A.waitForSelector("#prStage .prg-team", {timeout: 15000}); await A.waitForTimeout(400);
  ok(/Priya/.test(await A.textContent("#prStage .prg-team")) && await A.locator('#prStage .prg-ns [data-act="prg-sp-mem"]').count() === 1, "a member who joined later shows in the team, with Add as Speaker");
  await A.screenshot({path: OUT + "-joined.png"});
  await A.click('#prStage .prg-ns [data-act="prg-sp-mem"]'); await A.waitForTimeout(2300);
  const sp3 = DB.items.find(i => i.kind === "pres").data.sp.map(x => x.name).join();
  ok(sp3 === "Maya,Sam,Priya", "they're a speaker now, and the group's plan has them: " + sp3);
  await A.click('#prStage [data-act="pr-plan"]'); await A.waitForSelector(".pr-plan-grp"); await A.click('[data-act="pr-sp-add"]'); await A.waitForSelector("dialog[open] .prg-pick-i", {timeout: 5000});
  const pick = await A.textContent("dialog[open]");
  ok(/already a speaker/.test(pick) && /An Extra Speaker/.test(pick), "Add a Speaker asks: someone in the group, or an extra speaker");
  await A.click('dialog[open] [data-act="prg-sp-extra"]'); await A.waitForTimeout(400);
  ok(await A.evaluate(() => window.SBPRESENT.list().find(q => q.share).group.sp.length) === 4, "an extra speaker can still be added");
  // practicing only slides that are someone else's leaves your own result for the team as it is
  const fired = await A.evaluate(async () => { const p = window.SBPRESENT.list().find(q => q.share), n = p.slides, mineAt = p.group.by.map((x, i) => x === "u1" ? i : -1).filter(i => i >= 0), other = p.group.by.findIndex(x => x !== "u1");
    await Promise.all(window.__sbFire("pr-finish", p, {times: Array(n).fill(5000), budgets: Array(n).fill(5000), sec: [other, other], total: 5000, target: 5000, at: Date.now()})); return {mineAt, other}; });
  await A.waitForTimeout(300);
  const run2 = DB.items.filter(i => i.kind === "presrun" && i.user_id === "u1").pop();
  ok(run2.data.n > 0 && run2.data.b > 0, "practicing only Sam's slides doesn't wipe Maya's own time: " + JSON.stringify([fired, run2.data]));
  // two presentations' plans changed one right after the other: both reach the group
  await A.evaluate(() => { const p = window.SBPRESENT.list().find(q => q.share); p.name = "Teen Sleep Talk 2"; window.__sbFire("pr-plan-changed", p); window.__sbFire("pr-plan-changed", Object.assign({}, p, {id: "other", share: Object.assign({}, p.share, {iid: "nope"})})); });
  await A.waitForTimeout(2200);
  ok(DB.items.find(i => i.kind === "pres").title === "Teen Sleep Talk 2", "changing a second presentation's plan straight after doesn't stop the first one's");
  // sharing with a second group: its members only, however fast you switch; and a share that fails keeps the first group
  DB.groups.push({id: "g2", name: "Second Group", kind: "study"});
  await A.evaluate(() => { const G = window.SBGROUPS.share, m0 = G.members; window.__wait = {g1: 0, g2: 900};
    G.loadMembers = gid => new Promise(r => setTimeout(() => r(true), window.__wait[gid] || 0)); G.members = gid => gid === "g2" ? [{id: "u9", name: "Zed", color: "#2F6FE4"}] : m0(gid);
    const st = document.getElementById("prStage"); if (st) st.remove(); document.querySelectorAll("dialog[open]").forEach(d => d.close());
    const p = window.SBPRESENT.list().find(q => q.share), b = document.createElement("button"); b.dataset.act = "prg-share"; b.dataset.id = p.id; b.id = "__sh"; document.body.appendChild(b); b.click(); });
  await A.waitForSelector("dialog[open] .prg-m"); await A.selectOption("#prgGroup", "g2"); await A.waitForTimeout(100); await A.selectOption("#prgGroup", "g1"); await A.waitForTimeout(1300);
  ok(await A.inputValue("#prgGroup") === "g1" && !/Zed/.test(await A.textContent("dialog[open]")) && /Maya/.test(await A.textContent("dialog[open]")), "switching groups quickly lists the members of the one that's picked");
  await A.selectOption("#prgGroup", "g2"); await A.waitForTimeout(100); await A.evaluate(() => document.querySelector("dialog[open]").close()); await A.waitForTimeout(1200);
  ok(await A.locator("dialog[open]").count() === 0, "closed while a group's members load, the sheet stays closed");
  const was = await A.evaluate(() => { const p = window.SBPRESENT.list().find(q => q.share); return JSON.stringify([p.share.gid, p.share.iid, p.group.sp.map(x => x.name)]); });
  await A.evaluate(() => { window.__wait.g2 = 0; document.getElementById("__sh").click(); }); await A.waitForSelector("dialog[open] .prg-m"); await A.selectOption("#prgGroup", "g2"); await A.waitForFunction(() => /Zed/.test(document.querySelector("dialog[open]").textContent));
  await A.evaluate(() => { const f = window.__fakeCli.from; window.__fakeCli.from = t => { const o = f(t), ins = o.insert; o.insert = b => t === "group_items" && b.kind === "pres" ? {select: () => ({single: () => Promise.reject(new Error("Failed to fetch"))})} : ins(b); return o; }; });
  await A.click('[data-act="prg-share-go"]'); await A.waitForSelector("dialog[open] .pr-err");
  ok(await A.evaluate(() => { const p = window.SBPRESENT.list().find(q => q.share); return p && JSON.stringify([p.share.gid, p.share.iid, p.group.sp.map(x => x.name)]); }) === was, "a share with a second group that fails leaves the first group's as it was: " + was);
  await A.evaluate(() => document.querySelector("dialog[open]").close());
  // Add tapped twice while the slides are still coming: one copy
  await Bp.evaluate(d => { window.__deck = d; }, fs.readFileSync(FX + "/present-deck.pptx").toString("base64"));
  const twice = await Bp.evaluate(async () => { const X = window.SBPRESENT, G = X._groups; X.list().filter(q => q.share).forEach(q => { q.share = null; }); const n0 = X.list().length;
    window.__fakeCli.storage.from = () => ({download: async () => { await new Promise(r => setTimeout(r, 400)); return {data: new Blob([Uint8Array.from(atob(window.__deck), c => c.charCodeAt(0))]), error: null}; }});
    await G.load(true); const it = G.items().find(i => i.kind === "pres"); it.data.path = "u1/g/g1/pres-x.pptx"; const b = document.createElement("button"); b.dataset.act = "prg-add"; b.dataset.id = it.id; document.body.appendChild(b); b.click(); b.click();
    for (let k = 0; k < 60 && X.list().length === n0; k++) await new Promise(r => setTimeout(r, 200)); await new Promise(r => setTimeout(r, 1500)); return X.list().length - n0; });
  ok(twice === 1, "Add tapped twice adds one copy: " + twice);
  ok(await Bp.locator("#prStage .pr-play").count() === 1, "once added, it opens to practice");
  // from the group's Shared tab: Add opens it, its card says Practice at once, and Practice opens it again
  DB.items.find(i => i.kind === "pres").data.path = "u1/g/g1/pres-x.pptx";
  const card = await Bp.evaluate(async () => { const X = window.SBPRESENT, G = X._groups, px = X.px, w = ms => new Promise(r => setTimeout(r, ms)); const until = async f => { for (let k = 0; k < 60 && !f(); k++) await w(100); return !!f(); };
    const shut = () => { const x = document.querySelector('#prStage [data-act="pr-close"]'); if (x) x.click(); };
    shut(); X.list().filter(q => q.share).forEach(q => { q.share = null; }); await G.load(true);
    const it = G.items().find(i => i.kind === "pres"), v = document.createElement("div"); v.className = "prg-gsec"; v.dataset.prg = it.group_id; v.innerHTML = '<div class="prg-gbody">' + G.secBody(it.group_id) + "</div>"; document.body.appendChild(v);
    const lab = () => (v.querySelector(".rv-go") || {}).textContent, out = {was: lab()};
    v.querySelector(".rv-go").click(); out.opened = await until(() => document.querySelector("#prStage .pr-play")); out.now = lab(); shut();
    // the browser cleared the slides from this device: they come from the group again
    const p = X.list().find(q => q.share && q.share.iid === it.id); await px.del("deck:" + p.id); const other = X.list().find(q => q !== p); if (other) { await X.open(other.id); shut(); }
    v.querySelector(".rv-go").click(); out.again = await until(() => document.querySelector("#prStage .pr-play")); out.err = (document.querySelector("#prStage .pr-wait") || {}).textContent || ""; out.back = !!(await px.get("deck:" + p.id)); shut();
    // a group server that never answers doesn't keep it from opening
    const f = window.__fakeCli.from; window.__fakeCli.from = () => { const o = new Proxy(function(){}, {get: (t, k) => k === "then" ? () => {} : o, apply: () => o}); return o; };
    v.querySelector(".rv-go").click(); out.slow = await until(() => document.querySelector("#prStage .pr-play")); shut(); window.__fakeCli.from = f; v.remove(); return out; });
  ok(card.was === "Add" && card.opened && card.now === "Practice", "Add in the group opens it, and its card says Practice at once: " + JSON.stringify(card));
  ok(card.again && card.back, "slides cleared from this device come from the group again");
  ok(card.slow, "a slow connection doesn't keep it from opening");
  // the task sheet links to its presentation
  const th = await A.evaluate(() => window.SBPRESENT.taskHtml(window.__sbSync.state.tasks.t1));
  ok(/Teen Sleep Talk/.test(th) && /pr-practice/.test(th) && /shared with Sleep Project/.test(th), "the task sheet links to its presentation");
  ok(!errs.length, "no page errors: " + errs.join(" | "));
  await b.close(); server.close();
  console.log("present-groups.e2e: done" + (process.exitCode ? "" : ", all passed"));
})().catch(e => { console.error(e); process.exit(1); });
