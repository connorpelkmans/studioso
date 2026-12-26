/* ===== module: 01-sync.js: the app's core, cloud sync, the offline outbox and sync conflicts ===== */
/* Cloud sync: one document per task and per course */
const cloud = {on:false, base:null, tasks:null, courses:null, files:null, notes:null, decks:null, events:null, trash:null, backups:null};
const KIND_MAP = {task:"tasks", course:"courses", file:"files", note:"notes", deck:"decks", event:"events", trash:"trash"};
const queue = new Map(), intended = new Map();
let syncError = false, syncRetryT = 0, syncRetryN = 0;
// Saves that ran out of quick retries where there's no offline outbox (key -> {ref, data}); they're sent again later
const syncLater = new Map();
function syncRetryRun(){
  if (window.__sbSyncPaused) return;
  syncLater.forEach((j, key) => { syncLater.delete(key); if (queue.has(key)) return; const e = {running: false, next: {data: j.data}, ref: j.ref}; queue.set(key, e); intended.set(key, j.data); runQueue(key, e); });
  flushOutbox();
}
// After a failed save, the waiting changes are tried again on their own, less often each time (15 s up to 5 min)
function syncRetryLater(){
  if (syncRetryT || !cloud.on) return;
  syncRetryT = setTimeout(() => { syncRetryT = 0; syncRetryRun(); }, Math.min(300000, (window.__SB_RETRY_LATER_MS || 15000) * Math.pow(2, syncRetryN++)));
}
function syncRetryNow(){
  clearTimeout(syncRetryT); syncRetryT = 0; syncRetryN = 0;
  if (cloud.on) { syncRetryRun(); return true; }
  if (typeof sbUser !== "undefined" && sbUser) { sbRetryNow(); return true; }
  return false;
}
function refFor(kind, id){
  if (kind === "meta") return cloud.base;
  return cloud[KIND_MAP[kind]].doc(id);
}
function syncLabel(){
  const el = $("#sync");
  { const g = !!(window.SBGUEST && window.SBGUEST.is()); ["#guestBadge", "#guestBadgeSide"].forEach(q => { const b = $(q); if (b) b.hidden = !g; }); }
  setTimeout(() => { const t = SBI18N.orig(el); el.dataset.state = /^(Saved|Saved on this device)$/.test(t) ? "ok" : /Saving|Connecting/.test(t) ? "busy" : "warn"; }, 0);
  if (!cloud.on && typeof sbConfig === "function" && !inPreview() && sbConfig() && !sbLocalOnly()) {
    const n = Object.keys(outboxGet()).length;
    el.textContent = !sb ? (n ? "Offline, changes will sync" : "Offline") : !sbUser ? (n ? "Not signed in, changes kept here" : "Not signed in") : n ? "Offline, changes will sync" : "Connecting…";
  }
  else if (!cloud.on) el.textContent = "Saved on this device";
  else if (syncPaused()) el.textContent = "Sync paused, update Studyboard";
  else if (queue.size) el.textContent = "Saving…";
  else if (syncError) el.textContent = syncRetryT || flushing || syncLater.size && queue.size ? "Not saved, retrying" : "Not saved";
  else el.textContent = "Saved";
  const side = $("#syncSide"), t = el.textContent, warn = !/^(Saved|Saved on this device)$/.test(t) && !/Saving|Connecting/.test(t);
  el.setAttribute("aria-label", warn ? t + ". Sync details" : t);
  if (side) {
    // the side menu is narrow: just the first part ("Not signed in"), the rest in a tooltip
    const st = t === "Saved on this device" ? "On this device" : t.split(",")[0];
    side.textContent = st; if (st !== t && t !== "Saved on this device") side.dataset.tip = t; else delete side.dataset.tip;
    side.dataset.state = warn ? "warn" : /Saving|Connecting/.test(t) ? "busy" : "ok";
    // a problem can be tapped for details and Try Again
    if (warn) { side.removeAttribute("aria-hidden"); side.setAttribute("role", "button"); side.tabIndex = 0; side.dataset.act = "sync-status"; side.setAttribute("aria-label", t + ". Sync details"); }
    else { side.setAttribute("aria-hidden", "true"); side.removeAttribute("role"); side.removeAttribute("tabindex"); delete side.dataset.act; side.removeAttribute("aria-label"); }
  }
}
// The update switch (99-launch.js): a version the server says is broken keeps every change in the outbox, unsent, until it's updated
const syncPaused = () => !!window.__sbSyncPaused;
function queueWrite(kind, id, data){
  if (demoDrawing) return;
  if (cloud.on && cloud.noteBase && !inPreview()) { try { cloud.noteBase(kind, kind === "meta" ? "planner" : id); } catch(e) {} }
  outboxAdd(kind, id, data);
  if (!cloud.on) return;
  if (syncPaused()) { syncLabel(); return; }
  if (kind === "trash" && !cloud.trash) return;
  const key = kind + ":" + id;
  syncLater.delete(key);
  intended.set(key, data === null ? null : clone(data));
  let e = queue.get(key);
  if (!e) { e = {running:false, next:null}; queue.set(key, e); }
  e.ref = refFor(kind, id);
  e.next = {data: data === null ? null : clone(data)};
  syncLabel();
  if (!e.running) runQueue(key, e);
}
// One item over the server's size limit for a single item: named, and said at most once in 10 minutes per item
let syncFullAt = 0, syncReserveAt = 0;
const SYNC_FULL = ["quota_exceeded", "quota_or_state", "reserve_full"];
// Recently Deleted that the server has no room for (full, or inside the reserve kept for the planner): kept on this device
// only, quietly, like entries too big to sync. Deleting still works; only the undo copy stays local.
function syncTrashLocal(key){
  if (key.indexOf("trash:") !== 0) return false;
  const e = state.trash && state.trash[key.slice(6)];
  if (e && !e.local) { e.local = true; try { trashSaveLocal(); } catch(x) {} }
  return true;
}
// A note (or other item) with pictures saved inside it, refused because the account is inside the reserve: said at most every 5 minutes
function syncReserveWarn(key, data){
  if (Date.now() - syncReserveAt < 5 * 60000) return;
  syncReserveAt = Date.now();
  let name = ""; try { name = SyncMerge.titleOf(key.slice(0, key.indexOf(":")), data) || ""; } catch(e) {}
  toast(`${name ? `"${String(name).slice(0, 60)}"` : "An item"} has pictures that can't sync now: the rest of your synced space is kept for tasks, notes and courses. It's still saved on this device. Move the pictures into Files, or delete some pictures or other old items.`, null, null, {error: true});
}
const syncBigAt = new Map();
function syncBigWarn(key, data){
  if (Date.now() - (syncBigAt.get(key) || 0) < 10 * 60000) return;
  syncBigAt.set(key, Date.now());
  let name = ""; try { name = SyncMerge.titleOf(key.slice(0, key.indexOf(":")), data) || ""; } catch(e) {}
  toast(`${name ? `"${String(name).slice(0, 60)}"` : "One item"} is too big to sync (over 10 MB), so it's only saved on this device. Make it smaller, for example by moving pictures into Files.`, null, null, {error: true});
}
// This device's own settings saves, kept for a minute. The server tells every device about each save, this one included, and
// the echo of an earlier save can arrive after a newer one (two quick taps on a switch, such as the whiteboard's light / dark):
// applying it would switch the setting back for a moment, then on again when the newer echo arrives
const metaSent = [];
function noteMetaSent(data){
  if (!data || !data.settings) return;
  const now = Date.now(); metaSent.push({at: now, s: clone(data.settings)});
  while (metaSent.length && (metaSent.length > 12 || now - metaSent[0].at > 60000)) metaSent.shift();
}
const ownMetaEcho = s => { const now = Date.now(); try { return metaSent.some(x => now - x.at <= 60000 && SyncMerge.eq(x.s, s)); } catch(e) { return false; } };
async function runQueue(key, e){
  e.running = true;
  let tries = 0;
  if (window.SBERR) SBERR.crumb("sync", "start");
  while (e.next) {
    const job = e.next; e.next = null;
    try {
      if (key === "meta:meta") noteMetaSent(job.data);
      const res = job.data === null ? await e.ref.delete() : await e.ref.set(job.data);
      tries = 0; syncLater.delete(key); syncError = syncLater.size > 0;
      outboxDone(key, job.data);
      if (res && res.merge) syncAdopt(key, job.data, res);
      if (window.SBERR) SBERR.crumb("sync", "ok");
    } catch(err) {
      const code = err && err.code;
      if ((code === "unavailable" || code === "resource_exhausted") && tries < 4) {
        tries++; syncError = true; syncLabel();
        await sleep((window.__SB_RETRY_MS || 900) * tries + Math.random() * 700);
        if (!e.next) e.next = job;
      } else {
        syncError = true; console.warn("Save failed", code, err && err.message);
        // tried again later from the offline outbox (which merges with what the server has now); where there is no outbox, a save that
        // failed only because the server was out of reach is sent again as it was
        const trashKept = job.data !== null && SYNC_FULL.includes(code) && syncTrashLocal(key);
        if (trashKept) outboxDone(key, job.data);
        if (!SYNC_FULL.includes(code) && code !== "schema" && code !== "item_too_big") {
          if ((inPreview() || !sbConfig()) && (code === "unavailable" || code === "resource_exhausted")) syncLater.set(key, {ref: e.ref, data: job.data});
          syncRetryLater();
        }
        if (window.SBERR) { SBERR.crumb("sync", "fail"); if (code !== "quota_exceeded" && code !== "reserve_full") SBERR.flow("sync", err, {tags: {code}}); }

        if (trashKept) { syncError = syncLater.size > 0; }
        else if (code === "item_too_big") syncBigWarn(key, job.data);
        else if (code === "reserve_full") syncReserveWarn(key, job.data);
        else if ((code === "quota_exceeded" || code === "quota_or_state") && Date.now() - syncFullAt > 5 * 60000) { syncFullAt = Date.now(); reviewQuiet(3); toast("Online storage is full, so recent changes can't sync. They are still saved on this device. Delete old items or export a backup.", null, null, {error: true}); }
        if (code === "schema" && !window.__schemaWarned) { window.__schemaWarned = true; toast(SB_HOSTED ? "Flashcards are saved on this device but can't sync yet. They'll sync once Studyboard's server is updated." : "Flashcards are saved on this device but can't sync yet. Run the flashcards update SQL from the setup guide, then reload."); }
      }
    }
  }
  e.running = false; queue.delete(key); if (!syncLater.has(key)) intended.delete(key); syncLabel();
}
function applySnap(kind, snap){
  const m = {};
  snap.docs.forEach(d => {
    const v = clone(d.data());
    if (!v) return;
    v.id = d.id;
    m[d.id] = norm(kind, v);
  });
  const pending = Object.assign({}, inPreview() ? {} : outboxGet());
  intended.forEach((v, key) => { pending[key] = v; });
  Object.keys(pending).forEach(key => {
    const i = key.indexOf(":"), k = key.slice(0, i), id = key.slice(i + 1), v = pending[key];
    if (k !== kind) return;
    if (v === null) delete m[id]; else m[id] = norm(kind, clone(v));
  });
  const prev = state[KIND_MAP[kind]] || {};
  if (kind === "trash") Object.keys(prev).forEach(id => { if (prev[id] && prev[id].local && !m[id]) m[id] = prev[id]; });
  const same = Object.keys(prev).length === Object.keys(m).length && Object.keys(m).every(id => prev[id] && JSON.stringify(prev[id]) === JSON.stringify(m[id]));
  if (same) return;
  state[KIND_MAP[kind]] = m;
  if (kind === "note" && noteEditing) { noteBoxSync(); if (prev[noteEditing] && !m[noteEditing]) noteBoxKeep(prev[noteEditing]); }
  saveLocal();
  if (kind === "trash") { trashEnforce(); trashSaveLocal(); }
  fxDefer(scheduleRender);
}
const useCap = n => (window.claude && typeof window.claude.use === "function") ? window.claude.use(n).catch(() => null) : Promise.resolve(null);

