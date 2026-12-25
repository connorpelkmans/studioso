// node tests/listen.e2e.js
// Listen (SBLISTEN): Read or Listen on Start Review, the contract open({cards?, deckIds?, examId?, topicId?, text?, title?}),
// I Wasn't Sure (the button and the U key; the headphones' previous key calls the same), "Study the N You Marked" (due today, then Study on just those),
// the exam topic's readiness record (SBPREP.record src "listen"), picture cards said as skipped, a class recap read aloud from
// Capture This Class's saved class page, Voice and Pace folded, and the free 3-card preview. Speech is stubbed.
const assert = require("assert");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const RECAP = "Key points\n- Momentum is mass times velocity.\n- In a closed system momentum is conserved, so the total before a collision equals the total after.\n\nImpulse is the change in momentum. It equals the average force times the time it acts, which is why airbags work by making the stop take longer.\n\nElastic collisions keep kinetic energy too; inelastic ones lose some to heat and sound.";
// (the cards were studied yesterday: Listen only counts cards studied before toward readiness)
const seed = () => { const s = F.SEED(); s.decks[0].cards.forEach(c => { if (!c.draft) Object.assign(c, {seen: 1, right: 1, box: 1, last: F.plus(-1), due: F.plus(0)}); }); s.files = [{id: "f9", name: "PHYS 101 Lecture 5", folderId: "lectures", courseId: "c1", created: F.NOW.getTime() - 864e5, size: 10, type: "text/plain", tr: {text: RECAP}, lec: {src: "paste", sum: RECAP}}]; return s; };
// the device's voice, stubbed: each utterance ends after a moment; window.__said keeps what was read
const STUB = () => {
  window.__said = [];
  const fake = {speaking: false, pending: false, paused: false, cancel(){}, pause(){}, resume(){}, getVoices: () => [{name: "Samantha", lang: "en-US", voiceURI: "Samantha", default: true, localService: true}],
    speak(u){ window.__said.push(u.text); setTimeout(() => u.onend && u.onend(), 5); }};
  Object.defineProperty(window, "speechSynthesis", {value: fake, configurable: true});
  window.SpeechSynthesisUtterance = function(t){ this.text = t; };
};
const mk = async (browser, w, h, o) => {
  const r = await F.mk(browser, w, h, Object.assign({seed: seed()}, o || {}));
  await r.page.evaluate(STUB);
  // the app's own names, for the steps below (the app keeps them in its own scope; 99-pro.js lends them to tests)
  await r.page.evaluate(() => { const T = window.__sbProStudy; Object.defineProperty(window, "state", {get: T.state, configurable: true}); Object.assign(window, {ui: T.ui, render: T.render, applyChanges: T.applyChanges, clone: T.clone, dlg: T.dlg()});
    const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; window.todayISO = () => iso(new Date()); window.addDays = (s, k) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + k); return iso(d); }; });
  if (!(o && o.free)) await r.page.evaluate(() => { SBPRO.locked = () => false; SBPRO.isPro = () => true; });
  await r.page.evaluate(() => { localStorage.setItem("studyboard:listen", JSON.stringify({gap: 1})); render(); });
  return r;
};
const st = page => page.evaluate(() => { const b = document.querySelector("#dlg .ls-body"); return b ? {deck: b.querySelector(".ls-deck").innerText.replace(/\s+/g, " "), card: (b.querySelector(".ls-card") || {}).innerText || "", skip: (b.querySelector(".ls-skip") || {}).textContent || "", foot: document.querySelector("#dlg .ls-sfoot").innerText.replace(/\s+/g, " ")} : null; });

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    {
      // Pro, a computer
      const {ctx, page} = await mk(browser, 1280, 900);
      ok(await page.evaluate(() => typeof window.SBLISTEN.open === "function" && SBLISTEN.can() && SBLISTEN.minutes("word ".repeat(300)) === 2), "SBLISTEN.open is there, with can() and minutes()");

      /* Start Review: Read or Listen */
      await page.evaluate(() => { ui.tab = "flashcards"; ui.deckId = null; ui.fc = null; render(); }); await page.waitForTimeout(300);
      const hero = await page.evaluate(() => { const g = document.querySelector('.rv-hero [data-act="fc-review-start"]'), l = document.querySelector('.rv-hero [data-act="ls-review"]'); return {go: !!g, listen: l ? l.innerText.trim() : "", primary: l && l.classList.contains("primary")}; });
      ok(hero.go && hero.listen === "Listen" && !hero.primary, "the Review hero offers Listen beside Start Review (Start Review stays the one primary): " + JSON.stringify(hero));
      await page.click('.rv-hero [data-act="ls-review"]'); await page.waitForSelector("#dlg .ls-body");
      let s = await st(page);
      ok(/^Today's review Card 1 of 10$/.test(s.deck), "it opens on every due and new card across the decks Start Review would study: " + s.deck);
      ok(s.skip === "3 picture cards skipped", "picture cards are said to be skipped: " + s.skip);
      const ui0 = await page.evaluate(() => { const d = document.querySelector("#dlg .ls-opts"), c = document.querySelector("#dlg .ls-card").getBoundingClientRect(), p = document.querySelector("#dlg .ls-play").getBoundingClientRect(); return {folded: d && !d.open && /Voice and Pace/.test(d.querySelector("summary").textContent), cardTop: c.top, playBottom: p.bottom, set: [...document.querySelectorAll('#dlg [data-act="ls-set"][data-k="set"]')].map(b => b.textContent + (b.getAttribute("aria-pressed") === "true" ? "*" : ""))}; });
      ok(ui0.folded, "Voice and Pace is folded away");
      ok(JSON.stringify(ui0.set) === JSON.stringify(["Due*", "Weak Spots", "All"]), "Due is the default set, with Weak Spots and All as choices: " + ui0.set.join(", "));
      await page.evaluate(() => dlg.close()); await page.waitForTimeout(150);

      /* An exam topic's cards: I Wasn't Sure, the end, the readiness record */
      await page.evaluate(() => SBLISTEN.open({examId: "ex1", topicId: "t2"})); await page.waitForSelector("#dlg .ls-body");
      s = await st(page);
      ok(/^Forces Card 1 of 8$/.test(s.deck), "open({examId, topicId}) reads the cards the topic links: " + s.deck);
      await page.click('#dlg [data-act="ls-unsure"]');
      ok(await page.evaluate(() => { const b = document.querySelector('#dlg [data-act="ls-unsure"]'); return b.getAttribute("aria-pressed") === "true" && /Marked/.test(b.textContent) && !!document.querySelector("#dlg .ls-card.marked"); }), "I Wasn't Sure marks the card on screen");
      ok(/1 marked/.test((await st(page)).foot) && await page.locator('#dlg .ls-sfoot [data-act="ls-marked"]').count() === 1, "the footer counts it and offers Study the 1 You Marked");
      await page.click('#dlg [data-act="ls-step"][data-id="1"]');
      await page.keyboard.press("u");
      ok(await page.evaluate(() => document.querySelector('#dlg [data-act="ls-unsure"]').getAttribute("aria-pressed") === "true"), "the U key marks a card too");
      await page.click('#dlg [data-act="ls-step"][data-id="1"]');
      const said0 = await page.evaluate(() => window.__said.length);
      await page.click('#dlg [data-act="ls-play"]');
      await page.clock.runFor(4000);
      for (let i = 0; i < 30; i++) { await page.clock.runFor(3000); if (await page.locator("#dlg .ls-end").count()) break; }
      ok(await page.locator("#dlg .ls-end").count() === 1, "the list plays to its end");
      ok(await page.evaluate(n => window.__said.length > n, said0), "and the cards are read aloud");
      s = await st(page);
      const end = await page.evaluate(() => document.querySelector("#dlg .ls-end").innerText.replace(/\s+/g, " "));
      ok(/You heard 8 cards\. You weren't sure of 2\./.test(end), "the end says what was heard and marked: " + end);
      ok(/Counted toward your Midterm: Forces \(6 of 8 known\)/.test(end), "and that it counted toward the exam topic: " + end);
      const ex = await F.exam(page);
      ok(ex.checks && ex.checks.t2 && ex.checks.t2.listen && ex.checks.t2.listen.right === 6 && ex.checks.t2.listen.total === 8, "SBPREP.record(ex1, t2, {src: listen, right: 6, total: 8}) is on the exam: " + JSON.stringify(ex.checks));
      const basis = await page.evaluate(() => (SBPREP.verdicts("ex1").find(v => v.t.id === "t2") || {}).basis || []);
      ok(basis.some(b => /^Listen on .* \(6 of 8 cards known\)$/.test(b)), "the topic's readiness is based on it: " + basis.join(" | "));
      const foot = await page.evaluate(() => [...document.querySelectorAll("#dlg .ls-sfoot .btn")].map(b => b.textContent.trim() + (b.classList.contains("primary") ? "*" : "")));
      ok(JSON.stringify(foot) === JSON.stringify(["Done", "Study the 2 You Marked*"]), "at the end, Study the 2 You Marked is the one primary: " + foot.join(", "));
      await page.screenshot({path: "/tmp/claude-0/s/727993515184/scratchpad/build/A3/t-end.png"});
      // make one of the marked cards a reviewed one, so "due today" has something to move
      await page.evaluate(() => { const d = clone(state.decks.d1); const c = d.cards.find(x => x.id === "k1"); c.seen = 2; c.right = 2; c.box = 2; c.due = addDays(todayISO(), 5); applyChanges([{kind: "deck", id: "d1", after: d}], null); });
      await page.click('#dlg [data-act="ls-marked"]'); await page.waitForTimeout(300);
      const study = await page.evaluate(() => ({mode: ui.fc && ui.fc.mode, q: ui.fc && ui.fc.q.map(x => x.cardId), due: state.decks.d1.cards.find(x => x.id === "k1").due, today: todayISO(), open: dlg.open}));
      ok(study.mode === "study" && JSON.stringify(study.q.slice().sort()) === JSON.stringify(["k1", "k2"]) && !study.open, "Study the 2 You Marked opens Study on just those: " + JSON.stringify(study.q));
      ok(study.due === study.today, "and a marked card already reviewed is due today");
      ok(await page.evaluate(() => (state.tasks.ex1.checks.t2.listen || {}).total === 8), "the record isn't doubled or changed by closing");
      await page.evaluate(() => { ui.fc = null; render(); });

      /* A passage of text: a class recap from Capture This Class's saved class page */
      await F.act(page, "lec-view", "f9"); await page.waitForSelector("#dlg .lec-sumv");
      const lb = await page.evaluate(() => { const b = document.querySelector('#dlg [data-act="lec-listen"]'); return b ? b.textContent.trim() : ""; });
      ok(/^Listen, 1 min$/.test(lb), "the saved class shows Listen, 1 min now that SBLISTEN.open is there: " + lb);
      await page.click('#dlg [data-act="lec-listen"]'); await page.waitForSelector("#dlg .ls-body");
      s = await st(page);
      ok(/^PHYS 101 Lecture 5 Part 1 of \d+$/.test(s.deck) && /Momentum is mass times velocity/.test(s.card), "it reads the recap in parts with the same player: " + s.deck + " / " + s.card.slice(0, 60));
      ok(await page.locator('#dlg [data-act="ls-unsure"], #dlg [data-act="ls-set"]').count() === 0, "a passage has no I Wasn't Sure and no card sets");
      await page.evaluate(() => { window.__said = []; });
      await page.click('#dlg [data-act="ls-play"]');
      for (let i = 0; i < 20; i++) { await page.clock.runFor(2000); if (await page.locator("#dlg .ls-end").count()) break; }
      const saidT = await page.evaluate(() => window.__said.join(" "));
      ok(/Momentum is mass times velocity/.test(saidT) && /airbags/.test(saidT) && /heat and sound/.test(saidT), "the whole recap is read aloud: " + saidT.slice(0, 80));
      ok(/That's the whole recap/.test(await page.textContent("#dlg .ls-end")), "and it says when it's done");
      ok(await F.dlgScroll(page), "nothing overflows sideways");
      await page.evaluate(() => dlg.close());
      ok(page.errs.length === 0, "no console errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      // Pro, a phone: the player is above the fold, nothing overflows
      const {ctx, page} = await mk(browser, 390, 844);
      await page.evaluate(() => SBLISTEN.open({deckIds: ["d1"]})); await page.waitForSelector("#dlg .ls-body"); await page.clock.runFor(800); await page.waitForTimeout(400);
      const fold = await page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(); return {play: r("#dlg .ls-play").bottom, unsure: r('#dlg [data-act="ls-unsure"]').bottom, h: innerHeight}; });
      ok(fold.play < fold.h && fold.unsure < fold.h, "on a phone, the card, Play and I Wasn't Sure are above the fold: " + JSON.stringify(fold));
      ok(await F.dlgScroll(page) && await F.noHScroll(page), "and nothing overflows sideways");
      await page.click("#dlg .ls-opts summary");
      ok(await page.locator("#dlg .ls-opts select[data-ls=voice]").isVisible(), "Voice and Pace opens to the voice, speed and pause");
      await page.evaluate(() => dlg.close());
      await page.evaluate(() => { ui.tab = "flashcards"; ui.deckId = null; ui.fc = null; render(); }); await page.waitForTimeout(300);
      ok(await page.evaluate(() => { const l = document.querySelector('.rv-hero [data-act="ls-review"]'), g = document.querySelector('.rv-hero [data-act="fc-review-start"]'); const a = l.getBoundingClientRect(), b = g.getBoundingClientRect(); return a.width > 0 && /Listen/.test(l.innerText) && b.width > 0 && a.right <= innerWidth; }), "the Review hero's Listen has its label on a phone");
      ok(await F.noHScroll(page), "the Review tab fits a phone");
      ok(page.errs.length === 0, "no console errors (phone): " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      // free: the button shows with the Pro tag, Listen plays a 3-card preview, and nothing is recorded
      const {ctx, page} = await mk(browser, 1280, 900, {free: true});
      await page.evaluate(() => { ui.tab = "flashcards"; ui.deckId = null; ui.fc = null; render(); }); await page.waitForTimeout(300);
      ok(await page.locator('.rv-hero [data-act="ls-review"] .pro-badge').count() === 1, "free: Listen on the Review hero shows, tagged PRO");
      await page.evaluate(() => SBLISTEN.open({examId: "ex1", topicId: "t2"})); await page.waitForSelector("#dlg .ls-body");
      ok(/Card 1 of 3$/.test((await st(page)).deck) && await page.locator("#dlg .ls-pro").count() === 1, "free: a preview of the first 3 cards");
      await page.click('#dlg [data-act="ls-play"]');
      for (let i = 0; i < 20; i++) { await page.clock.runFor(3000); if (await page.locator("#dlg .ls-pro.on").count()) break; }
      ok(await page.locator("#dlg .ls-pro.on .btn.primary").count() === 1, "free: at the end, Unlock with Pro");
      await page.evaluate(() => dlg.close()); await page.waitForTimeout(150);
      ok(!((await F.exam(page)).checks || {}).t2, "free: a preview records nothing");
      ok(page.errs.length === 0, "no console errors (free): " + page.errs.join(" | "));
      await ctx.close();
    }
  } finally { await browser.close(); }
  console.log(`listen.e2e.js: ${n} checks passed`);
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
