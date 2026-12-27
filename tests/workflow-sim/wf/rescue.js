// Rough Week Rescue and the overdue experience for a sporadic student: after days away, what does the Board say, is the
// Rough Week banner there and findable (phones fold notices), what does the plan move, what does it do with work that's long
// past due and will never be handed in, and does applying the plan leave the board in a better state.
"use strict";
const U = require("./E-lib/util");
const WF = "rescue";

module.exports = {
  id: WF,
  seed(seed, S){
    // the seed collapses two exam categories (Exams + Final, both type Exam) into one; give the final its own row as Grade
    // Settings does ("Final Exam"), so a task's share of the grade (used by the rescue plan) is right
    seed.courses.forEach(c => {
      const pc = S.p.courses.find(x => x.id === c.id); if (!pc || pc.mode !== "cats" || !c.grading) return;
      c.grading.cats = U.catsFor(pc).rows.map(r => ({cat: r.cat, w: r.w, by: "eq"}));
    });
  },
  async day(S){
    const st = S.store(WF); st.last = st.last == null ? 0 : st.last;
    const gap = S.d - st.last; st.last = S.d;
    const today = S.iso();
    await U.goTab(S, "board", WF); await S.sleep(300);
    const info = await S.app((A, today) => {
      const ts = Object.values(A.state.tasks).filter(t => !t.prepFor);
      const od = ts.filter(t => t.status !== "done" && t.due && t.due < today);
      const v = document.querySelector("#view"), b = v && v.querySelector(".rw-banner");
      const more = v && v.querySelector(".bn-more");
      return {overdue: od.length, old: od.filter(t => (Date.parse(today) - Date.parse(t.due)) / 864e5 > 7).length, oldest: od.reduce((m, t) => !m || t.due < m ? t.due : m, ""),
        banner: !!b, bannerShut: !!(b && b.classList.contains("bn-shut")), bannerText: b ? b.innerText.replace(/\s+/g, " ").slice(0, 200) : "", notices: more ? more.innerText.replace(/\s+/g, " ") : "",
        board: v ? (v.innerText.match(/\d+\s+overdue/i) || [""])[0] : ""};
    }, today);
    S.metric(WF, "overdueMax", info.overdue, "max");
    S.metric(WF, "overdueOldMax", info.old, "max");
    if (gap >= 3) S.journal(WF, `Back after ${gap} days. ${info.overdue} overdue (${info.old} more than a week). ${info.banner ? (info.bannerShut ? `The rough-week banner is folded under "${info.notices}".` : "A rough-week banner is showing.") : "No rough-week banner."}`);
    if (info.banner) S.metric(WF, "bannerDays", 1);
    if (info.banner && info.bannerShut) S.metric(WF, "bannerFolded", 1);
    if (info.overdue >= 3 && !info.banner) S.metric(WF, "overdueNoBanner", 1);

    // The student reaches for help when it's piling up (and only every few days)
    const want = (info.overdue >= 3 || info.banner) && (S.d - (st.lastPlan == null ? -99 : st.lastPlan) >= 4);
    if (!want) return;
    st.lastPlan = S.d;
    if (info.banner && info.bannerShut) {
      S.finding(WF, "ux", 2, "The Rough Week banner is folded away under Notices on the Board",
        `With ${info.overdue} overdue tasks the Rough Week banner is in the page but collapsed (bn-shut) behind a "${info.notices}" button, so a student opening the app in a panic sees a count, not the offer of help. 99-motion-a11y-tz.js stack() folds every notice above the quick-add bar unless Notices is opened, even though rw-banner ranks 2nd in PRI.`);
      await S.click(".bn-more", WF, "Notices"); await S.sleep(250);
    }
    if (info.banner) await S.click('#view [data-act="rw-open"]', WF, "Rough Week? Make a Plan");
    else await S.act("rw-open");
    await S.sleep(500);
    const sheet = await S.page.evaluate(() => {
      const d = document.querySelector("dialog[open] .rw-sheet"); if (!d) return null;
      const rows = [...d.querySelectorAll(".rw-row")].map(r => ({t: (r.querySelector(".rw-t") || r).innerText.replace(/\s+/g, " ").trim().slice(0, 60), mini: (r.querySelector(".mini") || {}).innerText || "", h: (r.querySelector(".rw-h") || {}).innerText || "", pick: !!r.querySelector("input[data-rw]"), on: !!(r.querySelector("input[data-rw]") || {}).checked}));
      return {intro: (d.querySelector(".rw-intro") || {}).innerText || "", rows, apply: !!d.querySelector("#rwApply:not([disabled])"), verdict: (d.querySelector(".rw-legend") || {}).innerText || ""};
    });
    if (!sheet) { S.finding(WF, "bug", 3, "Rough Week Plan didn't open", JSON.stringify(info)); await S.clear("rw"); return; }
    const od = sheet.rows.filter(r => /overdue/.test(r.mini));
    const longOd = od.filter(r => { const m = /(\d+) days overdue/.exec(r.mini); return m && Number(m[1]) > 7; });
    const hOf = s => { const m = /(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?/.exec(s || ""); return m ? (Number(m[1] || 0) + Number(m[2] || 0) / 60) : 0; };
    const longH = longOd.reduce((s, r) => s + hOf(r.h), 0);
    S.metric(WF, "plans", 1);
    S.metric(WF, "planRows", {d: S.d, rows: sheet.rows.length, fixed: sheet.rows.filter(r => !r.pick).length, movable: sheet.rows.filter(r => r.pick).length, overdue: od.length, overdueOver7: longOd.length, hoursOnOld: U.r1(longH), intro: sheet.intro.replace(/\s+/g, " ").slice(0, 160)}, "push");
    if (longOd.length) S.finding(WF, "missing", 2, "Rough Week Rescue counts long-missed work as this week's load and offers no way to let it go",
      `On ${S.iso()} the plan lists ${longOd.length} task(s) more than a week overdue (${U.r1(longH)} h of the week's load), e.g. ${longOd.slice(0, 3).map(r => r.t + " (" + r.mini.trim() + ")").join("; ")}. They're under "Can't Move" as graded deadlines; the only ways out are to tick them done (a lie, and it asks for a mark) or delete them. Work whose window has closed (missed for good) should be offered as "Let it go / Didn't hand it in" (kept for the grade as a 0, out of the plan). Root: loadOf() in 90-grades.js counts any overdue task's remaining hours unless late === "none".`);
    if (sheet.apply) {
      const before = await S.tasks();
      await S.page.click("dialog[open] #rwApply"); await S.sleep(400);
      const after = await S.tasks();
      const moved = after.filter(t => { const b = before.find(x => x.id === t.id); return b && b.due !== t.due; });
      S.metric(WF, "applied", 1); S.metric(WF, "tasksMoved", moved.length);
      S.journal(WF, `Made a Rough Week plan: ${sheet.rows.length} things this week, moved ${moved.length}. ${sheet.verdict.replace(/\s+/g, " ").slice(0, 120)}`);
    } else S.journal(WF, `Opened Rough Week Plan but there was nothing it could move (${sheet.rows.length} rows, all fixed). ${sheet.verdict.replace(/\s+/g, " ").slice(0, 120)}`);
    await S.clear("rw");
  },
  summary(S){ const m = S.log.metrics[WF] || {}; return {plans: m.plans || 0, applied: m.applied || 0, overdueMax: m.overdueMax || 0}; },
};