async function initCloud(){
  if (!inPreview()) { initSupabase(); return; }
  useCap("downloads").then(d => { caps.downloads = d; });
  useCap("assets").then(a => { caps.assets = a; scheduleRender(); });
  try {
    const [db, user] = await Promise.all([useCap("db"), useCap("user")]);
    if (!db || !user) { syncLabel(); return; }
    const id = await user.id();
    if (!id) { syncLabel(); return; }
    const base = db.doc("data/users/" + id + "/planner");
    await connectBackend({base, tasks: base.collection("tasks"), courses: base.collection("courses"), files: base.collection("files"), notes: base.collection("notes"), decks: base.collection("decks"), events: base.collection("events"), trash: base.collection("trash"), backups: base.collection("backups")});
  } catch(e) {
    console.warn("Cloud unavailable", e);
    cloud.on = false; syncLabel();
  }
}
// Connects a storage backend
async function connectBackend(b){
  const snap = await b.base.get();
  if (b.alive && !b.alive()) return;
  const md = snap.exists ? clone(snap.data()) : null;
  if (b.hooks) b.hooks.onMeta = applyRemoteSettings;
  Object.assign(cloud, {noteBase: b.noteBase || null, loadBases: b.loadBases || null, base: b.base, tasks: b.tasks, courses: b.courses, files: b.files, notes: b.notes, decks: b.decks, events: b.events || null, trash: b.trash || null, backups: b.backups, refresh: b.refresh || null});
  cloud.schema = md && Number(md.schema) > 2 ? Number(md.schema) : 2;
  if (md && md.schema >= 2) {
    if (md.settings) {
      const rAi = md.settings.ai, lAi = state.settings && state.settings.ai, mineS = state.settings;
      let remote = md.settings, pending = false;
      if (outboxMine("meta:meta")) { pending = true; try { remote = SyncMerge.mergeItem("meta", b.metaBase ? b.metaBase() : null, syncSettings(mineS), md.settings, {}).merged || md.settings; } catch(e) { remote = md.settings; } }
      state.settings = Object.assign({capacity:15}, remote);
      keepPhotoThemes(state.settings, mineS);
      if (keepLocalFeeds(state.settings, mineS)) setTimeout(() => { try { saveSettings(); } catch(e) {} }, 1500);
      if (keepNoteBoards(state.settings, mineS)) setTimeout(() => { try { saveSettings(); } catch(e) {} }, 1500);
      if (window.SBUISYNC) SBUISYNC.keep(state.settings, mineS);
      { const was = md.settings.style && md.settings.style.skin; keepNewerSkin(state.settings, mineS); if ((state.settings.style || {}).skin !== was) setTimeout(() => { try { saveSettings(); } catch(e) {} }, 1500); }
      if (rAi || lAi) state.settings.ai = Object.assign({}, rAi || {}, lAi || {}, {keys: Object.assign({}, rAi && rAi.keys, lAi && lAi.keys)});
      if (rAi && (rAi.keys || rAi.key)) setTimeout(() => { try { saveSettings(); } catch(e) {} }, 1500);
    }
  } else {
    const v1 = md && (Array.isArray(md.courses) || Array.isArray(md.tasks)) ? fromArrays(md) : null;
    const localHas = Object.keys(state.tasks).length || Object.keys(state.courses).length || Object.keys(state.notes).length || Object.keys(state.decks || {}).length || Object.keys(state.events || {}).length;
    const src = (v1 && (!localHas || (v1.updated || 0) >= (state.updated || 0))) ? v1 : state;
    const items = [...Object.values(src.courses).map(c => ["course", c]), ...Object.values(src.tasks).map(t => ["task", t]),
      ...Object.values(src.files || {}).map(f => ["file", f]), ...Object.values(src.notes || {}).map(n => ["note", n]), ...Object.values(src.decks || {}).map(d => ["deck", d]), ...Object.values(src.events || {}).map(e => ["event", e]), ...Object.values(src.trash || {}).filter(e => !e.local).map(e => ["trash", e])];
    for (let i = 0; i < items.length; i += 5) {
      await Promise.all(items.slice(i, i + 5).map(([k, o]) => refFor(k, o.id).set(clone(o))));
    }
    await b.base.set({schema:2, settings: syncSettings(src.settings || state.settings), migratedAt: Date.now()});
    { const keep = state.trash; state = src; if (!Object.keys(state.trash || {}).length) state.trash = keep || {}; } saveLocal();
    if (items.length && !inPreview()) toast(`Moved ${items.length} item${items.length === 1 ? "" : "s"} from this device into your account`);
  }
  if (b.alive && !b.alive()) return;
  cloud.on = true; syncLabel();
  await flushOutbox();
  const got = {task:false, course:false, file:false, note:false};
  const sub = (kind, col) => {
    let retried = false;
    const start = () => col.onSnapshot(s => {
      applySnap(kind, s); got[kind] = true;
      if (got.task && got.course && got.file) maybeAutoBackup();
    }, err => {
      if (err && err.code === "unavailable" && !retried) { retried = true; setTimeout(start, 3000); return; }
      if (err && err.code === "revoked") { cloud.on = false; syncLabel(); }
    });
    start();
  };
  sub("task", cloud.tasks); sub("course", cloud.courses); sub("file", cloud.files); sub("note", cloud.notes); if (cloud.decks) sub("deck", cloud.decks); if (cloud.events) sub("event", cloud.events); if (cloud.trash) sub("trash", cloud.trash);
}

