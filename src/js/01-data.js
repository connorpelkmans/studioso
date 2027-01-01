/* ===== module: 01-data.js: the app's core, dates, the app's state, Recently Deleted and Export My Data ===== */
/* ---------- Dates ---------- */
const pad = n => String(n).padStart(2, "0");
const iso = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse = s => { const [y,m,d] = s.split("-").map(Number); return new Date(y, m-1, d); };
// (asked for once per card in places, so the text is only made again when the day is another one)
let TODAY_N = 0, TODAY_S = "";
const todayISO = () => { const d = new Date(), n = d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate(); if (n !== TODAY_N) { TODAY_S = iso(d); TODAY_N = n; } return TODAY_S; };
const dayDiff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const isDate = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
// A date that really exists (an import can bring 2026-13-45, which the calendar would roll into February, or the year 0001)
const realDate = s => isDate(s) && s >= "1900" && s < "2201" && iso(parse(s)) === s;
const fmtShort = s => parse(s).toLocaleDateString(undefined, {month:"short", day:"numeric"});
const fmtDate = s => parse(s).toLocaleDateString(undefined, {weekday:"short", month:"short", day:"numeric"});
const mondayOf = s => { const d = parse(s); const wd = (d.getDay() + 6) % 7; return addDays(s, -wd); };
function fmtTime(t){ const [h,m] = t.split(":").map(Number); const d = new Date(2001, 0, 15, h, m, 0); return d.toLocaleTimeString(undefined, {hour:"numeric", minute:"2-digit"}); }

