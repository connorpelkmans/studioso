// The scenes' sharpness steps down by itself on a device that can't keep up (pacer() and densities() in src/js/20-scenes.js)
"use strict";
const fs = require("fs"), path = require("path"), assert = require("assert");
const src = fs.readFileSync(path.join(__dirname, "..", "src/js/20-scenes.js"), "utf8");
const cut = name => { const i = src.indexOf("function " + name + "("); assert(i > 0, name + " is there"); let d = 0, j = src.indexOf("{", src.indexOf(")", i)); for (let k = j; k < src.length; k++) { if (src[k] === "{") d++; if (src[k] === "}" && !--d) return src.slice(i, k + 1); } };
const pacer = new Function("return " + cut("pacer"))(), PX = +/PX_MAX = ([\de.]+)/.exec(src)[1], BIG = +/BIG_AREA = ([\de.]+)/.exec(src)[1];
const densities = (W, H, dpr, touch) => new Function("window", "PX_MAX", "BIG_AREA", "touchDev", "return " + cut("densities"))({devicePixelRatio: dpr}, PX, BIG, () => !!touch)(W, H);
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
// runs a device whose frame takes cost(level) ms for some seconds; the steps it took
const run = (levels, at, cost, sec = 60, gap = 16) => { const p = pacer(levels, at), steps = []; let ts = 1000; const end = ts + sec * 1000; while (ts < end) { const d = Math.max(gap, cost(p.i(), ts)); ts += d; const r = p.late(ts, d, gap); if (r) steps.push(r); } return {i: p.i(), steps}; };

ok(run(3, 0, () => 8).i === 0, "a device that keeps up stays at full sharpness");
ok(run(3, 0, i => [40, 18, 10][i]).i === 1, "a device that's a little slow takes one step");
ok(run(3, 0, i => [70, 45, 20][i]).i === 2, "a slow device goes to the least sharpness");
const saver = run(3, 0, () => 33); ok(saver.i === 0 && saver.steps.join() === "1,1,-1", "a battery saver holding the screen to 30 frames isn't about pixels: back to full, for good " + saver.steps);
ok(run(3, 0, (i, ts) => ts < 4200 ? 60 : 9).i === 0, "a busy first moment doesn't cost sharpness");
ok(run(3, 0, (i, ts) => Math.floor(ts / 4000) % 6 === 5 && ts % 4000 < 700 ? 60 : 9, 120).i === 0, "nor does a short hiccup now and then");
ok(run(3, 2, () => 9).i === 2, "what a device settled on last time is where it starts");
ok(run(1, 0, () => 90).steps.length === 0, "with only one sharpness there's nothing to step to");
for (const [W, H, dpr] of [[1280, 800, 1], [1280, 800, 2], [1728, 1080, 2], [2560, 1440, 2], [3840, 2160, 1], [390, 844, 3], [1024, 1366, 2], [360, 780, 4]]) {
  const d = densities(W, H, dpr); ok(d.length >= 1 && d.every((x, i) => !i || x < d[i - 1]), "each step is less sharp than the one before: " + d);
  ok(d[0] <= Math.min(3, dpr) + 1e-9 && W * H * d[0] * d[0] <= Math.max(PX, W * H * d[d.length - 1] ** 2) * 1.001, `the full sharpness is the screen's own, within the budget: ${W}x${H}@${dpr} ${d}`);
}
ok(densities(1280, 800, 2)[0] === 2 && densities(390, 844, 3)[0] === 3, "a screen with a mouse draws at its own pixels");
ok(densities(402, 874, 3, true).join() === "2,1.5" && densities(1024, 1366, 2, true)[0] === 2, "a phone or tablet draws at 2 pixels a point at most (3 made phones hot)");
console.log(`scene-pacer.test.js: ${n} checks passed`);
