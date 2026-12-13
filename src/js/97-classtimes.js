/* ===== module: 97-classtimes.js ===== */
/* Class Times: how long an assignment took classmates in the same school site course, shared anonymously.
   A student who turns it on shares the time they measured on finished assignments (a timer, or minutes they logged), and their
   estimates start from how long it took the class (the median of 5 or more others) in place of the typical time for the kind.
   Their own pace is still applied on top. The server side is supabase-classtimes.sql.
   Off: shown only while the app switch class_times (app_flags) is true, and then only once the student turns it on. */
(() => {
  /*CT-START*/
  const CT_FIELDS = ["bs", "cv", "bb", "md", "sg", "gc"];
  // The school site's ids for one assignment: {platform, origin, ou, item}, or null when it isn't from a synced course
  function ctItem(t, course, payload){
    if (!t || !course) return null;
    const p = (payload || [])[0];
    if (!p) return null;
    const L = t[p.platform], item = L && L.key != null ? String(L.key).trim() : "";
    if (!item || item.length > 160) return null;
    return {platform: p.platform, origin: p.origin, ou: p.ou, item};
  }
  // The minutes this student measured on a finished task, or 0: logged minutes, or a full timer run (10 minutes or more, the
  // checklist finished, and at least half the estimate: a timer stopped early isn't a whole time)
  function ctMinutes(t, est){
    if (!t || t.status !== "done") return 0;
    const meas = Number(t.focusMin) || 0, act = Number(t.actualMin) || 0, ck = t.checklist || [], allDone = !ck.length || ck.every(i => i.done);
    let m = 0;
    if (act > 0 && act >= meas) m = act;
    else if (meas >= 10 && allDone && !(est > 0 && meas / 60 < 0.5 * est)) m = meas;
    return m >= 3 && m <= 2400 ? Math.round(m) : 0;
  }
  // How a class time moves the guess: the class median, pulled a little toward the typical time for the kind
  // (5 classmates: about 70% the class; 20: about 90%)
  const CT_K = 2;
  const ctBlend = (h, ct) => Math.exp((ct.n * Math.log(ct.p50) + CT_K * Math.log(h)) / (ct.n + CT_K));
  /*CT-END*/

  const stub = () => window.__sbGroupsStub || null;
  const cli = () => { const s = stub(); return s ? s.client : (typeof sbActive === "function" && sbActive() ? sb : null); };
  const uidNow = () => { const s = stub(); return s ? (s.user && s.user.id) || "" : (typeof sbUser !== "undefined" && sbUser ? sbUser.id : ""); };
  const missingFn = e => { const m = String((e && (e.message || e.details)) || ""), c = String((e && e.code) || ""); return ["42883", "PGRST202", "42P01"].includes(c) || /Could not find the function|schema cache|does not exist/i.test(m); };
  const clean = e => String((e && (e.message || e.details)) || e || "").replace(/^SB_[A-Z0-9_]+:\s*/, "").slice(0, 200) || "Something went wrong. Try again.";
  async function call(name, args){
    const c = cli(); if (!c) throw new Error("Sign in to Studyboard first.");
    let r; try { r = await c.rpc(name, args || {}); } catch (e) { throw Object.assign(new Error("Couldn't reach Studyboard. Check your connection and try again."), {net: true}); }
    if (r && r.error) { const err = new Error(clean(r.error)); err.raw = String(r.error.message || ""); err.setup = missingFn(r.error); throw err; }
    return r ? r.data : null;
  }
  // The switch: app_flags.class_times must be true (it's false until the feature is launched)
  const flagOn = () => window.__sbClassTimesOn === true || !!(window.SBFLAGS && SBFLAGS.on("class_times"));
  const live = () => flagOn() && !!cli();

  const S = {uid: "", me: null, at: 0, busy: null, setup: false, lookAt: 0, sendAt: 0};
  const LSK = k => "studyboard:ct:" + k + ":" + uidNow();
  const lsGet = k => { try { return JSON.parse(localStorage.getItem(LSK(k)) || "null"); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(LSK(k)); else localStorage.setItem(LSK(k), JSON.stringify(v)); } catch (e) {} };
  let CACHE = null, SENT = null;   // {taskId: {n, p25, p50, p75, at}} (minutes); {taskId: minutes sent}
  const cache = () => CACHE || (CACHE = lsGet("cache") || {});
  const sent = () => SENT || (SENT = lsGet("sent") || {});
  const HOUR = 36e5, FRESH = 12 * HOUR, MISS = 2 * 24 * HOUR;

  function reset(){ Object.assign(S, {uid: uidNow(), me: null, at: 0, busy: null, setup: false, lookAt: 0, sendAt: 0}); CACHE = null; SENT = null; }
  const courseOf = t => (typeof coursesArr === "function" ? coursesArr() : []).find(c => c && c.id === t.courseId) || null;
  const payload = c => (window.SBMATES && SBMATES.T && c ? SBMATES.T.cmPayload([c]) : []);
  const itemFor = t => { const c = t && t.courseId ? courseOf(t) : null; return c ? ctItem(t, c, payload(c)) : null; };
  const tasksNow = () => typeof allTasks === "function" ? allTasks() : (typeof state !== "undefined" && state.tasks) || [];

  // What the estimate uses: hours, for a task 5 or more classmates timed (only while sharing is on)
  function classTime(t){
    if (!t || !t.id || !S.me || !S.me.share || !flagOn()) return null;
    const x = cache()[t.id];
    if (!x || !(x.n >= 5) || !(x.p50 > 0)) return null;
    return {n: x.n, p25: x.p25 / 60, p50: x.p50 / 60, p75: x.p75 / 60};
  }

  // Send measured times for finished assignments not sent yet (or whose time changed)
  async function sendDone(){
    const done = [], SD = sent(), since = Date.now() - 120 * 864e5;
    tasksNow().forEach(t => {
      if (!t || t.status !== "done" || (Number(t.doneAt) || 0) < since) return;
      let est = 0; try { const P = priorEstimate(t); est = P && P.h; } catch (e) {}
      const m = ctMinutes(t, Number(t.estH) || Number(t.hours) || est), it = m ? itemFor(t) : null;
      if (it && SD[t.id] !== m) done.push({id: t.id, m, x: Object.assign({minutes: m}, it)});
    });
    for (let i = 0; i < done.length; i += 50) {
      const part = done.slice(i, i + 50);
      await call("classtimes_submit", {p_items: part.map(d => d.x)});
      part.forEach(d => { SD[d.id] = d.m; });
      lsSet("sent", SD);
    }
  }
  // Ask for the class's times for open assignments not asked lately
  async function lookOpen(){
    const C = cache(), now = Date.now(), ask = [];
    tasksNow().forEach(t => {
      if (!t || t.status === "done" || !t.id) return;
      const x = C[t.id]; if (x && now - x.at < (x.n ? FRESH : MISS)) return;
      const it = itemFor(t); if (it) ask.push(Object.assign({ref: String(t.id).slice(0, 80)}, it));
    });
    if (!ask.length) return false;
    let changed = false;
    for (let i = 0; i < ask.length; i += 200) {
      const part = ask.slice(i, i + 200), got = {};
      ((await call("classtimes_lookup", {p_items: part})) || []).forEach(r => { if (r && r.ref) got[r.ref] = r; });
      part.forEach(q => {
        const r = got[q.ref], was = C[q.ref], v = r ? {n: Number(r.n) || 0, p25: Number(r.p25) || 0, p50: Number(r.p50) || 0, p75: Number(r.p75) || 0, at: now} : {n: 0, at: now};
        if (!was || was.n !== v.n || was.p50 !== v.p50) changed = true;
        C[q.ref] = v;
      });
    }
    // keep the cache small: entries for tasks that are gone
    const ids = new Set(tasksNow().map(t => t && t.id)); Object.keys(C).forEach(k => { if (!ids.has(k)) delete C[k]; });
    lsSet("cache", C);
    return changed;
  }
  function refresh(force){
    if (!live() || S.setup) return Promise.resolve();
    if (S.uid !== uidNow()) reset();
    if (S.busy) return S.busy;
    if (!force && S.at && Date.now() - S.at < 10 * 60000) return Promise.resolve();
    S.busy = (async () => {
      let changed = false;
      try {
        const was = S.me && S.me.share;
        S.me = (await call("classtimes_me")) || {share: false, band: null};
        if (S.me.share) {
          try { await sendDone(); } catch (e) { if (e.setup) throw e; }
          try { changed = await lookOpen(); } catch (e) { if (e.setup) throw e; }
        }
        if (!!was !== !!S.me.share) changed = true;
      } catch (e) { if (e.setup) S.setup = true; }
      finally { S.at = Date.now(); S.busy = null; }
      if (changed) { if (window.SBACC && SBACC.bust) SBACC.bust(); scheduleRender(); }
    })();
    return S.busy;
  }

  /* Settings */
  function sheet(){
    if (!cli()) { toast("Sign in to Studyboard first."); return; }
    if (!S.me) { refresh(true).then(() => S.me && sheet()); return; }
    const on = !!S.me.share, n = Object.values(cache()).filter(x => x && x.n >= 5).length;
    openSheet(`<div class="sheet ct-sheet">${head("Class Times")}<div class="sheet-body">
      <p style="margin:0">${on ? "<b>On.</b> " : ""}Your time estimates start from how long assignments actually took classmates in the same course. Your own pace is still applied.</p>
      <ul class="mates-points">
        <li><b>Give to get.</b> You share the time you measured on finished assignments (a timer or minutes you logged) from courses synced from your school site.</li>
        <li><b>Anonymous.</b> Nobody sees your time or your name. Only the middle of 5 or more classmates' times is ever shown.</li>
        <li><b>No titles.</b> Studyboard keeps a scrambled code for each assignment, not its name, your course or your school site.</li>
        <li><b>Off anytime.</b> Turning it off deletes every time you shared, right away.</li>
      </ul>
      ${on ? `<p class="mini" style="margin:0">${n ? `${n} of your open assignment${n === 1 ? " has" : "s have"} class times now.` : "No assignment has 5 classmates' times yet. It fills in as more classmates finish."}</p>` : ""}</div>
      <div class="sheet-foot">${on ? `<button type="button" class="btn danger" id="ctOff">Turn Off</button><span class="spacer"></span><button type="button" class="btn primary" data-act="close">Done</button>`
        : `<button type="button" class="btn" data-act="close">Not Now</button><span class="spacer"></span><button type="button" class="btn primary" id="ctOn">Turn On</button>`}</div></div>`);
    const b = $(on ? "#ctOff" : "#ctOn"); if (b) b.addEventListener("click", () => setShare(!on, b));
  }
  async function setShare(v, b){
    if (b) b.disabled = true;
    if (v && window.SBUNAME && SBUNAME.ageReady) { const ok = await SBUNAME.ageReady().catch(() => true); if (!ok) { if (b) b.disabled = false; return; } }
    try {
      await call("classtimes_set_share", {p_on: v});
      S.me = Object.assign({}, S.me, {share: v});
      if (!v) { CACHE = {}; SENT = {}; lsSet("cache", null); lsSet("sent", null); }
      if (typeof dlg !== "undefined" && dlg.open) dlg.close();
      toast(v ? "Class Times is on." : "Class Times is off. The times you shared were deleted.");
      if (window.SBACC && SBACC.bust) SBACC.bust();
      scheduleRender();
      if (v) refresh(true);
    } catch (e) {
      if (b) b.disabled = false;
      toast(e.setup ? srvSetup("Class Times", "classtimes.sql") : /SB_AGE_NEEDED/.test(e.raw || "") ? "Add your birthday first, then try again." : e.message);
    }
  }

  /* Wiring */
  hook("act", act => { if (act !== "ct-settings") return false; sheet(); return true; });
  hook("menu", () => live() && !S.setup && S.me ? `<button data-act="ct-settings" data-group="account"><span>Class Times<span class="sub">${S.me.share ? "On: estimates from how long classmates took" : "Off: estimates from how long classmates took"}</span></span></button>` : "");
  // a task finished: send its time soon (a short wait, so a timer's last minutes are in)
  hook("changed", changes => { if (!live() || !S.me || !S.me.share) return; if ((changes || []).some(c => c && c.kind === "task" && c.after && c.after.status === "done")) setTimeout(() => refresh(true), 3000); });
  setInterval(() => { if (!live() || S.setup || document.hidden) return; if (S.uid !== uidNow() || Date.now() - S.at > 30 * 60000) refresh(); }, 60000);
  setTimeout(() => { if (cli() && window.SBFLAGS) SBFLAGS.refresh(); setTimeout(() => { if (live()) refresh(); }, 1500); }, 5000);

  window.SBCT = {classTime, blend: ctBlend, refresh: () => refresh(true), sheet, state: () => S, T: {ctItem, ctMinutes, ctBlend}};
})();
