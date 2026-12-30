/* ===== module: 01-holiday-themes.js ===== */
/* Holiday themes are free for everyone, with or without an account, on the holiday and the day before it (the student's own date).
   The theme comes with its whole collection, as in a 5-minute preview. The server hands its pack out by the same dates
   (supabase-functions/theme-pack/index.ts keeps a copy: tests/holiday-themes.test.js checks the two agree).
   A holiday that lasts for days and begins on its date (FIRST2: Lunar New Year, Ramadan, Hanukkah) is free on its first two days
   instead. (Holi, Diwali and Día de los Muertos are dated by their main day, and the day before is part of them.) New Year's Eve is
   free on Dec 31 and Jan 1. */
// The moving holidays, by year: Lunar New Year, Ramadan's first day, Eid al-Fitr, Holi, Mid-Autumn, Diwali and Hanukkah's first day.
// Add years here and in the server's copy before 2031 (a year that isn't here has no free days for these)
const HOLIDAY_MOVING = {
  lunar: {2026: "02-17", 2027: "02-06", 2028: "01-26", 2029: "02-13", 2030: "02-03"},
  ramadan: {2026: "02-18", 2027: "02-08", 2028: "01-28", 2029: "01-16", 2030: "01-05"},
  eid: {2026: "03-20", 2027: "03-10", 2028: "02-27", 2029: "02-15", 2030: "02-05"},
  holi: {2026: "03-04", 2027: "03-22", 2028: "03-11", 2029: "03-01", 2030: "03-20"},
  midautumn: {2026: "09-25", 2027: "09-15", 2028: "10-03", 2029: "09-22", 2030: "09-12"},
  diwali: {2026: "11-08", 2027: "10-29", 2028: "10-17", 2029: "11-05", 2030: "10-26"},
  hanukkah: {2026: "12-05", 2027: "12-25", 2028: "12-13", 2029: "12-02", 2030: "12-21"}
};
const HOLIDAY_THEMES = (() => {
  const FIXED = {newyear: "01-01", valentines: "02-14", stpatricks: "03-17", july4: "07-04", halloween: "10-31", diadelosmuertos: "11-02", xmas: "12-25"};
  const MOVES = {lunarnewyear: "lunar", ramadan: "ramadan", holi: "holi", midautumn: "midautumn", diwali: "diwali", hanukkah: "hanukkah"};
  const FIRST2 = ["lunarnewyear", "ramadan", "hanukkah"];
  // less widely kept in North America and Europe: said with a small popup, not the big one (98-holiday-popups.js)
  const QUIET = ["lunarnewyear", "ramadan", "holi", "midautumn", "diwali", "hanukkah"];
  const p2 = n => String(n).padStart(2, "0");
  const plus = (iso, n) => new Date(Date.parse(iso + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  const nth = (y, mo, wd, n) => p2(mo) + "-" + p2(1 + (wd - new Date(Date.UTC(y, mo - 1, 1)).getUTCDay() + 7) % 7 + (n - 1) * 7);
  const easter = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30,
    l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), k = h + l - 7 * m + 114; return p2(Math.floor(k / 31)) + "-" + p2(k % 31 + 1); };
  // the holiday's day in a year ("MM-DD", "" if it isn't known). Thanksgiving: October in Canada, November everywhere else
  const dayOf = (id, y, cc) => FIXED[id] || (MOVES[id] ? HOLIDAY_MOVING[MOVES[id]][y] || "" : id === "easter" ? easter(y) : id === "thanksgiving" ? (cc === "CA" ? nth(y, 10, 1, 2) : nth(y, 11, 4, 4)) : "");
  const isDay = (id, iso, cc) => dayOf(id, +iso.slice(0, 4), cc) === iso.slice(5);
  const IDS = Object.keys(FIXED).concat(Object.keys(MOVES), "easter", "thanksgiving");
  // the themes free on a date, each with its last free day (the holiday itself, or its second day)
  const on = (iso, cc) => { const out = {}, next = plus(iso, 1), prev = plus(iso, -1); IDS.forEach(id => { const two = FIRST2.includes(id);
    if (isDay(id, iso, cc)) out[id] = two ? next : iso; else if (!two && isDay(id, next, cc)) out[id] = next; else if (two && isDay(id, prev, cc)) out[id] = iso; }); return out; };
  // browser tests see them only when they ask, for the date they ask for, whatever today is
  const today = () => { try { if (window.__SB_TEST || navigator.webdriver) return localStorage.getItem("studyboard:holiday-test") || ""; } catch (e) {} return todayISO(); };
  const country = () => { try { return window.SBSCHOOL && SBSCHOOL.country ? SBSCHOOL.country() : ""; } catch (e) { return ""; } };
  let key = null, cur = {};
  const open = () => { const t = today(), cc = country(), k = t + cc; if (k !== key) { key = k; cur = t ? on(t, cc) : {}; } return cur; };
  const label = id => { const last = open()[id]; if (!last) return ""; return last === today() ? "Free Today" : "Free Through " + ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][+last.slice(5, 7) - 1] + " " + +last.slice(8); };
  // the next holiday within a week (or on now: the day itself, or its second free day): the Style Shop features its Collection. `show` leaves out themes that aren't in the app
  const soon = show => { const t = today(), cc = country(); if (t) for (let n = 0; n <= 7; n++) { const d = plus(t, n), id = IDS.find(x => (isDay(x, d, cc) || (!n && open()[x] === t)) && (!show || show(x))); if (id) return id; } return ""; };
  /* For the owner's totals (supabase-holiday-stats.sql, LAUNCH-STATS.md): each holiday's theme and present, once: s its popup was
     shown, w the theme was worn on its free days, e the "it's over" popup was shown, p Get Pro was tapped there, o the present was
     opened. With an account it's kept in its own settings; without one, the anonymous usage totals (off when those are off) */
  function log(key, flag){
    const all = (state.settings && state.settings.holidayLog) || {}, was = typeof all[key] === "string" ? all[key] : ""; if (was.includes(flag)) return;
    const next = Object.assign({}, all, {[key]: was + flag}), ks = Object.keys(next); ks.slice(0, Math.max(0, ks.length - 40)).forEach(k => { delete next[k]; });
    state.settings = Object.assign({}, state.settings, {holidayLog: next}); saveSettings();
    try { if (!(typeof sbUser !== "undefined" && sbUser) && window.SBUSE) { const g = key.startsWith("gift-"); SBUSE.mark(g ? `gift_${flag}_${key.slice(5)}` : `hol_${flag}_${key.split("-")[0]}`); } } catch (e) {}
  }
  // "newyear-2027": a theme's free days this time (by the year of the last one)
  const keyOf = id => { const last = open()[id]; return last ? id + "-" + last.slice(0, 4) : ""; };
  return {IDS, on, open, soon, log, keyOf, quiet: id => QUIET.includes(id), last: id => open()[id] || "", lastDay: id => open()[id] === today(), ids: () => Object.keys(open()), has: id => !!open()[id], label};
})();
