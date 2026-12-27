// Ask Your Course (course page > Ask About This Course, or Search Everywhere > Ask With AI) over the student's own notes:
// a question a few times a week about something their notes cover, a follow-up, Make Flashcards from an answer, Save as Note.
// The fake Gemini answers like a good model would: it cites the numbered sources that share words with the question, so what is
// tested is the integration (what is sent, what is cited, where saved things go), not the model.
"use strict";
const U = require("./A-lib/util");
const NL = require("./notes-links");
const ID = "ask-course";

const STOP = new Set("what when where which does did about from with that this have notes note your their there they them then than into over under after before were week lecture reading chapter".split(" "));
const words = s => (String(s || "").toLowerCase().match(/[a-z][a-z-]{3,}/g) || []).filter(w => !STOP.has(w));
function sources(t){
  const m = t.split("NUMBERED SOURCES")[1] || ""; const body = m.split(/\n(?:CONVERSATION SO FAR|ALREADY WORKED OUT|QUESTION:)/)[0];
  return body.split(/\n(?=\[\d+\] )/).map(p => { const x = /^\s*\[(\d+)\] ([^\n]*)\n?([\s\S]*)$/.exec(p.trim()); return x ? {n: +x[1], cite: x[2], text: x[3]} : null; }).filter(Boolean);
}
// a few biology / theory notes for a student whose own note-taking module isn't there
const SEED_NOTES = {
  genetics: "Lac operon\nThe lac repressor binds the operator when lactose is absent. Allolactose releases the repressor so RNA polymerase transcribes lacZ, lacY and lacA. CAP-cAMP increases transcription when glucose is low.",
  immuno: "T cell activation\nNaive T cells need two signals: the T cell receptor binds peptide on MHC, and CD28 binds B7 (costimulation). Without the second signal the T cell becomes anergic.",
  "sci writing": "IMRaD structure\nIntroduction, Methods, Results and Discussion. The Methods section must be reproducible; the Discussion interprets the results and states limitations.",
  qual: "Grounded theory\nOpen coding, then axial coding, then selective coding. Constant comparison between incidents and categories until theoretical saturation.",
  theory: "Bourdieu on habitus\nHabitus is a system of durable dispositions produced by social conditions; field is the arena of struggle over capital.",
};

