// Cluster B: a student's real memory of each card (independent of the app's scheduler), and drivers for the app's study screens.
// Memory: each card has a true stability s (days); recall after t days is (1 + t/(9 s))^-1 (the FSRS forgetting curve). Every real
// exposure (a review, a Learn question, a Match pair, a quiz question) changes it, whether or not the app's schedule moves.
"use strict";
const sleep = ms => new Promise(r => setTimeout(r, ms));

function mem(S){ const st = S.store("B-mem"); return st.cards || (st.cards = {}); }
const recallP = (m, d) => m && m.s > 0 ? Math.pow(1 + Math.max(0, d - m.last) / (9 * m.s), -1) : 0;
// seed a card's memory from what the app knows (an imported Anki card: last review and interval)
function seedMem(S, c, extra){
  const M = mem(S);
  if (M[c.id]) return M[c.id];
  if (!(c.seen > 0)) return null;
  const ab = S.p.prof.ability;
  const lastIso = c.last || c.due || S.iso();
  const lastD = Math.round((Date.parse(lastIso + "T00:00:00Z") - Date.parse(S.start + "T00:00:00Z")) / 864e5);
  const ivl = extra && extra.ivl || (c.fs && c.fs.s) || [0.5, 1, 3, 7, 14, 30][Math.min(5, c.box || 0)] || 1;
  M[c.id] = {s: Math.max(0.5, ivl * (0.8 + 0.4 * ab)), last: Math.min(S.d, lastD), n: c.seen || 1};
  return M[c.id];
}
// one exposure: did the student recall it? (and update the true memory). kind: "review" | "learn" | "match" | "quiz"
function expose(S, cardId, kind, opts){
  const M = mem(S), ab = S.p.prof.ability, d = S.d;
  let m = M[cardId];
  if (!m) {
    // never seen: a first look. Multiple choice and matching are easier than recalling cold.
    const p = kind === "match" || (opts && opts.mc) ? 0.55 + 0.3 * ab : 0.15 + 0.25 * ab;
    const ok = S.R() < p;
    M[cardId] = {s: 0.6 + 1.2 * ab, last: d, n: 1};
    return {ok, p, first: true};
  }
  let p = recallP(m, d);
  if (opts && opts.mc) p = p + (1 - p) * 0.55;          // recognition among 4 is easier
  if (kind === "match") p = p + (1 - p) * 0.7;
  const ok = S.R() < p;
  const same = d === m.last;
  if (same) m.s = m.s * (ok ? 1.08 : 0.9);
  else if (ok) m.s = m.s * (1.2 + 2.6 * ab * (1 - recallP(m, d)) + (kind === "review" ? 0.35 : 0.1));
  else m.s = Math.max(0.4, m.s * 0.3);
  m.s = Math.min(m.s, 3650);
  m.last = d; m.n = (m.n || 0) + 1;
  return {ok, p};
}
const ratingFor = (S, r) => !r.ok ? "again" : r.p > 0.93 && S.R() < 0.35 ? "easy" : r.p < 0.62 ? "hard" : "good";

// the study screen right now
const fcNow = S => S.app(A => { const f = A.ui.fc; if (!f) return null; const it = f.q && f.q[f.i]; const d = it && A.state.decks[it.deckId]; const c = d && d.cards.find(x => x.id === it.cardId);
  return {mode: f.mode, i: f.i, n: f.q ? f.q.length : 0, flipped: !!f.flipped, deckId: it && it.deckId, cardId: it && it.cardId, front: c ? c.front : "", back: c ? c.back : "", due: c ? c.due : "", box: c ? c.box : 0, seen: c ? c.seen : 0, note: f.note || ""}; });

/* Study the session that's on screen (Study or Start Review), card by card, as the student: flip, think, rate.
   Returns {n, again, hard, good, easy, intervals: [{cardId, rating, days}], shown}. max: stop after this many cards (a short train ride). */
