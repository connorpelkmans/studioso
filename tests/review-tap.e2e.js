// node tests/review-tap.e2e.js
// One tap on a card in Review (a deck, a quiz) opens it, whatever the browser does with the tap afterwards: iOS sometimes spends a first tap on
// "pointing at" the card and sends no click at all (stood in for here by throwing the browser's own clicks away). A scroll, a hold and a second
// finger don't open anything, a tap opens once only, and a touch screen gets none of the cards' hover looks
const path = require("path"), assert = require("assert"), fs = require("fs");
const {chromium, executablePath} = require("./pw");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const cards = k => [...Array(6)].map((_, i) => ({id: k + i, front: "Term " + i, back: "Meaning " + i, box: 0, seen: 0, right: 0, wrong: 0}));
const quiz = {id: "q1", title: "Mechanics Quiz", created: 1, questions: [...Array(3)].map((_, i) => ({id: "qq" + i, type: "single", stem: "Question " + i, options: ["A one", "B two", "C three"], correct: [1]})), results: []};
const SEED = {v: 2, updated: 1, settings: {}, notes: [], files: [], events: [], tasks: ["Hey", "Second task"].map((title, i) => ({id: "t" + i, title, type: "Assignment", courseId: "c1", due: "2099-01-0" + (i + 1), status: "todo", hours: 2, created: 1})), courses: [{id: "c1", name: "Physics", code: "PHYS 1", color: "#3B6FE0"}],
  decks: [...Array(9)].map((_, i) => Object.assign({id: "d" + i, name: "Deck " + i, courseId: "c1", created: 9 - i, cards: cards("k" + i)}, i ? {} : {aiQuizzes: [quiz]}))};
