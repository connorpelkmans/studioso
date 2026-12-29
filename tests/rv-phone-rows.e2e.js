// Phones: quizzes, concept maps, presentations and papers are compact rows like decks (01-flashcards.js rvLine/rvDots,
// 107-polish-courses.css "35"): a small cover, the course and name beside it, one main button, and the smaller buttons in a "…" menu.
// On a computer they stay cards with their buttons on them.
// Usage: node tests/rv-phone-rows.e2e.js
const http = require("http"), fs = require("fs"), path = require("path");
let chromium, executablePath;
({chromium, executablePath} = require("./pw"));
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".wasm": "application/wasm"};
const server = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p === "/") p = "/index.html"; const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); r.end(fs.readFileSync(f)); });
let checks = 0; const ok = (c, m) => { checks++; if (!c) process.exitCode = 1; console.log((c ? "ok   " : "FAIL ") + m); };
const day = k => { const d = new Date(); d.setDate(d.getDate() + k); return d.toISOString().slice(0, 10); };
const q = i => ({id: "q" + i, type: "single", stem: "Question " + i, options: ["A one", "B two", "C three"], correct: [1]});
const quiz = (id, title, o) => Object.assign({id, title, created: 1, questions: [q(1), q(2), q(3)], results: []}, o || {});
const T = (id, title, o) => Object.assign({id, title, courseId: "c1", type: "Assignment", due: day(6), status: "todo", created: 1, checklist: [], dependsOn: [], history: []}, o || {});
const SEED = {v: 2, updated: 1, files: [], notes: [], events: [], settings: {},
  courses: [{id: "c1", name: "Biology", code: "BIOS 230", color: "#C9702B", meetings: [], maps: [{id: "m1", name: "Alpha Map", auto: false, at: 3, created: 3, add: [{id: "a", label: "One"}]}, {id: "m2", name: "Beta Map", auto: false, at: 2, created: 2}]}],
  decks: [{id: "d1", name: "Cells", courseId: "c1", created: 1, quizzes: [], cards: [{id: "k1", front: "A", back: "B", box: 0}],
    aiQuizzes: [quiz("z1", "Cell Quiz", {results: [{at: 1, score: 2, total: 3}]}), quiz("z2", "A Long Quiz Name About How Cells Make Energy and Where", {created: 2})]}],
  tasks: [T("w1", "Research Essay", {ws: {src: [{id: "s", title: "A", raw: "Walker, M. (2017). Why we sleep."}], q: []}}), T("w2", "Lab Report")]};
