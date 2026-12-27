// Moving study blocks on Today's Plan's time strip: drag (desktop) or Move To… (phone / keyboard), Tomorrow, Undo, then check the
// move sticks across a reload, the rest of the plan reflows around it, and Do This Next agrees.
"use strict";
const U = require("./D-lib/util");
const ID = "plan-move";
const cards = S => S.page.evaluate(() => [...document.querySelectorAll(".dtl .pm-card[data-mv]")].filter(c => c.offsetParent).map(c => ({id: c.dataset.mv, s: +c.dataset.s, e: +c.dataset.e, pinned: c.classList.contains("pinned"), title: (c.querySelector(".dtl-n") || {}).textContent || ""}))).catch(() => []);
async function drag(S, id, to){
  const loc = S.page.locator(`.pm-card[data-mv="${id}"]`).first(); await loc.scrollIntoViewIfNeeded().catch(() => {});
  const g = await S.page.evaluate(([id, to]) => {
    const rail = document.querySelector(".dtl-rail"), c = document.querySelector(`.pm-card[data-mv="${id}"]`); if (!rail || !c) return null; const cr = c.getBoundingClientRect();
    const L = [...rail.querySelectorAll(".dtl-c[data-s]")].map(el => { const r = el.getBoundingClientRect(); return {l: r.left, w: r.width, s: +el.dataset.s, e: +el.dataset.e}; }).sort((a, b) => a.l - b.l);
    const it = L.find(x => to < x.e) || L[L.length - 1], tx = it.l + Math.max(0, to - it.s) / Math.max(1, it.e - it.s) * it.w;
    return {x: cr.left + 30, y: cr.top + cr.height / 2, dx: tx - cr.left};
  }, [id, to]);
  if (!g) return false;
  await S.page.mouse.move(g.x, g.y); await S.page.mouse.down();
  for (let i = 1; i <= 10; i++) { await S.page.mouse.move(g.x + g.dx * i / 10, g.y + (i % 2)); await U.sleep(16); }
  await S.page.mouse.up(); await U.sleep(500); return true;
}
module.exports = {
  id: ID,
  async day(S){
    const st = S.store(ID); st.pins = st.pins || [];
    // yesterday's moved block: did the pin go away today (it's for that day only) and did it stay after the reload?
    await U.goTab(S, "board"); await U.sleep(200);
    let cs = await cards(S);
    S.metric(ID, "opensWithStrip", cs.length ? 1 : 0);
    if (!cs.length) { if (S.dow() <= 5) S.metric(ID, "weekdayNoStrip", 1); return; }
    if (S.R() > (S.wfp(ID).use || 0.6)) return;
    const c = cs.find(x => !x.pinned && x.e - x.s >= 25) || cs[0];
    const phone = S.p.device === "phone", mode = phone || S.d % 4 === 1 ? "menu" : "drag";
    const before = await U.plan(S);
    let ok = false, target = null;
    if (mode === "drag") {
      // deep work after lunch: drag the block 2 hours later
      target = Math.min(c.s + 120, 22 * 60);
      ok = await drag(S, c.id, target);
    } else {
      await S.click(`.pm-card[data-mv="${c.id}"] .dtl-mv`, ID, "Move To… button on a study block");
      const items = await S.page.$$eval(".pm-menu .pm-it", els => els.map(e => ({t: e.innerText.trim(), s: e.dataset.s || "", do: e.dataset.do || ""}))).catch(() => []);
      S.metric(ID, "menuChoices", items.length, "max");
      const pick = (S.d % 7 === 3 ? items.find(x => x.do === "tomorrow") : null) || items.filter(x => x.s).pop() || items.find(x => x.do === "tomorrow");
      if (pick) { await S.page.locator(".pm-menu .pm-it", {hasText: pick.t}).first().click().catch(() => {}); await U.sleep(500); ok = true; target = pick.s ? +pick.s : "tomorrow"; }
    }
    const tt = await U.toastFull(S);
    const after = await cards(S), moved = after.find(x => x.id === c.id);
    S.metric(ID, "moves:" + mode, 1);
    const pins = await S.page.evaluate(id => { const t = window.__sbApp.state.tasks[id]; return t ? t.pins || null : "no-task"; }, c.id);
    S.journal(ID, `${mode === "drag" ? "Dragged" : "Moved"} "${c.title}" from ${Math.floor(c.s / 60)}:${String(c.s % 60).padStart(2, "0")} ${target === "tomorrow" ? "to tomorrow" : "toward " + Math.floor(target / 60) + ":" + String(target % 60).padStart(2, "0")}: ${tt ? tt.text : "(no toast)"}`);
    if (!ok || (!pins && target !== "tomorrow" && moved && moved.s === c.s)) { S.metric(ID, "noEffect", 1); return; }
    if (pins === "no-task") S.finding(ID, "bug", 1, "a moved block's task isn't in state", c.id);
    // other blocks reflow: nothing overlaps the moved one
    if (moved && moved.pinned) { const clash = after.filter(x => x.id !== c.id && x.s < moved.e && x.e > moved.s); if (clash.length) S.finding(ID, "bug", 2, "another study block overlaps the pinned one after a move", JSON.stringify(clash)); }
    // Undo every so often
    if (S.d % 5 === 2 && tt && tt.undo) { await S.click("#toastUndo", ID, "Undo a move"); await U.sleep(400); const back = (await cards(S)).find(x => x.id === c.id); S.metric(ID, "undoBack", back && back.s === c.s ? 1 : 0); return; }
    // the move sticks across a reload
    await S.reopen(); await U.goTab(S, "board"); await U.sleep(200);
    const re = (await cards(S)).find(x => x.id === c.id);
    if (target !== "tomorrow") { S.metric(ID, "stuckAfterReload", re && moved && re.s === moved.s ? 1 : 0); if (moved && re && re.s !== moved.s) S.finding(ID, "bug", 2, "a moved study block jumps back after a reload", `${c.title}: ${moved.s} -> ${re.s}`); }
    else if (re) S.finding(ID, "bug", 2, "a block moved to Tomorrow is still on today's strip after a reload", c.title);
    const pl = await U.plan(S);
    if (pl.next && before.next && target !== "tomorrow") S.metric(ID, "nextChanged", pl.next.id !== before.next.id ? 1 : 0);
  },
};
