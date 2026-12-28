// Unit tests for the maths the chat works out itself (src/js/98-math.js): each row is a question and the answer it must give.
// Run: node tests/companion-math.test.js
const fs = require("fs"), path = require("path"), assert = require("assert");
const w = {}; new Function("window", fs.readFileSync(path.join(__dirname, "..", "src", "js", "98-math.js"), "utf8"))(w);
const M = w.SBMATH; let n = 0;
const say = q => { const r = M.solve(q); return r ? r.answer : null; };
const has = rows => rows.forEach(([q, want]) => { n++; const a = say(q); if (want === null) assert.strictEqual(a, null, `"${q}" is handed on, not answered: ${a}`); else assert(a && a.includes(want), `"${q}" says "${want}": ${a}`); });
// a dose question with no number in the answer: it asks for what's missing
const asks = rows => rows.forEach(([q, re]) => { n++; const r = M.solve(q); assert(r && re.test(r.answer) && r.math.value === null && !/\bGive \d/.test(r.answer), `"${q}" asks: ${r && r.answer}`); });
const talk = (first, ...rest) => { let p = M.solve(first).math; for (const [q, want] of rest) { n++; const r = M.follow(q, p); if (want === null) { assert.strictEqual(r && r.answer || null, null, `"${q}" after "${first}": ${r && r.answer}`); continue; } assert(r && r.answer.includes(want), `"${q}" after "${first}" says "${want}": ${r && r.answer}`); p = r.math; } };

/* Nursing doses: right whichever is said first, and never a guess */
has([
  ["250 mg ordered, tablets are 125 mg, how many tabs", "Give 2 tablets."], ["Tablets are 125 mg and the order is for 250 mg. How many tablets do I give?", "Give 2 tablets."],
  ["Order 500 mg, on hand 250 mg per 5 mL, how many mL?", "Give 10 mL."], ["On hand: 250 mg per 5 mL. Order: 500 mg. How many mL?", "Give 10 mL."],
  ["You have 500 mg/10 mL. The doctor ordered 25 mg. How many mL do you give?", "Give 0.5 mL."], ["The supply is 100 units/mL. The order is 10 units. How many mL do I give?", "Give 0.1 mL."],
  ["heparin 5,000 units ordered, vial has 10,000 units per mL, how many mL", "Give 0.5 mL."], ["Order: 0.25 mg digoxin PO. Available: 125 mcg tablets. How many tablets?", "Give 2 tablets."],
  ["Digoxin 125 mcg tablets available. Order is 0.25 mg. How many tablets should you give?", "Give 2 tablets."], ["The doctor orders 0.5 g of amoxicillin. The pharmacy sends 250 mg capsules. How many capsules?", "Give 2 capsules."],
  ["Each 5 mL contains 250 mg. Order 500 mg. How many mL?", "Give 10 mL."], ["order 20 meq, have 40 meq per 15 mL, how many mL", "Give 7.5 mL."], ["How many 250 mg tablets for a 500 mg dose?", "Give 2 tablets."],
  ["give 250 mg from a 500 mg tablet, how many tablets", "Give 0.5 tablets."], ["Stock dose 500 mg tablets, prescribed dose 250 mg, how many tablets", "Give 0.5 tablets."],
  ["44 lb child, 10 mg/kg", "The dose is 200 mg"], ["20 kg child, 10 mg/kg/day divided every 8 hours", "66.67 mg per dose (3 doses)"]]);
asks([
  ["Order 500 mg, 250 mg, how many tablets", /which strength is ordered/], ["125 mg and 250 mg, how many tablets do I give?", /which strength is ordered/], ["Tablets are 125 mg and 250 mg. How many do I give?", /which strength is ordered/],
  ["order 1000 units, on hand 500 mg per 5 mL, how many mL", /order is in units and what you have is in mg/], ["Order 500 mg, have 250 mg, how many mL?", /How many mL is the 250 mg in/], ["Order 500 mg, have 250 mg, how much do I give?", /one tablet, or so many mL/],
  ["how much do I give at 10 mg/kg", /weight/]]);
