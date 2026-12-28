// Browser checks for sending decks, quizzes, concept maps and class recordings to friends (src/js/82-friend-share.js, supabase-friend-shares.sql)
const path = require("path"), fs = require("fs"), assert = require("assert");
const file = path.resolve(__dirname, "..", "index.html");
const shots = path.resolve(process.argv[2] || path.join(__dirname, "..", "tests-out"));
fs.mkdirSync(shots, {recursive: true});
const {chromium, executablePath} = require("./pw");
const {stubInit} = require("./group-stub.js");
let n = 0; const ok = (c, m) => { n++; assert(c, m); };

// On top of the groups stand-in: friends, and the three sending functions
function friendsInit(o){
  const wait = v => new Promise(r => setTimeout(() => r(v), 20));
  const S = window.__FS = {sent: [], waiting: o.waiting || [], taken: [], dl: [], up: []};
  const tick = setInterval(() => {
    const st = window.__sbGroupsStub; if (!st || st.__fs) return; st.__fs = true; clearInterval(tick);
    const base = st.client.rpc.bind(st.client);
    // stored files: a friend's class recording and slides download; a copy of a file only on this device uploads
    st.client.storage = {from: () => ({download: async p => { S.dl.push(p); if (o.missing && p === o.missing) return {data: null, error: {message: "Object not found"}}; return wait({data: new Blob([/\.pdf$/.test(p) ? "%PDF-1.4 slides" : "audio bytes"], {type: /\.pdf$/.test(p) ? "application/pdf" : "audio/webm"}), error: null}); },
      upload: async (p, b) => { S.up.push({p, size: b.size}); return wait({data: {path: p}, error: null}); }})};
    st.client.rpc = (name, a) => {
      if (name === "my_friends") return wait({data: [{user_id: "u2", display_name: "Sam", username: "sam.lee", status: "accepted", mine: false, via: "username", since: "2026-11-01", face: ""},
        {user_id: "u3", display_name: "Jo", username: "jo", status: "accepted", mine: true, via: "link", since: "2026-11-02", face: ""}]});
      if (name === "send_to_friends") { S.sent.push(a); return wait({data: a.p_to.length}); }
      if (name === "my_friend_shares") return wait({data: S.waiting.filter(r => !S.taken.includes(r.id)).map(r => { const x = Object.assign({}, r); delete x.data; return x; })});
      if (name === "take_friend_share") { const r = S.waiting.find(x => x.id === a.p_id); S.taken.push(a.p_id); return wait({data: a.p_add && r ? {kind: r.kind, title: r.title, from: r.from_name, data: r.data} : null}); }
      return base(name, a);
    };
  }, 1);
  try {
    const seed = {v: 2, updated: 1, tasks: [], notes: [], settings: {capacity: 15, dailyHours: 3}, courses: [{id: "c1", name: "Biology", code: "BIOL 201", color: "#3B6FE0", maps: [{id: "m1", name: "Cells", auto: false, created: 1, at: 1,
        add: [{id: "i1", label: "Mitochondria"}, {id: "i2", label: "Nucleus"}, {id: "i3", label: "ATP"}],
        links: [{a: "root", b: "idea:i1"}, {a: "root", b: "idea:i2"}, {a: "idea:i1", b: "idea:i3"}], pos: {}, styles: {}, names: {}, hide: [], cut: []}]}],
      // a recorded class: its recording in your storage, its slides only kept on this device
      files: [{id: "L1", name: "Cell Biology, Week 3", courseId: "c1", folderId: "lectures", kind: "file", taskIds: [], desc: "", url: "", dur: 2586, created: 1, updated: 1,
        revs: [{assetId: "u1/rec-week3.webm", size: 16000000, type: "audio/webm", at: 1, name: "Week 3.webm"}],
        tr: {text: "Welcome back. Today is the cell membrane.", by: "pro", at: 1, tAt: [[0, 0], [14, 3000]]},
        lec: {org: "## Membranes", sum: "Membranes.", at: 1, marks: [36500], att: [{k: "file", id: "S1"}], turns: {S1: [[0, 0], [60000, 1]]}, pins: {S1: {p2: 61000}}}},
        {id: "S1", name: "Week 3 Slides.pdf", courseId: "c1", folderId: "", kind: "file", taskIds: [], desc: "", url: "", created: 1, updated: 1,
        revs: [{assetId: "dev/slides3.pdf", size: 15, type: "application/pdf", at: 1, name: "Week 3 Slides.pdf"}]}],
      decks: [{id: "d1", name: "Cells", courseId: "c1", created: 1, cards: [{id: "k1", front: "Mitochondria", back: "Powerhouse", box: 1, due: "", seen: 0}, {id: "k2", front: "Ribosome", back: "Makes protein", box: 1, due: "", seen: 0}]}]};
    if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(seed));
    localStorage.setItem("studioso:sb", JSON.stringify("local"));
  } catch (e) {}
}

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    // 1. Sending a deck from its share sheet
    let ctx = await browser.newContext({viewport: {width: 1280, height: 900}}), page = await ctx.newPage(), errs = [];
    page.on("pageerror", e => errs.push(e.message));
    await page.addInitScript(stubInit, {me: "u1"}); await page.addInitScript(friendsInit, {});
    await page.goto("file://" + file); await page.waitForTimeout(1500);
    await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "fs-send"; b.dataset.kind = "deck"; b.dataset.ref = "d1"; document.body.appendChild(b); b.click(); b.remove(); });
    await page.waitForSelector("dialog[open] .fs-list input[name=to]");
    ok(await page.locator("dialog[open] .fs-list li").count() === 2, "the sheet lists your friends");
    await page.screenshot({path: shots + "/fs-send.png"});
    await page.click("#fsGo"); await page.waitForTimeout(200);
    ok(/Pick at least one friend/.test(await page.textContent("#fsMsg")), "a friend must be picked");
    await page.check('dialog[open] input[name=to][value=u2]');
    if (await page.locator("#shRights").count()) await page.check("#shRights");
    await page.click("#fsGo"); await page.waitForTimeout(600);
    const sent = await page.evaluate(() => window.__FS.sent);
    ok(sent.length === 1 && sent[0].p_kind === "deck" && sent[0].p_to.join() === "u2" && sent[0].p_title === "Cells" && sent[0].p_info === "2 cards" && sent[0].p_data.cards.length === 2, "the deck goes to Sam: " + JSON.stringify(sent).slice(0, 200));
    ok(/Sent to Sam/.test(await page.evaluate(() => (document.querySelector("#toastMsg") || {}).textContent || "")), "it says who it went to");

    // the deck's share sheet offers it next to Share as File
    await page.evaluate(() => { const B = window.__sbBreakdown; B.ui.tab = "flashcards"; B.render(); });
    await page.click('[data-act="fc-share"][data-id="d1"]'); await page.waitForTimeout(1200);
    ok(await page.locator('dialog[open] [data-act="fs-send"][data-kind="deck"]').count() === 1, "the deck's Share menu has Your Friends: " + await page.evaluate(() => (document.querySelector("dialog[open]") || {textContent: "no dialog"}).textContent.replace(/\s+/g, " ").slice(0, 200)));
    await page.screenshot({path: shots + "/fs-menu.png"});
    await page.keyboard.press("Escape"); await page.waitForTimeout(300);

    // 2. A concept map: what the sender's map turns into, sent to a friend
    const mapPayload = await page.evaluate(() => window.SBFSHARE.T.payloadOf("map", "c1:m1"));
    ok(mapPayload && mapPayload.data.type === "map" && mapPayload.data.ops.length > 3 && /ideas/.test(mapPayload.info), "a map becomes a payload of its ideas and links: " + JSON.stringify(mapPayload && {t: mapPayload.title, i: mapPayload.info}));
    ok(!errs.length, "no page errors (sending): " + errs.join(" | "));
    await ctx.close();

    // 3. Receiving: it pops up when the app opens; Add makes your own copy
    const deckData = {v: 1, app: "studyboard", type: "deck", name: "Organic Chem", course: {code: "CHEM 211", name: "Chemistry"}, cards: [{id: "x1", front: "Benzene", back: "C6H6"}, {id: "x2", front: "Ethanol", back: "C2H5OH"}], quizzes: []};
    const quizData = {v: 1, type: "quiz", quiz: {id: "q1", title: "Cell quiz", questions: [{id: "qq1", type: "single", stem: "Which organelle makes ATP?", options: ["Nucleus", "Mitochondria"], correct: [1], rationale: "It's the powerhouse."}]}, course: null};
    const waiting = [
      {id: "s1", kind: "deck", title: "Organic Chem", info: "2 cards", created_at: "2026-11-26T10:00:00Z", from_user: "u2", from_name: "Sam", from_username: "sam.lee", from_face: "", data: deckData},
      {id: "s2", kind: "quiz", title: "Cell quiz", info: "1 question", created_at: "2026-11-26T09:00:00Z", from_user: "u3", from_name: "Jo", from_username: "jo", from_face: "", data: quizData},
      {id: "s3", kind: "map", title: "Cells", info: mapPayload.info, created_at: "2026-11-26T08:00:00Z", from_user: "u2", from_name: "Sam", from_username: "sam.lee", from_face: "", data: mapPayload.data}];
    ctx = await browser.newContext({viewport: {width: 1280, height: 900}}); page = await ctx.newPage(); errs = [];
    page.on("pageerror", e => errs.push(e.message));
    await page.addInitScript(stubInit, {me: "u1"}); await page.addInitScript(friendsInit, {waiting});
    await page.goto("file://" + file);
    await page.waitForSelector("dialog[open] .fs-in", {timeout: 9000});
    ok(/Sam sent you a deck/.test(await page.textContent("dialog[open] .sheet-head")) && /Organic Chem/.test(await page.textContent("dialog[open] .fs-card")), "on opening, the newest one pops up");
    await page.screenshot({path: shots + "/fs-receive.png"});
    await page.click("#fsYes"); await page.waitForTimeout(800);
    const deck = await page.evaluate(() => Object.values(window.__sbBreakdown.state().decks).find(d => d.name === "Organic Chem"));
    ok(deck && deck.cards.length === 2 && deck.sharedFrom && deck.sharedFrom.by === "Sam", "Add makes your own copy of the deck, from Sam");
    // the next one follows
    await page.waitForSelector("dialog[open] .fs-in", {timeout: 4000});
    ok(/Jo sent you a quiz/.test(await page.textContent("dialog[open] .sheet-head")), "then the quiz");
    await page.click("#fsYes"); await page.waitForTimeout(800);
    ok(await page.evaluate(() => Object.values(window.__sbBreakdown.state().decks).some(d => (d.aiQuizzes || []).some(q => q.title === "Cell quiz"))), "the quiz is added");
    await page.waitForSelector("dialog[open] .fs-in", {timeout: 4000});
    ok(/Sam sent you a concept map/.test(await page.textContent("dialog[open] .sheet-head")), "then the map");
    const before = await page.evaluate(() => Object.values(window.__sbBreakdown.state().courses).reduce((k, c) => k + ((c.maps || []).length), 0));
    await page.click("#fsYes"); await page.waitForTimeout(800);
    const after = await page.evaluate(() => { const all = Object.values(window.__sbBreakdown.state().courses).flatMap(c => c.maps || []); return {n: all.length, m: all.find(m => m.name === "Cells")}; });
    ok(after.n === before + 1 && after.m && (after.m.add || []).length >= 3, "the map is added as your own, with its ideas: " + JSON.stringify({before, n: after.n, ideas: after.m && (after.m.add || []).length}));
    ok(await page.evaluate(() => window.__FS.taken.join()) === "s1,s2,s3", "each was answered once");

    // No Thanks
    await page.evaluate(() => { window.__FS.waiting.push({id: "s4", kind: "deck", title: "Spam", info: "1 card", created_at: "2026-11-26T11:00:00Z", from_user: "u2", from_name: "Sam", from_face: "", data: {cards: [{id: "z", front: "a", back: "b"}]}}); window.SBFSHARE.check(); });
    await page.waitForSelector("dialog[open] .fs-in", {timeout: 4000});
    await page.click("#fsNo"); await page.waitForTimeout(600);
    ok(!(await page.evaluate(() => Object.values(window.__sbBreakdown.state().decks).some(d => d.name === "Spam"))), "No Thanks adds nothing");
    ok(!errs.length, "no page errors (receiving): " + errs.join(" | "));
    await ctx.close();

    // 4. Later: it waits in Flashcards › Share or Import › Sent to You, with a count on that button
    ctx = await browser.newContext({viewport: {width: 1280, height: 900}}); page = await ctx.newPage(); errs = [];
    page.on("pageerror", e => errs.push(e.message));
    await page.addInitScript(stubInit, {me: "u1"}); await page.addInitScript(friendsInit, {waiting: [waiting[0]]});
    await page.goto("file://" + file);
    await page.waitForSelector("dialog[open] .fs-in", {timeout: 9000});
    ok(/Sent to You/.test(await page.textContent("dialog[open] .fs-in")), "the sheet says where Later keeps it");
    await page.click('dialog[open] .fs-in [data-act="close"]'); await page.waitForTimeout(300);
    // put off once, it doesn't pop up again on every reload (it waits in Sent to You)
    await page.reload(); await page.waitForTimeout(3500);
    ok(!(await page.$("dialog[open] .fs-in")), "after Later, a reload doesn't show it again");
    await page.evaluate(() => { const B = window.__sbBreakdown; B.ui.tab = "flashcards"; B.render(); }); await page.waitForTimeout(400);
    ok(await page.evaluate(() => { const d = document.querySelector('[data-act="grp-share-menu"] .fs-dot'); return !!d && d.textContent === "1"; }), "Share or Import shows a 1");
    await page.click('[data-act="grp-share-menu"]'); await page.waitForSelector("dialog[open] .fs-inbox-opt");
    ok(/Sent to You\s*1/.test(await page.textContent("dialog[open] .fs-inbox-opt")), "Share or Import lists Sent to You first, with its count");
    await page.screenshot({path: shots + "/fs-inbox-menu.png"});
    await page.click("dialog[open] .fs-inbox-opt"); await page.waitForSelector("dialog[open] .fs-open");
    ok(/Organic Chem/.test(await page.textContent("dialog[open] .fs-list")) && /from Sam/.test(await page.textContent("dialog[open] .fs-list")), "Sent to You lists the deck and who sent it");
    await page.screenshot({path: shots + "/fs-inbox.png"});
    await page.click("dialog[open] .fs-open"); await page.waitForSelector("dialog[open] #fsYes");
    await page.click("#fsYes"); await page.waitForTimeout(800);
    ok(await page.evaluate(() => Object.values(window.__sbBreakdown.state().decks).some(d => d.name === "Organic Chem")), "Add from there makes your copy");
    ok(await page.evaluate(() => !document.querySelector('[data-act="grp-share-menu"] .fs-dot')), "and the count goes away");
    ok(!errs.length, "no page errors (Sent to You): " + errs.join(" | "));
    await ctx.close();

    // 5. A class recording: sent from the class's More menu, its recording and slides going as files your friend may download
    ctx = await browser.newContext({viewport: {width: 1280, height: 900}}); page = await ctx.newPage(); errs = [];
    page.on("pageerror", e => errs.push(e.message));
    await page.addInitScript(stubInit, {me: "u1"}); await page.addInitScript(friendsInit, {});
    await page.goto("file://" + file); await page.waitForTimeout(1500);
    await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "lec-view"; b.dataset.id = "L1"; document.body.appendChild(b); b.click(); b.remove(); });
    await page.waitForSelector("dialog[open] .lec-more", {timeout: 6000});
    await page.click("dialog[open] .lec-more > summary"); await page.waitForTimeout(400);
    ok(await page.locator('dialog[open] .lec-more-m [data-act="fs-send"][data-kind="lecture"]').count() === 1, "a class's More menu has Send to Friends");
    await page.screenshot({path: shots + "/fs-lecture-more.png"});
    const lp = await page.evaluate(() => { const p = window.SBFSHARE.T.payloadOf("lecture", "L1"); return {title: p.title, info: p.info, pack: typeof p.pack}; });
    ok(lp.title === "Cell Biology, Week 3" && /43 min recording, transcript, 1 slide file/.test(lp.info) && lp.pack === "function", "it says what goes: " + JSON.stringify(lp));
    // the slides are only on this device: a copy goes up to your storage when you send
    await page.evaluate(() => new Promise(res => { const r = indexedDB.open("studyboard-files", 1); r.onupgradeneeded = () => r.result.createObjectStore("f");
      r.onsuccess = () => { const b = new Blob(["%PDF-1.4 slides"], {type: "application/pdf"}), t = r.result.transaction("f", "readwrite"); t.objectStore("f").put({blob: b, size: b.size, type: b.type, at: Date.now()}, "dev/slides3.pdf"); t.oncomplete = res; }; }));
    await page.click('dialog[open] .lec-more-m [data-act="fs-send"]');
    await page.waitForSelector("dialog[open] .fs-list input[name=to]");
    ok(/recording, transcript, notes, summary and slides/.test(await page.textContent("dialog[open] .fs-sheet")), "the sheet says what they get");
    await page.screenshot({path: shots + "/fs-lecture-send.png"});
    await page.check('dialog[open] input[name=to][value=u2]');
    if (await page.locator("#shRights").count()) await page.check("#shRights");
    await page.click("#fsGo"); await page.waitForFunction(() => window.__FS.sent.length === 1 || /couldn|only on/i.test((document.querySelector("#fsMsg") || {}).textContent || ""), null, {timeout: 6000});
    const ls = await page.evaluate(() => ({sent: window.__FS.sent, up: window.__FS.up, msg: (document.querySelector("#fsMsg") || {}).textContent || ""}));
    const d0 = ls.sent[0] && ls.sent[0].p_data;
    ok(d0 && ls.sent[0].p_kind === "lecture" && d0.audio.path === "u1/rec-week3.webm" && d0.files.length === 1 && /^u1\//.test(d0.files[0].path) && d0.files[0].key === "S1", "the class goes with its recording's path and its slides' new copy: " + JSON.stringify(ls).slice(0, 400));
    ok(ls.up.length === 1 && ls.up[0].p === d0.files[0].path, "only the slides (only on this device) were uploaded");
    ok(d0.tr.text.startsWith("Welcome back") && d0.tr.tAt.length === 2 && d0.lec.turns.S1.length === 2 && d0.lec.pins.S1.p2 === 61000 && d0.course.code === "BIOL 201", "with its transcript and timings, slide turns and set times, and course");
    ok(!("marks" in d0.lec) && !JSON.stringify(d0).includes("36500"), "your ★ marks stay yours");
    ok(!errs.length, "no page errors (sending a class): " + errs.join(" | "));
    await ctx.close();

    // 6. Receiving it: Add copies the recording and slides into your storage and saves the class, slides and timings joined up
    const lec = {id: "s5", kind: "lecture", title: "Cell Biology, Week 3", info: "43 min recording, transcript, 1 slide file", created_at: "2026-11-26T12:00:00Z", from_user: "u2", from_name: "Sam", from_username: "sam.lee", from_face: "",
      data: Object.assign({}, d0, {audio: Object.assign({}, d0.audio, {path: "u2/rec-week3.webm"}), files: [Object.assign({}, d0.files[0], {path: "u2/slides.pdf"})]})};
    ctx = await browser.newContext({viewport: {width: 1280, height: 900}}); page = await ctx.newPage(); errs = [];
    page.on("pageerror", e => errs.push(e.message));
    await page.addInitScript(stubInit, {me: "u3"}); await page.addInitScript(friendsInit, {waiting: [lec], missing: "u2/none.webm"});
    await page.goto("file://" + file);
    await page.waitForSelector("dialog[open] .fs-in", {timeout: 9000});
    ok(/Sam sent you a class recording/.test(await page.textContent("dialog[open] .sheet-head")) && /recorded classes/.test(await page.textContent("dialog[open] .fs-in")), "it pops up as a class recording");
    await page.screenshot({path: shots + "/fs-lecture-receive.png"});
    await page.click("#fsYes");
    await page.waitForFunction(() => Object.values(window.__sbBreakdown.state().files).some(f => f.folderId === "lectures" && f.lec && f.lec.from === "Sam"), null, {timeout: 8000}).catch(async e => { throw new Error(e.message + " / " + await page.evaluate(() => (document.querySelector("#toastMsg") || {}).textContent + " / " + JSON.stringify(window.__FS.dl)) + " / " + errs.join("|")); });
    const got = await page.evaluate(() => { const fs = Object.values(window.__sbBreakdown.state().files), L = fs.find(f => f.lec && f.lec.from === "Sam"), S = L && fs.find(f => f.id === (L.lec.att || [])[0].id);
      return {L, S, dl: window.__FS.dl, toast: (document.querySelector("#toastMsg") || {}).textContent || ""}; });
    ok(got.L.name === "Cell Biology, Week 3" && got.L.revs.length === 1 && !/^u2\//.test(got.L.revs[0].assetId) && got.L.dur === 2586 && /Sent by Sam/.test(got.L.desc), "the class is yours, its recording in your own storage: " + JSON.stringify(got.L.revs));
    ok(got.L.tr.text.startsWith("Welcome back") && got.L.tr.tAt.length === 2 && got.L.lec.org === "## Membranes", "with the transcript, its timings and the notes");
    ok(got.S && got.S.name === "Week 3 Slides.pdf" && got.S.revs.length === 1 && got.L.lec.turns[got.S.id].length === 2 && got.L.lec.pins[got.S.id].p2 === 61000, "and its slides, with the slide turns and set times joined to your copy");
    ok(got.dl.sort().join() === "u2/rec-week3.webm,u2/slides.pdf", "it downloaded just the two files: " + got.dl.join());
    ok(/Added Cell Biology, Week 3/.test(got.toast), "it says it was added: " + got.toast);
    // a recording that's gone: it says so, and offers Try Again, adding nothing half-made
    const n0 = await page.evaluate(() => Object.keys(window.__sbBreakdown.state().files).length);
    await page.evaluate(() => { window.__FS.waiting.push({id: "s6", kind: "lecture", title: "Gone", info: "", created_at: "2026-11-26T13:00:00Z", from_user: "u2", from_name: "Sam", from_face: "", data: {v: 1, name: "Gone", audio: {path: "u2/none.webm", name: "x.webm", type: "audio/webm"}, files: []}}); window.SBFSHARE.check(); });
    await page.waitForSelector("dialog[open] .fs-in", {timeout: 4000}); await page.click("#fsYes");
    await page.waitForFunction(() => /couldn't be downloaded/.test((document.querySelector("#toastMsg") || {}).textContent || ""), null, {timeout: 6000});
    ok(await page.evaluate(() => Object.keys(window.__sbBreakdown.state().files).length) === n0 && /Try Again/.test(await page.textContent("#toast")), "a missing recording adds nothing and offers Try Again");
    // it was handed over once, so it's kept on this device until it's saved: closing Studyboard doesn't lose it
    const inboxHas = async t => { await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); return SBFSHARE.inbox(); }); await page.waitForTimeout(400); return (await page.textContent("dialog[open]")).includes(t); };
    ok(await inboxHas("Gone"), "it's back in Sent to You, though the server has handed it over");
    await page.reload(); await page.waitForTimeout(1200);
    // (the stand-in server has it waiting again after a reload: say it was taken, as the real one would)
    await page.evaluate(async () => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); window.__FS.taken.push("s5", "s6"); const db = await new Promise(res => { const q = indexedDB.open("studioso-fs"); q.onsuccess = () => res(q.result); }), st = db.transaction("h", "readwrite").objectStore("h");
      await new Promise(res => { const g = st.get("fsKept:u3"); g.onsuccess = () => { window.__kept = g.result.map(x => x.r.id); g.result.forEach(x => { x.at -= 4 * 60000; if (x.r.id === "s6") x.res.data.audio.path = "u2/rec-week3.webm"; }); const p = st.put(g.result, "fsKept:u3"); p.onsuccess = res; }; }); db.close(); });
    ok((await page.evaluate(() => window.__kept.join())) === "s6", "only the one that wasn't saved is kept: " + await page.evaluate(() => window.__kept.join()));
    await page.evaluate(() => SBFSHARE.check()); await page.waitForTimeout(500);
    ok(/“Gone” from Sam wasn't saved yet/.test(await page.evaluate(() => (document.querySelector("#toastMsg") || {}).textContent || "")), "after a restart it says what's left to save");
    ok(await inboxHas("Gone"), "... and lists it in Sent to You");
    await page.click('dialog[open] .fs-open[data-id="s6"]'); await page.waitForSelector("dialog[open] .fs-in");
    ok(/it stopped before your copy was saved/.test(await page.textContent("dialog[open]")), "it says why it's there");
    await page.click("#fsYes"); await page.waitForFunction(() => Object.values(window.__sbBreakdown.state().files).some(f => f.name === "Gone" && f.folderId === "lectures"), null, {timeout: 8000}); await page.waitForTimeout(300);
    ok(!(await inboxHas("Gone")) && await page.evaluate(() => Object.values(window.__sbBreakdown.state().files).filter(f => f.name === "Gone" && f.folderId === "lectures").length === 1), "Add finishes it, once, and it leaves Sent to You");
    ok(!errs.length, "no page errors (receiving a class): " + errs.join(" | "));
    await ctx.close();
  } finally { await browser.close(); }
  console.log(`friend-share e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
