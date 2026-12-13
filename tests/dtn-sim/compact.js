// node tests/dtn-sim/compact.js <out dir> <student> <d1,d2,...>: truth first (to judge before reading the app's pick), then the app
const L=require(require("path").resolve(process.argv[2], process.argv[3] + ".json"));
const days=process.argv[4].split(",").map(Number);
for(const day of L.opens){ if(!days.includes(day.d)) continue; for(const o of day.opens.slice(0,1)){ const P=o.app.plan;
 console.log(`\n## ${L.id} d${day.d} ${day.dow} ${day.date} ${o.time} | free today ${day.h}h, next7 ${o.next7.join(",")}${day.sick?" SICK":""}`);
 console.log("  TRUTH: "+o.truth.filter(t=>t.dl<=12&&t.rem>0.05).map(t=>`${t.title} [${t.c}] ${t.over?"OVERDUE ":""}${t.dl}d ${t.time} ${t.TW}% ${t.rem}/${t.E}h${t.study?" (study)":""}${t.late?" late:"+t.late+(t.latePen||""):""}${t.inApp?"":" (NOT IN APP)"}`).join(" ‖ "));
 console.log(`  APP DTN: ${o.app.nu?o.app.nu.title+" ["+o.app.nu.alloc+"] — "+o.app.nu.why.slice(0,160):"(none)"}${o.app.exm?" | EXAM MODE "+o.app.exm.exam:""}`);
 console.log("  APP PLAN: "+P.ranked.filter(x=>x.a>0).map(x=>`${x.t.slice(0,40)} ${x.a}h (W${x.W})`).join(" ‖ ")+` | th ${P.th.toFixed(2)}`);
}}
