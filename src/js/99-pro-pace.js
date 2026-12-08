/* ===== module: 99-pro-pace.js ===== */
/* Pacing for Pro suggestions the app makes by itself (not ones the student taps into), so the free plan meets Pro often enough to
   matter and never so often that it nags. The evidence it follows (sources in docs/pro-pacing.md):
   - Apps that convert well show every user at least one paywall, and users typically see one about twice before buying (Superwall,
     top 25 apps); a free taste of the feature first converts better than a lock (Koch & Benlian 2017; Zhang & Duan 2025).
   - Annoyance builds up over months and short tests miss it (Pandora's 21-month ad-load experiment; Google's "Focusing on the
     Long-term"); a well-run app caps its paywall at about once a week (FitnessAI, via Superwall).
   So, for suggestions shown without being asked for (Heads Up rows, the Notices offer card, Pro after a free use is spent):
   - At most 1 a day and 3 in any 7 days, counted by kind and day (one row seen on several opens that day counts once).
   - A Not Now quiets that kind for 14 days and every kind for 3 days.
   - Pro itself (an upsell, after the free use is spent: "up:" kinds) at most once a week, and each feature's at most once in 60 days.
   - What's already showing today keeps showing today, so a row doesn't blink away between opens.
   Free tastes come first (they're the better first contact); the Pro moments' small in-row buttons aren't counted here (they have
   their own limit of 7 days each, 99-pro-moments.js), and nothing the student opens themselves is ever held back.
   Kept on the device (studyboard:pace); SBPACE.log() lists what was shown, for tests and the semester simulation.
   The free plan sells Pro by itself at five moments only (MOMENTS below), each when Pro would help with something in front of the
   student, and every one of them through here:
     up:exam      an exam 5 to 10 days out, with this term's free exam used on another one (99-offers.js)
     up:ftg       a mark puts a course under its goal (Fix This Grade, 99-fix-grade.js)
     up:autopilot 3 or more study sessions overdue, with this month's free Fix My Week used (99-autopilot.js)
     up:class     a class about to start, with this month's free Capture This Class used (the class card, 99-pro-moments.js)
     up:ws        a paper due within a week with no draft, with this term's free paper used (99-writing-studio.js)
   Any other "up:" kind is refused, so a new automatic upsell has to be added here on purpose. */
(() => {
  const LS = "studyboard:pace", DAY_MAX = 1, WEEK_MAX = 3, UP_WEEK = 1, UP_GAP = 60, NO_ONE = 14, NO_ALL = 3;
  const read = () => { try { const o = JSON.parse(localStorage.getItem(LS) || "{}") || {}; return {seen: Array.isArray(o.seen) ? o.seen : [], no: o.no && typeof o.no === "object" ? o.no : {}}; } catch (e) { return {seen: [], no: {}}; } };
  const write = o => { try { localStorage.setItem(LS, JSON.stringify(o)); } catch (e) {} };
  const up = k => /^up:/.test(k);
  const MOMENTS = ["up:exam", "up:ftg", "up:autopilot", "up:class", "up:ws"];
  function ok(kind){
    if (up(kind) && !MOMENTS.includes(kind)) return false;
    const o = read(), today = todayISO(), wk = addDays(today, -6);
    if (o.seen.some(x => x.d === today && x.k === kind)) return true;
    const noK = o.no[kind]; if (noK && noK > addDays(today, -NO_ONE)) return false;
    if (Object.values(o.no).some(d => d > addDays(today, -NO_ALL))) return false;
    const week = o.seen.filter(x => x.d >= wk);
    if (o.seen.filter(x => x.d === today).length >= DAY_MAX) return false;
    if (week.length >= WEEK_MAX) return false;
    if (up(kind)) {
      if (week.filter(x => up(x.k)).length >= UP_WEEK) return false;
      if (o.seen.some(x => x.k === kind && x.d > addDays(today, -UP_GAP))) return false;
    }
    return true;
  }
  function seen(kind){
    const o = read(), today = todayISO(); if (o.seen.some(x => x.d === today && x.k === kind)) return;
    o.seen.push({d: today, k: kind}); o.seen = o.seen.filter(x => x.d >= addDays(today, -120)); write(o);
  }
  // ask and record in one step: true when it may show (and it now counts as shown today)
  const take = kind => { if (!ok(kind)) return false; seen(kind); return true; };
  function no(kind){ const o = read(); o.no[kind] = todayISO(); write(o); }
  window.SBPACE = {ok, seen, take, no, log: () => read(), MOMENTS: MOMENTS.slice(), LIMITS: {DAY_MAX, WEEK_MAX, UP_WEEK, UP_GAP, NO_ONE, NO_ALL}};
})();
