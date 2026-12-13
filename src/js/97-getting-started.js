/* ===== module: 97-getting-started.js ===== */
/* Getting Started: a short checklist (the app tour is offered at the end of the welcome setup, so it isn't on here) on the Board for a student's first weeks.
   Each item ticks itself off from what the student has really done, so there is nothing to mark by hand. */
(() => {
  const KEY = "sb:gs";
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } };
  const set = patch => { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(get(), patch))); } catch (e) {} };
  const DAYS = 30;

  const press = list => { for (const q of list) { const b = document.querySelector(q); if (b && b.offsetParent) { b.click(); return true; } } return false; };
  const goTab = t => { if (dlg.open) dlg.close(); ui.tab = t; if (t === "flashcards") { ui.fc = null; ui.deckId = null; } if (t === "courses") ui.courseId = null; render(); window.scrollTo(0, 0); };
  const quickAdd = () => {
    const i = $("#qaIn");
    if (!i || !i.offsetParent) { if (!press(["#fab"])) goTab("board"); return; }
    const bar = i.closest(".qa-bar");
    try { i.focus({preventScroll: true}); } catch (e) { i.focus(); }
    if (bar) { bar.scrollIntoView({block: "center"}); bar.classList.add("ob-glow"); setTimeout(() => bar.classList.remove("ob-glow"), 2600); }
  };

  const SITES = Object.values(LMS_NAMES);
  const fromSchool = () => get().route === "lms" || allTasks().some(t => lmsSite(t)) || coursesArr().some(c => (c.links || []).some(l => l && SITES.includes(l.label)));
  const ROUTE = {"lms-open": "lms", "import-syllabus": "syllabus", "new-course": "manual"};

  const ITEMS = [
    // Three ways in, quickest first: the school site brings in every course at once
    {id: "courses", t: "Add your courses", s: "Sync your school site, import a syllabus or type them in.",
      done: () => coursesArr().length > 0, go: () => { fabMenu("Add Your Courses", [
        ["lms-open", "Sync Your School Site", "Canvas, Brightspace or Blackboard. Brings in your courses, due dates and grades", "school"],
        ["import-syllabus", "Import a Syllabus", "Upload a PDF to add the course and its deadlines", "syllabus"],
        ["new-course", "Add It Myself", "Name, code, color and class times", "course"]]);
        // Remember which way they chose; the app then opens it as usual
        const fl = dlg.querySelector(".fm-list");
        if (fl) fl.addEventListener("click", e => { const b = e.target.closest("[data-act]"); if (b && ROUTE[b.dataset.act]) set({route: ROUTE[b.dataset.act]}); }, true); }},
    {id: "deadline", t: "Add a deadline", s: "Type it like a sentence: \"bio quiz fri 2pm\".",
      // A school site brings deadlines in by itself, so this is only for courses from a syllabus or typed in
      here: () => !fromSchool() && (["syllabus", "manual"].includes(get().route) || coursesArr().length > 0),
      done: () => allTasks().some(t => t.due), go: quickAdd},
    {id: "focus", t: "Start a focus session", s: "Start the timer on any task. Even 10 minutes helps.",
      done: () => { if (get().focus) return true; try { return SBSTATS.totalFocusMinutes() > 0; } catch (e) { return false; } }, go: () => { if (dlg.open) dlg.close(); openPomo(); }},
    // (in Essentials, Notes isn't on the list: it's one of the unlocks below it)
    {id: "note", full: true, t: "Make a note", s: "Pin a quick thought to your board, or press and hold anywhere on it.",
      done: () => notesArr().length > 0, go: () => goTab("notes")}
    // (backups aren't on the list: they're asked about on their own a few days in, once there's work worth keeping (40-onboarding.js
    // bkDue). Nor is picking a theme: Try a Pro theme is under While Pro Is Free, and the day-2 extras offer one)
  ];
  const ess = () => !!(window.SBESS && SBESS.on());
  const list = () => ITEMS.filter(it => { try { return !(it.full && ess()) && (!it.here || it.here()); } catch (e) { return false; } });
  // Essentials (99-essentials.js): the parts that turn on by themselves, each a link to how
  const UNLOCKS = [
    {id: "decks", t: "Flashcards", s: "Make your first deck", go: () => goTab("flashcards")},
    {id: "notes", t: "Notes", s: "Make your first note", go: () => goTab("notes")},
    {id: "groups", t: "Groups", s: "Join a study group", go: () => goTab("groups")},
    {id: "examprep", t: "Exam Prep", s: "Add an exam", go: () => { if (SBESS.shows("examprep")) fire("act", "prep-plan", document.body, ""); else quickAdd(); }}
  ];
  function unlocksHtml(){
    if (!ess()) return "";
    return `<div class="gs-unl"><h3 class="gs-unl-h" id="gsUnlH">Turns on as you go</h3><ul class="gs-unl-list" aria-labelledby="gsUnlH">${UNLOCKS.map(u => { const on = SBESS.shows(u.id);
      return `<li><button type="button" class="gs-unl-b${on ? " ok" : ""}" data-act="gs-unl" data-id="${u.id}"><span class="gs-unl-ck" aria-hidden="true">${on ? CHECK : PLUS}</span><span class="gs-unl-t"><b>${esc(u.t)}</b><span class="mini">${on ? "On" : esc(u.s)}</span></span></button></li>`; }).join("")}</ul></div>`;
  }
  const doneOf = it => { try { return !!it.done(); } catch (e) { return false; } };

  /* While Pro Is Free: up to five Pro things to try during the two free weeks (or with a plan locked in during them, until its
     first payment), so the free weeks get used. They live in this card and nowhere else: no popup, no note, no badge, and hiding
     the card hides them. Each is offered only when the student has what it needs (an exam with a plan, a course with notes, the
     free weeks' AI), opens the real feature in one tap, and ticks itself from real use. They never hold up Getting Started: its
     count is the setup steps alone. When the free weeks end they go, and the "free weeks have ended" popup names what was tried
     (SBGS.tried). */
  const trialEnd = () => {
    try {
      if (typeof PLAN === "undefined" || !PLAN || !PLAN.paywall() || !sbUser || sbUser.is_anonymous) return 0;
      const e = PLAN.entitlement(), t = e && (e.source === "welcome" || e.source === "stripe") && e.trial_until ? Date.parse(e.trial_until) : 0;
      return t > Date.now() ? t : 0;
    } catch (x) { return 0; }
  };
  const tasteOn = () => { try { const t = aiProGet(); return !!t && t.on && t.tier === "trial"; } catch (e) { return false; } };
  const aiHere = () => { try { return tasteOn() || aiReady(); } catch (e) { return false; } };
  // the soonest exam that has a forecast to show
  const fcExam = () => { try { const today = todayISO(); return tasksArr().filter(t => MILESTONE(t.type) && t.status !== "done" && t.due && t.due >= today && window.SBPREP && SBPREP.forecast(t)).sort((a, b) => a.due.localeCompare(b.due))[0] || null; } catch (e) { return null; } };
  // the course with the most written in its notes, when that's enough to write questions from
  const quizOn = () => {
    try {
      const by = {}; notesArr().forEach(n => { if (n.courseId && state.courses[n.courseId] && !state.courses[n.courseId].archived) by[n.courseId] = (by[n.courseId] || 0) + String(n.text || "").trim().length; });
      const id = Object.keys(by).sort((a, b) => by[b] - by[a])[0];
      return id && by[id] >= 400 ? state.courses[id] : null;
    } catch (e) { return null; }
  };
  const cName = c => c ? c.code || c.name || "" : "";
  const proSkin = () => { try { const id = ((state.settings && state.settings.style) || {}).skin, s = SKINS.find(x => x.id === id); return !!s && s.tier === "pro"; } catch (e) { return false; } };
  const PRO_ITEMS = [
    {id: "p_ai", name: "Studyboard AI Pro", t: "Ask Studyboard AI Pro", s: () => "Stuck on a problem from class? Ask it here. You get some every day of your free weeks.",
      here: tasteOn, done: () => !!get().p_ai, go: () => { if (dlg.open) dlg.close(); if (window.SBCOMPTAB && SBCOMPTAB.open) SBCOMPTAB.open(); }},
    {id: "p_solve", name: "Stuck?", t: "Solve a homework problem from a photo", s: () => "Snap any question and get it worked step by step, with the reason for each step.",
      here: () => aiHere() && !!window.SBSOLVE, done: () => !!get().p_solve, go: () => { if (dlg.open) dlg.close(); SBSOLVE.open({}); }},
    {id: "p_lec", full: true, name: "Capture This Class", t: "Capture a class", s: () => "Record your next class, or add photos or slides. You get a summary, study notes and cards for your next exam.",
      here: () => coursesArr().length > 0 && !!window.SBPRO && !!(navigator.mediaDevices || window.File), done: () => !!get().p_lec, go: () => { if (dlg.open) dlg.close(); fire("act", "lec-open", document.body, ""); }},
    {id: "p_fc", full: true, name: "the Exam Day Forecast", t: "See your Exam Day Forecast", s: () => { const e = fcExam(); return e ? `How ready you'll be for ${e.title} if you keep to your plan.` : ""; },
      here: () => !!fcExam(), done: () => !!get().p_fc, go: () => { const e = fcExam(); if (!e) return; set({p_fc: Date.now()}); if (dlg.open) dlg.close(); SBPREP.open(e.id); }},
    {id: "p_quiz", full: true, name: "Quick Check", t: "Get quizzed on your notes", s: () => { const c = quizOn(); return c ? `Quick Check writes 5 questions from your ${cName(c)} notes.` : ""; },
      here: () => aiHere() && !!quizOn() && !!(window.SBSEARCH && SBSEARCH.quizCourse), done: () => !!get().p_quiz,
      go: () => { const c = quizOn(); if (c) SBSEARCH.quizCourse(c.id, `What are the main ideas in my ${cName(c)} notes?`); }},
    {id: "p_theme", full: true, name: "a Pro theme", t: "Try a Pro theme", s: () => "Every theme is unlocked while Pro is free.",
      here: () => typeof styleShop === "function", done: () => !!get().p_theme || proSkin(), go: () => { if (dlg.open) dlg.close(); styleShop("themes"); }}
  ];
  // (a thing already tried stays on the list, ticked, even once what it needed is gone)
  const proList = () => trialEnd() ? PRO_ITEMS.filter(it => { try { return !(it.full && ess()) && (doneOf(it) || it.here()); } catch (e) { return false; } }) : [];
  const untilStr = () => new Date(trialEnd()).toLocaleDateString(undefined, {month: "short", day: "numeric"});

  // Shown for the first 30 days after the welcome setup, until it's finished or hidden.
  // It gives way to the semester card; the backups and A Few More Things cards wait for it, so only one card sits on the Board at a time.
  function showing(){
    if (inPreview() || (window.SBOB && SBOB.pending())) return false;
    const at = window.SBOB && SBOB.setupAt ? SBOB.setupAt() : 0;
    if (!at || Date.now() - at > DAYS * 864e5) return false;
    const m = get(); if (m.hide || m.fin) return false;
    if (window.SBSEM && SBSEM.cardDue && SBSEM.cardDue()) return false;
    return true;
  }

  const CHECK = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const CHEV = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  const PLUS = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>';
  const CLOSE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  const rowHtml = (it, done, next) => `<li class="gs-row${done ? " ok" : ""}${next ? " next" : ""}">
      <button type="button" class="gs-btn" data-act="gs-go" data-id="${it.id}"${done ? ' aria-disabled="true"' : ""}>
        <span class="gs-ck" aria-hidden="true">${done ? CHECK : ""}</span>
        <span class="gs-tx"><b>${esc(it.t)}</b>${next ? `<span class="mini">${esc(typeof it.s === "function" ? it.s() : it.s)}</span>` : ""}</span>
        <span class="gs-sr">${done ? "(done)" : ""}</span>${done ? "" : `<span class="gs-chev" aria-hidden="true">${CHEV}</span>`}
      </button></li>`;
  // A long list shows what's next (the first two not done) with the rest behind "Show N More", so the setup steps and the Pro list
  // each stay short and neither pushes the other out of sight. Opening one opens both (kept: marks().more).
  const SHOW = 2;
  function foldRows(items, st, next, what){
    const row = k => rowHtml(items[k], st[k], k === next), idx = items.map((_, k) => k);
    if (get().more) return idx.map(row).join("") + (items.length > SHOW + 1 ? `<li class="gs-more-li"><button type="button" class="link-btn gs-more" data-act="gs-more" aria-expanded="true">Show Fewer</button></li>` : "");
    const top = idx.filter(k => !st[k]).slice(0, SHOW), rest = idx.filter(k => !top.includes(k));
    if (rest.length < 2) return idx.map(row).join("");
    const nd = rest.filter(k => st[k]).length, label = nd === rest.length ? `Show ${nd} Done` : nd ? `Show ${rest.length} More (${nd} done)` : `Show ${rest.length} More`;
    return top.map(row).join("") + `<li class="gs-more-li"><button type="button" class="link-btn gs-more" data-act="gs-more" aria-expanded="false" aria-label="${label} of ${what}">${label}</button></li>`;
  }
  // The two free weeks of Pro start at set-up (10-plan.js freeWeeksWait): one line saying what's left, until they start
  function weeksHtml(){
    let w = null; try { w = typeof PLAN !== "undefined" && PLAN && PLAN.freeWeeksWait ? PLAN.freeWeeksWait() : null; } catch (e) {}
    if (!w || w.done) return "";
    const left = w.need - w.deadlines;
    return `<p class="gs-weeks mini"><span aria-hidden="true">🎁</span> Your two free weeks of Pro start when ${w.course ? "" : "a course and "}${w.course && left < w.need ? `${left} more deadline${left === 1 ? " is" : "s are"}` : `${w.need} deadlines are`} in. No card needed.</p>`;
  }
  function cardHtml(){
    const L = list(), st = L.map(doneOf), n = st.filter(Boolean).length, all = n === L.length, open = get().open !== false;
    const pct = Math.round(n / L.length * 100);
    const PL = proList(), pst = PL.map(doneOf), pn = pst.filter(Boolean).length, pnext = pst.indexOf(false);
    // set up, with Pro things still to try: the card carries on as those alone
    if (all && pnext >= 0) return `<section class="gs-card gs-pro-only${open ? "" : " shut"}" aria-labelledby="gsT">
      <div class="gs-head">
        <button type="button" class="gs-toggle" data-act="gs-toggle" aria-expanded="${open}" aria-controls="gsProList" title="${open ? "Hide the list" : "Show the list"}">
          <span class="gs-ring" style="--p:${Math.round(pn / PL.length * 100)}" aria-hidden="true"><span>${pn}/${PL.length}</span></span>
          <span class="gs-ht"><b id="gsT">While Pro Is Free</b><span class="mini">${pn} of ${PL.length} tried · free until ${esc(untilStr())}${open ? "" : ` · Next: ${esc(PL[pnext].t.toLowerCase())}`}</span></span>
          <span class="gs-fold" aria-hidden="true">${CHEV}</span>
        </button>
        <button type="button" class="icon-btn gs-x" data-act="gs-hide" aria-label="Hide this list">${CLOSE}</button>
      </div>
      <ul class="gs-list" id="gsProList"${open ? "" : " hidden"}>${PL.map((it, k) => rowHtml(it, pst[k], k === pnext)).join("")}</ul>
    </section>`;
    const proHtml = PL.length && pnext >= 0 ? `<div class="gs-pro"><h3 class="gs-unl-h" id="gsProH"><span class="pro-badge">PRO</span> While Pro is free, until ${esc(untilStr())}</h3><ul class="gs-list" aria-labelledby="gsProH">${foldRows(PL, pst, pnext, "the Pro things to try")}</ul></div>` : "";
    if (all) return `<section class="gs-card gs-all" aria-labelledby="gsT"><div class="gs-head"><span class="gs-party" aria-hidden="true">🎉</span><div class="gs-ht"><b id="gsT">You're All Set Up</b><span class="mini">You've tried the main parts of Studyboard. Nice work.</span></div>
      <button type="button" class="btn small primary" data-act="gs-fin">Done</button></div></section>`;
    const next = st.indexOf(false);
    const rows = foldRows(L, st, next, "the setup steps");
    return `<section class="gs-card${open ? "" : " shut"}" aria-labelledby="gsT">
      <div class="gs-head">
        <button type="button" class="gs-toggle" data-act="gs-toggle" aria-expanded="${open}" aria-controls="gsList" title="${open ? "Hide the list" : "Show the list"}">
          <span class="gs-ring" style="--p:${pct}" aria-hidden="true"><span>${n}/${L.length}</span></span>
          <span class="gs-ht"><b id="gsT">Getting Started</b><span class="mini">${n} of ${L.length} done${open ? "" : ` · Next: ${esc(L[next].t.toLowerCase())}`}</span></span>
          <span class="gs-fold" aria-hidden="true">${CHEV}</span>
        </button>
        <button type="button" class="icon-btn gs-x" data-act="gs-hide" aria-label="Hide Getting Started">${CLOSE}</button>
      </div>
      <div class="gs-bar" aria-hidden="true"><span style="width:${pct}%"></span></div>
      ${open ? weeksHtml() : ""}<ul class="gs-list" id="gsList"${open ? "" : " hidden"}>${rows}</ul>${open ? proHtml + unlocksHtml() : ""}
    </section>`;
  }

  hook("render", tab => {
    if (tab !== "board" || !showing()) return;
    const v = $("#view"); if (!v || v.querySelector(".gs-card")) return;
    v.insertAdjacentHTML("afterbegin", cardHtml());
  });

  hook("act", (act, el) => {
    if (!/^gs-/.test(act)) return false;
    if (act === "gs-hide") { set({hide: Date.now()}); render(); toast("Getting Started hidden. Everything on it is still in the app."); return true; }
    if (act === "gs-fin") { set({fin: Date.now()}); render(); return true; }
    if (act === "gs-more") { set({more: !get().more}); render(); return true; }
    if (act === "gs-toggle") { set({open: get().open === false}); render(); return true; }
    if (act === "gs-unl") { const u = UNLOCKS.find(x => x.id === (el && el.dataset ? el.dataset.id : "")); if (u) u.go(); return true; }
    if (act === "gs-go") {
      const id = el && el.dataset ? el.dataset.id : "", it = list().concat(proList()).find(x => x.id === id);
      if (it && !doneOf(it)) it.go();
      return true;
    }
    return false;
  });

  // Starting the timer counts, even if the session isn't finished
  hook("focus", e => { if (e && e.type === "start" && e.mode === "focus" && !get().focus) set({focus: Date.now()}); });

  // a Pro theme counts once it's been worn, even if they go back to a plain one
  hook("render", () => { try { if (!get().p_theme && trialEnd() && proSkin()) set({p_theme: Date.now()}); } catch (e) {} });

  // mark: a step done from elsewhere in the app; a Pro thing (p_...) only while Pro is free. tried: what was tried, by name.
  window.SBGS = {showing, mark: id => { if (/^p_/.test(id) && (get()[id] || !trialEnd())) return; set({[id]: Date.now()}); if (/^p_/.test(id) && ui.tab === "board") { try { scheduleRender(); } catch (e) {} } },
    items: () => list().map(it => ({id: it.id, done: doneOf(it)})), proItems: () => proList().map(it => ({id: it.id, done: doneOf(it)})),
    tried: () => { const m = get(); return PRO_ITEMS.filter(it => m[it.id]).map(it => it.name); }};
})();