async function runStudy(S, wf, opts){
  opts = opts || {};
  const out = {n: 0, again: 0, hard: 0, good: 0, easy: 0, ivl: [], fronts: [], fellBack: 0};
  const max = opts.max || 200;
  for (let k = 0; k < max + 30; k++) {
    const now = await fcNow(S);
    if (!now || now.mode !== "study" || !now.cardId) break;
    if (out.n >= max) break;
    out.fronts.push(now.front);
    if (opts.onCard) await opts.onCard(now);
    // flip
    if (!now.flipped) {
      const ok = await S.page.click('#view [data-act="fc-flip"]', {timeout: 1500}).then(() => true, () => false);
      if (!ok) { out.fellBack++; await S.act("fc-flip"); }
    }
    const c = await S.app((A, a) => { const d = A.state.decks[a.d]; const c = d && d.cards.find(x => x.id === a.c); return c ? JSON.parse(JSON.stringify(c)) : null; }, {d: now.deckId, c: now.cardId});
    if (c) seedMem(S, c, opts.seedExtra && opts.seedExtra(c));
    const r = expose(S, now.cardId, "review");
    const rating = opts.rate ? opts.rate(r, now) : ratingFor(S, r);
    const ok = await S.page.click(`#view .rate-btn.${rating}`, {timeout: 1500}).then(() => true, () => false);
    if (!ok) { out.fellBack++; await S.act("fc-rate", rating); }
    out.n++; out[rating]++;
    // the next review the app gave it
    const after = await S.app((A, a) => { const d = A.state.decks[a.d]; const c = d && d.cards.find(x => x.id === a.c); return c ? {due: c.due, box: c.box, fs: c.fs || null} : null; }, {d: now.deckId, c: now.cardId});
    if (after && after.due) out.ivl.push({cardId: now.cardId, rating, days: Math.round((Date.parse(after.due + "T00:00:00Z") - Date.parse(S.iso() + "T00:00:00Z")) / 864e5), prevIvl: opts.prevIvl ? opts.prevIvl(now.cardId) : null});
  }
  // the end screen, then out
  const now = await fcNow(S);
  if (now && now.mode === "study") { await S.act("fc-exit"); await sleep(200); }
  return out;
}

// due and new counts as the app shows them: {due, fresh} for every deck (cardDue / cardNew), plus the hero's numbers
const dueCounts = S => S.app(A => {
  const st = A.state, today = window.__sbHaptic ? __sbHaptic.today() : "";
  let due = 0, fresh = 0, total = 0, susp = 0;
  Object.values(st.decks || {}).forEach(d => { if (d.archived) return; (d.cards || []).forEach(c => { total++; if (c.draft) return; if (!c.seen) fresh++; else if (!c.due || c.due <= today) due++; }); });
  const hero = document.querySelector("#view .rv-hero, #view .rv-head");
  return {due, fresh, total, today};
});

async function goFlashcards(S){
  await S.app(A => { A.ui.tab = "flashcards"; A.ui.fc = null; A.ui.deckId = null; A.ui.rvView = "cards"; A.render(); });
  await sleep(250);
}
async function openDeck(S, id){
  await S.app((A, id) => { A.ui.tab = "flashcards"; A.ui.fc = null; A.ui.deckId = id; A.render(); }, id);
  await sleep(250);
}
const decks = S => S.app(A => Object.values(A.state.decks || {}).map(d => ({id: d.id, name: d.name, courseId: d.courseId || "", archived: !!d.archived, quizOnly: !!d.quizOnly, n: (d.cards || []).length,
  drafts: (d.cards || []).filter(c => c.draft).length, created: d.created || 0})));

// Make a deck through New Deck, as the student does. Returns its id.
async function newDeck(S, wf, name, courseId){
  await goFlashcards(S);
  const before = new Set((await decks(S)).map(d => d.id));
  await S.act("fc-new"); await sleep(300);
  try {
    await S.page.fill('dialog[open] input[name="name"]', name);
    if (courseId) await S.page.selectOption('dialog[open] select[name="courseId"]', courseId).catch(() => {});
    await S.page.click("dialog[open] [data-submit]"); await sleep(300);
  } catch (e) { S.fail(wf, "new deck " + name, e); }
  await S.clear("new deck");
  const made = (await decks(S)).find(d => !before.has(d.id));
  return made ? made.id : null;
}
// Paste Cards into a deck: lines "front - back" (or the separator given). Returns how many cards were added.
async function pasteCards(S, wf, deckId, lines, sep){
  const before = (await decks(S)).find(d => d.id === deckId);
  await openDeck(S, deckId);
  await S.act("fc-bulk", deckId); await sleep(300);
  let msg = "";
  try {
    await S.page.fill("#bkText", lines.join("\n"));
    if (sep) await S.page.selectOption("#bkSep", sep);
    await sleep(150);
    msg = await S.page.textContent("#bkMsg").catch(() => "");
    await sleep(250);
    if (!(await S.page.click("#bkAdd", {timeout: 2000}).then(() => true, () => false))) await S.click("#bkAdd", wf, "Paste Cards' Add button");
    await sleep(300);
  } catch (e) { S.fail(wf, "paste cards", e); }
  await S.clear("paste cards");
  const after = (await decks(S)).find(d => d.id === deckId);
  return {added: (after ? after.n : 0) - (before ? before.n : 0), msg};
}
// Add one card through Add Card (front and back typed, with the equation toolbar's text as typed)
async function addCard(S, wf, deckId, front, back){
  await openDeck(S, deckId);
  await S.act("fc-add", deckId); await sleep(300);
  try {
    await S.page.fill("#fcFront", front); await S.page.fill("#fcBack", back);
    await S.page.click('#fcAdd button[type="submit"]'); await sleep(250);
  } catch (e) { S.fail(wf, "add card", e); }
  await S.clear("add card");
}

module.exports = {mem, recallP, seedMem, expose, ratingFor, fcNow, runStudy, dueCounts, goFlashcards, openDeck, decks, newDeck, pasteCards, addCard, sleep};
