/* ===== module: 97-course-setup.js ===== */
/* Set up a course in one go from its page on the website (/flashcards/school/ubc/biol-121): the course, its published sets and
   then its due dates, from the school's own site (&sync=canvas) or a syllabus (&syllabus=1). The link is
   ?setup=<school key>/<course key>. The school site finds the course by its code, so it isn't added twice. Nothing is added
   until the student says so on the sheet, no account is needed, and a course or set they already have isn't added twice.
   Once the course has due dates, its page offers a study group for the class (one card, until it's used or closed). */
(() => {
  const PEND = "sb:courseSetup", DONE = "sb:courseSetups", MAX = 12;
  /*CS-START*/
  // "ubc.ca/BIOL121" -> {school, course}, or null for anything else
  function csParse(v){
    const m = /^([a-z0-9][a-z0-9.:-]{1,79})\/([a-z0-9]{2,24})$/i.exec(String(v || "").trim());
    return m ? {school: m[1].toLowerCase(), course: m[2].toUpperCase()} : null;
  }
  // "BIOL121" -> "BIOL 121"
  const csLabel = k => String(k || "").replace(/^([A-Z]+)(\d.*)$/, "$1 $2");
  // The name of a set without the course in front, which the sheet already says
  function csTopic(name, label){
    const n = String(name || "").trim(), l = String(label || "").trim();
    if (!l || n.slice(0, l.length).toLowerCase() !== l.toLowerCase()) return n;
    const r = n.slice(l.length).replace(/^[\s:·–-]+/, "");
    return r ? r[0].toUpperCase() + r.slice(1) : n;
  }
  // The course's name as most of its sets give it ("" when they only repeat the code)
  function csName(list, label){
    const flat = s => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, ""), n = new Map();
    (list || []).forEach(p => { const x = String((p && p.course && p.course.name) || "").trim(); if (x && flat(x) !== flat(label)) n.set(x, (n.get(x) || 0) + 1); });
    return [...n].sort((a, b) => b[1] - a[1]).map(x => x[0])[0] || "";
  }
  // Whole-course reviews first, then by name; at most `max`
  function csPick(rows, max){
    const rev = r => /\b(review|final|midterm|cumulative)\b/i.test(r.name || "") ? 1 : 0;
    return (rows || []).filter(r => r && r.code).slice().sort((a, b) => rev(b) - rev(a) || String(a.name).localeCompare(String(b.name))).slice(0, max);
  }
  /*CS-END*/
  const rd = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
  const wr = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const G = () => (window.SBGROUPS && SBGROUPS.share) || null;
  const nOf = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
  const can = () => !inPreview() && !!window.SBSHARE && SBSHARE.can();
  function take(){ const p = rd(PEND); if (p && p.course && Date.now() - p.at < 864e5) return p; if (p) wr(PEND, null); return null; }
  const pending = () => can() && !!take();
  const SITES = ["canvas", "brightspace", "blackboard", "moodle"];
  // The school site a link asks for, when it isn't connected yet
  const siteOf = p => { const L = p.sync && window.SBLMS ? SBLMS[p.sync] : null; return L && !L.connected() ? L : null; };

  /* The sheet */
  let watch = 0, out = 0, opening = false;
  const mine = () => dlg.open && !!dlg.querySelector(".cs-sheet");
  const shell = (label, body, foot) => openSheet(`<form class="sheet cs-sheet">${head(`Set Up ${label}`)}<div class="sheet-body">${body}</div><div class="sheet-foot">${foot}</div></form>`, () => false);
  const closeBtn = `<span class="spacer"></span><button type="button" class="btn" data-act="close">Close</button>`;
  async function open(p){
    const label = csLabel(p.course), g = G();
    shell(label, `<p class="mini" style="margin:0" role="status">Getting the ${esc(label)} sets…</p>`, closeBtn);
    let sets = [];
    try {
      const rows = csPick(await SBSHARE.T.rpc("public_search", {p_kind: "deck", p_q: "", p_course: p.course, p_limit: 60, p_offset: 0, p_school: p.school, p_sort: "", p_min: 0}), MAX);
      sets = (await Promise.all(rows.map(async r => {
        const x = await SBSHARE.T.rpc("get_public_share", {p_code: r.code}), row = Array.isArray(x) ? x[0] : x, q = row && g.cleanPayload(row.data);
        if (!q || (!q.cards.length && !q.quizzes.length)) return null;
        q.name = String(row.name || q.name).slice(0, 120);
        return {code: row.code, by: row.sharer_name, v: row.updated_at, school: r.school_name || "", label: r.course_label || "", look: (row.data && row.data.look) || null, p: q};
      }))).filter(Boolean);
    } catch (e) {
      if (!mine()) return;
      shell(label, `<p style="margin:0">${esc(e.message)}</p>`, `<span class="spacer"></span><button type="button" class="btn" data-act="close">Close</button><button type="button" class="btn primary" id="csAgain">Try Again</button>`);
      $("#csAgain").addEventListener("click", () => open(p));
      return;
    }
    if (mine()) view(p, sets);
  }
  function view(p, sets){
    const g = G(), code = (sets.find(s => s.label) || {}).label || csLabel(p.course), name = csName(sets.map(s => s.p), code), school = (sets.find(s => s.school) || {}).school || "";
    const cid = g.matchCourse({code, name: ""}) || (name ? g.matchCourse({code, name}) : ""), have = courseOf(cid);
    const own = s => decksArr().some(d => d.sharedFrom && d.sharedFrom.code === s.code);
    const fresh = sets.filter(s => !own(s)), guest = !sbUser && !!(sbConfig() || SB_HOSTED);
    shell(code, `
      <div class="grp-prev" style="--c:${esc(have ? colorOf(cid) : colorFor(sets))}"><span class="deck-tab"><span class="gp-ic" aria-hidden="true">${courseRingHtml(have || {name: name || code, code, icon: iconFor(sets)})}</span><span class="gp-t">${esc(code)}</span></span>
        <b class="grp-prev-name">${esc((have && have.name) || name || code)}</b>${school ? `<span class="mini">${esc(school)}</span>` : ""}</div>
      ${have ? `<p class="mini" style="margin:0">${esc(courseLabel(have))} is already one of your courses, so ${fresh.length ? "the new sets go there" : "you're set"}.</p>` : ""}
      ${sets.length ? `<fieldset class="cs-sets"><legend>Flashcard Sets</legend>${sets.map((s, i) => { const o = own(s);
        return `<label class="mi-check cs-set${o ? " is-done" : ""}"><input type="checkbox" name="s" value="${i}"${o ? " disabled" : " checked"}> <span class="cs-n">${esc(csTopic(s.p.name, code))}</span><span class="mini">${o ? "Already yours" : nOf(s.p.cards.length, "card")}</span></label>`; }).join("")}</fieldset>` : ""}
      ${guest ? `<p class="mini cs-acct">Saved on this device, no account needed. <button type="button" class="link-btn" id="csSign">Have an account? Sign in first</button></p>` : ""}`,
      `<span class="spacer"></span><button type="button" class="btn" data-act="close">Not Now</button><button type="button" class="btn primary" id="csGo"></button>`);
    const go = $("#csGo"), picked = () => [...dlg.querySelectorAll('.cs-set input:checked')].map(b => sets[Number(b.value)]);
    const draw = () => { const n = picked().length;
      go.textContent = siteOf(p) ? `Next: Connect ${siteOf(p).P.name}` : p.syllabus ? "Next: Add My Syllabus" : have ? (n ? `Add ${nOf(n, "Set")}` : "Open Course") : n ? `Add Course and ${nOf(n, "Set")}` : "Add Course"; };
    draw();
    dlg.querySelectorAll(".cs-set input").forEach(b => b.addEventListener("change", draw));
    const si = $("#csSign"); if (si) si.addEventListener("click", () => { out = -20; keep = true; sbAsk(); setTimeout(() => { keep = false; }, 0); start(); });
    go.addEventListener("click", () => { go.disabled = true; add(p, picked(), {cid, code, name, icon: iconFor(sets), color: colorFor(sets)}); });
  }
  // The colour and icon the sets were published with, when no other course has the colour yet
  const lookOf = sets => sets.map(s => s.look).find(l => l && typeof l === "object") || {};
  const iconFor = sets => { const k = lookOf(sets).icon; return k && COURSE_ICONS[k] ? k : ""; };
  function colorFor(sets){
    const used = coursesArr().map(x => String(x.color || "").toUpperCase()), w = String(lookOf(sets).color || "").toUpperCase();
    if (/^#[0-9A-F]{6}$/.test(w) && !used.includes(w)) return w;
    return COLORS.find(x => !used.includes(String(x).toUpperCase())) || COLORS[used.length % COLORS.length];
  }
  async function add(p, list, c){
    const g = G(), changes = [], now = Date.now(); let cid = c.cid;
    if (!cid) {
      cid = uid();
      changes.push({kind: "course", id: cid, after: {id: cid, created: now, name: c.name || c.code, code: c.code, instructor: "", schedule: "", room: "", office: "", color: c.color, icon: c.icon, notes: "", links: [], meetings: []}});
    }
    try { for (const [i, s] of list.entries()) { const d = await g.deckCopy(s.p, {code: s.code, by: s.by, v: s.v, pub: 1}, cid, now + i); changes.push({kind: "deck", id: d.id, after: d}); } }
    catch (e) { console.warn("course setup", e); const b = $("#csGo"); if (b) b.disabled = false; toast("Couldn't add those sets. Try again."); return; }
    wr(PEND, null);
    if (!sbUser) sbStayLocal();   // they've chosen to start here: no welcome sheet on top of their new course
    const all = rd(DONE) || {}; all[cid] = Object.assign({}, all[cid], {at: now}); wr(DONE, all);
    dlg.close();
    ui.tab = "courses"; ui.courseId = cid; ui.courseTab = ""; window.scrollTo(0, 0);
    if (changes.length) applyChanges(changes, c.cid ? `Added ${nOf(list.length, "set")} to ${c.code}` : `Added ${c.code}${list.length ? ` with ${nOf(list.length, "set")}` : ""}`); else render();
    if (sbUser) list.forEach(s => SBSHARE.T.rpc("share_saved", {p_code: s.code}).catch(() => {}));
    const L = siteOf(p);
    if (L) setTimeout(() => L.bsSheet(), 60);
    else if (p.syllabus) setTimeout(() => importSheet(cid), 60);
  }

  /* Waits for the app: signed in, for the account's own courses (or a course they have would be added again); signed out, for
     sign-in to have had its moment */
  let keep = false;
  function ready(){
    if (sbUser || (window.SBGROUPS && G() && G().online())) return !(sbConfig() && sbUser) || !window.SBOB || !SBOB.settled || SBOB.settled();
    if (typeof sbHeld !== "undefined" && sbHeld) return false;
    out = sbStarting ? Math.min(out, 0) : out + 1;
    return out >= 2;
  }
  function tick(){
    const p = take();
    if (!p || !can()) { stop(); return; }
    if (dlg.open || document.hidden || opening || !ready()) return;
    stop(); opening = true;
    const ask = sbUser && window.SBUNAME && SBUNAME.ageReady ? SBUNAME.ageReady().catch(() => true) : Promise.resolve(true);
    ask.then(ok => { opening = false; if (!ok) return; if (dlg.open) { start(); return; } open(p); });
  }
  const start = () => { if (!watch) watch = setInterval(tick, 500); };
  const stop = () => { clearInterval(watch); watch = 0; };
  // Closed without adding: that was a no, so the link is forgotten (going to sign in keeps it for after)
  dlg.addEventListener("close", () => { if (!keep && dlg.querySelector(".cs-sheet")) wr(PEND, null); });
  hook("boot", () => {
    try {
      const u = new URL(location.href), q = csParse(u.searchParams.get("setup"));
      if (u.searchParams.has("setup")) {
        if (q) wr(PEND, Object.assign(q, {at: Date.now()}, u.searchParams.get("syllabus") === "1" ? {syllabus: 1} : {}, SITES.includes(u.searchParams.get("sync")) ? {sync: u.searchParams.get("sync")} : {}));
        u.searchParams.delete("setup"); u.searchParams.delete("syllabus"); u.searchParams.delete("sync");
        history.replaceState(history.state, "", u.pathname + u.search + u.hash);
      }
    } catch (e) {}
    if (take()) start();
  });

  /* The class group: on the page of a course set up this way, once it has due dates to share */
  const groupFor = c => { try { return G().groups().find(x => x.course && G().matchCourse(x.course) === c.id); } catch (e) { return null; } };
  const dues = c => { const t0 = todayISO(); return tasksArr().filter(t => t.courseId === c.id && t.status !== "done" && t.due && t.due >= t0); };
  // (kept on this device, so the offer stays gone after a group is made even before the group list has loaded)
  const hide = cid => { const all = rd(DONE) || {}; if (all[cid]) { all[cid].off = 1; wr(DONE, all); } };
  function courseCard(c){
    const s = (rd(DONE) || {})[c.id];
    if (!s || s.off || !can() || c.dropped || !dues(c).length || groupFor(c)) return "";
    if (window.SBMATES && SBMATES.courseCard(c)) return "";   // synced from a school site: Classmates and its Course Hub are on the page already
    return `<section class="cs-card" aria-label="Study with your class"><span class="cs-ic" aria-hidden="true">${c2Ic(C2_ICONS.team)}</span>
      <div class="cs-tx"><b>Taking ${esc(courseLabel(c))} with friends?</b><span class="mini">Start a group and send one link. They get the same due dates and sets.</span></div>
      <button type="button" class="btn small primary" data-act="cs-group" data-id="${esc(c.id)}">Start a Study Group</button>
      <button type="button" class="icon-btn cs-x" data-act="cs-off" data-id="${esc(c.id)}" aria-label="Hide this">${CLOSE}</button></section>`;
  }
  function groupSheet(c){
    const g = G(), ts = dues(c), ds = decksArr().filter(d => d.courseId === c.id && d.sharedFrom && d.sharedFrom.pub && d.cards.length);
    openSheet(`<form class="sheet">${head("Start a Study Group")}<div class="sheet-body">
      <label class="f"><span class="lh">Group Name ${REQ}</span><input type="text" name="name" required maxlength="80" value="${esc(`${courseLabel(c)} Study Group`)}"></label>
      <fieldset class="cs-sets"><legend>Share With the Group</legend>
        <label class="mi-check cs-set"><input type="checkbox" name="t" checked> <span class="cs-n">${esc(courseLabel(c))} due dates</span><span class="mini">${ts.length}</span></label>
        ${ds.length ? `<label class="mi-check cs-set"><input type="checkbox" name="d" checked> <span class="cs-n">Flashcard sets</span><span class="mini">${ds.length}</span></label>` : ""}</fieldset>
      <p class="mini" style="margin:0">Your marks, notes and study progress stay private.</p></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit id="csGrp">Create and Get the Link</button></div></form>`, fd => {
      const name = String(fd.get("name") || "").trim(); if (!name) return false;
      g.classGroup({name, course: courseLabel(c), tasks: fd.get("t") ? ts : [], decks: fd.get("d") ? ds : [], made: () => hide(c.id)}, $("#csGrp"));
      return false;
    });
  }
  hook("act", (act, el, id) => {
    if (act !== "cs-group" && act !== "cs-off") return false;
    const cid = id || (el && el.dataset.id) || "", c = courseOf(cid);
    if (act === "cs-off") { hide(cid); render(); return true; }
    if (c && G().needOnline("A Study Group Needs a Free Account")) groupSheet(c);
    return true;
  });

  window.SBSETUP = {pending, courseCard, T: {csParse, csLabel, csTopic, csName, csPick}};
})();
