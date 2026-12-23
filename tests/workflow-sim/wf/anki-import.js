// Kenji brings three years of Anki (about 400 cards with review history) into Studyboard on day 0, through Add Deck >
// Import From Another App, then checks that what Anki knew came along: due dates, levels, history, the Japanese text, the due count.
"use strict";
const fs = require("fs"), path = require("path");
const A = require("./B-lib/anki"), ST = require("./B-lib/study");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const WF = "anki-import";

async function importFile(S, file){
  // Add Deck (the Flashcards page's + button) > Import From Another App
  await ST.goFlashcards(S);
  await S.act("fab-deck"); await sleep(350);
  const viaFab = await S.page.locator('dialog[open] .fab-menu [data-act="ia-open"]').count();
  if (viaFab) await S.click('dialog[open] .fab-menu [data-act="ia-open"]', WF, "Import From Another App");
  else { S.finding(WF, "ux", 1, "Add Deck has no Import From Another App", "fab-deck menu"); await S.act("ia-open"); }
  await S.page.waitForSelector("dialog[open] .ia-sheet", {timeout: 5000});
  await S.page.setInputFiles("#iaFile", file);
  await S.page.waitForSelector("#iaSum", {timeout: 30000});
  const sum = (await S.page.textContent("#iaSum")).trim();
  const rows = await S.page.evaluate(() => [...document.querySelectorAll("dialog[open] .ia-row")].map((r, i) => { const s = r.querySelector("[data-ia-course]"); return {text: r.innerText.replace(/\s+/g, " ").trim(), course: s ? s.value : null, courseText: s && s.selectedOptions[0] ? s.selectedOptions[0].textContent : ""}; }));
  const body = (await S.page.textContent("dialog[open] .sheet-body")).replace(/\s+/g, " ");
  return {sum, rows, body};
}

