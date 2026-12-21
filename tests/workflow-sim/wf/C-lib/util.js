// Cluster C helpers (time, schedule and routine): shifts from the persona, minutes, plan snapshots and navigation.
"use strict";
const T = require("../../../student-sim/truth");

const toMin = t => { const [h, m] = String(t || "0:0").split(":").map(Number); return (h || 0) * 60 + (m || 0); };
const hm = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
const fmtM = m => { const h = Math.floor(m / 60), r = Math.round(m % 60); return h ? (r ? `${h}h ${r}m` : `${h}h`) : `${r}m`; };
const week = d => Math.floor(d / 7);
// does a persona shift apply on day d (weeks: "odd" | "even" | undefined)
function shiftOnDay(sh, S, d){
  if (!sh || !Array.isArray(sh.days)) return false;
  if (!sh.days.includes(S.dow(d))) return false;
  if (sh.weeks === "odd" && week(d) % 2 !== 1) return false;
  if (sh.weeks === "even" && week(d) % 2 !== 0) return false;
  return true;
}
// Busy intervals on day d from the persona's shifts, minutes from that day's midnight (an overnight shift's morning part included)
function busyOn(S, d){
  const out = [];
  (S.p.shifts || []).forEach(sh => {
    const s = toMin(sh.start), e = toMin(sh.end), ovn = e <= s;
    if (shiftOnDay(sh, S, d)) out.push({s, e: ovn ? 1440 : e, label: sh.label, ovn, head: ovn});
    if (ovn && d > 0 && shiftOnDay(sh, S, d - 1)) out.push({s: 0, e, label: sh.label, ovn, tail: true});
  });
  return out.sort((a, b) => a.s - b.s);
}
const overlap = (a, b) => Math.max(0, Math.min(a.e, b.e) - Math.max(a.s, b.s));
// minutes of [s,e] that fall in the persona's busy time on day d
const busyOverlap = (S, d, s, e) => busyOn(S, d).reduce((n, b) => n + overlap({s, e}, b), 0);

// The plan as the app sees it now (window.__sbPlan, and the availability plan with its slots)
async function planNow(S){
  return S.page.evaluate(() => {
    try {
      const p = window.__sbPlan(), a = window.__sbAvail ? window.__sbAvail.plan() : null, sd = window.__sbAvail ? window.__sbAvail.studyDay() : null;
      return {th: p.th, thSet: p.thSet, next: p.next, ranked: p.ranked.map(x => ({id: x.id, title: x.title, due: x.due, alloc: x.alloc, fixed: x.fixed, dead: x.dead, past: x.past})),
        day: p.day, gapWhy: p.gapWhy, sd,
        avail: a ? {active: a.active, line: a.line, note: a.note, slots: (a.slots || []).map(s => ({id: s.id, s: s.s, e: s.e, min: s.min, pin: !!s.pin})), free: a.res ? {total: a.res.total, windows: a.res.windows.map(w => ({s: w.s, e: w.e, min: w.min})), busy: (a.res.busy || []).map(m => ({s: m.s, e: m.e, kind: m.kind, title: m.title}))} : null} : null};
    } catch (e) { return {err: String(e && e.message || e)}; }
  });
}
// Go to a tab the way a student would (the nav bar), else the app's own view switch
async function goTab(S, tab, extra){
  const sel = `nav.tabs [data-tab="${tab}"]`;
  const ok = await S.page.locator(sel).filter({visible: true}).first().click({timeout: 1500}).then(() => true, () => false);
  if (!ok || extra) await S.page.evaluate(([t, x]) => { const A = window.__sbApp; Object.assign(A.ui, {tab: t}, x || {}); A.render(); }, [tab, extra || null]);
  await S.sleep(300);
  return ok;
}
const todayIso = S => S.iso();
// Fill a time input (works for type=time)
async function fillTime(loc, v){ await loc.fill(v).catch(async () => { await loc.evaluate((el, val) => { el.value = val; el.dispatchEvent(new Event("input", {bubbles: true})); el.dispatchEvent(new Event("change", {bubbles: true})); }, v); }); }
const monthName = iso => ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(iso.slice(5, 7)) - 1];
const rosterText = (S, days) => days.map(d => { const iso = S.iso(d); return `${["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][S.dow(d)]} ${monthName(iso)} ${Number(iso.slice(8, 10))}`; }).join(", ");

module.exports = {T, toMin, hm, fmtM, week, shiftOnDay, busyOn, overlap, busyOverlap, planNow, goTab, todayIso, fillTime, rosterText, monthName};
