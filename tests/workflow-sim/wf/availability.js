// Availability: a student enters their shifts (work, clinicals, practice, TA hours) the way the app offers, then every open checks that
// Today's Plan only schedules into the free time left, that the shift is on the day strip, and that a day full of shifts gets a
// sensible plan. Persona fields: shifts [{days 1..7, start, end, label, weeks: "odd"|"even"}], wfp.availability {rotating, overnight, weeklyChange}.
"use strict";
const U = require("./C-lib/util");
const WF = "availability";

const typeOf = lab => /clinical|placement|practicum|hospital|rotation/i.test(lab) ? "shift" : /work|job|cna|shift|\bta\b|office hours|section/i.test(lab) ? "work" : "other";
const DAYIDX = d => d % 7;   // persona 1..7 (Mon..Sun) -> app 0..6 (Sun..Sat)

async function openManager(S){
  await U.goTab(S, "schedule");
  // phone: Schedule Settings sits in the Options menu
  await S.page.evaluate(() => { const d = document.querySelector("details.ph-more:not([open])"); if (d && d.querySelector('[data-act="sch-settings"],[data-act="avail-open"]')) d.open = true; }).catch(() => {});
  let ok = await S.click(':is([data-act="sch-settings"],[data-act="avail-open"])', WF, "Schedule Settings (Availability)");
  if (!ok) { await S.act("avail-open"); S.finding(WF, "ux", 1, "no visible way to Availability from the Schedule", "fell back to the avail-open action"); }
  await S.page.waitForSelector('dialog[open] [data-act="avail-add"]', {timeout: 4000}).catch(() => {});
  return (await S.page.locator('dialog[open] [data-act="avail-add"]').count()) > 0;
}

