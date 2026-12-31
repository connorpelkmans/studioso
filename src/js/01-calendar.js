/* ===== module: 01-calendar.js: the app's core, calendar events, .ics import, daily quote, weekly schedule ===== */
/* Calendar events */
const eventsArr = () => Object.values(state.events || {});
const minToT = m => pad(Math.floor(m / 60)) + ":" + pad(m % 60);
const tToMin = t => { const [h, m] = String(t || "0:0").split(":").map(Number); return h * 60 + (m || 0); };
const EV_LABEL_CLASS = {Lecture: "k-lecture", Lab: "k-lab", Discussion: "k-discussion", Tutorial: "k-discussion", "Office Hours": "k-officehours"};
// Class times that are a discussion or tutorial, whatever the school calls them: they share a look on the week, a row in its legend and an icon on the month
const DISC_KIND = /discuss|tutorial|seminar|recitation|workshop/i;
const wkDiff = (a, b) => Math.round((parse(mondayOf(a)) - parse(mondayOf(b))) / 6048e5);
// Every class meeting and event that lands between from and to (inclusive).
// The classes and events depend only on the courses, the events and the school's days off, and every change to one of those
// replaces it, so each stretch of days is worked out once and kept until one changes (Today's Plan asks for the same days
// dozens of times per redraw). Each call still gets its own copies, as before; your availability is added fresh every time.
let OCC_MEMO = {refs: [], sc: null, z: "", m: new Map()};
function schOccurrences(from, to){
  const refs = coursesArr().concat(eventsArr()), sc = schoolCfg(), z = schoolZone(), M = OCC_MEMO;
  if (M.sc !== sc || M.z !== z || M.refs.length !== refs.length || refs.some((r, i) => r !== M.refs[i])) OCC_MEMO = {refs, sc, z, m: new Map()};
  const key = from + "|" + to;
  let base = OCC_MEMO.m.get(key);
  if (!base) { base = schOccurrencesNow(from, to, sc); if (OCC_MEMO.m.size > 400) OCC_MEMO.m.clear(); OCC_MEMO.m.set(key, base); }
  const out = base.map(o => Object.assign({}, o));
  try { availOccs(from, to).forEach(o => out.push(o)); } catch(e) {}
  return out;
}
function schOccurrencesNow(from, to, sc){
  const out = [], lo = addDays(from, -7), hi = addDays(to, 7), inRange = d => d >= from && d <= to;
  const SS = window.SBSCHOOL;
  // The days, outside those a week either side, whose class or event was moved into this range (one made up two weeks later)
  const farDays = mv => [...new Set(Object.keys(mv || {}).filter(k => { const v = mv[k], d = k.slice(0, 10); return v && isDate(v.date) && inRange(v.date) && isDate(d) && (d < lo || d > hi); }).map(k => k.slice(0, 10)))];
  const near = []; for (let d = lo; d <= hi; d = addDays(d, 1)) near.push(d);
  coursesArr().forEach(c => { const cd = c.classDates || {}, cFrom = isDate(cd.from) ? cd.from : "", cUntil = isDate(cd.until) ? cd.until : "", far = farDays(c.meetMoves); courseMeetings(c).forEach(m => {
    for (const d of far.length ? near.concat(far) : near) {
      // no class before the First Class or after the Last Class you set in Term Dates (finals week and the break stay clear)
      if ((cFrom && d < cFrom) || (cUntil && d > cUntil)) continue;
      // no class on a day off; a rotating class time meets on its cycle days
      if (SS ? !SS.meets(sc, m, d) : !(m.days || []).includes(parse(d).getDay())) continue;
      const key = `${d}|${m.start}|${m.kind}`, mv = (c.meetMoves || {})[key];
      const o = {type: "meet", id: c.id, key, c, m, orig: d, date: d, start: m.start, end: m.end, moved: false, skipped: false, color: c.color, title: courseLabel(c), label: m.kind, where: m.where || "", cls: "k-" + m.kind.replace(/\s/g, "").toLowerCase() + (DISC_KIND.test(m.kind) ? " k-discussion" : "")};
      if (mv) { if (mv.skip) o.skipped = true; else Object.assign(o, {date: mv.date || d, start: mv.start || m.start, end: mv.end || m.end, moved: true}); }
      if (inRange(o.date)) out.push(o);
    }
  }); });
  eventsArr().forEach(ev => {
    const c = ev.courseId ? courseOf(ev.courseId) : null;
    const base = {type: "event", id: ev.id, ev, color: c ? c.color : "var(--accent)", title: ev.title, label: ev.label || "", course: c, where: ev.where || "", allDay: ev.allDay, cls: EV_LABEL_CLASS[ev.label] || "k-event"};
    const push = d => {
      if (ev.exdates.includes(d)) return;
      const mv = ev.moved[d], o = Object.assign({}, base, {key: d, orig: d, date: d, start: ev.start, end: ev.end, moved: false, skipped: false});
      if (mv) { if (mv.skip) o.skipped = true; else Object.assign(o, {date: mv.date || d, start: mv.start || ev.start, end: mv.end || ev.end, moved: true}); }
      // An event past midnight (10 PM to 1 AM) is drawn in two pieces, each showing the whole time: up to midnight, then the next morning
      if (!o.allDay && o.start && o.end && o.end < o.start) {
        const ds = o.start, de = o.end;
        if (inRange(o.date)) out.push(Object.assign({}, o, {end: "24:00", ds, de, ovn: "head"}));
        const nd = addDays(o.date, 1);
        // (one that ends right at midnight has no morning piece)
        if (inRange(nd) && !o.skipped && de !== "00:00") out.push(Object.assign({}, o, {date: nd, start: "00:00", end: de, ds, de, ovn: "tail"}));
        return;
      }
      if (inRange(o.date)) out.push(o);
    };
    if (!ev.repeat) {
      if (ev.allDay && ev.endDate && ev.endDate > ev.date) { for (let d = ev.date; d <= ev.endDate && d <= hi; d = addDays(d, 1)) if (inRange(d)) out.push(Object.assign({}, base, {key: d, orig: d, date: d, start: "", end: "", moved: false, skipped: false})); }
      else push(ev.date);
      return;
    }
    const isOn = d => !(ev.repeat.until && d > ev.repeat.until) && ev.repeat.days.includes(parse(d).getDay()) && !(ev.repeat.every > 1 && wkDiff(d, ev.date) % ev.repeat.every);
    for (let d = lo > ev.date ? lo : ev.date; d <= hi; d = addDays(d, 1)) {
      if (ev.repeat.until && d > ev.repeat.until) break;
      if (isOn(d)) push(d);
    }
    farDays(ev.moved).forEach(d => { if (d >= ev.date && isOn(d)) push(d); });
  });
  return out;
}
const occWhen = o => `${parse(o.date).toLocaleDateString(undefined, {weekday: "short", month: "short", day: "numeric"})}${o.allDay ? "" : `, ${fmtTime(o.ds || o.start)}–${fmtTime(o.de || o.end)}${o.ovn ? " (overnight)" : ""}`}`;
// Change one week's class or event without touching the others
function setOccurrence(type, id, key, val, label){
  if (type === "meet") {
    const c = state.courses[id]; if (!c) return;
    const n = clone(c); n.meetMoves = Object.assign({}, n.meetMoves || {});
    if (val) n.meetMoves[key] = val; else delete n.meetMoves[key];
    applyChanges([{kind: "course", id, after: n}], label);
  } else {
    const ev = state.events[id]; if (!ev) return;
    const n = clone(ev); n.moved = Object.assign({}, n.moved || {});
    if (val) n.moved[key] = val; else delete n.moved[key];
    applyChanges([{kind: "event", id, after: n}], label);
  }
}
function evInSeries(ev){
  if (!ev || ev.repeat || ev.allDay || !ev.start) return false;
  const tl = String(ev.title || "").trim().toLowerCase();
  return eventsArr().some(o => o.id !== ev.id && !o.repeat && !o.allDay && o.start === ev.start && String(o.title || "").trim().toLowerCase() === tl && (n => n !== 0 && n % 7 === 0 && Math.abs(n) <= 63)(dayDiff(o.date, ev.date)));
}
function findOcc(type, id, key){
  const d = type === "meet" ? key.split("|")[0] : key;
  // where it was moved to, when that's further away
  const it = type === "meet" ? state.courses[id] : type === "event" ? state.events[id] : null, mv = ((it && (type === "meet" ? it.meetMoves : it.moved)) || {})[key], m = mv && isDate(mv.date) ? mv.date : d;
  return schOccurrences(addDays(m < d ? m : d, -8), addDays(m > d ? m : d, 8)).find(o => o.type === type && o.id === id && o.key === key) || null;
}
/* A class or event on the Schedule, shown in full */
function occView(type, id, key){
  if (type === "avail") { availOccSheet(id, key); return; }
  const ev0 = type === "event" ? state.events[id] : null;
  if (ev0 && window.SBPRO && SBPRO.extEventSheet && SBPRO.extEventSheet(ev0)) return;
  const o = findOcc(type, id, key); if (!o) { occSheet(type, id, key); return; }
  const c = o.c || o.course || null, ev = o.ev || null, m = o.m || null;
  const ic = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {cal: ic('<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>'), clock: ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    pin: ic('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'), rep: ic('<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>'),
    person: ic('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'), book: ic('<path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M8 7h7"/>'),
    note: ic('<path d="M5 3h10l4 4v14H5z"/><path d="M9 11h6M9 15h6"/>'), link: ic('<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>')};
  const DAYS = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];
  const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  const daysOf = ds => list([...ds].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => DAYS[d]));
  const mins = (a, b) => { if (!a || !b) return 0; const [h1, m1] = a.split(":").map(Number), [h2, m2] = b.split(":").map(Number); return h2 * 60 + m2 - (h1 * 60 + m1); };
  // "1h 30m", as lengths read everywhere else in the app (the day strip, Today's Plan, the Schedule blocks)
  const dur = n => n <= 0 ? "" : n < 60 ? `${n}m` : `${Math.floor(n / 60)}h${n % 60 ? " " + (n % 60) + "m" : ""}`;
  const title = type === "meet" ? (c ? c.name || courseLabel(c) : o.title) : o.title;
  const kind = type === "meet" ? (m && m.kind) || "" : (o.label || "");
  const when = parse(o.date).toLocaleDateString(undefined, {weekday: "long", month: "long", day: "numeric"});
  const rows = [];
  rows.push([I.cal, esc(when), o.skipped ? "Skipped this week" : o.moved ? `Moved this week (usually ${esc(parse(o.orig).toLocaleDateString(undefined, {weekday: "short", month: "short", day: "numeric"}))})` : ""]);
  // an overnight event shows its whole time (10:00 PM – 1:00 AM, 3 h), whichever piece was tapped
  if (o.start && o.end) { const s0 = o.ds || o.start, e0 = o.de || o.end, n = mins(s0, e0); rows.push([I.clock, `${esc(fmtTime(s0))} – ${esc(fmtTime(e0))}${o.ovn ? " (next day)" : ""}`, esc(dur(n < 0 ? n + 1440 : n))]); }
  else rows.push([I.clock, "All day", ""]);
  if (o.where) rows.push([I.pin, esc(o.where), ""]);
  if (m && m.days && m.days.length) rows.push([I.rep, `Every week on ${esc(daysOf(m.days))}`, ""]);
  else if (ev && ev.repeat && ev.repeat.days) rows.push([I.rep, `${ev.repeat.every > 1 ? `Every ${ev.repeat.every} weeks` : "Every week"} on ${esc(daysOf(ev.repeat.days))}`, ev.repeat.until ? `Until ${esc(fmtShort(ev.repeat.until))}` : ""]);
  if (c && c.instructor) rows.push([I.person, esc(c.instructor), "Instructor"]);
  if (c && type === "event") rows.push([I.book, esc(c.name || courseLabel(c)), esc(c.code && c.name ? c.code : "")]);
  if (ev && ev.notes) rows.push([I.note, `<span class="occv-notes">${esc(ev.notes)}</span>`, ""]);
  // a class: its own page with its notes, files and recording (99-class-sessions.js)
  if ((type === "meet" || (type === "event" && ev && ev.courseId)) && window.SBCLS) { try { rows.push(...SBCLS.occRows(o)); } catch (e) { console.warn("class page rows", e); } }
  const url = ev && ev.url && /^https:\/\//i.test(ev.url) ? ev.url : "";
  if (url) rows.push([I.link, `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Open link</a>`, ""]);
  const band = c ? `<span class="occv-ic" aria-hidden="true">${courseRingHtml(c)}</span><b>${esc(courseLabel(c))}</b>` : `<span class="occv-ic" aria-hidden="true">${I.cal}</span><b>Event</b>`;
  openSheet(`<div class="sheet occv" style="--c:${esc(String(o.color || "var(--accent)"))}">
    <div class="occv-band">${band}<button type="button" class="icon-btn occv-x" data-act="close" aria-label="Close">${CLOSE}</button></div>
    <div class="sheet-body occv-body">
      <h2 class="occv-title">${esc(title)}</h2>
      ${kind || o.skipped || o.moved ? `<div class="occv-tags">${kind ? `<span class="occv-tag">${esc(kind)}</span>` : ""}${o.skipped ? `<span class="occv-tag warn">Skipped this week</span>` : o.moved ? `<span class="occv-tag">Moved this week</span>` : ""}</div>` : ""}
      <ul class="occv-rows">${rows.map(([i, a, b]) => `<li><span class="occv-ri">${i}</span><div><b>${a}</b>${b ? `<span>${b}</span>` : ""}</div></li>`).join("")}</ul>
    </div>
    <div class="sheet-foot" id="occFoot">${type === "event" && ev ? `<button type="button" class="btn danger" id="occDel">Delete</button>` : ""}<span class="spacer"></span><button type="button" class="btn" data-act="close">Close</button><button type="button" class="btn primary" id="occEdit">Edit</button></div>
  </div>`);
  const b = $("#occEdit"); if (b) b.addEventListener("click", () => { dlg.close(); setTimeout(() => occSheet(type, id, key), 30); });
  // Delete straight from the event's view: a one-off event goes (with Undo); a repeating one asks which
  const del = $("#occDel");
  if (del) del.addEventListener("click", () => {
    const cur = state.events[id]; if (!cur) return;
    const all = () => { dlg.close(); applyChanges([{kind: "event", id, after: null}], `Deleted ${cur.title}`); };
    if (!cur.repeat) { all(); return; }
    const foot = $("#occFoot");
    foot.innerHTML = `<span class="mini" style="margin-right:auto">Delete ${esc(cur.title)}:</span><button type="button" class="btn" id="occDelOne">This One Only</button><button type="button" class="btn danger" id="occDelAll">Every One</button><button type="button" class="btn" data-act="close">Cancel</button>`;
    $("#occDelAll").addEventListener("click", all);
    $("#occDelOne").addEventListener("click", () => {
      dlg.close();
      const n = clone(cur); n.exdates = [...new Set((n.exdates || []).concat(o.orig))];
      applyChanges([{kind: "event", id, after: n}], `Deleted ${cur.title} on ${fmtShort(o.orig)}`);
    });
    $("#occDelOne").focus();
  });
}
function occSheet(type, id, key){
  if (type === "avail") { availOccSheet(id, key); return; }
  if (type === "event" && state.events[id] && !state.events[id].repeat && !evInSeries(state.events[id])) { eventForm(state.events[id]); return; }
  const o = findOcc(type, id, key); if (!o) return;
  const allDay = !!o.allDay;   // no times: only the day can change
  const usual = type === "meet" ? {date: o.orig, start: o.m.start, end: o.m.end} : {date: o.orig, start: o.ev.start, end: o.ev.end};
  // an overnight event (10 PM to 2 AM) is edited as one piece, whichever half was tapped
  const oS = o.ds || o.start, oE = o.de || o.end, oD = o.ovn === "tail" ? addDays(o.date, -1) : o.date;
  const name = `${o.title}${o.label && o.label !== o.title ? " " + o.label : ""}`;
  openSheet(`<form class="sheet">${head(name)}
    <div class="sheet-body">
      <p class="mini" style="margin:0 0 10px">Usually ${esc(parse(usual.date).toLocaleDateString(undefined, {weekday: "long"}))}s${allDay ? ", all day" : `, ${esc(fmtTime(usual.start))}–${esc(fmtTime(usual.end))}`}${o.where ? `, ${esc(o.where)}` : ""}. Changes here only affect the week of ${esc(fmtShort(o.orig))}; every other week stays the same.${o.skipped ? " <b>Skipped this week.</b>" : o.moved ? " <b>Moved this week.</b>" : ""}</p>
      <div class="two">
        <label class="f">Date<input type="date" name="date" value="${esc(o.skipped ? usual.date : oD)}" required></label>
        <span></span>
      </div>
      ${allDay ? "" : `<div class="two">
        <label class="f">Starts<input type="time" name="start" value="${esc(o.skipped ? usual.start : oS)}" required></label>
        <label class="f"><span class="lh">Ends${type === "event" ? ` <span class="hint" id="occNext"${(o.skipped ? usual.end < usual.start : oE < oS) ? "" : " hidden"}>the next day</span>` : ""}</span><input type="time" name="end" value="${esc(o.skipped ? usual.end : oE)}" required></label>
      </div>
      <p class="mini" style="margin:6px 0 0">Tip: on the schedule you can also drag a class to a new time or day.</p>`}
    </div>
    <div class="sheet-foot occ-foot">
      <button type="button" class="btn" id="occSkip">${o.skipped ? "Don't Skip" : "Skip This Week"}</button>
      ${o.moved ? `<button type="button" class="btn" id="occReset">Reset to Usual ${allDay ? "Day" : "Time"}</button>` : ""}
      <button type="button" class="btn" id="occAll">${type === "meet" ? "Edit All Weeks" : "Edit Every Week"}</button>
      <button type="button" class="btn primary" data-submit>Save This Week</button></div>
  </form>`, fd => {
    const date = String(fd.get("date") || ""), start = String(fd.get("start") || ""), end = String(fd.get("end") || "");
    if (allDay) {
      if (!isDate(date)) { toast("Pick a date"); return false; }
      setOccurrence(type, id, key, date === usual.date ? null : {date}, date === usual.date ? `${name} is back to its usual day` : `Moved ${name} to ${fmtShort(date)} (this week only)`);
      return;
    }
    // an event may run past midnight (an end before the start is the next day); a class can't
    if (!isDate(date) || !start || !end || end === start || (end < start && type !== "event")) { toast("Pick a date, and an end time after the start"); return false; }
    const same = date === usual.date && start === usual.start && end === usual.end;
    setOccurrence(type, id, key, same ? null : {date, start, end}, same ? `${name} is back to its usual time` : `Moved ${name} to ${fmtShort(date)}, ${fmtTime(start)} (this week only)`);
  });
  { const f = dlg.querySelector("form"), nx = f && f.querySelector("#occNext"); if (nx && !allDay) { const upd = () => { nx.hidden = !(f.elements.start.value && f.elements.end.value && f.elements.end.value < f.elements.start.value); }; f.elements.start.addEventListener("input", upd); f.elements.end.addEventListener("input", upd); } }
  $("#occSkip").addEventListener("click", () => { dlg.close(); setOccurrence(type, id, key, o.skipped ? null : {skip: true}, o.skipped ? `${name} is back on` : `Skipped ${name} on ${fmtShort(o.orig)}`); });
  const r = $("#occReset"); if (r) r.addEventListener("click", () => { dlg.close(); setOccurrence(type, id, key, null, `${name} is back to its usual ${allDay ? "day" : "time"}`); });
  $("#occAll").addEventListener("click", () => { dlg.close(); setTimeout(() => type === "meet" ? courseForm(state.courses[id]) : eventForm(state.events[id]), 30); });
}
function eventForm(ev, preset){
  if (ev && window.SBPRO && SBPRO.extEventSheet && SBPRO.extEventSheet(ev)) return;
  const isNew = !ev;
  ev = ev ? clone(ev) : normEvent(Object.assign({title: "", date: todayISO(), start: "10:00", end: "11:00"}, preset || {}));
  const rp = ev.repeat, days = rp ? rp.days : [parse(ev.date).getDay()];
  openSheet(`<form class="sheet">${bandHead(isNew ? "New Event" : "Edit Event", SH_IC.calendar, "var(--accent-band,var(--accent))", "", isNew ? "" : esc(ev.title))}
    <div class="sheet-body">${REQ_NOTE}
      <label class="f"><span class="lh">Title ${REQ}</span><input type="text" name="title" required maxlength="120" value="${esc(ev.title)}" autofocus placeholder="e.g. Advisor meeting, Work shift, Study group"></label>
      <div class="two">
        <label class="f">Course<select name="courseId"><option value="">No course</option>${coursesArr().map(c => `<option value="${esc(c.id)}" ${c.id === ev.courseId ? "selected" : ""}>${esc(courseLabel(c))}</option>`).join("")}</select></label>
        <label class="f">Where<input type="text" name="where" maxlength="80" value="${esc(ev.where)}"></label>
      </div>
      <div class="two">
        <label class="f">Date<input type="date" name="date" required value="${esc(ev.date)}"></label>
        <label class="mi-check" style="align-self:end;padding-bottom:10px"><input type="checkbox" name="allDay" ${ev.allDay ? "checked" : ""}> All day</label>
      </div>
      <div class="two ev-times">
        <label class="f">Starts<input type="time" name="start" value="${esc(ev.start || "10:00")}"></label>
        <label class="f"><span class="lh">Ends <span class="hint" id="evNext" hidden>the next day</span></span><input type="time" name="end" value="${esc(ev.end || "11:00")}"></label>
      </div>
      <label class="f">Repeat<select name="rep"><option value="">Doesn't repeat</option>${[1, 2, 3, 4].map(k => `<option value="${k}" ${rp && rp.every === k ? "selected" : ""}>${k === 1 ? "Every week" : `Every ${k} weeks`}</option>`).join("")}</select></label>
      <div class="ev-rep" ${rp ? "" : "hidden"}>
        <div class="meet-days" role="group" aria-label="Days" id="evDays">${WEEK_ORDER.map(d => `<button type="button" data-day="${d}" aria-pressed="${days.includes(d)}">${DAY_SHORT[d]}</button>`).join("")}</div>
        <label class="f"><span class="lh">Repeat Until <span class="hint">optional</span></span><input type="date" name="until" value="${esc(rp ? rp.until : "")}"></label>
      </div>
      <label class="f">Notes<textarea name="notes" maxlength="4000">${esc(ev.notes)}</textarea></label>
    </div>
    <div class="sheet-foot">${isNew ? "" : `<button type="button" class="btn danger" id="evDel">Delete</button>`}<span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit>${isNew ? "Add Event" : "Save Event"}</button></div>
  </form>`, fd => {
    const title = String(fd.get("title") || "").trim(); if (!title) return false;
    const allDay = !!fd.get("allDay"), start = String(fd.get("start") || ""), end = String(fd.get("end") || ""), rep = Number(fd.get("rep") || 0);
    if (!allDay && (!start || !end || end === start)) { toast("The event needs to end after it starts"); return false; }
    if (rep && !pickDays.length) { toast("Pick the days it repeats on"); return false; }
    if (rep && fd.get("until") && String(fd.get("until")) < String(fd.get("date"))) { toast("The repeat needs to end on or after the date"); return false; }
    const n = normEvent(formOnto("event", isNew ? null : ev, {title, courseId: fd.get("courseId") || "", where: String(fd.get("where") || "").trim(), date: String(fd.get("date")), allDay, start: allDay ? "" : start, end: allDay ? "" : end,
      repeat: rep ? {days: pickDays, every: rep, until: String(fd.get("until") || "")} : null, notes: String(fd.get("notes") || "")}, isNew ? ev : state.events[ev.id] || ev));
    // An event over several days (an imported trip) keeps its length when its date changes; one with times has no last day
    if (!isNew && n.endDate) n.endDate = n.allDay && ev.endDate > ev.date ? addDays(n.date, dayDiff(ev.date, ev.endDate)) : "";
    if (isNew) n.id = uid();
    applyChanges([{kind: "event", id: n.id, after: n}], (isNew ? `Added ${title}` : "Event saved") + (!allDay && end < start ? " (ends the next day)" : ""));
    ui.schWeek = mondayOf(n.date);
  });
  let pickDays = days.slice();
  const f = dlg.querySelector("form"), repSel = f.elements.rep, box = f.querySelector(".ev-rep"), times = f.querySelector(".ev-times"), ad = f.elements.allDay;
  const sync = () => { box.hidden = !repSel.value; times.hidden = ad.checked; };
  repSel.addEventListener("change", sync); ad.addEventListener("change", sync); sync();
  // Until the days are picked by hand, a weekly repeat follows the event's date
  let daysTouched = !!rp;
  f.elements.date.addEventListener("change", () => { const v = f.elements.date.value; if (daysTouched || !isDate(v)) return; pickDays = [parse(v).getDay()]; $$("#evDays [data-day]").forEach(b => b.setAttribute("aria-pressed", pickDays.includes(Number(b.dataset.day)))); });
  // Moving the start keeps the event's length
  { let prevStart = f.elements.start.value; f.elements.start.addEventListener("change", () => { const a = f.elements.start.value, e2 = f.elements.end.value; if (a && prevStart && e2) { const len = ((tToMin(e2) - tToMin(prevStart)) % 1440 + 1440) % 1440 || 60, m = (tToMin(a) + len) % 1440; f.elements.end.value = String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); } prevStart = a; nextDay(); }); }
  // an end earlier than the start is the next day (10 PM to 1 AM)
  function nextDay(){ const h = f.querySelector("#evNext"); if (h) h.hidden = !(f.elements.start.value && f.elements.end.value && f.elements.end.value < f.elements.start.value); }
  f.elements.end.addEventListener("change", nextDay); f.elements.end.addEventListener("input", nextDay); nextDay();
  $("#evDays").addEventListener("click", e => { const b = e.target.closest("[data-day]"); if (!b) return; daysTouched = true; const d = Number(b.dataset.day); pickDays = pickDays.includes(d) ? pickDays.filter(x => x !== d) : pickDays.concat(d); b.setAttribute("aria-pressed", pickDays.includes(d)); });
  const del = $("#evDel"); if (del) del.addEventListener("click", () => { dlg.close(); applyChanges([{kind: "event", id: ev.id, after: null}], `Deleted ${ev.title}`); });
}

