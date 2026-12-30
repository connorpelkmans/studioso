// node tests/holiday-themes.test.js
// Holiday themes are free for everyone on the holiday and the day before it: the app (src/js/01-holiday-themes.js) and the server
// (supabase-functions/theme-pack) keep the same days, and the server's cover every time zone's
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const box = {window: {}, navigator: {}, localStorage: {getItem: () => ""}, todayISO: () => "2026-12-31"};
vm.runInNewContext(read("src/js/01-holiday-themes.js") + ";globalThis.H = HOLIDAY_THEMES;", box);
const H = box.H, days = (id, y, cc) => { const l = []; for (let t = Date.UTC(y, 0, 1); t < Date.UTC(y + 1, 0, 1); t += 864e5) { const d = new Date(t).toISOString().slice(0, 10); if (H.on(d, cc)[id]) l.push(d.slice(5)); } return l.join(" "); };
const src = read("supabase-functions/theme-pack/index.ts"), a = src.indexOf("const FIXED"), b = src.indexOf('const BUCKET = "theme-packs"');
const js = require("module").stripTypeScriptTypes(src.slice(a, b).replace(/^export /gm, ""));
const srv = {}; vm.runInNewContext("const DAY = 86400;" + js + ";globalThis.until = holidayUntil; globalThis.ids = HOLIDAYS;", srv);
ok(days("xmas", 2027) === "12-24 12-25" && days("halloween", 2027) === "10-30 10-31" && days("valentines", 2027) === "02-13 02-14", "the holiday and the day before it");
ok(days("newyear", 2027) === "01-01 12-31", "New Year's Eve: Dec 31 and Jan 1");
ok(days("easter", 2027) === "03-27 03-28" && days("easter", 2026) === "04-04 04-05", "Easter moves");
ok(days("thanksgiving", 2027, "US") === "11-24 11-25" && days("thanksgiving", 2027, "CA") === "10-10 10-11", "Thanksgiving by country");
ok(days("lunarnewyear", 2027) === "02-06 02-07" && days("ramadan", 2027) === "02-08 02-09" && days("hanukkah", 2027) === "12-25 12-26", "holidays that last for days: the first two, not the day before");
ok(days("holi", 2027) === "03-21 03-22" && days("diwali", 2027) === "10-28 10-29" && days("midautumn", 2027) === "09-14 09-15" && days("diadelosmuertos", 2027) === "11-01 11-02", "the others: the main day and the one before");
ok(H.label("newyear") === "Free Through Jan 1" && H.label("xmas") === "", "the shop's label");
ok(H.IDS.filter(H.quiet).sort().join(" ") === "diwali hanukkah holi lunarnewyear midautumn ramadan", "which holidays get the small popup");
const holiday = [...H.IDS].sort().join(); ok(holiday === [...srv.ids].sort().join(), "the app and the server have the same holidays");
const shop = ["src/js/01-style-shop.js"].concat(fs.readdirSync(path.join(root, "src/js")).filter(f => /^20-scenes-maj/.test(f)).map(f => "src/js/" + f)).map(read).join("\n");
const inShop = [...new Set([...shop.matchAll(/\{id: "(\w+)", name: "[^"]+",(?: tier: "pro",)? group: "holiday"/g)].map(m => m[1]).concat("xmas"))];
const hidden = read("src/js/20-scenes-visible.js").match(/HIDDEN_THEMES = \[([^\]]*)/)[1];
ok(inShop.length > 12 && inShop.filter(id => !hidden.includes(`"${id}"`)).every(id => H.IDS.includes(id)), "every holiday theme in the shop has its days");
// every hour of 2026 to 2030, in the first, the last and a middle time zone: whatever the app shows, the server hands out, until it's over
let miss = 0, extra = 0;
for (let y = 2026; y <= 2030; y++) for (let t = Date.UTC(y, 0, 1) / 1000; t < Date.UTC(y + 1, 0, 1) / 1000; t += 3600) {
  const seen = {}; for (const z of [-12, -8, 0, 14]) for (const cc of ["US", "CA"]) Object.assign(seen, H.on(new Date((t + z * 3600) * 1000).toISOString().slice(0, 10), cc));
  for (const id of srv.ids) { const u = srv.until(id, t); if (seen[id] && !(u > t)) miss++; if (u && !(u > t && u - t <= 74 * 3600)) extra++; if (u && !seen[id]) extra++; }
}
ok(!miss, "the server allows it whenever it's a free day somewhere"); ok(!extra, "and never otherwise");
console.log("holiday-themes.test: " + n + " checks passed");