/* Offline outbox */
const OUTBOX = "studioso:outbox";
const outboxRaw = () => { try { return JSON.parse(localStorage.getItem(OUTBOX) || "{}") || {}; } catch(e) { return {}; } };
// A change too big for localStorage (a note with pictures in it) is listed without its content: that's on this device already, in
// the planner's own saved copy, which moves to IndexedDB when it's big
const OUT_HERE = "__onDevice";
const outboxGet = () => {
  const o = outboxRaw();
  Object.keys(o).forEach(key => {
    if (!o[key] || !o[key][OUT_HERE]) return;
    const i = key.indexOf(":"), m = state[KIND_MAP[key.slice(0, i)]], v = m && m[key.slice(i + 1)];
    if (v) o[key] = clone(v); else delete o[key];
  });
  return o;
};
// Saves the list. Where it doesn't fit, its big items are listed without their content
function outboxPut(o){
  try { localStorage.setItem(OUTBOX, JSON.stringify(o)); return; } catch(e) {
    let cut = 0;
    Object.keys(o).forEach(key => {
      const i = key.indexOf(":"), m = state[KIND_MAP[key.slice(0, i)]];
      if (o[key] && !o[key][OUT_HERE] && m && m[key.slice(i + 1)] && JSON.stringify(o[key]).length > 2000) { o[key] = {[OUT_HERE]: 1}; cut++; }
    });
    if (!cut) throw e;
    localStorage.setItem(OUTBOX, JSON.stringify(o));
  }
}
// The outbox lives in localStorage, which every open tab and window of Studyboard shares
const outboxOwn = new Set(Object.keys(outboxRaw()));
const outboxMine = k => outboxOwn.has(k) && k in outboxGet();
let outboxWarnAt = 0;
// Nobody has signed in on this device (or the last account signed out and erased its copy): there's no account to send changes to,
// so they aren't kept twice. Signing in adds everything on the device then (claimDevice)
function outboxNoAccount(){
  if ((typeof sbUser !== "undefined" && sbUser) || (typeof claimRun !== "undefined" && claimRun)) return false;
  try { const o = localStorage.getItem(OWNER); return (!o || o === NO_OWNER) && !localStorage.getItem("studioso-auth"); } catch(e) { return false; }
}
// A tab that closes hands its unsent changes to the tabs still open, which send them (instead of waiting for the next launch).
// Settings aren't handed over: a tab sends its own settings
const OUTBOX_LEFT = "studioso:outboxLeft";
addEventListener("pagehide", () => { try { const o = outboxRaw(), mine = [...outboxOwn].filter(k => k in o && k !== "meta:meta" && !(o[k] && o[k][OUT_HERE])); if (mine.length && !deviceWiping) localStorage.setItem(OUTBOX_LEFT, JSON.stringify({keys: mine, at: Date.now()})); } catch(e) {} });
addEventListener("storage", e => {
  if (e.key !== OUTBOX_LEFT || !e.newValue || deviceWiping) return;
  try { const o = outboxGet(); (JSON.parse(e.newValue).keys || []).forEach(k => { if (typeof k === "string" && k in o && k !== "meta:meta") outboxOwn.add(k); }); if (cloud.on) flushOutbox(); else syncLabel(); } catch(x) {}
});
function outboxAdd(kind, id, data){
  if (demoDrawing) return;
  if (inPreview() || !sbConfig() || deviceWiping || outboxNoAccount()) return;
  const o = outboxRaw(); o[kind + ":" + id] = data === null ? null : clone(data);
  try { outboxPut(o); outboxOwn.add(kind + ":" + id); }
  catch(e) { if (Date.now() - outboxWarnAt > 6e4) { outboxWarnAt = Date.now(); try { toast("This device's storage is full, so offline changes may not be kept. Export a backup, then free some space.", null, null, {error: true}); } catch(e2) {} } }
}
function outboxDone(key, data){
  if (inPreview()) return;
  const o = outboxGet();
  if (!(key in o)) return;
  if (JSON.stringify(o[key]) === JSON.stringify(data === null ? null : data)) { const raw = outboxRaw(); delete raw[key]; try { outboxPut(raw); } catch(e) {} }
}
let flushing = false;
async function flushOutbox(){
  if (flushing || !cloud.on || syncPaused()) return;
  if (!Object.keys(outboxGet()).length) { if (syncError && !queue.size && !syncLater.size) { syncError = false; syncRetryN = 0; syncLabel(); } return; }
  flushing = true;
  if (cloud.loadBases) { try { await cloud.loadBases(); } catch(e) {} }
  const o = outboxGet(), keys = Object.keys(o);
  let sent = 0, failed = false; const merged = [], sentBy = {}, readAs = {};
  keys.forEach(k => { readAs[k] = JSON.stringify(o[k]); });
  for (const k of keys) {
    const i = k.indexOf(":"), kind = k.slice(0, i), id = k.slice(i + 1);
    if (queue.has(k)) continue;
    if (!outboxOwn.has(k)) continue;
    if (kind === "meta") { o[k] = {schema: Math.max(2, cloud.schema || 2), settings: syncSettings(state.settings)}; noteMetaSent(o[k]); }
    try {
      const r = refFor(kind, id), res = o[k] === null ? await r.delete({outbox: true}) : await r.set(o[k], {outbox: true});
      const sentData = o[k]; sentBy[k] = sentData; delete o[k]; sent++;
      if (res && res.merge) { merged.push([k, sentData, res]); }
    }
    catch(e) {
      const c = e && e.code;
      if (o[k] !== null && SYNC_FULL.includes(c) && syncTrashLocal(k)) { sentBy[k] = o[k]; delete o[k]; continue; }   // kept on this device, not retried
      failed = true; if (c === "unavailable" || c === "resource_exhausted" || !c) break;
    }
  }
  try {
    const cur = outboxGet(), raw = outboxRaw();
    Object.keys(sentBy).forEach(k => { if (k in cur && JSON.stringify(cur[k]) === readAs[k]) delete raw[k]; });
    outboxPut(raw);
  } catch(e) {}
  flushing = false;
  merged.forEach(([k, sentData, res]) => syncAdopt(k, sentData, res));
  if (sent && !merged.some(m => m[2].merge.state === "merged" || m[2].merge.state === "restored")) { toast(`Synced ${sent} change${sent === 1 ? "" : "s"} made while offline`); }
  if (failed) { syncError = true; syncRetryLater(); }
  else if (!queue.size && !syncLater.size) { syncError = false; syncRetryN = 0; clearTimeout(syncRetryT); syncRetryT = 0; }
  syncLabel();
}

