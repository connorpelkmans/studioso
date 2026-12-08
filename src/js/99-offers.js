/* ===== module: 99-offers.js ===== */
/* Offers on the board for the free plan, above the folded Notices (never folded away), timed to the school calendar. At most one card at a time, each shown on one day only
   (it stays that day until it's acted on or dismissed), remembered in settings so another device doesn't show it again:
   1. Exam trial: 3 to 10 days before an exam that has a prep plan, while Quick Check has free checks left (1 every two weeks):
      "BIO101 Final in 10 days. Check Renal Physiology, your weakest topic: 5 questions from your own notes. 1 free Quick Check left."
      The button opens Quick Check on that topic (with no AI set up yet, it opens AI setup first). One offer for an exam: when its
      weakest topic is Shaky, Teach It Back's free check is offered for it instead (SBPREP.offerFor), never both on one day.
   2. Exam follow-up: the free Quick Checks are used up and an exam that had the trial card is still more than 3 days
      away: Pro through the end of term, the quarterly plan picked on the Pro sheet.
   3. New term: in the first week of a term, the quarterly plan.
   Never: on Pro or the free weeks, in a guest preview, in Exam Mode, within 2 days of the exam, or while the review prompt is keeping
   quiet (a free-plan limit, the paywall or the free weeks ending lately; see reviewQuiet in 01-helpers.js), or a day after a Pro
   sheet. A discount for these can be a Stripe promotion code; nothing here changes the price. */
