// Unit tests for the calculator's arithmetic (the block between /*CALC-START*/ and /*CALC-END*/ in 99-calculator.js):
// keys -> a math.js expression -> the answer, with the vendored math.js. The window and keyboard are in calculator.e2e.js
"use strict";
const assert = require("assert"), fs = require("fs"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "../src/js/99-calculator.js"), "utf8");
const i = src.indexOf("/*CALC-START*/"), j = src.indexOf("/*CALC-END*/"); assert(i >= 0 && j > i, "markers");
const math = require("../vendor/mathjs-15.1.1/math.js");
const S = {hyp: false};
const K = new Function("window", "loadScript", "S", src.slice(i, j) + ";return {loadMath, toMath, tokenFor, C, compute, fromText};")({math}, null, S);
let n = 0;
(async () => {
  const M = await K.loadMath();
  const run = keys => { let e; try { e = K.toMath(keys.split(" ").map(k => K.tokenFor(k))); } catch (x) { return "Syntax ERROR"; } try { const v = M.evaluate(e, {Ans: 7, M: 0}); return typeof v === "number" && isFinite(v) ? Number(v.toPrecision(10)) : "Math ERROR"; } catch (x) { return /Math|Cannot convert|complex|Infinity/i.test(x.message) ? "Math ERROR" : "Syntax ERROR"; } };   // as evaluate() in 99-calculator.js
  const eq = (keys, want, what) => { n++; assert.deepStrictEqual(run(keys), want, `${what || keys}: got ${run(keys)}`); };
  eq("5 ncr 2", 10, "5 nCr 2");
  eq("5 npr 2", 20, "5 nPr 2");
  eq("3 sq ncr 2", 36, "3² nCr 2");
  eq("3 cube ncr 2", 351, "3³ nCr 2");
  eq("2 inv ncr 1", "Math ERROR", "2⁻¹ nCr 1 (0.5 nCr 1)");
  eq("5 fact ncr 2", 7140, "5! nCr 2");
  eq("3 fact npr 2", 30, "3! nPr 2");
  eq("sqrt 4 rp ncr 2", 1, "√4) nCr 2");
  eq("sqrt 1 6 rp ncr 2", 6, "√16) nCr 2");
  eq("lp 1 add 3 rp ncr 2", 6, "(1+3) nCr 2");
  eq("2 pow 3 ncr 2", 28, "2^3 nCr 2");
  eq("1 0 ncr 3 add 2", 122, "10 nCr 3 + 2");
  eq("2 mul 5 ncr 2", 20, "2 × 5 nCr 2");
  eq("5 ncr 2 sq", 5, "5 nCr 2² (the x² is the 2's)");
  eq("5 ncr 2 ncr 2", 45, "nCr twice, left to right");
  eq("5 ncr lp 1 add 2", 10, "an open bracket after nCr");
  eq("2 root 9", 3, "2 ˣ√ 9");
  eq("2 sq root 1 6", 2, "2² ˣ√ 16");
  eq("ans ncr 2", 21, "Ans nCr 2");
  eq("pi lp 2 rp", Number((2 * Math.PI).toPrecision(10)), "π(2)");
  eq("pi 2", Number((2 * Math.PI).toPrecision(10)), "π2");
  eq("2 pi", Number((2 * Math.PI).toPrecision(10)), "2π");
  eq("0 dot 5 fact", "Math ERROR", "0.5!");
  eq("5 ncr 7", "Math ERROR", "5 nCr 7");
  eq("1 7 1 fact", "Math ERROR", "171! is too big");
  eq("4 fact fact", Number(M.factorial(24).toPrecision(10)), "4!!");
  eq("2 mul mul 3", "Syntax ERROR", "2 × × 3");
  eq("ncr 2", "Syntax ERROR", "nCr with nothing before it");
  // x² x³ x⁻¹ one after another work left to right, as on a handheld
  eq("5 sq inv", 0.04, "5² ⁻¹"); eq("2 sq cube", 64, "2² ³"); eq("2 inv sq", 0.25, "2⁻¹ ²"); eq("4 inv inv", 4, "4⁻¹ ⁻¹"); eq("2 pow 3 sq", 512, "2^3² stays as printed");
  // a percent before + or −
  eq("5 0 pct add 1 0", 10.5, "50% + 10"); eq("5 0 pct sub 1 0", -9.5, "50% − 10"); eq("2 0 0 add 1 0 pct sub 5", 215, "200 + 10% − 5"); eq("2 0 0 add 1 0 pct", 220, "200 + 10%"); eq("3 mul lp 5 0 pct add 1 rp", 4.5, "3 × (50% + 1)"); eq("5 0 pct sq", 0.25, "50%²"); eq("5 0 pct 2 0 0", 100, "50% 200");
  // equations: large and very small answers are found, and rounding at large numbers doesn't make one up
  const solve = async (t, want) => { n++; let r; try { r = (await K.compute(K.fromText(t), {Ans: 0, M: 0})).txt; } catch (e) { r = e.say || e.message; } assert.strictEqual(r, want, `${t}: got ${r}`); };
  await solve("x = 12000000", "x = 12000000"); await solve("0.05x = 1000000", "x = 20000000"); await solve("x^2 = 10^16", "x = −100000000, 100000000"); await solve("x*(x-30000000) = 0", "x = 0, 30000000");
  await solve("4x = 3.2*10^(-19)", "x = 8e−20"); await solve("0.1 + 0.2 + x = 0.3", "x = 0"); await solve("x + y = 3*10^(-10); x - y = 10^(-10)", "x = 2e−10, y = 1e−10");
  await solve("x^2 = 0", "x = 0"); await solve("(x-2)^2 = 0", "x = 2"); await solve("x^3 - 6x^2 + 11x - 6 = 0", "x = 1, 2, 3"); await solve("x + y = 1; x - y = 1", "x = 1, y = 0");
  for (const t of ["sqrt(x^2+1) = x", "x + 0.05 = x", "x^2 = -1", "(x+1)^2 = x^2 + 2x + 2", "1/x = 0", "abs(x) + 1 = 0"]) await solve(t, "No real solution");
})().then(() => console.log(`calculator-math.test: ${n} checks passed`)).catch(e => { console.error(e); process.exit(1); });
