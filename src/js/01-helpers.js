/* ===== module: 01-helpers.js: the app's core, backups, helpers, workload and shared pieces ===== */
// Quick Capture (the C window, photo and screenshot capture, share sheet, links and its Settings) is switched off for now.
// Set to false to bring it all back. The add bar's sentence reading (same parser) stays on either way.
const CAPTURE_OFF = true;
// The window's size as the page is laid out. Pinched in, Safari's innerWidth and innerHeight are only the part in view, so anything placed
// by them jumped up into it (the companion, away from its corner): while pinched it's the page's own size, which doesn't change, plus
// what innerWidth and innerHeight have over it unpinched (a scroll bar, a phone's toolbar)
const pinched = () => !!(window.visualViewport && visualViewport.scale > 1.001);
const winSize = (() => { let dw = 0, dh = 0; return () => { const d = document.documentElement, w = d.clientWidth, h = d.clientHeight; if (!w || !h) return [innerWidth, innerHeight]; if (pinched()) return [w + dw, h + dh]; dw = innerWidth - w; dh = innerHeight - h; return [innerWidth, innerHeight]; }; })();
const winW = () => winSize()[0], winH = () => winSize()[1];
/* Backups */
let autoBackupDone = false;
// Backups are kept on this device
const DEV_BACKUP_DAYS = 14;
const cloudBackupsOn = () => cloud.on && (inPreview() || typeof PLAN === "undefined" || !PLAN || PLAN.can("cloud-backups"));
const backupSnap = () => ({at: Date.now(), courses: Object.values(state.courses), tasks: Object.values(state.tasks), files: Object.values(state.files), notes: Object.values(state.notes), decks: Object.values(state.decks || {}), events: Object.values(state.events || {}), avail: (state.settings && state.settings.avail) || null,
  keep: (() => { const o = clone(syncSettings(state.settings || {})); delete o.ai; o.all = true; return o; })()});
