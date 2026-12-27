// Wrap Up Today and Check-Ins: in the evening the student wraps up (answers the planned blocks Done / Did Some / Not Yet from what
// really happened, sends one unfinished item to Tomorrow, one to Pick a Day, lets a far-off one go, picks tomorrow's first task),
// then the next open checks that tomorrow's plan respects it. A check-in chip on Today's Plan is answered when it shows.
"use strict";
const U = require("./C-lib/util");
const WF = "wrap-up";

async function sheetState(S){
  return S.page.evaluate(() => {
    const d = document.querySelector("dialog[open] .wu-sheet"); if (!d) return null;
    return {blocks: [...d.querySelectorAll(".wu-pl")].map(li => ({i: li.dataset.b, title: (li.querySelector("b") || {}).innerText || ""})),
      items: [...d.querySelectorAll(".wu-it")].map(li => ({i: li.dataset.i, title: (li.querySelector("b") || {}).innerText || "", due: (li.querySelector(".mini") || {}).innerText || ""})),
      first: [...d.querySelectorAll('input[name="wuFirst"]')].map(x => x.value), text: d.innerText.replace(/\s+/g, " ").slice(0, 400)};
  });
}
const taskByTitle = (tasks, title) => tasks.find(t => t.title === title && t.status !== "done") || tasks.find(t => t.title === title);
async function full(S, id){ return S.page.evaluate(i => { const t = window.__sbApp.state.tasks[i]; return t ? {id: t.id, title: t.title, start: t.start || "", due: t.due, status: t.status, pins: t.pins || [], firstOn: t.firstOn || "", workedToday: (t.workLog || []).some(w => (w.d || w.day) === new Date(Date.now()).toISOString().slice(0, 10))} : null; }, id); }

async function verifyYesterday(S){
  const st = S.store(WF), ex = st.expect; if (!ex || ex.checked) return;
  if (S.iso() < ex.nd) return;
  ex.checked = true;
  const pl = await U.planNow(S), today = S.iso(), nowM = Math.round(S.hour * 60);
  if (ex.first && today === ex.nd) {
    const host = await full(S, ex.first);
    const nextId = pl.next ? String(pl.next.id).replace(/^study:/, "") : "";
    S.metric(WF, "firstChecks", 1);
    if (host && host.status !== "done") {
      if (nextId === ex.first) S.metric(WF, "firstHonored", 1);
      else if (host.workedToday) S.metric(WF, "firstAlreadyStarted", 1); // another workflow already worked on it this open: it rightly steps aside
      else S.finding(WF, "bug", 2, "tomorrow's first task (chosen at Wrap Up) isn't Do This Next the next day", `${today}: chose "${host.title}", Do This Next is "${(pl.ranked.find(x => x.id === (pl.next || {}).id) || {}).title || "none"}"`);
      const pin = host.pins.find(p => p.date === today && p.e > p.s);
      if (pin) {
        const over = U.busyOverlap(S, S.d, pin.s, pin.e);
        if (over > 5) S.finding(WF, "bug", 2, "Wrap Up pinned tomorrow's first task inside a shift", `${host.title} pinned ${U.hm(pin.s)}-${U.hm(pin.e)} on ${today}, shift ${JSON.stringify(U.busyOn(S, S.d))}`);
        const [a, b] = S.p.prof.openHour;
        if (pin.e <= a * 60) { S.metric(WF, "firstPinnedBeforeTheyStudy", 1); if ((S.log.metrics[WF].firstPinnedBeforeTheyStudy || 0) >= 2) S.finding(WF, "usefulness", 2, "tomorrow's first task is pinned at the start of the study day, hours before the student studies", `Pinned ${U.hm(pin.s)}-${U.hm(pin.e)} (start of free time) but ${S.p.name.split(" ")[0]} opens the app ${a}:00-${b}:00; by then the block has passed and shows as missed. 01-wrap-up.js tomorrowSlots() lays blocks from r.ws (day start) with AVAIL.snap.`); }
        S.journal(WF, `${today}: my first task "${host.title}" was pinned ${U.hm(pin.s)}-${U.hm(pin.e)}; I opened at ${U.hm(nowM)}.`);
      }
    }
  }
  for (const id of ex.tomorrow || []) { const t = await full(S, id); if (!t || t.status === "done") continue; const x = pl.ranked.find(r => r.id === id); S.metric(WF, "tomorrowChecks", 1); if (x && x.alloc > 0) S.metric(WF, "tomorrowPlanned", 1); }
  for (const id of ex.go || []) { const t = await full(S, id); if (!t) S.finding(WF, "bug", 3, "Let It Go deleted the task", id); }
  for (const o of ex.day || []) { const t = await full(S, o.id); if (t && t.start !== o.day && t.status !== "done") S.finding(WF, "bug", 1, "Pick a Day didn't move the task's start", `${t.title}: start ${t.start}, picked ${o.day}`); }
}

