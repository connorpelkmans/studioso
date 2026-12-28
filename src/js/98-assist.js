/* ===== module: 98-assist.js: Ask finds anything, knows the page you're on, and makes changes you confirm ===== */
/* Used by the companion's Ask (the bubble on computers, the Companion tab on phones and everywhere else).
   - catalog(q): everything Ask can point at, each with a short ref (T3 = a task, K12 = one class on one day, F2 = a card...),
     plus what search finds for the question inside files, notes and cards, and what's on the student's screen.
   - The AI answers with {answer, show: [refs], changes: [{ref, field, value, scope, setting}]}.
   - jump(target) goes there and highlights it; propose(changes) goes to the first one, lists each change as before → after,
     and only on Apply makes them (one Undo for all). Settings are changed through the Settings sheet's own controls.
   - Whiteboards get a short description of their pictures, drawings and handwriting in the background (the "describe"
     job), so "the whiteboard with the cell diagram" can be found, and the jump lands on that spot. */
/* Answers made on this device when the AI can't be reached (the Companion tab's chat and the bubble's Ask):
   a "what next" question gets Do This Next, and a task always comes with its course and when it's due */
window.SBLOCALANS = (() => {
  const NEXT_RE = /\b(what|which)\b[^?]*\b(should|do|can|to)\b[^?]*\b(next|now|first|work on|start|focus on|study)\b|\bwhat('?s| is) next\b|\bmost (urgent|important|pressing)\b|\btop priority\b|\bwhere (do|should) i start\b/i;
  // (not when the question is about one thing or a choice: "what should I study first for quiz 4", "which should I prep first, the lab
  // or the quiz", "what topics should I start with", "what should we go over at study group", "and tomorrow after study group?")
  const NEXT_NOT = /\b(for (?:the |my |a |an )?\w|topics?|chapters?|sections?|parts?|between|\bor\b|we|us|group|best way|how|after|before|tomorrow|tonight|weekend|exam|quiz|midterm|final|lab|essay|care plan|journal|reading|notes?|cards?|deck)\b|\bwhich should\b/i;
  const NEXT_Q = {test: s => NEXT_RE.test(String(s || "")) && !NEXT_NOT.test(String(s || "")), source: NEXT_RE.source};
  const when = t => { try { return t.due ? `${MILESTONE(t.type) ? "" : "due "}${fmtDate(t.due)}${t.time ? ", " + fmtTime(t.time) : ""}` : "no due date"; } catch (e) { return t.due || ""; } };
  const taskLine = t => { const c = courseOf(t.courseId); return `**${t.title}**${c ? ", " + courseLabel(c) : ""}: ${t.status === "done" ? "done" : when(t)}${t.location ? ", " + t.location : ""}`; };
  function nextLine(){ try { if (dayIsOff(todayISO())) return ""; const n = nextUp(computeFocus()); return n && n.x && n.x.t ? `Today's Plan says to do this next: ${taskLine(n.x.t)}` : ""; } catch (e) { return ""; } }
  return {NEXT_Q, taskLine, nextLine};
})();
(() => {
  const clip = (s, n) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n);
  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const wd = d => { try { return DAYS[parse(d).getDay()]; } catch (e) { return ""; } };
  const ISO = /^\d{4}-\d{2}-\d{2}$/, HM = /^([01]?\d|2[0-3]):[0-5]\d$/;
  const hm = v => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(v || "").trim()); return m && HM.test(v) ? String(m[1]).padStart(2, "0") + ":" + m[2] : ""; };
  const nice = d => { try { return parse(d).toLocaleDateString(undefined, {weekday: "short", month: "short", day: "numeric"}); } catch (e) { return d; } };
  const tm = t => { try { return t ? fmtTime(t) : "no time"; } catch (e) { return t; } };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const frame = () => new Promise(r => requestAnimationFrame(() => r()));

  /* ---------- 1. The page the student is on ---------- */
  const NAMES = {board: "Board", timeline: "Calendar (timeline)", schedule: "Calendar (week schedule)", crunch: "Rough Week Rescue", flashcards: "Review (flashcards and quizzes)",
    notes: "Notes", courses: "Courses", files: "Files", emails: "Emails", groups: "Study Groups", archive: "Archive", scrapbook: "Term Scrapbook", sbtoday: "Today", companion: "Companion"};
  function here(){
    const tab = ui.tab, bits = [];
    try {
      if (tab === "courses" && ui.courseId && state.courses[ui.courseId]) { const c = state.courses[ui.courseId]; bits.push(`course page: ${c.name}${c.code ? " (" + c.code + ")" : ""}${ui.courseTab ? ", " + ui.courseTab + " tab" : ""}`); }
      if (tab === "flashcards") {
        if (ui.fc && ui.fc.q && ui.fc.q[ui.fc.i]) { const it = ui.fc.q[ui.fc.i], d = state.decks[it.deckId], c = d && d.cards.find(x => x.id === it.cardId); if (c) bits.push(`studying the deck "${d.name}", card showing: "${clip(c.front, 200)}"${ui.fc.flipped ? ` (flipped; back: "${clip(c.back, 200)}")` : " (not flipped yet: don't reveal the back unless they ask)"}`); }
        else if (ui.deckId && state.decks[ui.deckId]) bits.push(`deck "${state.decks[ui.deckId].name}"${ui.rvView === "quizzes" ? ", quizzes" : ""}`);
      }
      if (tab === "notes") {
        if (ui.notesView === "wb" && window.SBWB && SBWB.curId && SBWB.curId()) { const b = state.notes[SBWB.curId()]; if (b) bits.push(`whiteboard "${SBWB.boardName(b)}"`); }
        else bits.push(`note board "${nbName(ui.noteBoard || "")}"`);
      }
      if (isPlanTab(tab) && tab === "schedule" && ui.schWeek) bits.push(`week of ${nice(ui.schWeek)}`);
      if (tab === "files" && ui.fCourse && ui.fCourse !== "all" && state.courses[ui.fCourse]) bits.push(`files for ${courseLabel(state.courses[ui.fCourse])}`);
    } catch (e) {}
    const view = document.getElementById("view");
    let text = ""; try { text = view ? view.innerText : ""; } catch (e) {}
    // a course's Grades tab keeps Breakdown, Outlook and What If in tabs: what's in the hidden ones is on the page too
    try { if (view) view.querySelectorAll(".gi-pan[hidden]").forEach(p => { const t = (p.textContent || "").replace(/\s+/g, " ").trim(); if (t) text += "\n" + t; }); } catch (e) {}
    let sheet = "";
    try { if (dlg && dlg.open) { const h = dlg.querySelector("h2"); sheet = `${h ? h.textContent.trim() + ": " : ""}${clip(dlg.innerText, 2500)}`; } } catch (e) {}
    return {tab, name: NAMES[tab] || tab, detail: bits.join("; "), text: clip(text, 5000), sheet, at: Date.now()};
  }
  // The Companion tab is a page too: what was on screen just before it is kept
  let snap = null, snapT = 0;
  hook("render", () => { if (ui.tab === "companion") return; clearTimeout(snapT); snapT = setTimeout(() => { try { if (ui.tab !== "companion") snap = here(); } catch (e) {} }, 700); });
  function current(){ if (ui.tab !== "companion") return here(); return snap && Date.now() - snap.at < 6 * 3600000 ? Object.assign({}, snap, {before: true}) : null; }
  function screenText(cur){
    if (!cur) return "";
    return `\n\nTHE STUDENT ${cur.before ? "WAS JUST LOOKING AT (before opening the Companion tab)" : "IS LOOKING AT RIGHT NOW"}: the ${cur.name} page${cur.detail ? " (" + cur.detail + ")" : ""}.${cur.sheet ? `\nAn open window on top: ${cur.sheet}` : ""}\nWhat the page shows:\n"""\n${cur.text}\n"""\nQuestions like "this", "here", "on this page" or "these" are about it.`;
  }

  /* ---------- 2. Everything Ask can point at ---------- */
  const DESC_KEY = "studyboard:wbDesc";
  const descs = () => { try { return JSON.parse(localStorage.getItem(DESC_KEY) || "{}") || {}; } catch (e) { return {}; } };
  async function catalog(q, o){
    o = o || {};
    const refs = new Map(), byKey = new Map(), cnt = {}, L = [];
    // (the id and the key both: an event's key is its date, so a second event the same day was given the first one's ref, and
    // "make the meeting 30 min" changed the clinical orientation before it)
    const ref = (p, t) => { const k = t.kind + ":" + (t.id || "") + ":" + (t.key || "") + (t.page ? "@" + t.page : "") + (t.spot ? "#" + t.spot.what + t.spot.x0 + "," + t.spot.y0 : ""); if (byKey.has(k)) return byKey.get(k); cnt[p] = (cnt[p] || 0) + 1; const r = p + cnt[p]; refs.set(r, t); byKey.set(k, r); return r; };
    const today = todayISO(), cl = id => { const c = id && state.courses[id]; return c ? courseLabel(c) : ""; };
    // courses and their weekly class times
    const cs = coursesArr();
    if (cs.length) L.push("COURSES (ref | name | code | instructor | room | weekly class times):\n" + cs.map(c => `${ref("C", {kind: "course", id: c.id})} | ${clip(c.name, 60)} | ${clip(c.code, 20)} | ${clip(c.instructor, 40)} | ${clip(c.room, 30)} | ${courseMeetings(c).map(m => `${m.kind} ${(m.days || []).map(x => DAYS[x]).join("/")} ${m.start}-${m.end}${m.where ? " at " + m.where : ""}`).join("; ")}`).join("\n"));
    // tasks
    const all = tasksArr(), open = all.filter(t => t.status !== "done").sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999")).slice(0, 220);
    const done = all.filter(t => t.status === "done").sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)).slice(0, 30);
    const tl = t => `${ref("T", {kind: "task", id: t.id})} | ${clip(t.title, 90)} | ${cl(t.courseId)} | ${t.type} | ${t.due ? `due ${t.due} (${wd(t.due)})${t.time ? " " + t.time : ""}${t.status !== "done" && t.due < today ? " OVERDUE" : ""}` : "no due date"} | ${t.status} | ${t.priority || "med"}${t.hours ? " | est " + t.hours + "h" : ""}${t.weight ? " | worth " + t.weight + "%" : ""}`;
    if (open.length) L.push("OPEN TASKS (ref | title | course | type | due | status | priority):\n" + open.map(tl).join("\n"));
    // (how many there are in all, so "clear all my done tasks" names every one, not the two it noticed; and the ones finished a while
    // ago, which Studyboard moves to the Archive on its own, are still theirs: three graded quizzes were missing)
    const archived = typeof allTasks === "function" && typeof isArchived === "function" ? allTasks().filter(t => isArchived(t)).sort((a, b) => (b.due || "").localeCompare(a.due || "")).slice(0, 40) : [];
    const doneN = all.filter(t => t.status === "done").length + archived.length;
    if (done.length || archived.length) L.push(`FINISHED (DONE) TASKS (${doneN} in all${done.length + archived.length < doneN ? `, the latest listed` : ""}):\n` + done.map(tl).concat(archived.map(t => tl(t) + " | archived")).join("\n"));
    // classes and events, one line per day they happen (two weeks back, five ahead)
    try {
      const occ = schOccurrences(addDays(today, -14), addDays(today, 35)).filter(x => x.type === "meet" || x.type === "event").sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 300);
      if (occ.length) L.push("CLASSES AND EVENTS BY DATE (ref | day | date | time | what | where):\n" + occ.map(x => `${ref("K", {kind: x.type === "meet" ? "class" : "event", id: x.id, key: x.key, date: x.date, start: x.start, end: x.end, mid: x.m && x.m.id, label: x.label, repeats: x.type === "meet" || !!(x.ev && x.ev.repeat)})} | ${wd(x.date)} | ${x.date} | ${x.allDay ? "all day" : `${x.start}-${x.end}`} | ${x.type === "meet" ? `${courseLabel(x.c)} ${x.label}` : clip(x.title, 60) + (x.ev && x.ev.repeat ? " (repeats)" : "")} | ${clip(x.where, 40)}${x.skipped ? " | cancelled this day" : x.moved ? " | moved this day" : ""}`).join("\n"));
    } catch (e) { console.warn("assist classes", e); }
    // days off from the school calendar (no classes meet then, so the list above has none that day): named, so an answer says why
    try { if (window.SBSCHOOL && SBSCHOOL.off && typeof schoolCfg === "function") { const sc = schoolCfg(), offs = [];
      for (let d = addDays(today, -7); d <= addDays(today, 35); d = addDays(d, 1)) { const x = SBSCHOOL.off(sc, d); if (x) offs.push(`${wd(d)} ${d}: ${x.name || "day off"}`); }
      if (offs.length) L.push("SCHOOL DAYS OFF (no classes meet these days; events and due dates still happen):\n" + offs.map(x => "- " + x).join("\n")); } } catch (e) {}
    // grades: each course's standing, and every marked item (its ref jumps to the course's Grades tab and highlights the row)
    try {
      const G = window.SBGRADES, gl = G && G.lines ? G.lines() : [], gi = G && G.items ? G.items() : [];
      if (gl.length) L.push("COURSE GRADES (the student's standing in each course):\n" + gl.map(x => "- " + x).join("\n"));
      if (gi.length) L.push("GRADES, one per marked item (ref | item | course | type | mark | percent | worth):\n" + gi.slice(0, 300).map(x => `${ref("G", {kind: "grade", id: x.id})} | ${clip(x.title, 90)} | ${clip(x.course, 30)} | ${x.type} | ${x.mark} | ${x.pct}%${x.letter ? " (" + x.letter + ")" : ""} | ${x.weight != null ? (x.weightEst ? "about " + x.weight + "% (estimated from points, not from the school)" : "worth " + x.weight + "%") : "no weight"}`).join("\n"));
      if (gi.some(x => x.weightEst) || gl.some(x => /ESTIMATES|estimates from points/.test(x))) L.push(EST_W_NOTE);
    } catch (e) { console.warn("assist grades", e); }
    // decks, quizzes, and the cards of the deck on screen
    const ds = decksArr();
    if (ds.length) L.push("FLASHCARD DECKS AND QUIZZES (ref | name | course | cards | quizzes):\n" + ds.map(d => `${ref("D", {kind: "deck", id: d.id})} | ${clip(d.name, 60)} | ${cl(d.courseId)} | ${d.cards.length} cards${typeof cardDue === "function" ? `, ${d.cards.filter(c => !c.draft && cardDue(c)).length} due for review today, ${d.cards.filter(c => !c.draft && cardNew(c)).length} never studied` : ""} | ${(d.aiQuizzes || []).filter(z => !z.archived).map(z => `${ref("Z", {kind: "quiz", deck: d.id, id: z.id})} "${clip(z.title, 50)}" (${(z.questions || []).length} questions)`).join(", ")}`).join("\n"));
    const onDeck = ui.tab === "flashcards" && ui.deckId && state.decks[ui.deckId] ? state.decks[ui.deckId] : null;
    // (o.decks: more decks whose cards are listed, for a step that changes cards in them: Claude's, in the Companion tab)
    (o.decks || []).map(id => state.decks[id]).filter(d => d && d !== onDeck && d.cards.length).slice(0, 8).forEach(d => L.push(`CARDS IN "${clip(d.name, 60)}" (ref | front | back | times right / wrong in study):\n` + d.cards.slice(0, 120).map(c => `${ref("F", {kind: "card", deck: d.id, id: c.id})} | ${clip(c.front, 140)} | ${clip(c.back, 140)} | ${c.right || 0} right / ${c.wrong || 0} wrong${typeof cardDue === "function" ? (cardDue(c) ? " | due for review" : cardNew(c) ? " | new" : "") : ""}`).join("\n")));
    if (onDeck && onDeck.cards.length) L.push(`CARDS IN "${clip(onDeck.name, 60)}" (ref | front | back):\n` + onDeck.cards.slice(0, 200).map(c => `${ref("F", {kind: "card", deck: onDeck.id, id: c.id})} | ${clip(c.front, 140)} | ${clip(c.back, 140)}`).join("\n"));
    // notes and whiteboards
    const ns = notesArr().filter(n => !n.archived && String(n.text || "").trim()).sort((a, b) => (b.updated || 0) - (a.updated || 0)).slice(0, 150);
    if (ns.length) L.push("STICKY NOTES (ref | note board | text):\n" + ns.map(n => `${ref("N", {kind: "note", id: n.id})} | ${nbName(noteBoardOf(n))} | ${clip(n.text, o.full ? 1500 : 160)}`).join("\n"));
    const D = descs(), wbs = Object.values(state.notes || {}).filter(n => isWhiteboard(n) && !n.archived).slice(0, 80);
    if (wbs.length) L.push("WHITEBOARDS (ref | name | course | typed text | what's drawn, written or pictured on it):\n" + wbs.map(n => {
      const d = D[n.id] && D[n.id].d, typed = (n.wbItems || []).filter(i => i.k === "t").map(i => i.s).join(" / "), own = ref("W", {kind: "board", id: n.id});
      const spots = d && Array.isArray(d.spots) ? d.spots.slice(0, 12).map((s, i) => `${ref("W", {kind: "board", id: n.id, spot: s})} ${clip(s.what, 60)}`).join("; ") : "";
      return `${own} | ${clip(window.SBWB ? SBWB.boardName(n) : (n.text || "").split("\n")[0], 60)} | ${cl(n.courseId)} | ${clip(typed, 200)} | ${d ? clip(d.about, 200) + (d.words ? ` Words on it: ${clip(d.words, 300)}` : "") : (n.wbInk || []).length ? "has drawings or handwriting (not described yet)" : ""}${spots ? ` | spots: ${spots}` : ""}`;
    }).join("\n"));
    // files
    const fs = Object.values(state.files || {}).filter(f => f && !f.archived).sort((a, b) => (b.updated || b.created || 0) - (a.updated || a.created || 0)).slice(0, 250);
    if (fs.length) L.push("FILES (ref | name | course | folder):\n" + fs.map(f => `${ref("P", {kind: "file", id: f.id})} | ${clip(f.name, 80)} | ${cl(f.courseId)} | ${f.folderId === "lectures" ? "lecture recording" : clip(f.folderId || "", 20)}${f.desc ? " | " + clip(f.desc, 80) : ""}`).join("\n"));
    // what search finds for the question, inside files, notes, cards and quizzes
    if (q && window.SBSEARCH) {
      try {
        const R = await SBSEARCH.retrieve(q, {max: 10, chars: 700, wait: 800, readWait: 1, semWait: 2500});
        // R.text has each row as "[n] where" and then its text, in the same order as R.rows
        const told = {}; String(R && R.text || "").split(/\n\n(?=\[\d+\] )/).forEach(b => { const m = /^\[(\d+)\] ([^\n]*)\n?([\s\S]*)$/.exec(b); if (m) told[Number(m[1]) - 1] = {cite: m[2], body: m[3]}; });
        const rows = (R && R.rows || []).map((x, i) => {
          const d = x.doc || {}; let t = null, p = "S";
          if (d.type === "task") { t = {kind: "task", id: d.id}; p = "T"; }
          else if (d.type === "card") { t = {kind: "card", deck: d.pid, id: d.id}; p = "F"; }
          else if (d.type === "question") { t = {kind: "question", deck: d.pid, quiz: d.qid, id: d.id}; p = "Q"; }
          else if (d.type === "quiz") { t = {kind: "quiz", deck: d.pid, id: d.id}; p = "Z"; }
          else if (d.type === "deck") { t = {kind: "deck", id: d.id}; p = "D"; }
          else if (d.type === "note") { t = {kind: "note", id: d.id}; p = "N"; }
          else if (d.type === "board") { t = {kind: "board", id: d.id}; p = "W"; }
          else if (d.type === "course") { t = {kind: "course", id: d.id}; p = "C"; }
          else if (d.type === "file") { t = {kind: "file", id: d.id}; p = "P"; }
          else if (d.type === "chunk") { t = {kind: "file", id: d.fid, page: d.label === "Page" ? d.page : 0}; p = "P"; }
          else if (d.type === "lecture") { t = {kind: "file", id: d.fid}; p = "P"; }
          else if (d.type === "event") { t = {kind: "event", id: d.id}; p = "K"; }
          if (!t) return "";
          const tt = told[i] || {}, d2 = x.doc || {};
          return `${ref(p, t)} | ${clip(tt.cite || d2.title || "", 80)}\n${clip(tt.body || x.text || [d2.title, d2.text].filter(Boolean).join(" "), 700)}`;
        }).filter(Boolean);
        if (rows.length) L.push("SEARCH MATCHES FOR THE QUESTION (ref | where, then the matching text):\n" + rows.join("\n\n"));
      } catch (e) { console.warn("assist search", e); }
    }
    const text = (`TODAY: ${today} (${wd(today)})\n\n` + L.join("\n\n")).slice(0, o.max || 60000);
    return {text, refs};
  }

  /* ---------- 3. What the AI may answer with ---------- */
  const FIELDS = ["title", "due", "time", "startDate", "status", "priority", "notes", "hours", "type", "course", "weight", "delete",
    "name", "code", "instructor", "room", "date", "from", "to", "where", "weekday", "skip", "front", "back", "stem", "answer", "explanation", "options", "correct", "text", "setting", "mark", "color"];
  const SHOW_CHANGE = {
    focusMinutes: {type: "INTEGER", description: "When the student asks to start a focus timer, focus session or pomodoro: its length in minutes (use 25 if they gave none). The app starts it right away. 0 otherwise."},
    show: {type: "ARRAY", items: {type: "STRING"}, description: "Refs (like T3, K12, P4, W2) of what the student asked to find or see, most relevant first. Empty when they didn't ask to find anything and nothing is being changed."},
    changes: {type: "ARRAY", description: "Changes to make, ONLY when the student asked for a change. The app shows each one and asks them to confirm. Empty otherwise.", items: {type: "OBJECT", properties: {
      ref: {type: "STRING", description: "The ref of the thing to change, or SETTINGS for an app setting"},
      field: {type: "STRING", enum: FIELDS},
      value: {type: "STRING", description: "The new value (formats in the rules). For delete or skip: yes"},
      scope: {type: "STRING", enum: ["none", "once", "all"], description: "Classes and repeating events: once = only that day, all = every week; none for everything else"},
      setting: {type: "STRING", description: "field setting: the setting to change, in words, like 'daily quote' or 'study hours per day'"}}, required: ["ref", "field", "value"]}},
    newTasks: {type: "ARRAY", description: "New tasks to add, ONLY when the student asked to add or create them. The app shows them and asks them to confirm. Empty otherwise.", items: {type: "OBJECT", properties: {
      title: {type: "STRING"}, course: {type: "STRING", description: "A C ref, or empty"}, type: {type: "STRING", enum: ["Assignment", "Exam", "Quiz", "Reading", "Project", "Lab", "Study", "Other"]},
      due: {type: "STRING", description: "YYYY-MM-DD, or empty for no due date"}, time: {type: "STRING", description: "HH:MM (24h), or empty"},
      priority: {type: "STRING", enum: ["low", "med", "high", "urgent"]}, hours: {type: "NUMBER", description: "Time estimate in hours, or 0 if unknown"}, notes: {type: "STRING", description: "Details the student gave, or empty"}},
      required: ["title", "type", "due"]}}
  };
  // The Companion tab sends only what a question needs: the list of things to find or change goes with questions that are about that
  const WANTS = /\b(find|where|show|open|locate|look(ing)? for|search|go to|take me|jump|bring up|pull up|which (note|file|board|whiteboard|deck|card|quiz|task|class)|change|move|rename|edit|update|set|make (it|my|the)|turn (on|off)|enable|disable|delete|remove|cancel|skip|reschedule|push|postpone|switch|fix|correct|replace|swap|mark (it|as)|due (date|time)|setting|settings|add|create|new task|remind me|put (in|on)|schedule)\b/i;
  const wants = q => WANTS.test(String(q || ""));
  const SCHEMA = {type: "OBJECT", properties: Object.assign({answer: {type: "STRING", description: "The reply, plain text, short"}}, SHOW_CHANGE), required: ["answer", "show", "changes"]};
  const RULES = `LANGUAGE: write the answer in the language the student wrote in (Spanish for a request in Spanish), even when their tasks and notes are in another language.
REFS: refs (T1, C2, N3 and so on) are only for "show" and "changes"; never write a ref in the answer. Name the thing by its title instead.
FINDING THINGS: when the student asks where something is, to find, open or show something (a task, a note that says something, a whiteboard with a certain picture, drawing or writing on it, a file by its name or by what's in it, a card, a quiz question, a class), put its ref first in "show" and say in one short sentence what and where it is. The app opens it and highlights it. A whiteboard spot ref (W with a description) lands on that part of the board. Search matches show what's inside files and notes. If nothing fits, say so and leave "show" empty; never guess a ref.
GRADES: for a question about a grade or mark ("what did I get on Exam 1?", "what's my grade in BIOS 230?"), answer from COURSE GRADES and GRADES: say the mark and percent (and letter if listed), and leave "show" empty, so the app stays where it is. Only when the student asks to find, show, open, see or go to a grade ("find my Exam 1 grade", "show me my grade for the lab") put its G ref first in "show". If an item isn't in GRADES, say it doesn't have a mark in Studyboard yet; never say grades aren't listed when GRADES or COURSE GRADES has them.
CHANGING THINGS: when (and only when) the student asks to change something, add it to "changes". Never say it's already done: the app shows them the change and they confirm it. Use exactly one change per field per thing. Fields by kind:
- task (T): title; due YYYY-MM-DD; time HH:MM (24h) or empty; startDate YYYY-MM-DD; status todo|doing|done; priority low|med|high|urgent; notes; hours (number); type Assignment|Exam|Quiz|Reading|Project|Lab|Study|Other; course (a C ref); weight (percent number); delete yes
- course (C): name; code; instructor; room
- class on a day (K for a class): scope once = only that day: date YYYY-MM-DD (move it), from HH:MM, to HH:MM, skip yes (cancel that day). scope all = every week: from, to, where, weekday Sun|Mon|Tue|Wed|Thu|Fri|Sat (moves that weekly class to another day). "Change my Tuesday lecture to 3pm" with no date means every week; "this Tuesday" or a date means once.
- event (K for an event): title; date; from; to; where; notes; delete yes; for repeating ones scope once or all
- deck (D): name. quiz (Z): title
- card (F): front; back; delete yes
- quiz question (Q): stem; answer (for a short-answer question); explanation; options (all the choices, separated by " | "); correct (the correct choice's exact text; several separated by " | "); delete yes
- sticky note (N): text (the whole new note); delete yes. whiteboard (W): name
- file (P): name (keep the file's extension); course (a C ref); delete yes
- app settings: ref SETTINGS, field setting, "setting" = which setting in words, value = the new value in words or a number (like "off", "dark", "4", "Spanish").
ADDING TASKS: when the student asks to add, create or remember something to do (homework, an exam, a reading, a reminder to study), put each one in "newTasks": a short clear title, its course ref when it's for a course, its type, the due date worked out from TODAY (like "next Friday"), a time only if they gave one, and priority high for exams. Several at once is fine ("add the readings for each week"). Never say they're added: the student confirms them first.
FOCUS TIMER: when the student asks to start a focus timer, focus session or pomodoro ("start a 5 minute timer"), set "focusMinutes" to its length (25 if they didn't say) and say it's starting. The app starts it.
Use dates and refs exactly as listed. Don't invent refs that aren't listed.`;

  /* ---------- 4. Checking what came back ---------- */
  const fieldOk = {
    task: ["title", "due", "time", "startDate", "status", "priority", "notes", "hours", "type", "course", "weight", "delete", "mark"],
    course: ["name", "code", "instructor", "room", "color", "delete"], class: ["date", "from", "to", "where", "weekday", "skip"], event: ["title", "date", "from", "to", "where", "notes", "delete", "skip"],
    deck: ["name", "delete"], quiz: ["title"], card: ["front", "back", "delete"], question: ["stem", "answer", "explanation", "options", "correct", "delete"],
    note: ["text", "delete"], board: ["name"], file: ["name", "course", "delete"]
  };
  const yes = v => /^(yes|true|1|on|delete|skip|cancel)$/i.test(String(v || "").trim());
  function exists(t){
    if (!t) return false;
    switch (t.kind) {
      case "task": case "grade": return !!state.tasks[t.id];
      case "course": case "class": return !!state.courses[t.id];
      case "event": return !!state.events[t.id];
      case "deck": return !!state.decks[t.id];
      case "quiz": case "card": case "question": return !!state.decks[t.deck];
      case "note": case "board": return !!state.notes[t.id];
      case "file": return !!state.files[t.id];
      case "newtask": return !!(t.task && t.task.title);
    }
    return false;
  }
  const labelOf = t => {
    try {
      switch (t.kind) {
        case "task": return clip(state.tasks[t.id].title, 60);
        case "grade": return clip(state.tasks[t.id].title, 52) + " grade";
        case "course": return courseLabel(state.courses[t.id]);
        case "class": return `${courseLabel(state.courses[t.id])} ${t.label || "class"}, ${nice(t.date)}`;
        case "event": { const e = state.events[t.id]; return `${clip(e.title, 50)}${t.date ? ", " + nice(t.date) : ""}`; }
        case "deck": return clip(state.decks[t.id].name, 60);
        case "quiz": { const z = (state.decks[t.deck].aiQuizzes || []).find(x => x.id === t.id); return z ? clip(z.title, 60) : "Quiz"; }
        case "card": { const c = state.decks[t.deck].cards.find(x => x.id === t.id); return c ? clip(c.front, 60) : "Card"; }
        case "question": { const z = (state.decks[t.deck].aiQuizzes || []).find(x => x.id === t.quiz), qq = z && z.questions.find(x => x.id === t.id); return qq ? clip(qq.stem, 60) : "Question"; }
        case "note": return clip((state.notes[t.id].text || "Note").split("\n")[0], 60) || "Note";
        case "board": return clip(window.SBWB ? SBWB.boardName(state.notes[t.id]) : "Whiteboard", 60) + (t.spot ? ": " + clip(t.spot.what, 40) : "");
        case "file": return clip(state.files[t.id].name, 60) + (t.page ? `, page ${t.page}` : "");
        case "settings": return "Settings";
      }
    } catch (e) {}
    return "";
  };
  const NAMEF = {title: "Title", due: "Due date", time: "Due time", startDate: "Start date", status: "Status", priority: "Priority", notes: "Notes", hours: "Time estimate", type: "Type", course: "Course", weight: "Weight",
    name: "Name", code: "Code", instructor: "Instructor", room: "Room", date: "Date", from: "Starts", to: "Ends", where: "Where", weekday: "Day", skip: "Cancel", front: "Front", back: "Back", stem: "Question", answer: "Answer",
    explanation: "Explanation", options: "Choices", correct: "Correct answer", text: "Text", delete: "Delete"};
  const STATUS = {todo: "To Do", doing: "In Progress", done: "Done"}, PRI = {low: "Low", med: "Medium", high: "High", urgent: "Urgent"};
  // An event's next time (for a repeating one, that day's own key), or null
  function nextOcc(id){
    const ev = state.events[id]; if (!ev) return null;
    if (!ev.repeat) return {date: ev.date, start: ev.start, end: ev.end, repeats: false};
    const today = todayISO(), o = schOccurrences(today, addDays(today, 70)).filter(x => x.type === "event" && x.id === id && !x.skipped && x.ovn !== "tail").sort((a, b) => a.date.localeCompare(b.date))[0];
    return o ? {key: o.key, date: o.date, start: o.start, end: o.end, repeats: true} : null;
  }
  // One change, checked and described (before → after); null when it isn't something that can be done
  function check(c, refs){
    if (!c || typeof c !== "object") return null;
    const field = String(c.field || ""), raw = String(c.value == null ? "" : c.value).trim().slice(0, 4000), scope = c.scope === "once" || c.scope === "all" ? c.scope : "";
    if (String(c.ref || "").toUpperCase() === "SETTINGS" || field === "setting") {
      const what = clip(c.setting, 120); if (!what || !raw) return null;
      return {t: {kind: "settings"}, field: "setting", setting: what, value: clip(raw, 200), label: "Settings", what: what, from: "", to: clip(raw, 80)};
    }
    const t = refs.get(String(c.ref || "").trim().toUpperCase()); if (!t || !exists(t)) return null;
    if (!(fieldOk[t.kind] || []).includes(field)) return null;
    const out = {t, field, value: raw, scope, label: labelOf(t), what: NAMEF[field] || field};
    const S = (from, to) => Object.assign(out, {from, to});
    try {
      if (t.kind === "task") {
        const k = state.tasks[t.id];
        if (field === "delete") return yes(raw) ? S("", "Delete it (it goes to Recently Deleted)") : null;
        if (field === "due" || field === "startDate") { if (!ISO.test(raw)) return null; const cur = field === "due" ? k.due : k.start; return S(cur ? nice(cur) : "none", nice(raw)); }
        if (field === "time") { const v = raw ? hm(raw) : ""; if (raw && !v) return null; out.value = v; return S(k.time ? tm(k.time) : "no time", v ? tm(v) : "no time"); }
        if (field === "status") { if (!STATUS[raw]) return null; return S(STATUS[k.status] || k.status, STATUS[raw]); }
        if (field === "priority") { if (!PRI[raw]) return null; return S(PRI[k.priority] || k.priority, PRI[raw]); }
        if (field === "type") { if (!TYPES.includes(raw)) return null; return S(k.type, raw); }
        if (field === "hours") { const n = Number(raw); if (!(n >= 0 && n <= 500)) return null; out.value = n; return S(k.hours ? k.hours + "h" : "none", n + "h"); }
        if (field === "weight") { const n = Number(String(raw).replace("%", "")); if (!(n >= 0 && n <= 100)) return null; out.value = n; return S(k.weight ? k.weight + "%" : "none", n + "%"); }
        // a mark: "17/20", "17 out of 20", "85%" or "85" (out of 100); empty takes it off
        if (field === "mark") { const was = k.mark && k.mark.got != null && k.mark.outOf > 0 ? `${k.mark.got}/${k.mark.outOf}` : "none";
          if (!raw || /^(none|clear|remove|delete)$/i.test(raw)) { if (was === "none") return null; out.value = null; return S(was, "no mark"); }
          const fr = /^(\d+(?:\.\d+)?)\s*(?:\/|out of)\s*(\d+(?:\.\d+)?)$/i.exec(raw), pc = /^(\d+(?:\.\d+)?)\s*%?$/.exec(raw), mk = fr ? {got: Number(fr[1]), outOf: Number(fr[2])} : pc ? {got: Number(pc[1]), outOf: 100} : null;
          if (!mk || !(mk.outOf > 0) || mk.got < 0 || mk.got > mk.outOf * 2) return null; out.value = mk; return S(was, `${mk.got}/${mk.outOf}`); }
        if (field === "course") { const ct = refs.get(raw.toUpperCase()); if (!ct || ct.kind !== "course" || !state.courses[ct.id]) return null; out.value = ct.id; return S(k.courseId && state.courses[k.courseId] ? courseLabel(state.courses[k.courseId]) : "none", courseLabel(state.courses[ct.id])); }
        if (!raw && field === "title") return null;
        return S(clip(k[field], 80) || "empty", clip(raw, 80) || "empty");
      }
      if (t.kind === "course" && field === "delete") return yes(raw) ? S("", "Delete the course (its tasks stay)") : null;
      if (t.kind === "course" && field === "color") { if (!/^#[0-9a-f]{6}$/i.test(raw)) return null; return S(state.courses[t.id].color || "none", raw.toUpperCase()); }
      if (t.kind === "course") { if (!raw && field === "name") return null; return S(clip(state.courses[t.id][field], 60) || "none", clip(raw, 60)); }
      if (t.kind === "class" || t.kind === "event") {
        // (an event found by search has no day of its own: the next one it's on)
        if (t.kind === "event" && !t.date) { const o = nextOcc(t.id); if (o) Object.assign(t, o); }
        if (field === "skip") return yes(raw) ? S(`${nice(t.date)}, ${tm(t.start)}`, "Cancelled that day") : null;
        if (field === "delete") return t.kind === "event" && yes(raw) ? S("", "Delete it") : null;
        if (t.kind === "class" && !scope) out.scope = field === "date" ? "once" : "all";
        if (t.kind === "event" && !t.repeats) out.scope = "all";
        // a repeating event's day moves that one only, unless every week's is asked for (to another weekday)
        if (t.kind === "event" && t.repeats && !scope) out.scope = field === "date" ? "once" : "all";
        if (field === "date") { if (!ISO.test(raw)) return null; if (t.kind === "class" || (t.repeats && parse(raw).getDay() === parse(t.key || t.date).getDay())) out.scope = "once"; return S(nice(t.date), nice(raw)); }
        if (field === "from" || field === "to") { const v = hm(raw); if (!v) return null; out.value = v; return S(tm(field === "from" ? t.start : t.end), tm(v)); }
        if (field === "weekday") { const i = DAYS.findIndex(d => d.toLowerCase() === raw.slice(0, 3).toLowerCase()); if (i < 0 || t.kind !== "class") return null; out.value = i; out.scope = "all"; return S(DAYS[parse(t.date).getDay()] + " every week", DAYS[i] + " every week"); }
        if (field === "where") { if (t.kind === "class" && out.scope === "once") return null; const cur = t.kind === "class" ? ((courseMeetings(state.courses[t.id]).find(m => m.id === t.mid) || {}).where || "") : state.events[t.id].where; return S(cur || "none", clip(raw, 60) || "none"); }
        if (field === "title" || field === "notes") return raw || field === "notes" ? S(clip(state.events[t.id][field], 60) || "none", clip(raw, 60) || "none") : null;
        return null;
      }
      if (t.kind === "deck" && field === "delete") return yes(raw) ? S("", "Delete the deck") : null;
      if (t.kind === "deck") return raw ? S(state.decks[t.id].name, clip(raw, 80)) : null;
      if (t.kind === "quiz") { const z = state.decks[t.deck].aiQuizzes.find(x => x.id === t.id); return z && raw ? S(z.title, clip(raw, 80)) : null; }
      if (t.kind === "card") { const k = state.decks[t.deck].cards.find(x => x.id === t.id); if (!k) return null; if (field === "delete") return yes(raw) ? S("", "Delete the card") : null; if (!raw) return null; return S(clip(k[field], 100), clip(raw, 100)); }
      if (t.kind === "question") {
        const z = (state.decks[t.deck].aiQuizzes || []).find(x => x.id === t.quiz), k = z && z.questions.find(x => x.id === t.id); if (!k) return null;
        if (field === "delete") return yes(raw) ? S("", "Delete the question") : null;
        if (field === "options") { const o = raw.split("|").map(x => x.trim()).filter(Boolean); if (o.length < 2 || !Array.isArray(k.options)) return null; out.value = o; return S(k.options.join(" | "), o.join(" | ")); }
        if (field === "correct") { if (!Array.isArray(k.options)) return null; const want = raw.split("|").map(x => x.trim().toLowerCase()).filter(Boolean), idx = want.map(w => k.options.findIndex(o => String(o).trim().toLowerCase() === w)); if (!idx.length || idx.some(i => i < 0)) return null; out.value = idx; return S((k.correct || []).map(i => k.options[i]).join(" | "), idx.map(i => k.options[i]).join(" | ")); }
        const key = field === "explanation" ? "rationale" : field; if (!raw && field === "stem") return null; return S(clip(k[key], 100) || "none", clip(raw, 100));
      }
      if (t.kind === "note") { if (field === "delete") return yes(raw) ? S("", "Delete the note (it goes to Recently Deleted)") : null; return raw ? S(clip(state.notes[t.id].text, 100), clip(raw, 100)) : null; }
      if (t.kind === "board") return raw ? S(SBWB.boardName(state.notes[t.id]), clip(raw, 60)) : null;
      if (t.kind === "file") {
        const f = state.files[t.id];
        if (field === "delete") return yes(raw) ? S("", "Delete the file (it goes to Recently Deleted)") : null;
        if (field === "course") { const ct = refs.get(raw.toUpperCase()); if (!ct || ct.kind !== "course" || !state.courses[ct.id]) return null; out.value = ct.id; return S(f.courseId && state.courses[f.courseId] ? courseLabel(state.courses[f.courseId]) : "none", courseLabel(state.courses[ct.id])); }
        if (!raw) return null;
        // a rename keeps the file's extension
        let v = clip(raw, 140).replace(/[\\/:*?"<>|]+/g, "-"); const ext = (/\.[A-Za-z0-9]{1,6}$/.exec(f.name || "") || [""])[0];
        if (ext && !v.toLowerCase().endsWith(ext.toLowerCase())) v += ext; out.value = v; return S(f.name, v);
      }
    } catch (e) { console.warn("assist check", e); }
    return null;
  }
  function resolve(d, refs){
    d = d || {};
    // (a reference as asked, else one written inside the text, "show N1", else the item named by its title: small models do all three)
    const byLabel = r => { const q = String(r || "").toLowerCase().replace(/\s+/g, " ").trim().slice(0, 24); if (q.length < 4) return null; for (const t of refs.values()) { try { if (t && labelOf(t).toLowerCase().startsWith(q)) return t; } catch (e) {} } return null; };
    const refOf = r => { const s2 = String(r || "").trim(), k = s2.toUpperCase(); if (refs.has(k)) return refs.get(k); const m = k.match(/\b[A-Z]{1,3}\d{1,4}\b/g) || []; for (const x of m) if (refs.has(x)) return refs.get(x); return byLabel(s2); };
    const show = [...new Set((Array.isArray(d.show) ? d.show : []).concat(/^\s*(show|open|go to|see)\s+[A-Z]{1,3}\d{1,4}\s*\.?$/i.test(String(d.answer || "")) ? [d.answer] : []).map(refOf))].filter(t => t && exists(t)).slice(0, 5).map(t => Object.assign({}, t, {label: labelOf(t)}));
    const seen = new Set(), changes = [];
    (Array.isArray(d.changes) ? d.changes : []).slice(0, 20).forEach(c => { const x = check(c, refs); if (!x) return; const k = JSON.stringify([x.t.kind, x.t.id, x.t.key, x.field, x.setting]); if (seen.has(k)) return; seen.add(k); changes.push(x); });
    (Array.isArray(d.newTasks) ? d.newTasks : []).slice(0, 25).forEach(x => {
      if (!x || !clip(x.title, 160)) return;
      const ct = x.course ? refs.get(String(x.course).trim().toUpperCase()) : null, cid = ct && ct.kind === "course" && state.courses[ct.id] ? ct.id : "";
      const due = ISO.test(String(x.due || "")) ? x.due : "", time = due ? hm(x.time || "") : "";
      const t = {title: clip(x.title, 160), type: TYPES.includes(x.type) ? x.type : "Assignment", courseId: cid, due, time, priority: PRI[x.priority] ? x.priority : (x.type === "Exam" ? "high" : "med"),
        hours: Math.max(0, Math.min(200, Number(x.hours) || 0)), notes: String(x.notes || "").trim().slice(0, 4000)};
      const k = JSON.stringify(["new", t.title.toLowerCase(), t.due]); if (seen.has(k)) return; seen.add(k);
      if (openNamed(t.title)) return; // (one they already have, still open: never a second copy)
      const bits = [t.type, cid ? courseLabel(state.courses[cid]) : "", due ? "due " + nice(due) + (time ? ", " + tm(time) : "") : "no due date", t.priority !== "med" ? PRI[t.priority] + " priority" : ""].filter(Boolean);
      changes.push({t: {kind: "newtask", task: t}, field: "create", value: "", scope: "", label: t.title, what: "New task", from: "", to: bits.join(" · ")});
    });
    return {show, changes};
  }

  /* ---------- 5. Going there ---------- */
  function flash(sel){
    const el = typeof sel === "string" ? document.querySelector(sel) : sel; if (!el) return false;
    try { el.scrollIntoView({block: "center", behavior: "smooth"}); } catch (e) {}
    foundBox(el);
    return true;
  }
  function go(tab){ if (dlg && dlg.open) try { dlg.close(); } catch (e) {} ui.tab = tab; if (tab !== "courses") ui.courseId = null; if (ui.fc) ui.fc = null; render(); window.scrollTo(0, 0); }
  function runAct(act, data){ const b = document.createElement("button"); b.type = "button"; b.hidden = true; b.dataset.act = act; Object.entries(data || {}).forEach(([k, v]) => { b.dataset[k] = v; }); document.body.appendChild(b); b.click(); b.remove(); }
  async function jump(t, o){
    o = o || {};
    if (!t) return false;
    if (t.kind === "settings") return true;
    if (!exists(t)) { toast("That's no longer there."); return false; }
    try {
      switch (t.kind) {
        case "task": {
          const k = state.tasks[t.id];
          if (isArchived(k)) { go("archive"); return true; }
          go("board"); await frame();
          if (!flash(`#view .card[data-id="${CSS.escape(t.id)}"]`) || o.open) taskView(k);
          return true;
        }
        case "course": go("courses"); ui.courseId = t.id; ui.courseTab = ""; render(); return true;
        case "grade": {
          // the course's Grades tab, with the row picked out (no course: the Grades page for every course)
          const k = state.tasks[t.id], cid = k.courseId && state.courses[k.courseId] ? k.courseId : null;
          go("courses"); ui.courseId = cid; ui.courseTab = "grades"; ui.courseTabFor = cid; ui.grTab = "marks"; render(); await frame(); await wait(60);
          const row = document.querySelector(`#view .gr-row-main[data-id="${CSS.escape(t.id)}"]`);
          if (!flash(row && (row.closest("li") || row))) taskView(k);
          return true;
        }
        case "class": case "event": {
          let date = t.date;
          if (!date && t.kind === "event") { const today = todayISO(); const occ = schOccurrences(today, addDays(today, 180)).find(x => x.type === "event" && x.id === t.id && !x.skipped); date = occ ? occ.date : state.events[t.id].date; t = Object.assign({}, t, {key: occ ? occ.key : t.key}); }
          go("schedule"); ui.schWeek = mondayOf(date || todayISO()); ui.schDay = dayDiff(ui.schWeek, date || todayISO()); render(); await frame(); await wait(60);
          const id = CSS.escape(t.id);
          flash(t.key ? `.sch-b[data-id="${id}"][data-key="${CSS.escape(t.key)}"], .sch-chip[data-id="${id}"]` : `.sch-b[data-id="${id}"], .sch-chip[data-id="${id}"]`);
          return true;
        }
        case "deck": go("flashcards"); ui.deckId = t.id; rvSet("cards"); render(); return true;
        case "card": go("flashcards"); ui.deckId = t.deck; rvSet("cards"); render(); await frame(); await wait(40); if (!flash(`.fc-cell[data-id="${CSS.escape(t.id)}"]`)) { const d = state.decks[t.deck]; if (d) cardSheet(d, t.id); } return true;
        case "quiz": case "question": {
          go("flashcards"); ui.deckId = t.deck; rvSet("quizzes"); ui.qzOpen = t.deck + ":" + (t.kind === "quiz" ? t.id : t.quiz); render(); await frame(); await wait(60);
          flash(t.kind === "question" && document.querySelector(`[data-qid="${CSS.escape(t.id)}"]`) ? `[data-qid="${CSS.escape(t.id)}"]` : `.aiq-list [data-id="${CSS.escape(t.kind === "quiz" ? t.id : t.quiz)}"]`) || flash(".aiq-sec, #view .qz-head");
          return true;
        }
        case "note": {
          const n = state.notes[t.id];
          if (n.archived) { go("archive"); return true; }
          if (dlg && dlg.open) try { dlg.close(); } catch (e) {}
          ui.tab = "notes"; ui.courseId = null; ui.noteBoard = noteBoardOf(n); try { localStorage.setItem(NB_KEY, ui.noteBoard); } catch (e) {}
          if (window.SBWB && ui.notesView === "wb") SBWB.setView("board");
          render(); window.scrollTo(0, 0); await frame();
          nbFocusNote(t.id);
          return true;
        }
        case "board": {
          if (!window.SBWB) return false;
          if (dlg && dlg.open) try { dlg.close(); } catch (e) {}
          SBWB.open(t.id); window.scrollTo(0, 0);
          for (let i = 0; i < 20; i++) { await wait(60); if (t.spot ? SBWB.focusOn(t.spot.x0, t.spot.y0, t.spot.x1, t.spot.y1) : true) break; }
          flash(".wb-frame");
          return true;
        }
        case "file": {
          const f = state.files[t.id];
          if (f.folderId === "lectures" && window.SBLEC) { runAct("lec-view", {id: f.id}); return true; }
          go("files"); ui.fCourse = "all"; ui.fFolder = ""; ui.fCls = ""; render(); await frame(); await wait(40);
          flash(`li.frow[data-fid="${CSS.escape(t.id)}"]`);
          if (t.page && !o.noOpen && window.SBPRO && SBPRO.openReader && fileKind(f) === "pdf") { try { if (!(SBPRO.locked && SBPRO.locked())) { SBPRO.openReader(f.id, t.page); return true; } } catch (e) {} }
          if (!document.querySelector(`li.frow[data-fid="${CSS.escape(t.id)}"]`) && !o.noOpen) fileSheet(f);
          return true;
        }
      }
    } catch (e) { console.warn("assist jump", e); }
    return false;
  }

  /* ---------- 6. Confirming and making changes ---------- */
  function confirmBox(title, rows, yesLabel){
    return new Promise(res => {
      let d = document.getElementById("asDlg");
      if (!d) { d = document.createElement("dialog"); d.id = "asDlg"; d.className = "as-dlg"; document.body.appendChild(d); }
      d.innerHTML = `<form class="sheet as-sheet"><div class="sheet-head"><h2>${esc(title)}</h2></div><div class="sheet-body"><ul class="as-list">${rows.map(r => `<li><span class="as-it">${esc(r.label)}</span><span class="as-f">${esc(r.what)}</span><span class="as-ch">${r.from ? `<s>${esc(r.from)}</s> <span aria-hidden="true">→</span> ` : ""}<b>${esc(r.to)}</b></span></li>`).join("")}</ul></div>
        <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" id="asNo">Cancel</button><button type="submit" class="btn primary" id="asYes">${esc(yesLabel || "Apply")}</button></div></form>`;
      let done = false; const fin = v => { if (done) return; done = true; try { d.close(); } catch (e) {} res(v); };
      d.querySelector("#asNo").addEventListener("click", () => fin(false));
      d.querySelector("form").addEventListener("submit", e => { e.preventDefault(); fin(true); });
      d.oncancel = e => { e.preventDefault(); fin(false); };
      d.onkeydown = e => { e.stopPropagation(); if (e.key === "Escape") { e.preventDefault(); fin(false); } };
      try { d.showModal(); } catch (e) { d.setAttribute("open", ""); }
      setTimeout(() => { const b = d.querySelector("#asYes"); if (b) b.focus(); }, 30);
    });
  }
  function build(list){
    const after = new Map(), get = (kind, id) => { const k = kind + ":" + id; if (!after.has(k)) { const cur = kind === "task" ? state.tasks[id] : kind === "course" ? state.courses[id] : kind === "event" ? state.events[id] : kind === "deck" ? state.decks[id] : kind === "note" ? state.notes[id] : state.files[id]; after.set(k, cur ? clone(cur) : null); } return after.get(k); };
    const dead = new Set();
    for (const c of list) {
      const t = c.t, v = c.value;
      if (t.kind === "newtask") {
        const T0 = t.task, start = T0.due ? (MILESTONE(T0.type) ? T0.due : addDays(T0.due, -3)) : todayISO();
        const nt = newTask(Object.assign({}, T0, {start: start < todayISO() ? todayISO() : start, status: "todo"}));
        c.made = nt.id; after.set("task:" + nt.id, nt); continue;
      }
      if (t.kind === "task") {
        if (c.field === "delete") { dead.add("task:" + t.id); continue; }
        const n = get("task", t.id); if (!n) continue;
        if (c.field === "mark") { if (v) n.mark = Object.assign({}, n.mark || {}, v); else delete n.mark; continue; }
        const map = {startDate: "start", course: "courseId"}; n[map[c.field] || c.field] = v;
        if (c.field === "due" && n.start && n.start > n.due) n.start = n.due;   // (never starts after it's due, as everywhere else)
        if (c.field === "status") setTaskStatus(n, v, n.doneAt);
      } else if (t.kind === "course") { if (c.field === "delete") { dead.add("course:" + t.id); continue; } const n = get("course", t.id); if (n) n[c.field] = v; }
      else if (t.kind === "class") {
        const n = get("course", t.id); if (!n) continue;
        if (c.scope === "once" || c.field === "skip" || c.field === "date") {
          n.meetMoves = Object.assign({}, n.meetMoves || {});
          if (c.field === "skip") n.meetMoves[t.key] = {skip: true};
          else { const mv = Object.assign({date: t.date, start: t.start, end: t.end}, n.meetMoves[t.key] && !n.meetMoves[t.key].skip ? n.meetMoves[t.key] : {}); if (c.field === "date") mv.date = v; if (c.field === "from") { const len = tToMin(mv.end) - tToMin(mv.start); mv.start = v; if (!list.some(x => x !== c && x.t === t && x.field === "to") && len > 0) mv.end = minToT(Math.min(1439, tToMin(v) + len)); } if (c.field === "to") mv.end = v; n.meetMoves[t.key] = mv; }
        } else {
          const ms = courseMeetings(n).map(m => Object.assign({}, m)), m = ms.find(x => x.id === t.mid) || ms.find(x => x.start === t.start && x.kind === t.label); if (!m) continue;
          const was = ms.map(x => Object.assign({}, x));
          if (c.field === "from") { const len = tToMin(m.end) - tToMin(m.start); m.start = v; if (!list.some(x => x !== c && x.t === t && x.field === "to") && len > 0) m.end = minToT(Math.min(1439, tToMin(v) + len)); }
          if (c.field === "to") m.end = v;
          if (c.field === "where") m.where = v;
          if (c.field === "weekday") { const old = parse(t.date).getDay(); m.days = [...new Set((m.days || []).filter(x => x !== old).concat([v]))].sort(); }
          n.meetings = ms; n.schedule = meetingsSummary(ms);
          const mv = classKeysMoved(n, ms.map((x, i) => [was[i], x])); Object.assign(n, mv.course); mv.items.forEach(x => { const o = get(x.kind, x.id); if (o) o.cls = x.cls; });
        }
      } else if (t.kind === "event") {
        if (c.field === "delete") { dead.add("event:" + t.id); continue; }
        const n = get("event", t.id); if (!n) continue;
        // a new start time keeps how long it lasts (as a class does), unless a new end comes with it; past midnight is the next morning
        const endAt = (s0, e0) => !s0 || !e0 || list.some(x => x !== c && x.t === t && x.field === "to") ? e0 : minToT((tToMin(v) + (tToMin(e0) - tToMin(s0) + 1440) % 1440) % 1440);
        if (c.scope === "once" && t.repeats || c.field === "skip") {
          n.moved = Object.assign({}, n.moved || {});
          if (c.field === "skip") n.moved[t.key] = {skip: true};
          else if (c.field === "date" || c.field === "from" || c.field === "to") { const mv = Object.assign({date: t.date, start: n.start, end: n.end}, n.moved[t.key] && !n.moved[t.key].skip ? n.moved[t.key] : {}); if (c.field === "date") mv.date = v; if (c.field === "from") { mv.end = endAt(mv.start, mv.end); mv.start = v; } if (c.field === "to") mv.end = v; n.moved[t.key] = mv; }
          else n[c.field] = v;
        } else if (c.field === "date" && n.repeat) {
          // every week's moved to another weekday: the days, the first and last day, and the ones skipped or moved go with it
          const wk = d => (parse(d).getDay() + 6) % 7, k0 = t.key || t.date, by = wk(v) - wk(k0), to = d => d ? addDays(d, by) : d;
          n.date = to(n.date); n.exdates = (n.exdates || []).map(to); n.moved = Object.fromEntries(Object.entries(n.moved || {}).map(([k, m]) => [to(k), m]));
          n.repeat = Object.assign({}, n.repeat, {days: n.repeat.days.map(d => (d + by + 7) % 7).sort(), until: to(n.repeat.until)});
        } else {
          if (c.field === "date" && n.endDate) n.endDate = addDays(n.endDate, dayDiff(n.date, v));   // (one over several days keeps its length)
          if (c.field === "from") { n.end = endAt(n.start, n.end); n.allDay = false; }
          const map = {from: "start", to: "end"}; n[map[c.field] || c.field] = v; }
      } else if (t.kind === "deck") { if (c.field === "delete") { dead.add("deck:" + t.id); continue; } const n = get("deck", t.id); if (n) n.name = v; }
      else if (t.kind === "quiz" || t.kind === "card" || t.kind === "question") {
        const n = get("deck", t.deck); if (!n) continue;
        if (t.kind === "card") { if (c.field === "delete") n.cards = n.cards.filter(x => x.id !== t.id); else { const k = n.cards.find(x => x.id === t.id); if (k) k[c.field] = v; } }
        else if (t.kind === "quiz") { const z = (n.aiQuizzes || []).find(x => x.id === t.id); if (z) z.title = v; }
        else { const z = (n.aiQuizzes || []).find(x => x.id === t.quiz); if (!z) continue; if (c.field === "delete") z.questions = z.questions.filter(x => x.id !== t.id); else { const k = z.questions.find(x => x.id === t.id); if (k) {
          // new choices: the right ones stay right, wherever they are now (the same number of choices: one reworded keeps its place). None of
          // the right ones left: the choices stay as they were, so the question can always be answered
          const txt = x => String(x).trim().toLowerCase();
          if (c.field === "options") { const right = (k.correct || []).map(i => { const at = v.findIndex(o => txt(o) === txt(k.options[i])); return at >= 0 ? at : v.length === k.options.length ? i : -1; }).filter(i => i >= 0);
            if ((k.correct || []).length && !right.length) continue; k.correct = right; }
          // (a right answer picked together with new choices: that choice, wherever it is now)
          if (c.field === "correct") { const was = ((state.decks[t.deck].aiQuizzes || []).find(x => x.id === t.quiz) || {questions: []}).questions.find(x => x.id === t.id), at = v.map(i => k.options.findIndex(o => txt(o) === txt(was && was.options[i]))); if (at.every(i => i >= 0)) k.correct = at; continue; }
          k[c.field === "explanation" ? "rationale" : c.field] = v; } } }
      } else if (t.kind === "note") { if (c.field === "delete") { dead.add("note:" + t.id); continue; } const n = get("note", t.id); if (n) { n.text = v; n.updated = Date.now(); } }
      else if (t.kind === "board") { const n = get("note", t.id); if (n) { const lines = String(n.text || "").split("\n"); lines[0] = v; n.text = lines.join("\n"); n.updated = Date.now(); } }
      else if (t.kind === "file") { if (c.field === "delete") { dead.add("file:" + t.id); continue; } const n = get("file", t.id); if (n) { n[c.field === "course" ? "courseId" : "name"] = v; n.updated = Date.now(); } }
    }
    const out = [];
    after.forEach((v, k) => { if (!v || dead.has(k)) return; const [kind, id] = k.split(/:(.*)/s); out.push({kind, id, after: v}); });
    dead.forEach(k => { const [kind, id] = k.split(/:(.*)/s); out.push({kind, id, after: null}); });
    return out;
  }
  // new tasks the student asked for in so many words: added at once (they can undo), the chat says what was added
  function addNow(changes){
    const adds = (changes || []).filter(c => c && c.t && c.t.kind === "newtask"); if (!adds.length) return 0;
    const ch = build(adds); if (!ch.length) return 0;
    applyChanges(ch, adds.length === 1 ? `Added "${clip(adds[0].label, 40)}"` : `Added ${adds.length} tasks`);
    return adds.length;
  }
  async function propose(changes, o){
    o = o || {};
    const list = (changes || []).filter(c => c && c.t && (c.t.kind === "settings" || exists(c.t)));
    if (!list.length) { toast("Nothing to change any more."); return false; }
    const sets = list.filter(c => c.t.kind === "settings"), rest = list.filter(c => c.t.kind !== "settings");
    if (rest.length) {
      const first = rest.find(c => c.t.kind !== "newtask");
      if (first) await jump(first.t, {noOpen: true}); else if (ui.tab !== "board") { go("board"); await frame(); }
      await wait(250);
      if (o.shown) try { o.shown(); } catch (e) {}
      const onlyAdds = rest.every(c => c.t.kind === "newtask");
      const ok = await confirmBox(onlyAdds ? (rest.length === 1 ? "Add this task?" : `Add these ${rest.length} tasks?`) : rest.length === 1 ? "Make this change?" : `Make these ${rest.length} changes?`, rest, onlyAdds ? "Add" : "Apply");
      if (!ok) { toast("Nothing changed."); }
      else {
        const ch = build(rest), adds = rest.filter(c => c.t.kind === "newtask");
        if (ch.length) applyChanges(ch, adds.length === rest.length ? (adds.length === 1 ? `Added "${clip(adds[0].label, 40)}"` : `Added ${adds.length} tasks`) : rest.length === 1 ? `Changed ${rest[0].what.toLowerCase()}` : `Made ${rest.length} changes`);
        await wait(80);
        const show = first ? first.t : adds[0] && adds[0].made && state.tasks[adds[0].made] ? {kind: "task", id: adds[0].made} : null;
        if (show) await jump(show, {noOpen: true, after: true});
      }
    }
    if (!rest.length && o.shown) try { o.shown(); } catch (e) {}
    for (const s of sets) { const r = await settingChange(s, o.direct); if (o.results) o.results.push(r); }
    // (made from the chat: the Settings sheet it worked in is closed again, so the chat carries on)
    if (o.direct && sets.length) { try { if (dlg && dlg.open) dlg.close(); } catch (e) {} }
    return true;
  }

  /* Settings: found in the Settings sheet itself, shown, confirmed, then set with its own control */
  function rowTitle(el){
    let p = el.parentElement;
    for (let i = 0; p && i < 6; i++, p = p.parentElement) { const t = clip(p.innerText, 220); if (t.replace(clip(el.innerText || el.value || "", 60), "").trim().length > 3) return t; }
    return clip(el.getAttribute("aria-label") || el.innerText, 160);
  }
  function controls(root){
    const out = [], groups = new Map();
    root.querySelectorAll('input[type="checkbox"]').forEach(el => { if (!el.closest("[hidden]")) out.push({type: "toggle", el, title: rowTitle(el), now: el.checked ? "on" : "off"}); });
    root.querySelectorAll('input[type="number"], input[type="text"]:not([type="search"]), input[type="time"], select').forEach(el => { if (el.closest("[hidden]") || el.type === "search") return; out.push({type: el.tagName === "SELECT" ? "choice" : "value", el, title: rowTitle(el), now: el.tagName === "SELECT" ? (el.selectedOptions[0] || {}).textContent || "" : el.value, options: el.tagName === "SELECT" ? [...el.options].map(o => o.textContent.trim()) : null}); });
    root.querySelectorAll("button[data-act]").forEach(el => { if (el.closest("[hidden]") || el.dataset.act === "close") return; const k = el.parentElement; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(el); });
    groups.forEach((els, parent) => {
      const byAct = {}; els.forEach(b => { (byAct[b.dataset.act] = byAct[b.dataset.act] || []).push(b); });
      Object.values(byAct).forEach(bs => {
        if (bs.length >= 2) { const on = bs.find(b => b.getAttribute("aria-pressed") === "true" || b.getAttribute("aria-checked") === "true" || /\b(on|sel|active|cur)\b/.test(b.className)); out.push({type: "choice", els: bs, title: rowTitle(parent), options: bs.map(b => clip(b.innerText, 30)), now: on ? clip(on.innerText, 30) : ""}); }
        else bs.forEach(b => out.push({type: "open", el: b, title: clip(b.innerText, 160)}));
      });
    });
    return out.slice(0, 160);
  }
  const PICK = {type: "OBJECT", properties: {i: {type: "INTEGER", description: "The number of the control, or -1 if none fits"}, value: {type: "STRING", description: "toggle: on or off. choice: one of its options exactly. value: the new value. open: empty"}}, required: ["i", "value"]};
  async function pick(list, want){
    const r = await aiCall({task: "assist", fast: true, temperature: 0, maxTokens: 600, schema: PICK, quiet: true,
      system: "You pick the control in a settings screen that makes the change the student wants. Choose a toggle, choice or value control when one does it; choose an 'open' control (it opens a page with more settings) only when the setting must be inside it. -1 if nothing fits.",
      parts: [{text: `CONTROLS (number | kind | label | options | now):\n${list.map((c, i) => `${i} | ${c.type} | ${c.title}${c.options ? " | " + c.options.join(" / ") : ""}${c.now ? " | now: " + c.now : ""}`).join("\n")}\n\nCHANGE WANTED: ${want.setting} → ${want.value}`}]});
    const d = r && r.data; const i = d ? Number(d.i) : -1;
    return i >= 0 && i < list.length ? {c: list[i], value: String(d.value || "").trim()} : null;
  }
  // direct: asked for in so many words in the chat (Claude's step): set at once, without the confirm box (it can be set back the same way)
  async function settingChange(s, direct){
    try {
      if (dlg && dlg.open) try { dlg.close(); } catch (e) {}
      menuSheet(); await frame(); await wait(120);
      let found = null;
      for (let depth = 0; depth < 3; depth++) {
        const list = controls(dlg); if (!list.length) break;
        found = await pick(list, s); if (!found) break;
        if (found.c.type !== "open") break;
        found.c.el.click(); await frame(); await wait(250); found = null;
      }
      if (!found) { if (direct) { try { if (dlg && dlg.open) dlg.close(); } catch (e) {} return false; } toast(`I couldn't find a setting for "${s.setting}". It's open for you to look.`); return false; }
      const {c} = found; let v = found.value;
      const el = c.el || (c.type === "choice" && c.els ? c.els.find(b => clip(b.innerText, 30).toLowerCase() === v.toLowerCase()) : null);
      if (c.type === "choice" && c.els && !el) { toast("That setting doesn't have that option."); return false; }
      const target = el || (c.els && c.els[0]);
      try { if (window.SBUI && SBUI.reveal && dlg.contains(target)) SBUI.reveal(target); } catch (e) {}
      await wait(200); flash(target.closest(".menu-row, .cap-row, label, li") || target);
      if (c.type === "toggle") v = /^(on|yes|true|enable|enabled|show)$/i.test(v) ? "on" : "off";
      if (c.type === "toggle" && v === c.now) { toast(`${clip(c.title.split(/[.!]/)[0], 50)} is already ${v}.`); return true; }
      const ok = direct ? true : await confirmBox("Change this setting?", [{label: clip(c.title.split(/[.!]/)[0], 60), what: "Setting", from: c.now || "", to: v}], "Change");
      if (!ok) { toast("Nothing changed."); return false; }
      if (c.type === "toggle") c.el.click();
      else if (c.type === "choice" && c.els) el.click();
      else if (c.el.tagName === "SELECT") { const o = [...c.el.options].find(x => x.textContent.trim().toLowerCase() === v.toLowerCase()); if (!o) { toast("That setting doesn't have that option."); return false; } c.el.value = o.value; c.el.dispatchEvent(new Event("input", {bubbles: true})); c.el.dispatchEvent(new Event("change", {bubbles: true})); }
      else { c.el.value = v; c.el.dispatchEvent(new Event("input", {bubbles: true})); c.el.dispatchEvent(new Event("change", {bubbles: true})); }
      if (direct) { try { if (dlg && dlg.open) dlg.close(); } catch (e) {} }
      return {title: clip(c.title.split(/[.!]/)[0], 60), from: c.now || "", to: v};
    } catch (e) { console.warn("assist setting", e); toast((e && e.message) || "Couldn't change that setting."); return false; }
  }

  /* ---------- 7. Whiteboard descriptions (in the background) ---------- */
  const DESC = {type: "OBJECT", properties: {
    about: {type: "STRING", description: "One or two sentences: what's on the board (topics, pictures, diagrams, drawings)"},
    words: {type: "STRING", description: "All the words, numbers and formulas written or typed on it, handwriting included, in reading order"},
    spots: {type: "ARRAY", description: "Up to 12 distinct things on it (a photo, a diagram, a drawing, a block of writing) and where", items: {type: "OBJECT", properties: {
      what: {type: "STRING", description: "Short: 'photo of a mitochondrion', 'handwritten notes on Newton's laws', 'graph of y = x²'"},
      x0: {type: "NUMBER"}, y0: {type: "NUMBER"}, x1: {type: "NUMBER"}, y1: {type: "NUMBER"}}, required: ["what", "x0", "y0", "x1", "y1"]}}}, required: ["about", "words", "spots"]};
  const sigOf = n => `${n.updated || n.created || 0}:${(n.wbInk || []).length}:${(n.wbItems || []).length}`;
  let describing = false;
  // asked: the student's own question needs it (runs even with automatic AI off); otherwise it's automatic, in the background
  async function describeBoards(max, onlyIds, asked){
    if (describing || !window.SBWB || !SBWB.renderBoard || typeof aiReady !== "function" || !aiReady() || (typeof inPreview === "function" && inPreview()) || navigator.onLine === false) return 0;
    describing = true; let done = 0;
    try {
      const D = descs();
      const todo = Object.values(state.notes || {}).filter(n => isWhiteboard(n) && !n.archived && ((n.wbInk || []).length || (n.wbItems || []).length) && (!onlyIds || onlyIds.includes(n.id))
        && (!D[n.id] || D[n.id].sig !== sigOf(n)) && (asked || Date.now() - (n.updated || 0) > 90000)).slice(0, max || 2);
      for (const n of todo) {
        const area = SBWB.areaOf(n), cv = await SBWB.renderBoard(n, {max: 1100, area});
        const b64 = cv.toDataURL("image/jpeg", 0.85).split(",")[1];
        const r = await aiCall({task: "describe", auto: !asked, quiet: true, fast: true, temperature: 0, maxTokens: 1200, schema: DESC,
          system: "Describe a student's whiteboard so it can be found by searching later. Read all writing, handwriting included. For each spot give its box as fractions of the picture's width and height (0 to 1), from the top-left.",
          parts: [{inline_data: {mime_type: "image/jpeg", data: b64}}, {text: `The whiteboard "${SBWB.boardName(n)}".`}]});
        const d = r && r.data; if (!d) continue;
        const W = area[2] - area[0], H = area[3] - area[1], f = (v, a) => Math.max(0, Math.min(1, Number(v) || 0)) * a;
        const spots = (Array.isArray(d.spots) ? d.spots : []).slice(0, 12).filter(s => s && s.what).map(s => ({what: clip(s.what, 80), x0: Math.round(area[0] + f(s.x0, W)), y0: Math.round(area[1] + f(s.y0, H)), x1: Math.round(area[0] + f(s.x1, W)), y1: Math.round(area[1] + f(s.y1, H))})).filter(s => s.x1 > s.x0 && s.y1 > s.y0);
        const all = descs(); all[n.id] = {sig: sigOf(n), d: {about: clip(d.about, 400), words: clip(d.words, 1500), spots}};
        Object.keys(all).forEach(id => { if (!state.notes[id]) delete all[id]; });
        try { localStorage.setItem(DESC_KEY, JSON.stringify(all)); } catch (e) {}
        done++;
      }
    } catch (e) { if (!/cancel|consent|nokey|auto-off|limit|offline/i.test(String(e && (e.code || e.message)))) console.warn("assist describe", e); }
    finally { describing = false; }
    return done;
  }
  // a couple of boards at a time, once the app has been quiet a while
  setTimeout(function tick(){ try { if (!document.hidden) describeBoards(2); } catch (e) {} setTimeout(tick, 6 * 60000); }, 45000);

  /* ---------- 7b. Requests done in code ---------- */
  // A focus timer, and a new task when the AI didn't write one: done by the app itself, so they never depend on the AI getting the
  // format right (small on-device models say "I've set a timer" or "I added it" without asking the app to)
  const NUMW = {one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, fifteen: 15, twenty: 20, "twenty-five": 25, "twenty five": 25, thirty: 30, forty: 40, "forty-five": 45, "forty five": 45, fifty: 50, sixty: 60, ninety: 90};
  function timerMins(q){
    const s = String(q || "").toLowerCase();
    if (!/\b(timer|focus|pomodoro|study session|focus session)\b/.test(s)) return null;
    if (/^\s*(how|what|when|why|where|which|did|do|does|is|are)\b/.test(s) || /\b(stop|pause|end|cancel|reset|turn off)\b/.test(s)) return null;
    let m = s.match(/(\d{1,3}(?:\.\d+)?)\s*-?\s*(minutes?|mins?|m|hours?|hrs?|h)\b/), mins = 0;
    if (m) mins = Number(m[1]) * (/^h/.test(m[2]) ? 60 : 1);
    else if ((m = s.match(/\b(one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty[- ]five|twenty|thirty|forty[- ]five|forty|fifty|sixty|ninety)\s*-?\s*(minutes?|mins?|hours?)\b/))) mins = NUMW[m[1]] * (/^h/.test(m[2]) ? 60 : 1);
    else if (/\bhalf an hour\b/.test(s)) mins = 30; else if (/\b(an|one) hour\b/.test(s)) mins = 60;
    const start = /\b(start|begin|set|run|put on|give me|make|time me|let'?s|can you|could you|please|i want|i need|focus for)\b/.test(s);
    if (!start && !mins) return null;
    return {mins: Math.round(mins)};
  }
  /* The task a timer is for, from the words ("I'm working on my homework task", "for the bio lab"): the open task whose title (or
     type) shares the most words with the request, soonest due on a tie; the task in progress for "the task I'm working on". */
  const TSTOP = new Set("a an the my me i im i'm am is are on for to of and with task tasks timer focus minute minutes min mins hour hours start new set run working work doing do please can you could study session pomodoro now just".split(" "));
  function taskFor(q){
    const s = String(q || "").toLowerCase(), words = s.replace(/[^a-z0-9' ]+/g, " ").split(/\s+/).filter(w => w && !TSTOP.has(w) && !/^\d+$/.test(w));
    const open = Object.values(state.tasks || {}).filter(t => t && t.status !== "done" && !t.archived && !otherNumber(t.title, s));
    if (!open.length) return null;
    let best = null, bs = 0;
    for (const t of open) {
      const tw = String(t.title || "").toLowerCase().replace(/[^a-z0-9' ]+/g, " ").split(/\s+/), type = String(t.type || "").toLowerCase();
      let sc = 0; words.forEach(w => { if (tw.some(x => x === w || (w.length > 3 && x.startsWith(w.replace(/s$/, ""))))) sc += 2; else if (type && (type === w || (w === "homework" && /assign|homework/.test(type)) || type.startsWith(w.replace(/s$/, "")))) sc += 1; });
      if (sc > bs || (sc === bs && sc > 0 && best && (t.due || "9") < (best.due || "9"))) { best = t; bs = sc; }
    }
    if (best && bs > 0) return best;
    if (/\b(the|my) (task|thing|work|assignment) i'?m (working on|doing)\b|\bcurrent task\b/.test(s)) return open.find(t => t.status === "doing") || null;
    return null;
  }
  /* Things done straight away, with no AI: stop, pause or resume the focus timer, say how long is left on it, and undo the last
     change ("undo that", "reverse the change", "put it back"). Any wording that names the thing and the action counts. */
  const TIMER_W = /\b(timer|pomodoro|focus( session| time)?|session|countdown|clock)\b/i;
  function control(q){
    const s = String(q || "").toLowerCase().replace(/[?!.]+$/, "").trim();
    if (s.length > 120) return null;
    const P = typeof pomo !== "undefined" ? pomo : null, live = P && (P.running || P.left > 0), name = () => { const t = P && P.taskId && state.tasks[P.taskId]; return t ? ` for ${t.title}` : ""; };
    const left = () => { const ms = P.running ? P.endAt - Date.now() : P.left, m = Math.max(0, Math.round(ms / 60000)); return m >= 1 ? `${m} minute${m === 1 ? "" : "s"}` : "less than a minute"; };
    // with a timer on (or paused): "make it 50 minutes", "change it to an hour" (the timer at that length, same task); "how long is left";
    // "split it into 4 pomodoros" (rounds of 25 with short breaks, the first started)
    if (P && live) {
      const tk = P.taskId && state.tasks[P.taskId] ? state.tasks[P.taskId] : null;
      const ch = /\b(?:make|change|set|switch|turn|extend|shorten|cut)\s+(?:it|that|the timer|my timer|this)\s+(?:to\s+|for\s+|into\s+)?(an?|one|two|three|half an?|\d{1,3})\s*(hours?|hrs?|h|minutes?|mins?|m)\b/.exec(s) || /^\s*(?:actually\s+|no\s+)?(?:make it\s+)?(\d{1,3})\s*(minutes?|mins?)\s*(?:instead)?$/.exec(s);
      if (ch) { const NW = {a: 1, an: 1, one: 1, two: 2, three: 3, "half an": 0.5, "half a": 0.5}, k = NW[ch[1]] != null ? NW[ch[1]] : Number(ch[1]), mins = Math.round(k * (/^h/.test(ch[2]) ? 60 : 1));
        if (mins < 1 || mins > 180) return {answer: "A focus timer can run from 1 minute to 3 hours. How long would you like?", show: []};
        if (startTimer(mins, tk)) return {answer: `Your focus timer is now ${mins} minutes${tk ? ` for ${tk.title}` : ""}, starting now. You've got this!`, show: [], done: true, timer: mins}; }
      if (/\b(how (much|long)( time)?( is| do i have)?( left| remaining)|time (left|remaining)|how long left|how long until (it'?s )?(done|over|up))\b/.test(s)) return {answer: `${left()} left on your focus timer${name()}${P.running ? "" : " (paused)"}.`, show: []};
      const sp = /\b(?:split|break|divide|chop)\s+(?:it|that|this|the timer)\s+(?:up\s+)?into\s+(\d{1,2}|two|three|four|five|six)\s*(pomodoros?|rounds?|sessions?|chunks?|parts?|blocks?)\b/.exec(s);
      if (sp) { const n = ({two: 2, three: 3, four: 4, five: 5, six: 6})[sp[1]] || Number(sp[1]), tot = Math.round((P.running ? P.endAt - Date.now() : P.left) / 60000) || 25 * n, each = Math.max(5, Math.min(60, Math.round(tot / n / 5) * 5 || 25));
        if (startTimer(each, tk)) return {answer: `Okay: ${n} rounds of ${each} minutes with a 5-minute break after each. Round 1 of ${n} is running now${tk ? ` for ${tk.title}` : ""}. When it ends, say "next round" and I'll start the next one.`, show: [], done: true, timer: each}; }
    }
    // with a timer on (or paused), a short "pause it", "stop that", "resume", "keep going" is about the timer
    if (P && TIMER_W.test(s) || P && live && /^\s*(ok(ay)?|please|now|can (you|u)|could you)?\s*(stop|pause|resume|unpause|cancel|end|continue|keep going|carry on)\b[\w\s']{0,18}$/.test(s)) {
      if (/\b(stop|end|cancel|quit|kill|turn off|switch off|finish|done with|reset|clear|get rid of|no more)\b/.test(s)) {
        if (!live) return {answer: "There's no focus timer running.", show: []};
        const was = name(); pomoReset(); return {answer: `Stopped your focus timer${was}.`, show: [], done: true};
      }
      if (/\b(pause|hold|break)\b/.test(s) && !/\b(take|start|give me) (a )?break\b/.test(s)) {
        if (!P.running) return {answer: P.left > 0 ? "Your focus timer is already paused." : "There's no focus timer running.", show: []};
        pomoPause(); return {answer: `Paused your focus timer${name()} with ${left()} left.`, show: [], done: true};
      }
      if (/\b(resume|unpause|continue|keep going|restart it|start (it )?again|carry on)\b/.test(s) && !P.running && P.left > 0) { pomoStart(); return {answer: `Resumed your focus timer${name()}: ${left()} left.`, show: [], done: true}; }
      if (/\b(how (much|long)|time left|left on|remaining|is (my|the) (focus )?timer (running|on|going)|is it (still )?running)\b/.test(s)) {
        if (!live) return {answer: "There's no focus timer running.", show: []};
        return {answer: `${left()} left on your focus timer${name()}${P.running ? "" : " (paused)"}.`, show: []};
      }
    }
    // ("put it back to not started" is a status, not an undo; "undo that, i meant the journal" is the step that undoes and redoes it)
    if (/\b(undo|reverse|revert|take (that|it) back|put (it|that|them) back(?!\s+(to|in|on|as|into)\b)|change (it|that) back(?!\s+to\b)|go back to how|unmark|cancel (that|the change|the last|what you did)|didn'?t mean (to|that))\b/.test(s) && !/\b(how (do|can) i|is there|can i)\b/.test(s) && !/\b(i meant|meant to|should have been|supposed to be|wrong one)\b/.test(s)) {
      if (typeof undoStack === "undefined") return null;
      // "undo both", "undo the last 3", "undo all of that": that many steps, newest first
      { const nm = /\bundo\s+(?:the\s+last\s+)?(both|two|2|three|3|four|4|all (?:of )?(?:that|those|them|it)|them all|those)\b/.exec(s);
        if (nm) { const k = /both|two|2/.test(nm[1]) ? 2 : /three|3/.test(nm[1]) ? 3 : /four|4/.test(nm[1]) ? 4 : 3, done = [];
          for (let i = 0; i < k; i++) { const st = undoStack.slice().reverse().find(x => !x.done && Date.now() - x.at < 30 * 60000); if (!st) break; undoStack.splice(undoStack.indexOf(st), 1); st.undo(); done.push(String(st.label || "a change").replace(/\.$/, "")); }
          if (done.length) return {answer: `Undone: ${done.join("; ")}.`, show: [], done: true}; } }
      const st = undoStack.slice().reverse().find(x => !x.done && Date.now() - x.at < 30 * 60000);
      if (!st) return {answer: "There's nothing recent to undo. Deleted things stay in Settings, Data and Backups, Recently Deleted for 30 days.", show: []};
      undoStack.splice(undoStack.indexOf(st), 1); const kept = st.undo();
      return {answer: `Undone${st.label ? `: ${st.label.replace(/\.$/, "")}` : ""}.${kept ? " Changes you made after it were kept." : ""}`, show: [], done: true};
    }
    return null;
  }
  function startTimer(mins, task){
    if (typeof pomoStart !== "function") return false;
    if (pomo.running || pomo.left > 0) pomoReset();
    pomo.taskId = task ? task.id : ""; pomo.mode = "focus"; pomo.left = 0; pomo.len = 0; pomo.preset = mins > 0 ? mins : 0; pomoSave();
    pomoStart();
    return pomo.running;
  }
  const APPQ_HOW = /^\s*(how|where|can i|is there|what)\b/i;
  // (a study plan, a schedule for the week, a summary, cards or a quiz are things to write or make, not a task to add)
  // (a plan or schedule to make is advice, not one task called "Study schedule")
  const ADD_Q = /^(?![^?]*\b(study plan|study schedule|revision (plan|schedule)|plan (for|my|out)|(?:a|my|weekly|daily|study|revision|new)\s+(?:schedule|timetable|routine)\b|schedule (for|my) (the |this |next )?week|(make|create|write|give) (me )?(a |an )?(summary|outline|study guide|flash ?cards?|quiz|practice|mnemonic|concept map|mind map|note)\b))\s*(please\s+)?((can|could|would) you\s+)?(please\s+)?(add|create|make|put|schedule|set up|new)\b|\bremind me to\b/i;
  // (what students call schoolwork: "a bio worksheet", "a problem set", "the discussion post", "my presentation", "a care plan")
  const ADD_WHAT = /\b(task|to-?do|reminder|assignment|homework|hw|exam|quiz|test|midterm|final|reading|readings|essay|paper|project|lab|study|remind me|worksheet|sheet|problem set|pset|practice (?:questions|problems|test|exam)|questions|discussion (?:post|board)|post|presentation|report|draft|outline|reflection|journal|module|chapter|ch\s?\d+|care plan|case study|review|revision|summary|annotated bibliography|bibliography|portfolio|poster|proposal|lit(?:erature)? review|research|interview|simulation|clinical|skills? check|competency|nclex|ati|hesi|prep)\b/i;
  // "add a task to email Dr. Lee tomorrow at 3pm" -> {title: "Email Dr. Lee", due, time}
  // "SAT prep", "study for the SAT": the exam, not Saturday ("due SAT" is the day)
  const satExam = q => /(?<!\b(?:due|by|on|this|next) )\bsat (?:prep|practi[cs]e|tests?|exams?|maths?|reading|writing|scores?|registration|tutoring|vocab(?:ulary)?|words|essay)\b/i.test(q) || (/(?<!\b(?:due|by|on|this|next) )\bSAT\b/.test(q.replace(/\b(?:DUE|BY|ON|THIS|NEXT)\b/g, x => x.toLowerCase())) && /[a-z]/.test(q));
  const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
  function localTask(q){
    const today = todayISO(), WD = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"], MO = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
    let t = " " + String(q || "").replace(/\s+/g, " ").trim() + " ", due = "", time = "", m;
    const cut = re => { const x = t.match(re); if (x) t = t.replace(x[0], " "); return x; };
    const SAT = satExam(t); if (SAT) t = t.replace(/\bSAT\b/.test(t) ? /\bSAT\b/ : /\bsat\b/i, "\u0001");
    if ((m = cut(/\s(?:(?:at|by|@)\s*)?(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)(?=\W)/i))) { let h = Number(m[1]) % 12; if (/^p/i.test(m[3])) h += 12; time = String(h).padStart(2, "0") + ":" + (m[2] || "00"); }
    if ((m = cut(/\s(?:due\s+|by\s+|on\s+|for\s+)?(today|tonight)(?=\W)/i))) due = today;
    // "the day after tomorrow", "a week from friday": before the plain day words in them, which would be read alone
    else if (cut(/\s(?:due\s+|by\s+|on\s+|for\s+)?(?:the\s+)?day after tomorrow(?=\W)/i)) due = addDays(today, 2);
    else if ((m = cut(/\s(?:due\s+|by\s+|on\s+|for\s+)?(a|one|two)\s+weeks?\s+from\s+(?:(?:this|next)\s+)?(today|tomorrow|(?:sun|mon|tues|wednes|thurs|fri|satur)day)(?=\W)/i))) {
      const b = m[2].toLowerCase(), w = WD.indexOf(b), k = b === "today" ? 0 : b === "tomorrow" ? 1 : (w - new Date(today + "T12:00:00").getDay() + 7) % 7 || 7; due = addDays(today, k + (/^two/i.test(m[1]) ? 14 : 7)); }
    else if ((m = cut(/\s(?:due\s+|by\s+|on\s+|for\s+)?(tomorrow)(?=\W)/i))) due = addDays(today, 1);
    else if ((m = cut(/\s(?:due\s+|by\s+|on\s+|for\s+)?next week(?=\W)/i))) due = addDays(today, 7);
    else if ((m = cut(/\s(?:due\s+|by\s+|on\s+|for\s+)?(?:(this|next)\s+)?(sun|mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?)(?:day)?(?=\W)/i))) {
      const w = WD.findIndex(x => x.startsWith(m[2].toLowerCase().slice(0, 3))), d0 = new Date(today + "T12:00:00").getDay(); let k = (w - d0 + 7) % 7; if (k === 0) k = 7; due = addDays(today, k); }
    // "nov 20", "november 20th", then "20 november", "20th of may" (a whole month name: "novel 2" isn't November 2)
    else if ((m = cut(new RegExp(`\\s(?:due\\s+|by\\s+|on\\s+|for\\s+)?${MONTH}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?=\\W)`, "i")))
      || ((m = cut(new RegExp(`\\s(?:due\\s+|by\\s+|on\\s+|for\\s+)?(?:the\\s+)?(\\d{1,2})(?:(?:st|nd|rd|th)(?:\\s+of)?)?\\s+${MONTH}(?=\\W)(?!\\s+(?:be|need|have|not|take|require)\\b)`, "i"))) && (m = [m[0], m[2], m[1]]))) {
      const mo = MO.indexOf(m[1].toLowerCase().slice(0, 3)) + 1; let y = Number(today.slice(0, 4)), s2 = `${y}-${String(mo).padStart(2, "0")}-${String(m[2]).padStart(2, "0")}`; if (s2 < today) s2 = `${y + 1}${s2.slice(4)}`; if (ISO.test(s2)) due = s2; }
    else if ((m = cut(/\s(?:due\s+|by\s+|on\s+|for\s+)?(\d{1,2})\/(\d{1,2})(?=\W)/))) { let y = Number(today.slice(0, 4)), s2 = `${y}-${String(m[1]).padStart(2, "0")}-${String(m[2]).padStart(2, "0")}`; if (s2 < today) s2 = `${y + 1}${s2.slice(4)}`; if (ISO.test(s2)) due = s2; }
    // "due the 25th", "by the 3rd", "essay on the 25th": that day of this month, or of the next one that has it ("the 19th century" isn't a date)
    else if ((m = cut(/\s(?:due|by)\s+(?:on\s+|by\s+)?(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)(?=\W)(?!\s+(?:century|cent|chapters?|amendment|edition|draft|period)\b)/i) || cut(/\s(?:on\s+|for\s+)?the\s+(\d{1,2})(?:st|nd|rd|th)(?=\s*(?:$|[.,;!?)]|(?:at|please|instead|and)\b))/i))) {
      const day = Number(m[1]); let y = Number(today.slice(0, 4)), mo = Number(today.slice(5, 7)); if (day < Number(today.slice(8))) mo++;
      if (day >= 1 && day <= 31) { for (;; mo++) { if (mo > 12) { mo = 1; y++; } if (new Date(y, mo, 0).getDate() >= day) break; } due = `${y}-${String(mo).padStart(2, "0")}-${String(day).padStart(2, "0")}`; } }
    if (SAT) t = t.replace("\u0001", "SAT");
    // (whole words only: "add meet with Sam" isn't "add me", "add topic proposal" isn't "add to")
    t = t.replace(/^\s*(please\s+)?((can|could|would) you\s+)?(please\s+)?(add|create|make|put|schedule|set up)\b(\s+me\b)?(\s+(an|a|the|my)\b)?(\s+new\b)?(\s+(task|to-?do|reminder|item)\b)?(\s+(to|called|named|for|that says|saying)\b|\s*:)?\s*/i, " ")
      .replace(/^\s*remind me to\s*/i, " ").replace(/\s+(to|on|in)\s+my\s+(list|planner|tasks|to-?do list)\b/i, " ").replace(/\s+(please|thanks|thank you)\s*$/i, " ")
      .replace(/\s+(due|by|on|at|for)\s*$/i, " ").replace(/\s+/g, " ").trim().replace(/[.?!,;:]+$/, "");
    if (t.length < 2) return null;
    const type = /^\s*remind me\b/i.test(q) ? "Other" : /\b(exam|midterm|final)\b/i.test(t) ? "Exam" : /\bquiz\b/i.test(t) ? "Quiz" : /\btest\b/i.test(t) ? "Exam" : /\b(read|reading|chapter)\b/i.test(t) ? "Reading" : /\blab\b/i.test(t) ? "Lab" : /\bproject\b/i.test(t) ? "Project" : /\b(study|review)\b/i.test(t) ? "Study" : /\b(homework|assignment|essay|paper|problem set|worksheet)\b/i.test(t) ? "Assignment" : "Other";
    return {title: t.charAt(0).toUpperCase() + t.slice(1), due, time, type};
  }
  /* A change to a task, read from the words: "move my history essay to next monday", "mark care plan 2 as done", "push the lab
     report back 2 days", "delete buy scrubs", "rename X to Y", "make the midterm high priority". A change to confirm; no model. */
  const EDIT_Q = /^\s*(please\s+)?((can|could|would) you\s+)?(please\s+)?(move|reschedule|push|postpone|delay|change|mark|set|check off|complete|finish|delete|remove|cancel|rename|make|bump|shift)\b|\b(i (finished|completed|did|turned in|submitted|handed in)|is (done|finished|complete))\b/i;
  const words = x => String(x || "").toLowerCase().replace(/[’']s\b/g, "").replace(/[^a-z0-9&' ]+/g, " ").split(" ").filter(Boolean), sameWord = (x, w) => x === w || (w.length > 3 && x.startsWith(w.replace(/s$/, "")));
  // the words give this one another number ("quiz 4" said, and this is Quiz 3): it isn't the one meant
  const otherNumber = (title, q) => { const tw = words(title), qw = words(q);
    return tw.some((x, i) => /^[a-z]/.test(x) && /^\d+$/.test(tw[i + 1] || "") && (ns => ns.length > 0 && !ns.includes(tw[i + 1]))(qw.map((w, j) => sameWord(x, w) && /^\d+$/.test(qw[j + 1] || "") && !/^(days?|weeks?|hours?|hrs?|h|min(ute)?s?|am|pm)$/.test(qw[j + 2] || "") ? qw[j + 1] : "").filter(Boolean))); };
  // the request with the thing's own name taken out of it (each word of the name once)
  function unnamed(q, name){
    let s = " " + String(q || "").toLowerCase().replace(/[’']s\b/g, "").replace(/[^a-z0-9&'.,;:!? ]+/g, " ").replace(/([.,;:!?])/g, " $1 ").replace(/\s+/g, " ") + " "; const n = words(name), full = " " + n.join(" ") + " ";
    if (n.length && s.includes(full)) return s.replace(full, " \u0001 ");
    n.filter(x => !/^(the|a|an|of|and|or|to|for|in|on|from|my)$/.test(x)).forEach(x => { const w = s.split(" ").find(w => w && sameWord(x, w)); if (w) s = s.replace(" " + w + " ", " \u0001 "); });
    return s;
  }
  /* "Remove the due date from my history essay", "cancel the reminder for my lab report", "history essay: take off the notes": a part of it is
     to go, never the thing itself. The part in their words, or "" when the thing is what they want gone. (kind: a note is "the note", a file
     "the file", so those words name it, not a part of it.) */
  const PART = "(?:due (?:dates?|days?|times?)|deadlines?|dates?|times?|priority|reminders?|alerts?|alarms?|notifications?|notes?|comments?|description|details|instructions|(?:time )?estimates?|weights?|weighting|tags?|labels?|colou?rs?|locations?|rooms?|links?|urls?|check ?lists?|(?:sub ?)?tasks?(?= (?:from|off|on|in|inside|under)\\b)|sub ?tasks?|steps?|items?|files?|attachments?|pictures?|photos?|images?|(?:course|class)(?= (?:from|off|on|for)\\b))";
  const DROP = "(?:delete|remove|cancel|clear|erase|wipe|drop|scratch|trash|toss|ditch|get rid of|take (?:off|out|away)|take)", LITTLE = /^(?:the|my|a|an|this|that|its|of|for|me|please|whole|entire|old|just|both|all|now)$/;
  function partAsked(q, name, kind){
    const s = unnamed(q, name), part = new RegExp(`\\b${PART}\\b`), own = {note: /^notes?$/, board: /^notes?$/, file: /^(?:files?|attachments?|pictures?|photos?|images?)$/, course: /^(?:course|class)$/}[kind];
    const find = x => { for (const m of x.matchAll(new RegExp(part.source, "g"))) if (!own || !own.test(m[0])) return m[0]; return ""; };
    for (const c of s.split(/ [.,;:!?] | (?:and|but|because|since|so|cuz|cause) /)) {
      const m = new RegExp(`\\b${DROP}\\b(.*)$`).exec(c); if (!m) continue;
      const hit = find(m[1]); if (hit) return hit;
      // "remove the intro section from my history essay": something in it
      const f = /^(.*?) (?:from|off|out)(?: of)? .*\u0001/.exec(m[1]); if (f && !f[1].includes("\u0001")) { const x = f[1].split(" ").filter(w => w && !LITTLE.test(w)); if (x.length) return x.join(" "); }
      // "the history essay's due date is wrong, remove it": it could be either
      if (/ (?:it|that|this|them|those) /.test(m[1] + " ") && !c.includes("\u0001") && find(s)) return find(s);
      if (/ (?:just|only) /.test(s) && find(s)) return find(s);   // "delete the history essay, just the due date"
    }
    return "";
  }
  const partReply = (label, part) => `It sounds like you want to take the ${part} off ${label}, not delete it, so I didn't change anything. Open it to do that, or say "delete ${label}" if you want all of it gone.`;
  // deleting straight away: only when every word is the task's name, or says nothing more about what to delete
  const PLAIN = new Set("please can could would you delete remove cancel the my a an that this it its whole entire old task tasks assignment homework hw todo one called named for me now thanks thank ok okay is are was due by on at in today tonight tomorrow this next last week monday tuesday wednesday thursday friday saturday sunday mon tue tues wed thu thur thurs fri sat sun jan feb mar apr may jun jul aug sep sept oct nov dec january february march april june july august september october november december am pm".split(" "));
  function deleteSure(q, t){
    const s = String(q).toLowerCase(), c = t.courseId && state.courses[t.courseId], cw = c ? words(`${c.name} ${c.code}`) : [];
    if (!/^\s*(?:please\s+)?(?:(?:can|could|would) you\s+)?(?:please\s+)?(?:delete|remove|cancel)\b/.test(s)) return false;
    const x = unnamed(s.replace(/\b(?:and (?:the|its) (?:grade|mark|score)|everything)\b/, " ").replace(/\b(?:from|off|on|in) (?:my |the )?(?:to-?\s?do |task )?(?:list|planner|calendar|board|studyboard|app|schedule|tasks)\b/, " "), t.title);
    const said = x.split(" ").filter(w => w && !/^[.,;:!?\u0001]$/.test(w)), rest = said.filter((w, i) => !PLAIN.has(w) && !cw.includes(w) && !/^\d+(?:st|nd|rd|th|am|pm)$/.test(w)
      // (a number is a date or a time: "bio quiz 4" isn't the Bio Quiz)
      && !(/^\d+$/.test(w) && (new RegExp(`^${MONTH}$`).test(said[i - 1] || "") || new RegExp(`^${MONTH}$`).test(said[i + 1] || "") || /^(am|pm)$/.test(said[i + 1] || "") || said[i - 1] === "at")));
    // (only a word like "notes" or "reminder" of its name was said: that could be a part of another one)
    const hit = words(t.title).filter(w => words(s).some(y => sameWord(w, y)));
    return !rest.length && (hit.length === words(t.title).length || !hit.every(w => new RegExp(`^${PART}$`).test(w) || LITTLE.test(w)));
  }
  // the task a change names: the open (or, for "undo done", any) task whose title shares the most words with the request, or null
  function editTarget(q){
    const s = String(q || "").toLowerCase().replace(/\s+/g, " ").trim();
    if (!EDIT_Q.test(s)) return null;
    const named = (typeof noteBoards === "function" && noteBoards().some(b => b.name && new RegExp("\\b" + b.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b").test(s) && /\bboard\b/.test(s))) || coursesArr().some(c => (c.name && s.includes(c.name.toLowerCase())) || (c.code && s.includes(c.code.toLowerCase()))) || Object.values(state.events || {}).some(e => e.title && s.includes(e.title.toLowerCase())) || Object.values(state.decks || {}).some(d => d.name && s.includes(d.name.toLowerCase()));
    if (named && !Object.values(state.tasks || {}).some(t => t.title && s.includes(t.title.toLowerCase()))) return null;
    // the task it names: the open (or, for "undo done", any) task whose title shares the most words with the request
    const STOPW = new Set("a an the my me i to as for on by of it is be and move reschedule push postpone delay change mark set check off complete finish finished completed delete remove cancel rename make bump shift done back due date next this week day days monday tuesday wednesday thursday friday saturday sunday today tomorrow priority high low urgent medium task please can could would you in progress did turned submitted handed".split(" "));
    const qw = s.replace(/[^a-z0-9&' ]+/g, " ").split(" ").filter(w => w && !STOPW.has(w) && !/^\d+$/.test(w));
    let best = null, bs = 0;
    Object.values(state.tasks || {}).filter(t => t && !t.archived && !otherNumber(t.title, s)).forEach(t => { const tw = String(t.title || "").toLowerCase().replace(/[^a-z0-9&' ]+/g, " ").split(" ").filter(Boolean); let sc = 0; qw.forEach(w => { if (tw.some(x => x === w || (w.length > 3 && x.startsWith(w.replace(/s$/, ""))))) sc += 1; }); if (sc && t.status === "done" && !/\bnot done|undo|reopen|unmark\b/.test(s)) sc -= 0.5; if (sc > bs || (sc === bs && best && (t.due || "9") < (best.due || "9"))) { best = t; bs = sc; } });
    return best && bs >= 1 ? best : null;
  }
  function quickEdit(q){
    const best = editTarget(q); if (!best) return null;
    const s = String(q || "").toLowerCase().replace(/\s+/g, " ").trim(), bare = unnamed(s, best.title);
    const refs = new Map([["T1", {kind: "task", id: best.id}]]), one = (field, value) => { const c = check({ref: "T1", field, value}, refs); return c ? [c] : null; };
    // taking something off it, or not sure what is to go: never deleted from the words alone (the AI step works it out, or asks)
    if (/\b(delete|remove|cancel)\b/.test(bare)) return !partAsked(q, best.title, "task") && deleteSure(q, best) ? one("delete", "yes") : null;

    let m, pri = null;
    if ((m = String(q).match(/\brename\b.*?\bto\s+["“']?(.+?)["”']?\s*$/i))) return one("title", m[1].trim().replace(/^\w/, ch => ch.toUpperCase()));
    if (/\b(not done|undo|reopen|unmark|back to (to ?do|not done))\b/.test(s)) return one("status", "todo");
    if (/\b(done|complete|completed|finished|finish|check off|turned in|submitted|handed in)\b/.test(s) && !/\b(by|due|to (monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow))\b/.test(s)) return one("status", "done");
    if (/\b(in progress|started|working on|doing)\b/.test(s)) return one("status", "doing");
    if ((m = s.match(/\b(urgent|high|medium|med|low)\b(?:\s+priority)?/)) && /\bpriority|urgent|important\b/.test(s)) pri = one("priority", {medium: "med"}[m[1]] || m[1]);
    // "move it to friday and make it high priority" asks for both: the priority goes with the new date
    const both = out => out ? (pri || []).concat(out) : pri;
    if (pri && !/\b(move|reschedule|push|postpone|delay|bump|shift|due)\b/.test(s)) return pri;
    // a new due date: "to next monday", "to friday", "to dec 3"; or "back 2 days", "by a week"
    // (forward, up and earlier are sooner; a word of the task's own name, "Follow Up Email", says nothing about which way)
    if ((m = s.match(/\b(?:back|forward|out|up|by)\s+(?:by\s+)?(a|one|two|three|four|five|\d+)\s+(day|days|week|weeks)\b/)) && best.due) {
      const n = ({a: 1, one: 1, two: 2, three: 3, four: 4, five: 5}[m[1]] || Number(m[1])) * (/week/.test(m[2]) ? 7 : 1), sign = /\b(forward|earlier|sooner|up)\b/.test(bare) ? -1 : 1;
      return both(one("due", addDays(best.due, sign * n)));
    }
    // the day after the last "to" that has one ("move the bio quiz on monday to wednesday" is Wednesday; "intro to psych" has none); with no "to", after "for" or "on"
    const s1 = s.replace(/\b(and|,)\s*(make|set|mark)\b.*$/, " "), tos = [...s1.matchAll(/\b(?:to|until|till)\b/g)].reverse(), dayIn = x => { const r = localTask(" date due " + x + " "); return r && r.due ? r : null; };
    let lt = null; for (const x of tos) if ((lt = dayIn(s1.slice(x.index + x[0].length)))) break;
    if (!tos.length) lt = dayIn(s1.replace(/^.*?\b(for|on)\b/, " "));
    if (lt && lt.due) { const out = one("due", lt.due); if (out && lt.time) { const tc = check({ref: "T1", field: "time", value: lt.time}, refs); if (tc) out.push(tc); } return both(out); }
    return pri;
  }
  // A new task from the request alone (the words, a course it names), as a change to confirm: no model needed
  // A date counted from another task or event: {date, phrase} or null ("2 days before the history essay", "the day after the study group")
  function relDate(s){
    const low = x => String(x || "").toLowerCase().trim(), S = String(s || ""), NW = {a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, ten: 10};
    const m = /\s*\b(?:due\s+|by\s+|on\s+)?(?:(\d{1,2}|a|an|one|two|three|four|five|six|seven|ten)\s+(days?|weeks?)|the\s+(day|week|night))\s+(before|after|prior to|ahead of)\s+(?:the\s+|my\s+|our\s+)?(.{2,50}?)\s*[?.!]*$/i.exec(S)
      || /\s*\b(?:due\s+|on\s+)?(?:the\s+)?same\s+(?:day|date|due date|time)\s+as\s+(?:the\s+|my\s+)?(.{2,50}?)\s*[?.!]*$/i.exec(S);
    if (!m) return null;
    const same = m.length < 5 || !m[4], anchor = same ? m[1] : m[5];
    const ev = Object.values(state.events || {}).find(e => e && e.title && low(anchor).includes(low(e.title).replace(/\s*\(.*\)$/, "").slice(0, 20)) || (e && e.title && low(e.title).includes(low(anchor).replace(/^(the|my)\s+/, ""))));
    const t = taskFor(anchor), base = t && t.due ? t.due : ev && ev.date ? ev.date : "";
    if (!base) return {phrase: m[0], date: ""};
    if (same) return {phrase: m[0], date: base};
    const n = (m[1] ? (NW[low(m[1])] || Number(m[1])) : 1) * (/^w/i.test(m[2] || m[3] || "") ? 7 : 1), sign = /after/i.test(m[4]) ? 1 : -1;
    const x = new Date(base + "T12:00:00"); x.setDate(x.getDate() + sign * n);
    return {phrase: m[0], date: `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`};
  }
  // an open task with this title (case, "the"/"my" and punctuation aside)
  function openNamed(title){ const nt = x => String(x || "").toLowerCase().replace(/[^a-z0-9&]+/g, " ").replace(/\b(the|my|a|an)\b/g, " ").replace(/\s+/g, " ").trim(), k = nt(title);
    return k ? Object.values(state.tasks || {}).find(t => t && t.status !== "done" && !t.deleted && !t.archived && nt(t.title) === k) || null : null; }
  function quickTask(q){
    // a meeting, practice or appointment is for the calendar, not the task list (the AI step decides those)
    // (so is anything from one time to another: "study session wednesday 7-9pm")
    if (/\b\d{1,2}(:\d\d)?\s*(am|pm)?\s*(-|–|to|until)\s*\d{1,2}(:\d\d)?\s*(am|pm)\b|\b(session|appointment|appt)\b/i.test(q) && !/\b(due|hand in|submit)\b/i.test(q)) return null;
    // (plans with people or places: "coffee w my lab partner fri at 3:30" is an event, and "lab partner" isn't a lab)
    if (/\b(meeting|meet up|meetup|practice|appointment|appt|party|game|shift|club|dinner|lunch|breakfast|brunch|coffee|drinks|hangout|hang out|date|call|facetime|zoom|gym|workout|run|concert|rehearsal|dance|study group|movie|birthday|trip|flight|doctor|dentist)\b/i.test(q.replace(/\blab partner\b/gi, "partner")) && !/\b(exam|midterm|final|quiz|test|assignment|homework|essay|paper|lab report|project|reading|due)\b/i.test(q)) return null;
    // an edit said about a task they have ("put the lab report in progress too", "make the map test high", "a&p final a week
    // earlier", "add a grade to the lab report"), with no word asking for a new one: the AI step edits it, never a task titled with it
    { const ex = taskFor(q);
      if (ex && !/\b(new|another|separate|second|also add|add (a|an) (new )?(task|reminder|to-?do))\b/i.test(q) && /\b(in[- ]progress|started|priority|urgent|important|high|low|earlier|later|sooner|push|move|bump|postpone|delay|reschedul\w*|grades?|marks?|scored?|got|rename|done|finished|complete[d]?|too|as well)\b|\d+\s*\/\s*\d+|\d+\s*%/i.test(q)) {
        const tw = String(ex.title).toLowerCase().split(/[^a-z0-9&]+/).filter(w => w.length > 2), qw = String(q).toLowerCase();
        if (tw.filter(w => qw.includes(w.replace(/s$/, ""))).length >= Math.min(2, tw.length)) return null; } }
    const lt = localTask(q); if (!lt || lt.title.length < 3) return null;
    // a date from another item: "due 2 days before the history essay", "a week after care plan 2", "the day after the study group",
    // "same day as the care plan" (the item's date, moved by that much; the phrase isn't part of the title)
    { const r = relDate(lt.title) || relDate(q); if (r) { lt.title = lt.title.replace(r.phrase, "").replace(/\s+(?:due|by|on|for)\s*$/i, "").trim(); if (r.date) lt.due = r.date; } }
    // "in 3 days", "in a week", "in two weeks": the due date, not part of the title
    { const N = {a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, ten: 10};
      const m = /\s*\bin\s+(\d{1,2}|a|an|one|two|three|four|five|six|seven|ten)\s+(days?|weeks?)\b/i.exec(lt.title);
      if (m) { const n = (/^\d+$/.test(m[1]) ? +m[1] : N[m[1].toLowerCase()]) * (/^w/i.test(m[2]) ? 7 : 1); lt.title = lt.title.replace(m[0], "").trim(); if (!lt.due) lt.due = addDays(todayISO(), n); } }
    { const qt = /["“'‘]([^"”'’]{3,120})["”'’]/.exec(q); if (qt) lt.title = qt[1].trim(); lt.title = lt.title.replace(/\s+(on|to|in)\s+(my\s+)?(to-?\s?do\s+list|list|tasks?|planner|board)\b.*$/i, "").trim(); }
    const c = window.SBTRUTH ? SBTRUTH.courseNamed(q) : null;
    // the course's name in the title is said by the course, not repeated in the title
    let title = lt.title; if (c) { [c.code, c.name].filter(Boolean).forEach(k => { const re = new RegExp("^(for |in )?" + k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b[:\\s-]*", "i"); if (re.test(title) && title.replace(re, "").length > 2) title = title.replace(re, ""); }); title = title.charAt(0).toUpperCase() + title.slice(1); }
    const r = resolve({newTasks: [{title, type: lt.type, due: lt.due, time: lt.time, course: c ? "C_" + c.id : ""}]}, new Map(c ? [["C_" + c.id.toUpperCase(), {kind: "course", id: c.id}]] : []));
    return r.changes[0] || null;
  }
  // An answer that says something was done when nothing was (no change, task, timer or place to show)
  const CLAIMS = /\b(i('ve| have)?|we('ve| have)?)\s+(just\s+)?(added|created|started|set( up)?|scheduled|changed|updated|moved|deleted|removed|renamed|marked|saved|recorded|logged|noted|ticked|checked off)\b|\b(has|have) been (added|created|started|set|scheduled|changed|updated|moved|deleted|removed|marked|saved|recorded|logged|renamed)\b|\bis now (marked|saved|recorded|logged|done|complete|completed|in progress)\b|\b(is|are) (now )?(added|set|started|running|scheduled|on your list)\b|\b(i'?ll|i will|let'?s|we'?ll)\s+(go ahead and\s+)?(set|start|add|create|schedule)\b[^.!?]{0,40}\b(timer|focus|pomodoro|reminder|task|alarm|event)\b|\bthe app will start\b/i;

  /* ---------- 8. Asking ---------- */
  const VISUAL = /\b(white ?board|board|draw|drew|drawing|diagram|sketch|picture|photo|image|pic|handwrit|wrote|written|graph|chart|map)\b/i;
  /* "Find my notes on the Krebs cycle", "which notes talk about WWI": the notes themselves, found by search (words and meaning),
     listed with a button to each. Any AI, and no AI at all: a small model shouldn't be the one looking. */
  const NOTES_FIND = /\b(find|show|which|where|search|look up|look for|pull up|open|get|any|do i have|did i (write|take|make))\b[^?]*\bnotes?\b|^\s*(what|list)\s+(all\s+)?(of\s+)?(my\s+)?notes\b|\bnotes? (on|about|for|from|that (mention|mentions|talk about|talks about|cover|covers|say|says))\b/i;
  async function findNotes(q){
    // ("remove the notes from my lab report" asks for something to go, not to be found)
    if (!NOTES_FIND.test(q) || /^\s*(?:please\s+)?(?:(?:can|could|would) you\s+)?(?:please\s+)?(?:delete|remove|cancel|clear|erase)\b/i.test(q) || /\b(make|create|write|add|save|put|new)\b[^?]*\bnote\b/i.test(q) && !/\b(find|show|which|search|look)\b/i.test(q)) return null;
    // a question about what the notes say ("what does my note say the ego uses", "is my WWI note accurate", "did my notes say who
    // Peplau was", "is that example from my notes"): answered from them, not a list of notes
    if (/^\s*(what|whats|what's|is|are|was|were|does|do|did|why|how|who|when|explain|summari[sz]e|list|according|can you (explain|summari[sz]e|tell))\b/i.test(q) && !/^\s*(do i have|did i (write|take|make|save)|is there|are there|what notes|which notes|what (?:are )?(?:all )?(?:of )?my notes|list (?:all )?(?:of )?(?:my )?notes|where('?s| is| are| do| did)?\b)/i.test(q)) return null;
    const topic = String((q.match(/\b(?:on|about|for|from|mention(?:s|ing)?|talk(?:s|ing)? about|cover(?:s|ing)?|say(?:s|ing)?|with|regarding)\s+(.+?)\s*[?.!]*$/i) || [])[1] || "")
      .replace(/^(?:my|the|a|an)\s+/i, "").replace(/\s+notes?$/i, "").trim();
    const all = Object.values(state.notes || {}).filter(n => n && !n.archived && String(n.text || "").trim());
    if (!all.length) return {answer: "You don't have any notes yet. Make one from Notes, or ask me to make a note for you.", show: [], changes: [], local: true};
    // "what notes do i have", "list all my notes", "show me my notes": every note, by its heading (E4B round 8: "5 notes about notes",
    // one missing)
    const headOf = n => { const h = String(n.text).split(/\n+/).map(x => x.trim()).filter(Boolean)[0] || "Untitled note"; return h.length > 60 ? h.slice(0, 57).replace(/\s+\S*$/, "") + "…" : h; };
    if ((topic && /^(?:all|my|all my|every|any|the)?\s*notes?$/i.test(topic)) || (!topic && /\b(what|which|list|show|all|any|do i have|how many)\b[^?]*\bnotes\b|\bnotes\b[^?]*\b(do i have|have i (got|made|written))\b/i.test(q) && !/\b(say|says|mention|cover)\b/i.test(q))) {
      const L = all.slice(0, 20);
      return {answer: `You have ${all.length} note${all.length === 1 ? "" : "s"}:\n${L.map(n => "- " + headOf(n) + (n.courseId && state.courses[n.courseId] ? ` (${courseLabel(state.courses[n.courseId])})` : "")).join("\n")}${all.length > L.length ? `\n…and ${all.length - L.length} more in Notes.` : ""}`,
        show: L.slice(0, 6).map(n => ({kind: "note", id: n.id, label: labelOf({kind: "note", id: n.id})})), changes: [], local: true};
    }
    if (!topic) return null;
    // not a topic ("which one from my notes is that": "is that"), or a summary to write ("tldr of my heart notes", "sum up my psych notes",
    // "key points from my notes"): the step that answers from the notes, not a list of them
    if (/^(is|are|was|were|that|this|it|them|those|these|one|which)\b/i.test(topic) || !topic.split(/\s+/).some(w => w.length > 2 && !/^(that|this|them|those|these|which|what|one|ones|is|are|was)$/i.test(w))) return null;
    if (/\b(tl;?dr|sum(?:marize|marise|mary)?\s*up|sum up|recap|overview|gist|key points|main points|in short|briefly|summari[sz]e|summary)\b/i.test(q)) return null;
    const found = new Map();
    try { const R = window.SBSEARCH ? await SBSEARCH.retrieve(topic, {max: 16, wait: 800, readWait: 1, semWait: 2500}) : null;
      (R && R.rows || []).forEach(x => { if (x.doc && x.doc.type === "note" && state.notes[x.doc.id] && !state.notes[x.doc.id].archived) found.set(x.doc.id, state.notes[x.doc.id]); }); } catch (e) {}
    // and plain word matches, so a note is never missed while search is still getting ready
    const tw = topic.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2);
    all.forEach(n => { const t = String(n.text).toLowerCase(); if (tw.length && tw.every(w => t.includes(w.replace(/s$/, "")))) found.set(n.id, n); });
    // a course named ("which notes do I have for psych"): every note in that course, not only the ones with the word in them
    { const cn = window.SBTRUTH && SBTRUTH.courseNamed ? (() => { try { return SBTRUTH.courseNamed(topic); } catch (e) { return null; } })() : null;
      if (cn) { const inC = all.filter(n => n.courseId === cn.id); if (inC.length) { found.clear(); inC.forEach(n => found.set(n.id, n)); } } }
    const list = [...found.values()].slice(0, 10);
    // the note's heading and the line about the topic (not just its first words, which may stop before it)
    const first = n => { const L = String(n.text).split(/\n+/).map(x => x.trim()).filter(Boolean), head = L[0] || "";
      const hit = L.slice(1).find(l => tw.some(w => l.toLowerCase().includes(w.replace(/s$/, ""))));
      // (cut at a word, never mid-word: "Normal resti")
      const cw = (s, n) => { const x = String(s || ""); if (x.length <= n) return x; const y = x.slice(0, n), sp = y.lastIndexOf(" "); return (sp > n * 0.6 ? y.slice(0, sp) : y).replace(/[,;:\s]+$/, "") + "…"; };
      return hit ? `${cw(head, 50)} · ${cw(hit, 200)}` : cw(L.join(" · "), 140); };
    if (!list.length) return {answer: `I couldn't find a note about ${topic}. Try other words, or open Notes and search there.`, show: [], changes: [], local: true};
    return {answer: list.length === 1 ? `Your note about ${topic}: "${first(list[0])}".` : `${list.length} notes about ${topic}:\n${list.map(n => "- " + first(n)).join("\n")}`,
      show: list.map(n => ({kind: "note", id: n.id, label: labelOf({kind: "note", id: n.id})})), changes: [], local: true};
  }
  // Whether the words ask for something to be done (not a question about the planner): "new task: …", "I have work saturday", "can X be due the 30th instead"
  const isRequest = q => !!(/^\s*(please\s+)?((can|could|would|will) (you|u)\s+)?(please\s+)?(add|put|make|create|delete|remove|move|push|reschedule|mark|rename|change|set|switch|turn|start|stop|pause|resume|open|take me|go to|jot|remind|schedule|book|cancel|undo|edit|update|scratch|drop|new|write|jot|note|sticky|put|wear|take off)\b/i.test(q) || /\b(move|push|reschedule|postpone|delay|instead|rename|delete|remove|cancel|change it|set it|make it|new (task|event|course|class|note))\b/i.test(q) || (/^\s*(i have|i've got|ive got|i got|i'm|im|i am|i need|i gotta|i'll|there'?s)\b/i.test(q) && !/\?\s*$/.test(q) && !/\b(what|which|how|when|where|should i|do i|can i|am i)\b/i.test(q)));
  async function ask(q, o){
    o = o || {};
    { const c = control(q); if (c) return c; }
    // about the companion itself ("what are you wearing", "who are you"): from its real settings (98-companion-tab.js)
    { const me = window.SBCOMPTAB && SBCOMPTAB.self ? SBCOMPTAB.self(q) : ""; if (me) return {answer: me, show: []}; }
    { const fn = await findNotes(q).catch(e => { console.warn(e); return null; }); if (fn) return fn; }
    // The AI on the device (98-truth.js): a request with several things to do goes one at a time, and planner facts (what's due,
    // grades, when something is) come from the app itself, exact, with no model involved
    const dev = typeof aiOnDevice === "function" && aiOnDevice(), TR = window.SBTRUTH;
    if (dev && TR) {
      // (each part of a two-in-one request goes through the same exact steps below)
      const parts = o.oneStep ? [q] : TR.steps(q);
      if (parts.length > 1) {
        const outs = [];
        for (const p of parts) { try { outs.push(await ask(p, Object.assign({}, o, {oneStep: true}))); } catch (e) { outs.push({answer: "", show: [], changes: []}); } }
        const FAILED = /^\s*I (couldn't|could not|can't) (find|get)\b/i, good = outs.filter(x => x.answer && !FAILED.test(x.answer));
        return {answer: (good.length ? good : outs).map(x => x.answer).filter(Boolean).join(" "), show: outs.flatMap(x => x.show || []).slice(0, 5), changes: outs.flatMap(x => x.changes || []), timer: Math.max(0, ...outs.map(x => x.timer || 0)), steps: parts.length};
      }
      // (a request is never answered as a question about the planner)
      // (instant planner answers for questions; a statement goes to the AI first, and gets the planner's answer if it was a question after all)
      const looksQ = /\?\s*$/.test(q) || /^\s*(what|what's|whats|who|why|how|when|where|which|is|are|do|does|did|can i|could i|should i|am i|will|would|show|list|tell me|give me)\b/i.test(q);
      const f = isRequest(q) || !looksQ ? null : TR.facts(q);
      if (f) return {answer: f.answer, show: (f.show || []).filter(t => exists(t)).map(t => Object.assign({}, t, {label: labelOf(t)})), changes: [], local: true, facts: true};
      // a timer, or a task with what it needs in the words: done by the app straight away (fast and exact), no model
      const tm0 = timerMins(q);
      if (tm0 && !(ADD_Q.test(q) && ADD_WHAT.test(q) && !/\b(timer|pomodoro|focus)\b/i.test(q.replace(/\bfocus\b/i, "")))) {
        if (tm0.mins && (tm0.mins < 1 || tm0.mins > 180)) return {answer: "A focus timer can run from 1 minute to 3 hours. How long would you like?", show: [], changes: [], local: true};
        const tk = taskFor(q);
        if (startTimer(tm0.mins, tk)) { const n2 = Math.round(pomoLen() / 60000); return {answer: `Your ${n2}-minute focus timer is running${tk ? ` for ${tk.title}` : ""}. You've got this!`, show: tk ? [{kind: "task", id: tk.id, label: labelOf({kind: "task", id: tk.id})}] : [], changes: [], timer: n2, local: true}; }
      }
      // making study material (cards, a quiz, a note, a concept map): the chat makes it, with the button to open it
      if (/\b(make|create|generate|give me|build|write|draw)\b[^?]*\b(flash ?cards?|cards|quiz(zes)?|practice (questions|test)|concept map|mind map|note)\b|\bquiz me\b|\btest me\b/i.test(q) && !/\b(how (do|can) i)\b/i.test(q) && window.SBCOMPTAB && o.screen !== false) {
        setTimeout(() => { try { SBCOMPTAB.open(q); } catch (e) {} }, 300);
        return {answer: "On it: I'm making that in the chat.", show: [], changes: [], local: true};
      }
      // "remove the due date from my history essay": taking something off a task never deletes the task
      { const cut = !APPQ_HOW.test(q) ? editTarget(q) : null, w = String(q).toLowerCase(), off = !cut || !/\b(delete|remove|cancel)\b/.test(unnamed(w, cut.title)) ? "" : /\b(grades?|marks?|scores?|results?|percent|points)\b/.test(w) && !/\b(the (task|assignment|whole thing)|and the grade|everything)\b/.test(w) ? "mark" : partAsked(q, cut.title, "task");
        if (off) return {answer: off === "mark" ? `I can't take a mark off from the chat yet, so I didn't change anything (${clip(cut.title, 60)} and its mark are as they were). Open the task and clear its mark, or tell me the right mark and I'll save that instead.` : partReply(clip(cut.title, 60), off), show: [{kind: "task", id: cut.id, label: labelOf({kind: "task", id: cut.id})}], changes: [], local: true}; }
      // a change to a task they have ("make the midterm high priority", "move X to monday") before a new one
      const editFirst = /\b(priority|urgent|important|move|reschedule|push|postpone|delay|rename|mark|delete|remove|cancel|finished|completed|done)\b/i.test(q);
      const qe0 = editFirst && !APPQ_HOW.test(q) ? quickEdit(q) : null;
      const qc = !(qe0 && qe0.length) && ADD_Q.test(q) && ADD_WHAT.test(q) && !APPQ_HOW.test(q) ? quickTask(q) : null;
      // one they already have, still open: said, not added twice (a small model re-added Read Chapter 7 and A&P Quiz 4)
      if (qc && !/\b(another|again|second|new one|duplicate|copy|one more)\b/i.test(q)) { const had = openNamed(qc.label); if (had) return {answer: `${had.title} is already on your list${had.due ? `, due ${fmtDate(had.due)}` : ""}, so I didn't add it again.`, show: [{kind: "task", id: had.id, label: labelOf({kind: "task", id: had.id})}], changes: [], local: true}; }
      if (qc) { const b0 = build([qc]); if (b0.length) { applyChanges(b0, `Added "${clip(qc.label, 40)}"`); return {answer: `Added ${qc.label}${qc.to ? `, ${qc.to}` : ""}. Say "undo" to take it back.`, show: qc.made && state.tasks[qc.made] ? [{kind: "task", id: qc.made, label: labelOf({kind: "task", id: qc.made})}] : [], changes: [], local: true}; } return {answer: "Here's the new task. Check it, then tap Add Task.", show: [], changes: [qc], local: true}; }
      const qe = qe0 || (!APPQ_HOW.test(q) ? quickEdit(q) : null);
      if (qe && qe.length && qe.every(c => c.from && c.from === c.to)) return {answer: `${qe[0].label} is already ${qe[0].to.toLowerCase()}.`, show: [{kind: "task", id: qe[0].t.id, label: qe[0].label}], changes: [], local: true};
      // a check before anything is changed: a rename of "it" whose task their words don't name ("for psych, call it Psych Pals" renamed
      // Psych Midterm) is asked about
      if (qe && qe.length) { const w = String(q).toLowerCase(), named = l => { const ws = (String(l || "").toLowerCase().match(/[a-z0-9&]{4,}/g) || []); return !!ws.length && ws.filter(x => w.replace(/\b(?:to|as)\b.*$/, "").includes(x)).length >= Math.ceil(ws.length * 2 / 3); };
        if (qe.some(c => c.field === "title") && /\b(it|that|this|them)\b/.test(w) && !qe.filter(c => c.field === "title").every(c => named(c.label)))
          return {answer: "Which one should I rename? Say its name, for example: rename Care Plan 2 to ...", show: [], changes: [], local: true}; }
      if (qe && qe.length && !o.propose) { const b1 = build(qe); if (b1.length) { applyChanges(b1, qe.length === 1 ? (qe[0].field === "delete" ? `Deleted ${qe[0].label}` : `${qe[0].label}: ${qe[0].what.toLowerCase()} changed`) : `Made ${qe.length} changes`);
        return {answer: qe.map(c => c.field === "delete" ? `Deleted ${c.label}` : c.field === "status" && c.value === "done" ? `Nice work! I marked ${c.label} done` : `${c.label}: ${c.what.toLowerCase()} is now ${c.to}`).join(". ") + `. Say "undo" to take it back.`, show: qe[0].field !== "delete" && exists(qe[0].t) ? [{kind: "task", id: qe[0].t.id, label: qe[0].label}] : [], changes: [], local: true, edits: qe.map(c => ({field: c.field, value: c.value, label: c.label, kind: c.t && c.t.kind}))}; } }
      if (qe && qe.length) return {answer: qe.length === 1 && qe[0].field === "delete" ? `Delete ${qe[0].label}? Tap Review Change to confirm.` : `${qe[0].label}: ${qe.map(c => `${c.what.toLowerCase()} ${c.from ? c.from + " → " : ""}${c.to}`).join(", ")}. Tap Review Change to confirm.`, show: [], changes: qe, local: true};
    }
    // a worked problem, several steps of reasoning or a long explanation on Studyboard AI Free: said plainly that Pro does it properly
    if (dev && TR && TR.hard && !isRequest(q.replace(/^(\s*(?:please\s+)?(?:(?:can|could|would) (?:you|u)\s+)?)write\b/i, "$1explain")) && !appQ(q) && typeof PLAN !== "undefined" && PLAN && PLAN.paywall()) { const kind = (() => { try { return window.SBMATH && SBMATH.solve(q) ? "" : TR.hard(q); } catch (e) { return TR.hard(q); } })();
      if (kind) { const has = typeof aiProUser === "function" && aiProUser(), quiet = !has && !(TR.hardPitch && TR.hardPitch()); return {answer: TR.hardReply(kind, has, quiet).replace(/\n\n[^]*$/, ""), show: [], changes: [], local: true, pro: {kind, setup: has, quiet}}; } }
    // a request the quick steps above didn't recognize, however it's worded: understood by the AI, done by the app (intentAct)
    // (the AI decides for anything but a plain question: what it is and what to do, however it's worded)
    if (!/^\s*(what|what's|whats|who|why|how|when|where|which|is|are|does|do|did)\b[^]*\?\s*$/i.test(q) && window.SBCOMPTAB && SBCOMPTAB.intent) {
      const r = await SBCOMPTAB.intent(q).catch(e => { console.warn("intent", e); return null; });
      if (r) return {answer: r.answer, show: r.show || [], changes: [], local: true, awaiting: r.awaiting};
    }
    if (dev && TR) { const f2 = isRequest(q) ? null : TR.facts(q); if (f2) return {answer: f2.answer, show: (f2.show || []).filter(t => exists(t)).map(t => Object.assign({}, t, {label: labelOf(t)})), changes: [], local: true, facts: true}; }
    // a question about the subject (on the device): answered from their own material first, then the web, in one focused call;
    // the whole planner would only distract a small model from it
    if (dev && TR && TR.general(q) && !/\b(white ?board|board|draw|drew|drawing|diagram|sketch|picture|photo|image|pic|handwrit)/i.test(q) && !appQ(q)) {
      const k = await TR.knowledge(q, {signal: o.signal});
      return {answer: k.answer, show: [], changes: [], sources: k.sources && k.sources.length ? k.sources : undefined, unsure: !k.found};
    }
    if (VISUAL.test(q)) await Promise.race([describeBoards(3, null, true), wait(9000)]);
    const cur = o.screen === false ? null : current();
    const cat = await catalog(q);
    // a general question ("what is osmosis?") on the device: their own notes first, then Wikipedia, as sources to answer from
    let sources = "";
    if (dev && TR && TR.general(q)) {
      const [mine, R] = await Promise.all([window.SBSEARCH ? SBSEARCH.retrieve(q, {max: 4, chars: 700, wait: 600, readWait: 1, semWait: 2000}).catch(() => null) : null, TR.research(q).catch(() => ({list: []}))]);
      const web = R.list || [];
      if (mine && mine.text) sources += `\n\nFROM THE STUDENT'S OWN NOTES AND FILES (use these first):\n${mine.text}`;
      if (web.length) sources += `\n\nFROM THE WEB (don't name the source in your answer, like "according to Wikipedia": the sources are listed under it):\n${TR.webText(web)}`;
      o.web = web;
    }
    const me = window.SBCOMP && SBCOMP.tab && SBCOMP.tab.info ? (SBCOMP.tab.info() || {}) : {};
    const system = `You are ${me.name || "the student's study companion"}, living inside their Studyboard planner. Answer briefly and warmly in plain text (no markdown, no emojis, no links), at most 3 short sentences unless they asked for more. Reply to exactly what they said: add more only when it clearly helps with what they asked, never as filler, and a hello or thanks just gets a short friendly reply (no news about yourself and no question back unless they asked how you are). Use the student's own data below.\n${RULES}`;
    // Gemma 4 E4B on the laptop has 8K tokens for everything, and reads the prompt before it writes a word: about 3K tokens of
    // context (planner, sources, screen) keeps the first word quick and leaves room for the answer
    const lite = typeof DEVAI !== "undefined" && DEVAI.kind === "litert", cut = (t, n) => lite && String(t || "").length > n ? String(t).slice(0, n) : (t || "");
    const prompt = [{text: `${appQ(q) ? GUIDE + "\n\n" : ""}THE STUDENT'S STUDYBOARD:\n${cut(cat.text, 4500)}${cut(screenText(cur), 1500)}${cut(sources, 5500)}${o.extra ? `\n\nMORE ABOUT WHAT'S ON SCREEN:\n"""\n${clip(o.extra, lite ? 2000 : 7000)}\n"""` : ""}\n\nTHE STUDENT ASKS: ${q}`}];
    // a memory aid is made up, not looked up: built from the items in their notes (or the usual items for the topic)
    const MEMQ = /\b(mnemonic|acronym|memory (trick|aid|device)|help me (remember|memori[sz]e)|way to remember|rhyme)\b/i.test(q);
    const memo = MEMQ ? "\n\nThey want a memory aid. Make one up: take the items from their notes (or, if their notes don't list them, the standard items for the topic), in the right order, and write an acronym, sentence or rhyme where each word's first letter stands for one item. Then list each letter and what it stands for. Making it up is the point: never say you can't because it isn't in their Studyboard." : "";
    const callAI = free => aiCall({task: "assist", maxTokens: lite ? 1500 : 6000, temperature: free ? 0.5 : 0.3, schema: free ? null : SCHEMA, signal: o.signal, quiet: true, parts: prompt,
      system: free ? system + memo + `\n\nReply with only a JSON object: {"answer": "your reply", "show": [refs], "changes": [], "newTasks": [], "focusMinutes": 0}. The answer is the reply itself, never a placeholder.` : system + memo});
    // Always a real answer: the format, the format again, then a free reply; a moment between tries after an error. If the
    // AI can't be reached at all, the best match search finds is offered (and shown), made on this device.
    const junk = x => { x = String(x == null ? "" : x).trim(); return x.length < 2 || /^(string|text|str|answer|reply|response|\.{2,}|…|n\/?a|null|undefined|none|<[^>]*>|\{[\s\S]*\}|\[[\s\S]*\])$/i.test(x); };
    let r = null, lastErr = null;
    for (let i = 0; i < 3 && !r; i++) {
      try { const x = await callAI(i === 2); if (x && x.data && !junk(x.data.answer)) r = x; }
      catch (e) { lastErr = e; if (e && /^(nokey|key|cancelled|no-consent|blocked)$/.test(String(e.code || ""))) throw e; if (e && e.code === "limit" && !e.rate) break; await wait(1200 * (i + 1)); }
    }
    if (!r) {
      let best = null;
      try { const R = window.SBSEARCH ? await SBSEARCH.retrieve(q, {max: 3, chars: 300, wait: 600, readWait: 1, semWait: 1500}) : null; const d0 = R && R.rows && R.rows[0] && R.rows[0].doc;
        if (d0) best = d0.type === "chunk" ? {kind: "file", id: d0.fid, page: d0.label === "Page" ? d0.page : 0} : d0.type === "card" ? {kind: "card", deck: d0.pid, id: d0.id} : d0.type === "question" ? {kind: "question", deck: d0.pid, quiz: d0.qid, id: d0.id} : ["task", "note", "board", "course", "file", "deck", "event"].includes(d0.type) ? {kind: d0.type, id: d0.id} : null; } catch (e) {}
      const why = lastErr && lastErr.code === "limit" && !lastErr.rate ? "the AI allowance is used up for now" : navigator.onLine === false ? "you're offline" : lastErr && lastErr.code === "offline" ? "the AI can't be reached (check your internet)" : "the AI isn't answering right now";
      const L = window.SBLOCALANS, nx = L && L.NEXT_Q.test(q) ? L.nextLine().replace(/\*\*/g, "") : "", tk = best && best.kind === "task" && state.tasks[best.id];
      if (nx) return {answer: `I couldn't get a full answer because ${why}, but ${nx}.`, show: [], changes: [], local: true};
      if (best && exists(best)) return {answer: `I couldn't get a full answer because ${why}, but this looks like the best match: ${tk && L ? L.taskLine(tk).replace(/\*\*/g, "") : labelOf(best)}.`, show: [Object.assign(best, {label: labelOf(best)})], changes: [], local: true};
      return {answer: `I couldn't get an answer because ${why}. Ask me again in a moment?`, show: [], changes: [], local: true};
    }
    const d = r.data || {};
    // an answer that's only a command ("show N1") or a reference: said in words instead, naming what was found
    // the check (on the device): every number, date and name in the answer must be in what the AI was given. One that isn't: asked
    // once more, strictly; still there: the answer says it couldn't find it, instead of something made up
    if (dev && TR && d.answer && !(Array.isArray(d.changes) && d.changes.length) && !(Array.isArray(d.newTasks) && d.newTasks.length)) {
      // (Studyboard's own facts count too: the app guide, and this student's timer settings)
      let mine = ""; try { const pc = pomoCfg(); mine = `focus ${pc.focus} minutes, short break ${pc.short} minutes, long break ${pc.long} minutes`; } catch (e) {}
      const given = `${cat.text}${screenText(cur)}${o.extra || ""}${sources}\n${GUIDE}\n${mine}\n${q}`;
      let bad = MEMQ ? [] : TR.unsupported(d.answer, given);  // (a made-up mnemonic is invented words by design)
      if (bad.length) {
        try {
          const r2 = await aiCall({task: "assist", maxTokens: 3000, temperature: 0.1, schema: SCHEMA, signal: o.signal, quiet: true, parts: prompt,
            system: system + `\n\nIMPORTANT: Use ONLY facts that appear above. Don't mention ${bad.slice(0, 6).join(", ")}: they aren't in what you were given. If the answer isn't there, say plainly that you couldn't find it in their Studyboard.`});
          const d2 = (r2 && r2.data) || {};
          if (d2.answer && !junk(d2.answer) && !TR.unsupported(d2.answer, given).length) { Object.assign(d, d2); bad = []; }
        } catch (e) {}
        if (bad.length) { d.answer = sources ? "I couldn't find a reliable answer to that in your notes or on Wikipedia." : "I couldn't find that in your Studyboard."; d.unsure = true; }
      }
    }
    // a focus timer: the AI starts it with focusMinutes; if it only said so (small models often do), the app reads the request
    const tm = timerMins(q), fm = Math.round(Number(d.focusMinutes) || 0);
    let timer = 0;
    if (fm >= 1 && fm <= 180 && (tm || /\b(timer|focus|pomodoro|session)\b/i.test(q))) timer = tm && tm.mins ? tm.mins : fm;
    else if (tm && (!tm.mins || (tm.mins >= 1 && tm.mins <= 180))) timer = tm.mins || -1;
    const tk2 = timer ? taskFor(q) : null;
    if (timer && startTimer(timer > 0 ? timer : 0, tk2)) { const n2 = Math.round(pomoLen() / 60000); return {answer: `Your ${n2}-minute focus timer is running${tk2 ? ` for ${tk2.title}` : ""}. You've got this!`, show: [], changes: [], timer: n2}; }
    // asked to add a task, and the AI didn't write one (small models often just say they did): the app reads it from the request
    const asked = ADD_Q.test(q) && ADD_WHAT.test(q) && !APPQ_HOW.test(q);
    if (asked && !(Array.isArray(d.newTasks) && d.newTasks.some(x => x && clip(x.title, 160)))) { const lt = localTask(q); if (lt) { d.newTasks = [lt]; d.answer = "Here's the new task. Check it, then tap Add Task."; } }
    const out = Object.assign({answer: aiWholeSentence(clip(d.answer, 1200))}, resolve(d, cat.refs));
    if (o.web && o.web.length && /wikipedia|wiktionary|stud(y|ies)|research|paper|according to/i.test(out.answer)) out.sources = o.web.map(x => ({title: x.title, url: x.url, src: x.src || "Wikipedia"}));
    // never say something was done when the app wasn't asked to do it
    if (!out.changes.length && !out.show.length && CLAIMS.test(out.answer)) out.answer = "I couldn't do that from here. Try asking another way, or do it in the app directly.";
    // filler, or a reply that never mentions what was asked about: their material and the web instead, or an honest "couldn't find"
    if (TR && TR.nonAnswer && !out.changes.length && !timer && TR.nonAnswer(q, out.answer)) {
      try { const k = await TR.knowledge(q, {signal: o.signal, noWeb: !TR.general(q)}); out.answer = k.found || TR.general(q) ? k.answer : "I couldn't work that out from your Studyboard. Try asking it another way, with the course or task name."; if (k.sources && k.sources.length) out.sources = k.sources; } catch (e) { if (e && /^(nokey|key|cancelled|no-consent|blocked)$/.test(String(e.code || ""))) throw e; }
    }
    if (/^\s*((show|open|go to|see)\s+)?[A-Z]{1,3}\d{1,4}\s*\.?$/i.test(out.answer) || junk(out.answer)) out.answer = out.show && out.show.length ? `Here it is: ${out.show[0].label}.` : out.changes && out.changes.length ? "Here's what I'd change." : "I couldn't find that. Try asking another way?";
    return out;
  }
  // Show what was found and offer the changes (the bubble does both at once)
  // o.shown: called once the app is there (the bubble speaks then, as going there redraws the page)
  async function act(res, o){
    o = o || {};
    if (!res) return;
    if (res.changes && res.changes.length) { await propose(res.changes, o); return; }
    if (res.show && res.show.length) await jump(res.show[0]);
    if (o.shown) try { o.shown(); } catch (e) {}
  }
  // Serializable copies, for chats kept on the device
  const pack = res => ({show: (res.show || []).map(t => Object.assign({}, t)), changes: (res.changes || []).map(c => Object.assign({}, c, {t: Object.assign({}, c.t)}))});

  /* What Studyboard is and where things are, for "how do I" and "where is" questions (kept to what the app really has) */
  const GUIDE = `HOW STUDYBOARD WORKS (for questions about the app itself; Settings is the gear at the bottom of the sidebar, or in the top bar on phones):
Pages (the sidebar; keys 1 to 7 switch pages):
- Board: Today's Plan (what to do today, fitted into the study hours per day) and the Task Board (To Do, In Progress, Done). The add bar takes a sentence like "bio quiz fri 2pm"; N adds a task; C opens Quick Capture anywhere; a photo of a whiteboard or slide dropped on the Board adds the tasks on it.
- Calendar: the Timeline, the week Schedule (classes, events and deadlines; click a class to move or skip one week, or Edit All Weeks) and Rough Week Rescue (plans a heavy week within the Weekly Hours Limit).
- Review: flashcard decks (study with spaced repetition; keys 1 to 4 rate a card) and quizzes, including AI practice quizzes made from course materials.
- Notes: sticky-note boards (several boards, one per course if you like) and whiteboards (draw, write, add pictures; handwriting can be turned into typed text).
- Courses: each course's page with its tasks and class times, a Grades tab (marks, weights, and what you need on the rest), a Classes tab (each class with its notes and files, recordings, transcripts and summaries), and Files (upload or link files, Google Drive and OneDrive) and Emails.
- Companion: this chat (attach photos, PDFs or slides to make notes, flashcards, quizzes or tasks from them) and the Wardrobe to dress the companion up. Accessories are bought with Studyboard Credits (gold coins earned by studying: 1 per 2 focus minutes up to 3 hours a day, 1 per flashcard reviewed up to 150 a day, 1 per right answer on a practice quiz plus 5 for passing and 5 for a perfect score, 4 to 40 per finished task by its size up to 8 tasks a day, 3 per presentation slide finished on time plus 20 when the whole talk is on target; accessories cost 100 Common, 200 Uncommon, 300 Rare, 500 Epic, 1,000 Legendary). Studyboard Bucks (green bills, bought on the website) are different: they keep Style Shop themes and items for good.
- Study Groups: share decks, quizzes and deadlines, plan sessions together, and a weekly challenge.
Tools: Search Everywhere (Ctrl+K or Cmd+K) finds tasks, cards, notes and text inside files, and can answer with AI; the Focus timer (pomodoro sessions on a task); the Calculator (sidebar; its corner button reads an equation selected anywhere on screen and solves it); the Style Shop (themes, flashcard styles, note shapes, pins and stickers); ? lists keyboard shortcuts; Ctrl+Z undoes.
Settings, by section:
- Account: sign in to keep everything in sync across devices; profile; change email or password; Studyboard Pro; Studyboard Bucks; Restore Purchases; delete account.
- Appearance: Light, Dark or System; Style Shop; the study companion; animations; daily quote.
- Accessibility: text size; high contrast and calm backgrounds; language; spelling.
- Study Plan: area of study; Study Hours per Day; Weekly Hours Limit; Availability and Free Time (work and protected time); Learn My Pace; Exam Mode (the last 3 days before an exam point everything at it); Autopilot (Pro, its own Settings page: moves missed study sessions the first time you open Studyboard each day, Tight on Time, planning around your calendar); Grades; Weekly Review; ${STREAK_HIDDEN ? "" : "Gentle Study Streak; "}Term Scrapbook.
- AI and Tools: AI Features; AI keys on all devices; Search Everywhere; Break Down an Assignment (milestones backward from the due date); Calculator.
- School and Calendar: Set Up Your Semester; Brightspace, Canvas, Blackboard and Moodle (due dates, grades and announcements); Import a Syllabus (a PDF becomes a course and its deadlines); School Days (holidays, reading week, rotating Day 1 to 6 or A/B schedules); Calendar Sync (Apple, Google or Outlook, live link or file); Study Groups.
- Notifications and Widgets: Reminders and Notifications; time zone; Quick Capture (share sheet, photos, Siri, Gemini, Bixby and Shortcuts); widgets; installing the app.
- Data and Backups: automatic backups to Google Drive or OneDrive (with an account); export a backup file; restore; import from Anki, Quizlet, Knowt, Todoist or Notion; export my data; Print or Save as PDF (a week agenda, term calendar, grade report or exam prep plan); Start a New Term; Archive; Recently Deleted (kept 30 days); clear all data.
- Help and About: replay the welcome setup; the app tour; page tips; keyboard shortcuts; report a bug or send feedback; crash reports; about, privacy and terms.
AI: ${typeof aiGemAllowed === "function" && !aiGemAllowed() ? "the free AI that runs on the student's own computer (Settings, AI and Tools, AI Features; laptops and desktops), or Studyboard AI Pro, included with paid Pro. Never suggest a Gemini, OpenAI or Claude API key: they aren't offered to this student" : "free with a Google Gemini key (Settings, AI and Tools, AI Features), or Studyboard AI Pro, included with paid Pro"}. AI makes flashcards and quizzes from slides and readings, reads syllabi and photos, explains, plans exam prep and grades practice answers.
Ask (here or the companion's bubble) can itself find and open anything, change things and settings, and add tasks; the student confirms each change.
If you're not sure a feature exists, say where in Settings to look rather than inventing steps.`;
  const APPQ = /\b(how (do|can|to|would)\b(?!\s+(?:it|they|this|that|the|a|an|its|these|those|insulin|cells?|plants?|neurons?|hearts?|blood|body|people)\b)|where (is|are|do|can|did)|can (i|you|studyboard)|is there|does (it|studyboard|the app)|feature|setting|settings|studyboard|app|button|tab|page|turn (on|off)|set ?up|import|export|sync|share|widget|calculator|whiteboard|focus timer|pomodoro|streak|pro\b|subscription|backup|restore|theme|dark mode|shortcut|keyboard|notification|remind|canvas|brightspace|moodle|blackboard|syllabus|archive|delete|undo|companion|wardrobe|scrapbook|exam mode|autopilot|group)\b/i;
  const appQ = q => APPQ.test(String(q || ""));

  // Test handle (only when a test page sets window.__SB_TEST)
  if (window.__SB_TEST) window.__sbApp = {get state(){ return state; }, get ui(){ return ui; }, render: () => render(), get dlg(){ return dlg; }, undoLast: () => undoLast(), toast: (...a) => toast(...a)};
  window.SBASSIST = {relDate, isRequest, nextOcc, satExam, partAsked, partReply, otherNumber, check, build, localTask, startTimer, control, quickEdit, findNotes, taskFor, addNow, quickTask, timerMins, CLAIMS, ask, act, jump, propose, catalog, resolve, current, screenText, describeBoards, pack, here, wants, GUIDE, appQ, RULES, SHOW_CHANGE, labelOf, exists};
})();
