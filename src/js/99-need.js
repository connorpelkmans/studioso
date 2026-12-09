/* ===== module: 99-need.js ===== */
/* The mark a graded task needs for its course's goal: SBNEED.for(task id).
   -> null, or {need, goalPct, goalLabel, weightPct, courseId, reach}
      need: the mark on this task, 0 to 100 (one decimal at most), that reaches the course's goal;
      goalPct / goalLabel: the goal ("B+", or "85%" when the course's scale has no letters);
      weightPct: the task's share of the course's grade; reach: false when even full marks on everything left fall short (need is 100).
   Null when the course has no goal (or is pass/fail, or has no weights), the task has no weight, or its mark is already in.
   It is the Grades tab's own maths, never another estimate: a live Fix This Grade keeps its target for the task (c.fix, what the
   Grades tab shows under Your Fix); otherwise the target Fix This Grade would give it (FIXG.targets: the same lift above the student's
   usual mark on each kind of work still to come, so the average on what's left reaches the goal). When the usual marks already clear
   the goal, the same sum runs the other way: how far below the usual mark this task can land. */
(() => {
const M = () => window.SBGRADES && SBGRADES.math;
const r1 = v => Math.round(v * 10) / 10, up1 = v => Math.ceil(v * 10 - 1e-6) / 10;
const clampP = v => Math.max(0, Math.min(100, v));
function needFor(taskId){
  try {
    const m = M(), t = taskId && state.tasks[taskId]; if (!m || !t || !t.courseId || !window.SBFIX) return null;
    const c = courseOf(t.courseId); if (!c) return null;
    const gr = m.courseGrade(c), g = gr && gr.g; if (!g || g.pf || gr.unw || g.goal == null || !(gr.D > 0)) return null;
    const w = m.wOf(t); if (!(w > 0) || m.excused(t) || !gr.open.some(x => x.id === t.id)) return null;
    const out = (need, reach) => ({need: clampP(need), goalPct: g.goal, goalLabel: m.letterOf(g.goal, g.scale) || m.fmtP(g.goal), weightPct: r1(w / gr.D * 100), courseId: c.id, reach: reach !== false});
    // a live Fix This Grade: the target it set for this task, toward the goal it was made for
    const F = c.fix, fx = F && Array.isArray(F.targets) ? F.targets.find(x => x && x.id === t.id) : null;
    if (fx && isFinite(Number(fx.target)) && Number(F.goal) === Number(g.goal)) return out(Number(fx.target), !(gr.need(g.goal) > 100));
    const need = gr.need(g.goal); if (need == null) return null;
    // everything graded still to come, each with the usual mark on that kind of work (as Fix This Grade does)
    const G = window.SBGINS, share = x => G && G.shareOf ? G.shareOf(gr, x) : m.wOf(x) / gr.D * 100, kind = {};
    gr.marked.forEach(x => { if (gr.dropped.has(x.id)) return; const k = x.type || "Other", s = share(x); (kind[k] = kind[k] || {w: 0, e: 0}); kind[k].w += s; kind[k].e += s * gr.pm.get(x.id); });
    const expectOf = x => { const k = kind[x.type || "Other"]; return k && k.w > 0 ? k.e / k.w : gr.current; };
    const items = gr.open.filter(x => m.wOf(x) > 0 && !m.excused(x)).map(x => ({id: x.id, share: m.wOf(x) / gr.D * 100, expect: expectOf(x)}));
    const tg = SBFIX.FIXG.targets(items, need), mine = tg.items.find(x => x.id === t.id); if (!mine) return null;
    if (!tg.reach) return out(100, false);
    if (tg.lift > 1e-6) return out(mine.target);
    // the usual marks already reach it: the same step below each usual mark that still averages the need
    const W = tg.items.reduce((s, x) => s + x.share, 0), avg = d => tg.items.reduce((s, x) => s + x.share * clampP(x.expect + d), 0) / W;
    if (need <= 0) return out(0);
    let lo = -100, hi = 0; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (avg(mid) < need) lo = mid; else hi = mid; }
    return out(up1(clampP(mine.expect + hi)));
  } catch (e) { console.warn("need", e); return null; }
}
window.SBNEED = {for: needFor};
})();
