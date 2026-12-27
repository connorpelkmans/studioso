// Suspended cards: kept with their progress, but out of reviews, Learn and quizzes until unsuspended.
//  - the deck's counts leave a suspended card out, and "Suspended (N)" lists them
//  - Suspend and Unsuspend from the card's sheet
//  - Learn only offers itself while enough unsuspended cards are left
const path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const FILE = "file://" + path.join(__dirname, "..", "index.html");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const NOW = new Date(2027, 1, 15, 9, 0, 0);
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const plus = k => { const d = new Date(NOW); d.setDate(d.getDate() + k); return iso(d); };
const card = (id, extra) => Object.assign({id, front: "Front " + id, back: "Back " + id, box: 2, due: plus(-1), seen: 3, right: 2, wrong: 1, last: plus(-4)}, extra || {});
const SEED = {v: 2, updated: 1, files: [], events: [], tasks: [], notes: [],
  courses: [{id: "jp", name: "Intermediate Japanese II", code: "JAPN 202", color: "#E0563B"}],
  decks: [{id: "d1", name: "Kanji", courseId: "jp", cards: [card("a"), card("b"), card("c"), card("d"), card("leech", {suspended: true, wrong: 9, lapses: 8})]}],
  settings: {dailyHours: 3}};

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({viewport: {width: 1280, height: 860}});
    await ctx.clock.install({time: NOW});
    await ctx.addInitScript(seed => {
      window.__SB_TEST = true;
      try { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("coursework:v2", JSON.stringify(seed)); } } catch (e) {}
    }, SEED);
    const page = await ctx.newPage(); const errs = [];
    page.on("pageerror", e => errs.push(e.message));
    await page.goto(FILE);
    await page.waitForFunction(() => window.__sbSync);
    const deckPage = () => page.evaluate(() => { const S = window.__sbSync; S.ui.tab = "flashcards"; S.ui.deckId = "d1"; S.render(); });
    const strip = () => page.evaluate(() => [...document.querySelectorAll(".ds-strip .ds")].map(x => x.textContent.replace(/\s+/g, " ").trim()));
    const cardsOf = () => page.evaluate(() => window.__sbSync.state.decks.d1.cards.map(c => [c.id, !!c.suspended, c.box, c.right]));

    await deckPage();
    let s = await strip();
    ok(s[0] === "4 cards" && s[1] === "4 due", "a suspended card is left out of the deck's cards and due counts: " + s.join(" | "));
    ok(await page.locator('[data-act="fc-susp-view"]', {hasText: "Suspended (1)"}).count() === 1, "the deck says it has 1 suspended card");
    ok(await page.locator('[data-act="lrn-start"]').count() === 1, "4 cards left: Learn is offered");

    // Suspended (1) shows only the suspended card, marked
    await page.click('[data-act="fc-susp-view"]');
    const shown = await page.evaluate(() => [...document.querySelectorAll(".fc-list .fc-row")].map(r => [r.querySelector(".fc-front").textContent, !!r.querySelector(".fc-susp"), r.classList.contains("is-susp")]));
    ok(shown.length === 1 && shown[0][0] === "Front leech" && shown[0][1] && shown[0][2], "Suspended (1) lists just that card, marked Suspended: " + JSON.stringify(shown));

    // unsuspend it from its sheet: back in the counts, progress kept
    await page.click('.fc-row [data-act="fc-card"]');
    await page.waitForSelector("#cdSusp");
    ok(/Unsuspend/.test(await page.textContent("#cdSusp")) && await page.locator(".fc-susp-note").count() === 1, "its sheet says it's suspended and offers Unsuspend");
    await page.click("#cdSusp"); await page.waitForTimeout(200);
    let cs = await cardsOf();
    ok(!cs.find(c => c[0] === "leech")[1], "Unsuspend clears it: " + JSON.stringify(cs.find(c => c[0] === "leech")));
    s = await strip();
    ok(s[0] === "5 cards" && s[1] === "5 due" && await page.locator('[data-act="fc-susp-view"]').count() === 0, "it's back in the counts, and the Suspended list goes: " + s.join(" | "));

    // suspend two from their sheets: kept with progress, out of the counts, and Learn steps aside below 4 cards
    for (const id of ["a", "b"]) {
      await page.click(`[data-act="fc-card"][data-id="${id}"]`); await page.waitForSelector("#cdSusp");
      ok(/^Suspend$/.test((await page.textContent("#cdSusp")).trim()), `card ${id}'s sheet offers Suspend`);
      await page.click("#cdSusp"); await page.waitForTimeout(200);
    }
    cs = await cardsOf();
    ok(cs.filter(c => c[1]).map(c => c[0]).join() === "a,b" && cs.find(c => c[0] === "a")[2] === 2 && cs.find(c => c[0] === "a")[3] === 2, "Suspend keeps the card and its progress: " + JSON.stringify(cs));
    s = await strip();
    ok(s[0] === "3 cards" && s[1] === "3 due", "two suspended: 3 cards, 3 due: " + s.join(" | "));
    ok(await page.locator('[data-act="lrn-start"]').count() === 0, "3 cards left: Learn isn't offered");
    ok(/Suspended \(2\)/.test(await page.textContent('[data-act="fc-susp-view"]')), "Suspended (2)");

    // the review queue from the Flashcards page leaves them out too
    const due = await page.evaluate(() => { const S = window.__sbSync; S.ui.deckId = null; S.render(); return (document.querySelector(".fc-hero, .rv-hero, #view") || document.body).innerText; });
    ok(/\b3 (cards? )?due\b/i.test(due) && !/\b[45] (cards? )?due\b/i.test(due), "the Flashcards page counts 3 due: " + (due.match(/\d+ (cards? )?due/i) || [""])[0]);

    // a suspended card survives a reload
    await page.reload(); await page.waitForFunction(() => window.__sbSync);
    cs = await cardsOf();
    ok(cs.filter(c => c[1]).length === 2, "suspended cards stay suspended after a reload");
    ok(!errs.length, "no page errors: " + errs.join("; "));
    console.log(`\ncard-suspend: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
