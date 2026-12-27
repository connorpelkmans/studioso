/* ===== module: 97-exam-wrapper.js: after an exam, a short reflection (an "exam wrapper") ===== */
/* After an exam or quiz mark is saved, a one-minute reflection: how you studied, when you started, and how ready you were
   (how ready you felt, and what your flashcards and quizzes said) next to the mark you got. Seeing the prediction next to
   the result is how students learn to judge their own readiness (exam wrappers, Lovett 2013), which also makes the
   measured readiness in examReadiness more useful. It's saved on the exam as t.wrap (synced), and the next exam shows
   what you wrote, so the lesson is there when it matters. */
(() => {
const SNAP_LS = "studyboard:readySnap", SKIP_LS = "studyboard:wrapSkip";
// How you studied, with how strongly research backs each one (3 strong, 0 weak), for the tip under the choices
const METHODS = [
  ["practice", "Practice questions or past exams", 3],
  ["cards", "Flashcards, testing myself", 3],
  ["spaced", "Short sessions over several days", 3],
  ["explain", "Explaining it out loud or teaching it", 2],
  ["summary", "Writing summaries or notes", 1],
  ["group", "Studying with others", 1],
  ["reread", "Rereading notes, slides or the textbook", 0],
  ["rewatch", "Rewatching lectures", 0],
  ["cram", "A long session the night before", 0]];
const STARTS = [["week", "More than a week before"], ["days", "3 to 7 days before"], ["short", "1 or 2 days before"], ["night", "The night before"]];
// the methods shown in three groups of three
const METHOD_GROUPS = [["Testing yourself", ["practice", "cards", "explain"]], ["Going over it", ["summary", "reread", "rewatch"]], ["How you spread it out", ["spaced", "cram", "group"]]];
const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v && typeof v === "object" ? v : d; } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const isExam = t => !!t && MILESTONE(t.type) && !t.prepFor;
const markOf = t => t && t.mark && Number(t.mark.outOf) > 0 && isNum(t.mark.got) ? Math.round(Number(t.mark.got) / Number(t.mark.outOf) * 100) : null;
const askOn = () => !(state.settings && state.settings.grades && state.settings.grades.wrap === false);

/* How ready you were when the exam happened: captured the moment it's marked done, before later studying changes it */
function snapNow(t){
  const xr = typeof examReadiness === "function" ? examReadiness(Object.assign({}, t, {status: "todo"})) : null;
  return {felt: xr ? xr.self : null, measured: xr ? xr.measured : null, at: Date.now()};
}
hook("changed", changes => {
  (changes || []).forEach(ch => {
    const t = ch && ch.kind === "task" ? ch.after : null;
    if (!isExam(t) || t.status !== "done" || !t.doneAt || Date.now() - t.doneAt > 10000) return;
    const m = lsGet(SNAP_LS, {}); if (m[t.id]) return;
    m[t.id] = snapNow(t);
    const keys = Object.keys(m).sort((a, b) => m[b].at - m[a].at); keys.slice(60).forEach(k => delete m[k]);
    lsSet(SNAP_LS, m);
  });
});
// Saved with the exam when it was marked done (synced); older exams fall back to this device's copy, then to now
const snapOf = t => t.wrap && (t.wrap.felt != null || t.wrap.measured != null) ? t.wrap : t.readySnap && t.readySnap.at ? t.readySnap : lsGet(SNAP_LS, {})[t.id] || snapNow(t);

// What the comparison says, in one or two sentences
function readOf(felt, measured, mark){
  if (mark == null) return "";
  if (felt != null && felt - mark >= 15) return `You felt more ready (${felt}%) than your mark shows (${mark}%). That's very common: material you've read feels known even when you can't recall it yet. Testing yourself before the next exam gives you a truer picture.`;
  if (measured != null && measured - mark >= 15) return `Your flashcards and quizzes said about ${measured}%, more than your mark. The exam may have asked things your cards don't cover, or in a different way: practice questions in the exam's format help next time.`;
  if (felt != null && mark - felt >= 15) return `You did better than you expected (${mark}%, after feeling ${felt}% ready). Your preparation worked, so you can trust your results a little more next time.`;
  if (felt != null || measured != null) return "How ready you were matched your mark closely. Judging your own readiness well is a real skill.";
  return "Next time, mark how ready you feel before the exam, or study this course's flashcards, to see how well you predict your mark.";
}
// A tip on how you studied, from what research says works
function tipOf(picked){
  if (!picked.length) return "";
  const has = k => picked.includes(k), test = has("practice") || has("cards") || has("explain");
  if ((has("practice") || has("cards")) && has("spaced") && !has("cram")) return "Testing yourself, spread over several days: that's the strongest combination research knows of. Keep it.";
  if (!test && (has("reread") || has("rewatch") || has("summary"))) return "Rereading and rewatching feel productive but stick less than testing yourself. Next time, try flashcards or practice questions for part of that time.";
  if (has("cram") && !has("spaced")) return "One long session the night before is the least effective way to study, and it costs sleep that helps you remember. Shorter sessions over several days work better.";
  if (test && !has("spaced")) return "Testing yourself was a good choice. Spreading it over several days, instead of one or two, makes it stick even better.";
  return "";
}

// (nothing measured: "None yet" in grey, where a lone dash beside an empty bar read like a broken value)
const bar = (label, v, cls) => `<div class="ewr-row ${cls}"><span class="ewr-l">${esc(label)}</span><span class="ewr-bar" role="img" aria-label="${esc(label)}: ${v == null ? "not measured" : v + " percent"}"><i style="width:${v == null ? 0 : Math.max(0, Math.min(100, v))}%"></i></span>${v == null ? `<b class="ewr-none">None yet</b>` : `<b>${v}%</b>`}</div>`;
function compareHtml(felt, measured, mark){
  return `<div class="ewr-cmp">${bar("How ready you felt", felt, "felt")}${bar("Your practice scores", measured, "meas")}${bar("Your mark", mark, "mark")}</div>`;
}

function open(id, back){
  const t = state.tasks[id]; if (!isExam(t)) return;
  const c = courseOf(t.courseId), mark = markOf(t), s = snapOf(t), w = t.wrap || {};
  const picked = new Set(w.methods || []);
  openSheet(`<form class="sheet ewr">${head("How Did It Go?")}
    <div class="sheet-body">
      <p style="margin:0"><b>${esc(t.title)}</b>${c ? ` <span class="tag">${esc(courseLabel(c))}</span>` : ""}<br><span class="mini">A minute now makes your next exam easier to prepare for.</span></p>
      ${compareHtml(s.felt, s.measured, mark)}
      <p class="ewr-read">${esc(readOf(s.felt, s.measured, mark))}</p>
      ${patternHtml(id)}
      <fieldset class="ewr-fs"><legend>How did you study? <span class="hint">pick all that apply</span></legend>
        <div class="ewr-groups">${METHOD_GROUPS.map(([g, ks]) => `<div class="ewr-g" role="group" aria-label="${esc(g)}"><span class="ewr-gl">${esc(g)}</span><div class="ewr-chips ewr-grid3">${ks.map(k => METHODS.find(x => x[0] === k)).filter(Boolean).map(([k, l]) => `<label class="ewr-chip"><input type="checkbox" name="m" value="${k}"${picked.has(k) ? " checked" : ""}><span>${esc(l)}</span></label>`).join("")}</div></div>`).join("")}</div>
        <p class="ewr-tip" id="ewrTip" aria-live="polite"></p></fieldset>
      <fieldset class="ewr-fs"><legend>When did you start studying for it?</legend>
        <div class="ewr-chips ewr-grid4">${STARTS.map(([k, l]) => `<label class="ewr-chip"><input type="radio" name="st" value="${k}"${w.start === k ? " checked" : ""}><span>${esc(l)}</span></label>`).join("")}</div></fieldset>
      <label class="f"><span class="lh">Next Time I'll… <span class="hint">optional, shown before your next exam</span></span><input type="text" name="next" maxlength="200" value="${esc(w.next || "")}" placeholder="e.g. start practice questions a week earlier" data-noenter></label>
      <label class="mi-check"><input type="checkbox" id="ewrAsk"${askOn() ? " checked" : ""}> Ask me after each exam or quiz</label>
    </div>
    <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" id="ewrSkip">Skip</button><button type="button" class="btn primary" data-submit>Save Reflection</button></div></form>`, (fd) => {
    const cur = state.tasks[id]; if (!cur) return;
    const n = clone(cur);
    n.wrap = {at: Date.now(), methods: fd.getAll("m").map(String).filter(k => METHODS.some(x => x[0] === k)), start: String(fd.get("st") || ""), next: String(fd.get("next") || "").trim().slice(0, 200), felt: s.felt, measured: s.measured, mark};
    // the Exam Day Forecast it had when it happened, kept with the reflection so the next exam can say "Last time: forecast 81%, you got 84%"
    if (cur.readySnap && isNum(cur.readySnap.forecast)) n.wrap.forecast = Math.round(Number(cur.readySnap.forecast));
    saveAsk();
    dlg.close();
    applyChanges([{kind: "task", id, after: n}], "Reflection saved. You'll see it before your next exam.");
    if (back) setTimeout(back, 40);
    return false;
  });
  const tipEl = $("#ewrTip"), tip = () => { tipEl.textContent = tipOf([...dlg.querySelectorAll('input[name="m"]:checked')].map(i => i.value)); };
  dlg.querySelectorAll('input[name="m"]').forEach(i => i.addEventListener("change", tip)); tip();
  const saveAsk = () => { const on = $("#ewrAsk").checked; if (on !== askOn()) { state.settings = Object.assign({}, state.settings, {grades: Object.assign({}, (state.settings && state.settings.grades) || {}, {wrap: on})}); saveSettings(); } };
  $("#ewrSkip").addEventListener("click", () => { saveAsk(); skip(id); dlg.close(); scheduleRender(); if (back) setTimeout(back, 40); });
}
// Offered right after a first mark is saved, once per exam
const should = id => { const t = state.tasks[id]; return isExam(t) && !t.wrap && askOn() && !lsGet(SKIP_LS, {})[id]; };

// The most recent reflection before this exam: the same course first, any course otherwise
function lastWrap(ex){
  const all = Object.values(state.tasks || {}).filter(t => t.id !== ex.id && isExam(t) && t.wrap && Number(t.wrap.at) > 0).sort((a, b) => b.wrap.at - a.wrap.at);
  return all.find(t => ex.courseId && t.courseId === ex.courseId) || all[0] || null;
}
const pctTxt = v => v == null ? "not measured" : v + "%";
/* Patterns across reflections: with 3 or more marked reflections (the last 8, any course), at most two plain lines, each only
   when the numbers really differ (5 points or more between groups, at least 2 exams in a group, or 10 points of over- or
   under-confidence). Each line says how many exams it's from, so a pattern from 3 exams doesn't sound like a law. */
const LATE = new Set(["short", "night"]), TESTING = new Set(["practice", "cards", "explain"]);
const avg = xs => Math.round(xs.reduce((a, x) => a + x, 0) / xs.length);
const nEx = n => n + " exam" + (n === 1 ? "" : "s");
function patternsOf(exceptId){
  const ws = Object.values(state.tasks || {}).filter(t => t.id !== exceptId && isExam(t) && t.wrap && Number(t.wrap.at) > 0 && isNum(t.wrap.mark)).sort((a, b) => b.wrap.at - a.wrap.at).slice(0, 8).map(t => t.wrap);
  if (ws.length < 3) return [];
  const out = [], marks = list => list.map(w => Number(w.mark));
  // when they started
  const withStart = ws.filter(w => STARTS.some(x => x[0] === w.start)), late = withStart.filter(w => LATE.has(w.start)), early = withStart.filter(w => !LATE.has(w.start));
  if (late.length >= 2 && early.length >= 1) {
    const a = avg(marks(early)), b = avg(marks(late));
    if (a - b >= 5) out.push({w: a - b, text: `You started 1 or 2 days before (or the night before) on ${late.length} of your last ${nEx(withStart.length)}. Those averaged ${b}%; the ${nEx(early.length)} you started 3 or more days early averaged ${a}%.`});
  } else if (late.length >= 3 && late.length === withStart.length) out.push({w: 4, text: `You started 1 or 2 days before (or the night before) on all of your last ${nEx(late.length)}. Starting a few days earlier, even with short sessions, is the change most likely to raise your marks.`});
  // testing yourself, or going over it
  const withM = ws.filter(w => (w.methods || []).length), tested = withM.filter(w => w.methods.some(k => TESTING.has(k))), not = withM.filter(w => !w.methods.some(k => TESTING.has(k)));
  if (tested.length >= 2 && not.length >= 2) {
    const a = avg(marks(tested)), b = avg(marks(not));
    if (a - b >= 5) out.push({w: a - b, text: `When you tested yourself (practice questions, flashcards or explaining it), you averaged ${a}% over ${nEx(tested.length)}; when you only went over your notes, ${b}% over ${nEx(not.length)}.`});
  }
  // how ready they felt, next to the mark
  const felt = ws.filter(w => isNum(w.felt));
  if (felt.length >= 3) {
    const gap = avg(felt.map(w => Number(w.felt) - Number(w.mark)));
    if (gap >= 10) out.push({w: gap, text: `On your last ${nEx(felt.length)} you felt about ${gap} points more ready than your mark showed. Your flashcard and quiz scores are a better guide than the feeling.`});
    else if (gap <= -10) out.push({w: -gap, text: `On your last ${nEx(felt.length)} you did about ${-gap} points better than you felt you would. You're more ready than you think.`});
  }
  return out.sort((a, b) => b.w - a.w).slice(0, 2).map(x => x.text);
}
const patternHtml = exceptId => { const ls = patternsOf(exceptId); return ls.length ? `<div class="ewr-pat" role="note"><b>Your pattern</b>${ls.map(l => `<span>${esc(l)}</span>`).join("")}</div>` : ""; };
function lastHtml(prev){
  const w = prev.wrap, ms = (w.methods || []).map(k => (METHODS.find(x => x[0] === k) || [])[1]).filter(Boolean);
  return `<div class="ewr-last" role="note"><b>Last time: ${esc(prev.title)}</b><span>You felt ${esc(pctTxt(w.felt))} ready, your practice scores said ${esc(pctTxt(w.measured))}, and you got ${esc(pctTxt(w.mark))}.</span>${ms.length ? `<span>You studied by: ${esc(ms.join(", ").toLowerCase())}.</span>` : ""}${w.next ? `<span>You said next time you'd: <i>${esc(w.next)}</i></span>` : ""}</div>`;
}
// In an exam's view: before it, what you wrote last time; after it, your reflection (or a way to add one)
function viewHtml(t){
  if (!isExam(t)) return "";
  if (t.status !== "done") { const prev = lastWrap(t); return (prev ? lastHtml(prev) : "") + patternHtml(t.id); }
  if (t.wrap) return `<div class="ewr-last ewr-mine" role="note"><b>Your reflection</b><span>You felt ${esc(pctTxt(t.wrap.felt))} ready, your practice scores said ${esc(pctTxt(t.wrap.measured))}, and you got ${esc(pctTxt(t.wrap.mark))}.</span>${t.wrap.next ? `<span>Next time: <i>${esc(t.wrap.next)}</i></span>` : ""}<button type="button" class="link-btn" data-act="ewr-open" data-id="${esc(t.id)}">Edit</button></div>`;
  return markOf(t) != null ? `<button type="button" class="btn small ewr-btn" data-act="ewr-open" data-id="${esc(t.id)}">Reflect on This ${esc(t.type)}</button>` : "";
}
// A picked deck's cards, to narrow it to some of them (after its row, shown with CSS beside it)
function xrCardsPick(t, d){
  const rc = t.readyCards && Array.isArray(t.readyCards[d.id]) ? new Set(t.readyCards[d.id]) : null, live = d.cards.filter(x => !x.draft && !x.suspended);
  const on = rc ? live.filter(x => rc.has(x.id)).length : live.length;
  return `<details class="xr-cards" data-xrc="${esc(d.id)}"><summary>Choose Cards <span class="mini">${on === live.length ? "all cards" : `${on} of ${live.length} cards`}</span></summary><div class="xr-cards-in">${live.map(x =>
    `<label class="mi-check"><input type="checkbox" name="c:${esc(d.id)}" value="${esc(x.id)}"${!rc || rc.has(x.id) ? " checked" : ""}> <span>${esc(String(x.front || "").slice(0, 90))}</span></label>`).join("")}</div></details>`;
}
/* Linking from the flashcards side (the Edit Card and Edit Deck sheets): which upcoming exams a card or deck counts toward.
   An exam still on Automatic switches to the decks you pick, starting from what Automatic used, so its readiness doesn't drop. */
const upcomingExams = courseId => { const today = todayISO(); return Object.values(state.tasks || {}).filter(t => isExam(t) && t.status !== "done" && t.due && t.due >= today)
  .sort((a, b) => ((b.courseId === courseId) - (a.courseId === courseId)) || a.due.localeCompare(b.due)).slice(0, 12); };
function manualOf(t){
  if ((t.readyDecks || []).length) return {decks: t.readyDecks.slice(), cards: Object.assign({}, t.readyCards || {})};
  const ev = examEvidence(Object.assign({}, t, {readyDecks: [], readyCards: null})), by = {};
  const owner = {}; Object.values(state.decks || {}).forEach(d => (d.cards || []).forEach(c => { owner[c.id] = d.id; }));
  (ev.cards || []).forEach(c => { const did = owner[c.id]; if (did) (by[did] = by[did] || []).push(c.id); });
  const cards = {}; Object.keys(by).forEach(did => { const d = state.decks[did], live = d ? d.cards.filter(x => !x.draft && !x.suspended).length : 0; if (by[did].length < live) cards[did] = by[did]; });
  return {decks: Object.keys(by), cards};
}
const autoHas = (t, deckId, cardId) => { if ((t.readyDecks || []).length) return false; const ev = examEvidence(t); return cardId ? (ev.cards || []).some(c => c.id === cardId) : (ev.decks || []).some(d => d.id === deckId) || (ev.cards || []).some(c => (state.decks[deckId] || {cards: []}).cards.includes(c)); };
// "manual", "auto" or "" (a card, or a deck when cardId is empty)
function countsFor(t, deckId, cardId){
  if ((t.readyDecks || []).length) {
    if (!t.readyDecks.includes(deckId)) return "";
    const ids = t.readyCards && Array.isArray(t.readyCards[deckId]) ? t.readyCards[deckId] : null;
    if (!cardId) return ids ? "some" : "manual";
    return !ids || ids.includes(cardId) ? "manual" : "";
  }
  return autoHas(t, deckId, cardId) ? "auto" : "";
}
// the change to an exam that makes a card (or, with no cardId, a whole deck) count toward it or not
function linkChange(examId, deckId, cardId, on){
  const t = state.tasks[examId], d = state.decks[deckId]; if (!t || !d) return null;
  const m = manualOf(t), has = m.decks.includes(deckId), live = d.cards.filter(x => !x.draft && !x.suspended).map(x => x.id);
  if (!cardId) { if (on) { if (!has) m.decks.push(deckId); delete m.cards[deckId]; } else { m.decks = m.decks.filter(x => x !== deckId); delete m.cards[deckId]; } }
  else if (on) { if (!has) { m.decks.push(deckId); m.cards[deckId] = [cardId]; } else if (m.cards[deckId] && !m.cards[deckId].includes(cardId)) { m.cards[deckId] = m.cards[deckId].concat(cardId); if (m.cards[deckId].length >= live.length) delete m.cards[deckId]; } }
  else if (has) { const cur = m.cards[deckId] || live; m.cards[deckId] = cur.filter(x => x !== cardId); if (!m.cards[deckId].length) { delete m.cards[deckId]; m.decks = m.decks.filter(x => x !== deckId); } }
  const n = clone(t); if (m.decks.length) n.readyDecks = m.decks.slice(0, 30); else delete n.readyDecks;
  // the last deck taken off: with none picked the exam is on Automatic, which would pick this one again, so it's told not to
  const skip = (t.readySkip || []).filter(x => x !== deckId); if (!m.decks.length && !m.decks.includes(deckId)) skip.push(deckId);
  if (skip.length && !m.decks.length) n.readySkip = skip.slice(-30); else delete n.readySkip;
  const rc = {}; Object.keys(m.cards).forEach(k => { if (m.decks.includes(k)) rc[k] = m.cards[k]; }); if (m.decks.length && Object.keys(rc).length) n.readyCards = rc; else delete n.readyCards;
  return {kind: "task", id: examId, after: n};
}
// the "Counts Toward" list for the Edit Card and Edit Deck sheets (empty with no upcoming exams)
function countsHtml(d, cardId){
  const xs = upcomingExams(d.courseId); if (!xs.length) return "";
  const row = t => { const s = countsFor(t, d.id, cardId), c = courseOf(t.courseId), on = !!s && s !== "some", own = t.courseId === d.courseId;
    // a deck with only some of its cards picked: unticked, with how many (ticking it makes the whole deck count)
    const some = s === "some" ? (n => ` · ${n} of ${d.cards.filter(x => !x.draft && !x.suspended).length} cards count`)((t.readyCards[d.id] || []).length) : "";
    // the date and the rest go on their own quiet line under the exam's name; this deck's own course goes unsaid
    return {on, html: `<label class="mi-check"><input type="checkbox" name="xrFor" value="${esc(t.id)}" data-was="${on ? 1 : 0}"${on ? " checked" : ""}><span>${esc(t.title)}<span class="sub">${esc(fmtDate(t.due))}${c && !own ? " · " + esc(courseLabel(c)) : ""}${s === "auto" ? " · picked automatically" : ""}${some}</span></span></label>`}; };
  // this deck's course first; every other course's exams fold away (open if one of them is already ticked)
  const mine = xs.filter(t => t.courseId === d.courseId || !d.courseId).map(row), rest = xs.filter(t => d.courseId && t.courseId !== d.courseId).map(row);
  const restOn = rest.some(r => r.on);
  const more = rest.length ? (mine.length ? `<details class="xr-more"${restOn ? " open" : ""}><summary>Other Courses' Exams <span class="n">${rest.length}</span></summary>${rest.map(r => r.html).join("")}</details>` : rest.map(r => r.html).join("")) : "";
  return `<fieldset class="f xr-for"><legend class="lh">Counts Toward <span class="hint">exams that ${cardId ? "this card" : "this deck"} helps you get ready for</span></legend>${mine.map(r => r.html).join("")}${more}</fieldset>`;
}
// the changes from that list, as the sheet is saved
function countsChanges(form, deckId, cardId){
  const out = []; form.querySelectorAll('input[name="xrFor"]').forEach(i => { const was = i.dataset.was === "1"; if (i.checked !== was) { const c = linkChange(i.value, deckId, cardId, i.checked); if (c) out.push(c); } });
  return out;
}
window.SBXR = {countsHtml, countsChanges, countsFor, linkChange, upcomingExams};
/* Which flashcards count toward this exam's readiness: Automatic (Studyboard matches the exam's topics, from its notes, the
   school site and announcements, to your decks; or the cards since the last exam; or the whole course), or the decks you pick */
function decksSheet(id){
  const t = state.tasks[id]; if (!isExam(t)) return;
  const ev = examEvidence(Object.assign({}, t, {readyDecks: []})), picked = new Set(t.readyDecks || []), mine = !!picked.size;
  const qn = ev.quizN ? ` and ${ev.quizN} quiz${ev.quizN === 1 ? "" : "zes"}` : "";
  const aiNames = ev.how === "ai" ? (t.aiDecks.ids || []).map(i => (state.decks[i] || {}).name).filter(Boolean) : [];
  const how = ev.how === "ai" ? `uses what ${aiWho() || "Automatic AI"} matched to this exam's topics: ${aiNames.slice(0, 4).join(", ")}${aiNames.length > 4 ? ` and ${aiNames.length - 4} more` : ""} (${ev.cards.length} card${ev.cards.length === 1 ? "" : "s"}${qn})` : ev.how === "topics" ? `matches this exam's topics (${ev.terms && ev.terms.length ? ev.terms.slice(0, 5).join(", ") : "from its notes"}) to ${ev.cards.length} card${ev.cards.length === 1 ? "" : "s"}${qn}` : ev.how === "since" ? `uses the ${ev.cards.length} cards${qn} added since ${ev.prev}` : ev.how === "course" ? `uses every flashcard and quiz in this course` : "has no flashcards or quizzes in this course to use";
  // flashcard decks and quizzes made from slides, notes or your own questions, this course's first
  const decks = decksArr().slice().sort((a, b) => (b.courseId === t.courseId) - (a.courseId === t.courseId));
  openSheet(`<form class="sheet xr-sheet">${head("Which Flashcards and Quizzes Count?")}
    <div class="sheet-body">
      <p style="margin:0">For <b>${esc(t.title)}</b>, readiness is measured from the flashcards and practice quizzes that cover it.</p>
      <label class="mi-check"><input type="radio" name="xrm" value="auto"${mine ? "" : " checked"}> <span><b>Automatic.</b> Right now Studyboard ${esc(how)}.</span></label>
      <label class="mi-check"><input type="radio" name="xrm" value="pick"${mine ? " checked" : ""}> <span><b>Only the decks I pick:</b></span></label>
      <div class="xr-decks" id="xrDecks">${decks.length ? decks.map(d => { const c = courseOf(d.courseId); return `<label class="mi-check"><input type="checkbox" name="d" value="${esc(d.id)}"${picked.has(d.id) ? " checked" : ""}> <span>${esc(d.name)} <span class="mini">${isQuizHolder(d) ? (n => `${n} quiz${n === 1 ? "" : "zes"}`)((d.aiQuizzes || []).length) : `${d.cards.length} card${d.cards.length === 1 ? "" : "s"}`}${c ? " · " + esc(courseLabel(c)) : ""}</span></span></label>${!isQuizHolder(d) && d.cards.some(x => !x.draft && !x.suspended) ? xrCardsPick(t, d) : ""}`; }).join("") : `<p class="mini">You don't have any flashcards or quizzes yet.</p>`}</div>
    </div>
    <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit>Save</button></div></form>`, fd => {
    const cur = state.tasks[id]; if (!cur) return;
    const ids = fd.get("xrm") === "pick" ? fd.getAll("d").map(String) : [];
    if (fd.get("xrm") === "pick" && !ids.length) { toast("Pick at least one deck, or choose Automatic"); return false; }
    // the cards picked in each deck (all of them: the deck counts in full)
    const rc = {}; ids.forEach(did => { const d = state.decks[did]; if (!d || isQuizHolder(d)) return; const live = d.cards.filter(x => !x.draft && !x.suspended).map(x => x.id), on = fd.getAll("c:" + did).map(String).filter(x => live.includes(x));
      if (dlg.querySelector(`[data-xrc="${CSS.escape(did)}"]`) && on.length < live.length) rc[did] = on; });
    const n = clone(cur); if (ids.length) n.readyDecks = ids; else delete n.readyDecks;
    delete n.readySkip;
    if (ids.length && Object.keys(rc).length) n.readyCards = rc; else delete n.readyCards;
    dlg.close(); applyChanges([{kind: "task", id, after: n}], ids.length ? `Readiness for ${cur.title} now uses ${ids.length} deck${ids.length === 1 ? "" : "s"}` : "Readiness is automatic again");
    return false;
  });
  // the decks stay clickable: ticking one switches to "Only the decks I pick"; Automatic dims them
  const box = $("#xrDecks"), sync = () => box.classList.toggle("auto", !dlg.querySelector('input[name="xrm"][value="pick"]').checked);
  dlg.querySelectorAll('input[name="xrm"]').forEach(i => i.addEventListener("change", sync));
  box.querySelectorAll("input").forEach(i => i.addEventListener("change", () => {
    if (i.checked) dlg.querySelector('input[name="xrm"][value="pick"]').checked = true;
    const pk = i.closest("[data-xrc]");
    if (pk && i.checked) { const di = box.querySelector(`input[name="d"][value="${CSS.escape(pk.dataset.xrc)}"]`); if (di) di.checked = true; }
    if (pk) { const all = pk.querySelectorAll('input[type="checkbox"]'), on = [...all].filter(x => x.checked).length, s2 = pk.querySelector("summary .mini"); if (s2) s2.textContent = on === all.length ? "all cards" : `${on} of ${all.length} cards`; }
    sync(); }));
  sync();
}
// Exams with a mark (from any source: the mark sheet, the task form, Paste Grades, school sync) and no reflection yet, newest
// first. Today's Plan offers them under Heads Up until reflected on or skipped. Only recent exams, so old marks don't pile up.
function pending(){
  if (!askOn()) return [];
  const skip = lsGet(SKIP_LS, {}), from = addDays(todayISO(), -30);
  return Object.values(state.tasks || {}).filter(t => isExam(t) && !t.wrap && !skip[t.id] && markOf(t) != null && (t.due || "") >= from && (t.status === "done" || (t.due || "") <= todayISO()))
    .sort((a, b) => (b.due || "").localeCompare(a.due || ""));
}
// Heads Up asks once a mark is in, for 3 days from the first day it asked (studyboard:wrapSeen, exam id -> that day); after that
// the question stays in the exam's details, not on Today's Plan, so old "How did it go?" rows don't pile up.
const SEEN_LS = "studyboard:wrapSeen", ASK_DAYS = 3;
function fresh(t){
  const seen = lsGet(SEEN_LS, {}), today = todayISO();
  if (!seen[t.id]) { seen[t.id] = today; Object.keys(seen).forEach(k => { if (seen[k] < addDays(today, -60)) delete seen[k]; }); lsSet(SEEN_LS, seen); }
  return seen[t.id] > addDays(today, -ASK_DAYS);
}
const skip = id => { const k = lsGet(SKIP_LS, {}); k[id] = Date.now(); lsSet(SKIP_LS, k); };
hook("act", (act, el, id) => {
  if (act === "ewr-open") { if (dlg.open) dlg.close(); setTimeout(() => open(id), 30); return true; }
  if (act === "xr-decks") { if (dlg.open) dlg.close(); setTimeout(() => decksSheet(id), 30); return true; }
  if (act === "ewr-skip") { skip(id); scheduleRender(); toast("Skipped. You can still reflect from the exam's details."); return true; }
});
window.SBWRAP = {open, should, viewHtml, lastWrap, patternsOf, readOf, tipOf, pending, fresh, markOf, METHODS};
})();
