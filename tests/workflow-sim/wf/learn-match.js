// Learn and Match on a deck, a few times a week (Kenji for new kanji; Ryan on the team bus; Elena at night).
// Learn: rounds of multiple choice then typed answers, a short bus ride at a time (left part way, picked up next time on the device).
// Match: pair 6 terms against the clock. Checks: typo tolerance (incl. kana typed in the other script), resume, and that neither
// touches the review schedule unless "Count toward review" is ticked.
"use strict";
const ST = require("./B-lib/study"), C = require("./B-lib/content");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const WF = "learn-match";
const sched = S => S.app(A => { const o = {}; Object.values(A.state.decks).forEach(d => d.cards.forEach(c => { o[c.id] = [c.box, c.due, c.seen, c.right, c.wrong, c.last || ""].join("|"); })); return o; });
const toHira = s => String(s).replace(/[\u30a1-\u30f6]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60));
const typo = s => { const a = [...s]; if (a.length < 5) return s; const i = 1 + Math.floor(a.length / 2); a.splice(i, 1); return a.join(""); };

async function pickDeck(S, st){
  const ds = (await ST.decks(S)).filter(d => !d.archived && !d.quizOnly && d.n - d.drafts >= 4);
  if (S.p.id === "kenji") { const k = ds.find(d => /kanji/i.test(d.name)) || ds.find(d => d.courseId === S.courseId("JAPN 202")); if (k) return k; }
  // the course with the nearest exam, else turns
  const ex = await S.app(A => Object.values(A.state.tasks).filter(t => t.type === "Exam" && t.status !== "done" && t.due >= window.__sbHaptic.today()).sort((a, b) => a.due < b.due ? -1 : 1).map(t => t.courseId));
  for (const cid of ex) { const d = ds.find(x => x.courseId === cid); if (d) return d; }
  return ds.length ? ds[(st.turn = (st.turn || 0) + 1) % ds.length] : null;
}

