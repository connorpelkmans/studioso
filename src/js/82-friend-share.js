/* ===== module: 82-friend-share.js ===== */
/* Send a deck, quiz, concept map or class recording straight to friends, no code needed (supabase-friend-shares.sql). The friend sees it the
   next time they open Studyboard, or at once if they're online, and chooses Add or No Thanks. */
(() => {
  /*FS-START*/
  const FS = (() => {
    const WHAT = {deck: "deck", quiz: "quiz", map: "concept map", lecture: "class recording"};
    const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
    // "Ann sent you a deck", "Ann and 2 others sent you things"
    const line = r => `${r.from_name || "A friend"} sent you ${r.kind === "quiz" ? "a quiz" : r.kind === "map" ? "a concept map" : r.kind === "lecture" ? "a class recording" : "a deck"}`;
    // Which waiting ones to show now: not already shown (or put off) this session, newest first, at most 5
    const fresh = (rows, seen) => (Array.isArray(rows) ? rows : []).filter(r => r && r.id && !seen.has(r.id)).slice(0, 5);
    return {WHAT, plural, line, fresh};
  })();
  /*FS-END*/

  /* Connection (the Study Groups test stand-in works here too) */
  const stub = () => window.__sbGroupsStub || null;
  const cli = () => { const s = stub(); return s ? s.client : (typeof sbActive === "function" && sbActive() ? sb : null); };
  const me = () => { const s = stub(); return s ? s.user : (typeof sbUser !== "undefined" ? sbUser : null); };
  const live = () => !(typeof inPreview === "function" && inPreview()) && !!cli() && !!me() && !me().is_anonymous;
  const G = () => (window.SBGROUPS && SBGROUPS.share) || null;
  const missing = e => { const m = String((e && (e.message || e.details)) || ""), c = String((e && e.code) || ""); return ["42883", "PGRST202", "42P01", "PGRST205"].includes(c) || /Could not find the function|schema cache|does not exist/i.test(m); };
  const words = e => String((e && (e.message || e.details)) || e || "").replace(/^SB_[A-Z0-9_]+:\s*/, "").slice(0, 200) || "Something went wrong. Try again.";
  async function rpc(fn, args){
    const c = cli(); if (!c) throw new Error("Sign in to Studyboard first, then try again.");
    let r; try { r = await c.rpc(fn, args || {}); } catch (e) { throw new Error(/fetch|network|Load failed/i.test(String(e && e.message)) ? "Couldn't reach Studyboard. Check your connection and try again." : words(e)); }
    if (r && r.error) { const err = new Error(missing(r.error) ? srvSetup("Sending to friends", "friend-shares.sql") : words(r.error)); err.setup = missing(r.error); throw err; }
    return r ? r.data : null;
  }
  const S = {uid: "", seen: new Set(), chan: null, busy: false, setup: false, at: 0, rows: [], kept: [], told: new Set()};
  /* What's already been offered is kept on this device (per account), so a send shows once: put off with Later, closed with ✕,
     Esc or a tap outside, it waits in Sent to You instead of popping up again on every reload. A send drops off once it's
     gone from the waiting list (added, declined or past its 30 days) */
  const seenKey = id => "studyboard:fsSeen:" + id;
  function seenLoad(id){ try { const o = JSON.parse(localStorage.getItem(seenKey(id)) || "{}"); return new Set(Object.keys(o && typeof o === "object" ? o : {})); } catch (e) { return new Set(); } }
  function seenSave(){
    if (!S.uid) return;
    try {
      const live = new Set(S.rows.map(r => r.id)), o = {};
      [...S.seen].filter(id => !S.rows.length || live.has(id)).slice(-300).forEach(id => { o[id] = 1; });
      localStorage.setItem(seenKey(S.uid), JSON.stringify(o));
    } catch (e) {}
  }

  /* What you tapped Add on, kept on this device until your copy is saved: the server hands it over once and then forgets it. If saving
     was cut short (Studyboard closed, no connection, storage full), it's back in Sent to You, and Add there finishes it. */
  const keptKey = () => "fsKept:" + S.uid, SAVING = new Set(), MINE = new Set();   // MINE: tapped in this tab
  let keepQ = Promise.resolve();
  const keep = fn => { const k = keptKey(), uid = S.uid; keepQ = keepQ.then(async () => {
    const was = await idbGet(k), l = Array.isArray(was) ? was.filter(x => x && x.r && x.r.id && x.res) : [], next = fn ? fn(l) : l;
    if (S.uid === uid) S.kept = next;
    if (fn) await idbSet(k, next);
  }).catch(() => {}); return Promise.race([keepQ, new Promise(res => setTimeout(res, 1500))]); };
  const keepAdd = (r, res) => keep(l => l.filter(x => x.r.id !== r.id).concat([{r, res, at: Date.now()}]));
  const keepDrop = id => keep(l => l.filter(x => x.r.id !== id));
  // (a friend's recording can be downloaded for 3 days after Add; another tab may still be saving one from the last few minutes)
  const unsaved = () => (S.kept || []).filter(x => { const age = Date.now() - x.at; return !SAVING.has(x.r.id) && age < (x.r.kind === "lecture" ? 3 : 30) * 864e5 && (MINE.has(x.r.id) || age > 3 * 60000); }).map(x => Object.assign({}, x.r, {half: true}));
  const waitingAll = () => { const h = unsaved(); return h.concat(S.rows.filter(r => !h.some(x => x.id === r.id))); };

  /* What goes */
  function payloadOf(kind, ref){
    const g = G(); if (!g) return null;
    if (kind === "deck") {
      const d = state.decks[ref]; if (!d) return null;
      const data = g.deckPayload(d, true, false); if (!data.cards.length && !data.quizzes.length) return null;
      return {title: d.name || "Deck", info: FS.plural(data.cards.length, "card"), data};
    }
    if (kind === "quiz") {
      const [did, qid] = String(ref).split(":"), d = state.decks[did], qz = d && (d.aiQuizzes || []).find(x => x.id === qid); if (!qz) return null;
      const data = g.quizPayload(qz, d.courseId);
      return {title: qz.title || "Practice Quiz", info: FS.plural((qz.questions || []).length, "question"), data};
    }
    if (kind === "map") {
      const [cid, mid] = String(ref).split(":"); if (!window.SBCMAPG || !SBCMAPG.friendPayload) return null;
      return SBCMAPG.friendPayload(cid, mid || "main");
    }
    // a class: its recording (and slides) go as files the friend may download; pack() gets them ready once Send is tapped (99-pro.js)
    if (kind === "lecture") return window.SBLEC && SBLEC.friendPayload ? SBLEC.friendPayload(ref, {me: (me() || {}).id || "", upload: putFile}) : null;
    return null;
  }

  // A copy of a file that's only on this device, put in your own storage so a friend can download it: its path
  async function putFile(blob, name, type){
    const c = cli(), u = me(); if (!c || !c.storage || !u) throw new Error("Sign in to Studyboard first, then try again.");
    const path = `${u.id}/${uid()}-${String(name || "file").replace(/[^\w.\-]+/g, "_").slice(-80)}`;
    const {error} = await c.storage.from(SB_BUCKET).upload(path, blob, {contentType: type, upsert: false});
    if (error) throw new Error(/SB_STORAGE_LIMIT|quota|exceed/i.test(String(error.message || "")) ? "Your file storage is full, so the recording can't be sent. Make room first." : "The recording couldn't be uploaded. Check your connection and try again.");
    return path;
  }

  /* Sending */
  async function send(kind, ref){
    if (!live()) { toast("Sign in to send things to friends.", null, window.SBGUEST && SBGUEST.signUp ? {label: "Sign In", fn: () => SBGUEST.signUp()} : undefined); return; }
    const p = payloadOf(kind, ref); if (!p || p.err) { toast(p && p.err ? p.err : kind === "map" ? "Add something to the map first, then send it." : kind === "lecture" ? "That class can't be sent." : `That ${FS.WHAT[kind]} is empty. Add to it first.`); return; }
    openSheet(`<div class="sheet fs-sheet">${head("Send to Friends")}<div class="sheet-body"><p class="mini" style="margin:0" role="status">Loading your friends…</p></div></div>`);
    let rows = null;
    try { rows = window.SBFRIENDS && SBFRIENDS.load ? await SBFRIENDS.load(true) : null; } catch (e) { rows = null; }
    if (!dlg.open || !dlg.querySelector(".fs-sheet")) return;
    const friends = (Array.isArray(rows) ? rows : []).filter(r => r && r.status === "accepted");
    if (!friends.length) {
      openSheet(`<div class="sheet fs-sheet">${head("Send to Friends")}<div class="sheet-body"><p style="margin:0">Add a friend first. Then you can send them decks, quizzes, concept maps and class recordings without a code.</p></div>
        <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Not Now</button><button type="button" class="btn primary" id="fsAdd">Add a Friend</button></div></div>`);
      const b = $("#fsAdd"); if (b) b.addEventListener("click", () => { dlg.close(); if (window.SBFRIENDS && SBFRIENDS.open) SBFRIENDS.open(); });
      return;
    }
    const g = G(), av = r => { try { return g && g.avatar ? g.avatar("", r.user_id, r.display_name, r.face || "") : ""; } catch (e) { return ""; } };
    openSheet(`<form class="sheet fs-sheet">${head("Send to Friends")}<div class="sheet-body">
      <p style="margin:0">Send <b>${esc(p.title)}</b> (${esc(p.info)}). They'll see it the next time they open Studyboard, or right away if they're on now. Nothing changes on your copy.</p>
      ${kind === "lecture" ? `<p class="mini" style="margin:0">They get the recording, transcript, notes, summary and slides, to keep. Your ★ marks and your notes on the slides stay yours. Some schools don't allow recordings to be passed on, so check first.</p>` : ""}
      ${p.priv ? `<p class="mini" style="margin:0">Boxes for your own notes, files and decks go as plain ideas with just their names.</p>` : ""}
      <ul class="fs-list">${friends.map(r => `<li><label class="fs-pick">${av(r)}<span class="fs-who"><b>${esc(r.display_name || "Friend")}</b>${r.username ? `<span class="mini">@${esc(r.username)}</span>` : ""}</span><input type="checkbox" name="to" value="${esc(r.user_id)}"${friends.length === 1 ? " checked" : ""}></label></li>`).join("")}</ul>
      ${g && g.rightsBox ? g.rightsBox(kind === "lecture" ? "rec" : undefined) : ""}
      <p class="mini" id="fsMsg" role="status" style="margin:0"></p></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="submit" class="btn primary" data-submit id="fsGo">Send</button></div></form>`, fd => {
      const to = fd.getAll("to").map(String).filter(Boolean);
      if (!to.length) { $("#fsMsg").textContent = "Pick at least one friend."; return false; }
      if (g && g.rightsOk && !g.rightsOk()) return false;
      const btn = $("#fsGo"); if (btn) btn.disabled = true;
      if (p.pack) { const m = $("#fsMsg"); if (m) m.textContent = "Getting the recording ready…"; }
      (p.pack ? p.pack() : Promise.resolve(p.data)).then(data => rpc("send_to_friends", {p_kind: kind, p_title: p.title, p_info: p.info, p_data: data, p_to: to})).then(n => {
        if (dlg.open) dlg.close();
        const names = friends.filter(r => to.includes(r.user_id)).map(r => r.display_name || "your friend");
        const left = n && p.skipped && p.skipped.length ? ` ${p.skipped.join(", ")} stayed behind: it's only on the computer it was added from.` : "";
        toast(n ? `Sent to ${names.length === 1 ? names[0] : names.length + " friends"}. They'll see it when they open Studyboard.${left}` : "Couldn't send it. They may not be your friend any more.", null, null, n ? {done: true} : {error: true});
      }).catch(e => { if (btn) btn.disabled = false; const m = $("#fsMsg"); if (m) m.textContent = e.message; });
      return false;
    });
  }

  /* Receiving */
  async function check(){
    if (!live() || S.busy || S.setup) return;
    const id = me().id; if (S.uid !== id) { S.uid = id; S.kept = []; S.seen = seenLoad(id); listen(); }
    S.busy = true;
    try {
      const rows = await rpc("my_friend_shares");
      await keep();
      S.rows = Array.isArray(rows) ? rows.filter(r => r && r.id) : []; paintDot();
      const todo = FS.fresh(rows, S.seen), half = unsaved().find(r => !S.told.has(r.id));
      if (todo.length) offer(todo);
      else if (half) { S.told.add(half.id); toast(`“${half.title}” from ${half.from_name || "a friend"} wasn't saved yet`, null, {label: "View", fn: () => sheet(half, [])}); }
    } catch (e) { if (e.setup) S.setup = true; }
    finally { S.busy = false; S.at = Date.now(); }
  }
  // One at a time; if something else is open, a note with View instead of taking over the screen
  function offer(list){
    const r = list[0]; if (!r) return;
    S.seen.add(r.id); seenSave();
    if (dlg.open) { toast(`${FS.line(r)}: ${r.title}`, null, {label: "View", fn: () => sheet(r, list.slice(1))}); return; }
    sheet(r, list.slice(1));
  }
  function sheet(r, rest){
    const g = G(), pic = (() => { try { return g && g.avatar ? g.avatar("", r.from_user, r.from_name, r.from_face || "") : ""; } catch (e) { return ""; } })();
    const where = r.kind === "map" ? "your concept maps" : r.kind === "quiz" ? "your quizzes" : r.kind === "lecture" ? "your recorded classes, with its recording, transcript and slides" : "your flashcards";
    openSheet(`<div class="sheet fs-sheet fs-in">${head(FS.line(r))}<div class="sheet-body">
      <div class="fs-card">${pic}<div class="fs-who"><b>${esc(r.title)}</b><span class="mini">${esc(r.info || FS.WHAT[r.kind])}${r.from_username ? ` · from @${esc(r.from_username)}` : ""}</span></div></div>
      <p class="mini" style="margin:0">${r.half ? "You added this, but it stopped before your copy was saved. Add finishes it. " : ""}Add puts your own copy in ${where}. ${r.half ? "" : `Choose Later and it waits for 30 days in Flashcards › ${narrow() ? "Import" : "Share or Import"} › Sent to You.`}</p></div>
      <div class="sheet-foot"><button type="button" class="btn" id="fsNo">No Thanks</button><span class="spacer"></span><button type="button" class="btn" data-act="close">Later</button><button type="button" class="btn primary" id="fsYes">Add</button></div></div>`);
    const done = () => { if (rest && rest.length) setTimeout(() => offer(rest), 350); };
    const go = add => async e => {
      e.currentTarget.disabled = true;
      try {
        const had = (S.kept || []).find(x => x.r.id === r.id), res = had ? had.res : await rpc("take_friend_share", {p_id: r.id, p_add: add});
        MINE.add(r.id);
        if (add && !had && res && res.data) await keepAdd(r, res); else if (!add && had) await keepDrop(r.id);
        S.rows = S.rows.filter(x => x.id !== r.id);
        if (dlg.open) dlg.close();
        if (add) save(r, res); else toast("Okay, not added.");
        paintDot();
      } catch (err) { if (dlg.open) dlg.close(); toast(err.message, null, null, {error: true}); }
      done();
    };
    $("#fsYes").addEventListener("click", go(true)); $("#fsNo").addEventListener("click", go(false));
    dlg.addEventListener("close", function once(){ dlg.removeEventListener("close", once); }, {once: true});
  }
  /* Sent to You: everything friends have sent that's still waiting (put off with Later, or missed), in Flashcards › Share or
     Import, with a count on that button */
  const narrow = () => !!(window.matchMedia && matchMedia("(max-width:639px)").matches);
  const ago = t => { const d = Math.max(0, Date.now() - new Date(t).getTime()), m = Math.round(d / 60000), h = Math.round(d / 3600000), n = Math.round(d / 86400000); return !t || !isFinite(d) ? "" : m < 60 ? (m <= 1 ? "just now" : m + " min ago") : h < 24 ? h + (h === 1 ? " hour ago" : " hours ago") : n === 1 ? "yesterday" : n + " days ago"; };
  function paintDot(){
    const n = waitingAll().length;
    document.querySelectorAll('[data-act="grp-share-menu"]').forEach(b => {
      let d = b.querySelector(".fs-dot");
      if (!n) { if (d) d.remove(); return; }
      if (!d) { d = document.createElement("span"); d.className = "fs-dot"; b.appendChild(d); }
      d.textContent = n > 9 ? "9+" : String(n); d.setAttribute("aria-label", `${n} sent to you`);
    });
  }
  function menuOpt(){
    if (!live() || S.setup) return "";
    const n = waitingAll().length;
    return `<button type="button" class="sm-opt fs-inbox-opt" data-act="fs-inbox"><b>Sent to You${n ? ` <span class="fs-n">${n}</span>` : ""}</b><span class="mini">${n ? `${FS.plural(n, "thing")} from friends waiting for you` : "Decks, quizzes and maps your friends send you"}</span></button>`;
  }
  async function inbox(){
    openSheet(`<div class="sheet fs-sheet">${head("Sent to You")}<div class="sheet-body"><p class="mini" style="margin:0" role="status">Loading…</p></div></div>`);
    try { const rows = await rpc("my_friend_shares"); S.rows = Array.isArray(rows) ? rows.filter(r => r && r.id) : []; await keep(); paintDot(); }
    catch (e) { if (dlg.open && dlg.querySelector(".fs-sheet")) openSheet(`<div class="sheet fs-sheet">${head("Sent to You")}<div class="sheet-body"><p style="margin:0" role="alert">${esc(e.message)}</p></div><div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Close</button></div></div>`); return; }
    if (!dlg.open || !dlg.querySelector(".fs-sheet")) return;
    const g = G(), pic = r => { try { return g && g.avatar ? g.avatar("", r.from_user, r.from_name, r.from_face || "") : ""; } catch (e) { return ""; } };
    const list = waitingAll().map(r => `<li><button type="button" class="fs-pick fs-open" data-id="${esc(r.id)}">${pic(r)}<span class="fs-who"><b>${esc(r.title || FS.WHAT[r.kind] || "Shared")}</b><span class="mini">${esc([r.kind === "quiz" ? "Quiz" : r.kind === "map" ? "Concept map" : r.kind === "lecture" ? "Class recording" : "Deck", r.info, "from " + (r.from_name || "a friend"), ago(r.created_at)].filter(Boolean).join(" · "))}</span></span><span class="fs-go" aria-hidden="true">›</span></button></li>`).join("");
    openSheet(`<div class="sheet fs-sheet">${head("Sent to You")}<div class="sheet-body">
      ${list ? `<p class="mini" style="margin:0">Choose one to add it or say no thanks. Each waits for 30 days.</p><ul class="fs-list">${list}</ul>` : `<p style="margin:0">Nothing waiting. When a friend sends you a deck, quiz, concept map or class recording, it shows up here until you add it.</p>`}</div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Close</button></div></div>`);
    dlg.querySelectorAll(".fs-open").forEach(b => b.addEventListener("click", () => { const r = waitingAll().find(x => x.id === b.dataset.id); if (r) { S.seen.add(r.id); sheet(r, []); } }));
  }
  // Saves it, then lets go of the copy kept on this device (one that couldn't be saved now stays, in Sent to You)
  async function save(r, res){
    if (SAVING.has(r.id)) return; SAVING.add(r.id);
    let done = false; try { done = (await take(r, res)) !== false; } catch (e) { toast((e && e.message) || "That couldn't be added.", null, null, {error: true}); }
    if (done) await keepDrop(r.id);
    SAVING.delete(r.id); paintDot();
  }
  // Their copy, made yours. Gives false when it isn't saved but could be later.
  function take(r, res){
    const g = G(), data = res && res.data, by = String((res && res.from) || r.from_name || "A friend").slice(0, 60), meta = {by, v: r.created_at, friend: 1};
    if (!data) { toast("That couldn't be added. Ask them to send it again."); return; }
    if (!g) { toast("That couldn't be added just now. It's in Sent to You."); return false; }
    if (r.kind === "deck") {
      const p = g.cleanPayload(data); if (!p) { toast("That deck couldn't be read. Ask them to send it again."); return; }
      p.name = String(r.title || p.name).slice(0, 120);
      g.addDeckCopy(p, meta, g.matchCourse(p.course), null, false);
      return;
    }
    if (r.kind === "quiz") {
      const cq = g.cleanQuizPayload(data); if (!cq || !cq.quiz.questions.length) { toast("That quiz couldn't be read. Ask them to send it again."); return; }
      g.addDeckCopy({name: String(r.title || cq.quiz.title || "Practice Quiz").slice(0, 120), cards: [], quizzes: [cq.quiz]}, Object.assign({q: 1}, meta), g.matchCourse(cq.course),
        nd => { toast(`Added ${r.title} to your quizzes`, null, nd && nd.aiQuizzes && nd.aiQuizzes[0] && typeof startAiQuiz === "function" ? {label: "Take It", fn: () => startAiQuiz(nd.id, nd.aiQuizzes[0].id)} : null); }, true);
      return;
    }
    if (r.kind === "lecture") return addLecture(r, res, data, by);
    if (r.kind === "map") {
      const rec = window.SBCMAPG && SBCMAPG.friendRec ? SBCMAPG.friendRec(data) : null;
      if (!rec || !window.SBCMAP || !SBCMAP.addMapCopy) { toast("That map couldn't be read. Ask them to send it again."); return; }
      if (r.title) rec.name = String(r.title).slice(0, 80);
      try {
        const w = SBCMAP.addMapCopy(rec, data.course, `Added ${rec.name} from ${by}`);
        toast(`Added ${rec.name} to ${w.where}`, null, {label: "Open", fn: () => SBCMAP.open("course", w.course, w.map)});
      } catch (e) { toast(e.message || "Couldn't add the map."); return false; }
    }
  }
  // A class: its files are copied into your storage (the server lets you download them for 3 days after Add), then it's saved.
  // If that fails (offline, storage full), Try Again copies them again, and it stays in Sent to You until it's saved.
  async function addLecture(r, res, data, by){
    if (!window.SBLEC || !SBLEC.friendAdd) { toast("That class couldn't be added here."); return false; }
    const g = G(), cid = g && g.matchCourse ? g.matchCourse(data && data.course) : "";
    toast("Saving the class recording…");
    try {
      // (the Study Groups test stand-in has no file storage of its own: its stored files stand in)
      const assets = stub() ? {upload: async (file, o) => ({id: await putFile(file, file.name, o.type), sizeBytes: file.size})} : null;
      const f = await SBLEC.friendAdd(data, Object.assign({by, cid, download: path => sbDownload(path, cli())}, assets ? {assets} : {}));
      toast(`Added ${f.name} to your classes`, null, {label: "Open", fn: () => SBLEC.open(f.id)}, {done: true});
    } catch (e) { toast((e && e.message) || "That class couldn't be added.", null, {label: "Try Again", fn: () => save(r, res)}, {error: true}); return false; }
  }
  // Online: hear about a new one the moment it's sent
  function listen(){
    const c = cli(); if (S.chan && c && c.removeChannel) { try { c.removeChannel(S.chan); } catch (e) {} } S.chan = null;
    if (!c || !c.channel || !me()) return;
    try {
      S.chan = c.channel("friend-shares-" + me().id).on("postgres_changes", {event: "INSERT", schema: "public", table: "friend_shares", filter: "to_user=eq." + me().id}, () => setTimeout(check, 400)).subscribe();
    } catch (e) { S.chan = null; }
  }

  // When it opens, when it comes back to the front, and every minute while it's in front (in case the live note was missed)
  hook("boot", () => setTimeout(check, 2500));
  document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - S.at > 15000) check(); });
  setInterval(() => { if (!document.hidden && (S.uid !== ((me() || {}).id || "") || Date.now() - S.at > 60000)) check(); }, 20000);
  hook("act", (act, el) => {
    if (act === "fs-inbox") { inbox(); return true; }
    if (act !== "fs-send") return false;
    send(el.dataset.kind, el.dataset.ref || el.dataset.id || "");
    return true;
  });
  // the count on Share or Import comes back after the Flashcards page is drawn again
  hook("render", () => { if (waitingAll().length) requestAnimationFrame(paintDot); });
  window.SBFSHARE = {send, check, inbox, menuOpt, waiting: () => waitingAll().length, T: {FS, payloadOf}};
})();