(() => {
  const P = window.SBPRO; if (!P) return;
  const DAY = 864e5;
  const S = () => (state.settings && state.settings.offers && typeof state.settings.offers === "object" ? state.settings.offers : {});
  const save = patch => { state.settings = Object.assign({}, state.settings, {offers: Object.assign({}, S(), patch)}); saveSettings(); };
  const num = k => { try { return Number(localStorage.getItem(k)) || 0; } catch (e) { return 0; } };
  const plan = () => (typeof PLAN !== "undefined" && PLAN ? PLAN : null);
  const daysTo = d => Math.round((parse(d) - parse(todayISO())) / DAY);
  const label = c => c ? (c.code || c.name || "") : "";

  // whether any offer may show right now
  function allowed(){
    const L = plan(); if (!L || !L.paywall() || L.isPro()) return false;
    if (typeof inPreview === "function" && inPreview()) return false;
    try { if (window.SBEXAM && SBEXAM.current && SBEXAM.current()) return false; } catch (e) {}
    const now = Date.now();
    if (now < num("studyboard:reviewQuietUntil")) return false;
    if (now - num("studyboard:proShownAt") < DAY) return false;
    return true;
  }
  // a card shows on one day only: the first day it qualifies, until acted on or dismissed
  const shownToday = rec => !!rec && rec.d === todayISO() && !rec.x;
  const fresh = rec => !rec;

  // exams with a prep plan, soonest first
  function exams(){
    const today = todayISO();
    return tasksArr().filter(t => MILESTONE(t.type) && t.status !== "done" && t.due && t.due >= today && window.SBPREP && SBPREP.summary(t))
      .sort((a, b) => a.due.localeCompare(b.due));
  }
  function pick(){
    if (!allowed()) return null;
    const L = plan(), o = S(), ex = o.ex || {}, fu = o.fu || {}, tm = o.term || {}, today = todayISO();
    const quizLeft = L.runsLeft ? L.runsLeft("quiz") : 0;
    // already showing today: keep the same card
    for (const e of exams()) { if (shownToday(fu[e.id])) return {kind: "fu", ex: e}; if (shownToday(ex[e.id])) return {kind: "ex", ex: e}; }
    const key = termKey(); if (key && shownToday(tm[key])) return {kind: "term", key};
    // 2. follow-up: the free sessions are used up, and an exam that had the trial card is still more than 3 days away
    // a new card waits its turn with the app's other Pro suggestions (99-pro-pace.js): the trial is a free taste, the others sell Pro
    const paced = (k, r) => !window.SBPACE || SBPACE.take(k) ? r : null;
    if (quizLeft === 0) { const e = exams().find(e => ex[e.id] && fresh(fu[e.id]) && daysTo(e.due) > 3); if (e) return paced("up:quiz", {kind: "fu", ex: e, first: true}); }
    // 1. exam trial: 3 to 10 days out, with free Quiz Me sessions left
    if (quizLeft > 0) { const e = exams().find(e => fresh(ex[e.id]) && daysTo(e.due) >= 3 && daysTo(e.due) <= 10 && quickFor(e)); if (e) return paced("offer:quiz", {kind: "ex", ex: e, first: true}); }
    // 3. new term: its first week
    if (key && fresh(tm[key]) && termDay() < 7) return paced("up:term", {kind: "term", key, first: true});
    return null;
  }
  // the exam's weakest topic, when the free check it gets is a Quick Check (SBPREP.offerFor), else null
  const quickFor = e => { try { const o = window.SBPREP && SBPREP.offerFor ? SBPREP.offerFor(e) : null; return o && o.kind === "quick" && window.SBQUICK ? o.v : null; } catch (er) { return null; } };
  // the term: from the scrapbook's term or the usual start dates (SBPRO.termRange)
  const termFrom = () => { try { return P.termRange().from; } catch (e) { return ""; } };
  const termKey = () => termFrom();
  const termDay = () => { const f = termFrom(); return f ? -daysTo(f) : 99; };

  // lead: "Pro through the end of term" or "Pro for the whole term"; the quarterly plan renews, so it says so
  function qLine(lead){
    const q = plan() && plan().quarterly ? plan().quarterly() : null;
    if (!q) return {text: "Keep Studyboard AI Pro, unlimited Quick Check and the Exam Day Forecast through your exams with Pro.", btn: "See Plans"};
    return {text: `${lead}: ${q.price} every 3 months (renews, cancel any time).`, btn: "See Quarterly Plan"};
  }
  const card = (kind, id, body, btn) => `<div class="offer-card" data-offer="${kind}"><span class="offer-t">${body}</span><span class="offer-a"><button type="button" class="btn small primary" data-act="offer-go" data-id="${esc(kind + "|" + id)}">${esc(btn)}</button><button type="button" class="icon-btn sm offer-x" data-act="offer-x" data-id="${esc(kind + "|" + id)}" aria-label="Not now">${typeof CLOSE === "string" ? CLOSE : "×"}</button></span></div>`;

  function html(){
    const x = pick(); if (!x) return "";
    const o = S(), today = todayISO();
    // mark it shown today (once), so it stays today only
    // (saved just after this draw, never during it; drawing again first finds the same card, so nothing doubles)
    if (x.first) setTimeout(() => { const o = S(); if (x.kind === "term") { if (!(o.term || {})[x.key]) save({term: Object.assign({}, o.term, {[x.key]: {d: today}})}); } else if (!(o[x.kind] || {})[x.ex.id]) save({[x.kind]: Object.assign({}, o[x.kind], {[x.ex.id]: {d: today}})}); }, 0);
    if (x.kind === "term") {
      // in a back-to-school window (10-plan.js yearlyIntro): the yearly plan's first-year price, with its end date
      const yi = plan().yearlyIntro ? plan().yearlyIntro() : null;
      if (yi && yi.kind === "school") return card("term", x.key, `<b>Back to school.</b> ${esc(`Pro Yearly is ${yi.price} for your first year until ${yi.until}, then ${yi.regular} a year.`)}`, "See the Offer");
      const s = qLine("Pro for the whole term");
      return card("term", x.key, `<b>New term, fresh start.</b> ${esc(s.text)}`, s.btn);
    }
    const e = x.ex, c = courseOf(e.courseId), d = daysTo(e.due), when = d === 1 ? "tomorrow" : `in ${d} days`, name = [label(c), e.title].filter(Boolean).join(" ");
    if (x.kind === "fu") { const s = qLine("Pro through the end of term"); return card("fu", e.id, `<b>${esc(name)} ${esc(when)}.</b> ${esc(s.text)}`, s.btn); }
    const left = plan().runsLeft("quiz"), v = quickFor(e);
    if (!v) return "";
    return card("ex", e.id, `<b>${esc(name)} ${esc(when)}.</b> Check ${esc(v.t.name)}, ${v.lvl === "none" ? "a topic you haven't checked yet" : "your weakest topic"}: 5 questions from your own notes. ${esc(plan().freeLabel("quiz", {as: "line", n: left}))}`, `Check ${v.t.name.length > 28 ? "My Weakest Topic" : v.t.name}`);
  }

  function go(kind, id){
    const o = S(), rec = Object.assign({}, (o[kind] || {})[id] || {}, {x: 1});
    save({[kind]: Object.assign({}, o[kind], {[id]: rec})});
    if (kind === "ex") {
      const e = state.tasks[id]; if (!e) return;
      if (!aiReady()) { aiSetupSheet(true); render(); return; }
      // straight into Quick Check on the exam's weakest topic (no question through Ask: "what do I need for…" is a grades question there)
      const v = quickFor(e);
      render();
      if (v && window.SBQUICK) SBQUICK.open(e.id, v.t.id);
      return;
    }
    render();
    const yi = kind === "term" && plan().yearlyIntro ? plan().yearlyIntro() : null;
    if (yi && yi.kind === "school") { plan().openSheetPick(`Back to school: Pro Yearly is ${yi.price} for your first year, until ${yi.until}.`, "yearly"); return; }
    plan().openSheetPick(kind === "term" ? "Pro for the whole term: Studyboard AI Pro, the Exam Day Forecast, unlimited Quick Check and more." : "Keep Quick Check unlimited through your exams with Pro.", "quarterly");
  }
  function dismiss(kind, id){
    try { if (window.SBPACE) SBPACE.no(kind === "ex" ? "offer:quiz" : kind === "fu" ? "up:quiz" : "up:term"); } catch (e) {}
    const o = S(), rec = Object.assign({}, (o[kind] || {})[id] || {d: todayISO()}, {x: 1});
    save({[kind]: Object.assign({}, o[kind], {[id]: rec})});
    render();
  }

  // shown with the board's notices, above the add bar and kept out of the Notices fold (99-motion-a11y-tz.js), not inside Today's Plan
  window.SBOFFERS = {noticeHtml: () => { try { return html(); } catch (e) { console.warn("offers", e); return ""; } }};
  hook("act", (act, el, id) => {
    if (act !== "offer-go" && act !== "offer-x") return false;
    const s = String(id || ""), k = s.indexOf("|"), kind = s.slice(0, k), key = s.slice(k + 1);
    if (!["ex", "fu", "term"].includes(kind)) return true;
    if (act === "offer-go") go(kind, key); else dismiss(kind, key);
    return true;
  });
  // the exam whose trial card shows today, if one does (Teach It Back's free check stays away from it that day)
  const showing = () => { try { const o = S().ex || {}; const e = exams().find(x => shownToday(o[x.id])); return e ? e.id : ""; } catch (er) { return ""; } };
  // offered for this exam today at all (showing, used or dismissed): the exam's one offer for the day is taken
  const offeredToday = id => { try { const o = S(), t = todayISO(); return [o.ex, o.fu].some(m => m && m[id] && m[id].d === t); } catch (er) { return false; } };
  window.__sbOffers = {pick, html, allowed, showing, offeredToday};

  const css = document.createElement("style");
  css.textContent = `
.offer-card{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0;padding:12px 14px;border:1px solid color-mix(in srgb,var(--accent) 30%,var(--line));border-radius:12px;background:color-mix(in srgb,var(--accent) 6%,var(--surface))}
.offer-t{flex:1;min-width:14em;line-height:1.4}
.offer-a{display:flex;align-items:center;gap:6px;margin-left:auto}
`;
  document.head.appendChild(css);
})();
