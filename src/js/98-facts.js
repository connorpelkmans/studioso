/* ===== module: 98-facts.js: planner questions answered by the app itself, exactly (no AI) ===== */
/* The questions students ask about their own planner, worked out from it: grade averages, best and worst course, what's failing,
   what they need, classes and where they are, what's on a day, the next exam, how many days until it, counts, the busiest day,
   flashcards due, which deck needs work, who teaches a course, office hours. 98-truth.js asks this first; null when the
   question isn't one of these, so the AI (with the planner as its source) answers instead. */
window.SBFACTS = (() => {
  const low = s => String(s == null ? "" : s).toLowerCase();
  const WD = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const wdOf = iso => WD[new Date(iso + "T12:00:00").getDay()];
  const Wd = iso => { const w = wdOf(iso); return w[0].toUpperCase() + w.slice(1); };
  const dayName = (iso, today) => iso === today ? "today" : iso === addDays(today, 1) ? "tomorrow" : `${Wd(iso)} ${new Date(iso + "T12:00:00").toLocaleDateString(undefined, {month: "short", day: "numeric"})}`;
  const tm = t => { try { return t ? fmtTime(t) : ""; } catch (e) { return t || ""; } };
  const label = c => c ? (c.code || c.name || "Course") : "";
  const nowHM = () => { const d = new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
  const courseIn = s => { const T = window.SBTRUTH; return T && T.courseNamed ? T.courseNamed(s) : null; };
  const pl = (n, one, many) => `${n} ${n === 1 ? one : (many || one + "s")}`;

  /* ----- grades, from the grade book's own lines ----- */
  function gradeRows(){
    const G = window.SBGRADES; let lines = []; try { lines = G && G.lines ? G.lines() : []; } catch (e) {}
    return lines.map(l => {
      const t = l.replace(/\*\*/g, ""), code = t.split(":")[0].trim();
      const cur = (t.match(/current ([\d.]+)%/) || [])[1], pass = (t.match(/pass mark ([\d.]+)%/) || [])[1], letter = (t.match(/current [\d.]+% \(([^)]+)\)/) || [])[1];
      const marked = (t.match(/on ([\d.]+)% marked/) || [])[1], need = (t.match(/Needs? ([\d.]+)% on the remaining ([\d.]+)%[^.]*/) || [])[0];
      return {code, line: t, cur: cur != null ? Number(cur) : null, pass: pass != null ? Number(pass) : null, letter: letter || "", marked: marked != null ? Number(marked) : null, need: need || "", est: /WEIGHTS ARE ESTIMATES/.test(t), zero: /LOOKS WRONG/.test(t)};
    });
  }
  const gradeShort = r => `${r.code}: ${r.cur}%${r.letter ? ` (${r.letter})` : ""}${r.marked != null ? `, ${r.marked}% of the course marked` : ""}`;
  function grades(s){
    const GQ = /\b(grades?|marks?|average|avg|gpa|mean|overall|standing|passing|failing|fail|pass|best|worst|highest|lowest|strongest|weakest|doing (best|worst|well|badly|poorly)|struggling|percent(age)?|how am i doing|how'?m i doing)\b/;
    if (!GQ.test(s) || /\b(how do i|how to|tips?|study for|best way|way to|should i)\b/.test(s)) return null;
    // "what does carpe diem mean", "biggest desert overall?", "what does e=mc^2 mean": not about their grades
    if (!/\b(grades?|marks?|gpa|average|avg|standing|passing|failing|percent(age)?|how am i doing|how'?m i doing|doing (best|worst|well|badly|poorly)|struggling|class|classes|course|courses|subject|subjects|quiz|exam|test|lab|assignment|score|scores)\b/.test(s)) return null;
    // "best", "worst" are about grades only next to a course word
    if (/\b(best|worst|highest|lowest|strongest|weakest)\b/.test(s) && !/\b(grades?|marks?|class|classes|course|courses|subject|subjects|doing|score|scores)\b/.test(s)) return null;
    const rows = gradeRows(), marked = rows.filter(r => r.cur != null && !r.zero);
    // "how am I doing (in my courses)": each course's marks if it has any, else how its work is going (done, overdue, next due)
    if (/\bhow (am|'?m) i doing\b|\bhow are my (classes|courses)( going)?\b|\bhow('?s| is) (school|everything|my semester) going\b/.test(s) && !courseIn(s)) {
      const today = todayISO(), cs = (typeof coursesArr === "function" ? coursesArr() : Object.values(state.courses || {})).filter(c => !c.archived);
      const lines = cs.map(c => {
        const r = rows.find(x => [c.code, c.name].filter(Boolean).some(y => low(x.code).includes(low(y)) || low(y).includes(low(x.code))));
        const ts = tasksArr().filter(t => t.courseId === c.id && !t.archived), done = ts.filter(t => t.status === "done").length;
        const late = ts.filter(t => t.status !== "done" && t.due && t.due < today), next = ts.filter(t => t.status !== "done" && t.due && t.due >= today).sort((a, b) => a.due.localeCompare(b.due))[0];
        if (!ts.length && !(r && r.cur != null)) return null;
        const bits = [];
        if (r && r.cur != null) bits.push(`${r.cur}%${r.letter ? ` (${r.letter})` : ""}${r.pass != null && r.cur < r.pass ? `, below the ${r.pass}% pass mark` : ""}`);
        if (ts.length) bits.push(`${done} of ${ts.length} done`);
        if (late.length) bits.push(`${pl(late.length, "overdue task")}`);
        if (next) bits.push(`next: ${next.title}, ${typeof dayName === "function" ? dayName(next.due, today) : next.due}`);
        return {c, late: late.length, text: `- ${label(c)}${c.name && c.code ? " " + c.name : ""}: ${bits.join("; ")}`};
      }).filter(Boolean);
      if (!lines.length) return {answer: "There's nothing to go on yet: your courses don't have tasks or marks in Studyboard. Add your assignments (or connect your school site) and I can tell you how each one is going.", show: []};
      const late = lines.reduce((n, x) => n + x.late, 0);
      return {answer: `${late ? `You're on track in most places, with ${pl(late, "overdue task")} to catch up on.` : "You're on top of things: nothing is overdue."}${marked.length ? "" : " (No marks are in Studyboard yet, so this is how your work is going.)"}\n${lines.sort((a, b) => b.late - a.late).map(x => x.text).join("\n")}`, show: []};
    }
    if (!rows.length) return /\b(average|gpa|overall|all|across|best|worst|failing|passing)\b/.test(s) ? {answer: "You don't have any marks in Studyboard yet. Add them in Grades, or connect your school site, and I can work this out.", show: []} : null;
    const c = courseIn(s);
    // one piece of work named ("my grade on the psych midterm"): its own mark, or that it isn't marked yet
    { const W = /\b(midterm|final|exam|quiz|test|lab|assignment|essay|paper|project|report|care plan|journal|presentation)s?\b/.exec(s);
      if (W && /\b(on|for)\b/.test(s) && !/\b(all|every|each|across|average|overall)\b/.test(s)) {
        const words = s.replace(/\b(what'?s|what is|whats|my|grade|grades|mark|marks|score|on|for|the|did i get|get|i|in|how|do|did)\b/g, " ").split(/\s+/).filter(w => w.length > 1);
        const ts = (typeof state !== "undefined" ? Object.values(state.tasks || {}) : []).filter(t => !t.archived && (!c || t.courseId === c.id) && low(t.title).includes(W[1]))
          .sort((a, b) => words.filter(w => low(b.title).includes(w)).length - words.filter(w => low(a.title).includes(w)).length);
        const t = ts[0];
        if (t) {
          const m = t.mark, ok = m && m.got !== "" && m.got != null && Number(m.outOf) > 0;
          if (ok) return {answer: `${t.title}: ${m.got}/${m.outOf} (${Math.round(Number(m.got) / Number(m.outOf) * 1000) / 10}%).`, show: [{kind: "task", id: t.id}]};
          const r = c ? rows.find(x => [c.code, c.name].filter(Boolean).some(y => low(x.code).includes(low(y)))) : null;
          return {answer: `${t.title} doesn't have a mark in Studyboard yet${t.status !== "done" && t.due && t.due >= todayISO() ? " (it hasn't happened yet)" : ""}.${r && r.cur != null ? ` Your current grade in ${label(c)} is ${r.cur}%${r.letter ? ` (${r.letter})` : ""}.` : ""}`, show: [{kind: "task", id: t.id}]};
        }
      }
    }
    if (c && !/\b(all|every|each|across|other|compared?)\b/.test(s)) {
      const k = [c.code, c.name].filter(Boolean).map(low), r = rows.find(x => k.some(y => y && low(x.code).includes(y)) || k.some(y => y && y.includes(low(x.code))));
      if (!r || r.cur == null) return {answer: `${label(c)} doesn't have any marks in Studyboard yet.`, show: []};
      const pass = /\b(passing|failing|pass|fail)\b/.test(s) && r.pass != null ? (r.cur >= r.pass ? `Yes, you're passing ${label(c)}: ` : `Not yet: you're below the pass mark (${r.pass}%) in ${label(c)}: `) : "";
      return {answer: `${pass}${gradeShort(r)}${r.pass != null && !pass ? `; pass mark ${r.pass}%` : ""}.${r.need ? " " + r.need + "." : ""}${r.est ? " (Weights are estimated: the school site didn't give any.)" : ""}`, show: []};
    }
    const none = rows.filter(r => r.cur == null).map(r => r.code);
    if (/\b(average|avg|gpa|mean|overall|across|all (my )?(courses|classes|subjects))\b/.test(s)) {
      if (!marked.length) return {answer: `None of your courses have marks yet${none.length ? ` (${none.join(", ")})` : ""}, so there's no average to work out.`, show: []};
      const avg = Math.round(marked.reduce((a, r) => a + r.cur, 0) / marked.length * 10) / 10;
      return {answer: `Your average across ${pl(marked.length, "course")} with marks is ${avg}% (each course counted equally).\n${marked.sort((a, b) => b.cur - a.cur).map(r => "- " + gradeShort(r)).join("\n")}${none.length ? `\nNo marks yet: ${none.join(", ")}.` : ""}${/\bgpa\b/.test(s) ? "\nA GPA depends on your school's scale and credit hours, so this is the plain percentage average." : ""}`, show: []};
    }
    if (/\b(best|highest|strongest|doing (best|well))\b/.test(s) && marked.length) { const b = marked.slice().sort((a, b) => b.cur - a.cur)[0]; return {answer: `Your strongest course right now is ${gradeShort(b)}.${marked.length > 1 ? ` Next: ${marked.slice().sort((a, b) => b.cur - a.cur).slice(1, 3).map(gradeShort).join("; ")}.` : ""}`, show: []}; }
    if (/\b(worst|lowest|weakest|doing (worst|badly|poorly)|struggling)\b/.test(s) && marked.length) { const w = marked.slice().sort((a, b) => a.cur - b.cur)[0]; return {answer: `Your lowest course right now is ${gradeShort(w)}${w.pass != null ? `; the pass mark is ${w.pass}%` : ""}.${w.need ? " " + w.need + "." : ""}`, show: []}; }
    if (/\b(failing|fail|passing|pass)\b/.test(s)) {
      const below = marked.filter(r => r.pass != null && r.cur < r.pass), ok = marked.filter(r => r.pass == null || r.cur >= r.pass);
      if (!marked.length) return {answer: "None of your courses have marks yet, so I can't tell yet.", show: []};
      return {answer: below.length ? `${pl(below.length, "course")} ${below.length === 1 ? "is" : "are"} below the pass mark right now:\n${below.map(r => `- ${gradeShort(r)} (pass mark ${r.pass}%)${r.need ? ". " + r.need : ""}`).join("\n")}${ok.length ? `\nPassing: ${ok.map(r => r.code).join(", ")}.` : ""}` : `You're passing all ${pl(marked.length, "course")} with marks: ${marked.map(r => `${r.code} ${r.cur}%`).join(", ")}.`, show: []};
    }
    if (/\b(need|needs)\b/.test(s)) { const n = marked.filter(r => r.need); if (n.length) return {answer: n.map(r => `- ${r.code}: ${r.need}.`).join("\n"), show: []}; }
    if (/\b(all|my|each|every)\b.*\bgrades?\b|\bhow (am|'?m) i doing\b|\bhow are my (classes|courses|grades)\b/.test(s)) return {answer: rows.map(r => "- " + (r.cur != null ? gradeShort(r) : `${r.code}: no marks yet`)).join("\n"), show: []};
    return null;
  }

  /* ----- classes and the calendar ----- */
  function dayIn(s, today){
    if (/\btoday|tonight\b/.test(s)) return today;
    if (/\btomorrow\b/.test(s)) return addDays(today, 1);
    const m = s.match(/\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/); if (!m) return "";
    const w = WD.indexOf(m[1]), d0 = new Date(today + "T12:00:00").getDay(); let k = (w - d0 + 7) % 7; if (k === 0 && /\bnext\b/.test(s)) k = 7; return addDays(today, k);
  }
  const occsOn = (from, to) => { try { return schOccurrences(from, to).filter(o => !o.skipped && (o.type === "meet" || o.type === "event")).sort((a, b) => (a.date + (a.start || "")).localeCompare(b.date + (b.start || ""))); } catch (e) { return []; } };
  const occLine = (o, today, withDay) => `${withDay ? dayName(o.date, today) + ", " : ""}${o.allDay ? "all day" : `${tm(o.start)}–${tm(o.end)}`}: ${o.title}${o.label && o.type === "meet" ? " " + o.label.toLowerCase() : ""}${o.where ? ` (${o.where})` : ""}`;
  // a calendar event by name: "when is study group", "where is clinical orientation"
  function eventNamed(s, today){
    if (!/\b(when|where|what time|what day)\b/.test(s)) return null;
    const qw = (s.match(/[a-z0-9]+/g) || []).filter(w => w.length > 2 && !/^(when|where|what|time|day|the|my|is|are|next|for|and)$/.test(w));
    let best = null, bs = 0;
    eventsArr().forEach(e => { const tw = (low(e.title).match(/[a-z0-9]+/g) || []).filter(w => w.length > 2); const hit = tw.filter(w => qw.includes(w)).length; const sc = tw.length ? hit / tw.length : 0; if (hit && sc > bs) { bs = sc; best = e; } });
    if (!best || bs < 0.5) return null;
    const o = occsOn(addDays(today, -1), addDays(today, 120)).find(x => x.type === "event" && x.id === best.id && x.date >= today);
    if (!o) return {answer: `${best.title}${best.date ? " was on " + dayName(best.date, today) : ""}${best.where ? ", at " + best.where : ""}. I don't see it coming up again.`, show: [{kind: "event", id: best.id}]};
    return {answer: `${best.title}: ${dayName(o.date, today)}${o.allDay ? "" : `, ${tm(o.start)}–${tm(o.end)}`}${o.where ? `, at ${o.where}` : ""}.`, show: [{kind: "event", id: best.id}]};
  }
  // who teaches a course (asked without any class words)
  function teacher(s){
    if (!/\b(who teaches|who'?s teaching|instructor|professor|prof\b|teacher|lecturer|who is my|who'?s my)\b/.test(s)) return null;
    const c = courseIn(s); if (!c) return null;
    return {answer: c.instructor ? `${label(c)} is taught by ${c.instructor}.` : `${label(c)} doesn't list an instructor yet. Who teaches it? Say "it's Prof. ..." and I'll add it.`, show: []};
  }
  // "what's on today", "what's happening this week": classes, events and what's due, by day
  function agenda(s, today){
    if (s.length > 70 || /\b(patient|someone|somebody|person|he|she|they|client|child|kid)\b/.test(s)) return null;
    // ("what's up" alone is hello, "hi packy what's up" too: only "what's up today", "what's up this week" asks about the day)
    const WHEN = /\b(today|tonight|tomorrow|this (week|weekend|morning|afternoon|evening)|next week|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/;
    if (!(/\bwhat'?s (happening|on|going on|planned)\b|\bagenda\b|\bmy (day|week) (look|looking)\b|\bwhat does my (day|week) look\b/.test(s) || (/\bwhat'?s up\b/.test(s) && WHEN.test(s)))) return null;
    const week = /\bweek\b/.test(s), from = week ? today : (dayIn(s, today) || today), to = week ? addDays(today, 6) : from;
    const occ = occsOn(from, to), due = tasksArr().filter(t => t.status !== "done" && t.due && t.due >= from && t.due <= to);
    if (!occ.length && !due.length) return {answer: `Nothing is scheduled ${week ? "this week" : dayName(from, today)}, and nothing is due.`, show: []};
    // one line each, under each day ("Today:", then "- 11:30 AM–12:50 PM: PSYC 1010 lecture (Hall C 101)"), what's due last; a place
    // already in the name isn't said twice ("Part-time Shift (Campus Bookstore) (Bookstore)")
    const line = x => { const t = occLine(Object.assign({}, x, {where: x.where && low(x.title).includes(low(x.where)) ? "" : x.where}), today, false); return "- " + t; };
    const cap = d => { const n = dayName(d, today); return n[0].toUpperCase() + n.slice(1); };
    const days = []; for (let d = from; d <= to; d = addDays(d, 1)) { const o = occ.filter(x => x.date === d), t = due.filter(x => x.due === d);
      if (o.length || t.length) days.push(`${cap(d)}:${o.length ? "\n" + o.map(line).join("\n") : ""}${t.length ? `\n- Due: ${t.map(x => x.title + (x.time ? " at " + tm(x.time) : "")).join(", ")}` : ""}`); }
    return {answer: days.join("\n\n"), show: []};
  }
  function classes(s, today){
    const CQ = /\b(class|classes|lecture|lectures|lab|labs|seminar|tutorial|calendar|schedule|timetable|events?|free|busy|meetings?|office hours)\b/;
    const c = courseIn(s);
    // "where do I go for psych", "where is bio": where the course meets next
    if (c && /\bwhere\b/.test(s) && !CQ.test(s)) s = s + " class";
    // "what times is biol 1200 at", "when does bio meet", "what days is a&p", "bio schedule": the course's own weekly class times,
    // every one (the AI was left to it and answered from two tasks, a Final Exam "in Room 214" and a lab due Saturday). Not a task:
    // "when is the bio exam" is its due date. "When is my next bio class" is the one after this, below
    if (c && !/\b(due|exams?|quiz(zes)?|tests?|midterms?|finals?|assignments?|homework|papers?|essays?|projects?|reports?|deadlines?|grades?|marks?|add|create|make|move|change|cancel|skip|delete|remove|reschedule)\b/.test(s) && !/\bnext\b/.test(s) && !dayIn(s, today)
      && (/\b(what|which) (times?|days?|hours?)\b|\bwhat time\b|\bwhen (is|are|does|do)\b|\bwhen'?s\b|\bmeet(s|ing)?\b|\bschedule\b|\btimetable\b|\btimes\b/.test(s))
      && !(/\b(class|lecture|lab|seminar|tutorial)\b/.test(s) && /\b(my|the) (class|lecture|lab|seminar|tutorial)\b/.test(s) && !/\b(times|days|schedule|meet)\b/.test(s))) {
      const kind = (s.match(/\b(lab|lecture|tutorial|seminar|discussion|recitation)s?\b/) || [])[1];
      let ms = []; try { ms = courseMeetings(c).filter(m => m && m.start && !/office/i.test(m.kind || "")); } catch (e) {}
      if (kind && ms.some(m => new RegExp(kind, "i").test(m.kind || ""))) ms = ms.filter(m => new RegExp(kind, "i").test(m.kind || ""));
      const words2 = x => low(x).match(/[a-z]+/g) || [];
  const DN = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];
      const days = m => { if (Array.isArray(m.cyc) && m.cyc.length) { try { return cycLabel(m.cyc); } catch (e) { return ""; } } const d = WEEK_ORDER.filter(x => (m.days || []).includes(x)).map(x => DN[x]); return d.length > 1 ? d.slice(0, -1).join(", ") + " and " + d[d.length - 1] : d[0] || ""; };
      if (!ms.length) return {answer: `${label(c)} doesn't have class times in Studyboard yet. Add them to the course (Courses, then the course, then Edit) and I'll know.`, show: []};
      const now = nowHM(), nx = occsOn(today, addDays(today, 21)).find(o => o.type === "meet" && o.id === c.id && (o.date > today || (o.end || "") > now) && !/office/i.test(o.label || "") && (!kind || new RegExp(kind, "i").test(o.label || "")));
      return {answer: `${label(c)}${c.name && c.name !== label(c) ? ` (${c.name})` : ""} meets:\n${ms.map(m => `- ${m.kind || "Class"}: ${days(m)}, ${tm(m.start)}–${tm(m.end)}${m.where ? `, ${m.where}` : ""}`).join("\n")}${nx ? `\nNext: ${occLine(nx, today, true)}.` : ""}`, show: []};
    }
    if (!CQ.test(s) || /\b(add|create|make|move|change|cancel|skip|delete|remove|reschedule)\b/.test(s)) return null;
    // who teaches it, where it meets, office hours
    if (c && /\b(who|teach|teaches|instructor|professor|prof|teacher|lecturer)\b/.test(s)) return {answer: c.instructor ? `${label(c)} is taught by ${c.instructor}.` : `${label(c)} doesn't list an instructor yet. Who teaches it? Say "it's Prof. ..." and I'll add it.`, show: []};
    if (c && /\boffice hours?\b/.test(s)) { const ms = courseMeetings(c).filter(m => /office/i.test(m.kind)); return {answer: ms.length ? `${label(c)} office hours: ${ms.map(m => `${m.days ? m.days.map(d => Wd(addDays("2026-01-04", d)).slice(0, 3)).join("/") + " " : ""}${tm(m.start)}–${tm(m.end)}${m.where ? " in " + m.where : ""}`).join("; ")}.` : c.office ? `${label(c)} office hours: ${c.office}.` : `${label(c)} doesn't list office hours yet.`, show: []}; }
    if (/\bwhen do i have (a |my )?(class|lecture|lab)s?\b|\bwhat time is (my )?(class|lecture|lab)\b|\bnext (class|lecture|lab)\b|\b(class|lecture|lab) next\b|\bwhen is my next\b|\bwhat time is my (class|lecture|lab)\b|\bwhere is my (class|lecture|lab)\b/.test(s) || (c && /\b(when|where|what time)\b/.test(s) && /\b(class|lecture|lab|seminar|meet)\b/.test(s))) {
      const kind = (s.match(/\b(lab|lecture|tutorial|seminar|discussion|recitation)\b/) || [])[1];
      const now = nowHM(), up0 = occsOn(today, addDays(today, 21)).filter(o => o.type === "meet" && (!c || o.id === c.id) && (o.date > today || (o.end || "") > now) && !/office/i.test(o.label || "")), up = kind && up0.some(o => new RegExp(kind, "i").test(o.label)) ? up0.filter(o => new RegExp(kind, "i").test(o.label)) : up0;
      if (!up.length) return {answer: c ? `I don't see an upcoming class for ${label(c)} in the next 3 weeks. Its meeting times may not be set yet.` : "I don't see any upcoming classes in the next 3 weeks. Add meeting times to your courses and I'll know.", show: []};
      return {answer: `Your next ${c ? label(c) + " " : ""}class: ${occLine(up[0], today, true)}.`, show: []};
    }
    const day = dayIn(s, today);
    if (day && /\b(class|classes|lecture|lab|schedule|calendar|on|have|free|busy|events?|plans?)\b/.test(s)) {
      const list = occsOn(day, day).filter(o => !c || o.id === c.id || (o.course && o.course.id === c.id));
      const due = tasksArr().filter(t => t.status !== "done" && t.due === day);
      const when = dayName(day, today);
      if (/\bfree\b/.test(s) && !list.length) return {answer: `You have nothing scheduled ${when}${due.length ? `, though ${pl(due.length, "task")} ${due.length === 1 ? "is" : "are"} due: ${due.map(t => t.title).join(", ")}` : ""}.`, show: []};
      if (!list.length && !due.length) return {answer: `Nothing is scheduled ${when}, and nothing is due.`, show: []};
      return {answer: `${when[0].toUpperCase() + when.slice(1)}:\n${list.map(o => "- " + occLine(o, today, false)).join("\n")}${due.length ? `${list.length ? "\n" : ""}Due ${when}: ${due.map(t => t.title + (t.time ? " at " + tm(t.time) : "")).join(", ")}.` : ""}`, show: []};
    }
    if (/\bwhat (classes|courses) (am i|do i)\b|\bmy (classes|courses)\b/.test(s) && !day) return null;
    return null;
  }

  /* ----- exams, counts, workload ----- */
  // an exam as Search has it (30-search.js examKind): not a study session for one ("Midterm Exam: Cells (Learn)"), nor a title with the
  // letters in it ("Example Problems", "Contest Entry") or a final paper; a quiz called a test counts when they ask about tests
  const examKind = t => window.SBSEARCH && SBSEARCH.examKind ? SBSEARCH.examKind(t) : t && !t.prepFor && t.type === "Exam" ? "exam" : "";
  const isExam = t => { const k = examKind(t); return k === "exam" || (k === "quiz" && /\b(exam|midterm|final|test)s?\b/i.test(t.title || "")); };
  function exams(s, today){
    if (!/\b(exam|exams|midterm|midterms|final|finals|test|tests|quiz|quizzes)\b/.test(s)) return null;
    if (!/\b(next|upcoming|coming up|first|soonest|any|how (many|long)|days (until|till|left)|until|till|when|what)\b/.test(s) || /\b(study|prepare|prep|tips|help me|grade|mark|score|got|get on)\b/.test(s)) return null;
    const c = courseIn(s), quiz = /\bquiz/.test(s) && !/\bexam|test|midterm|final/.test(s);
    let list = tasksArr().filter(t => t.status !== "done" && t.due && t.due >= today && (quiz ? !t.prepFor && t.type !== "Study" && /quiz/i.test(t.type + " " + t.title) : isExam(t)) && (!c || t.courseId === c.id)).sort((a, b) => a.due.localeCompare(b.due));
    // one they name: "my A&P final", "the psych midterm"
    const kindW = (s.match(/\b(midterm|final)\b/) || [])[1];
    if (kindW) { const k = list.filter(t => new RegExp(kindW, "i").test(t.title + " " + t.type)); if (k.length) list = k; }
    const what = quiz ? "quiz" : "exam";
    const daysTo = t => Math.round((new Date(t.due + "T12:00:00") - new Date(today + "T12:00:00")) / 864e5);
    if (/\b(days|weeks|long) (until|till|left|before)\b|\bhow (long|many days|much time)\b/.test(s) && list.length) { const t = list[0], n = daysTo(t); return {answer: `${t.title} is ${dayName(t.due, today)}${t.time ? " at " + tm(t.time) : ""}: ${n === 0 ? "that's today" : n === 1 ? "1 day from now" : `${n} days from now`}${n >= 14 ? ` (about ${Math.round(n / 7)} weeks)` : ""}.`, show: [{kind: "task", id: t.id}]}; }
    if (/\b(what|which|any|coming up|upcoming)\b/.test(s) && !/\bnext\b|\bwhen\b/.test(s) && !kindW) return {answer: list.length ? `${list.length === 1 ? "One " + what : list.length + " " + (what === "quiz" ? "quizzes" : "exams")} coming up${c ? " in " + label(c) : ""}:\n${list.slice(0, 10).map(t => `- ${t.title}${state.courses[t.courseId] && !c ? ", " + label(state.courses[t.courseId]) : ""}: ${dayName(t.due, today)} (${daysTo(t) === 1 ? "1 day" : daysTo(t) + " days"})`).join("\n")}` : `No ${what === "quiz" ? "quizzes" : "exams"} are on your planner${c ? " for " + label(c) : ""}. If you know a date, ask me to add it.`, show: []};
    if (/\bhow many\b/.test(s)) return {answer: list.length ? `You have ${pl(list.length, what, what === "quiz" ? "quizzes" : "exams")} coming up${c ? " in " + label(c) : ""}: ${list.slice(0, 8).map(t => `${t.title} (${dayName(t.due, today)})`).join(", ")}.` : `No ${what === "quiz" ? "quizzes" : "exams"} are on your planner${c ? " for " + label(c) : ""}.`, show: []};
    if (!list.length) return {answer: `I don't see an upcoming ${what}${c ? " for " + label(c) : ""} on your planner. If you know the date, ask me to add it.`, show: []};
    if (kindW && !c && list.length) { const t = list[0], n = daysTo(t); return {answer: `${t.title} is ${dayName(t.due, today)}${t.time ? " at " + tm(t.time) : ""} (${n === 0 ? "today" : n === 1 ? "tomorrow" : n + " days from now"}).`, show: [{kind: "task", id: t.id}]}; }
    const t = list[0], days = Math.round((new Date(t.due + "T12:00:00") - new Date(today + "T12:00:00")) / 864e5), co = state.courses[t.courseId];
    return {answer: `Your next ${what}${c ? "" : co ? " is " + label(co) + "'s" : ""}${c ? " in " + label(c) + " is" : ""} ${t.title}, ${dayName(t.due, today)}${t.time ? " at " + tm(t.time) : ""}: ${days === 0 ? "that's today" : days === 1 ? "that's tomorrow" : `${days} days from now`}.`, show: [{kind: "task", id: t.id}]};
  }
  function counts(s, today){
    if (!/\bhow many\b|\bbusiest\b|\bworkload\b|\bheaviest\b/.test(s)) return null;
    if (/\b(cards?|flashcards?|decks?)\b/.test(s)) return null;
    const open = tasksArr().filter(t => t.status !== "done");
    if (/\bbusiest|heaviest|workload\b/.test(s)) {
      const by = {}; open.filter(t => t.due && t.due >= today && t.due <= addDays(today, 13)).forEach(t => { by[t.due] = (by[t.due] || 0) + 1; });
      const top = Object.entries(by).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      if (!top.length) return {answer: "Nothing is due in the next two weeks.", show: []};
      return {answer: `Your busiest day in the next two weeks is ${dayName(top[0][0], today)}, with ${pl(top[0][1], "thing")} due: ${open.filter(t => t.due === top[0][0]).map(t => t.title).join(", ")}.${top[1] ? ` Next busiest: ${dayName(top[1][0], today)} (${top[1][1]}).` : ""}`, show: []};
    }
    if (/\b(tasks?|assignments?|homework|things|left|to do|due|overdue)\b/.test(s)) {
      const T = window.SBTRUTH; let r = null; try { r = T && T.range ? T.range(s, today) : null; } catch (e) {}
      const c = courseIn(s), inC = t => !c || t.courseId === c.id;
      if (r) return null;   // a window ("this week", "overdue"): 98-truth.js lists them
      // "how many assignments have I finished": the finished ones, never the ones still open
      if (/\b(finished|completed|submitted|turned in|handed in|done|did i)\b/.test(s) && !/\b(left|remaining|still|not|yet|to be|to do|get|need)\b|n't\b/.test(s)) {
        const done = (() => { try { return allTasks(); } catch (e) { return tasksArr(); } })().filter(t => t.status === "done" && !t.prepFor && inC(t));
        return {answer: `You've marked ${pl(done.length, "task")} done${c ? " in " + label(c) : ""}.`, show: []};
      }
      const left = open.filter(inC), late = left.filter(t => t.due && t.due < today);
      return {answer: `You have ${pl(left.length, "open task")}${c ? " in " + label(c) : ""}${late.length ? `, ${late.length} of them overdue` : ""}.${left.length ? ` Soonest: ${left.filter(t => t.due && t.due >= today).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 3).map(t => `${t.title} (${dayName(t.due, today)})`).join(", ") || "none with a due date"}.` : ""}`, show: []};
    }
    if (/\b(courses?|classes)\b/.test(s)) { const cs = coursesArr(); return {answer: cs.length ? `You're taking ${pl(cs.length, "course")}: ${cs.map(label).join(", ")}.` : "You haven't added any courses yet.", show: []}; }
    return null;
  }
  function courseList(s){
    if (!/\bwhat (courses|classes|subjects) (am i|do i)\b|\b(list|show) (my )?(courses|classes)\b|\bwhich (courses|classes) (am i|do i)\b/.test(s)) return null;
    const cs = coursesArr(); return {answer: cs.length ? `Your courses: ${cs.map(c => label(c) + (c.name && c.code ? ` (${c.name})` : "") + (c.instructor ? `, ${c.instructor}` : "")).join("; ")}.` : "You haven't added any courses yet.", show: []};
  }

  /* ----- flashcards ----- */
  function cards(s){
    if (!/\b(cards?|flashcards?|decks?|review|study set)\b/.test(s)) return null;
    if (/\b(make|create|generate|add|build|write|quiz me|test me|delete|rename)\b/.test(s)) return null;
    const ds = decksArr(), dueOf = d => (d.cards || []).filter(c => { try { return cardDue(c); } catch (e) { return false; } }).length, newOf = d => (d.cards || []).filter(c => !c.seen).length;
    if (!ds.length) return {answer: "You don't have any flashcard decks yet. Ask me to make some from your notes.", show: []};
    if (/\bhow many\b/.test(s) && /\bdecks?\b/.test(s) && !/\bdue|review\b/.test(s)) return {answer: `You have ${pl(ds.length, "deck")} with ${ds.reduce((a, d) => a + (d.cards || []).length, 0)} cards in all.`, show: []};
    if (/\b(due|review|how many|what should i (study|review)|which deck|what deck|deck (should|to)|needs? (work|practice|review)|weakest|study next)\b/.test(s)) {
      const rows = ds.map(d => ({d, due: dueOf(d), fresh: newOf(d), weak: (d.cards || []).filter(c => c.seen && (c.wrong || 0) > (c.right || 0)).length})).filter(x => x.due || x.fresh || x.weak);
      const total = rows.reduce((a, x) => a + x.due, 0);
      if (!rows.length) return {answer: "No cards are due right now, and every card has been studied. Nice work.", show: []};
      const top = rows.slice().sort((a, b) => (b.due + b.weak) - (a.due + a.weak) || b.fresh - a.fresh)[0];
      return {answer: `${total ? `${pl(total, "card")} ${total === 1 ? "is" : "are"} due for review` : "No reviews are due"}${rows.some(x => x.fresh) ? `, plus ${rows.reduce((a, x) => a + x.fresh, 0)} new cards` : ""}. Start with ${top.d.name}${top.due ? ` (${top.due} due` : " ("}${top.weak ? `${top.due ? ", " : ""}${top.weak} you've missed more than you've got` : ""}${!top.due && !top.weak ? `${top.fresh} new` : ""}).${rows.length > 1 ? `\n${rows.filter(x => x !== top).slice(0, 5).map(x => `- ${x.d.name}: ${x.due} due${x.fresh ? `, ${x.fresh} new` : ""}`).join("\n")}` : ""}`, show: [{kind: "deck", id: top.d.id}]};
    }
    return null;
  }

  // "what's due in PSYN 2100", "what do I have left for bio": everything open for it, soonest first (a window goes to 98-truth.js)
  function dueAll(s, today){
    if (/\bnext (deadline|thing due|due date)\b|\bwhat'?s due next\b/.test(s)) { const n = tasksArr().filter(t => t.status !== "done" && t.due && t.due >= today).sort((a, b) => (a.due + (a.time || "")).localeCompare(b.due + (b.time || "")))[0], late = tasksArr().filter(t => t.status !== "done" && t.due && t.due < today);
      return {answer: n ? `Your next deadline: ${n.title}${state.courses[n.courseId] ? " (" + label(state.courses[n.courseId]) + ")" : ""}, ${dayName(n.due, today)}${n.time ? " at " + tm(n.time) : ""}.${late.length ? ` Also overdue: ${late.map(t => t.title).join(", ")}.` : ""}` : "Nothing on your planner has a due date coming up.", show: n ? [{kind: "task", id: n.id}] : []}; }
    if (!/\b(due|left|to do|todo|homework|assignments?|tasks?|work)\b/.test(s) || /\b(how many|busiest|grade|when is|when's)\b/.test(s)) return null;
    const T = window.SBTRUTH; let r = null; try { r = T && T.range ? T.range(s, today) : null; } catch (e) {} if (r) return null;
    const c = courseIn(s);
    if (!c && !/\b(have|left|still|got|need to do|do i have|remaining|outstanding|much work)\b/.test(s)) return null;
    const list = tasksArr().filter(t => t.status !== "done" && (!c || t.courseId === c.id)).sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
    if (!c) { if (!list.length) return {answer: "Nothing is left on your planner. Nice work.", show: []}; const L = window.SBLOCALANS, late = list.filter(t => t.due && t.due < today);
      return {answer: `You have ${list.length === 1 ? "1 thing" : list.length + " things"} to do${late.length ? `, ${late.length} overdue` : ""}:\n${list.slice(0, 10).map(t => "- " + (L ? L.taskLine(t).replace(/\*\*/g, "") : t.title)).join("\n")}${list.length > 10 ? `\n…and ${list.length - 10} more.` : ""}`, show: []}; }
    if (!list.length) return {answer: `Nothing is left to do for ${label(c)}.`, show: []};
    const L = window.SBLOCALANS;
    return {answer: `${list.length === 1 ? "1 thing" : list.length + " things"} left for ${label(c)}:\n${list.slice(0, 12).map(t => "- " + (L ? L.taskLine(t).replace(/\*\*/g, "") : t.title + (t.due ? ", due " + dayName(t.due, today) : ""))).join("\n")}`, show: []};
  }
  // "what did I get on psych quiz 1", "my mark on the A&P lab"
  function itemMark(s){
    if (!/\b(what did i get|did i get|my (mark|score|grade) (on|for)|how did i do on|what was my (mark|score|grade)|^\s*my (mark|score|grade) on)\b|^\s*(my )?(mark|score|grade) (on|for)\b/.test(s)) return null;
    { const mk = t => t.mark && Number(t.mark.outOf) > 0 && t.mark.got !== "" && t.mark.got != null, t = taskIn(s, (() => { try { return allTasks(); } catch (e) { return tasksArr(); } })().filter(mk)) || taskIn(s); if (t && t.mark && Number(t.mark.outOf) > 0 && t.mark.got !== "" && t.mark.got != null) { const pct = Math.round(Number(t.mark.got) / Number(t.mark.outOf) * 1000) / 10, co = state.courses[t.courseId];
        return {answer: `You got ${t.mark.got}/${t.mark.outOf} on ${t.title}${co ? " (" + label(co) + ")" : ""}: ${pct}%.`, show: [{kind: "task", id: t.id}]}; }
      if (t) return {answer: `${t.title} doesn't have a mark in Studyboard yet${t.status !== "done" && t.due && t.due >= todayISO() ? " (it hasn't happened yet)" : ""}.`, show: [{kind: "task", id: t.id}]}; }
    const qw = (s.match(/[a-z0-9&]+/g) || []).filter(w => w.length > 1 && !/^(what|did|get|got|on|for|my|mark|score|grade|how|do|the|was|in|a|an|i)$/.test(w));
    let best = null, bs = 0;
    tasksArr().filter(t => t.mark && Number(t.mark.outOf) > 0).forEach(t => { const tw = (low(t.title).match(/[a-z0-9&]+/g) || []); const hit = qw.filter(w => tw.some(x => x === w || (w.length >= 4 && x.startsWith(w)) || (x.length >= 4 && w.startsWith(x)))).length; const sc = hit / Math.max(tw.length, 1) + hit * 0.1; if (hit && sc > bs) { bs = sc; best = t; } });
    if (!best || bs < 0.5) return null;
    const m = best.mark, pct = Math.round(Number(m.got) / Number(m.outOf) * 1000) / 10, co = state.courses[best.courseId];
    return {answer: `You got ${m.got}/${m.outOf} on ${best.title}${co ? " (" + label(co) + ")" : ""}: ${pct}%.`, show: [{kind: "task", id: best.id}]};
  }
  /* ----- the phrasings a batch of real student questions showed falling to the AI, or answered as the wrong thing -----
     classes on a day ("what classes do i have today" listed what was due), the first and last class, rooms, office hours, free
     time, the next event or shift, decks, days until a named task, a named task due in a window, what to get done today, the
     to-do list, the week's schedule, exams further out than a week, and what's needed on a piece of work */
  const DN = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];
  const daysOf = m => { const d = WEEK_ORDER.filter(x => (m.days || []).includes(x)).map(x => DN[x]); return d.length > 1 ? d.slice(0, -1).join(", ") + " and " + d[d.length - 1] : d[0] || ""; };
  const meets = c => { try { return courseMeetings(c).filter(m => m && m.start); } catch (e) { return []; } };
  const toMin = t => { const m = /^(\d{1,2}):(\d\d)/.exec(t || ""); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
  const fromMin = n => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
  const cap = x => x ? x[0].toUpperCase() + x.slice(1) : x;
  const openTasks = () => tasksArr().filter(t => t.status !== "done" && !t.archived);
  const tLine = t => { const L = window.SBLOCALANS; return L ? L.taskLine(t).replace(/\*\*/g, "") : t.title + (t.due ? ", due " + t.due : ""); };
  const daysTo = (d, today) => Math.round((new Date(d + "T12:00:00") - new Date(today + "T12:00:00")) / 864e5);
  const inDays = n => n === 0 ? "today" : n === 1 ? "tomorrow" : n < 0 ? `${-n} day${n === -1 ? "" : "s"} ago` : `in ${n} days`;
  // a task the question names, by its title words, numbers included ("lab 5" is Lab 5: Special Senses, never Lab 4)
  function taskIn(s, pool, only){
    const W = x => (low(x).match(/[a-z0-9&]+/g) || []).filter(w => /^\d+$/.test(w) || (w.length > 2 && !/^(the|and|for|with|due|when|what|is|are|my|was|did|get|got|on|in|of|to|how|long|many|days|until|till|left|have|this|week|next|due|date|time|does|do|it|be|by)$/.test(w)));
    const q = W(s), qn = q.filter(w => /^\d+$/.test(w)); if (!q.length) return null;
    let best = null, bs = 0;
    // (finished work drops out of tasksArr after a while, archived; it's still what "did i finish" and "what did i get" are about)
    const all = () => { try { return allTasks(); } catch (e) { return tasksArr(); } };
    (pool || openTasks().concat(all().filter(t => t.status === "done"))).forEach(t => {
      if (only && !only(t)) return;
      const tw = W(t.title), head = W(String(t.title).split(":")[0]); if (!tw.length) return;
      const tn = tw.filter(w => /^\d+$/.test(w));
      if (qn.length && tn.length && !qn.some(n => tn.includes(n))) return;   // "lab 4" is never Lab 5
      const hit = tw.filter(w => q.includes(w)).length, headAll = head.length > 1 && head.every(w => q.includes(w));
      const sc = (headAll ? 1 : hit / tw.length) + hit * 0.05 + (t.status !== "done" ? 0.01 : 0);
      if (hit && sc > bs) { bs = sc; best = t; } });
    if (bs >= 0.6) return best;
    // one word that's in exactly one open task's title ("how long until the essay is due"): that task
    const one = q.filter(w => !/^\d+$/.test(w) && w.length > 3), hits = one.length ? (pool || openTasks()).filter(t => { const tw = W(t.title), tn = tw.filter(w => /^\d+$/.test(w)); if (qn.length && tn.length && !qn.some(n => tn.includes(n))) return false; return one.every(w => tw.includes(w) || tw.some(x => x.length > 4 && (x.startsWith(w) || w.startsWith(x)))); }) : [];
    return hits.length === 1 && one.length <= 2 ? hits[0] : null;
  }
  // free stretches of an hour or more on a day, between from and to (minutes), around classes and events
  function freeOn(day, from, to, today){
    const busy = occsOn(day, day).filter(o => !o.allDay && o.start).map(o => [toMin(o.start), toMin(o.end) || toMin(o.start) + 60]).sort((a, b) => a[0] - b[0]);
    if (day === today) { const n = toMin(nowHM()); from = Math.max(from, Math.ceil(n / 15) * 15); }
    const out = []; let at = from;
    busy.forEach(([a, b]) => { if (a - at >= 60 && a > from) out.push([at, Math.min(a, to)]); at = Math.max(at, b); });
    if (to - at >= 60) out.push([at, to]);
    return out.filter(([a, b]) => b - a >= 60);
  }
  const span = ([a, b]) => `${tm(fromMin(a))}–${tm(fromMin(b))}`;
  function extra(s, today){
    const c = courseIn(s), day = dayIn(s, today), dN = day ? dayName(day, today) : "";
    const CLASSW = /\b(class|classes|lectures?|labs?|seminars?|tutorials?)\b/;
    // "what classes do i have today", "do i have class on friday", "how many classes do i have tomorrow", "first class tomorrow",
    // "when am i done with class today", "last class today": the class times that day, never the day's tasks
    if (CLASSW.test(s) && !/\bafter class\b/.test(s) && !/\b(due|exams?|quiz|tests?|assignments?|homework|report|write|grade|marks?|office)\b/.test(s) && !/\b(next|taking|am i in|enrolled|which (classes|courses) am)\b/.test(s)
      && (day || /\b(done with|last|first|start)\b/.test(s)) && /\b(what|which|do i|have|how many|first|last|done|start|any|is there|are there)\b/.test(s)
      || (c && day && /^\s*(do i have|is there|have i got|got)\b/.test(s) && !/\b(due|exams?|quiz|tests?|assignments?|homework|anything|grade|marks?)\b/.test(s))) {
      const d = day || today, nm = dayName(d, today), kind = (s.match(/\b(lab|lecture|seminar|tutorial)s?\b/) || [])[1]; let list = occsOn(d, d).filter(o => o.type === "meet" && !/office/i.test(o.label || "") && (!c || o.id === c.id));
      if (kind && list.some(o => new RegExp(kind, "i").test(o.label || ""))) list = list.filter(o => new RegExp(kind, "i").test(o.label || ""));
      const other = occsOn(d, d).filter(o => o.type === "event");
      if (!list.length) return {answer: `You don't have any ${c ? label(c) + " " : ""}classes ${nm}.${other.length ? ` On your calendar: ${other.map(o => occLine(o, today, false)).join("; ")}.` : ""}`, show: []};
      if (/\bfirst\b|\bstart\b/.test(s)) return {answer: `Your first class ${nm}: ${occLine(list[0], today, false)}.`, show: []};
      if (/\b(last|done with|finish|over)\b/.test(s)) { const L1 = list[list.length - 1]; return {answer: `Your last class ${nm} is ${L1.title}${L1.label ? " " + L1.label.toLowerCase() : ""}, ending at ${tm(L1.end)}${L1.where ? ` (${L1.where})` : ""}.`, show: []}; }
      return {answer: `${list.length === 1 ? (kind ? "1 " + kind : "1 class") : list.length + (kind ? " " + kind + "s" : " classes")} ${nm}:\n${list.map(o => "- " + occLine(o, today, false)).join("\n")}`, show: []};
    }
    // "when are office hours for bio", "dr raman's office hours"
    if (/\boffice hours?\b/.test(s)) {
      const cs = c ? [c] : coursesArr().filter(x => x.instructor && (low(x.instructor).match(/[a-z]+/g) || []).some(w => w.length > 2 && s.includes(w)));
      if (cs.length === 1) { const ms = meets(cs[0]).filter(m => /office/i.test(m.kind || "")); return {answer: ms.length ? `${label(cs[0])} office hours${cs[0].instructor ? ` (${cs[0].instructor})` : ""}: ${ms.map(m => `${daysOf(m)}, ${tm(m.start)}–${tm(m.end)}${m.where ? `, ${m.where}` : ""}`).join("; ")}.` : `${label(cs[0])} doesn't have office hours in Studyboard yet. Add them to the course (Courses, then the course, then Edit) and I'll know.`, show: []}; }
    }
    // "what room is english in", "what room is my calc class", "where does psych meet"
    if (c && /\b(what|which) (room|building)\b|\bwhere (does|do) .{0,30}\bmeet\b/.test(s)) {
      const ms = meets(c).filter(m => !/office/i.test(m.kind || ""));
      if (!ms.length) return {answer: `${label(c)} doesn't have class times or rooms in Studyboard yet.`, show: []};
      return {answer: ms.length === 1 ? `${label(c)} ${(ms[0].kind || "class").toLowerCase()} is in ${ms[0].where || "a room Studyboard doesn't know yet"} (${daysOf(ms[0])}, ${tm(ms[0].start)}–${tm(ms[0].end)}).` : `${label(c)}:\n${ms.map(m => `- ${m.kind || "Class"}: ${m.where || "no room set"} (${daysOf(m)}, ${tm(m.start)}–${tm(m.end)})`).join("\n")}`, show: []};
    }
    // "what's my next event", "when do i work next", "next shift"
    if (/\bnext (event|shift|appointment)\b|\bwhen do i (work|have work)( next)?\b|\bwhen'?s? (my )?next (shift|work)\b|\bwhen (is|do i have) work\b/.test(s)) {
      const job = /\b(work|shift)\b/.test(s), up = occsOn(today, addDays(today, 60)).filter(o => o.type === "event" && (o.date > today || (o.end || o.start || "") > nowHM()) && (!job || /\b(shift|work|job)\b/i.test(o.title)));
      if (/\bappointment\b/.test(s)) { const ap = up.filter(o => /\b(appointment|appt|dentist|doctor|dr\.?|clinic|therap|advis|meeting)\b/i.test(o.title)); if (ap.length) up.splice(0, up.length, ...ap); }
      if (!up.length) return {answer: job ? "I don't see a work shift on your calendar in the next two months." : "Nothing is on your calendar in the next two months.", show: []};
      return {answer: `Your next ${job ? "shift" : /\bappointment\b/.test(s) ? "appointment" : "event"}: ${up[0].title}, ${dayName(up[0].date, today)}${up[0].allDay ? "" : `, ${tm(up[0].start)}–${tm(up[0].end)}`}${up[0].where ? `, at ${up[0].where}` : ""}.`, show: up[0].id ? [{kind: "event", id: up[0].id}] : []};
    }
    // "what events do i have this week": the calendar's events, not what's due
    if (/\bevents?\b/.test(s) && /\b(my|i|do i have|this week|today|tomorrow|tonight|weekend|next week|on my calendar)\b/.test(s) && !/\b(add|create|make|led|caused?|history|historical)\b/.test(s)) {
      const T = window.SBTRUTH; let r = null; try { r = T && T.range ? T.range(s, today) : null; } catch (e) {}
      r = r && r.label !== "overdue" ? r : {from: today, to: addDays(today, 6), label: "in the next 7 days"};
      const E = occsOn(r.from, r.to).filter(o => o.type === "event");
      return {answer: E.length ? `${pl(E.length, "event")} ${r.label}:\n${E.map(o => "- " + occLine(o, today, true)).join("\n")}` : `No events on your calendar ${r.label}.`, show: []};
    }
    // "when is my next free day", "when do i have time to study", "what time do i have free tomorrow", "am i free tonight"
    if (/\bnext free day\b|\bday off\b/.test(s)) {
      for (let i = 1; i <= 21; i++) { const d = addDays(today, i); if (!occsOn(d, d).filter(o => !o.allDay || o.type === "event").length) { const due = openTasks().filter(t => t.due === d); return {answer: `Your next day with no classes or events is ${dayName(d, today)}${due.length ? ` (though ${due.map(t => t.title).join(", ")} ${due.length === 1 ? "is" : "are"} due)` : ""}.`, show: []}; } }
      return {answer: "You don't have a day with no classes or events in the next three weeks.", show: []};
    }
    if (/\b(free time|time to study|time free|have free|am i free|when (am i|i'?m) free|free (tonight|today|tomorrow|this))\b|\bwhat time do i have\b|\bwhen can i (study|work on|do|fit in|get to)\b/.test(s) && !/\bhow much\b/.test(s)) {
      const tonight = /\btonight\b|\bthis evening\b/.test(s), aft = /\bafternoon\b/.test(s), morn = /\bmorning\b/.test(s);
      const from = tonight ? 17 * 60 : aft ? 12 * 60 : 8 * 60, to = tonight ? 23 * 60 : aft ? 17 * 60 : morn ? 12 * 60 : 22 * 60;
      const wkd = /\bweekend\b/.test(s) ? (() => { const d0 = new Date(today + "T12:00:00").getDay(), sat = addDays(today, (6 - d0 + 7) % 7); return d0 === 0 ? [today] : [sat, addDays(sat, 1)]; })() : null;
      const ds = day ? [day] : wkd || [today, addDays(today, 1), addDays(today, 2)];
      const rows = ds.map(d => ({d, f: freeOn(d, from, to, today)})).filter(x => x.f.length);
      const when = tonight ? "tonight" : (day ? dN : wkd ? "this weekend" : "in the next few days") + (aft ? " afternoon" : morn ? " morning" : "");
      if (!rows.length) return {answer: `You don't have an hour free ${when}${day ? "" : ""}: your classes and events fill it.`, show: []};
      const dueSoon = openTasks().filter(t => t.due && t.due >= today && t.due <= addDays(today, 2)).sort((a, b) => a.due.localeCompare(b.due));
      return {answer: `${day || tonight ? `Free ${when}` : wkd ? "Free this weekend" : "Free time in the next few days"}:\n${rows.map(x => `- ${day || tonight ? "" : cap(dayName(x.d, today)) + ": "}${x.f.map(span).join(", ")}`).join("\n")}${dueSoon.length ? `\nDue soon: ${dueSoon.slice(0, 3).map(t => `${t.title} (${dayName(t.due, today)})`).join(", ")}.` : ""}`, show: []};
    }
    // decks: "what decks do i have", "how many flashcards do i have"
    if (/\b(what|which|list|show|how many)\b.*\b(decks?|flash ?cards?|cards)\b/.test(s) && !/\b(due|review|study|make|create|weak|needs?)\b/.test(s)) {
      const ds = decksArr(); if (!ds.length) return {answer: "You don't have any flashcard decks yet. Ask me to make some from your notes.", show: []};
      const n = ds.reduce((a, d) => a + (d.cards || []).length, 0);
      return {answer: `You have ${pl(ds.length, "deck")} with ${pl(n, "card")} in all:\n${ds.map(d => `- ${d.name}: ${pl((d.cards || []).length, "card")}`).join("\n")}`, show: []};
    }
    // "how long do i have until the essay is due", "how many days until lab 5 is due", "is the psych journal due this week"
    { const t = /\b(how (long|many days|much time)|days (until|till|left)|is .{2,60} due|when'?s .{2,60} due|when is .{2,60} due)\b/.test(s) && (!/\b(exams?|midterms?|finals?|quiz(zes)?|tests?)\b/.test(s) || /\bhow (much time|long|many days)\b|\bdays (until|till|left)\b/.test(s)) ? taskIn(s, null, t => !t.prepFor) || taskIn(s) : null;
      if (t && t.due) {
        const n = daysTo(t.due, today), co = state.courses[t.courseId], when = `${dayName(t.due, today)}${t.time ? " at " + tm(t.time) : ""}`, isEx = !!examKind(t);
        if (t.status === "done") return {answer: `${t.title} is already done (it was due ${when}).`, show: [{kind: "task", id: t.id}]};
        if (/^\s*is\b/.test(s)) { const T = window.SBTRUTH; let r = null; try { r = T && T.range ? T.range(s, today) : null; } catch (e) {}
          if (r && r.label !== "overdue") return {answer: t.due >= r.from && t.due <= r.to ? `Yes: ${t.title}${co ? ` (${label(co)})` : ""} is due ${when}.` : `No: ${t.title} is due ${when}${n < 0 ? ", and it's overdue" : ""}.`, show: [{kind: "task", id: t.id}]}; }
        return {answer: `${t.title}${co ? ` (${label(co)})` : ""} is ${isEx ? "" : "due "}${when}: ${n < 0 ? `it's overdue by ${pl(-n, "day")}` : n <= 1 ? "" : `${n} days from now`}.`.replace(/: \.$/, "."), show: [{kind: "task", id: t.id}]};
      } }
    // "what's due soonest", "what's due first", "when is my next assignment due"
    if (/\bwhat'?s due (soonest|first|next)\b|\bwhat is due (soonest|first|next)\b|\bwhen is my next (assignment|task|thing|deadline)( due)?\b|\bnext (assignment|task) due\b/.test(s)) {
      const kind = /\bassignment\b/.test(s) ? t => !t.prepFor && !examKind(t) && !(t.type === "Study" && /\b(exam|midterm|final|test|quiz)/i.test(t.title || "")) : () => true;
      const L1 = openTasks().filter(t => t.due && t.due >= today && kind(t) && (!c || t.courseId === c.id)).sort((a, b) => (a.due + (a.time || "")).localeCompare(b.due + (b.time || ""))), late = openTasks().filter(t => t.due && t.due < today && (!c || t.courseId === c.id));
      if (!L1.length) return {answer: `Nothing${c ? " for " + label(c) : ""} is coming up.${late.length ? ` Overdue: ${late.map(t => t.title).join(", ")}.` : ""}`, show: []};
      const n = L1[0], co = state.courses[n.courseId];
      return {answer: `Your next deadline: ${n.title}${co ? " (" + label(co) + ")" : ""}, ${dayName(n.due, today)}${n.time ? " at " + tm(n.time) : ""}.${late.length ? ` Also overdue: ${late.map(t => t.title).join(", ")}.` : ""}`, show: [{kind: "task", id: n.id}]};
    }
    // "what do i need to get done today", "what should i get done today": overdue, then due today, then in progress
    if (/\b(need to|should i|have to|gotta|must i) (get )?(done|finish|do|complete|get through)\b.*\b(today|tonight)\b|\bget done (today|tonight)\b/.test(s)) {
      const late = openTasks().filter(t => t.due && t.due < today), td = openTasks().filter(t => t.due === today), dg = openTasks().filter(t => t.status === "doing" && t.due !== today && !(t.due && t.due < today));
      if (!late.length && !td.length && !dg.length) { const nx = openTasks().filter(t => t.due && t.due > today).sort((a, b) => a.due.localeCompare(b.due))[0]; return {answer: `Nothing is due today or overdue.${nx ? ` Next up: ${nx.title}, ${dayName(nx.due, today)}.` : ""}`, show: []}; }
      return {answer: [td.length ? `Due today:\n${td.map(t => "- " + tLine(t)).join("\n")}` : "", late.length ? `Overdue:\n${late.map(t => "- " + tLine(t)).join("\n")}` : "", dg.length ? `In progress:\n${dg.map(t => "- " + tLine(t)).join("\n")}` : ""].filter(Boolean).join("\n\n"), show: []};
    }
    // "list my assignments", "show me my tasks", "what's on my to do list", "what do i have for english"
    if (/\b(list|show me|show) (all )?(my )?(assignments|tasks|homework|to[- ]?dos?)\b|\b(what'?s|what is) on my to[- ]?do( list)?\b|\bmy to[- ]?do list\b/.test(s) || (c && /\bwhat do i have (for|in)\b/.test(s) && !day)) {
      const list = openTasks().filter(t => !c || t.courseId === c.id).sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
      if (!list.length) return {answer: c ? `Nothing is left to do for ${label(c)}.` : "Nothing is left on your planner. Nice work.", show: []};
      const late = list.filter(t => t.due && t.due < today);
      return {answer: `${c ? `${pl(list.length, "thing")} left for ${label(c)}` : `You have ${pl(list.length, "thing")} to do`}${late.length ? `, ${late.length} overdue` : ""}:\n${list.slice(0, 12).map(t => "- " + tLine(t)).join("\n")}${list.length > 12 ? `\n…and ${list.length - 12} more.` : ""}`, show: []};
    }
    // "what exams do i have coming up", "any exams this week" (none this week: when the next one is), "when are my finals"
    if (/\b(exams?|tests?|midterms?|finals?)\b/.test(s) && !/\b(study|prepare|prep|grade|mark|score|got|need)\b|\bhow (much time|long|many days)\b/.test(s)) {
      const fin = /\bfinals?\b/.test(s) ? /final/i : /\bmidterms?\b/.test(s) ? /midterm/i : null;
      const ex = openTasks().filter(t => t.due && t.due >= today && isExam(t) && (!fin || fin.test(t.title + " " + (t.type || ""))) && (!c || t.courseId === c.id)).sort((a, b) => a.due.localeCompare(b.due));
      const what = fin ? (/final/.test(String(fin)) ? "final" : "midterm") : "exam", whats = what + "s";
      const lines = ex.map(t => `- ${t.title}${state.courses[t.courseId] ? ", " + label(state.courses[t.courseId]) : ""}: ${dayName(t.due, today)}${t.time ? " at " + tm(t.time) : ""} (${inDays(daysTo(t.due, today))})`);
      if (/\b(coming up|upcoming|do i have|what (exams|tests|finals|midterms))\b/.test(s) && !/\b(this|next) week\b|\btoday|tomorrow\b/.test(s)) return {answer: ex.length ? `${pl(ex.length, what)} coming up${c ? " in " + label(c) : ""}:\n${lines.join("\n")}` : `I don't see any ${whats} on your planner${c ? " for " + label(c) : ""}. If you know the dates, ask me to add them.`, show: []};
      if (/\b(this|next) week\b/.test(s) && /\b(any|do i have|what|which)\b/.test(s)) { const T = window.SBTRUTH; let r = null; try { r = T.range(s, today); } catch (e) {} if (r) { const inW = ex.filter(t => t.due >= r.from && t.due <= r.to);
        if (inW.length) return {answer: `${pl(inW.length, what)} ${r.label}:\n${lines.filter((x, i) => inW.includes(ex[i])).join("\n")}`, show: []};
        return {answer: `No ${whats} ${r.label}.${ex.length ? ` Your next one is ${ex[0].title}, ${dayName(ex[0].due, today)} (${inDays(daysTo(ex[0].due, today))}).` : ""}`, show: []}; } }
      if (fin && /\b(when|what day)\b/.test(s) && /\b(finals|midterms|are)\b/.test(s)) return {answer: ex.length ? `Your ${whats}:\n${lines.join("\n")}` : `I don't see any ${whats} on your planner yet.`, show: []};
    }
    // "what's my schedule this week", "what does tomorrow look like", "what's coming up (this week)", "how busy is my week",
    // "what do i have on thursday", "do i have anything tonight", "anything after class today": the day or week, classes and events and what's due
    { const wk = /\b(this|next) week\b|\bmy week\b|\bthe week\b/.test(s) && !day, wke = /\bweekend\b/.test(s) && !day;
      const ask = /\bschedule\b|\bwhat does .{0,20}\blook like\b|\bwhat'?s coming up\b|^\s*coming up\b|\banything coming up\b|\bhow busy\b|\bwhat do i have (on|for|this|next|today|tomorrow|tonight)\b|\bdo i have anything\b|\banything (on|for) (today|tonight|tomorrow)\b|\bwhat do i have\b.*\b(today|tonight|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/.test(s);
      if ((ask || (wke && /\b(what'?s|whats|what is|anything|do i have|on)\b/.test(s))) && !c && !/\b(due|exams?|quiz|tests?|grades?|class(es)?|lectures?)\b/.test(s.replace(/\bafter class\b/, "")) && (wk || wke || day || /\b(coming up|how busy|look like)\b/.test(s))) {
        const sat = (() => { const d0 = new Date(today + "T12:00:00").getDay(); return d0 === 0 ? addDays(today, -1) : addDays(today, (6 - d0 + 7) % 7); })();
        const from = wke ? (sat < today ? today : sat) : wk ? (/\bnext week\b/.test(s) ? (() => { const d0 = new Date(today + "T12:00:00").getDay(); return addDays(today, 7 - d0 + 1 > 7 ? 1 : 7 - d0 + 1); })() : today) : (day || today);
        const to = wke ? addDays(sat, 1) : wk || /\bcoming up\b/.test(s) && !day ? addDays(from, 6) : from;
        const eve = /\btonight\b|\bafter class\b|\bthis evening\b/.test(s), afterC = /\bafter class\b/.test(s);
        let occ = occsOn(from, to); const due = openTasks().filter(t => t.due && t.due >= from && t.due <= to);
        if (eve) { const lastEnd = afterC ? occ.filter(o => o.type === "meet").reduce((m, o) => (o.end || "") > m ? o.end : m, "") : "17:00"; occ = occ.filter(o => (o.start || "") >= (lastEnd || "17:00") || o.type === "event" && (o.end || "") > (lastEnd || "17:00")); }
        const lines = []; for (let d = from; d <= to; d = addDays(d, 1)) { const o = occ.filter(x => x.date === d), t = due.filter(x => x.due === d);
          if (o.length || t.length) lines.push(`${eve && !afterC && d === today ? "Tonight" : cap(dayName(d, today)) + (eve ? (afterC ? " after class" : " evening") : "")}:${o.length ? "\n" + o.map(x => "- " + occLine(x, today, false)).join("\n") : ""}${t.length ? `\n- Due: ${t.map(x => x.title + (x.time ? " at " + tm(x.time) : "")).join(", ")}` : ""}`); }
        const scope = wke ? "this weekend" : wk || from !== to ? (/\bnext week\b/.test(s) ? "next week" : "in the next 7 days") : dayName(from, today) + (eve ? (afterC ? " after class" : " tonight").replace("today tonight", "tonight") : "");
        if (!lines.length) return {answer: eve ? `Nothing ${afterC ? "after class today" : "tonight"}: you're free.${due.length ? ` (${due.map(t => t.title).join(", ")} ${due.length === 1 ? "is" : "are"} due today.)` : ""}` : `Nothing is scheduled ${scope}, and nothing is due.`, show: []};
        const busy = /\bhow busy\b/.test(s) ? `${pl(occ.filter(o => o.type === "meet").length, "class", "classes")}, ${pl(occ.filter(o => o.type === "event").length, "event")} and ${pl(due.length, "thing")} due ${scope}.\n\n` : "";
        return {answer: busy + lines.join("\n\n"), show: []};
      } }
    // "what's my class schedule", "my timetable": every course's weekly class times
    if (/\b(class|course|weekly) schedule\b|\b(my )?timetable\b|\bwhen are (all )?my classes\b/.test(s) && !day && !c) {
      const rows = coursesArr().filter(x => !x.archived).map(x => ({x, ms: meets(x).filter(m => !/office/i.test(m.kind || ""))})).filter(r => r.ms.length);
      if (!rows.length) return {answer: "Your courses don't have class times in Studyboard yet. Add them to each course (Courses, then the course, then Edit) and I'll know.", show: []};
      return {answer: `Your classes each week:\n${rows.map(r => r.ms.map(m => `- ${label(r.x)} ${(m.kind || "class").toLowerCase()}: ${daysOf(m)}, ${tm(m.start)}–${tm(m.end)}${m.where ? `, ${m.where}` : ""}`).join("\n")).join("\n")}`, show: []};
    }
    // "what's next on my calendar", "what's my next thing": the next class or event, and the next deadline
    if (/\bnext (on|in) my (calendar|schedule)\b|\bwhat'?s my next thing\b|\bnext thing on my (calendar|schedule)\b/.test(s)) {
      const o = occsOn(today, addDays(today, 21)).find(x => (x.date > today || (x.end || x.start || "") > nowHM()) && !/office/i.test(x.label || "")), n = openTasks().filter(t => t.due && t.due >= today).sort((a, b) => (a.due + (a.time || "")).localeCompare(b.due + (b.time || "")))[0];
      if (!o && !n) return {answer: "Nothing is on your calendar or due in the next three weeks.", show: []};
      return {answer: `${o ? `Next on your calendar: ${occLine(o, today, true)}.` : "Nothing is on your calendar in the next three weeks."}${n ? ` Next deadline: ${n.title}, ${dayName(n.due, today)}${n.time ? " at " + tm(n.time) : ""}.` : ""}`, show: []};
    }
    // "what do i have after my shift", "anything after work": that day, after the shift ends
    if (/\bafter (my )?(shift|work)\b/.test(s)) {
      const sh = occsOn(today, addDays(today, 14)).find(o => o.type === "event" && /\b(shift|work|job)\b/i.test(o.title) && (o.date > today || (o.end || "") > nowHM()));
      if (!sh) return {answer: "I don't see a work shift on your calendar in the next two weeks.", show: []};
      const later = occsOn(sh.date, sh.date).filter(o => (o.start || "") >= (sh.end || "")), due = openTasks().filter(t => t.due === sh.date && (!t.time || t.time >= (sh.end || "")));
      return {answer: `Your shift ${dayName(sh.date, today)} ends at ${tm(sh.end)}. ${later.length || due.length ? `After it:${later.length ? "\n" + later.map(o => "- " + occLine(o, today, false)).join("\n") : ""}${due.length ? `\n- Due: ${due.map(t => t.title + (t.time ? " at " + tm(t.time) : "")).join(", ")}` : ""}` : "Nothing is scheduled after it."}`, show: []};
    }
    // "did i finish problem set 6", "have i done the personal narrative", "did i submit lab 4"
    if (/^\s*(did i|have i|i already|is)\s+(already\s+)?(finish(ed)?|do|done|complete[d]?|submit(ted)?|hand(ed)? in|turn(ed)? in)\b/.test(s)) {
      const t = taskIn(s); if (t) return {answer: t.status === "done" ? `Yes, ${t.title} is marked done${t.mark && Number(t.mark.outOf) > 0 ? ` (you got ${t.mark.got}/${t.mark.outOf})` : ""}.` : `Not yet: ${t.title} isn't marked done${t.due ? `. It's due ${dayName(t.due, today)}${t.time ? " at " + tm(t.time) : ""}${t.due < today ? ", so it's overdue" : ""}` : ""}.`, show: [{kind: "task", id: t.id}]};
    }
    // "when's lab 5", "when is the research paper outline": a task named with no other word for it
    if (/^\s*when(?:'?s| is| was)\s+(?:the |my )?\S/.test(s) && !/\b(next|class|lecture|office|meet|study group|shift|appointment|today|tomorrow|exams?|midterms?|finals?|tests?|quiz(zes)?)\b/.test(s) && !dayIn(s, today)) {
      const t = taskIn(s); if (t && t.due && (/\d/.test(s) || s.split(/\s+/).length >= 4)) { const n = daysTo(t.due, today), co = state.courses[t.courseId];
        return {answer: `${t.title}${co ? ` (${label(co)})` : ""} is due ${dayName(t.due, today)}${t.time ? " at " + tm(t.time) : ""}${t.status === "done" ? " (already done)" : n < 0 ? `: it's overdue by ${pl(-n, "day")}` : n > 1 ? `: ${n} days from now` : ""}.`, show: [{kind: "task", id: t.id}]}; }
    }
    // "do i have an a in calc", "am i getting a b in psych"
    { const m = /^\s*(?:do i have|am i getting|am i at|is my grade)\s+(?:an?\s+)?([abcdf][+-]?)(?:\s+(?:in|for)\s+(.+))?$/.exec(s);
      if (m && (c || m[2])) { const rows = gradeRows(), cc = c, r = cc && rows.find(x => [cc.code, cc.name].filter(Boolean).some(y => low(x.code).includes(low(y)) || low(y).includes(low(x.code))));
        if (cc && (!r || r.cur == null)) return {answer: `${label(cc)} doesn't have any marks in Studyboard yet.`, show: []};
        if (r) { const want = m[1].toUpperCase(), got = String(r.letter || "").toUpperCase(), yes = got && got[0] === want[0] && (want.length === 1 || got === want);
          return {answer: `${yes ? "Yes" : got ? "No" : "Here's where it stands"}: ${label(cc)} is at ${r.cur}%${r.letter ? ` (${r.letter})` : ""} so far.`, show: []}; } } }
    // "what essays do i have", "what readings do i have", "any labs left": that kind of task
    { const km = /\bwhat (essays?|readings?|labs?|papers?|projects?|quizzes|quiz|presentations?|problem sets?) (do i have|are (left|due|coming up)|have i got)\b|\b(any|my) (essays?|readings?|papers?|projects?|problem sets?) (left|to do|due)\b/.exec(s);
      if (km) { const k = (km[1] || km[4]).replace(/s$/, "").replace(/zze$/, "z").replace(/quizze/, "quiz"), re = k === "lab" ? null : new RegExp(k.replace(/ /g, "\\s*"), "i");
        const list = openTasks().filter(t => (re ? re.test((t.type || "") + " " + t.title) : /\blab\b/i.test(t.type || "") || /^lab\b/i.test(t.title)) && (!c || t.courseId === c.id)).sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
        const kn = k === "quiz" ? "quizzes" : k + "s";
        return {answer: list.length ? `${list.length === 1 ? "1 " + k : list.length + " " + kn} to do${c ? " for " + label(c) : ""}:\n${list.map(t => "- " + tLine(t)).join("\n")}` : `No ${kn} left to do${c ? " for " + label(c) : ""}.`, show: []}; } }
    // what's needed: "what do i need on the final to pass", "what do i need to get an a in psych", "what grade do i need on midterm 2"
    if (/\bwhat (grade |mark |score |percent(age)? )?do i need\b|\bhow (much|well) do i need\b|\bneed to (get|score|make) (an? |a )?\b/.test(s) && /\b(pass|grade|final|exam|midterm|quiz|test|an? [abcd][+-]?\b|get an?|score|mark)\b/.test(s)) {
      let t = taskIn(s); if (!t) { const kw = (s.match(/\b(final|midterm)\b/) || [])[1]; const ks = kw ? openTasks().filter(x => new RegExp(kw, "i").test(x.title + " " + (x.type || ""))) : []; if (ks.length === 1) t = ks[0]; }
      const cc = c || (t && state.courses[t.courseId]) || null;
      const G = window.SBGRADES; let rows = []; try { rows = G && G.siri ? G.siri() : []; } catch (e) {}
      const r = cc ? rows.find(x => x.courseId === cc.id) : rows.length === 1 ? rows[0] : null;
      if (!r) return {answer: cc ? `${label(cc)} doesn't have marks in Studyboard yet, so I can't work out what you need. Add your marks and the grade weights (Grades, then the course) and I'll know.` : "Which course? Ask it with the course, like \"what do I need in psych to get a B\".", show: []};
      const ln = r.line, has = /For each letter/.test(ln), cur = (ln.match(/current ([\d.]+%)( \([^)]+\))?/) || []);
      if (!has) return {answer: `${label(cc)} is at ${cur[1] || "no mark yet"}${cur[2] || ""} so far. ${/Unweighted|Add weights/i.test(ln) ? "Studyboard doesn't have this course's grade weights yet, so it can't work out what you need on the rest. Add them (Grades, then the course) and I'll know." : "There's nothing left to mark in it, so your grade is what it is now."}`, show: []};
      return {answer: `${label(cc)}: ${cur[1]}${cur[2] || ""} so far.${t && t.status !== "done" ? ` (${t.title} is part of what's left.)` : ""}\n${ln.slice(ln.indexOf("For each letter")).replace(/^For each letter, on the remaining ([^:]+): /, "What you need on the remaining $1:\n- ").replace(/; /g, "\n- ").replace(/\.$/, "")}`, show: []};
    }
    return null;
  }
  function answer(q){
    const s = low(q).replace(/[?!.]+$/, "").replace(/\s+/g, " ").trim(), today = todayISO();
    if (!s || s.length > 200) return null;
    if (/^\s*(what|who) (is|are|was|were) (a|an)\b/.test(s) && !/\b(my|i|me|due|next)\b/.test(s)) return null;
    // "when do I have lab", "what time is lecture": the class schedule first (not a task that happens to say "Lab")
    const classFirst = /\b(when|what time|where|what day)\b/.test(s) && /\b(do i have|is|are)\b/.test(s) && /\b(labs?|lectures?|class(es)?|seminars?|tutorials?|discussions?|recitations?|office hours)\b/.test(s) && !/\b(due|report|quiz|exam|test|assignment|paper|essay)\b/.test(s);
    for (const f of classFirst ? [extra, classes, itemMark, teacher, eventNamed, grades, exams, agenda, counts, courseList, cards, dueAll] : [extra, itemMark, teacher, eventNamed, grades, exams, agenda, classes, counts, courseList, cards, dueAll]) { try { const r = f(s, today); if (r) return r; } catch (e) { console.warn("facts", f.name, e); } }
    return null;
  }
  return {answer, isExam, gradeRows, mark: s => itemMark(low(s).replace(/[?!.]+$/, ""))};
})();
