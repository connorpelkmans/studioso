/* ===== module: 97-course-hubs.js ===== */
/* Official Course Hubs: one ready-made group for a whole course at a school, with Studyboard's sets for it already inside
   (supabase-official-hubs.sql). Offered once after a school site sync brings the course in, and always on the course's page:
   for a course synced from that school's site, and for one added by hand or from a syllabus when the student's school is this
   one. An invite link, ?hub=<school key>/<course key>, works without either. Joining needs a free account and a birthday
   (13 to 17 and adults have separate hubs, which the server picks). */
(() => {
  const PEND = "sb:hubPending", ASKED = "sb:hubAsked", SITE = "https://studyboardapp.com/";
  /*CH-START*/
  // "ubc.ca/biol121" -> "ubc.ca/BIOL121", or "" for anything else
  function chParse(v){ const m = /^([a-z0-9][a-z0-9.-]{1,79})\/([a-z0-9]{2,24})$/i.exec(String(v || "").trim()); return m ? m[1].toLowerCase() + "/" + m[2].toUpperCase() : ""; }
  // Whether a hub is for this course: "yes", "ask" (same code, but no school known yet) or "" (another course or school).
  // c: {keys, raw, origin (the school site it's synced from), school (the student's), page (the school of the website page it came from)}
  function chMatch(h, c){
    if (!h || !(c.keys || []).some(k => String(k || "").toUpperCase() === h.course)) return "";
    if (h.school_key === "ubc.ca" && /[A-Za-z]_O(?=[\s_-]?\d)/.test(c.raw || "")) return "";   // the Okanagan campus has its own courses
    if (c.origin) return (h.origins || []).includes(String(c.origin).toLowerCase()) ? "yes" : "";
    if (c.school) return c.school === h.school_key ? "yes" : "";
    return c.page ? (c.page === h.school_key ? "yes" : "") : "ask";
  }
  /*CH-END*/
  const rd = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
  const wr = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const G = () => (window.SBGROUPS && SBGROUPS.share) || null;
  const can = () => !inPreview() && !!window.SBSHARE && SBSHARE.can() && !!G();
  const inNow = () => !!G() && G().online();
  const sets = h => Number(h.sets) || 0, plural = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;

  /* The hubs there are. Asked for once, then again after an hour or when someone signs in or out */
  const S = {who: null, list: [], at: 0, busy: null, bad: 0};
  const who = () => inNow() ? G().myId() : "";
  function load(force){
    if (!can()) return Promise.resolve([]);
    if (S.who !== who()) { S.who = who(); S.at = 0; S.busy = null; S.list = S.list.map(h => Object.assign({}, h, {group_id: null})); }
    if (S.busy) return S.busy;
    if (!force && S.at && Date.now() - S.at < 36e5) return Promise.resolve(S.list);
    const me = S.who;
    const p = S.busy = (async () => {
      try {
        const r = inNow() ? await (async () => { const x = await G().cli().rpc("official_hubs_list", {}); if (x.error) throw x.error; return x.data; })() : await SBSHARE.T.rpc("official_hubs_list");
        if (S.who === me) { S.list = (Array.isArray(r) ? r : []).filter(h => h && chParse(h.hub)); S.bad = 0; }
      } catch (e) { S.bad = 1; }
      if (S.who === me) { S.at = S.bad ? Date.now() - 36e5 + 6e4 : Date.now(); S.busy = null; }   // (a failed look is tried again in a minute)
      return S.list;
    })();
    return p;
  }
  function facts(c){
    const m = window.SBMATES ? SBMATES.T.cmPayload([c])[0] : null, k = G().codeKey, st = state.settings || {}, pg = (rd("sb:courseSetups") || {})[c.id] || {};
    // (what the school site called it: the app's own code leaves out UBC's campus letter)
    const as = (c.cv && st.canvas && st.canvas.courses && st.canvas.courses[c.cv.ou]) || {}, sc = SBSHARE.schoolOf();
    return {keys: [k(c.code), k(c.name)], raw: [c.code, c.name, as.code, as.name].join(" "), origin: m ? m.origin : "", school: (sc && sc.key) || "", page: pg.school || ""};
  }
  // {h, how} for a course, or null
  function match(c){
    if (!c || c.archived || c.dropped || !S.list.length) return null;
    const f = facts(c); let ask = null;
    for (const h of S.list) { const how = chMatch(h, f); if (how === "yes") return {h, how}; if (how) ask = ask || {h, how}; }
    return ask;
  }
  const isFor = c => { const m = match(c); return !!m && m.how === "yes"; };
  // The hubs for their courses that they're not in and haven't been asked about
  function offers(){
    if (!can()) return [];
    const seen = rd(ASKED) || {}, out = new Map();
    coursesArr().forEach(c => { const m = match(c); if (m && m.how === "yes" && !m.h.group_id && !seen[m.h.hub]) out.set(m.h.hub, m.h); });
    return [...out.values()];
  }
  const asked = hs => { const o = rd(ASKED) || {}; hs.forEach(h => { o[h.hub] = 1; }); wr(ASKED, o); };

  /* On the course's page */
  let drew = false;
  function courseCard(c){
    if (!can() || !c || c.archived || c.dropped) return "";
    if (S.who !== who() || !S.at || Date.now() - S.at > 36e5) { if (!drew) { drew = true; load().then(() => { drew = false; if (S.list.length) scheduleRender(); }); } }
    const m = match(c); if (!m) return "";
    const h = m.h, box = body => c2Box("mates", "Course Hub", "", body, "mates-card hub-card");
    if (m.how === "ask") return box(`<p class="mates-txt">Some schools have a ready-made group for ${esc(h.label)}. Pick your school to see if yours does.</p>
      <div class="row-actions"><button type="button" class="btn small" data-act="hub-school">Choose My School</button></div>`);
    if (h.group_id) return box(`<p class="mates-txt"><b>You're in the ${esc(h.label)} Course Hub.</b></p>
      <div class="row-actions"><button type="button" class="btn small primary" data-act="mates-hub-open" data-id="${esc(h.group_id)}">Open Course Hub</button><button type="button" class="btn small" data-act="hub-invite" data-id="${esc(h.hub)}">Invite Classmates</button></div>`);
    return box(`<p class="mates-txt"><b>One group for everyone taking ${esc(h.label)} at ${esc(h.school)}.</b></p>
      <p class="mates-txt mini">${has(h)}</p>
      <div class="row-actions"><button type="button" class="btn small primary" data-act="hub-join" data-id="${esc(h.hub)}">Join Course Hub</button></div>`);
  }
  const has = h => `${h.members ? `${Number(h.members)} members. ` : ""}${sets(h) ? `${plural(sets(h), "flashcard set")} ready to study, plus` : "It has"} shared deadlines, questions and chat.`;

  /* The offer, for one hub or several. from: who sent the link */
  function joinSheet(hs, o){
    o = o || {}; asked(hs);
    const one = hs.length === 1 ? hs[0] : null, guest = !inNow();
    openSheet(`<form class="sheet hub-sheet">${head(one ? `${one.label} Course Hub` : "Your Course Hubs")}<div class="sheet-body">
      <p style="margin:0">${o.from ? `${esc(o.from)} invited you. ` : ""}${one ? `One group for everyone taking ${esc(one.label)} at ${esc(one.school)}.` : "Your courses have ready-made groups, each for everyone taking that course at your school."}</p>
      ${one ? `<ul class="mates-points hub-points">${sets(one) ? `<li><b>${plural(sets(one), "flashcard set")}</b> ready to study</li>` : ""}<li><b>Questions</b> anyone can ask and answer</li><li><b>Deadlines and study sessions</b> to share</li></ul>`
        : `<fieldset class="cs-sets"><legend>Join</legend>${hs.map((h, i) => `<label class="mi-check cs-set"><input type="checkbox" name="h" value="${i}" checked> <span class="cs-n">${esc(h.label)}</span><span class="mini">${sets(h) ? plural(sets(h), "flashcard set") : ""}</span></label>`).join("")}</fieldset>`}
      <p class="mini" style="margin:0">Members see your name and what you post there, never your marks or email. Anyone with the link can join. Students 13 to 17 and adults have separate hubs.</p>
      ${guest ? `<p class="mini" style="margin:0">Joining needs a free account. Everything you've added here comes with you.</p>` : ""}</div>
      <div class="sheet-foot">${guest ? `<button type="button" class="btn" id="hubSignIn">I Have an Account</button>` : ""}<span class="spacer"></span><button type="button" class="btn" data-act="close">Not Now</button><button type="button" class="btn primary" id="hubGo">${guest ? "Create a Free Account" : one ? "Join Course Hub" : "Join"}</button></div></form>`, () => false);
    const go = $("#hubGo"), picked = () => one ? hs : [...dlg.querySelectorAll('.hub-sheet input:checked')].map(b => hs[Number(b.value)]);
    if (!one) { const draw = () => { const n = picked().length; go.disabled = !n; if (!guest) go.textContent = n ? `Join ${plural(n, "Course Hub")}` : "Join"; }; draw(); dlg.querySelectorAll(".hub-sheet input").forEach(b => b.addEventListener("change", draw)); }
    // (the choice waits for them to be signed in, then carries on by itself)
    const sign = mode => { wr(PEND, {hubs: picked().map(h => h.hub), join: 1, at: Date.now()}); keep = true; dlg.close(); setTimeout(() => { keep = false; }, 60); out = -20; start(); setTimeout(() => window.SBGUEST && SBGUEST.is() ? SBGUEST.signUp(mode) : sbAsk(), 120); };
    const si = $("#hubSignIn"); if (si) si.addEventListener("click", () => sign("signin"));
    go.addEventListener("click", () => guest ? sign("signup") : join(picked(), go));
  }
  async function join(hs, btn){
    if (!hs.length) return;
    if (btn) btn.disabled = true;
    // The birthday question decides which hub it is, and takes this sheet's place
    if (window.SBUNAME && SBUNAME.ageReady && !(await SBUNAME.ageReady().catch(() => true))) { if (btn && btn.isConnected) btn.disabled = false; return; }
    const ok = []; let bad = "";
    for (const h of hs) {
      try { const r = await G().cli().rpc("official_hub_join", {p_hub: h.hub}); if (r.error) throw r.error; ok.push({h, gid: r.data}); }
      catch (e) { const m = String((e && e.message) || ""); bad = /fetch|network|Load failed/i.test(m) ? "Couldn't reach Studyboard. Check your connection and try again." : /SB_AGE_NEEDED/.test(m) ? "Add your birthday first, then try again." : m.replace(/^SB_[A-Z_]+:\s*/, "").slice(0, 200) || "Something went wrong. Try again."; }
    }
    if (btn && btn.isConnected) btn.disabled = false;
    if (!ok.length) { toast(bad, null, null, {error: true}); return; }
    ok.forEach(x => { const h = S.list.find(y => y.hub === x.h.hub); if (h) h.group_id = x.gid; });
    wr(PEND, null);
    if (dlg.open) dlg.close();
    toast(bad || (ok.length === 1 ? `You joined the ${ok[0].h.label} Course Hub` : `You joined ${plural(ok.length, "Course Hub")}`));
    load(true);
    SBGROUPS.openFresh(ok[0].gid);
  }

  /* After a sync they started: true when there's a hub to offer */
  async function synced(){
    if (!can()) return false;
    await load();
    if (!offers().length) return false;
    let n = 0;
    const go = () => { const hs = offers(); if (!hs.length || ++n > 240) return; if (dlg.open || document.hidden) { setTimeout(go, 500); return; } joinSheet(hs); };
    setTimeout(go, 900);
    return true;
  }
  // Courses that were here before their hub was: one quiet mention
  function nudge(){
    const hs = offers(); if (!hs.length || !inNow() || dlg.open || rd(PEND)) return;
    asked(hs);
    toast(hs.length === 1 ? `${hs[0].label} has a Course Hub: one group for everyone taking it at ${hs[0].school}.` : "Your courses have Course Hubs: one group for each whole class.", null, {label: "Show Me", fn: () => joinSheet(hs)});
  }
  setTimeout(() => { if (inNow() && coursesArr().length) load().then(() => setTimeout(nudge, 3000)); }, 9000);

  /* Inviting */
  function inviteSheet(hub){
    const h = S.list.find(x => x.hub === hub), label = h ? h.label : hub.split("/")[1].replace(/^([A-Z]+)(\d.*)$/, "$1 $2"), me = SBGROUPS.myName();
    G().rememberWebUrl();
    const link = (G().linkFor("hub", hub, me) || `${SITE}?hub=${encodeURIComponent(hub)}${me ? "&from=" + encodeURIComponent(me) : ""}`).replace("%2F", "/");
    openSheet(`<div class="sheet">${head(`Invite to ${label}`)}<div class="sheet-body">
      <p style="margin:0">Send this link to anyone taking ${esc(label)}. They need a free account, and don't have to connect their school site.</p>
      <div class="grp-link"><input type="text" readonly value="${esc(link)}" aria-label="Invite link" id="hubLink"><button type="button" class="btn small" id="hubCopy">Copy Link</button></div>
      <p class="mini" style="margin:0">Students 13 to 17 and adults have separate hubs, so a friend in the other age group won't be in yours.</p></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn primary" id="hubSend">Send Invite</button></div></div>`);
    $("#hubCopy").addEventListener("click", () => G().copyText(link, "Invite link copied"));
    $("#hubSend").addEventListener("click", () => G().sendText("Course Hub Invite", `${me ? me + " invited you" : "You're invited"} to the ${label} Course Hub${h ? ` for everyone taking it at ${h.school}` : ""} on Studyboard. ${h && sets(h) ? `${plural(sets(h), "flashcard set")} are ready to study, and you can` : "You can"} ask questions and share deadlines. Join free.`, link));
  }

  /* Opening a link: waits for sign-in to settle and for anything else on screen */
  let watch = 0, out = 0, busy = false, keep = false;
  function take(){ const p = rd(PEND); if (p && Array.isArray(p.hubs) && p.hubs.length && Date.now() - p.at < 864e5) return p; if (p) wr(PEND, null); return null; }
  const pending = () => can() && !!take();
  const start = () => { if (!watch) watch = setInterval(tick, 500); }, stop = () => { clearInterval(watch); watch = 0; };
  function ready(){
    if (inNow()) return !(sbConfig() && sbUser) || !window.SBOB || !SBOB.settled || SBOB.settled();
    if (typeof sbHeld !== "undefined" && sbHeld) return false;
    out = sbStarting ? Math.min(out, 0) : out + 1;
    return out >= 2;
  }
  async function tick(){
    const p = take();
    if (!p || !can()) { stop(); return; }
    if (busy || dlg.open || document.hidden || !ready()) return;
    if (p.join && !inNow()) { stop(); return; }   // they closed the sign-in: it opens again the next time they're signed in
    busy = true;
    try {
      if (inNow() && window.SBUNAME && SBUNAME.ageReady && !(await SBUNAME.ageReady().catch(() => true))) { stop(); return; }
      await load(true);
      if (dlg.open) return;
      const hs = p.hubs.map(x => S.list.find(h => h.hub === x)).filter(Boolean);
      if (!hs.length) { stop(); if (S.bad) toast("Couldn't open that Course Hub. Check your connection and try again.", null, {label: "Try Again", fn: start}, {error: true}); else { wr(PEND, null); toast("That Course Hub isn't open any more."); } return; }
      stop();
      const todo = hs.filter(h => !h.group_id);
      if (!todo.length) { wr(PEND, null); SBGROUPS.openFresh(hs[0].group_id); return; }
      if (p.join && inNow()) join(todo); else joinSheet(todo, {from: p.from});
    } finally { busy = false; }
  }
  // Not Now on an invite is a no (going to sign in keeps it for after)
  dlg.addEventListener("close", () => { if (!keep && dlg.querySelector(".hub-sheet")) wr(PEND, null); });
  function open(hub, from){ const h = chParse(hub); if (!h) return false; wr(PEND, {hubs: [h], from: String(from || "").replace(/[<>"&\u0000-\u001f]/g, "").trim().slice(0, 24), at: Date.now()}); out = 0; start(); return true; }
  hook("boot", () => {
    try {
      const u = new URL(location.href);
      if (u.searchParams.has("hub")) {
        const h = u.searchParams.get("hub"), f = u.searchParams.get("from");
        u.searchParams.delete("hub"); u.searchParams.delete("from");
        history.replaceState(history.state, "", u.pathname + u.search + u.hash);
        open(h, f);
      }
    } catch (e) {}
    if (take()) start();
  });
  // Signed in later in the same visit: a hub they chose before making the account
  setInterval(() => { if (!watch && inNow() && rd(PEND)) start(); }, 3000);

  hook("act", (act, el, id) => {
    if (!["hub-join", "hub-invite", "hub-school"].includes(act)) return false;
    const hub = id || (el && el.dataset.id) || "";
    if (act === "hub-school") SBSHARE.schoolSheet(() => { render(); const c = courseOf(ui.courseId); if (c && !match(c)) toast(`No ready-made group for ${courseLabel(c)} at your school yet. You can start your own in Groups.`); }, "Course codes repeat between schools, so this finds the right Course Hub.");
    else if (act === "hub-invite") inviteSheet(hub);
    else { const h = S.list.find(x => x.hub === hub); if (h) joinSheet([h]); }
    return true;
  });
  // The official hub a group is, "" for any other group
  const hubOf = g => g && g.kind === "course" && /^official:/.test(g.course_key || "") ? chParse(String(g.course_key).slice(9)) : "";
  window.SBHUBS = {courseCard, isFor, offers, synced, inviteSheet, open, pending, hubOf, load, T: {chParse, chMatch}};
})();
