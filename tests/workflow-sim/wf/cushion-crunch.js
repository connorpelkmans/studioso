// Time Cushion and Crunch Forecast: each open the student glances at the cushion pill; when it's short they open the sheet and take
// the first fix. Once a week they look at Crunch Forecast and, for a heavy week coming, pull work forward (and once, undo it).
// Checks: the cushion's study time respects Availability (shifts), and the forecast's heavy weeks match the real term.
"use strict";
const U = require("./C-lib/util");
const WF = "cushion-crunch";

async function cushNow(S){
  return S.page.evaluate(() => { try { const c = window.SBCUSH && window.SBCUSH.now(); if (!c) return null; return {state: c.state, mins: c.mins, by: c.by, dl: c.dl, fixes: c.fixes, groups: (c.groups || []).map(g => ({due: g.due, dl: g.dl, needM: g.needM, haveM: g.haveM, mins: g.mins, n: g.ids.length}))}; } catch (e) { return {err: String(e.message || e)}; } });
}
// Free study time from now until the end of day `due` (inclusive), as Availability computes it (minutes)
async function freeUntil(S, days){
  return S.page.evaluate(([today, n, nowMin]) => {
    const add = (s, k) => new Date(Date.parse(s + "T00:00:00Z") + k * 864e5).toISOString().slice(0, 10);
    let t = 0; for (let i = 0; i <= n; i++) { const r = window.__sbAvail.free(add(today, i), i === 0 ? nowMin : null); t += r.total || 0; }
    return t;
  }, [S.iso(), days, Math.round(S.hour * 60)]);
}
// Truth: work left in the next 14 days for items the app knows about
function truthLoad(S){
  let h = 0;
  S.sts.forEach(s => { if (s.inApp && !s.done && s.due >= S.d && s.due <= S.d + 14) h += s.it.E || 0; });
  return h;
}

// Truth: the hours of work that really fall in the week starting on day d0 (from today on). Each item's effort is spread over the
// days a student works on it before it's due (exam study included): a few days for a small item, up to ten for an exam or paper,
// never before it was announced. Counting it all on the due week made a light week look heavy and the week before look empty.
function spanOf(it){ const k = Math.ceil((it.E || 0) / 2); return it.exam || it.big ? Math.max(3, Math.min(10, k)) : Math.max(1, Math.min(5, k)); }
function realNeed(S, d0){
  let h = 0;
  S.sts.forEach(s => {
    if (!s.inApp || !s.it.E) return;
    const known = typeof s.it.known === "number" ? s.due - s.it.known : 0;
    const a = Math.max(0, known, s.due - spanOf(s.it) + 1), b = s.due, per = s.it.E / (b - a + 1);
    for (let d = Math.max(a, d0, S.d); d <= Math.min(b, d0 + 6); d++) h += per;
  });
  return h;
}