/*TRASH-START*/
/* Recently Deleted and Export My Data */
const TB = (() => {
  const DAY = 864e5, KEEP_DAYS = 30, MAX_ENTRIES = 400, MAX_BYTES = 12e6, BULK_AFTER = 40, SYNC_MAX = 1.5e6;
  const KINDS = ["course", "task", "note", "deck", "file", "event", "card", "quiz", "cmap", "bulk"];
  const KIND_TITLE = {course: "Courses", task: "Tasks", note: "Notes", deck: "Flashcard Decks", card: "Flashcards", quiz: "Quizzes", cmap: "Concept Maps", file: "Files", event: "Events", bulk: "Bulk Deletions"};
  const cl = o => o == null ? o : JSON.parse(JSON.stringify(o));
  const sizeOf = o => { try { return JSON.stringify(o).length; } catch (e) { return 0; } };
  const cut = (s, n) => { s = String(s == null ? "" : s).replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  function labelFor(kind, d){
    d = d || {};
    if (kind === "course") return cut(d.name || d.code, 70) || "Course";
    if (kind === "task") return cut(d.title, 70) || "Task";
    // (a first line written as a Markdown heading, "# Lecture 22", is named without its #)
    if (kind === "note") { const l = (String(d.text || "").split("\n").find(x => x.trim()) || "").replace(/^\s*#{1,6}\s+/, ""); return d.wb ? "Whiteboard: " + (cut(l, 60) || "Untitled") : cut(l, 60) || "Empty note"; }
    if (kind === "deck") return cut(d.name, 70) || "Flashcard deck";
    if (kind === "file") return cut(d.name, 70) || "File";
    if (kind === "event") return cut(d.title, 70) || "Event";
    if (kind === "card") return cut(d.front, 60) || "Flashcard";
    if (kind === "quiz") return cut(d.title, 60) || "Quiz";
    if (kind === "cmap") return cut(d.name, 60) || "Concept map";
    return "Item";
  }
  // kept inside something else: cards and quizzes in a deck, a concept map in its course
  const isSub = k => k === "card" || k === "quiz" || k === "cmap";
  function normEntry(e){
    e = Object.assign({id: "", kind: "bulk", label: "", detail: "", deletedAt: 0, items: []}, e && typeof e === "object" ? e : {});
    e.id = String(e.id || ""); if (!KINDS.includes(e.kind)) e.kind = "bulk";
    e.deletedAt = Number(e.deletedAt) || 0;
    e.items = (Array.isArray(e.items) ? e.items : []).filter(i => i && typeof i === "object" && KINDS.includes(i.kind) && i.id && i.data && typeof i.data === "object");
    e.label = cut(e.label, 140) || (e.items[0] ? labelFor(e.items[0].kind, e.items[0].data) : "Deleted item");
    e.detail = cut(e.detail, 200);
    return e;
  }
  const countsText = items => {
    const c = {}; items.forEach(i => { c[i.kind] = (c[i.kind] || 0) + 1; });
    const nm = {course: "course", task: "task", note: "note", deck: "deck", file: "file", event: "event", card: "card", quiz: "quiz", cmap: "concept map"};
    return KINDS.filter(k => c[k] && nm[k]).map(k => plural(c[k], nm[k])).join(", ");
  };
  // a task's due date tells apart the copies of a repeating task ("Vocab Quiz", due Dec 4, Dec 11…)
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const dueText = t => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String((t && t.due) || "")); return m ? `Due ${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}` : ""; };
  function makeEntries(deleted, now, newId, opts){
    opts = opts || {};
    const out = [], used = new Set(), mk = (kind, label, items, detail) => {
      const e = {id: newId(), kind, label, detail: detail || "", deletedAt: now, items: items.map(i => Object.assign({}, i, {data: cl(i.data)}))};
      if (opts.batch) e.batch = opts.batch;
      if (sizeOf(e) > SYNC_MAX) e.local = true;
      out.push(e);
    };
    const left = () => deleted.filter(d => !used.has(d));
    deleted.filter(d => d.kind === "course").forEach(c => {
      const ts = deleted.filter(d => d.kind === "task" && d.data && d.data.courseId === c.id && !used.has(d));
      used.add(c); ts.forEach(t => used.add(t));
      mk("course", labelFor("course", c.data), [c].concat(ts), ts.length ? plural(ts.length, "task") + " moved with it" : "");
    });
    const rest = left();
    if (rest.length > BULK_AFTER) mk("bulk", opts.bulkLabel || `${plural(rest.length, "item")} deleted together`, rest, countsText(rest));
    else rest.forEach(d => {
      if (isSub(d.kind)) return;
      mk(d.kind, labelFor(d.kind, d.data), [d], d.kind === "deck" ? plural((d.data.cards || []).length, "card") : d.kind === "file" ? plural((d.data.revs || []).length, "version") : d.kind === "task" ? dueText(d.data) : "");
    });
    const subs = rest.length > BULK_AFTER ? [] : rest.filter(d => isSub(d.kind));
    const byDeck = new Map(); subs.forEach(s => { const k = s.kind + ":" + (s.parent && s.parent.id); (byDeck.get(k) || byDeck.set(k, []).get(k)).push(s); });
    byDeck.forEach(list => {
      const kind = list[0].kind, dn = (list[0].parent && list[0].parent.name) || (kind === "cmap" ? "a course" : "a deck");
      mk(kind, list.length === 1 ? labelFor(kind, list[0].data) : plural(list.length, kind === "card" ? "flashcard" : kind === "cmap" ? "concept map" : "quiz").replace("quizs", "quizzes") + " from " + dn, list, "From " + dn);
    });
    return out;
  }
  const expiresAt = e => (e.deletedAt || 0) + KEEP_DAYS * DAY;
  const daysLeft = (e, now) => Math.max(0, Math.ceil((expiresAt(e) - now) / DAY));
  function purge(entries, now, caps){
    caps = Object.assign({entries: MAX_ENTRIES, bytes: MAX_BYTES}, caps || {});
    const keep = [], dropped = [];
    const fresh = entries.filter(e => { const ok = e && e.id && e.deletedAt && now < expiresAt(e) && Array.isArray(e.items) && e.items.length; if (!ok) dropped.push(e); return ok; }).sort((a, b) => b.deletedAt - a.deletedAt);
    let bytes = 0;
    fresh.forEach(e => { const s = sizeOf(e); if (keep.length < caps.entries && (bytes + s <= caps.bytes || !keep.length)) { keep.push(e); bytes += s; } else dropped.push(e); });
    return {keep, dropped};
  }
  function superseded(e, exists){
    return !e.items.some(i => isSub(i.kind) ? !exists(i.kind, i.id, i.parent) : !exists(i.kind, i.id));
  }
  function restorePlan(e, ctx, seen){
    seen = seen || new Set([e.id]);
    const changes = [], notes = [], entries = [e.id], idMap = {};
    const items = e.items, have = new Set(items.map(i => i.kind + ":" + i.id));
    const nid = (k, id) => idMap[k + ":" + id] || id;
    items.forEach(i => { if (!isSub(i.kind) && ctx.exists(i.kind, i.id)) { idMap[i.kind + ":" + i.id] = ctx.newId(); notes.push(`${labelFor(i.kind, i.data)} was already in use, so it came back as a copy`); } });
    const parentCourse = d => {
      const cid = d.courseId; if (!cid) return;
      if (have.has("course:" + cid)) { d.courseId = nid("course", cid); return; }
      if (ctx.exists("course", cid)) return;
      const be = ctx.binCourse(cid);
      if (be && seen.has(be.id)) return;   // the course is already on its way back, for something restored just before this
      if (be) {
        seen.add(be.id);
        const p = restorePlan(be, ctx, seen);
        p.changes.forEach(c => changes.push(c)); p.notes.forEach(n => notes.push(n)); p.entries.forEach(x => entries.push(x));
        notes.push("Its course was restored too");
        return;
      }
      d.courseId = ""; notes.push(`${labelFor("task", d)} went to No Course because its course is gone`);
    };
    const decksTouched = {}, coursesTouched = {};
    items.forEach(i => {
      // a concept map goes back into its course (as a copy, if one with its id is there now); a course that's gone: it can't come back alone
      if (i.kind === "cmap") {
        const pid = i.parent && i.parent.id, c = coursesTouched[pid] || (pid && ctx.getCourse && ctx.getCourse(pid) ? cl(ctx.getCourse(pid)) : null);
        if (!c) { notes.push(`${labelFor("cmap", i.data)} couldn't come back: its course is gone. Restore the course first`); return; }
        coursesTouched[pid] = c; c.maps = Array.isArray(c.maps) ? c.maps : [];
        const d = cl(i.data); if (c.maps.some(m => m.id === d.id)) { d.id = ctx.newId(); d.name = (d.name || "Concept map") + " (restored)"; }
        c.maps.push(d); return;
      }
      if (isSub(i.kind)) {
        const pid = i.parent && i.parent.id;
        let deck = decksTouched[pid] || (pid && ctx.getDeck(pid) ? cl(ctx.getDeck(pid)) : null);
        if (!deck) {
          const nd = ctx.newId(); deck = {id: nd, name: "Restored " + (i.kind === "card" ? "cards" : "quizzes"), courseId: "", cards: [], quizzes: [], aiQuizzes: []};
          notes.push("Its deck is gone, so it went into a new deck"); if (pid) decksTouched[pid] = deck; else decksTouched[nd] = deck;
        }
        decksTouched[deck.id] = deck;
        if (i.kind === "card") { const d = cl(i.data); if (deck.cards.some(c => c.id === d.id)) d.id = ctx.newId(); deck.cards.push(d); }
        else { const d = cl(i.data); deck.aiQuizzes = deck.aiQuizzes || []; if (deck.aiQuizzes.some(c => c.id === d.id)) d.id = ctx.newId(); deck.aiQuizzes.push(d); }
        return;
      }
      const d = cl(i.data); d.id = nid(i.kind, i.id);
      if (i.kind === "task" || i.kind === "deck" || i.kind === "file" || i.kind === "note" || i.kind === "event") parentCourse(d);
      if (i.kind === "file" && d.folderId && !ctx.folderOk(d.folderId, d.courseId)) d.folderId = "other";
      if (i.kind === "note" && d.taskId && !ctx.exists("task", d.taskId) && !have.has("task:" + d.taskId)) d.taskId = "";
      changes.push({kind: i.kind, id: d.id, after: d});
    });
    Object.keys(decksTouched).forEach(k => { const d = decksTouched[k]; if (!changes.some(c => c.kind === "deck" && c.id === d.id)) changes.push({kind: "deck", id: d.id, after: d}); });
    Object.keys(coursesTouched).forEach(k => { const c = coursesTouched[k]; changes.push({kind: "course", id: c.id, after: c}); });
    return {changes, notes: [...new Set(notes)], entries: [...new Set(entries)]};
  }

  /* CSV (RFC 4180, UTF-8 with BOM for Excel, formula-injection safe per OWASP) */
  function csvCell(v){
    if (v == null) return "";
    let s = typeof v === "boolean" ? (v ? "true" : "false") : String(v);
    s = s.replace(/\r\n?/g, "\n");
    if (/^[=+\-@\t]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = "'" + s;
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  const csv = (header, rows) => "﻿" + [header].concat(rows).map(r => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
  const isoDay = ms => ms ? new Date(ms).toISOString() : "";
  const nz = v => v == null || v === "" ? "" : v;
  // meeting and repeat days are stored as getDay() numbers (0 = Sunday); people reading the CSV want "Mon/Wed"
  const dayNames = days => (days || []).map(d => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d] || d).join("/");
  const pctOf = t => t && t.mark && Number(t.mark.outOf) > 0 && t.mark.got !== "" && t.mark.got != null && !isNaN(Number(t.mark.got)) ? Math.round(Number(t.mark.got) / Number(t.mark.outOf) * 1000) / 10 : "";
  // a mark's curved score (as the Grades page counts it, 90-grades.js GCURVE): "" when it has no curve
  const curvedOf = t => { const m = t && t.mark, cv = m && m.curve; if (!cv || pctOf(t) === "" || m.pf || m.ex || !(Number(cv.v) >= 0)) return "";
    const g = Number(m.got), out = Number(m.outOf), v = Number(cv.v), x = cv.k === "to" ? v : cv.k === "add" ? g + v : cv.k === "top" && v > 0 && v >= g ? g / v * out : g;
    return Math.round(Math.min(out * 1.5, Math.max(g, x)) * 1e4) / 1e4; };
  const curveWords = cv => !cv ? "" : cv.k === "add" ? `${cv.n} points added to the final grade` : cv.k === "cut" ? `letter cutoffs ${cv.n} points lower` : cv.k === "mean" ? `class average curved to ${cv.to}% (estimate, not counted)` : "";
  const cname = (courses, id) => { const c = courses[id]; return c ? (c.code ? c.code + " " : "") + (c.name || "") : ""; };
  function toCsvFiles(data, want){
    const courses = {}; (data.courses || []).forEach(c => { courses[c.id] = c; });
    const f = {}, w = k => !want || want[k];
    const examOf = {}; (data.tasks || []).forEach(t => { if (t && t.id) examOf[t.id] = t; });
    if (w("tasks")) f["tasks.csv"] = csv(["title", "course", "type", "status", "due_date", "due_time_local", "due_iso_local", "start_date", "hours", "priority", "weight_percent", "score", "out_of", "notes", "link", "completed_at", "milestone_of", "step", "take_home", "prep_for_exam", "topic"],
      (data.tasks || []).map(t => [t.title, cname(courses, t.courseId), t.type, t.status, t.due, t.time || "", t.due ? t.due + (t.time ? "T" + t.time : "") : "", t.start, nz(t.hours), t.priority, nz(t.weight), t.mark ? nz(t.mark.got) : "", t.mark ? nz(t.mark.outOf) : "", t.notes, t.link, t.status === "done" ? isoDay(t.doneAt) : "", t.breakdownOf ? (((data.tasks || []).find(x => x.id === t.breakdownOf) || {}).title || "") : "", t.step || "", (t.type === "Exam" || t.type === "Quiz") && (t.remote === "yes" || t.remote === "no") ? t.remote : "", t.prepFor ? ((examOf[t.prepFor] || {}).title || "") : "", t.topic || ""]));
    if (w("notes")) f["notes.csv"] = csv(["title", "course", "text", "updated_at", "created_at", "archived"],
      (data.notes || []).map(n => [labelFor("note", n), cname(courses, n.courseId), n.text, isoDay(n.updated), isoDay(n.created), !!n.archived]));
    if (w("grades")) {
      const gt = (data.tasks || []).filter(t => t.mark && pctOf(t) !== "");
      // the Grades page's view of the live data: a weight given by a category or shared out, and the current grade it shows
      let V = null; try { V = window.SBGRADES && SBGRADES.exportView && want && want.live ? SBGRADES.exportView() : null; } catch (e) { V = null; }
      // score and percent are the mark as entered; a curved mark also has its curved score and percent (the one the grade counts)
      f["grades.csv"] = csv(["course", "assessment", "type", "weight_percent", "score", "out_of", "percent", "curved_score", "curved_percent", "date"], gt.map(t => { const cg = curvedOf(t);
        return [cname(courses, t.courseId), t.title, t.type, nz(t.weight) !== "" ? t.weight : V && V.w[t.id] != null ? V.w[t.id] : "", t.mark.got, t.mark.outOf, pctOf(t), cg, cg === "" ? "" : Math.round(cg / Number(t.mark.outOf) * 1000) / 10, t.due]; }));
      const by = {}; gt.forEach(t => { (by[t.courseId || ""] = by[t.courseId || ""] || []).push(t); });
      // current_percent is the grade the Grades page shows (with any curve); raw_current_percent leaves the curves out
      f["grades-summary.csv"] = csv(["course", "graded_items", "graded_weight_percent", "current_percent", "raw_current_percent", "curve", "goal_percent"], Object.keys(by).map(cid => {
        const l = by[cid], wt = l.filter(t => Number(t.weight) > 0 && t.xc !== true), tw = wt.reduce((s, t) => s + Number(t.weight), 0);
        const cur = wt.length ? wt.reduce((s, t) => s + pctOf(t) * Number(t.weight), 0) / tw : l.reduce((s, t) => s + pctOf(t), 0) / l.length;
        const g = courses[cid] && courses[cid].grading;
        const live = V && V.cur[cid] != null ? V.cur[cid] : null, raw = V && V.raw && V.raw[cid] != null ? V.raw[cid] : Math.round(cur * 10) / 10;
        return [cname(courses, cid), l.length, tw ? Math.round(tw * 10) / 10 : "", live != null ? live : Math.round(cur * 10) / 10, raw, curveWords(g && g.curve), g ? nz(g.goal) : ""];
      }));
    }
    if (w("decks")) {
      f["flashcards.csv"] = csv(["deck", "course", "front", "back", "source", "box", "due"], (data.decks || []).flatMap(d => (d.cards || []).map(c => [d.name, cname(courses, d.courseId), c.front, c.back, d.source || d.sourceName || c.source || "", c.box, c.due || ""])));
      const q = s => /[\t\n\r"]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      f["flashcards-anki.txt"] = "#separator:tab\n#html:false\n#tags column:3\n" + (data.decks || []).flatMap(d => (d.cards || []).map(c => [q(String(c.front || "").replace(/\r\n?/g, "\n")), q(String(c.back || "").replace(/\r\n?/g, "\n")), String(d.name || "deck").trim().replace(/\s+/g, "_")].join("\t"))).join("\n") + "\n";
    }
    if (w("courses")) f["courses.csv"] = csv(["name", "code", "color", "goal_percent", "pass_percent", "meetings", "tasks"], (data.courses || []).map(c => [c.name, c.code, c.color, c.grading ? nz(c.grading.goal) : "", c.grading ? nz(c.grading.pass) : "",
      (c.meetings || []).map(m => `${m.kind || "Class"} ${dayNames(m.days)} ${m.start || ""}-${m.end || ""}`).join("; "), (data.tasks || []).filter(t => t.courseId === c.id).length]));
    if (w("events")) f["events.csv"] = csv(["title", "course", "date", "end_date", "start_time", "end_time", "all_day", "where", "repeat_days", "repeat_until", "notes"],
      (data.events || []).map(e => [e.title, cname(courses, e.courseId), e.date, e.endDate, e.start, e.end, !!e.allDay, e.where, e.repeat ? dayNames(e.repeat.days) : "", e.repeat ? e.repeat.until || "" : "", e.notes]));
    if (w("sessions")) f["study-sessions.csv"] = csv(["task", "course", "type", "focus_minutes", "status", "due_date"],
      (data.tasks || []).filter(t => Number(t.focusMin) > 0).map(t => [t.title, cname(courses, t.courseId), t.type, Math.round(Number(t.focusMin)), t.status, t.due]));
    return f;
  }
  const README = [
    "Studyboard data export",
    "This is a copy of your own data, kept so you can open it in other apps, keep it, or move it (data portability).",
    "studyboard-export.json holds everything in one file and can be imported back with Settings > Import from a Backup File.",
    "The .csv files open in Excel, Numbers, Google Sheets and similar. They are UTF-8 with a byte order mark and use ISO dates (YYYY-MM-DD).",
    "Cells that start with = + - or @ are prefixed with an apostrophe so a spreadsheet never runs them as formulas.",
    "flashcards-anki.txt is tab separated and can be imported into Anki (File > Import).",
    "In tasks.csv, take_home is yes (an exam or quiz you can take from home) or no (taken in person); blank when it isn't known or the task isn't an exam or quiz.",
    "Never included: AI keys, sign-in tokens or sessions, device ids, or anything from other people's groups."
  ].join("\r\n") + "\r\n";
  /* ZIP (STORE, CRC32) */
  let CT = null;
  function crc32(bytes, crc){
    if (!CT) { CT = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CT[n] = c >>> 0; } }
    let c = crc == null ? 0xFFFFFFFF : crc;
    for (let i = 0; i < bytes.length; i++) c = CT[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return crc == null ? (c ^ 0xFFFFFFFF) >>> 0 : c;
  }
  async function zipBlob(entries, opts){
    opts = opts || {};
    const enc = new TextEncoder(), parts = [], central = [], d = new Date(opts.now || Date.now());
    const dosT = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dosD = (Math.max(1980, d.getFullYear()) - 1980 << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    let off = 0;
    for (let i = 0; i < entries.length; i++) {
      const {name, data} = entries[i], nm = enc.encode(name), b = data instanceof Uint8Array ? data : enc.encode(String(data));
      if (b.length > 0xFFFFFFF0 || off > 0xFFFFFFF0) throw new Error("too big for a zip");
      const crc = crc32(b);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, dosT, true); lh.setUint16(12, dosD, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, b.length, true); lh.setUint32(22, b.length, true); lh.setUint16(26, nm.length, true); lh.setUint16(28, 0, true);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, dosT, true); ch.setUint16(14, dosD, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, b.length, true); ch.setUint32(24, b.length, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
      parts.push(new Uint8Array(lh.buffer), nm, b); central.push(new Uint8Array(ch.buffer), nm);
      off += 30 + nm.length + b.length;
      if (opts.onProgress) opts.onProgress(i + 1, entries.length);
      if (opts.yield) await opts.yield();
    }
    const cdSize = central.reduce((s, x) => s + x.length, 0), ed = new DataView(new ArrayBuffer(22));
    ed.setUint32(0, 0x06054b50, true); ed.setUint16(8, entries.length, true); ed.setUint16(10, entries.length, true); ed.setUint32(12, cdSize, true); ed.setUint32(16, off, true);
    return new Blob(parts.concat(central, [new Uint8Array(ed.buffer)]), {type: "application/zip"});
  }
  function jsonExport(arrays, now, include){
    const out = Object.assign({app: "studyboard"}, arrays);
    out.export = {schema: "studyboard-export", version: 1, exportedAt: new Date(now).toISOString(), includes: include || [],
      counts: {courses: (arrays.courses || []).length, tasks: (arrays.tasks || []).length, notes: (arrays.notes || []).length, decks: (arrays.decks || []).length, cards: (arrays.decks || []).reduce((s, d) => s + (d.cards || []).length, 0), events: (arrays.events || []).length, files: (arrays.files || []).length},
      readme: README.split("\r\n").filter(Boolean)};
    return out;
  }
  return {KEEP_DAYS, DAY, KIND_TITLE, KINDS, labelFor, normEntry, makeEntries, purge, daysLeft, expiresAt, superseded, restorePlan, csvCell, csv, toCsvFiles, README, crc32, zipBlob, jsonExport, sizeOf, isSub, SYNC_MAX};
})();
/*TRASH-END*/

/* ---------- State ---------- */
let state = {courses:{}, tasks:{}, files:{}, notes:{}, decks:{}, events:{}, trash:{}, settings:{capacity:15}, updated:0};
const ui = {tab:"board", courseId:null, q:"", focusOpen:true, showOldDone:false,
  planView: (() => { try { const v = localStorage.getItem("studyboard:planview"); return v === "schedule" || v === "crunch" ? v : "timeline"; } catch(e) { return "timeline"; } })(),
  schMode: (() => { try { return localStorage.getItem("studyboard:schmode") === "month" ? "month" : "week"; } catch(e) { return "week"; } })(),
  tlMode: (() => { try { return localStorage.getItem("studyboard:tlmode") === "calendar" ? "calendar" : "bars"; } catch(e) { return "bars"; } })(),
  tlZoom: (() => { try { const v = localStorage.getItem("studyboard:tlzoom"); return v === "week" || v === "term" ? v : "month"; } catch(e) { return "month"; } })(), tlScroll:null, tlJump:true, calMonth:null, calDay:null,
  groupBy: (() => { try { return localStorage.getItem("coursework:group") || "none"; } catch(e) { return "none"; } })(), fCourse:"all", fFolder:"", fSort:"date"};
// The course filter belongs to the section it was picked in: Board, the plan, Flashcards and the rest each keep their own.
// A course that's since been deleted, archived or dropped counts as All Courses (it isn't among the choices, so nothing would show)
{ const per = {}, key = () => (typeof isPlanTab === "function" && isPlanTab(ui.tab)) ? "plan" : ui.tab;
  Object.defineProperty(ui, "filter", {enumerable: true, configurable: true, get(){ const f = per[key()], c = f && f !== "all" ? state.courses[f] : null; return c && !c.archived && !c.dropped ? f : "all"; }, set(v){ per[key()] = v || "all"; }}); }
const caps = {downloads:null, assets:null};

function normTask(t){
  t = Object.assign({title:"Untitled", courseId:"", type:"Assignment", start:"", due:"", time:"", priority:"med", status:"todo", notes:"", hours:null, checklist:[], pct:0, dependsOn:[], history:[], location:"", link:"", team:"", reading:"", weight:null, difficulty:"med", late:"unknown"}, t);
  if (!DIFF_M[t.difficulty]) t.difficulty = "med";
  if (!LATE_M[t.late]) t.late = "unknown";
  if (t.wrap != null) {
    const w = t.wrap, num = v => isNum(v) && Number(v) >= 0 && Number(v) <= 150 ? Math.round(Number(v)) : null;
    if (!w || typeof w !== "object") delete t.wrap;
    else t.wrap = {at: Number(w.at) > 0 ? Number(w.at) : 0, methods: (Array.isArray(w.methods) ? w.methods : []).filter(k => typeof k === "string" && /^[a-z]{2,12}$/.test(k)).slice(0, 12),
      start: typeof w.start === "string" && /^[a-z]{2,12}$/.test(w.start) ? w.start : "", next: String(w.next || "").replace(/<[^>]*>/g, "").slice(0, 200), felt: num(w.felt), measured: num(w.measured), mark: num(w.mark)};
  }
  if (t.left != null && !(t.left && typeof t.left === "object" && Number(t.left.h) >= 0 && Number(t.left.h) <= 200 && Number(t.left.fm) >= 0)) delete t.left;
  if (t.aiDecks != null && !(t.aiDecks && Array.isArray(t.aiDecks.ids) && typeof t.aiDecks.sig === "string")) delete t.aiDecks;
  else if (t.aiDecks) t.aiDecks.ids = t.aiDecks.ids.filter(x => typeof x === "string" && x.length <= 80).slice(0, 30);
  if (t.readyDecks != null) { if (Array.isArray(t.readyDecks)) t.readyDecks = t.readyDecks.filter(x => typeof x === "string" && x.length <= 80).slice(0, 30); else delete t.readyDecks; }
  // decks Automatic leaves out (unticked in Counts Toward)
  if (t.readySkip != null) { if (Array.isArray(t.readySkip)) t.readySkip = t.readySkip.filter(x => typeof x === "string" && x.length <= 80).slice(0, 30); if (!Array.isArray(t.readySkip) || !t.readySkip.length) delete t.readySkip; }
  // the cards picked from a picked deck (deck id → card ids); a deck with no entry counts in full
  if (t.readyCards != null) {
    if (t.readyCards && typeof t.readyCards === "object" && !Array.isArray(t.readyCards)) {
      const o = {}; Object.keys(t.readyCards).slice(0, 30).forEach(k => { const v = t.readyCards[k]; if (k.length <= 80 && Array.isArray(v)) o[k] = v.filter(x => typeof x === "string" && x.length <= 80).slice(0, 1000); });
      if (Object.keys(o).length) t.readyCards = o; else delete t.readyCards;
    } else delete t.readyCards;
  }
  if (t.readySnap != null) {
    const r = t.readySnap, num = v => isNum(v) && Number(v) >= 0 && Number(v) <= 100 ? Math.round(Number(v)) : null;
    if (!r || typeof r !== "object" || !(Number(r.at) > 0)) delete t.readySnap; else { t.readySnap = {felt: num(r.felt), measured: num(r.measured), at: Number(r.at)}; if (num(r.forecast) != null) t.readySnap.forecast = num(r.forecast); if (isNum(r.shift) && Math.abs(Number(r.shift)) <= 25) t.readySnap.shift = Math.round(Number(r.shift)); }
  }
  // a reading's page count (its time comes from the pages and the course's reading pace when it has no hours of its own)
  if (t.pages !== undefined) { const n = Math.round(Number(t.pages)); if (n >= 1 && n <= 5000) t.pages = n; else delete t.pages; }
  // a reading whose title names its pages ("Read Casebook pp. 135-165" or "Reading 1 (40 pages)", from a syllabus) keeps them as its page count, so the
  // course's reading pace learns from it like a reading typed with its pages
  if (t.pages === undefined && t.type === "Reading" && !(Number(t.hours) > 0)) { const m = /\bp{1,2}\.?\s*(\d{1,4})\s*[-–—]\s*(\d{1,4})\b/i.exec(String(t.title || "")); if (m) { const a = +m[1], b = +m[2]; if (b >= a && b - a < 2000) t.pages = b - a + 1; } else { const n = /\b(\d{1,4})\s*(?:pages|pgs?|pp)\b/i.exec(String(t.title || "")); if (n && +n[1] >= 1) t.pages = +n[1]; } }
  if (t.latePen != null) { const v = Number(t.latePen); if (t.late === "penalty" && isFinite(v) && v > 0) t.latePen = Math.min(100, v); else delete t.latePen; }
  if (t.pins != null) t.pins = normPins(t.pins);
  if (t.pins && !t.pins.length) delete t.pins;
  // Wrap Up Today (01-wrap-up.js): the day this task goes first in Do This Next; dropped once that day is over
  if (t.firstOn != null && (!isDate(t.firstOn) || t.firstOn < addDays(todayISO(), -1))) delete t.firstOn;
  if (!Array.isArray(t.dependsOn)) t.dependsOn = [];
  if (!Array.isArray(t.history)) t.history = [];
  t.pct = Math.max(0, Math.min(100, Number(t.pct) || 0));
  // hours needed can't be negative or not a number (the form's box has no lower limit of its own once typed past)
  if (t.hours !== null && t.hours !== undefined) { const h = Number(t.hours); t.hours = t.hours !== "" && Number.isFinite(h) && h >= 0 ? h : null; }
  if (!STATUS_LABEL[t.status]) t.status = "todo";
  if (!PRIO[t.priority]) t.priority = "med";
  if (!Array.isArray(t.checklist)) t.checklist = [];
  else if (t.checklist.some(x => x == null)) t.checklist = t.checklist.filter(x => x != null);
  if (typeof t.time !== "string") t.time = "";
  // a due date that isn't a real day is kept aside (dueBad) and the task shows "No due date — check the date" until it gets a new one
  if (isDate(t.due) && !realDate(t.due)) { t.dueBad = t.due; t.due = ""; }
  if (!isDate(t.due)) t.due = "";
  if (t.due || typeof t.dueBad !== "string") delete t.dueBad; else t.dueBad = t.dueBad.slice(0, 10);
  if (!realDate(t.start)) t.start = "";
  delete t.earned; delete t.possible;
  // extra credit (its weight is what it can add on top of 100%): only with a weight
  if (t.xc === true && Number(t.weight) > 0) t.xc = true; else delete t.xc;
  if (t.prep != null) t.prep = normPrep(t.prep);
  // the day a prep session was first planned for, kept when it's missed and moved, so the forecast's pace still counts the miss
  if (t.planDue !== undefined && !(t.prepFor && realDate(t.planDue))) delete t.planDue;
  if (t.docs != null) { t.docs = DOCLINK.norm(t.docs); if (!t.docs.length) delete t.docs; }
  ["breakdownOf", "step", "bdKind"].forEach(k => { if (typeof t[k] !== "string" || !t[k]) delete t[k]; });
  if (!isDate(t.bdDue)) delete t.bdDue;
  if (t.breakdownParent) t.breakdownParent = true; else delete t.breakdownParent;
  if (!(Number(t.bdHours) > 0)) delete t.bdHours; else t.bdHours = Number(t.bdHours);
  if (t.remote !== "yes" && t.remote !== "no") { delete t.remote; delete t.remoteSrc; delete t.remoteWhy; delete t.remoteAt; delete t.remoteSig; }
  else {
    if (!["user", "lms", "ai", "rule"].includes(t.remoteSrc)) t.remoteSrc = "rule";
    t.remoteWhy = String(t.remoteWhy || "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim().slice(0, 120);
    t.remoteAt = Number(t.remoteAt) > 0 ? Number(t.remoteAt) : 0;
    t.remoteSig = String(t.remoteSig || "").slice(0, 12);
  }
  return scrubFields(t, ["title", "location", "team", "reading"], t.synced || t.icsUid || t.src ? ["notes"] : []);
}
// Study blocks pinned on Today's Plan (task.pins, from 01-plan-move.js): [{date, s, e}], minutes from that plan day's midnight like the
// planner's slots (past 1440 for a late end of day; {s: 0, e: 0} means "moved off that day"). They sync like any task field.
// A pin is only used on its own day, and is dropped here once that day is over (yesterday is kept: just after midnight it can still be the plan day).
function normPins(p, today){
  if (!Array.isArray(p)) return [];
  const keep = addDays(today || todayISO(), -1), seen = new Set();
  return p.filter(x => x && typeof x === "object" && isDate(x.date) && x.date >= keep && Number.isInteger(x.s) && Number.isInteger(x.e) && x.s >= 0 && x.e <= 2880 && x.e >= x.s && (x.e > x.s || x.s === 0))
    .map(x => ({date: x.date, s: x.s, e: x.e})).filter(x => { const k = x.date + ":" + x.s + ":" + x.e; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.s - b.s).slice(0, 24);
}
// An exam's prep plan settings (task.prep, from the Exam Prep Planner)
function normPrep(p){
  if (!p || typeof p !== "object" || Array.isArray(p)) return null;
  const str = (v, n) => String(v == null ? "" : v).replace(/[<>\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
  const o = {v: 1, topics: [], intensity: Math.max(15, Math.min(300, Math.round(Number(p.intensity)) || 90)), style: [], styleText: str(p.styleText, 200), days: null, rest: !!p.rest, light: p.light !== false, start: isDate(p.start) ? p.start : "",
    ai: p.ai !== false, examDue: isDate(p.examDue) ? p.examDue : "", createdAt: Number(p.createdAt) || 0, updatedAt: Number(p.updatedAt) || 0};
  if (p.archived) o.archived = true;
  // made by hand (97-examprep.js, I'll Make My Own), not spread by the planner
  if (p.manual) o.manual = true;
  // What the last exam reflection changed in this plan (97-examprep.js, lessonFor)
  if (p.lesson && typeof p.lesson === "object" && !Array.isArray(p.lesson)) {
    const L = p.lesson, pc = v => v === null || v === "" || v === undefined || !Number.isFinite(Number(v)) ? null : Math.max(0, Math.min(100, Math.round(Number(v)))), l = {from: str(L.from, 40), title: str(L.title, 120)};
    if (["night", "short", "cram"].includes(L.early)) l.early = L.early;
    if (L.shaky && typeof L.shaky === "object") l.shaky = {felt: pc(L.shaky.felt), mark: pc(L.shaky.mark)};
    if (L.questions && typeof L.questions === "object") l.questions = {why: L.questions.why === "format" ? "format" : "worked", measured: pc(L.questions.measured), mark: pc(L.questions.mark)};
    if (l.early || l.shaky || l.questions) o.lesson = l;
  }
  const seen = new Set();
  (Array.isArray(p.topics) ? p.topics : []).slice(0, 60).forEach((t, i) => {
    if (!t || !str(t.name, 80)) return;
    const id = str(t.id, 40).replace(/[^\w.-]/g, "") || "pt" + i; if (seen.has(id)) return; seen.add(id);
    const w = t.weight === null || t.weight === "" || t.weight === undefined || isNaN(Number(t.weight)) ? null : Math.max(0, Math.min(100, Number(t.weight)));
    // unlinked: material the student took off this topic ("deck:id", "note:id"…), never linked to it again by the matching
    const un = Array.isArray(t.unlinked) ? [...new Set(t.unlinked.map(x => str(x, 72)).filter(x => /^(deck|note|quiz|file):\S+$/.test(x)))].slice(-40) : [];
    o.topics.push({id, name: str(t.name, 80), conf: ["weak", "ok", "strong"].includes(t.conf) ? t.conf : "ok", weight: w || null, done: !!t.done, edited: !!t.edited, ...(un.length ? {unlinked: un} : {}),
      links: (Array.isArray(t.links) ? t.links : []).slice(0, 8).filter(l => l && ["deck", "note", "quiz", "file"].includes(l.k) && l.id).map(l => ({k: l.k, id: str(l.id, 64), title: str(l.title, 120), deckId: str(l.deckId, 64), cardIds: Array.isArray(l.cardIds) ? l.cardIds.slice(0, 300).map(x => str(x, 64)) : null, total: Math.max(0, Math.round(Number(l.total)) || 0)}))});
  });
  if (Array.isArray(p.style)) o.style = p.style.filter(x => ["mc", "short", "calc", "essay", "practical"].includes(x)).slice(0, 5);
  if (Array.isArray(p.days)) { const d = [...new Set(p.days.map(Number))].filter(x => x >= 0 && x <= 6).sort(); if (d.length && d.length < 7) o.days = d; }
  // when the material was last sorted into the topics by meaning (97-examprep.js, sortMaterial), and for which topics and material
  if (p.sorted && typeof p.sorted === "object" && !Array.isArray(p.sorted)) o.sorted = {at: Number(p.sorted.at) || 0, sig: str(p.sorted.sig, 24), by: p.sorted.by === "meaning" ? "meaning" : "words"};
  return o;
}
function normFile(f){
  f = Object.assign({name:"Untitled", courseId:"", folderId:"other", kind:"file", revs:[], taskIds:[], desc:"", url:""}, f);
  if (!Array.isArray(f.revs)) f.revs = [];
  if (!Array.isArray(f.taskIds)) f.taskIds = [];
  if (f.cloud != null && (typeof f.cloud !== "object" || !["google", "microsoft"].includes(f.cloud.p) || !f.cloud.id)) delete f.cloud;
  if (f.kind === "cloud" && !f.cloud) f.kind = "link";
  if (f.ink != null) { const k = normInk(f.ink, 4000); if (k) f.ink = k; else delete f.ink; }
  if (f.pe != null) { const k = normPdfEdits(f.pe, 200, 1000); if (k) f.pe = k; else delete f.pe; }
  return f;
}
// Text edits on a PDF that aren't saved into the file yet (module 99-pdf-edit): page units, kept per version (a)
// max: how many things put on the pages are kept; maxF: how many form answers and new fields (counted on their own, so a long form
// never pushes out what was drawn, or the other way round)
function normPdfEdits(list, max, maxF){
  if (!Array.isArray(list)) return undefined;
  const fin = (v, lo, hi) => { v = Number(v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v * 1000) / 1000)) : null; };
  const hex = v => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : null;
  const pt = o => Array.isArray(o) && o.length === 2 ? [fin(o[0], -1e5, 1e5), fin(o[1], -1e5, 1e5)] : null;
  const ok2 = o => !!o && o[0] != null && o[1] != null;
  const seen = new Set(), seenField = new Set(), out = [];
  let nD = 0, nF = 0, seenN = 0; const isF = k => k === "f" || k === "q";
  for (const e of list) {
    for (; seenN < out.length; seenN++) if (isF(out[seenN].k)) nF++; else nD++;
    if (!e || typeof e !== "object" || (isF(e.k) ? nF >= (maxF || max) : nD >= max)) continue;
    if (typeof e.id !== "string" || !/^[\w-]{1,40}$/.test(e.id) || seen.has(e.id) || !["t", "n", "w", "p", "s", "i", "f", "h", "x", "k", "l", "q", "m", "o"].includes(e.k)) continue;
    const p = fin(e.p, 1, 99999); if (!p) continue;
    const x = {id: e.id, a: String(e.a == null ? "" : e.a).slice(0, 120), p: Math.round(p), k: e.k, at: Number(e.at) > 0 ? Math.round(Number(e.at)) : 0};
    // a form field's answer: its name and value
    if (e.k === "f") {
      if (typeof e.name !== "string" || !e.name || e.name.length > 300) continue;
      const key = x.a + "|" + e.name; if (seenField.has(key)) continue; seenField.add(key);
      x.name = e.name; x.v = typeof e.v === "boolean" ? e.v : String(e.v == null ? "" : e.v).slice(0, 4000);
      // (a list that allows several choices: all of them, with the first one as v)
      if (Array.isArray(e.vs)) { x.vs = e.vs.filter(v => typeof v === "string").slice(0, 200).map(v => v.slice(0, 300)); x.v = x.vs[0] || ""; }
      const fz = fin(e.fsz, 0, 200); if (fz) x.fsz = fz;
      seen.add(e.id); out.push(x); continue;
    }
    // the header and page numbers (one per version)
    if (e.k === "h") {
      x.text = typeof e.text === "string" ? e.text.slice(0, 300) : ""; x.pos = ["tl", "tc", "tr"].includes(e.pos) ? e.pos : "tr";
      x.num = ["none", "bl", "bc", "br", "tr"].includes(e.num) ? e.num : "none"; x.fmt = ["n", "pn", "pnn"].includes(e.fmt) ? e.fmt : "n";
      x.fs = fin(e.fs, 6, 24) || 10; if (e.skip1) x.skip1 = true; if (Number.isInteger(e.start) && e.start >= 0 && e.start < 10000 && e.start !== 1) x.start = e.start; if (hex(e.c)) x.c = hex(e.c);
      if (!x.text && x.num === "none") continue;
      seen.add(e.id); out.push(x); continue;
    }
    // a watermark (one per version)
    if (e.k === "m") {
      x.text = typeof e.text === "string" ? e.text.slice(0, 60) : ""; if (!x.text.trim()) continue;
      x.fs = fin(e.fs, 12, 200) || 60; x.c = hex(e.c) || "#c0262d"; x.op = fin(e.op, 0.03, 0.6) || 0.18; if (e.diag === false) x.diag = false;
      seen.add(e.id); out.push(x); continue;
    }
    // the PDF's bookmarks, written fresh: [{t, p, kids}] at any depth. p 0: a heading that goes nowhere; d: where on its page; u: a web address; b, i, c, open: its look
    if (e.k === "o") {
      let left = 2000; const num = v => typeof v === "number" && isFinite(v) ? Math.round(v * 100) / 100 : null;
      const it = (l, deep) => (Array.isArray(l) ? l : []).slice(0, 500).map(v => {
        if (!v || typeof v.t !== "string" || !v.t.trim() || left-- <= 0) return null;
        const o = {t: v.t.slice(0, 200), p: v.p === 0 ? 0 : Math.round(fin(v.p, 1, 99999) || 1)};
        if (o.p && Array.isArray(v.d) && /^(XYZ|Fit(H|V|R|B|BH|BV)?)$/.test(v.d[0])) o.d = [v.d[0]].concat(v.d.slice(1, 5).map(num));
        if (!o.p && typeof v.u === "string" && /^(https?:|mailto:)/i.test(v.u)) o.u = v.u.slice(0, 2000);
        if (v.b) o.b = 1; if (v.i) o.i = 1; if (v.open) o.open = 1; if (Array.isArray(v.c) && v.c.length === 3) o.c = v.c.map(n => Math.max(0, Math.min(255, Math.round(Number(n) || 0))));
        if (deep < 11) { const k = it(v.kids, deep + 1); if (k.length || !deep) o.kids = k; } return o;
      }).filter(Boolean);
      x.items = it(e.items, 0); seen.add(e.id); out.push(x); continue;
    }
    // a link taken out: where it was
    if (e.k === "l" && e.del) {
      const r = Array.isArray(e.rect) && e.rect.length === 4 ? e.rect.map(v => fin(v, -1e5, 1e5)) : null; if (!r || r.some(v => v == null)) continue;
      x.del = true; x.rect = r; seen.add(e.id); out.push(x); continue;
    }
    const o = pt(e.o); if (!ok2(o)) continue;
    Object.assign(x, {o, r: fin(e.r, -360, 360) || 0});
    // one of the PDF's own pictures: which one (by its number on the page), where it was, and where it goes, swapped or taken out
    if (e.k === "x") {
      const m6 = v => Array.isArray(v) && v.length === 6 ? v.map(n => fin(n, -1e6, 1e6)) : null, m0 = m6(e.m0);
      if (!m0 || m0.some(v => v == null) || !(Number.isInteger(e.i) && e.i >= 0 && e.i < 10000)) continue;
      x.i = e.i; x.m0 = m0; x.bg = hex(e.bg) || "#ffffff";
      if (e.del) x.del = true;
      else { const m = m6(e.m); if (m && m.every(v => v != null)) x.m = m; if (typeof e.img === "string" && /^[a-f0-9]{16}$/.test(e.img)) x.img = e.img; }
    }
    if (e.k === "k") { x.t = typeof e.t === "string" ? e.t.slice(0, 60) : ""; x.c = hex(e.c) || "#c0262d"; }
    if (e.k === "q") { x.ft = ["text", "multi", "check"].includes(e.ft) ? e.ft : "text"; x.name = typeof e.name === "string" && e.name.trim() ? e.name.slice(0, 60) : "Field"; if (x.ft === "check" ? e.v === true : typeof e.v === "string" && e.v) x.v = x.ft === "check" ? true : e.v.slice(0, 2000); }
    if (e.k === "l") {
      if (typeof e.url === "string" && /^(https?:\/\/|mailto:)\S+$/i.test(e.url)) x.url = e.url.slice(0, 500); else if (fin(e.page, 1, 99999)) x.page = Math.round(e.page); else continue;
    }
    if (e.k === "x" || e.k === "k" || e.k === "q" || e.k === "l") {
      x.w = Number(e.w) > 0 ? fin(e.w, 0.1, 1e5) : null; x.h = Number(e.h) > 0 ? fin(e.h, 0.1, 1e5) : null;
      if (!x.w || !x.h) continue;
      seen.add(e.id); out.push(x); continue;
    }
    if (e.k === "w" || e.k === "i" || (e.k === "s" && e.sh !== "line" && e.sh !== "arrow")) {
      x.w = Number(e.w) > 0 ? fin(e.w, 0.1, 1e5) : null; x.h = Number(e.h) > 0 ? fin(e.h, 0.1, 1e5) : null;
      if (!x.w || !x.h) continue;
    }
    if (e.k === "w") { x.bg = hex(e.bg) || "#ffffff"; seen.add(e.id); out.push(x); continue; }
    // a picture or signature: which picture (kept on the device it was added on)
    if (e.k === "i") {
      if (typeof e.img !== "string" || !/^[a-f0-9]{16}$/.test(e.img)) continue;
      x.img = e.img; if (e.sig) x.sig = 1; if (typeof e.tex === "string" && e.tex.trim()) x.tex = e.tex.slice(0, 2000);   // an equation's formula, to change it later
      const op = fin(e.op, 0.05, 1); if (op != null && op < 1) x.op = op;
      seen.add(e.id); out.push(x); continue;
    }
    // a mark: checkmark, cross, dot, box, circle, line or arrow
    if (e.k === "s") {
      if (!["check", "cross", "dot", "rect", "ellipse", "line", "arrow"].includes(e.sh)) continue;
      x.sh = e.sh; x.c = hex(e.c) || "#000000"; x.lw = fin(e.lw, 0.2, 60) || 2;
      if (e.sh === "line" || e.sh === "arrow") { const a = pt([e.pts && e.pts[0], e.pts && e.pts[1]]), b = pt([e.pts && e.pts[2], e.pts && e.pts[3]]); if (!ok2(a) || !ok2(b)) continue; x.pts = a.concat(b); }
      seen.add(e.id); out.push(x); continue;
    }
    // text: a changed line (t), a changed paragraph (p) or a new text box (n)
    x.fs = fin(e.fs, 1, 500); x.f = ["h", "t", "c"].includes(e.f) ? e.f : "h"; x.b = e.b ? 1 : 0; x.i = e.i ? 1 : 0; x.c = hex(e.c) || "#000000";
    x.t = typeof e.t === "string" ? e.t.slice(0, 2000) : "";
    if (!x.fs) continue;
    if (typeof e.ff === "string" && /^[a-f0-9]{16}$/.test(e.ff)) { x.ff = e.ff; if (typeof e.fn === "string") x.fn = e.fn.slice(0, 60); }
    if (e.k === "t" || e.k === "p") {
      x.bg = hex(e.bg) || "#ffffff"; x.old = typeof e.old === "string" ? e.old.slice(0, 4000) : ""; x.s0 = fin(e.s0, 1, 500) || x.fs;
      if (e.keep === false) x.keep = false;
      if (e.styled) x.styled = 1;
      if (typeof e.cf === "string" && /^[\w ",'-]{1,200}$/.test(e.cf)) x.cf = e.cf;
    }
    if (e.k === "t") {
      x.w = fin(e.w, 0, 1e5); x.y0 = fin(e.y0, -1e4, 1e4); x.y1 = fin(e.y1, -1e4, 1e4);
      if (x.w == null || x.y0 == null || x.y1 == null || x.y1 <= x.y0) continue;
    }
    if (e.k === "p") {
      x.W = fin(e.W, 1, 1e5); x.lh = fin(e.lh, 0.5, 1e3); x.al = e.al === "j" ? "j" : "l";
      { const ind = fin(e.ind, -2000, 2000); if (ind) x.ind = ind; }   // the first line's indent (less than 0: it hangs out to the left)
      // words in other faces (italics, bold): runs of [letters, style] over the text, and where a piece of each style is on the page
      if (Array.isArray(e.runs) && Array.isArray(e.sty) && e.sty.length > 1 && e.sty.length <= 8) {
        const sty = e.sty.map(st => { const so = st && pt(st.o), w = st && fin(st.w, 0, 1e5), y0 = st && fin(st.y0, -1e4, 1e4), y1 = st && fin(st.y1, -1e4, 1e4); return ok2(so) && w != null && y0 != null && y1 != null && y1 > y0 ? Object.assign({f: ["h", "t", "c"].includes(st.f) ? st.f : "h", b: st.b ? 1 : 0, i: st.i ? 1 : 0, o: so, w, y0, y1}, typeof st.cf === "string" && /^[\w ",'-]{1,200}$/.test(st.cf) ? {cf: st.cf} : {}, st.add ? {add: 1} : {}) : null; });
        const runs = e.runs.slice(0, 2000).map(r => Array.isArray(r) && r[0] > 0 && r[0] <= 8000 && Number.isInteger(r[0]) && Number.isInteger(r[1]) && r[1] >= 0 && r[1] < sty.length ? [r[0], r[1]] : null);
        if (sty.every(Boolean) && runs.length && runs.every(Boolean)) { x.runs = runs; x.sty = sty; }
      }
      x.lines = (Array.isArray(e.lines) ? e.lines : []).slice(0, 80).map(l => { const lo = l && pt(l.o), w = l && fin(l.w, 0, 1e5), y0 = l && fin(l.y0, -1e4, 1e4), y1 = l && fin(l.y1, -1e4, 1e4); return ok2(lo) && w != null && y0 != null && y1 != null && y1 > y0 ? {o: lo, w, y0, y1, old: typeof l.old === "string" ? l.old.slice(0, 2000) : ""} : null; }).filter(Boolean);
      if (!x.W || !x.lh || !x.lines.length) continue;
      x.t = typeof e.t === "string" ? e.t.slice(0, 8000) : "";
    }
    seen.add(e.id); out.push(x);
  }
  return out.length ? out : undefined;
}
// The thickest a line drawn on a whiteboard is kept, in tenths of a unit: the widest highlighter with a whiteboard zoomed all the way out (90 / 0.05)
const INK_W = 18000;
// Pen ink (the iPad app's handwriting, module 99-ink), on a PDF (f.ink) or a note (n.ink)
function normInk(list, max, wMax = 600){
  if (!Array.isArray(list)) return undefined;
  const seen = new Set(), out = [];
  for (const s of list) {
    if (out.length >= max) break;
    if (!s || typeof s !== "object" || typeof s.id !== "string" || !/^[\w-]{1,40}$/.test(s.id) || seen.has(s.id)) continue;
    if (typeof s.d !== "string" || !/^[A-Za-z0-9_-]{3,24000}$/.test(s.d)) continue;
    const o = {id: s.id, t: s.t === "hl" ? "hl" : "pen", c: typeof s.c === "string" && /^[a-z]{1,12}$/.test(s.c) ? s.c : "ink", w: Math.max(1, Math.min(wMax, Math.round(Number(s.w)) || 30)), d: s.d, at: Number(s.at) > 0 ? Math.round(Number(s.at)) : 0};
    if (s.p != null) { o.p = Math.max(1, Math.min(99999, Math.round(Number(s.p)) || 1)); o.a = String(s.a == null ? "" : s.a).slice(0, 120); }
    if (Array.isArray(s.x)) { const x = s.x.filter(e => Array.isArray(e) && e.length === 4 && e.every(Number.isFinite) && e[2] > 0).slice(-300).map(e => [Math.round(e[0] * 10) / 10, Math.round(e[1] * 10) / 10, Math.round(Math.min(2000, e[2]) * 10) / 10, Math.round(Math.max(0, Math.min(1, e[3])) * 100) / 100]); if (x.length) o.x = x; }
    seen.add(s.id); out.push(o);
  }
  return out.length ? out : undefined;
}
// Calendar events
function normEvent(e){
  const isT = x => /^([01]\d|2[0-3]):[0-5]\d$/.test(x || ""), tm = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  e = Object.assign({title: "Event", courseId: "", label: "", date: "", endDate: "", start: "", end: "", allDay: false, where: "", notes: "", repeat: null, exdates: [], moved: {}, icsUid: "", src: ""}, e);
  if (!realDate(e.date)) e.date = iso(new Date());
  if (!realDate(e.endDate)) e.endDate = "";
  if (!isT(e.start)) e.start = ""; if (!isT(e.end)) e.end = "";
  // an end before the start is the next morning (10 PM to 1 AM); only a missing or equal end gets the 1-hour default
  if (!e.allDay && e.start && (!e.end || tm(e.end) === tm(e.start))) { const m = Math.min(1439, tm(e.start) + 60); e.end = pad(Math.floor(m / 60)) + ":" + pad(m % 60); }
  if (!e.allDay && !e.start) e.allDay = true;
  if (e.allDay) { e.start = ""; e.end = ""; }
  if (e.repeat && (!Array.isArray(e.repeat.days) || !e.repeat.days.length)) e.repeat = null;
  if (e.repeat) e.repeat = {days: [...new Set(e.repeat.days.map(Number))].filter(d => d >= 0 && d <= 6).sort(), every: Math.max(1, Math.min(4, Number(e.repeat.every) || 1)), until: realDate(e.repeat.until) ? e.repeat.until : ""};
  if (!Array.isArray(e.exdates)) e.exdates = [];
  if (!e.moved || typeof e.moved !== "object" || Array.isArray(e.moved)) e.moved = {};
  return scrubFields(e, ["title", "where"], e.icsUid || e.synced || e.src ? ["notes"] : []);
}
const norm = (kind, o) => kind === "task" ? normTask(o) : kind === "file" ? normFile(o) : kind === "note" ? normNote(o) : kind === "deck" ? normDeck(o) : kind === "event" ? normEvent(o) : kind === "trash" ? TB.normEntry(o) : o;
function fromArrays(o){
  const s = {courses:{}, tasks:{}, files:{}, notes:{}, decks:{}, events:{}, trash:{}, settings:Object.assign({capacity:15}, (o && o.settings) || {}), updated:(o && o.updated) || 0};
  ((o && Array.isArray(o.courses)) ? o.courses : []).forEach(c => { if (c && c.id) { const k = scrubFields(clone(c), ["name", "code"]); if (!/^(#[0-9a-f]{3,8}|(rgb|hsl)a?\([\d\s.,%\/-]{1,60}\)|[a-z]{3,20})$/i.test(String(k.color || "").trim())) k.color = "#8A94A6"; if (typeof k.name !== "string" || !k.name.trim()) k.name = "Untitled Course"; if (k.meetings != null) k.meetings = (Array.isArray(k.meetings) ? k.meetings : []).filter(m => m && typeof m === "object" && typeof m.start === "string").map(m => Object.assign(m, typeof m.end === "string" ? {} : {end: m.start}, typeof m.kind === "string" ? {} : {kind: "Lecture"})); s.courses[c.id] = k; } });
  ((o && Array.isArray(o.tasks)) ? o.tasks : []).forEach(t => { if (t && t.id) s.tasks[t.id] = normTask(clone(t)); });
  ((o && Array.isArray(o.files)) ? o.files : []).forEach(f => { if (f && f.id) s.files[f.id] = normFile(clone(f)); });
  ((o && Array.isArray(o.notes)) ? o.notes : []).forEach(n => { if (n && n.id) s.notes[n.id] = normNote(clone(n)); });
  ((o && Array.isArray(o.decks)) ? o.decks : []).forEach(d => { if (d && d.id) s.decks[d.id] = normDeck(clone(d)); });
  ((o && Array.isArray(o.events)) ? o.events : []).forEach(e => { if (e && e.id) s.events[e.id] = normEvent(clone(e)); });
  ((o && Array.isArray(o.trash)) ? o.trash : []).forEach(e => { if (e && e.id) s.trash[e.id] = TB.normEntry(clone(e)); });
  return s;
}
const toArrays = () => ({v:2, courses:Object.values(state.courses), tasks:Object.values(state.tasks), files:Object.values(state.files), notes:Object.values(state.notes), decks:Object.values(state.decks || {}), events:Object.values(state.events || {}), trash:Object.values(state.trash || {}), settings:state.settings, updated:state.updated});
// Set while this device's copy is being wiped
let deviceWiping = false;
let saveWarnAt = 0;
function saveWarn(e){
  if (window.SBERR && e && /quota/i.test(e.name + " " + e.message)) SBERR.flow("storage-quota", e);
  if (Date.now() - saveWarnAt > 6e4) { saveWarnAt = Date.now(); setTimeout(() => { try { sbHaptic("error", {force: true}); toast("Couldn't save on this device. Storage is full or blocked. Export a backup so nothing is lost.", null, null, {error: true}); } catch(e2) {} }, 700); }
}
/* The big copy: localStorage holds only about 5 MB, which a few whiteboards and a lot of notes can fill.
   Once the saved copy is over SPILL_AT characters, or localStorage refuses it, it moves to IndexedDB (far more
   room) and stays there on this device. A small marker in localStorage says so, and its change tells other tabs. */
const LS2_IDB = "coursework:v2:idb", SPILL_KEY = "device:v2", SPILL_AT = 3e6;
const spillMarked = () => { try { return !!localStorage.getItem(LS2_IDB); } catch(e) { return false; } };
const spillOk = () => typeof indexedDB !== "undefined" && !inPreview();
let spilled = spillMarked(), spillRaw = null, spillMoving = false, spillNext = null, spillT = 0, spillQ = null, spillChain = Promise.resolve();
/* IndexedDB can't finish a write while the page is closing, so what changed since its last finished one is also kept in
   localStorage, which can (one small record per tab). The next launch adds it back (lateApply) */
const SPILL_LATE = "coursework:v2:late:", lateKey = SPILL_LATE + Math.random().toString(36).slice(2, 10);
const late = new Map(); let lateN = 0, lateOld = [];
const lateMark = (kind, id) => { if (!demoDrawing) late.set(kind + ":" + id, ++lateN); };
function lateWrite(){
  if (deviceWiping || demoDrawing || !late.size) return;
  const put = big => {
    const items = {};
    late.forEach((n, key) => { const i = key.indexOf(":"), m = state[KIND_MAP[key.slice(0, i)]], v = m && m[key.slice(i + 1)] || null; if (key !== "settings:" && !(big && v && JSON.stringify(v).length > big)) items[key] = v; });
    localStorage.setItem(lateKey, JSON.stringify(Object.assign({at: Date.now(), items}, late.has("settings:") ? {settings: state.settings} : {})));
  };
  // (an item too big for it is left out, so the rest still fits)
  try { put(0); } catch(e) { try { put(1e5); } catch(e2) {} }
}
function lateDone(upTo){
  late.forEach((n, key) => { if (n <= upTo) late.delete(key); });
  try { lateOld.splice(0).forEach(k => localStorage.removeItem(k)); if (!late.size) localStorage.removeItem(lateKey); } catch(e) {}
}
function lateApply(){
  if (spillBlocked) return;
  let keys = []; try { keys = Object.keys(localStorage).filter(k => k.startsWith(SPILL_LATE) && k !== lateKey); } catch(e) {}
  const recs = keys.map(k => { try { return [k, JSON.parse(localStorage.getItem(k))]; } catch(e) { return [k, null]; } }).sort((a, b) => ((a[1] || {}).at || 0) - ((b[1] || {}).at || 0));
  recs.forEach(([, r]) => {
    if (!r || typeof r !== "object") return;
    Object.entries(r.items || {}).forEach(([key, v]) => {
      const i = key.indexOf(":"), kind = key.slice(0, i), id = key.slice(i + 1), m = state[KIND_MAP[kind]], cur = m && m[id];
      if (!m || kind === "trash") return;
      // another tab saved a newer version of it since
      if (cur && Number(cur.updated) > (v ? Number(v.updated) || 0 : r.at)) return;
      if (v) m[id] = norm(kind, v); else delete m[id];
      lateMark(kind, id);
    });
    if (r.settings && typeof r.settings === "object" && r.at > (Number(state.updated) || 0)) { state.settings = r.settings; lateMark("settings", ""); }
  });
  if (!keys.length) return;
  lateOld = keys; saveLocal();
}
function spillWrite(json){
  const upTo = lateN;
  const p = spillChain.then(() => SBC.putStrict("rows", SPILL_KEY, json)).then(() => { try { localStorage.setItem(LS2_IDB, String(Date.now())); } catch(e) {} lateDone(upTo); });
  spillChain = p.catch(() => {});
  return p;
}
function spillMove(json){
  spillNext = json;
  lateMark("settings", ""); lateWrite();
  if (spillMoving) return;
  spillMoving = true;
  spillWrite(json).then(() => {
    spilled = true; spillMoving = false;
    try { localStorage.removeItem(LS2); } catch(e) {}
    const later = spillNext; spillNext = null;
    if (later && later !== json) spillQueue(later);
  }, e => { spillMoving = false; spillNext = null; saveWarn(e); });
}
function spillQueue(json){
  if (spillBlocked) return;
  spillQ = json; clearTimeout(spillT);
  lateMark("settings", ""); lateWrite();
  spillT = setTimeout(spillFlush, 300);
}
// Writes what's waiting now (also when the page is hidden or closed)
function spillFlush(){
  clearTimeout(spillT);
  const json = spillQ; spillQ = null;
  if (json == null || spillBlocked || deviceWiping) return spillChain;
  return spillWrite(json).catch(saveWarn);
}
// null when there's no copy; throws when IndexedDB couldn't be opened or read
async function spillReadStrict(wait){ const v = await SBC.getStrict("rows", SPILL_KEY, wait); return typeof v === "string" && v ? v : null; }
async function spillRead(){ try { return await spillReadStrict(); } catch(e) { return null; } }
/* When the copy in IndexedDB can't be read at launch (iPhones can be slow to open it), the app doesn't start empty and save over it:
   saving waits until a read works, tried again in the background and with Retry */
let spillBlocked = false, spillWarnAt = 0, spillRetryT = 0, spillTries = 0;
// Called before loadLocal when the copy is in IndexedDB
async function spillLoad(){
  spilled = spilled || spillMarked(); if (!spilled) return;
  for (const wait of [0, 8000]) {
    try { spillRaw = await spillReadStrict(wait); spillBlocked = false; return; }
    catch(e) { spillBlocked = true; console.warn("device copy", e); }
  }
}
function spillStuckToast(){
  spillWarnAt = Date.now();
  setTimeout(() => { try { toast("Couldn't open your saved data on this device, so nothing is saved for now. Your data hasn't been changed.", null, {label: "Retry", fn: () => spillRetry(true)}, {error: true}); } catch(e) {} }, 700);
}
async function spillRetry(asked){
  clearTimeout(spillRetryT);
  if (!spillBlocked) return;
  if (asked) toast("Opening your saved data…");
  let raw;
  try { raw = await spillReadStrict(20000); }
  catch(e) {
    if (asked) spillStuckToast();
    if (++spillTries < 8) spillRetryT = setTimeout(() => spillRetry(false), 15000);
    return;
  }
  if (!raw) { spillBlocked = false; return; }
  // Nothing was made meanwhile: the saved copy just appears. Otherwise a reload loads it cleanly
  const made = ["tasks", "courses", "notes", "decks", "files", "events"].some(k => Object.keys(state[k] || {}).length);
  if (!made && !(typeof cloud !== "undefined" && cloud.on)) { spillBlocked = false; adoptOtherTab(raw); lateApply(); scheduleRender(); toast("Your saved data is open again."); }
  else toast("Your saved data can be opened now. Reload to see it. Changes made since Studyboard started weren't saved on this device.", null, {label: "Reload", fn: () => location.reload()}, {error: true});
}
window.addEventListener("pagehide", () => { try { spillFlush(); } catch(e) {} });
document.addEventListener("visibilitychange", () => { if (document.hidden) { try { spillFlush(); } catch(e) {} } });
// Saves asked for during one step (a card grade saves the deck, your counts and your streak) are written once, as soon as
// that step's code has run (a microtask, before anything else happens), instead of copying all your data three or four times
let saveQueued = false;
function saveLocal(){
  focusStale();
  if (deviceWiping || demoDrawing || saveQueued) return;
  saveQueued = true;
  queueMicrotask(saveFlush);
}
function saveFlush(){
  if (!saveQueued) return;
  saveQueued = false;
  saveLocalNow();
}
function saveLocalNow(){
  if (deviceWiping || demoDrawing) return;
  if (spillBlocked) { if (Date.now() - spillWarnAt > 6e4 && !$("#toast").classList.contains("show")) spillStuckToast(); return; }
  if (lsHold) return;
  let json;
  try { const a = toArrays(); delete a.trash; json = JSON.stringify(a); } catch(e) { console.warn("save", e); return; }
  if (!spilled && spillMarked()) spilled = true;
  if (spilled) { spillQueue(json); return; }
  if (spillMoving || json.length > SPILL_AT && spillOk()) { spillMove(json); return; }
  try { localStorage.setItem(LS2, json); lateDone(lateN); }
  catch(e){
    if (spillOk()) { spillMove(json); return; }
    saveWarn(e);
  }
}
// A saved copy that can't be read is set aside, never overwritten
let loadProblem = "";
// Set when that copy couldn't be set aside in localStorage
let lsHold = false;
// Two tabs of a device-only copy
function adoptOtherTab(raw){
  try {
    const keepTrash = state.trash, editing = typeof noteEditing !== "undefined" && noteEditing, mine = editing && state.notes[editing];
    state = fromArrays(JSON.parse(raw)); state.trash = keepTrash || state.trash || {};
    if (editing) { if (mine && !state.notes[editing]) state.notes[editing] = mine; noteBoxSync(); }
    scheduleRender();
  } catch(x) {}
}
window.addEventListener("storage", e => {
  try {
    if (!e.newValue || (typeof cloud !== "undefined" && cloud.on)) return;
    if (e.key === LS2_IDB && spillBlocked) { spillRetry(false); return; }
    if (e.key === LS2_IDB) { spilled = true; spillRead().then(v => { if (v) adoptOtherTab(v); }); return; }
    if (e.key === LS2) adoptOtherTab(e.newValue);
  } catch(x) {}
});
function keepUnreadable(key, raw){
  try {
    const k = "studyboard:unreadable:" + key + ":" + Date.now();
    localStorage.setItem(k, raw);
    const old = Object.keys(localStorage).filter(x => x.indexOf("studyboard:unreadable:") === 0).sort((a, b) => Number(a.split(":").pop()) - Number(b.split(":").pop()));
    old.slice(0, Math.max(0, old.length - 3)).forEach(x => localStorage.removeItem(x));
    return;
  } catch(e) {}
  if (key !== "v2" || !raw) return;
  lsHold = true;
  SBC.putStrict("backups", "unreadable-" + Date.now(), {unreadable: raw, keptAt: Date.now()})
    .then(() => { lsHold = false; saveLocal(); })
    .catch(e => { console.warn("Couldn't set the unreadable copy aside", e); setTimeout(() => { try { toast("Studyboard can't save on this device until some storage is freed: your earlier saved copy couldn't be read and is being kept. Export a backup now.", null, null, {error: true}); } catch(x) {} }, 3000); });
}
// Desktop app: the copy in the Studyboard folder (read by deskBoot)
let deskFolderCopy = null;
/* Two computers can share that folder (it's in OneDrive), so a newer copy there can be the other computer's, without what was
   last done on this one. Nothing here is dropped for it: what only this computer has is added, an item both have is merged, and
   what the other computer deleted (it's in its Recently Deleted) stays deleted */
function deskMerge(own, f){
  try {
    const gone = new Set(); (Array.isArray(f.trash) ? f.trash : []).forEach(e => ((e && e.items) || []).forEach(i => { if (i && i.id) gone.add(i.kind + ":" + i.id); }));
    const strip = o => { const r = Object.assign({}, o); delete r.updated; return r; };
    let kept = 0;
    [["course", "courses"], ["task", "tasks"], ["file", "files"], ["note", "notes"], ["deck", "decks"], ["event", "events"]].forEach(([kind, k]) => {
      const list = Array.isArray(f[k]) ? f[k] : (f[k] = []), at = new Map(list.map((x, i) => [x && x.id, i]));
      (Array.isArray(own[k]) ? own[k] : []).forEach(x => {
        if (!x || !x.id) return;
        const i = at.get(x.id);
        if (i === undefined) { if (!gone.has(kind + ":" + x.id)) { list.push(x); kept++; } return; }
        if (SyncMerge.eq(strip(x), strip(list[i]))) return;
        kept++;
        try { const m = SyncMerge.mergeItem(kind, null, norm(kind, clone(x)), norm(kind, clone(list[i])), {mineAt: Number(x.updated) || Number(own.updated) || 0, theirsAt: Number(list[i].updated) || Number(f.updated) || 0, skew: 0, now: Date.now()}).merged; if (m) list[i] = m; }
        catch(e) { if (Number(x.updated) > Number(list[i].updated)) list[i] = x; }
      });
    });
    // this computer's copy as it was, in Backups, in case the merge isn't what you want
    if (kept) { f.updated = Date.now(); const st = Object.assign({}, own.settings || {}, {all: true}); delete st.ai; saveDeviceBackup({at: Date.now(), courses: own.courses || [], tasks: own.tasks || [], files: own.files || [], notes: own.notes || [], decks: own.decks || [], events: own.events || [], keep: st, note: "Before adding changes from your Studyboard folder"}, true).catch(e => console.warn("backup", e)); }
  } catch(e) { console.warn("folder copy", e); }
  return f;
}
function deskNewer(own){
  const f = deskFolderCopy;
  if (!f || (own && !(Number(f.updated) > Number(own.updated || 0)))) return null;
  const out = own ? deskMerge(own, clone(f)) : clone(f); delete out.app; delete out.savedAt; delete out.trash; delete out.owner;
  const ms = (own && own.settings) || {}; out.settings = Object.assign({}, out.settings || {});
  if (ms.ai) out.settings.ai = ms.ai;
  try { LMS_FEED_IDS.forEach(id => { if (ms[id] && typeof ms[id] === "object" && "feed" in ms[id]) out.settings[id] = Object.assign({}, out.settings[id], {feed: ms[id].feed}); }); } catch(e) {}
  return out;
}
function loadLocal(){
  saveFlush();
  let r = null;
  try {
    r = spillRaw != null ? spillRaw : localStorage.getItem(LS2);
    spillRaw = null;
    if (!r && spilled && spillBlocked) {
      // couldn't be read (not missing): nothing is saved over it. The desktop app shows the copy in its folder meanwhile
      const f = deskNewer(null); if (f) state = fromArrays(f);
      spillStuckToast(); spillRetryT = setTimeout(() => spillRetry(false), 5000);
      trashLoadLocal(); return;
    }
    if (!r && spilled) {
      const f = deskNewer(null); if (f) { state = fromArrays(f); spillQueue(JSON.stringify(f)); trashLoadLocal(); return; }
      // IndexedDB opened but the copy isn't in it (the browser cleared it): nothing was set aside, so the message doesn't say so
      setTimeout(() => { try { toast("Your saved data on this device couldn't be found. Your browser may have cleared it. Sign in to get your account's copy, or restore a backup.", null, {label: "Open Backups", fn: restoreSheet}, {error: true}); } catch(e) {} }, 2500);
    }
    if (r) {
      const own = JSON.parse(r), newer = deskNewer(own);
      state = fromArrays(newer || own);
      if (newer) { if (spilled) spillQueue(JSON.stringify(newer)); else { try { localStorage.setItem(LS2, JSON.stringify(newer)); } catch(e) {} } }
      trashLoadLocal(); return;
    }
  } catch(e) {
    keepUnreadable("v2", r || ""); loadProblem = "v2";
    try { const f = deskNewer(null); if (f) { state = fromArrays(f); trashLoadLocal(); return; } } catch(e2) {}
  }
  try {
    const o = localStorage.getItem(LS1);
    if (o) { state = fromArrays(JSON.parse(o)); }
  } catch(e) { keepUnreadable("v1", localStorage.getItem(LS1) || ""); }
  trashLoadLocal();
}

/* Recently Deleted (the bin) */
const LS_TRASH = "studioso:trash";
const trashList = () => Object.values((state && state.trash) || {}).filter(e => e && Array.isArray(e.items));
function trashLoadLocal(){
  const m = {};
  try { const r = localStorage.getItem(LS_TRASH); if (r) JSON.parse(r).forEach(e => { if (e && e.id) m[e.id] = TB.normEntry(e); }); } catch(e) {}
  state.trash = m;
}
let trashDirty = false, trashT = 0, trashWarnAt = 0;
function trashSaveLocal(){
  if (demoDrawing) return;
  trashDirty = true; clearTimeout(trashT);
  trashT = setTimeout(trashFlush, 500);
}
function trashFlush(){
  if (!trashDirty || deviceWiping) return; trashDirty = false;
  const list = trashList().sort((a, b) => b.deletedAt - a.deletedAt);
  let left = 0;
  for (let guard = 0; guard < 40; guard++) {
    try { localStorage.setItem(LS_TRASH, JSON.stringify(list)); break; }
    catch(e) { if (!list.length) break; let big = 0, bs = -1; list.forEach((x, i) => { const n = JSON.stringify(x).length; if (n > bs) { bs = n; big = i; } }); list.splice(big, 1); left++; }
  }
  if (left && !(typeof cloud !== "undefined" && cloud.on) && Date.now() - trashWarnAt > 6e4) { trashWarnAt = Date.now(); try { toast("This device's storage is full, so some of Recently Deleted can't be kept after you close Studyboard. Restore what you need now, or export a backup.", null, null, {error: true}); } catch(e) {} }
}
window.addEventListener("pagehide", () => { try { trashFlush(); } catch(e) {} });
// Stored files only go away when the bin lets go of them
function trashAssets(entries){
  const ids = (entries || []).flatMap(e => (e.items || []).filter(i => i.kind === "file").flatMap(i => (i.data.revs || []).map(r => r.assetId).concat((i.data.hl || []).map(h => h && h.as)))).filter(Boolean);
  if (ids.length) cleanupAssets([...new Set(ids)], 0);
}
// A note with nothing in it (no text, drawing, photo or sticker) isn't worth keeping in Recently Deleted
const trashHas = v => Array.isArray(v) ? v.length > 0 : !!(v && typeof v === "object" && Object.keys(v).length);
const emptyNote = d => !!d && !d.wb && !String(d.text || "").trim() && !trashHas(d.ink) && !trashHas(d.photos) && !trashHas(d.stickers);
const emptyEntry = e => (e.items || []).length > 0 && e.items.every(i => i && i.kind === "note" && emptyNote(i.data));
// 30 days, then it's gone
function trashEnforce(){
  let skewMs = 0; try { skewMs = Number(localStorage.getItem("studioso:skew")) || 0; } catch(e) {}
  const r = TB.purge(trashList(), Date.now() + skewMs);
  trashList().forEach(e => { if (emptyEntry(e) && !r.dropped.includes(e)) r.dropped.push(e); });
  if (!r.dropped.length) return 0;
  r.dropped.forEach(e => { if (e && e.id && state.trash[e.id]) { delete state.trash[e.id]; try { queueWrite("trash", e.id, null); } catch(x) {} } });
  trashAssets(r.dropped.filter(e => e && Date.now() + skewMs >= TB.expiresAt(e)));
  trashSaveLocal();
  return r.dropped.length;
}
function trashDrop(ids){
  (ids || []).forEach(id => { if (state.trash[id]) { delete state.trash[id]; queueWrite("trash", id, null); } });
  if (ids && ids.length) trashSaveLocal();
}
// Called by applyChanges before anything is removed
function trashCapture(changes, label){
  const deleted = [], inDecks = new Set();
  changes.forEach(c => { if (c.kind === "deck" && c.after) (c.after.cards || []).forEach(x => inDecks.add(x.id)); });
  changes.forEach(c => {
    if (c.kind === "trash") return;
    const cur = getItem(c.kind, c.id); if (!cur) return;
    if (c.after === null) { if (!(c.kind === "note" && emptyNote(cur))) deleted.push({kind: c.kind, id: c.id, data: clone(cur)}); }
    else if (c.kind === "deck") {
      const keepC = new Set((c.after.cards || []).map(x => x.id)), keepQ = new Set((c.after.aiQuizzes || []).map(x => x.id)), par = {kind: "deck", id: cur.id, name: cur.name};
      (cur.cards || []).filter(x => !keepC.has(x.id) && !inDecks.has(x.id)).slice(0, 2000).forEach(x => deleted.push({kind: "card", id: x.id, data: clone(x), parent: par}));
      (cur.aiQuizzes || []).filter(x => !keepQ.has(x.id)).forEach(x => deleted.push({kind: "quiz", id: x.id, data: clone(x), parent: par}));
    }
    // a concept map taken off its course
    else if (c.kind === "course" && Array.isArray(cur.maps)) {
      const keep = new Set((c.after.maps || []).map(x => x.id)), par = {kind: "course", id: cur.id, name: cur.name || cur.code || "a course"};
      cur.maps.filter(x => x && x.id && !keep.has(x.id)).forEach(x => deleted.push({kind: "cmap", id: x.id, data: clone(x), parent: par}));
    }
  });
  if (!deleted.length) return [];
  const entries = TB.makeEntries(deleted, Date.now(), uid, {batch: uid(), bulkLabel: label || ""});
  entries.forEach(e => { state.trash[e.id] = TB.normEntry(e); if (!e.local) queueWrite("trash", e.id, e); });
  trashEnforce(); trashSaveLocal();
  return entries.map(e => e.id).filter(id => state.trash[id]);
}
// always: shown even with nothing deleted, so Recently Deleted stays easy to find (the Task Board)
const trashBtn = (kind, always) => { const n = trashVisible().filter(e => e.kind === kind || (kind === "deck" && (e.kind === "card" || e.kind === "quiz"))).length; return n || always ? `<button class="btn small trash-btn" data-act="trash-open" data-kind="${kind}" aria-label="Recently Deleted${n ? ` (${n})` : ""}" title="Recently Deleted${n ? ` (${n})` : ""}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>${n ? `<span>${n}</span>` : ""}</button>` : ""; };
const plural0 = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const trashExists = (kind, id, parent) => {
  if (kind === "card") { const d = state.decks[parent && parent.id]; return !!(d && d.cards.some(c => c.id === id)); }
  if (kind === "quiz") { const d = state.decks[parent && parent.id]; return !!(d && (d.aiQuizzes || []).some(c => c.id === id)); }
  if (kind === "cmap") { const c = state.courses[parent && parent.id]; return !!(c && Array.isArray(c.maps) && c.maps.some(m => m.id === id)); }
  const m = mapOf(kind); return !!(m && m[id]);
};
// What shows in the bin
const trashVisible = () => trashList().filter(e => e.items.length && Date.now() < TB.expiresAt(e) && !TB.superseded(e, trashExists)).sort((a, b) => b.deletedAt - a.deletedAt);
// Puts entries back where they were
function trashRestore(ids){
  const entries = ids.map(id => state.trash[id]).filter(Boolean);
  if (!entries.length) return {count: 0, notes: []};
  const ctx = {exists: (k, id) => trashExists(k, id), newId: uid, getDeck: id => state.decks[id], getCourse: id => state.courses[id],
    folderOk: (fid, cid) => foldersOf(cid).some(f => f.id === fid),
    binCourse: cid => trashList().find(x => !ids.includes(x.id) && x.items.some(i => i.kind === "course" && i.id === cid)) || null};
  const changes = [], notes = [], consumed = new Set(), seenKey = new Set();
  entries.forEach(e => {
    if (consumed.has(e.id)) return;
    const p = TB.restorePlan(e, ctx);
    p.changes.forEach(c => { const k = c.kind + ":" + c.id; if (!seenKey.has(k)) { seenKey.add(k); changes.push(c); } });
    p.notes.forEach(n => notes.push(n)); p.entries.forEach(x => consumed.add(x));
  });
  const gone = [...consumed].map(id => state.trash[id]).filter(Boolean);
  const inv = applyChanges(changes, null) || [];
  gone.forEach(e => { delete state.trash[e.id]; queueWrite("trash", e.id, null); });
  saveLocal(); trashSaveLocal();
  const count = gone.reduce((n, e) => n + e.items.length, 0);
  undoStack.forEach(s => { if (s.binned) s.done = true; });
  return {count, notes: [...new Set(notes)], entries: gone, inverse: inv};
}
// Entries that came in with a backup or export
function trashMerge(list){
  let n = 0;
  (list || []).forEach(e => { if (e && e.id && !state.trash[e.id] && e.items && e.items.length && Date.now() < TB.expiresAt(e)) { state.trash[e.id] = e; if (!e.local) queueWrite("trash", e.id, e); n++; } });
  if (n) { trashEnforce(); trashSaveLocal(); }
  return n;
}
function trashForever(ids){
  const gone = ids.map(id => state.trash[id]).filter(Boolean);
  gone.forEach(e => { delete state.trash[e.id]; queueWrite("trash", e.id, null); });
  trashAssets(gone); trashSaveLocal();
  return gone.length;
}

/* SYNC-MERGE-START
   Conflict policy for synced items (pure functions: no DOM, no network, no app globals; tests/sync-merge.test.js loads this block as is).
   Principle: never silently lose what someone typed.
   mergeItem(kind, base, mine, theirs, opts) is a three-way merge:
     base   = the version this device last saw from the server (null when unknown), mine = this device's edit, theirs = what the server has now.
   - only one side changed since base: take that side.   - both changed: field by field (arrays of records by id, sets by value).
   - same field changed on both: text (note text, task notes, card sides) is merged by line (diff3) and, where the edits overlap, BOTH are kept
     inside the text between friendly dividers; other fields take the later edit (this device's edit time, corrected for clock skew, against the
     server's time for the other version; within SKEW_GUARD the device merging last wins) and the loser is written to syncLog.
   - task status: done is sticky (done beats not-done unless one side explicitly reopened it, which is a one-sided change and so wins).
   - deletions (null, or any {deleted|trashed|deletedAt|trashedAt} tombstone) against an edit: the edit wins and the item is restored,
     unless the soft deletion is newer than the edit by more than DELETE_MARGIN. A hard delete (null) never beats an edit made elsewhere.
   - adds on both sides are unioned (ids are time + random, so they cannot collide). */
const SyncMerge = (() => {
  const CAP = {hist: 5, histChars: 12000, log: 12, logChars: 200, cells: 4e6, history: 30};
  const SKEW_GUARD = 5 * 60e3, DELETE_MARGIN = 24 * 36e5;
  const TOMB_KEYS = ["deleted", "trashed", "deletedAt", "trashedAt"];
  const TEXT_KEYS = {note: ["text"], task: ["notes"], event: ["notes"], deck: ["front", "back", "notes"], course: ["notes"], file: ["desc"]};
  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
  const copy = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  const eq = (a, b) => {
    if (a === b) return true;
    if (!a || !b || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => eq(x, b[i]));
    const ka = Object.keys(a).filter(k => a[k] !== undefined), kb = Object.keys(b).filter(k => b[k] !== undefined);
    return ka.length === kb.length && ka.every(k => eq(a[k], b[k]));
  };
  const has = (arr, x) => arr.some(y => eq(x, y));
  const ms = v => typeof v === "number" ? v : v ? (Date.parse(v) || 0) : 0;
  const tombAt = o => {
    if (!isObj(o)) return 0;
    const t = Math.max(ms(o.deletedAt), ms(o.trashedAt));
    return t || (o.deleted === true || o.trashed === true || o.deletedAt === true || o.trashedAt === true ? 1 : 0);
  };
  const isTomb = o => o === null || tombAt(o) > 0;
  const untomb = o => { const x = copy(o); TOMB_KEYS.forEach(k => { delete x[k]; }); return x; };
  const skewFrom = (serverNow, t0, t1) => ms(serverNow) ? ms(serverNow) - Math.round((t0 + t1) / 2) : 0;
  // in the interface's language (the divider text itself is matched by its fixed words, not the date)
  const fmtAt = at => { const o = {month: "short", day: "numeric", hour: "numeric", minute: "2-digit"}; try { return typeof SBI18N !== "undefined" && SBI18N.fmtD ? SBI18N.fmtD(new Date(at), o) : new Date(at).toLocaleString(undefined, o); } catch(e) { return ""; } };

  /* text: diff3 by line */
  const MARK = {mine: "─── Your edit on this device ───", end: "─── End of conflicting edit ───", theirsRe: /^─── Conflicting edit from your other device( \(.*\))? ───$/};
  const theirsMark = at => "─── Conflicting edit from your other device" + (at ? " (" + fmtAt(at) + ")" : "") + " ───";
  const hasMarks = t => typeof t === "string" && t.includes(MARK.mine) && t.includes(MARK.end);
  function lcs(a, b){
    let s = 0; while (s < a.length && s < b.length && a[s] === b[s]) s++;
    let ea = a.length, eb = b.length; while (ea > s && eb > s && a[ea - 1] === b[eb - 1]) { ea--; eb--; }
    const pairs = []; for (let i = 0; i < s; i++) pairs.push([i, i]);
    const n = ea - s, m = eb - s;
    if (n && m) {
      if (n * m > CAP.cells) return null;
      const w = m + 1, t = new Uint16Array((n + 1) * w);
      for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i * w + j] = a[s + i] === b[s + j] ? t[(i + 1) * w + j + 1] + 1 : Math.max(t[(i + 1) * w + j], t[i * w + j + 1]);
      let i = 0, j = 0;
      while (i < n && j < m) { if (a[s + i] === b[s + j]) { pairs.push([s + i, s + j]); i++; j++; } else if (t[(i + 1) * w + j] >= t[i * w + j + 1]) i++; else j++; }
    }
    for (let k = 0; k < a.length - ea; k++) pairs.push([ea + k, eb + k]);
    return pairs;
  }
  function diff3(base, mine, theirs){
    const pa = lcs(base, mine), pb = lcs(base, theirs);
    if (!pa || !pb) return null;
    const ma = new Map(pa), mb = new Map(pb), anchors = [];
    for (let i = 0; i < base.length; i++) if (ma.has(i) && mb.has(i)) anchors.push([i, ma.get(i), mb.get(i)]);
    anchors.push([base.length, mine.length, theirs.length]);
    const sameArr = (x, y) => x.length === y.length && x.every((v, i) => v === y[i]);
    const out = []; let bi = 0, ai = 0, ci = 0;
    for (const [i, a, c] of anchors) {
      const B = base.slice(bi, i), A = mine.slice(ai, a), C = theirs.slice(ci, c);
      if (sameArr(A, B)) out.push({ok: C}); else if (sameArr(C, B) || sameArr(A, C)) out.push({ok: A}); else out.push({mine: A, theirs: C, base: B});
      if (i < base.length) out.push({ok: [base[i]]});
      bi = i + 1; ai = a + 1; ci = c + 1;
    }
    return out;
  }
  function mergeText(base, mine, theirs, o){
    o = o || {}; mine = String(mine == null ? "" : mine); theirs = String(theirs == null ? "" : theirs);
    if (mine === theirs) return {text: mine, conflicts: 0};
    if (typeof base === "string") { if (mine === base) return {text: theirs, conflicts: 0}; if (theirs === base) return {text: mine, conflicts: 0}; }
    const whole = () => ({text: [MARK.mine, ...mine.split("\n"), theirsMark(o.theirsAt), ...theirs.split("\n"), MARK.end].join("\n"), conflicts: 1});
    if (typeof base !== "string") {
      if (!mine.trim()) return {text: theirs, conflicts: 0};
      if (!theirs.trim() || mine.includes(theirs)) return {text: mine, conflicts: 0};
      if (theirs.includes(mine)) return {text: theirs, conflicts: 0};
      return whole();
    }
    const parts = diff3(base.split("\n"), mine.split("\n"), theirs.split("\n"));
    if (!parts) return whole();
    const lines = []; let conflicts = 0;
    parts.forEach(p => {
      if (p.ok) { lines.push(...p.ok); return; }
      if (!p.base.length) { lines.push(...p.mine, ...p.theirs); return; }
      if (!p.mine.length) { lines.push(...p.theirs); return; }
      if (!p.theirs.length) { lines.push(...p.mine); return; }
      conflicts++; lines.push(MARK.mine, ...p.mine, theirsMark(o.theirsAt), ...p.theirs, MARK.end);
    });
    return {text: lines.join("\n"), conflicts};
  }
  function resolveText(text, choice){
    const out = []; let mode = 0, A = [], C = [];
    const flush = () => { if (choice === "mine") out.push(...A); else if (choice === "theirs") out.push(...C); else { out.push(...A); if (A.join("\n") !== C.join("\n")) out.push(...C); } };
    String(text).split("\n").forEach(ln => {
      if (mode === 0) { if (ln === MARK.mine) { mode = 1; A = []; C = []; } else out.push(ln); }
      else if (mode === 1) { if (MARK.theirsRe.test(ln)) mode = 2; else A.push(ln); }
      else if (ln === MARK.end) { flush(); mode = 0; } else C.push(ln);
    });
    if (mode === 1) out.push(MARK.mine, ...A); else if (mode === 2) out.push(MARK.mine, ...A, theirsMark(0), ...C);
    return out.join("\n");
  }
  function conflictParts(text){
    const lines = String(text).split("\n"), res = []; let mode = 0, A = [], C = [], at = "";
    lines.forEach(ln => {
      if (mode === 0) { if (ln === MARK.mine) { mode = 1; A = []; C = []; at = ""; } }
      else if (mode === 1) { if (MARK.theirsRe.test(ln)) { mode = 2; const m = /\((.*)\)/.exec(ln); at = m ? m[1] : ""; } else A.push(ln); }
      else if (ln === MARK.end) { res.push({mine: A.join("\n"), theirs: C.join("\n"), at}); mode = 0; } else C.push(ln);
    });
    return res;
  }

  /* values */
  const pickMine = o => {
    if (o.mineAt == null) return false;
    if (o.theirsAt == null) return true;
    return !(ms(o.theirsAt) - (o.mineAt + (o.skew || 0)) > SKEW_GUARD);
  };
  const shorten = v => { let s; try { s = typeof v === "string" ? v : JSON.stringify(v); } catch(e) { s = String(v); } s = s === undefined ? "(empty)" : s; return s.length > CAP.logChars ? s.slice(0, CAP.logChars) + "..." : s; };
  function mv(path, b, m, t, c){
    if (eq(m, t)) return m;
    if (c.hasBase) { if (eq(m, b)) return t; if (eq(t, b)) return m; }
    if (m === undefined) return t;
    if (t === undefined) return m;
    const key = path[path.length - 1];
    if (path.length === 1 && key === "schema" && typeof m === "number" && typeof t === "number") return Math.max(m, t);
    if (path.length === 1 && key === "status" && c.kind === "task" && (m === "done") !== (t === "done")) {
      const win = m === "done" ? m : t, lost = m === "done" ? t : m;
      c.losers.push({field: "status", lost, from: m === "done" ? "other" : "this"});
      return win;
    }
    if (isObj(m) && isObj(t)) return mo(isObj(b) ? b : undefined, m, t, c, path);
    if (Array.isArray(m) && Array.isArray(t)) return ma(Array.isArray(b) ? b : undefined, m, t, c, path);
    if (typeof m === "string" && typeof t === "string" && c.textKeys.includes(key)) {
      const r = mergeText(typeof b === "string" ? b : (c.hasBase ? "" : null), m, t, c.o);
      c.texts++; c.tconf += r.conflicts; c.textFields.add(path.join(".")); return r.text;
    }
    const mine = pickMine(c.o);
    c.losers.push({field: path.join("."), lost: mine ? t : m, from: mine ? "other" : "this"});
    return mine ? m : t;
  }
  function mo(b, m, t, c, path){
    const out = {};
    new Set([...Object.keys(t), ...Object.keys(m)]).forEach(k => { const v = mv(path.concat(k), b ? b[k] : undefined, m[k], t[k], c); if (v !== undefined) out[k] = v; });
    return out;
  }
  function ma(b, m, t, c, path){
    const all = [...m, ...t];
    if (all.length && all.every(x => isObj(x) && x.id != null)) return byId(b, m, t, c, path);
    let res;
    if (c.hasBase && b) {
      const rm = b.filter(x => !has(m, x)), rt = b.filter(x => !has(t, x));
      res = t.filter(x => !has(rm, x));
      m.forEach(x => { if (!has(res, x) && !has(b, x) && !has(rt, x)) res.push(x); });
    } else { res = t.slice(); m.forEach(x => { if (!has(res, x)) res.push(x); }); }
    if (res.length && res.every(x => isObj(x) && typeof x.at === "number")) res.sort((x, y) => x.at - y.at);
    return res;
  }
  function byId(b, m, t, c, path){
    const bm = new Map((b || []).map(x => [x.id, x])), mm = new Map(m.map(x => [x.id, x])), tm = new Map(t.map(x => [x.id, x]));
    const idsB = (b || []).map(x => x.id), idsM = m.map(x => x.id), idsT = t.map(x => x.id);
    const reordered = ids => !eq(idsB.filter(i => ids.includes(i)), ids.filter(i => idsB.includes(i)));
    const mineOrder = c.hasBase && reordered(idsM) && !reordered(idsT);
    const order = (mineOrder ? idsM : idsT).slice();
    (mineOrder ? idsT : idsM).forEach(i => { if (!order.includes(i)) order.push(i); });
    const out = [];
    order.forEach(id => {
      const bi = bm.get(id), mi = mm.get(id), ti = tm.get(id);
      if (mi && ti) out.push(eq(mi, ti) ? mi : mo(bi, mi, ti, c, path.concat(id)));
      else if (mi) { if (!(c.hasBase && bi !== undefined && eq(mi, bi))) out.push(mi); }
      else if (ti) { if (!(c.hasBase && bi !== undefined && eq(ti, bi))) out.push(ti); }
    });
    return out;
  }
  const titleOf = (kind, o) => {
    if (!isObj(o)) return "";
    const s = kind === "note" ? String(o.text || "").trim().split("\n")[0] : kind === "deck" || kind === "course" ? o.name : o.title;
    return String(s || "").slice(0, 40);
  };
  function histPush(obj, text, from, at){
    if (typeof text !== "string" || !text.trim()) return;
    const h = (Array.isArray(obj.hist) ? obj.hist : []).slice();
    if (h.some(x => x && x.text === text.slice(0, CAP.histChars))) return;
    h.push({at, from, text: text.slice(0, CAP.histChars)});
    obj.hist = h.sort((x, y) => (x.at || 0) - (y.at || 0)).slice(-CAP.hist);
  }
  function mergeItem(kind, base, mine, theirs, o){
    o = o || {}; const now = o.now || Date.now();
    if (base === undefined) base = null;
    const R = (merged, state, extra) => {
      const r = Object.assign({merged: copy(merged === undefined ? null : merged), state, conflict: false, losers: [], title: titleOf(kind, merged || mine || theirs || base)}, extra);
      if (kind === "meta" && isObj(r.merged) && typeof r.merged.schema === "number") r.merged.schema = Math.max(r.merged.schema, (mine && mine.schema) || 0, (theirs && theirs.schema) || 0);
      return r;
    };
    if (eq(mine, theirs)) return R(mine, "same");
    if (base !== null && eq(mine, base)) return R(theirs, "theirs");
    if (base !== null && eq(theirs, base)) return R(mine, "mine");
    const mt = isTomb(mine), tt = isTomb(theirs);
    if (mt || tt) {
      if (mt && tt) return R(theirs, "theirs");
      if (mt) {
        if (mine !== null && tombAt(mine) + (o.skew || 0) - ms(o.theirsAt) > DELETE_MARGIN && o.theirsAt != null) return R(mine, "deleted");
        return R(theirs, "restored");
      }
      if (theirs !== null && o.mineAt != null && (ms(o.theirsAt) || tombAt(theirs)) - (o.mineAt + (o.skew || 0)) > DELETE_MARGIN) return R(theirs, "deleted");
      return R(untomb(mine), "restored");
    }
    const c = {kind, o, hasBase: base !== null, losers: [], texts: 0, tconf: 0, textFields: new Set(), textKeys: TEXT_KEYS[kind] || []};
    const merged = mo(isObj(base) ? base : undefined, mine, theirs, c, []);
    if (kind === "task") {
      const RK = ["remote", "remoteSrc", "remoteWhy", "remoteAt", "remoteSig"], um = isObj(mine) && mine.remoteSrc === "user" && (mine.remote === "yes" || mine.remote === "no"), ut = isObj(theirs) && theirs.remoteSrc === "user" && (theirs.remote === "yes" || theirs.remote === "no");
      const w = um && ut ? ((Number(mine.remoteAt) || 0) >= (Number(theirs.remoteAt) || 0) ? mine : theirs) : um ? mine : ut ? theirs : null;
      if (w) RK.forEach(k => { if (w[k] === undefined) delete merged[k]; else merged[k] = w[k]; });
    }
    if (kind === "note" && c.texts) { [["this device", mine], ["other device", theirs]].forEach(([from, x]) => { if (x && x.text !== merged.text) histPush(merged, x.text, from, now); }); }
    if (Array.isArray(merged.history)) merged.history = merged.history.slice(-CAP.history);
    if (Array.isArray(merged.hist)) merged.hist = merged.hist.sort((x, y) => (x.at || 0) - (y.at || 0)).slice(-CAP.hist);
    // (anywhere in it: a flashcard's text is inside its deck)
    const anyMarks = v => typeof v === "string" ? hasMarks(v) : Array.isArray(v) ? v.some(anyMarks) : isObj(v) ? Object.keys(v).some(k => k !== "hist" && k !== "syncLog" && anyMarks(v[k])) : false;
    const marked = TEXT_KEYS[kind] ? anyMarks(merged) : false;
    if (c.tconf || marked) merged.conflict = {at: now, n: Math.max(1, c.tconf), theirsAt: ms(o.theirsAt) || now};
    else if (merged.conflict) delete merged.conflict;
    if (c.losers.length && kind !== "meta" && kind !== "backup") {
      merged.syncLog = (Array.isArray(merged.syncLog) ? merged.syncLog : []).concat(c.losers.map(l => ({at: now, field: l.field, lost: shorten(l.lost), from: l.from}))).slice(-CAP.log);
      if (kind === "task" && Array.isArray(merged.history)) c.losers.forEach(l => { if (/^(due|start|status|title|priority|time|courseId|type)$/.test(l.field)) merged.history = merged.history.concat([{at: now, text: "Sync: kept " + (l.from === "other" ? "the newer" : "this device's") + " " + l.field + "; the other value was " + shorten(l.lost)}]).slice(-CAP.history); });
    }
    return R(merged, "merged", {conflict: !!(c.tconf || marked), losers: c.losers, texts: c.texts});
  }
  return {mergeItem, mergeText, diff3, resolveText, conflictParts, hasMarks, isTomb, tombAt, untomb, skewFrom, pickMine, eq, MARK, CAP, SKEW_GUARD, DELETE_MARGIN, titleOf};
})();
/* SYNC-MERGE-END */

