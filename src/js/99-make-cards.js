/* ===== module: 99-make-cards.js ===== */
/* Make Cards, the parts around its sheet (the sheet itself is aiStudySheet in 01-ai.js):
   - SBCARDS.make({courseId, examId?, topicId?, text?, fileId?, noteId?, title?}) opens Make Cards with "What's it for?" filled in
     (the Reader's Make Cards From Highlights, a Prep Plan topic with nothing linked, the new-material prompt below).
   - SBCARDS.mainDeck(courseId): one destination rule. New cards for a course go to its main deck (the lecture chain's rule when it's
     there: the deck class cards go to, else "<Code> cards", else the course's biggest deck); SBCARDS.newDeckName names the one made
     when the course has none. SBCARDS.linkTopics adds the new cards to the exam topics ticked in the sheet, so readiness counts them.
   - "What's it for?": the course's next exam (SBPREP.examFor) with its topics as chips, pre-ticked from the topic it was opened for,
     else by the words of the material once it's added (SBPREP.topicFor), until the student picks for themselves.
   - Drafts to approve: cards Make Cards writes are drafts (c.draft, out of reviews until approved). Approve All (one undoable batch)
     and Review (the lecture chain's Check Draft Cards) on the finished bar and the deck page; "N drafts to approve" on the course page.
   - Where material arrives: a file added to a course with an exam coming gets one line, "New slides in CHEM 1110. Make Cards for the
     Final?", at most one a day, and never again for that file once it's dismissed or used. */
