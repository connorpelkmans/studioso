// node tests/tab-row-height.e2e.js: on a phone, the row of buttons under a page's tabs is one height on every page. Grades' round Print and
// Options buttons were 2px taller and stretched the whole row
const path = require("path"), assert = require("assert"), {chromium, executablePath} = require("./pw");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const quiz = {id: "z1", title: "Cell Quiz", created: 1, questions: [{id: "q1", type: "single", stem: "Q", options: ["A", "B"], correct: [1]}], results: []};
const SEED = {v: 2, updated: 1, files: [], notes: [], events: [], settings: {},
  courses: [{id: "c1", name: "Biology", code: "BIOS 230", color: "#C9702B", meetings: [], maps: [{id: "m1", name: "Alpha Map", auto: false, at: 3, created: 3, add: [{id: "a", label: "One"}]}]}],
  decks: [{id: "d1", name: "Cells", courseId: "c1", created: 1, cards: [{id: "k1", front: "A", back: "B", box: 0}], aiQuizzes: [quiz]}],
  tasks: [{id: "w1", title: "Research Essay", courseId: "c1", type: "Assignment", due: new Date(Date.now() + 6 * 864e5).toISOString().slice(0, 10), status: "todo", created: 1, checklist: [], dependsOn: [], history: []}]};
const PAGES = ["schedule", "calendar", "timeline", "notes", "courses", "grades", "writing", "files", "flashcards", "quizzes", "maps", "present"];
(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    for (const width of [320, 402]) {
      const page = await (await browser.newContext({viewport: {width, height: 874}, isMobile: true, hasTouch: true, serviceWorkers: "block"})).newPage();
      await page.addInitScript(s => { window.__SB_TEST = true; for (const [k, v] of [["studioso:sb", '"local"'], ["sb:onboarded", "1"], ["studyboard:tour", "done"], ["studioso:welcomed", "1"], ["coursework:v2", JSON.stringify(s)]]) localStorage.setItem(k, v); }, SEED);
      await page.goto("file://" + path.join(__dirname, "..", "index.html")); await page.waitForFunction(() => window.__sbSync && window.SBCMAP && window.SBPRESENT); await page.waitForTimeout(400);
      for (const v of PAGES) {
        await page.evaluate(v => { const S = window.__sbSync, u = S.ui; u.fc = u.deckId = u.courseId = null; u.filter = "all"; u.courseTab = "";
          if (v === "grades" || v === "writing") { u.tab = "courses"; u.courseTab = v; } else if (["quizzes", "maps", "present", "flashcards"].includes(v)) { u.tab = "flashcards"; u.rvView = v === "flashcards" ? "cards" : v; } else u.tab = v;
          S.render(); scrollTo(0, 0); }, v); await page.waitForTimeout(300);
        // the first line of buttons under the tabs (a closed menu's items and the page's own cards aren't part of it)
        const row = await page.evaluate(() => { const b = [...document.querySelectorAll("#view .btn.small, #view .icon-btn, #view .cs-custom")].filter(e => !e.closest(".ph-menu, .card, article, li, .nb-tools, .card-lg") && e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return {t: (e.innerText || e.getAttribute("aria-label") || "").trim().slice(0, 14), h: Math.round(r.height * 10) / 10, y: r.top + r.height / 2}; }).filter(x => x.y > 125 && x.y < 185);
          const y = Math.min(...b.map(x => x.y)); return b.filter(x => x.y - y < 8); });
        ok(row.length && row.every(x => Math.abs(x.h - 40) < .6), `${width}px ${v}: every button in the row is 40px tall: ` + row.map(x => `${x.t} ${x.h}`).join(", "));
      }
    }
    console.log("tab-row-height.e2e: " + n + " checks passed");
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
