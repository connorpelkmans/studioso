// node tests/deck-header-stats.e2e.js
// On a computer the counts of a flashcard deck or quiz stand at the right of its header, level with the name, not under it. In a narrow
// window and on a phone, where a name beside them would be squeezed, they stay under it.
const path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  const browser = await chromium.launch({executablePath}), errs = [];
  try {
    const page = await browser.newPage({viewport: {width: 1440, height: 900}}); page.on("pageerror", e => errs.push(e.message));
    await page.addInitScript(() => { window.__SB_TEST = true; localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:tour", "1"); });
    await page.goto("file://" + path.join(__dirname, "..", "index.html")); await page.waitForFunction(() => window.__sbSync && window.__sbSync.ui, null, {timeout: 20000}); await page.waitForTimeout(1500);
    const show = (what, name) => page.evaluate(([what, name]) => {
      document.querySelectorAll("dialog[open]").forEach(d => d.close());
      const S = window.__sbSync, st = S.state;
      st.decks.hd1 = {id: "hd1", name, courseId: null, created: 1, updated: 1, quizzes: [{at: 1, score: 3, total: 4}], cards: [1, 2, 3].map(i => ({id: "k" + i, front: "Front " + i, back: "Back " + i, box: 0})),
        aiQuizzes: [{id: "qz1", title: name, created: 1, results: [{at: 1, score: 2, total: 4}, {at: 2, score: 3, total: 4}],
          questions: [1, 2, 3, 4].map(i => ({id: "q" + i, type: "single", stem: "Which part? " + i, options: ["A", "B"], correct: [0], rationale: "x"}))}]};
      Object.assign(S.ui, {tab: "flashcards", fc: null, deckId: what === "deck" ? "hd1" : null, rvView: what === "deck" ? "cards" : "quizzes", qzOpen: what === "deck" ? null : "hd1:qz1"});
      S.render();
    }, [what, name]);
    const at = async width => { await page.setViewportSize({width, height: 900}); await page.waitForTimeout(400); return page.evaluate(() => {
      const r = s => { const b = document.querySelector("#view .dk2 " + s).getBoundingClientRect(); return {l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width}; };
      const btn = [...document.querySelectorAll("#view .dk2 .row-actions .btn")].map(b => b.getBoundingClientRect()).filter(b => b.width);
      return {h: document.querySelector("#view .deck-head.dk2").getBoundingClientRect().toJSON(), name: r("h2"), box: r(".ds-strip"), btnR: Math.max(...btn.map(b => b.right)), btnB: Math.max(...btn.map(b => b.bottom))}; }); };
    const LONG = "Nervous System Vocabulary and the Autonomic Pathways of the Heart, Part Two";
    for (const what of ["deck", "quiz"]) for (const name of ["Heart Terms", LONG]) {
      await show(what, name); const tag = `${what}, ${name === LONG ? "long" : "short"} name: `;
      for (const w of [1700, 1440, 1200]) { const m = await at(w);
        ok(m.box.l >= m.name.r && m.box.t < m.name.b && m.box.b > m.name.t, `${tag}the counts are beside the name at ${w}px`);
        ok(Math.abs(m.box.r - m.btnR) <= 4 && m.box.t >= m.btnB, `${tag}they line up under the header's buttons at ${w}px`);
        ok(m.box.l - m.name.l >= 220 && m.h.bottom - m.box.b >= 8, `${tag}the name has room and the box clears the header's edge at ${w}px`); }
      for (const w of [1024, 390]) { const m = await at(w);
        ok(m.box.t >= m.name.b && m.box.r <= m.h.right && m.h.bottom - m.box.b >= 8, `${tag}they stay under the name at ${w}px`); }
    }
    ok(!errs.length, "no page errors " + errs.join(" | "));
    console.log(`deck-header-stats.e2e: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
