// node tests/dtn-sim/view.js <out dir> <student> [fromDay] [toDay]: each open of the app as a readable checkpoint:
// what Do This Next showed and why, Today's Plan behind it, and the truth (real weights, real hours left, deadlines)
"use strict";
const fs = require("fs"), path = require("path");
const [dir, id, from = 0, to = 999] = process.argv.slice(2);
const L = JSON.parse(fs.readFileSync(path.join(dir, id + ".json"), "utf8"));
const pad = (s, n) => String(s).slice(0, n).padEnd(n);
for (const day of L.opens) {
  if (day.d < from || day.d > to || !day.opens.length) continue;
  for (const o of day.opens) {
    const A = o.app, Pl = A.plan || {};
    console.log(`\n=== ${L.name} | day ${day.d} ${day.dow} ${day.date} ${o.time} | free today ${day.h}h (left ${o.hLeft}h), next 7: ${o.next7.join(",")}${day.sick ? " | SICK" : ""}${A.exm ? ` | EXAM MODE: ${A.exm.exam} in ${A.exm.days}d` : ""}`);
    console.log(`DTN: ${A.nu ? `${A.nu.title} [${A.nu.alloc}] ${A.nu.study ? "(study card)" : ""}` : "(none)"}  -- ${A.nu ? A.nu.why : ""}`);
    if (Pl.next && A.nu && Pl.next.id !== A.nu.id && !String(Pl.next.id).endsWith(A.nu.id)) console.log(`   (plan.next ${Pl.next.id} differs from card ${A.nu.id})`);
    console.log(`plan th=${Pl.th && Pl.th.toFixed(2)} set=${Pl.thSet} done=${Pl.doneToday && Pl.doneToday.toFixed(2)}${Pl.drop ? " DROP by " + Pl.drop.by : ""}${A.gap ? " | " + A.gap : ""}`);
    (Pl.ranked || []).slice(0, 10).forEach((x, i) => console.log(`  ${i + 1}. ${pad(x.t, 40)} due ${x.due} a=${x.a} R=${x.R} W=${x.W} s=${x.s}${x.tier ? " TIER" : ""}${x.past ? " PAST" : ""}${x.fixed ? " FIXED" : ""}${x.drop ? " DROP" : ""} | ${x.why[0] || ""}`));
    console.log("  truth (open, known):");
    o.truth.slice(0, 16).forEach(t => console.log(`   - ${pad(t.title, 40)} ${pad(t.c, 8)} ${t.due} ${t.time} dl=${t.dl} wt=${t.TW}% rem=${t.rem}/${t.E}h${t.study ? " study" : ""}${t.late ? " late:" + t.late + (t.latePen ? t.latePen + "%" : "") : ""}${t.inApp ? "" : " NOT-IN-APP"}${t.over ? " OVERDUE" : ""}`));
    console.log(`  did: ${o.follow ? "followed" : "own way"}: ${o.spent.map(s => s.k.replace(L.id, "#") + " " + s.h + "h").join(", ")}${o.prep ? " | prep " + JSON.stringify(o.prep) : ""}`);
  }
}