(() => {
const SC = window.SBCARDS || (window.SBCARDS = {});
const SP = () => window.SBPREP || null;
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const low = s => String(s || "").trim().toLowerCase();
const codeOf = cid => { const c = courseOf(cid); return c ? (c.code || c.name || "") : ""; };
const clip = (s, n) => { s = String(s == null ? "" : s).replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s\S*$/, "") + "…" : s; };
const isDraft = c => !!(c && c.draft && !c.img);

/* One destination */
function mainDeck(cid){
  if (!cid || !courseOf(cid)) return null;
  // never a deck named for class recordings ("<Code> Lectures"): those are the Classes tab's, not where study cards live
  const lecName = d => / lectures$/i.test(String(d.name || "").trim());
  if (window.SBLC && SBLC.mainDeck) { try { const d = SBLC.mainDeck(cid); if (d && state.decks[d.id] && !lecName(d)) return state.decks[d.id]; } catch (e) {} }
  const ds = deckListArr().filter(d => (d.courseId || "") === cid && !lecName(d)), code = low(codeOf(cid));
  return ds.find(d => low(d.name) === code + " cards") || ds.sort((a, b) => b.cards.length - a.cards.length)[0] || null;
}
const newDeckName = cid => cid && codeOf(cid) ? `${codeOf(cid)} cards` : "Class cards";

/* What it's for */
const topicsOf = ex => ex && ex.prep && Array.isArray(ex.prep.topics) ? ex.prep.topics.filter(t => t && t.id && t.name) : [];
function examOf(cid, ctx){
  const ex = ctx && ctx.examId && state.tasks[ctx.examId];
  if (ex && ex.status !== "done" && (!cid || ex.courseId === cid)) return ex;
  const id = cid && SP() && SP().examFor ? SP().examFor(cid, todayISO()) : "";
  return id ? state.tasks[id] || null : null;
}
function forHtml(cid, ctx, deck){
  const into = deck || mainDeck(cid), ex = examOf(cid, ctx);
  const dest = cid ? `<p class="mini mk-dest">Cards go to <b>${esc(into ? into.name : newDeckName(cid))}</b>${into ? "" : ", made for you"}. They arrive as drafts for you to approve.</p>` : `<p class="mini mk-dest">Pick a course and your cards go to its main deck.</p>`;
  if (!ex) return dest;
  const ts = topicsOf(ex), pick = new Set(ctx && ctx.topicId ? [ctx.topicId] : []);
  return `${dest}<div class="mk-ex" data-ex="${esc(ex.id)}"${pick.size ? ` data-touched="1"` : ""}>
    <label class="mk-ex-on"><input type="checkbox" id="mkExOn" checked><span>For your <b>${esc(ex.title)}</b>${ex.due ? `, ${esc(fmtShort(ex.due))}` : ""}</span></label>
    ${ts.length ? `<div class="mk-topics" role="group" aria-label="${esc(ex.title)} topics">${ts.map(t => `<button type="button" class="chip mk-topic" data-topic="${esc(t.id)}" aria-pressed="${pick.has(t.id)}">${esc(clip(t.name, 40))}</button>`).join("")}</div>
    <p class="mini mk-ex-note">Tick the topics it covers. Their readiness counts the new cards.</p>` : `<p class="mini mk-ex-note">Your ${esc(ex.title)} has no topics yet, so the cards count toward the course.</p>`}</div>`;
}
function forRead(root){
  const box = root && root.querySelector(".mk-ex"), on = root && root.querySelector("#mkExOn");
  if (!box || !on || !on.checked) return null;
  return {examId: box.dataset.ex, topicIds: [...box.querySelectorAll('.mk-topic[aria-pressed="true"]')].map(b => b.dataset.topic)};
}
// the material's words pick a topic, until the student picks one themselves
function forMatch(root, text){
  const box = root && root.querySelector(".mk-ex"); if (!box || box.dataset.touched || !SP() || !SP().topicFor) return;
  const tid = String(text || "").trim().length > 3 ? SP().topicFor(box.dataset.ex, String(text).slice(0, 12000)) : "";
  box.querySelectorAll(".mk-topic").forEach(b => b.setAttribute("aria-pressed", String(!!tid && b.dataset.topic === tid)));
}
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest(".mk-topic"); if (!b) return;
  b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
  const box = b.closest(".mk-ex"); if (box) box.dataset.touched = "1";
  const on = document.getElementById("mkExOn"); if (on && b.getAttribute("aria-pressed") === "true") on.checked = true;
});
document.addEventListener("change", e => {
  if (!e.target || e.target.id !== "aiCourse") return;
  const box = document.getElementById("mkFor"); if (box) box.innerHTML = forHtml(e.target.value, null, null);
});
// the new cards join the ticked topics' links (cards named one by one, so the rest of the deck isn't swept in)
function linkTopics(examId, topicIds, deckId, cardIds){
  const ch = linkChange(examId, topicIds, state.decks[deckId], cardIds); if (!ch) return "";
  applyChanges([ch], null);
  return ch.label;
}
// the same as one change for an applyChanges batch of the caller's (d: the deck as it will be saved)
function linkChange(examId, topicIds, d, cardIds){
  const ex = state.tasks[examId]; if (!ex || !d || !(topicIds || []).length || !(cardIds || []).length) return null;
  const deckId = d.id, ne = clone(ex), names = [];
  topicsOf(ne).forEach(t => {
    if (!topicIds.includes(t.id)) return;
    t.links = Array.isArray(t.links) ? t.links : [];
    const l = t.links.find(x => x.k === "deck" && x.id === deckId);
    if (l) { if (l.cardIds && l.cardIds.length) { l.cardIds = [...new Set(l.cardIds.concat(cardIds))].slice(-300); l.total = l.cardIds.length; } }
    else t.links.unshift({k: "deck", id: deckId, title: d.name, deckId: "", cardIds: cardIds.slice(0, 300), total: Math.min(300, cardIds.length)});
    t.links = t.links.slice(0, 8); t.edited = true; names.push(t.name);
  });
  if (!names.length) return null;
  const ch = {kind: "task", id: ex.id, after: normTask(ne)};
  Object.defineProperty(ch, "label", {value: `${names.length === 1 ? clip(names[0], 40) : plural(names.length, "topic")} on your ${ex.title}`, enumerable: false});
  return ch;
}

/* Opening it */
function make(o){
  o = o || {};
  const ex = o.examId && state.tasks[o.examId];
  const ctx = {courseId: o.courseId || (ex && ex.courseId) || "", examId: ex ? ex.id : "", topicId: o.topicId || "", text: o.text || "", fileId: o.fileId || "", noteId: o.noteId || "", title: o.title || ""};
  if (typeof aiStudySheet !== "function") return;
  aiStudySheet(null, null, ctx);
}