async function wrap(S){
  const st = S.store(WF), R = S.R;
  let row = await S.page.locator(".wu-open").filter({visible: true}).count();
  if (row) S.metric(WF, "rowAtUsualOpen", 1);
  if (!row && S.hour < 22 && R() < 0.75) { await S.reopen(22.3); await U.goTab(S, "board"); await S.sleep(300); row = await S.page.locator(".wu-open").filter({visible: true}).count(); if (row) S.metric(WF, "rowAfterEveningReopen", 1); }
  if (!row) { S.metric(WF, "noRow", 1); return; }
  await S.click(".wu-open", WF, "Wrap up today"); await S.sleep(400);
  const sh = await sheetState(S);
  if (!sh) { S.finding(WF, "bug", 2, "Wrap up today didn't open its sheet", ""); return; }
  S.metric(WF, "wrapUps", 1);
  const tasks = await S.tasks();
  // Check-ins: Done / Did Some / Not Yet from what really happened
  for (const b of sh.blocks) {
    const t = taskByTitle(tasks, b.title), s = t ? S.stOf(t.id) : null;
    const v = s && s.doneDay != null && s.doneDay <= S.d ? "done" : R() < 0.5 ? "some" : "no";
    await S.page.click(`dialog[open] .wu-pl[data-b="${b.i}"] [data-v="${v}"]`).catch(() => {});
    S.metric(WF, "answer_" + v, 1);
  }
  const ex = {nd: S.iso(S.d + 1), tomorrow: [], go: [], day: [], first: ""};
  for (const [k, it] of sh.items.entries()) {
    const t = taskByTitle(tasks, it.title); if (!t) continue;
    const far = t.due && t.due > S.iso(S.d + 5);
    const move = k === 0 ? "tomorrow" : k === 1 && t.type !== "Exam" ? "day" : far ? "go" : "";
    if (!move) continue;
    await S.page.click(`dialog[open] .wu-it[data-i="${it.i}"] [data-k="${move}"]`).catch(() => {});
    if (move === "day") { const v = await S.page.inputValue(`dialog[open] [data-wu-day="${it.i}"]`).catch(() => ""); ex.day.push({id: t.id, day: v}); }
    else ex[move === "go" ? "go" : "tomorrow"].push(t.id);
    S.metric(WF, "move_" + move, 1);
  }
  const firstPick = sh.first.find(v => v);
  if (firstPick) { await S.page.check(`dialog[open] input[name="wuFirst"][value="${firstPick}"]`).catch(() => {}); ex.first = firstPick; }
  if (!st.noted) { st.noted = true; await S.page.fill("dialog[open] #wuNote", "ask about the care plan rubric").catch(() => {}); }
  if (!st.shot) { st.shot = true; await S.shot("wrap-up"); }
  await S.page.click('dialog[open] [data-act="wrap-done"]').catch(e => S.fail(WF, "wrap-done", e)); await S.sleep(400);
  const toast = await S.toast();
  st.expect = ex;
  S.journal(WF, `Wrapped up ${S.iso()}: ${sh.blocks.length} planned blocks answered, ${sh.items.length} still open (${ex.tomorrow.length} to tomorrow, ${ex.day.length} to a day, ${ex.go.length} let go), first tomorrow: ${(tasks.find(t => t.id === firstPick) || {}).title || "none"}. "${toast}"`);
  const after = await S.page.locator(".wu-done").filter({visible: true}).count();
  if (!after) S.metric(WF, "noDoneRow", 1);
}

module.exports = {
  id: WF,
  async day(S){
    await U.goTab(S, "board");
    await verifyYesterday(S);
    // a check-in chip on Today's Plan
    const chip = await S.page.locator('[data-act="led-ans"]').filter({visible: true}).count();
    if (chip) { S.metric(WF, "checkinChips", 1); await S.page.locator('[data-act="led-ans"][data-v="some"]').filter({visible: true}).first().click().catch(() => {}); await S.sleep(200); await S.clear("checkin"); }
    await wrap(S);
  },
};