/* Sync conflicts */
const syncNotes = [];
let syncNoteT = 0;
function syncNotify(info){
  syncNotes.push(info);
  clearTimeout(syncNoteT);
  syncNoteT = setTimeout(() => {
    const list = syncNotes.splice(0), say = list.filter(i => i && (i.state === "merged" || i.state === "restored"));
    if (!say.length) return;
    const bad = say.filter(i => i.conflict), nm = i => `"${i.title || "Untitled"}"`;
    if (say.length === 1 && bad.length) toast(`Two of your devices edited ${nm(say[0])} at once. Both versions are kept in the note.`, null, {label: "Resolve", fn: () => syncIssuesSheet()});
    else if (bad.length) toast(`${bad.length} notes were edited on two devices at once. Both versions are kept.`, null, {label: "Review", fn: () => syncIssuesSheet()});
    else if (say.length === 1) toast(say[0].state === "restored" ? (say[0].kept ? `${nm(say[0])} was edited on your other device, so it was kept.` : `${nm(say[0])} was deleted on your other device, but you edited it here. It's back.`) : `Merged edits to ${nm(say[0])} from your other device`);
    else toast(`Merged edits to ${say.length} items from your other device`);
  }, 80);
}
// Your theme choice carries the time you made it (style.skinAt)
function keepNewerSkin(next, mine){
  try {
    const m = mine && mine.style, t = next && next.style;
    if (m && m.skin && (Number(m.skinAt) || 0) > ((t && Number(t.skinAt)) || 0) && (!t || t.skin !== m.skin)) next.style = Object.assign({}, t || {}, {skin: m.skin, skinAt: m.skinAt});
  } catch (e) {}
  return next;
}
// Photo themes you made are merged by id, never replaced by a list from an older copy
function keepPhotoThemes(next, mine){
  try {
    const arr = v => Array.isArray(v) ? v.filter(x => x && typeof x === "object" && typeof x.id === "string") : [];
    const gl = [...arr(next.photoGone), ...arr(mine && mine.photoGone)], gone = new Map();
    gl.forEach(g => { if (!gone.has(g.id) || (g.at || 0) > gone.get(g.id).at) gone.set(g.id, {id: g.id, at: Number(g.at) || 0}); });
    const nn = arr(next.photoThemes), mm = arr(mine && mine.photoThemes), t = r => Number(r.ed || r.at) || 0;
    if (!nn.length && !mm.length && !gone.size) return next;
    const out = nn.filter(r => !gone.has(r.id)).map(r => { const m = mm.find(x => x.id === r.id); return m && (t(m) > t(r) || (t(m) === t(r) && m.asset && !r.asset)) ? m : r; });
    mm.forEach(r => { if (!gone.has(r.id) && !out.some(x => x.id === r.id)) out.push(r); });
    next.photoThemes = out;
    if (gone.size) next.photoGone = [...gone.values()].sort((a, b) => a.at - b.at).slice(-20);
  } catch (e) {}
  return next;
}
// Note boards are merged by id, never replaced by a list from the account or another device
/*NB-START*/
const RECOVERED_NAME = /^Recovered Board( \d+)?$/;
function keepNoteBoards(next, mine){
  try {
    const arr = v => Array.isArray(v) ? v.filter(x => x && typeof x === "object" && typeof x.id === "string" && x.id) : [];
    const gl = [...arr(next.noteBoardsGone), ...arr(mine && mine.noteBoardsGone)], gone = new Map();
    gl.forEach(g => { if (!gone.has(g.id) || (g.at || 0) > gone.get(g.id).at) gone.set(g.id, {id: g.id, at: Number(g.at) || 0}); });
    const nn = arr(next.noteBoards), mm = arr(mine && mine.noteBoards);
    if (!nn.length && !mm.length && !gone.size) return false;
    const real = b => !RECOVERED_NAME.test(String(b.name || ""));
    const out = nn.filter(b => !gone.has(b.id)).map(b => { const m = mm.find(x => x.id === b.id); return m && !real(b) && real(m) ? m : b; });
    let added = 0; mm.forEach(b => { if (!gone.has(b.id) && !out.some(x => x.id === b.id)) { out.push(b); added++; } });
    next.noteBoards = out;
    if (gone.size) next.noteBoardsGone = [...gone.values()].sort((a, b) => a.at - b.at).slice(-30);
    return added > 0;
  } catch (e) { return false; }
}
/*NB-END*/
function adoptSettings(st){
  const keep = state.settings && state.settings.ai, mine = state.settings;
  state.settings = Object.assign({capacity: 15}, st);
  keepPhotoThemes(state.settings, mine);
  keepNoteBoards(state.settings, mine);
  keepNewerSkin(state.settings, mine);
  if (window.SBUISYNC) SBUISYNC.keep(state.settings, mine);
  if (keepLocalFeeds(state.settings, mine)) setTimeout(() => { try { saveSettings(); } catch(e) {} }, 1500);
  if (keep) state.settings.ai = Object.assign({}, state.settings.ai || {}, keep.keys ? {keys: keep.keys} : {}, keep.key ? {key: keep.key} : {});
}
// Settings changed on another device
let remoteMetaLatest = null, remoteMetaTimer = 0, remoteMetaTries = 0;
function applyRemoteSettings(md){
  try {
    if (md && md.schema > (cloud.schema || 2)) cloud.schema = Number(md.schema);
    if (md && md.schema >= 2 && md.settings) remoteMetaLatest = md;
    if (!md || !(md.schema >= 2) || !md.settings) return;
    if (outboxMine("meta:meta") || intended.has("meta:meta")) {
      if (!remoteMetaTimer && remoteMetaTries++ < 20) remoteMetaTimer = setTimeout(() => { remoteMetaTimer = 0; if (remoteMetaLatest) applyRemoteSettings(remoteMetaLatest); }, 1500);
      return;
    }
    remoteMetaTries = 0;
    if (SyncMerge.eq(syncSettings(state.settings), md.settings)) return;
    // an echo of something this device saved earlier, since changed again here: not news, and applying it would undo the change
    if (ownMetaEcho(md.settings)) return;
    adoptSettings(md.settings); saveLocal(); scheduleRender();
    if (!SyncMerge.eq(syncSettings(state.settings), md.settings)) queueWrite("meta", "meta", {schema: Math.max(2, cloud.schema || 2), settings: syncSettings(state.settings)});
  } catch(e) { console.warn(e); }
}
function syncAdopt(key, sent, res){
  try {
    const i = key.indexOf(":"), kind = key.slice(0, i), id = key.slice(i + 1), info = res.merge, merged = res.merged;
    if (merged === undefined) return;
    if (kind === "meta") {
      const curData = {schema: Math.max(2, cloud.schema || 2), settings: syncSettings(state.settings)};
      let next = merged;
      if (sent && !SyncMerge.eq(curData, sent)) next = SyncMerge.mergeItem("meta", sent, curData, merged, {mineAt: Date.now()}).merged;
      if (next && next.settings) { adoptSettings(next.settings); saveLocal(); scheduleRender(); }
      if (next && !SyncMerge.eq(next, merged)) queueWrite("meta", "meta", {schema: Math.max(2, cloud.schema || 2), settings: syncSettings(state.settings)});
      return;
    }
    const m = mapOf(kind); if (!m) return;
    if (merged === null) { delete m[id]; }
    else {
      const cur = m[id] || null;
      if (sent !== null && !cur) return;
      let next = merged;
      if (sent !== null && cur && !SyncMerge.eq(norm(kind, clone(cur)), norm(kind, clone(sent)))) next = SyncMerge.mergeItem(kind, sent, cur, merged, {mineAt: Date.now()}).merged;
      if (next === null) delete m[id]; else m[id] = norm(kind, clone(next));
      if (next !== null && !SyncMerge.eq(next, merged)) queueWrite(kind, id, m[id]);
    }
    if (kind === "note" && id === noteEditing) noteBoxSync();
    state.updated = Date.now(); saveLocal(); scheduleRender();
    syncNotify(info);
  } catch(e) { console.warn("sync merge", e); }
}