module.exports = {
  id: WF,
  async init(S){
    const p = S.wfp(WF), t0 = Date.now();
    const col = A.kenjiCollection(S.R, S.start, {cards: p.cards || 400});
    const file = path.join(S.OUT, "anki", `${S.p.id}-Kenji Japanese.apkg`);
    fs.mkdirSync(path.dirname(file), {recursive: true}); fs.writeFileSync(file, col.apkg);
    const st = S.store(WF); st.truth = col.truth;
    const T = col.truth, live = T.filter(t => t.state !== "susp");
    const ankiDue0 = T.filter(t => (t.state === "young" || t.state === "mature") && t.dueDay <= 0).length + T.filter(t => t.state === "learn").length;
    let pv;
    try { pv = await importFile(S, file); } catch (e) { S.fail(WF, "import", e); S.finding(WF, "bug", 3, "the Anki file could not be imported", String(e.message || e)); return; }
    S.journal(WF, `Imported my Anki collection (${T.length} cards, ${col.revlog} reviews of history). The preview said: "${pv.sum}"`);
    S.metric(WF, "preview", pv.sum, "set"); S.metric(WF, "previewRows", pv.rows.map(r => r.text.slice(0, 60) + " -> " + r.courseText).join(" | "), "set");
    // decks under "Japanese::" belong to JAPN 202; CS to CS 251: the guess, then the student's fix
    const jp = S.courseId("JAPN 202"), cs = S.courseId("CS 251");
    for (let i = 0; i < pv.rows.length; i++) {
      const want = /Data Structures/.test(pv.rows[i].text) ? cs : jp;
      if (pv.rows[i].course !== want) {
        S.finding(WF, "usefulness", 1, "an Anki deck isn't matched to its course in the import preview", `"${pv.rows[i].text.slice(0, 50)}" -> "${pv.rows[i].courseText}" (the student picks ${want === jp ? "JAPN 202" : "CS 251"} by hand)`);
        await S.page.selectOption(`dialog[open] [data-ia-course="${i}"]`, want).catch(() => {});
      }
    }
    if (/suspend/i.test(pv.body) === false && T.some(t => t.state === "susp")) S.metric(WF, "previewMentionsSuspended", 0, "set");
    await S.page.click("#iaGo"); await sleep(800);
    await S.clear("after import");
    S.metric(WF, "importMs", Date.now() - t0, "set");

    // what came in
    const got = await S.app(A => Object.values(A.state.decks).map(d => ({id: d.id, name: d.name, courseId: d.courseId, cards: d.cards.map(c => ({id: c.id, front: c.front, back: c.back, due: c.due, box: c.box, seen: c.seen, right: c.right, wrong: c.wrong, last: c.last || "", fs: c.fs || null}))})));
    const cards = got.flatMap(d => d.cards.map(c => Object.assign({deck: d.name, courseId: d.courseId}, c)));
    S.metric(WF, "decksIn", got.length, "set"); S.metric(WF, "cardsIn", cards.length, "set");
    if (cards.length < live.length) S.finding(WF, "bug", 2, "cards were lost on import", `${cards.length} of ${T.length}`);
    // match each truth card to the app card by the front text
    const byFront = new Map(); cards.forEach(c => { if (!byFront.has(c.front)) byFront.set(c.front, c); });
    const strip = s => String(s).replace(/<[^>]+>/g, "").replace(/\[[^\]]*\]/g, "").replace(/\s+/g, "");
    let dueOk = 0, dueBad = [], boxOk = 0, histOk = 0, lastOk = 0, n = 0, susActive = 0, meaningLost = 0, readingLost = 0, rawBrackets = 0, rubyMashed = 0;
    const ids = {};
    T.forEach(t => {
      const c = byFront.get(t.front) || cards.find(x => strip(x.front) === strip(t.front));
      if (!c) return;
      ids[t.key] = c.id; t.appId = c.id;
      if (t.state === "young" || t.state === "mature" || t.state === "susp") {
        n++;
        const want = S.iso(t.dueDay);
        if (c.due === want) dueOk++; else if (dueBad.length < 4) dueBad.push(`${t.front}: anki ${want}, app ${c.due}`);
        if (c.seen === t.reps && c.wrong === Math.min(t.lapses, t.reps)) histOk++;
        if (c.last === S.iso(t.lastDay)) lastOk++;
        const wantBox = t.ivl <= 1 ? 1 : t.ivl <= 3 ? 2 : t.ivl <= 8 ? 3 : t.ivl <= 20 ? 4 : 5; if (c.box === wantBox) boxOk++;
      }
      if (t.state === "susp" && c.seen > 0) susActive++;
      if (t.deck === "Japanese::Kanji" && !c.back.includes(t.back)) meaningLost++;
      if (t.deck === "Japanese::Genki II Vocab" && t.extra.reading) { const kana = (/\[([^\]]+)\]/.exec(t.extra.reading) || [])[1]; if (kana && !(c.front + c.back).includes(kana)) readingLost++; }
      if (t.extra.style === "brackets" && /\[[ぁ-ん]+\]/.test(c.front)) rawBrackets++;
      if (t.extra.style === "ruby" && !/[\[(（]/.test(c.front) && /[ぁ-ん]{2,}/.test(c.front)) rubyMashed++;
    });
    st.ids = ids;
    S.metric(WF, "reviewCardsChecked", n, "set"); S.metric(WF, "dueDateKept", dueOk, "set"); S.metric(WF, "levelKept", boxOk, "set"); S.metric(WF, "countsKept", histOk, "set"); S.metric(WF, "lastReviewKept", lastOk, "set");
    if (dueOk < n) S.finding(WF, "bug", 2, "imported Anki due dates don't match Anki", `${dueOk}/${n} kept. ${dueBad.join("; ")}`);
    const susp = T.filter(t => t.state === "susp").length;
    if (susActive) S.finding(WF, "bug", 2, "suspended Anki cards come back as active reviews", `${susActive} of ${susp} cards Kenji had suspended in Anki (leeches, 8+ lapses) are live cards in Studyboard; they come up in reviews again. Preview mentions suspended: ${/suspend/i.test(pv.body)}`);
    const nK = T.filter(t => t.deck === "Japanese::Kanji").length;
    if (meaningLost) {
      const ex = cards.find(c => c.deck === "Kanji");
      S.finding(WF, "bug", 3, "Anki notes with 3+ fields lose fields: Kanji cards' back is the on'yomi only, the meaning is gone", `${meaningLost}/${nK} Kanji cards (note type Kanji: Kanji, Onyomi, Kunyomi, Meaning) have no meaning on the back. e.g. ${ex ? JSON.stringify({front: ex.front, back: ex.back}) : ""}`);
    }
    if (readingLost) S.finding(WF, "bug", 2, "Japanese vocab cards lose the Reading field (furigana) on import", `${readingLost} vocab-card checks: note type "Japanese (recognition)" (Expression, Meaning, Reading) keeps Expression and Meaning only`);
    if (rawBrackets) S.finding(WF, "missing", 2, "Anki furigana brackets show as raw text (日本語[にほんご])", `${rawBrackets} sentence cards; no furigana rendering anywhere in the app`);
    if (rubyMashed) S.finding(WF, "bug", 2, "<ruby> furigana is flattened into the kanji (日本語にほんご)", `${rubyMashed} sentence cards from a shared deck`);
    S.metric(WF, "ankiDueDay0", ankiDue0, "set");
    const dc = await ST.dueCounts(S); S.metric(WF, "appDueDay0", dc.due, "set"); S.metric(WF, "appNewDay0", dc.fresh, "set");
    if (Math.abs(dc.due - ankiDue0) > 3) S.finding(WF, "integration", 2, "the due count after importing isn't what Anki showed", `Anki: ${ankiDue0} due today (reviews + learning, suspended left out); Studyboard: ${dc.due}`);
    S.journal(WF, `After the import: ${cards.length} cards in ${got.length} decks, ${dc.due} due today (Anki said ${ankiDue0}). Due dates kept on ${dueOk}/${n}, levels ${boxOk}/${n}.`);
    await S.shot("anki-imported");
  },
  async day(S){
    // the first two weeks: how many reviews Anki would have had today vs what Studyboard shows (before he studies)
    if (S.d < 1 || S.d > 14) return;
    const T = S.store(WF).truth || [];
    const anki = T.filter(t => (t.state === "young" || t.state === "mature") && t.dueDay === S.d).length;
    S.metric(WF, "ankiScheduledByDay", `${S.d}:${anki}`, "push");
  },
  summary(S){ const m = S.log.metrics[WF] || {}; return {dueDateKept: `${m.dueDateKept || 0}/${m.reviewCardsChecked || 0}`}; },
};