/* Drag a class, event or exam on the schedule to a new time or day */
let schDragEnd = 0;
(function schDrag(){
  let st = null;
  const reset = () => { if (st) { clearTimeout(st.timer); if (st.started) scheduleRender(); } st = null; document.body.classList.remove("sch-dragging"); };
  const begin = () => {
    st.started = true; const b = st.b;
    st.col0 = b.parentElement; st.top0 = parseFloat(b.style.top) || 0;
    st.dur = Number(b.dataset.dur) || 60;
    b.classList.add("dragging"); document.body.classList.add("sch-dragging");
    b.style.left = "2px"; b.style.width = "calc(100% - 4px)";
    if (!b.querySelector(".sch-dt")) b.insertAdjacentHTML("beforeend", `<em class="sch-dt"></em>`);
    sbHaptic("lift");
  };
  document.addEventListener("pointerdown", e => {
    const b = e.target.closest && e.target.closest(".sch-b[data-drag]"); if (!b || e.button > 0) return;
    const grid = b.closest(".sch-grid"); if (!grid) return;
    st = {b, grid, x0: e.clientX, y0: e.clientY, pid: e.pointerId, touch: e.pointerType !== "mouse", started: false};
    if (st.touch) st.timer = setTimeout(() => { if (st && !st.started) begin(); }, 380);
  });
  document.addEventListener("touchmove", e => { if (st && st.started) e.preventDefault(); }, {passive: false});
  document.addEventListener("pointermove", e => {
    if (!st || e.pointerId !== st.pid) return;
    const dx = e.clientX - st.x0, dy = e.clientY - st.y0;
    if (!st.started) {
      if (st.touch) { if (Math.hypot(dx, dy) > 8) { clearTimeout(st.timer); st = null; } return; }
      if (Math.hypot(dx, dy) < 6) return;
      begin();
    }
    e.preventDefault();
    const cols = [...st.grid.querySelectorAll(".sch-col")].filter(c => c.offsetParent !== null);
    const col = cols.find(c => { const r = c.getBoundingClientRect(); return e.clientX >= r.left && e.clientX < r.right; }) || st.b.parentElement;
    const pph = Number(st.grid.dataset.pph), h0 = Number(st.grid.dataset.h0), h1 = Number(st.grid.dataset.h1);
    let m = Math.round((h0 * 60 + (st.top0 + dy) / pph * 60) / 5) * 5;
    m = Math.max(h0 * 60, Math.min(h1 * 60 - Math.min(st.dur, 60), m));
    if (col !== st.b.parentElement) col.appendChild(st.b);
    st.b.style.top = ((m - h0 * 60) / 60 * pph) + "px";
    // an event may run past midnight (an overnight one keeps its whole length); a class or exam stops at the end of the day
    const end = st.b.dataset.type === "event" && m + st.dur >= 24 * 60 ? (m + st.dur) % (24 * 60) : Math.min(24 * 60 - 1, m + st.dur);
    st.target = {date: col.dataset.date, start: minToT(m), end: minToT(end)};
    st.b.querySelector(".sch-dt").textContent = `${parse(col.dataset.date).toLocaleDateString(undefined, {weekday: "short"})} ${fmtTime(st.target.start)}–${fmtTime(st.target.end)}`;
  }, {passive: false});
  document.addEventListener("pointerup", e => {
    if (!st || e.pointerId !== st.pid) return;
    const s = st; clearTimeout(s.timer);
    if (!s.started) { st = null; return; }
    schDragEnd = Date.now(); st = null; document.body.classList.remove("sch-dragging");
    if (!s.target) { scheduleRender(); return; }
    schDrop(s.b.dataset.type, s.b.dataset.id, s.b.dataset.key, s.target);
  });
  document.addEventListener("pointercancel", reset);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && st && st.started) reset(); });
  document.addEventListener("click", e => { if (Date.now() - schDragEnd < 350 && e.target.closest && e.target.closest(".sch-b")) { e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener("contextmenu", e => { if (st && st.touch && e.target.closest && e.target.closest(".sch-b[data-drag]")) e.preventDefault(); });
})();
function schDrop(type, id, key, tg){
  const when = `${parse(tg.date).toLocaleDateString(undefined, {weekday: "short"})} ${fmtTime(tg.start)}`;
  if (type === "task") {
    const t = state.tasks[id]; if (!t) return;
    if (t.due === tg.date && t.time === tg.start) { scheduleRender(); return; }
    applyChanges([{kind: "task", id, after: Object.assign(clone(t), {due: tg.date, time: tg.start})}], `Moved ${t.title} to ${when}`);
    return;
  }
  if (type === "event" && state.events[id] && !state.events[id].repeat && !evInSeries(state.events[id])) {
    const ev = state.events[id];
    if (ev.date === tg.date && ev.start === tg.start) { scheduleRender(); return; }
    applyChanges([{kind: "event", id, after: Object.assign(clone(ev), {date: tg.date, start: tg.start, end: tg.end})}], `Moved ${ev.title} to ${when}`);
    return;
  }
  const o = findOcc(type, id, key); if (!o) { scheduleRender(); return; }
  const usual = type === "meet" ? {date: o.orig, start: o.m.start} : {date: o.orig, start: o.ev.start};
  if (tg.date === o.date && tg.start === o.start) { scheduleRender(); return; }
  const back = tg.date === usual.date && tg.start === usual.start;
  const name = `${o.title}${o.label && o.label !== o.title ? " " + o.label : ""}`;
  setOccurrence(type, id, key, back ? null : tg, back ? `${name} is back to its usual time` : `Moved ${name} to ${when}, this week only`);
}

/* Import from Apple Calendar or any .ics file */
function icsParse(text){
  const lines = String(text).replace(/\r\n[ \t]/g, "").replace(/\n[ \t]/g, "").split(/\r?\n/);
  const items = [], stack = []; let cur = null;
  for (const raw of lines) {
    // the value starts at the first colon that isn't inside quotes (TZID="(UTC-05:00) Eastern Time (US & Canada)")
    const q = /^(?:[^":]|"[^"]*")*(?=:)/.exec(raw), i = q ? q[0].length : raw.indexOf(":"); if (i < 0) continue;
    const left = raw.slice(0, i), val = raw.slice(i + 1), parts = left.match(/(?:[^;"]|"[^"]*"|")+/g) || [""], N = parts[0].toUpperCase();
    if (N === "BEGIN") { const v = val.trim().toUpperCase(); stack.push(v); if (v === "VEVENT" || v === "VTODO") cur = {type: v, props: {}}; continue; }
    if (N === "END") { const v = stack.pop(); if (cur && v === cur.type) { items.push(cur); cur = null; } continue; }
    if (!cur || stack[stack.length - 1] !== cur.type) continue;
    const p = {}; parts.slice(1).forEach(x => { const j = x.indexOf("="); if (j > 0) p[x.slice(0, j).toUpperCase()] = x.slice(j + 1).replace(/^"|"$/g, ""); });
    (cur.props[N] = cur.props[N] || []).push({v: val, p});
  }
  return items;
}
const icsTxt = s => scrubText(String(s || "").replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1").trim(), false);
function icsTz(y, mo, d, h, mi, tz){
  try {
    const f = new Intl.DateTimeFormat("en-US", {timeZone: icsZone(tz), hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit"});
    const off = ms => { const P = {}; f.formatToParts(new Date(ms)).forEach(x => { P[x.type] = x.value; }); return Date.UTC(+P.year, +P.month - 1, +P.day, +P.hour % 24, +P.minute) - Math.floor(ms / 6e4) * 6e4; };
    const guess = Date.UTC(y, mo - 1, d, h, mi); let t = guess - off(guess); const o2 = off(t); if (guess - o2 !== t) t = guess - o2;
    return new Date(t);
  } catch(e) { return new Date(y, mo - 1, d, h, mi); }
}
// Outlook and Exchange write Windows zone names ("Eastern Standard Time"); Thunderbird writes "/mozilla.org/20050126_1/America/New_York"
const ICS_WIN_TZ = {"Dateline Standard Time": "Etc/GMT+12", "UTC-11": "Etc/GMT+11", "Hawaiian Standard Time": "Pacific/Honolulu", "Aleutian Standard Time": "America/Adak", "Alaskan Standard Time": "America/Anchorage",
  "Pacific Standard Time": "America/Los_Angeles", "Pacific Standard Time (Mexico)": "America/Tijuana", "US Mountain Standard Time": "America/Phoenix", "Mountain Standard Time": "America/Denver", "Mountain Standard Time (Mexico)": "America/Mazatlan",
  "Central America Standard Time": "America/Guatemala", "Central Standard Time": "America/Chicago", "Central Standard Time (Mexico)": "America/Mexico_City", "Canada Central Standard Time": "America/Regina",
  "SA Pacific Standard Time": "America/Bogota", "Eastern Standard Time": "America/New_York", "Eastern Standard Time (Mexico)": "America/Cancun", "US Eastern Standard Time": "America/Indiana/Indianapolis",
  "Venezuela Standard Time": "America/Caracas", "Atlantic Standard Time": "America/Halifax", "SA Western Standard Time": "America/La_Paz", "Pacific SA Standard Time": "America/Santiago", "Newfoundland Standard Time": "America/St_Johns",
  "E. South America Standard Time": "America/Sao_Paulo", "Argentina Standard Time": "America/Argentina/Buenos_Aires", "SA Eastern Standard Time": "America/Cayenne", "Greenland Standard Time": "America/Godthab", "Montevideo Standard Time": "America/Montevideo",
  "UTC-02": "Etc/GMT+2", "Azores Standard Time": "Atlantic/Azores", "Cape Verde Standard Time": "Atlantic/Cape_Verde", "UTC": "Etc/UTC", "Coordinated Universal Time": "Etc/UTC", "GMT Standard Time": "Europe/London", "Greenwich Standard Time": "Atlantic/Reykjavik",
  "W. Europe Standard Time": "Europe/Berlin", "Central Europe Standard Time": "Europe/Budapest", "Romance Standard Time": "Europe/Paris", "Central European Standard Time": "Europe/Warsaw", "W. Central Africa Standard Time": "Africa/Lagos", "Morocco Standard Time": "Africa/Casablanca",
  "GTB Standard Time": "Europe/Bucharest", "Middle East Standard Time": "Asia/Beirut", "Egypt Standard Time": "Africa/Cairo", "E. Europe Standard Time": "Europe/Chisinau", "South Africa Standard Time": "Africa/Johannesburg", "FLE Standard Time": "Europe/Kiev",
  "Israel Standard Time": "Asia/Jerusalem", "Jordan Standard Time": "Asia/Amman", "Arabic Standard Time": "Asia/Baghdad", "Turkey Standard Time": "Europe/Istanbul", "Arab Standard Time": "Asia/Riyadh", "Russian Standard Time": "Europe/Moscow", "E. Africa Standard Time": "Africa/Nairobi",
  "Iran Standard Time": "Asia/Tehran", "Arabian Standard Time": "Asia/Dubai", "Azerbaijan Standard Time": "Asia/Baku", "Afghanistan Standard Time": "Asia/Kabul", "Pakistan Standard Time": "Asia/Karachi", "West Asia Standard Time": "Asia/Tashkent",
  "India Standard Time": "Asia/Kolkata", "Sri Lanka Standard Time": "Asia/Colombo", "Nepal Standard Time": "Asia/Kathmandu", "Central Asia Standard Time": "Asia/Almaty", "Bangladesh Standard Time": "Asia/Dhaka", "Myanmar Standard Time": "Asia/Yangon",
  "SE Asia Standard Time": "Asia/Bangkok", "China Standard Time": "Asia/Shanghai", "Singapore Standard Time": "Asia/Singapore", "W. Australia Standard Time": "Australia/Perth", "Taipei Standard Time": "Asia/Taipei", "Tokyo Standard Time": "Asia/Tokyo",
  "Korea Standard Time": "Asia/Seoul", "Cen. Australia Standard Time": "Australia/Adelaide", "AUS Central Standard Time": "Australia/Darwin", "E. Australia Standard Time": "Australia/Brisbane", "AUS Eastern Standard Time": "Australia/Sydney",
  "West Pacific Standard Time": "Pacific/Port_Moresby", "Tasmania Standard Time": "Australia/Hobart", "New Zealand Standard Time": "Pacific/Auckland", "Fiji Standard Time": "Pacific/Fiji", "Tonga Standard Time": "Pacific/Tongatapu", "Samoa Standard Time": "Pacific/Apia",
  "Hong Kong Standard Time": "Asia/Hong_Kong", "Philippine Standard Time": "Asia/Manila", "North Asia Standard Time": "Asia/Krasnoyarsk", "Ekaterinburg Standard Time": "Asia/Yekaterinburg", "Kaliningrad Standard Time": "Europe/Kaliningrad"};
// and some files carry the name Outlook shows: "(UTC-05:00) Eastern Time (US & Canada)"
const ICS_SHOWN_TZ = {"hawaii": "Pacific/Honolulu", "alaska": "America/Anchorage", "pacific time": "America/Los_Angeles", "arizona": "America/Phoenix", "mountain time": "America/Denver", "central time": "America/Chicago", "saskatchewan": "America/Regina",
  "eastern time": "America/New_York", "indiana": "America/Indiana/Indianapolis", "atlantic time": "America/Halifax", "newfoundland": "America/St_Johns", "dublin, edinburgh": "Europe/London", "amsterdam, berlin": "Europe/Berlin", "brussels, copenhagen": "Europe/Paris",
  "chennai, kolkata": "Asia/Kolkata", "beijing, chongqing": "Asia/Shanghai", "kuala lumpur, singapore": "Asia/Singapore", "canberra, melbourne": "Australia/Sydney", "brisbane": "Australia/Brisbane", "adelaide": "Australia/Adelaide", "perth": "Australia/Perth", "auckland, wellington": "Pacific/Auckland"};
function icsZone(tz){
  let z = String(tz || "").trim().replace(/^"|"$/g, "");
  const shown = /^\((?:UTC|GMT)[^)]*\)\s*(.+)$/i.exec(z), sk = shown && Object.keys(ICS_SHOWN_TZ).find(k => shown[1].toLowerCase().startsWith(k)); if (sk) return ICS_SHOWN_TZ[sk];
  if (ICS_WIN_TZ[z]) return ICS_WIN_TZ[z];
  const w = Object.keys(ICS_WIN_TZ).find(k => k.toLowerCase() === z.toLowerCase()); if (w) return ICS_WIN_TZ[w];
  const m = z.match(/(?:^|\/)((?:Africa|America|Antarctica|Asia|Atlantic|Australia|Europe|Indian|Pacific|Etc)\/[A-Za-z0-9_+\-]+(?:\/[A-Za-z0-9_+\-]+)?)$/);
  return m ? m[1] : z.replace(/^\//, "");
}
function icsWhen(x){
  if (!x) return null;
  const m = String(x.v).trim().match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/); if (!m) return null;
  if (!m[4]) return {date: `${m[1]}-${m[2]}-${m[3]}`, time: "", allDay: true};
  const d = m[7] ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])) : x.p.TZID ? icsTz(+m[1], +m[2], +m[3], +m[4], +m[5], x.p.TZID) : new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  const hz = (m[7] || x.p.TZID) && window.SBTZ && SBTZ.schoolZone(), w = hz && SBTZ.wallIn(d.getTime(), hz);
  if (w) return {date: w.date, time: w.time, allDay: false, ms: d.getTime()};
  return {date: iso(d), time: pad(d.getHours()) + ":" + pad(d.getMinutes()), allDay: false, ms: d.getTime()};
}
const icsDur = s => { const m = String(s || "").match(/P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/); return m ? ((+m[1] || 0) * 7 * 1440 + (+m[2] || 0) * 1440 + (+m[3] || 0) * 60 + (+m[4] || 0)) : 0; };
const ICS_DAY = {SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6};
// (a school calendar's homework: "Unit Reading Guide 4", "Chapter 7 Questions", "Lab 3", "Worksheet 2.1")
const TASK_RX = /\b(exam|midterm|final exam|finals?|quiz(?:zes)?|test|due|deadline|assignment|homework|hw\s?\d*|problem set|p-?set|project|paper|essay|lab report|presentation|submission|submit|reading guide|reading response|study guide|worksheets?|discussion post|reflection|rough draft|final draft|lab\s*#?\d+|(?:chapter|ch\.?|unit|section|lesson)\s*\d+(?:\.\d+)?\s+(?:questions|problems|exercises|review|homework))\b/i;
// Something about an exam that isn't the exam itself, told by where the words sit
const notSitting = s => { const t = String(s || "").replace(/\s+/g, " ");
  return /\b(exams?|examination|midterms?|mid-term|finals?|tests?|quiz(zes)?)(\s+exam)?\s*[-:]?\s*(review|prep|preparation|tutorial|workshop|study\s+session|info(rmation)?\s+session|walk-?through|debrief|q\s*&\s*a|results|feedback|solutions?|answer\s+key|registration|sign[- ]?up|booking|accommodations?|reflection|grades|marks|scores|viewing|overview)\b/i.test(t)
    || /\b(review|prep|preparation|help|study|info(rmation)?|tutorial|catch-?up)\s+(session|class|lecture|workshop|day)\b/i.test(t)
    || /^\s*(review|prep|preparation|practice|mock|sample)\b/i.test(t)
    || /(^|[-:(\[\d]\s*|\b(a|the)\s+)(practice|mock|sample)\s+(exams?|examination|midterms?|finals?|tests?|quiz(zes)?|questions|problems)\b/i.test(t)
    || /\b(mock|sample)\s+(exams?|midterms?|finals?|tests?|quiz(zes)?)\b/i.test(t)
    || /\b(study\s+guide|office\s+hours|exam\s+schedule|exam\s+timetable)\b/i.test(t); };
const NOT_SITTING = {test: notSitting};
// An exam or test you sit
const isExamSitting = s => { const t = String(s || ""); if (notSitting(t)) return false;
  if (/\b(midterm|mid-term|final)\b(\s+\w+)?\s+(project|paper|essay|report|reflection|presentation|portfolio|assignment|draft|submission|video|poster|demo|journal|case\s+study|care\s+plan|lab\s+report|proposal)\b/i.test(t)) return false;
  return /\b(exams?|examination|midterms?|mid-term|tests?|finals?)\b/i.test(t); };
const guessTaskType = s => isExamSitting(s) && /\b(exams?|examination|midterms?|mid-term)\b/i.test(s) ? "Exam" : /\bquiz/i.test(s) && !notSitting(s) ? "Quiz" : isExamSitting(s) ? "Exam" : /\bproject|presentation\b/i.test(s) ? "Project" : /\blab\b/i.test(s) ? "Lab" : /\bread/i.test(s) ? "Reading" : "Assignment";
const guessMeetLabel = s => /office\s*hours?|\bOH\b/i.test(s) ? "Office Hours" : /\blab\b/i.test(s) ? "Lab" : /tutorial|\btut\b/i.test(s) ? "Tutorial" : /discussion|recitation|\bsection\b|\bdis\b/i.test(s) ? "Discussion" : /lecture|\blec\b|\bclass\b/i.test(s) ? "Lecture" : "";
const codeKey = s => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const icsFingerprint = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return "nouid-" + (h >>> 0).toString(36) + "-" + s.length.toString(36); };
// Turns calendar entries into Studyboard events and tasks
function icsPlan(text){
  const raw = icsParse(text), today = todayISO(), out = [], overrides = [];
  raw.forEach(it => {
    const g = k => (it.props[k] || [])[0], txt = k => icsTxt(g(k) && g(k).v);
    // No UID: a fingerprint of start, title and repeat rule, so importing the same file again updates instead of adding twice
    const status = txt("STATUS").toUpperCase(), uidv = txt("UID") || icsFingerprint([g("DTSTART") && g("DTSTART").v, txt("SUMMARY"), txt("RRULE"), g("RECURRENCE-ID") && g("RECURRENCE-ID").v].join("|"));
    if (it.type === "VEVENT" && g("RECURRENCE-ID")) { overrides.push({uid: uidv, rid: icsWhen(g("RECURRENCE-ID")), s: icsWhen(g("DTSTART")), e: icsWhen(g("DTEND")), dur: icsDur(txt("DURATION")), cancel: status === "CANCELLED"}); return; }
    if (status === "CANCELLED") return;
    const title = txt("SUMMARY").replace(/\s+/g, " ").trim() || "Untitled";
    if (it.type === "VTODO") {
      const due = icsWhen(g("DUE")) || icsWhen(g("DTSTART")); if (!due) return;
      out.push({kind: "task", uid: uidv, title, due: due.date, time: due.allDay ? "" : due.time, notes: txt("DESCRIPTION"), where: txt("LOCATION"), done: status === "COMPLETED", past: due.date < addDays(today, -30)});
      return;
    }
    const s = icsWhen(g("DTSTART")); if (!s) return;
    let e = icsWhen(g("DTEND")); const dur = icsDur(txt("DURATION"));
    let end = "", endDate = "", spanNote = "";
    // a DURATION instead of DTEND ends where the duration says (P5D: five days; PT2H from 11 PM: 1 AM the next day)
    if (s.allDay) { const last = e ? addDays(e.date, -1) : dur >= 1440 ? addDays(s.date, Math.ceil(dur / 1440) - 1) : s.date; if (last > s.date) endDate = last; }
    else {
      if (!(e && e.ms)) { const m = tToMin(s.time) + (dur || 60); e = {date: addDays(s.date, Math.floor(m / 1440)), time: minToT(m % 1440), ms: 1}; }
      // an end the next morning (a 10 PM to 2 AM shift) stays overnight; one at midnight ends the day
      if (e.date === s.date) end = e.time;
      else if (e.date === addDays(s.date, 1) && (e.time === "00:00" || e.time < s.time)) end = e.time === "00:00" ? "23:59" : e.time;
      else if (e.date > s.date) {
        // over several days (a field trip, a conference): the days it covers, with its times in the notes, so none of them is lost
        const lastDay = e.time === "00:00" ? addDays(e.date, -1) : e.date;
        spanNote = `${fmtTime(s.time)} ${fmtDate(s.date)} to ${e.time === "00:00" ? "midnight" : fmtTime(e.time)} ${fmtDate(lastDay)}.`;
        s.allDay = true; if (lastDay > s.date) endDate = lastDay;
      } else end = "23:59";
    }
    let repeat = null, until = "", note = spanNote;
    const rr = txt("RRULE");
    if (rr) {
      const R = {}; rr.split(";").forEach(kv => { const [k, v] = kv.split("="); R[(k || "").toUpperCase()] = v || ""; });
      const iv = Math.max(1, Math.min(4, Number(R.INTERVAL) || 1));
      if (R.UNTIL) { const u = icsWhen({v: R.UNTIL, p: {}}); until = u ? u.date : ""; }
      // BYDAY is in the feed's own zone: when the start moved to another day in yours (a Monday 8 PM UTC class is Tuesday in Asia), the days move with it
      const raw = String(g("DTSTART").v).trim(), shift = /^\d{8}/.test(raw) ? dayDiff(`${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`, s.date) : 0;
      const byDay = R.BYDAY ? R.BYDAY.split(",").map(x => ICS_DAY[x.replace(/^[-+\d]+/, "").toUpperCase()]).filter(x => x != null).map(d => ((d + shift) % 7 + 7) % 7) : null;
      const n = Number(R.INTERVAL) || 1, weekly = R.FREQ === "WEEKLY" || (R.FREQ === "DAILY" && n > 1 && n % 7 === 0 && n <= 28 && !byDay);
      if (weekly || (R.FREQ === "DAILY" && n === 1)) {
        const days = R.FREQ === "DAILY" && !weekly ? byDay || [0, 1, 2, 3, 4, 5, 6] : (byDay && byDay.length ? byDay : [parse(s.date).getDay()]);
        repeat = {days: [...new Set(days)], every: R.FREQ === "DAILY" ? Math.max(1, Math.min(4, n / 7)) : iv, until};
        if (R.COUNT && !until) { let n = Number(R.COUNT), d = s.date, last = s.date; for (let guard = 0; n > 0 && guard < 3000; guard++, d = addDays(d, 1)) { if (repeat.days.includes(parse(d).getDay()) && !(repeat.every > 1 && wkDiff(d, s.date) % repeat.every)) { n--; last = d; } } repeat.until = last; }
      } else if (R.FREQ === "DAILY") {
        // every few days doesn't fit a weekly pattern: the next one is added and the note says so
        let d = s.date; while (d < today && (!until || addDays(d, n) <= until)) d = addDays(d, n);
        note = `Repeats every ${n} days; only the next one was added.`; if (endDate) endDate = addDays(d, dayDiff(s.date, endDate)); s.date = d;
      } else if (R.FREQ === "YEARLY") {
        let d = s.date; for (let g = 0; d < today && g < 200; g++) d = `${Number(d.slice(0, 4)) + 1}${d.slice(4)}`;
        if (!isDate(d)) d = addDays(d.slice(0, 8) + "28", 1);
        note = "Repeats every year; only the next one was added."; if (endDate) endDate = addDays(d, dayDiff(s.date, endDate)); s.date = d;
      } else note = "Repeats monthly; only the first one was added.";
    }
    const exd = []; (it.props.EXDATE || []).forEach(x => String(x.v).split(",").forEach(v => { const w = icsWhen({v, p: x.p}); if (w) exd.push(w.date); }));
    const lastDate = repeat ? (repeat.until || "9999-12-31") : (endDate || s.date);
    const past = lastDate < addDays(today, -30);
    // a span of days ("Final Exams Period", Dec 7 to 18) or an exam week is a stretch of the term, not one exam to sit or hand in
    const isTask = !repeat && !(s.allDay && endDate) && !/\b(exams?|finals?|midterms?|tests?)\s+(period|weeks?|season|schedule|timetable)\b/i.test(title) && TASK_RX.test(title);
    // a school break or holiday can be a day off (no classes, a free day for Today's Plan) instead of an event
    const off = s.allDay && !repeat && !isTask && /\b(break|holidays?|recess|vacation|no (classes|class|school|lectures?)|classes? (cancell?ed|suspended)|(campus|university|college|school) (is )?closed|closure|reading (day|days|week|period)|study (day|days|week|period)|day off|days off|snow day)\b/i.test(title);
    out.push({kind: isTask ? "task" : off ? "off" : "event", uid: uidv, title, date: s.date, endDate, allDay: s.allDay, start: s.allDay ? "" : s.time, end: s.allDay ? "" : end, repeat, exdates: exd, where: txt("LOCATION"), notes: [txt("DESCRIPTION"), note].filter(Boolean).join("\n\n"), past, label: guessMeetLabel(title)});
  });
  overrides.forEach(ov => {
    const it = out.find(x => x.uid === ov.uid && x.repeat); if (!it || !ov.rid) return;
    it.moved = it.moved || {};
    if (ov.cancel) { it.exdates.push(ov.rid.date); return; }
    if (ov.s) { const end = ov.e && ov.e.ms ? ov.e.time : minToT(Math.min(1439, tToMin(ov.s.time) + (ov.dur || tToMin(it.end) - tToMin(it.start)))); it.moved[ov.rid.date] = {date: ov.s.date, start: ov.s.time, end}; }
  });
  const cs = coursesArr(), newCourses = {};
  out.forEach(it => {
    const hay = codeKey(it.title), c = cs.find(c => c.code && codeKey(c.code).length >= 3 && hay.includes(codeKey(c.code))) || cs.find(c => c.name && c.name.length > 3 && it.title.toLowerCase().includes(c.name.toLowerCase()));
    if (c) { it.courseId = c.id; return; }
    const m = it.title.match(/\b([A-Z]{2,5})\s?-?(\d{2,4}[A-Z]?)\b/);
    if (m && (it.repeat || it.kind === "task")) { const code = `${m[1]} ${m[2]}`; newCourses[code] = (newCourses[code] || 0) + 1; it.newCourse = code; }
  });
  return {items: out, newCourses};
}
// Which calendar a file is
function icsSrcKey(text, fileName){
  const m = String(text).match(/^X-WR-CALNAME[^:\r\n]*:([^\r\n]*)/mi);
  const n = (m && icsTxt(m[1])) || String(fileName || "").replace(/\.(ics|ical|icalendar|ifb)$/i, "").replace(/\s*\(\d+\)$/, "");
  return n.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 80) || "calendar";
}
function icsImportSheet(text, fileName){
  let plan;
  try { plan = icsPlan(text); } catch(e) { console.warn(e); toast("That file isn't a calendar file Studyboard can read"); return; }
  if (!plan.items.length) { toast("No events or to-dos were found in that file"); return; }
  const its = plan.items;
  const src = icsSrcKey(text, fileName);
  const mine = x => x.icsUid && (x.icsSrc ? x.icsSrc === src : true);
  const evByUid = {}, tByUid = {};
  eventsArr().forEach(e => { if (mine(e)) (evByUid[e.icsUid] = evByUid[e.icsUid] || []).push(e); });
  allTasks().forEach(t => { if (mine(t)) (tByUid[t.icsUid] = tByUid[t.icsUid] || []).push(t); });
  const pick = (L, it) => L ? (L.find(x => x.icsSrc === src) || L.find(x => !x.icsSrc && x.title === it.title)) : undefined;
  const existingEv = {}, existingT = {};
  its.forEach(it => { const e = pick(evByUid[it.uid], it), t = pick(tByUid[it.uid], it); if (e) existingEv[it.uid] = e; if (t) existingT[it.uid] = t; });
  const whenOf = it => it.kind === "task" && (!it.date || (!it.repeat && !it.endDate)) ? `Due ${fmtShort(it.due || it.date)}${(it.time || it.start) ? " " + fmtTime(it.time || it.start) : ""}` : it.repeat ? `${it.repeat.every > 1 ? `Every ${it.repeat.every} weeks` : "Every week"} on ${daysLabel(it.repeat.days)}${it.allDay ? "" : `, ${fmtTime(it.start)}–${fmtTime(it.end)}`}${it.repeat.until ? `, until ${fmtShort(it.repeat.until)}` : ""}` : `${fmtShort(it.date)}${it.allDay ? (it.endDate ? ` to ${fmtShort(it.endDate)}` : ", all day") : `, ${fmtTime(it.start)}–${fmtTime(it.end)}${it.end < it.start ? " (next day)" : ""}`}`;
  const courseName = it => it.courseId ? courseLabel(courseOf(it.courseId)) : it.newCourse ? `${it.newCourse} (new)` : "";
  const ncs = Object.entries(plan.newCourses);
  openSheet(`<form class="sheet ics-sheet">${head("Import Calendar")}
    <div class="sheet-body">
      <p class="mini" style="margin:0 0 8px">From <b>${esc(fileName || "your calendar")}</b>. Classes, appointments and other events go on your Schedule; exams, quizzes and anything due become tasks; breaks and holidays can be days off. Anything imported from this calendar before is updated, not added twice; other calendars you've imported aren't touched.</p>
      ${ncs.length ? `<fieldset><legend>New Courses</legend><div class="check-list">${ncs.map(([code, n]) => `<label class="mi-check"><input type="checkbox" name="nc" value="${esc(code)}" checked> Add ${esc(code)} as a course <span class="mini">${n} item${n === 1 ? "" : "s"}</span></label>`).join("")}</div></fieldset>` : ""}
      <label class="mi-check"><input type="checkbox" id="icsPast"> Include things that already happened <span class="mini">(older than a month)</span></label>
      <div class="ics-list" id="icsList"></div>
    </div>
    <div class="sheet-foot"><span class="mini" id="icsCount"></span><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit>Import</button></div>
  </form>`, fd => {
    const past = $("#icsPast").checked, keep = new Set(fd.getAll("nc")), rows = [...dlg.querySelectorAll(".ics-row")];
    const ch = [], made = {};
    const courseFor = it => {
      if (it.courseId) return it.courseId;
      if (!it.newCourse || !keep.has(it.newCourse)) return "";
      if (made[it.newCourse]) return made[it.newCourse];
      const used = coursesArr().map(x => x.color).concat(Object.values(made).map(id => (ch.find(c => c.id === id) || {after: {}}).after.color));
      const nc = {id: uid(), created: Date.now(), name: it.newCourse, code: it.newCourse, instructor: "", schedule: "", room: "", office: "", color: COLORS.find(x => !used.includes(x)) || COLORS[used.length % COLORS.length], notes: "", links: [], meetings: []};
      ch.push({kind: "course", id: nc.id, after: nc}); made[it.newCourse] = nc.id; return nc.id;
    };
    let nE = 0, nT = 0, nU = 0;
    // breaks and holidays picked as Day Off go to School Days: no classes, and Today's Plan treats them as free days
    const sc0 = (state.settings && state.settings.school) || {}, offs = (Array.isArray(sc0.off) ? sc0.off : []).slice(); let nO = 0;
    rows.forEach(r => {
      const it = its[Number(r.dataset.i)];
      if (!r.querySelector("input[type=checkbox]").checked || (it.past && !past)) return;
      const as = r.querySelector("select").value;
      if (as === "off") { const from = it.date, to = it.endDate && it.endDate > from ? it.endDate : from; if (!offs.some(o => o.from === from && (o.to || o.from) === to)) { offs.push({id: uid(), name: it.title.slice(0, 60), from, to}); nO++; } return; }
      const courseId = courseFor(it);
      if (as === "task") {
        const prev = existingT[it.uid], due = it.due || it.date, time = it.time != null ? it.time : it.start;
        const t = prev ? Object.assign(clone(prev), {title: it.title, due, time: time || "", icsSrc: src}) : normTask({id: uid(), created: Date.now(), title: it.title, courseId, type: guessTaskType(it.title), due, time: time || "", location: it.where || "", notes: it.notes || "", status: it.done ? "done" : "todo", doneAt: it.done ? Date.now() : null, order: nextOrder(it.done ? "done" : "todo"), icsUid: it.uid, icsSrc: src});
        if (prev && JSON.stringify(prev) === JSON.stringify(t)) return;
        ch.push({kind: "task", id: t.id, after: t}); prev ? nU++ : nT++;
      } else {
        const prev = existingEv[it.uid];
        // Weeks deleted or moved by the student stay that way, and the ones the calendar itself has moved since follow it: icsX is what the
        // file said last time, so a difference from it is the student's own change
        const px = prev && prev.icsX, fx = {ex: it.exdates || [], moved: it.moved || {}}, pm = (prev && prev.moved) || {}, pe = (prev && prev.exdates) || [];
        const own = (mine, was, file) => JSON.stringify(mine) === JSON.stringify(was) ? file : mine;
        const exdates = [...new Set(pe.concat(fx.ex))].filter(d => !px || own(pe.includes(d), (px.ex || []).includes(d), fx.ex.includes(d)));
        const moved = {};
        new Set(Object.keys(pm).concat(Object.keys(fx.moved))).forEach(k => { const v = px ? own(pm[k], (px.moved || {})[k], fx.moved[k]) : pm[k] || fx.moved[k]; if (v) moved[k] = v; });
        const ev = normEvent(Object.assign(prev ? clone(prev) : {id: uid(), created: Date.now(), src: "ics"}, {title: it.title, courseId: prev && prev.courseId && !courseId ? prev.courseId : courseId, label: it.label || "", date: it.date || it.due, endDate: it.endDate || "", allDay: !!it.allDay || !it.start, start: it.start || "", end: it.end || "", repeat: it.repeat, exdates, where: it.where || "", notes: prev && prev.notes ? prev.notes : (it.notes || ""), icsUid: it.uid, icsSrc: src, icsX: fx, moved}));
        if (prev && JSON.stringify(prev) === JSON.stringify(ev)) return;
        ch.push({kind: "event", id: ev.id, after: ev}); prev ? nU++ : nE++;
      }
    });
    if (nO) { offs.sort((a, b) => a.from < b.from ? -1 : 1); state.settings = Object.assign({}, state.settings, {school: Object.assign({}, sc0, {off: offs})}); saveSettings(); scheduleRender(); }
    if (!ch.length) { toast(nO ? `Added ${nO} day${nO === 1 ? "" : "s"} off. Change them in School Days.` : "Everything in that file is already here"); return; }
    const nC = Object.keys(made).length;
    const parts = [nE && `${nE} event${nE === 1 ? "" : "s"}`, nT && `${nT} task${nT === 1 ? "" : "s"}`, nC && `${nC} course${nC === 1 ? "" : "s"}`, nO && `${nO} day${nO === 1 ? "" : "s"} off`, nU && `${nU} updated`].filter(Boolean);
    applyChanges(ch, `Imported ${parts.join(", ")}`);
    const first = its.filter(it => it.kind === "event" && !it.past).map(it => it.date).sort().find(d => d >= mondayOf(todayISO()));
    ui.tab = "schedule"; ui.schWeek = mondayOf(first && first < addDays(todayISO(), 21) ? first : todayISO());
  });
  const list = $("#icsList"), count = $("#icsCount"), pastBox = $("#icsPast");
  const draw = () => {
    const past = pastBox.checked;
    const vis = its.map((it, i) => ({it, i})).filter(({it}) => past || !it.past).sort((a, b) => ((a.it.date || a.it.due) < (b.it.date || b.it.due) ? -1 : 1));
    list.innerHTML = vis.length ? vis.map(({it, i}) => `<div class="ics-row" data-i="${i}"><input type="checkbox" checked aria-label="Import ${esc(it.title)}">
      <div class="ics-main"><b>${esc(it.title)}</b><span class="mini">${esc(whenOf(it))}${courseName(it) ? ` · ${esc(courseName(it))}` : ""}${(it.kind === "task" ? existingT : existingEv)[it.uid] ? " · already imported" : ""}</span></div>
      <select aria-label="Import as"><option value="event" ${it.kind === "event" ? "selected" : ""}>Event</option><option value="task" ${it.kind === "task" ? "selected" : ""}>Task</option>${it.allDay && !it.repeat ? `<option value="off" ${it.kind === "off" ? "selected" : ""}>Day Off</option>` : ""}</select></div>`).join("")
      : `<p class="mini">Everything in this file happened more than a month ago. Tick the box above to include it.</p>`;
    const nPast = its.filter(it => it.past).length;
    count.textContent = `${vis.length} item${vis.length === 1 ? "" : "s"}${!past && nPast ? `, ${nPast} older hidden` : ""}`;
  };
  pastBox.addEventListener("change", draw); draw();
}
// One or several calendar files
function icsPick(){
  const inp = document.createElement("input"); inp.type = "file"; inp.multiple = true; inp.accept = ".ics,.ical,.ifb,.icalendar,text/calendar";
  inp.addEventListener("change", async () => {
    const all = [...(inp.files || [])], files = all.filter(f => f.size <= 8e6);
    if (files.length < all.length) toast(all.length === 1 ? "That calendar file is too big (over 8 MB)" : "Skipped a calendar file over 8 MB");
    const run = async i => {
      if (i >= files.length) return;
      let text = ""; try { text = await files[i].text(); } catch (e) { run(i + 1); return; }
      icsImportSheet(text, files[i].name);
      if (i + 1 >= files.length) return;
      if (dlg.open) dlg.addEventListener("close", () => setTimeout(() => run(i + 1), 60), {once: true}); else setTimeout(() => run(i + 1), 900);
    };
    run(0);
  });
  inp.click();
}
function icsHelpSheet(){
  openSheet(`<div class="sheet">${head("Import a Calendar")}
    <div class="sheet-body"><p style="margin-top:0">Studyboard reads calendar files (.ics), which Apple Calendar, Google Calendar and Outlook can all make.</p>
    <ul class="help-list">
      <li><b>Apple Calendar on a Mac:</b> select the calendar in the sidebar, then File &gt; Export &gt; Export.</li>
      <li><b>iPhone or iPad:</b> export from Calendar on a Mac, or from iCloud.com on a computer: share the calendar publicly, then open its link in a browser to download the .ics file.</li>
      <li><b>Google Calendar:</b> Settings &gt; Import &amp; export &gt; Export.</li>
      <li><b>Outlook:</b> File &gt; Save Calendar.</li>
      <li><b>Your school's portal:</b> many have an "Export" or "Download .ics" button for your class schedule.</li>
    </ul>
    <p class="mini">Repeating classes stay repeating, so you can still move just one week. Importing the same file again updates what's already here.</p></div>
    <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="icsGo">Choose a File</button></div></div>`);
  $("#icsGo").addEventListener("click", () => { dlg.close(); icsPick(); });
}

/* Daily quote and progress streak */
const DAILY_QUOTES = [
  ["A journey of a thousand miles begins with a single step.", "Laozi"],
  ["Well begun is half done.", "Aristotle"],
  ["The beginning is the most important part of the work.", "Plato"],
  ["You may encounter many defeats, but you must not be defeated.", "Maya Angelou"],
  ["Start where you are. Use what you have. Do what you can.", "Arthur Ashe"],
  ["You gain strength, courage and confidence by every experience in which you really stop to look fear in the face.", "Eleanor Roosevelt"],
  ["The beautiful thing about learning is that nobody can take it away from you.", "B.B. King"],
  ["Education is the most powerful weapon which you can use to change the world.", "Nelson Mandela"],
  ["Genius is one percent inspiration and ninety-nine percent perspiration.", "Thomas Edison"],
  ["Nothing in life is to be feared, it is only to be understood. Now is the time to understand more, so that we may fear less.", "Marie Curie"],
  ["I'm not afraid of storms, for I'm learning how to sail my ship.", "Louisa May Alcott"],
  ["The roots of education are bitter, but the fruit is sweet.", "Aristotle"],
  ["We are what we repeatedly do. Excellence, then, is not an act, but a habit.", "Will Durant"],
  ["The more that you read, the more things you will know. The more that you learn, the more places you'll go.", "Dr. Seuss"],
  ["If you can't fly, then run. If you can't run, then walk. If you can't walk, then crawl. But whatever you do, you have to keep moving forward.", "Martin Luther King Jr."],
  ["Never give in, never give in, never, never, never, never.", "Winston Churchill"],
  ["The only way to do great work is to love what you do.", "Steve Jobs"],
  ["The best way to predict the future is to invent it.", "Alan Kay"],
  ["It is hard to fail, but it is worse never to have tried to succeed.", "Theodore Roosevelt"],
  ["Far and away the best prize that life offers is the chance to work hard at work worth doing.", "Theodore Roosevelt"],
  ["Patience and diligence, like faith, remove mountains.", "William Penn"],
  ["Learning without thought is labor lost; thought without learning is perilous.", "Confucius"],
  ["When you know a thing, to hold that you know it, and when you do not know a thing, to allow that you do not know it: this is knowledge.", "Confucius"],
  ["I have no special talents. I am only passionately curious.", "Albert Einstein"],
  ["Life is like riding a bicycle. To keep your balance, you must keep moving.", "Albert Einstein"],
  ["The important thing is not to stop questioning. Curiosity has its own reason for existing.", "Albert Einstein"],
  ["Ever tried. Ever failed. No matter. Try again. Fail again. Fail better.", "Samuel Beckett"],
  ["There are no secrets to success. It is the result of preparation, hard work, and learning from failure.", "Colin Powell"],
  ["I am always doing that which I cannot do, in order that I may learn how to do it.", "Pablo Picasso"],
  ["Knowing is not enough; we must apply. Willing is not enough; we must do.", "Johann Wolfgang von Goethe"],
  ["It's not whether you get knocked down, it's whether you get up.", "Vince Lombardi"],
  ["You miss 100% of the shots you don't take.", "Wayne Gretzky"],
  ["I've failed over and over and over again in my life. And that is why I succeed.", "Michael Jordan"],
  ["Champions keep playing until they get it right.", "Billie Jean King"],
  ["The harder the conflict, the more glorious the triumph.", "Thomas Paine"],
  ["I attribute my success to this: I never gave or took any excuse.", "Florence Nightingale"],
  ["Unless we are making progress every year, every month, every week, take my word for it, we are going back.", "Florence Nightingale"],
  ["Success is to be measured not so much by the position that one has reached in life as by the obstacles which he has overcome while trying to succeed.", "Booker T. Washington"],
  ["If there is no struggle, there is no progress.", "Frederick Douglass"],
  ["The most difficult thing is the decision to act. The rest is merely tenacity.", "Amelia Earhart"],
  ["Nothing will work unless you do.", "Maya Angelou"],
  ["First say to yourself what you would be; and then do what you have to do.", "Epictetus"],
  ["It is not that we have a short time to live, but that we waste a lot of it.", "Seneca"],
  ["The impediment to action advances action. What stands in the way becomes the way.", "Marcus Aurelius"],
  ["Nothing great was ever achieved without enthusiasm.", "Ralph Waldo Emerson"],
  ["If one advances confidently in the direction of his dreams, and endeavors to live the life which he has imagined, he will meet with a success unexpected in common hours.", "Henry David Thoreau"],
  ["In the long run, we shape our lives, and we shape ourselves.", "Eleanor Roosevelt"],
  ["I learned that courage was not the absence of fear, but the triumph over it.", "Nelson Mandela"],
  ["Education is the passport to the future, for tomorrow belongs to those who prepare for it today.", "Malcolm X"],
  ["One child, one teacher, one book, one pen can change the world.", "Malala Yousafzai"],
  ["Determine never to be idle. No person will have occasion to complain of the want of time who never loses any.", "Thomas Jefferson"],
  ["Lost time is never found again.", "Benjamin Franklin"],
  ["Well done is better than well said.", "Benjamin Franklin"],
  ["Diligence is the mother of good luck.", "Benjamin Franklin"],
  ["Have no fear of perfection. You'll never reach it.", "Salvador Dalí"],
  ["Slow and steady wins the race.", "Aesop"],
  ["Great works are performed not by strength but by perseverance.", "Samuel Johnson"],
  ["Great things are done by a series of small things brought together.", "Vincent van Gogh"],
  ["If you hear a voice within you say ‘you cannot paint,’ then by all means paint, and that voice will be silenced.", "Vincent van Gogh"],
  ["Optimism is the faith that leads to achievement. Nothing can be done without hope and confidence.", "Helen Keller"],
  ["Alone we can do so little; together we can do so much.", "Helen Keller"],
  ["Life is not easy for any of us. But what of that? We must have perseverance and above all confidence in ourselves.", "Marie Curie"],
  ["Nothing is impossible. The word itself says ‘I'm possible’!", "Audrey Hepburn"],
  ["Do the best you can until you know better. Then when you know better, do better.", "Maya Angelou"],
  ["Study hard what interests you the most in the most undisciplined, irreverent and original manner possible.", "Richard Feynman"],
  ["Knowledge itself is power.", "Francis Bacon"],
  ["Always bear in mind that your own resolution to succeed is more important than any other one thing.", "Abraham Lincoln"],
  ["Perfection is not attainable, but if we chase perfection we can catch excellence.", "Vince Lombardi"],
  ["The only limit to our realization of tomorrow will be our doubts of today.", "Franklin D. Roosevelt"],
  ["Life shrinks or expands in proportion to one's courage.", "Anaïs Nin"],
  ["Waste no more time arguing about what a good man should be. Be one.", "Marcus Aurelius"],
  ["Very little is needed to make a happy life; it is all within yourself, in your way of thinking.", "Marcus Aurelius"],
  ["Never let the future disturb you. You will meet it, if you have to, with the same weapons of reason which today arm you against the present.", "Marcus Aurelius"],
  ["If it is not right, do not do it; if it is not true, do not say it.", "Marcus Aurelius"],
  ["As long as you live, keep learning how to live.", "Seneca"],
  ["Difficulties strengthen the mind, as labor does the body.", "Seneca"],
  ["Begin at once to live, and count each separate day as a separate life.", "Seneca"],
  ["It is not because things are difficult that we do not dare; it is because we do not dare that they are difficult.", "Seneca"],
  ["We suffer more often in imagination than in reality.", "Seneca"],
  ["No man was ever wise by chance.", "Seneca"],
  ["While we teach, we learn.", "Seneca"],
  ["No great thing is created suddenly.", "Epictetus"],
  ["Only the educated are free.", "Epictetus"],
  ["Men are disturbed not by things, but by the views which they take of things.", "Epictetus"],
  ["If you want to improve, be content to be thought foolish and stupid.", "Epictetus"],
  ["Pleasure in the job puts perfection in the work.", "Aristotle"],
  ["For the things we have to learn before we can do them, we learn by doing them.", "Aristotle"],
  ["We become just by doing just acts, temperate by doing temperate acts, brave by doing brave acts.", "Aristotle"],
  ["All men by nature desire to know.", "Aristotle"],
  ["Hope is a waking dream.", "Aristotle"],
  ["Wonder is the feeling of a philosopher, and philosophy begins in wonder.", "Plato"],
  ["The first and best victory is to conquer self.", "Plato"],
  ["The unexamined life is not worth living.", "Socrates"],
  ["Is it not pleasant to learn with a constant perseverance and application?", "Confucius"],
  ["The superior man is modest in his speech, but exceeds in his actions.", "Confucius"],
  ["When we see men of worth, we should think of equaling them.", "Confucius"],
  ["Learn as if you could not reach your object, and were always fearing also lest you should lose it.", "Confucius"],
  ["To see what is right and not to do it is want of courage.", "Confucius"],
  ["Knowing others is intelligence; knowing yourself is true wisdom.", "Laozi"],
  ["He who conquers others is strong; he who conquers himself is mighty.", "Laozi"],
  ["Great acts are made up of small deeds.", "Laozi"],
  ["Learning must never stop.", "Xunzi"],
  ["Without accumulating small steps, one cannot travel a thousand miles.", "Xunzi"],
  ["Drop by drop is the water pot filled. Likewise, the wise man, gathering it little by little, fills himself with good.", "The Buddha"],
  ["Dripping water hollows out stone, not through force but through persistence.", "Ovid"],
  ["Be patient and tough; someday this pain will be useful to you.", "Ovid"],
  ["They can because they think they can.", "Virgil"],
  ["Fortune favors the bold.", "Virgil"],
  ["Dare to be wise; begin!", "Horace"],
  ["Seize the day, and put as little trust as you can in tomorrow.", "Horace"],
  ["Practice is the best of all instructors.", "Publilius Syrus"],
  ["Anyone can hold the helm when the sea is calm.", "Publilius Syrus"],
  ["Heaven never helps the man who will not act.", "Sophocles"],
  ["Leave no stone unturned.", "Euripides"],
  ["Life is short, the art long, opportunity fleeting.", "Hippocrates"],
  ["Wherever the art of medicine is loved, there is also a love of humanity.", "Hippocrates"],
  ["The mind is not a vessel to be filled, but a fire to be kindled.", "Plutarch"],
  ["There is no royal road to geometry.", "Euclid"],
  ["Give me a place to stand, and I shall move the earth.", "Archimedes"],
  ["Become such as you are, having learned what that is.", "Pindar"],
  ["A sound mind in a sound body.", "Juvenal"],
  ["Little by little does the trick.", "Aesop"],
  ["Self-help is the best help.", "Aesop"],
  ["Union gives strength.", "Aesop"],
  ["Consider your origin: you were not made to live like brutes, but to follow virtue and knowledge.", "Dante Alighieri"],
  ["Iron rusts from disuse, stagnant water loses its purity, and in cold weather becomes frozen; even so does inaction sap the vigor of the mind.", "Leonardo da Vinci"],
  ["I am still learning.", "Michelangelo"],
  ["Give light, and the darkness will disappear of itself.", "Desiderius Erasmus"],
  ["Our doubts are traitors, and make us lose the good we oft might win, by fearing to attempt.", "William Shakespeare"],
  ["We know what we are, but know not what we may be.", "William Shakespeare"],
  ["Things won are done; joy's soul lies in the doing.", "William Shakespeare"],
  ["Be not afraid of greatness: some are born great, some achieve greatness, and some have greatness thrust upon them.", "William Shakespeare"],
  ["Strong reasons make strong actions.", "William Shakespeare"],
  ["The fault, dear Brutus, is not in our stars, but in ourselves.", "William Shakespeare"],
  ["This above all: to thine own self be true.", "William Shakespeare"],
  ["The value of life lies not in the length of days, but in the use we make of them.", "Michel de Montaigne"],
  ["Diligence is the mother of good fortune.", "Miguel de Cervantes"],
  ["Reading maketh a full man; conference a ready man; and writing an exact man.", "Francis Bacon"],
  ["A wise man will make more opportunities than he finds.", "Francis Bacon"],
  ["It is not enough to have a good mind; the main thing is to use it well.", "René Descartes"],
  ["If I have seen further, it is by standing on the shoulders of giants.", "Isaac Newton"],
  ["If I have ever made any valuable discoveries, it has been owing more to patient attention than to any other talent.", "Isaac Newton"],
  ["The mind is its own place, and in itself can make a heaven of hell, a hell of heaven.", "John Milton"],
  ["Reading furnishes the mind only with materials of knowledge; it is thinking that makes what we read ours.", "John Locke"],
  ["All things excellent are as difficult as they are rare.", "Baruch Spinoza"],
  ["Today is victory over yourself of yesterday; tomorrow is your victory over lesser men.", "Miyamoto Musashi"],
  ["Little strokes fell great oaks.", "Benjamin Franklin"],
  ["Dost thou love life? Then do not squander time, for that's the stuff life is made of.", "Benjamin Franklin"],
  ["Never leave that till tomorrow which you can do today.", "Benjamin Franklin"],
  ["He that can have patience can have what he will.", "Benjamin Franklin"],
  ["Early to bed and early to rise makes a man healthy, wealthy, and wise.", "Benjamin Franklin"],
  ["What we hope ever to do with ease, we must learn first to do with diligence.", "Samuel Johnson"],
  ["Few things are impossible to diligence and skill.", "Samuel Johnson"],
  ["Talent develops in quiet places, character in the full current of human life.", "Johann Wolfgang von Goethe"],
  ["One must be something in order to do something.", "Johann Wolfgang von Goethe"],
  ["The best is the enemy of the good.", "Voltaire"],
  ["Have courage to use your own understanding.", "Immanuel Kant"],
  ["Perseverance and spirit have done wonders in all ages.", "George Washington"],
  ["Let us dare to read, think, speak, and write.", "John Adams"],
  ["Learning is not attained by chance; it must be sought for with ardor and attended to with diligence.", "Abigail Adams"],
  ["Great necessities call out great virtues.", "Abigail Adams"],
  ["What we obtain too cheap, we esteem too lightly.", "Thomas Paine"],
  ["Nothing contributes so much to tranquilize the mind as a steady purpose.", "Mary Shelley"],
  ["Impossible is a word to be found only in the dictionary of fools.", "Napoleon Bonaparte"],
  ["Things do not change; we change.", "Henry David Thoreau"],
  ["It is not enough to be busy. The question is: what are we busy about?", "Henry David Thoreau"],
  ["If you have built castles in the air, your work need not be lost; that is where they should be. Now put the foundations under them.", "Henry David Thoreau"],
  ["Do the thing you fear, and the death of fear is certain.", "Ralph Waldo Emerson"],
  ["Finish each day and be done with it. You have done what you could.", "Ralph Waldo Emerson"],
  ["Trust thyself: every heart vibrates to that iron string.", "Ralph Waldo Emerson"],
  ["Every artist was first an amateur.", "Ralph Waldo Emerson"],
  ["Write it on your heart that every day is the best day in the year.", "Ralph Waldo Emerson"],
  ["Man's mind, once stretched by a new idea, never regains its original dimensions.", "Oliver Wendell Holmes Sr."],
  ["Let us, then, be up and doing, with a heart for any fate; still achieving, still pursuing, learn to labor and to wait.", "Henry Wadsworth Longfellow"],
  ["Great is the art of beginning, but greater is the art of ending.", "Henry Wadsworth Longfellow"],
  ["Hope is the thing with feathers that perches in the soul.", "Emily Dickinson"],
  ["If I can stop one heart from breaking, I shall not live in vain.", "Emily Dickinson"],
  ["I am no bird; and no net ensnares me: I am a free human being with an independent will.", "Charlotte Brontë"],
  ["What do we live for, if it is not to make life less difficult for each other?", "George Eliot"],
  ["No one is useless in this world who lightens the burdens of another.", "Charles Dickens"],
  ["A man who dares to waste one hour of time has not discovered the value of life.", "Charles Darwin"],
  ["Chance favors only the prepared mind.", "Louis Pasteur"],
  ["Let me tell you the secret that has led me to my goal. My strength lies solely in my tenacity.", "Louis Pasteur"],
  ["Even the darkest night will end and the sun will rise.", "Victor Hugo"],
  ["He who opens a school door, closes a prison.", "Victor Hugo"],
  ["The two most powerful warriors are patience and time.", "Leo Tolstoy"],
  ["Everyone thinks of changing the world, but no one thinks of changing himself.", "Leo Tolstoy"],
  ["I do the very best I know how, the very best I can; and I mean to keep on doing so until the end.", "Abraham Lincoln"],
  ["If you want to lift yourself up, lift up someone else.", "Booker T. Washington"],
  ["Excellence is to do a common thing in an uncommon way.", "Booker T. Washington"],
  ["Character is power.", "Booker T. Washington"],
  ["Nothing ever comes to one, that is worth having, except as a result of hard work.", "Booker T. Washington"],
  ["How very little can be done under the spirit of fear.", "Florence Nightingale"],
  ["Rather, ten times, die in the surf, heralding the way to a new world, than stand idly on the shore.", "Florence Nightingale"],
  ["Were there none who were discontented with what they have, the world would never reach anything better.", "Florence Nightingale"],
  ["The door that nobody else will go in at seems always to swing open widely for me.", "Clara Barton"],
  ["I may be compelled to face danger, but never fear it.", "Clara Barton"],
  ["It is not easy to be a pioneer, but oh, it is fascinating!", "Elizabeth Blackwell"],
  ["Failure is impossible.", "Susan B. Anthony"],
  ["Courage is resistance to fear, mastery of fear, not absence of fear.", "Mark Twain"],
  ["Always do right. This will gratify some people and astonish the rest.", "Mark Twain"],
  ["Habit is habit, and not to be flung out of the window, but coaxed downstairs a step at a time.", "Mark Twain"],
  ["Experience is the name everyone gives to their mistakes.", "Oscar Wilde"],
  ["To be what we are, and to become what we are capable of becoming, is the only end of life.", "Robert Louis Stevenson"],
  ["He who has a why to live can bear almost any how.", "Friedrich Nietzsche"],
  ["What does not kill me makes me stronger.", "Friedrich Nietzsche"],
  ["Life can only be understood backwards; but it must be lived forwards.", "Søren Kierkegaard"],
  ["Act as if what you do makes a difference. It does.", "William James"],
  ["Before anything else, preparation is the key to success.", "Alexander Graham Bell"],
  ["There is no substitute for hard work.", "Thomas Edison"],
  ["I never did a day's work in my life. It was all fun.", "Thomas Edison"],
  ["Many of life's failures are people who did not realize how close they were to success when they gave up.", "Thomas Edison"],
  ["Failure is simply the opportunity to begin again, this time more intelligently.", "Henry Ford"],
  ["Anyone who stops learning is old, whether at twenty or eighty.", "Henry Ford"],
  ["Nothing is particularly hard if you divide it into small jobs.", "Henry Ford"],
  ["To strive, to seek, to find, and not to yield.", "Alfred, Lord Tennyson"],
  ["I am the master of my fate, I am the captain of my soul.", "William Ernest Henley"],
  ["If you can fill the unforgiving minute with sixty seconds' worth of distance run, yours is the Earth and everything that's in it.", "Rudyard Kipling"],
  ["Ah, but a man's reach should exceed his grasp, or what's a heaven for?", "Robert Browning"],
  ["Every noble work is at first impossible.", "Thomas Carlyle"],
  ["Quality is never an accident; it is always the result of intelligent effort.", "John Ruskin"],
  ["Great things are done when men and mountains meet.", "William Blake"],
  ["The great aim of education is not knowledge but action.", "Herbert Spencer"],
  ["Be ashamed to die until you have won some victory for humanity.", "Horace Mann"],
  ["Persistence and determination alone are omnipotent.", "Calvin Coolidge"],
  ["Education must not simply teach work; it must teach life.", "W.E.B. Du Bois"],
  ["Education is the key to unlock the golden door of freedom.", "George Washington Carver"],
  ["Where there is no vision, there is no hope.", "George Washington Carver"],
  ["The secret of success in life is for a man to be ready for his opportunity when it comes.", "Benjamin Disraeli"],
  ["I am not afraid; I was born to do this.", "Joan of Arc"],
  ["Our greatest glory is not in never falling, but in rising every time we fall.", "Oliver Goldsmith"],
  ["The good physician treats the disease; the great physician treats the patient who has the disease.", "William Osler"],
  ["Listen to your patient; he is telling you the diagnosis.", "William Osler"],
  ["The practice of medicine is an art, not a trade; a calling, not a business.", "William Osler"],
  ["To study the phenomena of disease without books is to sail an uncharted sea, while to study books without patients is not to go to sea at all.", "William Osler"],
  ["The reward for work well done is the opportunity to do more.", "Jonas Salk"],
  ["The purpose of human life is to serve, and to show compassion and the will to help others.", "Albert Schweitzer"],
  ["Keep your eyes on the stars, and your feet on the ground.", "Theodore Roosevelt"],
  ["The credit belongs to the man who is actually in the arena, who, at the worst, if he fails, at least fails while daring greatly.", "Theodore Roosevelt"],
  ["Nothing in the world is worth having or worth doing unless it means effort, pain, difficulty.", "Theodore Roosevelt"],
  ["Imagination is more important than knowledge.", "Albert Einstein"],
  ["Strive not to be a success, but rather to be of value.", "Albert Einstein"],
  ["It is the supreme art of the teacher to awaken joy in creative expression and knowledge.", "Albert Einstein"],
  ["One never notices what has been done; one can only see what remains to be done.", "Marie Curie"],
  ["Be less curious about people and more curious about ideas.", "Marie Curie"],
  ["Strength does not come from physical capacity. It comes from an indomitable will.", "Mahatma Gandhi"],
  ["I am an optimist. It does not seem too much use being anything else.", "Winston Churchill"],
  ["To improve is to change; to be perfect is to change often.", "Winston Churchill"],
  ["The only thing we have to fear is fear itself.", "Franklin D. Roosevelt"],
  ["You must do the thing you think you cannot do.", "Eleanor Roosevelt"],
  ["Leadership and learning are indispensable to each other.", "John F. Kennedy"],
  ["We choose to do these things not because they are easy, but because they are hard.", "John F. Kennedy"],
  ["Everybody can be great, because anybody can serve.", "Martin Luther King Jr."],
  ["The ultimate measure of a man is not where he stands in moments of comfort and convenience, but where he stands at times of challenge and controversy.", "Martin Luther King Jr."],
  ["Darkness cannot drive out darkness; only light can do that.", "Martin Luther King Jr."],
  ["The function of education is to teach one to think intensively and to think critically.", "Martin Luther King Jr."],
  ["You must never be fearful about what you are doing when it is right.", "Rosa Parks"],
  ["Do not judge me by my successes; judge me by how many times I fell down and got back up again.", "Nelson Mandela"],
  ["After climbing a great hill, one only finds that there are many more hills to climb.", "Nelson Mandela"],
  ["Not all of us can do great things. But we can do small things with great love.", "Mother Teresa"],
  ["Life is either a daring adventure or nothing.", "Helen Keller"],
  ["Although the world is full of suffering, it is full also of the overcoming of it.", "Helen Keller"],
  ["Character cannot be developed in ease and quiet. Only through experience of trial and suffering can the soul be strengthened.", "Helen Keller"],
  ["The more one does and sees and feels, the more one is able to do.", "Amelia Earhart"],
  ["Adventure is worthwhile in itself.", "Amelia Earhart"],
  ["How wonderful it is that nobody need wait a single moment before starting to improve the world.", "Anne Frank"],
  ["Whoever is happy will make others happy too.", "Anne Frank"],
  ["All we have to decide is what to do with the time that is given us.", "J.R.R. Tolkien"],
  ["Even the smallest person can change the course of the future.", "J.R.R. Tolkien"],
  ["Not all those who wander are lost.", "J.R.R. Tolkien"],
  ["The world breaks everyone, and afterward many are strong at the broken places.", "Ernest Hemingway"],
  ["If you don't like something, change it. If you can't change it, change your attitude.", "Maya Angelou"],
  ["You can't use up creativity. The more you use, the more you have.", "Maya Angelou"],
  ["If there's a book that you want to read, but it hasn't been written yet, then you must write it.", "Toni Morrison"],
  ["Hold fast to dreams, for if dreams die, life is a broken-winged bird that cannot fly.", "Langston Hughes"],
  ["The best way out is always through.", "Robert Frost"],
  ["In three words I can sum up everything I've learned about life: it goes on.", "Robert Frost"],
  ["When we are no longer able to change a situation, we are challenged to change ourselves.", "Viktor Frankl"],
  ["I fear not the man who has practiced 10,000 kicks once, but I fear the man who has practiced one kick 10,000 times.", "Bruce Lee"],
  ["Do not pray for an easy life; pray for the strength to endure a difficult one.", "Bruce Lee"],
  ["I hated every minute of training, but I said, ‘Don't quit. Suffer now and live the rest of your life as a champion.’", "Muhammad Ali"],
  ["A life is not important except in the impact it has on other lives.", "Jackie Robinson"],
  ["It's hard to beat a person who never gives up.", "Babe Ruth"],
  ["In order to make dreams come into reality, it takes an awful lot of determination, dedication, self-discipline, and effort.", "Jesse Owens"],
  ["Never underestimate the power of dreams and the influence of the human spirit.", "Wilma Rudolph"],
  ["Success is no accident. It is hard work, perseverance, learning, studying, sacrifice and most of all, love of what you are doing.", "Pelé"],
  ["Everything negative, pressure, challenges, is all an opportunity for me to rise.", "Kobe Bryant"],
  ["A champion is defined not by their wins, but by how they can recover when they fall.", "Serena Williams"],
  ["Do not let what you cannot do interfere with what you can do.", "John Wooden"],
  ["Be quick, but don't hurry.", "John Wooden"],
  ["Make each day your masterpiece.", "John Wooden"],
  ["Success is a journey, not a destination. The doing is often more important than the outcome.", "Arthur Ashe"],
  ["Your time is limited, so don't waste it living someone else's life.", "Steve Jobs"],
  ["Have the courage to follow your heart and intuition.", "Steve Jobs"],
  ["If you are working on something that you really care about, you don't have to be pushed. The vision pulls you.", "Steve Jobs"],
  ["Science is a way of thinking much more than it is a body of knowledge.", "Carl Sagan"],
  ["That's one small step for man, one giant leap for mankind.", "Neil Armstrong"],
  ["Remember to look up at the stars and not down at your feet.", "Stephen Hawking"],
  ["However difficult life may seem, there is always something you can do and succeed at.", "Stephen Hawking"],
  ["The first principle is that you must not fool yourself, and you are the easiest person to fool.", "Richard Feynman"],
  ["What I cannot create, I do not understand.", "Richard Feynman"],
  ["Self-education is, I firmly believe, the only kind of education there is.", "Isaac Asimov"],
  ["You fail only if you stop writing.", "Ray Bradbury"],
  ["Discipline is the bridge between goals and accomplishment.", "Jim Rohn"],
  ["You don't have to be great to start, but you have to start to be great.", "Zig Ziglar"],
  ["Inaction breeds doubt and fear. Action breeds confidence and courage.", "Dale Carnegie"],
  ["Whatever the mind of man can conceive and believe, it can achieve.", "Napoleon Hill"],
  ["The biggest adventure you can take is to live the life of your dreams.", "Oprah Winfrey"],
  ["Success isn't about how much money you make; it's about the difference you make in people's lives.", "Michelle Obama"],
  ["Change will not come if we wait for some other person or some other time. We are the ones we've been waiting for.", "Barack Obama"],
  ["Fight for the things that you care about, but do it in a way that will lead others to join you.", "Ruth Bader Ginsburg"],
  ["When the whole world is silent, even one voice becomes powerful.", "Malala Yousafzai"],
  ["Never be limited by other people's limited imaginations.", "Mae Jemison"],
  ["Like what you do, and then you will do your best.", "Katherine Johnson"],
  ["A ship in port is safe, but that's not what ships are built for.", "Grace Hopper"],
  ["That brain of mine is something more than merely mortal, as time will show.", "Ada Lovelace"],
  ["What you do makes a difference, and you have to decide what kind of difference you want to make.", "Jane Goodall"],
  ["The whole world opened to me when I learned to read.", "Mary McLeod Bethune"],
  ["If they don't give you a seat at the table, bring a folding chair.", "Shirley Chisholm"],
  ["Feet, what do I need you for when I have wings to fly?", "Frida Kahlo"],
  ["I've been absolutely terrified every moment of my life, and I've never let it keep me from doing a single thing I wanted to do.", "Georgia O'Keeffe"],
  ["The worst enemy to creativity is self-doubt.", "Sylvia Plath"],
  ["Have regular hours for work and play; make each day both useful and pleasant.", "Louisa May Alcott"],
  ["Isn't it nice to think that tomorrow is a new day with no mistakes in it yet?", "L.M. Montgomery"],
  ["You have brains in your head. You have feet in your shoes. You can steer yourself any direction you choose.", "Dr. Seuss"],
  ["Today you are You, that is truer than true. There is no one alive who is Youer than You.", "Dr. Seuss"],
  ["Often when you think you're at the end of something, you're at the beginning of something else.", "Fred Rogers"],
  ["In the depth of winter, I finally learned that within me there lay an invincible summer.", "Albert Camus"],
  ["You can't cross the sea merely by standing and staring at the water.", "Rabindranath Tagore"],
  ["Arise, awake, and stop not till the goal is reached.", "Swami Vivekananda"],
  ["Dream is not that which you see while sleeping; it is something that does not let you sleep.", "A.P.J. Abdul Kalam"],
  ["If you want to shine like a sun, first burn like a sun.", "A.P.J. Abdul Kalam"],
  ["Do your little bit of good where you are; it's those little bits of good put together that overwhelm the world.", "Desmond Tutu"],
  ["Knowledge is of no value unless you put it into practice.", "Anton Chekhov"],
  ["Experience is not what happens to a man; it is what a man does with what happens to him.", "Aldous Huxley"],
  ["Those who cannot change their minds cannot change anything.", "George Bernard Shaw"],
  ["A problem is a chance for you to do your best.", "Duke Ellington"],
  ["Just don't give up trying to do what you really want to do.", "Ella Fitzgerald"],
  ["To achieve great things, two things are needed: a plan, and not quite enough time.", "Leonard Bernstein"],
  ["All adventures, especially into new territory, are scary.", "Sally Ride"],
  ["By endurance we conquer.", "Ernest Shackleton"],
  ["In any given moment we have two options: to step forward into growth or to step back into safety.", "Abraham Maslow"],
  ["Ability is what you're capable of doing. Motivation determines what you do. Attitude determines how well you do it.", "Lou Holtz"],
  ["Opportunities multiply as they are seized.", "Sun Tzu"],
  ["Courage is the most important of all the virtues, because without courage you can't practice any other virtue consistently.", "Maya Angelou"],
  ["Knowledge is love and light and vision.", "Helen Keller"],
  ["A man is but the product of his thoughts. What he thinks, he becomes.", "Mahatma Gandhi"],
  ["An ounce of practice is worth more than tons of preaching.", "Mahatma Gandhi"],
  ["Learn everything you can, anytime you can, from anyone you can; there will always come a time when you will be grateful you did.", "Sarah Caldwell"],
  ["I am learning all the time. The tombstone will be my diploma.", "Eartha Kitt"],
  ["There are no shortcuts to any place worth going.", "Beverly Sills"],
  ["You may be disappointed if you fail, but you are doomed if you don't try.", "Beverly Sills"],
  ["Patience is bitter, but its fruit is sweet.", "Jean-Jacques Rousseau"],
  ["Rome was not built in a day.", "John Heywood"],
  ["Nothing is impossible to a willing heart.", "John Heywood"],
  ["Patience, persistence and perspiration make an unbeatable combination for success.", "Napoleon Hill"],
  ["Dream big and dare to fail.", "Norman Vaughan"],
  ["I am a part of all that I have met.", "Alfred, Lord Tennyson"],
  ["Hope is being able to see that there is light despite all of the darkness.", "Desmond Tutu"],
  ["Knowledge will give you power, but character respect.", "Bruce Lee"],
  ["Mistakes are always forgivable, if one has the courage to admit them.", "Bruce Lee"],
  ["The most effective way to do it, is to do it.", "Amelia Earhart"],
  ["Perseverance is failing nineteen times and succeeding the twentieth.", "Julie Andrews"],
  ["We are all in the gutter, but some of us are looking at the stars.", "Oscar Wilde"],
  ["Courage is being scared to death, but saddling up anyway.", "John Wayne"]
];
function todaysQuote(){
  const t = todayISO(), n = Math.floor(Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10)) / 864e5), N = DAILY_QUOTES.length;
  return DAILY_QUOTES[((n * 37) % N + N) % N];
}
const streakOf = () => { const s = Object.assign({cur: 0, best: 0, last: ""}, (!STREAK_HIDDEN && state.settings && state.settings.streak) || {}); if (s.last && s.last < addDays(todayISO(), -1)) s.cur = 0; return s; };
// The streak the student actually sees: the gentle one when it is on
// The streak that rewards (stickers, Term Goals, companion props) follow: study days in a row (a task finished, focus or logged time,
// a checklist step, flashcards; rest days don't break it), whichever streak is shown. Falls back to the task streak before it loads.
const rewardStreak = () => { if (STREAK_HIDDEN) return {cur: 0, best: 0}; try { if (window.SBSTREAK && SBSTREAK.state) { const r = SBSTREAK.state(); return {cur: Number(r.run) || 0, best: Number(r.best) || 0}; } } catch (e) {} const s = streakOf(); return {cur: s.cur, best: s.best}; };
const shownStreak = () => { if (window.SBSTREAK && SBSTREAK.on()) { const r = SBSTREAK.state(); return {cur: r.run, best: r.best}; } const s = streakOf(); return {cur: s.cur, best: s.best}; };
function streakLine(){
  if (window.SBSTREAK && SBSTREAK.on()) return SBSTREAK.line();
  const s = streakOf(), today = s.last === todayISO();
  if (!s.cur) return "Make progress on a task today to start a streak.";
  return `🔥 ${s.cur}-day streak${today ? "" : " (make progress today to keep it)"}.${s.best > s.cur ? ` Your best is ${s.best} days.` : ""}`;
}
function isProgress(a, b){
  if (!a || !b) return false;
  const r = {todo: 0, doing: 1, done: 2};
  if ((r[b.status] || 0) > (r[a.status] || 0)) return true;
  if ((Number(b.pct) || 0) > (Number(a.pct) || 0)) return true;
  const ca = (a.checklist || []).filter(x => x.done).length, cb = (b.checklist || []).filter(x => x.done).length;
  return cb > ca;
}
function noteProgress(){
  // streaks are hidden for now, and nothing about them is recorded either
  if (STREAK_HIDDEN) return;
  const d = todayISO(), s = streakOf();
  if (s.last === d) return;
  s.cur = s.last === addDays(d, -1) ? s.cur + 1 : 1; s.last = d; s.best = Math.max(s.best || 0, s.cur);
  state.settings = Object.assign({}, state.settings, {streak: s});
  saveSettings();
}

function qodPop(html, cls){
  const old = document.getElementById("qod"); if (old) old.remove();
  const w = document.createElement("div"); w.id = "qod"; w.className = "qod-wrap " + (cls || "");
  w.innerHTML = `<div class="qod" role="dialog" aria-modal="true" aria-labelledby="qodT">${html}</div>`;
  document.body.appendChild(w);
  const close = () => { w.classList.add("out"); setTimeout(() => w.remove(), 260); document.removeEventListener("keydown", esc2); };
  const esc2 = e => { if (e.key === "Escape") close(); };
  // it showed up on its own, often mid-click somewhere else: only its own buttons (or Escape) put it away, never a tap beside it
  w.addEventListener("click", e => { if (e.target.closest("[data-qod-close]")) close(); });
  document.addEventListener("keydown", esc2);
  requestAnimationFrame(() => w.classList.add("in"));
  const b = w.querySelector("[data-qod-close]"); if (b) b.focus();
}
// The daily quote pop-up is switched off for now (the code stays). Set to true to bring back the pop-up and its Settings rows.
const DAILY_QUOTE_ON = false;
function dailyQuote(force){
  if (!force && !DAILY_QUOTE_ON) return;
  if (!force && styleCfg().quotes === false) return;
  if (!force && navigator.webdriver && !window.__qodTest) return;
  const d = todayISO();
  let last = ""; try { last = localStorage.getItem("studyboard:quoteDay") || ""; } catch(e) {}
  if (!force && last === d) return;
  if (!force && (dlg.open || document.getElementById("qod") || document.hidden)) { setTimeout(() => dailyQuote(false), 4000); return; }
  try { localStorage.setItem("studyboard:quoteDay", d); } catch(e) {}
  const [q, who] = todaysQuote();
  window.__sbQuoteAt = Date.now();   // the one-time intros (Discord, feature intros) give it a couple of minutes before they show
  qodPop(`<div class="qod-eyebrow">${esc(new Date().toLocaleDateString(undefined, {weekday: "long", month: "long", day: "numeric"}))}</div>
    <p class="qod-q" id="qodT">“${esc(q)}”</p>${who ? `<p class="qod-who">${esc(who)}</p>` : ""}
    ${STREAK_HIDDEN ? "" : `<p class="qod-streak">${esc(streakLine())}</p>`}
    <div class="qod-foot"><button type="button" class="btn primary" data-qod-close>Let's Go</button></div>`);
}

/* Weekly class schedule */
// Course colors, around the color wheel: each one clearly apart from the rest (at least 13 apart by CIEDE2000; near-twins were dropped
// in Nov 2026: Tangerine, Magenta, Green, Teal, Indigo, Charcoal, Brown). Courses already using a dropped color keep it, as a custom color.
const COURSE_COLORS = ["#DC2626", "#9F1239", "#D6386F", "#7A1F6E", "#9A4FD1", "#1E3A8A", "#3B6FE0", "#1D9BB8", "#0F766E", "#1E9E74", "#65A30D", "#CDB022", "#B7860B", "#E0673B", "#5E6B7E"];
const COURSE_COLOR_NAMES = ["Red", "Wine", "Raspberry", "Plum", "Purple", "Navy", "Blue", "Ocean", "Deep Teal", "Emerald", "Lime", "Mustard", "Gold", "Coral", "Slate Gray"];
const MEET_KINDS = ["Lecture", "Lab", "Discussion", "Tutorial", "Office Hours", "Other"];
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
const DAY_SHORT = {1: "M", 2: "T", 3: "W", 4: "Th", 5: "F", 6: "Sa", 0: "Su"};
const toMin = t => { const [h, m] = String(t || "0:0").split(":").map(Number); return h * 60 + (m || 0); };
function parseTimeRange(s){
  const m = String(s).match(/(\d{1,2})(?:[:.](\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?\s*(?:-|–|—|to)\s*(\d{1,2})(?:[:.](\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?/i);
  if (!m) return null;
  let sh = +m[1], sm = +(m[2] || 0), eh = +m[4], em = +(m[5] || 0);
  const a1 = m[3] && m[3][0].toLowerCase(), a2 = m[6] && m[6][0].toLowerCase();
  const to24 = (h, ap) => ap === "p" ? (h % 12) + 12 : ap === "a" ? h % 12 : h;
  eh = a2 ? to24(eh, a2) : (eh < 8 ? eh + 12 : eh);
  if (a1) sh = to24(sh, a1); else if (a2 === "p" && sh < 12 && sh + 12 <= eh) sh += 12; else if (!a2 && sh < 8) sh += 12;
  // No AM or PM, and an early start made the end come first ("T 7-8:15"): both are evening times
  if (!a1 && !a2 && eh < 12 && eh * 60 + em <= sh * 60 + sm && (eh + 12) * 60 + em > sh * 60 + sm) eh += 12;
  if (sh > 23 || eh > 23 || sm > 59 || em > 59 || eh * 60 + em <= sh * 60 + sm) return null;
  return {start: pad(sh) + ":" + pad(sm), end: pad(eh) + ":" + pad(em)};
}
function parseMeetings(text, kind, where){
  const out = [];
  String(text || "").split(/;|\n|\s\/\s|,\s(?=[A-Z][a-z]*\s*(?:lab|discussion|recitation)\b)/i).forEach(part => {
    const days = SY.meetingDays(part), tr = parseTimeRange(part);
    if (days.length && tr) out.push({id: uid(), kind: /\blab\b/i.test(part) ? "Lab" : /tutorial|\btut\b/i.test(part) ? "Tutorial" : /discussion|recitation|\bdis\b/i.test(part) ? "Discussion" : kind || "Lecture", days, start: tr.start, end: tr.end, where: where || ""});
  });
  return out;
}
const daysLabel = ds => WEEK_ORDER.filter(d => ds.includes(d)).map(d => DAY_SHORT[d]).join("");
/* School days: days off and a rotating class cycle (the rules are SBSCHOOL, in the calendar core) */
// Public holidays follow your home time zone (where your school is)
const schoolZone = () => { try { const h = window.SBTZ && SBTZ.schoolZone(); return h || Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { return ""; } };
const schoolCfg = () => { if (window.SBSCHOOL) SBSCHOOL.zone(schoolZone()); return (state.settings && state.settings.school) || null; };
const cycOn = () => { const c = schoolCfg(); return !!(c && c.cycle && window.SBSCHOOL && SBSCHOOL.norm(c).cycle); };
// "Day 1, 4" or "A Days" for a rotating class time
const cycLabel = ks => { const c = schoolCfg(), abc = !!(c && c.cycle && c.cycle.names === "abc"), v = ks.slice().sort((a, b) => a - b); return abc ? v.map(k => String.fromCharCode(64 + k)).join(", ") + (v.length === 1 ? " Days" : " Days") : (v.length === 1 ? "Day " : "Days ") + v.join(", "); };
// When a class time meets, in words: its weekdays, or its cycle days
const meetWhen = m => m && Array.isArray(m.cyc) && m.cyc.length ? cycLabel(m.cyc) : daysLabel((m && m.days) || []);
// What today is at school: "Day 3", "B Day", or the name of a day off
function schoolDayText(d){
  const c = schoolCfg(), S = window.SBSCHOOL; if (!S) return "";
  const off = S.off(c, d); if (off) return off.name || "Day off";
  const k = S.dayOf(c, d); return k ? S.label(c, k) : "";
}
// Courses saved before class times existed still have a "Meets" line; read the times from it
const courseMeetings = c => Array.isArray(c.meetings) ? c.meetings : parseMeetings(c.schedule, "Lecture", c.room).concat(parseMeetings(c.office, "Office Hours"));
/* A class is known by its usual date, start and kind ("date|start|kind"): that's how a skipped or moved week, a class's own name, and the
   notes and files on its class page find it. So when a class time's start or kind is corrected, all of those go along with it.
   pairs: [the class time as it was, as it is now]. Gives {course: the fields to set on the course, items: [{kind, id, cls}]}, only what changes */
function classKeysMoved(c, pairs){
  const reKey = k => {
    const [d, s, ...rest] = String(k).split("|"), kind = rest.join("|"); let at = pairs.filter(([a]) => a.start === s && a.kind === kind);
    // two class times that start alike (Monday in one room, Wednesday in another) are told apart by the day
    if (at.length > 1 && isDate(d)) at = at.filter(([a]) => (a.days || []).includes(parse(d).getDay()));
    return at.length === 1 ? `${d}|${at[0][1].start}|${at[0][1].kind}` : k;
  };
  const out = {course: {}, items: []};
  ["meetMoves", "clsNames"].forEach(f => { const o = c[f]; if (!o || typeof o !== "object") return; const ks = Object.keys(o);
    if (ks.some(k => reKey(k) !== k)) out.course[f] = Object.fromEntries(ks.map(k => [reKey(k), o[k]])); });
  [["note", state.notes], ["file", state.files]].forEach(([kind, m]) => Object.values(m || {}).forEach(x => {
    if (x && x.cls && x.courseId === c.id && reKey(x.cls) !== x.cls) out.items.push({kind, id: x.id, cls: reKey(x.cls)}); }));
  return out;
}
// The class times on a course's colour band, always in one format
const DAY_ABBR = {1: "Mon", 2: "Tue", 3: "Wed", 4: "Thu", 5: "Fri", 6: "Sat", 0: "Sun"};
function meetDaysText(ds){
  const ord = WEEK_ORDER.filter(d => ds.includes(d));
  if (ord.length === 5 && [1, 2, 3, 4, 5].every(d => ord.includes(d))) return "Mon–Fri";
  return ord.map(d => DAY_ABBR[d]).join(", ");
}
function meetTimeText(a, b){
  const s = fmtTime(a), e = fmtTime(b), sm = s.match(/^(.*?)\s?([AaPp]\.?[Mm]\.?)$/), em = e.match(/^(.*?)\s?([AaPp]\.?[Mm]\.?)$/);
  return sm && em && sm[2].toUpperCase() === em[2].toUpperCase() ? `${sm[1]}–${e}` : `${s}–${e}`;
}
function courseTimesText(c){
  let ms = []; try { ms = courseMeetings(c).filter(m => m && m.kind !== "Office Hours" && ((Array.isArray(m.days) && m.days.length) || (Array.isArray(m.cyc) && m.cyc.length)) && m.start && m.end); } catch (e) { ms = []; }
  if (!ms.length) return String(c.schedule || "").trim();
  const main = ms.find(m => m.kind === "Lecture") || ms[0];
  if (main.cyc && main.cyc.length) { const same = ms.filter(m => m !== main && m.cyc && m.cyc.length && m.start === main.start && m.end === main.end), ks = [...new Set(main.cyc.concat(...same.map(m => m.cyc)))], extra = [...new Set(ms.filter(m => m !== main && !same.includes(m) && m.kind !== main.kind).map(m => m.kind))];
    return `${cycLabel(ks)} · ${meetTimeText(main.start, main.end)}${extra.length ? " + " + extra.join(", ") : ""}`; }
  const extra = [...new Set(ms.filter(m => m !== main && m.kind !== main.kind).map(m => m.kind))];
  const same = ms.filter(m => m.kind === main.kind && m !== main && m.start === main.start && m.end === main.end);
  const days = [...new Set(main.days.concat(...same.map(m => m.days)))];
  return `${meetDaysText(days)} · ${meetTimeText(main.start, main.end)}${extra.length ? " + " + extra.join(", ") : ""}`;
}
const meetingsSummary = ms => ms.filter(m => m.kind !== "Office Hours").map(m => `${meetWhen(m)} ${fmtTime(m.start)}–${fmtTime(m.end)}`).join("; ");
let schNoticeHtml = "";
// Week / Month: a switch in the Schedule's toolbar on wide screens; on a phone, an item in Options just under This Week
const schPhone = () => !!(window.matchMedia && matchMedia("(max-width:700px)").matches);
const schModeCtl = month => schPhone()
  ? `<button class="btn small" data-act="sch-mode" data-id="${month ? "week" : "month"}">${month ? "Week View" : "Month View"}</button>`
  : `<div class="segb sch-mode" role="group" aria-label="View"><button data-act="sch-mode" data-id="week" aria-pressed="${!month}">Week</button><button data-act="sch-mode" data-id="month" aria-pressed="${month}">Month</button></div>`;
// Computers and iPads (wider than a phone): Print, Notices and Calendar Sync sit level with the Schedule / Due Dates / Crunch tabs, at the
// right (schPillsFit), and the week's (or month's) arrows, the Week / Month switch and the settings gear are in the top of the schedule itself
const schDesk = () => !!(window.matchMedia && matchMedia("(min-width:701px)").matches);
{ let was = null; try { const q = matchMedia("(min-width:701px)"), f = () => { if (was !== null && was !== q.matches && typeof ui !== "undefined" && ui.tab === "schedule") scheduleRender(); was = q.matches; }; f(); if (q.addEventListener) q.addEventListener("change", f); } catch (e) {} }
const schGear = () => `<button type="button" class="icon-btn sch-gear" data-act="sch-settings" aria-label="Schedule Settings" title="Schedule Settings: availability (work, shifts and protected time, so Today's Plan only uses free time) and your school schedule (term dates, days off, holidays and rotating days)"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></button>`;
const SCH_ARROW = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
// (each icon's drawing is centred in its 24 x 24 box, so it sits in the middle of its colour dot: tests/sch-month-keep.e2e.js)
// What kind of thing an event or class is, for its icon in the Schedule's month (drawn like a task's icon on Due Dates):
// a class by its meeting kind; an event by its label, a study group's meeting, or words in its title
const EV_KINDS = {
  lecture: ["Class", '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8M8 8.5h8M9.5 11.5h5"/>'],
  lab: ["Lab", '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M7.4 15h9.2"/>'],
  disc: ["Discussion or Tutorial", '<g transform="translate(0 1)"><path d="M4 5h11v8H8l-4 3z"/><path d="M15 9h5v8l-3-2h-6v-2"/></g>'],
  office: ["Office Hours", '<path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17M3 21h18"/><circle cx="15" cy="12" r="1"/>'],
  exam: ["Exam or Quiz", '<g transform="translate(0 2)"><path d="M12 3l9 4-9 4-9-4z"/><path d="M7 9.5V14c0 1.5 2.2 3 5 3s5-1.5 5-3V9.5"/></g>'],
  group: ["Study Group or Meeting", '<g transform="translate(.25 -.5)"><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c.5-3.5 3-5.5 6-5.5s5.5 2 6 5.5M15.5 14.5c2.5 0 4.6 1.6 5 5"/></g>'],
  work: ["Work or Shift", '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18"/>'],
  appt: ["Appointment", '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'],
  event: ["Event", '<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/>']
};
function evKind(o){
  const lab = String((o.type === "meet" ? o.label : o.label) || "").toLowerCase(), t = String(o.title || "").toLowerCase();
  if (o.type === "meet" || lab) {
    if (/office/.test(lab)) return "office";
    if (/lab|practical|clinical/.test(lab)) return "lab";
    if (DISC_KIND.test(lab)) return "disc";
    if (/exam|quiz|test|midterm/.test(lab)) return "exam";
    if (o.type === "meet" || /lecture|class/.test(lab)) return "lecture";
  }
  if (o.ev && o.ev.groupRef) return "group";
  if (/\b(exam|midterm|final|quiz|test)\b/.test(t)) return "exam";
  if (/\b(study group|group|project|team|meeting|meet up|meetup|study session|review session)\b/.test(t)) return "group";
  if (/\boffice hours?\b/.test(t)) return "office";
  if (/\b(lab|clinical|practicum)\b/.test(t)) return "lab";
  if (/\b(tutorial|discussion|seminar|recitation|workshop)\b/.test(t)) return "disc";
  if (/\b(lecture|class)\b/.test(t)) return "lecture";
  if (/\b(work|shift|job|internship)\b/.test(t)) return "work";
  if (/\b(appointment|appt|doctor|dentist|advisor|adviser|counsell?ing|therapy|interview|clinic)\b/.test(t)) return "appt";
  return "event";
}
const evIcon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(EV_KINDS[k] || EV_KINDS.event)[1]}</svg>`;
// The month: each day's classes and events, each with an icon for its kind (as tasks have on Due Dates), plus holidays and days
// off, so a month reads at a glance. A day picked lists everything on it underneath.
function viewScheduleMonth(){
  const today = todayISO();
  if (!ui.schMonth) ui.schMonth = today.slice(0, 7) + "-01";
  const m = parse(ui.schMonth), first = new Date(m.getFullYear(), m.getMonth(), 1), start = new Date(first); start.setDate(1 - first.getDay());
  const weeks = Math.ceil((first.getDay() + new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate()) / 7);
  const endD = new Date(start); endD.setDate(start.getDate() + weeks * 7 - 1);
  const lo = iso(start), hi = iso(endD), monthKey = ui.schMonth.slice(0, 7);
  const pick = ui.schPick && ui.schPick.slice(0, 7) === monthKey ? ui.schPick : today.slice(0, 7) === monthKey ? today : ui.schMonth;
  const evBy = {};
  try {
    schOccurrences(lo, hi).forEach(o => { if ((o.type !== "event" && o.type !== "meet") || o.skipped || o.ovn === "tail") return; o.kind = evKind(o); (evBy[o.date] = evBy[o.date] || []).push(o); });
    // exams and quizzes are on the month too (finals week reads at a glance); a tap opens the exam
    tasksArr().forEach(t => { if (!MILESTONE(t.type) || t.status === "done" || t.prepFor || !t.due || t.due < lo || t.due > hi) return;
      const tm = /^\d\d:\d\d$/.test(t.time || "") ? t.time : "";
      (evBy[t.due] = evBy[t.due] || []).push({type: "task", id: t.id, key: t.id, kind: "exam", title: t.title, color: colorOf(t.courseId), allDay: !tm, start: tm, end: tm ? minToT(Math.min(1439, tToMin(tm) + (t.type === "Exam" ? 120 : 60))) : "", where: t.location || "", course: courseOf(t.courseId), ttype: t.type, date: t.due}); });
    Object.values(evBy).forEach(l => l.sort((a, b) => (a.allDay ? "" : a.start || "").localeCompare(b.allDay ? "" : b.start || "")));
  } catch (e) { console.warn("schedule month: events", e); }
  const hol = {};
  try {
    const sc = schoolCfg() || {}, S = window.SBSCHOOL;
    if (S) {
      S.holidays(sc, lo, hi).forEach(h => { (hol[h.date] = hol[h.date] || []).push({name: h.name, off: !!(h.sure ? S.norm(sc).pub : h.ans === "off")}); });
      S.norm(sc).off.forEach(o => { for (let x = o.from > lo ? o.from : lo; x <= o.to && x <= hi; x = addDays(x, 1)) { const l = hol[x] = hol[x] || []; if (!l.some(y => y.name === o.name)) l.push({name: o.name || "Day off", off: true}); } });
    }
  } catch (e) {}
  const evTime = o => o.allDay ? "" : fmtTime(o.ds || o.start).replace(/:00(?= ?[AP]M)/, "").replace(/ ?([AP])M/, (x, a) => a.toLowerCase() + "m");
  const phone = schPhone(), per = phone ? 2 : 3;
  const dows = []; for (let i = 0; i < 7; i++) { const d = new Date(2023, 0, 1 + i); dows.push(`<div class="dow${i === 0 || i === 6 ? " wkend" : ""}" aria-hidden="true"><span class="dw-n">${d.toLocaleDateString(undefined, {weekday: "narrow"})}</span><span class="dw-s">${d.toLocaleDateString(undefined, {weekday: "short"})}</span><span class="dw-l">${d.toLocaleDateString(undefined, {weekday: "long"})}</span></div>`); }
  let cells = "", nMonth = 0; const kinds = new Set();
  const evName = o => o.type === "meet" ? `${o.title} ${o.label}` : o.title;
  for (let i = 0; i < weeks * 7; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    // (office hours are listed under the day, not in the cell, so the month isn't full of them)
    const k = iso(d), evs = evBy[k] || [], cellEvs = evs.filter(o => o.kind !== "office").sort((a, b) => (b.kind === "exam") - (a.kind === "exam")), out = d.getMonth() !== m.getMonth(), hl = hol[k] || [], holTxt = hl.map(h => h.name).join(", ");
    if (!out) { nMonth += evs.length; evs.forEach(o => kinds.add(o.kind)); }
    cells += `<button class="day${out ? " out" : ""}${k === today ? " is-today" : ""}${k < today ? " past" : ""}${d.getDay() === 0 || d.getDay() === 6 ? " wkend" : ""}${hl.length ? (hl.some(h => h.off) ? " hol hol-off" : " hol") : ""}" data-act="sch-mpick" data-id="${k}" tabindex="${k === pick ? 0 : -1}" aria-pressed="${k === pick}" aria-label="${esc(d.toLocaleDateString(undefined, {weekday: "long", month: "long", day: "numeric"}))}${holTxt ? ", " + esc(holTxt) : ""}, ${evs.length ? `${evs.length} event${evs.length === 1 ? "" : "s"}` : "no events"}"><span class="num">${d.getDate()}${k === today ? `<span class="num-t"> Today</span>` : ""}</span>${holTxt ? `<span class="day-hol${hl.some(h => h.off) ? " off" : ""}" title="${esc(holTxt)}" aria-hidden="true">${esc(holTxt)}</span>` : ""}<span class="dots" aria-hidden="true">${cellEvs.slice(0, per).map(o => `<span class="ci-row${o.kind === "exam" ? " big" : ""}" style="--c:${esc(o.color)}"><i class="ci" data-kind="${o.kind}" title="${esc((EV_KINDS[o.kind] || EV_KINDS.event)[0])}: ${esc(evName(o))}" style="--c:${esc(o.color)}">${evIcon(o.kind)}</i><span class="ci-t">${o.allDay ? "" : `<b class="smc-tm">${esc(evTime(o))}</b> `}${esc(o.title)}</span></span>`).join("")}${cellEvs.length > per ? `<b class="ci-more">+${cellEvs.length - per}<span class="ci-mw"> more</span></b>` : ""}</span></button>`;
  }
  const dayEvs = evBy[pick] || [], dayHol = hol[pick] || [], dayLabel = parse(pick).toLocaleDateString(undefined, {weekday: "long", month: "long", day: "numeric"});
  const isNow = monthKey === today.slice(0, 7), desk = schDesk();
  const mBar = `<div class="sch-bar"><button class="icon-btn" data-act="sch-mprev" aria-label="Previous month">${SCH_ARROW("M15 6l-6 6 6 6")}</button><span class="sch-range">${esc(m.toLocaleDateString(undefined, {month: "long", year: "numeric"}))}</span><button class="icon-btn" data-act="sch-mnext" aria-label="Next month">${SCH_ARROW("M9 6l6 6-6 6")}</button><button class="btn small" data-act="sch-mtoday" ${isNow ? 'disabled aria-pressed="true" title="You are viewing this month"' : 'aria-pressed="false"'}>This Month</button>${schModeCtl(true)}${schGear()}</div>`;
  const nav = desk ? `<div class="view-head sch-top sch-desk"><div class="sch-nav">${proBtns("schedule")}
</div></div>` : `<div class="view-head sch-top">
    <div class="sch-nav"><button class="icon-btn" data-act="sch-mprev" aria-label="Previous month">${SCH_ARROW("M15 6l-6 6 6 6")}</button>
    <span class="sch-range">${esc(m.toLocaleDateString(undefined, {month: "long", year: "numeric"}))}</span>
    <button class="icon-btn" data-act="sch-mnext" aria-label="Next month">${SCH_ARROW("M9 6l6 6-6 6")}</button>
    <button class="btn small" data-act="sch-mtoday" ${isNow ? 'disabled aria-pressed="true" title="You are viewing this month"' : 'aria-pressed="false"'}>This Month</button>${schModeCtl(true)}
    <button class="btn small" data-act="sch-settings" title="Availability (work, shifts and protected time, so Today's Plan only uses free time) and your school schedule (term dates, days off, holidays and rotating days)">Schedule Settings</button>${proBtns("schedule")}
</div></div>`;
  // Notices, as on the week: the month's summary and any course still without class times
  const withEv = new Set(eventsArr().map(e => e.courseId).filter(Boolean)), missingM = coursesArr().filter(c => !courseMeetings(c).length && !withEv.has(c.id));
  schNoticeHtml = `<p style="margin:0">${nMonth} event${nMonth === 1 ? "" : "s"} and classes in ${esc(m.toLocaleDateString(undefined, {month: "long"}))}. ${matchMedia("(pointer:coarse)").matches ? "Tap" : "Click"} a day to see it, or See Week to change a class.</p>${missingM.length ? `<div class="sch-ntc"><b>No class times yet</b><span class="mini">Add them so these courses show on your Schedule.</span><div class="sch-missing">${missingM.map(c => `<button class="chip" style="--c:${esc(c.color)}" data-act="edit-course" data-id="${esc(c.id)}"><span class="dot"></span>${esc(courseLabel(c))}: Add Class Times</button>`).join("")}</div></div>` : ""}`;
  const ntcBtnM = `<button class="btn small sch-ntc-btn" data-act="sch-notices" title="This month's summary${missingM.length ? " and courses missing class times" : ""}">Notices${missingM.length ? `<span class="sch-ntc-n">${missingM.length}</span>` : ""}</button>`;
  return nav.replace(/<\/div><\/div>$/, ntcBtnM + "</div></div>") + `
    <div class="cal sch-month" role="group" aria-label="${esc(m.toLocaleDateString(undefined, {month: "long", year: "numeric"}))}, ${nMonth} event${nMonth === 1 ? "" : "s"}. Arrow keys move between days.">${desk ? mBar : ""}${dows.join("")}${cells}</div>
    ${kinds.size ? `<div class="tl-legend smc-legend">${Object.keys(EV_KINDS).filter(k => kinds.has(k)).map(k => `<span><i class="tl-ic key">${evIcon(k)}</i>${esc(EV_KINDS[k][0])}</span>`).join("")}</div>` : ""}
    <h2 class="sec${pick === today ? " hl" : ""}"><span class="t">${esc(dayLabel)}</span><span class="n">${dayEvs.length || ""}</span><span class="spacer"></span><button type="button" class="btn small smc-week" data-act="sch-mweek" data-id="${pick}">See Week</button></h2>
    ${dayHol.length ? `<p class="mini smc-hol${dayHol.some(h => h.off) ? " off" : ""}">${esc(dayHol.map(h => h.name).join(", "))}${dayHol.some(h => h.off) ? " · no classes" : ""}</p>` : ""}
    ${dayEvs.length ? `<div class="cal-evlist">${dayEvs.map(o => `<button type="button" class="cal-evrow smc-row${o.kind === "exam" ? " smc-exam" : ""}" style="--c:${esc(o.color)}" ${o.type === "task" ? `data-act="edit-task" data-id="${esc(o.id)}"` : `data-act="sch-occ" data-type="${o.type}" data-id="${esc(o.id)}" data-key="${esc(o.key)}"`}><i class="smc-ic" title="${esc((EV_KINDS[o.kind] || EV_KINDS.event)[0])}">${evIcon(o.kind)}</i><span class="cal-evt">${o.type === "task" ? (o.start ? esc(fmtTime(o.start)) : esc(o.ttype)) : o.allDay ? "All day" : `${esc(fmtTime(o.ds || o.start))}–${esc(fmtTime(o.de || o.end))}`}</span><b>${esc(evName(o))}</b>${o.where ? `<span class="mini">${esc(o.where)}</span>` : o.course ? `<span class="mini">${esc(courseLabel(o.course))}</span>` : ""}</button>`).join("")}</div>`
      : `<div class="empty">Nothing on this day. <button class="link-btn" data-act="sch-add" data-date="${pick}">Add an Event</button></div>`}`;
}
function viewSchedule(){
  if (ui.schMode === "month") return viewScheduleMonth();
  const today = todayISO(), mon = ui.schWeek || mondayOf(today);
  const cs = coursesArr(), desk = schDesk();
  const wBar = `<div class="sch-bar"><button class="icon-btn" data-act="sch-prev" aria-label="Previous week">${SCH_ARROW("M15 6l-6 6 6 6")}</button><span class="sch-range">${esc(fmtShort(mon))} – ${esc(fmtShort(addDays(mon, 6)))}</span><button class="icon-btn" data-act="sch-next" aria-label="Next week">${SCH_ARROW("M9 6l6 6-6 6")}</button><button class="btn small" data-act="sch-today" ${mon === mondayOf(today) && ui.schDay == null ? 'disabled aria-pressed="true" title="You are viewing this week"' : 'aria-pressed="false"'}>This Week</button>${schModeCtl(false)}${schGear()}</div>`;
  const nav = desk ? `<div class="view-head sch-top sch-desk"><div class="sch-nav">${proBtns("schedule")}
</div></div>` : `<div class="view-head sch-top">
    <div class="sch-nav"><button class="icon-btn" data-act="sch-prev" aria-label="Previous week"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button>
    <span class="sch-range">${esc(fmtShort(mon))} – ${esc(fmtShort(addDays(mon, 6)))}</span>
    <button class="icon-btn" data-act="sch-next" aria-label="Next week"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button>
    <button class="btn small" data-act="sch-today" ${mon === mondayOf(today) && ui.schDay == null ? 'disabled aria-pressed="true" title="You are viewing this week"' : 'aria-pressed="false"'}>This Week</button>${schModeCtl(false)}
    <button class="btn small" data-act="sch-settings" title="Availability (work, shifts and protected time, so Today's Plan only uses free time) and your school schedule (term dates, days off, holidays and rotating days)">Schedule Settings</button>${proBtns("schedule")}
</div></div>`;
  const withEvents = new Set(eventsArr().map(e => e.courseId).filter(Boolean));
  const missing = cs.filter(c => !courseMeetings(c).length && !withEvents.has(c.id));
  const hasAny = cs.some(c => courseMeetings(c).length) || eventsArr().length || availBlocks().length;
  // Nothing on the week yet: one tidy card. Each course's class times first (one row per course), then other ways to fill the week
  const SS_IC = {
    cal: '<path d="M7 3v3M17 3v3M4 9h16"/><rect x="4" y="5" width="16" height="16" rx="3"/><path d="M8 13h3M8 17h6"/>',
    ev: '<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M7 3v3M17 3v3M4 9h16M12 12v6M9 15h6"/>',
    work: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18"/>',
    imp: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14"/>',
    go: '<path d="M9 6l6 6-6 6"/>'};
  const ssIc = (k, cls) => `<svg class="${cls || "ss-ic"}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SS_IC[k]}</svg>`;
  const ssTile = (act, ic, label, sub) => `<button type="button" class="ss-tile" data-act="${act}">${ssIc(ic)}<span class="ss-t">${label}</span><span class="ss-s">${sub}</span></button>`;
  const setup = hasAny ? "" : `<section class="sch-setup" aria-labelledby="schSetupH">
    <div class="ss-head"><span class="ss-badge">${ssIc("cal")}</span><div><h3 id="schSetupH">Add Your Class Times</h3><p>Your week fills in from each course's lectures, labs and office hours. Deadlines already show below.</p></div></div>
    ${cs.length ? `<ul class="ss-courses">${cs.map(c => `<li><button type="button" class="ss-row" style="--c:${esc(c.color)}" data-act="edit-course" data-id="${esc(c.id)}" aria-label="Add class times for ${esc(courseLabel(c))}"><span class="dot" aria-hidden="true"></span><span class="ss-name">${esc(courseLabel(c))}</span><span class="ss-go">Add Times${ssIc("go", "ss-chev")}</span></button></li>`).join("")}</ul>`
      : `<button type="button" class="btn primary ss-first" data-act="new-course">Add a Course</button>`}
    <p class="ss-or">Or add your own</p>
    <div class="ss-tiles">${ssTile("sch-add", "ev", "Event", "Exams, meetings")}${ssTile("avail-add", "work", "Shift or Work", "Busy times")}${ssTile("sch-ics", "imp", "Import Calendar", "Apple, Google, Outlook")}</div>
  </section>`;
  // A common public holiday coming up (most schools are off, not all): ask once, on the Schedule, in one line
  const holAsk = (() => {
    const S = window.SBSCHOOL, sc = schoolCfg(); if (!S || !cs.some(c => courseMeetings(c).length)) return "";
    const lo = mon < today ? today : mon, hi = addDays(mon, mon === mondayOf(today) ? 13 : 6); if (hi < lo) return "";
    const h = S.holidays(sc, lo, hi).find(x => !x.sure && !x.ans && ![0, 6].includes(parse(x.date).getDay()) && !(S.norm(sc).off.some(o => x.date >= o.from && x.date <= o.to)));
    if (!h) return "";
    const when = dayDiff(today, h.date) === 0 ? "Today" : dayDiff(today, h.date) === 1 ? "Tomorrow" : parse(h.date).toLocaleDateString(undefined, {weekday: "long", month: "short", day: "numeric"});
    return `<div class="hol-ask" role="region" aria-label="Holiday"><span>${esc(when)} is <b>${esc(h.name)}</b>. Do you have classes?</span><span class="hol-acts"><button class="btn small primary" data-act="hol-ans" data-id="${esc(h.key)}" data-v="off">Day Off</button><button class="btn small" data-act="hol-ans" data-id="${esc(h.key)}" data-v="on">Classes as Usual</button></span></div>`;
  })();
  const occ = schOccurrences(mon, addDays(mon, 6));
  const hasWeekend = occ.some(o => { const w = parse(o.date).getDay(); return w === 0 || w === 6; }) || tasksArr().some(t => t.status !== "done" && t.due && t.due >= addDays(mon, 5) && t.due <= addDays(mon, 6));
  const days = []; for (let i = 0; i < (hasWeekend ? 7 : 5); i++) { const iso = addDays(mon, i); days.push({i, iso, wd: parse(iso).getDay()}); }
  const lastDay = days[days.length - 1].iso;
  const weekTasks = tasksArr().filter(t => t.due && t.due >= mon && t.due <= lastDay && t.status !== "done");
  const onGrid = t => MILESTONE(t.type) && t.time;
  // phone (one day at a time): other deadlines with a time also get a small marker at that time, not only a chip in the day's header
  const phoneDay = !!(window.matchMedia && matchMedia("(max-width:700px)").matches), onMark = t => phoneDay && t.time && !onGrid(t);
  const shown = new Set(days.map(d => d.iso)), timed = occ.filter(o => !o.allDay && shown.has(o.date));
  // the morning end of an overnight event (a night shift to 2 AM) doesn't stretch the grid back to midnight: it sits at the top
  // (an overnight availability block marks its morning piece as avail.seg "tail", a calendar event as ovn "tail")
  const isTail = o => o.ovn === "tail" || (o.type === "avail" && !!o.avail && o.avail.seg === "tail");
  const nightTail = o => isTail(o) && tToMin(o.end) <= 7 * 60;
  let lo = Math.min(...timed.filter(o => !nightTail(o)).map(o => tToMin(o.start)), ...weekTasks.filter(t => onGrid(t) || onMark(t)).map(t => tToMin(t.time)), 9 * 60);
  let hi = Math.max(...timed.map(o => tToMin(o.end)), ...weekTasks.filter(onGrid).map(t => tToMin(t.time) + 60), ...weekTasks.filter(onMark).map(t => tToMin(t.time) + 30), 17 * 60);
  const h0 = Math.max(0, Math.floor(lo / 60)), h1 = Math.min(24, Math.ceil(hi / 60));
  const PPH = 56, top = m => (m - h0 * 60) / 60 * PPH, H = (h1 - h0) * PPH;
  const sel = ui.schDay === -1 ? days.length - 1 : ui.schDay != null && days[ui.schDay] ? ui.schDay : Math.max(0, days.findIndex(d => d.iso === today));
  let classMin = 0, availMinSum = 0;
  const cols = days.map(d => {
    const items = timed.filter(o => o.date === d.iso).map(o => isTail(o) ? (s => ({s, e: Math.max(tToMin(o.end), s + 45), o}))(Math.max(tToMin(o.start), h0 * 60)) : {s: tToMin(o.start), e: Math.max(tToMin(o.end), tToMin(o.start) + 15), o})
      .concat(weekTasks.filter(t => t.due === d.iso && onGrid(t)).map(t => ({s: tToMin(t.time), e: tToMin(t.time) + 60, t})))
      .concat(weekTasks.filter(t => t.due === d.iso && onMark(t)).map(t => ({s: tToMin(t.time), e: Math.min(24 * 60, tToMin(t.time) + 30), t, mk: true}))).sort((a, b) => a.s - b.s || b.e - a.e);
    let group = [], groupEnd = -1;
    const flush = () => { const lanes = []; group.forEach(it => { let l = lanes.findIndex(end => end <= it.s); if (l < 0) { l = lanes.length; lanes.push(0); } lanes[l] = it.e; it.lane = l; }); group.forEach(it => it.lanes = lanes.length); group = []; };
    items.forEach(it => { if (it.s >= groupEnd) { flush(); groupEnd = it.e; } else groupEnd = Math.max(groupEnd, it.e); group.push(it); });
    flush();
    const blocks = items.map(it => {
      const bh = Math.max(22, top(it.e) - top(it.s) - 2), slim = (bh >= 38 && bh <= 46 ? " sch-slim" : bh < 38 ? " sch-tiny" : "") + (bh < 50 ? " sch-short sch-short1" : bh < 70 ? " sch-short" : "");
      const pos = `top:${top(it.s)}px;height:${bh}px;left:calc(${it.lane} * 100% / ${it.lanes} + 2px);width:calc(100% / ${it.lanes} - 4px)`;
      if (it.mk) return `<button class="sch-b sch-exam sch-mk" style="top:${Math.min(top(it.s), H - 24)}px;height:22px;left:calc(${it.lane} * 100% / ${it.lanes} + 2px);width:calc(100% / ${it.lanes} - 4px);--c:${esc(colorOf(it.t.courseId))}" data-act="edit-task" data-id="${esc(it.t.id)}" title="${esc(it.t.title)}, due ${esc(fmtTime(it.t.time))}"><span><b>${esc(fmtTime(it.t.time))}</b> Due: ${esc(it.t.title)}</span></button>`;
      if (it.t) { const c = courseOf(it.t.courseId); return `<button class="sch-b sch-exam${bh < 50 ? " sch-short sch-short1" : bh < 70 ? " sch-short" : ""}" style="${pos};--c:${esc(colorOf(it.t.courseId))}" data-act="edit-task" data-id="${esc(it.t.id)}" data-drag="1" data-type="task" data-dur="60" data-tipfull="${esc([it.t.title, fmtTime(it.t.time), c ? courseLabel(c) : "", it.t.location || ""].filter(Boolean).join(" · "))}"><b>${esc(it.t.title)}</b><span>${esc(fmtTime(it.t.time))}${c ? " · " + esc(courseLabel(c)) : ""}${it.t.location ? " · " + esc(it.t.location) : ""}</span></button>`; }
      const o = it.o;
      if (o.type === "meet" && o.label !== "Office Hours" && !o.skipped) classMin += it.e - it.s;
      if (o.type === "avail" && !o.skipped) availMinSum += Math.max(0, it.e - it.s) * (o.avail.kind === "work" || o.avail.kind === "shift" ? 1 : 0);
      const sub = o.skipped ? (o.type === "avail" ? "Skipped this day" : "Skipped this week") : o.type === "avail" ? `${esc(o.label)} · ${esc(o.rangeText)}` : `${o.type === "meet" ? esc(o.label) + " · " : o.label ? esc(o.label) + " · " : o.course ? esc(courseLabel(o.course)) + " · " : ""}${esc(fmtTime(o.ds || o.start))}–${esc(fmtTime(o.de || o.end))}`;
      const tip = o.type === "avail" ? `${o.title}, ${o.label}, ${o.rangeText}${o.moved ? " (changed this day only)" : ""}. ${matchMedia("(pointer:coarse)").matches ? "Tap" : "Click"} to change or skip this day.` : `${o.title}${o.label ? ", " + o.label : ""}, ${fmtTime(o.start)}–${fmtTime(o.end)}${o.where ? ", " + o.where : ""}${o.moved ? " (moved this week only)" : ""}. Drag to move${o.type === "meet" || (o.ev && o.ev.repeat) ? " just this week" : ""}.`;
      return `<button class="sch-b ${esc(o.cls)}${o.skipped ? " skipped" : ""}${o.moved ? " moved" : ""}${slim}" style="${pos};--c:${esc(o.color)}" data-act="sch-occ" data-type="${o.type}" data-id="${esc(o.id)}" data-key="${esc(o.key)}" data-dur="${o.ovn ? (tToMin(o.de) - tToMin(o.ds) + 1440) % 1440 : tToMin(o.end) - tToMin(o.start)}" ${o.skipped || o.type === "avail" || o.ovn === "tail" ? "" : `data-drag="1"`} title="${esc(tip)}">${o.type === "meet" && o.c && !o.skipped && o.label !== "Office Hours" ? `<span class="sch-band"><span class="cc-ic" aria-hidden="true">${courseRingHtml(o.c)}</span><b>${esc(o.title)}</b></span><span class="sch-bd"><b class="sch-tc">${esc(o.title)}</b><span>${sub}</span>${o.where ? `<span>${esc(o.where)}</span>` : ""}</span>`
        : o.type === "event" && o.course && !o.skipped ? `<span class="sch-band"><span class="cc-ic" aria-hidden="true">${courseRingHtml(o.course)}</span><b>${esc(courseLabel(o.course))}</b></span><span class="sch-bd"><span class="sch-t">${esc(o.title)}</span><span>${o.label ? esc(o.label) + " · " : ""}${esc(fmtTime(o.ds || o.start))}–${esc(fmtTime(o.de || o.end))}</span>${o.where ? `<span>${esc(o.where)}</span>` : ""}</span>` : `<b>${esc(o.title)}</b><span>${sub}</span>${o.where && !o.skipped ? `<span>${esc(o.where)}</span>` : ""}`}${o.moved ? `<i class="sch-mv">${o.type === "avail" ? "This day only" : "This week only"}</i>` : ""}</button>`;
    }).join("");
    const allDay = occ.filter(o => o.allDay && o.date === d.iso);
    const dueList = weekTasks.filter(t => t.due === d.iso && !onGrid(t)).sort(sortTasks);
    const now = new Date(), nowM = now.getHours() * 60 + now.getMinutes();
    const nowLine = d.iso === today && nowM >= h0 * 60 && nowM <= h1 * 60 ? `<i class="sch-now" style="top:${top(nowM)}px"></i>` : "";
    const offD = window.SBSCHOOL ? SBSCHOOL.off(schoolCfg(), d.iso) : null;
    return {d, dueList, allDay, html: `<div class="sch-col ${d.iso === today ? "is-today" : ""} ${d.i === sel ? "sel" : ""}${offD ? " is-off" : ""}" data-date="${d.iso}" style="height:${H}px">${blocks}${nowLine}</div>`};
  });
  const heads = cols.map(({d, dueList, allDay}) => {
    const chips = allDay.map(o => `<button class="sch-chip sch-allday${o.type === "avail" ? " k-av k-av-" + o.avail.kind : ""}" style="--c:${esc(o.color)}" data-act="sch-occ" data-type="${o.type}" data-id="${esc(o.id)}" data-key="${esc(o.key)}" title="${esc(o.title)}">${esc(o.title)}</button>`)
      .concat(dueList.map(t => `<button class="sch-chip" style="--c:${esc(colorOf(t.courseId))}" data-act="edit-task" data-id="${esc(t.id)}" title="${esc(t.title)}">${esc(t.title)}${t.time ? ` <span>${esc(fmtTime(t.time))}</span>` : ""}</button>`));
    const sd = schoolDayText(d.iso), offD = sd && window.SBSCHOOL && SBSCHOOL.off(schoolCfg(), d.iso);
    return `<div class="sch-head ${d.iso === today ? "is-today" : ""} ${d.i === sel ? "sel" : ""}"><div class="sch-dn"><span>${esc(parse(d.iso).toLocaleDateString(undefined, {weekday: "short"}))}</span><b>${parse(d.iso).getDate()}</b>${sd ? `<em class="sch-sd${offD ? " off" : ""}" title="${esc(sd)}">${esc(sd)}</em>` : ""}</div>
    <div class="sch-due">${chips.length || sd ? "" : `<span class="mini sch-none">Nothing due</span>`}${chips.slice(0, 3).join("")}${chips.length > 3 ? `<button type="button" class="mini sch-more" data-act="sch-dueday" data-id="${d.iso}" title="See everything due ${esc(fmtShort(d.iso))}">+${chips.length - 3} more</button>` : ""}</div></div>`;
  }).join("");
  let gutter = ""; for (let h = h0; h < h1; h++) { const d = new Date(); d.setHours(h, 0, 0, 0); gutter += `<span style="top:${(h - h0) * PPH}px">${esc(d.toLocaleTimeString(undefined, {hour: "numeric"}))}</span>`; }
  const offOf = iso => { try { return window.SBSCHOOL ? SBSCHOOL.off(schoolCfg(), iso) : null; } catch (e) { return null; } };
  const pills = days.map(d => `<button data-act="sch-day" data-id="${d.i}" aria-pressed="${d.i === sel}" class="${d.iso === today ? "is-today" : ""}${offOf(d.iso) ? " is-off" : ""}"${offOf(d.iso) ? ` title="${esc(schoolDayText(d.iso) || "Day off")}"` : ""}><span>${esc(parse(d.iso).toLocaleDateString(undefined, {weekday: "narrow"}))}</span><b>${parse(d.iso).getDate()}</b></button>`).join("");
  const nEv = occ.filter(o => o.type === "event" && !o.skipped).length;
  const avKinds = AV_ORDER.filter(k => occ.some(o => o.type === "avail" && o.avail.kind === k));
  // the week at a glance: one tile per kind of thing, then the tip
  const tile = (n, label) => `<div class="sch-tile"><b>${n}</b><span>${label}</span></div>`;
  schNoticeHtml = `<div class="sch-tiles">${tile(esc(fmtHM(classMin / 60) || "0m"), "of class")}${availMinSum >= 15 ? tile(esc(fmtHM(availMinSum / 60)), "of work and shifts") : ""}${tile(nEv, nEv === 1 ? "event" : "events")}${tile(weekTasks.length, weekTasks.length === 1 ? "deadline" : "deadlines")}</div><p class="mini sch-tip">${/* "Tap" read wrong with a mouse */ matchMedia("(pointer:coarse)").matches ? "Tap" : "Click"} a class to change just this week, or drag it to a new time.</p>${missing.length ? `<div class="sch-ntc"><b>No class times yet</b><span class="mini">Add them so these courses show on your Schedule.</span><div class="sch-missing">${missing.map(c => `<button class="chip" style="--c:${esc(c.color)}" data-act="edit-course" data-id="${esc(c.id)}"><span class="dot"></span>${esc(courseLabel(c))}: Add Class Times</button>`).join("")}</div></div>` : ""}`;
  const ntcBtn = `<button class="btn small sch-ntc-btn" data-act="sch-notices" title="This week's summary${missing.length ? " and courses missing class times" : ""}">Notices${missing.length ? `<span class="sch-ntc-n">${missing.length}</span>` : ""}</button>`;
  return nav.replace(/<\/div><\/div>$/, ntcBtn + "</div></div>") + setup + holAsk + `
    <div class="sch-pills" role="group" aria-label="Day">${pills}</div>
    <div class="sch-wrap" style="--n:${days.length}">${desk ? wBar : ""}
      <div class="sch-grid" data-h0="${h0}" data-h1="${h1}" data-pph="${PPH}">
        <div class="sch-corner"></div>${heads}
        <div class="sch-gutter" style="height:${H}px">${gutter}</div>${cols.map(c => c.html).join("")}
      </div>
    </div>
    <div class="sch-legend mini"><span class="lg k-lecture">Lecture</span><span class="lg k-lab">Lab</span><span class="lg k-discussion">Discussion or Tutorial</span><span class="lg k-officehours">Office Hours</span><span class="lg k-event">Event</span><span class="lg sch-exam">Exam or Quiz</span>${avKinds.map(k => `<span class="lg k-av k-av-${k}" style="--c:${esc(AVAIL.TYPES[k].color)}">${esc(AVAIL.TYPES[k].label)}</span>`).join("")}</div>`;
}

/* Calendar: Timeline and Schedule share one tab */
const isPlanTab = t => t === "timeline" || t === "schedule" || t === "crunch";
function planViewSet(t){
  if (ui.planView === t) return;
  ui.planView = t;
  try { localStorage.setItem("studyboard:planview", t); } catch(e) {}
}
/* Page header: a title, then the page's tabs underneath */
function pageHeadHtml(title, right){
  return `<header class="pg-head"><div class="pg-tt"><h2 class="pg-title">${esc(title)}</h2></div>${right ? `<div class="pg-right">${right}</div>` : ""}</header>`;
}
// (whether the window is phone-sized, kept up to date by the browser's own media query: reading innerWidth right after the
// page was redrawn made the browser lay out the whole new page just to answer)
let pageHeadNarrow = innerWidth < 640;
try { const q = matchMedia("(max-width: 639.98px)"), f = () => { pageHeadNarrow = q.matches; }; f(); if (q.addEventListener) q.addEventListener("change", f); else q.addListener(f); } catch (e) {}
const pageHeadPhone = () => pageHeadNarrow;
// Lift the page's own heading above its tabs, with its context line and its buttons beside it
function pageHeadUp(v){
  if (v.querySelector(":scope > .pg-head")) return;
  const tabs = v.querySelector(":scope > .pview-tabs, :scope > .bview-row"), phone = pageHeadPhone();
  if (!tabs) { soloHeadUp(v, phone); return; }
  // the tabs look the same on every page, with or without a title above them (an open quiz or deck has none, and its tabs were
  // left in their plain, squeezed look)
  (tabs.matches(".bview-row") ? tabs.querySelector(".bview-tabs") || tabs : tabs).classList.add("pg-tabs");
  let title = "", head = null;
  if (tabs.matches(".bview-row")) { const s = tabs.querySelector("[aria-selected=true]"); title = s ? s.textContent.trim() : ""; }
  else {
    head = [...v.querySelectorAll(":scope > .view-head, :scope > .tl-controls, :scope > section > .view-head")].find(h => h.querySelector(":scope > h2") && (tabs.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING));
    if (!head) return;
    title = head.querySelector(":scope > h2").textContent.trim();
  }
  if (!title) return;
  const box = document.createElement("div"); box.innerHTML = pageHeadHtml(title, "");
  const pg = box.firstChild;
  if (head && !phone) {
    head.querySelector(":scope > h2").remove();
    [...head.attributes].filter(x => x.name.startsWith("data-")).forEach(x => pg.setAttribute(x.name, x.value));
    const rest = [...head.children];
    if (rest.length && rest.length <= 6 && rest.every(c => c.matches("button, .btn, .segb, a.btn, .wb-pick"))) {
      const r = document.createElement("div"); r.className = "pg-right"; rest.forEach(c => r.appendChild(c)); pg.appendChild(r); head.remove();
    } else if (!rest.length) head.remove();
  }
  (tabs.matches(".bview-row") ? tabs.querySelector(".bview-tabs") : tabs).classList.add("pg-tabs");
  v.insertBefore(pg, tabs);
  // The page's buttons sit level with the tabs, at the right: they come after the tabs for the keyboard too (Tab reaches the
  // page's own Notes / Whiteboard or Flashcards / Quizzes switch first, as it's read left to right)
  const r = !phone && !tabs.matches(".bview-row") && pg.querySelector(":scope > .pg-right");
  if (r) { const w = document.createElement("div"); w.className = "pg-rwrap"; w.appendChild(r); tabs.after(w); }
}
// The page's buttons sit level with the tabs at the right; where the window is too narrow for both, they'd cover the tabs, so
// they move to their own line under the tabs instead
function pgFit(){
  const w = document.querySelector("#view > .pg-rwrap"), r = w && w.querySelector(".pg-right"), t = w && w.previousElementSibling;
  if (!w || !r || !t) return;
  pgLead(false); w.classList.remove("pg-below");
  if (!rowTight(r, () => { const tr = (t.querySelector(".pg-tabs") || t).getBoundingClientRect(), rr = r.getBoundingClientRect(); return rr.width > 0 && tr.right + 12 > rr.left; })) w.classList.add("pg-below");
  pgLead(true);
}
// Making the page's buttons fit on the tabs' line. First every button takes its short name (Course Library > Library); then, one at a
// time and only as many as it takes, they become round icon buttons (the full name is the button's label and tip), the ones whose
// icon says the most first. Returns false when even that is too wide: the buttons then go on their own line, with their full names.
// The tabs never change for this, so they're the same on every page. act: [short name, order (lower becomes an icon sooner), icon for a
// button that has none]
const ROW_BTN = {
  "pub-explore": ["", 1], "pro-pr-open": ["", 1], "pro-recap-open": ["Recap", 2], "gp-opts": ["", 1], "cal-sync": ["Sync", 2, '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4M9 15.2l2.2 2.2 4-4.2"/>'],
  "lib-open": ["Library", 3, '<path d="M4 5h4v15H4zM8 5h4v15H8z"/><path d="M12.6 6.2l3.8-1.1 3.9 14.3-3.8 1.1z"/>'], "ws-lib": ["Library", 3, '<path d="M4 5h4v15H4zM8 5h4v15H8z"/><path d="M12.6 6.2l3.8-1.1 3.9 14.3-3.8 1.1z"/>'],
  "ws-zot": ["", 4], "grp-share-menu": ["Share", 4], "grp-share-any": ["Share", 4], "pr-join-code": ["Join", 4], "pde-scan": ["Scan", 2], "pdt-tools": ["Tools", 3], "cl-open": ["", 1],
  "pro-ins-open": ["", 4], "pro-coach-grades": ["", 4], "sch-notices": ["", 3, '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4"/>'], "note-photo": ["Photo", 3], "note-export": ["", 1, '<path d="M12 15V4M8 7.5L12 3.5l4 4M5 13v7h14v-7"/>'],
  "wb-export": ["", 1, '<path d="M12 15V4M8 7.5L12 3.5l4 4M5 13v7h14v-7"/>'], "wb-all": ["Boards", 2, '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>'], "wb-ai": ["Cards", 3]
};
// (Courses: the school site's button, "Brightspace" or "School Sites", the last to become an icon)
const ROW_SITE = ["", 5, '<path d="M2 9.5L12 4.5l10 5-10 5z"/><path d="M6 11.6V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.4M22 9.5V15"/>'];
const rowBtnOf = b => ROW_BTN[b.dataset.act] || (b.hasAttribute("data-row-site") ? ROW_SITE : null) || (b.matches(".cm-sortb") ? ["", 1] : null);
// a button's name in its own element, with its short one beside it (once per button: the page's redraw makes new ones)
function rowBtnReady(b, d){
  if (b.querySelector(":scope > .pgb-f")) return;
  const named = c => c.nodeType === 3 ? c.data.trim() : c.nodeType === 1 && c.matches("span:not(.pro-badge,.free-tag,.mini,.ai-ic,.nb-photo-ai,.fs-dot,.sch-ntc-n)") && c.textContent.trim();
  const parts = [...b.childNodes].filter(named); if (!parts.length) return;
  const f = document.createElement("span"); f.className = "pgb-f"; parts[0].before(f); parts.forEach(c => f.append(c));
  const full = f.textContent.replace(/\s+/g, " ").trim();
  if (d[0]) { const s = document.createElement("span"); s.className = "pgb-s"; s.textContent = d[0]; f.after(s); }
  if (d[2]) f.insertAdjacentHTML("beforebegin", `<svg class="pgb-i" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d[2]}</svg>`);
  if (b.matches("button")) { if (!b.hasAttribute("aria-label")) { const n = b.querySelector(":scope > .sch-ntc-n"); b.setAttribute("aria-label", full + (n ? ` (${n.textContent.trim()})` : "")); } if (!b.title && !b.dataset.tip && !b.dataset.tipfull) b.title = full; }
}
// always: the buttons that are icons however much room there is
function rowTight(r, over, always){
  const all = [...r.children].map(b => [b, rowBtnOf(b)]).filter(x => x[1]), wide = () => { r.classList.remove("pgb-short"); all.forEach(x => x[0].classList.remove("pgb-ic")); };
  const keep = always ? all.filter(x => x[0].matches(always)) : [];
  wide(); if (!keep.length && !over()) return true;
  all.forEach(x => rowBtnReady(x[0], x[1]));
  r.classList.add("pgb-short"); keep.forEach(x => x[0].classList.add("pgb-ic")); if (!over()) return true;
  for (const [b] of all.sort((x, y) => x[1][1] - y[1][1])) { b.classList.add("pgb-ic"); if (!over()) return true; }
  wide(); return false;
}
// Today's Plan and Task Board: the same for what's beside their tabs (Time Today; the course filter and Group By). Time Today and the
// pill beside it first get narrower (bv-tight), then the pill leaves out its day (bv-brief); only then do they take their own line
// (checked again whenever the line or either side of it changes size: the page settling to its width, the pill's words, the app's own font arriving, larger text)
const boardRowRO = window.ResizeObserver ? Object.assign(new ResizeObserver(() => boardRowFit()), {seen: new WeakSet()}) : null;
function boardRowFit(){
  const row = document.querySelector("#view > .bview-row"), t = row && row.querySelector(":scope > .pg-tabs"), c = row && row.querySelector(":scope > .bv-hours, :scope > .board-ctl");
  if (!t || !c) return;
  if (boardRowRO && !boardRowRO.seen.has(c)) { boardRowRO.disconnect(); boardRowRO.seen = new WeakSet([c]); [row, t, c].forEach(x => boardRowRO.observe(x)); }
  row.classList.remove("pg-below"); c.classList.remove("bv-tight", "bv-brief");
  const over = () => { const cr = c.getBoundingClientRect(); return cr.width > 0 && t.getBoundingClientRect().right + 12 > cr.left; };
  if (!over()) return;
  if (c.matches(".bv-hours")) for (const k of ["bv-tight", "bv-brief"]) { c.classList.add(k); if (!over()) return; }
  c.classList.remove("bv-tight", "bv-brief"); row.classList.add("pg-below");
}
// Phones: Grades' and Courses' buttons share one line under the tabs (Coach, Term Recap, Print, Options). Where they're wider than the
// screen they get their short names, then icons, the same way, so none runs off the edge. Grades' Print and Options are always icons
function phoneRowFit(){
  const v = document.getElementById("view"); if (!v) return;
  // (the page's own width: the line's box stretches with what's in it)
  const vs = getComputedStyle(v), vr = v.getBoundingClientRect(), L = vr.left + parseFloat(vs.paddingLeft), R = vr.right - parseFloat(vs.paddingRight);
  document.querySelectorAll("#view > .gp > .view-head, #view > .view-head").forEach(r => {
    if (innerWidth >= 640) { if (r.matches(".pgb-short")) rowTight(r, () => false); return; }
    const btns = [...r.children].filter(c => c.matches(".btn"));
    if (btns.length < 2 || !btns.some(b => b.matches(".pro-tab-btn"))) return;
    // too wide: a button runs off the edge, or it has gone to a second line (Courses, with the school site and the Archive too)
    rowTight(r, () => { const q = btns.map(b => b.getBoundingClientRect()).filter(x => x.width > 0), end = Math.min(...q.map(x => x.bottom)); return q.some(x => x.left < L - 1 || x.right > R + 1 || x.top >= end); }, r.matches(".gp > *") ? '[data-act="pro-pr-open"],[data-act="gp-opts"]' : "");
  });
}
addEventListener("resize", () => requestAnimationFrame(phoneRowFit));
// iPad: when the page's buttons are on their own line under the tabs, the course filter (on its own line under them) moves up
// to the start of theirs, where there's room for it, so it's one line, filter at the left and the buttons at the right
function pgLead(on){
  const v = document.getElementById("view"), w = v && v.querySelector(":scope > .pg-rwrap"), r = w && w.querySelector(".pg-right");
  if (!r) return;
  const moved = r.querySelector(":scope > .cf-pick.pg-lead"), home = v.querySelector(":scope > .cf-row.pg-lead-home");
  if (moved && home) { moved.classList.remove("pg-lead"); home.prepend(moved); home.classList.remove("pg-lead-home"); }
  if (!on || !w.classList.contains("pg-below") || !matchMedia("(min-width:701px) and (pointer:coarse)").matches) return;
  let row = w.nextElementSibling; while (row && !row.matches(".cf-row") && !row.getClientRects().length) row = row.nextElementSibling;
  if (!row || !row.matches(".cf-row")) return;
  const shown = [...row.children].filter(c => c.getClientRects().length), pick = shown[0];
  if (shown.length !== 1 || !pick.matches(".cf-pick")) return;
  const btns = [...r.children].filter(c => c.getClientRects().length), gap = parseFloat(getComputedStyle(r).columnGap) || 8;
  const need = pick.getBoundingClientRect().width + btns.reduce((s, b) => s + b.getBoundingClientRect().width + gap, 0) + 16;
  if (need > r.clientWidth) return;
  pick.classList.add("pg-lead"); r.prepend(pick); row.classList.add("pg-lead-home");
}
addEventListener("resize", () => requestAnimationFrame(() => { pgFit(); boardRowFit(); }));
// Everything on a page that's placed by measuring it, done in the redraw itself, before it's drawn on screen. (A queued redraw already
// runs in an animation frame, so work it left to requestAnimationFrame came one frame late: the buttons flashed over the tabs, then
// jumped to their own line, on every redraw behind an open sheet.) Checked once more a frame later, for anything filled in since.
function pageFit(){
  const fit = () => { try { pgFit(); schPillsFit(); boardRowFit(); phoneRowFit(); } catch (e) { console.warn("page fit", e); } };
  fit(); requestAnimationFrame(fit);
}
// Schedule and Due Dates on a computer or iPad: their buttons sit at the right, level with the Schedule / Due Dates / Crunch tabs, their bottoms in line
// with the tabs' bottom (as the Flashcards page's buttons are); where they don't fit beside the tabs, they're on their own line under
// them, still at the right
function schPillsFit(){
  const v = document.getElementById("view"), top = v && v.querySelector(":scope > .sch-top.sch-desk"), tabs = v && v.querySelector(":scope > .pview-tabs");
  if (!top || !tabs) return;
  const nav = top.querySelector(".sch-nav"); if (!nav) return;
  top.classList.remove("sch-beside", "sch-below"); top.style.removeProperty("--sch-l"); top.style.removeProperty("--sch-up");
  const tr = (tabs.querySelector(".pg-tabs") || tabs).getBoundingClientRect(), vr = v.getBoundingClientRect();
  // (at the right, ending where the page ends)
  let left = 0;
  if (!rowTight(nav, () => { left = vr.width - nav.scrollWidth; return left < tr.right - vr.left + 12; })) { top.classList.add("sch-below"); return; }
  top.classList.add("sch-beside"); top.style.setProperty("--sch-l", left + "px");
  // (the holder's top is under the tabs: the buttons' bottom goes up by that gap, to the tabs' bottom)
  top.style.setProperty("--sch-up", Math.max(0, top.getBoundingClientRect().top - tr.bottom) + "px");
}
addEventListener("resize", () => requestAnimationFrame(schPillsFit));
// Pages without tabs: the same big title, then the content
function soloHeadUp(v, phone){
  const head = v.firstElementChild;
  if (phone || !["groups", "archive"].includes(ui.tab) || !head || !head.matches(".view-head") || !head.querySelector(":scope > h2")) return;
  if (!/^(Groups|Archive)$/.test(head.querySelector(":scope > h2").textContent.trim())) return;
  const h2 = head.querySelector(":scope > h2"), box = document.createElement("div");
  box.innerHTML = pageHeadHtml(h2.textContent.trim(), "");
  const pg = box.firstChild; pg.classList.add("pg-solo");
  [...head.attributes].filter(x => x.name.startsWith("data-")).forEach(x => pg.setAttribute(x.name, x.value));
  h2.remove();
  const rest = [...head.children];
  if (rest.length && rest.length <= 6 && rest.every(c => c.matches("button, .btn, .segb, a.btn"))) { const r = document.createElement("div"); r.className = "pg-right"; rest.forEach(c => r.appendChild(c)); pg.appendChild(r); head.remove(); }
  else if (!rest.length) head.remove();
  v.insertBefore(pg, v.firstChild);
}
{ let was = null; addEventListener("resize", () => { const p = innerWidth < 640; if (was !== null && p !== was && typeof ui !== "undefined" && document.querySelector("#view > .pg-head")) scheduleRender(); was = p; }); }
// Due Dates, wider than a phone: the course filter and Print sit level with the tabs (schPillsFit), like the Schedule's buttons
const dueTopHtml = () => `<div class="view-head sch-top sch-desk"><div class="sch-nav">${coursePickHtml()}${proBtns("timeline")}</div></div>`;
// Timeline / Month, in the bar along the top of the calendar (wide screens)
const tlModeSeg = () => tlPhone() ? "" : `<div class="segb sch-mode" role="group" aria-label="View"><button data-act="tl-mode" data-id="bars" aria-pressed="${ui.tlMode === "bars"}">Timeline</button><button data-act="tl-mode" data-id="calendar" aria-pressed="${ui.tlMode === "calendar"}">Month</button></div>`;
function planHeadHtml(){
  const t = ui.tab;
  const title = t === "schedule" ? "Schedule" : t === "crunch" ? "Crunch Forecast" : "Due Dates";
  return pageHeadHtml(title, "");
}
function planSwitchHtml(){
  const t = ui.tab;
  return `<div class="pview-tabs pg-tabs" role="tablist" aria-label="Calendar view"><button role="tab" data-act="plan-view" data-id="schedule" aria-selected="${t === "schedule"}">${esc(tr("cal.tab.schedule", "Schedule"))}</button><button role="tab" data-act="plan-view" data-id="timeline" aria-selected="${t === "timeline"}">${esc(tr("cal.tab.due", "Due Dates"))}</button><button role="tab" data-act="plan-view" data-id="crunch" aria-selected="${t === "crunch"}">${esc(tr("cal.tab.crunch", "Crunch"))}</button></div>`;
}

/* Courses and Files share one nav tab */
const isCfTab = t => t === "courses" || t === "files" || t === "emails";
function cfSwitchHtml(){
  const t = ui.tab, g = t === "courses" && ui.courseTab === "grades", w = t === "courses" && ui.courseTab === "writing", hasCourses = typeof coursesArr === "function" && coursesArr().length > 0;
  return `<div class="pview-tabs cf-tabs" role="tablist" aria-label="Courses, Grades, Emails, Writing Studio and Files"><button role="tab" data-act="cf-view" data-id="courses" aria-selected="${t === "courses" && !g && !w}">Courses</button>${hasCourses ? `<button role="tab" data-act="cf-view" data-id="grades" aria-selected="${g}">Grades</button>` : ""}${t === "emails" || (window.SBEMAIL && SBEMAIL.available()) ? `<button role="tab" data-act="cf-view" data-id="emails" aria-selected="${t === "emails"}">Emails</button>` : ""}${typeof rvWriting === "function" && rvWriting() ? `<button role="tab" data-act="cf-view" data-id="writing" aria-selected="${w}" aria-label="Writing Studio"><span class="ws-tab-long">Writing Studio</span><span class="ws-tab-short">Studio</span></button>` : ""}<button role="tab" data-act="cf-view" data-id="files" aria-selected="${t === "files"}">Files</button></div>`;
}