// Sync issues: notes (and other items) where two devices edited the same text at once
const SYNC_KINDS = ["note", "task", "event", "deck", "course"];
const syncConflicts = () => SYNC_KINDS.flatMap(k => Object.values(mapOf(k) || {}).filter(o => o && o.conflict).map(o => ({kind: k, id: o.id, o})));
function syncPartsOf(o){
  let found = null;
  (function walk(v){ if (found) return; if (typeof v === "string") { if (SyncMerge.hasMarks(v)) { const p = SyncMerge.conflictParts(v)[0]; if (p) found = p; } } else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === "object") Object.keys(v).forEach(k => { if (k !== "hist" && k !== "syncLog") walk(v[k]); }); })(o);
  return found || {mine: "", theirs: "", at: ""};
}
function syncResolve(kind, id, choice){
  const o = getItem(kind, id); if (!o) return;
  const walk = v => typeof v === "string" ? (SyncMerge.hasMarks(v) ? SyncMerge.resolveText(v, choice) : v) : Array.isArray(v) ? v.map(walk) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === "hist" || k === "syncLog" ? x : walk(x)])) : v;
  const n = walk(clone(o)); delete n.conflict;
  if (kind === "note" && o.text !== n.text) n.hist = (Array.isArray(o.hist) ? o.hist : []).concat([{at: Date.now(), from: "before you chose", text: String(o.text).slice(0, SyncMerge.CAP.histChars)}]).slice(-SyncMerge.CAP.hist);
  applyChanges([{kind, id, after: n}], choice === "mine" ? "Kept your version" : choice === "theirs" ? "Kept the other device's version" : "Kept both versions");
}
function syncIssuesSheet(){
  const list = syncConflicts(), sh = t => esc(String(t || "").slice(0, 600)) || '<span class="mini">(empty)</span>';
  openSheet(`<div class="sheet">${head("Sync Issues")}<div class="sheet-body">
    ${list.length ? `<p style="margin:0 0 10px">These were edited on two devices at once. Nothing was lost: both versions are in the item, between dividers. Choose what to keep.</p>`
      : `<p style="margin:0">Nothing needs your attention. When two devices edit the same thing, Studyboard merges the changes by itself.</p>`}
    ${list.map(({kind, id, o}) => { const p = syncPartsOf(o), title = SyncMerge.titleOf(kind, o) || "Untitled";
      return `<div class="sync-issue"><div><b>${esc(title)}</b> <span class="mini">${kind === "note" ? "Note" : kind === "deck" ? "Deck" : kind === "task" ? "Task" : "Item"}${o.conflict && o.conflict.at ? " · " + esc(new Date(o.conflict.at).toLocaleString(undefined, {month: "short", day: "numeric", hour: "numeric", minute: "2-digit"})) : ""}</span></div>
        <div class="sync-cols"><div><span class="mini"><b>This device</b></span><div class="sync-txt">${sh(p.mine)}</div></div><div><span class="mini"><b>Your other device</b>${p.at ? " · " + esc(p.at) : ""}</span><div class="sync-txt">${sh(p.theirs)}</div></div></div>
        <div class="sync-btns"><button type="button" class="btn small" data-act="sync-resolve" data-kind="${kind}" data-id="${esc(id)}" data-choice="mine">Keep Mine</button><button type="button" class="btn small" data-act="sync-resolve" data-kind="${kind}" data-id="${esc(id)}" data-choice="theirs">Keep Theirs</button><button type="button" class="btn small primary" data-act="sync-resolve" data-kind="${kind}" data-id="${esc(id)}" data-choice="both">Keep Both</button></div></div>`; }).join("")}
    </div><div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn primary" data-act="close">Done</button></div></div>`);
}
hook("act", (act, el, id) => {
  switch (act) {
    case "note-resolve": case "sb-issues": if (dlg.open && act === "sb-issues") dlg.close(); setTimeout(syncIssuesSheet, act === "sb-issues" ? 30 : 0); return true;
    case "sync-resolve": syncResolve(el.dataset.kind, id, el.dataset.choice); if (syncConflicts().length) syncIssuesSheet(); else if (dlg.open) dlg.close(); return true;
  }
});
hook("menu", () => { try { const n = inPreview() ? 0 : syncConflicts().length; return n ? `<button data-act="sb-issues" data-group="account"><span>Sync Issues<span class="sub">${n} ${n === 1 ? "item was" : "items were"} edited on two devices. Choose what to keep.</span></span></button>` : ""; } catch(e) { return ""; } });

// Test handle (only when a test page sets window.__SB_TEST)
if (window.__SB_TEST) setTimeout(() => { window.__sbSync = {get state(){ return state; }, applyRemoteSettings, noteMetaSent, syncSettings, SY, useClient: c => { sb = c; }, claimDevice, wipeDeviceData, devKeys: {LS2, OUTBOX, OWNER}, mapOf, getItem, applyChanges, clone, saveSettings, outboxGet, idle: () => queue.size === 0 && !flushing, get cloud(){ return cloud; }, toastText: () => $("#toastMsg").textContent, trashVisible, trashRestore, trashForever, trashList, backupBefore, saveDeviceBackup, backupSnap, refresh: () => cloud.refresh && cloud.refresh(), ui, render, scheduleRender, menuSheet, dlg, setKeys: k => aiKeysSetLocal(k), aiReviewSheet: (r, c) => aiReviewSheet(r, c), aiCall: o => aiCall(o), sbDownload: (p, c) => sbDownload(p, c), FCACHE, wipeDeviceData2: () => wipeDeviceData(), get keys(){ return aiLocalKeys; }}; }, 0);

