// node tests/pro-pace.test.js: the pacing rules for Pro suggestions (src/js/99-pro-pace.js), with the date stubbed
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const src = fs.readFileSync(path.join(__dirname, "..", "src", "js", "99-pro-pace.js"), "utf8");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const store = {}; let TODAY = "2026-12-07";
const addDays = (d, k) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + k); return x.toISOString().slice(0, 10); };
const ctx = {window: {}, localStorage: {getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }}, todayISO: () => TODAY, addDays, JSON, Object, Array, Set};
vm.createContext(ctx); vm.runInContext(src, ctx);
const P = ctx.window.SBPACE;
const on = d => { TODAY = d; };
ok(P.take("ftg"), "the first suggestion of the day may show");
ok(P.take("ftg"), "and keeps showing that day");
ok(!P.take("ws"), "a second kind waits: 1 a day");
on("2026-12-08"); ok(P.take("ws"), "the next day another may show");
on("2026-12-09"); ok(P.take("offer:quiz"), "a third day, a third");
on("2026-12-10"); ok(!P.take("ftg"), "3 in 7 days: the fourth waits");
on("2026-12-14"); ok(P.take("ftg"), "once the first falls out of the 7 days, one more");
on("2026-12-15"); P.no("ftg"); ok(!P.take("ws"), "a Not Now quiets every kind for 3 days");
on("2026-12-18"); ok(P.take("ws"), "after 3 days others may show");
on("2026-12-22"); ok(!P.take("ftg"), "but the kind turned down waits 14 days");
on("2026-12-30"); ok(P.take("ftg"), "and returns after them");
// upsells: once a week at most, each feature once in 60 days
for (const k of Object.keys(store)) delete store[k];
on("2027-01-04"); ok(P.take("up:ftg"), "an upsell may show");
on("2027-01-05"); ok(!P.take("up:ws"), "a second upsell in the same week waits");
ok(P.take("ws"), "but a free taste can still show that week");
on("2027-01-12"); ok(P.take("up:ws"), "the next week, another feature's upsell");
on("2027-01-20"); ok(!P.take("up:ftg"), "the same feature's upsell waits 60 days");
on("2027-03-06"); ok(P.take("up:ftg"), "and may show again after them");
ok(P.log().seen.every(x => x.d && x.k), "the log lists what was shown, by day");
// the free plan sells Pro at five moments only: any other upsell kind is refused
for (const k of Object.keys(store)) delete store[k];
ok(JSON.stringify(P.MOMENTS) === JSON.stringify(["up:exam", "up:ftg", "up:autopilot", "up:class", "up:ws"]), "the five moments: " + P.MOMENTS.join(", "));
ok(!P.take("up:term") && !P.take("up:finals") && !P.take("up:quiz") && P.take("up:exam"), "any other automatic upsell is refused; a moment may show");
console.log(`\n${n} checks passed`);
