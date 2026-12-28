/* ===== module: 99-class-sessions.js: every class of a course, each with its own page ===== */
/* Class pages. A course's Classes tab lists every class meeting across the term (lectures, labs, discussions, tutorials,
   office hours), week by week. Each one opens its class page: the notes, slides and files for that class (typed notes,
   uploads, Google Drive files), and its recording with the transcript and summary.
   The same class page opens from a class on the Schedule, and the course's Lecture Notes folder in Files shows the same
   things grouped by class, so a class's material is in one place wherever you look.

   A class is one occurrence of a course meeting, keyed like the Schedule keys it: "date|start|kind" (the usual date, so a
   class moved for one week keeps its key). Notes and files belong to a class by carrying that key as `cls` (with their
   courseId); nothing else is stored. Recordings carry `cls` too, and an older recording without one is matched to the class
   it was made in (same day, during or just after the class). Uploads from a class page go to the course's Lecture Notes
   folder, and in Google Drive or OneDrive to <course>/Lectures/<date> <class>. The term's dates are guessed from the course's
   own dates until the student sets them (course.classDates {from, until}). */
var SBCLS = null;
(() => {
  const SV = (p, s) => `<svg viewBox="0 0 24 24" width="${s || 18}" height="${s || 18}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${p}</svg>`;
  const IC = {
    note: p => SV('<path d="M4 4h16v10l-6 6H4z"/><path d="M14 20v-6h6"/>', p),
    file: p => SV('<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>', p),
    cap: p => SV('<rect x="2.5" y="3.5" width="19" height="12.5" rx="2.2"/><path d="M12 16v3.5M8 20.5h8"/><circle cx="12" cy="9.75" r="3.2" fill="currentColor" stroke="none"/>', p),
    mic: p => SV('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', p),
    sum: p => SV('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 12l2 2 4-4"/>', p),
    board: p => SV('<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M7 13l3-3 3 2 4-4M8 21l4-4 4 4"/>', p),
    up: p => SV('<path d="M12 16V4M7 9l5-5 5 5"/><path d="M5 20h14"/>', p),
    link: p => SV('<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>', p),
    plus: p => SV('<path d="M12 5v14M5 12h14"/>', p),
    prev: p => SV('<path d="M15 18l-6-6 6-6"/>', p),
    next: p => SV('<path d="M9 18l6-6-6-6"/>', p),
    cam: p => SV('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', p),
    pen: p => SV('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>', p),
    folder: p => SV('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', p)
  };
  const DRIVE = () => (window.SBCLOUD && SBCLOUD.icons && SBCLOUD.icons.google) || IC.file(16);
  // OneDrive's cloud logo, drawn (the shared logo is a small picture that blurs at button size). Its viewBox is trimmed to the
  // cloud itself so it sits centred in the button like Google Drive's
  const ONEDRIVE = () => '<svg class="od-lg" viewBox="1.4 4 29.9 22" aria-hidden="true" focusable="false"><path d="M12.2 11.19l6.72 4.03 4-1.69A6.48 6.48 0 0 1 25.5 13c.15 0 .29 0 .44.02a10 10 0 0 0-18.04-3.02L8 10a7.96 7.96 0 0 1 4.2 1.19z" fill="#0364b8"/><path d="M12.2 11.19A7.96 7.96 0 0 0 8 10h-.1a8 8 0 0 0-6.46 12.57l5.92-2.49 2.64-1.11 5.86-2.47 3.06-1.29z" fill="#0078d4"/><path d="M25.94 13.02A6.6 6.6 0 0 0 25.5 13a6.48 6.48 0 0 0-2.58.53l-4 1.69 1.16.7 3.81 2.27 1.66 1 5.68 3.4a6.5 6.5 0 0 0-5.29-9.57z" fill="#1490df"/><path d="M25.55 19.18l-1.66-.99-3.81-2.28-1.16-.7-3.06 1.29-5.86 2.47-2.64 1.11-5.92 2.49A7.99 7.99 0 0 0 8 26h17.5a6.5 6.5 0 0 0 5.72-3.41z" fill="#28a8ea"/></svg>';
  const BRAND = p => p === "google" ? DRIVE() : p === "microsoft" ? ONEDRIVE() : "";
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const isLec = f => !!f && f.folderId === "lectures";
  const dOf = ms => { const d = new Date(Number(ms) || Date.now()); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const minOfDay = ms => { const d = new Date(Number(ms) || 0); return d.getHours() * 60 + d.getMinutes(); };
  const tMin = t => { const [h, m] = String(t || "0:0").split(":").map(Number); return (h || 0) * 60 + (m || 0); };
  const keyParts = k => { const [date, start, ...kind] = String(k || "").split("|"); return {date, start, kind: kind.join("|") || "Class"}; };
  const day = (d, o) => parse(d).toLocaleDateString(undefined, o || {weekday: "short", month: "short", day: "numeric"});
  const NUMBERED = k => k !== "Office Hours";
  /* Classes also come from calendar events linked to the course (a school calendar's "NK1 Module 8, Class 3 · Lecture"):
     a timed event whose label is a kind of class, or that has no label */
  const CLASS_KIND = /lecture|lab|discussion|tutorial|seminar|recitation|class|studio|clinical|practicum|workshop|office hours|section|lesson/i;
  // An event with no label only counts when it looks like a class: it repeats, names a kind of class, or is titled with the course.
  // Imported deadlines ("Forms DUE", "Essay submission") are timed events too: a clear deadline word always rules one out,
  // and a softer one (plan, report, exam) does unless the title also names a kind of class ("Exam Review Lecture" stays)
  const DUE_WORD = /\bdue\b|deadline|submi(t|ssion)|lab report|\bcloses?\b|\bopens?\b/i;
  const DEADLINE = /assignment|\bexam\b|midterm|\bquiz|\btest\b|\bforms?\b|\bplan\b|\breport\b|\bessay\b|\bpaper\b|\bproject\b|portfolio|reflection|\bavailable\b/i;
  const OWN_TIME = /\bstudy (group|session|hall|time|block|night|date|buddies|buddy|party|sesh|circle)s?\b|\bgroup study\b|\b(group|team|club|project|committee) (meeting|session|call|work)s?\b|\bmeet ?ups?\b|\bclub\b|\bpractice\b|\bshifts?\b|\bgym\b|\bworkouts?\b|\bhomework\b|\btutoring\b/i;
  const squash = x => String(x || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const namesCourse = ev => { const c = state.courses && state.courses[ev.courseId], t = squash(ev.title); if (!c || !t) return false;
    return [c.code, c.name].map(squash).some(k => k && (t === k || (t.includes(k) && t.length <= k.length + 12))); };
  const isClassEvent = ev => !!ev && !!ev.courseId && !ev.allDay && !!ev.start && (ev.label ? CLASS_KIND.test(ev.label)
    : unlabeledClass(ev));
  function unlabeledClass(ev){
    const t = ev.title || "";
    if (DUE_WORD.test(t)) return false;
    // your own time linked to a course (a weekly study group, a team meeting) repeats too, but it isn't a class: it isn't numbered,
    // asks for no lecture notes and doesn't move the term's dates ("Chem Lab Study Group" included)
    if (OWN_TIME.test(t)) return false;
    if (CLASS_KIND.test(t)) return true;
    return !DEADLINE.test(t) && (!!(ev.repeat && ev.repeat.days && ev.repeat.days.length) || namesCourse(ev));
  }
  // A class's key: "date|start|kind" (the usual date and time, so a class moved for one week keeps it)
  const classKey = o => o.type === "meet" ? o.key : `${o.orig}|${(o.ev && o.ev.start) || o.start}|${o.label || "Class"}`;
  const courseIdOf = o => o.type === "meet" ? o.id : o.ev && o.ev.courseId;
  /* The key doesn't say which event a class is, so when an event gets another start or kind (or a one-off event another date), by hand, by
     an import or by a study group, what's filed under its classes has to go along: the notes, files and recordings tagged to them, and
     their own names. Takes a list of changes and gives it back with those added, so one Undo covers all of it (applyChanges calls this).
     Only what is surely that event's moves: nothing else in the course has the old key or the new one, and the class is still on
     that day. Anything else stays where it is, rather than land on another class's page. One week moved keeps its key (classKey). */
  const evKind = ev => ev.label || "Class";
  // an event has a class on day d, as the Schedule works it out (its deleted weeks included)
  const evOn = (ev, d) => !ev.repeat ? d === ev.date : d >= ev.date && !(ev.repeat.until && d > ev.repeat.until) && ev.repeat.days.includes(parse(d).getDay()) && !(ev.repeat.every > 1 && wkDiff(d, ev.date) % ev.repeat.every);
  function follow(changes){
    const pairs = new Map();
    changes.forEach(c => { const was = c.kind === "event" && c.after && state.events[c.id]; if (!was || !was.courseId || !was.start) return;
      const now = normEvent(clone(c.after)); if (now.courseId === was.courseId && isClassEvent(now) && (now.start !== was.start || evKind(now) !== evKind(was) || now.date !== was.date)) pairs.set(c.id, {was, now}); });
    if (!pairs.size) return changes;
    const out = changes.slice(), next = new Map(changes.map(c => [c.kind + ":" + c.id, c.after]));
    const evNow = eventsArr().filter(e => !next.has("event:" + e.id)).concat(changes.filter(c => c.kind === "event" && c.after).map(c => normEvent(Object.assign(clone(c.after), {id: c.id}))));
    // what has the key k: the ids of the course's events, and "meet" for one of its class times
    const owners = (k, evs, c) => { const p = keyParts(k);
      return evs.filter(e => e.courseId === c.id && e.start && e.start === p.start && evKind(e) === p.kind && evOn(e, p.date)).map(e => e.id)
        .concat(courseMeetings(c).some(m => m.start === p.start && m.kind === p.kind && ((m.cyc || []).length || (m.days || []).includes(parse(p.date).getDay()))) ? ["meet"] : []); };
    const set = (kind, cur, field, val) => { const i = out.findIndex(c => c.kind === kind && c.id === cur.id);
      if (i < 0) out.push({kind, id: cur.id, after: Object.assign(clone(cur), {[field]: val})});
      // (already in the list: only when that change leaves this field alone, so an Undo puts back exactly what was there)
      else if (out[i].after && SyncMerge.eq(out[i].after[field], cur[field])) out[i] = Object.assign({}, out[i], {after: Object.assign({}, out[i].after, {[field]: val})}); };
    new Set([...pairs.values()].map(x => x.was.courseId)).forEach(cid => {
      const c = state.courses[cid], c2 = next.has("course:" + cid) ? next.get("course:" + cid) : c; if (!c || !c2) return;
      const work = k => {
        const d = keyParts(k).date, had = isDate(d) ? owners(k, eventsArr(), c) : []; if (!had.length) return "";
        // where each one that has it goes: all of them have to go to the same place (one event imported from two calendars)
        const ks = new Set(had.map(id => { const p = pairs.get(id); if (!p) return ""; const d2 = p.was.repeat ? d : p.now.date; return evOn(p.now, d2) && !p.now.exdates.includes(d2) ? `${d2}|${p.now.start}|${evKind(p.now)}` : ""; })), n = [...ks][0];
        return ks.size === 1 && n && n !== k && owners(n, evNow, c2).every(id => had.includes(id)) ? n : "";
      };
      const to = new Map(), newKey = k => { if (!to.has(k)) to.set(k, work(k)); return to.get(k); };
      [["note", state.notes], ["file", state.files]].forEach(([kind, m]) => Object.values(m || {}).forEach(x => { const n = x && x.cls && x.courseId === cid ? newKey(x.cls) : ""; if (n) set(kind, x, "cls", n); }));
      const names = c.clsNames || {}, mv = Object.keys(names).filter(newKey);
      if (mv.length) { const nn = Object.assign({}, names); mv.forEach(k => { delete nn[k]; }); mv.forEach(k => { nn[newKey(k)] = names[k]; }); set("course", c, "clsNames", nn); }
      // and what's pointing at it on screen: the open class page, a recording being made for it, its folder in Files
      [OPEN, PEND].forEach(o => { if (o && o.cid === cid && newKey(o.key)) o.key = newKey(o.key); });
      if (ui.fCls && ui.fCourse === cid && newKey(ui.fCls)) ui.fCls = newKey(ui.fCls);
    });
    return out;
  }

  /* The term */
  // The Term Dates of other courses that this one can share: not a term that was over before this course was added, or that this
  // course's own work or classes run well past, or that ended before its weekly classes start with nothing due in it (last fall's
  // courses, still here when a spring course is added). A course with only class times and nothing dated can't be told apart yet
  function sharedTerms(c){
    const cd = (c && c.classDates) || {}, born = c && c.created ? dOf(c.created) : "", evs = c ? eventsArr().filter(e => e.courseId === c.id && isClassEvent(e)) : [];
    const due = c ? allTasks().filter(t => t.courseId === c.id && isDate(t.due)).map(t => t.due) : [];
    const last = due.concat(evs.map(e => (e.repeat && e.repeat.until) || e.date)).sort().pop() || "";
    const first = evs.length && evs.every(e => e.repeat) ? due.concat(evs.map(e => e.date)).sort()[0] : "";
    return coursesArr().map(x => x.classDates || {}).filter(d => isDate(d.from) && isDate(d.until) && d.until >= d.from && (!born || born <= d.until) && last <= addDays(d.until, 21) && first <= d.until && !(isDate(cd.from) && cd.from > d.until) && !(isDate(cd.until) && cd.until < d.from));
  }
  // The courses whose dates say something about this one's term: not those whose own term was over before this one was added
  const sameTerm = c => { const born = c && c.created ? dOf(c.created) : ""; return coursesArr().filter(x => { if (!born || x.id === c.id) return true; const e = endOf(x); return !(e.set && e.until < born); }); };
  function termOf(c){
    const cd = c.classDates || {}, today = todayISO();
    let from = isDate(cd.from) ? cd.from : "", until = isDate(cd.until) ? cd.until : "";
    // Courses usually share one term: dates set on another course are the best guess for this one
    if (!from || !until) {
      const other = sharedTerms(c);
      if (other.length) { if (!from) from = other[0].from; if (!until) until = other[0].until; }
    }
    if (!from || !until) {
      // ...otherwise the term is guessed from every course's dates, so all courses agree on Week 1
      const seen = [], own = sameTerm(c), mine = new Set(own.map(x => x.id));
      allTasks().forEach(t => { if (mine.has(t.courseId)) { if (isDate(t.due)) seen.push(t.due); if (isDate(t.start)) seen.push(t.start); } });
      Object.values(state.files || {}).forEach(f => { if (mine.has(f.courseId) && isLec(f)) seen.push(dOf(f.created)); });
      Object.values(state.notes || {}).forEach(n => { if (mine.has(n.courseId) && n.cls) seen.push(keyParts(n.cls).date); });
      eventsArr().forEach(e => { if (mine.has(e.courseId) && isClassEvent(e)) { seen.push(e.date); if (e.repeat && e.repeat.until) seen.push(e.repeat.until); } });
      const early = seen.filter(isDate).sort()[0], late = seen.filter(isDate).sort().pop();
      if (!from) { from = [...own.map(x => x.created ? dOf(x.created) : today), early || today].filter(isDate).sort()[0] || today; if (from < addDays(today, -150)) from = addDays(today, -150); }
      if (!until) { until = late && late > addDays(today, 28) ? late : addDays(today, 28); if (until > addDays(from, 180)) until = addDays(from, 180);
        // there are no lectures in finals week: classes end the day before the first final exam coming up
        const fin = allTasks().filter(t => mine.has(t.courseId) && t.type === "Exam" && /\bfinal\b/i.test(t.title || "") && isDate(t.due) && t.due > today).map(t => t.due).sort()[0];
        if (fin && addDays(fin, -1) < until && addDays(fin, -1) >= from) until = addDays(fin, -1); }
    }
    if (until < from) until = from;
    return {from, until, set: isDate(cd.from) && isDate(cd.until)};
  }

  /* When a course's term is over: Crunch and Today's Plan stop counting its past-due work then. The Last Class date when it's
     set (this course's or, as termOf does, another course's); otherwise a guess from the last date any course has (a deadline
     or the end of a class series), the same dates termOf guesses from. A guessed end waits two weeks, so a course whose next
     deadlines aren't entered yet isn't taken as over. */
  let LAST = null;
  function endOf(c){
    const cd = (c && c.classDates) || {};
    if (isDate(cd.until)) return {until: cd.until, set: true};
    const other = sharedTerms(c);
    if (other.length) return {until: other[0].until, set: true};
    if (!LAST || LAST.st !== state || LAST.at !== state.updated) {
      const mine = new Set(coursesArr().map(x => x.id)); let late = "";
      const see = d => { if (isDate(d) && d > late) late = d; };
      allTasks().forEach(t => { if (mine.has(t.courseId)) { see(t.due); see(t.start); } });
      eventsArr().forEach(e => { if (mine.has(e.courseId) && isClassEvent(e)) { see(e.date); if (e.repeat) see(e.repeat.until); } });
      LAST = {st: state, at: state.updated, late};
    }
    return {until: LAST.late, set: false};
  }
  const ended = (c, today) => { const e = endOf(c); return !!e.until && (today || todayISO()) > (e.set ? e.until : addDays(e.until, 14)); };
  /* Late work still worth handing in just after the term ends (finals week, a portfolio due after the last class): for
     GRACE_END days after the course ends, past-due work stays planned while late work is still taken and it's at most
     GRACE_DUE days late (and, with a penalty a day, not yet worth nothing) */
  const GRACE_END = 14, GRACE_DUE = 7;
  const inGrace = (c, today) => { const e = endOf(c); return !!e.until && e.set && today <= addDays(e.until, GRACE_END); };
  function stillTaken(t, today){
    const lp = typeof lateOf === "function" ? lateOf(t) : "unknown";
    if (lp === "none") return false;
    const lu = typeof lateUntilOf === "function" ? lateUntilOf(t) : "";
    if (lu) return lu.slice(0, 10) >= today;
    const days = dayDiff(t.due, today);
    if (days > GRACE_DUE) return false;
    return !(lp === "penalty" && typeof hasLatePen === "function" && hasLatePen(t) && Number(t.latePen) / 100 * days >= 1);
  }
  // Which open work no longer counts today: past due, in a course whose term is over (work with no course once every course is)
  function overOf(today){
    today = today || todayISO();
    const cs = coursesArr(); if (!cs.length) return null;
    const by = {}, grace = {}; cs.forEach(c => { by[c.id] = ended(c, today); grace[c.id] = by[c.id] && inGrace(c, today); });
    const all = cs.every(c => by[c.id]), anyGrace = cs.some(c => grace[c.id]);
    if (!all && !cs.some(c => by[c.id])) return null;
    const f = t => !!t && isDate(t.due) && t.due < today && (courseOf(t.courseId) ? !!by[t.courseId] && !(grace[t.courseId] && stillTaken(t, today)) : all && !(anyGrace && stillTaken(t, today)));
    f.all = all; f.ended = cs.filter(c => by[c.id]);
    return f;
  }

  /* Every class of a course in its term, numbered per kind (Lecture 7, Lab 3); skipped classes stay listed but aren't counted */
  let CACHE = null;
  function classesOf(c){
    if (!c) return [];
    if (!CACHE || CACHE.at !== state.updated || CACHE.st !== state) CACHE = {at: state.updated, st: state, by: new Map()};
    if (CACHE.by.has(c.id)) return CACHE.by.get(c.id);
    const T = termOf(c);
    let occ = []; try { occ = schOccurrences(T.from, T.until).filter(o => (o.type === "meet" && o.id === c.id) || (o.type === "event" && o.ev && o.ev.courseId === c.id && isClassEvent(o.ev))); } catch (e) { occ = []; }
    // an imported event at the same time as one of the course's own class times is the same class
    const meetAt = new Set(occ.filter(o => o.type === "meet").map(o => o.date + "|" + o.start));
    occ = occ.filter(o => o.type === "meet" || !meetAt.has(o.date + "|" + o.start));
    occ.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    const num = {}, total = {}, names = c.clsNames || {};
    occ.forEach(o => { const k = o.label || "Class"; if (!o.skipped) total[k] = (total[k] || 0) + 1; });
    const list = occ.map(o => {
      const kind = o.label || "Class", n = o.skipped ? 0 : (num[kind] = (num[kind] || 0) + 1);
      // its name: the student's own (Rename in the class page, c.clsNames by class key; "" for none), else the calendar event's
      const key = classKey(o), auto = o.type === "event" && o.title && o.title !== kind ? o.title : "", mine = Object.prototype.hasOwnProperty.call(names, key);
      return {key, cid: c.id, date: o.date, orig: o.orig, start: o.start, end: o.end, where: o.where || "", kind, n, of: total[kind] || 0, skipped: !!o.skipped, moved: !!o.moved,
        title: NUMBERED(kind) && n ? `${kind} ${n}` : kind, name: mine ? String(names[key] || "") : auto, auto, renamed: mine};
    });
    CACHE.by.set(c.id, list);
    return list;
  }
  const findClass = (cid, key) => classesOf(courseOf(cid)).find(x => x.key === key) || null;
  // A class that isn't in the term any more (its time changed): named from its key
  const looseClass = (cid, key) => { const p = keyParts(key); return {key, cid, date: p.date, start: p.start, end: "", where: "", kind: p.kind, n: 0, of: 0, skipped: false, moved: false, title: p.kind, gone: true}; };
  const classOf = (cid, key) => findClass(cid, key) || (isDate(keyParts(key).date) ? looseClass(cid, key) : null);

  /* What belongs to a class */
  function recKeyOf(f){
    if (!isLec(f)) return "";
    if (f.cls) return f.cls;
    // older recordings: the class it was made in or just after (saving happens at the end), on the day it was made
    const d = dOf(f.created), m = minOfDay(f.created), cands = classesOf(courseOf(f.courseId)).filter(x => x.date === d && !x.skipped);
    const fit = cands.filter(x => m >= tMin(x.start) - 15 && m <= tMin(x.end || x.start) + 90).sort((a, b) => Math.abs(m - tMin(a.end)) - Math.abs(m - tMin(b.end)));
    return fit[0] ? fit[0].key : cands.length === 1 ? cands[0].key : "";
  }
  function itemsOf(cid, key){
    const files = Object.values(state.files || {}).filter(f => f && f.courseId === cid && f.cls === key && !isLec(f)).sort((a, b) => (a.created || 0) - (b.created || 0));
    const recs = Object.values(state.files || {}).filter(f => f && f.courseId === cid && isLec(f) && recKeyOf(f) === key).sort((a, b) => (a.created || 0) - (b.created || 0));
    // a note not tagged to any class still belongs here when it's attached to this class's recording, or was written during the class
    // (`via` says which, and these have no "take it off" button: nothing on the note links it)
    const att = new Set(); recs.forEach(f => ((f.lec && Array.isArray(f.lec.att)) ? f.lec.att : []).forEach(a => { if (a && a.k === "note" && a.id) att.add(a.id); }));
    const x = findClass(cid, key), during = n => !!x && !x.skipped && !!x.end && dOf(n.created) === x.date && minOfDay(n.created) >= tMin(x.start) - 10 && minOfDay(n.created) <= tMin(x.end) + 10;
    const notes = Object.values(state.notes || {}).filter(n => n && n.courseId === cid && !n.archived && (n.cls === key || (!n.cls && (att.has(n.id) || (n.created && during(n))))))
      .map(n => n.cls === key ? n : Object.assign({}, n, {via: att.has(n.id) ? "rec" : "time"})).sort((a, b) => (a.created || 0) - (b.created || 0));
    return {notes, files, recs, n: notes.length + files.length + recs.length};
  }
  const hasSum = f => !!(f.lec && f.lec.sum);
  function badges(I){
    const b = [];
    const nn = I.notes.length + I.files.length;
    if (nn) b.push(`<span class="cls-b">${IC.note(14)}${nn}</span>`);
    if (I.recs.length) b.push(`<span class="cls-b k-rec">${IC.mic(14)}${I.recs.length > 1 ? I.recs.length : ""}</span>`);
    if (I.recs.some(hasSum)) b.push(`<span class="cls-b k-sum">${IC.sum(14)}</span>`);
    return b.join("");
  }
  const hasLine = I => [I.notes.length ? plural(I.notes.length, "note") : "", I.files.length ? plural(I.files.length, "file") : "", I.recs.length ? "Recording" : "", I.recs.some(hasSum) ? "Summary" : ""].filter(Boolean).join(" · ");

  /* The Classes tab: this week first, then the weeks before it (the latest open, older ones folded), and the weeks still to come
     folded at the end. A captured class (recorded, or from photos, slides or notes) shows where it is in the chain to its exam
     (SBLC.status): Notes, Card drafts N or N Cards, In <Exam> prep. At the top: Record This Class, Add Photos and Add Slides or
     Notes for the class on now (or the latest one), and one line on what the next exam covers */
  const kindsOf = list => [...new Set(list.map(x => x.kind))];
  // the class a capture from the tab is for: the one on now or today, else the latest one that has happened
  function captureTarget(c){
    const today = todayISO(), now = minOfDay(Date.now()), live = classesOf(c).filter(x => !x.skipped && x.date <= today);
    const td = live.filter(x => x.date === today);
    return td.find(x => now >= tMin(x.start) - 15 && now <= tMin(x.end || x.start) + 90) || td.filter(x => tMin(x.start) - 15 <= now).pop() || live.filter(x => x.date < today).pop() || td[0] || null;
  }
  // "Your Final (Dec 16) covers 9 classes. 2 have no notes yet."
  // The course's next exam, the classes it covers, and those so far with nothing captured or written
  function examBare(c){
    try {
      if (!window.SBLC) return null;
      const today = todayISO(), id = window.SBPREP && SBPREP.examFor ? SBPREP.examFor(c.id, today) : "";
      let ex = id && state.tasks[id];
      if (!ex || ex.status === "done" || ex.due < today) ex = allTasks().filter(t => MILESTONE(t.type) && t.courseId === c.id && t.status !== "done" && isDate(t.due) && t.due >= today).sort((a, b) => a.due < b.due ? -1 : 1)[0];
      if (!ex) return null;
      const cov = SBLC.coverageOf(ex), xs = classesOf(c).filter(x => !x.skipped && x.kind !== "Office Hours" && x.date < cov.to && (!cov.from || x.date >= cov.from) && x.date < ex.due);
      return {ex, xs, bare: new Set(xs.filter(x => x.date <= today && !itemsOf(c.id, x.key).n).map(x => x.key))};
    } catch (e) { return null; }
  }
  function examLine(c, E){
    try {
      if (!E || !E.xs.length) return "";
      const today = todayISO(), {ex, xs} = E, bare = E.bare.size;
      return `Your ${ex.title} (${fmtShort(ex.due)}) covers ${xs.length} class${xs.length === 1 ? "" : "es"}.${bare ? ` ${bare} ${bare === 1 ? "has" : "have"} no notes yet.` : xs.some(x => x.date <= today) ? " Every one so far has notes." : ""}`;
    } catch (e) { return ""; }
  }
  // where each captured class is in the chain, as chips
  function chainChips(I){
    if (!window.SBLC || !SBLC.status || !I.recs.length) return "";
    const out = [];
    I.recs.forEach(f => {
      const st = SBLC.status(f.id); if (!st) return;
      if (st.busy) { out.push(`<span class="cls-chip k-busy">${st.busy === "notes" ? "Writing notes" : st.busy === "cards" ? "Making cards" : "Adding to prep"}</span>`); return; }
      if (st.note) out.push(`<span class="cls-chip">Notes</span>`);
      if (st.drafts) out.push(`<span class="cls-chip k-todo">Card drafts ${st.drafts}</span>`);
      else if (st.cards) out.push(`<span class="cls-chip">${plural(st.cards, "Card")}</span>`);
      if (st.exam && st.linked) out.push(`<span class="cls-chip k-exam">In ${esc(st.exam.title)} prep</span>`);
    });
    return out.length ? `<span class="cls-chips">${[...new Set(out)].join("")}</span>` : "";
  }
  function captureRow(c){
    if (!window.SBLEC || inPreview()) return "";
    const x = captureTarget(c), today = todayISO(), key = x ? x.key : "", title = x ? `${c.code || c.name} ${x.title}, ${fmtShort(x.date)}` : "";
    const for_ = x ? (x.date === today ? `${x.title}, today` : `${x.title}, ${day(x.date)}`) : "";
    const free = window.SBPRO && SBPRO.locked && SBPRO.locked() && typeof PLAN !== "undefined" && PLAN && PLAN.freeLabel ? PLAN.freeLabel("lecture", {as: "line"}) : "";
    const rec = SBLEC.canAdd && SBLEC.canAdd() ? `<button type="button" class="btn small primary" data-act="cls-cap-rec" data-cid="${esc(c.id)}" data-key="${esc(x && x.date === today ? key : "")}">${IC.cap(16)}Lecture Capture</button>` : "";
    const at = `data-course="${esc(c.id)}" data-key="${esc(key)}" data-title="${esc(title)}"`;
    return `<div class="cls-cap" role="group" aria-label="Capture this class"><div class="cls-cap-b">${rec}<button type="button" class="btn small" data-act="lec-photos" ${at}>${IC.cam(16)}Add Photos</button><button type="button" class="btn small" data-act="lec-slides" ${at}>${IC.file(16)}Add Slides or Notes</button></div>${for_ || free ? `<p class="mini cls-cap-t">${for_ ? `Photos, slides and notes go with ${esc(for_)}.` : ""}${free ? ` ${esc(free)}` : ""}</p>` : ""}</div>`;
  }
  function listHtml(c){
    const all = classesOf(c), T = termOf(c), today = todayISO();
    const kinds = kindsOf(all), want = ui.clsKind && ui.clsKind[c.id], pick = want && kinds.includes(want) ? want : "";
    const list = all.filter(x => !pick || x.kind === pick);
    const termLine = `${day(T.from, {month: "short", day: "numeric"})} – ${day(T.until, {month: "short", day: "numeric", year: "numeric"})}`;
    const E = examBare(c), line = examLine(c, E);
    const top = `<div class="cls-top">${c2Head("classes", "Classes", all.filter(x => !x.skipped).length || "")}</div>
      ${line ? `<p class="cls-sum">${esc(line)}</p>` : ""}${all.length ? captureRow(c) : ""}
      <p class="mini cls-term">${T.set ? "" : "About "}${esc(termLine)} <button type="button" class="link-btn" data-act="cls-dates" data-cid="${esc(c.id)}">${T.set ? "Change" : "Set Term Dates"}</button></p>`;
    if (!all.length) return `<section class="c2-card2 c2-box cls-tab" style="--c:${esc(c.color)}">${top}<div class="empty"><strong>No Class Times Yet</strong>Add this course's class times (lectures, labs, discussions, office hours) and every class of the term shows here, each with a page for its notes and recording. <div class="row-actions" style="justify-content:center;margin-top:10px"><button type="button" class="btn small primary" data-act="edit-course" data-id="${esc(c.id)}">Add Class Times</button></div></div></section>`;
    const chips = kinds.length > 1 ? `<div class="cls-kinds ep-days" role="group" aria-label="Show">${[["", "All"]].concat(kinds.map(k => [k, k === "Office Hours" ? k : /(s|x|z|ch|sh)$/i.test(k) ? k + "es" : k + "s"])).map(([k, l]) => `<button type="button" data-act="cls-kind" data-cid="${esc(c.id)}" data-k="${esc(k)}" aria-pressed="${pick === k}">${esc(l)}</button>`).join("")}</div>` : "";
    const mon = d => mondayOf(d), wk0 = mon(T.from), weeks = new Map();
    list.forEach(x => { const w = mon(x.date); if (!weeks.has(w)) weeks.set(w, []); weeks.get(w).push(x); });
    const nowW = mon(today), nextUp = list.find(x => !x.skipped && (x.date > today || (x.date === today && tMin(x.end) >= minOfDay(Date.now()))));
    const row = x => {
      const I = itemsOf(c.id, x.key), past = x.date < today, isToday = x.date === today, isNext = nextUp === x;
      return `<li><button type="button" class="cls-row${isToday ? " is-today" : ""}${past ? " is-past" : ""}${x.skipped ? " is-skip" : ""}${I.n ? " has" : ""}" data-act="cls-open" data-cid="${esc(c.id)}" data-key="${esc(x.key)}">
        <span class="cls-date"><b>${parse(x.date).getDate()}</b><span>${esc(day(x.date, {weekday: "short"}))}</span></span>
        <span class="cls-main"><b>${esc(x.title)}${isToday ? ` <span class="cls-pill">Today</span>` : isNext ? ` <span class="cls-pill k-next">Next</span>` : ""}</b><span class="mini">${x.skipped ? "No class this week" : esc([x.name, `${fmtTime(x.start)}–${fmtTime(x.end)}`, x.where, x.moved ? "Moved" : ""].filter(Boolean).join(" · "))}</span>${chainChips(I)}${E && E.bare.has(x.key) ? `<span class="cls-chips"><span class="cls-chip k-none">No notes</span></span>` : ""}</span>
        <span class="cls-has">${badges(I)}</span></button></li>`;
    };
    const head = (w, xs) => { const wn = Math.floor(dayDiff(wk0, w) / 7) + 1, got = xs.filter(x => itemsOf(c.id, x.key).recs.length).length;
      return `<h3 class="cls-wk"><span>${w === nowW ? "This Week" : `Week ${wn}`}</span><span class="mini">${esc(day(w, {month: "short", day: "numeric"}))} – ${esc(day(addDays(w, 6), {month: "short", day: "numeric"}))}</span>${w !== nowW && got ? `<span class="mini cls-got">${got} captured</span>` : ""}</h3>`; };
    const block = (w, xs, how) => how === "open" ? `<div class="cls-week${w === nowW ? " is-now" : ""}">${head(w, xs)}<ul class="cls-list">${xs.map(row).join("")}</ul></div>`
      : `<details class="cls-week cls-fold"${how === "shown" ? " open" : ""}><summary>${head(w, xs)}</summary><ul class="cls-list">${xs.map(row).join("")}</ul></details>`;
    const ws = [...weeks.entries()], cur = ws.filter(([w]) => w === nowW), before = ws.filter(([w]) => w < nowW).reverse(), after = ws.filter(([w]) => w > nowW);
    // with no class this week, the latest week before it shows open instead
    const body = cur.map(([w, xs]) => block(w, xs, "open")).join("")
      + (before.length ? `<h3 class="cls-sh">Earlier</h3>` + before.map(([w, xs], i) => block(w, xs, i === 0 ? "shown" : "fold")).join("") : "")
      + (after.length && !cur.length && !before.length ? after.map(([w, xs]) => block(w, xs, "open")).join("") : "")
      + (after.length && (cur.length || before.length) ? `<details class="cls-later"><summary><span>Coming Up</span><span class="n">${after.reduce((n, [, xs]) => n + xs.filter(x => !x.skipped).length, 0)}</span></summary>${after.map(([w, xs]) => block(w, xs, "open")).join("")}</details>` : "");
    return `<section class="c2-card2 c2-box cls-tab" style="--c:${esc(c.color)}">${top}${chips}${body}</section>`;
  }
  // Recordings that don't belong to any class, kept under the class list
  const looseRecs = c => Object.values(state.files || {}).filter(f => f.courseId === c.id && isLec(f) && !recKeyOf(f)).map(f => f.id);

  function datesSheet(cid){
    const c = courseOf(cid); if (!c) return;
    const T = termOf(c);
    openSheet(`<form class="sheet">${head("Term Dates")}<div class="sheet-body">
      <p class="mini" style="margin:0 0 10px">When ${esc(courseLabel(c))}'s classes run. Every class between these dates gets its own page in Classes.</p>
      <div class="two"><label class="f">First Class<input type="date" name="from" value="${esc(T.from)}" required></label><label class="f">Last Class<input type="date" name="until" value="${esc(T.until)}" required></label></div>
      ${coursesArr().length > 1 ? `<label class="mi-check" style="margin-top:6px"><input type="checkbox" name="all" checked> Use these dates for all my courses</label>` : ""}
      </div><div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button class="btn primary" data-submit>Save</button></div></form>`, fd => {
      const from = String(fd.get("from") || ""), until = String(fd.get("until") || "");
      if (!isDate(from) || !isDate(until) || until < from) { toast("The last class needs to be on or after the first."); return false; }
      const cur = state.courses[cid]; if (!cur) return;
      const ids = fd.get("all") ? coursesArr().map(x => x.id) : [cid];
      applyChanges(ids.filter(id => state.courses[id]).map(id => ({kind: "course", id, after: Object.assign(clone(state.courses[id]), {classDates: {from, until}})})), ids.length > 1 ? `Term dates saved for ${ids.length} courses` : "Term dates saved");
    });
  }

  /* A class's page */
  let OPEN = null;
  const noteName = n => (String(n.text || "").split("\n").map(l => l.replace(/\[\[|\]\]/g, "").trim()).find(Boolean) || "Untitled note").slice(0, 90);
  const notePeek = n => String(n.text || "").split("\n").slice(1).join(" ").replace(/\[\[|\]\]/g, "").replace(/\s+/g, " ").trim().slice(0, 140);
  const srcTag = f => f.kind === "cloud" ? `<span class="cls-src">${BRAND(f.cloud && f.cloud.p)}${esc(CLOUD_NAMES[f.cloud && f.cloud.p] || "Cloud")}</span>` : f.kind === "link" ? `<span class="cls-src">Link</span>` : "";
  function pageHtml(x){
    const c = courseOf(x.cid), I = itemsOf(x.cid, x.key), all = classesOf(c).filter(y => y.kind === x.kind && (!y.skipped || y.key === x.key));
    const i = all.findIndex(y => y.key === x.key), prev = i > 0 ? all[i - 1] : null, next = i >= 0 && i < all.length - 1 ? all[i + 1] : null;
    const rm = (k, id) => `<button type="button" class="x-btn" data-act="cls-unlink" data-k="${k}" data-id="${esc(id)}" aria-label="Take it off this class (it isn't deleted)" title="Take it off this class (it isn't deleted)">${CLOSE}</button>`;
    const noteLi = n => `<li class="cls-it">${n.wb ? IC.board(16) : IC.note(16)}<button type="button" class="cls-it-main" data-act="cls-note" data-id="${esc(n.id)}"><b>${esc(n.wb ? (String(n.text || "").split("\n")[0] || "Whiteboard") : noteName(n))}</b>${!n.wb && notePeek(n) ? `<span class="mini">${esc(notePeek(n))}</span>` : `<span class="mini">${n.wb ? "Whiteboard" : "Note"}</span>`}${n.via ? `<span class="mini cls-via">${n.via === "rec" ? "With the recording" : "Written during class"}</span>` : ""}</button>${n.via ? "" : rm("note", n.id)}</li>`;
    const fileLi = f => `<li class="cls-it">${IC.file(16)}<button type="button" class="cls-it-main" data-act="cls-file" data-id="${esc(f.id)}"><b>${esc(f.name)}</b><span class="mini">${srcTag(f)}${esc(day(dOf(f.created), {month: "short", day: "numeric"}))}</span></button>${rm("file", f.id)}</li>`;
    // a captured class: recorded, or from photos, slides or notes (f.lec.src); it opens on its summary, with its chain chips
    const srcOf = f => (f.lec && f.lec.src) || "";
    const recLi = f => `<li class="cls-it k-rec">${srcOf(f) === "photo" ? IC.cam(16) : srcOf(f) ? IC.file(16) : IC.mic(16)}<button type="button" class="cls-it-main" data-act="lec-view" data-id="${esc(f.id)}"><b>${esc(f.name)}</b><span class="mini">${esc([f.dur && window.SBLEC ? SBLEC.clock(f.dur * 1000) : "", srcOf(f) === "photo" ? "From photos" : srcOf(f) ? "From slides or notes" : f.tr && f.tr.text ? "Transcript" : "", hasSum(f) ? "Summary" : ""].filter(Boolean).join(" · ") || "Recording")}</span>${chainChips({recs: [f]})}</button>${hasSum(f) ? `<button type="button" class="btn small primary" data-act="lec-view" data-id="${esc(f.id)}">Review Notes</button>` : ""}</li>`;
    const nowish = x.date === todayISO() && minOfDay(Date.now()) >= tMin(x.start) - 20 && minOfDay(Date.now()) <= tMin(x.end) + 10;
    const recOk = window.SBLEC && SBLEC.canAdd && SBLEC.canAdd();
    // slides, notes or photos added first don't take away recording it: the buttons stay until the class has a recording
    const nav = (y, dir) => y ? `<button type="button" class="btn small cls-nav is-${dir === "p" ? "prev" : "next"}" data-act="cls-go" data-key="${esc(y.key)}" aria-label="${dir === "p" ? "Previous" : "Next"} class: ${esc(y.title)}, ${esc(day(y.date))}">${dir === "p" ? IC.prev(16) : ""}<span>${esc(y.title)}</span>${dir === "n" ? IC.next(16) : ""}</button>` : `<span></span>`;
    return `<div class="sheet occv cls-sheet" style="--c:${esc(c ? c.color : "var(--accent)")}">
      <div class="occv-band">${c ? `<span class="occv-ic" aria-hidden="true">${courseRingHtml(c)}</span><b>${esc(courseLabel(c))}</b>` : ""}<button type="button" class="icon-btn occv-x" data-act="close" aria-label="Close">${CLOSE}</button></div>
      <div class="sheet-body occv-body">
        <p class="cls-kick">${esc(x.title)}${x.n && x.of ? ` <span class="mini">of ${x.of}</span>` : ""}</p>
        <h2 class="occv-title">${esc(day(x.date, {weekday: "long", month: "long", day: "numeric"}))}</h2>
        ${OPEN && OPEN.edit && !x.gone ? `<form class="cls-rename" data-cls-rename><label class="sr" for="clsNameIn">Name for ${esc(x.title)}</label><input id="clsNameIn" class="cls-name-in" maxlength="120" autocomplete="off" enterkeyhint="done" value="${esc(x.name)}" placeholder="${esc(x.auto || "Name it, like Module 10: Heart Failure")}"><div class="cls-rename-b"><button type="submit" class="btn small primary">Save</button><button type="button" class="btn small" data-act="cls-name-x">Cancel</button>${x.renamed && x.auto && x.name !== x.auto ? `<button type="button" class="link-btn" data-act="cls-name-auto">Use the Calendar's Name</button>` : ""}</div></form>`
          : `<div class="cls-name-row">${x.name ? `<p class="cls-name">${esc(x.name)}</p>` : ""}${x.gone ? "" : x.name ? `<button type="button" class="icon-btn cls-name-ed" data-act="cls-name" aria-label="Rename ${esc(x.title)}" title="Rename">${IC.pen(16)}</button>` : `<button type="button" class="link-btn cls-name-add" data-act="cls-name">${IC.pen(14)}Add a Name</button>`}</div>`}
        <p class="mini cls-when">${esc([x.start ? (x.end ? `${fmtTime(x.start)}–${fmtTime(x.end)}` : fmtTime(x.start)) : "", x.where, x.skipped ? "No class this week" : x.moved ? "Moved this week" : "", x.gone ? "No longer on the schedule" : ""].filter(Boolean).join(" · "))}</p>
        <div class="cls-navs">${nav(prev, "p")}${nav(next, "n")}</div>

        <section class="cls-sec"><h3><span>${esc(x.kind || "Class")} Notes and Files</span><span class="n">${I.notes.length + I.files.length || ""}</span></h3>
          ${I.notes.length + I.files.length ? `<ul class="cls-items">${I.notes.map(noteLi).join("")}${I.files.map(fileLi).join("")}</ul>` : `<p class="mini cls-empty">${x.date > todayISO() ? "Nothing yet. Upload the slides before class." : "Nothing for this class yet."}</p>`}
          <div class="cls-acts"><button type="button" class="btn small primary" data-act="cls-upload">${IC.up(16)}Upload</button><button type="button" class="btn small" data-act="cls-pick">${IC.link(16)}From Studyboard</button><button type="button" class="btn small cls-cloud" data-act="cls-drive">${DRIVE()}Google Drive</button><button type="button" class="btn small cls-cloud" data-act="cls-onedrive">${ONEDRIVE()}OneDrive</button></div>
        </section>

        <section class="cls-sec"><h3><span>Capture This Class</span></h3>
          ${I.recs.length ? `<ul class="cls-items">${I.recs.map(recLi).join("")}</ul>${(r => r ? window.SBREPLAY.dockHtml(r.id, {compact: true}) : "")(window.SBREPLAY && I.recs.find(SBREPLAY.hasAudio))}` : `<p class="mini cls-empty">${x.date > todayISO() ? "Record it when it's on, or add photos or slides after, for a summary, study notes and cards." : nowish ? "This class is on now. Record it, or add photos of the board or slides, for a summary, study notes and cards." : "Record it, upload a recording, or add photos or slides, for a summary, study notes and cards."}</p>`}
          ${window.SBLEC && !I.recs.some(heard) && !inPreview() ? `<div class="cls-acts">${recOk && (nowish || x.date === todayISO()) ? `<button type="button" class="btn small primary" data-act="cls-rec">${IC.cap(16)}Lecture Capture</button>` : ""}${x.date <= todayISO() ? `<button type="button" class="btn small" data-act="lec-photos" data-course="${esc(x.cid)}" data-key="${esc(x.key)}" data-title="${esc(`${c ? c.code || c.name : ""} ${x.title}, ${fmtShort(x.date)}`.trim())}">${IC.cam(16)}Add Photos</button><button type="button" class="btn small" data-act="lec-slides" data-course="${esc(x.cid)}" data-key="${esc(x.key)}" data-title="${esc(`${c ? c.code || c.name : ""} ${x.title}, ${fmtShort(x.date)}`.trim())}">${IC.file(16)}Add Slides or Notes</button>` : ""}${recOk ? `<button type="button" class="btn small" data-act="cls-rec-up">${IC.up(16)}Upload a Recording</button>` : ""}</div>` : ""}
        </section>

      </div>
      <div class="sheet-foot"><button type="button" class="btn" data-act="cls-files">${IC.folder(16)}Open in Files</button><span class="spacer"></span><button type="button" class="btn primary" data-act="close">Done</button></div>
    </div>`;
  }
  // A class's own name (Rename): saved on its course by class key, so it syncs with the course; null goes back to the calendar's name
  function nameSave(cid, key, v){
    const c = courseOf(cid), x = classOf(cid, key); if (!c || !x) return;
    const nm = v == null ? null : String(v).replace(/\s+/g, " ").trim().slice(0, 120);
    const names = Object.assign({}, c.clsNames || {});
    if (nm == null || (nm === x.auto && x.auto)) delete names[key]; else names[key] = nm;
    if (OPEN) OPEN.edit = false;
    if (JSON.stringify(names) !== JSON.stringify(c.clsNames || {})) {
      const after = clone(c); if (Object.keys(names).length) after.clsNames = names; else delete after.clsNames;
      applyChanges([{kind: "course", id: c.id, after}], nm ? `Renamed ${x.title} to ${nm}` : `Took the name off ${x.title}`);
    }
    redraw(); const b = dlg.querySelector('[data-act="cls-name"]'); if (b) b.focus();
  }
  function openClass(cid, key){
    const x = classOf(cid, key); if (!x) { toast("That class isn't on the schedule any more."); return; }
    OPEN = {cid, key};
    if (dlg.open) dlg.close();
    openSheet(pageHtml(x));
    dlg.addEventListener("close", () => { if (OPEN && OPEN.cid === cid && OPEN.key === key && !dlg.querySelector(".cls-sheet")) OPEN = null; }, {once: true});
  }
  /* The arrows to the previous or next class swap the page in place: closing and opening the sheet again made it slide down
     and back up on phones. The sheet keeps its height (it only grows if the next class has more in it), and the arrow keeps focus */
  function step(cid, key, dir){
    const x = classOf(cid, key), old = dlg.open && dlg.querySelector(".cls-sheet");
    if (!x) { toast("That class isn't on the schedule any more."); return; }
    if (!old) { openClass(cid, key); return; }
    const h = old.getBoundingClientRect().height;
    OPEN = {cid, key};
    old.outerHTML = pageHtml(x);
    const now = dlg.querySelector(".cls-sheet"), b = now && now.querySelector(".sheet-body");
    if (now && h) now.style.minHeight = Math.round(h) + "px";
    if (b) b.scrollTop = 0;
    const f = dlg.querySelector(`.cls-nav.is-${dir === "n" ? "next" : "prev"}`) || dlg.querySelector(".cls-nav");
    if (f) { try { f.focus({preventScroll: true}); } catch (e) {} }
  }
  const redraw = () => { if (!OPEN || !dlg.open || !dlg.querySelector(".cls-sheet")) return; const x = classOf(OPEN.cid, OPEN.key); if (!x) return; const st = dlg.querySelector(".sheet-body").scrollTop, mh = dlg.querySelector(".cls-sheet").style.minHeight; dlg.querySelector(".cls-sheet").outerHTML = pageHtml(x); if (mh) dlg.querySelector(".cls-sheet").style.minHeight = mh; const b = dlg.querySelector(".sheet-body"); if (b) b.scrollTop = st; };

  /* Adding to a class */
  const subFor = x => ["Lectures", `${x.date} ${x.title}`];
  function tag(kind, ids, key, msg){
    const ch = ids.map(id => { const o = (kind === "note" ? state.notes : state.files)[id]; if (!o) return null; const n = clone(o); if (key) n.cls = key; else delete n.cls; n.updated = Date.now(); return {kind, id, after: n}; }).filter(Boolean);
    if (ch.length) applyChanges(ch, msg || "");
  }
  function upload(x){
    const inp = document.createElement("input"); inp.type = "file"; inp.multiple = true; inp.style.display = "none";
    inp.addEventListener("change", async () => {
      const list = [...(inp.files || [])]; inp.remove(); if (!list.length) return;
      await uploadTo(x.cid, x.key, list, ""); redraw();
    });
    document.body.appendChild(inp); inp.click();
  }
  // Files picked in Google Drive or OneDrive: linked into the class (they stay in the cloud), shown in Files > Lecture Notes
  function addCloud(x, p, items){
    const now = Date.now(), ch = items.map(d => { const f = normFile({id: uid(), name: d.name, courseId: x.cid, folderId: "notes", kind: "cloud",
      url: d.url || (p === "google" ? `https://drive.google.com/file/d/${encodeURIComponent(d.id)}/view` : ""),
      cloud: Object.assign({p, id: d.id, name: d.name, size: d.size || 0, type: d.type || "", mod: d.mod || new Date(now).toISOString(), url: d.url || ""}, p === "microsoft" ? {pin: true} : {}), cls: x.key, created: now});
      return {kind: "file", id: f.id, after: f}; });
    if (ch.length) applyChanges(ch, `Added ${plural(ch.length, "file")} from ${CLOUD_NAMES[p]} to ${x.title}`);
    return ch.length;
  }
  async function drive(x){
    const CL = window.SBCLOUD;
    if (CL && CL.canPickFiles && CL.canPickFiles()) {
      let docs = null; try { toast("Choose the files in the Google Drive window"); docs = await CL.pickFiles(); } catch (e) { toast((e && e.message) || "Couldn't open Google Drive."); return; }
      if (!docs || !docs.length) return;
      addCloud(x, "google", docs);
      redraw(); return;
    }
    // Not connected, or the picker isn't set up on this server: a Drive link works anywhere
    linkSheet(x, "google", CL && CL.connected && !CL.connected().includes("google"));
  }
  /* OneDrive: browse the student's OneDrive here and tick the files for this class (ticks are kept while moving between folders) */
  const OD = {x: null, id: "root", trail: [], sel: new Map(), list: null, err: "", tok: 0};
  function oneDrive(x){
    const CL = window.SBCLOUD;
    if (!(CL && CL.canPickOneDrive && CL.canPickOneDrive() && CL.msList)) { linkSheet(x, "microsoft", !!(CL && CL.connected && !CL.connected().includes("microsoft"))); return; }
    Object.assign(OD, {x, id: "root", trail: [], sel: new Map()});
    openSheet(`<div class="sheet cls-od">${head("Add From OneDrive")}<div class="sheet-body" id="clsOdBody"></div>
      <div class="sheet-foot"><button type="button" class="btn" data-act="cls-back">Back</button><span class="spacer"></span><button type="button" class="btn primary" data-act="cls-od-add" id="clsOdAdd" disabled>Add</button></div></div>`);
    odGo("root");
  }
  async function odGo(id){
    const t = ++OD.tok; OD.id = id; OD.list = null; OD.err = ""; odPaint();
    try { OD.list = await SBCLOUD.msList(id); if (!OD.list) OD.err = "That folder isn't in your OneDrive any more."; }
    catch (e) { OD.err = (e && e.message) || "Couldn't open OneDrive."; }
    if (t === OD.tok) odPaint();
  }
  function odPaint(){
    const b = document.getElementById("clsOdBody"); if (!b || !OD.x) return;
    const crumbs = `<nav class="cls-od-crumbs" aria-label="Folder">${[{id: "root", name: "OneDrive"}].concat(OD.trail).map((c, i, a) => i === a.length - 1 ? `<b>${esc(c.name)}</b>` : `<button type="button" class="link-btn" data-act="cls-od-to" data-i="${i}">${esc(c.name)}</button>`).join('<span aria-hidden="true">›</span>')}</nav>`;
    let body;
    if (OD.err) body = `<p class="cl-warn">${esc(OD.err)}</p>`;
    else if (!OD.list) body = `<p class="mini"><span class="ai-spin" aria-hidden="true"></span> Opening…</p>`;
    else {
      const items = OD.list.filter(it => it.folder || (it.file && !/^(~\$|\.)/.test(it.name || ""))).sort((a, b) => (b.folder ? 1 : 0) - (a.folder ? 1 : 0) || String(a.name).localeCompare(String(b.name)));
      body = items.length ? `<ul class="cls-od-list">${items.slice(0, 300).map(it => it.folder
        ? `<li><button type="button" class="cls-od-row" data-act="cls-od-dir" data-id="${esc(it.id)}" data-name="${esc(it.name)}">${IC.folder(18)}<span class="cls-od-n">${esc(it.name)}</span><span class="mini">${it.folder.childCount != null ? plural(it.folder.childCount, "item") : ""}</span>${IC.next(16)}</button></li>`
        : `<li><label class="cls-od-row"><input type="checkbox" data-od-file="${esc(it.id)}"${OD.sel.has(String(it.id)) ? " checked" : ""}>${IC.file(18)}<span class="cls-od-n">${esc(it.name)}</span><span class="mini">${it.size ? esc(fmtSize(it.size)) : ""}</span></label></li>`).join("")}</ul>`
        : `<p class="mini">This folder is empty.</p>`;
    }
    b.innerHTML = `<p class="mini" style="margin:0">Tick the files that go with ${esc(OD.x.title)}, ${esc(day(OD.x.date))}. They stay in your OneDrive and open from Studyboard.</p>${crumbs}${body}`;
    odCount();
  }
  function odCount(){ const a = document.getElementById("clsOdAdd"); if (a) { a.disabled = !OD.sel.size; a.textContent = OD.sel.size ? `Add ${plural(OD.sel.size, "File")}` : "Add"; } }
  dlg.addEventListener("change", e => {
    const i = e.target && e.target.closest && e.target.closest("[data-od-file]"); if (!i || !OD.list) return;
    const it = OD.list.find(z => String(z.id) === i.dataset.odFile); if (!it) return;
    if (i.checked) OD.sel.set(String(it.id), it); else OD.sel.delete(String(it.id));
    odCount();
  });
  function linkSheet(x, p, offerConnect){
    const G = p === "google", nmP = CLOUD_NAMES[p];
    openSheet(`<form class="sheet">${head("Add From " + nmP)}<div class="sheet-body">
      <p class="mini" style="margin:0 0 10px">Paste the Share link of ${G ? "a Google Doc, Slides file, PDF or folder" : "a file or folder in OneDrive"} for ${esc(x.title)}.${offerConnect ? ` Or connect ${nmP} to pick files there.` : ""}</p>
      <label class="f"><span class="lh">Link</span><input type="url" name="url" required inputmode="url" placeholder="${G ? "https://docs.google.com/…" : "https://1drv.ms/…"}" autofocus></label>
      <label class="f"><span class="lh">Name <span class="hint">optional</span></span><input type="text" name="name" maxlength="120" placeholder="e.g. Week 5 slides"></label>
      </div><div class="sheet-foot"><button type="button" class="btn" data-act="cls-back">Back</button>${offerConnect ? `<button type="button" class="btn cls-cloud" data-act="cls-connect">${BRAND(p)}Connect ${nmP}</button>` : ""}<span class="spacer"></span><button class="btn primary" data-submit>Add</button></div></form>`, fd => {
      const url = safeUrl(String(fd.get("url") || "").trim()); if (!url || !/^https:\/\//.test(url)) { toast("That doesn't look like a link."); return false; }
      let nm = String(fd.get("name") || "").trim(); if (!nm) { try { const u = new URL(url); nm = /docs\.google\.com/.test(u.hostname) ? ({document: "Google Doc", presentation: "Google Slides", spreadsheets: "Google Sheet"}[u.pathname.split("/")[1]] || "Google Drive file") : /drive\.google\.com/.test(u.hostname) ? "Google Drive file" : /(^|\.)(1drv\.ms|onedrive\.live\.com|sharepoint\.com)$/.test(u.hostname) ? "OneDrive file" : u.hostname.replace(/^www\./, ""); } catch (e) { nm = "Link"; } }
      const f = normFile({id: uid(), name: nm.slice(0, 120), courseId: x.cid, folderId: "notes", kind: "link", url, cls: x.key, created: Date.now()});
      applyChanges([{kind: "file", id: f.id, after: f}], `Added ${nm} to ${x.title}`);
      setTimeout(() => openClass(x.cid, x.key), 0);
    });
  }
  function pickSheet(x){
    const all = classesOf(courseOf(x.cid));
    const where = k => { if (!k || k === x.key) return ""; const y = all.find(z => z.key === k) || looseClass(x.cid, k); return `${y.title}, ${day(y.date, {month: "short", day: "numeric"})}`; };
    // the 80 newest, and always every file already with this class (so an older one can be unticked)
    const all0 = Object.values(state.files || {}).filter(f => f.courseId === x.cid && !isLec(f)).sort((a, b) => (b.updated || b.created || 0) - (a.updated || a.created || 0));
    const files = all0.filter((f, i) => i < 80 || f.cls === x.key);
    const item = (k, o, nm) => { const w = where(o.cls); return `<label class="mi-check"><input type="checkbox" data-cls="${k}:${esc(o.id)}"${o.cls === x.key ? " checked" : ""}> <span><b>${esc(nm)}</b>${w ? ` <span class="mini">now in ${esc(w)}</span>` : ""}</span></label>`; };
    openSheet(`<div class="sheet">${head("Add Files From Studyboard")}<div class="sheet-body">
      <p class="mini" style="margin:0">Pick the files from this course's Files that go with ${esc(x.title)}, ${esc(day(x.date))}.</p>
      ${files.length ? `<div class="check-list">${files.map(f => item("file", f, f.name)).join("")}</div>` : `<p>This course has no files yet. Use Upload, Google Drive or OneDrive instead.</p>`}
      </div><div class="sheet-foot"><button type="button" class="btn" data-act="cls-back">Back</button><span class="spacer"></span><button type="button" class="btn primary" id="clsPickOk">Done</button></div></div>`);
    $("#clsPickOk").addEventListener("click", () => {
      const ch = [];
      dlg.querySelectorAll("[data-cls]").forEach(i => {
        const [k, id] = i.dataset.cls.split(":"), o = (k === "note" ? state.notes : state.files)[id]; if (!o) return;
        if (i.checked && o.cls !== x.key) ch.push({kind: k, id, after: Object.assign(clone(o), {cls: x.key, updated: Date.now()})});
        else if (!i.checked && o.cls === x.key) { const n = clone(o); delete n.cls; n.updated = Date.now(); ch.push({kind: k, id, after: n}); }
      });
      if (ch.length) applyChanges(ch, `Updated ${x.title}`);
      openClass(x.cid, x.key);
    });
  }
  // a captured class that's a recording (not one made from photos, slides or notes)
  const heard = f => !!f && !(f.lec && f.lec.src) && ((Array.isArray(f.revs) && f.revs.length > 0) || !!f.cloud);
  // The class's slides and notes files, and those of its captures from slides or photos, go with its recording (lec.att), so the
  // recording plays with its slides (Lecture Replay) and its summary reads them
  function joinFiles(f, key){
    const I = itemsOf(f.courseId, key), att = (f.lec && Array.isArray(f.lec.att) ? f.lec.att : []).slice(), has = new Set(att.map(a => a && a.k + ":" + a.id));
    const add = (k, id) => { if (id && !has.has(k + ":" + id) && att.length < 20) { has.add(k + ":" + id); att.push({k, id}); } };
    I.files.forEach(x => add("file", x.id));
    I.recs.filter(r => r.id !== f.id && !heard(r)).forEach(r => (r.lec && Array.isArray(r.lec.att) ? r.lec.att : []).forEach(a => { if (a && (a.k === "file" || a.k === "note")) add(a.k, a.id); }));
    return att.length > ((f.lec && f.lec.att) || []).length ? att : null;
  }
  // A recording started or uploaded from a class page belongs to that class
  let PEND = null;
  hook("changed", (changes, inverse) => {
    if (!PEND || Date.now() - PEND.at > 6 * 36e5 || !Array.isArray(changes)) return;
    const hit = changes.find((c, i) => c && c.kind === "file" && c.after && isLec(c.after) && c.after.courseId === PEND.cid && !c.after.cls && !(inverse && inverse[i] && inverse[i].after));
    if (!hit) return;
    const key = PEND.key, id = hit.id; PEND = null;
    setTimeout(() => { const f = state.files[id]; if (!f || f.cls) return;
      const after = Object.assign(clone(f), {cls: key}), att = heard(f) ? joinFiles(f, key) : null; if (att) after.lec = Object.assign({}, after.lec || {}, {att});
      applyChanges([{kind: "file", id, after}], ""); }, 0);
  });
  // An uploaded recording saved with its class chosen: the class's key (or none) and files, on the entry before it's saved
  function claim(f, key){
    PEND = null; if (!key) return f;
    f.cls = key; const att = heard(f) ? joinFiles(f, key) : null; if (att) f.lec = Object.assign({}, f.lec || {}, {att});
    return f;
  }
  // the recorder (or whatever opened instead) closed with no recording going on or saved, or the file picker was cancelled:
  // the next recording isn't this class's
  dlg.addEventListener("close", () => { if (!PEND || !PEND.arm) return; const p = PEND; setTimeout(() => { if (PEND === p && !document.getElementById("lecPill") && !(dlg.open && dlg.querySelector(".lec-body"))) PEND = null; }, 60); });
  hook("changed", () => { if (OPEN) setTimeout(redraw, 0); });

  /* Files: the course's Lecture Notes folder, grouped by class */
  function folderHtml(cid, files, row){
    const c = courseOf(cid); if (!c) return null;
    const q = String(ui.q || "").trim().toLowerCase(), m = s => !q || q.split(/\s+/).every(w => String(s || "").toLowerCase().includes(w));
    const groups = new Map(), add = (key, kind, o) => { if (!groups.has(key)) groups.set(key, {notes: [], files: [], recs: []}); groups.get(key)[kind].push(o); };
    const loose = [];
    files.forEach(f => { if (f.cls) add(f.cls, "files", f); else loose.push(f); });
    Object.values(state.notes || {}).forEach(n => { if (n.courseId === cid && n.cls && !n.archived && m(n.text)) add(n.cls, "notes", n); });
    Object.values(state.files || {}).forEach(f => { if (f.courseId === cid && isLec(f) && m(f.name)) { const k = recKeyOf(f); if (k && groups.has(k) || k && (f.cls || itemsOf(cid, k).n)) add(k, "recs", f); } });
    if (!groups.size) return null;
    const noteRow = n => `<li class="frow cls-frow">${n.wb ? IC.board(20) : IC.note(20)}<button class="fmain" data-act="cls-note" data-id="${esc(n.id)}"><span class="fname">${esc(n.wb ? String(n.text || "").split("\n")[0] || "Whiteboard" : noteName(n))}</span><span class="task-meta"><span>${n.wb ? "Whiteboard" : "Typed note"}</span><span>${esc(new Date(n.updated || n.created || Date.now()).toLocaleDateString(undefined, {month: "short", day: "numeric"}))}</span></span></button></li>`;
    const recRow = f => `<li class="frow cls-frow k-rec">${IC.mic(20)}<button class="fmain" data-act="lec-view" data-id="${esc(f.id)}"><span class="fname">${esc(f.name)}</span><span class="task-meta"><span>Recording</span>${f.tr && f.tr.text ? "<span>Transcript</span>" : ""}${hasSum(f) ? "<span>Summary</span>" : ""}</span></button></li>`;
    const keys = [...groups.keys()].sort((a, b) => b.localeCompare(a));
    const out = keys.map(k => {
      const g = groups.get(k), x = classOf(cid, k) || looseClass(cid, k), n = g.notes.length + g.files.length + g.recs.length;
      return `<div class="cls-fgroup"><h4 class="cls-fh"><button type="button" class="link-btn" data-act="cls-open" data-cid="${esc(cid)}" data-key="${esc(k)}">${esc(x.title)} · ${esc(day(x.date))}</button><span class="n">${n}</span></h4><ul class="flist">${g.notes.map(noteRow).join("")}${g.files.map(row).join("")}${g.recs.map(recRow).join("")}</ul></div>`;
    }).join("");
    return out + (loose.length ? `<div class="cls-fgroup"><h4 class="cls-fh"><span>Not linked to a class</span><span class="n">${loose.length}</span></h4><ul class="flist">${loose.map(row).join("")}</ul></div>` : "");
  }

  /* Files > a course > Lecture Notes: a folder for every class of the term, made from the schedule (nothing extra is stored).
     A file put in one (Upload, or dropped on it) is linked to that class. */
  function lecFolders(cid, fs, row){
    const c = courseOf(cid); if (!c) return null;
    const all = classesOf(c); if (!all.length) return null;
    const today = todayISO(), nowW = mondayOf(today), q = String(ui.q || "").trim();
    const known = new Set(all.map(x => x.key));
    if (ui.fCls) {
      const x = classOf(cid, ui.fCls) || looseClass(cid, ui.fCls), I = itemsOf(cid, ui.fCls);
      const files = fs.filter(f => f.cls === ui.fCls), n = I.notes.length + files.length + I.recs.length;
      const noteRow = nt => `<li class="frow cls-frow">${nt.wb ? IC.board(20) : IC.note(20)}<button class="fmain" data-act="cls-note" data-id="${esc(nt.id)}"><span class="fname">${esc(nt.wb ? String(nt.text || "").split("\n")[0] || "Whiteboard" : noteName(nt))}</span><span class="task-meta"><span>${nt.wb ? "Whiteboard" : "Typed note"}</span></span></button></li>`;
      const recRow = f => `<li class="frow cls-frow k-rec">${IC.mic(20)}<button class="fmain" data-act="lec-view" data-id="${esc(f.id)}"><span class="fname">${esc(f.name)}</span><span class="task-meta"><span>Recording</span></span></button></li>`;
      const html = `<div class="lf-bar"><button type="button" class="btn small" data-act="f-cls" data-key="">${IC.prev(16)}All Classes</button><span class="spacer"></span><button type="button" class="btn small" data-act="cls-open" data-cid="${esc(cid)}" data-key="${esc(x.key)}">Open Class Page</button><button type="button" class="btn small primary" data-act="lf-upload" data-cid="${esc(cid)}" data-key="${esc(x.key)}">${IC.up(16)}Upload</button></div>
        ${n ? `<ul class="flist">${I.notes.map(noteRow).join("")}${files.map(row).join("")}${I.recs.map(recRow).join("")}</ul>`
          : `<div class="empty lf-empty"><strong>${q ? "Nothing Here Matches Your Search" : "Nothing for This Class Yet"}</strong>${q ? "" : "Upload the slides or handouts, or drop files here. They're linked to " + esc(x.title) + " automatically."}</div>`}`;
      return {html, n, crumb: `${x.title}, ${day(x.date, {month: "short", day: "numeric"})}`};
    }
    // every class, newest week first; classes still to come fold away at the end
    const count = x => fs.filter(f => f.cls === x.key).length + itemsOf(cid, x.key).notes.length + itemsOf(cid, x.key).recs.length;
    const shown = all.filter(x => !x.skipped || count(x));
    const tile = x => { const k = count(x), isNow = x.date === today;
      return `<li><button type="button" class="lf-tile${isNow ? " is-today" : ""}${k ? " has" : ""}" data-act="f-cls" data-key="${esc(x.key)}" data-drop="${esc(cid)}|notes|${esc(x.key)}">${FOLDER}<span class="lf-t"><b>${esc(x.title)}</b><span class="mini">${esc(day(x.date, {weekday: "short", month: "short", day: "numeric"}))}${isNow ? " · Today" : ""}</span>${x.name ? `<span class="mini lf-nm">${esc(x.name)}</span>` : ""}</span><span class="n">${k || ""}</span></button></li>`; };
    const weeks = list => { const m = new Map(); list.forEach(x => { const w = mondayOf(x.date); if (!m.has(w)) m.set(w, []); m.get(w).push(x); }); return [...m.entries()]; };
    const wk = ([w, xs]) => `<div class="lf-week"><h4 class="cls-wk"><span>${w === nowW ? "This Week" : "Week of " + esc(day(w, {month: "short", day: "numeric"}))}</span></h4><ul class="lf-grid">${xs.map(tile).join("")}</ul></div>`;
    const past = shown.filter(x => mondayOf(x.date) <= nowW), later = shown.filter(x => mondayOf(x.date) > nowW);
    const loose = fs.filter(f => !f.cls || !known.has(f.cls));
    const html = weeks(past).reverse().map(wk).join("")
      + (later.length ? `<details class="lf-later"><summary>Upcoming Classes<span class="n">${later.length}</span></summary>${weeks(later).map(wk).join("")}</details>` : "")
      + (loose.length ? `<h3 class="fsec lf-loose">Not Linked to a Class<span class="n">${loose.length}</span></h3><p class="mini lf-hint">Drag one onto a class's folder to link it.</p><ul class="flist">${loose.map(row).join("")}</ul>` : "");
    return {html, n: fs.length, crumb: ""};
  }
  // Upload into a class's folder: the files go in Lecture Notes, linked to the class
  // Upload into a class (from its page, or its folder in Files): kept in Studyboard (or in the cloud when uploads are set to go
  // there), linked to the class, so it shows on the class page in the Classes tab and in Files > Lecture Notes. On the desktop app
  // it's written to Files/<course>/Lecture Notes/<date> <class>; with Google Drive or OneDrive connected a copy also goes to
  // <course>/Lectures/<date> <class> there (uploadFiles asks for it)
  async function uploadTo(cid, key, list, msg){
    const x = classOf(cid, key) || looseClass(cid, key);
    const made = await uploadFiles(list, {courseId: cid, folderId: "notes", cloud: true, sub: subFor(x), cls: key});
    if (!made || !made.length) return;
    tag("file", made.map(f => f.id), key, msg == null ? `Added to ${x.title}` : msg);
  }
  // The name of a class's own folder: "2026-10-05 Lecture 7"
  const dirOf = (cid, key) => { const x = classOf(cid, key) || looseClass(cid, key); return x ? `${x.date} ${x.title}` : String(key || "").split("|")[0]; };
  function pickUpload(cid, key){
    const inp = document.createElement("input"); inp.type = "file"; inp.multiple = true; inp.style.display = "none";
    inp.addEventListener("change", () => { const list = [...(inp.files || [])]; inp.remove(); if (list.length) uploadTo(cid, key, list); });
    document.body.appendChild(inp); inp.click();
  }
  hook("act", (act, el) => {
    if (act === "f-cls") { ui.fCls = el.dataset.key || ""; render(); window.scrollTo(0, 0); return true; }
    if (act === "lf-upload") { pickUpload(el.dataset.cid, el.dataset.key); return true; }
    return false;
  });

  /* The Schedule: a class's sheet links its page */
  function occRows(o){
    if (!o || !(o.type === "meet" || (o.type === "event" && isClassEvent(o.ev)))) return [];
    const cid = courseIdOf(o), key = classKey(o), x = findClass(cid, key); if (!x) return [];
    const I = itemsOf(cid, key), rows = [];
    rows.push([IC.note(18), `<button type="button" class="link-btn occv-link" data-act="cls-open" data-cid="${esc(cid)}" data-key="${esc(key)}">${I.n ? "Open Class Notes" : "Add Class Notes"}</button>`, esc(I.n ? `${x.title} · ${hasLine(I)}` : `${x.title} · notes, files and the recording in one place`)]);
    return rows;
  }

  /* Actions */
  hook("act", (act, el, id) => {
    const cur = () => OPEN && classOf(OPEN.cid, OPEN.key);
    switch (act) {
      case "cls-open": { const cid = el.dataset.cid, key = el.dataset.key; setTimeout(() => openClass(cid, key), 0); return true; }
      case "cls-name": { if (OPEN) { OPEN.edit = true; redraw(); setTimeout(() => { const i = dlg.querySelector("#clsNameIn"); if (i) { i.focus(); try { i.select(); } catch (e) {} } }, 30); } return true; }
      case "cls-name-x": { if (OPEN) { OPEN.edit = false; redraw(); const b = dlg.querySelector('[data-act="cls-name"]'); if (b) b.focus(); } return true; }
      case "cls-name-auto": { if (OPEN) nameSave(OPEN.cid, OPEN.key, null); return true; }
      case "cls-go": { if (OPEN) step(OPEN.cid, el.dataset.key, el.classList.contains("is-next") ? "n" : "p"); return true; }
      case "cls-back": { if (OPEN) { const o = OPEN; setTimeout(() => openClass(o.cid, o.key), 0); } return true; }
      case "cls-kind": { ui.clsKind = Object.assign({}, ui.clsKind, {[el.dataset.cid]: el.dataset.k}); render(); return true; }
      case "cls-dates": datesSheet(el.dataset.cid); return true;
      case "cls-upload": { const x = cur(); if (x) upload(x); return true; }
      case "cls-drive": { const x = cur(); if (x) drive(x); return true; }
      case "cls-onedrive": { const x = cur(); if (x) oneDrive(x); return true; }
      case "cls-od-dir": { OD.trail = OD.trail.concat({id: el.dataset.id, name: el.dataset.name || "Folder"}); odGo(el.dataset.id); return true; }
      case "cls-od-to": { const i = Number(el.dataset.i) || 0; OD.trail = OD.trail.slice(0, i); odGo(i ? OD.trail[i - 1].id : "root"); return true; }
      case "cls-od-add": { const x = OD.x; if (!x || !OD.sel.size) return true;
        addCloud(x, "microsoft", [...OD.sel.values()].map(it => SBCLOUD.msFile(it))); OD.sel.clear(); setTimeout(() => openClass(x.cid, x.key), 0); return true; }
      case "cls-connect": { if (dlg.open) dlg.close(); setTimeout(() => window.SBCLOUD && SBCLOUD.open(), 0); return true; }
      case "cls-pick": { const x = cur(); if (x) pickSheet(x); return true; }
      case "cls-unlink": { const x = cur(); if (!x) return true; tag(el.dataset.k, [id], "", `Taken off ${x.title}`); return true; }
      case "cls-note": { const n = state.notes[id]; if (!n) return true; if (dlg.open) dlg.close(); if (window.SBPRO && SBPRO.openLink) SBPRO.openLink({kind: n.wb ? "board" : "note", id}, 0); else { ui.tab = "notes"; render(); } return true; }
      case "cls-file": { const f = state.files[id]; if (!f) return true; if (f.kind === "file" && window.SBPRO && SBPRO.canRead && SBPRO.canRead(f) && SBPRO.openReader) { if (dlg.open) dlg.close(); SBPRO.openReader(f.id, 0); } else if (f.kind === "link" || f.kind === "cloud") window.open(fileHref(f), "_blank", "noopener"); else fileSheet(f); return true; }
      // Record This Class from the Classes tab: the recording belongs to today's class when there is one
      case "cls-cap-rec": { const cid = el.dataset.cid, key = el.dataset.key || ""; const p = key ? PEND = {cid, key, at: Date.now()} : null; setTimeout(() => { if (p) p.arm = true; const b = document.createElement("button"); b.hidden = true; b.dataset.act = "lec-open"; b.dataset.course = cid; document.body.appendChild(b); b.click(); b.remove(); }, 0); return true; }
      case "cls-rec": { const x = cur(); if (!x) return true; const p = PEND = {cid: x.cid, key: x.key, at: Date.now()}; if (dlg.open) dlg.close(); setTimeout(() => { p.arm = true; const b = document.createElement("button"); b.hidden = true; b.dataset.act = "lec-open"; b.dataset.course = x.cid; document.body.appendChild(b); b.click(); b.remove(); }, 0); return true; }
      case "cls-rec-up": { const x = cur(); if (!x) return true; PEND = {cid: x.cid, key: x.key, at: Date.now(), arm: true}; const prev = ui.courseId; ui.courseId = x.cid; const b = document.createElement("button"); b.hidden = true; b.dataset.act = "lec-add-up"; document.body.appendChild(b); b.click(); b.remove(); ui.courseId = prev;
        const p = PEND, inp = [...document.querySelectorAll('input[type="file"]')].pop(); if (inp) inp.addEventListener("cancel", () => { if (PEND === p) PEND = null; }, {once: true}); return true; }
      case "cls-sum": { if (dlg.open) dlg.close(); setTimeout(() => { const b = document.createElement("button"); b.hidden = true; b.dataset.act = "lec-view"; b.dataset.id = id; document.body.appendChild(b); b.click(); b.remove();
        setTimeout(() => { const d = document.createElement("button"); d.hidden = true; d.dataset.act = "lec-doc"; d.dataset.id = id; d.dataset.doc = "sum"; document.body.appendChild(d); d.click(); d.remove(); }, 30); }, 0); return true; }
      case "cls-files": { const x = cur(); if (!x) return true; if (dlg.open) dlg.close(); ui.tab = "files"; ui.courseId = null; ui.fCourse = x.cid; ui.fFolder = "notes"; ui.fCls = x.key; ui.q = ""; render(); window.scrollTo(0, 0); return true; }
    }
    return false;
  });

  // The Classes tab opens at the top, with this week first

  // Back to top: once the class list is scrolled well down, a round arrow sits just above the add button (or in its corner
  // when there is none); a tap glides back to the top of the page
  {
    let btn = null, raf = 0;
    const check = () => {
      raf = 0;
      const tab = document.querySelector(".cls-tab"), R = document.documentElement;
      const on = !!tab && !R.classList.contains("kb-open") && !R.classList.contains("board-max") && !(document.getElementById("dlg") || {}).open && window.scrollY > Math.max(480, innerHeight * 0.75);
      if (on && !btn) {
        btn = document.createElement("button"); btn.type = "button"; btn.className = "cls-totop";
        btn.setAttribute("aria-label", "Back to top"); btn.title = "Back to top";
        btn.innerHTML = SV('<path d="M12 19V5M5 12l7-7 7 7"/>', 22);
        btn.addEventListener("click", () => {
          const still = R.dataset.motion === "static" || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
          window.scrollTo({top: 0, behavior: still ? "auto" : "smooth"});
          // keyboard users land on the list's heading, not lost at the bottom of the page
          const h = document.querySelector(".cls-tab .cls-top h2, .cls-tab .cls-top"); if (h && document.activeElement === btn) { h.tabIndex = -1; try { h.focus({preventScroll: true}); } catch (e) {} }
        });
        document.body.appendChild(btn);
      }
      if (!btn) return;
      if (on) {
        // lined up with the add button, just above it
        const fab = document.querySelector(".fab"), fr = fab && getComputedStyle(fab).display !== "none" && getComputedStyle(fab).visibility !== "hidden" ? fab.getBoundingClientRect() : null;
        if (fr && fr.width && fr.top < innerHeight) {
          btn.style.setProperty("left", Math.round(fr.left + fr.width / 2 - 22) + "px");
          btn.style.setProperty("bottom", Math.round(innerHeight - fr.top + 12) + "px");
        } else { btn.style.removeProperty("left"); btn.style.removeProperty("bottom"); }
      }
      btn.classList.toggle("on", on); btn.tabIndex = on ? 0 : -1; btn.setAttribute("aria-hidden", on ? "false" : "true");
    };
    const soon = () => { if (!raf) raf = requestAnimationFrame(check); };
    addEventListener("scroll", soon, {passive: true}); addEventListener("resize", soon);
    hook("render", soon);
  }

  document.addEventListener("submit", e => { const f = e.target; if (!f || !f.matches || !f.matches("form[data-cls-rename]")) return; e.preventDefault(); if (OPEN) nameSave(OPEN.cid, OPEN.key, f.querySelector("input").value); });
  // Escape in the name box cancels the rename, not the whole class page
  document.addEventListener("keydown", e => { if (e.key !== "Escape" || !e.target || e.target.id !== "clsNameIn" || !OPEN) return; e.preventDefault(); e.stopPropagation(); OPEN.edit = false; redraw(); const b = dlg.querySelector('[data-act="cls-name"]'); if (b) b.focus(); }, true);
  SBCLS = window.SBCLS = {follow, claim, dirOf, classesOf, classOf, itemsOf, termOf, endOf, overOf, listHtml, looseRecs, folderHtml, lecFolders, uploadTo, occRows, open: openClass, recKeyOf, pending: () => PEND && Date.now() - PEND.at < 6 * 36e5 ? {cid: PEND.cid, key: PEND.key} : null};
})();
