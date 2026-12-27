// Reminders: the student turns reminders on, adds an extra reminder on exams, then each open checks what's scheduled for the next
// two weeks (window.studyboardReminders.list()) against their shifts, sleep after a night shift, and the due times.
// Native notifications don't fire in the test browser; the module reads the scheduled list and the Reminders sheet's words.
"use strict";
const U = require("./C-lib/util");
const WF = "reminders";

async function list(S){
  return S.page.evaluate(() => { try { window.studyboardReminders.refresh(); return window.studyboardReminders.list().map(r => ({id: r.id, at: r.at, kind: r.kind, title: r.title, body: r.body, taskId: r.taskId})); } catch (e) { return {err: String(e.message || e)}; } });
}
// minutes from the term's day-0 midnight (harness clock is UTC, the app's time zone too)
const dayMin = (S, ms) => { const t0 = Date.parse(S.iso(0) + "T00:00:00Z"); const m = Math.round((ms - t0) / 60000); return {d: Math.floor(m / 1440), m: ((m % 1440) + 1440) % 1440}; };

module.exports = {
  id: WF,
  async init(S){
    const st = S.store(WF);
    await S.act("rm-open"); await S.sleep(500);
    const ds = await S.dialogs();
    const sheet = ds.find(x => /Reminder/i.test(x.head + x.text));
    st.sheetText = sheet ? sheet.text : "";
    S.journal(WF, "Opened Reminders: " + (sheet ? sheet.text.slice(0, 260) : "(no sheet)"));
    if (!sheet) S.finding(WF, "bug", 2, "the Reminders sheet didn't open", JSON.stringify(ds));
    await S.shot("reminders-sheet");
    await S.clear("rm sheet");
    // an extra reminder a week before each exam (exams matter most), through the task form
    const exams = (await S.tasks()).filter(t => t.type === "Exam" && t.status !== "done").slice(0, 3);
    let n = 0;
    for (const t of exams) {
      try {
        await S.act("edit-task", t.id, {edit: "1"}); await S.page.waitForSelector("dialog[open] .rm-more", {state: "attached", timeout: 3000});
        await S.page.evaluate(() => { const d = document.querySelector("dialog[open] details.rm-more"); if (d) d.open = true; });
        await S.page.click('dialog[open] [data-also="1w"]', {timeout: 2000});
        await S.page.click("dialog[open] [data-submit]"); await S.sleep(300); n++;
      } catch (e) { S.fail(WF, "extra reminder " + t.title, e); }
      await S.clear("task form");
    }
    S.metric(WF, "extraReminders", n, "set");
  },
  async day(S){
    const st = S.store(WF);
    const L = await list(S);
    if (!Array.isArray(L)) { S.fail(WF, "list", L.err); return; }
    S.metric(WF, "scheduledMax", L.length, "max");
    // only judge reminders between now and the next open (roughly: the next 24 h), each once
    const now = S.at(S.d, S.hour).getTime(), horizon = now + 24 * 3600e3;
    st.seen = st.seen || {};
    const rec = st.examples = st.examples || [];
    for (const r of L.filter(x => x.at >= now && x.at < horizon && !st.seen[x.id])) {
      st.seen[r.id] = 1;
      S.metric(WF, "judged", 1);
      const {d, m} = dayMin(S, r.at), busy = U.busyOn(S, d).find(b => b.s <= m && b.e > m);
      // asleep the morning after a night shift (till noon)
      const asleep = U.busyOn(S, d).some(b => b.tail) && m < 720 && !busy;
      if (busy) { S.metric(WF, "duringShift", 1); if (rec.length < 8) rec.push(`${S.iso(d)} ${U.hm(m)} "${r.title}" (${r.kind}: ${r.body}) during ${busy.label} ${U.hm(busy.s)}-${U.hm(busy.e)}`); }
      if (asleep) { S.metric(WF, "whileAsleepAfterNight", 1); if (rec.length < 8) rec.push(`${S.iso(d)} ${U.hm(m)} "${r.title}" (${r.kind}) while sleeping after a night shift`); }
      // a reminder for a task, after that task's due time
      if (r.taskId) {
        const t = (await S.tasks()).find(x => x.id === r.taskId);
        if (t && t.due) { const dueMs = Date.parse(t.due + "T" + (t.time || "23:59") + ":00Z"); if (r.at > dueMs && r.kind !== "nag") S.finding(WF, "bug", 2, "a reminder is scheduled after its task is due", `${r.title}: ${new Date(r.at).toISOString()} vs due ${t.due} ${t.time}`); }
      }
    }
    const m = (S.log.metrics[WF] || {});
    if ((m.duringShift || 0) >= 3 && (S.p.shifts || []).length) S.finding(WF, "integration", 2, "reminders go off during shifts and clinicals", `Reminders ignore Availability: ${m.duringShift} of ${m.judged} reminders so far fall inside a shift the student entered (60-reminders.js RM_CORE.compute takes no availability; only Tight on Time does). Examples: ${rec.slice(0, 4).join(" | ")}`);
    if ((m.whileAsleepAfterNight || 0) >= 1) S.finding(WF, "integration", 1, "reminders wake her the morning after a night shift", `Quiet hours are fixed (22:00-07:00); the recovery morning Availability knows about isn't quiet: ${rec.filter(x => /sleeping/.test(x)).slice(0, 2).join(" | ")}`);
  },
  summary(S){ const st = S.store(WF); return {examples: (st.examples || []).slice(0, 6)}; },
};
