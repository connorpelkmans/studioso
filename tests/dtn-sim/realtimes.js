// Real-world spread of assignment times, for DTN_REAL=1 in tests/dtn-sim.e2e.js.
// The personas' hours (E) are my judgment of what a typical student needs. Real students on the same assignment take very
// different times: the 31 published assignments in tests/est-study/real.js show how much. This reads that spread from the
// items that report one, as a log-normal sigma, and draws each simulated item's true time around its typical hours with it.
//
// Per item, from the reported lo/hi around the middle:
//   - quartiles (course surveys, a computed IQR, or a course's stated range): sigma = ln(hi/lo) / 1.349
//   - lowest/highest of n students (n >= 3): sigma = ln(hi/lo) / (2 * the expected largest of n standard normals)
//   - one student's own "3-4 h": skipped (that is one person's uncertainty, not how students differ)
// The pooled sigma is the median over items. Part of the real spread is between students (a fast student is fast on
// everything), which the app learns from the student's own times; drawing all of it afresh for every item is the harder test.
"use strict";
const {real} = require("../est-study/real");
// expected maximum of n standard normals (Blom's approximation is close enough for a spread estimate)
const maxZ = n => { const p = (n - 0.375) / (n + 0.25); let lo = 0, hi = 6; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; (cdf(m) < p ? lo = m : hi = m); } return (lo + hi) / 2; };
function cdf(z){ const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; }
function spreads(){
  const out = [];
  real.forEach(r => {
    const t = r.took || {}, stat = String(t.stat || "");
    if (!(t.lo > 0 && t.hi > t.lo)) return;
    const L = Math.log(t.hi / t.lo);
    if (/25th|IQR|quartile|course-stated/i.test(stat)) out.push({title: r.title, how: "quartiles", sigma: L / 1.349});
    else if (/lowest\/highest|min\/max/i.test(stat) && Number(t.n) >= 3) out.push({title: r.title, how: "range of " + t.n, sigma: L / (2 * maxZ(Number(t.n)))});
  });
  return out;
}
const SP = spreads(), sorted = SP.map(s => s.sigma).sort((a, b) => a - b);
const SIGMA = Number(process.env.DTN_REAL_SIGMA) || sorted[Math.floor(sorted.length / 2)];
// a factor with median 1 (the typical hours stay typical), z capped at +-2.5 so one draw can't turn a 1-hour set into 30
function factor(R){ const u = Math.max(1e-9, R()), v = R(), z = Math.max(-2.5, Math.min(2.5, Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v))); return Math.exp(SIGMA * z); }
module.exports = {SIGMA, spreads: SP, factor};
if (require.main === module) {
  SP.forEach(s => console.log(s.title.slice(0, 34).padEnd(34), s.how.padEnd(12), s.sigma.toFixed(2)));
  console.log(`median sigma ${SIGMA.toFixed(2)} over ${SP.length} items: half of students within x${Math.exp(0.674 * SIGMA).toFixed(2)} of the typical time, 90% within x${Math.exp(1.645 * SIGMA).toFixed(2)}`);
}