async function crunchCheck(S){
  const st = S.store(WF);
  const w = U.week(S.d); if (st.crWeek === w) return; st.crWeek = w;
  await U.goTab(S, "calendar"); // Calendar, then its Crunch view
  await S.page.evaluate(() => { const A = window.__sbApp; A.ui.tab = "crunch"; A.render(); });
  await S.sleep(400);
  const m = await S.page.evaluate(() => { try { const M = window.SBCRUNCH.model(); return (M.weeks || []).filter(w => !w.past).slice(0, 6).map(w => ({start: w.start, level: w.level, lv: w.levelIdx, demand: w.demand, capacity: w.capacity, headline: w.headline})); } catch (e) { return {err: String(e.message || e)}; } });
  if (!Array.isArray(m)) { S.fail(WF, "crunch model", m.err); return; }
  // truth per week: real hours due that week vs real free time (stated hours a day less shifts)
  m.forEach(W => {
    const d0 = Math.round((Date.parse(W.start) - Date.parse(S.iso(0))) / 864e5);
    const need = realNeed(S, d0);
    let cap = 0; for (let d = Math.max(d0, S.d); d < d0 + 7; d++) { const busy = U.busyOn(S, d).reduce((n, b) => n + Math.max(0, Math.min(b.e, 1380) - Math.max(b.s, 420)), 0); cap += Math.min(S.p.prof.stated * 60, Math.max(0, 960 - busy)) / 60; }
    (st.weeks = st.weeks || {})[W.start] = {app: W.level, appDemand: W.demand, appCap: W.capacity, need: Math.round(need * 10) / 10, cap: Math.round(cap * 10) / 10, at: S.d};
  });
  const heavy = m.find(W => W.lv >= 3 && W.start > S.iso());
  if (!heavy) return;
  S.metric(WF, "heavyWeeksSeen", 1);
  await S.act("cr-week", heavy.start); await S.sleep(500);
  const before = await S.tasks();
  const has = await S.page.locator('dialog[open] [data-act="cr-apply"]').count();
  if (!has) { S.journal(WF, `Crunch Forecast: ${heavy.level} week of ${heavy.start} (${heavy.headline}), nothing to pull forward.`); await S.clear("crunch"); return; }
  await S.page.locator('dialog[open] [data-act="cr-apply"]').first().click().catch(e => S.fail(WF, "cr-apply", e)); await S.sleep(400);
  const toast = await S.toast(), after = await S.tasks();
  // (Exam Prep's own study sessions are re-planned whenever the plan changes: only the student's real work counts here)
  const moved = after.filter(t => { const b = before.find(x => x.id === t.id); return b && !t.prepFor && b.due !== t.due; });
  S.metric(WF, "pulledForward", 1);
  S.journal(WF, `Crunch Forecast: ${heavy.level} week of ${heavy.start} (${heavy.headline}). Pulled work forward: "${toast}".`);
  if (moved.length) S.finding(WF, "bug", 3, "pulling work forward changed a real due date", moved.map(t => t.title).join(", "));
  if (!st.undoTried) {
    st.undoTried = true;
    const u = await S.page.locator("#toastUndo").filter({visible: true}).count();
    if (u) { await S.page.click("#toastUndo").catch(() => {}); await S.sleep(300); const back = await S.tasks(); const same = back.every(t => { const b = before.find(x => x.id === t.id); return !b || (b.due === t.due); }); S.journal(WF, "Tried Undo on the pull-forward: " + (same ? "everything went back." : "something didn't go back.")); }
    else S.finding(WF, "ux", 2, "pulling work forward has no Undo on screen", `toast: "${toast}"`);
  }
  await S.clear("crunch");
}