const ACTS = {qz: ["qz-share", "qz-archive"], cm: ["cm-ren", "cm-del"], pr: ["pr-del"], ws: []};

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const browser = await chromium.launch({executablePath});
  const open = async (width, phone) => {
    const ctx = await browser.newContext({viewport: {width, height: 844}, isMobile: phone, hasTouch: phone, serviceWorkers: "block", locale: "en-US"});
    await ctx.addInitScript(s => { window.__SB_TEST = true; for (const [k, v] of [["studioso:sb", '"local"'], ["sb:onboarded", "1"], ["studyboard:tour", "done"], ["studioso:welcomed", "1"]]) localStorage.setItem(k, v);
      if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(s)); }, SEED);
    const p = await ctx.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message));
    await p.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    await p.waitForFunction(() => window.__sbSync && window.SBCMAP && window.SBPRESENT, null, {timeout: 20000}); await p.waitForTimeout(400);
    await p.evaluate(() => window.SBPRESENT.add("")); await p.waitForSelector("#prFile", {state: "attached"});
    await p.setInputFiles("#prFile", path.join(__dirname, "fixtures/present-deck.pdf")); await p.waitForSelector(".pr-picked", {timeout: 20000});
    await p.fill("#prName", "First Talk"); await p.click('[data-act="pr-create"]'); await p.waitForSelector("#prStage .pr-play", {timeout: 15000});
    await p.keyboard.press("Escape"); await p.waitForTimeout(400);
    p.view = async v => { await p.evaluate(v => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const S = window.__sbSync; if (v === "writing") { S.ui.tab = "courses"; S.ui.courseId = null; S.ui.courseTab = "writing"; } else { S.ui.tab = "flashcards"; S.ui.rvView = v; S.ui.fc = null; S.ui.deckId = null; } S.ui.filter = "all"; S.ui.q = ""; S.render(); }, v); await p.waitForTimeout(400); };
    p.done = () => ctx.close();
    return p;
  };
  const read = (p, sel, acts) => p.evaluate(([sel, acts]) => [...document.querySelectorAll(sel)].map(card => {
    const vis = e => !!(e && e.getClientRects().length && getComputedStyle(e).visibility !== "hidden"), c = card.getBoundingClientRect(), b = card.querySelector(".rv-nm b"), r = b.getBoundingClientRect();
    const dots = card.querySelector(".rv-dots, .wsr-more"), d = vis(dots) ? dots.getBoundingClientRect() : null, main = [...card.querySelectorAll(".btn.primary")].filter(vis), m = main[0] && main[0].getBoundingClientRect(), peek = card.querySelector(".rv-peek, .cm-peekb, .wsr-peekb").getBoundingClientRect();
    return {id: card.dataset.rv, h: Math.round(c.height), row: peek.right <= r.left && peek.height >= c.height - 3, name: b.textContent, shown: vis(b), lines: Math.round(r.height / parseFloat(getComputedStyle(b).lineHeight)), clear: !d || r.right <= d.left + 1, main: main.length, mainIn: !!m && m.right <= c.right && m.bottom <= c.bottom && m.left >= r.left && m.height >= 38,
      dots: !!d, dotsBig: !d || (d.width >= 40 && d.height >= 36), small: acts.filter(a => vis(card.querySelector(`[data-act="${a}"]`)))};
  }), [sel, acts]);
  const KINDS = [["quizzes", ".rv-quiz", ACTS.qz, "Open,Share,Archive"], ["maps", ".cm-mapcard", ACTS.cm, "Open,Edit,Delete"], ["present", ".rv-pres", ACTS.pr, "Open,Delete"], ["writing", ".wsr-card", ACTS.ws, ""]];
  for (const width of [320, 390]) {
    const p = await open(width, true);
    for (const [v, sel, acts, menu] of KINDS) {
      await p.view(v); const m = await read(p, sel, acts), max = width < 360 ? 190 : 150;
      ok(m.length > 0, `${width}px ${v}: ${m.length} shown`);
      for (const x of m) ok(x.row && x.shown && x.h <= max && x.lines <= 2 && x.clear && x.main === 1 && x.mainIn && x.dotsBig && !x.small.length, `${width}px ${v}: ${x.name} is a compact row: ` + JSON.stringify(x));
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}px ${v}: nothing runs off the side`);
      // a quiz's clipboard and a presentation's screen: whole, in the middle of their box, with no score or "New" stamp on them
      if (v === "quizzes" || v === "present") {
        await p.locator(sel).first().hover(); await p.waitForTimeout(500); // a tapped card keeps its hover: the icon stays put
        const c = await p.evaluate(sel => [...document.querySelectorAll(sel)].map(card => { const k = card.querySelector(".rv-peek").getBoundingClientRect(), icon = card.querySelector(".rv-board, .pr-scr"), R = [icon, ...icon.querySelectorAll("*")].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect());
          const l = Math.min(...R.map(r => r.left)) - k.left, r = k.right - Math.max(...R.map(r => r.right)), t = Math.min(...R.map(r => r.top)) - k.top, b = k.bottom - Math.max(...R.map(r => r.bottom)); return {l, r, t, b, stamp: card.querySelector(".rv-stamp").getClientRects().length}; }), sel);
        ok(c.length && c.every(x => Math.min(x.l, x.r, x.t, x.b) > 3 && Math.abs(x.l - x.r) <= 2 && Math.abs(x.t - x.b) <= 2 && !x.stamp), `${width}px ${v}: the icon is whole and centered in its box, with no stamp: ` + JSON.stringify(c.map(x => [x.l, x.r, x.t, x.b].map(Math.round).join("/"))));
      }
      // a map's cover is a small map drawn whole: nothing in it is cut off by its box
      if (v === "maps") ok(await p.evaluate(sel => [...document.querySelectorAll(sel)].every(card => { const k = card.querySelector(".cm-peekb").getBoundingClientRect(), R = [...card.querySelectorAll(".cm-mini rect")].map(e => e.getBoundingClientRect());
        return R.length >= 4 && R.every(r => r.width > 5 && r.left > k.left + 3 && r.right < k.right - 3 && r.top > k.top + 3 && r.bottom < k.bottom - 3) && !card.querySelector(".cm-peek").getClientRects().length; }), sel), `${width}px maps: the little map is whole`);
      if (process.env.SHOT && v === "maps") await p.screenshot({path: process.env.SHOT + width + ".png"});
      // wherever a finger lands on the row, off its buttons, the row opens
      if (width === 390) {
        await p.evaluate(() => { if (window.__tapLog) return; window.__tapLog = []; window.addEventListener("click", e => { const a = e.target.closest && e.target.closest("[data-act]"); window.__tapLog.push(a ? a.dataset.act : "nothing"); if (a) { e.stopImmediatePropagation(); e.preventDefault(); } }, true); });
        const spots = await p.evaluate(sel => { const c = document.querySelector(sel); c.scrollIntoView({block: "center"}); const r = c.getBoundingClientRect(), out = [], near = [...c.querySelectorAll("button:not(.rv-peek):not(.cm-peekb):not(.wsr-peekb)")].map(b => b.getBoundingClientRect()).filter(b => b.width); for (let y = 6; y < r.height - 4; y += 14) for (let x = 6; x < r.width - 4; x += 30) { const t = document.elementFromPoint(r.left + x, r.top + y), b = t && t.closest("button"); if (near.some(b => r.left + x > b.left - 24 && r.left + x < b.right + 24 && r.top + y > b.top - 24 && r.top + y < b.bottom + 24)) continue;  /* a finger that close to a button means the button */ if (t && c.contains(t) && (!b || b.matches(".rv-peek, .cm-peekb, .wsr-peekb"))) out.push([r.left + x, r.top + y]); } return out; }, sel);
        await p.waitForTimeout(200); const bad = [];
        for (const s of spots) { await p.evaluate(() => { window.__tapLog.length = 0; }); await p.touchscreen.tap(s[0], s[1]); const got = await p.evaluate(() => window.__tapLog.join()); if (!["qz-open", "cm-open", "pr-open", "ws-open"].includes(got)) bad.push(s.map(Math.round).join("/") + "=" + got); }
        ok(spots.length > 20 && !bad.length, `${v}: one tap anywhere on the row opens it (${spots.length} spots) ` + bad.slice(0, 6).join(" "));
        await p.evaluate(() => { window.__tapLog = null; }); await p.reload(); await p.waitForFunction(() => window.__sbSync && window.SBCMAP && window.SBPRESENT); await p.waitForTimeout(400); await p.view(v);
      }
      if (menu) {
        await p.locator(sel + " .rv-dots").first().click(); await p.waitForTimeout(200);
        ok((await p.locator(".feel-menu [role=menuitem]").allInnerTexts()).join() === menu, `${width}px ${v}: … offers ${menu}`);
        await p.keyboard.press("Escape"); await p.waitForTimeout(200);
      }
    }
    // the red counts on the bottom tabs are one size and sit at the same height
    const bd = await p.evaluate(() => { const out = []; for (const [t, c, n] of [["flashcards", "fc-navdue", "46"], ["courses", "fc-navdue", "3"], ["groups", "grp-dot", "1"]]) { const b = document.querySelector(`nav.tabs [data-tab="${t}"]`); if (!b) continue; b.querySelectorAll(".fc-navdue, .grp-dot").forEach(x => x.remove()); const d = document.createElement("span"); d.className = c; d.textContent = n; b.append(d); const r = d.getBoundingClientRect(); out.push({t, w: r.width, h: r.height, top: r.top, f: getComputedStyle(d).fontSize}); } return out; });
    ok(bd.length === 3 && bd.every(x => Math.abs(x.h - bd[1].h) < 1.6 && x.f === bd[1].f && Math.abs(x.top - bd[1].top) < 2) && Math.abs(bd[1].w - bd[2].w) < 1.6, `${width}px: the tabs' red counts are one size: ` + JSON.stringify(bd));
    if (process.env.SHOT) await p.screenshot({path: process.env.SHOT + "nav" + width + ".png"});
    if (width === 390) {
      // the menu presses the card's own buttons, and a tap on the name opens the card
      await p.view("quizzes");
      await p.click('.rv-quiz[data-rv="d1:z1"] .rv-dots'); await p.locator(".feel-menu [role=menuitem]", {hasText: "Archive"}).click(); await p.waitForTimeout(400);
      ok(await p.evaluate(() => !!window.__sbSync.state.decks.d1.aiQuizzes.find(z => z.id === "z1").archived) && await p.locator('.rv-quiz[data-rv="d1:z1"]').count() === 0, "a quiz: Archive in the menu puts it away");
      await p.click('.rv-quiz[data-rv="d1:z2"] .rv-nm b'); await p.waitForTimeout(300);
      ok(await p.evaluate(() => window.__sbSync.ui.qzOpen) === "d1:z2", "a quiz: a tap on its name opens it");
      await p.evaluate(() => { window.__sbSync.ui.qzOpen = null; });
      await p.view("maps"); await p.click('.cm-mapcard[data-rv="c1:m2"] .rv-dots'); await p.locator(".feel-menu [role=menuitem]", {hasText: "Edit"}).click(); await p.waitForTimeout(400);
      ok(await p.locator("dialog[open]").count() === 1, "a map: Edit in the menu opens its sheet");
      // the cards inside a study group have no row line, so they keep their tiles
      ok(await p.evaluate(() => { const g = document.querySelector(".cm-grid"); g.insertAdjacentHTML("beforeend", '<article class="cm-mapcard cmg-card" id="tg"><button class="cm-peekb"><span class="cm-cchip">Bio</span></button><div class="cm-cfoot">x</div></article><article class="rv-card rv-pres prg-gcard" id="tp"><button class="rv-peek pr-peek"><span class="rv-chip">Bio</span></button><div class="rv-foot">x</div></article>');
        const r = ["tg", "tp"].map(i => { const e = document.getElementById(i), k = e.firstElementChild, x = getComputedStyle(e).flexDirection === "column" && k.offsetWidth > 200 && k.firstElementChild.offsetWidth > 0; return x; }); ["tg", "tp"].forEach(i => document.getElementById(i).remove()); return r.every(Boolean); }), "a study group's map and presentation cards keep their tiles");
      await p.view("present"); await p.click(".rv-pres .rv-dots"); await p.locator(".feel-menu [role=menuitem]", {hasText: "Open"}).click(); await p.waitForTimeout(700);
      ok(await p.locator("#prStage, dialog[open]").count() > 0, "a presentation: Open in the menu opens it");
    }
    ok(!p.errs.length, `${width}px: no page errors: ` + p.errs.join(" | ")); await p.done();
  }
  {
    const p = await open(1280, false);
    for (const [v, sel, acts] of KINDS) {
      await p.view(v); const m = await read(p, sel, acts);
      if (v === "quizzes" || v === "present") ok(await p.evaluate(sel => [...document.querySelectorAll(sel + " .rv-stamp")].every(e => e.getClientRects().length), sel), `1280px ${v}: the stamp stays on the big cover`);
      ok(m.length && m.every(x => !x.shown && !x.row && x.small.length === acts.length && (v === "writing" || !x.dots)), `1280px ${v}: still cards, with their buttons on them: ` + JSON.stringify(m.map(x => [x.shown, x.row, x.small, x.dots])));
    }
    ok(!p.errs.length, "1280px: no page errors: " + p.errs.join(" | ")); await p.done();
  }
  await browser.close(); server.close();
  console.log(process.exitCode ? "rv-phone-rows: FAILED" : `rv-phone-rows: ${checks} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