async function learn(S, st, deck, count){
  const before = await sched(S);
  await ST.openDeck(S, deck.id);
  const vis = await S.page.locator(`#view [data-act="lrn-start"]`).count();
  if (vis) await S.click('#view [data-act="lrn-start"]', WF, "Learn"); else await S.act("lrn-start", deck.id);
  await S.page.waitForSelector('dialog[open] .lr-sheet', {timeout: 5000}).catch(() => {});
  const intro = await S.page.evaluate(() => { const e = document.querySelector("dialog[open] .lr-sheet"); return e ? e.innerText.replace(/\s+/g, " ") : ""; });
  if (st.left && st.left === deck.id) { S.metric(WF, "resumeOffered", /Pick up where you left off/.test(intro) ? 1 : 0); if (!/Pick up where you left off/.test(intro)) S.finding(WF, "bug", 2, "Learn didn't offer to pick up a session left part way", intro.slice(0, 160)); }
  const cb = await S.page.locator("#lrCount").count();
  if (cb) { const on = await S.page.isChecked("#lrCount"); if (on !== !!count) await S.page.click("#lrCount").catch(() => {}); }
  await S.page.click('dialog[open] [data-act="lrn-go"]', {timeout: 3000}).catch(e => S.fail(WF, "lrn-go", e));
  const ride = 14 + Math.floor(S.R() * 14);   // questions on one bus ride
  const deckCards = await S.app((A, id) => A.state.decks[id].cards.map(c => ({id: c.id, front: c.front, back: c.back})), deck.id);
  const byId = Object.fromEntries(deckCards.map(c => [c.id, c]));
  let asked = 0, right = 0, done = false;
  for (let g = 0; g < ride + 20 && asked < ride; g++) {
    const k = await S.page.evaluate(() => { const s = document.querySelector("dialog[open] .lr-sheet"); return s ? s.dataset.lrn + (s.dataset.lrType ? ":" + s.dataset.lrType : "") : ""; });
    if (!k) break;
    if (k === "done") { done = true; break; }
    if (k === "round" || k === "intro") { await S.page.click(k === "round" ? '[data-act="lrn-round"]' : '[data-act="lrn-go"]').catch(() => {}); await sleep(80); continue; }
    if (k === "fb") { await S.page.click('dialog[open] [data-act="lrn-next"]').catch(() => {}); await sleep(60); continue; }
    if (!k.startsWith("q")) break;
    const q = await S.app(() => { const R = window.__sbLearn.session(); return R && R.S && R.S.cur ? JSON.parse(JSON.stringify(R.S.cur)) : null; });
    if (!q) break;
    const r = ST.expose(S, q.id, "learn", {mc: q.type === "mc"});
    asked++;
    if (q.type === "mc" || q.type === "pick") {
      const pickI = r.ok ? q.right : (q.right + 1) % (q.opts || [1, 2]).length;
      await S.page.click(`dialog[open] .lr-opt[data-id="${pickI}"]`).catch(() => {});
    } else if (q.type === "type") {
      const want = (byId[q.id] || {}).back || "";
      let given = r.ok ? want : "i don't know";
      let kind = "";
      if (r.ok && /[\u30a1-\u30f6]/.test(want) && S.R() < 0.5) { given = toHira(want); kind = "kana"; }
      else if (r.ok && want.length >= 8 && S.R() < 0.25) { given = typo(want); kind = "typo"; }
      await S.page.fill("#lrIn", given).catch(() => {}); await S.page.press("#lrIn", "Enter").catch(() => {});
      await sleep(80);
      const okNow = await S.page.evaluate(() => (document.querySelector("dialog[open] .lr-sheet") || {dataset: {}}).dataset.lrOk === "1");
      if (kind) { S.metric(WF, kind + "Tried", 1); if (okNow) S.metric(WF, kind + "Accepted", 1); else if (kind === "kana") S.finding(WF, "missing", 2, "Learn marks a kana answer wrong when it's typed in the other script (しゅう for シュウ)", `card ${(byId[q.id] || {}).front}: expected "${want}", typed "${given}"; the phone keyboard types hiragana by default and the checker doesn't fold katakana to hiragana`);
        else S.finding(WF, "bug", 1, "a small typo wasn't forgiven in Learn", `"${given}" for "${want}"`); }
    } else await S.page.click('[data-act="lrn-free"]').catch(() => {});
    if (r.ok) right++;
    await sleep(60);
  }
  S.metric(WF, "learnQuestions", asked); S.metric(WF, "learnRight", right);
  if (done) { S.metric(WF, "learnFinished", 1); st.left = null; }
  else { st.left = deck.id; }
  await S.page.keyboard.press("Escape").catch(() => {}); await sleep(200); await S.clear("learn");
  const after = await sched(S), changed = Object.keys(before).filter(id => before[id] !== after[id]).length;
  if (!count && changed) S.finding(WF, "bug", 2, "Learn changed the review schedule without Count toward review", `${changed} cards changed`);
  if (count) { S.metric(WF, "countedChanged", changed); if (!changed && asked >= 5) S.finding(WF, "bug", 2, "Count toward review didn't change any card's schedule", `${asked} questions`); }
  S.journal(WF, `Learn on ${deck.name}${count ? " (counting toward review)" : ""}: ${asked} questions, ${right} right${done ? ", finished the deck" : ", stopped at my stop"}. ${changed} cards' schedule changed.`);
}