/* Drafts to approve */
function approve(deckId, ids){
  const cur = state.decks[deckId]; if (!cur) return 0;
  const only = ids && ids.length ? new Set(ids) : null, d = clone(cur); let n = 0;
  d.cards.forEach(c => { if (isDraft(c) && (!only || only.has(c.id))) { delete c.draft; n++; } });
  if (!n) { toast("No drafts left to approve in this deck."); return 0; }
  d.updated = Date.now();
  applyChanges([{kind: "deck", id: d.id, after: d}], `Approved ${plural(n, "card")} in ${d.name}. They're in your reviews now.`);
  return n;
}
const draftsIn = cid => deckListArr().filter(d => (d.courseId || "") === cid).map(d => ({d, n: d.cards.filter(isDraft).length})).filter(x => x.n);
function review(deckId){
  if (window.SBLC && SBLC.check) { SBLC.check(deckId); return; }
  if (dlg.open) dlg.close(); ui.tab = "flashcards"; ui.fc = null; ui.deckId = deckId; render(); window.scrollTo(0, 0);
}
// the deck page: Approve All beside the lecture chain's Check Them (or a line of its own without it)
function decorateDeck(){
  const d = ui.deckId && state.decks[ui.deckId]; if (!d) return;
  const n = d.cards.filter(isDraft).length, bar = document.querySelector(".lc-drafts:not(.mk-drafts)");
  const mine = document.querySelector(".mk-drafts.mk-deck"); if (mine && (!n || bar)) mine.remove();
  if (!n) return;
  if (bar) { if (!bar.querySelector('[data-act="mk-approve"]')) { const chk = bar.querySelector('[data-act="lc-check"]'); if (chk) { chk.textContent = "Review"; chk.classList.remove("primary"); chk.insertAdjacentHTML("beforebegin", `<button type="button" class="btn small primary" data-act="mk-approve" data-id="${esc(d.id)}">Approve All ${n}</button>`); } } return; }
  const html = `<div class="lc-drafts mk-drafts mk-deck" role="region" aria-label="Draft cards"><span class="lc-dt"><b>${esc(plural(n, "draft"))} to approve</b><span class="mini">They join your reviews once you approve them.</span></span><button type="button" class="btn small primary" data-act="mk-approve" data-id="${esc(d.id)}">Approve All ${n}</button><button type="button" class="btn small" data-act="mk-review" data-id="${esc(d.id)}">Review</button></div>`;
  if (mine) { mine.outerHTML = html; return; }
  const h = document.querySelector(`.deck-head[data-fc-deck="${CSS.escape(d.id)}"]`); if (h) h.insertAdjacentHTML("afterend", html);
}
// the course page: "N drafts to approve" with the same two buttons
function decorateCourse(){
  const old = document.querySelector(".mk-drafts.mk-course"), c = ui.courseId && courseOf(ui.courseId);
  const list = c ? draftsIn(c.id) : [], main = document.querySelector(".c2-cols .c2-main");
  if (!list.length || !main) { if (old) old.remove(); return; }
  const n = list.reduce((s, x) => s + x.n, 0), top = list.sort((a, b) => b.n - a.n)[0].d;
  const html = `<div class="lc-drafts mk-drafts mk-course" role="region" aria-label="Draft cards"><span class="lc-dt"><b>${esc(plural(n, "draft"))} to approve</b><span class="mini">${list.length === 1 ? `In ${esc(top.name)}. ` : ""}Cards join your reviews once you approve them.</span></span>${list.length === 1 ? `<button type="button" class="btn small" data-act="mk-approve" data-id="${esc(top.id)}">Approve All</button>` : ""}<button type="button" class="btn small" data-act="mk-review" data-id="${esc(top.id)}">Review</button></div>`;
  if (old) { old.outerHTML = html; return; }
  main.insertAdjacentHTML("afterbegin", html);
}

/* Where material arrives */
const LS = "studyboard:mkArrive";
const memo = () => { try { const o = JSON.parse(localStorage.getItem(LS) || "{}") || {}; return {d: o.d || "", done: Array.isArray(o.done) ? o.done : []}; } catch (e) { return {d: "", done: []}; } };
const memoSet = o => { try { localStorage.setItem(LS, JSON.stringify({d: o.d, done: o.done.slice(-200)})); } catch (e) {} };
let known = null;
const kindWord = f => /\.(pptx?|key)$/i.test(fileNameOf(f)) || /\bslides?\b|\blecture\b/i.test(f.name || "") ? "slides" : /\.pdf$/i.test(fileNameOf(f)) ? "reading" : "notes";
function arrived(){
  const files = Object.values(state.files || {});
  if (!known) { known = new Set(files.map(f => f.id)); return; }
  const fresh = files.filter(f => !known.has(f.id)); fresh.forEach(f => known.add(f.id));
  const m = memo(), today = todayISO();
  if (m.d === today || inPreview()) return;
  const f = fresh.find(x => x.courseId && x.kind === "file" && x.folderId !== "lectures" && typeof readableFile === "function" && readableFile(x) && !m.done.includes(x.id));
  if (!f) return;
  const ex = examOf(f.courseId, null); if (!ex) return;
  m.d = today; m.done.push(f.id); memoSet(m);
  const c = courseOf(f.courseId), tid = SP() && SP().topicFor ? SP().topicFor(ex.id, f.name || "") : "";
  setTimeout(() => toast(`New ${kindWord(f)} in ${c ? courseLabel(c) : "your course"}. Make Cards for the ${ex.title}?`, null, {label: "Make Cards", fn: () => make({courseId: f.courseId, examId: ex.id, topicId: tid, fileId: f.id, title: f.name})}, {close: true}), 1400);
}

