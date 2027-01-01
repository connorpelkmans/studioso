/* ===== module: 01-undo.js: the app's core, changes and undo ===== */
/* Changes and undo */
// Ctrl/Cmd+Z steps back through recent changes, newest first
const undoStack = [];
if (window.__SB_TEST) window.__sbUndo = undoStack; // (tests read the steps)
function undoLast(){
  while (undoStack.length) {
    const s = undoStack.pop();
    if (s.done || Date.now() - s.at > 30 * 60000) continue;
    const kept = s.undo();
    if (s.quiet) return true;
    toast((s.label ? `Undone: ${s.label}` : "Undone") + (kept ? ". Changes you made after it were kept." : ""));
    return true;
  }
  toast("Nothing to undo");
  return false;
}
/*UNDO-MERGE-START*/
// What undoing one item puts back. before: the item before the step, applied: right after it, cur: now.
// Only what the step changed goes back, and only where it hasn't been changed again since. skip leaves the item as it is;
// kept says a later change was left in place
// Fields the app keeps up to date by itself (its history, and whether an exam is taken from home, set a moment after any change)
// aren't the student's edits: they never stop an Undo (an imported exam came back out only in the first 700ms)
const UNDO_AUTO = new Set(["history", "remote", "remoteSrc", "remoteWhy", "remoteAt", "remoteSig"]);
const undoOwn = o => { if (!o || typeof o !== "object") return o; const r = {}; Object.keys(o).forEach(k => { if (!UNDO_AUTO.has(k)) r[k] = o[k]; }); return r; };
function undoMerge(before, applied, cur, eq){
  if (eq(cur, applied) || (applied && cur && eq(undoOwn(cur), undoOwn(applied)))) return {val: before, kept: false};
  // made or deleted by the step, then changed, deleted or brought back again: left as it is
  if (!before || !applied || !cur) return {skip: true, kept: true};
  const val = Object.assign({}, cur);
  let kept = false, changed = false;
  new Set(Object.keys(before).concat(Object.keys(applied))).forEach(k => {
    if (UNDO_AUTO.has(k) || eq(before[k], applied[k])) return;
    if (!eq(cur[k], applied[k])) { kept = true; return; }
    if (before[k] === undefined) delete val[k]; else val[k] = before[k];
    changed = true;
  });
  return changed ? {val, kept} : {skip: true, kept};
}
/*UNDO-MERGE-END*/
const mapOf = kind => state[KIND_MAP[kind]];
const getItem = (kind, id) => mapOf(kind)[id] || null;
function historyDiff(a, b){
  const out = [];
  const nameOf = id => { const c = courseOf(id); return c ? courseLabel(c) : "No Course"; };
  const f = (k, label, fmt) => { const x = a[k] || "", y = b[k] || ""; if (String(x) !== String(y)) out.push(`${label}: ${fmt ? fmt(x) : (x || "none")} → ${fmt ? fmt(y) : (y || "none")}`); };
  f("title", "Renamed");
  f("status", "Status", v => STATUS_LABEL[v] || v);
  f("start", "Start", v => v ? fmtShort(v) : "none");
  f("due", "Due", v => v ? fmtShort(v) : "none");
  f("priority", "Priority", v => PRIO[v] || v);
  f("courseId", "Course", nameOf);
  if ((a.pct || 0) !== (b.pct || 0) && (MILESTONE(b.type) || !(b.checklist || []).length)) out.push(`${MILESTONE(b.type) ? "Preparedness" : "Progress"}: ${a.pct || 0}% → ${b.pct || 0}%`);
  f("type", "Type");
  const pa = progress(a), pb = progress(b);
  if (pb.total && (pa.done !== pb.done || pa.total !== pb.total)) out.push(`Checklist: ${pa.done}/${pa.total} → ${pb.done}/${pb.total}`);
  const da = (a.dependsOn || []).join(), db = (b.dependsOn || []).join();
  if (da !== db) out.push("Dependencies changed");
  return out;
}
// What a form saves. The item can change while its form is open (another device, a school sync): then only what was changed in
// the form goes onto it. opened: the item when the form opened (null for a new one); live: the item now
function formOnto(kind, opened, data, live){
  const plain = () => Object.assign(clone(live), data);
  if (!opened || SyncMerge.eq(norm(kind, clone(opened)), norm(kind, clone(live)))) return plain();
  try { return SyncMerge.mergeItem(kind, norm(kind, clone(opened)), norm(kind, Object.assign(clone(opened), data)), norm(kind, clone(live)), {mineAt: Date.now()}).merged || plain(); }
  catch(e) { console.warn("form", e); return plain(); }
}
function setItem(kind, id, obj, record){
  const m = mapOf(kind);
  if (obj === null) delete m[id];
  else {
    const n = norm(kind, clone(obj));
    if (kind === "task" && record) {
      const before = m[id];
      const entries = before ? historyDiff(before, n) : (n.history.length ? [] : ["Created"]);
      if (entries.length) n.history = n.history.concat(entries.map(text => ({at: Date.now(), text}))).slice(-30);
    }
    m[id] = n;
  }
  memoClear();
  lateMark(kind, id);
  queueWrite(kind, id, obj === null ? null : m[id]);
  if (kind === "note" && id === noteEditing) noteBoxSync();
}
// Work done here after an account signed out and erased its copy (claimDevice asks whether to add it to the next account that signs in)
const OUT_WORK = "studyboard:signedOutWork";
let outWorkSeen = false;
function markSignedOutWork(){
  if (outWorkSeen || (typeof sbUser !== "undefined" && sbUser)) return;
  try { if (localStorage.getItem(OWNER) === NO_OWNER) { localStorage.setItem(OUT_WORK, "1"); outWorkSeen = true; } } catch(e) {}
}
// Replaces everything (Clear All Data, a restored or imported backup): the items, then the settings that go with them, which setSettings
// changes. Its Undo puts the settings back too (work shifts and unavailable times, the day's hours), and like the items' undo it
// keeps what was changed since
function applyReplaceAll(changes, label, setSettings){
  const was = clone(state.settings || {}); let left = null;
  const undo = () => {
    const now = state.settings || {}; let back = was;
    if (left && !SyncMerge.eq(left, now)) { try { back = SyncMerge.mergeItem("meta", left, was, now, {mineAt: 1, theirsAt: Date.now()}).merged || was; } catch(e) { console.warn("undo settings", e); } }
    state.settings = back; saveSettings(); try { applySkin(); } catch(e) {} scheduleRender();
  };
  applyChanges(changes, label, null, {onUndo: undo, exact: true});
  try { setSettings(); } catch(e) { console.warn(e); }
  left = clone(state.settings || {});
}
function applyChanges(changes, label, extra, opts){
  if (!changes.length && !(opts && opts.onUndo)) return;   // (onUndo: something else changed, such as the settings a backup brings)
  // A class that comes from a calendar event takes its notes, files and name along when the event's time changes (99-class-sessions.js).
  // opts.exact: the items are put back just as given (a backup)
  if (!(opts && opts.exact) && window.SBCLS && SBCLS.follow) { try { changes = SBCLS.follow(changes); } catch(e) { console.warn("class notes", e); } }
  const inverse = changes.map(c => ({kind:c.kind, id:c.id, after: clone(getItem(c.kind, c.id))}));
  const progressed = label !== null && typeof isProgress === "function" && changes.some(c => c.kind === "task" && c.after && isProgress(getItem("task", c.id), c.after));
  let binned = [];
  if (label !== null) { try { binned = trashCapture(changes, label); } catch(e) { console.warn("Recently Deleted", e); } }
  if (binned.length) sbHaptic("warning");
  // An exam or quiz marked done keeps how ready you were right then (how ready you felt, and what your results said), so the
  // reflection after the mark compares the mark with the readiness before the exam, on every device
  if (label !== null && typeof examReadiness === "function") changes.forEach(c => {
    const a = c.kind === "task" && c.after, b = a && getItem("task", c.id);
    if (!a || !MILESTONE(a.type) || a.prepFor || a.status !== "done" || (b && b.status === "done") || a.readySnap) return;
    try { const xr = examReadiness(Object.assign({}, a, {status: "todo"})); const fc = window.SBPREP && SBPREP.forecastNow ? SBPREP.forecastNow(a) : null; c.after = Object.assign({}, a, {readySnap: Object.assign({felt: xr ? xr.self : null, measured: xr ? xr.measured : null, at: Date.now()}, fc != null ? Object.assign({forecast: fc}, SBPREP.shiftNow ? {shift: SBPREP.shiftNow(a)} : {}) : {})}); } catch (e) { console.warn("readiness snapshot", e); }
  });
  changes.forEach(c => setItem(c.kind, c.id, c.after === null ? null : c.after, label !== null));
  if (label !== null) markSignedOutWork();
  const applied = label ? changes.map(c => clone(getItem(c.kind, c.id))) : null;
  state.updated = Date.now();
  saveLocal();
  scheduleRender();
  // opts.quiet: the step can still be undone (Ctrl+Z, or an Undo button of the feature's own) but shows no notice, now or when undone
  const step = {label: label || "", at: Date.now(), done: false, binned: binned.length > 0, quiet: !!(opts && opts.quiet), ids: changes.map(c => c.kind + ":" + c.id)};
  // Puts back what this step changed but keeps later edits to the same items (Ctrl+Z can come much later). Returns how many items kept one
  const undo = () => {
    if (step.done) return 0; step.done = true;
    let kept = 0; const back = [];
    inverse.forEach((v, i) => { const r = applied ? undoMerge(v.after, applied[i], getItem(v.kind, v.id), SyncMerge.eq) : {val: v.after}; if (r.kept) kept++; if (!r.skip) back.push({kind: v.kind, id: v.id, after: r.val}); });
    if (back.length) applyChanges(back, null, null, {exact: !!(opts && opts.exact)});
    // opts.onUndo: what the step changed outside these items (the day's study time) goes back too
    if (opts && typeof opts.onUndo === "function") { try { opts.onUndo(); } catch (e) { console.warn(e); } }
    trashDrop(binned); if (!step.quiet) toast(kept ? "Undone. Changes you made after it were kept." : "Undone");
    return kept;
  };
  step.undo = undo;
  if (typeof extra === "function") extra = extra();
  if (label) { if (!step.quiet) toast(label, undo, extra, opts); undoStack.push(step); if (undoStack.length > 20) undoStack.shift(); }
  applyChanges.last = label ? step : null;
  if (typeof scheduleFolderBackup === "function") scheduleFolderBackup(DESK ? 3000 : 60000);
  if (progressed) { try { noteProgress(); } catch(e) { console.warn(e); } }
  fire("changed", changes, inverse);
  return inverse;
}
// AI keys stay on this device
const LMS_FEED_IDS = ["brightspace", "canvas", "blackboard", "moodle", "schoology"];
function dropFeeds(o){ LMS_FEED_IDS.forEach(id => { if (o[id] && typeof o[id] === "object" && "feed" in o[id]) { o[id] = Object.assign({}, o[id]); delete o[id].feed; } }); return o; }
function syncSettings(st){
  const o = Object.assign({}, st || {});
  if (o.ai && typeof o.ai === "object") { o.ai = Object.assign({}, o.ai); delete o.ai.keys; delete o.ai.key; }
  return dropFeeds(o);
}
// Settings from the account
function keepLocalFeeds(st, mine){
  let had = false;
  LMS_FEED_IDS.forEach(id => {
    const r = st[id] && typeof st[id] === "object" ? st[id].feed : "", l = mine && mine[id] && typeof mine[id] === "object" ? mine[id].feed : "";
    if (r) had = true;
    if (l || r) st[id] = Object.assign({}, st[id] || {}, {feed: l || r});
  });
  return had;
}
function saveSettings(){
  state.updated = Date.now(); saveLocal();
  queueWrite("meta", "meta", {schema: Math.max(2, cloud.schema || 2), settings: syncSettings(state.settings)});
}