async function match(S, deck){
  const before = await sched(S);
  await ST.openDeck(S, deck.id);
  const more = S.page.locator(`#view [data-fc-deck="${deck.id}"] .ra-more-btn`);
  if (await more.count()) { await more.first().click().catch(() => {}); await sleep(150); }
  const ok = await S.page.click(`#view [data-act="mt-start"][data-id="${deck.id}"]`, {timeout: 2000}).then(() => true, () => false);
  if (!ok) await S.act("mt-start", deck.id);
  if (!(await S.page.waitForSelector("dialog[open] [data-mt-play]", {timeout: 4000}).then(() => true, () => false))) { S.finding(WF, "bug", 2, "Match didn't open", deck.name); return; }
  const ts = await S.page.evaluate(() => { const R = window.__sbMatch.round(); return [...document.querySelectorAll("dialog[open] .mt-tile")].map(b => { const t = R.tiles[Number(b.dataset.mt)]; return {i: Number(b.dataset.mt), k: t.k, side: t.side}; }); });
  let miss = 0;
  for (const k of [...new Set(ts.map(t => t.k))]) {
    const a = ts.find(t => t.k === k && t.side === "t"), b = ts.find(t => t.k === k && t.side === "d"), w = ts.find(t => t.k !== k && t.side === "d");
    const r = ST.expose(S, k, "match");
    if (!r.ok && w) { await S.page.click(`dialog[open] .mt-tile[data-mt="${a.i}"]`).catch(() => {}); await S.page.click(`dialog[open] .mt-tile[data-mt="${w.i}"]`).catch(() => {}); miss++; }
    await S.page.click(`dialog[open] .mt-tile[data-mt="${a.i}"]`).catch(() => {}); await S.page.click(`dialog[open] .mt-tile[data-mt="${b.i}"]`).catch(() => {});
    await sleep(120 + Math.floor(S.R() * 300));
  }
  const fin = await S.page.waitForSelector("dialog[open] [data-mt-done]", {timeout: 4000}).then(() => true, () => false);
  const res = await S.app((A, id) => ({m: A.state.decks[id].match || null}), deck.id);
  await S.page.keyboard.press("Escape").catch(() => {}); await S.clear("match");
  const after = await sched(S), changed = Object.keys(before).filter(id => before[id] !== after[id]).length;
  if (changed) S.finding(WF, "bug", 2, "Match changed the review schedule", `${changed} cards`);
  S.metric(WF, "matchRounds", 1); if (fin) S.metric(WF, "matchFinished", 1);
  if (!(res.m && (res.m.best || (res.m.recent || []).length))) S.finding(WF, "bug", 1, "a finished Match round kept no time on the deck", JSON.stringify(res.m));
  S.journal(WF, `Match on ${deck.name}: ${miss} wrong pairs${res.m && res.m.best ? `, best ${Math.round(res.m.best / 100) / 10}s` : ""}.`);
}

module.exports = {
  id: WF,
  async day(S){
    const st = S.store(WF), p = S.wfp(WF);
    // a student with no decks of their own (Ryan) types a deck for each course first
    if (!st.made) {
      st.made = {};
      const ds = await ST.decks(S);
      if (!S.p.workflows.includes("flashcards") && !S.p.workflows.includes("anki-import") && !S.p.workflows.includes("make-cards")) {
        for (const c of S.p.courses) {
          const cid = S.courseId(c.code); if (ds.some(d => d.courseId === cid)) continue;
          const id = await ST.newDeck(S, WF, `${c.code} terms`, cid);
          if (id) { const r = await ST.pasteCards(S, WF, id, C.bank(c.code, c.name).map(([f, b]) => `${f} - ${b}`)); S.metric(WF, "cardsTyped", r.added); }
        }
      }
    }
    const per = p.perWeek || 3;
    // the bus: away days and weekday rides for Ryan
    const want = (S.p.away || []).includes(S.d) ? 0.9 : per / 7;
    if (S.R() > want) return;
    const deck = await pickDeck(S, st); if (!deck) return;
    // Kenji counts Learn toward review on his kanji (it's real study); others leave it off
    const count = S.p.id === "kenji" ? S.R() < 0.4 : false;
    try { await learn(S, st, deck, count); } catch (e) { S.fail(WF, "learn", e); await S.clear("learn fail"); }
    if (S.R() < 0.6) { try { await match(S, deck); } catch (e) { S.fail(WF, "match", e); await S.clear("match fail"); } }
  },
  summary(S){ const m = S.log.metrics[WF] || {}; return {learnAcc: m.learnQuestions ? Math.round(100 * (m.learnRight || 0) / m.learnQuestions) + "%" : ""}; },
};
