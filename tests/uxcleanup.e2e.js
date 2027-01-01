// node tests/uxcleanup.e2e.js (Playwright + Chromium) Square default note
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml"};
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
const today = new Date().toISOString().slice(0, 10);
const SEED = () => ({v: 2, courses: [{id: "c1", name: "Biology", code: "BIO1", color: "#3B6FE0"}], settings: {capacity: 15, dailyHours: 3, style: {skin: "sakura"}}, updated: 1, tasks: [],
  decks: [{id: "d1", name: "Cells", courseId: "c1", created: 1, cards: [
    {id: "k1", front: "Mitochondria", back: "Powerhouse", box: 1, due: today, seen: 2, right: 0, wrong: 2},
    {id: "k2", front: "Nucleus", back: "Holds DNA", box: 3, due: "", seen: 0, right: 0, wrong: 0}]}],
  notes: [{id: "n1", text: "Quiz on Friday", color: "yellow", x: 40, y: 40, z: 1, rot: 0, courseId: "", archived: false, shape: "", pin: "", stickers: [], created: 1}]});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  try {
    for (const W of [1280, 390]) {
      console.log("\n=== width", W);
      const ctx = await browser.newContext({viewport: {width: W, height: W === 390 ? 780 : 900}});
      await ctx.addInitScript(seed => { try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); } } catch (e) {} }, SEED());
      const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
      await page.goto(base); await page.waitForSelector("#view", {state: "attached"});
      await page.waitForFunction(() => window.SBPINPICK);
      await page.evaluate(() => { const T = window.SBPINPICK; Object.defineProperty(window, "state", {get: () => T.state(), configurable: true}); window.ui = T.ui; window.render = T.render; });
      await page.evaluate(() => { ui.tab = "notes"; render(); });
      await page.waitForSelector(".note[data-note]");
      ok(await page.evaluate(() => state.settings.style && state.settings.style.skin) === "sakura", "the device holds the Sakura theme (note shape: scalloped)");
      ok(await page.locator(".note.ns-classic").count() === 1 && await page.locator(".note.ns-scallop").count() === 0, "the note is drawn square");
      ok(await page.locator('.tl-controls [data-act="note-archive-open"]').count() === 0, "no Archive button in the top row");
      ok(await page.locator('.tl-controls [data-act="trash-open"]').count() === 0, "no Recently Deleted button in the top row");
      await page.locator('.nb-target.trash').click(); await page.waitForSelector("#dlg[open] #trQ", {state: "attached"});
      ok(/Recently Deleted/.test(await page.textContent("#dlg .sheet-head")), "the trash can opens Recently Deleted");
      await page.keyboard.press("Escape");
      await page.evaluate(() => { ui.tab = "flashcards"; ui.deckId = null; render(); });
      await page.waitForSelector(".view-head, .pg-head", {state: "attached"});
      ok(await page.locator('[data-act="fc-review-menu"]').count() === 1, "one Review button");
      ok(await page.locator(':is(.view-head,.pg-head) [data-act="fc-review-all"], :is(.view-head,.pg-head) [data-act="fc-weak"]').count() === 0, "Review Due and Weak Spots are not separate buttons");
      const tile = await page.textContent(".rv-deck");
      ok(/\d+ due · \d+ new|All caught up/.test(tile) && !/quiz|practice/i.test(tile.replace(/Quiz|Archive|Study/g, "")), "a deck tile shows what's due and new, but no last quiz or practice quiz text: " + tile.replace(/\s+/g, " "));
      ok(/^2 cards$/.test((await page.textContent(".rv-deck .rv-count")).trim()), "it shows the number of cards in a corner tag");
      ok(await page.locator(".rv-deck .mastery[aria-label$='% known']").count() === 1, "and a % known bar (the one mastery figure)");
      const pre = Number((await page.getAttribute(".rv-deck .mastery", "aria-label")).match(/\d+/)[0]);
      ok(pre > 0 && pre < 60, "a deck with cards you keep missing is not ready: " + pre + "%");
      // a phone's deck row keeps Share and Archive in its "…" menu
      const phone = W === 390, fromMenu = async what => { await page.click(".rv-deck .rv-dots"); await page.locator(".feel-menu [role=menuitem]", {hasText: what}).click(); };
      const ab = await page.locator(".rv-deck .rv-cacts button").evaluateAll(b => b.map(x => x.textContent.trim() || x.getAttribute("aria-label") || ""));
      ok(ab.join("|") === "Share Cells|Archive Cells|Study", "Share, Archive and Study sit together at the bottom (card style is in Edit Deck, quizzes have their own tab): " + ab.join("|"));
      if (phone) await fromMenu("Share"); else await page.click('.rv-deck [data-act="fc-share"]'); await page.waitForTimeout(600);
      const shareSaid = await page.evaluate(() => [(document.querySelector("#toast") || {}).textContent || "", document.querySelector("#dlg").open ? document.querySelector("#dlg").innerText.slice(0, 120) : ""].join(" / "));
      ok(/Share Cells/.test(shareSaid) && /file/i.test(shareSaid), "Share on a deck opens its Share sheet (signed out here: share as a file): " + shareSaid);
      await page.evaluate(() => { const d = document.querySelector("#dlg"); if (d.open) d.close(); });
      const r1 = await page.locator(".rv-deck .rv-arch").boundingBox(), r0 = await page.locator(".rv-deck .rv-cacts [data-act=fc-study]").boundingBox();
      if (phone) ok(!r1 && !!r0, "on a phone only Study is out; Archive is in the menu"); else ok(r1.x < r0.x && Math.abs((r1.y + r1.height / 2) - (r0.y + r0.height / 2)) < 6, "Archive sits in that row, just before Study");
      await page.screenshot({path: "/tmp/ux-decks-" + W + ".png"});
      if (phone) await fromMenu("Archive"); else await page.click(".rv-deck .rv-arch"); await page.waitForTimeout(250);
      ok(await page.locator(".rv-deck").count() === 0 && await page.locator(':is(.view-head,.pg-head,.pg-rwrap) [data-act="fc-arch-open"], .cf-acts [data-act="fc-arch-open"]').count() === 1, "Archive moves the deck to Archived Decks (button at the top)");
      await page.click(':is(.view-head,.pg-head,.pg-rwrap) [data-act="fc-arch-open"]:visible, .cf-acts [data-act="fc-arch-open"]:visible'); await page.click('#dlg [data-act="fc-unarchive"]'); await page.waitForTimeout(250);
      ok(await page.locator(".rv-deck").count() === 1 && await page.locator('.fc-arch-btn span:not([aria-hidden])').count() === 0, "Restore brings it back");
      await page.click('[data-act="fc-review-menu"]'); await page.waitForSelector('#dlg[open] [data-act="fc-weak"]');
      ok(await page.locator('#dlg [data-act="fc-review-all"]:not([disabled])').count() === 1 && await page.locator('#dlg [data-act="fc-weak"]:not([disabled])').count() === 1, "Review offers flashcards due and weak spots");
      await page.click('#dlg [data-act="fc-weak"]'); await page.waitForSelector("#dlg .sheet-head");
      ok(/Weak Spots/.test(await page.textContent("#dlg .sheet-head")), "Weak Spots opens its practice sheet");
      await page.keyboard.press("Escape");
      await page.click('[data-act="fc-review-menu"]'); await page.click('#dlg [data-act="fc-review-all"]');
      await page.waitForFunction(() => !document.querySelector("#dlg").open);
      ok(await page.evaluate(() => !!ui.fc), "Flashcards Due starts a study session");
      await page.evaluate(() => { ui.fc = null; ui.tab = "flashcards"; ui.deckId = "d1"; render(); });
      await page.waitForSelector(".deck-head");
      ok(await page.locator("#view #fcAdd").count() === 0, "no add-card form at the top of a deck");
      const fab = page.locator('#fab'); ok(await fab.count() === 1 && /Add Card/.test(await fab.textContent()), "a + Add Card button");
      const bb = await fab.boundingBox(), vp = page.viewportSize();
      ok(bb.x + bb.width > vp.width * 0.6 && bb.y + bb.height > vp.height * 0.6, "it sits at the bottom right");
      await fab.click(); await page.waitForSelector("#dlg[open] #fcFront");
      await page.fill("#fcFront", "Ribosome"); await page.fill("#fcBack", "Makes protein"); await page.click('#dlg button[type="submit"]');
      await page.waitForFunction(() => state.decks.d1.cards.length === 3);
      await page.waitForFunction(() => { const f = document.querySelector("#fcFront"); return f && f.value === ""; }).then(() => ok(true, "the sheet clears for the next card"), () => ok(false, "the sheet clears for the next card"));
      await page.fill("#fcFront", "Golgi"); await page.fill("#fcBack", "Packages proteins"); await page.keyboard.press("Control+Enter");
      await page.waitForFunction(() => state.decks.d1.cards.length === 4);
      ok(true, "Ctrl + Enter adds another card");
      // closed in the same moment as the save, before any timer can run
      const quick = await page.evaluate(() => {
        const f = document.querySelector("#fcFront"), b = document.querySelector("#fcBack"); f.value = "Vacuole"; b.value = "Stores water";
        const key = () => b.dispatchEvent(new KeyboardEvent("keydown", {key: "Enter", ctrlKey: true, bubbles: true, cancelable: true})); key();
        const r = {n: state.decks.d1.cards.length, left: f.value + b.value, focus: document.activeElement === f}; key(); r.twice = state.decks.d1.cards.length;
        document.querySelector('#dlg [data-act="close"]').click(); r.open = document.querySelector("#dlg").open; r.ask = /Discard Changes/.test([...document.querySelectorAll("dialog[open]")].map(d => d.textContent).join(" ")); return r; });
      ok(quick.n === 5 && !quick.left && quick.focus && quick.twice === 5, "a saved card leaves the form at once, so a second Ctrl + Enter doesn't add it twice: " + JSON.stringify(quick));
      ok(!quick.open && !quick.ask, "closing right after adding a card doesn't ask to discard it");
      await page.evaluate(() => document.querySelector("#fab").click()); await page.waitForSelector("#dlg[open] #fcFront"); await page.fill("#fcFront", "Half a card, not added yet"); await page.fill("#fcBack", "Still writing this side"); await page.click('#dlg [data-act="close"]');
      await page.getByText("Discard Changes?").waitFor({timeout: 5000}); ok(true, "a card you haven't added still asks first");
      await page.getByRole("button", {name: "Discard", exact: true}).click(); await page.waitForFunction(() => !document.querySelector("#dlg").open);
      ok(await page.locator('.deck-head [data-act="fc-quiz"]').count() === 1 && await page.locator('.aiq-sec [data-act="ai-quiz-start"], .aiq-sec [data-act="fc-case"]').count() === 0, "a deck keeps Make a Quiz, and lists no quizzes of its own");
      await page.evaluate(() => document.querySelector('.deck-head [data-act="fc-quiz"]').click()); await page.waitForSelector('#dlg[open] input[name="qname"]');
      await page.fill('#dlg input[name="qname"]', "Cell Quiz"); await page.click("#dlg [data-submit]");
      await page.waitForFunction(() => ui.fc && ui.fc.mode === "aiquiz", null, {timeout: 5000});
      ok(/Cell Quiz/.test(await page.textContent(".view-head h2")), "Make Quiz starts the new quiz right away");
      await page.click('.view-head [data-act="fc-exit"]');
      await page.waitForSelector(".rv-quiz", {timeout: 5000});
      ok(/Cell Quiz/.test(await page.textContent(".rv-quiz")) && await page.locator('.rv-tabs [data-id="quizzes"][aria-selected="true"]').count() === 1 && await page.evaluate(() => (state.decks.d1.aiQuizzes || []).length === 1), "the quiz is kept on the deck and shown under Quizzes");
      ok(/Add Quiz/.test(await page.textContent("#fab")), "Quizzes has + Add Quiz at the bottom right");
      ok(await page.locator(':is(.view-head,.pg-head,.pg-rwrap,.cf-acts) [data-act="qz-arch-open"]').count() === 1 && await page.locator(':is(.view-head,.pg-head,.pg-rwrap,.cf-acts) [data-act="trash-open"][data-kind="quiz"]').count() === 1, "Quizzes has Archived and Recently Deleted at the top, like Flashcards");
      ok(await page.locator('.rv-quiz .x-btn').count() === 0 && await page.locator('.rv-quiz [data-act="qz-archive"]').count() === 1, "a quiz card has Archive, not an x");
      await page.click('.rv-quiz .rv-peek[data-act="qz-open"]'); await page.waitForSelector(".qzd-q");
      ok(await page.locator(".qzd-q").count() >= 2 && /Cell Quiz/.test(await page.textContent(".deck-head h2")), "tapping a quiz shows its questions: " + await page.locator(".qzd-q").count());
      await page.click('[data-act="qz-back"]'); await page.waitForSelector(".rv-quiz");
      // on phones Archive is in the card's "…" menu
      if (W < 600) { await page.click(".rv-quiz .rv-dots"); await page.locator(".feel-menu [role=menuitem]", {hasText: "Archive"}).click(); } else await page.click('.rv-quiz [data-act="qz-archive"]');
      await page.waitForTimeout(250);
      ok(await page.locator(".rv-quiz").count() === 0 && /1/.test(await page.textContent('[data-act="qz-arch-open"]')), "Archive puts the quiz away, counted on the Archived button");
      await page.click('[data-act="qz-arch-open"]'); await page.click('#dlg [data-act="qz-unarchive"]'); await page.waitForTimeout(250);
      await page.evaluate(() => { const d = document.querySelector("#dlg"); if (d.open) d.close(); }); await page.waitForTimeout(150);
      ok(await page.locator(".rv-quiz").count() === 1, "Restore brings it back");
      await page.click('.rv-quiz [data-act="ai-quiz-start"]'); await page.waitForTimeout(250);
      ok(await page.evaluate(() => ui.fc && ui.fc.mode === "aiquiz"), "Start takes the quiz");
      await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "fc-exit"; document.body.appendChild(b); b.click(); b.remove(); }); await page.waitForTimeout(250);
      ok(await page.locator(".rv-quiz").count() === 1, "leaving the quiz goes back to Quizzes");
      ok(/Review/.test(await page.textContent('nav [data-tab="flashcards"]')), "the tab is called Review");
      await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "rv-view"; b.dataset.id = "cards"; document.body.appendChild(b); b.click(); b.remove(); }); await page.waitForTimeout(200);
      await page.evaluate(() => { ui.tab = "courses"; ui.courseId = "c1"; render(); });
      await page.waitForSelector(".detail-head");
      const row = await page.evaluate(() => [...(document.querySelector(".detail-head .row-actions, .row-actions") || {querySelectorAll: () => []}).querySelectorAll("button:not(.c2-more button)")].map(b => b.dataset.act));
      ok(row.length <= 5 && row.includes("import-syllabus") && row.includes("edit-course"), "course page shows " + row.length + " buttons, not 7: " + row.join(","));
      ok(await page.locator('[data-act="course-more"]').count() === 0, "no More menu on the course page");
      await page.click('.row-actions [data-act="edit-course"]'); await page.waitForSelector("#dlg .sheet-head");
      ok(/Edit Course/.test(await page.textContent("#dlg .sheet-head")), "Edit Course opens from the row");
      ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), "no sideways scroll");
      ok(errs.length === 0, "no page errors " + errs.join(";"));
      await ctx.close();
    }
    for (const [style, want] of [[{skin: "arcade", note: "rounded", noteAuto: false}, "classic"], [{skin: "arcade", note: "rounded", noteAuto: false, notePicked: true}, "rounded"], [{skin: "arcade", note: "gridnote", noteAuto: true}, "classic"]]) {
      const c2 = await browser.newContext({viewport: {width: 1280, height: 900}}), sd = SEED(); sd.notes[0].color = "blue"; sd.settings = {capacity: 15, dailyHours: 3, style};
      await c2.addInitScript(seed => { try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); } } catch (e) {} }, sd);
      const p2 = await c2.newPage(); await p2.goto(base); await p2.waitForSelector("#view", {state: "attached"}); await p2.waitForFunction(() => window.SBPINPICK);
      await p2.evaluate(() => { const T = window.SBPINPICK; Object.defineProperty(window, "state", {get: () => T.state(), configurable: true}); window.ui = T.ui; window.render = T.render; ui.tab = "notes"; render(); });
      await p2.waitForSelector(".note[data-note]");
      ok(await p2.locator(".note.ns-" + want).count() === 1, `saved ${style.note} (picked ${!!style.notePicked}, match theme ${!!style.noteAuto}) draws as ${want}`);
      if (want === "classic") {
        await p2.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "note-new"; document.body.appendChild(b); b.click(); b.remove(); }); await p2.waitForTimeout(250);
        ok(await p2.evaluate(() => Object.values(state.notes).sort((a, b) => b.created - a.created)[0].color) === "yellow", "a new note is yellow even after a blue one");
      }
      await c2.close();
    }

    {
      const day = n => { const d = new Date(); d.setDate(d.getDate() + n); const z = x => String(x).padStart(2, "0"); return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()); };
      const sd = SEED(); sd.settings = {capacity: 15, dailyHours: 3}; sd.notes[0].board = "b1"; sd.notes.push(Object.assign({}, sd.notes[0], {id: "n2", board: "b2"}));
      sd.tasks = [{id: "t1", title: "Write the lab report", courseId: "c1", type: "Assignment", status: "todo", due: day(1), start: day(0), hours: 4, priority: "high", created: 1}];
      const c3 = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true});
      await c3.addInitScript(seed => { try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("studyboard:noteBoardsBak", JSON.stringify([{id: "b1", name: "Biology Ideas"}])); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); } } catch (e) {} }, sd);
      const p3 = await c3.newPage(); await p3.goto(base); await p3.waitForSelector("#view", {state: "attached"}); await p3.waitForFunction(() => window.SBPINPICK);
      await p3.evaluate(() => { const T = window.SBPINPICK; Object.defineProperty(window, "state", {get: () => T.state(), configurable: true}); window.ui = T.ui; window.render = T.render; ui.tab = "notes"; render(); });
      await p3.waitForSelector(".note[data-note]");
      const names = await p3.evaluate(() => state.settings.noteBoards.map(b => b.name));
      ok(names.join() === "Biology Ideas", "a board known from this device's backup comes back under its real name, and an unknown one is not invented: " + names.join());
      ok(!/Recovered Board/.test(await p3.evaluate(() => document.body.innerText)), "nothing is called Recovered Board");
      await p3.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "note-photo"; document.body.appendChild(b); b.click(); b.remove(); });
      await p3.waitForTimeout(400);
      const dlgTxt = await p3.evaluate(() => document.querySelector("dialog[open]") ? document.querySelector("dialog[open]").innerText : "");
      ok(/Take Photo/.test(dlgTxt) && /Choose Photos/.test(dlgTxt) || /key|AI|set up/i.test(dlgTxt), "Photo to Note offers Take Photo and Choose Photos on a phone (or asks for AI setup first)");
      if (/Take Photo/.test(dlgTxt)) ok(await p3.getAttribute("#pnCam", "capture") === "environment" && await p3.getAttribute("#pnFile", "capture") === null, "Take Photo opens the rear camera; Choose Photos does not force it");
      await p3.keyboard.press("Escape");
      await p3.evaluate(() => { ui.tab = "board"; ui.bview = "plan"; ui.focusOpen = true; render(); });
      const btn = p3.locator('.next-up [data-act="pomo-task"]');
      if (await btn.count()) {
        const want = await btn.getAttribute("data-mins"); await btn.click(); await p3.waitForTimeout(400);
        const shown = await p3.evaluate(() => (document.querySelector("#pomoDlg").innerText.match(/\b(\d{1,3}):\d\d\b/) || [])[1]);
        ok(Number(shown) === Number(want) || Number(shown) === Number(want) - 1, `Start a ${want}m Focus shows a ${want} minute timer (saw ${shown})`);
      }
      await c3.close();
    }

    {
      const day = n => { const d = new Date(); d.setDate(d.getDate() + n); const z = x => String(x).padStart(2, "0"); return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()); };
      const sd = SEED(); sd.settings = {capacity: 15, dailyHours: 3};
      sd.tasks = [{id: "t1", title: "Huge project", courseId: "c1", type: "Project", status: "todo", due: day(2), start: day(0), hours: 30, priority: "high", created: 1}];
      const c4 = await browser.newContext({viewport: {width: 1280, height: 900}});
      await c4.addInitScript(seed => { try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); } } catch (e) {} }, sd);
      await c4.clock.install({time: new Date(day(0) + "T12:00:00")});
      const p4 = await c4.newPage(); await p4.goto(base); await p4.waitForSelector("#view", {state: "attached"}); await p4.waitForFunction(() => window.SBPINPICK);
      await p4.evaluate(() => { const T = window.SBPINPICK; window.ui = T.ui; window.render = T.render; ui.tab = "board"; ui.bview = "plan"; ui.focusOpen = true; render(); });
      // the pill beside Time Today is the one figure for it (92-cushion.js)
      const pillTxt = () => p4.locator(".cush-pill:visible").first().textContent();
      await p4.waitForSelector(".cush-pill");
      const w0 = await pillTxt();
      ok(/^\d+h( \d+m)? short by \S+/.test(w0.trim()), "at the usual 3h the pill says how short, with its time window: " + w0);
      for (let i = 0; i < 4; i++) await p4.click('[data-act="today-h"][data-id="0.5"]');
      const w1 = await pillTxt();
      const short = t => (t.match(/(\d+h?\s?\d*m?) short/i) || [])[1];
      ok(short(w1) && short(w1) !== short(w0), "raising today's time changes how short you are (" + short(w0) + " then " + short(w1) + ")");
      await c4.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(`\n${n} checks passed.`);
})().catch(e => { console.error(e); process.exit(1); });