has([
  // a drug by the hour, a day's or a course's worth, a range, a combined tablet, several volumes: handed on
  ["Heparin 25,000 units in 250 mL. Run at 1,000 units/hr. How many mL/hr?", null], ["Order: heparin 1,200 units/hr. Bag: 25,000 units in 500 mL. What rate in mL/hr?", null], ["dopamine 400 mg in 250 mL at 5 mcg/kg/min for a 70 kg patient, how many mL/hr", null],
  ["Order 500 mg every 8 hours, tablets are 250 mg. How many tablets per day?", null], ["order 250-500 mg, tablets are 250 mg, how many tablets", null], ["hydrocodone 5/325 mg tablets, order 10 mg, how many tablets", null], ["5-10 mg/kg for a 20 kg child", null],
  ["250 mg per 5 mL, give 500 mg over 30 minutes, how many mL/hr", null], ["1000 mL bag, 400 mL left over 4 hours, what rate", null], ["IV runs at 125 mL/hr for 8 hours, how many mL", null], ["15 mg/kg for 20 kg, supplied as 160 mg per 5 mL, how many mL", null],
  // infusions
  ["1000 mL over 8 hours", "runs at 125 mL/hr."], ["1000 mL over 8 hours with a drop factor of 15 gtt/mL", "round to 31 gtt/min"], ["1000 mL over 8 hours, drop factor 15, how many gtt/min", "round to 31 gtt/min"], ["1000 mL over 8 hours, tubing is 15 gtt/mL. What is the rate in mL/hr?", "runs at 125 mL/hr."],
  ["1000 mL NS over 8 hours, how many gtt/min", "you also need the drop factor"], ["125 mL/hr with a drop factor of 15 gtt/mL, how many gtt/min", "round to 31 gtt/min"], ["Vancomycin 1 g in 250 mL over 90 minutes, what rate in mL/hr", "166.7 mL/hr"], ["60 mL over 1 hour and 30 minutes", "runs at 40 mL/hr"]]);
talk("Tablets are 125 mg and the order is for 250 mg. How many tablets?", ["what if the order was 375 mg?", "Give 3 tablets."], ["what if the tablets are 250 mg?", "Give 1.5 tablets."], ["what about 500 mg?", "Is 500 mg the dose that's ordered, or the strength you have?"]);
talk("1000 mL over 8 hours", ["what about 6 hours?", "1,000 mL over 6 hours runs at 166.7 mL/hr"], ["with a drop factor of 15", "round to 42 gtt/min"]);

/* Sums */
has([
  ["15% of 80 + 5", "= 17"], ["50% of 80 + 20% of 50", "= 50"], ["15% of 80", "15% of 80 = 12"], ["100 + 10%", "= 110"], ["20% of 1/2", "= 0.1"], ["100 - 10%", "= 90"],
  ["3/4 ÷ 1/2", "= 1.5"], ["3/4 divided by 1/2", "= 1.5"], ["1/2 + 1/3", "= 5/6"], ["8 / 4 / 2", "= 1"], ["12 ÷ 3", "= 4"], ["7 - 5", "= 2"],
  ["2 1/2 + 1 1/4", "= 3.75"], ["thirty-two plus 8", "= 40"], ["two hundred plus 5", null], ["twelve times 12", "= 144"], ["2 to the power of 10", "= 1,024"], ["3 + 4 * 2", "= 11"], ["12 x 13", "= 156"],
  ["1,250 + 300", "= 1,550"], ["average of 85,90,100", "91.6667"], ["average of 85, 90, 100", "91.6667"], ["average of 1,200 and 1,400", "1,300"], ["median of 3, 9, 4", "4"],
  ["I drove 90 miles in 1 hour and 30 minutes, how fast was I going", "60 mph"], ["x = 2*3", "x = 6"], ["3*4 + x = 20", "x = 8"], ["2x + 3 = 11", "x = 4"], ["x^2 - 5x + 6 = 0", "x = 2"], ["derivative of 3x^2 + 2x - 5", "6x + 2"],
  ["area of a circle with radius 1/2", "0.79"], ["area of a circle with radius 5", "78.54"], ["molar mass of (NH4)2SO4", "132.1"], ["molar mass of CuSO4·5H2O", "249.6"], ["molar mass of H2O", "18.0"],
  ["probability of rolling a 6", "1/6"], ["permutations of 3 from 10", "720"], ["how many ways to arrange 5 books", "120"], ["10 choose 3", "120"], ["round 2.675 to 2 decimal places", "2.68"], ["how many mg in 2 g", "2,000 mg"], ["convert 5 miles to km", "8.0467"]]);
has([["what is -2^2", "= -4"], ["(-2)^2", "= 4"], ["2^-1", "= 0.5"], ["12/19/2026", null], ["2026-12-19", null], ["555-123-4567", null], ["12/4/3", "= 1"], ["100-20-30", "= 50"]]);
n++; assert(!/1\/6/.test(say("probability of not rolling a 6") || ""), "not rolling a 6 isn't 1/6");
talk("What is 15% of 80?", ["divide by 3", "= 4"], ["plus 10", "= 14"], ["what about 200?", "15% of 200 = 30"]);
talk("What is 15% of 80?", ["what about 20%?", "20% of 80 = 16"], ["double it", "= 32"]);
console.log(`companion-math: ${n} checks passed`);
