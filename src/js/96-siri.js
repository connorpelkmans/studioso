/* ===== module: 96-siri.js ===== */
/* SIRI-START
   Ask Siri about your work (iPhone and iPad app only). Siri runs Studyboard's App Intents (ios-wrapper/native/StudyboardAskIntents.swift)
   without opening the app, so they can't run this page. Instead this module keeps a small copy of what Siri may answer about on the device:
   tasks with their due dates and marks, courses with their current grade and class times, and the class meetings of the next two weeks
   (worked out here, so rotating Day 1-6 / A-B schedules, days off and moved classes come out exactly as the Schedule shows them). It is
   written through StudyboardNative.siriData.save() into the app's own container, never to a server, and is deleted on sign-out.
   Grades are left out when the person turns "Siri can tell me my grades" off (per device). The native side reads it, answers, and indexes
   assignments and courses so Siri and Spotlight can find them by name. Shape: SIRI_V below; the Swift Codable types in SBSiriData.swift
   must match it (tests/siri.test.js checks both).
   On iOS 27 Siri can also change a task while the app is closed ("mark my lab report done", "move the essay to Monday", the Reminders
   App Schema in StudyboardReminders27.swift). Siri can't reach the account, so the change waits on the device; siriApplyUpdates() below
   makes it here, as a normal undoable change, when the app opens. */
const SIRI_V = 1, SIRI_MAX_TASKS = 600, SIRI_DAYS = 14;
const siriStr = (s, n) => { const t = String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; };
const siriDate = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
const siriTime = s => typeof s === "string" && /^\d{2}:\d{2}$/.test(s) ? s : "";
const siriNum = v => typeof v === "number" && isFinite(v) ? Math.round(v * 10) / 10 : null;
/* in: {now, today, grades, tasks:[task], courses:[course], courseLabel(c), gradeItems:[{id, pct, mark, letter}], courseGrade(c) -> {pct, letter, marked} | null,
        timesText(c) -> "Mon, Wed · 10–10:50 AM", classes:[{courseId, kind, date, start, end, where}],
        plan: {items:[{id, title, courseId, hours}], hours, doneHours} | null (Today's Plan, in its order), focusMins} */