module.exports = {
  id: ID,
  init: async S => {
    const st = S.store(ID); st.asks = []; st.cards = 0; st.saved = 0; st.prompts = [];
    S.ai.on(/You answer questions for a student inside their own planner app/, prompt => {
      const q = (/QUESTION: ([^\n]*)/.exec(prompt) || [])[1] || "", qw = new Set(words(q)), src = sources(prompt);
      const hits = src.map(s => ({s, k: words(s.cite + " " + s.text).filter(w => qw.has(w)).length})).filter(x => x.k > 0).sort((a, b) => b.k - a.k).slice(0, 2);
      st.prompts.push({q, n: src.length, cites: src.map(s => s.cite.slice(0, 60)), conv: /CONVERSATION SO FAR/.test(prompt), len: prompt.length});
      if (!hits.length) return {answer: "Your material doesn't cover this.", sources: [], found: false, followUps: []};
      const first = hits[0].s.text.split(/(?<=\.)\s/)[0].slice(0, 200);
      return {answer: `${first} [${hits[0].s.n}]` + (hits[1] ? ` Your other notes add to it [${hits[1].s.n}].` : ""), sources: hits.map(h => h.s.n), found: true, followUps: ["Can you explain that more simply?", "How would this show up on the exam?"]};
    });
    S.ai.on(/You write excellent flashcards/, prompt => {
      const lines = prompt.split("\n").filter(l => l.length > 40).slice(0, 3);
      return {deckTitle: "From Ask", cards: lines.map((l, i) => ({front: `Key point ${i + 1}: ${l.slice(0, 50)}…?`, back: l.slice(0, 160), source: "[1]"})).concat([{front: "What is the main idea of this answer?", back: "See the cited note.", source: "[1]"}])};
    });
  },
  async day(S){
    const st = S.store(ID); if (!st.asks) return;
    const per = S.wfp(ID).perWeek || 2;
    if (S.d < 5 || (!process.env.ASK_FORCE && S.R() > per / 6)) return;
    let notes = (await U.notes(S)).filter(n => n.courseId && !n.wb && !n.archived && n.text.length > 60);
    if (!notes.length) {
      // nothing to ask about yet: the student writes one note for a course first
      const c = S.p.courses[st.asks.length % S.p.courses.length], txt = SEED_NOTES[c.nick] || `${c.name} key ideas\nThe main argument of this week's reading is that structure shapes behaviour over time.`;
      const r = await NL.newNote(S, txt, c.id, null); S.metric(ID, "notesWrittenFirst", 1);
      if (!r) return;
      notes = (await U.notes(S)).filter(n => n.courseId && !n.wb && n.text.length > 60);
    }
    const n = notes[Math.floor(S.R() * notes.length)];
    const title = n.text.split("\n")[0].replace(/^#+\s*/, "").trim(), key = words(n.text.split("\n").slice(1).join(" ")).slice(0, 2);
    const q = S.p.id === "mei" ? `what is ${title.toLowerCase()}, how it work?` : `What do my notes say about ${title.replace(/^.*notes:\s*/, "")}${key.length ? " and " + key.join(" ") : ""}?`;
    await U.openCourse(S, n.courseId);
    const btn = 'button[data-act="ask-course"][data-sx-ask]';
    if (!(await S.page.locator(btn).count())) { S.finding(ID, "ux", 2, "the course page has no Ask About This Course", n.courseId); return; }
    await S.click(btn, ID, "Ask About This Course");
    await S.page.waitForSelector("#sxDlg[open]", {timeout: 4000}).catch(() => {});
    const before = st.prompts.length;
    await S.page.fill("#sxQ", q); await S.page.press("#sxQ", "Enter");
    const got = await S.page.waitForSelector("#sxAnswer .sx-ans, #sxAnswer .sx-miss-l, #sxAnswer .sx-err", {timeout: 12000}).then(() => true, () => false);
    await U.sleep(300);
    const res = await S.page.evaluate(() => ({cites: document.querySelectorAll("#sxAnswer .sx-ans .sx-cite").length, chips: [...document.querySelectorAll("#sxAnswer .sx-from .sx-src")].map(b => b.textContent.trim().slice(0, 70)), miss: !!document.querySelector("#sxAnswer .sx-miss-l"), text: ((document.querySelector("#sxAnswer") || {}).innerText || "").slice(0, 200), mk: !!document.querySelector('#sxAnswer [data-sx="mk-cards"]'), save: !!document.querySelector('#sxAnswer [data-sx="save-note"]'), fu: document.querySelectorAll('#sxAnswer .sx-fu [data-sx="fu"]').length}));
    const pr = st.prompts[st.prompts.length - 1];
    const sent = st.prompts.length > before ? pr : null;
    const targetSent = sent ? sent.cites.some(c => c.includes(title.slice(0, 25))) : false;
    const rec = {d: S.d, q, got, cites: res.cites, chips: res.chips, miss: res.miss, sources: sent ? sent.n : 0, targetSent};
    st.asks.push(rec); S.metric(ID, "asks", 1); if (targetSent) S.metric(ID, "noteSent", 1); if (res.cites) S.metric(ID, "cited", 1);
    if (!got) S.finding(ID, "bug", 2, "Ask About This Course gave no answer", `${q}: ${res.text}`);
    else if (!targetSent) S.finding(ID, "usefulness", 2, "Ask didn't send the student's own note that answers the question", `Q: "${q}" (the note "${title}" in this course). Sources sent: ${JSON.stringify(sent ? sent.cites.slice(0, 8) : [])}`, title);
    let madeCards = false;
    // Make Flashcards from the answer, about every other time
    if (got && res.mk && st.asks.length % 2 === 1) {
      madeCards = true;
      const dk0 = await U.decks(S);
      await S.click('#sxAnswer [data-sx="mk-cards"]', ID, "Make Flashcards");
      const ok = await S.page.waitForSelector("dialog[open] #arSave", {timeout: 10000}).then(() => true, () => false);
      if (ok) {
        const deckSel = await S.page.$eval("#arDeck", s => ({v: s.value, txt: s.options[s.selectedIndex] ? s.options[s.selectedIndex].text : ""})).catch(() => ({}));
        await S.click("dialog[open] #arSave", ID, "Save cards"); await U.sleep(600); await S.clear("after cards");
        const dk = await U.decks(S), grew = dk.filter(d => d.cards > ((dk0.find(x => x.id === d.id) || {}).cards || 0));
        st.cards++; S.metric(ID, "cardSets", 1);
        if (!grew.length) S.finding(ID, "bug", 2, "Make Flashcards from an answer saved no cards", JSON.stringify(deckSel));
        else {
          const d = grew[0];
          if (d.courseId !== n.courseId) S.finding(ID, "integration", 2, "cards made from a course's answer went to a deck of another course", `${d.name} (${d.courseId}) for ${n.courseId}`);
          // README: "A deck shows the lecture, note or PDF its cards were made from (new cards record it)"
          const org = await S.app((A, a) => { const dd = A.state.decks[a.d]; const cs = (dd.cards || []).slice(-6); return {origins: (dd.origins || []).map(o => o.k + ":" + o.id), from: cs.map(c => c.srcNote || (c.from && c.from.k + ":" + c.from.id) || "").filter(Boolean)}; }, {d: d.id});
          const linked = org.origins.includes("note:" + n.id) || org.from.some(x => x.includes(n.id));
          S.metric(ID, "cardsLinkedToNote", linked ? 1 : 0);
          if (!linked) S.finding(ID, "integration", 2, "cards made from an Ask answer don't record the note they came from",
            `Asked about the note "${title}" and made cards from the cited answer; the deck "${d.name}" got ${d.cards} cards but neither deck.origins nor the cards' srcNote/from name the note (origins: ${JSON.stringify(org.origins.slice(0, 4))}), so the deck's Linked row and Exam Prep can't tie them to it.`, "cards origin");
          S.journal(ID, `Asked "${q}" and turned the answer into cards in ${d.name}.`);
        }
      } else { const ds = await S.dialogs(), ax = await S.page.evaluate(() => ((document.querySelector("#sxAnswer .sx-study") || {}).innerText || "").slice(0, 200)); S.finding(ID, "bug", 2, "Make Flashcards from an answer didn't open the review sheet", `${q} | dialogs: ${JSON.stringify(ds.map(d => d.head + ": " + d.text.slice(0, 120)))} | study row: ${ax} | last AI: ${JSON.stringify(S.ai.calls.slice(-4))}`); }
    } else if (got && res.save && S.R() < 0.4) {
      const n0 = (await U.notes(S)).length;
      await S.click('#sxAnswer [data-sx="save-note"]', ID, "Save as Note"); await U.sleep(400);
      const nn = (await U.notes(S)); st.saved++;
      const made = nn.length > n0 ? nn.sort((a, b) => b.created - a.created)[0] : null;
      if (!made) S.finding(ID, "bug", 2, "Save as Note saved nothing", q);
      else if (made.courseId !== n.courseId || !/\[\[/.test(made.text)) S.finding(ID, "integration", 1, "Save as Note lost its course or source links", JSON.stringify({c: made.courseId, want: n.courseId, links: /\[\[/.test(made.text)}));
    }
    // a follow-up from the suggested questions
    if (got && res.fu && !madeCards && (process.env.ASK_FORCE || S.R() < 0.5)) {
      await S.click('#sxAnswer .sx-fu [data-sx="fu"]', ID, "suggested follow-up"); await U.sleep(1500);
      const last = st.prompts[st.prompts.length - 1];
      S.metric(ID, "followUps", 1);
      if (last && !last.conv) S.finding(ID, "bug", 2, "a follow-up question lost the conversation", last.q);
    }
    await S.clear("after ask"); await U.tab(S, "board");
  },
  summary(S){ const a = S.store(ID).asks || []; return {asks: a.length, answered: a.filter(x => x.got && !x.miss).length, ownNoteSent: a.filter(x => x.targetSent).length, avgSources: a.length ? Math.round(a.reduce((s, x) => s + x.sources, 0) / a.length * 10) / 10 : 0, cardSets: S.store(ID).cards}; },
};