hook("render", tab => {
  try {
    if (tab === "flashcards") decorateDeck();
    if (tab === "courses") decorateCourse();
    arrived();
  } catch (e) { console.warn("make cards render", e); }
});
hook("act", (act, el, id) => {
  if (act === "mk-approve") { const ids = el && el.dataset && el.dataset.ids ? el.dataset.ids.split(",").filter(Boolean) : null; approve(id, ids); return true; }
  if (act === "mk-review") { review(id); return true; }
  if (act === "mk-make") { const d = el && el.dataset ? el.dataset : {}; if (dlg.open) dlg.close(); make({courseId: d.course || "", examId: d.exam || id || "", topicId: d.topic || ""}); return true; }
  return false;
});
Object.assign(SC, {make, mainDeck, newDeckName, forHtml, forRead, forMatch, linkTopics, linkChange, approve, draftsIn});

const css = document.createElement("style");
css.textContent = `
.mk-tabs{display:flex;gap:4px;padding:4px;border-radius:12px;background:var(--field);border:1px solid var(--line)}
.mk-tab{flex:1 1 0;min-width:0;min-height:40px;border:0;border-radius:9px;background:transparent;color:var(--muted);font:600 .92rem var(--display);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:0 6px;white-space:nowrap}
.mk-tab[aria-selected="true"]{background:var(--surface);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.12)}
.mk-tab:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.mk-tab .pro-badge,.mk-tab .free-tag{font-size:.62rem}
.mk-pane[hidden]{display:none}
.mk-pane .cl-link > summary{display:none}
.mk-pane .cl-link{border:0;padding:0;margin:0}
.mk-sheet fieldset{border:0;padding:0;margin:0;display:grid;gap:8px;min-width:0}
.mk-sheet fieldset > legend{font:700 .95rem var(--display);padding:0;margin:0 0 6px}
.mk-dest{margin:0}
.mk-ex{display:grid;gap:8px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface)}
.mk-ex-on{display:flex;align-items:center;gap:8px;font-weight:600;cursor:pointer}
.mk-ex-on input{width:18px;height:18px;margin:0;flex:none}
.mk-topics{display:flex;flex-wrap:wrap;gap:6px}
.mk-topic{cursor:pointer;min-height:34px}
.mk-topic[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:var(--accent-ink,#fff)}
.mk-ex-note{margin:0;color:var(--muted)}
.mk-kinds{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mk-kind{display:flex;align-items:center;gap:8px;min-height:44px;padding:8px 10px;border:1px solid var(--line);border-radius:12px;background:var(--surface);cursor:pointer;font-weight:600;font-size:.92rem;line-height:1.2;min-width:0}
.mk-kind span{min-width:0;overflow-wrap:normal;hyphens:none}
.mk-kind input{width:18px;height:18px;margin:0;flex:none}
.mk-kind.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 8%,var(--surface))}
.mk-kind[hidden]{display:none}
@media (max-width:480px){.mk-kinds{grid-template-columns:1fr;gap:6px}.mk-kind{min-height:44px;padding:8px 12px}}
.mk-cust{border:1px solid var(--line);border-radius:12px;padding:0 12px}
.mk-cust > summary{cursor:pointer;min-height:44px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font:700 .95rem var(--display)}
.mk-cust > summary .mini{font-weight:400;color:var(--muted)}
.mk-cust-b{display:grid;gap:12px;padding:0 0 12px}
.mk-cust .ai-make{margin:0}
.mk-cust .ai-make > .lh{font-weight:600;min-width:0}
@media (max-width:600px){.ai-sheet .mk-cust .ai-make{grid-template-columns:minmax(0,1fr)}.ai-sheet .mk-cust .ai-make > .seg{justify-self:start;max-width:100%;overflow-x:auto}}
.mk-pane-badge{display:none;margin:0 0 6px}
/* while the finished bar offers Approve All and Review for the new drafts, the deck page does not repeat them in its drafts banner */
body:has(.ai-live-bar .mk-approve-row) .lc-drafts{display:none}
@media (max-width:600px){.mk-tab .cl-free,.mk-tab .pro-badge{display:none}.mk-pane-badge{display:block}}
.mk-cust .ai-make[hidden],.mk-cust .ai-fmts-f[hidden]{display:none}
.mk-approve-row{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 0}
.mk-course{margin:0 0 12px}
`;
document.head.appendChild(css);
})();