async function deviceBackups(){
  let arr = await SBC.all("backups");
  try { arr = arr.concat(JSON.parse(localStorage.getItem(LSB) || "[]").map(b => Object.assign({where: "device"}, b))); } catch(e) {}
  return arr.filter(b => b && b.at).sort((a, b) => b.at - a.at);
}
// One backup a day ("d-<date>", the last 14 kept)
const DEV_BACKUP_KEPT = 10;
async function saveDeviceBackup(snap, before){
  const id = before ? "k-" + new Date().toISOString() : "d-" + todayISO();
  await SBC.putStrict("backups", id, Object.assign({id, where: "device"}, snap));
  const keys = await SBC.keys("backups");
  const prune = async (pre, n) => { for (const k of keys.filter(k => String(k).startsWith(pre)).sort().reverse().slice(n)) await SBC.del("backups", k); };
  await prune("d-", DEV_BACKUP_DAYS); await prune("k-", DEV_BACKUP_KEPT);
  return id;
}
// A device backup of everything here right now, before it is replaced
function backupBefore(note){
  const has = ["tasks", "courses", "notes", "decks", "files", "events"].some(k => Object.keys(state[k] || {}).length);
  if (has && !inPreview()) saveDeviceBackup(Object.assign(backupSnap(), {note}), true).catch(e => console.warn("backup before replacing", e));
}
async function cloudBackupList(){
  const s = await cloud.backups.orderBy("at", "desc").limit(10).get();
  return s.docs.map(d => Object.assign({id: d.id, where: "cloud"}, clone(d.data()))).sort((a, b) => b.at - a.at);
}
async function listBackups(){
  let all = await deviceBackups();
  if (cloudBackupsOn()) { try { all = all.concat(await cloudBackupList()); } catch(e) {} }
  if (window.SBCLOUD && SBCLOUD.backup && SBCLOUD.backup.on()) { try { all = all.concat(await SBCLOUD.backup.restorable()); } catch(e) {} }
  const seen = new Set();
  return all.sort((a, b) => b.at - a.at).filter(b => { const k = b.where + b.id; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 24);
}
async function makeBackup(){
  const snap = backupSnap();
  await saveDeviceBackup(snap);
  if (cloudBackupsOn()) {
    const id = "wk-" + mondayOf(todayISO());
    await cloud.backups.doc(id).set(snap);
    const keep = typeof PLAN !== "undefined" && PLAN && !inPreview() ? Math.max(1, Math.ceil((PLAN.limits().cloudBackupDays || 30) / 7)) : 6;
    const all = await cloudBackupList();
    for (const b of all.slice(keep)) { try { await cloud.backups.doc(b.id).delete(); } catch(e){} }
  }
}
async function maybeAutoBackup(){
  if (autoBackupDone) return;
  autoBackupDone = true;
  const has = ["tasks", "courses", "notes", "decks", "files"].some(k => Object.keys(state[k] || {}).length);
  if (!has) return;
  try {
    const dev = await deviceBackups();
    const daily = dev.filter(b => !String(b.id || "").startsWith("k-"));
    if (!daily.length || Date.now() - daily[0].at > 864e5) await saveDeviceBackup(backupSnap());
    if (cloudBackupsOn()) {
      const cl = await cloudBackupList();
      if (!cl.length || Date.now() - cl[0].at > 7 * 864e5) await makeBackup();
    }
  } catch(e) { console.warn("Backup skipped", e); }
}
function replaceAllChanges(courses, tasks, files, notes, decks, events){
  const ch = [];
  if (Array.isArray(events)) {
    const ne = {}; events.forEach(e => { if (e && e.id) ne[e.id] = e; });
    Object.keys(state.events || {}).forEach(id => { if (!ne[id]) ch.push({kind:"event", id, after:null}); });
    Object.values(ne).forEach(e => { if (JSON.stringify(normEvent(clone(e))) !== JSON.stringify(state.events[e.id])) ch.push({kind:"event", id:e.id, after:e}); });
  }
  if (Array.isArray(decks)) {
    const nd = {}; decks.forEach(d => { if (d && d.id) nd[d.id] = d; });
    Object.keys(state.decks || {}).forEach(id => { if (!nd[id]) ch.push({kind:"deck", id, after:null}); });
    Object.values(nd).forEach(d => { if (JSON.stringify(normDeck(clone(d))) !== JSON.stringify(state.decks[d.id])) ch.push({kind:"deck", id:d.id, after:d}); });
  }
  if (Array.isArray(notes)) {
    const nn = {}; notes.forEach(n => { if (n && n.id) nn[n.id] = n; });
    Object.keys(state.notes).forEach(id => { if (!nn[id]) ch.push({kind:"note", id, after:null}); });
    Object.values(nn).forEach(n => { if (JSON.stringify(normNote(clone(n))) !== JSON.stringify(state.notes[n.id])) ch.push({kind:"note", id:n.id, after:n}); });
  }
  if (Array.isArray(files)) {
    const nf = {}; files.forEach(f => { if (f && f.id) nf[f.id] = f; });
    Object.keys(state.files).forEach(id => { if (!nf[id]) ch.push({kind:"file", id, after:null}); });
    Object.values(nf).forEach(f => { if (JSON.stringify(normFile(clone(f))) !== JSON.stringify(state.files[f.id])) ch.push({kind:"file", id:f.id, after:f}); });
  }
  const nc = {}, nt = {};
  courses.forEach(c => { if (c && c.id) nc[c.id] = c; });
  tasks.forEach(t => { if (t && t.id) nt[t.id] = t; });
  Object.keys(state.tasks).forEach(id => { if (!nt[id]) ch.push({kind:"task", id, after:null}); });
  Object.keys(state.courses).forEach(id => { if (!nc[id]) ch.push({kind:"course", id, after:null}); });
  Object.values(nc).forEach(c => { if (JSON.stringify(c) !== JSON.stringify(state.courses[c.id])) ch.push({kind:"course", id:c.id, after:c}); });
  Object.values(nt).forEach(t => { if (JSON.stringify(normTask(clone(t))) !== JSON.stringify(state.tasks[t.id])) ch.push({kind:"task", id:t.id, after:t}); });
  return ch;
}
/* Helpers */
const ARCHIVE_DAYS = 14;
const doneTime = t => t.doneAt || (t.due ? parse(t.due).getTime() + 864e5 : (t.created || Date.now()));
const autoArchived = t => t.status === "done" && Date.now() - doneTime(t) > ARCHIVE_DAYS * 864e5;
// A dropped course (Drop Course: c.dropped is the day it was dropped) keeps its tasks and marks for its grade record, but its
// work is out of the board, plans and reminders, like archived work
const courseDropped = id => { const c = id && state.courses[id]; return !!(c && c.dropped); };
const isArchived = t => !!t.archivedTerm || autoArchived(t) || courseDropped(t.courseId);
/* While a page is drawn or Today's Plan is worked out, your planner doesn't change, so what many parts of that work ask for (every
   task, an exam's study sessions, a course's grade) is found once and used again: with a full term's tasks, looking each of them up
   again for every card made a tab take most of a second on a Chromebook. Kept only until the page is drawn, never between redraws,
   and a change in the middle of it (setItem, saveLocal, another copy of your data) starts it over. */
let MEMO = null, MEMO_ST = null, MEMO_TS = null;
const memoClear = () => { if (MEMO) MEMO.clear(); };
function memoDuring(fn){
  if (MEMO) return fn();
  MEMO = new Map(); MEMO_ST = state; MEMO_TS = state.tasks;
  try { return fn(); } finally { MEMO = MEMO_ST = MEMO_TS = null; }
}
function memo(k, make){
  if (!MEMO) return make();
  if (MEMO_ST !== state || MEMO_TS !== state.tasks) { MEMO.clear(); MEMO_ST = state; MEMO_TS = state.tasks; }
  if (MEMO.has(k)) return MEMO.get(k);
  const v = make(); if (MEMO) MEMO.set(k, v); return v;
}
// The same for something worked out from an object itself (a course, or a copy of one with something changed in it)
const memoFor = (k, obj, make) => { const m = memo(k, () => new Map()); if (!m.has(obj)) m.set(obj, make()); return m.get(obj); };
// (always a list of the caller's own: some sort or add to it)
const allTasks = () => MEMO ? memo("all", () => Object.values(state.tasks)).slice() : Object.values(state.tasks);
const tasksArr = () => MEMO ? memo("live", () => allTasks().filter(t => !isArchived(t))).slice() : allTasks().filter(t => !isArchived(t));
// The tasks whose prepFor, breakdownOf or courseId is this id
function tasksBy(key, id){
  if (!MEMO) return allTasks().filter(t => t[key] === id);
  const m = memo("by:" + key, () => { const o = new Map(); allTasks().forEach(t => { const l = o.get(t[key]); if (l) l.push(t); else o.set(t[key], [t]); }); return o; }), l = m.get(id);
  return l ? l.slice() : [];
}
// Courses keep the order you dragged them into (order), then the order they were added
const courseOrd = c => typeof c.order === "number" ? c.order : 1e15 + (c.created || 0);
// c.gen: the hidden "General" record that holds concept maps with no course; it is never listed as a course
const allCourses = () => Object.values(state.courses).filter(c => c && !c.gen).sort((a, b) => (courseOrd(a) - courseOrd(b)) || String(a.name).localeCompare(String(b.name)));
// The courses you're taking now: not archived from a past term, not dropped
const coursesArr = () => allCourses().filter(c => !c.archived && !c.dropped);
// Dropped this term and not archived yet (they're listed apart, as Dropped (W))
const droppedCourses = () => allCourses().filter(c => !c.archived && c.dropped);
const courseOf = id => id ? state.courses[id] : null;
const colorOf = id => { const c = courseOf(id); return c ? c.color : "#8A94A6"; };
/* Course colours in small labels: the course's own hue, deepened (or lifted, on dark) only as far as it takes to read at
   4.5:1 (ensureContrast, 01-style-shop.js), so most colours are left exactly as they are. courseSolid is a fill for white text */
const courseInk = (hex, bgs) => { try { return ensureContrast(hex, bgs, 4.6); } catch (e) { return hex; } };
const courseSolid = hex => courseInk(hex, ["#FFFFFF"]);
const hexBlend = (a, b, f) => { try { return mixHex(a, b, f); } catch (e) { return a; } };
// the theme's own colours as drawn (hex), for working out what a label sits on; read at most once a second
let themeHexAt = 0, themeHexMemo = {};
const themeHex = (k, dflt) => {
  const now = Date.now(); if (now - themeHexAt > 1000) { themeHexAt = now; themeHexMemo = {}; }
  if (!(k in themeHexMemo)) { let v = ""; try { v = getComputedStyle(document.documentElement).getPropertyValue("--" + k).trim(); } catch (e) {} themeHexMemo[k] = /^#[0-9a-f]{6}$/i.test(v) ? v : dflt; }
  return themeHexMemo[k];
};
const courseLabel = c => c.code || c.name || "Untitled Course";
// A course code from a school site (UBC puts the campus after the subject, "BIOL_V 121" or "BIOL_O 116": that's BIOL 121)
const COURSE_CODE_RX = /\b([A-Za-z]{2,6})(?:_[VO](?=[\s_-]?\d))?[\s_-]?(\d{2,4}[A-Za-z]?)\b/;
const cleanCourseCode = (raw, name) => {
  for (const s of [raw, name]) { const m = String(s || "").match(COURSE_CODE_RX); if (m) return m[1].toUpperCase() + " " + m[2].toUpperCase(); }
  return "";
};
// A start no further back than a year before the due date (a missing or broken "created", like 1, would otherwise mean 1970)
const START_SPAN_DAYS = 365, CREATED_MIN = Date.UTC(2000, 0, 1);
function startOf(t){
  if (MILESTONE(t.type) && t.due) return t.due;
  const made = Number(t.created) > CREATED_MIN ? iso(new Date(Number(t.created))) : "";
  let s = t.start || made || t.due;
  if (t.due && (!s || s > t.due)) s = t.due;
  if (t.due && s && s < addDays(t.due, -START_SPAN_DAYS)) s = addDays(t.due, -START_SPAN_DAYS);
  return s;
}
/* Exam readiness: measured first, your own feeling second.
   Feeling ready is a poor guide on its own: material you've read feels learned even when you can't recall it (illusions of
   competence). So readiness comes from what you can actually do: your exam prep plan's sessions, cards and quizzes when there
   is a plan, otherwise your flashcards for the course (cards never studied count as not known), recent practice quizzes, and
   the automatic AI's read of both. The Preparedness slider (how ready you feel) only fills in while there is little evidence,
   and when the two disagree by 20 points or more, the gap is shown: noticing it is how you learn to judge yourself better. */
const XR_GAP = 20, XR_FULL = 30, XR_DAYS = 30;
/* Which flashcards count toward one exam's readiness, so Midterm 1 and the Final don't share one number:
   1. the decks you linked to the exam, if you did
   2. (a prep plan's topics are used by the plan itself, see examReadiness)
   3. automatic: the exam's topics, from its title, its notes (where school-site instructions land) and course announcements
      that mention it, matched to deck names and card text, including chapter, unit and week numbers ("Chapters 4-6")
   4. the cards added since the course's previous exam, unless this one is a final or cumulative
   5. otherwise the whole course, as before */
const XR_STOP = new Set("about after again also bring calculator cards class closed cover covers covered exam exams final finals from have held in-class including lecture lectures material materials midterm midterms note notes online open page pages paper pencil please quiz quizzes review room section sections study test tests that their there these this time topic topics will with what when where which your chapter chapters unit units week weeks module modules part parts book textbook slides questions question answer answers multiple choice short long take taken home person minutes hour hours worth grade percent points".split(" "));
const xrStem = w => w.length > 5 && /ies$/.test(w) ? w.slice(0, -3) + "y" : w.length > 5 && /(sses|ches|shes|xes)$/.test(w) ? w.slice(0, -2) : w.length > 4 && /s$/.test(w) && !/(ss|us|is)$/.test(w) ? w.slice(0, -1) : w.length > 6 && /ing$/.test(w) ? w.slice(0, -3) : w.length > 5 && /ed$/.test(w) ? w.slice(0, -2) : w;
// (the same card texts are read again for every exam on every redraw, so each text's words are kept; callers only read them)
const XR_WORDS = new Map();
const xrWords = txt => {
  const s = String(txt || ""); let w = XR_WORDS.get(s);
  if (!w) { w = s.toLowerCase().replace(/<[^>]*>/g, " ").split(/[^a-z\u00c0-\u024f]+/).filter(x => x.length >= 4 && !XR_STOP.has(x)).map(xrStem); if (XR_WORDS.size > 20000) XR_WORDS.clear(); XR_WORDS.set(s, w); }
  return w;
};
// Chapter, unit, module, week and lecture numbers named in a text: {kind: Set of numbers}
function xrNums(txt){
  const out = {}, re = /\b(ch(?:apter)?s?|units?|modules?|weeks?|lectures?|lessons?)\.?\s*((?:\d{1,2}\s*(?:-|–|to|,|&|and)?\s*)+)/gi;
  let m; while ((m = re.exec(String(txt || "")))) {
    const k = m[1].toLowerCase().replace(/^ch.*/, "ch").replace(/s$/, ""), set = out[k] || (out[k] = new Set());
    const parts = m[2].replace(/–|to/g, "-").split(/,|&|and/);
    parts.forEach(p => { const r = p.split("-").map(x => parseInt(x, 10)).filter(n => n >= 0 && n < 100); if (r.length === 2 && r[1] >= r[0] && r[1] - r[0] < 30) { for (let i = r[0]; i <= r[1]; i++) set.add(i); } else if (r.length) set.add(r[0]); });
  }
  return out;
}
const xrNumHit = (nums, txt) => { const t = xrNums(txt); return Object.keys(t).some(k => nums[k] && [...t[k]].some(n => nums[k].has(n))); };
// When a card was made: card ids start with the time they were created
const cardBorn = c => { const n = parseInt(String(c.id || "").slice(0, 8), 36); return n > 1.4e12 && n < Date.now() + 864e5 ? n : 0; };
// ("Not cumulative", "non-cumulative", "isn't comprehensive" says it isn't, even on a final)
const isCumulative = ex => { const s = (ex.title || "") + " " + (ex.notes || ""); return !/\b(?:not|non|never|isn['’]?t|won['’]?t)[\s-]*(?:(?:going to )?be\s+)?(?:a\s+|fully\s+)?(?:cumulative|comprehensive)\b/i.test(s) && /\b(final|cumulative|comprehensive)\b/i.test(s); };
let XE_CACHE = {k: "", m: {}};
// The words of a practice quiz (its title, what it was made from, and its questions), to match it to an exam's topics
const quizText = qz => [qz.title, ...(qz.sources || []), ...(qz.questions || []).map(q => Object.values(q || {}).filter(v => typeof v === "string").join(" "))].join(" ");
// The results of a set of quizzes, newest first: [{at, score, total}]
const quizResults = list => list.flatMap(qz => (qz.results || []).filter(r => r && Number(r.total) > 0 && Number(r.at) > 0).map(r => r.qz ? r : Object.assign({qz: qz.id}, r)));
// What the AI's deck choice for an exam was based on: the course's decks and the exam's instructions (a change in either retires it)
const xrAiSig = ex => decksArr().filter(d => d.courseId && d.courseId === ex.courseId).map(d => d.id).sort().join(",") + "|" + String(ex.notes || "").length;
const xrAiDecks = ex => { const a = ex.aiDecks; return a && Array.isArray(a.ids) && a.ids.length && typeof autoPlanOn === "function" && autoPlanOn() && Date.now() - (Number(a.at) || 0) < 21 * 864e5 && a.sig === xrAiSig(ex) ? a.ids : null; };
function examEvidence(ex){
  const k = todayISO() + "|" + (state.updated || 0);
  if (XE_CACHE.k !== k) XE_CACHE = {k, m: {}};
  const aiIds = xrAiDecks(ex), ck = ex.id + "|" + (ex.readyDecks || []).join(",") + "|" + JSON.stringify(ex.readyCards || "") + "|" + (ex.notes || "").length + "|" + ex.title + "|" + ex.courseId + "|" + (aiIds || []).join(",") + "|" + (ex.readySkip || []).join(",");
  if (ex.id && XE_CACHE.m[ck]) return XE_CACHE.m[ck];
  const live = c => !c.draft && !c.suspended, alive = Object.values(state.decks || {}).filter(d => d && !d.archived);
  // (a deck unticked in Counts Toward isn't picked automatically)
  const skip = new Set(ex.readySkip || []), auto = alive.filter(d => !skip.has(d.id));
  const all = auto.filter(d => !isQuizHolder(d)), course = all.filter(d => ex.courseId && d.courseId === ex.courseId);
  // Quizzes not made from flashcards (from slides, notes, a file or your own questions) live on their own, by course
  const holders = auto.filter(d => isQuizHolder(d)), courseQz = holders.filter(d => ex.courseId && d.courseId === ex.courseId).flatMap(d => (d.aiQuizzes || []).map(qz => Object.assign({deck: d}, qz)));
  // a flashcard deck's quiz history covers its own quizzes (made from its cards or saved in it)
  const deckRes = ds => ds.flatMap(d => (d.quizzes || []).filter(r => r && Number(r.total) > 0 && Number(r.at) > 0));
  let out = null;
  const linked = (ex.readyDecks || []).map(id => alive.find(d => d.id === id)).filter(Boolean);
  if (linked.length) {
    // a picked deck counts in full, or only the cards picked from it (readyCards: deck id → card ids)
    const rc = ex.readyCards && typeof ex.readyCards === "object" ? ex.readyCards : {};
    const cardsOf = d => { const ids = Array.isArray(rc[d.id]) ? new Set(rc[d.id]) : null; return d.cards.filter(live).filter(c => !ids || ids.has(c.id)); };
    const ds = linked.filter(d => !isQuizHolder(d)), qs = linked.filter(d => isQuizHolder(d)).flatMap(d => d.aiQuizzes || []);
    out = {how: "linked", decks: ds, cards: ds.flatMap(cardsOf), quiz: deckRes(ds).concat(quizResults(qs)), quizN: qs.length};
  }
  // Automatic AI's reading of the exam's topics against what each deck holds
  if (!out && aiIds) {
    const pick = aiIds.map(id => auto.find(d => d.id === id)).filter(Boolean), ds = pick.filter(d => !isQuizHolder(d)), qs = pick.filter(d => isQuizHolder(d)).flatMap(d => d.aiQuizzes || []);
    if (pick.length) out = {how: "ai", decks: ds, cards: ds.flatMap(d => d.cards.filter(live)), quiz: deckRes(ds).concat(quizResults(qs)), quizN: qs.length};
  }
  // An exam with no course: its own words are matched against every deck and quiz (a course's decks are the pool otherwise)
  const noCourse = !ex.courseId, pool = noCourse ? all : course, poolQz = noCourse ? holders.flatMap(d => (d.aiQuizzes || []).map(qz => Object.assign({deck: d}, qz))) : courseQz;
  if (!out && (pool.length || poolQz.length)) {
    // the exam's own words: its title, its notes, and announcements in its course that name it
    const name = String(ex.title || "").toLowerCase().replace(/\s+/g, " ").trim();
    let ann = ""; try { if (window.SBANN && name.length >= 4) ann = SBANN.items().filter(n => n.cid === ex.courseId && (n.title + " " + n.text).toLowerCase().includes(name)).map(n => n.title + " " + n.text).join(" "); } catch (e) {}
    const src = [ex.title, ex.notes, ann].join(" "), nums = xrNums(src);
    // the course's cards and quizzes with their words, and how many of them each word is in: the same for each of its exams, so
    // read once while a page is drawn
    const {cards, docs, freq} = memo("evidence|" + (noCourse ? "" : ex.courseId), () => {
      const cs = pool.flatMap(d => d.cards.filter(live).map(c => { const t = c.front + " " + c.back; return {c, d, t, w: xrWords(t)}; })), q = poolQz.map(quizText), f = {};
      const count = ws => new Set(ws).forEach(w => { f[w] = (f[w] || 0) + 1; });
      cs.forEach(x => count(x.w)); q.forEach(t => count(xrWords(t)));
      return {cards: cs, docs: cs.length + q.length, freq: f};
    });
    // words that name topics: not shared by most of the course's cards and quizzes (those say nothing about this exam)
    const terms = new Set(xrWords(src).filter(w => (freq[w] || 0) <= Math.max(1, docs * 0.5)));
    const anyNum = Object.keys(nums).length > 0, textHit = (t, ws) => (anyNum && xrNumHit(nums, t)) || (ws || xrWords(t)).some(w => terms.has(w));
    if (terms.size || anyNum) {
      const deckHit = d => xrNumHit(nums, d.name) || xrWords(d.name).some(w => terms.has(w));
      const dHit = new Map(), inDeck = d => { if (!dHit.has(d)) dHit.set(d, deckHit(d)); return dHit.get(d); };
      const hit = cards.filter(x => inDeck(x.d) || textHit(x.t, x.w));
      const qHit = poolQz.filter(qz => deckHit(qz.deck) || textHit(quizText(qz)));
      // with no course, every deck is in the pool, so a match needn't be a tenth of them, and any matching quiz counts
      const cardsOk = hit.length >= 5 && (noCourse || hit.length >= cards.length * 0.1) && hit.length < cards.length * 0.95, quizOk = qHit.length > 0 && (noCourse || qHit.length < courseQz.length);
      if (cardsOk || ((!cards.length || noCourse) && quizOk)) {
        const nHit = new Map(); hit.forEach(h => nHit.set(h.d, (nHit.get(h.d) || 0) + 1));
        const ds = pool.filter(d => (nHit.get(d) || 0) >= d.cards.filter(live).length * 0.5);
        const runs = a => { const v = [...a].sort((x, y) => x - y), o = []; v.forEach(n => { const l = o[o.length - 1]; if (l && n === l[1] + 1) l[1] = n; else o.push([n, n]); }); return o.map(([x, y]) => x === y ? String(x) : x + "–" + y).join(", "); };
        // "chapters 4-6", "unit 2" for the sheet that explains what Automatic picked
        const label = Object.keys(nums).map(kk => ({ch: "chapter", unit: "unit", module: "module", week: "week", lecture: "lecture", lesson: "lesson"}[kk] || kk) + (nums[kk].size > 1 ? "s " : " ") + runs(nums[kk]));
        out = {how: "topics", decks: ds, cards: hit.map(h => h.c), terms: label.concat([...terms]).slice(0, 8), quiz: deckRes(ds).concat(quizResults(qHit)), quizN: qHit.length};
      }
    }
    // what was made since the course's previous exam (a later exam usually covers the newer material)
    if (!out && !noCourse && !isCumulative(ex)) {
      const prev = Object.values(state.tasks || {}).filter(t => t.id !== ex.id && t.courseId === ex.courseId && MILESTONE(t.type) && !t.prepFor && t.due && t.due < ex.due && (t.type === "Exam" || weightOf(t) >= 10)).sort((a, b) => b.due.localeCompare(a.due))[0];
      if (prev) {
        const since = parse(prev.due).getTime() + 864e5, fresh = cards.filter(({c, d}) => (cardBorn(c) || Number(d.created) || 0) >= since);
        const qFresh = courseQz.filter(qz => (Number(qz.created) || Number(qz.deck.created) || 0) >= since);
        if ((fresh.length >= 5 && fresh.length < cards.length * 0.95) || (!cards.length && qFresh.length && qFresh.length < courseQz.length)) {
          const ds = course.filter(d => (Number(d.created) || 0) >= since);
          out = {how: "since", decks: ds, cards: fresh.map(x => x.c), prev: prev.title, quiz: deckRes(ds).concat(quizResults(qFresh)), quizN: qFresh.length};
        }
      }
    }
    if (!out && !noCourse) out = {how: "course", decks: course, cards: course.flatMap(d => d.cards.filter(live)), quiz: deckRes(course).concat(quizResults(courseQz)), quizN: courseQz.length};
  }
  if (!out) out = {how: "none", decks: [], cards: [], quiz: [], quizN: 0};
  if (ex.id) XE_CACHE.m[ck] = out;
  return out;
}
let XR_CACHE = {k: "", m: {}};
function examReadiness(t){
  if (!t || !MILESTONE(t.type)) return null;
  const today = todayISO(), k = today + "|" + (typeof state !== "undefined" ? state.updated || 0 : 0);
  if (XR_CACHE.k !== k) XR_CACHE = {k, m: {}};
  const ck = [t.id, t.pct, t.pctAt, t.aiPrep && t.aiPrep.at, t.aiDecks && t.aiDecks.at, typeof autoPlanOn === "function" && autoPlanOn(), t.status, t.courseId, (t.readyDecks || []).join(","), JSON.stringify(t.readyCards || ""), (t.notes || "").length].join("|");
  if (t.id && XR_CACHE.m[ck]) return XR_CACHE.m[ck];
  const self = Number(t.pct) > 0 ? Math.max(0, Math.min(100, Math.round(Number(t.pct)))) : null;
  const parts = {}, ws = [];
  let n = 0, nQ = 0, evAt = 0;
  // A prep plan's readiness already weighs its sessions, linked flashcards and quiz scores
  const ps = t.id ? tasksBy("prepFor", t.id) : [];
  const plan = ps.length && t.prep && window.SBPREP ? SBPREP.pct(t) : null;
  if (plan != null) { parts.plan = plan; n += XR_FULL; }
  else {
    const ev = examEvidence(t), decks = ev.decks, cards = ev.cards, seen = cards.filter(c => c.seen > 0).length;
    parts.how = ev.how; parts.prev = ev.prev || "";
    if (cards.length >= 5 && seen >= Math.min(10, cards.length)) { parts.cards = typeof DR !== "undefined" ? DR.deck(cards, today) : null; parts.cardsSeen = seen; parts.cardsAll = cards.length; if (parts.cards != null) { ws.push([parts.cards, 1]); n += seen; cards.forEach(c => { const a = c.seen > 0 && /^\d{4}-\d{2}-\d{2}$/.test(c.last || "") ? new Date(c.last + "T12:00").getTime() : 0; if (a > evAt) evAt = a; }); } }
    const since = Date.now() - XR_DAYS * 864e5;
    // practice quizzes: from the exam's flashcards, and quizzes made from slides, notes or your own questions in its course
    // (a quiz taken again counts once, its first try: a retake mostly shows you remember those questions. A quiz is known by its
    // id; a quiz from a deck's cards, by its deck and day)
    const seenQ = new Set(), firstTry = (ev.quiz || []).slice().sort((a, b) => a.at - b.at).filter(q => {
      const k = q.qz ? "q:" + q.qz : q.deck ? "d:" + q.deck + ":" + new Date(Number(q.at)).toDateString() : "";
      if (!k) return true; if (seenQ.has(k)) return false; seenQ.add(k); return true;
    });
    const qs = firstTry.filter(q => Number(q.at) >= since).sort((a, b) => b.at - a.at).slice(0, 5);
    if (qs.length) { parts.quiz = Math.round(qs.reduce((s2, q) => s2 + Number(q.score) / Number(q.total), 0) / qs.length * 100); parts.quizN = qs.length; ws.push([parts.quiz, 1.5]); qs.forEach(q => { if (Number(q.at) > evAt) evAt = Number(q.at); }); nQ = qs.reduce((s2, q) => s2 + Math.min(12, Math.max(4, Number(q.total) || 6)), 0); n += nQ; }
    const ai = typeof autoPlanOn === "function" && autoPlanOn() && t.status !== "done" && t.aiPrep && autoFresh(t.aiPrep, 4) ? t.aiPrep : null;
    if (ai) { parts.ai = Math.round(Number(ai.pct) || 0); ws.push([parts.ai, 1]); n += 10; if (Number(ai.at) > evAt) evAt = Number(ai.at); }
  }
  const measured = parts.plan != null ? parts.plan : ws.length ? Math.round(ws.reduce((s2, w) => s2 + w[0] * w[1], 0) / ws.reduce((s2, w) => s2 + w[1], 0)) : null;
  const conf = measured == null ? 0 : Math.min(1, n / XR_FULL);
  const pct = measured == null ? self : self == null ? measured : Math.round(conf * measured + (1 - conf) * self);
  const gap = measured != null && self != null && n >= 10 && Math.abs(self - measured) >= XR_GAP ? self - measured : 0;
  const from = measured == null ? (self == null ? "none" : "feel") : conf >= 0.999 || self == null ? "results" : "both";
  // when the evidence was last read (study logged after it is on top of what it shows); unknown if the self-rating has no date
  const at = parts.plan != null || measured == null && self == null ? 0 : self != null && !(Number(t.pctAt) > 0) ? 0 : Math.max(evAt, self != null ? Number(t.pctAt) : 0);
  const rp = {measured, self, parts, nQ}, out = {pct, measured, self, conf, from, gap, parts, n, at, rp, plan: readyForPlan(rp)};
  if (t.id) XR_CACHE.m[ck] = out;
  return out;
}
/* How far readiness moves the study still to plan: the share of the exam's study it counts as done (up to 1), or as missing
   (down to -0.2: a little more study). b is the share that study logged before the evidence would count for on its own.
   The study an exam is given (effortOf) is what a typical student needs, and a typical student isn't starting from nothing: they
   have been to class, and a practice quiz taken cold scores well above zero. So readiness is read against that typical start
   (READY_START), moved up by the study logged (each hour logged is an hour done), and the evidence then pulls that expectation
   toward what it shows, by how much there is to go on, since a score is a noisy reading of what you know:
   - quizzes by their questions (first tries; see examReadiness), flashcards by half the cards studied (they test recall, not
     the exam's problems): weight n / (n + 10), never above 0.9 (a quiz never covers all of an exam)
   - how ready you feel weighs 0.5: it often reflects study the app never saw, but students tend to rate themselves above
     what their marks show (Dunlosky & Rawson 2012)
   For a 9-hour midterm with nothing logged: one 5-question quiz at 5/5 takes about a third off; one 10-question quiz at 9/10,
   about 4 hours; feeling 80% ready, about a third; a deck known well and three quizzes at 85%, two thirds; a quiz at 3/10
   adds a little. Feeling 100% ready is taken as done, unless quizzes or flashcards say under 75%. Study logged after the
   evidence comes off on top of it (examStudyTasks). An Exam Prep plan's readiness is
   its own. Tested against simulated students in DO-THIS-NEXT-REVIEW.md section 8. */
const READY_START = 0.3;
function readyForPlan(r, b){
  b = Math.max(0, Math.min(1, Number(b) || 0));
  if (!r) return b;
  if (r.parts && r.parts.plan != null) return Math.max(b, (r.measured || 0) / 100);
  // (set to 100% is "I'm done preparing", like ticking it off: kept, unless results measured clearly say otherwise)
  if (r.self >= 100 && !(r.measured != null && r.measured < 75)) return 1;
  const p = r.parts || {}, nC = p.cards != null ? Math.min(40, Number(p.cardsSeen) || 0) / 2 : 0, nM = nC + (r.nQ || 0) + (p.ai != null ? 8 : 0);
  const wM = r.measured == null ? 0 : Math.min(0.9, nM / (nM + 10)), wF = r.self == null ? 0 : 0.5;
  if (!(wM + wF > 0)) return b;
  const e = (wM * (r.measured || 0) + wF * (r.self || 0)) / (wM + wF) / 100, W = 1 - (1 - wM) * (1 - wF);
  const R0 = READY_START + (1 - READY_START) * b, read = R0 + W * (e - R0);
  return Math.max(-0.2, Math.min(1, (read - READY_START) / (1 - READY_START)));
}
// What the measured readiness is made of, in words
function readinessSource(r){
  if (!r || !r.parts) return "";
  const p = r.parts, bits = [];
  if (p.plan != null) bits.push("your prep plan's sessions, flashcards and quizzes");
  if (p.cards != null) bits.push(`${p.how === "linked" ? "the flashcards you linked" : p.how === "topics" ? "flashcards on this exam's topics" : p.how === "ai" ? "flashcards the AI matched to this exam" : p.how === "since" ? `flashcards added since ${p.prev}` : "your flashcards for the course"} (${p.cardsSeen} of ${p.cardsAll} studied)`);
  if (p.quiz != null) bits.push(`${p.quizN === 1 ? "a practice quiz" : p.quizN + " practice quizzes"} (${p.quiz}% average)`);
  if (p.ai != null && p.plan == null) bits.push("the AI's read of your study");
  return bits.length > 1 ? bits.slice(0, -1).join(", ") + " and " + bits[bits.length - 1] : bits[0] || "";
}
// The gap between how ready you feel and what your results say, as one sentence (empty when they roughly agree)
function readinessGapText(r){
  if (!r || !r.gap) return "";
  return r.gap > 0 ? `You rate yourself ${r.self}% ready, but your results say about ${r.measured}%. Testing yourself on the cards you miss is the quickest way to close the gap.`
    : `Your results say about ${r.measured}%, more than the ${r.self}% you rate yourself. You may be further along than you think.`;
}
// The different days you studied for an exam before it: focus or logged time on the exam or its study sessions,
// study sessions finished, and flashcard reviews in its course. Spreading study over several days is what makes it stick.
const STUDY_TIME_RX = /^(?:Focus session|Logged time):? (\d+)m/;
function examStudyDays(ex){
  if (!ex || !ex.due) return [];
  const days = new Set(), before = d => d && d < ex.due, dayOfMs = ms => iso(new Date(Number(ms)));
  allTasks().filter(t => t.id === ex.id || t.prepFor === ex.id).forEach(t => {
    (t.history || []).forEach(h => { const m = STUDY_TIME_RX.exec((h && h.text) || ""); if (m && Number(m[1]) >= 5 && Number(h.at) > 0) { const d = dayOfMs(h.at); if (before(d)) days.add(d); } });
    if (t.prepFor && t.status === "done" && Number(t.doneAt) > 0) { const d = dayOfMs(t.doneAt); if (before(d)) days.add(d); }
  });
  if (ex.courseId) Object.values(state.decks || {}).filter(d => d.courseId === ex.courseId && d.rv).forEach(d => Object.keys(d.rv).forEach(k => { if (before(k) && Number(d.rv[k]) >= 5 && k >= addDays(ex.due, -30)) days.add(k); }));
  return [...days].sort();
}
// Studied for it on 3 or more days, starting 5 or more days before
const examSpread = ex => { const ds = examStudyDays(ex); return ds.length >= 3 && ds[0] <= addDays(ex.due, -5); };
function progress(t){
  if (t.breakdownParent) { const k = tasksBy("breakdownOf", t.id); if (k.length) { const d = k.filter(x => x.status === "done").length; return {total: k.length, done: d, frac: t.status === "done" ? 1 : d / k.length, ms: true}; } }
  const total = (t.checklist || []).length, done = (t.checklist || []).filter(i => i.done).length;
  if (MILESTONE(t.type)) {
    const ps = t.status === "done" ? [] : tasksBy("prepFor", t.id);
    const pm = ps.reduce((s, x) => s + (Number(x.hours) || 0), 0), dm = ps.filter(x => x.status === "done").reduce((s, x) => s + (Number(x.hours) || 0), 0);
    const ai = autoPlanOn() && t.status !== "done" && t.aiPrep && autoFresh(t.aiPrep, 4) ? t.aiPrep : null;
    const xr = examReadiness(t), sess = pm ? dm / pm : 0;
    // Measured readiness leads; with no evidence at all, how ready you feel (or the share of planned sessions done)
    const frac = t.status === "done" ? 1 : xr && xr.measured != null ? xr.pct / 100 : Math.max((Number(t.pct) || 0) / 100, sess);
    return {total, done, frac, prep: true, plan: ps.length, ai, xr};
  }
  // a paper with a draft in Writing Studio: its words set pct (99-writing-studio.js), and steps added later (a Rubric Check's, say) never
  // take that back, so the larger of the two counts. Without a draft the checklist alone says how far along it is
  const own = (Number(t.pct) || 0) / 100, draft = total > 0 && t.status !== "done" && !!(t.ws && t.ws.draft && t.ws.draft.t) && own > done / total;
  return {total, done, frac: draft ? own : total ? done / total : (t.status === "done" ? 1 : own), draft};
}
function hoursLeft(t){
  if (!isNum(t.hours) || t.status === "done" || MILESTONE(t.type)) return 0;
  if (bdHasKids(t)) return 0.25;
  return Number(t.hours) * (1 - progress(t).frac);
}
const inFilter = t => ui.filter === "all" || t.courseId === ui.filter;
const inFilterCourse = id => ui.filter === "all" || id === ui.filter;
function matchesQ(t){
  const q = ui.q.trim().toLowerCase();
  if (!q) return true;
  const c = courseOf(t.courseId);
  const hay = [t.title, t.notes, t.type, c && c.name, c && c.code, ...(t.checklist || []).map(i => i.text)].join(" ").toLowerCase();
  return q.split(/\s+/).every(w => hay.includes(w));
}
const visibleTasks = () => tasksArr().filter(t => inFilter(t) && matchesQ(t));
function sortTasks(a, b){
  if (a.due && b.due && a.due !== b.due) return a.due < b.due ? -1 : 1;
  if (a.due && !b.due) return -1;
  if (!a.due && b.due) return 1;
  if ((a.time || "") !== (b.time || "")) return (a.time || "99") < (b.time || "99") ? -1 : 1;
  const p = {urgent:0, high:1, med:2, low:3};
  return (p[a.priority] ?? 2) - (p[b.priority] ?? 2);
}
function boardOrder(a, b){
  const ao = typeof a.order === "number" ? a.order : Infinity, bo = typeof b.order === "number" ? b.order : Infinity;
  if (ao !== bo) return ao < bo ? -1 : 1;
  return sortTasks(a, b);
}
function relDue(t){
  if (!t.due) return t.dueBad ? "No due date — check the date" : "No due date";
  const n = dayDiff(todayISO(), t.due);
  let s;
  if (n === 0) s = "Due today";
  else if (n === 1) s = "Due tomorrow";
  else if (n < 0 && t.status !== "done") s = n === -1 ? "1 day late" : n < -365 ? "Over a year late" : `${-n} days late`;
  else if (n > 1 && n < 7) s = "Due " + parse(t.due).toLocaleDateString(undefined, {weekday:"long"});
  else s = "Due " + fmtDate(t.due);
  if (t.time) s += ", " + fmtTime(t.time);
  return s;
}
// A row's short due date ("Due Sat", "Due tomorrow", "3 days late"); its tooltip has the whole one
function dueShort(t){
  const n = t.due ? dayDiff(todayISO(), t.due) : 0;
  return !t.due ? "No due date" : n < 0 && t.status !== "done" || n === 0 || n === 1 ? relDue(Object.assign({}, t, {time: ""})) : "Due " + (n > 1 && n < 7 ? parse(t.due).toLocaleDateString(undefined, {weekday: "short"}) : fmtShort(t.due));
}
function dueDate(t){ const d = parse(t.due); if (t.time) { const [h, m] = t.time.split(":").map(Number); d.setHours(h, m); } else d.setHours(23, 59); return d; }
function soonBadge(t){
  if (t.status === "done" || !t.due) return "";
  const h = (dueDate(t) - new Date()) / 36e5;
  if (h < 0) return `<span class="soon late">Late</span>`;
  if (h <= 48) {
    // The word comes from calendar days, not hours left: a Friday 9 AM task seen Wednesday morning is not "tomorrow"
    const n = dayDiff(todayISO(), t.due);
    const label = n <= 0 ? (t.time ? "Due in " + Math.max(1, Math.round(h)) + "h" : "Due today") : h < 24 && t.time ? "Due in " + Math.max(1, Math.round(h)) + "h" : n === 1 ? "Due tomorrow" : "Due " + parse(t.due).toLocaleDateString(undefined, {weekday: "long"});
    return `<span class="soon">${label}</span>`;
  }
  return "";
}
const blockers = t => (t.dependsOn || []).map(id => state.tasks[id]).filter(d => d && d.status !== "done");
function atRisk(t){
  if (t.status === "done" || !t.due) return false;
  const fx = FOCUS && FOCUS.info[t.id];
  if (fx && fx.behind >= 0.5 && fx.dl >= 0) return true;
  // Today's Plan knows the work left and the time before it's due: a 15 minute email due tomorrow, with hours free, isn't at risk
  if (fx && !MILESTONE(t.type) && !fx.dead) return fx.dl >= 0 && fx.own >= 1;
  const d = dayDiff(todayISO(), t.due);
  if (MILESTONE(t.type)) return d >= 0 && d <= 3 && progress(t).frac < 0.5;
  return d >= 0 && d <= 2 && progress(t).frac < 0.5 && (t.status === "todo" || hoursLeft(t) > 2);
}
const filesOfTask = id => MEMO ? (memo("filesByTask", () => { const m = new Map(); Object.values(state.files).forEach(f => new Set(f.taskIds).forEach(t => { const l = m.get(t); if (l) l.push(f); else m.set(t, [f]); })); return m; }).get(id) || []).slice() : Object.values(state.files).filter(f => f.taskIds.includes(id));
function statusBadges(t){
  let h = "";
  const b = blockers(t);
  if (b.length && t.status !== "done") h += `<span class="pill wait" title="Waiting on ${esc(b.map(x => x.title).join(", "))}">Waiting on ${esc(b[0].title)}${b.length > 1 ? " +" + (b.length - 1) : ""}</span>`;
  if (atRisk(t)) h += `<span class="pill risk">At Risk</span>`;
  return h;
}
function shiftPlan(rootId){
  const plan = {};
  const get = id => Object.assign({}, state.tasks[id], plan[id] || {});
  const queue = [rootId]; let guard = 0;
  while (queue.length && guard++ < 300) {
    const pid = queue.shift(), pr = get(pid);
    if (!pr.due) continue;
    tasksArr().filter(x => (x.dependsOn || []).includes(pid) && x.status !== "done").forEach(sx => {
      const cur = get(sx.id); if (!cur.due) return;
      const st = startOf(cur);
      if (st <= pr.due) { const delta = dayDiff(st, addDays(pr.due, 1)); plan[sx.id] = {start: addDays(st, delta), due: addDays(cur.due, delta)}; queue.push(sx.id); }
    });
  }
  return plan;
}
function shiftOffer(rootId){
  const plan = shiftPlan(rootId), ids = Object.keys(plan);
  if (!ids.length) return null;
  return {label: `Shift ${ids.length} dependent task${ids.length === 1 ? "" : "s"}`, fn: () => {
    applyChanges(ids.map(id => ({kind:"task", id, after: Object.assign(clone(state.tasks[id]), plan[id])})), `Shifted ${ids.length} dependent task${ids.length === 1 ? "" : "s"}`);
  }};
}
// High and Urgent are your own marks, so they're a plain outlined chip with a flag: the coloured chip is At Risk, the app's warning
const FLAG_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4h12.5l-3 4.5 3 4.5H5"/></svg>';
const prioBadge = p => `<span class="prio ${esc(p || "med")}">${p === "high" || p === "urgent" ? FLAG_IC : ""}${esc(PRIO[p] || "Medium")}</span>`;
const fmtH = h => (Math.round(h * 10) / 10) + "h";
function nextOrder(status){
  const same = tasksArr().filter(x => x.status === status && typeof x.order === "number");
  return same.length ? Math.max(...same.map(x => x.order)) + 10 : 10;
}
function newTask(fields){
  const due = fields.due || "";
  let start = fields.start || todayISO();
  if (due && start > due) start = due;
  return normTask(Object.assign({id: uid(), created: Date.now(), order: nextOrder(fields.status || "todo")}, fields, {start}));
}
// The toast element itself, kept here: it can be inside a pop-up while it shows, and a pop-up that is removed
// (close() then remove(), before its close event runs) would otherwise take it off the page
const TOAST_EL = document.getElementById("toast");
const toastEl = () => { if (!TOAST_EL.isConnected) document.body.appendChild(TOAST_EL); return TOAST_EL; };
const toastPart = id => TOAST_EL.querySelector("#" + id);
try { new MutationObserver(() => { if (!TOAST_EL.isConnected) document.body.appendChild(TOAST_EL); if (PILLS.size) pillRehost(); }).observe(document.body, {childList: true, subtree: true}); } catch (e) {}
let toastT, toastUndoFn = null, toastExtraFn = null, toastExtra2Fn = null, toastExtra3Fn = null, toastMs = 0, toastErr = false, toastAt = 0, toastView = null;
// Long enough to read (about 15 characters a second), longer with a button to press
const toastLen = (msg, undoFn, n) => Math.max(n ? 9000 : undoFn ? 8000 : 2600, Math.min(12000, 1500 + String(msg || "").length * 65));
// extra is one {label, fn} or a list of up to two. opts.error: stays until dismissed and is announced at once. opts.close: a ✕ to dismiss it (an error always has one).
// opts.view: the toast (and its buttons) goes away when the page changes, for buttons that only make sense on this page
const toastViewKey = () => { try { return ui.tab + "|" + (ui.courseId || ""); } catch (e) { return ""; } };
let toastSeq = 0, toastWaiting = false;
function toastHide(){ clearTimeout(toastT); ++toastSeq; toastWaiting = false; const t = toastEl(); if (t) t.classList.remove("show", "toast-err"); toastErr = false; toastUndoFn = null; toastExtraFn = null; toastExtra2Fn = null; toastExtra3Fn = null; toastView = null; }
// The top-most open modal (focus is kept inside it), so a toast is never hidden behind a pop-up
function toastHost(){
  let ms = []; try { ms = [...document.querySelectorAll("dialog[open]")].filter(d => d.matches(":modal")); } catch (e) { try { if (dlg.open) ms = [dlg]; } catch (x) {} }
  const a = document.activeElement;
  return ms.filter(d => d.isConnected && d.contains(a)).pop() || ms.filter(d => d.isConnected).pop() || document.body;
}
/* The small notices at the bottom of the screen (Syncing…, an AI download's progress) share this, so none of them flashes:
   one that would be up for under a third of a second shows nothing, one that's shown stays up at least a second, and a hide
   followed at once by a show (one sync right after another, the next step of a download) leaves it up instead of flickering.
   done() runs once it has faded out (to remove it). */
const PILLS = new Set();
function pillSet(el, on, done){
  PILLS.add(el);
  const s = el._pill || (el._pill = {});
  clearTimeout(s.t);
  if (on) {
    if (el.classList.contains("show")) return;
    s.t = setTimeout(() => {
      const h = toastHost(); if (el.parentNode !== h) h.appendChild(el);
      void el.offsetWidth;   // drawn once without .show, so it fades in rather than popping up
      el.classList.add("show"); s.at = Date.now();
    }, 300);
  } else if (el.classList.contains("show")) {
    s.t = setTimeout(() => {
      el.classList.remove("show");
      if (done) s.t = setTimeout(() => { if (!el.classList.contains("show")) { PILLS.delete(el); done(); } }, 400);
    }, Math.max(350, 1200 - (Date.now() - (s.at || 0))));
  } else { PILLS.delete(el); if (done) done(); }
}
// a pill that's up stays where it can be seen: a sheet that closes, or is redrawn whole, would take it along, so it goes back to
// the pop-up under it or the page
function pillRehost(){
  PILLS.forEach(el => { if (!el.classList.contains("show")) return; const p = el.parentNode; if (p === document.body || (p && p.isConnected && p.open)) return; toastHost().appendChild(el); });
}
// "Syncing…" at the bottom of the screen for as long as a school site sync runs (its three dots pulse); nested syncs share it
let syncPillN = 0;
function syncPill(on){
  syncPillN = Math.max(0, syncPillN + (on ? 1 : -1));
  let el = document.getElementById("syncPill");
  if (!el) { el = document.createElement("div"); el.id = "syncPill"; el.className = "toast sync-pill"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite"); el.innerHTML = `Syncing<span class="sp-dots" aria-hidden="true"><i></i><i></i><i></i></span>`; }
  pillSet(el, !!syncPillN);
}
/* Unhappy moments: an error message, or a free-plan limit, offers "Tell Us" (the feedback form, with the message filled in), so a
   student who's stuck reaches the person who makes the app, and the App Store review prompt stays quiet for a while (99-review-ask.js) */
function tellUs(about, cat){
  const go = () => { try { if (window.SBFEEDBACK) SBFEEDBACK.open({cat: cat || "bug", msg: about ? `About “${String(about).slice(0, 300)}”: ` : ""}); } catch (e) {} };
  try { if (dlg.open) { dlg.close(); setTimeout(go, 40); return; } } catch (e) {}
  go();
}
const tellUsBtn = (about, cat) => ({label: "Tell Us", fn: () => tellUs(about, cat)});
// keep the review prompt away for a few days after a limit, a paywall or the end of the free weeks
function reviewQuiet(days){
  try { const k = "studyboard:reviewQuietUntil", until = Date.now() + days * 864e5; if (until > (Number(localStorage.getItem(k)) || 0)) localStorage.setItem(k, String(until)); } catch (e) {}
}
function toast(msg, undoFn, extra, opts){
  // an error message with a free button slot offers Tell Us (not the feedback form's own messages, and not offline errors)
  if (opts && opts.error && !opts.noTell && [].concat(extra || []).filter(Boolean).length < 2 && window.SBFEEDBACK && !(typeof navigator !== "undefined" && navigator.onLine === false)) extra = [].concat(extra || []).filter(Boolean).concat([tellUsBtn(msg, "bug")]);
  const t = toastEl(), b = toastPart("toastUndo"), x = toastPart("toastExtra"), more = extra ? [].concat(extra).filter(Boolean) : [], err = !!(opts && opts.error);
  let xx = toastPart("toastX");
  if (!xx) { xx = document.createElement("button"); xx.id = "toastX"; xx.type = "button"; xx.className = "toast-x"; xx.setAttribute("aria-label", "Dismiss"); t.appendChild(xx); xx.addEventListener("click", toastHide); }
  // a long message with buttons (or two buttons) reads across the whole notice, the buttons in a row under it: side by side,
  // the message was squeezed into a narrow column with the buttons alone beside it
  const nBtn = more.length + (undoFn ? 1 : 0);
  t.classList.toggle("toast-stack", nBtn >= 2 || (nBtn >= 1 && String(msg || "").length > 60));
  t.setAttribute("role", err ? "alert" : "status"); t.classList.toggle("toast-err", err); t.classList.toggle("toast-done", !err && !!(opts && opts.done)); xx.hidden = !(err || (opts && opts.close)); toastErr = err;
  toastPart("toastMsg").textContent = SPELL.fix(msg);
  toastUndoFn = undoFn || null;
  b.hidden = !undoFn;
  toastExtraFn = more[0] ? more[0].fn : null;
  x.hidden = !more[0]; if (more[0]) x.textContent = more[0].label;
  let x2 = toastPart("toastExtra2");
  if (more[1] && !x2) { x2 = document.createElement("button"); x2.id = "toastExtra2"; x.after(x2); x2.addEventListener("click", () => { const f = toastExtra2Fn; toastExtra2Fn = null; t.classList.remove("show"); if (f) f(); }); }
  toastExtra2Fn = more[1] ? more[1].fn : null;
  if (x2) { x2.hidden = !more[1]; if (more[1]) x2.textContent = more[1].label; }
  // a third choice (a lecture mark's kind: Exam Hint, Confusing or Assignment)
  let x3 = toastPart("toastExtra3");
  if (more[2] && !x3 && x2) { x3 = document.createElement("button"); x3.id = "toastExtra3"; x3.className = x2.className; x2.after(x3); x3.addEventListener("click", () => { const f = toastExtra3Fn; toastExtra3Fn = null; t.classList.remove("show"); if (f) f(); }); }
  toastExtra3Fn = more[2] ? more[2].fn : null;
  if (x3) { x3.hidden = !more[2]; if (more[2]) x3.textContent = more[2].label; }
  toastView = opts && opts.view ? toastViewKey() : null;
  // one that's up somewhere else (the page, while this one belongs in a pop-up) fades in at its new place instead of jumping there
  const host = toastHost(); toastShowIn(host, t.classList.contains("show") && t.parentNode !== host);
  toastMs = toastLen(msg, undoFn, more.length); toastAt = Date.now();
  if (err || t.contains(document.activeElement)) clearTimeout(toastT); else toastTimer(toastMs);
  toastMeasure();
  // the companion's bubble gives way to it (98-companion.js)
  try { document.dispatchEvent(new Event("sb-toast")); } catch (e) {}
}
function toastTimer(ms){
  clearTimeout(toastT);
  toastT = setTimeout(() => { ++toastSeq; toastWaiting = false; toastEl().classList.remove("show"); toastUndoFn = null; toastExtraFn = null; toastExtra2Fn = null; toastExtra3Fn = null; }, ms);
}
// Shows the toast in host. A pop-up still moving into place (its entrance animation) carries the toast with it, so it would show
// in the wrong spot and then jump: it waits until the pop-up has settled. fade: it was already up somewhere else and has moved,
// so it fades in where it is now rather than jumping there
function toastShowIn(host, fade){
  const t = TOAST_EL;
  if (t.parentNode !== host) host.appendChild(t);
  const moving = host !== document.body && host.getAnimations ? host.getAnimations().filter(a => a.playState !== "finished" && a.playState !== "idle") : [];
  const seq = ++toastSeq;
  if (moving.length) {
    toastWaiting = true; t.classList.remove("show");
    Promise.all(moving.map(a => a.finished.catch(() => {}))).then(() => { if (seq === toastSeq && t.parentNode === host && host.isConnected) { toastWaiting = false; t.classList.add("show"); toastMeasure(); } });
  } else {
    toastWaiting = false; t.classList.add("show");
    if (fade) { try { if (!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) t.animate([{opacity: 0}, {opacity: 1}], {duration: 180, easing: "ease-out"}); } catch (e) {} }
  }
}
const toastMeasure = () => { try { const h = TOAST_EL.offsetHeight + "px", st = document.documentElement.style; if (st.getPropertyValue("--toast-h") !== h) st.setProperty("--toast-h", h); } catch (e) {} };
/* A pop-up closing puts a toast that's up in it back where it can be seen (the pop-up under it, or the page) before the screen is
   next drawn. It used to vanish with the sheet until the close event came a moment later, then pop back up somewhere else.
   Esc and form buttons close a sheet without close(), so this watches the open attribute itself. (A sheet opening over a toast
   leaves it where it is: moved into the sheet it would sit over the sheet's own buttons) */
function toastRehost(){
  const t = TOAST_EL;
  pillRehost();
  const p = t.parentNode, stale = p !== document.body && !(p && p.isConnected && p.open);
  if (!stale) return;
  if (!(t.classList.contains("show") || toastWaiting)) { document.body.appendChild(t); return; }
  toastShowIn(toastHost(), true); toastMeasure();
}
try { new MutationObserver(recs => { if (recs.some(r => r.target.tagName === "DIALOG")) toastRehost(); }).observe(document.body, {attributes: true, attributeFilter: ["open"], subtree: true}); } catch (e) {}
/* Haptics: one small vocabulary for the whole app, on phones and tablets only.
   tap (light: a task checked off, a card graded) · tick (a selection snaps: a day, a column) · lift (a drag picks up, a long press)
   drop (something lands) · success (a Focus finished, a plan cleared, a new best) · warning (something deleted) · error (a wrong pair, a failed save)
   The iPhone and Android apps use Apple's and Android's own generators through @capacitor/haptics (iOS's System Haptics switch applies).
   A browser on an Android phone gets a short vibration; Safari on iPhone and computers have nothing to feel, so they stay silent.
   At most one every 120 ms, and only within 1.5 s of the student touching the screen (opts.force for the end of a Focus or a streak day).
   Settings > Haptic Feedback turns it off on this device. */
const HAPTIC_KEY = "studyboard:haptics", HAPTIC_GAP = 120, HAPTIC_INPUT_MS = 1500;
const HAPTIC_WEB = {tap: 10, tick: 6, lift: 18, drop: 10, success: [12, 70, 22], warning: [22, 70, 12], error: [12, 45, 12, 45, 12]};
let hapticAt = 0, hapticInputAt = 0, hapticSel = false;
["pointerdown", "touchstart", "keydown"].forEach(t => document.addEventListener(t, e => { if (e.isTrusted !== false) hapticInputAt = Date.now(); }, {capture: true, passive: true}));
// Capacitor only lists a plugin in Capacitor.Plugins once something registers it, and this page doesn't load the plugin's own
// script, so it's registered here by name (as native-bridge.js does for the app's other plugins). Looking only in Plugins found
// nothing in the real app, and every haptic was silently skipped
// The app has two ways to reach the iPhone's haptics: @capacitor/haptics ("Haptics") and Studyboard's own plugin in
// MainViewController.swift ("StudyboardHaptics", the same calls), which is always built in. Whichever is there is used.
let hapticReg = {};
function hapticNative(){
  try {
    const C = window.Capacitor; if (!C || !(C.isNativePlatform && C.isNativePlatform())) return null;
    for (const name of ["Haptics", "StudyboardHaptics"]) {
      if (C.isPluginAvailable && !C.isPluginAvailable(name)) continue;
      if (C.Plugins && C.Plugins[name]) return C.Plugins[name];
      if (!hapticReg[name] && typeof C.registerPlugin === "function") hapticReg[name] = C.registerPlugin(name);
      if (hapticReg[name]) return hapticReg[name];
    }
    return null;
  } catch (e) { return null; }
}
// a phone or tablet: the iPhone or Android app, or a browser on a touch screen with no mouse
function hapticDevice(){
  try { if (hapticNative()) return true; return !!(window.matchMedia && matchMedia("(pointer: coarse)").matches && !matchMedia("(any-pointer: fine)").matches); } catch (e) { return false; }
}
const hapticOn = () => { try { return localStorage.getItem(HAPTIC_KEY) !== "off"; } catch (e) { return true; } };
function sbHaptic(kind, opts){
  try {
    if (!HAPTIC_WEB[kind] || !hapticOn() || document.hidden || !hapticDevice()) return false;
    const now = Date.now();
    if (now - hapticAt < HAPTIC_GAP) return false;
    if (!(opts && opts.force) && now - hapticInputAt > HAPTIC_INPUT_MS) return false;
    hapticAt = now;
    const H = hapticNative();
    if (H) {
      const done = p => { if (p && p.catch) p.catch(() => {}); };
      if (kind === "tick") { if (!hapticSel && H.selectionStart) { done(H.selectionStart()); hapticSel = true; } done(H.selectionChanged()); }
      else if (kind === "success" || kind === "warning" || kind === "error") done(H.notification({type: kind.toUpperCase()}));
      // a tap or a drop is Apple's LIGHT impact, picking something up MEDIUM
      else done(H.impact({style: kind === "lift" ? "MEDIUM" : "LIGHT"}));
      return true;
    }
    if (navigator.vibrate) { navigator.vibrate(HAPTIC_WEB[kind]); return true; }
  } catch (e) {}
  return false;
}
window.sbHaptic = sbHaptic;
// Settings > Haptic Feedback > Try It: sends one at once and says what happened, so "I feel nothing" can be told apart from a copy
// of the app built without haptics, Safari on an iPhone (no haptics for web pages), or the iPhone's own setting
async function hapticTry(){
  const C = window.Capacitor, app = !!(C && C.isNativePlatform && C.isNativePlatform());
  if (!hapticOn()) return "Haptic Feedback is off. Turn it on above, then try again.";
  if (app) {
    const H = hapticNative();
    if (!H) {
      // what the app can see, for working out why: the plugin listed by the app, and its JavaScript side
      let seen = ""; try { const has = n => C.isPluginAvailable ? (C.isPluginAvailable(n) ? "yes" : "no") : "?"; seen = ` (Haptics: ${has("Haptics")}, StudyboardHaptics: ${has("StudyboardHaptics")}, can register: ${typeof C.registerPlugin === "function" ? "yes" : "no"})`; } catch (e) {}
      if (C.isPluginAvailable && !C.isPluginAvailable("Haptics") && !C.isPluginAvailable("StudyboardHaptics")) return "Neither haptics plugin is built into this copy of the app" + seen + ". On the Mac, run npm run ios:stage and build the app again (MainViewController.swift has Studyboard's own).";
      return "This copy of the app can't reach the iPhone's haptics" + seen + ". Install the newest build (TestFlight, or run it from Xcode) and try again.";
    }
    // a strong one, then the success pattern, so there's no mistaking it
    try { await H.impact({style: "HEAVY"}); await new Promise(r => setTimeout(r, 350)); await H.notification({type: "SUCCESS"}); }
    catch (e) { return "The iPhone didn't take the tap: " + String((e && e.message) || e).slice(0, 120); }
    return "Sent two taps. If you felt nothing, turn on System Haptics in your iPhone's Settings > Sounds & Haptics (Low Power Mode also turns haptics down).";
  }
  if (!navigator.vibrate) return "This browser can't make haptics (Safari on iPhone and iPad can't). The Studyboard app can.";
  navigator.vibrate(HAPTIC_WEB.success);
  return "Sent a tap. If you felt nothing, check your phone's vibration settings.";
}
document.addEventListener("close", e => { const t = toastEl(); if (e.target && (t.parentNode === e.target || !t.isConnected)) document.body.appendChild(t); }, true);
hook("render", () => { if (toastView && toastView !== toastViewKey() && toastEl().classList.contains("show")) toastHide(); });
toastPart("toastUndo").addEventListener("click", () => { const f = toastUndoFn; toastUndoFn = null; toastEl().classList.remove("show"); if (f) { sbHaptic("tap"); f(); } });
toastPart("toastExtra").addEventListener("click", () => { const f = toastExtraFn; toastExtraFn = null; toastEl().classList.remove("show"); if (f) f(); });
// Pointing at a toast with a button, or tabbing into it, holds it open
{ const t = TOAST_EL, acts = () => t.classList.contains("show") && !!(toastUndoFn || toastExtraFn || toastExtra2Fn || toastExtra3Fn), hold = e => { if (acts() && (e.type === "focusin" || Date.now() - toastAt > 700)) clearTimeout(toastT); }, go = () => { if (acts() && !toastErr) toastTimer(Math.max(3000, toastMs / 2)); };
  t.addEventListener("pointerenter", hold); t.addEventListener("pointermove", hold); t.addEventListener("focusin", hold);
  t.addEventListener("pointerleave", () => { if (!t.contains(document.activeElement)) go(); });
  t.addEventListener("focusout", () => setTimeout(() => { if (!t.contains(document.activeElement) && !t.matches(":hover")) go(); }, 0)); }
// Empty pages: two notebook cards and Mochi's sprout, drawn in the theme's colours
// Empty-screen art: Mochi in front of a drawing that fits the screen.
// kind: "board", "today", "duedates", "courses", "quizzes", "files", "notes" or "groups"; anything else gets the stack of pages (Flashcards).
// Buttons under an empty Today's Plan or Due Dates: with no courses yet, syncing the school site comes first
function firstStepBtns(){
  const sync = `<button class="btn primary" data-act="lms-open">Sync School Site</button>`;
  return `<div class="row-actions">${inPreview() ? `<button class="btn primary" data-act="new-task">Add a Task</button>` : coursesArr().length ? `<button class="btn primary" data-act="new-task">Add a Task</button>` : `${sync}<button class="btn small" data-act="new-task">Add a Task</button>`}</div>`;
}
function emptyArt(kind){
  const star = (x, y, r, c) => { const a = +(r * .18).toFixed(2), b = +(r * .82).toFixed(2); return `<path class="${c}" d="M${x} ${y - r}q${a} ${b} ${r} ${r}q-${b} ${a}-${r} ${r}q-${a}-${b}-${r}-${r}q${b}-${a} ${r}-${r}z"/>`; };
  const stars = () => star(172, 32, 7, "es-star") + star(26, 30, 5, "es-star2");
  const tick = (x, y, s) => `<path class="es-tick" d="M${x - s} ${y}l${s * .7} ${s * .7}l${s * 1.3}-${s * 1.4}"/>`;
  const ART = {
    board: () => {
      const col = (x, head, chips, done) => `<rect class="es-card" x="${x}" y="16" width="48" height="96" rx="9"/><rect class="${head}" x="${x + 8}" y="25" width="22" height="6" rx="3"/>` +
        chips.map((y, k) => `<rect class="es-chip" x="${x + 7}" y="${y}" width="34" height="15" rx="4"/>${done ? `<circle class="es-ok" cx="${x + 33}" cy="${y + 7.5}" r="4.6"/>${tick(x + 33, y + 7.8, 2.2)}` : `<rect class="es-line" x="${x + 12}" y="${y + 5.5}" width="${k ? 16 : 20}" height="4" rx="2"/>`}`).join("");
      return col(24, "es-hl2", [38, 58, 78]) + col(76, "es-gold", [38, 58]) + col(128, "es-okf", [38, 58, 78], true);
    },
    courses: () => `<path class="es-hl" d="M42 46l58-28l58 28z"/><circle class="es-dot0" cx="100" cy="35" r="5.5"/><rect class="es-card" x="46" y="46" width="108" height="8" rx="2"/>
      ${[56, 80, 112, 136].map(x => `<rect class="es-card" x="${x}" y="56" width="10" height="50" rx="2"/>`).join("")}<rect class="es-card" x="40" y="104" width="120" height="8" rx="2"/><rect class="es-card" x="34" y="112" width="132" height="8" rx="2"/>
      <path class="es-pole" d="M100 18v-12"/><path class="es-hl2" d="M100 6l14 4l-14 4z"/>${stars()}`,
    quizzes: () => `<rect class="es-card" x="24" y="16" width="78" height="52" rx="14"/><path class="es-card" d="M44 66l-6 14l18-12"/><rect class="es-cardfill" x="40" y="62" width="20" height="5"/><text class="es-txt" x="63" y="56" text-anchor="middle">?</text>
      <rect class="es-hl" x="102" y="40" width="74" height="48" rx="14"/><path class="es-hl" d="M156 86l6 12l-18-12z"/><circle class="es-ok" cx="139" cy="64" r="12"/>${tick(139, 64.5, 5)}${star(172, 22, 6, "es-star")}${star(26, 100, 5, "es-star2")}`,
    files: () => `<path class="es-folder-b" d="M36 40q0-6 6-6h28l8 8h80q6 0 6 6v64q0 6-6 6H42q-6 0-6-6z"/>
      <g transform="rotate(-6 84 50)"><rect class="es-card" x="56" y="22" width="60" height="70" rx="6"/><rect class="es-line" x="64" y="32" width="40" height="4" rx="2"/><rect class="es-line" x="64" y="42" width="32" height="4" rx="2"/></g>
      <g transform="rotate(5 120 50)"><rect class="es-card" x="92" y="20" width="60" height="72" rx="6"/><rect class="es-hl" x="100" y="30" width="30" height="5" rx="2.5"/><rect class="es-line" x="100" y="41" width="42" height="4" rx="2"/></g>
      <path class="es-folder" d="M30 62q0-6 6-6h128q6 0 5 6l-6 50q-1 6-7 6H42q-6 0-7-6z"/>${stars()}`,
    notes: () => `<g transform="rotate(-9 58 52)"><rect class="es-sy" x="30" y="24" width="56" height="56" rx="4"/><rect class="es-sline" x="38" y="40" width="36" height="4" rx="2"/><rect class="es-sline" x="38" y="50" width="28" height="4" rx="2"/></g>
      <g transform="rotate(6 140 50)"><rect class="es-sb" x="112" y="22" width="56" height="56" rx="4"/><rect class="es-sline" x="120" y="38" width="38" height="4" rx="2"/><rect class="es-sline" x="120" y="48" width="26" height="4" rx="2"/></g>
      <g transform="rotate(-2 100 40)"><rect class="es-sp" x="74" y="12" width="52" height="52" rx="4"/><rect class="es-sline" x="82" y="28" width="34" height="4" rx="2"/><rect class="es-sline" x="82" y="38" width="24" height="4" rx="2"/></g>
      <circle class="es-pin" cx="100" cy="16" r="5"/><circle class="es-pinhi" cx="98.5" cy="14.5" r="1.6"/><g transform="rotate(-30 58 26)"><rect class="es-tape" x="46" y="21" width="24" height="9" rx="1.5"/></g>${star(178, 100, 6, "es-star")}`,
    groups: () => `<rect class="es-card" x="22" y="18" width="92" height="50" rx="16"/><path class="es-card" d="M40 66l-6 14l18-12"/><rect class="es-cardfill" x="36" y="62" width="20" height="5"/>${[50, 68, 86].map(x => `<circle class="es-dot" cx="${x}" cy="43" r="5"/>`).join("")}
      <rect class="es-hl" x="96" y="44" width="84" height="44" rx="15"/><path class="es-hl" d="M160 86l6 12l-18-12z"/><rect class="es-band" x="108" y="58" width="52" height="5" rx="2.5"/><rect class="es-band" x="108" y="70" width="36" height="5" rx="2.5"/>
      ${star(170, 28, 7, "es-star")}${star(26, 100, 5, "es-star2")}`,
    today: () => `<rect class="es-card" x="44" y="14" width="112" height="100" rx="12"/>
      ${[30, 52, 74, 96].map(y => `<rect class="es-line" x="54" y="${y}" width="14" height="4" rx="2"/><path class="es-grid" d="M74 ${y + 2}h72"/>`).join("")}
      <rect class="es-hl" x="78" y="26" width="58" height="16" rx="5"/><rect class="es-okf" x="78" y="48" width="44" height="14" rx="5"/><rect class="es-goldsoft" x="78" y="68" width="62" height="16" rx="5"/>
      <circle class="es-clockface" cx="158" cy="28" r="14"/><path class="es-hand" d="M158 20v8l6 4"/>${star(26, 28, 5, "es-star2")}`,
    duedates: () => `<rect class="es-card" x="42" y="20" width="116" height="96" rx="12"/><path class="es-hl2" d="M42 32q0-12 12-12h92q12 0 12 12v10H42z"/>
      ${[66, 88, 112, 134].map(x => `<rect class="es-ring" x="${x - 3}" y="12" width="6" height="16" rx="3"/>`).join("")}
      ${[0, 1, 2].map(r => [0, 1, 2, 3, 4, 5].map(c => { const k = r * 6 + c; return `<rect class="${k === 4 ? "es-acc" : k === 9 ? "es-gold" : k === 13 ? "es-ok" : "es-cell"}" x="${52 + c * 17}" y="${52 + r * 16}" width="12" height="10" rx="3"/>`; }).join("")).join("")}
      <circle class="es-circle" cx="58" cy="57" r="10"/>${star(176, 34, 7, "es-star")}${star(24, 30, 5, "es-star2")}`,
    crunch: () => `<rect class="es-card" x="26" y="10" width="148" height="76" rx="12"/>
      ${[[44, 24, "es-okf"], [66, 16, "es-okf"], [88, 34, "es-goldsoft"], [112, 46, "es-hl2"], [134, 30, "es-goldsoft"], [156, 14, "es-okf"]].map(([x, h, c]) => `<rect class="${c}" x="${x - 7}" y="${76 - h}" width="14" height="${h}" rx="4"/>`).join("")}
      <path class="es-grid" d="M36 77h128"/><circle class="es-hl2" cx="112" cy="20" r="6.5"/><rect class="es-band" x="110.9" y="15.5" width="2.2" height="5.5" rx="1.1"/><circle class="es-band" cx="112" cy="24" r="1.2"/>
      ${star(184, 24, 6, "es-star")}${star(18, 100, 5, "es-star2")}`,
    present: () => `<rect class="es-card" x="30" y="14" width="118" height="74" rx="8"/><rect class="es-hl2" x="42" y="26" width="58" height="8" rx="4"/><rect class="es-line" x="42" y="42" width="80" height="5" rx="2.5"/><rect class="es-line" x="42" y="54" width="64" height="5" rx="2.5"/><rect class="es-okf" x="112" y="56" width="10" height="20" rx="2"/><rect class="es-goldsoft" x="126" y="46" width="10" height="30" rx="2"/>
      <path class="es-pole" d="M89 88v22M74 116l15-6 15 6"/><circle class="es-clockface" cx="160" cy="92" r="18"/><path class="es-hand" d="M160 82v10l7 5"/><rect class="es-band" x="155" y="70" width="10" height="5" rx="2.5"/>${star(26, 26, 6, "es-star")}${star(178, 30, 5, "es-star2")}`,
    maps: () => `<path class="es-link" d="M84 40Q60 40 52 28M84 40Q66 52 54 70M116 40Q140 40 150 26M116 40Q136 52 148 70"/>
      <rect class="es-card" x="18" y="16" width="48" height="22" rx="11"/><rect class="es-line" x="28" y="25" width="28" height="4" rx="2"/>
      <rect class="es-okf" x="22" y="60" width="50" height="22" rx="11"/><rect class="es-band" x="32" y="69" width="30" height="4" rx="2"/>
      <rect class="es-card" x="134" y="14" width="48" height="22" rx="11"/><rect class="es-line" x="144" y="23" width="28" height="4" rx="2"/>
      <rect class="es-goldsoft" x="128" y="60" width="50" height="22" rx="11"/><rect class="es-band" x="138" y="69" width="30" height="4" rx="2"/>
      <rect class="es-hl" x="70" y="27" width="60" height="26" rx="13"/><rect class="es-band" x="84" y="38" width="32" height="5" rx="2.5"/>
      ${star(176, 104, 6, "es-star")}${star(24, 104, 5, "es-star2")}`,
    papers: () => `<g transform="rotate(-4 100 52)"><rect class="es-card" x="62" y="8" width="78" height="92" rx="9"/><rect class="es-hl2" x="72" y="20" width="38" height="7" rx="3.5"/>
      <rect class="es-line" x="72" y="35" width="58" height="4" rx="2"/><rect class="es-line" x="72" y="45" width="50" height="4" rx="2"/><rect class="es-line" x="72" y="55" width="56" height="4" rx="2"/><rect class="es-line" x="72" y="65" width="40" height="4" rx="2"/></g>
      <rect class="es-hl" x="20" y="34" width="46" height="34" rx="11"/><path class="es-hl" d="M54 66l8 12l-18-12z"/><text class="es-q" x="43" y="66" text-anchor="middle">\u201C</text>
      <rect class="es-okf" x="136" y="52" width="48" height="24" rx="12"/><circle class="es-ok" cx="149" cy="64" r="7"/>${tick(149, 64.5, 3)}<rect class="es-band" x="160" y="62" width="16" height="4" rx="2"/>
      ${star(172, 26, 7, "es-star")}${star(28, 104, 5, "es-star2")}`,
    pages: () => `<g transform="rotate(-8 73 78)"><rect class="es-card" x="34" y="30" width="78" height="96" rx="10"/><rect class="es-hl2" x="44" y="46" width="40" height="7" rx="3.5"/><rect class="es-line" x="44" y="62" width="58" height="5" rx="2.5"/><rect class="es-line" x="44" y="74" width="46" height="5" rx="2.5"/><rect class="es-line" x="44" y="86" width="52" height="5" rx="2.5"/></g>
    <g transform="rotate(7 127 70)"><rect class="es-card" x="88" y="22" width="78" height="96" rx="10"/><rect class="es-hl" x="98" y="38" width="44" height="7" rx="3.5"/><rect class="es-line" x="98" y="54" width="58" height="5" rx="2.5"/><rect class="es-line" x="98" y="66" width="50" height="5" rx="2.5"/><rect class="es-line" x="98" y="78" width="54" height="5" rx="2.5"/></g>${stars()}`
  };
  return `<svg class="es-art es-${ART[kind] ? kind : "pages"}" viewBox="0 0 200 140" aria-hidden="true" focusable="false">
    ${(ART[kind] || ART.pages)()}
    <path class="es-stem" d="M100 91v-10"/><path class="es-leaf" d="M100 83q-9-7-14-1q7 5 14 1zM100 83q9-7 14-1q-7 5-14 1z"/>
    <circle class="es-face" cx="100" cy="112" r="22"/><circle class="es-eye" cx="93" cy="111" r="2.2"/><circle class="es-eye" cx="107" cy="111" r="2.2"/><path class="es-smile" d="M96 117q4 3 8 0"/><circle class="es-cheek" cx="88" cy="116" r="3"/><circle class="es-cheek" cx="112" cy="116" r="3"/>
  </svg>`;
}
function safeUrl(u){
  u = String(u || "").trim();
  if (!u) return null;
  if (!/^https?:\/\//i.test(u)) u = "https://" + u;
  try { const x = new URL(u); return (x.protocol === "http:" || x.protocol === "https:") ? x.href : null; } catch(e){ return null; }
}

// The page for a task on the school's learning site (Canvas, Brightspace, Blackboard)
const LMS_NAMES = {bs: "Brightspace", cv: "Canvas", bb: "Blackboard", md: "Moodle", sg: "Schoology", gc: "Google Classroom"};
const LMS_GO = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/></svg>';
const lmsSite = t => { const k = t && Object.keys(LMS_NAMES).find(f => t[f] && t[f].key); return k ? LMS_NAMES[k] : ""; };
// (with the task's document links button after it, when it has any)
function lmsGoBtn(t, cls){
  const docs = t && t.docs && window.SBDOCS ? SBDOCS.rowBtn(t) : "";
  const u = t && t.link ? safeUrl(t.link) : null; if (!u) return docs;
  const where = lmsSite(t) || "the school site";
  return docs + `<button type="button" class="lms-go ${cls || ""}" data-act="lms-go" data-url="${esc(u)}" title="Open in ${esc(where)}" aria-label="Open ${esc(t.title)} in ${esc(where)}">${LMS_GO}</button>`;
}
// A course's home page on the school's site
function lmsCourseLink(c){
  const names = Object.values(LMS_NAMES), l = ((c && c.links) || []).find(x => x && names.includes(x.label) && safeUrl(x.url));
  return l ? {name: l.label, url: safeUrl(l.url)} : null;
}
// Opens in a new tab, or in the computer's own browser in the desktop app
function openOutside(u){ u = safeUrl(u); if (!u) return; try { window.open(u, "_blank", "noopener,noreferrer"); } catch(e) { location.href = u; } }
// In the iPhone and iPad app a school-site link opens in the app's own sign-in for that site (the one Sync uses), so it lands
// on the page itself: the in-app browser doesn't share that sign-in and only showed the school's sign-in page
hook("act", (act, el) => { if (act !== "lms-go") return false; const u = el.dataset.url, L = window.studiosoLms;
  if (L && L.mobile && typeof L.openPage === "function") Promise.resolve(L.openPage(u)).then(ok => { if (!ok) openOutside(u); }, () => openOutside(u)); else openOutside(u);
  return true; });

/* Workload */
function workloadByDay(ts){
  const per = {};
  ts.forEach(t => {
    if (!isNum(t.hours) || !t.due || Number(t.hours) <= 0 || MILESTONE(t.type)) return;
    const s = startOf(t), n = dayDiff(s, t.due) + 1, h = (bdHasKids(t) ? 0.25 : Number(t.hours)) / n;
    for (let i = 0; i < n; i++) { const k = addDays(s, i); per[k] = (per[k] || 0) + h; }
  });
  return per;
}
function weekHours(ts, monday){
  const per = workloadByDay(ts);
  let sum = 0;
  for (let i = 0; i < 7; i++) sum += per[addDays(monday, i)] || 0;
  return sum;
}

/* Shared pieces */
// Course filter as a dropdown
function coursePickHtml(){
  const cs = coursesArr();
  if (!cs.length) return "";
  const on = cs.find(c => c.id === ui.filter);
  return `<label class="cf-pick${on ? " on" : ""}"${on ? ` style="--c:${esc(on.color)}"` : ""}>${on ? `<span class="dot" aria-hidden="true"></span>` : `<span class="dot dot-all" aria-hidden="true" style="--dots:conic-gradient(${cs.slice(0, 6).map((c, i, a) => `${esc(c.color)} ${Math.round(i / a.length * 100)}% ${Math.round((i + 1) / a.length * 100)}%`).join(",")})"></span>`}<span class="cf-l">${esc(on ? courseLabel(on) : "All Courses")}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
    <select data-course-filter aria-label="Filter by course"><option value="all"${on ? "" : " selected"}>All Courses</option>${cs.map(c => `<option value="${esc(c.id)}"${on === c ? " selected" : ""}>${esc(courseLabel(c))}${c.name && courseLabel(c) !== c.name ? ` · ${esc(c.name)}` : ""}</option>`).join("")}</select></label>`;
}
function chipsHtml(right){
  const cs = coursesArr();
  if (!cs.length) return "";
  const on = cs.find(c => c.id === ui.filter);
  return `<div class="chips cf-chips" role="group" aria-label="Filter by course">
    <button class="chip" data-act="filter" data-id="all" aria-pressed="${ui.filter === "all"}">All Courses</button>
    ${cs.map(c => `<button class="chip" style="--c:${esc(c.color)}" data-act="filter" data-id="${esc(c.id)}" aria-pressed="${ui.filter === c.id}"><span class="dot"></span>${esc(courseLabel(c))}</button>`).join("")}
  </div><div class="cf-row">${coursePickHtml()}${right || ""}</div>`;
}
function searchNote(){
  if (!ui.q.trim()) return "";
  if (ui.tab === "files") { const n = filesVisible().length; return `<div class="search-note">${n} file${n === 1 ? "" : "s"} match “${esc(ui.q.trim())}”. <button class="link-btn" data-act="search-clear">Clear Search</button></div>`; }
  const n = visibleTasks().length;
  return `<div class="search-note">${n} task${n === 1 ? "" : "s"} match “${esc(ui.q.trim())}”. <button class="link-btn" data-act="search-clear">Clear Search</button></div>`;
}
function taskRow(t, opts = {}){
  const c = courseOf(t.courseId);
  const late = t.status !== "done" && t.due && t.due < todayISO();
  const meta = [];
  if (c && !opts.hideCourse) meta.push(`<span class="tag">${esc(courseLabel(c))}</span>`);
  meta.push(`<span>${esc(t.type || "Task")}</span>`);
  meta.push(`<span class="${late ? "late" : ""}">${esc(relDue(t))}</span>`);
  if (t.status === "doing") meta.push(`<span class="pill">In Progress</span>`);
  if ((t.priority === "high" || t.priority === "urgent") && t.status !== "done") meta.push(prioBadge(t.priority));
  const sb = statusBadges(t); if (sb) meta.push(sb);
  const p = progress(t);
  if (p.prep && t.status !== "done") { meta.push(`<span>${Math.round(p.frac * 100)}% prepared</span>`); const pl = window.SBPREP ? SBPREP.rowLine(t) : ""; if (pl) meta.push(`<span>${esc(pl)}</span>`); }
  else if (p.ms) meta.push(window.SBBREAK ? SBBREAK.rowMeta(t) : `<span>${p.done}/${p.total} milestones</span>`);
  else if (p.total) meta.push(`<span>${p.done}/${p.total} steps</span>`);
  if (t.breakdownOf && window.SBBREAK) meta.push(SBBREAK.rowMeta(t));
  if (opts.why) meta.push(`<span class="why">${esc(opts.why)}</span>`);
  return `<li class="task ${t.status === "done" ? "is-done" : ""}" style="--c:${esc(colorOf(t.courseId))}">
    <button class="check" data-act="toggle" data-id="${esc(t.id)}" aria-label="${t.status === "done" ? "Mark not complete" : "Mark complete"}: ${esc(t.title)}">${CHECK}</button>
    <button class="task-main" data-act="edit-task" data-id="${esc(t.id)}">
      <span class="task-title">${esc(t.title)}</span>
      <span class="task-meta">${meta.join("")}</span>
    </button>${window.SBBREAK ? SBBREAK.rowBtn(t) : ""}${window.SBPREP ? SBPREP.rowBtn(t) : ""}${lmsGoBtn(t)}</li>`;
}
const taskList = (ts, opts) => `<ul class="tasks">${ts.map(t => taskRow(t, opts)).join("")}</ul>`;
function section(title, ts, cls = "", opts){
  if (!ts.length) return "";
  return `<h2 class="sec ${cls}"><span class="t">${esc(title)}</span><span class="n">${ts.length}</span></h2>${taskList(ts, opts)}`;
}

// A finger held still for ms, then fn (o[key] is the timer, to clear when it lifts). A phone too busy to report the finger lifting in time
// ran this first, so a quick tap picked the card up and was lost: when it comes late, the lift gets a moment to be heard first
function holdTimer(o, ms, fn, key = "timer"){
  const at = performance.now();
  o[key] = setTimeout(() => { if (performance.now() - at > ms + 40) o[key] = setTimeout(fn, 120); else fn(); }, ms);
}
// the header of a study or quiz session: what it is ("Studying", "Quiz") over its name, on the whole width, and under them the progress,
// credits and buttons in one row (the name squeezed into the corner beside them, wrapped after two words, looked like a mistake)
function sessHead(kick, title, meta){
  return `<div class="view-head sess-head"><div class="sess-t"><span class="sess-kick">${esc(kick)}</span><h2>${esc(title)}</h2></div><div class="sess-meta">${meta}</div></div>`;
}