(async () => {
  const browser = await chromium.launch({executablePath}), errs = [];
  try {
    for (const nativeClicks of [false, true]) {
      const ctx = await browser.newContext({viewport: {width: 402, height: 874}, isMobile: true, hasTouch: true});
      await ctx.addInitScript(([seed, keep]) => {
        for (const k of [["studioso:sb", '"local"'], ["sb:onboarded", "1"], ["studyboard:tour", "1"], ["studioso:welcomed", "1"], ["studioso:tour", "done"], ["coursework:v2", JSON.stringify(seed)]]) localStorage.setItem(k[0], k[1]);
        window.__acts = [];
        window.addEventListener("click", e => { if (!keep && e.isTrusted) { e.stopImmediatePropagation(); e.preventDefault(); return; } const a = e.target.closest && e.target.closest("[data-act]"); if (a) window.__acts.push(a.dataset.act); }, true);
      }, [SEED, nativeClicks]);
      const page = await ctx.newPage(); page.on("pageerror", e => errs.push(e.message)); const cdp = await ctx.newCDPSession(page), how = nativeClicks ? "" : " with no click from the browser";
      await page.goto("file://" + path.join(__dirname, "..", "index.html")); await page.waitForTimeout(1500);
      const touch = (type, pts) => cdp.send("Input.dispatchTouchEvent", {type, touchPoints: pts.map((p, i) => ({x: p[0], y: p[1], id: i}))});
      const list = async v => { await page.evaluate(v => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); document.querySelector('nav.tabs [data-tab="flashcards"]').click(); if (v) document.querySelector(`[data-act="rv-view"][data-id="${v}"], [data-act="rv-tab"][data-id="${v}"]`).click(); window.scrollTo(0, 0); }, v || ""); await page.waitForTimeout(450); await page.evaluate(() => { window.__acts.length = 0; }); };
      const at = async sel => { await page.evaluate(s => document.querySelector(s).scrollIntoView({block: "center"}), sel); await page.waitForTimeout(250); return page.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel); };
      const tap = async sel => { const p = await at(sel); await touch("touchStart", [p]); await page.waitForTimeout(60); await touch("touchEnd", []); await page.waitForTimeout(450); };
      const acts = () => page.evaluate(() => window.__acts.join(",")), title = () => page.evaluate(() => { const h = document.querySelector("#view .deck-head"); return h ? h.textContent : ""; });
      for (const [sel, what] of [['[data-rv="d0"] .rv-peek', "the first deck's picture"], ['[data-rv="d0"] .rv-nm', "the first deck's name"], ['[data-rv="d2"] .rv-nm', "another deck's name"], ['[data-rv="d0"] .rv-sub', "the first deck's due line"], ['[data-rv="d0"] .rv-known', "its progress bar"]]) {
        await list("cards"); await tap(sel); const a = await acts(); ok(/Deck/.test(await title()) && a === "fc-open", `one tap on ${what} opens it, once${how}: ${a}`);
      }
      await list("cards"); await tap('[data-rv="d1"] .rv-dots'); ok(await page.evaluate(() => !!document.querySelector(".feel-menu")) && await acts() === "rv-more", "the ... menu opens" + how);
      await page.keyboard.press("Escape"); await list("cards"); await tap('[data-rv="d1"] .rv-go'); ok(/^fc-study/.test(await acts()), "Study starts" + how);
      await page.reload(); await page.waitForTimeout(1300);
      await list("quizzes"); await tap(".rv-quiz .rv-nm"); ok(await acts() === "qz-open" && !await page.evaluate(() => document.querySelector(".rv-quiz")), "one tap on a quiz opens it" + how);
      await page.reload(); await page.waitForTimeout(1300);
      await list("cards"); let sp = await at('[data-rv="d0"] .rv-nm'); await touch("touchStart", [sp]); await page.waitForTimeout(400); await touch("touchEnd", []); await page.waitForTimeout(400); ok(/Deck/.test(await title()), "an unhurried tap (0.4 s) opens it too" + how);
      // the whole card gives under a finger anywhere that opens it, and lets go after; Study and the ... menu don't move the card
      for (const [v, card, part, gives] of [["cards", "d1", ".rv-peek", true], ["cards", "d1", ".rv-nm", true], ["cards", "d1", ".rv-sub", true], ["cards", "d1", ".rv-known", true], ["cards", "d1", ".rv-go", false], ["cards", "d1", ".rv-dots", false], ["quizzes", "", ".rv-peek", true], ["quizzes", "", ".rv-nm", true]]) {
        await list(v); const c = card ? `[data-rv="${card}"]` : ".rv-quiz", q = await at(`${c} ${part}`); await touch("touchStart", [q]); await page.waitForTimeout(260);
        const w = await page.evaluate(c => { const e = document.querySelector(c); return new DOMMatrix(getComputedStyle(e).transform).a; }, c);
        await touch("touchMove", [[q[0], q[1] - 40]]); await page.waitForTimeout(260); const after = await page.evaluate(c => new DOMMatrix(getComputedStyle(document.querySelector(c)).transform).a, c); await touch("touchCancel", []);
        ok((gives ? Math.abs(w - .985) < .002 : w === 1) && after === 1, `a finger on ${v} ${part} ${gives ? "shrinks the whole card a little" : "leaves the card as it is"}, and it's back once the finger moves off: ${w}, ${after}`);
      }
      // a redraw while the finger is down
      await list("cards"); let p = await at('[data-rv="d1"] .rv-nm'); await touch("touchStart", [p]); await page.evaluate(() => { const g = document.querySelector(".rv-grid"); g.replaceWith(g.cloneNode(true)); }); await touch("touchEnd", []); await page.waitForTimeout(400); ok(/Deck/.test(await title()), "a tap still opens the deck when the page is redrawn under it");
      // not taps
      await list("cards"); p = await at('[data-rv="d1"] .rv-nm'); await touch("touchStart", [p]); for (let i = 1; i < 6; i++) await touch("touchMove", [[p[0], p[1] - i * 20]]); await touch("touchEnd", []); await page.waitForTimeout(500); ok(!await title() && !await acts(), "a scroll that starts on a card opens nothing");
      await list("cards"); p = await at('[data-rv="d1"] .rv-nm'); await touch("touchStart", [p]); const up = await page.waitForFunction(() => document.body.classList.contains("rv-dragging"), null, {timeout: 8000}).then(() => true, () => false); await touch("touchEnd", []); await page.waitForTimeout(600); ok(up && !await title(), "a held card is picked up, not opened");
      await list("cards"); p = await at('[data-rv="d1"] .rv-nm'); await touch("touchStart", [p, [p[0], p[1] + 90]]); await touch("touchEnd", []); await page.waitForTimeout(400); ok(!await title(), "two fingers open nothing");
      // a task's title in Today's Plan stays where it is under a finger
      await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); document.querySelector('nav.tabs [data-tab="board"]').click(); }); await page.waitForTimeout(500);
      for (const [btn, words] of [[".nu-title", ".nu-tt"], [".plan-main", ".task-title"]]) {
        await at(`#view ${btn} ${words}`); const box = () => page.evaluate(([b, w]) => { const e = document.querySelector(`#view ${b} ${w}`), r = e.getBoundingClientRect(); return {x: r.left, w: r.width, line: getComputedStyle(e).textDecorationLine, dim: +getComputedStyle(e.closest("button")).opacity}; }, [btn, words]);
// (pressed as the browser marks it: touches sent this way don't set :active by themselves)
        await cdp.send("DOM.enable"); await cdp.send("CSS.enable"); const {root} = await cdp.send("DOM.getDocument"), {nodeId} = await cdp.send("DOM.querySelector", {nodeId: root.nodeId, selector: "#view " + btn}), force = l => cdp.send("CSS.forcePseudoState", {nodeId, forcedPseudoClasses: l});
        const was = await box(); await force(["active", "hover"]); await page.waitForTimeout(400); const down = await box(); await force([]);
        ok(down.x === was.x && down.w === was.w && down.line === "none" && down.dim < 1, `${btn}: the words don't move or get a line under them when pressed, they dim: ${JSON.stringify(down)}`);
      }
      await ctx.close();
    }
    // hover looks: a mouse only
    const css = ["99-rv-cards.css", "99-present.css"].map(f => fs.readFileSync(path.join(__dirname, "..", "src", "css", f), "utf8")).join("\n"), bare = css.split("\n").filter(l => /\.rv-(card|deck|quiz|pres|ib):hover/.test(l) && !/hover:hover/.test(l));
    ok(!bare.length, "every hover look on these cards is for a mouse only " + bare.join(" | "));
    ok(!errs.length, "no page errors " + errs.join(" | ")); console.log("review-tap.e2e: " + n + " checks passed");
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