function siriSnapshot(i){
  const grades = !!i.grades, today = i.today, marks = new Map();
  if (grades) (i.gradeItems || []).forEach(g => { if (g && g.id && siriNum(g.pct) != null) marks.set(g.id, {pct: siriNum(g.pct), text: siriStr(g.mark, 24), letter: siriStr(g.letter, 4)}); });
  const courses = (i.courses || []).filter(c => c && c.id && !c.archived && !c.dropped).map(c => {
    const o = {id: String(c.id), name: siriStr(c.name || c.code, 80) || "Course", code: siriStr(c.code, 24), room: siriStr(c.room, 60), times: ""};
    try { o.times = siriStr(i.timesText ? i.timesText(c) : "", 120); } catch (e) { o.times = ""; }
    // who teaches it and how to reach them (from Canvas, Blackboard, Brightspace and the rest, or typed in), so Siri can say
    // "who teaches chem", "my bio professor's email", "chem office hours". The teaching team is the school's list, kept on the
    // course under the school's key ({staff: [{name, email, role}]}); only names, roles and school emails
    const inst = siriStr(c.instructor, 160), office = siriStr(c.office || c.officeHours, 160), cr = siriNum(c.credits);
    if (inst) o.instructor = inst;
    if (office) o.office = office;
    if (cr != null && cr > 0) o.credits = cr;
    const seen = new Set(), staff = [];
    Object.keys(c).forEach(k => { const v = c[k]; if (v && typeof v === "object" && !Array.isArray(v) && Array.isArray(v.staff)) v.staff.forEach(u => {
      const name = siriStr(u && u.name, 80); if (!name || seen.has(name.toLowerCase()) || staff.length >= 6) return; seen.add(name.toLowerCase());
      const email = siriStr(u.email, 120), role = siriStr(u.role, 30); staff.push(Object.assign({name}, role ? {role} : {}, /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? {email} : {})); }); });
    if (staff.length) o.staff = staff;
    if (grades) { let g = null; try { g = i.courseGrade ? i.courseGrade(c) : null; } catch (e) { g = null; } if (g && siriNum(g.pct) != null) o.grade = {pct: siriNum(g.pct), letter: siriStr(g.letter, 4), marked: siriNum(g.marked)}; }
    // where the course stands, worked out by the grade calculator: pass mark, goal, what's needed on the rest for each letter
    if (grades) { let st = ""; try { st = i.standing ? siriStr(i.standing(c), 700) : ""; } catch (e) { st = ""; } if (st) o.standing = st; }
    return o;
  });
  const known = new Set(courses.map(c => c.id));
  // What Siri is asked about: real work (not Exam Prep sessions or the steps of a broken-down task), open work first, then recent and marked work
  const real = (i.tasks || []).filter(t => t && t.id && !t.prepFor && !t.breakdownOf && siriStr(t.title, 2));
  const open = real.filter(t => t.status !== "done" && !t.archivedTerm), done = real.filter(t => !open.includes(t));
  const byDue = (a, b) => ((a.due || "9999") + (a.time || "")).localeCompare((b.due || "9999") + (b.time || ""));
  const recent = (a, b) => (Number(b.doneAt) || 0) - (Number(a.doneAt) || 0) || String(b.due).localeCompare(String(a.due));
  const pick = open.sort(byDue).concat(done.filter(t => marks.has(t.id) || (t.due && t.due >= addDaysPure(today, -30))).sort(recent)).slice(0, SIRI_MAX_TASKS);
  const tasks = pick.map(t => {
    const o = {id: String(t.id), title: siriStr(t.title, 140), course: known.has(t.courseId) ? String(t.courseId) : "", type: siriStr(t.type, 24), due: siriDate(t.due), time: siriDate(t.due) ? siriTime(t.time) : "", done: t.status === "done",
      created: Number(t.created) > 0 ? Number(t.created) : 0, doneAt: t.status === "done" && Number(t.doneAt) > 0 ? Number(t.doneAt) : 0, flag: t.priority === "high" || t.priority === "urgent"};
    if (marks.has(t.id)) o.mark = marks.get(t.id);
    return o;
  });
  const classes = (i.classes || []).filter(m => m && known.has(m.courseId) && siriDate(m.date) && siriTime(m.start) && siriTime(m.end))
    .map(m => ({course: String(m.courseId), kind: siriStr(m.kind, 24), date: m.date, start: m.start, end: m.end, where: siriStr(m.where, 60)}))
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 400);
  // Today's Plan as the app shows it, for "what should I work on" and "how much do I have today" (only for the day it was made)
  const mins = h => Math.max(0, Math.round((Number(h) || 0) * 60));
  const p = i.plan && Array.isArray(i.plan.items) ? i.plan : null;
  const plan = p ? {day: today, mins: mins(p.hours), done: mins(p.doneHours),
    items: p.items.filter(x => x && x.id && mins(x.hours) > 0 && siriStr(x.title, 2)).slice(0, 30)
      .map(x => ({id: String(x.id), title: siriStr(x.title, 140), course: known.has(x.courseId) ? String(x.courseId) : "", mins: mins(x.hours)}))} : null;
  // calendar events (not classes): two weeks back to four months ahead, each with where it is and its notes
  const events = (i.events || []).filter(e => e && siriStr(e.title, 2) && siriDate(e.date)).map(e => {
    const o = {id: String(e.id || ""), title: siriStr(e.title, 140), course: known.has(e.courseId) ? String(e.courseId) : "", kind: siriStr(e.label, 24), date: e.date,
      start: e.allDay ? "" : siriTime(e.start), end: e.allDay ? "" : siriTime(e.end), where: siriStr(e.where, 80)};
    const nt = siriStr(e.notes, 300); if (nt) o.notes = nt;
    return o;
  }).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 400);
  const out = {v: SIRI_V, at: Number(i.now) || 0, grades, tasks, courses, classes};
  if (events.length) out.events = events;
  if (plan) out.plan = plan;
  const fm = Math.round(Number(i.focusMins)); if (fm >= 1 && fm <= 180) out.focus = fm;
  return out;
}
// The app's addDays, without depending on it (this part is tested on its own)
function addDaysPure(s, n){ const [y, m, d] = String(s).split("-").map(Number); const x = new Date(y, m - 1, d + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; }
/* One change Siri asked for, as the task it makes ({id, task, title?, done?, due?, time?, clearDue?, flagged?, course?}); null when nothing changes.
   courseOk(id) says whether a course id exists. Time is kept when only the day moves. */
function siriUpdated(t, u, now, courseOk){
  if (!t || !u) return null;
  const n = JSON.parse(JSON.stringify(t)), was = JSON.stringify(t);
  const title = siriStr(u.title, 200); if (title) n.title = title;
  if (u.clearDue === true) { n.due = ""; n.time = ""; }
  else if (siriDate(u.due)) { n.due = u.due; n.time = siriTime(u.time) || (siriDate(t.due) ? siriTime(t.time) : ""); if (n.start && n.start > n.due) n.start = n.due; }
  if (u.done === true && n.status !== "done") Object.assign(n, {status: "done", doneAt: now, pct: 100});
  if (u.done === false && n.status === "done") { n.status = "todo"; delete n.doneAt; }
  if (u.flagged === true && n.priority !== "urgent") n.priority = "high";
  if (u.flagged === false && (n.priority === "high" || n.priority === "urgent")) n.priority = "med";
  if (typeof u.course === "string") { if (u.course === "inbox") n.courseId = ""; else if (courseOk(u.course)) n.courseId = u.course; }
  return JSON.stringify(n) === was ? null : n;
}
/* The library: what Ask Studyboard searches with the app closed, so a student can ask about anything in Studyboard, not only what's
   due ("what did my notes say about mitosis?", "what was the feedback on my lab report?", "where's the study group on Thursday?",
   "what does the syllabus say about late work?", "what's on slide 12 of the chem lecture?"). Short passages, each with what it is
   and where it's from: notes and whiteboards, calendar events, tasks with their details and the school's feedback, announcements,
   syllabi, files (what they're about, then the text read from inside them, page by page), lecture transcripts and flashcards.
   The native side searches it by keyword and by meaning on the phone (StudyboardAskSearch.swift). Kept under SIRI_LIB_CHARS:
   when there's more, the most useful kinds and active courses come first. Marks and the school's scores only when grades are on.
   in: {now, grades, courses, tasks, gradeItems, fbText(t, marks), notes:[{id, text, courseId, archived, board, typed}], events (raw),
        files:[{id, name, courseId, desc, summary, kind, url, updated}], chunks:[{fid, label, page, part, text}], lectures:[{fid, part, text}],
        decks:[{id, name, courseId, archived, cards:[{id, front, back}]}], lms:[{site, news:[{courseId, title, text, date}], syl:[{courseId, text}]}],
        courseLabel(c), daysLabel(days)} */
const SIRI_LIB_V = 1, SIRI_LIB_CHARS = 3500000, SIRI_LIB_DOC = 1600, SIRI_LIB_PER_FILE = 160;
const siriClean = s => String(s == null ? "" : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, " ").replace(/<[^>]{0,200}>/g, " ").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
// a long text in passages of about n characters, cut at a paragraph, a sentence or a space
function siriChunks(text, n){
  const t = siriClean(text), out = []; n = n || 1200;
  for (let i = 0; i < t.length;) {
    let j = Math.min(t.length, i + n);
    if (j < t.length) { const w = t.slice(i, j), k = Math.max(w.lastIndexOf("\n\n"), w.lastIndexOf(". "), w.lastIndexOf("? "), w.lastIndexOf("! ")); j = k > n * 0.5 ? i + k + 1 : (w.lastIndexOf(" ") > n * 0.5 ? i + w.lastIndexOf(" ") : j); }
    const p = t.slice(i, j).trim(); if (p) out.push(p); i = j;
  }
  return out;
}
function siriLibrary(i){
  const grades = !!i.grades, courses = new Map((i.courses || []).filter(c => c && c.id).map(c => [String(c.id), c]));
  const label = id => { const c = courses.get(String(id || "")); if (!c) return ""; try { return siriStr(i.courseLabel ? i.courseLabel(c) : c.code || c.name, 60); } catch (e) { return siriStr(c.code || c.name, 60); } };
  const active = id => { const c = courses.get(String(id || "")); return !c || (!c.archived && !c.dropped); };
  const marks = new Map(); if (grades) (i.gradeItems || []).forEach(g => { if (g && g.id && siriNum(g.pct) != null) marks.set(g.id, g); });
  const buckets = [[], [], [], [], [], [], [], [], []];
  const add = (b, d) => { const x = siriClean(d.x).slice(0, SIRI_LIB_DOC); if (!x && !d.t) return; const o = {k: d.k, id: String(d.id), t: siriStr(d.t, 140)}; const c = String(d.c || ""); if (courses.has(c)) o.c = c; if (siriDate(d.d)) o.d = d.d; if (d.s) o.s = siriStr(d.s, 120); o.x = x; buckets[b].push(o); };
  // 0: notes and whiteboards (the student's own words), in passages
  (i.notes || []).filter(n => n && n.id).sort((a, b) => (a.archived ? 1 : 0) - (b.archived ? 1 : 0)).forEach(n => {
    const body = n.board ? siriClean(n.typed) : siriClean(n.text); if (!body && !n.board) return;
    const head = n.board ? siriStr(String(n.text || "").split("\n")[0], 90) || "Whiteboard" : siriStr(body.replace(/^#{1,6}\s+/, "").split("\n")[0], 90);
    const parts = body ? siriChunks(body, 1400) : [""];
    parts.forEach((p, k) => add(0, {k: n.board ? "board" : "note", id: n.id + (k ? "#" + k : ""), c: n.courseId, t: head, x: p, s: (n.board ? "Whiteboard" : "Note") + (label(n.courseId) ? " in " + label(n.courseId) : "") + (parts.length > 1 ? ", part " + (k + 1) : "")}));
  });
  // 1: calendar events with everything about them
  (i.events || []).filter(e => e && e.id && siriStr(e.title, 2)).forEach(e => {
    let days = ""; try { days = e.repeat && i.daysLabel ? i.daysLabel(e.repeat.days) : ""; } catch (x) { days = ""; }
    const when = e.repeat ? "Every " + (days || "week") + (siriDate(e.date) ? " from " + e.date : "") + (siriDate(e.repeat.until) ? " until " + e.repeat.until : "") : (siriDate(e.date) ? e.date + (e.allDay && siriDate(e.endDate) && e.endDate > e.date ? " to " + e.endDate : "") : "");
    const time = e.allDay ? "all day" : siriTime(e.start) ? siriTime(e.start) + (siriTime(e.end) ? " to " + siriTime(e.end) : "") : "";
    add(1, {k: "event", id: e.id, c: e.courseId, d: e.repeat ? "" : e.date, t: e.title, s: "Calendar event",
      x: [e.label ? "Type: " + e.label : "", when ? "When: " + when + (time ? ", " + time : "") : "", e.where ? "Where: " + e.where : "", label(e.courseId) ? "Course: " + label(e.courseId) : "", e.notes ? "Notes: " + e.notes : ""].filter(Boolean).join("\n")});
  });
  // 2: tasks with their details, and what the school site says (feedback, rubric, submitted, late, the mark)
  (i.tasks || []).filter(t => t && t.id && !t.prepFor && !t.breakdownOf && siriStr(t.title, 2)).forEach(t => {
    let fb = ""; try { fb = i.fbText ? siriClean(i.fbText(t, grades)) : ""; } catch (x) { fb = ""; }
    const m = marks.get(t.id), steps = (t.checklist || []).filter(x => x && x.text).map(x => (x.done ? "[done] " : "") + x.text).join("; ");
    add(2, {k: "task", id: t.id, c: t.courseId, d: t.due, t: t.title, s: (siriStr(t.type, 24) || "Task") + (label(t.courseId) ? " in " + label(t.courseId) : ""),
      x: [t.type ? "Type: " + t.type : "", label(t.courseId) ? "Course: " + label(t.courseId) : "", siriDate(t.due) ? "Due: " + t.due + (siriTime(t.time) ? " " + t.time : "") : "No due date", "Status: " + (t.status === "done" ? "done" : t.status === "doing" ? "in progress" : "not done"),
        t.priority === "high" || t.priority === "urgent" ? "Marked important" : "", m ? "Mark: " + (m.mark ? m.mark + " " : "") + "(" + siriNum(m.pct) + "%" + (m.letter ? ", " + m.letter : "") + ")" : "",
        t.notes ? "Notes: " + t.notes : "", steps ? "Steps: " + steps : "", t.reading ? "Reading: " + t.reading : "", t.location ? "Where: " + t.location : "", t.team ? "Group: " + t.team : "", fb ? "From the school site: " + fb : ""].filter(Boolean).join("\n")});
  });
  // 3: announcements and syllabi from the school site
  (i.lms || []).forEach(L => {
    (L && L.news || []).forEach((n, k) => { if (n && (n.title || n.text)) add(3, {k: "news", id: "n" + k + ":" + (n.courseId || "") + ":" + siriStr(n.title, 40), c: n.courseId, d: String(n.date || "").slice(0, 10), t: n.title || "Announcement", s: "Announcement" + (label(n.courseId) ? " in " + label(n.courseId) : "") + (L.site ? " on " + L.site : ""), x: n.text}); });
    (L && L.syl || []).forEach(sy => { if (!sy || !sy.text) return; siriChunks(sy.text, 1400).slice(0, 40).forEach((p, k) => add(3, {k: "syllabus", id: "s:" + (sy.courseId || "") + ":" + k, c: sy.courseId, t: (label(sy.courseId) || "Course") + " syllabus", s: (label(sy.courseId) || "Course") + " syllabus" + (k ? ", part " + (k + 1) : ""), x: p})); });
  });
  // 4: files: what each one is (name, description, its summary and key terms)
  const files = new Map((i.files || []).filter(f => f && f.id).map(f => [String(f.id), f]));
  files.forEach(f => {
    const sm = f.summary || null, terms = sm && Array.isArray(sm.keyTerms) ? sm.keyTerms.filter(k => k && k.term).map(k => k.term + (k.definition ? ": " + k.definition : "")).join("; ") : "";
    let host = ""; if (f.kind === "link") { try { host = new URL(f.url).hostname; } catch (x) { host = ""; } }
    add(4, {k: "file", id: f.id, c: f.courseId, t: f.name || "File", s: (f.kind === "link" ? "Link" : "File") + (label(f.courseId) ? " in " + label(f.courseId) : ""),
      x: [host ? "Link to " + host : "", f.desc ? "About: " + f.desc : "", sm && sm.overview ? "Summary: " + sm.overview : "", sm && Array.isArray(sm.keyPoints) && sm.keyPoints.length ? "Key points: " + sm.keyPoints.join("; ") : "", terms ? "Key terms: " + terms : ""].filter(Boolean).join("\n")});
  });
  // 5: flashcards
  (i.decks || []).filter(d => d && Array.isArray(d.cards)).sort((a, b) => (a.archived ? 1 : 0) - (b.archived ? 1 : 0)).forEach(d => d.cards.slice(0, 1500).forEach(c => {
    if (c && (c.front || c.back)) add(5, {k: "card", id: c.id || d.id + ":" + siriStr(c.front, 30), c: d.courseId, t: siriStr(c.front, 140), s: "Flashcard in " + (siriStr(d.name, 60) || "a deck"), x: "Q: " + siriClean(c.front) + "\nA: " + siriClean(c.back)});
  }));
  // 6: the text inside files, page by page: active courses' and the newest files first, up to SIRI_LIB_PER_FILE passages a file
  const fileRank = fid => { const f = files.get(String(fid)); return f ? (active(f.courseId) ? 0 : 1e13) - (Number(f.updated) || 0) : 2e13; };
  const per = new Map();
  (i.chunks || []).filter(x => x && x.text && files.has(String(x.fid))).sort((a, b) => fileRank(a.fid) - fileRank(b.fid) || (a.page - b.page) || (a.part - b.part)).forEach(x => {
    const n = (per.get(x.fid) || 0) + 1; per.set(x.fid, n); if (n > SIRI_LIB_PER_FILE) return;
    const f = files.get(String(x.fid)), where = x.label && x.page ? x.label.toLowerCase() + " " + x.page : x.part > 1 ? "part " + x.part : "";
    add(6, {k: "page", id: x.fid + ":" + (x.page || 0) + ":" + (x.part || 0), c: f.courseId, t: f.name || "File", s: (f.name || "File") + (where ? ", " + where : ""), x: x.text});
  });
  // 7: lecture transcripts
  (i.lectures || []).filter(x => x && x.text && files.has(String(x.fid))).forEach(x => { const f = files.get(String(x.fid)); add(7, {k: "lecture", id: x.fid + "#" + x.part, c: f.courseId, t: f.name || "Lecture", s: "Lecture recording " + (f.name || "") + ", part " + x.part, x: x.text}); });
  // within the budget, kind by kind (an archived course's things after the rest of their kind)
  const docs = []; let used = 0;
  for (const b of buckets) {
    const list = b.filter(d => active(d.c)).concat(b.filter(d => !active(d.c)));
    for (const d of list) { const n = d.x.length + (d.t || "").length + (d.s || "").length + 40; if (used + n > SIRI_LIB_CHARS) continue; used += n; docs.push(d); }
  }
  return {v: SIRI_LIB_V, at: Number(i.now) || 0, grades, docs};
}
/* SIRI-PURE-END */
(() => {
  const nb = () => { const n = window.StudyboardNative; return n && n.siriData && typeof n.siriData.save === "function" ? n.siriData : null; };
  const GRADES_KEY = "studyboard:siriGrades";
  const gradesOn = () => { try { return localStorage.getItem(GRADES_KEY) !== "0"; } catch (e) { return true; } };
  function input(){
    const today = todayISO(), G = window.SBGRADES;
    let classes = [];
    try {
      classes = schOccurrences(today, addDays(today, SIRI_DAYS - 1)).filter(o => o.type === "meet" && !o.skipped && o.c)
        .map(o => ({courseId: o.c.id, kind: o.label, date: o.date, start: o.start, end: o.end, where: o.where || (o.m && o.m.where) || o.c.room || ""}));
    } catch (e) { classes = []; }
    let plan = null;
    try {
      const F = typeof FOCUS !== "undefined" && FOCUS && FOCUS.today === today ? FOCUS : computeFocus();
      if (F && Array.isArray(F.ranked)) plan = {hours: F.planned, doneHours: F.doneToday,
        items: F.ranked.filter(x => x && x.t && x.alloc > 0 && x.t.status !== "done" && !x.t.archivedTerm && !(x.t.courseId && courseOf(x.t.courseId) && (courseOf(x.t.courseId).archived || courseOf(x.t.courseId).dropped))).map(x => ({id: x.t.id, title: x.t.title, courseId: x.t.courseId, hours: x.alloc}))};
    } catch (e) { plan = null; }
    let focusMins = 0; try { focusMins = pomoCfg().focus; } catch (e) {}
    let events = [];
    try {
      events = schOccurrences(addDays(today, -14), addDays(today, 120)).filter(o => o.type === "event" && !o.skipped && o.ovn !== "tail")
        .map(o => ({id: o.id, title: o.title, courseId: o.course ? o.course.id : "", label: o.label, date: o.date, start: o.ovn === "head" ? o.ds : o.start, end: o.ovn === "head" ? o.de : o.end, allDay: !!o.allDay, where: o.where, notes: o.ev && o.ev.notes}));
    } catch (e) { events = []; }
    return {now: Date.now(), today, grades: gradesOn(), tasks: allTasks(), courses: coursesArr(), plan, focusMins, events,
      gradeItems: G && typeof G.items === "function" ? (() => { try { return G.items(); } catch (e) { return []; } })() : [],
      courseGrade: c => { const g = G && typeof G.now === "function" ? G.now(c) : null; return g && g.pct != null ? {pct: g.pct, letter: g.letter, marked: g.marked} : null; },
      standing: (() => { let m = null; return c => { if (!m) { m = new Map(); try { (G && typeof G.siri === "function" ? G.siri() : []).forEach(x => m.set(x.courseId, x.line)); } catch (e) {} } return m.get(c.id) || ""; }; })(),
      timesText: c => courseTimesText(c), classes};
  }
  // The library (siriLibrary above): built less often, since it reads the text of every file
  async function libInput(){
    const G = window.SBGRADES, base = input();
    let files = {chunks: [], lectures: []}; try { if (window.SBSEARCH && SBSEARCH.siriFiles) files = await SBSEARCH.siriFiles(); } catch (e) {}
    let lms = []; try { lms = window.SBLMS_SIRI ? SBLMS_SIRI() : []; } catch (e) { lms = []; }
    const notes = Object.values(state.notes || {}).filter(n => n && n.id).map(n => {
      let board = false; try { board = typeof isWhiteboard === "function" && isWhiteboard(n); } catch (e) {}
      const typed = board ? (n.wbItems || []).filter(it => it && it.k === "t" && it.s).sort((a, b) => a.y - b.y || a.x - b.x).map(it => it.s.trim()).join("\n") : "";
      return {id: n.id, text: n.text, courseId: n.courseId, archived: !!n.archived, board, typed};
    });
    return {now: Date.now(), grades: base.grades, courses: allCourses(), tasks: base.tasks, gradeItems: base.gradeItems,
      fbText: window.SBLMS_FBTEXT || null, notes, events: eventsArr(), files: Object.values(state.files || {}), chunks: files.chunks, lectures: files.lectures,
      decks: Object.values(state.decks || {}), lms, courseLabel: c => courseLabel(c), daysLabel: d => daysLabel(d)};
  }
  const libOk = () => { const S = nb(); return S && typeof S.saveLibrary === "function" ? S : null; };
  let libLast = 0, libSig = "", libBusy = false, gone = false;
  async function pushLib(force){
    const S = libOk(); if (!S || libBusy || gone) return;
    if (!force && Date.now() - libLast < 10 * 60000) return;
    libBusy = true; libLast = Date.now();
    try {
      const lib = siriLibrary(await libInput()), json = JSON.stringify(Object.assign({}, lib, {at: 0}));
      let h = 0x811c9dc5; for (let k = 0; k < json.length; k++) { h ^= json.charCodeAt(k); h = Math.imul(h, 16777619) >>> 0; }
      const sig = json.length + ":" + h;
      if (sig !== libSig && !gone && await S.saveLibrary(lib)) libSig = sig;
    } catch (e) { console.warn("siri library", e); }
    finally { libBusy = false; }
  }
  let last = "", t = null;
  function push(){
    clearTimeout(t); t = null;
    const S = nb(); if (!S || gone) return;
    let snap; try { snap = siriSnapshot(input()); } catch (e) { console.warn("siri snapshot", e); return; }
    const sig = JSON.stringify(Object.assign({}, snap, {at: 0}));
    if (sig === last) return;
    last = sig;
    S.save(snap).catch(() => { last = ""; });
  }
  const soon = () => { if (nb() && !t) t = setTimeout(push, 2000); };
  // (tests only: tests/siri-library.e2e.js)
  if (window.__SB_TEST) window.__sbSiri = {lib: async () => { libLast = 0; await pushLib(true); }, snap: () => siriSnapshot(input())};
  hook("boot", () => { if (!nb()) return; setTimeout(push, 3000); setInterval(push, 15 * 60000); setTimeout(() => pushLib(true), 20000); setInterval(() => pushLib(false), 30 * 60000); });
  hook("changed", soon);
  hook("render", soon);
  // leaving the app: write it now, it's what Siri sees until the app is opened again
  document.addEventListener("visibilitychange", () => { if (document.hidden && nb()) { push(); pushLib(false); } });
  // signing out, once it's confirmed, deletes it (and its Spotlight entries), and nothing is written again before the page reloads
  window.addEventListener("sb:signing-out", () => { if (nb()) { gone = true; nb().clear(); } });
  // Changes Siri made while the app was closed: applied once the tasks have loaded, acknowledged only after they're saved
  let applying = false;
  async function applyUpdates(){
    const S = nb(); if (!S || applying || typeof S.drainUpdates !== "function") return;
    applying = true;
    try {
      const items = await S.drainUpdates(); if (!items.length) return;
      const changes = [], acked = [];
      items.slice(0, 50).forEach(u => {
        if (!u || typeof u.id !== "string") return;
        acked.push(u.id);  // a task that's gone is acknowledged too, so it isn't tried forever
        const t = typeof u.task === "string" ? state.tasks[u.task] : null; if (!t) return;
        const prev = changes.find(c => c.id === t.id), n = siriUpdated(prev ? prev.after : t, u, Date.now(), id => !!state.courses[id]);
        if (!n) return;
        if (n.status !== t.status) n.order = nextOrder(n.status);
        if (prev) prev.after = n; else changes.push({kind: "task", id: t.id, after: n});
      });
      if (changes.length) applyChanges(changes, changes.length === 1 ? `Siri updated ${siriStr(changes[0].after.title, 40)}` : `Siri updated ${changes.length} tasks`);
      if (acked.length) await S.ackUpdates(acked);
      last = ""; push();
    } catch (e) { console.warn("siri updates", e); }
    finally { applying = false; }
  }
  hook("boot", () => { if (nb()) setTimeout(applyUpdates, 4000); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && nb()) setTimeout(applyUpdates, 800); });
  window.SBSIRI = {
    available: () => !!nb(),
    gradesOn,
    setGrades: on => { try { localStorage.setItem(GRADES_KEY, on ? "1" : "0"); } catch (e) {} last = ""; push(); },
    refresh: () => { last = ""; push(); },
    snapshot: () => siriSnapshot(input())
  };
})();
/* SIRI-END */