// Add one block through the form. o: {type, title, mode: weekly|dates|one, days (app 0..6), every, pat, roster, date, start, end}
async function addBlock(S, o){
  const P = S.page;
  if (!(await P.locator('dialog[open] [data-act="avail-add"]').count())) { if (!(await openManager(S))) { S.fail(WF, "open availability", "manager didn't open"); return false; } }
  await P.click('dialog[open] [data-act="avail-add"]').catch(e => S.fail(WF, "avail-add", e));
  await P.waitForSelector("dialog[open] .av-form", {timeout: 4000}).catch(() => {});
  const f = P.locator("dialog[open] form.av-form");
  if (!(await f.count())) { S.fail(WF, "add block form", "no form"); return false; }
  try {
    await f.locator('select[name="type"]').selectOption(o.type);
    await f.locator('input[name="title"]').fill(o.title);
    if (o.mode && o.mode !== "weekly") await f.locator(`input[name="mode"][value="${o.mode}"]`).check({force: true});
    if (o.days) for (const d of o.days) await f.locator(`#avDays [data-day="${d}"]`).click();
    if (o.every) { await f.locator('select[name="every"]').selectOption(String(o.every)); await S.sleep(80); await f.locator('select[name="pat"]').selectOption(String(o.pat || 0)); }
    if (o.roster) { await f.locator('textarea[name="roster"]').fill(o.roster); await f.locator("#avAddRoster").click(); await S.sleep(120); const msg = await f.locator("#avRMsg").innerText().catch(() => ""); if (/Couldn't read/i.test(msg)) S.finding(WF, "bug", 2, "the roster box couldn't read a typed schedule", `${o.roster} -> ${msg}`); }
    if (o.date) await f.locator('input[name="date"]').fill(o.date);
    await U.fillTime(f.locator('input[name="start"]'), o.start); await U.fillTime(f.locator('input[name="end"]'), o.end);
    await f.locator('input[name="end"]').dispatchEvent("change");
    if (o.overnight) { const ovn = await f.locator("#avOvn").innerText().catch(() => ""); if (!/Overnight/i.test(ovn)) S.finding(WF, "ux", 1, "the form doesn't say an end before the start is overnight", ovn || "(no hint)"); }
    await f.locator("[data-submit]").click();
    await S.sleep(300);
  } catch (e) { S.fail(WF, "fill block " + o.title, e); await S.clear("avail form"); return false; }
  const left = await S.dialogs();
  if (left.some(x => /Add Shift|Edit Availability/.test(x.head))) { S.finding(WF, "bug", 2, "the Add Shift form wouldn't save", JSON.stringify(o).slice(0, 200) + " " + (await S.toast())); await S.clear("avail form stuck"); return false; }
  return true;
}

async function blocks(S){ return S.page.evaluate(() => window.__sbAvail.state().blocks.map(b => ({id: b.id, title: b.title, type: b.type, days: b.days, dates: b.dates, start: b.start, end: b.end, every: b.every, anchor: b.anchor}))); }

// Tomás: this week's shifts (the schedule posted a week ahead), as dated blocks, one per distinct time range
function weekShifts(S, w){
  const by = {};
  for (let d = w * 7; d < w * 7 + 7; d++) (S.p.shifts || []).forEach(sh => { if (U.shiftOnDay(sh, S, d)) { const k = sh.start + "-" + sh.end + "|" + sh.label; (by[k] = by[k] || {sh, days: []}).days.push(d); } });
  return Object.values(by);
}

async function setupRecurring(S){
  const st = S.store(WF), shifts = S.p.shifts || [];
  const w0 = U.week(S.d);
  let n = 0;
  for (const sh of shifts) {
    const ovn = U.toMin(sh.end) <= U.toMin(sh.start);
    const o = {type: typeOf(sh.label), title: sh.label, days: sh.days.map(DAYIDX), start: sh.start, end: sh.end, overnight: ovn};
    if (sh.weeks) { o.every = 2; const want = sh.weeks === "odd" ? 1 : 0; o.pat = (w0 % 2 === want) ? 0 : 1; }
    if (await addBlock(S, o)) n++;
  }
  st.setupBlocks = n;
  S.metric(WF, "blocksAdded", n);
  const wf = S.wfp(WF);
  if (wf.overnight || shifts.some(sh => U.toMin(sh.end) <= U.toMin(sh.start))) {
    // Recover the morning after a night shift
    if (!(await S.page.locator('dialog[open] [name="recover"]').count())) await openManager(S);
    await S.page.check('dialog[open] [name="recover"]').catch(e => S.fail(WF, "recover", e));
    await S.page.click('dialog[open] [data-submit]').catch(e => S.fail(WF, "save settings", e));
    await S.sleep(250);
    st.recover = true;
  }
  await S.clear("avail setup");
  const bl = await blocks(S);
  S.journal(WF, `Put my ${shifts.map(s => s.label + (s.weeks ? ` (${s.weeks} weeks)` : "")).join(", ")} into Availability: ${bl.length} blocks.`);
}

// Tomás: on day 0 he types this week's shifts into the quick-add bar; every new week he has to redo it
async function weeklyUpdate(S){
  const st = S.store(WF), w = U.week(S.d);
  if (st.lastWeek === w) return;
  const groups = weekShifts(S, w);
  const P = S.page;
  let steps = 0;
  if (st.lastWeek == null) {
    // the quick-add bar understands "work tue sat sun 12-8pm"
    const g = groups[0];
    if (g) {
      const days = [...new Set(g.days.map(d => ["", "mon", "tue", "wed", "thu", "fri", "sat", "sun"][S.dow(d)]))].join(" ");
      const ap = t => { const m = U.toMin(t), h = Math.floor(m / 60), mm = m % 60; return `${h % 12 || 12}${mm ? ":" + String(mm).padStart(2, "0") : ""}${h >= 12 ? "pm" : "am"}`; };
      const phrase = `work ${days} ${ap(g.sh.start)}-${ap(g.sh.end)}`;
      await P.fill("#qaIn", phrase).catch(() => {}); await P.press("#qaIn", "Enter").catch(() => {}); await S.sleep(500);
      const f = P.locator("dialog[open] form.av-form");
      if (await f.count()) {
        const got = {type: await f.locator('select[name="type"]').inputValue(), start: await f.locator('input[name="start"]').inputValue(), end: await f.locator('input[name="end"]').inputValue(), days: await P.locator('dialog[open] #avDays [aria-pressed="true"]').count()};
        S.journal(WF, `Typed "${phrase}" in the quick-add bar and it opened Add Shift with ${JSON.stringify(got)}.`);
        if (got.start !== g.sh.start || got.end !== g.sh.end) S.finding(WF, "bug", 2, "the quick-add bar misread a typed shift", `${phrase} -> ${JSON.stringify(got)}`);
        // this week's schedule only: he switches the form to Specific Dates
        await f.locator('input[name="mode"][value="dates"]').check({force: true}).catch(() => {});
        await f.locator('textarea[name="roster"]').fill(U.rosterText(S, g.days)).catch(() => {}); await f.locator("#avAddRoster").click().catch(() => {});
        await S.sleep(100);
        const n = await f.locator("#avDChips .av-dc").count();
        if (n !== g.days.length) S.finding(WF, "bug", 2, "the roster box picked the wrong dates", `${U.rosterText(S, g.days)} -> ${n} dates`);
        await f.locator("[data-submit]").click().catch(() => {}); await S.sleep(300); steps += 6;
        groups.shift();
      } else S.finding(WF, "missing", 2, "typing a shift in the quick-add bar didn't open Add Shift", phrase);
      await S.clear("qa shift");
    }
  }
  for (const g of groups) {
    // the schedule changes every week: each week's shifts as specific dates
    if (await addBlock(S, {type: "work", title: `${g.sh.label} wk ${w}`, mode: "dates", roster: U.rosterText(S, g.days), start: g.sh.start, end: g.sh.end})) steps += 8;
  }
  await S.clear("weekly avail");
  st.lastWeek = w;
  S.metric(WF, "weeklyUpdateSteps", steps);
  S.metric(WF, "weeksUpdated", 1);
  const bl = await blocks(S);
  S.metric(WF, "blocksInList", bl.length, "max");
  const past = bl.filter(b => b.dates.length && b.dates.every(x => x < S.iso())).length;
  if (past >= 6) S.finding(WF, "usefulness", 1, "past weeks' shift blocks pile up in the Availability list", `${bl.length} blocks in Schedule Settings, ${past} of them only on dates already past; there is no "this week only" shift or an archive, so the list grows by a block or two every week.`, {blocks: bl.length, past});
  S.journal(WF, `Entered this week's work schedule (${groups.length + (st.lastWeek == null ? 1 : 0)} time ranges). It took about ${steps} taps.`);
}

// Check today's plan against the shifts
async function check(S){
  const st = S.store(WF);
  await U.goTab(S, "board");
  const pl = await U.planNow(S);
  if (pl.err || !pl.avail) { S.fail(WF, "plan", pl.err || "no avail"); return; }
  const a = pl.avail, sd = pl.sd || {}, busy = U.busyOn(S, S.d);
  S.metric(WF, "opens", 1);
  if (!a.active) { S.finding(WF, "bug", 2, "Availability isn't active after adding shifts", JSON.stringify(a).slice(0, 200)); return; }
  const free = a.free || {windows: [], total: 0};
  S.metric(WF, "freeMinSum", free.total);
  // in the app's own day (sd.date may be yesterday just after midnight); our truth is for today's date
  if (sd.date && sd.date !== S.iso()) return;
  const nowM = Math.round(S.hour * 60);
  const freeOver = free.windows.reduce((n, w) => n + busy.reduce((m, b) => m + U.overlap(w, b), 0), 0);
  const slotOver = a.slots.reduce((n, s) => n + busy.reduce((m, b) => m + U.overlap(s, b), 0), 0);
  if (busy.length) S.metric(WF, "shiftDays", 1);
  if (freeOver > 10) S.finding(WF, "bug", 3, "free time shown during a shift", `On ${S.iso()} the free windows overlap the shift by ${freeOver} min. windows ${JSON.stringify(free.windows)}, shifts ${JSON.stringify(busy)}`, {date: S.iso(), freeOver});
  if (slotOver > 5) { S.metric(WF, "slotsInShiftMin", slotOver); S.finding(WF, "bug", 3, "Today's Plan schedules study inside a shift", `On ${S.iso()} plan slots overlap the shift by ${slotOver} min: ${JSON.stringify(a.slots)} vs ${JSON.stringify(busy)}`); }
  const planned = pl.ranked.reduce((t, x) => t + (x.alloc || 0), 0);
  if (planned * 60 > free.total + 20 && a.active) S.finding(WF, "bug", 2, "the plan asks for more time than the free time left", `planned ${U.fmtM(planned * 60)} vs free ${U.fmtM(free.total)} on ${S.iso()} at ${U.hm(nowM)}`);
  // a day with (almost) no free time left
  if (free.total < 30) {
    S.metric(WF, "noFreeDays", 1);
    if (planned > 0.25) S.finding(WF, "bug", 2, "a day with no free time still gets planned work", `${S.iso()}: ${U.fmtM(planned * 60)} planned, ${free.total} min free`);
    if (pl.next && pl.next.id) st.heroNoFree = (st.heroNoFree || 0) + 1;
  }
  // the day strip (phone) shows the shift; and a task card isn't drawn on top of it
  const strip = await S.page.evaluate(() => {
    const el = document.querySelector(".dtl"); if (!el) return null;
    const rows = [...el.querySelectorAll(".dtl-c, .dtl-row, [data-anchor], li")].slice(0, 40).map(r => r.innerText.replace(/\s+/g, " ").trim()).filter(Boolean);
    return {text: el.innerText.replace(/\s+/g, " ").trim().slice(0, 1500), rows};
  });
  const live = busy.filter(b => b.e > Math.max(nowM, sd.start || 420) && b.s < (sd.end || 1380));
  if (S.p.device === "phone" && live.length && strip) {
    S.metric(WF, "stripChecks", 1);
    const shown = live.every(b => strip.text.toLowerCase().includes(String(b.label).toLowerCase().split(" ")[0]));
    if (!shown) S.finding(WF, "bug", 2, "the day strip doesn't show today's shift", `${S.iso()} ${U.hm(nowM)}: shifts ${live.map(b => b.label + " " + U.hm(b.s) + "-" + U.hm(b.e)).join(", ")}; strip: ${strip.text.slice(0, 300)}`);
    if (!st.stripDumped) { st.stripDumped = true; S.journal(WF, "Day strip: " + strip.text.slice(0, 400)); }
    // Do This Next placed now, while she's on shift
    const inShift = busy.find(b => b.s <= nowM && b.e > nowM);
    if (inShift && pl.next && /\bnow\b/i.test(strip.text) && free.total >= 0) {
      const heroSlot = a.slots.find(s => s.id === pl.next.id);
      if (!heroSlot) S.finding(WF, "bug", 2, "Do This Next is drawn on the day strip during a shift", `${S.iso()} ${U.hm(nowM)}: on "${inShift.label}" until ${U.hm(inShift.e)}, Do This Next "${(pl.ranked.find(x => x.id === pl.next.id) || {}).title}" has no slot, so the strip starts it at once (01-board.js dayTimelineHtml). Strip: ${strip.text.slice(0, 240)}`);
    }
  }
  if (busy.length && !st.shotDone) { st.shotDone = true; await S.shot("avail-today"); }
  if (busy.length && (st.journaled || 0) < 6) { st.journaled = (st.journaled || 0) + 1; S.journal(WF, `${S.iso()} ${U.hm(nowM)}: ${busy.map(b => b.label + " " + U.hm(b.s) + "-" + U.hm(b.e)).join(", ")}. App: "${a.line}" ${a.note || ""} Plan ${U.fmtM(planned * 60)} in ${U.fmtM(free.total)} free.`); }
}

module.exports = {
  id: WF,
  async init(S){
    if (!(S.p.shifts || []).length) { S.journal(WF, "No shifts to enter."); return; }
    if (S.wfp(WF).weeklyChange) await weeklyUpdate(S); else await setupRecurring(S);
    const bl = await blocks(S);
    S.metric(WF, "blocks", bl.length, "set");
    S.store(WF).ready = true;
  },
  async day(S){
    if (!(S.p.shifts || []).length || !S.store(WF).ready) return;
    if (S.wfp(WF).weeklyChange) await weeklyUpdate(S);
    await check(S);
  },
  summary(S){ const st = S.store(WF); return {heroNoFree: st.heroNoFree || 0}; },
};