module.exports = {
  id: WF,
  async day(S){
    const st = S.store(WF);
    await U.goTab(S, "board");
    const c = await cushNow(S);
    if (!c || c.err) { if (c && c.err) S.fail(WF, "cushion", c.err); }
    else if (c.state !== "none") {
      S.metric(WF, "opensWithCushion", 1);
      S.metric(WF, c.state, 1);
      const pill = await S.page.locator(".cush-pill").filter({visible: true}).count();
      if (!pill) S.metric(WF, "pillHidden", 1);
      // the cushion's study time vs the free time Availability finds, at the tightest deadline
      const g = c.groups.find(x => x.due === c.by);
      const availOn = await S.page.evaluate(() => { try { const a = window.__sbAvail.state(); return a.blocks.length > 0 || a.cfg.set; } catch (e) { return false; } });
      if (g && availOn) {
        const free = await freeUntil(S, Math.max(0, g.dl));
        if (g.haveM > free + 60) S.finding(WF, "integration", 2, "the Time Cushion counts study time that Availability says isn't free", `${S.iso()}: until ${g.due} the cushion has ${U.fmtM(g.haveM)} of study time, Availability finds ${U.fmtM(free)} free`, {have: g.haveM, free});
        S.metric(WF, "cushVsFreeChecks", 1);
      }
      const tl = truthLoad(S);
      (st.trace = st.trace || []).push({d: S.d, state: c.state, mins: c.mins, by: c.by, truthLoadH: Math.round(tl * 10) / 10});
      if ((c.state === "short" || c.state === "tight") && st.fixedOn !== U.week(S.d)) {
        st.fixedOn = U.week(S.d);
        if (pill) { await S.click(".cush-pill", WF, "Time Cushion pill"); await S.sleep(200); await S.click(".cush-dd-all", WF, "See Every Deadline"); } else await S.act("cush-open");
        await S.sleep(400);
        const ds = await S.dialogs(), sheet = ds.find(x => /Cushion/i.test(x.head));
        if (!sheet) S.finding(WF, "bug", 2, "the Time Cushion sheet didn't open", JSON.stringify(ds).slice(0, 200));
        else {
          const fix = await S.page.locator(".cush-fix button").first();
          if (await fix.count()) {
            const lab = await fix.innerText(); await fix.click().catch(() => {}); await S.sleep(400);
            const c2 = await cushNow(S);
            S.metric(WF, "fixesTaken", 1);
            S.journal(WF, `Cushion said ${c.state} (${U.fmtM(-c.mins)} short by ${c.by}). Tapped "${lab}" -> now ${c2 && c2.state} ${c2 ? U.fmtM(c2.mins) : ""}. Toast: ${await S.toast()}`);
            if (/today/i.test(lab) || /Add/i.test(lab)) {
              const busy = U.busyOn(S, S.d), nowM = S.hour * 60, onShift = busy.some(b => b.e > nowM && b.e - nowM > 0);
              const pl = await U.planNow(S);
              const freeT = pl.avail && pl.avail.free ? pl.avail.free.total : null;
              if (freeT != null && pl.th * 60 > freeT + 20) S.finding(WF, "integration", 2, "the cushion's \"more study time today\" fix asks for more than today's free time", `${S.iso()}: Time Today ${U.fmtM(pl.th * 60)} after the fix, free time left ${U.fmtM(freeT)}${onShift ? " (on shift today)" : ""}`);
            }
          } else S.journal(WF, `Cushion ${c.state}; the sheet offered no fix.`);
        }
        await S.clear("cushion sheet");
      }
    }
    await crunchCheck(S);
  },
  end(S){
    const st = S.store(WF), ws = st.weeks || {};
    // weeks the forecast called calm/steady but the real work was more than the real free time, and light weeks it called heavy
    const all = Object.entries(ws), real = all.filter(([, w]) => w.need > w.cap * 1.1), light = all.filter(([, w]) => w.need < w.cap * 0.6);
    const miss = real.filter(([, w]) => /calm|steady/.test(w.app)), cry = light.filter(([, w]) => /heavy|crunch/.test(w.app));
    S.metric(WF, "weeksForecast", all.length, "set");
    S.metric(WF, "realCrunchWeeks", real.length, "set"); S.metric(WF, "lightWeeks", light.length, "set");
    S.metric(WF, "missedCrunch", miss.length, "set"); S.metric(WF, "falseCrunch", cry.length, "set");
    if (miss.length >= 2) S.finding(WF, "usefulness", 2, "Crunch Forecast called real crunch weeks calm", miss.slice(0, 4).map(([k, w]) => `${k}: forecast ${w.app} (demand ${w.appDemand}h/cap ${w.appCap}h), real ${w.need}h of work in ${w.cap}h free`).join(" | "));
    if (cry.length >= 2) S.finding(WF, "usefulness", 1, "Crunch Forecast flagged light weeks as heavy", cry.slice(0, 4).map(([k, w]) => `${k}: forecast ${w.app}, real ${w.need}h in ${w.cap}h free`).join(" | "));
  },
  summary(S){ const st = S.store(WF); return {weeks: st.weeks, trace: (st.trace || []).filter((x, i) => i % 5 === 0).slice(0, 25)}; },
};
