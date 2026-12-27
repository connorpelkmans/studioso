// node tests/smart-review.e2e.js
// Smart Review on the deck page: the one mastery figure (% known), the progress panel (exam forecast from the scheduler,
// the next 7 days, Weak Spots, More Stats; a blurred peek on the free plan), the header (Study, Learn, Practice Quiz, More; on a phone Practice Quiz moves under More), exam-aware
// timing (a card of a deck an exam topic links comes due before the exam), the Review hero's "N due today, M for <exam>", picture
// card thumbnails, and From Slides or a Photo beside Add Card.
const assert = require("assert");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
// SHOTS=<folder>: the locked look saved at 390x844 and 1280x900, deviceScaleFactor 2
const SHOTS = process.env.SHOTS || "";
async function twoShots(page, name, sel){
  if (!SHOTS) return; require("fs").mkdirSync(SHOTS, {recursive: true});
  const vp = page.viewportSize();
  for (const [w, h, t] of [[390, 844, "phone"], [1280, 900, "desktop"]]) {
    await page.setViewportSize({width: w, height: h}); await page.waitForTimeout(500);
    if (sel) await page.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({block: "center"}); }, sel); await page.waitForTimeout(300);
    await page.screenshot({path: require("path").join(SHOTS, `${name}-${t}.png`)});
  }
  await page.setViewportSize(vp); await page.waitForTimeout(300);
}
// some review history on the Mechanics deck (the Midterm's Kinematics and Forces topics link it)
const seed = () => {
  const s = F.SEED(), d1 = s.decks[0];
  d1.cards.forEach((c, i) => { if (i < 7) Object.assign(c, {seen: 3 + i, right: 2 + (i % 3), wrong: i % 4, box: 1 + (i % 4), last: F.plus(-2 - i), due: F.plus(i % 5 - 1)}); });
  return s;
};
const mk = async (browser, w, h, o) => {
  const r = await F.mk(browser, w, h, Object.assign({seed: seed(), dsf: SHOTS ? 2 : 1}, o || {}));
  await r.page.evaluate(() => { const T = window.__sbProStudy; window.__T = T; });
  if (!(o && o.free)) await r.page.evaluate(() => { SBPRO.locked = () => false; SBPRO.isPro = () => true; });
  await F.putPicture(r.page);
  await r.page.evaluate(() => { const T = window.__T; T.ui.tab = "flashcards"; T.ui.deckId = "d1"; T.ui.fc = null; T.render(); }); await r.page.waitForTimeout(500);
  return r;
};

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    {
      const {ctx, page} = await mk(browser, 1280, 900);
      const p = await page.evaluate(() => { const q = s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; };
        return {fc: q(".dk-prog .dk-fc"), panel: q(".dk-prog"), studies: document.querySelectorAll('#view [data-act="fc-study"]').length, go: q('.deck-head .btn.primary[data-act="fc-study"]'), chart: document.querySelectorAll(".dk-prog .dk-ahead .fh-col").length, days: [...document.querySelectorAll(".dk-prog .fh-x")].map(x => x.textContent),
          weak: [...document.querySelectorAll(".dk-prog .dk-wc")].map(x => x.innerText.replace(/\s+/g, " ")), more: !!document.querySelector('.dk-prog [data-act="pro-dk-stats"]'), listen: !!document.querySelector('.dk-prog [data-act="ls-open"]'),
          stat: q(".deck-head .deck-stats"), primaries: [...document.querySelectorAll("#view .deck-head .btn.primary, #view .dk-prog .btn.primary")].filter(b => b.offsetParent).map(b => b.textContent.trim())}; });
      ok(/^Midterm, Oct 14: on track to remember \d+% of the 7 cards you've studied$/.test(p.fc), "the panel forecasts the linked exam from the scheduler: " + p.fc);
      ok(/\d+ cards \d+ due \d+ new \d+% known/i.test(p.stat) && !/mastered/.test(p.stat), "the header has the counts and % known (no 'mastered'): " + p.stat);
      ok(!/% known|due today|\d+ new\b/.test(p.panel.replace(/on track to remember[^.]*?studied/, "")), "and the panel doesn't say them again: " + p.panel.slice(0, 120));
      ok(/^Study \d+ Due$/.test(p.go) && p.listen, "Study N Due is in the header, and Listen in the panel: " + p.go);
      ok(JSON.stringify(p.primaries) === JSON.stringify([p.go]) && p.studies === 1 && Number(p.go.match(/\d+/)[0]) === Number(p.stat.match(/(\d+) due/i)[1]), "it's the page's one Study button, with the header's due count: " + JSON.stringify(p.primaries));
      ok(p.chart === 7 && p.days[0] === "Today" && p.days.length === 7, "a 7-day chart with day labels: " + p.days.join(" "));
      ok(p.weak.length >= 1 && p.weak.length <= 5 && /Missed \d+ times?/.test(p.weak[0]), "Weak Spots, the most-missed cards: " + p.weak.join(" | "));
      ok(p.more, "More Stats opens the old charts");
      const hd = await page.evaluate(() => ({out: [...document.querySelectorAll('[data-fc-deck="d1"] .row-actions > .btn, [data-fc-deck="d1"] .row-actions > .ra-more > .ra-more-btn')].map(b => b.textContent.trim()), more: [...document.querySelectorAll('[data-fc-deck="d1"] .ra-menu .btn')].map(b => b.dataset.act)}));
      ok(JSON.stringify(hd.out) === JSON.stringify([p.go, "Learn", "Practice Quiz", "More"]) && hd.more.includes("mt-start") && hd.more.includes("ls-open"), "the header: Study, Learn, Practice Quiz, More (Match and Listen inside): " + hd.out.join(", "));
      // the tile on the Review tab says % known too
      const tile = await page.evaluate(() => { const T = window.__T; T.ui.deckId = null; T.render(); return document.querySelector('.rv-deck[data-rv="d1"] .mastery').getAttribute("aria-label"); });
      ok(/^\d+% known$/.test(tile), "the deck tile's bar is % known: " + tile);
      // the Review hero: N due today, M for the exam
      const hero = await page.evaluate(() => document.querySelector(".rv-hero h3").textContent);
      ok(/^\d+ due today, \d+ for Midterm$/.test(hero), "the Review hero counts the cards due for the exam: " + hero);
      // exam-aware: a Good on a strong card can't land after the day before the Midterm
      const cap = await page.evaluate(() => { const T = window.__T, d = T.clone(T.state().decks.d1), c = d.cards.find(x => x.id === "k4"); Object.assign(c, {box: 5, seen: 20, right: 20, wrong: 0, fs: {s: 200, d: 3}, last: "2026-10-03", due: "2026-10-04"});
        T.applyChanges([{kind: "deck", id: "d1", after: d}], null); return {preview: SBPRO.cardPreview(T.state().decks.d1, T.state().decks.d1.cards.find(x => x.id === "k4"), "easy")}; });
      ok(cap.preview > F.EXAM, "without the cap, Smart would put an easy card after the exam: " + cap.preview);
      await page.evaluate(() => { const T = window.__T; T.ui.fc = null; T.ui.deckId = "d1"; T.render(); });
      await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "fc-study"; b.dataset.id = "d1"; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); });
      await page.waitForTimeout(300);
      const q = await page.evaluate(() => window.__T.ui.fc.q.map(x => x.cardId));
      ok(q.includes("k4"), "the strong card is in today's review");
      while ((await page.evaluate(() => { const f = window.__T.ui.fc; return f && f.q[f.i] ? f.q[f.i].cardId : null; })) !== "k4") { await page.click('[data-act="fc-flip"]'); await page.click('[data-act="fc-rate"][data-id="good"]'); await page.waitForTimeout(80); }
      await page.click('[data-act="fc-flip"]'); await page.click('[data-act="fc-rate"][data-id="easy"]'); await page.waitForTimeout(200);
      // a card this strong is still remembered on the day (Smart Review's own estimate), so it isn't pulled in: the week before the
      // Midterm goes to the cards that need it. A weak card's is (its review falls after the exam, and its recall that day is low)
      const ex = await page.evaluate(E => { const d = window.__T.state().decks.d1, c = d.cards.find(x => x.id === "k4");
        const weak = Object.assign({}, c, {fs: {s: 4, d: 7}, last: new Date(Date.now() - 864e5).toISOString().slice(0, 10)});
        return {due: c.due, safe: SBPRO.examSafe(d, c, E), weak: SBPRO.examSafe(d, weak, E)}; }, F.EXAM);
      ok(ex.due > F.plus(0) && ex.safe && !ex.weak, `rated Easy, a strong card keeps its own schedule (${ex.due}): it's still remembered on the Midterm, and a weak card isn't`);
      await page.evaluate(() => { const T = window.__T; T.ui.fc = null; T.ui.deckId = "d1"; T.render(); }); await page.waitForTimeout(300);
      ok(await page.locator(".fc-cell.fc-pic img.fc-thumb").count() === 3, "picture cards show their picture in the card grid");
      await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "fc-add"; b.dataset.id = "d1"; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); });
      await page.waitForSelector("#dlg .fc-pic-add");
      ok(/^From Slides or a Photo$/.test((await page.textContent('#dlg .fc-pic-add [data-act="pro-cf-open"]')).trim()), "From Slides or a Photo sits in Add Card");
      await page.evaluate(() => window.__T.dlg().close());
      ok(page.errs.length === 0, "no console errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      const {ctx, page} = await mk(browser, 390, 844);
      ok(await F.noHScroll(page), "the deck page fits a phone");
      // on a phone Study and Learn stay beside More, and Practice Quiz moves under More (97-learn.js)
      const hd = await page.evaluate(() => ({out: [...document.querySelectorAll('[data-fc-deck="d1"] .row-actions > .btn, [data-fc-deck="d1"] .row-actions > .ra-more > .ra-more-btn')].filter(b => b.getBoundingClientRect().width > 0).map(b => b.textContent.trim()), more: [...document.querySelectorAll('[data-fc-deck="d1"] .ra-menu .btn')].map(b => b.dataset.act)}));
      ok(JSON.stringify(hd.out) === JSON.stringify(["Study 4 Due", "Learn", "More"]) && hd.more.includes("fc-quiz"), "on a phone: Study, Learn, More, with Practice Quiz under More: " + hd.out.join(", ") + " | " + hd.more.join(", "));
      ok(page.errs.length === 0, "no console errors (phone): " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      const {ctx, page} = await mk(browser, 1280, 900, {free: true});
      const f = await page.evaluate(() => ({peek: !!document.querySelector(".dk-prog .pro-peek .pro-peek-in[inert] .dk-fc"), cta: (document.querySelector(".dk-prog .pro-peek-cta") || {}).innerText || "", week: document.querySelectorAll(".dk-prog .dk-ahead .fh-col").length, weak: document.querySelectorAll(".dk-prog .dk-wc").length}));
      // (E1: the shared locked look; the deck's exam can be the term's free one, so its button is Try Free on This Exam)
      ok(f.peek && /Try Free on This Exam/.test(f.cta) && f.week === 7 && f.weak > 0, "free: the panel shows, with the forecast line as a blurred peek: " + JSON.stringify(f));
      await twoShots(page, "locked-smart-review-forecast-free", ".dk-prog .pro-peek");
      const prev = await page.evaluate(() => { const d = window.__T.state().decks.d1; return SBPRO.cardPreview(d, d.cards[0], "good"); });
      ok(prev === "", "free: decks review on the Classic steps");
      await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "fc-add"; b.dataset.id = "d1"; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); });
      await page.waitForSelector("#dlg .fc-pic-add");
      ok(await page.locator('#dlg .fc-pic-add [data-act="pro-cf-open"] .pro-badge').count() === 1, "free: From Slides or a Photo shows, tagged PRO");
      await page.click('#dlg .fc-pic-add [data-act="pro-cf-open"]'); await page.waitForTimeout(400);
      ok(await page.locator("dialog[open] .plan-sheet").count() === 1, "free: it opens the Pro sheet");
      ok(page.errs.length === 0, "no console errors (free): " + page.errs.join(" | "));
      await ctx.close();
    }
  } finally { await browser.close(); }
  console.log(`smart-review.e2e.js: ${n} checks passed`);
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
