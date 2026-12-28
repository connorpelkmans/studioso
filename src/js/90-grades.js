/* ===== module: 90-grades.js ===== */
/* Studyboard 1.11.0 */
(() => {
  /* Settings and helpers */
  // Standard scales. The default follows the region (and the spelling setting); a student can pick another.
  const SCALES = {
    us: {name: "US 10-Point", scale: [["A+", 97], ["A", 93], ["A-", 90], ["B+", 87], ["B", 83], ["B-", 80], ["C+", 77], ["C", 73], ["C-", 70], ["D+", 67], ["D", 63], ["D-", 60], ["F", 0]]},
    ca: {name: "Canada (Percent)", scale: [["A+", 90], ["A", 85], ["A-", 80], ["B+", 76], ["B", 72], ["B-", 68], ["C+", 64], ["C", 60], ["C-", 55], ["D", 50], ["F", 0]]},
    uk: {name: "UK Degree Classes", scale: [["1ST", 70], ["2:1", 60], ["2:2", 50], ["3RD", 40], ["F", 0]]}
  };
  function scaleRegion(){
    let L = "", tz = "";
    try { L = String((navigator.languages && navigator.languages[0]) || navigator.language || "").replace("_", "-"); tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    const r = (L.split("-")[1] || "").toUpperCase(), sp = SPELL.mode;
    if (sp === "ca" || r === "CA") return "ca";
    if (r === "GB" || r === "IE" || (sp === "gb" && /^Europe\/(London|Dublin|Belfast)/.test(tz))) return "uk";
    return sp === "gb" ? "ca" : "us";
  }
  const G_SCALE = SCALES[scaleRegion()].scale;
  // The lowest passing letter on a scale
  const passOf = sc => { const p = sc.map(x => Number(x[1])).filter(v => v > 0); return p.length ? Math.min(...p) : 50; };
  const gset = () => { const g = Object.assign({prompt: true, rescue: true, scale: null, cls: false}, (state.settings && state.settings.grades) || {}); if (!isNum(g.pass)) g.pass = passOf(okScale(g.scale) ? g.scale : G_SCALE); return g; };
  const saveG = patch => { state.settings = Object.assign({}, state.settings, {grades: Object.assign({}, (state.settings && state.settings.grades) || {}, patch)}); saveSettings(); };
  const okScale = s => Array.isArray(s) && s.length >= 2 && s.every(x => Array.isArray(x) && x[0] && isNum(x[1]));
  const clampP = v => Math.max(0, Math.min(100, Number(v)));
  // A Pass/Fail course (Grade Settings) has two "letters", Pass and Fail at its pass mark: no target grade, and it's left out of GPA
  // (Pass has no GPA points). raw: the course's letter scale even when it's Pass/Fail (for the settings and for reading a letter mark).
  function gradingOf(c, raw){
    const g = (c && c.grading) || {}, s = gset();
    const out = {goal: isNum(g.goal) && Number(g.goal) > 0 ? clampP(g.goal) : null, pass: isNum(g.pass) ? clampP(g.pass) : clampP(s.pass),
      scale: (okScale(g.scale) ? g.scale : okScale(s.scale) ? s.scale : G_SCALE).slice().sort((a, b) => b[1] - a[1]), ownScale: okScale(g.scale), pf: g.pf === true};
    // a course curve: "cut" lowers every letter cutoff and the pass mark (not in the raw scale, which reads letter marks)
    out.curve = GCURVE.norm(g.curve);
    if (out.curve && out.curve.k === "cut" && !raw) Object.assign(out, {scale: GCURVE.scaleWith(out.scale, out.curve), pass: GCURVE.passWith(out.pass, out.curve)});
    if (out.pf && !raw) Object.assign(out, {goal: null, scale: [["Pass", out.pass], ["Fail", 0]]});
    return out;
  }
  const letterOf = (p, scale) => { if (p == null) return ""; const e = scale.find(x => p >= Number(x[1]) - 1e-9); return e ? e[0] : ""; };
  const r1 = v => Math.round(v * 10) / 10;
  const r2 = v => Math.round(v * 100) / 100;
  // A grade is shown to one decimal, except where rounding would carry it up to a letter cutoff, pass mark or goal it hasn't
  // reached: 89.96% stays 89.96%, not "90%" next to a B+. The letter always comes from the exact number, so the two agree.
  let CUTS = null;
  function cutsNow(){
    if (CUTS && CUTS.st === state && CUTS.at === state.updated) return CUTS.v;
    const v = new Set(), add = x => { if (isNum(x)) v.add(Number(x)); };
    Object.values(SCALES).forEach(S => S.scale.forEach(x => add(x[1])));
    const s = (state.settings && state.settings.grades) || {};
    if (okScale(s.scale)) s.scale.forEach(x => add(x[1])); add(s.pass);
    Object.values(state.courses || {}).forEach(c => { const g = (c && c.grading) || {}; if (okScale(g.scale)) g.scale.forEach(x => add(x[1])); add(g.pass); add(g.goal);
      // a curve's lowered cutoffs are cutoffs too
      if (c && g.curve && g.curve.k === "cut") { const go = gradingOf(c); go.scale.forEach(x => add(x[1])); add(go.pass); } });
    CUTS = {st: state, at: state.updated, v: [...v]};
    return CUTS.v;
  }
  const fmtP = v => { const a = r1(v); return a > v && cutsNow().some(x => v < x - 1e-9 && a >= x - 1e-9) ? Math.floor(v * 100 + 1e-9) / 100 + "%" : a + "%"; };
  const fmtW = v => r1(v) + "%";
  // A score you need is rounded up, so reaching the shown number is always enough
  const fmtN = v => Math.ceil(v * 10 - 1e-6) / 10 + "%";
  const courseName = c => c ? courseLabel(c) : "this course";

  // A letter mark counts at the middle of its range on the scale (A- from 90 to 93 counts as 91.5%; the top letter runs to 100)
  function letterMid(L, scale){
    const sc = (okScale(scale) ? scale : gradingOf(null).scale).slice().sort((a, b) => b[1] - a[1]);
    const k = sc.findIndex(x => String(x[0]).toUpperCase() === String(L).toUpperCase()); if (k < 0) return null;
    const lo = Number(sc[k][1]), hi = k === 0 ? 100 : Number(sc[k - 1][1]);
    return {letter: sc[k][0], pct: r1((lo + Math.max(lo, hi)) / 2)};
  }
  // "43/50", "43 out of 50", "86%" or "86"; a letter on the course's scale ("A-"); "Pass" or "Fail"; "Excused" (also "EX" or "0/0"),
  // which takes the item out of the grade. A late penalty can follow the mark: "17/20 - 10% late" takes 10% off the mark, "17/20 - 2" two points.
  function parseMark(s, scale){
    s = String(s == null ? "" : s).trim().replace(/,/g, ".").replace(/−/g, "-");
    if (!s) return null;
    if (/^(ex|exc|excused|exempt|does ?n[o']?t count|not counted|0\s*\/\s*0)$/i.test(s)) return {ex: true};
    // a curve said after the mark ("62/100 curved to 71"): kept with it, the mark itself stays as entered
    const cs = GCURVE.split(s);
    if (cs) { const m = parseMark(cs.rest, scale), cv = GCURVE.normMark(cs.curve); if (!m || m.ex || m.pf || !cv) return undefined; return Object.assign({}, m, {curve: cv}); }
    const b = markBase(s, scale); if (b !== undefined) return b;
    const pm = s.match(/^(.*?\S)\s*(?:-|minus)\s*(\d+(?:\.\d+)?)\s*(%|pts?|points?)?\s*(?:late(?:\s+penalty)?)?$/i);
    if (!pm) return undefined;
    const m = markBase(pm[1].trim(), scale); if (!m || m.pf) return undefined;
    const v = Number(pm[2]), pct = pm[3] === "%";
    if (pct ? v > 100 : v > m.outOf) return undefined;
    const got = Math.max(0, pct ? m.got * (1 - v / 100) : m.got - v);
    const out = Object.assign({}, m, {got: Math.round(got * 1e4) / 1e4, before: m.got, pen: {v, pct}}); delete out.letter;
    return out;
  }
  function markBase(s, scale){
    let m = s.match(/^(\d+(?:\.\d+)?)\s*(?:\/|out of|of)\s*(\d+(?:\.\d+)?)$/i);
    if (m) { const got = Number(m[1]), outOf = Number(m[2]); return outOf > 0 && got <= outOf * 1.5 ? {got, outOf} : undefined; }
    m = s.match(/^(\d+(?:\.\d+)?)\s*%?$/);
    if (m) { const v = Number(m[1]); return v <= 150 ? {got: v, outOf: 100} : undefined; }
    const L = letterMid(s.replace(/\s+/g, ""), scale);
    if (L) return {got: L.pct, outOf: 100, letter: L.letter};
    if (/^(pass(ed)?|p|complete[d]?|credit|cr)$/i.test(s)) return {got: 100, outOf: 100, pf: "pass"};
    if (/^(fail(ed)?|incomplete|no credit|nc)$/i.test(s)) return {got: 0, outOf: 100, pf: "fail"};
    return undefined;
  }
  // a mark as a percent: after its curve when it has one (the grade counts the curved mark). rawPct: as it was entered.
  const rawPct = t => t && t.mark && Number(t.mark.outOf) > 0 && isNum(t.mark.got) ? Number(t.mark.got) / Number(t.mark.outOf) * 100 : null;
  const markPct = t => { const p = rawPct(t); if (p == null) return null; const cg = GCURVE.got(t.mark); return cg == null ? p : cg / Number(t.mark.outOf) * 100; };
  const overHundred = v => !!v && Number(v.outOf) > 0 && Number(v.got) > Number(v.outOf) + 1e-9;
  // a mark as typed (44.98/50, not 45/50), a letter with what it counts as, and the mark before a late penalty
  const penTxt = p => p ? (p.pct ? r2(p.v) + "%" : String(r2(p.v))) : "";
  const curveTxt = m => { const g = GCURVE.got(m); if (g == null) return ""; return Number(m.outOf) === 100 ? `curved to ${r2(g)}%` : `curved to ${r2(g)}/${r2(m.outOf)}`; };
  const fmtMark = m => !m ? "" : m.curve && GCURVE.got(m) != null ? fmtMark0(Object.assign({}, m, {curve: null})) + ` (${curveTxt(m)})` : fmtMark0(m);
  const fmtMark0 = m => !m ? "" : m.ex ? "Excused" : m.pf ? (m.pf === "pass" ? "Pass" : "Fail") : m.letter ? `${m.letter} (${r1(m.got)}%)`
    : (Number(m.outOf) === 100 ? r2(m.got) + "%" : `${r2(m.got)}/${r2(m.outOf)}`) + (isNum(m.before) ? ` (${Number(m.outOf) === 100 ? r2(m.before) + "%" : r2(m.before) + "/" + r2(m.outOf)} before late penalty)` : "");
  // the curve said back the way it can be typed, so a mark round-trips through the box
  const curveIn = cv => !cv ? "" : cv.k === "to" ? `, curved to ${r2(cv.v)}` : cv.k === "add" ? `, curve +${r2(cv.v)}` : `, top score ${r2(cv.v)}`;
  const markInput = m => m && m.curve && GCURVE.normMark(m.curve) && !m.ex && !m.pf ? markInput0(Object.assign({}, m, {curve: null})) + curveIn(GCURVE.normMark(m.curve)) : markInput0(m);
  const markInput0 = m => !m ? "" : m.ex ? "Excused" : m.pf ? (m.pf === "pass" ? "Pass" : "Fail") : m.letter ? m.letter
    : isNum(m.before) && m.pen ? `${Number(m.outOf) === 100 ? m.before + "%" : m.before + "/" + m.outOf} - ${penTxt(m.pen)} late`
    : Number(m.outOf) === 100 ? String(r1(m.got)) + "%" : `${m.got}/${m.outOf}`;
  const lmsSt = t => { const L = lmsOf(t); return (L && L.st) || null; };
  // Excused work (typed as Excused in the mark box, flagged on the task, or excused on the school site) is out of the grade, as if it
  // wasn't in the course: it's neither marked nor still to come, and the rest of the weights grow to fill its share, as schools do it.
  const excused = t => !!t && (t.excused === true || !!(t.mark && t.mark.ex) || (markPct(t) == null && !!(lmsSt(t) && lmsSt(t).excused)));
  // Work that can't be handed in any more and has no mark: past due with no late work accepted (or its late window closed), or
  // marked Missing by the school site. It counts as 0 in what you can still finish with. An exam isn't closed by its date alone:
  // you sit it in person and the mark just isn't in yet.
  function closed(t){
    if (!t || t.status === "done" || markPct(t) != null || excused(t) || !isDate(t.due)) return false;
    const now = nowStamp(); if (t.due + " " + (t.time || "23:59") > now) return false;
    const st = lmsSt(t);
    if (st && st.missing && !st.subAt) return true;
    if (t.type === "Exam") return false;
    const lu = lateUntilOf(t);
    return lateOf(t) === "none" || !!(lu && lu < now);
  }

  /*GRULES-START*/
  // Grading rules (drop the lowest, bonus points) and GPA. Uses no app state, so tests can load it alone.
  const GRULES = (() => {
    const num = v => v != null && v !== "" && isFinite(Number(v));
    const CATS = ["Assignment", "Exam", "Quiz", "Reading", "Project", "Lab", "Other"];
    // {drops: [{cat, n, src}], bonus: {pts, got, src}, must: [{cat, min}]}, leaving out anything unreadable.
    // must: parts you have to pass on their own ("Exams: at least 50% average"); cat "Final" is the final exam alone.
    function norm(r){
      r = r && typeof r === "object" ? r : {};
      const seen = new Set();
      const drops = (Array.isArray(r.drops) ? r.drops : []).map(d => ({cat: String((d && d.cat) || ""), n: Math.floor(Number(d && d.n)), src: d && d.src === "syllabus" ? "syllabus" : "user"}))
        .filter(d => CATS.includes(d.cat) && d.n >= 1 && d.n <= 20 && !seen.has(d.cat) && seen.add(d.cat));
      const b = r.bonus && typeof r.bonus === "object" ? r.bonus : {};
      const got = num(b.got) ? Math.max(0, Math.min(50, Number(b.got))) : 0, pts = Math.max(got, num(b.pts) ? Math.max(0, Math.min(50, Number(b.pts))) : 0);
      const ms = new Set();
      const must = (Array.isArray(r.must) ? r.must : []).map(x => ({cat: String((x && x.cat) || ""), min: Number(x && x.min)}))
        .filter(x => (CATS.includes(x.cat) || x.cat === "Final") && x.min > 0 && x.min <= 100 && !ms.has(x.cat) && ms.add(x.cat));
      return {drops, bonus: {pts, got, src: b.src === "syllabus" || b.src === "school" ? b.src : "user"}, must};
    }
    // items: [{id, w, cat, fin, pct (null when unmarked), z (unmarked work that can't be handed in any more: it scores 0)}].
    // A rule applies when its type has more items than it drops.
    // A drop rule on exams never drops the final exam.
    const groups = (items, R) => R.drops.map(d => ({d, its: items.filter(it => it.cat === d.cat && !(d.cat === "Exam" && it.fin))})).filter(x => x.its.length > x.d.n);
    const active = (items, R) => groups(items, R).length > 0 || R.bonus.pts > 0;
    // The final grade (percent) when every unmarked item scores `fill`. A type's weight is shared by the items it keeps.
    function finalWith(items, R, D, fill){
      const sc = it => it.pct != null ? it.pct : it.z ? 0 : fill, inG = new Set();
      let tot = 0;
      groups(items, R).forEach(x => {
        x.its.forEach(it => inG.add(it.id));
        const kept = x.its.slice().sort((a, b) => sc(a) - sc(b)).slice(x.d.n);
        const W = x.its.reduce((s, it) => s + it.w, 0), Wk = kept.reduce((s, it) => s + it.w, 0);
        if (Wk > 0) tot += kept.reduce((s, it) => s + it.w * sc(it), 0) / Wk * W / 100;
      });
      items.forEach(it => { if (!inG.has(it.id)) tot += it.w * sc(it) / 100; });
      return tot / D * 100 + R.bonus.got;
    }
    // The grade on marked work. In each rule's type the lowest marks drop, always keeping at least one.
    // ew: the weight each counted mark carries (a type's kept marks share the weight of the ones dropped).
    function current(items, R){
      const out = new Set(), f = {};
      groups(items, R).forEach(x => {
        const m = x.its.filter(it => it.pct != null).sort((a, b) => a.pct - b.pct);
        m.slice(0, Math.max(0, Math.min(x.d.n, m.length - 1))).forEach(it => out.add(it.id));
        // once they're all marked, the kept ones carry exactly what the dropped ones weighed, as the final grade has it
        const sum = a => a.reduce((s, it) => s + it.w, 0), kept = sum(m.filter(it => !out.has(it.id)));
        const k = m.length === x.its.length && kept > 0 ? sum(m) / kept : x.its.length / (x.its.length - x.d.n);
        x.its.forEach(it => { f[it.id] = k; });
      });
      let w = 0, e = 0; const ews = {};
      items.forEach(it => { if (it.pct == null || out.has(it.id)) return; const ew = it.w * (f[it.id] || 1); ews[it.id] = ew; w += ew; e += ew * it.pct; });
      return {pct: w > 0 ? e / w : null, out, ew: ews};
    }
    // The average needed on everything unmarked to finish on `target`: 0 when it's already secured, over 100 when out of reach
    function need(items, R, D, target){
      if (!items.some(it => it.pct == null && !it.z && it.w > 0)) return null;
      const lo = finalWith(items, R, D, 0), hi = finalWith(items, R, D, 100);
      if (lo >= target - 1e-9) return 0;
      if (hi < target - 1e-9) return 100 + (target - hi) / Math.max(1e-6, (hi - lo) / 100);
      let a = 0, b = 100;
      for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (finalWith(items, R, D, m) >= target - 1e-9) b = m; else a = m; }
      return b;
    }
    // GPA points for a letter (A 4, A- 3.7, B+ 3.3 and so on; A+ is 4.3 on a 4.3 scale). null for letters that aren't A to F.
    function points(letter, max){
      const m = /^([A-F])([+-]?)$/.exec(String(letter || "").toUpperCase().trim()); if (!m) return null;
      const base = {A: 4, B: 3, C: 2, D: 1, E: 0, F: 0}[m[1]];
      if (!base) return 0;
      if (m[2] === "+") return m[1] === "A" ? (Number(max) >= 4.3 ? 4.3 : 4) : Math.round((base + 0.3) * 10) / 10;
      if (m[2] === "-") return Math.round((base - 0.3) * 10) / 10;
      return base;
    }
    // Credits used for a row with none set: the middle of the credits that are set, or 1
    function typical(crs){
      const v = crs.filter(x => num(x) && Number(x) > 0).map(Number).sort((a, b) => a - b), k = v.length;
      return !k ? 1 : k % 2 ? v[(k - 1) / 2] : (v[k / 2 - 1] + v[k / 2]) / 2;
    }
    // rows: [{v, cr}] -> the credit-weighted average of v. 0 credits leaves a row out; no credits counts as `def`.
    function avg(rows, def){
      let w = 0, s = 0;
      rows.forEach(r => { if (!num(r.v)) return; const cw = num(r.cr) ? Number(r.cr) : def == null ? 1 : def; if (!(cw > 0)) return; w += cw; s += cw * Number(r.v); });
      return w > 0 ? s / w : null;
    }
    return {norm, active, finalWith, current, need, points, typical, avg, CATS};
  })();
  /*GRULES-END*/

  /*GCURVE-START*/
  // Curves. Uses no app state, so tests can load it alone. Raw marks stay as they were entered: a curve is a layer on top of them.
  //  - a mark's curve (on t.mark.curve): {k: "to", v} the curved score the instructor posted, in the mark's own units ("62/100,
  //    curved to 71"); {k: "add", v} points added to everyone; {k: "top", v} the top score in the class, which becomes full marks
  //  - a course's curve (on c.grading.curve): {k: "add", n} points added to the final grade; {k: "cut", n} every letter cutoff and
  //    the pass mark n points lower; {k: "mean", to, avg} curved so the class average lands on `to` (avg: the class average so far,
  //    typed in when the school site doesn't share one). A "mean" curve is only an estimate: it's shown in the projection, and
  //    counts in the grade only once the student turns it into points ("add").
  const GCURVE = (() => {
    const num = v => v != null && v !== "" && isFinite(Number(v));
    const rd = v => Math.round(v * 1e4) / 1e4;
    function normMark(cv){
      if (!cv || typeof cv !== "object" || !num(cv.v)) return null;
      const k = cv.k, v = Number(cv.v);
      if (k === "to" && v >= 0) return {k, v: rd(v)};
      if (k === "add" && v > 0 && v <= 100) return {k, v: rd(v)};
      if (k === "top" && v > 0) return {k, v: rd(v)};
      return null;
    }
    // the mark's score after its curve (in its own units), or null when it has none that applies
    function got(m){
      const cv = m && normMark(m.curve); if (!cv || !(Number(m.outOf) > 0) || !num(m.got) || m.pf || m.ex) return null;
      const g = Number(m.got), out = Number(m.outOf);
      const v = cv.k === "to" ? cv.v : cv.k === "add" ? g + cv.v : cv.v >= g ? g / cv.v * out : g;
      // a curve never lowers a mark, and stops at 150% (as a typed mark does)
      return rd(Math.min(out * 1.5, Math.max(g, v)));
    }
    // "62/100 curved to 71", "62/100, curve +8", "62/100 +8 curve", "31/50 top score 44" -> {rest: "62/100", curve} or null
    function split(s){
      s = String(s == null ? "" : s).trim();
      let m = s.match(/^(.*?\S)\s*[,;]?\s*(?:curved?\s*(?:to|=|:)|curved?\s*(?:->|→)|->|→)\s*(\d+(?:\.\d+)?)\s*%?$/i);
      if (m) return {rest: m[1], curve: {k: "to", v: Number(m[2])}};
      m = s.match(/^(.*?\S)\s*[,;]?\s*(?:curved?\s*(?:by\s*)?\+?\s*(\d+(?:\.\d+)?)|\+\s*(\d+(?:\.\d+)?)\s*(?:pts?|points?)?\s*curve(?:d)?)\s*(?:pts?|points?)?$/i);
      if (m) return {rest: m[1], curve: {k: "add", v: Number(m[2] || m[3])}};
      m = s.match(/^(.*?\S)\s*[,;]?\s*(?:curved?\s*(?:to\s*)?(?:the\s*)?)?(?:top|high(?:est)?|max(?:imum)?)\s*(?:score|mark)?\s*(?:in\s*(?:the\s*)?class)?\s*(?:of|=|:|was)?\s*(\d+(?:\.\d+)?)$/i);
      if (m && /\d/.test(m[1])) return {rest: m[1], curve: {k: "top", v: Number(m[2])}};
      return null;
    }
    function norm(cv){
      if (!cv || typeof cv !== "object") return null;
      const src = cv.src === "syllabus" ? "syllabus" : "user";
      if ((cv.k === "add" || cv.k === "cut") && num(cv.n) && Number(cv.n) > 0 && Number(cv.n) <= 50) return {k: cv.k, n: rd(Number(cv.n)), src};
      if (cv.k === "mean" && num(cv.to) && Number(cv.to) > 0 && Number(cv.to) <= 100) return {k: "mean", to: rd(Number(cv.to)), avg: num(cv.avg) && Number(cv.avg) > 0 && Number(cv.avg) <= 100 ? rd(Number(cv.avg)) : null, src};
      return null;
    }
    // a letter scale with a "cut" curve: every cutoff above 0 lowered by n (never below 0)
    const scaleWith = (scale, cv) => cv && cv.k === "cut" ? scale.map(x => [x[0], Number(x[1]) > 0 ? Math.max(0, rd(Number(x[1]) - cv.n)) : Number(x[1])]) : scale;
    const passWith = (pass, cv) => cv && cv.k === "cut" && pass > 0 ? Math.max(0, rd(pass - cv.n)) : pass;
    // points the curve adds to the final grade for sure
    const sure = cv => cv && cv.k === "add" ? cv.n : 0;
    // The class average so far: from the school site's class means on marked work (weighted like the grade), else the one typed in
    // means: [{w, mean (percent)}]. -> {avg, from: "school"|"typed"} or null
    function classAvg(cv, means){
      const ok = (means || []).filter(x => num(x.w) && x.w > 0 && num(x.mean));
      if (ok.length) { const W = ok.reduce((a, x) => a + x.w, 0); return {avg: rd(ok.reduce((a, x) => a + x.w * x.mean, 0) / W), from: "school", n: ok.length}; }
      return cv && cv.avg != null ? {avg: cv.avg, from: "typed", n: 0} : null;
    }
    // A "mean" curve's estimated points: what lifts the class average to its target (none when the class is already there)
    function estimate(cv, means){
      if (!cv || cv.k !== "mean") return null;
      const a = classAvg(cv, means); if (!a) return null;
      return Object.assign({pts: rd(Math.max(0, cv.to - a.avg))}, a);
    }
    return {normMark, got, split, norm, scaleWith, passWith, sure, classAvg, estimate};
  })();
  /*GCURVE-END*/

  /* Grade math */
  const rulesOf = c => GRULES.norm(c && c.grading && c.grading.rules);
  // pretend: {taskId: percent} for unmarked items (What If)
  // When a course's classes end: its last due date, exam or class (a weekly class with no end date means it's still running).
  // A grade only counts as final two weeks after that, or once the course is put away in a past term.
  const FINAL_AFTER = 14;
  function classesEnd(c){
    let last = "";
    const see = d => { if (isDate(d) && d > last) last = d; };
    allTasks().forEach(t => { if (t.courseId === c.id) { see(t.due); see(t.start); } });
    for (const e of eventsArr()) {
      if (e.courseId !== c.id) continue;
      if (e.repeat && e.repeat.days) { if (!isDate(e.repeat.until)) return null; see(e.repeat.until); } else { see(e.date); see(e.endDate); }
    }
    return last || null;
  }
  // Weekly classes stored on the course (its Class Times), not office hours
  const meetsWeekly = c => Array.isArray(c.meetings) && c.meetings.some(m => m && Array.isArray(m.days) && m.days.length && !/office/i.test(m.kind || ""));
  // Classes are over after the Last Class date when it's set. Without one, a course with weekly classes uses the same end-of-term
  // guess Today's Plan uses, so two essays marked a month before the term ends aren't taken as the final grade.
  function classesOver(c){
    if (c.archived) return true;
    let end = classesEnd(c);
    if (!end) return false;
    const cd = c.classDates || {};
    if (isDate(cd.until)) { if (cd.until > end) end = cd.until; }
    else if (meetsWeekly(c)) {
      const e = window.SBCLS && SBCLS.endOf ? SBCLS.endOf(c) : null;
      if (!e || !isDate(e.until)) return false;
      if (e.until > end) end = e.until;
    }
    return addDays(end, FINAL_AFTER) <= todayISO();
  }
  /* A points course. When none of a course's weights came from the school or from you, and the only ones it has were worked out
     from points (estimated), those were worked out from the school site's Grades page alone: marked work found elsewhere (a quiz's
     submission page, an exam) had no share, and the rest split 100% among themselves (one assignment "worth 100%" beside a marked
     exam). Such a course is graded by points instead: every item whose points are known shares the course by its points, marked
     or not, so the marks counted are all the marks, and each share is labelled as worked out from points. */
  const LMS_F = ["bs", "cv", "bb", "md", "sg", "gc"];
  const ptsOf = t => { const L = lmsOf(t), o = L && Number(L.outOf); if (o > 0) return o; const m = t.mark; return m && LMS_F.includes(m.src) && Number(m.outOf) > 0 ? Number(m.outOf) : 0; };
  // Shares worked out here, not typed on the task: task id -> {w (% of the course), how: "pts" (by points), "cat" (its category's
  // weight, shared), "unw" (an unweighted average of marks)}. Filled by courseGrade.
  let EFFW = new Map();
  const howOf = t => (EFFW.get(t.id) || {}).how || "";
  const inPts = t => howOf(t) === "pts";
  // Extra credit (t.xc, set by you): its weight is what it can add on top of 100%, not a share of the course
  const isXc = t => !!t && t.xc === true && hasWeight(t);
  const wOf = t => EFFW.has(t.id) ? EFFW.get(t.id).w : hasWeight(t) ? Number(t.weight) : null;
  function pointsShares(c){
    const all = tasksBy("courseId", c.id).filter(t => !t.prepFor && !isXc(t));
    if (all.some(t => hasWeight(t) && !weightGuessed(t))) return null;
    const pts = all.filter(t => ptsOf(t) > 0 && !bonusItem(t) && !excused(t));
    if (!pts.length || !(all.some(weightGuessed) || pts.length >= 3)) return null;
    const sum = pts.reduce((s, t) => s + ptsOf(t), 0);
    return sum > 0 ? new Map(pts.map(t => [t.id, Math.round(ptsOf(t) / sum * 10000) / 100])) : null;
  }
  /* Category weights, from Grade Settings (filled in from the syllabus): "Quizzes 20%" is shared by every quiz in the course,
     equally or by points, as they're added. "Final" is the final exam alone; with it set, "Exam" means the other exams. */
  const CAT_KEYS = GRULES.CATS.concat("Final");
  function catsOf(c){
    const a = c && c.grading && Array.isArray(c.grading.cats) ? c.grading.cats : [], seen = new Set();
    return a.map(x => ({cat: String((x && x.cat) || ""), w: Number(x && x.w), by: x && x.by === "pts" ? "pts" : "eq"}))
      .filter(x => CAT_KEYS.includes(x.cat) && x.w > 0 && x.w <= 100 && !seen.has(x.cat) && seen.add(x.cat));
  }
  const isFinal = t => t.type === "Exam" && /\bfinal\b/i.test(t.title || "");
  const catKey = (t, cats) => isFinal(t) && cats.some(k => k.cat === "Final") ? "Final" : cats.some(k => k.cat === t.type) ? t.type : "";
  const itemPts = t => ptsOf(t) || (t.mark && !t.mark.letter && !t.mark.pf && Number(t.mark.outOf) > 0 ? Number(t.mark.outOf) : 0);
  function catShares(cats, mine){
    const m = new Map();
    cats.forEach(k => {
      const its = mine.filter(t => !excused(t) && catKey(t, cats) === k.cat); if (!its.length) return;
      const byPts = k.by === "pts" && its.every(t => itemPts(t) > 0), part = t => byPts ? itemPts(t) : 1, tot = its.reduce((s, t) => s + part(t), 0);
      its.forEach(t => m.set(t.id, {w: k.w * part(t) / tot, how: "cat", cat: k.cat}));
    });
    return m;
  }
  /* A task's share of its category for planning. The grade splits a category over the items entered so far, which is right for
     the marks you have; but when work is added as it's announced ("Unit 4 Test" with the rest of the term's tests still to come),
     that split makes each item look far bigger than it is ("40% of your grade" for one of four tests). So a category that is a
     series (two or more items alike, or numbered past 1) is split over the items it should have by the end of the term: those
     entered so far, scaled by how much of the term their due dates cover. Needs the term's dates (Last Class set on a course).
     Final, points-split and one-off categories keep the grade's own split, and so does a category with work from the school
     site (its list is the site's, so the split is exact). {w, est} or null. */
  function termDates(c){
    const ok = d => d && isDate(d.from) && isDate(d.until) && d.until > d.from;
    if (ok(c.classDates)) return c.classDates;
    return coursesArr().map(x => x.classDates).find(ok) || null;
  }
  function expectedCount(its, term, today, oneCatW){
    const n = its.length;
    if (!n || !term || today > term.until) return n;
    // a number in the title, also run into a word ("Quiz wk2", "HW 2b", "Lab #3"): a numbered item, even number 1, is one of a
    // series still to come ("Lab Report 1" says a Lab Report 2 is coming)
    const keys = {}, nums = its.map(t => { const m = /(?:^|\D)(\d{1,2})(?!\d)/.exec(String(t.title || "")); return m ? Number(m[1]) : 0; });
    its.forEach(t => { const k = seriesKey(t); if (k.length >= 3) keys[k] = (keys[k] || 0) + 1; });
    // (and work that comes again and again by its nature: labs and quizzes, homework, worksheets, journals, responses, readings
    // and discussions, even named by topic, as in "Lab Report: Stoichiometry")
    const recurs = t => t.type === "Lab" || t.type === "Quiz" || /\b(labs?|quiz(zes)?|homework|hw|worksheets?|workbook|journal|responses?|reflections?|problem\s*sets?|p-?sets?|discussions?|readings?|reading\s+notes|vocab)\b/i.test(String(t.title || ""));
    const last = its.reduce((m, t) => isDate(t.due) && t.due > m ? t.due : m, "");
    const len = dayDiff(term.from, term.until), covered = last ? Math.max(14, dayDiff(term.from, last)) : 0;
    if (!Object.values(keys).some(v => v >= 2) && !nums.some(x => x >= 1) && !its.some(recurs)) {
      // A lone piece of work in a big category, due before the term is well under way, is likely the first of the category's
      // items, not all of it: an English course's "Projects 50%" with only the first essay entered in week 7 (a 12.5% essay
      // shown as 50% took the evenings before tests from a student's study). Counted as one of two, and shown as an estimate.
      // A test, or work due late in the term, is taken as the whole category, as a final project usually is.
      const t = its[0];
      return n === 1 && last && oneCatW >= 20 && !MILESTONE(t.type) && !/\b(midterm|mid-term|final)\b/i.test(String(t.title || "")) && covered < len * 0.6 ? 2 : n;
    }
    if (!last) return n;
    return covered >= len * 0.85 ? n : Math.max(n, Math.min(n * 4, Math.round(n * len / covered)));
  }
  function catPlan(t){
    try {
      const c = t && t.courseId && !t.prepFor ? courseOf(t.courseId) : null, cats = c ? catsOf(c) : [];
      if (!cats.length) return null;
      gradeShare(t);
      const e = EFFW.get(t.id); if (!e || e.how !== "cat") return null;
      const k = cats.find(x => x.cat === e.cat);
      if (!k || k.by === "pts" || e.cat === "Final") return {w: e.w, est: false};
      const its = tasksBy("courseId", c.id).filter(x => !x.prepFor && !isXc(x) && !excused(x) && catKey(x, cats) === e.cat);
      // Work that comes from the school site is the site's own list (and weights): it's exact, never an estimate
      if (lmsOf(t) || its.some(x => lmsOf(x))) return {w: e.w, est: false};
      const n = its.length, exp = expectedCount(its, termDates(c), todayISO(), Number(k.w) || 0);
      return exp > n ? {w: e.w * n / exp, est: true, n: exp} : {w: e.w, est: false};
    } catch (err) { return null; }
  }
  // a points course says so once, above its marks, instead of counting "estimated weights"
  // Weights over 100%: said in the warning style, with the question that usually explains it (extra credit)
  const overNote = gr => gr.wAll > 100.5 ? `<div class="w-est-note gr-over-note" role="note"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5v.5"/></svg><span><b>Weights add up to ${fmtW(gr.wAll)}.</b> A course is out of 100%, so for now each item is scaled down to fit. Is some of it extra credit? <span class="gr-over-acts"><button type="button" class="btn small" data-act="g-xc" data-id="${esc(gr.c.id)}">Yes, Some Is Extra Credit</button><button type="button" class="btn small" data-act="${gr.cats.length ? "g-course-set" : "g-xc-fix"}" data-id="${esc(gr.c.id)}">No, Fix the Weights</button></span></span></div>` : "";
  const ptsNote = gr => overNote(gr) + (gr.rest ? restNote(gr) : "") + (gr.unw ? unwNote(gr) : gr.pts ? `<div class="w-est-note" role="note"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5v.5"/></svg><span><b>Graded by points.</b> Your school site doesn't show weights for this course, so each item counts by its share of all the points (${gr.ts.length} ${gr.ts.length === 1 ? "item" : "items"} with points so far). If your syllabus gives weights, tap an item to type in the real one.</span></div>` : weightGuessNote(gr.ts));
  const unwNote = gr => `<div class="w-est-note gr-unw-note" role="note"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5v.5"/></svg><span><b>Unweighted average.</b> Nothing in this course has a grade weight yet, so ${gr.unw === 1 ? "your one mark counts" : `each of your ${gr.unw} marks counts`} the same. Add the weights from your course outline (in Grade Settings, or on each task) to make it exact. <button type="button" class="link-btn" data-act="g-course-set" data-id="${esc(gr.c.id)}">Add Weights</button></span></div>`;
  // Items like each other in a series: "Response paper 3" and "Response Paper #4" are both "response paper"
  const seriesKey = t => String(t.title || "").toLowerCase().replace(/[#№]|\b(no|part|week|wk)\b\.?/g, " ").replace(/\d+|[^a-z]+/g, " ").replace(/\s+/g, " ").trim();
  // The unweighted items of a course weighted item by item, and the weight they share: {its, w}
  function restOf(mine, share, cats, unw){
    const none = {its: [], w: 0};
    if (share || cats.length || unw.length || !mine.some(t => hasWeight(t) && !excused(t))) return none;
    const free = t => !hasWeight(t) && !excused(t) && !bonusItem(t);
    const marked = mine.filter(t => free(t) && markPct(t) != null); if (!marked.length) return none;
    const w = 100 - mine.filter(hasWeight).reduce((s, t) => s + Number(t.weight), 0);
    if (w <= 0.5) return none;
    const keys = new Set(marked.map(seriesKey).filter(k => k.length >= 3));
    const its = mine.filter(t => free(t) && (markPct(t) != null || (keys.has(seriesKey(t)) && !t.archivedTerm)));
    return {its, w};
  }
  // Items with no weight of their own in a course weighted item by item: said once, above the marks, with how they're counted
  const restNote = gr => `<div class="w-est-note gr-rest-note" role="note"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5v.5"/></svg><span><b>${gr.rest === 1 ? "1 item has" : gr.rest + " items have"} no weight of ${gr.rest === 1 ? "its" : "their"} own.</b> Your other weights add up to ${fmtW(100 - gr.restW)}, so ${gr.rest === 1 ? "it counts for" : "they share"} the ${fmtW(gr.restW)} left${gr.rest === 1 ? "" : `, ${fmtW(gr.restW / gr.rest)} each`}. Tap an item to type in its real weight.</span></div>`;
  // The parts of a course's grade that are the same for every day and pretend mark it's worked out for: its rules, its items and
  // what each one counts for (EFFW). While a page is drawn they're found once per course (the grade trend asks for the grade
  // after each mark in turn)
  function gradeBase(c){
    const g = gradingOf(c), R = rulesOf(c), cats = catsOf(c);
    const all = tasksBy("courseId", c.id), all0 = all.filter(t => !t.prepFor), xcs = all0.filter(t => isXc(t) && !excused(t)), mine = all0.filter(t => !isXc(t));
    all.forEach(t => EFFW.delete(t.id));
    const share = cats.length ? null : pointsShares(c);
    if (share) share.forEach((w, id) => EFFW.set(id, {w, how: "pts"}));
    if (cats.length) catShares(cats, mine).forEach((v, id) => EFFW.set(id, v));
    // Marks in a course with no weights anywhere: an unweighted average, each mark the same, until weights are added
    const unw = !share && !cats.length && !mine.some(hasWeight) ? mine.filter(t => !excused(t) && markPct(t) != null) : [];
    unw.forEach(t => EFFW.set(t.id, {w: 100 / unw.length, how: "unw"}));
    // Weights on some items but not all (each item weighted on its own, and a few quick-added with none, like "Response paper 3"):
    // the part of 100% the weights leave unlisted is what those items must make up between them, so the marked ones share it
    // equally, with any unmarked items of the same series ("Response paper 4"). When the weights already fill 100% there's no
    // share left to give, so those marks stay listed but not counted until they have a weight.
    const rest = restOf(mine, share, cats, unw);
    rest.its.forEach(t => EFFW.set(t.id, {w: rest.w / rest.its.length, how: "rest", of: rest.w}));
    const eff = all.map(t => [t.id, EFFW.get(t.id)]);
    return {key: {}, eff, g, R, cats, xcs, mine, share, unw, rest, ts: mine.filter(t => !excused(t) && wOf(t) != null)};
  }
  // (what each item counts for is put back if the course was worked out with other rules in between)
  const EFF_AT = new Map();
  function baseOf(c){
    const b = memoFor("gradeBase", c, () => { const x = gradeBase(c); EFF_AT.set(c.id, x.key); return x; });
    if (EFF_AT.get(c.id) !== b.key) { EFF_AT.set(c.id, b.key); b.eff.forEach(([id, e]) => { if (e) EFFW.set(id, e); else EFFW.delete(id); }); }
    return b;
  }
  // (the grade itself, as asked for most, is kept too: each caller gets its own copy, as some add to it)
  const GR_LISTS = ["xc", "dropped", "items", "ts", "loose", "marked", "open", "missed", "exc", "cats", "late3"];
  function courseGrade(c, asOf, pretend){
    const b = baseOf(c);
    if (asOf || pretend) return gradeOf(c, b, asOf, pretend);
    const o = Object.assign({}, memoFor("grade", c, () => gradeOf(c, b)));
    GR_LISTS.forEach(k => { if (Array.isArray(o[k])) o[k] = o[k].slice(); });
    return o;
  }
  function gradeOf(c, b, asOf, pretend){
    const {g, R, cats, xcs, mine, share, unw, rest} = b, ts = b.ts.slice();
    // excused work with its own weight: the course is graded out of what's left
    const wExc = share || unw.length ? 0 : mine.filter(t => excused(t) && hasWeight(t) && !(cats.length && catKey(t, cats))).reduce((s, t) => s + Number(t.weight), 0);
    // pretend marks (What If) go on unmarked work, or over a mark you have
    const pctOf = t => { if (pretend && isNum(pretend[t.id])) return Number(pretend[t.id]); const p = markPct(t); return p != null && (!(asOf instanceof Set) || asOf.has(t.id)) ? p : null; };
    const pm = new Map(ts.map(t => [t.id, pctOf(t)]));
    const marked = ts.filter(t => pm.get(t.id) != null);
    // work that can't be handed in any more counts as 0 in what you can still get (not in a look back at an earlier day)
    const missed = asOf instanceof Set ? [] : ts.filter(t => pm.get(t.id) == null && closed(t)), zs = new Set(missed.map(t => t.id));
    const open = ts.filter(t => pm.get(t.id) == null && !zs.has(t.id));
    // Overdue, not handed in and no mark, more than 3 days past due (not an exam or quiz: those are sat, and the mark is just slow):
    // the current grade leaves it out, as it does missed work, so it can read far better than the course really is
    const late3 = asOf instanceof Set || (pretend && typeof pretend === "object" && !Array.isArray(pretend)) ? [] : open.filter(t => t.status !== "done" && t.type !== "Exam" && t.type !== "Quiz" && isDate(t.due) && t.due < addDays(todayISO(), -3));
    const wMarked = marked.reduce((s, t) => s + wOf(t), 0), wZ = missed.reduce((s, t) => s + wOf(t), 0);
    const earned = marked.reduce((s, t) => s + wOf(t) * pm.get(t.id) / 100, 0);
    const wAll = ts.reduce((s, t) => s + wOf(t), 0);
    const D = Math.max(1e-6, Math.max(100, wAll + wExc) - wExc);
    const remaining = Math.max(0, D - wMarked - wZ), unlisted = Math.max(0, 100 - wAll - wExc);
    const items = ts.map(t => ({id: t.id, w: wOf(t), cat: t.type, fin: /\bfinal\b/i.test(t.title || ""), pct: pm.get(t.id), z: zs.has(t.id)}));
    if (unlisted > 0.001) items.push({id: "", w: unlisted, cat: "", fin: false, pct: null});
    // extra credit counts like the course's bonus: what's earned is added to the grade, what's still open can still be earned
    const xcGot = xcs.reduce((s, t) => { const p = pctOf(t); return s + (p != null ? Number(t.weight) * p / 100 : 0); }, 0);
    const xcOpen = xcs.filter(t => pctOf(t) == null && !(asOf instanceof Set) && !closed(t)).reduce((s, t) => s + Number(t.weight), 0);
    const RU = xcs.length ? Object.assign({}, R, {bonus: {pts: R.bonus.pts + xcGot + xcOpen, got: R.bonus.got + xcGot, src: R.bonus.src}}) : R;
    const ruled = GRULES.active(items, RU), cu = GRULES.current(items, RU);
    let current, minFinal, maxFinal, need, projected;
    if (!ruled) {
      current = wMarked > 0 ? earned / wMarked * 100 : null;
      minFinal = earned / D * 100; maxFinal = (earned + remaining) / D * 100;
      need = target => remaining > 0.01 ? (target * D / 100 - earned) / remaining * 100 : null;
      projected = current == null ? null : remaining > 0.01 ? (earned + current / 100 * remaining) / D * 100 : minFinal;
    } else {
      // bonus you've already earned is part of your grade now, as it is of the final
      current = cu.pct == null ? null : cu.pct + RU.bonus.got;
      minFinal = GRULES.finalWith(items, RU, D, 0); maxFinal = GRULES.finalWith(items, RU, D, 100) + RU.bonus.pts - RU.bonus.got;
      need = target => remaining > 0.01 ? GRULES.need(items, RU, D, target) : null;
      projected = cu.pct == null ? null : remaining > 0.01 ? GRULES.finalWith(items, RU, D, cu.pct) : minFinal;
    }
    // the grade counting missed and long-overdue work as 0 (only when there's some, and marks to compare with)
    const wL3 = late3.reduce((s, t) => s + wOf(t), 0);
    const withZeros = !ruled && wMarked > 0 && (wZ + wL3) > 0.01 ? earned / (wMarked + wZ + wL3) * 100 : null;
    const loose = mine.filter(t => wOf(t) == null && !excused(t) && markPct(t) != null);
    const gr = {c, g, R, RU, xc: xcs, xcGot, xcOpen, ruled, dropped: cu.out, ew: cu.ew, pm, items, ts, loose, marked, open, missed, exc: mine.filter(excused), wExc, cats, pts: !!share, unw: unw.length, rest: rest.its.length, restW: rest.w,
      wMarked: wMarked / D * 100, earned, wAll, D, remaining: remaining / D * 100, wMissed: wZ / D * 100, late3, wLate3: wL3 / D * 100, withZeros, unlisted, current, base: cu.pct, minFinal, maxFinal, projected, need, done: remaining <= 0.01,
      finish: fill => GRULES.finalWith(items, RU, D, fill)};
    // an unweighted average says where you are, not what's left: there's no total to finish
    if (gr.unw) Object.assign(gr, {done: false, need: () => null, projected: null, remaining: 0, minFinal: 0, maxFinal: 100});
    curveOn(gr);
    // every listed item marked isn't a final grade: more can still be added until classes are over
    gr.final = gr.done && classesOver(c);
    gr.must = mustOf(gr);
    gr.risk = riskOf(gr);
    return gr;
  }
  // A course curve on the grade: points added to the final grade move every number the same way (the current grade, the range,
  // the projection), and "what you need" for a target is what you need for the target less those points. A "mean" curve is an
  // estimate from the class average: it's kept apart (gr.curveEst) and only shown with the projection.
  function curveOn(gr){
    const cv = gr.g.curve, A = GCURVE.sure(cv);
    gr.curve = cv; gr.curveAdd = A; gr.rawCurrent = gr.current;
    if (A > 0) {
      const sh = v => v == null ? v : v + A, need0 = gr.need, fin0 = gr.finish;
      Object.assign(gr, {current: sh(gr.current), projected: sh(gr.projected), withZeros: sh(gr.withZeros), need: t => need0(t - A), finish: f => fin0(f) + A});
      if (!gr.unw) Object.assign(gr, {minFinal: gr.minFinal + A, maxFinal: gr.maxFinal + A});
    }
    gr.curveEst = null;
    if (cv && cv.k === "mean") {
      const means = gr.marked.map(t => { const v = vsClass(t); return v ? {w: wOf(t), mean: v.cls} : null; }).filter(Boolean);
      gr.curveEst = GCURVE.estimate(cv, means);
    }
  }
  /* How much of its course a task counts for: its share of a category weight (Grade Settings, "Quizzes 20%") when its course
     has one for its type, otherwise its own weight. 0 when it has neither. Used outside the grade itself (the mark sheet, Today's
     Plan, Rough Week Rescue), so work weighted by category counts there as it does on the Grades page. */
  let SHARE_AT = null;
  function gradeShare(t){
    if (!t) return 0;
    const c = t.courseId && !t.prepFor ? courseOf(t.courseId) : null;
    if (c && catsOf(c).length) {
      if (!SHARE_AT || SHARE_AT.st !== state || SHARE_AT.at !== state.updated) SHARE_AT = {st: state, at: state.updated, done: new Set()};
      if (!SHARE_AT.done.has(c.id)) { courseGrade(c); SHARE_AT.done.add(c.id); }
      const e = EFFW.get(t.id); if (e && e.how === "cat") return e.w;
    }
    return hasWeight(t) ? Number(t.weight) : 0;
  }
  const shareCat = t => { const e = gradeShare(t) > 0 && EFFW.get(t.id); return e && e.how === "cat" ? e.cat : ""; };
  /* "Must pass" parts (Grade Settings): an average on one type of work, or the final exam alone, that has to reach its own minimum.
     avg: on what's marked; need: the average still needed on the rest of that part (0 once it's safe, over 100 out of reach). */
  const mustName = cat => cat === "Final" ? "Final Exam" : typePl(cat);
  function mustOf(gr){
    const sum = (a, f) => a.reduce((s, t) => s + f(t), 0);
    return gr.R.must.map(m => {
      const its = gr.ts.filter(t => m.cat === "Final" ? isFinal(t) : t.type === m.cat && !(m.cat === "Exam" && gr.R.must.some(x => x.cat === "Final") && isFinal(t)));
      if (!its.length) return null;
      const mk = its.filter(t => gr.pm.get(t.id) != null), z = its.filter(t => gr.missed.includes(t)), left = its.filter(t => gr.pm.get(t.id) == null && !gr.missed.includes(t));
      const wm = sum(mk, wOf), wl = sum(left, wOf), wz = sum(z, wOf), em = sum(mk, t => wOf(t) * gr.pm.get(t.id));
      const avg = wm > 0 ? em / wm : null, tot = wm + wl + wz;
      const need = wl > 0 ? Math.max(0, (m.min * tot - em) / wl) : null;
      const fail = wl > 0 ? need > 100 : wm + wz > 0 && em / tot < m.min - 1e-9;
      return {cat: m.cat, min: m.min, name: mustName(m.cat), avg, need, left: wl, fail, under: avg != null && avg < m.min - 1e-9};
    }).filter(Boolean);
  }
  // "Lowest 2 quizzes dropped, up to 3% bonus (1% earned)"
  const CAT_PL = {Assignment: ["assignment", "assignments"], Exam: ["midterm or test", "midterms or tests"], Quiz: ["quiz", "quizzes"], Reading: ["reading", "readings"], Project: ["project", "projects"], Lab: ["lab", "labs"], Other: ["other item", "other items"]};
  function rulesText(R){
    const out = R.drops.map(d => `lowest ${d.n === 1 ? CAT_PL[d.cat][0] : d.n + " " + CAT_PL[d.cat][1]} dropped`);
    if (R.bonus.pts > 0) out.push(R.bonus.got > 0 ? (R.bonus.got >= R.bonus.pts ? `${fmtW(R.bonus.got)} bonus earned` : `up to ${fmtW(R.bonus.pts)} bonus (${fmtW(R.bonus.got)} earned)`) : `up to ${fmtW(R.bonus.pts)} bonus`);
    const s = out.join(", ");
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
  }
  function riskOf(gr){
    // a part you must pass on its own (like the exams) can put the course at risk while the overall grade is fine
    const mr = (gr.must || []).some(m => m.fail) ? "out" : (gr.must || []).some(m => m.under || m.need > 80) ? "risk" : null;
    const worse = r => mr === "out" || (mr === "risk" && r !== "out") ? mr : r;
    if (!(gr.marked.length || (gr.missed || []).length) || gr.done) return gr.done ? worse(null) : null;
    const np = gr.need(gr.g.pass), cur = gr.current;
    if (np == null || np <= 0) return worse(null);
    if (np > 100) return "out";
    if (np >= 80 || (cur != null && cur < gr.g.pass)) return worse("risk");
    if (np >= 70 || (cur != null && cur < gr.g.pass + 5)) return worse("watch");
    return worse(null);
  }
  const grades = () => coursesArr().map(courseGrade);
  // Handed in and still without a mark: every counted item of each course (as its grade counts it, so the counts match), oldest
  // first, including work finished more than two weeks ago that the board has tidied away: that's the one most worth asking about
  const waitingOf = all => all.flatMap(gr => gr.open.filter(t => t.status === "done" && !t.archivedTerm && !excused(t))).sort((a, b) => doneTime(a) - doneTime(b));
  const waitAgo = t => { const d = Math.max(0, Math.floor((Date.now() - doneTime(t)) / 864e5)); return d === 0 ? "handed in today" : d === 1 ? "handed in yesterday" : `handed in ${d} days ago`; };
  // The letter a course has now, its lowest percent, and what the rest needs to keep it
  function holdOf(gr){
    if (gr.current == null) return null;
    const l = letterOf(gr.current, gr.g.scale), th = l ? Number((gr.g.scale.find(x => x[0] === l) || [])[1]) : NaN;
    if (!l || !isNum(th) || th <= 0) return null;
    return {l, th, n: gr.done ? null : gr.need(th)};
  }
  const inDanger = gr => gr.risk === "risk" || gr.risk === "watch" || gr.risk === "out";
  // Every mark in a course at 0%: almost always marks that weren't entered (or a school site sending ungraded work as 0), not real zeros
  const zeroed = gr => !!gr && gr.marked.length > 0 && gr.marked.every(t => markPct(t) === 0);
  const ZERO_TXT = "Every mark here is 0%. That usually means the marks aren't in yet or came over from your school site as 0, so check them.";
  // A course falling short of its goal: under it now, or needing better than its average so far on the rest (still reachable)
  function goalShort(gr){
    const goal = gr.g.goal;
    if (goal == null || gr.current == null || gr.done || inDanger(gr)) return null;
    const ng = gr.need(goal);
    if (ng == null || ng <= 0 || ng > 100) return null;
    const under = goal - gr.current, gap = Math.max(under, ng - gr.current);
    return gap > 0.5 ? {ng, under, gap} : null;
  }

  /* Mark entry: quick sheet */
  // The mark box without its late penalty, and the penalty on its own (for the sheet's two boxes)
  const baseInput = m => m && isNum(m.before) && m.pen ? markInput0(Object.assign({}, m, {got: m.before, before: null, pen: null, curve: null})) : markInput0(m && Object.assign({}, m, {curve: null}));
  // "10%", "10% late", "2", "2 points": a late penalty as typed, or "" when there's none (undefined when it can't be read)
  const penIn = s => { s = String(s || "").trim().replace(/,/g, "."); if (!s) return ""; const m = s.match(/^-?\s*(\d+(?:\.\d+)?)\s*(%|pts?|points?)?\s*(?:late)?$/i); return m && Number(m[1]) > 0 ? m[1] + (m[2] === "%" ? "%" : "") : m ? "" : undefined; };
  // The penalty per day (%) a percent late penalty works out to: the days late from the due time to when it was handed in (at least 1)
  function latePerDay(t, v){
    if (!v || !v.pen || !v.pen.pct || !(v.pen.v > 0)) return null;
    const due = t.due ? new Date(t.due + "T" + (t.time || "23:59")).getTime() : 0, at = Number(t.doneAt) || Date.now();
    const days = due && at > due ? Math.max(1, Math.ceil((at - due) / 864e5)) : 1;
    return Math.round(v.pen.v / days * 10) / 10;
  }
  // What late penalties have cost in a course (the average per day of its marks' penalties), for tasks with none of their own
  let LPEN = null;
  function latePenFor(cid){
    if (!cid) return null;
    if (!LPEN || LPEN.st !== state || LPEN.at !== state.updated) {
      const by = {};
      allTasks().forEach(t => { const m = t.mark; if (m && m.pen && m.pen.pct && hasLatePen(t)) (by[t.courseId] = by[t.courseId] || []).push(Number(t.latePen)); });
      LPEN = {st: state, at: state.updated, by};
    }
    const a = LPEN.by[cid]; return a && a.length ? Math.min(1, a.reduce((s, x) => s + x, 0) / a.length / 100) : null;
  }
  function markSheet(id, back){
    const t = state.tasks[id]; if (!t) return;
    const c = courseOf(t.courseId), g = gradingOf(c), sc = gradingOf(c, true).scale;
    const pen0 = t.mark && t.mark.pen ? penTxt(t.mark.pen) : "", cv0 = t.mark ? GCURVE.normMark(t.mark.curve) : null;
    // Work with no weight, in a course that doesn't give it one by its type: what it's worth is asked right here (optional)
    const askW = !!c && !hasWeight(t) && !shareCat(t) && !isXc(t) && !t.prepFor && !bonusItem(t);
    openSheet(`<form class="sheet">${head(t.mark ? "Edit Your Mark" : "Add Your Mark")}
      <div class="sheet-body">
        <p style="margin:0"><b>${esc(t.title)}</b>${c ? ` <span class="tag">${esc(courseLabel(c))}</span>` : ""}<br><span class="mini">${shareCat(t) ? `Worth ${fmtW(gradeShare(t))} of your course grade${shareCat(t) === "Final" ? "" : ` (a share of ${esc(typePl(shareCat(t)))})`}.` : hasWeight(t) ? (weightGuessed(t) ? `<span class="w-est">Worth about ${fmtW(Number(t.weight))} of your course grade (estimated).</span> ${esc(WEIGHT_GUESS_TIP)}` : `Worth ${fmtW(Number(t.weight))} of your course grade.`) : askW ? "No grade weight yet. Add what it's worth if you know it, or leave it blank." : "This task has no grade weight yet, so the mark is saved but won't count toward the course grade."}</span></p>
        <label class="f"><span class="lh">Your Mark <span class="hint">a score like 43/50, a percent like 86%, or a letter like B+</span></span><input type="text" id="gmIn" autocomplete="off" maxlength="24" value="${esc(baseInput(t.mark))}" placeholder="e.g. 43/50" autofocus></label>
        ${askW ? `<label class="f gr-w-ask"><span class="lh">What's It Worth? <span class="hint">optional: its share of your course grade, from your course outline</span></span><span class="gr-w-row"><input type="text" id="gmW" inputmode="decimal" autocomplete="off" maxlength="6" placeholder="e.g. 5" aria-describedby="gmWHint"><span aria-hidden="true">%</span></span><span class="mini" id="gmWHint">Skip it if you don't know yet.</span></label>` : ""}
        <div class="chips gr-mk-chips" role="group" aria-label="Other kinds of mark"><button type="button" class="chip" data-gm="Pass">Pass</button><button type="button" class="chip" data-gm="Fail">Fail</button><button type="button" class="chip" data-gm="Excused" title="It won't count toward your grade">Excused / Doesn't Count</button></div>
        <details class="gr-pen"${pen0 ? " open" : ""}><summary>Late Penalty</summary><label class="f"><span class="lh">Taken Off for Being Late <span class="hint">a percent of the mark like 10%, or points like 2</span></span><input type="text" id="gmPen" autocomplete="off" maxlength="12" value="${esc(pen0)}" placeholder="e.g. 10%"></label></details>
        <details class="gr-pen gr-curve-mk"${cv0 ? " open" : ""}><summary>Curve</summary>
          <p class="mini" style="margin:0 0 6px">If your instructor curved this, add it here. Your mark stays as you got it; your grade counts the curved one.</p>
          <span class="gr-curve-row"><label><span class="sr">How it was curved</span><select id="gmCvK"><option value="">Not curved</option><option value="to"${cv0 && cv0.k === "to" ? " selected" : ""}>Curved score posted</option><option value="add"${cv0 && cv0.k === "add" ? " selected" : ""}>Points added to everyone</option><option value="top"${cv0 && cv0.k === "top" ? " selected" : ""}>Top score becomes full marks</option></select></label>
          <label><span class="sr">Curve amount</span><input type="text" id="gmCvV" inputmode="decimal" autocomplete="off" maxlength="8" value="${cv0 ? esc(r2(cv0.v)) : ""}" placeholder="e.g. 71"></label></span>
          <span class="mini" id="gmCvHint"></span></details>
        <p class="gr-preview" id="gmOut" aria-live="polite"></p>
      </div>
      <div class="sheet-foot">${t.mark ? `<button type="button" class="btn danger" id="gmDel">Remove Mark</button>` : ""}<span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit>Save Mark</button></div></form>`, () => {
      const v = read();
      // the mark's boxes left as they were (a weight typed, or Save tapped after a look): the mark itself is kept
      const same = !!v && !v.ex && !!t.mark && $("#gmIn").value.trim() === baseInput(t.mark).trim() && $("#gmPen").value.trim() === pen0;
      if (v === undefined) { const cvBad = readCv() === undefined; toast(penIn($("#gmPen").value) === undefined ? "Enter the late penalty like 10% or 2" : cvBad ? "Enter the curve as a number, like 71 or 8" : "Enter the mark like 43/50, 86% or B+"); $(penIn($("#gmPen").value) === undefined ? "#gmPen" : cvBad ? "#gmCvV" : "#gmIn").focus(); return false; }
      if (readW() === undefined) { toast("Enter what it's worth as a percent, like 5, or leave it blank"); $("#gmW").focus(); return false; }
      // over 100% is allowed (bonus marks), but asked about once, so a typo like 70/50 isn't saved without a second look
      if (overHundred(v) && okOver !== $("#gmIn").value.trim()) { okOver = $("#gmIn").value.trim(); out(); toast("That's over 100%. Tap Save again if it includes bonus marks."); return false; }
      save(v, readW(), same); return false;
    });
    let okOver = "";
    // the weight typed in What's It Worth?: a number from 0 to 100 (0 or blank: none), undefined when it can't be read
    const readW = () => { const el = $("#gmW"); if (!el) return 0; const x = el.value.trim().replace(/,/g, ".").replace(/%$/, "").trim(); if (!x) return 0; const n = Number(x); return isFinite(n) && n >= 0 && n <= 100 ? n : undefined; };
    // the Curve fields: undefined when the amount can't be read, null when there's no curve
    const readCv = () => { const k = $("#gmCvK").value, x = $("#gmCvV").value.trim().replace(/,/g, ".").replace(/%$/, ""); if (!k) return null; if (!x) return null; const cv = GCURVE.normMark({k, v: Number(x)}); return cv || undefined; };
    const read = () => {
      const p = penIn($("#gmPen").value), s = $("#gmIn").value.trim(); if (p === undefined) return undefined;
      const cs = GCURVE.split(s), base = cs ? cs.rest : s;
      let v = parseMark(p && base ? `${base} - ${p}` : base, sc); if (v && v.ex) return {ex: true};
      const cv = readCv(); if (cv === undefined) return undefined;
      if (v && !v.pf && (cv || (cs && GCURVE.normMark(cs.curve)))) v = Object.assign({}, v, {curve: cv || GCURVE.normMark(cs.curve)});
      return v;
    };
    const save = (v, w, same) => {
      const cur = state.tasks[id]; if (!cur) return;
      // rewriting it from its text would round it and drop where it came from, and a school site's mark would stop getting regrades
      if (same && cur.mark) { const m = Object.assign({}, cur.mark); if (v.curve) m.curve = v.curve; else delete m.curve; v = m; }
      if (!v && !cur.mark && !(w > 0)) { dlg.close(); if (back) setTimeout(back, 40); return; }
      const n = clone(cur); n.mark = v;
      if (w > 0 && !hasWeight(cur)) n.weight = Math.round(w * 100) / 100;
      // Removing an excused mark puts the item back in the grade; the school site's excused flag is its own
      if (!v || !v.ex) delete n.excused;
      // a late penalty taken as a percent is kept on the task as its penalty per day, so Today's Plan's late-cost guesses learn from it
      const pd = latePerDay(cur, v); if (pd != null && (!hasLatePen(cur) || (cur.mark && cur.mark.pen))) { n.latePen = pd; if (!n.late || n.late === "unknown") n.late = "penalty"; }
      // A marked task has been handed in: finish it, the way Paste Grades does
      if (v && n.status !== "done") setTaskStatus(n, "done");
      dlg.close();
      applyChanges([{kind: "task", id, after: n}], v ? (v.ex ? "Marked excused: it won't count toward your grade" : `Mark saved: ${fmtMark(v)}${n.weight !== cur.weight ? `, worth ${fmtW(n.weight)}` : ""}`) : cur.mark ? "Mark removed" : `Weight saved: ${fmtW(n.weight)}`);
      // After an exam or quiz's first mark: a one-minute reflection (the exam wrapper), then back to where you were
      if (v && !v.ex && !cur.mark && window.SBWRAP && SBWRAP.should(id)) setTimeout(() => SBWRAP.open(id, back), 60);
      else if (back) setTimeout(back, 40);
    };
    const out = () => { const v = read(); $("#gmOut").innerHTML = penIn($("#gmPen").value) === undefined ? `<span class="late">Type the late penalty like 10% or 2.</span>` : markPreview(v, t, g, okOver && okOver === $("#gmIn").value.trim(), readW()); };
    const cvHint = () => { const k = $("#gmCvK").value, h = $("#gmCvHint"); $("#gmCvV").placeholder = k === "add" ? "e.g. 8" : k === "top" ? "e.g. 88" : "e.g. 71"; h.textContent = k === "to" ? "The curved score, out of the same total as your mark." : k === "add" ? "Points added to everyone's score, in the same units as your mark." : k === "top" ? "The highest score in the class: it counts as full marks, and everyone's is scaled up by the same amount." : ""; };
    $("#gmCvK").addEventListener("change", () => { cvHint(); out(); }); $("#gmCvV").addEventListener("input", out); cvHint();
    $("#gmIn").addEventListener("input", out); $("#gmPen").addEventListener("input", out); if ($("#gmW")) $("#gmW").addEventListener("input", out); out();
    dlg.querySelectorAll("[data-gm]").forEach(b => b.addEventListener("click", () => { $("#gmIn").value = b.dataset.gm; out(); $("#gmIn").focus(); }));
    const del = $("#gmDel"); if (del) del.addEventListener("click", () => save(null));
  }
  /* Paste grades from the school's Grades page */
  const CAT_ROW = /^(quizzes|assignments|homeworks?|labs|lab reports|exams|tests|midterms|projects|readings|discussions|essays|papers|presentations|problem sets|assessments|labs? (and|&) quizzes)(\s+(sub)?total)?$/i;
  function parseBsGrades(text){
    const lines = String(text || "").split(/\r?\n/).map(l => l.replace(/\u00a0/g, " ").trim());
    const PT = /(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)/g, n = x => Number(String(x).replace(",", "."));
    const skip = /^(grade item|points|weight achieved|grade|comments and assessments|overall feedback|grades|print|add to eportfolio|category|total|final (calculated|adjusted) grade)\b/i;
    const out = []; let prev = "";
    lines.forEach(l => {
      if (!l) return;
      const ms = [...l.matchAll(PT)];
      if (ms.length && l.length <= 160) {
        const name = (l.slice(0, ms[0].index).split(/\t| {2,}/)[0].trim() || prev).replace(/\s+/g, " ");
        const got = n(ms[0][1]), outOf = n(ms[0][2]);
        // a category's total row ("Quizzes   17.5 / 20"): named like a category, or with no points of its own (its only score is in
        // the Weight Achieved column). It's shown unticked: adding it would count its items twice.
        const cols = l.split("\t"), noPts = cols.length >= 3 && !cols[1].trim() && /\d\s*\/\s*\d/.test(cols[2]);
        if (name && !skip.test(name) && outOf > 0 && got <= outOf * 1.5) { const w = ms[1] ? n(ms[1][2]) : 0, cat = noPts || CAT_ROW.test(name); out.push(Object.assign({name: name.slice(0, 120), got, outOf, weight: w > 0 && w <= 100 && !cat ? w : 0}, cat ? {cat: true} : {})); prev = ""; }
        return;
      }
      if (!skip.test(l) && !/^[\d.,]+\s*%$/.test(l) && l.length <= 120) prev = l;
    });
    const seen = new Set(); return out.filter(x => { const k = x.name.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
  }
  // Pasted grades are checked in a preview first: weights are only kept where the page shows them
  function pasteGradesSheet(cid){
    const c = courseOf(cid); if (!c) return;
    const on = schoolHosts(), site = on.length === 1 ? ({brightspace: "Brightspace", canvas: "Canvas", blackboard: "Blackboard", moodle: "Moodle", schoology: "Schoology", classroom: "Google Classroom"})[on[0].id] : "";
    const key = x => String(x).toLowerCase().replace(/[^a-z0-9]/g, "");
    const mine = () => allTasks().filter(t => t.courseId === cid && !t.archivedTerm && !t.prepFor && !t.breakdownOf);
    let items = [];
    const edits = {};
    openSheet(`<form class="sheet pg-sheet">${head("Paste Grades")}
      <div class="sheet-body">
        <p style="margin:0">Open the <b>Grades</b> page for <b>${esc(c.name)}</b> ${site ? `in ${esc(site)}` : "on your school's site"}, select everything on the page (Ctrl+A, or Cmd+A on a Mac), copy it, and paste it here. You'll check everything before it's added.</p>
        <label class="f"><span class="lh">Grades Page</span><textarea id="pgIn" rows="6" data-noenter placeholder="Grade Item  Points  Weight Achieved  Grade&#10;Reflective Assignment  1 / 1  100 %" style="width:100%"></textarea></label>
        <div id="pgOut" aria-live="polite"></div>
      </div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit id="pgGo" disabled>Add Grades</button></div></form>`, () => {
      const rows = items.filter((it, i) => { const x = dlg.querySelector(`[data-pg-on="${i}"]`); return x && x.checked; });
      if (!rows.length) { toast("Pick at least one grade to add"); return false; }
      const have = mine(), changes = [];
      items.forEach((it, i) => {
        const x = dlg.querySelector(`[data-pg-on="${i}"]`); if (!x || !x.checked) return;
        const w = weightOf(i), mark = {got: it.got, outOf: it.outOf, src: "paste"};
        const t = have.find(y => key(y.title) === key(it.name));
        if (t) { const nt = clone(t); nt.mark = mark; if (w > 0) nt.weight = w; if (nt.status !== "done") setTaskStatus(nt, "done"); changes.push({kind: "task", id: nt.id, after: nt}); }
        else { const ty = guessTaskType(it.name), nt = newTask(Object.assign({title: it.name, courseId: cid, type: ty, due: "", status: "done", pct: MILESTONE(ty) ? 0 : 100, mark}, w > 0 ? {weight: w} : {})); changes.push({kind: "task", id: nt.id, after: nt}); }
      });
      dlg.close();
      applyChanges(changes, `Added ${rows.length} ${rows.length === 1 ? "grade" : "grades"}`);
      return false;
    });
    const weightOf = i => { const v = edits[i] != null ? edits[i] : items[i] && items[i].weight ? String(items[i].weight) : ""; const n = Number(String(v).replace(",", ".")); return v !== "" && isNum(n) && n > 0 && n <= 100 ? n : 0; };
    // The course's weights once these are in: pasted ones replace the matching task's
    const total = () => {
      const have = mine(), hit = new Set();
      let sum = 0;
      items.forEach((it, i) => { const x = dlg.querySelector(`[data-pg-on="${i}"]`); if (!x || !x.checked) return; const t = have.find(y => key(y.title) === key(it.name)), w = weightOf(i);
        if (t) hit.add(t.id); sum += w > 0 ? w : t && hasWeight(t) && !isXc(t) ? Number(t.weight) : 0; });
      have.forEach(t => { if (!hit.has(t.id) && hasWeight(t) && !isXc(t)) sum += Number(t.weight); });
      return sum;
    };
    const sumLine = () => {
      const s0 = r1(total()), el = $("#pgSum"); if (!el) return;
      el.className = "mini pg-sum" + (s0 > 100.5 ? " pg-over" : "");
      el.textContent = s0 > 100.5 ? `Weights in this course would add up to ${s0}%, more than 100%. Check them against your course outline.` : `Weights in this course would add up to ${s0}%.${items.some((it, i) => !it.cat && !weightOf(i)) ? " Grades without a weight are saved but don't count toward your course grade until you add one." : ""}`;
      const n = items.filter((it, i) => { const x = dlg.querySelector(`[data-pg-on="${i}"]`); return x && x.checked; }).length, go = $("#pgGo");
      if (go) { go.disabled = !n; go.textContent = n ? `Add ${n} ${n === 1 ? "Grade" : "Grades"}` : "Add Grades"; }
    };
    const preview = () => {
      const out = $("#pgOut"), txt = $("#pgIn").value;
      items = parseBsGrades(txt);
      Object.keys(edits).forEach(k => { if (Number(k) >= items.length) delete edits[k]; });
      const have = mine();
      if (!txt.trim()) { out.innerHTML = ""; sumLine(); return; }
      if (!items.length) { out.innerHTML = `<p class="mini" style="margin:0">No grades found yet. Each one should look like "Assignment name  8 / 10".</p>`; sumLine(); return; }
      out.innerHTML = `<p class="mini" style="margin:0 0 6px"><b>${items.length} found.</b> Untick any you don't want, and fill in a weight if you know it.</p>
        <ul class="pg-list">${items.map((it, i) => { const t = have.find(y => key(y.title) === key(it.name)), wv = edits[i] != null ? edits[i] : it.weight ? String(it.weight) : "";
          return `<li${it.cat ? ` class="pg-cat"` : ""}><label class="pg-on"><input type="checkbox" data-pg-on="${i}"${it.cat ? "" : " checked"} aria-label="Add ${esc(it.name)}"></label><span class="pg-t"><b>${esc(it.name)}</b><span class="mini">${esc(r1(it.got) + " / " + r1(it.outOf))} · ${it.cat ? "category total, left out" : t ? "updates your task" : `new ${esc(guessTaskType(it.name).toLowerCase())}`}</span></span>
            <label class="pg-w"><span class="sr">Weight for ${esc(it.name)}</span><input type="text" inputmode="decimal" data-pg-w="${i}" value="${esc(wv)}" placeholder="${t && hasWeight(t) ? esc(r1(Number(t.weight))) : "Weight"}" maxlength="6" autocomplete="off" data-noenter><span aria-hidden="true">%</span></label></li>`; }).join("")}</ul>
        <p class="mini pg-sum" id="pgSum" role="status"></p>`;
      sumLine();
    };
    $("#pgIn").addEventListener("input", preview);
    $("#pgOut").addEventListener("input", e => { const w = e.target.dataset && e.target.dataset.pgW; if (w != null) { edits[w] = e.target.value.trim(); sumLine(); } });
    $("#pgOut").addEventListener("change", e => { if (e.target.dataset && e.target.dataset.pgOn != null) sumLine(); });
  }
  function markPreview(v, t, g, asked, wTyped){
    if (v === null) return "";
    if (v === undefined) return `<span class="late">Type it like 43/50, 86% or B+.</span>`;
    if (v.ex) return `<b>Excused.</b> It won't count toward your grade: the rest of the course makes up its share, the way your school works it out.`;
    const cg = GCURVE.got(v), p = (cg != null ? cg : v.got) / v.outOf * 100, L = letterOf(p, g.scale);
    if (cg != null) { const raw = v.got / v.outOf * 100, w0 = wTyped > 0 ? wTyped : wOf(t); return `<b>${fmtP(p)}</b>${L ? ` (${esc(L)})` : ""} after the curve, from ${fmtP(raw)} as marked${isNum(v.before) ? " (after the late penalty)" : ""}${w0 != null ? `. It adds ${r1(w0 * p / 100)} of the ${r1(w0)} points this is worth` : ""}.`; }
    const what = v.letter ? `<b>${esc(v.letter)}</b> (counted as ${fmtP(p)}, the middle of ${esc(v.letter)})` : v.pf ? `<b>${v.pf === "pass" ? "Pass" : "Fail"}</b> (counted as ${fmtP(p)})` : `<b>${fmtP(p)}</b>${L ? ` (${esc(L)})` : ""}`;
    const late = isNum(v.before) ? ` That's after the late penalty: ${esc(Number(v.outOf) === 100 ? r2(v.before) + "%" : r2(v.before) + "/" + r2(v.outOf))} before it.` : "";
    // over 100% doesn't "add 28 of the 20 points": it's said, and Save asks once
    if (overHundred(v)) return `${what}. <span class="late">That's over 100%. Is this bonus?${asked ? " Tap Save again to keep it." : ""}</span>${late}`;
    const w = wTyped > 0 ? wTyped : wOf(t);
    return `${what}${w != null ? `, which adds ${r1(w * p / 100)} of the ${r1(w)} points this is worth` : ""}.${late}`;
  }

  /* Task form: a compact Mark field */
  const origTaskForm = taskForm;
  taskForm = function(t, preset){
    const r = origTaskForm.apply(this, arguments);
    try { addMarkField(t); } catch(e) { console.warn("grades: mark field", e); }
    return r;
  };
  function addMarkField(t){
    const form = dlg.querySelector("form"), st = $("#statusSeg");
    if (!form || !st || $("#gMarkWrap")) return;
    const fs = st.closest("fieldset");
    const wrap = document.createElement("label");
    wrap.className = "f gr-mark-f"; wrap.id = "gMarkWrap"; wrap.dataset.tid = t ? t.id : ""; wrap.dataset.orig = markInput(t && t.mark);
    wrap.innerHTML = `<span class="lh">Mark <span class="hint">a score like 43/50, or 86%. Leave blank until you get it back.</span></span><span class="gr-mark-row"><input type="text" id="gMarkIn" inputmode="decimal" autocomplete="off" maxlength="24" value="${esc(markInput(t && t.mark))}" placeholder="e.g. 43/50"><span class="gr-mark-out" id="gMarkOut" aria-live="polite"></span></span>`;
    fs.after(wrap);
    const sync = () => {
      const f = new FormData(form), w = Number(f.get("weight") || 0), done = f.get("status") === "done";
      const val = $("#gMarkIn").value.trim();
      wrap.hidden = !(w > 0 || done || val);
      const c = courseOf(f.get("courseId")), g = gradingOf(c), v = parseMark(val, gradingOf(c, true).scale);
      $("#gMarkOut").innerHTML = v === null ? "" : v === undefined ? `<span class="late">Use 43/50, 86% or B+</span>` : v.ex ? "Excused, won't count"
        : (p => `${fmtP(p)}${letterOf(p, g.scale) ? " " + esc(letterOf(p, g.scale)) : ""}${overHundred(v) ? ` <span class="late">Over 100%. Bonus?</span>` : ""}`)(v.got / v.outOf * 100);
    };
    form.addEventListener("input", sync); form.addEventListener("change", sync); sync();
  }
  // Save the mark in the same change as the task, so one Undo covers both
  let pendingMark = null;
  const stageMark = e => {
    const wrap = $("#gMarkWrap"), inp = $("#gMarkIn");
    if (!wrap || !inp || !dlg.open) return;
    // An untouched Mark box saves nothing: the box shows a rounded copy, and rewriting the mark from it
    // would drop where it came from (a school-site mark would stop getting regrades) and its "new" dot
    if (inp.value.trim() === (wrap.dataset.orig || "").trim()) { pendingMark = null; return; }
    // a letter is read on the course's own scale, as the preview above showed it (a Canadian B+ is 78%, not 88.5%)
    const fm = wrap.closest("form") || dlg.querySelector("form"), cid = (fm && new FormData(fm).get("courseId")) || (state.tasks[wrap.dataset.tid] || {}).courseId;
    const v = parseMark(inp.value, gradingOf(courseOf(cid), true).scale);
    if (!wrap.hidden && v === undefined) { e.preventDefault(); e.stopPropagation(); toast("Enter the mark like 43/50 or 86%, or leave it blank"); inp.focus(); return; }
    pendingMark = {id: wrap.dataset.tid, mark: wrap.hidden ? undefined : v};
    setTimeout(() => { pendingMark = null; }, 0);
  };
  dlg.addEventListener("click", e => { if (e.target.closest && e.target.closest("[data-submit]") && $("#gMarkWrap")) stageMark(e); }, true);
  dlg.addEventListener("keydown", e => {
    const x = e.target;
    if (e.key === "Enter" && x.tagName === "INPUT" && !x.hasAttribute("data-noenter") && !["checkbox", "radio", "button"].includes(x.type) && $("#gMarkWrap")) stageMark(e);
  }, true);
  const origApply = applyChanges;
  applyChanges = function(changes, label, extra){
    if (pendingMark && pendingMark.mark !== undefined && Array.isArray(changes)) {
      const pm = pendingMark; pendingMark = null;
      const ch = changes.find(c => c.kind === "task" && c.after && (pm.id ? c.id === pm.id : !state.tasks[c.id]));
      if (ch) ch.after = Object.assign({}, ch.after, {mark: pm.mark});
    }
    return origApply.apply(this, arguments);
  };
  // The task's History shows mark changes too
  const origHist = historyDiff;
  historyDiff = function(a, b){
    const out = origHist.apply(this, arguments);
    try { const x = fmtMark(a && a.mark), y = fmtMark(b && b.mark); if (a && b && x !== y) out.push(`Mark: ${x || "none"} → ${y || "none"}`); } catch(e) {}
    return out;
  };

  /* Gentle "Add Your Mark?" prompt after finishing weighted work */
  const ASKED = "studyboard:gradeAsked";
  const asked = () => { try { return JSON.parse(localStorage.getItem(ASKED) || "[]") || []; } catch(e) { return []; } };
  const setAsked = id => { try { localStorage.setItem(ASKED, JSON.stringify(asked().concat(id).slice(-200))); } catch(e) {} };
  let promptT = null, hideT = null;
  hook("changed", changes => {
    if (!gset().prompt || !Array.isArray(changes) || changes.length !== 1) return;
    const ch = changes[0], t = ch.after;
    if (ch.kind !== "task" || !t || t.status !== "done" || !t.doneAt || Date.now() - t.doneAt > 10000) return;
    if (!(gradeShare(t) > 0) || t.mark || t.prepFor || asked().includes(t.id)) return;
    setAsked(t.id);
    clearTimeout(promptT);
    promptT = setTimeout(() => showPrompt(t.id), 6800);
  });
  function showPrompt(id){
    const t = state.tasks[id], el = $("#grPrompt");
    if (!t || t.status !== "done" || t.mark || !el || dlg.open) return;
    // "How long did it take?" is still up in the same spot: wait for it rather than covering it
    if (document.querySelector(".acc-chip:not([hidden])")) { clearTimeout(promptT); promptT = setTimeout(() => showPrompt(id), 5000); return; }
    const c = courseOf(t.courseId);
    el.innerHTML = `<span class="gp-t"><b>Got a Mark Back?</b> Add it for ${esc(t.title)} to see where you stand${c ? ` in ${esc(courseLabel(c))}` : ""}. You can also add it later.</span>
      <span class="gp-a"><button class="btn small primary" data-act="gp-add" data-id="${esc(id)}">Add Mark</button><button class="btn small" data-act="gp-close">Not Now</button><button class="link-btn gp-off" data-act="gp-off">Don't Ask Again</button></span>`;
    el.hidden = false; void el.offsetWidth; el.classList.add("show");   // drawn once without .show first, so it slides in rather than popping up
    clearTimeout(hideT); hideT = setTimeout(hidePrompt, 16000);
  }
  function hidePrompt(){ const el = $("#grPrompt"); if (!el) return; el.classList.remove("show"); setTimeout(() => { if (!el.classList.contains("show")) el.hidden = true; }, 250); }

  /* Course page: grade card */
  // "Problem Set 2 (30%) can't be handed in any more, so it counts as 0. The highest you can still get is 68%."
  function missedLine(gr){
    const m = gr.missed || []; if (!m.length) return [];
    const L = letterOf(gr.maxFinal, gr.g.scale), names = m.slice(0, 3).map(t => `${esc(t.title)} (${fmtW(wOf(t) / gr.D * 100)})`).join(", ") + (m.length > 3 ? ` and ${m.length - 3} more` : "");
    return [`<span class="gr-kind">${names} can't be handed in any more, so ${m.length === 1 ? "it counts" : "they count"} as 0. The highest you can still get is <b>${fmtP(gr.maxFinal)}</b>${L ? ` (${esc(L)})` : ""}.</span>`];
  }
  // "Overall you're passing, but your exam average of 45% is under the 50% you need."
  function mustLines(gr){
    const ov = gr.current != null && gr.current >= gr.g.pass, ADJ = {Exam: "exam", Quiz: "quiz", Lab: "lab", Assignment: "assignment", Project: "project"};
    return (gr.must || []).map(m => {
      const fin = m.cat === "Final", what = fin ? "your Final Exam mark" : `your ${ADJ[m.cat] || m.name.toLowerCase()} average`, What = what.charAt(0).toUpperCase() + what.slice(1);
      const rest = fin ? "the Final Exam" : `the ${m.name.toLowerCase()} left`, but = ov ? "Overall you're passing, but " : "";
      if (m.fail) return `<span class="gr-kind">${but}${m.left > 0 ? `even full marks on ${rest} would leave ${what} under the ${fmtP(m.min)} you need` : `${what} is ${fmtP(m.avg != null ? m.avg : 0)}, under the ${fmtP(m.min)} you need`}. Your course needs a pass on this part too, so please talk to your instructor soon.</span>`;
      if (m.under) return `<span class="gr-kind">${but}${what} of ${fmtP(m.avg)} is under the ${fmtP(m.min)} you need.${m.left > 0 ? ` To bring it up, you need an average of <b>${fmtN(m.need)}</b> on ${rest}.` : ""}</span>`;
      if (m.avg == null) return `You also need at least ${fmtP(m.min)} ${fin ? "on the Final Exam" : `as ${what}`} to pass this course.`;
      if (m.left > 0) return m.need <= 0 ? `${What} of ${fmtP(m.avg)} is safely over the ${fmtP(m.min)} you need.` : `${What} is ${fmtP(m.avg)}. To keep it at least ${fmtP(m.min)}, you need <b>${fmtN(m.need)}</b> on ${rest}.`;
      return `${What} of ${fmtP(m.avg)} meets the ${fmtP(m.min)} you need.`;
    });
  }
  function needLines(gr){
    const g = gr.g, out = [], nm = esc(courseName(gr.c)), L = p => letterOf(p, g.scale);
    const remTxt = `the remaining ${fmtW(gr.remaining)}`;
    if (!gr.ts.length) return out;
    // a part you must pass on its own, and missed work counted as 0, are said before anything else
    const mustTxt = mustLines(gr), missTxt = missedLine(gr);
    if (gr.done && !gr.final) {
      out.push(`Everything listed so far is marked: <b>${fmtP(gr.minFinal)}</b>${L(gr.minFinal) ? ` (${esc(L(gr.minFinal))})` : ""}. More marks may still come in, so this isn't your final grade until a couple of weeks after classes end.`);
      return out.concat(missTxt, mustTxt);
    }
    if (gr.done) {
      out.push(`All graded work is marked. Your final grade is <b>${fmtP(gr.minFinal)}</b>${L(gr.minFinal) ? ` (${esc(L(gr.minFinal))})` : ""}.`);
      if (gr.minFinal >= g.pass && !gr.must.some(m => m.fail)) out.push(`You passed, with ${fmtP(g.pass)} needed. Well done.`);
      else if (gr.minFinal >= g.pass) out.push(`That's over the ${fmtP(g.pass)} pass mark overall.`);
      else out.push(`<span class="gr-kind">That's below the ${fmtP(g.pass)} pass mark. It's worth talking to your instructor soon. They can explain your options, and you don't have to figure it out alone.</span>`);
      return out.concat(missTxt, mustTxt);
    }
    out.push(...missTxt);
    if (g.goal != null) {
      const n = gr.need(g.goal);
      if (n <= 0) out.push(`You've already locked in your goal of <b>${fmtP(g.goal)}</b>. Nice work.`);
      else if (n <= 100) out.push(`You need an average of <b>${fmtN(n)}</b> on ${remTxt} to reach your goal of ${fmtP(g.goal)}.`);
      else out.push(`<span class="gr-kind">Your goal of ${fmtP(g.goal)} is out of reach now, even with full marks on everything left. The highest you can still get is <b>${fmtP(gr.maxFinal)}</b>${L(gr.maxFinal) ? ` (${esc(L(gr.maxFinal))})` : ""}. Every mark from here still counts, and a new goal can keep you going.</span>`);
    }
    const np = gr.need(g.pass), hold = holdOf(gr);
    if (g.goal == null && hold && !inDanger(gr) && hold.th > g.pass) out.push(hold.n <= 0 ? `You've locked in at least ${esc(hold.l)} (${fmtP(hold.th)}). Nice work.` : hold.n <= 100 ? `To keep your ${esc(hold.l)} (${fmtP(hold.th)}), you need an average of <b>${fmtN(hold.n)}</b> on ${remTxt}.` : "");
    if (np <= 0) out.push(gr.must.length ? `Overall, you've already secured the <b>${fmtP(g.pass)}</b> pass mark.` : `You've already secured the <b>${fmtP(g.pass)}</b> pass mark, whatever happens next.`);
    else if (np > 100) out.push(`<span class="gr-kind">Even full marks on the rest would leave ${nm} below the ${fmtP(g.pass)} pass mark. Please talk to your instructor soon. They can explain your options, like extra support or what happens next. Lots of students go through this, and asking early helps.</span>`);
    else if ((inDanger(gr) || !hold || hold.th <= g.pass || !(hold.n <= 100))) out.push(`To pass (${fmtP(g.pass)}), you need an average of <b>${fmtN(np)}</b> on ${remTxt}.${gr.risk === "risk" || gr.risk === "watch" ? " Today's Plan is moving this course's graded work up a little." : ""}`);
    out.push(...mustTxt);
    for (let k = out.length - 1; k >= 0; k--) if (!out[k]) out.splice(k, 1);
    // a category weight with nothing in it yet (Quizzes 15% before the first quiz is added) is named, not left as a mystery share
    const emptyCats = (gr.cats || []).filter(k => !gr.ts.some(t => (EFFW.get(t.id) || {}).cat === k.cat)), emptyW = emptyCats.reduce((s, k) => s + k.w, 0);
    if (gr.unlisted > 0.5 && emptyCats.length && Math.abs(emptyW - gr.unlisted) < 0.5) out.push(`<span class="mini">Nothing has been added to ${emptyCats.map(k => `${esc(k.cat === "Final" ? "Final Exam" : typePl(k.cat))} (${fmtW(k.w)})`).join(" or ")} yet, so ${emptyCats.length === 1 ? "it counts" : "they count"} as work still to come.</span>`);
    else if (gr.unlisted > 0.5) out.push(`<span class="mini">Your graded tasks add up to ${fmtW(gr.wAll)} of the course. The other ${fmtW(gr.unlisted)} counts as work still to come until you add it.</span>`);
    return out;
  }
  const riskPill = r => r === "risk" ? `<span class="pill gr-risk">Pass Mark at Risk</span>` : r === "out" ? `<span class="pill gr-risk">Talk to Your Instructor</span>` : r === "watch" ? `<span class="pill gr-watch">Close to Pass Mark</span>` : "";
  // Distance from where the course stands now to the goal
  function goalGap(gr){
    const goal = gr.g.goal; if (goal == null || gr.current == null) return null;
    const gap = r1(gr.current - goal);
    const P = v => (v = r1(v)) + (v === 1 ? " pt" : " pts");
    return {gap, text: gr.done ? (gr.minFinal >= goal ? "Goal reached" : `${P(goal - gr.minFinal)} under goal`) : gap >= 0 ? `${P(gap)} above goal` : `${P(-gap)} to goal`};
  }
  // Under the Pass Mark: how far you are from it. (The letter beside it read like your own grade, and the points to your goal belong beside
  // Target Grade, which already says them.)
  function passGap(gr){
    if (gr.current == null) return "";
    const d = r1(nowOf(gr) - gr.g.pass), n = r1(Math.abs(d));
    return `<span class="mini">${d === 0 ? "You're right on it" : `You're ${n} ${n === 1 ? "pt" : "pts"} ${d > 0 ? "above" : "below"} it`}</span>`;
  }
  // The unmarked graded item with the most weight
  function biggestSwing(gr){
    const open = (gr.open || []).filter(t => wOf(t) > 0);
    if (gr.done || open.length < 2) return null;
    const t = open.slice().sort((a, b) => wOf(b) - wOf(a) || String(a.due || "9999").localeCompare(String(b.due || "9999")))[0];
    const share = wOf(t) / gr.D * 100;
    return {t, share, per10: share / 10};
  }
  /* Where the grade comes from */
  const TYPE_PL = {Assignment: () => tr("gb.t.assignment", "Assignments"), Exam: () => tr("gb.t.exam", "Exams"), Quiz: () => tr("gb.t.quiz", "Quizzes"), Reading: () => tr("gb.t.reading", "Readings"),
    Project: () => tr("gb.t.project", "Projects"), Lab: () => tr("gb.t.lab", "Labs"), Study: () => tr("gb.t.study", "Study"), Other: () => tr("gb.t.other", "Other")};
  const typePl = ty => TYPE_PL[ty] ? TYPE_PL[ty]() : String(ty || "");
  // The marked work of each type, weighted, highest first. left: how much of the course is still to come in that type
  // Dropped marks are left out (counted, faded, as "dropped") and the kept ones carry the weight the rule gives them, the same as the
  // grade does. A type with a category weight (Grade Settings) is worth that whole weight.
  function byType(gr){
    const m = {}, key = t => t.type || "Other", ew = gr.ew || {};
    gr.marked.forEach(t => {
      const o = m[key(t)] || (m[key(t)] = {type: key(t), w: 0, e: 0, n: 0, drop: 0, raw: 0, left: 0}); o.raw += wOf(t);
      if (gr.dropped.has(t.id)) { o.drop++; return; }
      const w = isNum(ew[t.id]) ? ew[t.id] : wOf(t); o.w += w; o.e += w * gr.pm.get(t.id); o.n++;
    });
    gr.open.forEach(t => { const o = m[key(t)]; if (o) o.left += wOf(t); });
    const catW = ty => (gr.cats || []).filter(k => k.cat === ty || (ty === "Exam" && k.cat === "Final")).reduce((s, k) => s + k.w, 0);
    return Object.values(m).filter(o => o.w > 0).map(o => Object.assign(o, {pct: o.e / o.w, share: (catW(o.type) || o.raw) / gr.D * 100, left: o.left / gr.D * 100})).sort((a, b) => b.pct - a.pct);
  }
  // How much each mark lifts or lowers the current grade: the grade with it, minus the grade without it, under the same rules
  // (a dropped mark moves nothing; taking a kept mark out can bring a dropped one back)
  function markImpact(gr){
    if (gr.base == null || gr.marked.length < 3) return null;
    const all = gr.marked.map(t => {
      const cu = GRULES.current(gr.items.map(it => it.id === t.id ? Object.assign({}, it, {pct: null}) : it), gr.RU || gr.R);
      return cu.pct == null ? null : {t, d: gr.base - cu.pct};
    }).filter(Boolean).sort((a, b) => b.d - a.d);
    const boost = all[0] && all[0].d >= 0.5 ? all[0] : null, drag = all.length && all[all.length - 1].d <= -0.5 ? all[all.length - 1] : null;
    return boost || drag ? {boost, drag} : null;
  }
  // A mark next to the class average, when the school site shares one (off unless turned on in Grade Options)
  function vsClass(t){
    const L = ["bs", "cv", "bb", "md", "sg", "gc"].map(f => t && t[f]).find(Boolean), fb = L && L.fb, k = fb && fb.cls, p = markPct(t);
    if (!k || !isNum(k.mean) || !(Number(fb.of) > 0) || p == null) return null;
    const cls = Number(k.mean) / Number(fb.of) * 100;
    return isFinite(cls) ? {mine: p, cls, d: r1(p - cls)} : null;
  }
  const vsTxt = v => v.d === 0 ? tr("gb.vs.same", "Class average") : tr("gb.vs", "{n} vs class", {n: (v.d > 0 ? "+" : "−") + r1(Math.abs(v.d))});
  const vsPill = t => { if (!gset().cls) return ""; const v = vsClass(t); return v ? ` <span class="pill gr-vs${v.d > 0 ? " up" : v.d < 0 ? " down" : ""}" title="${esc(tr("gb.vs.tip", "You {mine}, class average {cls}", {mine: fmtP(v.mine), cls: fmtP(v.cls)}))}">${esc(vsTxt(v))}</span>` : ""; };
  function breakdownHtml(gr){
    const L = p => letterOf(p, gr.g.scale), types = byType(gr), lines = [];
    if (types.length >= 2) {
      const hi = types[0], lo = types[types.length - 1];
      if (hi.pct - lo.pct >= 5) {
        lines.push(esc(tr("gb.low", "Your lowest is {type}, at {pct}, {gap} points under {top}.", {type: typePl(lo.type), pct: fmtP(lo.pct), gap: r1(hi.pct - lo.pct), top: typePl(hi.type)}))
          + (lo.left > 0.5 ? " " + esc(tr("gb.lowLeft", "{type} still make up {left} of the course to come.", {type: typePl(lo.type), left: fmtW(lo.left)})) : ""));
      }
    }
    const im = markImpact(gr);
    const imTxt = (k, v) => `<b>${esc(k)}</b> ${esc(tr("gb.imp", "{title} ({d} pts)", {title: v.t.title, d: (v.d > 0 ? "+" : "−") + r1(Math.abs(v.d))}))}`;
    if (im && im.boost) lines.push(imTxt(tr("gb.boost", "Biggest boost:"), im.boost));
    if (im && im.drag) lines.push(imTxt(tr("gb.drag", "Biggest drag:"), im.drag));
    if (gset().cls) {
      const vs = gr.marked.map(vsClass).filter(Boolean);
      if (vs.length) {
        const above = vs.filter(v => v.d > 0).length, avg = vs.reduce((s, v) => s + v.d, 0) / vs.length;
        lines.push(esc(trn("gb.cls", vs.length, "Above the class average on {a} of {n} item with class results|Above the class average on {a} of {n} items with class results", {a: above}))
          + esc(Math.abs(avg) >= 0.05 ? tr("gb.clsAvg", ", {d} points {dir} on average.", {d: r1(Math.abs(avg)), dir: avg > 0 ? tr("gb.above", "above") : tr("gb.below", "below")}) : "."));
      }
    }
    if (types.length < 2 && !lines.length) return "";
    const rows = types.length >= 2 ? `<ul class="gb-types">${types.map(o => `<li><span class="gb-name"><b>${esc(typePl(o.type))}</b><span class="mini">${esc(o.drop ? tr("gb.nd", "{n} counted ({d} dropped)", {n: o.n, d: o.drop}) : trn("gb.n", o.n, "{n} marked|{n} marked"))}, ${esc(tr("gb.worth", "worth {w}", {w: fmtW(o.share)}))}</span></span>
        <span class="gb-bar" aria-hidden="true"><i style="width:${clampP(o.pct)}%"></i><i class="gb-pass" style="left:${clampP(gr.g.pass)}%"></i></span>
        <span class="gb-v"><b>${fmtP(o.pct)}</b>${L(o.pct) ? `<span class="mini">${esc(L(o.pct))}</span>` : ""}</span></li>`).join("")}</ul>` : "";
    return `<div class="gr-sub gb"><h4>${esc(tr("gb.title", "Where Your Grade Comes From"))}</h4>${rows}${lines.length ? `<ul class="gb-lines">${lines.map(x => `<li>${x}</li>`).join("")}</ul>` : ""}</div>`;
  }
  // Graded work due soon, per course, as a share of that course's grade
  function comingUp(all, days){
    const today = todayISO(), end = addDays(today, days - 1);
    return all.map(gr => {
      const its = gr.open.filter(t => t.status !== "done" && t.due && t.due >= today && t.due <= end && wOf(t) > 0).sort(sortTasks);
      return {gr, its, share: its.reduce((s, t) => s + wOf(t), 0) / gr.D * 100};
    }).filter(x => x.its.length).sort((a, b) => b.share - a.share);
  }
  function comingUpHtml(all){
    const list = comingUp(all, 14); if (!list.length) return "";
    return `<h3 class="fsec">${esc(tr("gb.soon", "Graded Work Coming Up"))}<span class="n">${esc(tr("gb.soon.when", "next 2 weeks"))}</span></h3><ul class="gs-wait gb-soon">${list.map(x => `<li style="--c:${esc(x.gr.c.color)}"><span class="gs-name"><span>${esc(tr("gb.soon.row", "{share} of {course} is due", {share: fmtW(x.share), course: courseLabel(x.gr.c)}))}</span>
      <span class="mini">${x.its.slice(0, 4).map(t => esc(tr("gb.soon.item", "{title} ({w}, {due})", {title: t.title, w: fmtW(wOf(t)), due: fmtShort(t.due)}))).join(" · ")}${x.its.length > 4 ? " · " + esc(tr("gb.more", "+{n} more", {n: x.its.length - 4})) : ""}</span></span>
      <button class="btn small" data-act="g-open-course" data-id="${esc(x.gr.c.id)}">${esc(tr("gb.open", "Open"))}</button></li>`).join("")}</ul>`;
  }
  // What a course would look like with pretend marks: on work still to come, or in place of a mark you have
  const wiClean = m => { const o = {}; Object.keys(m || {}).forEach(k => { if (k.indexOf(":raw") < 0 && k.indexOf("g:") !== 0) o[k] = m[k]; }); return o; };
  function whatIf(gr, vals){
    const p = {}; let n = 0, mk = 0;
    gr.ts.forEach(t => { const v = vals && vals[t.id]; if (isNum(v) && !gr.missed.includes(t)) { p[t.id] = Number(v); n++; if (gr.pm.get(t.id) != null) mk++; } });
    const w = courseGrade(gr.c, null, p);
    return {n, mk, current: w.current, minFinal: w.minFinal, maxFinal: w.maxFinal, rem: w.remaining, done: w.done, need: w.need, finish: w.finish};
  }
  function whatIfOut(gr, vals){
    const w = whatIf(gr, vals), g = gr.g, L = p => letterOf(p, g.scale);
    if (!w.n) return `<span class="mini">Type a mark above to see what it would do, or tap Solve to see what you need on one item. Nothing is saved.</span>`;
    const lt = p => `<b>${fmtP(p)}</b>${L(p) ? ` (${esc(L(p))})` : ""}`;
    const out = w.mk ? [`<span class="mini gr-wi-pre">Pretending ${w.mk === 1 ? "one mark you have is" : w.mk + " marks you have are"} different.</span>`] : [];
    if (w.done) out.push(`That would finish the course on ${lt(w.minFinal)}${w.minFinal >= g.pass ? ", a pass." : `, under the ${fmtP(g.pass)} pass mark.`}`);
    else {
      if (w.current != null) out.push(`Your grade on marked work would be ${lt(w.current)}.`);
      // where that leaves the course, on the same footing as Solve (your average so far on the rest), so the two agree
      if (gr.base != null && w.rem > 0.01 && w.finish) out.push(`With your average so far (${fmtP(gr.base)}) on the rest, you'd finish on ${lt(w.finish(gr.base))}.`);
      const tp = (name, t) => { const n = w.need(t); return n <= 0 ? `${name.charAt(0).toUpperCase() + name.slice(1)} is secured.` : n <= 100 ? `You'd then need <b>${fmtN(n)}</b> on the remaining ${fmtW(w.rem)} for ${name}.` : `${name} would be out of reach.`; };
      if (g.goal != null) out.push(tp(`your goal of ${fmtP(g.goal)}`, g.goal));
      out.push(tp(`the ${fmtP(g.pass)} pass mark`, g.pass));
    }
    return out.join(" ");
  }
  // The rows of What If: every unmarked item, heaviest first. A run of 4 or more of one type (ten weekly quizzes) is one row that sets them all.
  function wiRows(gr){
    const open = (gr.open || []).filter(t => wOf(t) > 0), by = {};
    open.forEach(t => { (by[t.type || "Other"] = by[t.type || "Other"] || []).push(t); });
    const rows = [];
    Object.entries(by).forEach(([ty, ts]) => {
      // the final exam always gets its own row
      const fin = ts.filter(isFinal), rest = ts.filter(t => !isFinal(t));
      fin.concat(rest.length >= 4 ? [] : rest).forEach(t => rows.push({key: t.id, ids: [t.id], title: t.title, w: wOf(t), sub: `worth ${fmtW(wOf(t))}${t.due ? `, due ${esc(fmtShort(t.due))}` : ""}`}));
      if (rest.length >= 4) {
        const w = rest.reduce((s, t) => s + wOf(t), 0), same = rest.every(t => Math.abs(wOf(t) - wOf(rest[0])) < 0.01);
        rows.push({key: "g:" + ty, ids: rest.map(t => t.id), group: true, title: `All Remaining ${typePl(ty)} (${rest.length})`, w, sub: `worth ${fmtW(w)} together${same ? `, ${fmtW(wOf(rest[0]))} each` : ""}`});
      }
    });
    return rows.sort((a, b) => b.w - a.w);
  }
  // What to aim for when solving: your goal, else the letter you have now, else the pass mark
  function wiTarget(gr){
    const g = gr.g, hold = holdOf(gr);
    return g.goal != null ? {v: g.goal, to: `to reach your goal of ${fmtP(g.goal)}`, it: `Your goal of ${fmtP(g.goal)}`}
      : hold && hold.th > g.pass && !inDanger(gr) ? {v: hold.th, to: `to keep your ${esc(hold.l)} (${fmtP(hold.th)})`, it: `Your ${esc(hold.l)} (${fmtP(hold.th)})`}
      : {v: g.pass, to: `to pass (${fmtP(g.pass)})`, it: `The ${fmtP(g.pass)} pass mark`};
  }
  // "Solve for this one": the mark one item (or one group) needs for the target, with your other What If marks as typed and
  // everything else at your average so far. Uses the same math as the grade, rules and extra credit included.
  function wiSolve(gr, row, vals){
    const tg = wiTarget(gr), fill = gr.base != null ? gr.base : tg.v, ids = new Set(row.ids);
    const fin = x => GRULES.finalWith(gr.items.map(it => ids.has(it.id) ? Object.assign({}, it, {pct: x, z: false}) : isNum(vals[it.id]) && !it.z ? Object.assign({}, it, {pct: Number(vals[it.id])}) : it), gr.RU || gr.R, gr.D, fill) + (gr.curveAdd || 0);
    const others = gr.open.some(t => !ids.has(t.id) && !isNum(vals[t.id])) || gr.unlisted > 0.5;
    // the other What If marks it uses, named the way the rows are ("the remaining quizzes")
    const named = t => { const r = wiRows(gr).find(x => x.ids.includes(t.id)); return r && r.group ? r.title.replace(/^All Remaining (.*) \(\d+\)$/, (m, k) => "the remaining " + k.toLowerCase()) : t.title; };
    const with_ = [...new Set(gr.ts.filter(t => !ids.has(t.id) && isNum(vals[t.id])).map(t => `${fmtP(Number(vals[t.id]))} on ${esc(named(t))}${gr.pm.get(t.id) != null && gr.open.indexOf(t) < 0 ? " (pretend)" : ""}`))].slice(0, 3);
    const lead = with_.length ? `With ${with_.join(" and ")}${others ? ` and your average so far (${fmtP(fill)}) on the rest` : ""}, ` : others ? `With your average so far (${fmtP(fill)}) on the rest, ` : "";
    const name = row.group ? esc(row.title.replace(/^All Remaining (.*) \(\d+\)$/, (m, k) => "each of the remaining " + k.toLowerCase())) : esc(row.title);
    if (fin(0) >= tg.v - 1e-9) return {text: `${lead}${lead ? tg.it.charAt(0).toLowerCase() + tg.it.slice(1) : tg.it} is secured whatever you get on ${name}.`, v: null};
    if (fin(100) < tg.v - 1e-9) return {text: `${lead}${lead ? "even" : "Even"} 100% on ${name} wouldn't be enough ${tg.to}.`, v: null};
    let a = 0, b = 100;
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (fin(m) >= tg.v - 1e-9) b = m; else a = m; }
    return {text: `${lead}${lead ? "you" : "You"} need <b>${fmtN(b)}</b> on ${name} ${tg.to}.`, v: Math.ceil(b * 10 - 1e-6) / 10};
  }
  function whatIfHtml(gr){
    const rows = wiRows(gr);
    if (gr.done || !rows.length) return "";
    const vals = (ui.gWhatIf && ui.gWhatIf[gr.c.id]) || {}, solved = ui.gWiSolve && ui.gWiSolve.cid === gr.c.id ? ui.gWiSolve.text : "";
    const val = k => esc(vals[k + ":raw"] != null ? vals[k + ":raw"] : vals[k] != null ? vals[k] : "");
    const box = (k, ids, ph) => `<input type="text" id="wi-${esc(k)}" data-wi="${esc(k)}"${ids ? ` data-ids="${esc(ids.join(" "))}"` : ""} autocomplete="off" placeholder="${esc(ph)}" value="${val(k)}" data-noenter aria-describedby="wio-${esc(k)}">`;
    const over = k => `<span class="mini gr-wi-over" id="wio-${esc(k)}"${vals[k] > 100 ? "" : " hidden"}>That's over 100%. Bonus marks?</span>`;
    const marked = gr.marked.slice().sort(sortTasks);
    return `<div class="gr-sub gr-wi" data-wi-course="${esc(gr.c.id)}"><h4>What If?</h4>
      <ul class="gr-wi-list">${rows.map(r => `<li${r.group ? ` class="gr-wi-grp"` : ""}><label for="wi-${esc(r.key)}"><span class="gr-row-t">${esc(r.title)}</span><span class="mini">${r.sub}</span></label>${box(r.key, r.group ? r.ids : null, "85 or 43/50")}<button type="button" class="btn small" data-act="wi-solve" data-id="${esc(r.key)}" data-cid="${esc(gr.c.id)}" title="Work out what you need on this one">Solve</button>${over(r.key)}</li>`).join("")}</ul>
      ${marked.length ? `<details class="gr-wi-marked"${marked.some(t => vals[t.id] != null) ? " open" : ""}><summary>Try a Different Mark on Work You Have Back</summary><p class="mini" style="margin:4px 0">For a resubmission or a mark that may be replaced. These are pretend: your real marks don't change.</p>
        <ul class="gr-wi-list">${marked.map(t => `<li><label for="wi-${esc(t.id)}"><span class="gr-row-t">${esc(t.title)}</span><span class="mini">you have ${fmtP(markPct(t))}, worth ${fmtW(wOf(t))}</span></label>${box(t.id, null, "pretend " + r1(markPct(t)))}${over(t.id)}</li>`).join("")}</ul></details>` : ""}
      <p class="gr-wi-solve" role="status" aria-live="polite"${solved ? "" : " hidden"}>${solved}</p>
      <p class="gr-wi-out" role="status" aria-live="polite">${whatIfOut(gr, wiClean(vals))}</p>
      <button type="button" class="link-btn" data-act="wi-clear" data-id="${esc(gr.c.id)}" style="justify-self:start"${Object.keys(vals).length ? "" : " hidden"}>Clear What-Ifs</button></div>`;
  }
  // The one course closest to a line that matters (pass mark or goal)
  function topNeed(all){
    const cand = all.filter(gr => gr.ts.length && !gr.done && gr.current != null && gr.remaining > 0.01);
    if (!cand.length) return null;
    const sev = {out: 3, risk: 2, watch: 1};
    const dist = gr => Math.min(Math.abs(gr.current - gr.g.pass), gr.g.goal != null ? Math.abs(gr.current - gr.g.goal) : 1e9);
    const gr = cand.slice().sort((a, b) => (sev[b.risk] || 0) - (sev[a.risk] || 0) || dist(a) - dist(b))[0];
    const g = gr.g, nm = esc(courseName(gr.c)), L = p => letterOf(p, g.scale), np = gr.need(g.pass), ng = g.goal != null ? gr.need(g.goal) : null;
    const lt = p => `<b>${fmtP(p)}</b> on the rest of ${nm}`;
    let msg;
    const hold = holdOf(gr);
    if (gr.risk === "out" || (np != null && np > 100)) msg = `Even full marks on the rest of ${nm} would land under the ${fmtP(g.pass)} pass mark. Talking to your instructor soon is the best next step.`;
    else if (np > 0 && (inDanger(gr) || (ng == null && (!hold || hold.th <= g.pass || !(hold.n <= 100))))) msg = `You need ${lt(np)} to pass (${fmtP(g.pass)}).`;
    else if (ng != null && ng > 0 && ng <= 100) msg = `You need ${lt(ng)} to reach your goal of ${fmtP(g.goal)}.`;
    else if (ng != null && ng > 100) msg = `Your goal of ${fmtP(g.goal)} in ${nm} is out of reach now. The most you can still get is <b>${fmtP(gr.maxFinal)}</b>.`;
    else {
      const l = L(gr.current), th = l ? Number((g.scale.find(x => x[0] === l) || [])[1]) : NaN;
      const nh = isNum(th) ? gr.need(th) : null;
      msg = ng != null ? `You've locked in your goal of ${fmtP(g.goal)} in ${nm}.` : nh == null || nh <= 0 ? `You've locked in at least ${esc(l || "a pass")} in ${nm}.` : `You need ${lt(nh)} to keep your ${esc(l)} (${fmtP(th)}).`;
    }
    return {gr, msg};
  }
  function gradeBar(gr){
    const g = gr.g, lo = clampP(gr.minFinal), hi = clampP(gr.maxFinal);
    const tick = (v, cls, lab) => `<i class="gr-tick ${cls}" style="left:${clampP(v)}%"><span>${lab}</span></i>`;
    return `<div class="gr-bar" role="img" aria-label="Secured so far ${fmtP(lo)} of the final grade. Up to ${fmtP(hi)} is still possible. Pass mark ${fmtP(g.pass)}${g.goal != null ? `, goal ${fmtP(g.goal)}` : ""}.">
        <i class="gr-sec" style="width:${lo}%"></i><i class="gr-pos" style="left:${lo}%;width:${Math.max(0, hi - lo)}%"></i>
        ${tick(g.pass, "pass", "Pass " + r1(g.pass))}${g.goal != null ? tick(g.goal, "goal", "Goal " + r1(g.goal)) : ""}
      </div>
      <div class="gr-legend"><span><i class="k sec"></i>Secured So Far</span><span><i class="k pos"></i>Still Up for Grabs</span></div>`;
  }
  const FIELDS_OF = t => { const L = ["bs", "cv", "bb", "md", "sg", "gc"].map(f => t[f]).find(Boolean) || {}; const fb = L.fb || null;
    return {feedback: !!(fb && ((fb.c || []).some(m => !m.mine) || (fb.ra || []).length)), rubric: !!L.rub}; };
  // How an item counts, under its title: its own weight, its share of a category or of the points, or the same as every other mark
  function wText(t){
    if (isXc(t)) return `extra credit, up to ${fmtW(Number(t.weight))} on top`;
    const e = EFFW.get(t.id) || {};
    if (e.how === "unw") return `<span class="w-est" title="Nothing in this course has a weight yet, so every mark counts the same.">counted equally</span>`;
    // the Final category is the final exam alone, so "(a share of the Final Exam)" under the Final Exam said nothing
    if (e.how === "cat") return `worth ${fmtW(e.w)}${e.cat === "Final" ? "" : ` <span class="mini">(a share of ${esc(typePl(e.cat))})</span>`}`;
    if (e.how === "rest") return `<span class="w-est" title="It has no weight of its own, so it shares the ${esc(fmtW(e.of))} your other weights leave with the other items like it.">worth ~${fmtW(e.w)} (a share of what's left)</span>`;
    if (inPts(t)) return `<span class="w-est" title="This course has no weights, so it's graded by points: each item counts by its share of all the points.">worth ~${fmtW(wOf(t))} (by points)</span>`;
    return hasWeight(t) ? (weightGuessed(t) ? `<span class="w-est" title="${esc(WEIGHT_GUESS_TIP)}">worth ~${fmtW(Number(t.weight))} (estimated)</span>` : `worth ${fmtW(Number(t.weight))}`) : "not counted yet";
  }
  // missed: work counted as 0 because it can't be handed in any more (it gets an "I Still Handed It In" button)
  // soon: work that's still coming up, so its date stands where Add Mark would (its Edit form still takes a mark)
  function gradeRows(list, swingId, dropped, missed, soon){
    return list.slice().sort(sortTasks).map(t => {
      const p = markPct(t), ex = excused(t), mz = !!(missed && missed.includes(t));
      const fbk = window.SBLMS_HASFB && SBLMS_HASFB(t);
      const open = !!(fbk && ui.grOpen && ui.grOpen[t.id]), L = fbk ? FIELDS_OF(t) : null, what = L && (L.feedback || L.rubric) ? "Feedback" : "Class Results";
      const nw = p != null && wOf(t) == null && !bonusItem(t) && !ex, bon = p != null && wOf(t) == null && bonusItem(t);
      return `<li class="${fbk ? "gr-has-drop" : ""}${nw ? " gr-nw" : ""}"><button class="gr-row-main" data-act="${fbk ? "lms-fb" : "edit-task"}" data-id="${esc(t.id)}"${fbk ? ` aria-expanded="${open}"` : ""}><span class="gr-row-t">${t.markNew && t.mark ? `<span class="gr-newmark" title="New mark from your last sync" aria-label="New mark"></span>` : ""}${esc(t.title)}${isXc(t) ? ` <span class="pill gr-xc-pill" title="Extra credit: what you earn on it is added on top of your course grade">Extra Credit</span>` : nw ? ` <span class="pill gr-nw-pill" title="Shown, but not counted in the course grade until it has a weight">No weight yet</span>` : bon ? ` <span class="pill gr-nw-pill" title="Bonus on top of 100%: it counts toward the course's bonus, not as a weighted item">Bonus</span>` : ""}${fbk ? ` <span class="pill lms-fbpill">${what}<span class="gr-chev" aria-hidden="true">▾</span></span>` : ""}</span><span class="mini">${esc(t.type)}, ${ex ? "not counted" : bon ? "counts toward the course's bonus" : wText(t)}${t.due && !soon ? `, due ${esc(fmtShort(t.due))}` : ""}${p != null ? vsPill(t) : ""}${swingId === t.id ? ` <span class="pill gr-swing">Biggest Swing</span>` : ""}${dropped && dropped.has(t.id) ? ` <span class="pill gr-dropped">Dropped</span>` : ""}${ex ? ` <span class="pill gr-exc" title="Left out of your grade. The rest of the course makes up its share.">Excused</span>` : ""}${mz ? ` <span class="pill gr-missed" title="It can't be handed in any more, so it counts as 0 until it has a mark">Missed, counted as 0</span>` : ""}</span></button>
        ${p != null ? `<button class="gr-mk" data-act="g-mark" data-id="${esc(t.id)}" aria-label="Edit mark for ${esc(t.title)}"><b>${fmtP(p)}</b>${Number(t.mark.outOf) !== 100 || t.mark.letter || t.mark.pf || isNum(t.mark.before) || GCURVE.got(t.mark) != null ? `<span class="mini">${esc(fmtMark(t.mark))}</span>` : ""}</button>`
          : ex ? `<button class="btn small" data-act="g-mark" data-id="${esc(t.id)}" aria-label="Change excused for ${esc(t.title)}">Excused</button>`
          : mz ? `<span class="gr-mz-acts"><button class="btn small" data-act="g-handed" data-id="${esc(t.id)}">I Still Handed It In</button><button class="btn small" data-act="g-mark" data-id="${esc(t.id)}">Add Mark</button></span>`
          : soon ? `<span class="gr-when">${t.due ? `<span class="sr">Due </span>${esc(fmtShort(t.due))}` : "No date"}</span>`
          : `<button class="btn small" data-act="g-mark" data-id="${esc(t.id)}" aria-label="Add Mark for ${esc(t.title)}">Add Mark</button>`}${fbk ? `<div class="gr-drop" data-drop="${esc(t.id)}"${open ? "" : " hidden"}>${open && window.SBLMS_FBBODY ? SBLMS_FBBODY(t) : ""}</div>` : ""}</li>`;
    }).join("");
  }
  // One plain sentence about where a course stands
  // "Counting 3 missed or overdue items (21% of the course) as 0: 58.4%": said only when it's at least a point below the current grade
  function zeroNote(gr){
    if (gr.withZeros == null || gr.current == null || gr.current - gr.withZeros < 1) return "";
    const n = (gr.missed || []).length + (gr.late3 || []).length, w = (gr.wMissed || 0) + (gr.wLate3 || 0), L = letterOf(gr.withZeros, gr.g.scale);
    return `Counting ${n} missed or overdue ${n === 1 ? "item" : "items"} (${fmtW(w)} of the course) as 0: ${fmtP(gr.withZeros)}${L ? " " + L : ""}.`;
  }
  function gradeLine(gr){
    const g = gr.g, L = p => letterOf(p, g.scale);
    const np = gr.ts.length && !gr.done ? gr.need(g.pass) : null;
    return gr.unw && gr.current != null ? `Unweighted average of ${gr.unw} ${gr.unw === 1 ? "mark" : "marks"}: ${fmtP(gr.current)}${L(gr.current) ? " " + L(gr.current) : ""}. Add weights to make it exact.`
      : !gr.ts.length ? "No graded tasks yet" : gr.current == null ? "No marks yet." /* the pass mark already shows beside it */
      : gr.final ? `Final ${fmtP(gr.minFinal)}${L(gr.minFinal) ? " " + L(gr.minFinal) : ""}`
      : gr.done ? `${fmtP(gr.minFinal)}${L(gr.minFinal) ? " " + L(gr.minFinal) : ""} on everything marked so far. Not final until a couple of weeks after classes end.`
      : np > 100 ? "Pass mark out of reach. Talk to your instructor."
      : g.goal != null && !inDanger(gr) ? (n => n <= 0 ? "Goal secured." : n <= 100 ? `Needs ${fmtN(n)} on the remaining ${fmtW(gr.remaining)} for your goal.` : "Goal out of reach now.")(gr.need(g.goal))
      : !inDanger(gr) && (h => h && h.th > g.pass && h.n <= 100)(holdOf(gr)) ? (h => h.n <= 0 ? `${h.l} locked in.` : `Needs ${fmtN(h.n)} on the remaining ${fmtW(gr.remaining)} to keep your ${h.l}.`)(holdOf(gr))
      : np <= 0 ? `Pass mark secured. ${g.goal != null ? (n => n <= 0 ? "Goal secured too." : n <= 100 ? `${fmtN(n)} on the rest for your goal.` : "Goal out of reach now.")(gr.need(g.goal)) : ""}`
      : `Needs ${fmtN(np)} on the remaining ${fmtW(gr.remaining)} to pass${g.goal != null ? (n => n <= 0 ? ", goal secured" : n <= 100 ? `, ${fmtN(n)} for your goal` : ", goal out of reach")(gr.need(g.goal)) : ""}.`;
  }
  /* New marks from a sync: a red count on Courses, on the Grades switch, on each course with one (its card, its row on Grades,
     its own Grades tab), and a red dot on the mark itself. Seen once you've had that course's Grades tab (or its marks on Grades) open and moved on. */
  const newMarks = cid => tasksArr().filter(t => t && t.markNew && t.mark && t.mark.got != null && t.mark.got !== "" && (!cid || t.courseId === cid));
  // the counts are put back on every redraw: they ease in only the first time they're seen, after that they're simply there (99-smooth
  // eases in anything new after a tap, so each tap on Grades made them blink out and back)
  const pipSeen = new Set();
  const pipOn = (el, n, cls, label) => {
    if (!el) return; let d = el.querySelector(":scope > ." + cls);
    if (!n) { if (d) d.remove(); return; }
    if (!d) { d = document.createElement("span"); d.className = cls + (pipSeen.has(cls) ? " sm-skip" : ""); d.setAttribute("aria-hidden", "true"); el.appendChild(d); pipSeen.add(cls); }
    d.textContent = n > 9 ? "9+" : String(n);
    if (label) el.setAttribute("aria-label", label);
  };
  let markSeenPending = new Set();
  function newMarkBadges(){
    const all = newMarks(), byC = {}; all.forEach(t => { byC[t.courseId] = (byC[t.courseId] || 0) + 1; });
    // what's on screen now counts as seen when you move on
    const onCourse = ui.tab === "courses" && ui.courseId && ui.courseTab === "grades" && ui.courseTabFor === ui.courseId ? ui.courseId : null;
    const onPage = ui.tab === "courses" && !ui.courseId && ui.courseTab === "grades" ? Object.keys(ui.gpOpen || {}).filter(k => ui.gpOpen[k]) : [];
    const showing = new Set(all.filter(t => t.courseId === onCourse || onPage.includes(t.courseId)).map(t => t.id));
    const gone = [...markSeenPending].filter(id => !showing.has(id) && state.tasks[id] && state.tasks[id].markNew);
    markSeenPending = showing;
    if (gone.length) { applyChanges(gone.map(id => { const n = clone(state.tasks[id]); delete n.markNew; return {kind: "task", id, after: n}; }), ""); return; }
    const tab = document.querySelector('nav.tabs [data-tab="courses"]');
    if (tab) { tab.classList.add("has-newmark"); let d = tab.querySelector(":scope > .fc-navdue"); if (!all.length) { if (d) d.remove(); } else { if (!d) { d = document.createElement("span"); d.className = "fc-navdue"; /* same badge as Review's cards-due count */ d.setAttribute("aria-hidden", "true"); tab.appendChild(d); } d.textContent = all.length > 9 ? "9+" : String(all.length); } }
    pipOn(document.querySelector('.cf-tabs [data-act="cf-view"][data-id="grades"]'), all.length, "nm-pip");
    document.querySelectorAll('.course-card[data-act="open-course"]').forEach(b => pipOn(b, byC[b.dataset.id] || 0, "nm-card"));
    document.querySelectorAll('.gp-main[data-act="g-open-course"]').forEach(b => pipOn(b, byC[b.dataset.id] || 0, "nm-ringpip")); /* sits on the corner of the course's ring icon */
    if (ui.courseId) pipOn(document.querySelector('[data-act="course-tab"][data-id="grades"]'), byC[ui.courseId] || 0, "nm-pip");
  }
  hook("render", () => { try { newMarkBadges(); } catch (e) { console.warn("new marks", e); } });
  window.SBGRADES_NEW = {list: newMarks, badges: newMarkBadges};
  // What an item is worth, for the AI: an estimated weight is said as one, so advice built on it says so too
  const aiWorth = t => howOf(t) === "rest" ? `worth about ${fmtW(wOf(t))} (no weight of its own: a share of the weight the course's other items leave)` : inPts(t) ? `worth about ${fmtW(wOf(t))} (graded by points: its share of the course's points, not a weight from the school)` : weightGuessed(t) ? `worth about ${fmtW(wOf(t))} (estimated from points, not from the school)` : `worth ${fmtW(wOf(t))}`;
  const aiEstNote = gr => gr.pts ? " WEIGHTS ARE ESTIMATES: the school site shows no weights for this course, so each item counts by its share of the points." : gr.ts.some(weightGuessed) ? ` Some weights are estimates from points, not from the school (${gr.ts.filter(weightGuessed).length} of ${gr.ts.length}).` : "";
  window.SBGRADES = {lines: () => grades().filter(gr => gr.ts.length).map(gr => `${courseLabel(gr.c)}: ${gr.current != null ? "current " + fmtP(gr.current) + (letterOf(gr.current, gr.g.scale) ? " (" + letterOf(gr.current, gr.g.scale) + ")" : "") + " on " + fmtW(gr.wMarked) + " marked" : "no marks yet"}; pass mark ${fmtP(gr.g.pass)}${gr.g.goal != null ? ", goal " + fmtP(gr.g.goal) : ""}. ${gradeLine(gr)}${zeroNote(gr) ? " " + zeroNote(gr) : ""}${aiEstNote(gr)}${zeroed(gr) ? " LOOKS WRONG: every mark in this course is 0%, which usually means the marks weren't entered or came from the school site as 0; check them before treating it as failing." : ""}`)};
  /* For Siri (src/js/96-siri.js): each course's grade worked out here, where the maths is exact, so Ask Studyboard never has to
     do it: the lines() text, then what's needed on the rest of the course for each letter (or that it's locked in or out of reach) */
  // The Grades page's own numbers, for the CSV export (01-data.js): each course's current grade and each task's share of the
  // grade as counted there (a category's share, an even share of what's unlisted), so the files agree with the page
  window.SBGRADES.exportView = () => { const cur = {}, raw = {}, w = {}; grades().forEach(gr => { if (gr.current != null) cur[gr.c.id] = Math.round(gr.current * 10) / 10; const rc = rawCurrentOf(gr); if (rc != null) raw[gr.c.id] = Math.round(rc * 10) / 10; }); EFFW.forEach((v, id) => { if (v && v.w > 0) w[id] = Math.round(v.w * 100) / 100; }); return {cur, raw, w}; };
  // the current grade with no curve at all (not the course's, not any mark's)
  const rawCurrentOf = gr => { if (gr.current == null) return null; if (!gr.curveAdd && !gr.marked.some(t => GCURVE.got(t.mark) != null)) return gr.current; const raw = {}; gr.marked.forEach(t => { const p = rawPct(t); if (p != null) raw[t.id] = p; }); const c = Object.assign({}, gr.c, {grading: Object.assign({}, gr.c.grading || {}, {curve: null})}); const g2 = courseGrade(c, null, raw); return g2.current; };
  window.SBGRADES.siri = () => grades().filter(gr => gr.ts.length).map(gr => {
    let need = [];
    try {
      if (!gr.unw && gr.current != null && !gr.done && !gr.final) need = (gr.g.scale || []).filter(x => isNum(Number(x[1])) && Number(x[1]) > 0).slice(0, 12).map(x => {
        const n = gr.need(Number(x[1])); return n == null ? "" : `${x[0]} (${fmtP(Number(x[1]))}): ${n <= 0 ? "already locked in" : n > 100 ? "out of reach" : "needs " + fmtN(n) + " on the rest"}`;
      }).filter(Boolean);
    } catch(e) { need = []; }
    return {courseId: gr.c.id, line: `${courseLabel(gr.c)}: ${gr.current != null ? "current " + fmtP(gr.current) + (letterOf(gr.current, gr.g.scale) ? " (" + letterOf(gr.current, gr.g.scale) + ")" : "") + " on " + fmtW(gr.wMarked) + " of the course marked" : "no marks yet"}; pass mark ${fmtP(gr.g.pass)}${gr.g.goal != null ? ", goal " + fmtP(gr.g.goal) : ""}. ${gradeLine(gr)}${zeroNote(gr) ? " " + zeroNote(gr) : ""}${need.length ? " For each letter, on the remaining " + fmtW(gr.remaining) + ": " + need.join("; ") + "." : ""}`};
  });
  // For the course cards and a course's header
  window.SBGRADES.schoolPass = list => {
    const u = [...new Set((list || []).filter(isNum).map(Number))];
    if ((list || []).length < 2 || u.length !== 1 || gset().passSrc === "user" || r1(gset().pass) === r1(u[0])) return;
    saveG({pass: r1(u[0]), passSrc: "school"}); scheduleRender();
  };
  // Every piece of work with a mark, for the AI: the same marks the Grade Tracker uses
  // (weightEst: the weight is an estimate from points, not from the school or syllabus, so the AI says so)
  window.SBGRADES.items = () => { try { grades(); } catch (e) {} return allTasks().filter(t => markPct(t) != null && !t.prepFor).map(t => {
    const c = courseOf(t.courseId), pct = markPct(t), w = wOf(t);
    return {id: t.id, title: t.title, type: t.type, course: c ? courseLabel(c) : "", due: t.due || "", weight: w != null ? r1(w) : null, weightEst: w != null && (inPts(t) || weightGuessed(t)), pct: r1(pct), mark: fmtMark(t.mark), letter: c ? letterOf(pct, gradingOf(c).scale) : ""};
  }); };
  window.SBGRADES.waiting = () => waitingOf(grades()).map(t => ({title: t.title, course: courseOf(t.courseId) ? courseLabel(courseOf(t.courseId)) : "", weight: wOf(t), ago: waitAgo(t)}));
  window.SBGRADES.goalHtml = c => { try { const gr = courseGrade(c); return gr.ts.length && !gr.g.pf && !gr.unw ? goalField(c, gr) : ""; } catch (e) { return ""; } };
  window.SBGRADES.now = c => { try { const gr = courseGrade(c); if (!gr.ts.length) return null; return {pct: gr.current, letter: gr.current != null ? letterOf(gr.current, gr.g.scale) : "", marked: gr.wMarked, goal: gr.g.pf ? null : gr.g.goal, unw: gr.unw, withZeros: gr.withZeros, late3: (gr.late3 || []).map(t => t.id), missed: (gr.missed || []).map(t => t.id), fmt: fmtP, line: gradeLine(gr), risk: gr.risk, done: gr.done}; } catch (e) { return null; } };
  // The Grades tab of one course
  function gradeCard(c){
    const gr = courseGrade(c), g = gr.g, L = p => letterOf(p, g.scale);
    const settingsBtn = `<button class="btn small" data-act="g-paste" data-id="${esc(c.id)}">Paste Grades</button> <button class="btn small" data-act="g-course-set" data-id="${esc(c.id)}">Grade Settings</button>`;
    // marks on work with no grade weight yet (like a quiz mark that isn't on the school site's Grades page): listed, not counted
    const loose = gr.loose, nwN = loose.filter(t => !bonusItem(t)).length;
    const looseNote = nwN ? `<p class="mini gr-nw-note" style="margin:6px 0 0">${nwN === 1 ? "The mark" : `The ${nwN} marks`} marked <b>No weight yet</b> ${nwN === 1 ? "isn't" : "aren't"} counted in your course grade. ${nwN === 1 ? "It counts" : "They count"} as soon as ${nwN === 1 ? "it has" : "they have"} a weight: from your school site's Grades page when it's posted there, from the syllabus, or added by you (Advanced Settings).</p>` : "";
    if (!gr.ts.length && loose.length) return `<section class="gr-card" aria-label="Grades"><div class="gr-headrow"><h3>Your Marks</h3><span class="spacer"></span>${settingsBtn}</div><div class="gr-sub"><h4>Marked <span class="n">${loose.length}</span></h4><ul class="gr-work">${gradeRows(loose)}</ul>${looseNote}</div><p class="mini" style="margin:8px 0 0">Pass mark: <b>${fmtP(g.pass)}</b>.</p></section>`;
    // excused work is listed with the marks, with an Excused pill, and counts for nothing
    const exc = gr.exc, excRows = exc.length ? gradeRows(exc) : "";
    if (gr.unw) return `<section class="gr-card" aria-label="Grades">
      <div class="gr-headrow"><h3>Where You Stand</h3><span class="spacer"></span>${settingsBtn}</div>
      <div class="gr-top">
        <div class="gr-stat"><span class="gr-k">Unweighted Average</span>${gr.current != null ? `<span class="gr-v">${fmtP(gr.current)}${L(gr.current) ? ` <span class="gr-l">${esc(L(gr.current))}</span>` : ""}</span>` : ""}<span class="mini">of ${gr.unw} ${gr.unw === 1 ? "mark" : "marks"}, each counted the same</span></div>
        <div class="gr-stat gr-pass"><span class="gr-k">Pass Mark</span><span class="gr-v">${fmtP(g.pass)}</span>${passGap(gr)}</div>
      </div>
      ${ptsNote(gr)}
      ${breakdownHtml(gr)}
      <div class="gr-sub"><h4>Marked <span class="n">${gr.ts.length + exc.length}</span></h4><ul class="gr-work">${gradeRows(gr.ts)}${excRows}</ul></div>
    </section>`;
    if (!gr.ts.length) return `<section class="gr-card gr-empty" aria-label="Grades"><p style="margin:0">Add a <b>Grade Weight</b> to assignments, quizzes and exams (in Advanced Settings on each task) to track your grade and see what you need on the rest. Pass mark: <b>${fmtP(g.pass)}</b>.</p><div class="gr-acts">${settingsBtn}</div></section>`;
    // extra credit is listed with the rest, under Marked, Waiting for a Mark or Coming Up, with its own pill
    const marked = gr.ts.concat(gr.xc).filter(t => markPct(t) != null), unmarked = gr.ts.concat(gr.xc).filter(t => markPct(t) == null && !excused(t));
    const need = needLines(gr), sw = biggestSwing(gr);
    // what's handed in or past its due time waits for its mark; the rest is still coming up
    const waitL = unmarked.filter(t => t.status === "done" || (gr.missed || []).includes(t) || (isDate(t.due) && dueDate(t) < new Date())), soonL = unmarked.filter(t => !waitL.includes(t));
    // Projected Final is shown only when it says something the current grade doesn't (they're usually the same)
    const projSame = gr.projected == null || gr.current == null || fmtP(gr.projected) === fmtP(gr.current);
    if (sw) need.push(`<b>Biggest Swing:</b> ${esc(sw.t.title)} is worth ${fmtW(sw.share)} of the course. Every 10 points on it moves your final grade by ${r1(sw.per10)}.`);
    if (gr.curve) need.push(curveLine(gr));
    if (gr.R.drops.length || gr.R.bonus.pts > 0) need.push(`<b>Grading rules:</b> ${esc(rulesText(gr.R))}. ${gr.ruled ? "These numbers already count them." : "They start counting once there are more items than the rule drops."} <button type="button" class="link-btn" data-act="g-course-set" data-id="${esc(c.id)}">Change</button>`);
    return `<section class="gr-card${gr.risk ? " gr-" + gr.risk : ""}" aria-label="Grades">
      <div class="gr-headrow"><h3>Where You Stand</h3>${riskPill(gr.risk)}${gr.curve ? ` <span class="pill gr-curve-pill" title="${esc(gr.curve.k === "mean" ? "Curved to a class average: an estimate, not counted yet" : "This course is curved, and the numbers here count it")}">${gr.curve.k === "mean" ? "Curve Expected" : "Curved"}</span>` : ""}<span class="spacer"></span>${settingsBtn}</div>
      <div class="gr-top">
        <div class="gr-stat"><span class="gr-k">Current Grade</span>${gr.current != null ? `<span class="gr-v">${fmtP(gr.current)}${L(gr.current) ? ` <span class="gr-l">${esc(L(gr.current))}</span>` : ""}</span><span class="mini">on ${fmtW(gr.wMarked)} of the course marked so far${gr.ruled && gr.R.bonus.got > 0 && gr.base != null ? `, with your ${fmtW(gr.R.bonus.got)} bonus (${fmtP(gr.base)} + ${fmtW(gr.R.bonus.got)})` : ""}${projSame && !gr.done && gr.current != null ? `. You could finish between ${fmtP(gr.minFinal)} and ${fmtP(gr.maxFinal)}` : ""}</span>${zeroNote(gr) ? `<span class="mini gr-zero-note">${esc(zeroNote(gr))}</span>` : ""}` : `<span class="gr-v gr-none">No Marks Yet</span><span class="mini">Add a mark below</span>`}</div>
        ${projSame ? "" : `<div class="gr-stat"><span class="gr-k">Projected Final</span>${gr.projected != null ? `<span class="gr-v">${fmtP(gr.projected)}${L(gr.projected) ? ` <span class="gr-l">${esc(L(gr.projected))}</span>` : ""}</span><span class="mini">${gr.done ? "all work marked" : `if you keep this up. Possible range ${fmtP(gr.minFinal)} to ${fmtP(gr.maxFinal)}`}</span>` : `<span class="gr-v gr-none">Not Yet</span><span class="mini">Needs a first mark</span>`}</div>`}
        <div class="gr-stat gr-pass"><span class="gr-k">Pass Mark</span><span class="gr-v">${fmtP(g.pass)}</span>${passGap(gr)}</div>
      </div>
      ${ptsNote(gr)}
      ${g.pf ? "" : goalAsk(gr) || goalField(c, gr)}
      ${g.pf || !window.SBFIX ? "" : SBFIX.btnHtml(gr)}
      ${gradeBar(gr)}
      ${need.length ? `<div class="gr-sub"><h4>What You Need</h4><ul class="gr-need">${need.map(x => `<li>${x}</li>`).join("")}</ul></div>` : ""}
      ${breakdownHtml(gr)}
      ${whatIfHtml(gr)}
      <div class="gr-sub"><h4>Marked <span class="n">${marked.length + loose.length + exc.length}</span></h4>${marked.length + loose.length + exc.length ? `<ul class="gr-work">${gradeRows(marked, null, gr.dropped)}${gradeRows(loose)}${excRows}</ul>${looseNote}${exc.length && gr.wExc > 0 ? `<p class="mini" style="margin:6px 0 0">Excused work isn't counted: your grade is out of the other ${fmtW(gr.D)} of the course, so each item left counts a little more.</p>` : exc.length ? `<p class="mini" style="margin:6px 0 0">Excused work isn't counted toward your grade.</p>` : ""}` : `<p class="mini" style="margin:0">Nothing marked yet.</p>`}</div>
      ${waitL.length || !soonL.length ? `<div class="gr-sub"><h4>Waiting for a Mark <span class="n">${waitL.length}</span></h4>${waitL.length ? `<ul class="gr-work">${gradeRows(waitL, sw && sw.t.id, null, gr.missed)}</ul>` : `<p class="mini" style="margin:0">Every graded item has a mark. Weights add up to ${fmtW(gr.wAll)}.</p>`}</div>` : ""}
      ${soonL.length ? `<div class="gr-sub"><h4>Coming Up <span class="n">${soonL.length}</span></h4><ul class="gr-work">${gradeRows(soonL, sw && sw.t.id, null, null, true)}</ul></div>` : ""}
    </section>`;
  }
  // One target grade per course (grading.goal), set from the course page, the Grades tab or Grade Settings: one check and one message for all
  function goalCheck(raw){
    raw = String(raw == null ? "" : raw).trim(); if (raw === "") return {v: null};
    const v = Number(raw);
    if (!isFinite(v)) return {err: "Enter the target as a number, like 85"};
    if (v > 100) return {err: "A target can be at most 100%"};
    if (v <= 0) return {err: "A target has to be more than 0%"};
    return {v};
  }
  // The Target Grade field on a course page and its Grades tab (blank clears it). A rejected entry stays in the box with
  // the reason under it (ui.goalErr) until it's fixed, so a redraw can't make it look accepted or silently dropped
  function goalField(c, gr){
    const bad = ui.goalErr && ui.goalErr.cid === c.id ? ui.goalErr : null;
    gr = gr || courseGrade(c); const g = gr.g, gs = goalShort(gr), gg = goalGap(gr), ng = g.goal != null && !gr.done && gr.current != null ? gr.need(g.goal) : null;
    const note = g.goal == null ? "What you're aiming for. Today's Plan gives more time to courses falling short."
      : gs ? `${gs.under > 0.05 ? `${r1(gs.under)} pt${r1(gs.under) === 1 ? "" : "s"} under it now` : "You need better than your average so far"}, so Today's Plan gives this course more time.`
      : ng != null && ng > 100 ? "Out of reach now, even with full marks on the rest."
      : gg ? (gg.gap >= 0 ? `On track: ${gg.text}.` : gg.text + ".") : "Shows how you're doing once there's a mark.";
    return `<div class="gr-target"><label class="gr-target-l" for="goalIn-${esc(c.id)}">Target Grade</label><span class="gr-target-in"><input type="number" id="goalIn-${esc(c.id)}" data-goal-in="${esc(c.id)}" min="1" max="100" step="0.5" inputmode="decimal" placeholder="None" value="${bad ? esc(bad.raw) : g.goal != null ? esc(r1(g.goal)) : ""}" aria-describedby="goalNote-${esc(c.id)}"${bad ? ' aria-invalid="true"' : ""}><span aria-hidden="true">%</span></span><span class="mini gr-target-n${bad ? " err" : gs ? " short" : ""}" id="goalNote-${esc(c.id)}"${bad ? ' role="alert"' : ""}>${esc(bad ? bad.err + (g.goal != null ? `. Your target is still ${fmtP(g.goal)}.` : ".") : note)}</span></div>`;
  }
  document.addEventListener("change", e => {
    const el = e.target; if (!el || !el.matches || !el.matches("[data-goal-in]")) return;
    const c = courseOf(el.dataset.goalIn); if (!c) return;
    // a number box holding text reports "" but flags badInput: that's a mistake, not clearing the target
    const raw = el.validity && el.validity.badInput ? "?" : String(el.value || "").trim(), chk = goalCheck(raw), v = chk.v;
    if (chk.err) { ui.goalErr = {cid: c.id, raw: raw === "?" ? "" : raw, err: chk.err}; toast(chk.err); render(); return; }
    if (ui.goalErr && ui.goalErr.cid === c.id) { ui.goalErr = null; render(); }
    const cur = gradingOf(c).goal; if ((cur == null && v == null) || (cur != null && v != null && r1(cur) === r1(v))) return;
    const n = clone(c); n.grading = Object.assign({}, n.grading || {}, {goal: v == null ? null : r1(v)});
    applyChanges([{kind: "course", id: c.id, after: n}], v == null ? "Target grade cleared" : `Target grade set to ${fmtP(v)}`);
  });
  // Once a course has marks and no goal, ask what the student is aiming for
  const GOAL_NO = "studyboard:goalAskNo";
  const goalNo = () => { try { return JSON.parse(localStorage.getItem(GOAL_NO) || "[]") || []; } catch (e) { return []; } };
  function goalAsk(gr){
    const c = gr.c, g = gr.g;
    if (g.pf || g.goal != null || gr.current == null || gr.done || goalNo().includes(c.id)) return "";
    const sc = g.scale.filter(x => Number(x[1]) > g.pass).sort((a, b) => Number(a[1]) - Number(b[1])), cur = letterOf(gr.current, g.scale);
    let k = sc.findIndex(x => x[0] === cur); if (k < 0) k = 0;
    const picks = sc.slice(k, k + 3);
    return `<div class="gr-goal-ask" role="group" aria-label="Set a goal"><span><b>What Grade Are You Aiming For?</b><span class="mini">Set a goal and Studyboard shows what you need on the rest.</span></span>
      <span class="chips">${picks.map(x => `<button type="button" class="chip" data-act="g-goal" data-cid="${esc(c.id)}" data-id="${esc(Number(x[1]))}">${esc(x[0])} ${esc(r1(Number(x[1])))}%</button>`).join("")}<button type="button" class="chip" data-act="g-course-set" data-id="${esc(c.id)}">Other</button><button type="button" class="link-btn" data-act="g-goal-no" data-id="${esc(c.id)}">Not Now</button></span></div>`;
  }
  hook("act", (act, el, id) => {
    if (act === "g-goal") { const c = courseOf(el.dataset.cid); if (!c) return true; if (ui.goalErr && ui.goalErr.cid === c.id) ui.goalErr = null; const n = clone(c); n.grading = Object.assign({}, n.grading || {}, {goal: r1(Number(id))}); applyChanges([{kind: "course", id: c.id, after: n}], `Goal set to ${fmtP(Number(id))}`); return true; }
    if (act === "g-goal-no") { try { localStorage.setItem(GOAL_NO, JSON.stringify(goalNo().concat(id).slice(-100))); } catch (e) {} render(); return true; }
    return false;
  });
  document.addEventListener("toggle", e => { const d = e.target; if (d && d.classList && d.classList.contains("gr-list")) { ui.grListOpen = ui.grListOpen || {}; ui.grListOpen[d.dataset.cid] = d.open; } }, true);
  /* Courses: a Grades tab, on the course list and inside each course */
  const courseTabs = (cur, labels) => `<div class="bview-tabs cd-tabs" role="tablist" aria-label="Courses view">${labels.map(([k, l]) => `<button type="button" role="tab" data-act="course-tab" data-id="${k}" aria-selected="${cur === k}">${l}</button>`).join("")}</div>`;
  // recordings that belong to a class are listed under it, not again in Other Recordings
  const lecturesSkip = c => { const loose = new Set(SBCLS.looseRecs(c)); return Object.values(state.files).filter(f => f.courseId === c.id && f.folderId === "lectures" && !loose.has(f.id)).map(f => f.id); };
  const origDetail = viewCourseDetail;
  viewCourseDetail = function(c){
    const html = origDetail.apply(this, arguments);
    const tab = (ui.courseTab === "grades" || (ui.courseTab === "lectures" && window.SBLEC)) && ui.courseTabFor === c.id ? ui.courseTab : "info";
    // the tabs sit inside the course header (<!--cd-tabs-->), the same header on every tab; the page body starts at <!--cd-body-->
    const mb = html.indexOf("<!--cd-body-->");
    if (mb >= 0) {
      const tabsM = courseTabs(tab, [["info", "Overview"], ["grades", "Grades"]].concat(window.SBLEC ? [["lectures", "Classes"]] : []));
      const head = html.slice(0, mb).replace("<!--cd-tabs-->", tabsM), body = html.slice(mb);
      if (tab === "grades") { try { return head + (c.dropped ? `<p class="mini gr-drop-note" role="note" style="margin:0 0 10px"><b>Dropped (W).</b> This course is left out of your average and GPA. Its marks are kept here.</p>` : "") + gradeCard(c); } catch (err) { console.warn("grades: card", err); return html; } }
      if (tab === "lectures") return head + (window.SBCLS ? SBLEC.draftsHtml(c) + SBCLS.listHtml(c) + SBLEC.listHtml(c, {quiet: true, noDrafts: true, title: "Other Recordings", skip: new Set(lecturesSkip(c))}) : SBLEC.listHtml(c));
      return head + body;
    }
    const k = html.indexOf('<div class="row-actions">'), e = k >= 0 ? html.indexOf("</div>", k) : -1;
    if (e < 0) return html;
    const head = html.slice(0, e + 6), rest = html.slice(e + 6);
    const tabs = courseTabs(tab, [["info", "Overview"], ["grades", "Grades"]].concat(window.SBLEC ? [["lectures", "Classes"]] : []));
    if (tab === "lectures") return head + tabs + (window.SBCLS ? SBLEC.draftsHtml(c) + SBCLS.listHtml(c) + SBLEC.listHtml(c, {quiet: true, noDrafts: true, title: "Other Recordings", skip: new Set(lecturesSkip(c))}) : SBLEC.listHtml(c));
    if (tab === "grades") { try { return head + tabs + (c.dropped ? `<p class="mini gr-drop-note" role="note" style="margin:0 0 10px"><b>Dropped (W).</b> This course is left out of your average and GPA. Its marks are kept here.</p>` : "") + gradeCard(c); } catch (err) { console.warn("grades: card", err); return html; } }
    return head + tabs + rest;
  };
  const origCourses = viewCourses;
  viewCourses = function(){
    const html = origCourses.apply(this, arguments);
    if (ui.courseId) return html;
    // Writing Studio sits in Courses, beside Files
    if (ui.courseTab === "writing" && typeof rvWriting === "function" && rvWriting()) return SBWRITE.reviewHtml();
    if (!coursesArr().length && !droppedCourses().length) return html;
    if (ui.courseTab === "grades") { try { return gradesPage(); } catch (err) { console.warn("grades: page", err); return html; } }
    return html;
  };
  /* GPA, credits and past terms */
  // The GPA scale: 4 or 4.3, or 0 when GPA is off (the default for UK degree classes)
  const gpaMax = () => { const v = gset().gpa; return v === "off" ? 0 : v === "4.3" ? 4.3 : v === "4.0" ? 4 : scaleRegion() === "uk" ? 0 : 4; };
  const fmtG = v => v == null ? "" : (Math.round(v * 100) / 100).toFixed(2);
  const fmtCr = v => String(Math.round(Number(v) * 100) / 100);
  const terms = () => (Array.isArray(gset().terms) ? gset().terms : []).filter(t => t && typeof t === "object" && t.id).slice().sort((a, b) => (Number(b.at) || 0) - (Number(a.at) || 0));
  // A course's grade now, and where it's heading (its final once everything is marked)
  const nowOf = gr => gr.current == null ? null : gr.done ? gr.minFinal : gr.current;
  const finalOf = gr => gr.current == null ? null : gr.done ? gr.minFinal : gr.projected != null ? gr.projected : gr.current;
  // One stored term: {gpa, credits, rows}
  function termGpa(t, def, max){
    if (t.manual) { const ok = isNum(t.gpa) && Number(t.credits) > 0; return {gpa: isNum(t.gpa) ? Number(t.gpa) : null, credits: Number(t.credits) || 0, rows: ok ? [{v: Number(t.gpa), cr: Number(t.credits)}] : []}; }
    const rows = max ? (t.courses || []).map(x => ({v: GRULES.points(x.letter, max), cr: isNum(x.credits) ? Number(x.credits) : def})).filter(r => r.v != null) : [];
    return {gpa: GRULES.avg(rows, def), credits: rows.reduce((s, r) => s + (r.cr > 0 ? r.cr : 0), 0), rows};
  }
  // Averages, GPA and history across the term. Courses with no credits count as the typical credits of the rest.
  function termStats(all){
    const max = gpaMax(), T = terms();
    const crs = all.map(gr => gr.c.credits).concat([].concat(...T.map(t => (t.courses || []).map(x => x.credits))));
    const anyCr = crs.some(isNum), def = anyCr ? GRULES.typical(crs) : 1;
    const marked = all.filter(gr => gr.current != null);
    const ptsRows = f => marked.map(gr => ({v: GRULES.points(letterOf(f(gr), gr.g.scale), max), cr: isNum(gr.c.credits) ? Number(gr.c.credits) : def})).filter(r => r.v != null);
    const nowRows = max ? ptsRows(nowOf) : [], projRows = max ? ptsRows(finalOf) : [];
    const past = T.map(t => termGpa(t, def, max)), pastRows = [].concat(...past.map(p => p.rows));
    // the past terms next to this one: a course saved with Save This Term that's still in your courses counts once, as this term's
    const live = new Set(marked.map(gr => gr.c.id));
    const pastX = [].concat(...T.map(t => termGpa(t.manual ? t : Object.assign({}, t, {courses: (t.courses || []).filter(x => !(x.cid && live.has(x.cid)))}), def, max).rows));
    return {max, def, anyCr, T, past, pastX, projRows, marked,
      weighted: marked.some(gr => isNum(gr.c.credits)), noCr: all.filter(gr => gr.ts.length && !isNum(gr.c.credits)),
      avg: GRULES.avg(marked.map(gr => ({v: gr.current, cr: gr.c.credits})), def),
      n: nowRows.length, gpaNow: GRULES.avg(nowRows, def), gpaProj: GRULES.avg(projRows, def),
      pastGpa: pastRows.length ? GRULES.avg(pastRows, def) : null, cum: pastRows.length ? GRULES.avg(pastX.concat(projRows), def) : null};
  }
  // A term record from courses' grades now: finals, or projected finals where marks are still to come
  function termRecord(name, ids){
    const courses = ids.map(id => state.courses[id]).filter(Boolean).map(c => {
      // a dropped course is kept as W (withdrawn): no GPA points, so it's left out of the GPA
      if (c.dropped) return {cid: c.id, name: c.name || courseLabel(c), code: c.code || "", credits: isNum(c.credits) ? Number(c.credits) : null, pct: null, letter: "W", est: false, dropped: String(c.dropped)};
      const gr = courseGrade(c), p = finalOf(gr); if (p == null) return null;
      return {cid: c.id, name: c.name || courseLabel(c), code: c.code || "", credits: isNum(c.credits) ? Number(c.credits) : null, pct: r1(p), letter: letterOf(p, gr.g.scale), est: !gr.final};
    }).filter(Boolean);
    return courses.length ? {id: uid(), name: String(name || "").trim().slice(0, 40) || "Past Term", at: Date.now(), courses} : null;
  }
  // Saving a term with the same name as a saved one replaces it
  function saveTerm(rec){
    const all = Array.isArray(gset().terms) ? gset().terms.slice() : [];
    // its own entry first: renaming a term to another one's name must not write over that other term
    let k = all.findIndex(t => t && t.id === rec.id);
    if (k < 0) k = all.findIndex(t => t && !t.manual && !rec.manual && String(t.name).toLowerCase() === String(rec.name).toLowerCase());
    if (k >= 0) all[k] = Object.assign({}, rec, {id: all[k].id}); else all.push(rec);
    saveG({terms: all.slice(-60)}); scheduleRender();
  }
  const dropTerm = id => { saveG({terms: (gset().terms || []).filter(t => t && t.id !== id)}); scheduleRender(); };
  window.SBGRADES.rulesText = r => rulesText(GRULES.norm(r));
  // a syllabus's breakdown by type, as Grade Settings' category weights (01-syllabus keeps it on the course to offer there)
  window.SBGRADES.catsFrom = catsFrom;
  // a task's share from its course's category weights (Grade Settings), or null when the course has none or the task's type isn't one
  window.SBGRADES.catShare = t => { const p = catPlan(t); return p ? p.w : null; };
  // the same with whether it's an estimate: {w, est} (est: split over the items the category is expected to have by the end of term)
  window.SBGRADES.catPlan = catPlan;
  // excused work (left out of the grade) and work that can't be handed in any more (counted as 0), for other modules
  window.SBGRADES.excused = excused; window.SBGRADES.closed = closed; window.SBGRADES.latePenFor = latePenFor;
  window.SBGRADES.snapCount = ids => ids.filter(id => { const c = state.courses[id]; return c && (!!c.dropped || courseGrade(c).current != null); }).length;
  // the term at a glance (the Progress Report's summary row in 99-pro.js): the same figures as the Grades tab's GPA strip
  window.SBGRADES.summary = () => { try { const S = termStats(grades()); return {avg: S.avg, marked: S.marked.length, max: S.max, n: S.n, gpaNow: S.gpaNow, gpaProj: S.gpaProj, fc: gpaForecast(S, grades()), pastGpa: S.pastGpa, fmtG, fmtP}; } catch (e) { return null; } };
  window.SBGRADES.snapTerm = (name, ids) => { const r = termRecord(name, ids); if (r) saveTerm(r); return !!r; };

  /* The one GPA forecast, the same number wherever the app shows one: {mid, lo, hi, cum}. It's the forecast's likeliest GPA
     (90-grade-forecast.js), which goes by how each course's marks run for each type of work. S.gpaProj, every open item at the
     course's average so far, lands on a different number and has no range, so it only stands in when there's nothing to forecast. */
  function gpaForecast(S, all){
    if (S.gpaProj == null) return null;
    let f = null; try { f = window.SBGFC ? SBGFC.gpaFc(all) : null; } catch (e) { f = null; }
    const mid = f ? f.p50 : S.gpaProj, past = S.pastX, def = S.def;
    // this term weighs what its courses with GPA points weigh: a Pass/Fail course's credits aren't in a GPA
    const crs = S.projRows.reduce((n, r) => n + (r.cr > 0 ? r.cr : 0), 0);
    return {mid, lo: f ? f.p10 : null, hi: f ? f.p90 : null, cum: S.pastGpa != null ? GRULES.avg(past.concat([{v: mid, cr: crs}]), def) : null};
  }
  function gpaStrip(S, all){
    if (!S.marked.length && S.pastGpa == null) return "";
    const of = S.max === 4.3 ? "4.3" : "4.0";
    // on phones the line under the number is left out (it stays the tile's tooltip) and the scale (or the range) sits beside the number
    const tile = (k, v, sub, by) => `<div class="gp-g"${sub ? ` title="${esc(sub)}"` : ""}><span class="gr-k">${k}</span><span class="gr-v">${v}<span class="gp-of"> ${by || "/ " + of}</span></span>${sub ? `<span class="mini">${sub}</span>` : ""}</div>`;
    // With no range to show (nothing to forecast from yet), the forecast is your average kept up: it lands on the grade you have,
    // so it only shows when missed work counted as 0 or a drop rule moves it, with the reason under it.
    const fc = gpaForecast(S, all) || {}, range = fc.lo != null && fmtG(fc.lo) !== fmtG(fc.hi), same = !range && fmtG(S.gpaNow) === fmtG(fc.mid);
    const why = () => {
      const moved = S.marked.filter(gr => !gr.done && gr.current != null && letterOf(nowOf(gr), gr.g.scale) !== letterOf(finalOf(gr), gr.g.scale));
      const nz = moved.reduce((n, gr) => n + (gr.missed || []).length, 0), dr = moved.some(gr => gr.ruled);
      return `if you keep this up${nz ? `, counting ${nz} missed item${nz === 1 ? "" : "s"} as 0` : ""}${dr ? `${nz ? " and" : ","} with your drop rules` : ""}`;
    };
    const tiles = (S.n ? (same ? tile("GPA Now", fmtG(S.gpaNow), `out of ${of}, from your grades now, and on track to stay there`) : tile("GPA Now", fmtG(S.gpaNow), `out of ${of}, from your grades now`)
        + (range ? tile("GPA Forecast", fmtG(fc.mid), `likely between ${fmtG(fc.lo)} and ${fmtG(fc.hi)}`, `${fmtG(fc.lo)}–${fmtG(fc.hi)}`) : tile("GPA Forecast", fmtG(fc.mid), why()))) : "")
      + (S.cum != null && S.max ? tile("Cumulative GPA", fmtG(fc.cum != null ? fc.cum : S.cum), `with this term · past terms ${fmtG(S.pastGpa)}`) : "");
    const k = S.noCr.length;
    const note = !k ? "" : S.anyCr ? `${k} course${k === 1 ? " has" : "s have"} no credits yet, so ${k === 1 ? "it counts" : "they count"} as ${fmtCr(S.def)} credit${S.def === 1 ? "" : "s"}.` : "Add each course's credits to weight your average and GPA by course size.";
    return `<div class="gp-gpa">${tiles}<div class="gp-gpa-foot">${note ? `<span class="mini">${note}</span>` : ""}<span class="spacer"></span><button type="button" class="btn small" data-act="gp-credits">${k ? "Add Credits" : "Credits"}</button></div></div>`;
  }
  function histHtml(S, all){
    const T = S.T, show = !!S.max;
    const rows = T.map((t, i) => { const p = S.past[i], est = (t.courses || []).some(x => x.est);
      return `<li><button type="button" class="gp-term" data-act="gp-term" data-id="${esc(t.id)}"><span class="gp-term-n"><b>${esc(t.name)}</b><span class="mini">${t.manual ? "Earlier record" : `${(t.courses || []).length} course${(t.courses || []).length === 1 ? "" : "s"}`}${p.credits ? ` · ${fmtCr(p.credits)} credit${p.credits === 1 ? "" : "s"}` : ""}${est ? " · some grades were projected" : ""}</span></span>${show && p.gpa != null ? `<span class="gp-term-g"><b>${fmtG(p.gpa)}</b><span class="mini">GPA</span></span>` : ""}</button></li>`; }).join("");
    return `<section class="gp-hist" aria-labelledby="gpHistH"><div class="gp-sec-h"><h3 class="fsec" id="gpHistH">Past Terms</h3><span class="spacer"></span><button type="button" class="btn small" data-act="gp-term-save">Save This Term</button><button type="button" class="btn small" data-act="gp-term-add">Add an Earlier Record</button></div>
      ${T.length ? `<ul class="gp-terms">${rows}</ul>${show && S.pastGpa != null ? `<p class="mini" style="margin:8px 0 0">Cumulative GPA across past terms: <b>${fmtG(S.pastGpa)}</b>${S.cum != null && S.n ? `. With this term's forecast: <b>${fmtG(((all && gpaForecast(S, all)) || {}).cum || S.cum)}</b>` : ""}.</p>` : ""}`
        : `<p class="mini" style="margin:0">Save each term to track your cumulative GPA.</p>`}</section>`;
  }
  function creditsSheet(){
    const cs = coursesArr(); if (!cs.length) return;
    openSheet(`<form class="sheet">${head("Course Credits")}<div class="sheet-body">
      <p class="mini" style="margin:0">Credits (or units) for each course, from your course calendar or transcript. They weight your average and GPA by course size. Leave one blank if you're not sure, or enter 0 to leave a course out, like one you're auditing.</p>
      ${typeof SBCREDSHOT !== "undefined" && SBCREDSHOT.can() ? `<div class="gp-cr-shot"><button type="button" class="btn small" data-cr-shot>Fill From a Screenshot</button><span class="mini" id="gpCrShotMsg" role="status">A screenshot of your schedule, registration page or transcript${SBCREDSHOT.ai() ? "" : ", read on this device"}. You can also paste one here.</span><input type="file" id="gpCrShotFile" accept="image/*" hidden></div>` : ""}
      <div class="gp-cr-list">${cs.map(c => `<label class="gp-cr-row" style="--c:${esc(c.color)}"><span class="gp-cr-n"><b>${esc(courseLabel(c))}</b>${c.name && c.name !== courseLabel(c) ? ` <span class="mini">${esc(c.name)}</span>` : ""}</span><input type="number" name="cr-${esc(c.id)}" min="0" max="30" step="0.25" inputmode="decimal" value="${isNum(c.credits) ? esc(c.credits) : ""}" placeholder="—" aria-label="Credits for ${esc(c.name)}"></label>`).join("")}</div></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit>Save</button></div></form>`, fd => {
      const ch = [];
      for (const c of cs) {
        const v = String(fd.get("cr-" + c.id) || "").trim();
        if (v && (!isNum(v) || Number(v) < 0 || Number(v) > 30)) { toast(`Enter credits between 0 and 30 for ${courseLabel(c)}`); return false; }
        const nv = v ? Number(v) : null;
        if ((isNum(c.credits) ? Number(c.credits) : null) !== nv) ch.push({kind: "course", id: c.id, after: Object.assign(clone(c), {credits: nv})});
      }
      if (ch.length) applyChanges(ch, "Credits saved");
    });
    try { if (typeof SBCREDSHOT !== "undefined") SBCREDSHOT.bind(cs); } catch (e) {}
  }
  // Save this term's grades to Past Terms
  function termSaveSheet(){
    const list = coursesArr().concat(droppedCourses()).map(c => ({c, gr: courseGrade(c)})).filter(x => x.c.dropped || x.gr.current != null);
    if (!list.length) { toast("Add a mark first. Past Terms keeps each course's final grade."); return; }
    const guess = typeof seasonGuess === "function" ? seasonGuess() : "";
    openSheet(`<form class="sheet">${head("Save This Term")}<div class="sheet-body">
      <p class="mini" style="margin:0">Keeps a record of each course's grade for your cumulative GPA. Courses with marks still to come use their projected final; you can change any of it later. Your courses stay as they are.</p>
      <label class="f"><span class="lh">Term Name ${REQ}</span><input type="text" name="term" required maxlength="40" value="${esc(guess)}"></label>
      <fieldset><legend>Courses</legend><div class="nt-list">${list.map(({c, gr}) => { const p = finalOf(gr), L = letterOf(p, gr.g.scale);
        return `<label class="mi-check nt-row" style="--c:${esc(c.color)}"><input type="checkbox" name="c" value="${esc(c.id)}" checked><span class="sd"></span><span><b>${esc(courseLabel(c))}</b> <span class="mini">${c.dropped ? "W, dropped, not in GPA" : `${fmtP(p)}${L ? " " + esc(L) : ""}${gr.final ? ", final" : gr.done ? ", so far" : ", projected"}`}${isNum(c.credits) ? `, ${fmtCr(c.credits)} credit${Number(c.credits) === 1 ? "" : "s"}` : ""}</span></span></label>`; }).join("")}</div></fieldset></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit>Save Term</button></div></form>`, fd => {
      const ids = fd.getAll("c"); if (!ids.length) { toast("Pick at least one course"); return false; }
      const name = String(fd.get("term") || "").trim(), had = terms().some(t => !t.manual && t.name.toLowerCase() === name.toLowerCase());
      const r = termRecord(name, ids); if (!r) return false;
      saveTerm(r); toast(had ? `${r.name} updated in Past Terms` : `${r.name} saved to Past Terms`);
    });
  }
  // An earlier record (GPA and credits from before Studyboard), or editing a saved term
  function termSheet(id){
    const t = id ? terms().find(x => x.id === id) : {id: "", manual: true, name: "Before Studyboard", gpa: null, credits: null};
    if (!t) return;
    const max = gpaMax() || 4.3;
    const body = t.manual ? `<p class="mini" style="margin:0">Your GPA and total credits so far, from your transcript. They count toward your cumulative GPA.</p>
        <label class="f"><span class="lh">Name ${REQ}</span><input type="text" name="term" required maxlength="40" value="${esc(t.name)}"></label>
        <label class="f"><span class="lh">GPA ${REQ} <span class="hint">out of ${max === 4.3 ? "4.3" : "4.0"}</span></span><input type="number" name="gpa" required min="0" max="${max}" step="0.01" inputmode="decimal" value="${isNum(t.gpa) ? esc(t.gpa) : ""}"></label>
        <label class="f"><span class="lh">Credits ${REQ} <span class="hint">total credits that GPA covers</span></span><input type="number" name="credits" required min="0.25" max="999" step="0.25" inputmode="decimal" value="${isNum(t.credits) ? esc(t.credits) : ""}"></label>`
      : `<label class="f"><span class="lh">Term Name ${REQ}</span><input type="text" name="term" required maxlength="40" value="${esc(t.name)}"></label>
        <div class="gp-tc-head" aria-hidden="true"><span>Course</span><span>Letter</span><span>Credits</span><span></span></div>
        <div class="gp-tc-list">${(t.courses || []).map((x, i) => `<div class="gp-tc-row"><span class="gp-tc-n"><b>${esc(x.code || x.name)}</b><span class="mini">${isNum(x.pct) ? fmtP(Number(x.pct)) : ""}${x.est ? " projected" : ""}</span></span>
          <label><span class="sr">Letter for ${esc(x.name)}</span><input type="text" name="tl-${i}" maxlength="4" value="${esc(x.letter || "")}" autocapitalize="characters" spellcheck="false" data-noenter></label>
          <label><span class="sr">Credits for ${esc(x.name)}</span><input type="number" name="tc-${i}" min="0" max="30" step="0.25" inputmode="decimal" value="${isNum(x.credits) ? esc(x.credits) : ""}" placeholder="—" data-noenter></label>
          <label class="mi-check"><input type="checkbox" name="tx-${i}"><span class="sr">Remove ${esc(x.name)}</span><span aria-hidden="true">Remove</span></label></div>`).join("")}</div>
        <p class="mini" style="margin:0">Change a letter to match your transcript. The GPA uses each letter and its credits.</p>`;
    openSheet(`<form class="sheet">${head(id ? "Edit Past Term" : "Add an Earlier Record")}<div class="sheet-body">${body}</div>
      <div class="sheet-foot">${id ? `<button type="button" class="btn danger" id="gpTermDel">Delete</button>` : ""}<span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit>Save</button></div></form>`, fd => {
      const name = String(fd.get("term") || "").trim().slice(0, 40); if (!name) return false;
      if (t.manual) {
        const g = Number(fd.get("gpa")), cr = Number(fd.get("credits"));
        if (!isNum(fd.get("gpa")) || g < 0 || g > max) { toast(`Enter a GPA from 0 to ${max}`); return false; }
        if (!(cr > 0) || cr > 999) { toast("Enter the credits that GPA covers"); return false; }
        saveTerm(Object.assign({}, t, {id: t.id || uid(), name, gpa: g, credits: cr, at: Number(t.at) || 0, manual: true}));
        toast(id ? "Saved" : `${name} added to Past Terms`); return;
      }
      const courses = [];
      for (let i = 0; i < (t.courses || []).length; i++) {
        if (fd.get("tx-" + i)) continue;
        const L = String(fd.get("tl-" + i) || "").trim().toUpperCase().replace(/\s+/g, ""), cv = String(fd.get("tc-" + i) || "").trim();
        if (cv && (!isNum(cv) || Number(cv) < 0 || Number(cv) > 30)) { toast("Enter credits between 0 and 30"); return false; }
        courses.push(Object.assign({}, t.courses[i], {letter: L.slice(0, 4), credits: cv ? Number(cv) : null}));
      }
      if (!courses.length) { dropTerm(t.id); toast(`${t.name} removed from Past Terms`); return; }
      saveTerm(Object.assign({}, t, {name, courses})); toast("Saved");
    });
    const del = $("#gpTermDel");
    if (del) del.addEventListener("click", () => { const was = clone(t); dlg.close(); dropTerm(t.id); toast(`${t.name} removed from Past Terms`, () => { saveTerm(was); toast("Undone"); }); });
  }

  /* Ask AI about my grades */
  const AI_ASK = {
    sum: {label: "Summarize My Term", sys: "Write 3 to 5 short bullet points on how the student's term is going: overall standing, the strongest and weakest courses, how marks have moved, and anything close to a pass mark or goal."},
    focus: {label: "Where Should I Focus?", sys: "Write 2 to 4 short bullet points, most important first, on where to put effort next to protect or raise grades. Weigh how much each upcoming item is worth, how soon it's due, and how close each course is to its pass mark or goal. Each point names the course and the item and says why in one sentence."}
  };
  function aiContext(){
    const all = grades(), S = termStats(all), L = [`Today is ${todayISO()}.`];
    if (S.max && S.n) L.push(`Term GPA from grades now: ${fmtG(S.gpaNow)}; forecast: ${fmtG((gpaForecast(S, all) || {}).mid)} (out of ${S.max}).`);
    if (S.max && S.pastGpa != null) L.push(`Cumulative GPA from past terms: ${fmtG(S.pastGpa)}.`);
    if (S.avg != null) L.push(`${S.weighted ? "Credit-weighted average" : "Average"} across courses with marks: ${fmtP(S.avg)}.`);
    all.filter(gr => gr.ts.length).forEach(gr => {
      const c = gr.c, g = gr.g, Lt = p => letterOf(p, g.scale) ? " " + letterOf(p, g.scale) : "";
      const risk = {risk: "pass mark at risk", watch: "close to the pass mark", out: "pass mark out of reach"}[gr.risk];
      const head = `COURSE ${courseLabel(c)}${c.name && c.name !== courseLabel(c) ? " (" + c.name + ")" : ""}${isNum(c.credits) ? ", " + fmtCr(c.credits) + " credits" : ""}: `
        + (gr.current != null ? `current ${fmtP(gr.current)}${Lt(gr.current)} on ${fmtW(gr.wMarked)} of the course marked; ${gr.final ? "final" : gr.done ? "everything listed so far is marked (not final: classes aren't over, more marks may come); so far" : "projected final"} ${fmtP(finalOf(gr))}${Lt(finalOf(gr))}; possible range ${fmtP(gr.minFinal)} to ${fmtP(gr.maxFinal)}` : "no marks yet")
        + `; pass mark ${fmtP(g.pass)}${g.goal != null ? "; goal " + fmtP(g.goal) : ""}${risk ? "; " + risk : ""}. ${gradeLine(gr)}${rulesText(gr.R) ? " Grading rules: " + rulesText(gr.R) + "." : ""}${aiEstNote(gr)}`;
      const mk = gr.marked.slice().sort(sortTasks).map(t => `${t.title} (${t.type}, ${aiWorth(t)}${t.due ? ", " + t.due : ""}): ${fmtP(markPct(t))}${gr.dropped.has(t.id) ? ", dropped" : ""}`).join("; ");
      const op = gr.open.slice().sort(sortTasks).slice(0, 10).map(t => `${t.title} (${t.type}, ${aiWorth(t)}${t.due ? ", due " + t.due : ""}${t.status === "done" ? ", handed in, waiting for a mark" : ""})`).join("; ");
      L.push(head + (zeroed(gr) ? "\n  LOOKS WRONG: every mark in this course is 0%, which almost always means the marks weren't entered or the school site sent ungraded work as 0. Don't treat it as a real failing grade." : "") + (mk ? "\n  Marked: " + mk : "") + (op ? "\n  Still to come: " + op : ""));
    });
    const J = aiJudgments(all, S);
    if (J.length) L.push("JUDGMENTS (worked out by Studyboard from the numbers above; use them as they are):\n" + J.map(x => "- " + x).join("\n"));
    return L.join("\n");
  }
  /* Verdicts the app works out itself, so the AI words them instead of judging numbers (a small model called a 2.48 GPA
     "excellent"; any model can misread a margin). Plain sentences, from the same figures the student sees. */
  const r1j = v => Math.round(v * 10) / 10;
  function gpaBand(v, max){
    const q = v / max;
    return q >= 0.9 ? "in the A range (excellent)" : q >= 0.75 ? "in the B range (good)" : q >= 0.5 ? "in the C range (fair, with room to improve)" : q >= 0.25 ? "in the D range (weak)" : "in the failing range";
  }
  const pctBand = (p, pass) => p < pass ? "below the pass mark" : p >= 90 ? "excellent" : p >= 80 ? "good" : p >= 70 ? "fair" : p - pass < 5 ? "just above the pass mark" : "weak";
  function aiJudgments(all, S){
    const J = [];
    if (S.max && S.n && S.gpaNow != null) {
      J.push(`Term GPA ${fmtG(S.gpaNow)} out of ${S.max} is ${gpaBand(S.gpaNow, S.max)}.`);
      const fg = (gpaForecast(S, all) || {}).mid;
      if (fg != null && Math.abs(fg - S.gpaNow) >= 0.05) J.push(`The GPA forecast (${fmtG(fg)}) is ${fg > S.gpaNow ? "higher" : "lower"} than now: ${fg > S.gpaNow ? "on track to improve" : "on track to drop unless upcoming work goes better"}.`);
    }
    if (S.max && S.pastGpa != null && S.gpaNow != null) J.push(`This term (${fmtG(S.gpaNow)}) is ${Math.abs(S.gpaNow - S.pastGpa) < 0.1 ? "about the same as" : S.gpaNow > S.pastGpa ? "better than" : "worse than"} past terms (${fmtG(S.pastGpa)}).`);
    const live = all.filter(gr => gr.ts.length && gr.current != null && !zeroed(gr));
    live.forEach(gr => {
      const g = gr.g, cur = gr.current, name = courseLabel(gr.c), parts = [`${name}: ${fmtP(cur)} is ${pctBand(cur, g.pass)}`];
      const m = r1j(cur - g.pass); parts.push(m >= 0 ? `${m} points above the pass mark` : `${-m} points below the pass mark`);
      if (g.goal != null) { const d = r1j(cur - g.goal); parts.push(d >= 0 ? `meeting the goal by ${d} points` : `${-d} points short of the goal`); }
      // the trend: the last two marks against the ones before
      const pcts = gr.marked.slice().sort(sortTasks).map(markPct).filter(v => v != null);
      if (pcts.length >= 4) { const recent = (pcts[pcts.length - 1] + pcts[pcts.length - 2]) / 2, before = pcts.slice(0, -2).reduce((a, b) => a + b, 0) / (pcts.length - 2), d = recent - before;
        parts.push(Math.abs(d) < 3 ? "recent marks are steady" : d > 0 ? `recent marks are rising (${r1j(d)} points above earlier ones)` : `recent marks are falling (${r1j(-d)} points below earlier ones)`); }
      J.push(parts.join("; ") + ".");
    });
    if (live.length >= 2) {
      const by = live.slice().sort((a, b) => b.current - a.current);
      J.push(`Strongest course: ${courseLabel(by[0].c)} (${fmtP(by[0].current)}). Weakest: ${courseLabel(by[by.length - 1].c)} (${fmtP(by[by.length - 1].current)}).`);
    }
    // the biggest piece of work coming up in the next month
    const soon = todayISO(), cut = (() => { const d = new Date(); d.setDate(d.getDate() + 30); return iso(d); })();   // (the student's own date, as soon is: UTC's is a day off for part of each day)
    let big = null; live.forEach(gr => gr.open.forEach(t => { const w = wOf(t); if (w > 0 && t.status !== "done" && (!t.due || (t.due >= soon && t.due <= cut)) && (!big || w > big.w)) big = {w, t, gr}; }));
    if (big) J.push(`The biggest item coming up: ${big.t.title} in ${courseLabel(big.gr.c)}, worth ${fmtW(big.w)}${big.t.due ? ", due " + big.t.due : ""}.`);
    // points lost, letter cutoffs, forecasts and study patterns (90-grade-insights.js)
    try { if (window.SBGINS && SBGINS.judgments) J.push(...SBGINS.judgments(all, S)); } catch (e) { console.warn("grade insights: judgments", e); }
    return J;
  }
  const aiPaid = () => { try { const c = aiCfg(); return !isFreeModel(c.provider, c.model); } catch (e) { return false; } };
  async function askAi(kind){
    const A = AI_ASK[kind]; if (!A || (ui.gpAi && ui.gpAi.busy)) return;
    if (aiPaid() && !ui.gpAiOk) return;
    ui.gpAi = {kind, busy: true}; render();
    try {
      const r = await aiCall({task: "coach", fast: true, maxTokens: 1600, temperature: 0.4, schema: {type: "OBJECT", properties: {points: {type: "ARRAY", items: {type: "STRING"}}}, required: ["points"]},
        parts: [{text: aiContext()}], system: "You're a kind, practical study coach looking at a student's grades. " + A.sys + " The JUDGMENTS were worked out by the app from the student's numbers: use them as they are, and never describe a grade, GPA, margin or trend differently from them. " + " Look at every course, including finished ones. If a course is marked LOOKS WRONG, or a mark is far out of line with the rest, say that first and suggest checking those marks, instead of skipping it or treating it as a real result. Remember a course whose grade says final can no longer change, so effort goes to courses with work still to come; a course with everything listed marked but not final may still get more marks. Use only the numbers, items and dates given, and never invent marks, dates or grading rules. When advice depends on a weight marked as an estimate (or a course graded by points), say it's an estimate and suggest checking the syllabus. Plain, warm words. No em dashes, and no medical or academic-policy claims. Return JSON only."});
      const pts = ((r && r.data && r.data.points) || []).map(s => String(s || "").replace(/\s*[—–]\s*/g, ", ").replace(/^[\s•*-]+/, "").trim()).filter(Boolean).slice(0, 6);
      ui.gpAi = pts.length ? {kind, pts} : {kind, err: "The AI didn't send anything back. Try again."};
    } catch (e) { ui.gpAi = {kind, err: (e && e.message) || "Couldn't reach the AI right now. Try again in a moment."}; }
    if (ui.tab === "courses" && !ui.courseId && ui.courseTab === "grades") render();
  }
  function aiHtml(all){
    if (!all.some(gr => gr.ts.length)) return "";
    try { if (inPreview()) return ""; } catch (e) { return ""; }
    const h = `<h3 class="fsec" id="gpAiH">Ask AI About Your Grades</h3>`;
    if (!aiReady()) return `<section class="gp-ai" aria-labelledby="gpAiH">${h}<p class="mini" style="margin:0">Get a short summary of your term, or advice on where to focus next. Set up AI in Settings${typeof aiGemAllowed === "function" && aiGemAllowed() ? " (the free Gemini key works)" : ""}. <button type="button" class="link-btn" data-act="ai-setup">Set Up AI</button></p></section>`;
    const st = ui.gpAi || {}, paid = aiPaid(), off = paid && !ui.gpAiOk;
    let cfg = null; try { cfg = aiCfg(); } catch (e) {}
    const out = st.busy ? `<p class="mini" style="margin:0">Reading your grades…</p>` : st.err ? `<p class="mini" style="margin:0">${esc(st.err)}</p>`
      : st.pts ? `<p class="gp-ai-k">${esc(AI_ASK[st.kind].label.replace(/\?$/, ""))}</p><ul class="gp-ai-list">${st.pts.map(p => `<li>${esc(p)}</li>`).join("")}</ul>` : "";
    return `<section class="gp-ai" aria-labelledby="gpAiH">${h}
      <div class="gp-ai-acts">${Object.entries(AI_ASK).map(([k, a]) => `<button type="button" class="btn small ai-btn${st.busy && st.kind === k ? " busy" : ""}" data-act="gp-ai" data-id="${k}"${off || st.busy ? " disabled" : ""}>${AI_ICON} ${esc(a.label)}</button>`).join("")}</div>
      ${paid && cfg && AI_PROVIDERS[cfg.provider] ? `<label class="mi-check"><input type="checkbox" id="gpAiOk"${ui.gpAiOk ? " checked" : ""}> This uses my paid ${esc(AI_PROVIDERS[cfg.provider].short)} account (${esc(aiModelName(cfg.provider, cfg.model))}) and may cost a little money.</label>` : ""}
      <div class="gp-ai-out" role="status" aria-live="polite">${out}</div>
      ${st.pts && window.SBCOMPTAB ? `<button type="button" class="link-btn" data-act="gp-ai-more" style="justify-self:start">${AI_ICON} Ask a Follow-Up</button>` : ""}
      <p class="mini" style="margin:0">The AI sees your courses, weights and marks, and can make mistakes. The numbers on this page are exact.</p></section>`;
  }
  hook("act", (act, el, id) => {
    switch (act) {
      case "gp-credits": creditsSheet(); return true;
      case "gp-term-save": termSaveSheet(); return true;
      case "gp-term-add": termSheet(""); return true;
      case "gp-term": termSheet(id); return true;
      case "gp-ai": askAi(id); return true;
      case "gp-ai-more": if (window.SBCOMPTAB) SBCOMPTAB.open(""); return true;
    }
    return false;
  });
  document.addEventListener("change", e => { const t = e.target; if (t && t.id === "gpAiOk") { ui.gpAiOk = t.checked; $$('[data-act="gp-ai"]').forEach(b => { b.disabled = !t.checked; }); } });

  /* Past courses: archived courses (Start a New Term, or archived one by one) keep their grades here, collapsed, with their marks.
     One not saved to Past Terms yet can be, into the term it was archived under. */
  const termKey = x => (String(x.code || "") + "|" + String(x.name || "")).toLowerCase();
  const savedKeys = () => new Set([].concat(...terms().filter(t => !t.manual).map(t => (t.courses || []).map(termKey))));
  const pastCourses = () => Object.values(state.courses || {}).filter(c => c && c.archived).sort((a, b) => (Number(b.archivedAt) || 0) - (Number(a.archivedAt) || 0));
  function pastHtml(){
    const cs = pastCourses(); if (!cs.length) return "";
    const saved = savedKeys();
    const rows = cs.map(c => {
      const gr = courseGrade(c), p = finalOf(gr), L = p != null ? letterOf(p, gr.g.scale) : "", isSaved = saved.has(termKey({code: c.code || "", name: c.name || courseLabel(c)}));
      const list = gr.ts.concat(gr.loose).filter(t => markPct(t) != null).concat(gr.exc);
      return `<li class="gp-past-c" style="--c:${esc(c.color)}"><details><summary><span class="gp-past-n"><b>${esc(c.name || courseLabel(c))}</b><span class="mini">${esc(courseLabel(c))}${typeof c.archived === "string" ? " · " + esc(c.archived) : ""}${isSaved ? " · in Past Terms" : ""}</span></span><span class="gp-past-g">${c.dropped ? `<b class="gp-w">W</b><span class="mini">dropped</span>` : p != null ? `<b>${fmtP(p)}</b>${L ? `<span class="c2-letter">${esc(L)}</span>` : ""}<span class="mini">${gr.final ? "final" : gr.unw ? "unweighted" : "so far"}</span>` : `<span class="mini">No marks</span>`}</span></summary>
        ${list.length ? `<ul class="gr-work">${gradeRows(list, null, gr.dropped)}</ul>` : `<p class="mini" style="margin:6px 0 0">No marks were added for this course.</p>`}
        ${!isSaved && (p != null || c.dropped) ? `<button type="button" class="btn small" data-act="gp-past-save" data-id="${esc(c.id)}">Save to Past Terms</button>` : ""}</details></li>`;
    }).join("");
    return `<details class="gp-past"${ui.gpPastOpen ? " open" : ""}><summary><h3 class="fsec">Past Courses <span class="n">${cs.length}</span></h3></summary><ul class="gp-past-list">${rows}</ul></details>`;
  }
  // Dropped courses (Drop Course) this term: W, with their marks kept, left out of the average and the GPA, and Restore Course
  function droppedHtml(){
    const cs = droppedCourses(); if (!cs.length) return "";
    const rows = cs.map(c => {
      const gr = courseGrade(c), list = gr.ts.concat(gr.loose).filter(t => markPct(t) != null).concat(gr.exc);
      const day = isDate(c.dropped) && typeof fmtDropDay === "function" ? " " + fmtDropDay(c.dropped) : "";
      return `<li class="gp-past-c gp-dropped" style="--c:${esc(c.color)}"><details><summary><span class="gp-past-n"><b>${esc(c.name || courseLabel(c))}</b><span class="mini">${esc(courseLabel(c))} · dropped${esc(day)}${gr.current != null ? ` · ${fmtP(gr.current)} at the time` : ""}</span></span><span class="gp-past-g"><b class="gp-w">W</b><span class="mini">not in GPA</span></span></summary>
        ${list.length ? `<ul class="gr-work">${gradeRows(list, null, gr.dropped)}</ul>` : `<p class="mini" style="margin:6px 0 0">No marks were added for this course.</p>`}
        <button type="button" class="btn small" data-act="course-undrop" data-id="${esc(c.id)}">Restore Course</button></details></li>`;
    }).join("");
    return `<details class="gp-past gp-drops" open><summary><h3 class="fsec">Dropped <span class="n">${cs.length}</span></h3></summary><p class="mini" style="margin:0 0 6px">Shown as W (withdrawn). Their marks are kept, but they're left out of your average and GPA.</p><ul class="gp-past-list">${rows}</ul></details>`;
  }
  // Saving one past course adds it to its term in Past Terms (made if it isn't there), keeping the courses already saved there
  function savePast(id){
    const c = state.courses[id]; if (!c) return;
    const name = typeof c.archived === "string" && c.archived.trim() ? c.archived.trim() : "Past Term";
    const rec = termRecord(name, [id]); if (!rec) { toast("This course has no marks to save"); return; }
    const ex = terms().find(t => !t.manual && String(t.name).toLowerCase() === name.toLowerCase());
    if (ex) rec.courses = (ex.courses || []).filter(x => !rec.courses.some(y => termKey(y) === termKey(x))).concat(rec.courses);
    saveTerm(rec); toast(`${c.name || courseLabel(c)} saved to ${rec.name} in Past Terms`);
  }
  hook("act", (act, el, id) => { if (act !== "gp-past-save") return false; savePast(id); return true; });
  document.addEventListener("toggle", e => { const d = e.target; if (d && d.classList && d.classList.contains("gp-past")) ui.gpPastOpen = d.open; }, true);
  // Every course side by side, then the marks still to enter, then options Grades B
  const GP_CAP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/><path d="M22 9v6"/></svg>';
  /* The Grades page under the course list and Waiting for a Mark: Now (what to do), Forecast (where the term is heading) and History (how
     it got here, and past terms). It was one long page. Grade Insights (90-grade-insights.js) puts its sections in the same three; a tab
     with nothing in it is left out. The tab is remembered while the app is open. */
  const GP_TABS = [["now", "Now"], ["forecast", "Forecast"], ["history", "History"]];
  const pageTabs = parts => `<div class="gi-tabs gp-tabs" role="tablist" aria-label="More About Your Grades">${GP_TABS.map(([k, l]) => `<button type="button" role="tab" id="gptab-${k}" class="gi-tab" data-act="gp-tab" data-id="${k}" aria-controls="gppan-${k}">${l}</button>`).join("")}</div>${GP_TABS.map(([k]) => `<div class="gi-pan gp-pan" id="gppan-${k}" role="tabpanel" aria-labelledby="gptab-${k}">${parts[k]}</div>`).join("")}`;
  function pageTab(k, focus){
    if (k) ui.gpTab = k;
    const bar = document.querySelector(".gp-tabs"); if (!bar) return;
    const have = GP_TABS.map(t => t[0]).filter(id => { const p = document.getElementById("gppan-" + id); return p && p.children.length; });
    const on = have.includes(ui.gpTab) ? ui.gpTab : have[0];
    bar.hidden = have.length < 2;
    bar.querySelectorAll(".gi-tab").forEach(b => { const me = b.dataset.id === on; b.hidden = !have.includes(b.dataset.id); b.setAttribute("aria-selected", String(me)); b.tabIndex = me ? 0 : -1; if (me && focus) b.focus(); });
    GP_TABS.forEach(([id]) => { const p = document.getElementById("gppan-" + id); if (p) p.hidden = id !== on; });
  }
  hook("render", () => pageTab());
  hook("act", (act, el, id) => { if (act !== "gp-tab") return false; pageTab(id); return true; });
  window.SBGRADES.pageTab = pageTab;
  // the next 7 days in hours, for the shortage tag's dropdown (92-cushion.js): {need: work, have: study time}
  window.SBGRADES.weekLoad = () => { try { const p = rwPlan(); return {need: p.need, have: p.w.avail}; } catch (e) { return null; } };
  function gradesPage(){
    const all = grades(), s = gset();
    const waiting = waitingOf(all);
    const withMarks = all.filter(gr => gr.current != null), atRisk = all.filter(gr => gr.risk).length;
    const toCome = all.reduce((n, gr) => n + gr.open.length, 0) - waiting.length;
    const S = termStats(all), avg = S.avg;
    // (a shorter label shows on phones, where the three tiles share one narrow row)
    const stat = (n, k, bad, short) => `<div class="gr-stat gp-tile${bad ? " gr-bad" : ""}"><span class="gr-v">${n}</span><span class="gr-k">${short ? `<span class="gp-l">${k}</span><span class="gp-s">${short}</span>` : k}</span></div>`;
    const hero = `<div class="gp-hero-band">
        <span class="g2-ring gp-cap" aria-hidden="true">${GP_CAP}</span>
        <div class="gp-hero-t"><span class="g2-kick">${S.weighted ? "Credit-Weighted Average" : "Average Across Courses"}</span>${avg != null ? `<span class="gp-avg">${fmtP(avg)}</span><span class="gp-hero-sub">${withMarks.length} course${withMarks.length === 1 ? "" : "s"}<span class="gp-l"> with marks</span> · ${atRisk ? `${atRisk} need${atRisk === 1 ? "s" : ""} attention` : `all on track<span class="gp-l"> to pass</span>`}</span>` : `<span class="gp-avg gr-none">No Marks Yet</span>`}</div>
        ${atRisk || waiting.length || toCome > 0 ? `<div class="gp-sum">${stat(atRisk, "Need Attention", atRisk, "At Risk")}${stat(waiting.length, "Waiting for a Mark", false, "Awaiting Mark")}${stat(Math.max(0, toCome), "Marks Still to Come", false, "Still to Come")}</div>` : ""}</div>`;
    const tn = topNeed(all);
    const detailOf = gr => {
      const c = gr.c, g = gr.g;
      const tg = [["Pass", g.pass]].concat((g.scale || []).filter(x => Number(x[1]) > g.pass).map(x => [x[0], Number(x[1])]).sort((a, b) => a[1] - b[1]).slice(-4));
      if (g.goal != null && !tg.some(x => Math.abs(x[1] - g.goal) < 0.01)) tg.push(["Goal", g.goal]);
      const hold = holdOf(gr);
      if (hold && hold.th > g.pass && !tg.some(x => Math.abs(x[1] - hold.th) < 0.01)) tg.push([hold.l, hold.th]);
      // and the next letter up, which "Where You Stand" just said you're close to (only the top four letters were offered)
      const up = gr.current != null && (g.scale || []).map(x => [x[0], Number(x[1])]).filter(x => x[1] > gr.current && x[1] > g.pass).sort((a, b) => a[1] - b[1])[0];
      if (up && !tg.some(x => Math.abs(x[1] - up[1]) < 0.01)) tg.push(up);
      tg.sort((a, b) => a[1] - b[1]);
      const want = ui.gpCalc && ui.gpCalc.cid === c.id && isNum(ui.gpCalc.t) ? ui.gpCalc.t : g.goal != null ? g.goal : hold && hold.th > g.pass && !inDanger(gr) ? hold.th : g.pass;
      const n = gr.ts.length ? gr.need(want) : null;
      const res = gr.done ? `Everything listed in ${esc(courseLabel(c))} is marked: ${gr.final ? "final" : "so far"} <b>${fmtP(gr.minFinal)}</b>.`
        : n == null ? "Add marks to see what you need."
        : n <= 0 ? `<span class="gp-calc-big">Secured</span><span>${fmtP(want)} is already locked in, whatever the rest brings.</span>`
        : n > 100 ? `<span class="gp-calc-big">Out of reach</span><span>The most you can still finish with is ${fmtP(gr.maxFinal)}.</span>`
        : `<span>To finish with ${fmtP(want)} you need</span><span class="gp-calc-big">${fmtN(n)}</span><span>on the remaining ${fmtW(gr.remaining)}${gr.current != null ? `. You have ${fmtP(gr.current)} so far.` : "."}</span>`;
      const calc = `<section class="gp-calc gp-d-calc"><h4 class="gp-d-h">What Do I Need?</h4>
        <div class="chips gp-calc-t" role="group" aria-label="Target">${tg.map(([k, v]) => `<button type="button" class="chip" data-act="gp-target" data-cid="${esc(c.id)}" data-id="${v}" aria-pressed="${Math.abs(v - want) < 0.01}">${esc(k)} ${r1(v)}%</button>`).join("")}</div>
        <div class="gp-calc-out" aria-live="polite">${res}</div></section>`;
      const marks = `<section class="gp-marks gp-d-marks"><h4 class="gp-d-h">Marks<span class="spacer"></span><button class="btn small" data-act="g-course-set" data-id="${esc(c.id)}">Weights</button></h4>
        ${ptsNote(gr)}${gr.ts.length + gr.loose.length ? `<ul class="gr-work">${gradeRows(gr.ts, null, gr.dropped)}${gradeRows(gr.loose)}</ul>${gr.loose.length ? `<p class="mini" style="margin:6px 0 0">Marks with <b>No weight yet</b> are shown, not counted, until they have a weight.</p>` : ""}` : `<p class="mini" style="margin:0">No graded work yet.</p>`}
        ${gr.unlisted > 0.5 ? `<p class="mini" style="margin:8px 0 0">Only ${fmtW(gr.wAll)} of ${esc(courseLabel(c))} is listed so far. <button class="link-btn" data-act="import-syllabus" data-course="${esc(c.id)}">Import the Syllabus</button> to fill in the rest.</p>` : ""}</section>`;
      // Where you stand: how far from your goal (and, from Grade Insights, from the next letter line). Kept here, in the course's
      // dropdown, so each row on the list stays to its name, the share marked and one plain sentence
      const gg = goalGap(gr);
      const stand = `<div class="gp-stand"${gg ? "" : " hidden"}><h4 class="gp-d-h">Where You Stand</h4><div class="gp-stand-chips">${gg ? `<span class="gp-sc ${gg.gap >= 0 ? "gp-sc-ok" : "gp-sc-to"}">${esc(gg.text)}</span>` : ""}</div></div>`;
      const cvl = gr.curve ? `<p class="mini gr-curve-est">${curveLine(gr)}</p>` : "";
      return `<div class="gp-drop" id="gpd-${esc(c.id)}"${ui.gpOpen && ui.gpOpen[c.id] ? "" : " hidden"}>${stand}${marks}${calc}${cvl}</div>`;
    };
    const low = tn ? `<button type="button" class="gp-need" data-act="gp-toggle" data-id="${esc(tn.gr.c.id)}"><span class="gr-k">What Do I Need?</span><span class="gp-need-t">${tn.msg}</span></button>` : "";
    const rows = all.map(gr => {
      const c = gr.c, g = gr.g, L = p => letterOf(p, g.scale), cur = gr.current != null ? clampP(gr.current) : null;
      return `<li class="gp-course${gr.risk ? " gr-" + gr.risk : ""}" style="--c:${esc(c.color)}">
        <button class="gp-main" data-act="g-open-course" data-id="${esc(c.id)}" aria-label="Open grades for ${esc(c.name)}">
          <span class="g2-ring gp-ring" aria-hidden="true">${courseRingHtml(c)}</span>
          <span class="gp-who"><b class="gp-name">${esc(typeof cardName === "function" ? cardName(c.name) : c.name)}</b><span class="mini">${esc(courseLabel(c))} · ${gr.unw ? `unweighted average of ${gr.unw} ${gr.unw === 1 ? "mark" : "marks"}` : gr.ts.length ? `${fmtW(gr.wMarked)} marked` : "no graded work yet"}</span></span>
          <span class="gp-bar" role="img" aria-label="${cur != null ? `Current grade ${fmtP(gr.current)}` : "No marks yet"}. Pass mark ${fmtP(g.pass)}${g.goal != null ? `, goal ${fmtP(g.goal)}` : ""}."><i class="gp-fill" style="width:${cur != null ? cur : 0}%"></i><i class="gp-pass" style="left:${clampP(g.pass)}%"></i>${g.goal != null ? `<i class="gp-goal" style="left:${clampP(g.goal)}%"></i>` : ""}</span>
          <span class="gp-grade">${gr.current != null ? `<b>${fmtP(gr.current)}</b>${L(gr.current) ? `<span class="c2-letter">${esc(L(gr.current))}</span>` : ""}` : `<span class="mini">Pass ${fmtP(g.pass)}</span>`}</span>
          <span class="gp-line mini">${esc(gradeLine(gr))}${gr.curve ? ` <span class="gr-curve-pill">${gr.curve.k === "mean" ? "Curve expected." : "Curved."}</span>` : ""}</span>${zeroed(gr) ? `<span class="gp-zero mini" role="note">${esc(ZERO_TXT)}</span>` : gr.risk ? riskPill(gr.risk) : ""}
        </button>
        <button class="icon-btn gp-tog" data-act="gp-toggle" data-id="${esc(c.id)}" aria-expanded="${!!(ui.gpOpen && ui.gpOpen[c.id])}" aria-controls="gpd-${esc(c.id)}" aria-label="Marks and What Do I Need for ${esc(c.name)}" title="Marks and What Do I Need?"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
        <button class="icon-btn" data-act="g-course-set" data-id="${esc(c.id)}" aria-label="Grade settings for ${esc(c.name)}" title="Grade Settings"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg></button>${detailOf(gr)}</li>`;
    }).join("");
    // the list's heading, with what the two marks on every bar are at its end (each bar's own label already says it to a screen reader)
    const key = all.length ? `<div class="gp-lh"><h3>By Course</h3><div class="gp-key" aria-hidden="true"><span><i class="gp-pass"></i>Pass Mark</span>${all.some(gr => gr.g.goal != null) ? `<span><i class="gp-goal"></i>Your Goal</span>` : ""}</div></div>` : "";
    const wait = waiting.length ? `<h3 class="fsec">Waiting for a Mark</h3><ul class="gs-wait">${waiting.slice(0, 40).map(t => { const c = courseOf(t.courseId); return `<li style="--c:${esc(colorOf(t.courseId))}"><span class="gs-name">${esc(t.title)}<span class="mini">${c ? esc(courseLabel(c)) + ", " : ""}worth ${esc(fmtW(wOf(t)))}, ${waitAgo(t)}</span></span><button class="btn small" data-act="g-mark" data-id="${esc(t.id)}">Add Mark</button></li>`; }).join("")}</ul>` : "";
    return `<section class="gp" aria-label="Grades"><div class="view-head"><h2>Grades</h2>${proBtns("grades")}<button type="button" class="btn small pro-tab-btn" data-act="gp-opts" title="Default pass mark, GPA scale and other grade settings"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg><span>Options</span></button></div>
      <div class="gp-hero">${hero}${gpaStrip(S, all)}${key}<ul class="gp-list">${rows}</ul></div>${wait}${pageTabs({now: low + comingUpHtml(all) + aiHtml(all), forecast: "", history: droppedHtml() + pastHtml() + histHtml(S, all)})}
      </section>`;
  }
  document.addEventListener("change", e => { const t = e.target; if (t && t.classList && t.classList.contains("gp-calc-c")) { ui.gpCalc = {cid: t.value}; render(); } });
  hook("act", (act, el, id) => { if (act !== "gp-target") return false; ui.gpCalc = {cid: el.dataset.cid || "", t: Number(id)}; render(); return true; });
  hook("act", (act, el, id) => {
    if (act !== "gp-toggle") return false;
    ui.gpOpen = ui.gpOpen || {}; ui.gpOpen[id] = !ui.gpOpen[id];
    const d = document.getElementById("gpd-" + id), t = document.querySelector(`.gp-tog[data-id="${CSS.escape(id)}"]`);
    if (d) { d.hidden = !ui.gpOpen[id]; if (!d.hidden && el.classList.contains("gp-need")) d.scrollIntoView({behavior: "smooth", block: "nearest"}); }
    if (t) t.setAttribute("aria-expanded", String(!!ui.gpOpen[id]));
    return true;
  });
  // What-if boxes. A group row (all remaining quizzes) sets each item in it.
  document.addEventListener("input", e => {
    const i = e.target, box = i && i.dataset && i.dataset.wi ? i.closest("[data-wi-course]") : null; if (!box) return;
    const cid = box.dataset.wiCourse, c = courseOf(cid); if (!c) return;
    ui.gWhatIf = ui.gWhatIf || {}; const m = ui.gWhatIf[cid] = ui.gWhatIf[cid] || {};
    const k = i.dataset.wi, ids = i.dataset.ids ? i.dataset.ids.split(" ") : [], pm = parseMark(i.value, gradingOf(c, true).scale);
    if (pm && Number(pm.outOf) > 0) { const v = pm.got / pm.outOf * 100; m[k] = v; m[k + ":raw"] = i.value; ids.forEach(id => { m[id] = v; }); i.removeAttribute("aria-invalid"); }
    else { delete m[k]; delete m[k + ":raw"]; ids.forEach(id => { delete m[id]; }); if (pm === undefined) i.setAttribute("aria-invalid", "true"); else i.removeAttribute("aria-invalid"); }
    // a mark over 100% is allowed (bonus marks), but said, so a typo like 150 for 50 doesn't pass unnoticed
    const over = document.getElementById("wio-" + k); if (over) over.hidden = !(m[k] > 100);
    const clean = wiClean(m), gr = courseGrade(c);
    const out = box.querySelector(".gr-wi-out"); if (out) out.innerHTML = whatIfOut(gr, clean);
    // a worked-out answer is about the marks it was worked out with
    if (!e.wiSolve) { const sv = box.querySelector(".gr-wi-solve"); if (sv) sv.hidden = true; if (ui.gWiSolve && ui.gWiSolve.cid === cid) ui.gWiSolve = null; }
    const clr = box.querySelector('[data-act="wi-clear"]'); if (clr) clr.hidden = !Object.keys(clean).length && ![...box.querySelectorAll("[data-wi]")].some(x => x.value.trim());
  });
  hook("act", (act, el, id) => {
    if (act !== "wi-solve") return false;
    const c = courseOf(el.dataset.cid); if (!c) return true;
    const gr = courseGrade(c), row = wiRows(gr).find(r => r.key === id); if (!row) return true;
    const vals = wiClean((ui.gWhatIf && ui.gWhatIf[c.id]) || {}); row.ids.forEach(x => { delete vals[x]; });
    const r = wiSolve(gr, row, vals), box = el.closest("[data-wi-course]");
    ui.gWiSolve = {cid: c.id, text: r.text};
    // the answer goes in the box, so the lines below show where it would leave you
    const inp = box && box.querySelector(`[data-wi="${CSS.escape(id)}"]`);
    if (inp) { inp.value = r.v != null ? String(r.v) : ""; const ev = new Event("input", {bubbles: true}); ev.wiSolve = true; inp.dispatchEvent(ev); }
    const sv = box && box.querySelector(".gr-wi-solve"); if (sv) { sv.innerHTML = r.text; sv.hidden = false; }
    return true;
  });
  const gpaOpt = () => { const v = gpaMax(); return `<div class="cap-row"><label for="gGpaIn" style="flex:1;font-weight:600">GPA Scale<span class="sub">How letter grades turn into GPA points. Off hides GPA.</span></label><select id="gGpaIn"><option value="4.0"${v === 4 ? " selected" : ""}>4.0 (A+ is 4.0)</option><option value="4.3"${v === 4.3 ? " selected" : ""}>4.3 (A+ is 4.3)</option><option value="off"${!v ? " selected" : ""}>Off</option></select></div>`; };
  document.addEventListener("change", e => { const t = e.target; if (t && t.id === "gGpaIn") { saveG({gpa: t.value}); scheduleRender(); toast(t.value === "off" ? "GPA is off" : `GPA scale set to ${t.value}`); } });
  // Grade Options, from the button at the top of the Grades page
  function gradeOptsSheet(){
    const s = gset();
    openSheet(`<div class="sheet">${head("Grade Options")}<div class="sheet-body"><div class="menu-list">
        <div class="cap-row"><label for="gPassIn" style="flex:1;font-weight:600">Default Pass Mark<span class="sub">For courses where you haven't set one. Check each course outline.</span></label><input type="number" id="gPassIn" min="0" max="100" step="0.5" value="${esc(r1(s.pass))}"> %</div>${gpaOpt()}${schoolOpt()}
        <label class="mi-check gs-opt"><input type="checkbox" id="gAskIn" ${s.prompt ? "checked" : ""}><span>Ask for My Mark After I Finish Graded Work<span class="sub">A small note a few seconds later. Easy to skip.</span></span></label>
        <label class="mi-check gs-opt"><input type="checkbox" id="gRwIn" ${s.rescue ? "checked" : ""}><span>Offer Help When My Week Looks Too Full<span class="sub">A Rough Week banner on the Board</span><button type="button" class="link-btn gs-rw-now" data-act="rw-open">Plan a Rough Week Now</button></span></label>
        <label class="mi-check gs-opt"><input type="checkbox" id="gClsIn" ${s.cls ? "checked" : ""}><span>${esc(tr("gb.opt", "Compare My Marks to the Class"))}<span class="sub">${esc(tr("gb.opt.s", "For school-synced courses that share class averages"))}</span></span></label>
        </div></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn primary" data-act="close">Done</button></div></div>`);
    wireGradeOpts();
  }
  hook("act", act => { if (act !== "gp-opts") return false; gradeOptsSheet(); return true; });
  /* School and program grade scale, in Grade Options: the AI looks it up, the student checks it, and one button makes it every course's scale */
  const scaleChips = sc => `<span class="go-chips">${sc.map(x => `<span class="go-chip"><b>${esc(x[0])}</b> ${esc(r1(Number(x[1])))}</span>`).join("")}</span>`;
  function schoolNow(){
    const gs = gsave(), sc = gs.school;
    if (sc && sc.name && okScale(gs.scale)) return sc.scope === "program" && sc.program ? tr("gr.school.nowProg", "Now using the {program} scale at {school}.", {program: sc.program, school: sc.name}) : tr("gr.school.nowSchool", "Now using {school}'s scale.", {school: sc.name});
    return okScale(gs.scale) ? tr("gr.school.nowOwn", "Now using your own scale.") : tr("gr.school.nowStd", "Now using the standard {name} scale.", {name: (SCALES[scaleRegion()] || {}).name || ""});
  }
  const schoolOpt = () => `<div class="go-scale"><div class="go-scale-h"><b>${esc(tr("gr.school.title", "Grade Scale for All Courses"))}</b><span class="sub">${esc(schoolNow())} ${esc(tr("gr.school.sub", "A course can still have its own scale in its Grade Settings."))}</span></div>
      <div class="gr-school" id="gsSchool"></div><div class="go-prev" id="goPrev" hidden></div><p class="status-msg" id="gsMsg" aria-live="polite" role="status"></p></div>`;
  function wireSchool(){
    const block = $("#gsSchool"), prevBox = $("#goPrev"), msg = $("#gsMsg");
    if (!block || !prevBox || block.dataset.wired) return;
    block.dataset.wired = "1";
    const say = t => { if (msg) msg.textContent = t; };
    const hosts = schoolHosts();
    let found = null, busy = false;
    let prog = String(gsave().program || (window.SBAREA && SBAREA.get() ? SBAREA.get().text : "") || "").trim().slice(0, 80);
    const goLbl = () => prog ? (found ? tr("gr.school.progGo", "Look Up This Program's Scale") : tr("gr.school.findProg", "Find My Program's Scale")) : (found ? tr("gr.school.again", "Search Again") : tr("gr.school.find", "Find My School's Scale"));
    // what was found: the scale and pass mark to check (both can be changed here), then one button makes them every course's
    let editing = false;
    const lowPass = sc => { const p = sc.filter(x => Number(x[1]) > 0).sort((x, y) => x[1] - y[1]); return p[0] || null; };
    const passNote = (sc, p) => {
      const lo = lowPass(sc); if (p == null || !lo || Number(p) === Number(lo[1])) return "";
      return Number(p) > Number(lo[1])
        ? tr("gr.school.passHigher", "This pass mark is higher than the lowest passing letter ({l}, {m}%). Many programs, like nursing, need more than that to pass a course. Check your program's handbook.", {l: lo[0], m: r1(lo[1])})
        : tr("gr.school.passLower", "This pass mark is lower than the lowest passing letter ({l}, {m}%), so one of them is probably wrong. Check your course outline.", {l: lo[0], m: r1(lo[1])});
    };
    const showFound = () => {
      if (!found) { prevBox.hidden = true; prevBox.innerHTML = ""; editing = false; return; }
      prevBox.hidden = false;
      const p = found.pass != null ? found.pass : gset().pass;
      prevBox.innerHTML = `<div id="goLetters">${editing ? `<div id="goRows" class="gr-scale-rows">${found.scale.map(x => scaleRow(x[0], Number(x[1]))).join("")}</div>` : scaleChips(found.scale)}</div>
        ${editing ? "" : `<button type="button" class="link-btn" id="goEdit" style="justify-self:start">${esc(tr("gr.school.editL", "Change Letters"))}</button>`}
        <label class="go-pass"><span>${esc(tr("gr.school.passLbl", "Pass Mark"))}</span><input type="number" id="goPass" min="1" max="100" step="0.5" inputmode="decimal" value="${esc(r1(p))}" data-noenter> %</label>
        <p class="mini go-pass-note" id="goPassNote" role="note">${esc(passNote(found.scale, p))}</p>
        <div class="gr-scale-acts"><button type="button" class="btn small primary" id="goUse">${esc(tr("gr.school.useAll", "Use for All My Courses"))}</button></div>`;
      $("#goUse").addEventListener("click", useFound);
      const ed = $("#goEdit"); if (ed) ed.addEventListener("click", () => { const pv = $("#goPass").value; editing = true; showFound(); $("#goPass").value = pv; $("#goPassNote").textContent = isNum(pv) ? passNote(found.scale, Number(pv)) : ""; const i = prevBox.querySelector('#goRows input[name="sp"]'); if (i) i.focus(); });
      const rowsBox = $("#goRows"); if (rowsBox) rowsBox.addEventListener("click", e => { const b = e.target.closest(".gr-scale-del"); if (b) b.closest(".gr-scale-row").remove(); });
      const upd = () => { const sc = editing ? readRows() || found.scale : found.scale, v = $("#goPass").value; $("#goPassNote").textContent = isNum(v) ? passNote(sc, Number(v)) : ""; };
      $("#goPass").addEventListener("input", upd); if (rowsBox) rowsBox.addEventListener("input", upd);
    };
    // the letter boxes, checked like a course's Grade Settings (null after saying what's wrong)
    const readRows = (loud) => {
      const out = [], seen = new Set();
      for (const r of $$("#goRows .gr-scale-row")) {
        const l = String(r.querySelector('[name="sl"]').value).trim().toUpperCase().replace(/\s+/g, ""), v = String(r.querySelector('[name="sp"]').value).trim();
        if (!l && !v) continue;
        if (!/^[A-Z0-9][A-Z0-9+\-:.]{0,3}$/.test(l)) { if (loud) toast(tr("gr.sc.badLetter", "Each box needs a letter, like A+ or B")); return null; }
        if (!isNum(v) || Number(v) < 0 || Number(v) > 100) { if (loud) toast(tr("gr.sc.badPct", "Enter a percent from 0 to 100 for {l}", {l})); return null; }
        if (seen.has(l)) { if (loud) toast(tr("gr.sc.dup", "{l} is in the list twice", {l})); return null; }
        seen.add(l); out.push([l, Number(v)]);
      }
      if (out.length < 2) { if (loud) toast(tr("gr.sc.few", "Add at least two letters with their percents")); return null; }
      return out.sort((x, y) => y[1] - x[1]);
    };
    function useFound(){
      const f = found; if (!f) return;
      const scale = editing ? readRows(true) : f.scale; if (!scale) return;
      const pv = String(($("#goPass") || {}).value || "").trim();
      if (pv && (!isNum(pv) || Number(pv) <= 0 || Number(pv) > 100)) { toast("Enter a pass mark between 1 and 100"); return; }
      const pass = pv ? r1(Number(pv)) : null;
      const isDef = JSON.stringify(scale) === JSON.stringify(G_SCALE);
      saveG(Object.assign({scale: isDef ? null : scale, school: {name: f.school, url: f.url, host: f.host, at: Date.now(), official: !!f.official, program: f.program || "", scope: f.scope || "school"}, program: prog || "", suggest: null}, pass != null ? {pass} : {}));
      // courses that had their own scale follow this one now (Undo puts them back)
      const chs = coursesArr().filter(c => c.grading && c.grading.scale).map(c => { const o = clone(c); o.grading = Object.assign({}, o.grading, {scale: null}); return {kind: "course", id: c.id, after: o}; });
      const what = f.scope === "program" && f.program ? tr("gr.school.usedProg", "The {program} scale is now used for all your courses", {program: f.program}) : tr("gr.school.used", "{school}'s scale is now used for all your courses", {school: f.school || tr("gr.school.yours", "your school")});
      if (chs.length) applyChanges(chs, what); else toast(what);
      found = null; editing = false; scheduleRender(); gradeOptsSheet();
    }
    const paint = () => {
      const gs = gsave(), sg = gs.suggest, ask = !(sg && !found);
      let top = "";
      if (found) top = `<p class="mini" style="margin:0">${found.official
        ? esc(tr("gr.school.official", "Found {school}'s {what}{pass} on the school's own website. Check it matches your course outline.", {school: found.school || tr("gr.school.yours", "your school"), what: found.scope === "program" && found.program ? tr("gr.school.progScale", "{program} grade scale", {program: found.program}) : tr("gr.school.scaleW", "grade scale"), pass: found.pass != null ? " " + tr("gr.school.andPass", "and {p}% pass mark", {p: r1(found.pass)}) : ""}))
        : found.recalled ? esc(found.scope === "program"
          ? tr("gr.school.recalledProg2", "This is the AI's best knowledge of the {program} scale at {school}. It hasn't been checked online, so compare it with your course outline first.", {program: found.program, school: found.school || tr("gr.school.yours", "your school")})
          : tr("gr.school.recalled2", "This is the AI's best knowledge of {school}'s general scale{prog}. It hasn't been checked online, so compare it with your course outline first.", {school: found.school || tr("gr.school.yours", "your school"), prog: prog ? tr("gr.school.noProg", " (no separate {program} scale found)", {program: prog}) : ""})) + " " + esc({limit: tr("gr.school.whyLimit", "The web search couldn't run: your AI key has no web search left right now (free Gemini keys often don't include it)."), nopage: tr("gr.school.whyNone", "The web search didn't find a page that states it."), error: tr("gr.school.whyErr", "The web search didn't work this time."), trial: tr("gr.school.whyTrial", "The free trial can't search the web; your own AI key can.")}[found.why] || "")
        : hosts.length ? esc(tr("gr.school.unsure2", "Found a scale for {school} on {host}, which isn't the school's own website. Check it carefully first.", {school: found.school || tr("gr.school.yours", "your school"), host: found.host}))
        : esc(tr("gr.school.web", "Found on {host}. Make sure that's {school}'s own website, and check it against your course outline.", {school: found.school || tr("gr.school.yours", "your school"), host: found.host}))} ${safeUrl(found.url) ? `<a href="${esc(safeUrl(found.url))}" target="_blank" rel="noopener noreferrer">${esc(found.host)}</a>` : ""}</p>`;
      else if (sg) top = `<p class="mini" style="margin:0">${esc(tr("gr.school.sug", "Studyboard found a grade scale for {school} on {host}. Is this your school?", {school: sg.school || tr("gr.school.yours", "your school"), host: sg.host}))}</p><div class="gr-scale-acts"><button type="button" class="btn small primary" id="gsSugYes">${esc(tr("gr.school.use", "Use It"))}</button><button type="button" class="btn small" id="gsSugNo">${esc(tr("gr.school.no", "Not My School"))}</button></div>`;
      else if (hosts.length) top = `<p class="mini" style="margin:0">${esc(tr("gr.school.know2", "Studyboard can ask the AI for the grade scale and pass mark at your school ({host}), or at your program if it has its own. The AI answers from memory, so check the result against your course outline.", {host: hosts[0].host}))}</p>`;
      else top = `<label class="f"><span class="lh">${esc(tr("gr.school.name", "Your School"))} <span class="hint">${esc(tr("gr.school.nameHint", "The AI fills in its grade scale and pass mark from what it knows."))}</span></span><input type="text" id="gsSchoolName" maxlength="80" autocomplete="off" value="${esc((gs.school && gs.school.name) || "")}" placeholder="${esc(tr("gr.school.ph", "e.g. University of Alberta"))}" data-noenter></label>`;
      block.innerHTML = top + (ask ? `<label class="f"><span class="lh">${esc(tr("gr.school.prog", "Your Program"))} <span class="hint">${esc(tr("gr.school.progHint", "Optional. Some programs have their own scale; otherwise the school's is used."))}</span></span><input type="text" id="gsProgram" maxlength="80" autocomplete="off" value="${esc(prog)}" placeholder="${esc(tr("gr.school.progPh", "e.g. Nursing"))}" data-noenter></label><div class="gr-scale-acts"><button type="button" class="btn small ai-btn${found ? "" : " primary"}" id="gsFind"${busy ? " disabled" : ""}>${AI_ICON} ${esc(goLbl())}</button></div>` : "");
      const fb = $("#gsFind"); if (fb) fb.addEventListener("click", find);
      const pin = $("#gsProgram");
      if (pin) {
        pin.addEventListener("input", () => { prog = pin.value.trim(); const b = $("#gsFind"); if (b) b.innerHTML = AI_ICON + " " + esc(goLbl()); });
        pin.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); if (!busy) find(); } });
      }
      const nm = $("#gsSchoolName"); if (nm) nm.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); if (!busy) find(); } });
      const y = $("#gsSugYes"), n = $("#gsSugNo");
      if (y) y.addEventListener("click", () => { found = Object.assign({}, sg, {official: false}); saveG({suggest: null}); paint(); showFound(); say(tr("gr.school.sugUsed2", "Check it, then choose Use for All My Courses.")); });
      if (n) n.addEventListener("click", () => { saveG({suggest: null, schoolNo: true}); paint(); });
    };
    async function find(){
      const nm = $("#gsSchoolName"), name = nm ? nm.value.trim() : (found && found.school) || (gsave().school && gsave().school.name) || "";
      if (!hosts.length && !name) { say(tr("gr.school.needName", "Type your school's name first.")); if (nm) nm.focus(); return; }
      if (!aiReady()) { say(typeof aiGemAllowed === "function" && !aiGemAllowed() ? tr("gr.school.needAi3", "Looking this up needs AI. Set up AI in Settings, or upload a screenshot of the scale in a course's Grade Settings.") : tr("gr.school.needAi2", "Looking this up needs AI. Set up AI in Settings (Gemini is free), or upload a screenshot of the scale in a course's Grade Settings.")); return; }
      busy = true; { const fb = $("#gsFind"); if (fb) fb.disabled = true; }
      say(prog ? tr("gr.school.searchingProg", "Asking the AI about the {program} grade scale at your school…", {program: prog}) : tr("gr.school.searching", "Asking the AI about your school's grade scale…"));
      try {
        const h = hosts[0] || {host: "", name: ""}, f = await findSchool({host: h.host, name: name || h.name, program: prog});
        busy = false;
        if (f) { found = f; say(""); paint(); showFound(); return; }
        say(tr("gr.school.none2", "The AI isn't sure of that grade scale. Upload a screenshot of it, or paste it, in a course's Grade Settings."));
      } catch (e) { busy = false; say((e && e.message) || tr("gr.school.fail2", "The lookup didn't work. Upload a screenshot of the scale, or paste it, in a course's Grade Settings.")); if (msg && e && e.detail) msg.insertAdjacentHTML("beforeend", aiDetailHtml(e)); }
      const fb2 = $("#gsFind"); if (fb2) fb2.disabled = false;
    }
    paint();
  }
  function wireGradeOpts(){
    const pi = $("#gPassIn"); if (!pi) return;
    wireSchool();
    pi.addEventListener("change", e => { const v = clampP(Number(e.target.value) || 0); saveG({pass: v, passSrc: "user"}); scheduleRender(); toast(`Default pass mark set to ${fmtP(v)}`); });
    $("#gAskIn").addEventListener("change", e => { saveG({prompt: e.target.checked}); toast(e.target.checked ? "Studyboard will ask for marks" : "Studyboard won't ask for marks"); });
    $("#gRwIn").addEventListener("change", e => { saveG({rescue: e.target.checked}); scheduleRender(); });
    $("#gClsIn").addEventListener("change", e => { saveG({cls: e.target.checked}); scheduleRender(); });
  }
  hook("render", tab => { if (tab === "courses" && !ui.courseId && ui.courseTab === "grades") wireGradeOpts(); });
  hook("act", (act, el, id) => {
    if (act === "wi-clear") { if (ui.gWhatIf) delete ui.gWhatIf[id]; ui.gWiSolve = null; render(); return true; }
    if (act === "course-tab") { ui.courseTab = id === "grades" || id === "lectures" ? id : ""; ui.courseTabFor = ui.courseId || null; render(); window.scrollTo(0, 0); return true; }
    return false;
  });
  hook("render", tab => {
    if (tab !== "courses" || ui.courseId) return;
    $$('.course-card[data-act="open-course"]').forEach(card => {
      const c = courseOf(card.dataset.id), body = card.querySelector(".body");
      if (!c || !body || body.querySelector(".gr-mini")) return;
      const gr = courseGrade(c); if (!gr.ts.length || gr.current == null) return;
      const cg = body.querySelector(".c2-grade");
      if (cg) { cg.classList.add("gr-mini"); if (gr.risk) cg.insertAdjacentHTML("beforeend", riskPill(gr.risk)); return; }
      const L = p => letterOf(p, gr.g.scale);
      const bits = [`Grade <b>${fmtP(gr.current)}</b>${L(gr.current) ? " " + esc(L(gr.current)) : ""}`, `${fmtW(gr.wMarked)} marked`];
      const d = document.createElement("span");
      d.className = "gr-mini" + (gr.risk ? " gr-" + gr.risk : "");
      d.innerHTML = bits.join('<span class="dot-sep" aria-hidden="true">·</span>') + (gr.risk ? riskPill(gr.risk) : "");
      const st = body.querySelector(".stats");
      st ? st.after(d) : body.appendChild(d);
    });
  });

  /* Course grade settings */
  function parseScale(txt){
    const out = [], seen = new Set();
    String(txt || "").split(/\r?\n/).forEach(line => {
      const m = /^\s*(?:grade\s*)?([A-Za-z][A-Za-z+\-]{0,3})(?=[\s:=.)\-–—\d]|$)(.*)$/i.exec(line);
      if (!m) return;
      const l = m[1].toUpperCase(), rest = m[2];
      const rg = /(\d+(?:\.\d+)?)\s*%?\s*(?:-|–|—|to)\s*(\d+(?:\.\d+)?)/i.exec(rest), pc = /(\d+(?:\.\d+)?)\s*%/.exec(rest);
      let nums = rest.match(/\d+(?:\.\d+)?/g) || []; if (nums.length > 1) nums = nums.filter(x => !/^[0-4]\.\d{1,2}$/.test(x));
      const v = /below|under|less than|</i.test(rest) && nums.length ? 0 : rg ? Math.min(Number(rg[1]), Number(rg[2])) : pc ? Number(pc[1]) : nums.length ? Number(nums[0]) : NaN;
      if (seen.has(l) || !Number.isFinite(v) || v < 0 || v > 100) return;
      seen.add(l); out.push([l, v]);
    });
    return out.length >= 2 ? out.sort((a, b) => b[1] - a[1]) : null;
  }
  // What the AI returns is only kept if it looks like a real scale
  const numberIn = (text, n) => [String(n), n.toFixed(1)].some(f => new RegExp("(^|[^0-9.])" + f.replace(".", "\\.") + "(?![0-9])").test(text));
  function cleanScale(raw, text){
    const seen = new Set(), out = [];
    (Array.isArray(raw) ? raw : []).forEach(x => {
      const l = String((x && x.letter) || "").replace(/\s+/g, "").toUpperCase(), v = Number(x && x.min);
      if (!/^[A-Z][A-Z+\-]{0,3}$/.test(l) || !Number.isFinite(v) || v < 0 || v > 100 || seen.has(l)) return;
      if (text != null && !numberIn(text, v)) return;
      seen.add(l); out.push([l, Math.round(v * 10) / 10]);
    });
    return out.length >= 2 ? out.sort((a, b) => b[1] - a[1]) : null;
  }
  const SCALE_SCHEMA = {type: "OBJECT", properties: {scale: {type: "ARRAY", items: {type: "OBJECT", properties: {letter: {type: "STRING"}, min: {type: "NUMBER", description: "The lowest percent that earns this letter"}}, required: ["letter", "min"]}}}, required: ["scale"]};
  // A screenshot or PDF needs AI
  async function readScale(src){
    const ai = aiReady(), text = src.text != null ? String(src.text) : null;
    if (src.file && !ai) throw new Error(typeof aiGemAllowed === "function" && !aiGemAllowed() ? tr("gr.sc.needAi2", "Reading a screenshot needs AI. Set up AI in Settings, or paste the scale as text instead.") : tr("gr.sc.needAi", "Reading a screenshot needs AI. Set up AI in Settings (Gemini is free), or paste the scale as text instead."));
    if (text != null && !ai) { const r = parseScale(text); if (r) return {scale: r, how: "plain"}; throw new Error(tr("gr.sc.noRead", "Couldn't find letters and percents in that text. Try one letter per line, like A+ 90.")); }
    let part;
    if (src.file) { const sc = await aiSourceFromFile(src.file); if (!sc.part.inline_data) throw new Error(tr("gr.sc.type", "Use a screenshot (an image) or a PDF of the grade scale.")); part = sc.part; }
    else part = {text: "Grade scale text:\n" + text.slice(0, 8000)};
    try {
      const r = await aiCall({task: "photo", fast: true, maxTokens: 3000, temperature: 0, schema: SCALE_SCHEMA, parts: [part, {text: "Read the grade scale: each letter grade and the LOWEST percent that earns it."}],
        system: "You read a school's grading scale from a picture or text. Return every letter grade with the lowest percentage needed to earn it (if a range like 85-89 is given, use the lower number, 85). Keep letters exactly as written (A+, A, A-, B+ and so on). Ignore GPA points and descriptions. Do not invent letters or numbers that are not shown. Return JSON only."});
      const sc = cleanScale(r.data && r.data.scale, src.file ? null : text);
      if (sc) return {scale: sc, how: "ai"};
    } catch (e) { if (src.file || !parseScale(text)) throw e; }
    if (text != null) { const r = parseScale(text); if (r) return {scale: r, how: "plain"}; }
    throw new Error(tr("gr.sc.aiFail", "Couldn't read a grade scale from that. Make sure it shows letters with percents, or type them in the boxes."));
  }
  const hostOf = u => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ""); } catch (e) { return ""; } };
  function schoolHosts(){
    const out = [], L = window.SBLMS; if (!L) return out;
    ["brightspace", "canvas", "blackboard", "moodle", "schoology"].forEach(id => {
      try {
        const x = L[id]; if (!x || !x.connected()) return;
        const c = x.cfg(); let host = String(c.host || "").trim().toLowerCase();
        if (!host && c.feed) host = hostOf(c.feed);
        host = host.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
        if (host) out.push({id, host, name: String(c.name || "").trim().slice(0, 80)});
      } catch (e) { }
    });
    return out;
  }
  // The AI answers from what it knows (web search needs paid quota on most keys)
  // The school's own domain (learn.bcit.ca → bcit.ca, www.ox.ac.uk → ox.ac.uk), to tell its own pages from other sites
  const regDomain = h => { const p = String(h || "").toLowerCase().replace(/^www\./, "").split(".").filter(Boolean); if (p.length < 2) return p.join("."); return (p.length >= 3 && /^(ac|edu|co|gov|org|net)$/.test(p[p.length - 2]) && p[p.length - 1].length === 2 ? p.slice(-3) : p.slice(-2)).join("."); };
  const SCHOOL_JSON = "Reply with JSON only: {\"found\": true or false, \"school\": \"the school's name\", \"scope\": \"program\" or \"school\", \"program\": \"the program the numbers are for, or empty\", \"scale\": [{\"letter\": \"A+\", \"min\": 90}], \"pass\": the minimum percent needed to pass a course (a number or null), \"url\": \"the page the numbers come from, or empty\", \"note\": \"one short sentence\"}.";
  const SCHOOL_PASS = "The pass mark is the minimum final percent a student needs to pass a course. A program can need more than the lowest passing letter (many nursing and health programs need 65% or more in every course even though the school's scale passes lower), so give the program's own minimum when it has one, and never just copy the lowest passing letter's percent when the program's rule is different.";
  // Looks it up on the school's own pages, in up to three ways:
  // 1. a web search (Claude, ChatGPT, and Gemini keys with search quota; free Gemini keys don't get search on current models),
  // 2. reading the school's own pages directly: the AI names the pages it knows, then reads them (works on free Gemini keys),
  // 3. what the AI remembers, said plainly as unchecked.
  const SEARCH_OFF = "schoolNoSearch";
  async function findSchool({host, name, program}){
    // The AI on this device can't search, and a small model "remembering" a school's grading rules makes them up (on the stand-in
    // model it named a real university for an address it couldn't know). A wrong pass mark is worse than none: the student is
    // asked for a screenshot or the scale itself instead
    if (aiCfg().provider === "device") return null;
    const text = `Learning site address: ${host || "(not given)"}.${name ? ` The student calls their school: ${name}.` : ""}${program ? ` The student's program: ${program}.` : ""}`;
    const WEB_RULES = "If a program is given, look for that program's own letter scale and minimum passing grade, and set scope to \"program\" when the numbers you give are the program's own; otherwise give the school's general undergraduate scale and set scope to \"school\". Only give numbers a page actually states, and put that page's address in url. If the pages don't state them, answer found false. ";
    const ask = (mode, urls) => aiCall({task: "school", auto: false, maxTokens: mode === "memory" ? 3000 : 4000, temperature: 0, search: mode === "search", urlContext: mode === "pages",
      parts: [{text: mode === "pages" ? `${text}\n\nRead these pages:\n${urls.join("\n")}` : text}],
      system: (mode === "search"
        ? "Search the web for the grading rules of the school that uses the learning site address given (or is named). Prefer the school's own website: its grading policy, academic calendar, or the program's page, handbook or progression policy. " + WEB_RULES
        : mode === "pages"
        ? "Read the pages given, from the school's own website, and find its grading rules. " + WEB_RULES
        : "You know the grading rules of colleges and universities. Work out which school uses the learning site address given (or is named). Some schools give a program (a faculty, school, college or degree such as nursing, engineering or an MBA) its own letter scale or pass mark. If a program is given and you are confident that program has its own scale or pass mark, give that one and set scope to \"program\". Otherwise give the school's general undergraduate letter scale (each letter with the lowest percent that earns it) and minimum passing mark, and set scope to \"school\". Only answer if you are confident the numbers are right for that school (and program). If you are not sure, answer found false. Never guess and never use another school's scale. Leave url empty. ")
        + SCHOOL_PASS + " " + SCHOOL_JSON});
    const cfg = aiCfg(), gem = cfg.provider === "gemini";
    let why = "";
    if (!why) {
      // 1. web search, unless this Gemini key turned it down recently
      const off = gem && (aiMem()[SEARCH_OFF] || 0) > Date.now();
      if (!off) {
        try { const v = vetSchool(await ask("search"), {host, via: "search"}); if (v) return v; why = "nopage"; }
        catch (e) {
          if (e && e.code === "cancelled") throw e;
          why = e && e.code === "limit" ? "limit" : "error";
          if (gem && why === "limit") aiMemSet(m => { m[SEARCH_OFF] = Date.now() + 24 * 3600000; });
        }
      }
      // 2. the school's own pages, read directly
      try {
        const urls = await schoolPages(text, host);
        if (urls.length) { const v = vetSchool(await ask("pages", urls), {host, via: "pages"}); if (v) return v; }
        why = why || "nopage";
      } catch (e) { if (e && e.code === "cancelled") throw e; why = why || "error"; }
    }
    // 3. memory
    let r;
    try { r = await ask("memory"); }
    catch (e) { if (e && (e.code === "bad" || e.code === "long")) r = await ask("memory"); else throw e; }
    const v = vetSchool(r, {host}); if (v) v.why = why;
    return v;
  }
  // The pages on the school's own site that likely state its grading rules (the program's page first), as the AI knows them
  async function schoolPages(text, host){
    const r = await aiCall({task: "school", auto: false, maxTokens: 1500, temperature: 0, parts: [{text}],
      system: "Give the web addresses of up to 4 pages on the school's own website that state the grading rules for the student: the program's own page, handbook or progression policy first if a program is given (they often state the minimum passing grade), then the school's grading policy or academic calendar page with the letter grade scale. Only give addresses you are confident exist. Reply with JSON only: {\"school\": \"the school's name\", \"site\": \"the school's main web address\", \"urls\": [\"https://...\"]}."});
    const d = (r && r.data) || {}, dom = host ? regDomain(host) : regDomain(hostOf(safeUrl(String(d.site || ""))));
    const urls = (Array.isArray(d.urls) ? d.urls : []).map(u => safeUrl(String(u || "").trim())).filter(u => /^https:\/\//i.test(u));
    // only the school's own site (when it's known), at most 4
    return [...new Set(dom ? urls.filter(u => regDomain(hostOf(u)) === dom) : urls)].slice(0, 4);
  }
  function vetSchool(r, {host = "", via = ""} = {}){
    const d = (r && r.data) || {};
    if (d.found !== true) return null;
    const scale = cleanScale(d.scale, null); if (!scale || scale.length < 3) return null;
    const pass = d.pass != null && d.pass !== "" && Number.isFinite(Number(d.pass)) && Number(d.pass) > 0 && Number(d.pass) <= 100 ? Number(d.pass) : null;
    const prog = d.scope === "program" ? String(d.program || "").trim().slice(0, 80) : "";
    const base = {school: String(d.school || "").trim().slice(0, 80), scale, pass, scope: prog ? "program" : "school", program: prog, note: String(d.note || "").trim().slice(0, 200)};
    if (!via) return Object.assign(base, {url: "", host: "", official: false, recalled: true});
    // from the web: the page it names must be one the search found or the AI actually read (Gemini's search sources name the site in the title)
    const srcs = via === "pages"
      ? (r.fetched || []).filter(u => u.ok).map(u => ({url: safeUrl(u.url), host: hostOf(u.url)})).filter(x => x.host)
      : (r.sources || []).map(x => ({url: safeUrl(x.url), host: /grounding-api-redirect|vertexaisearch/.test(x.url) ? String(x.title || "").toLowerCase().replace(/^www\./, "") : hostOf(x.url)})).filter(x => x.host);
    if (!srcs.length) return null;
    const said = safeUrl(String(d.url || "")), saidHost = hostOf(said);
    const src = srcs.find(x => saidHost && regDomain(x.host) === regDomain(saidHost)) || srcs[0];
    const pageHost = saidHost && regDomain(src.host) === regDomain(saidHost) ? saidHost : src.host;
    const own = host ? regDomain(pageHost) === regDomain(host) : false;
    return Object.assign(base, {url: saidHost && regDomain(src.host) === regDomain(saidHost) ? said : src.url, host: pageHost, official: own, web: true, recalled: false});
  }
  const gsave = () => (state.settings && state.settings.grades) || {};
  const scaleRow = (l, v) => `<div class="gr-scale-row"><label><span class="sr">${esc(tr("gr.sc.letter", "Letter"))}</span><input type="text" name="sl" maxlength="4" value="${esc(l)}" placeholder="A" autocomplete="off" autocapitalize="characters" spellcheck="false" data-noenter></label><label><span class="sr">${esc(tr("gr.sc.pct", "Lowest Percent"))}</span><input type="number" name="sp" min="0" max="100" step="0.5" inputmode="decimal" value="${v == null ? "" : esc(r1(v))}" placeholder="90" data-noenter></label><button type="button" class="icon-btn gr-scale-del" aria-label="${esc(tr("gr.sc.remove", "Remove this letter"))}" title="${esc(tr("gr.sc.remove", "Remove this letter"))}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
  /* Weights over 100%: tick the work that's extra credit and give each one its extra-credit weight (what it can add on top of
     100%), or ("fix") just correct the weights. Only work with its own weight is listed (a category's share is set in Grade Settings). */
  function xcSheet(cid, fix){
    const c = courseOf(cid); if (!c) return;
    const cats = catsOf(c), catW = cats.reduce((s, k) => s + k.w, 0), inCat = t => !!cats.length && !isXc(t) && !!catKey(t, cats);
    const rows = allTasks().filter(t => t.courseId === cid && !t.prepFor && !excused(t) && hasWeight(t) && !inCat(t))
      .sort((a, b) => Number(b.weight) - Number(a.weight) || String(a.title).localeCompare(String(b.title)));
    const row = t => `<li class="xc-row${isXc(t) ? " is-xc" : ""}" data-id="${esc(t.id)}"><span class="xc-t"><b>${esc(t.title)}</b><span class="mini">${esc(t.type)}${t.due ? " · " + esc(fmtShort(t.due)) : ""}</span></span>
      <label class="xc-on"${fix ? " hidden" : ""}><input type="checkbox" data-xc="on" ${isXc(t) ? "checked" : ""}> Extra Credit</label>
      <label class="xc-w"><span class="sr" data-xc-lab>${isXc(t) ? "Extra credit weight" : "Weight"} for ${esc(t.title)}</span><input type="number" data-xc="w" min="0.5" max="100" step="0.5" inputmode="decimal" value="${esc(String(Number(t.weight)))}"><span class="xc-pct" aria-hidden="true">%</span></label></li>`;
    openSheet(`<form class="sheet xc-sheet">${head(fix ? "Fix the Weights" : "Which Is Extra Credit?")}<div class="sheet-body">
      <p style="margin:0">${fix ? "Check each weight against your course outline. Together they should add up to 100%." : "Check the work that's extra credit, then set its <b>extra-credit weight</b>: the most it can add on top of your grade (an extra-credit quiz worth 2% adds up to 2%). The rest should add up to 100%."}</p>
      ${rows.length ? `<ul class="xc-list">${rows.map(row).join("")}</ul>` : `<p class="mini" style="margin:0">Nothing in ${esc(courseLabel(c))} has its own weight. Its weights come from the categories in Grade Settings.</p>`}
      ${cats.length ? `<p class="mini" style="margin:0">Categories in Grade Settings add ${fmtW(catW)}. <button type="button" class="link-btn" data-act="g-course-set" data-id="${esc(cid)}">Change Them</button></p>` : ""}
      <p class="xc-sum" id="xcSum" role="status" aria-live="polite"></p></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="submit" class="btn primary" data-submit>Save</button></div></form>`, () => {
      const changes = [];
      let bad = false;
      dlg.querySelectorAll(".xc-row").forEach(li => {
        const t = state.tasks[li.dataset.id]; if (!t) return;
        const on = !!li.querySelector('[data-xc="on"]').checked, w = Number(String(li.querySelector('[data-xc="w"]').value).replace(",", "."));
        if (!(isNum(w) && w > 0 && w <= 100)) { bad = true; return; }
        if (on === isXc(t) && w === Number(t.weight)) return;
        const nt = clone(t); nt.weight = w; if (on) nt.xc = true; else delete nt.xc;
        changes.push({kind: "task", id: t.id, after: nt});
      });
      if (bad) { toast("Enter a weight from 0.5 to 100 for each item"); return false; }
      if (!changes.length) return;
      const nx = changes.filter(x => x.after.xc).length;
      applyChanges(changes, nx ? `${nx} marked as extra credit in ${courseLabel(c)}` : `Weights updated in ${courseLabel(c)}`);
    });
    const form = dlg.querySelector(".xc-sheet");
    const sum = () => {
      let reg = catW, xc = 0, bad = false;
      form.querySelectorAll(".xc-row").forEach(li => {
        const on = li.querySelector('[data-xc="on"]').checked, w = Number(String(li.querySelector('[data-xc="w"]').value).replace(",", "."));
        li.classList.toggle("is-xc", on);
        const lab = li.querySelector("[data-xc-lab]"); if (lab) lab.textContent = (on ? "Extra credit weight" : "Weight") + " for " + li.querySelector(".xc-t b").textContent;
        if (!(isNum(w) && w > 0 && w <= 100)) { bad = true; return; }
        if (on) xc += w; else reg += w;
      });
      const el = form.querySelector("#xcSum"); if (!el) return;
      el.className = "xc-sum" + (reg > 100.5 ? " xc-over" : reg < 99.5 ? " xc-under" : " xc-ok");
      el.innerHTML = (bad ? "Enter a weight from 0.5 to 100 for each item. " : "") + `Regular work adds up to <b>${fmtW(reg)}</b>${reg > 100.5 ? ", still more than 100%" : reg < 99.5 ? ` (the other ${fmtW(100 - reg)} counts as work still to come)` : ""}.${xc ? ` Extra credit can add up to <b>${fmtW(xc)}</b> on top.` : ""}`;
    };
    form.addEventListener("input", sum); form.addEventListener("change", sum); sum();
  }
  function courseGradeSheet(id){
    const c = courseOf(id); if (!c) return;
    const g = gradingOf(c, true);
    openSheet(`<form class="sheet">${head("Grade Settings")}
      <div class="sheet-body">
        <p style="margin:0"><b>${esc(c.name)}</b>${c.code ? ` <span class="mini">${esc(c.code)}</span>` : ""}</p>
        <div class="gr-passbox">
          <label class="f"><span class="lh">Pass Mark <span class="hint">% needed to pass this course</span></span><input type="number" name="pass" min="0" max="100" step="0.5" inputmode="decimal" value="${esc(r1(g.pass))}" required></label>
          <p class="mini" style="margin:0">${(c.grading || {}).passSrc === "school" && (c.grading || {}).passFrom ? `Filled in from ${esc(c.grading.passFrom)}. Change it if your course outline says otherwise; a sync won't change it back.` : (c.grading || {}).passSrc === "user" ? "You set this, so syncing with your school site won't change it." : "Many courses need a minimum grade to pass, and some need a pass on each part (like the exams). Check your course outline and set it here."}</p>
          <label class="mi-check"><input type="checkbox" name="passAll"> Use This Pass Mark for All My Courses</label>
          <label class="mi-check"><input type="checkbox" name="pf"${g.pf ? " checked" : ""}><span>Pass/Fail Course<span class="sub">Shows Pass or Fail instead of a letter, with no target grade, and leaves it out of your GPA</span></span></label>
        </div>
        <label class="f"><span class="lh">Target Grade <span class="hint">optional, the final grade you're aiming for, the same one shown on the course page</span></span><input type="number" name="goal" min="0" max="100" step="0.5" inputmode="decimal" value="${g.goal != null ? esc(r1(g.goal)) : ""}" placeholder="e.g. 80" aria-describedby="gsGoalErr"><span class="mini gr-target-n err" id="gsGoalErr" role="alert" hidden></span></label>
        <label class="f"><span class="lh">Credits <span class="hint">optional, for your GPA and a weighted average. 0 leaves this course out</span></span><input type="number" name="credits" min="0" max="30" step="0.25" inputmode="decimal" value="${isNum(c.credits) ? esc(c.credits) : ""}" placeholder="e.g. 3"></label>
        ${catsFields(c)}
        ${rulesFields(c)}
        ${curveFields(c)}
        <div class="gr-scale">
          <span class="lh">${esc(tr("gr.sc.title", "Letter Scale"))} <span class="hint">${esc(tr("gr.sc.hint", "each letter and the lowest percent that earns it"))}</span></span>
          <p class="mini gr-scale-look" style="margin:0">${esc(tr("gr.sc.lookOpt", "To look up your school's or your program's scale, use Grade Options at the top of the Grades page."))} <button type="button" class="link-btn" data-act="gp-opts">${esc(tr("gr.sc.lookBtn", "Open Grade Options"))}</button></p>
          <div class="gr-import">
            <p class="mini" style="margin:0">${esc(tr("gr.sc.import", "Have your school's scale? Upload or paste a screenshot, or paste the text, and the boxes below fill in. Check them before you save."))}</p>
            <div class="gr-scale-acts"><label class="btn small gr-file ai-btn">${AI_ICON} ${esc(tr("gr.sc.upload", "Upload Screenshot"))}<input type="file" id="gsFile" accept="image/*,application/pdf" hidden></label><button type="button" class="btn small" id="gsPasteBtn" aria-expanded="false" aria-controls="gsPasteBox">${esc(tr("gr.sc.paste", "Paste a Scale"))}</button></div>
            <div id="gsPasteBox" hidden><label class="f"><span class="lh">${esc(tr("gr.sc.pasteLbl", "Paste the scale here"))}</span><textarea id="gsPaste" rows="5" data-noenter class="gr-scale-in" placeholder="A+ 90-100&#10;A 85-89&#10;A- 80-84"></textarea></label><button type="button" class="btn small primary${aiReady() ? " ai-btn" : ""}" id="gsPasteGo">${aiReady() ? AI_ICON + " " : ""}${esc(tr("gr.sc.read", "Read It"))}</button></div>
            <p class="status-msg" id="gsMsg" aria-live="polite" role="status"></p>
          </div>
          <div class="gr-scale-head" aria-hidden="true"><span>${esc(tr("gr.sc.letter", "Letter"))}</span><span>${esc(tr("gr.sc.pct", "Lowest Percent"))}</span><span></span></div>
          <div id="gsRows" class="gr-scale-rows">${g.scale.map(x => scaleRow(x[0], Number(x[1]))).join("")}</div>
          <div class="gr-scale-acts"><button type="button" class="btn small" id="gsAdd">+ ${esc(tr("gr.sc.add", "Add a Letter"))}</button><label class="gr-preset"><span>${esc(tr("gr.sc.preset", "Standard Scale"))}</span><select id="gsPreset"><option value="">${esc(tr("gr.sc.presetPick", "Choose…"))}</option>${Object.entries(SCALES).map(([k, v]) => `<option value="${k}">${esc(v.name)}</option>`).join("")}</select></label><label class="mi-check"><input type="checkbox" name="all"${g.ownScale ? "" : " checked"}> Use This Scale for All My Courses</label></div>
        </div>
      </div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit>Save</button></div></form>`, fd => {
      const pass = Number(fd.get("pass")), gIn = dlg.querySelector('input[name="goal"]'), gChk = goalCheck(gIn && gIn.validity.badInput ? "?" : fd.get("goal")), goalS = gChk.v == null ? "" : String(gChk.v);
      if (!isNum(pass) || pass < 0 || pass > 100) { toast("Enter a pass mark between 0 and 100"); return false; }
      const gErr = $("#gsGoalErr"); if (gErr) gErr.hidden = !gChk.err;
      if (gChk.err) { if (gErr) gErr.textContent = gChk.err + "."; if (gIn) { gIn.setAttribute("aria-invalid", "true"); gIn.focus(); } toast(gChk.err); return false; }
      if (ui.goalErr && ui.goalErr.cid === c.id) ui.goalErr = null;
      const crS = String(fd.get("credits") || "").trim();
      if (crS && (!isNum(crS) || Number(crS) < 0 || Number(crS) > 30)) { toast("Enter credits between 0 and 30, or leave it blank"); return false; }
      const rules = readRules(fd, c); if (rules === false) return false;
      const cats = readCats(fd); if (cats === false) return false;
      const curve = readCurve(fd, c); if (curve === false) return false;
      // what this form doesn't show (the syllabus's categories) stays; what it does show is replaced
      const keep = {pf: !!fd.get("pf"), cats: cats.length ? cats : null, sylCats: (state.courses[id].grading || {}).sylCats || null, curve, curveHint: (state.courses[id].grading || {}).curveHint || null};
      const ls = fd.getAll("sl").map(x => String(x).trim().toUpperCase().replace(/\s+/g, "")), ps = fd.getAll("sp").map(x => String(x).trim());
      const scale = [], seenL = new Set();
      for (let i = 0; i < ls.length; i++) {
        if (!ls[i] && !ps[i]) continue;
        if (!/^[A-Z0-9][A-Z0-9+\-:.]{0,3}$/.test(ls[i])) { toast(tr("gr.sc.badLetter", "Each box needs a letter, like A+ or B")); return false; }
        if (!isNum(ps[i]) || Number(ps[i]) < 0 || Number(ps[i]) > 100) { toast(tr("gr.sc.badPct", "Enter a percent from 0 to 100 for {l}", {l: ls[i]})); return false; }
        if (seenL.has(ls[i])) { toast(tr("gr.sc.dup", "{l} is in the list twice", {l: ls[i]})); return false; }
        seenL.add(ls[i]); scale.push([ls[i], Number(ps[i])]);
      }
      if (scale.length < 2) { toast(tr("gr.sc.few", "Add at least two letters with their percents")); return false; }
      scale.sort((a, b) => b[1] - a[1]);
      const isDef = JSON.stringify(scale) === JSON.stringify(G_SCALE);
      const all = !!fd.get("all");
      if (all) saveG({scale: isDef ? null : scale});
      // no scale of its own when it's the one every course follows (not when it's the standard one: another may be set for them all)
      const own = all || JSON.stringify(scale) === JSON.stringify((okScale(gset().scale) ? gset().scale : G_SCALE).slice().sort((a, b) => b[1] - a[1])) ? null : scale;
      const n = clone(state.courses[id]), was = (state.courses[id].grading || {});
      const mine = r1(pass) !== r1(g.pass) || was.passSrc === "user";
      if (fd.get("passAll")) {
        saveG({pass: r1(pass), passSrc: "user"});
        const chs = coursesArr().filter(x => x.id !== id).map(x => { const o = clone(x); o.grading = Object.assign({}, o.grading || {}, {pass: null, passSrc: "user", passFrom: ""}); return {kind: "course", id: x.id, after: o}; });
        n.grading = Object.assign({pass: null, passSrc: "user", passFrom: "", goal: goalS ? r1(Number(goalS)) : null, scale: own, rules}, keep);
        n.credits = crS ? Number(crS) : null;
        applyChanges(chs.concat([{kind: "course", id, after: n}]), `Pass mark set to ${fmtP(pass)} for all your courses`);
        return;
      }
      n.grading = Object.assign({pass: r1(pass) === r1(gset().pass) && !mine ? null : r1(pass), goal: goalS ? r1(Number(goalS)) : null, scale: own},
        mine ? {passSrc: "user", passFrom: ""} : {passSrc: was.passSrc || "", passFrom: was.passFrom || ""}, {rules}, keep);
      n.credits = crS ? Number(crS) : null;
      applyChanges([{kind: "course", id, after: n}], "Grade settings saved");
    });
    wireScale();
    wireRules();
    wireCurve();
    wireCats(c);
  }
  /* The course's curve in Grade Settings */
  const CURVE_OPT = {"": "Not curved", add: "Points added to the final grade", cut: "Letter cutoffs lowered", mean: "Curved to a class average"};
  const CV_N_LBL = {cut: `Points Lower <span class="hint">every letter cutoff and the pass mark move down this much</span>`, add: `Points Added <span class="hint">to your final grade, in percent</span>`};
  function curveFields(c){
    const cv = GCURVE.norm((c.grading || {}).curve), hint = (c.grading || {}).curveHint, k = cv ? cv.k : "";
    const est = k === "mean" ? (() => { try { return courseGrade(c).curveEst; } catch (e) { return null; } })() : null;
    return `<fieldset class="gr-rules gr-curve"><legend>Curve <span class="hint">optional, if your instructor curves this course</span></legend>
      ${hint ? `<p class="mini gr-curve-hint" style="margin:0">Your syllabus mentions a curve: “${esc(hint)}”. Set it here once you know how it works.</p>` : `<p class="mini" style="margin:0">Your marks stay as they are. The curve is added on top, and the Grades page says where it's counted. A curve on one exam goes on that exam's mark instead.</p>`}
      <label class="f"><span class="lh">How It's Curved</span><select name="cvk" id="gsCvK">${Object.entries(CURVE_OPT).map(([v, l]) => `<option value="${v}"${v === k ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
      <div class="gr-cv-f" data-cv="add cut"${k === "add" || k === "cut" ? "" : " hidden"}><label class="f"><span class="lh" id="gsCvNL">${CV_N_LBL[k === "cut" ? "cut" : "add"]}</span><input type="number" name="cvn" min="0" max="50" step="0.5" inputmode="decimal" value="${cv && cv.n ? esc(r1(cv.n)) : ""}" placeholder="e.g. 4"></label></div>
      <div class="gr-cv-f gr-bonus" data-cv="mean"${k === "mean" ? "" : " hidden"}><label class="f"><span class="lh">Class Average Becomes <span class="hint">the percent the class average is curved to</span></span><input type="number" name="cvto" min="1" max="100" step="0.5" inputmode="decimal" value="${cv && cv.to ? esc(r1(cv.to)) : ""}" placeholder="e.g. 80"></label>
        <label class="f"><span class="lh">Class Average So Far <span class="hint">${est && est.from === "school" ? `from your school site: ${esc(fmtP(est.avg))}` : "optional, if your school site doesn't show it"}</span></span><input type="number" name="cvavg" min="1" max="100" step="0.5" inputmode="decimal" value="${cv && cv.avg != null ? esc(r1(cv.avg)) : ""}" placeholder="e.g. 71"></label>
        <p class="mini" style="margin:0;grid-column:1/-1">This one's an estimate, so it's shown with your projected grade but not counted in your grade until you choose Count It.</p></div></fieldset>`;
  }
  function wireCurve(){
    const k = $("#gsCvK"); if (!k) return;
    k.addEventListener("change", () => { $$(".gr-cv-f", dlg).forEach(el => { el.hidden = !el.dataset.cv.split(" ").includes(k.value); }); const l = $("#gsCvNL"); if (l) l.innerHTML = CV_N_LBL[k.value === "cut" ? "cut" : "add"]; });
  }
  // the curve from the Grade Settings form: null for none, false after saying what's wrong
  function readCurve(fd, c){
    const k = String(fd.get("cvk") || ""), old = GCURVE.norm((c.grading || {}).curve); if (!k) return null;
    const src = old && old.k === k && old.src === "syllabus" ? "syllabus" : "user";
    if (k === "add" || k === "cut") {
      const n = Number(fd.get("cvn"));
      if (!isNum(fd.get("cvn")) || n <= 0 || n > 50) { toast(k === "cut" ? "Enter how many points lower the cutoffs are, from 0.5 to 50" : "Enter the points the curve adds, from 0.5 to 50"); return false; }
      return {k, n: r2(n), src};
    }
    const to = Number(fd.get("cvto")), avS = String(fd.get("cvavg") || "").trim(), av = Number(avS);
    if (!isNum(fd.get("cvto")) || to <= 0 || to > 100) { toast("Enter the class average the course is curved to, as a percent"); return false; }
    if (avS && (!isNum(avS) || av <= 0 || av > 100)) { toast("Enter the class average so far as a percent, or leave it blank"); return false; }
    return {k: "mean", to: r2(to), avg: avS ? r2(av) : null, src};
  }
  // What the course's curve does, said on the Grades page
  function curveLine(gr){
    const cv = gr.curve; if (!cv) return "";
    const cid = esc(gr.c.id), ch = `<button type="button" class="link-btn" data-act="g-course-set" data-id="${cid}">Change</button>`;
    if (cv.k === "add") return `<b>Curve:</b> ${fmtW(cv.n)} added to your final grade. Every number here counts it${gr.rawCurrent != null ? `; without it you're at ${fmtP(gr.rawCurrent)}` : ""}. ${ch}`;
    if (cv.k === "cut") return `<b>Curve:</b> every letter cutoff and the pass mark are ${fmtW(cv.n)} lower, so the letters here are the curved ones. ${ch}`;
    const e = gr.curveEst, base = finalOf(gr);
    if (!e) return `<b>Curve:</b> curved so the class average becomes ${fmtP(cv.to)}. Add the class average so far in Grade Settings to see what it's worth. ${ch}`;
    if (e.pts <= 0.05) return `<b>Curve:</b> the class average so far (${fmtP(e.avg)}${e.from === "school" ? ", from your school site" : ""}) is already at the ${fmtP(cv.to)} it's curved to, so the curve may not add anything. ${ch}`;
    const L = base != null ? letterOf(base + e.pts, gr.g.scale) : "";
    return `<b>Expected curve:</b> about +${r1(e.pts)} points, from a class average of ${fmtP(e.avg)}${e.from === "school" ? " (from your school site)" : ""} curved to ${fmtP(cv.to)}.${base != null ? ` With it, you'd finish around ${fmtP(base + e.pts)}${L ? " " + esc(L) : ""}.` : ""} It's an estimate, so it isn't in your grade yet. <button type="button" class="link-btn" data-act="g-curve-count" data-id="${cid}" data-n="${esc(r1(e.pts))}">Count It</button> ${ch}`;
  }
  /* Grading rules in Grade Settings */
  const CAT_OPT = {Quiz: "Quizzes", Assignment: "Assignments", Exam: "Midterms or Tests (Never the Final)", Lab: "Labs", Project: "Projects", Reading: "Readings", Other: "Other Items"};
  const dropRow = d => `<div class="gr-drop-row"><span>Drop the Lowest</span><label><span class="sr">How many</span><input type="number" name="dn" min="1" max="20" step="1" inputmode="numeric" value="${esc(d ? d.n : 1)}" data-noenter></label><label><span class="sr">Of which type</span><select name="dc">${Object.entries(CAT_OPT).map(([k, l]) => `<option value="${k}"${d && d.cat === k ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label><button type="button" class="icon-btn gr-drop-del" aria-label="Remove this rule" title="Remove this rule"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
  // "Must pass" parts: a type's average, or the final exam alone, that has to reach its own minimum
  const MUST_OPT = {Exam: "Exams (average)", Final: "Final Exam", Quiz: "Quizzes (average)", Lab: "Labs (average)", Assignment: "Assignments (average)", Project: "Projects (average)"};
  const DEL_X = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
  const mustRow = m => `<div class="gr-drop-row gr-must-row"><span>Must Pass</span><label><span class="sr">Which part</span><select name="mc">${Object.entries(MUST_OPT).map(([k, l]) => `<option value="${k}"${m && m.cat === k ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label><label class="gr-must-min"><span>at least</span><input type="number" name="mm" min="1" max="100" step="0.5" inputmode="decimal" value="${esc(m ? r1(m.min) : 50)}" aria-label="Minimum percent" data-noenter><span aria-hidden="true">%</span></label><button type="button" class="icon-btn gr-drop-del" aria-label="Remove this rule" title="Remove this rule">${DEL_X}</button></div>`;
  /* Category weights in Grade Settings: "Quizzes 20%" shared by every quiz */
  const CATW_OPT = {Quiz: "Quizzes", Assignment: "Assignments", Lab: "Labs", Exam: "Midterms or Tests", Final: "Final Exam", Project: "Projects", Reading: "Readings", Other: "Other Items"};
  const catRow = k => `<div class="gr-cat-row"><label><span class="sr">Type of work</span><select name="kc">${Object.entries(CATW_OPT).map(([v, l]) => `<option value="${v}"${k && k.cat === v ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label><label class="gr-cat-w"><span class="sr">Weight</span><input type="number" name="kw" min="0.5" max="100" step="0.5" inputmode="decimal" value="${k && k.w ? esc(r1(k.w)) : ""}" placeholder="20" data-noenter><span aria-hidden="true">%</span></label><label><span class="sr">How it's shared</span><select name="kb"><option value="eq"${!k || k.by !== "pts" ? " selected" : ""}>Shared equally</option><option value="pts"${k && k.by === "pts" ? " selected" : ""}>Shared by points</option></select></label><button type="button" class="icon-btn gr-drop-del" aria-label="Remove this category" title="Remove this category">${DEL_X}</button></div>`;
  // the syllabus's grading breakdown by type ({Quiz: {pct}, Final: {pct}}), as category rows to offer
  function catsFrom(byType){
    const out = [];
    Object.entries(byType || {}).forEach(([k, v]) => { const w = v && Number(v.pct); if (CATW_OPT[k] && w > 0 && w <= 100) out.push({cat: k, w: r1(w), by: "eq"}); });
    return out.length >= 2 ? out : null;
  }
  function catsFields(c){
    const cats = catsOf(c), syl = (c.grading || {}).sylCats, sylOk = Array.isArray(syl) && syl.length && !cats.length;
    return `<fieldset class="gr-rules gr-cats"><legend>Category Weights <span class="hint">optional, when your outline weights types of work</span></legend>
      <p class="mini" style="margin:0">If your outline says something like "Quizzes 20%", add it here. Every quiz shares that 20%, equally or by points, including ones added later, so a new quiz counts as soon as it's marked. Types not listed use each task's own weight.</p>
      ${sylOk ? `<p class="mini gr-cats-syl" style="margin:0">Your syllabus gives ${esc(syl.map(k => `${CATW_OPT[k.cat] || k.cat} ${r1(k.w)}%`).join(", "))}. <button type="button" class="link-btn" id="grCatSyl">Use These</button></p>` : ""}
      <div id="grCats" class="gr-drops">${cats.map(catRow).join("")}</div>
      <div class="gr-scale-acts"><button type="button" class="btn small" id="grCatAdd">+ Add a Category</button><span class="mini" id="grCatSum" role="status"></span></div></fieldset>`;
  }
  function wireCats(c){
    const box = $("#grCats"), add = $("#grCatAdd"), sum = $("#grCatSum"); if (!box || !add) return;
    const total = () => { const v = $$('input[name="kw"]', box).reduce((s, i) => s + (Number(i.value) || 0), 0); if (sum) sum.textContent = v ? `Categories add up to ${r1(v)}%${v > 100.5 ? ", more than 100%" : ""}.` : ""; };
    add.addEventListener("click", () => {
      const used = new Set($$('select[name="kc"]', box).map(x => x.value)), cat = Object.keys(CATW_OPT).find(k => !used.has(k)); if (!cat) return;
      box.insertAdjacentHTML("beforeend", catRow({cat})); const i = box.querySelector(".gr-cat-row:last-child input"); if (i) i.focus(); total();
    });
    box.addEventListener("click", e => { const b = e.target.closest(".gr-drop-del"); if (!b) return; b.closest(".gr-cat-row").remove(); add.focus(); total(); });
    box.addEventListener("input", total);
    const sy = $("#grCatSyl");
    if (sy) sy.addEventListener("click", () => { box.innerHTML = ((c.grading || {}).sylCats || []).map(catRow).join(""); sy.closest("p").remove(); total(); });
    total();
  }
  // The category rows from the form, or false after saying what's wrong
  function readCats(fd){
    const kc = fd.getAll("kc"), kw = fd.getAll("kw"), kb = fd.getAll("kb"), out = [], seen = new Set();
    for (let i = 0; i < kc.length; i++) {
      const w = String(kw[i] || "").trim(), cat = String(kc[i] || "");
      if (!w) continue;
      if (!isNum(w) || Number(w) <= 0 || Number(w) > 100) { toast(`Enter a weight from 1 to 100 for ${CATW_OPT[cat] || cat}`); return false; }
      if (seen.has(cat)) { toast(`${CATW_OPT[cat] || cat} is in the categories twice`); return false; }
      seen.add(cat); out.push({cat, w: r1(Number(w)), by: kb[i] === "pts" ? "pts" : "eq"});
    }
    return out;
  }
  function rulesFields(c){
    const R = rulesOf(c), fromSyl = R.drops.some(d => d.src === "syllabus") || (R.bonus.pts > 0 && R.bonus.src === "syllabus");
    return `<fieldset class="gr-rules"><legend>Grading Rules <span class="hint">optional, from your course outline</span></legend>
      <p class="mini" style="margin:0">${fromSyl ? "Found in your syllabus. Check them against your course outline." : "If the lowest quiz or homework is dropped, or there's bonus credit, add it here and every number on the Grades page counts it."}</p>
      <div id="grDrops" class="gr-drops">${R.drops.map(dropRow).join("")}</div>
      <button type="button" class="btn small" id="grDropAdd" style="justify-self:start">+ Drop the Lowest…</button>
      <div id="grMusts" class="gr-drops">${R.must.map(mustRow).join("")}</div>
      <button type="button" class="btn small" id="grMustAdd" style="justify-self:start">+ Must Pass a Part…</button>
      <div class="gr-bonus"><label class="f"><span class="lh">Bonus Available <span class="hint">% of the final grade, like extra credit</span></span><input type="number" name="bpts" min="0" max="50" step="0.25" inputmode="decimal" value="${R.bonus.pts > 0 ? esc(r1(R.bonus.pts)) : ""}" placeholder="0"></label>
        <label class="f"><span class="lh">Bonus Earned <span class="hint">% you've earned so far</span></span><input type="number" name="bgot" min="0" max="50" step="0.25" inputmode="decimal" value="${R.bonus.got > 0 ? esc(r1(R.bonus.got)) : ""}" placeholder="0"></label></div></fieldset>`;
  }
  function wireRules(){
    const box = $("#grDrops"), add = $("#grDropAdd"); if (!box || !add) return;
    add.addEventListener("click", () => {
      const used = new Set($$('select[name="dc"]', box).map(x => x.value)), cat = Object.keys(CAT_OPT).find(k => !used.has(k));
      if (!cat) return;
      box.insertAdjacentHTML("beforeend", dropRow({n: 1, cat}));
      const i = box.querySelector(".gr-drop-row:last-child input"); if (i) i.focus();
    });
    box.addEventListener("click", e => { const b = e.target.closest(".gr-drop-del"); if (!b) return; b.closest(".gr-drop-row").remove(); add.focus(); });
    const mb = $("#grMusts"), ma = $("#grMustAdd");
    if (mb && ma) {
      ma.addEventListener("click", () => {
        const used = new Set($$('select[name="mc"]', mb).map(x => x.value)), cat = Object.keys(MUST_OPT).find(k => !used.has(k)); if (!cat) return;
        mb.insertAdjacentHTML("beforeend", mustRow({cat, min: 50}));
        const i = mb.querySelector(".gr-drop-row:last-child select"); if (i) i.focus();
      });
      mb.addEventListener("click", e => { const b = e.target.closest(".gr-drop-del"); if (!b) return; b.closest(".gr-drop-row").remove(); ma.focus(); });
    }
  }
  // The rules from the Grade Settings form, or false after telling the student what's wrong
  function readRules(fd, c){
    const old = rulesOf(c), ns = fd.getAll("dn"), cs = fd.getAll("dc"), drops = [], seen = new Set();
    for (let i = 0; i < ns.length; i++) {
      const n = Number(ns[i]), cat = String(cs[i] || "");
      if (!Number.isInteger(n) || n < 1 || n > 20) { toast("Enter how many to drop, from 1 to 20"); return false; }
      if (seen.has(cat)) { toast(`There are two rules for ${CAT_OPT[cat] || cat}`); return false; }
      seen.add(cat);
      const was = old.drops.find(d => d.cat === cat && d.n === n);
      drops.push({cat, n, src: was ? was.src : "user"});
    }
    const bp = String(fd.get("bpts") || "").trim(), bg = String(fd.get("bgot") || "").trim();
    if ((bp && (!isNum(bp) || Number(bp) < 0 || Number(bp) > 50)) || (bg && (!isNum(bg) || Number(bg) < 0 || Number(bg) > 50))) { toast("Enter bonus points between 0 and 50"); return false; }
    const pts = bp ? Number(bp) : 0, got = bg ? Number(bg) : 0;
    if (got > pts && pts > 0) { toast("Bonus earned can't be more than the bonus available"); return false; }
    const bonus = pts > 0 || got > 0 ? {pts: Math.max(pts, got), got, src: pts === old.bonus.pts && (old.bonus.src === "syllabus" || (old.bonus.src === "school" && got === old.bonus.got)) ? old.bonus.src : "user"} : null;
    const mm = fd.getAll("mm"), mc = fd.getAll("mc"), must = [], seenM = new Set();
    for (let i = 0; i < mm.length; i++) {
      const v = Number(mm[i]), cat = String(mc[i] || "");
      if (!isNum(mm[i]) || v <= 0 || v > 100) { toast("Enter the part's minimum as a percent from 1 to 100"); return false; }
      if (seenM.has(cat)) { toast(`There are two must-pass rules for ${MUST_OPT[cat] || cat}`); return false; }
      seenM.add(cat); must.push({cat, min: r1(v)});
    }
    return drops.length || bonus || must.length ? Object.assign({drops, bonus}, must.length ? {must} : {}) : null;
  }
  // The scale boxes
  function wireScale(){
    const rows = $("#gsRows"), msg = $("#gsMsg"), say = t => { if (msg) msg.textContent = t; };
    let dirty = false;
    const fill = sc => { rows.innerHTML = sc.map(x => scaleRow(x[0], Number(x[1]))).join(""); };
    rows.addEventListener("input", () => { dirty = true; });
    const run = async src => {
      say(tr("gr.sc.reading", "Reading the scale…"));
      [$("#gsFile"), $("#gsPasteGo")].forEach(b => { if (b) b.disabled = true; });
      try {
        const r = await readScale(src); fill(r.scale);
        say(trn("gr.sc.done", r.scale.length, "Filled in {n} letter. Check it, then save.|Filled in {n} letters. Check them, then save.") + (r.how === "plain" ? " " + tr("gr.sc.plainNote", "(Read without AI.)") : ""));
      } catch (e) { say((e && e.message) || tr("gr.sc.aiFail", "Couldn't read a grade scale from that. Make sure it shows letters with percents, or type them in the boxes.")); }
      [$("#gsFile"), $("#gsPasteGo")].forEach(b => { if (b) b.disabled = false; });
    };
    $("#gsPreset").addEventListener("change", e => {
      const P = SCALES[e.target.value]; if (!P) return;
      dirty = true; fill(P.scale);
      const pi = dlg.querySelector('input[name="pass"]'); if (pi) pi.value = String(passOf(P.scale));
      say(tr("gr.sc.presetDone", "Filled in the {name} scale, with a {p}% pass mark. Change any box to match your course outline.", {name: P.name, p: passOf(P.scale)}));
    });
    $("#gsAdd").addEventListener("click", () => { dirty = true; rows.insertAdjacentHTML("beforeend", scaleRow("", null)); const i = rows.querySelector(".gr-scale-row:last-child input"); if (i) i.focus(); });
    rows.addEventListener("click", e => { const b = e.target.closest(".gr-scale-del"); if (!b) return; dirty = true; const r = b.closest(".gr-scale-row"), nx = r.nextElementSibling || r.previousElementSibling; r.remove(); const f = nx ? nx.querySelector("input") : $("#gsAdd"); if (f) f.focus(); });
    $("#gsFile").addEventListener("change", e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) run({file: f}); });
    const box = $("#gsPasteBox"), pb = $("#gsPasteBtn");
    pb.addEventListener("click", () => { box.hidden = !box.hidden; pb.setAttribute("aria-expanded", String(!box.hidden)); if (!box.hidden) $("#gsPaste").focus(); });
    $("#gsPasteGo").addEventListener("click", () => { const t = $("#gsPaste").value; if (!t.trim()) { say(tr("gr.sc.empty", "Paste the grade scale first.")); $("#gsPaste").focus(); return; } run({text: t}); });
    // (the dialog is shared, so this stops with this sheet, or it would read a picture pasted in any later one)
    dlg.addEventListener("paste", function onPaste(e){
      if (!rows.isConnected) { dlg.removeEventListener("paste", onPaste); return; }
      const it = [...((e.clipboardData && e.clipboardData.items) || [])].find(x => x.kind === "file" && /^image\//.test(x.type)); if (!it) return;
      const f = it.getAsFile(); if (f) { e.preventDefault(); run({file: f}); }
    });
  }

  /* Grades sheet (from Settings and the Courses page) */
  function gradesSheet(){
    const all = grades();
    const waiting = waitingOf(all);
    const s = gset();
    const rows = all.map(gr => {
      const c = gr.c, g = gr.g, L = p => letterOf(p, g.scale);
      const line = gradeLine(gr);
      return `<li class="gs-row" style="--c:${esc(c.color)}">
        <button class="gs-main" data-act="g-open-course" data-id="${esc(c.id)}"><span class="gs-name">${esc(c.name)}${c.code ? ` <span class="mini">${esc(c.code)}</span>` : ""}</span><span class="mini">${esc(line)}</span>${gr.risk ? riskPill(gr.risk) : ""}</button>
        <span class="gs-grade">${gr.current != null ? `<b>${fmtP(gr.current)}</b><span class="mini">${esc(L(gr.current))}</span>` : `<span class="mini">Pass ${fmtP(g.pass)}</span>`}</span>
        <button class="icon-btn" data-act="g-course-set" data-id="${esc(c.id)}" aria-label="Grade settings for ${esc(c.name)}" title="Grade Settings"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg></button></li>`;
    }).join("");
    openSheet(`<div class="sheet">${head("Grades")}
      <div class="sheet-body">
        <p class="mini" style="margin:0">Your grade on the work marked so far, and what you need on the rest. Tap a course for the full picture.</p>
        ${all.length ? `<ul class="gs-list">${rows}</ul>` : `<div class="empty"><strong>No Courses Yet</strong>Add your courses first.</div>`}
        ${waiting.length ? `<h3 class="fsec" style="margin:4px 0 0">Waiting for a Mark</h3><ul class="gs-wait">${waiting.slice(0, 40).map(t => { const c = courseOf(t.courseId); return `<li style="--c:${esc(colorOf(t.courseId))}"><span class="gs-name">${esc(t.title)}<span class="mini">${c ? esc(courseLabel(c)) + ", " : ""}worth ${esc(fmtW(wOf(t)))}, ${waitAgo(t)}</span></span><button class="btn small" data-act="g-mark" data-id="${esc(t.id)}" data-back="grades">Add Mark</button></li>`; }).join("")}</ul>` : ""}
        <h3 class="fsec" style="margin:4px 0 0">Options</h3>
        <div class="menu-list">
          <div class="cap-row"><label for="gPassIn" style="flex:1;font-weight:600">Default Pass Mark<span class="sub">For courses where you haven't set one. Check each course outline.</span></label><input type="number" id="gPassIn" min="0" max="100" step="0.5" value="${esc(r1(s.pass))}"> %</div>${gpaOpt()}
          <label class="mi-check gs-opt"><input type="checkbox" id="gAskIn" ${s.prompt ? "checked" : ""}><span>Ask for My Mark After I Finish Graded Work<span class="sub">A small note a few seconds later. Easy to skip.</span></span></label>
          <label class="mi-check gs-opt"><input type="checkbox" id="gRwIn" ${s.rescue ? "checked" : ""}><span>Offer Help When My Week Looks Too Full<span class="sub">A Rough Week banner on the Board</span><button type="button" class="link-btn gs-rw-now" data-act="rw-open">Plan a Rough Week Now</button></span></label>
        <label class="mi-check gs-opt"><input type="checkbox" id="gClsIn" ${s.cls ? "checked" : ""}><span>${esc(tr("gb.opt", "Compare My Marks to the Class"))}<span class="sub">${esc(tr("gb.opt.s", "For school-synced courses that share class averages"))}</span></span></label>
        </div>
      </div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn primary" data-act="close">Done</button></div></div>`);
    $("#gPassIn").addEventListener("change", e => { const v = clampP(Number(e.target.value) || 0); saveG({pass: v, passSrc: "user"}); scheduleRender(); toast(`Default pass mark set to ${fmtP(v)}`); });
    $("#gAskIn").addEventListener("change", e => { saveG({prompt: e.target.checked}); toast(e.target.checked ? "Studyboard will ask for marks" : "Studyboard won't ask for marks"); });
    $("#gRwIn").addEventListener("change", e => { saveG({rescue: e.target.checked}); scheduleRender(); });
    $("#gClsIn").addEventListener("change", e => { saveG({cls: e.target.checked}); scheduleRender(); });
  }
  hook("menu", () => `<button data-act="g-grades"><span>Grades<span class="sub">Your marks, what you need on the rest, and pass marks</span></span></button>`);

  /* Today's Plan: courses near their pass mark move up a little */
  const BOOST = {risk: 1.25, out: 1.1, watch: 1.12};
  const origCF = computeFocusNow;
  computeFocusNow = function(){
    const F = origCF.apply(this, arguments);
    try { boostFocus(F); } catch(e) { console.warn("grades: focus", e); }
    return F;
  };
  function boostFocus(F){
    if (!F || !F.ranked) return;
    const risk = {}, short = {};
    coursesArr().forEach(c => { const gr = courseGrade(c); if (gr.risk) risk[c.id] = gr; else { const gs = goalShort(gr); if (gs) short[c.id] = {gr, gs}; } });
    if (!Object.keys(risk).length && !Object.keys(short).length) return;
    let any = false;
    const why0 = (x, why) => { x.reasons = (x.reasons || []).slice(); x.reasons.splice(Math.min(1, x.reasons.length), 0, why); };
    Object.values(F.info).forEach(x => {
      const t = x.t;
      if (x.dl > 21 || (x.dl < 0 && x.dead)) return;
      const gr = risk[t.courseId];
      // a study session counts for the graded exam it prepares for (as under a goal, below)
      const ex = t.prepFor ? allTasks().find(y => y.id === t.prepFor) : null;
      const graded = ex ? gradeShare(ex) > 0 && markPct(ex) == null : (gradeShare(t) > 0 || PTS_W[t.id]) && markPct(t) == null;
      if (gr) {
        if (!graded) return;
        // Work due now keeps its own order (what saves the most marks today), so only its reason changes
        if (!x.tier) x.score *= BOOST[gr.risk];
        x.passBoost = gr.risk; any = true;
        const np = gr.need(gr.g.pass), nm = courseLabel(gr.c);
        why0(x, gr.risk === "risk" ? `Helps you pass ${nm}: you need about ${Math.round(np)}% on what's left` : gr.risk === "watch" ? `${nm} is close to its ${r1(gr.g.pass)}% pass mark` : `Every mark counts in ${nm}`);
        return;
      }
      // Under a goal: graded work, and study sessions for a graded exam, get a smaller lift than a pass-mark risk
      const s = short[t.courseId]; if (!s) return;
      if (!graded) return;
      if (!x.tier) x.score *= 1.06 + Math.min(0.12, s.gs.gap / 100);
      x.goalBoost = true; any = true;
      const nm = courseLabel(s.gr.c), goal = s.gr.g.goal;
      why0(x, s.gs.under > 0.05 ? `${nm} is ${r1(s.gs.under)} pt${r1(s.gs.under) === 1 ? "" : "s"} under your ${fmtP(goal)} target: you need about ${Math.round(s.gs.ng)}% on what's left` : `To reach your ${fmtP(goal)} target in ${nm}, you need about ${Math.round(s.gs.ng)}% on what's left`);
    });
    if (!any) return;
    F.ranked.sort((a, b) => b.score - a.score);
    if (typeof deadlineGuard === "function") { deadlineGuard(F.ranked, x => x, "score"); F.ranked.sort((a, b) => b.score - a.score); }
    const left = splitToday(F.ranked, F.th, F.th >= F.thSet - F.doneToday - 0.001);
    F.planned = F.th - Math.max(0, left);
    if (F.av) { try { F.avail = availPlan(F.av, F.ranked, F.th0, F.ranked.reduce((t, x) => t + (x.need || 0), 0), F.day, F.today, F.now, typeof nuLead === "function" ? nuLead(F) : ""); F.slotsBy = F.avail.by; if (F.avail.active) F.planned = F.avail.planned; } catch (e) { console.warn(e); } }
    F.gapWhy = planGapWhy(F);
  }
  const origFocusHtml = focusHtml;
  focusHtml = function(){
    const html = origFocusHtml.apply(this, arguments);
    const i = html.indexOf('class="plan-how"'); if (i < 0) return html;
    // one line in the ranking list: courses near their pass mark (or under their target grade) move up
    const L = html.indexOf('class="plan-how-list"', i); if (L < 0) return html;
    const dn = html.indexOf("<li><b>Today's time</b>", L), j = dn > 0 ? dn : html.indexOf("</ul>", L); if (j < 0) return html;
    const p = `<li><b>Courses near their pass mark</b> (or under their target grade) move up.</li>`;
    return html.slice(0, j) + p + html.slice(j);
  };

  /* Rough Week Rescue */
  const RW_KEY = "studyboard:roughWeekHidden";
  const rwHidden = () => { try { return localStorage.getItem(RW_KEY) === mondayOf(todayISO()); } catch(e) { return false; } };
  function rwWindow(){
    const today = todayISO(), end = addDays(today, 6), dh = dailyHours(), th = todayHours();
    const cap = Number(state.settings.capacity) || 0, byDay = th + dh * 6;
    return {today, end, avail: cap ? Math.min(byDay, cap) : byDay, capUsed: !!cap && cap < byDay, cap, byDay};
  }
  // Hours of a task that land in the next 7 days
  function loadOf(t, w){
    if (!t || t.status === "done" || !t.due) return 0;
    const R = remainingOf(t); if (!(R > 0)) return 0;
    const dl = dayDiff(w.today, t.due);
    if (dl < 0) return t.late === "none" ? 0 : R;
    if (t.due <= w.end) return R;
    if (MILESTONE(t.type)) { const s = addDays(t.due, -7), a = s < w.today ? w.today : s; if (a > w.end) return 0; return R * (dayDiff(a, w.end) + 1) / Math.max(1, dayDiff(a, addDays(t.due, -1)) + 1); }
    const s0 = startOf(t), s = !s0 || s0 < w.today ? w.today : s0;
    if (s > w.end) return 0;
    return R * (dayDiff(s, w.end) + 1) / Math.max(1, dayDiff(s, t.due) + 1);
  }
  function rwPlan(){
    const w = rwWindow();
    const open = tasksArr().filter(t => t.status !== "done" && t.due);
    const items = open.map(t => ({t, h: loadOf(t, w)})).filter(x => x.h > 0.05).sort((a, b) => sortTasks(a.t, b.t));
    const overdue = open.filter(t => t.due < w.today && t.late !== "none").length;
    const fixed = [], sugg = [];
    items.forEach(x => {
      const t = x.t, W = gradeShare(t), exam = t.prepFor && state.tasks[t.prepFor];
      const fix = why => fixed.push(Object.assign({}, x, {why}));
      if (MILESTONE(t.type)) return fix(t.type === "Exam" ? "Exam date" : "Quiz date");
      if (t.due > w.end && t.status === "todo" && !blockers(t).length) {
        const ns = addDays(w.end, 1), left = dayDiff(ns, t.due);
        // big work left for the few days before its due date isn't ticked: starting it later would crowd them
        const R = remainingOf(t) || 0, roomy = R <= left * dailyHours() * 0.5;
        if (left >= 1) return sugg.push(Object.assign({}, x, {ov: {start: ns}, on: W < 15 && left >= 3 && roomy, label: `Start ${fmtShort(ns)} instead`,
          note: W >= 15 ? `It isn't due until ${fmtShort(t.due)}, but it's worth ${fmtW(W)}, so only move it if next week has room.` : !roomy ? `It isn't due until ${fmtShort(t.due)}, but it still needs about ${fmtHM(R)}, so only move it if next week has room.` : `It isn't due until ${fmtShort(t.due)}, so it can wait until next week.`}));
      }
      if (W >= 15) return fix(`Worth ${fmtW(W)} of your grade`);
      if (t.late === "none") return fix("No late work accepted");
      const selfSet = t.type === "Study" || t.type === "Reading" || (!W && t.type === "Other");
      if (selfSet) {
        let nd = addDays(t.due < w.today ? w.today : t.due, 7);
        if (exam && exam.status !== "done" && exam.due) { const lim = addDays(exam.due, -1); if (lim <= w.end) return fix(`Study time for ${exam.title}`); if (nd > lim) nd = lim; }
        const shift = dayDiff(t.due, nd), st = t.start ? addDays(t.start, shift) : "";
        return sugg.push(Object.assign({}, x, {ov: {due: nd, start: st && st > nd ? nd : st}, on: true, label: `Move to ${fmtShort(nd)}`,
          note: t.type === "Reading" ? "Skim it now if you have a spare moment, and read it closely next week." : t.type === "Study" ? "Study sessions you planned yourself can move." : "You set this date yourself, so it can move."}));
      }
      if (W > 0 && W <= 5 && t.due <= w.end) {
        const nd = addDays(t.due < w.today ? w.today : t.due, 3);
        return sugg.push(Object.assign({}, x, {ov: {due: nd}, on: false, label: `Hand in by ${fmtShort(nd)}`,
          note: t.late === "free" ? `Worth only ${fmtW(W)}, and late work is accepted with no penalty.` : `Worth only ${fmtW(W)}. Check the late policy with your instructor first.`}));
      }
      fix(W ? `Graded deadline, worth ${fmtW(W)}` : t.type === "Study" ? "Study session" : "Class deadline");
    });
    const heavy = items.filter(x => !MILESTONE(x.t.type) && gradeShare(x.t) >= 10 && x.t.due >= w.today && x.t.due <= w.end && x.h >= 2
      && !tasksArr().some(e => e.extFor === x.t.id && e.status !== "done")).sort((a, b) => b.h - a.h)[0] || null;
    const need = items.reduce((s, x) => s + x.h, 0);
    const plan = {w, items, fixed, sugg, heavy, need, overdue, ext: false};
    plan.ext = !!heavy && after(plan) > w.avail + 0.5;
    return plan;
  }
  function after(plan){
    let h = 0;
    plan.items.forEach(x => { const s = plan.sugg.find(y => y.t.id === x.t.id); h += s && s.on ? loadOf(Object.assign(clone(x.t), s.ov), plan.w) : x.h; });
    return h + (plan.ext && plan.heavy ? 0.25 : 0);
  }
  const overloaded = plan => plan.need > plan.w.avail + 1 || plan.overdue >= 3;

  const origBoard = viewBoard;
  viewBoard = function(){
    const html = origBoard.apply(this, arguments);
    let b = "";
    try { b = rwBanner(); } catch(e) { console.warn("grades: rough week", e); }
    if (!b) return html;
    const k = html.indexOf('<div class="qa-wrap">');
    return k >= 0 ? html.slice(0, k) + b + html.slice(k) : b + html;
  };
  function rwBanner(){
    if (!gset().rescue || rwHidden() || !tasksArr().length) return "";
    const p = rwPlan();
    if (!overloaded(p)) return "";
    const over = p.need > p.w.avail + 1;
    // No hours here: how short you are is said once, by the pill beside Time Today (92-cushion.js), whose dropdown has these figures
    const msg = over ? "This looks like a heavy week." : `You have <b>${p.overdue}</b> overdue tasks. That's a lot.`;
    return `<div class="rw-banner"${over ? ' data-over="1"' : ""} role="region" aria-label="Rough week">
      <span class="rw-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 15a5 5 0 0 1 5-5 6 6 0 0 1 11.5 1.5A3.5 3.5 0 0 1 19 18H7a4 4 0 0 1-4-3z"/></svg></span>
      <span class="rw-txt">${msg} A few things can probably move.</span>
      <span class="rw-acts"><button class="btn small" data-act="rw-open">Rough Week? Make a Plan</button><button class="btn small" data-act="rw-hide">Not This Week</button></span></div>`;
  }

  let RW = null;
  function rwSheet(){
    RW = rwPlan();
    const p = RW, w = p.w;
    const row = (x, i, kind) => {
      const t = x.t, c = courseOf(t.courseId);
      const main = `<span class="rw-t">${esc(t.title)}${c ? ` <span class="tag">${esc(courseLabel(c))}</span>` : ""}</span>`;
      const due = t.due < w.today ? `${-dayDiff(w.today, t.due)} day${dayDiff(w.today, t.due) === -1 ? "" : "s"} overdue` : relDue(t);
      if (kind === "fixed") return `<li class="rw-row" style="--c:${esc(colorOf(t.courseId))}"><span class="rw-dot"></span><span class="rw-body">${main}<span class="mini">${esc(x.why)}. ${esc(due)}.</span></span><span class="rw-h">${fmtHM(x.h)}</span></li>`;
      return `<li class="rw-row" style="--c:${esc(colorOf(t.courseId))}"><span class="rw-dot"></span><label class="rw-pick"><input type="checkbox" data-rw="${i}" ${x.on ? "checked" : ""}><span class="rw-body">${main}<span class="rw-lab">${esc(x.label)}</span><span class="mini">${esc(x.note)}${x.ov.due ? " " + esc(due) + "." : ""}</span></span></label><span class="rw-h">${fmtHM(x.h)}</span></li>`;
    };
    const aiBit = inPreview() ? "" : aiReady() ? (() => {
      const cfg = aiCfg(), paid = !isFreeModel(cfg.provider, cfg.model);
      return `<div class="rw-ai"><div class="rw-ai-head"><button type="button" class="btn small ai-btn" id="rwAiBtn" ${paid ? "disabled" : ""}>${AI_ICON} Write a Short Plan</button><span class="mini">Optional. A few encouraging sentences about this plan.</span></div>
        ${paid ? `<label class="mi-check"><input type="checkbox" id="rwAiOk"> This uses my paid ${esc(AI_PROVIDERS[cfg.provider].short)} account (${esc(aiModelName(cfg.provider, cfg.model))}) and may cost a little money.</label>` : ""}
        <p class="rw-ai-out" id="rwAiOut" aria-live="polite" hidden></p></div>`;
    })() : `<p class="mini" style="margin:0">Want a short written plan too? Set up AI in Settings${typeof aiGemAllowed === "function" && aiGemAllowed() ? " (the free Gemini key works)" : ""}. <button type="button" class="link-btn" data-act="ai-setup">Set Up AI</button></p>`;
    openSheet(`<div class="sheet rw-sheet">${head("Rough Week Plan")}
      <div class="sheet-body">
        <p class="rw-intro">The next 7 days hold about <b>${fmtHM(p.need)}</b> of work, and you have about <b>${fmtHM(w.avail)}</b> of study time${w.capUsed ? " (your weekly hours limit)" : ` (${fmtHM(dailyHours())} a day)`}.${p.overdue ? ` ${p.overdue} task${p.overdue === 1 ? " is" : "s are"} overdue.` : ""} ${overloaded(p) ? "Let's protect what matters most and make room." : "Your week looks manageable, but you can still lighten it."}</p>
        <h3 class="fsec rw-h3">Can't Move <span class="mini">${p.fixed.length}</span></h3>
        ${p.fixed.length ? `<ul class="rw-list">${p.fixed.map((x, i) => row(x, i, "fixed")).join("")}</ul>` : `<p class="mini" style="margin:0">Nothing fixed this week.</p>`}
        <h3 class="fsec rw-h3">Could Move Later <span class="mini">${p.sugg.length}</span></h3>
        ${p.sugg.length ? `<ul class="rw-list">${p.sugg.map((x, i) => row(x, i, "sugg")).join("")}</ul><p class="mini" style="margin:0">Ticked ones move when you apply the plan. Nothing is deleted.</p>` : `<p class="mini" style="margin:0">Everything this week has a firm date. Protect your study time for the fixed work${p.heavy ? ", and think about asking for an extension" : ""}.</p>`}
        ${p.heavy ? `<label class="rw-ext mi-check"><input type="checkbox" id="rwExt" ${p.ext ? "checked" : ""}><span><b>Add a Reminder to Ask About an Extension</b><span class="mini">For ${esc(p.heavy.t.title)} (about ${fmtHM(p.heavy.h)} left). Asking early, before it's due, usually goes best.</span></span></label>` : ""}
        <h3 class="fsec rw-h3">Your New Week</h3>
        <div id="rwAfter"></div>
        ${aiBit}
      </div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="rwApply">Apply Plan</button></div></div>`);
    const draw = () => { const el = $("#rwAfter"); if (el) el.innerHTML = rwAfterHtml(RW); const b = $("#rwApply"); if (b) b.disabled = !rwChanges(RW).length; };
    dlg.querySelectorAll("[data-rw]").forEach(cb => cb.addEventListener("change", () => { RW.sugg[Number(cb.dataset.rw)].on = cb.checked; draw(); }));
    const ext = $("#rwExt"); if (ext) ext.addEventListener("change", () => { RW.ext = ext.checked; draw(); });
    $("#rwApply").addEventListener("click", rwApply);
    const ok = $("#rwAiOk"); if (ok) ok.addEventListener("change", () => { $("#rwAiBtn").disabled = !ok.checked; });
    const ab = $("#rwAiBtn"); if (ab) ab.addEventListener("click", rwAi);
    draw();
  }
  function rwAfterHtml(p){
    const w = p.w, a = after(p), max = Math.max(p.need, a, w.avail) * 1.08 || 1;
    const meter = (lab, h) => `<div class="rw-m"><span class="rw-ml">${lab}</span><span class="rw-track"><i class="rw-fill ${h > w.avail + 0.5 ? "over" : ""}" style="width:${(h / max * 100).toFixed(1)}%"></i><i class="rw-cap" style="left:${(w.avail / max * 100).toFixed(1)}%"></i></span><b class="rw-mv">${fmtHM(h)}</b></div>`;
    const moved = new Map(p.sugg.filter(s => s.on).map(s => [s.t.id, s]));
    const days = [];
    const od = p.items.filter(x => x.t.due < w.today && !(moved.get(x.t.id) && moved.get(x.t.id).ov.due));
    if (od.length) days.push([`Overdue`, od.map(x => x.t), true]);
    for (let i = 0; i < 7; i++) {
      const d = addDays(w.today, i);
      const list = p.items.map(x => { const s = moved.get(x.t.id); return s && s.ov.due ? Object.assign({}, x.t, s.ov) : x.t; }).filter(t => t.due === d && t.status !== "done");
      if (p.ext && p.heavy && i === 0) list.unshift({title: `Talk to your instructor about an extension: ${p.heavy.t.title}`, courseId: p.heavy.t.courseId, type: "Other", _new: true});
      days.push([i === 0 ? "Today" : i === 1 ? "Tomorrow" : parse(d).toLocaleDateString(undefined, {weekday: "short", month: "short", day: "numeric"}), list, false]);
    }
    const fixedIds = new Set(p.fixed.map(x => x.t.id));
    const verdict = a <= w.avail + 0.5 ? `That fits in your ${fmtHM(w.avail)} of study time.` : `Still about ${fmtHM(a - w.avail)} more than your study time. Asking for an extension or adding a bit of study time could close the gap.`;
    return `<div class="rw-meters">${meter("Before", p.need)}${meter("After", a)}<p class="rw-legend mini"><i class="rw-capkey"></i>Your study time this week: ${fmtHM(w.avail)}. ${esc(verdict)}</p></div>
      <ul class="rw-days">${days.map(([lab, list, late]) => `<li class="${late ? "late" : ""}"><span class="rw-dl">${esc(lab)}</span><span class="rw-dt">${list.length ? list.map(t => `<span class="rw-chip ${fixedIds.has(t.id) ? "fx" : ""} ${t._new ? "nw" : ""}" style="--c:${esc(colorOf(t.courseId))}">${esc(t.title)}</span>`).join("") : `<span class="mini">Nothing due</span>`}</span></li>`).join("")}</ul>`;
  }
  function rwChanges(p){
    const ch = p.sugg.filter(s => s.on && state.tasks[s.t.id]).map(s => {
      const cur = state.tasks[s.t.id], n = Object.assign(clone(cur), s.ov);
      if (n.start && n.due && n.start > n.due) n.start = n.due;
      // A graded deadline handed in late keeps the instructor's real date, in the task and its notes
      if (s.ov.due && s.ov.due !== cur.due && gradeShare(cur) > 0 && !/^(Study|Reading)$/.test(cur.type)) {
        if (!n.origDue) n.origDue = cur.due;
        const line = `Officially due ${fmtShort(n.origDue)}. Planned to hand in by ${fmtShort(n.due)} (Rough Week plan).`;
        n.notes = (cur.notes ? cur.notes.trim() + "\n\n" : "") + line;
      }
      return {kind: "task", id: n.id, after: n};
    });
    if (p.ext && p.heavy) {
      const h = p.heavy.t, tm = new Date().getHours() >= 17 ? addDays(p.w.today, 1) : p.w.today;
      const due = h.due < tm ? h.due : tm;
      const x = newTask({title: `Talk to your instructor about an extension: ${h.title}`, courseId: h.courseId, type: "Other", start: p.w.today, due, hours: 0.25, priority: "high", extFor: h.id,
        notes: `Reach out before it's due. Say briefly what's making this week hard and suggest a new date that works for you. If you're struggling more broadly, your school's student support services can help too.`});
      ch.push({kind: "task", id: x.id, after: x});
    }
    return ch;
  }
  function rwApply(){
    const p = RW; if (!p) return;
    const ch = rwChanges(p); if (!ch.length) return;
    dlg.close();
    const moved = p.sugg.filter(s => s.on).length;
    // a labelled step, so its toast's Undo and Ctrl+Z both take it back
    applyChanges(ch, moved ? `Plan applied: ${moved} task${moved === 1 ? "" : "s"} rescheduled` : "Plan applied");
    try { localStorage.setItem(RW_KEY, mondayOf(todayISO())); } catch(e) {}
    RW = null;
  }
  async function rwAi(){
    const p = RW, btn = $("#rwAiBtn"), out = $("#rwAiOut"); if (!p || !btn || !out) return;
    const cfg = aiCfg();
    if (!isFreeModel(cfg.provider, cfg.model) && !($("#rwAiOk") && $("#rwAiOk").checked)) return;
    btn.classList.add("busy"); out.hidden = false; out.textContent = "Writing…";
    const nm = t => `${t.title}${courseOf(t.courseId) ? ` (${courseLabel(courseOf(t.courseId))})` : ""}`;
    const text = `Today: ${p.w.today}. Work in the next 7 days: about ${fmtHM(p.need)}; study time: ${fmtHM(p.w.avail)}; after this plan: ${fmtHM(after(p))}.
Can't move: ${p.fixed.map(x => `${nm(x.t)}, due ${x.t.due}, ${x.why}`).join("; ") || "nothing"}.
Moving later: ${p.sugg.filter(s => s.on).map(s => `${nm(s.t)}: ${s.label}`).join("; ") || "nothing"}.
${p.ext && p.heavy ? `Adding a reminder to ask for an extension on ${nm(p.heavy.t)}.` : ""}`;
    try {
      const r = await aiCall({task: "rewrite", fast: true, maxTokens: 1200, temperature: 0.5, schema: {type: "OBJECT", properties: {summary: {type: "STRING"}}, required: ["summary"]},
        parts: [{text}], system: "You're a kind, practical study coach for a student having a heavy week. Write 3 to 5 short sentences in plain, warm words: what to protect first, what was moved and why that's okay, and one small first step for today. No lists, no em dashes, no medical or academic-policy claims, and don't invent tasks or dates. Return JSON only."});
      const s = String((r.data || {}).summary || "").replace(/\s*[—–]\s*/g, ", ").trim();
      if (dlg.open && $("#rwAiOut")) $("#rwAiOut").textContent = s || "The AI didn't send anything back. Try again.";
    } catch(e) {
      if (dlg.open && $("#rwAiOut")) $("#rwAiOut").textContent = (e && e.message) || "Couldn't reach the AI right now. Your plan works without it.";
    } finally { const b = $("#rwAiBtn"); if (b) b.classList.remove("busy"); }
  }

  /* Clicks */
  hook("act", (act, el, id) => {
    switch (act) {
      case "g-mark": { const back = el.dataset.back === "grades" ? gradesSheet : null; markSheet(id, back); return true; }
      case "g-course-set": courseGradeSheet(id); return true;
      case "g-curve-count": { const c = courseOf(id), n = Number(el.dataset.n); if (!c || !(n > 0)) return true;
        const o = clone(c); o.grading = Object.assign({}, o.grading || {}, {curve: {k: "add", n: r2(n), src: "user"}});
        applyChanges([{kind: "course", id, after: o}], `Curve counted: ${fmtW(n)} added to your ${courseLabel(c)} grade`); return true; }
      case "g-xc": xcSheet(id, false); return true;
      case "g-xc-fix": xcSheet(id, true); return true;
      case "g-paste": pasteGradesSheet(id); return true;
      // missed work the student did hand in: it's done (waiting for a mark), not a 0
      case "g-handed": { const t = state.tasks[id]; if (!t) return true; const n = setTaskStatus(clone(t), "done"); applyChanges([{kind: "task", id, after: n}], "Marked as handed in. It's waiting for a mark now, not counted as 0."); return true; }
      case "g-grades": if (dlg.open) dlg.close(); ui.tab = "courses"; ui.courseId = null; ui.courseTab = "grades"; render(); window.scrollTo(0, 0); return true;
      case "g-open-course": if (dlg.open) dlg.close(); ui.tab = "courses"; ui.courseId = id; ui.courseTab = "grades"; ui.courseTabFor = id; ui.courseFrom = "grades"; render(); window.scrollTo(0, 0); return true;
      case "gp-add": hidePrompt(); markSheet(id); return true;
      case "gp-close": hidePrompt(); return true;
      case "gp-off": hidePrompt(); saveG({prompt: false}); toast("Okay, no more mark reminders. You can turn them back on in Grades."); return true;
      case "rw-open": if (dlg.open) dlg.close(); setTimeout(rwSheet, 30); return true;
      case "rw-hide": try { localStorage.setItem(RW_KEY, mondayOf(todayISO())); } catch(e) {} render(); toast("Hidden until next week"); return true;
    }
    return false;
  });
  hook("boot", () => {
    if (!$("#grPrompt")) { const d = document.createElement("div"); d.id = "grPrompt"; d.className = "gr-prompt"; d.setAttribute("role", "status"); d.hidden = true; document.body.appendChild(d); }
  });

  // For tests and other modules
  window.SBGRADES.math = {courseGrade, letterOf, markPct, fmtP, gradingOf};
  /* A big item's stakes, on its task sheet: the course grade's letter now, and with this item at 90% or at 60%. Only for work worth
     10% or more of a course graded by weight (not Pass/Fail, not an unweighted average) that has a grade so far and no mark here yet. */
  const STAKES = [90, 60], dispL = L => String(L).replace(/-$/, "\u2212");
  function stakesHtml(t){
    if (!t || t.prepFor || t.xs || isXc(t) || excused(t) || markPct(t) != null) return "";
    const c = t.courseId ? courseOf(t.courseId) : null; if (!c || c.dropped) return "";
    const gr = courseGrade(c);
    if (gr.g.pf || gr.unw || gr.current == null || !gr.ts.includes(t)) return "";
    const w = Math.max(gradeShare(t), wOf(t) || 0); if (w < 10) return "";
    const L = p => p == null ? "" : letterOf(p, gr.g.scale), now = L(gr.current); if (!now) return "";
    const to = STAKES.map(v => L(courseGrade(c, null, {[t.id]: v}).current));
    courseGrade(c); // leave the course's shares as they are
    if (to.some(x => !x)) return "";
    const part = (lead, v, x) => `${lead} (${v}%): ${x === now ? `stays <b>${esc(dispL(now))}</b>` : `<b>${esc(dispL(now))} \u2192 ${esc(dispL(x))}</b>`}.`;
    return `<p class="gr-stakes" role="note">${part("If this goes well", STAKES[0], to[0])} ${part("If it goes badly", STAKES[1], to[1])}</p>`;
  }
  window.SBGRADES.stakesHtml = t => { try { return stakesHtml(t); } catch (e) { console.warn("grades: stakes", e); return ""; } };
  // The rest of the grade math, for the insights modules (90-grade-insights.js and the ones after it)
  Object.assign(window.SBGRADES.math, {grades, wOf, GRULES, holdOf, gset, saveG, termStats, gpaForecast, typePl, fmtW, fmtN, fmtG, fmtCr, gpaMax, isFinal, excused, closed,
    inDanger, zeroed, nowOf, finalOf, terms, gradeLine, markSheet, r1, goalShort});
  // An "Add Mark" toast button for an exam or quiz just marked done; the later "Got a Mark Back?" prompt is skipped for it
  window.SBGRADES.offerMark = id => { const t = state.tasks[id]; if (!t || t.mark || t.prepFor) return undefined; setAsked(id); return {label: "Add Mark", fn: () => markSheet(id)}; };
  window.__sbGrades = {parseMark, parseScale, cleanScale, vetSchool, schoolHosts, courseGrade: id => courseGrade(courseOf(id)), rwPlan, showPrompt,
    addTask: f => { const t = newTask(f); applyChanges([{kind: "task", id: t.id, after: t}], null); return t.id; },
    setCourse: (id, patch) => applyChanges([{kind: "course", id, after: Object.assign(clone(state.courses[id]), patch)}], null),
    setSetting: patch => { state.settings = Object.assign({}, state.settings, patch); saveSettings(); scheduleRender(); }};
})();


