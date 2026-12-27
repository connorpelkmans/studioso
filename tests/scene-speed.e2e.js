// node tests/scene-speed.e2e.js [theme ...] (Playwright + Chromium): no scene theme's animation asks for more than a modest device can draw.
// Timing frames here would depend on the machine, so this counts what every engine does in a frame, in ordinary running and through its
// "task finished" moment, on a big Retina screen and on a phone, in light and dark:
//  - nothing that makes a graphics chip stop and wait: no reading pixels back, no blur filter, no soft shadow
//  - no new pictures made frame after frame (they're made once, up front)
//  - at most LIMIT.screens screenfuls of pictures and LIMIT.calls shapes a frame
// SHOW=1 lists the busiest themes.
"use strict";
const fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, ".."), LIB = process.env.LIB || path.join(root, "src/js/20-scenes-lib.js"), ONLY = process.argv.slice(2);
const LIMIT = {screens: 5, calls: 2600, made: 0.2}, VIEWS = [["computer", 1728, 1080, 2], ["phone", 390, 844, 3]];

const inPage = () => {
  const L = window.SCN20_LIB, P = CanvasRenderingContext2D.prototype; let on = false, n, big;
  const slow = w => { if (on) n.slow[w] = (n.slow[w] || 0) + 1; };
  for (const m of ["getImageData", "putImageData"]) { const o = P[m]; P[m] = function () { slow(m); return o.apply(this, arguments); }; }
  for (const [m, bad] of [["filter", v => v && v !== "none"], ["shadowBlur", v => v > 0]]) { const d = Object.getOwnPropertyDescriptor(P, m); Object.defineProperty(P, m, {configurable: true, get: d.get, set(v) { if (bad(v)) slow(m); d.set.call(this, v); }}); }
  for (const m of ["fill", "stroke", "fillRect", "strokeRect", "fillText", "strokeText", "clip"]) { const o = P[m]; P[m] = function () { if (on) n.calls++; return o.apply(this, arguments); }; }
  const di = P.drawImage; P.drawImage = function (im, a, b, c, d, e, f, g, h) { if (on) { n.calls++; const k = arguments.length, T = this.getTransform(), w = k === 3 ? im.width : k === 5 ? c : g, z = k === 3 ? im.height : k === 5 ? d : h; if (big) n.area += Math.min(1, Math.abs(w * z * (T.a * T.d - T.b * T.c)) / big); } return di.apply(this, arguments); };
  const mk = Document.prototype.createElement; Document.prototype.createElement = function (t) { if (on && String(t).toLowerCase() === "canvas") n.made++; return mk.apply(this, arguments); };
  window.run = (id, dk, W, H, dpr) => {
    const desk = W / H >= 0.9, k = Math.max(0.8, Math.min(3, desk ? Math.min(W / 1200, H / 800) : Math.min(W / 390, H / 760))), s = k * dpr, A = {};
    window.devicePixelRatio = dpr; L.setScale(s); L.setAnim(A); const v = L.buildSceneAt(id, dk, Math.round(W / k), Math.round(H / k), desk); L.setAnim(null);
    const eng = L.ENGINES[id](A, v, dk); eng.hosted = true; big = W * dpr * H * dpr;
    // (the big canvases are clipped to nothing: only what the engine asks for counts here, so there's no need to paint it)
    const cv = [0, 1].map(() => { const c = mk.call(document, "canvas"); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); return c.getContext("2d"); }), F = {s: 1, a: 1, n: 1}; let t = 0;
    const frame = () => { t += 1 / 20; cv.forEach(g => { g.setTransform(1, 0, 0, 1, 0, 0); g.save(); g.beginPath(); g.rect(0, 0, 0, 0); g.clip(); g.setTransform(s, 0, 0, s, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; }); on = true; eng.step(1 / 20, t, F); eng.draw(cv[0], cv[1], t, F); on = false; cv.forEach(g => { g.restore(); g.setTransform(1, 0, 0, 1, 0, 0); }); };
    const zero = () => { n = {calls: 0, area: 0, made: 0, slow: {}}; }, out = {calls: 0, screens: 0, made: 0, slow: {}};
    // the first second makes whatever the engine makes once
    zero(); for (let i = 0; i < 20; i++) frame();
    const watch = sec => { let made = 0; for (let i = 0; i < sec * 20; i++) { zero(); frame(); out.calls = Math.max(out.calls, n.calls); out.screens = Math.max(out.screens, n.area); made += n.made; for (const q in n.slow) out.slow[q] = (out.slow[q] || 0) + n.slow[q]; } out.made = Math.max(out.made, made / (sec * 20)); };
    watch(4); if (eng.finish) { eng.finish(t); watch(8); }
    return out;
  };
  window.ids = Object.keys(L.SCENES).filter(id => L.ENGINES[id]);
};

(async () => {
  const browser = await chromium.launch({executablePath}), N = Math.max(1, +(process.env.WORKERS || 3)), lib = fs.readFileSync(LIB, "utf8") + "\nwindow.SCN20_LIB = SCN20_LIB;";
  const pages = await Promise.all(Array.from({length: N}, async () => { const p = await browser.newPage(); await p.setContent("<!doctype html><body>"); await p.addScriptTag({content: lib}); await p.evaluate(inPage); return p; }));
  const ids = (await pages[0].evaluate(() => window.ids)).filter(id => !ONLY.length || ONLY.includes(id)), jobs = ids.slice(), rows = [], errs = [];
  await Promise.all(pages.map(async p => { for (let id; (id = jobs.shift());) for (const [vn, W, H, dpr] of VIEWS) for (const dk of [false, true]) {
    try { rows.push(Object.assign(await p.evaluate(a => window.run(...a), [id, dk, W, H, dpr]), {id, vn: vn + (dk ? " dark" : "")})); } catch (e) { errs.push(`${id} ${vn}${dk ? " dark" : ""}: ${String(e.message).split("\n")[0]}`); }
  } }));
  await browser.close();
  if (process.env.SHOW) for (const by of ["screens", "calls", "made"]) console.log(by + ": " + rows.slice().sort((a, b) => b[by] - a[by]).slice(0, 14).map(r => `${r.id} ${r.vn} ${+r[by].toFixed(2)}`).join(", "));
  assert(!errs.length, "engines ran: " + errs.slice(0, 5).join(" | "));
  const bad = []; rows.forEach(r => { const s = Object.keys(r.slow); if (s.length) bad.push(`${r.id} (${r.vn}) uses ${s.join(" and ")} while running`); if (r.made > LIMIT.made) bad.push(`${r.id} (${r.vn}) makes ${r.made.toFixed(1)} new pictures a frame`); if (r.screens > LIMIT.screens) bad.push(`${r.id} (${r.vn}) draws ${r.screens.toFixed(1)} screenfuls of pictures a frame`); if (r.calls > LIMIT.calls) bad.push(`${r.id} (${r.vn}) draws ${r.calls} shapes a frame`); });
  assert(!bad.length, `these animations are heavier than a modest device can draw: ${bad.slice(0, 14).join("; ")}`);
  console.log(`ok - scene-speed: the animations of ${new Set(rows.map(r => r.id)).size} themes stay light, in ordinary running and when a task is finished`);
})().catch(e => { console.error(e.message || e); process.exit(1); });
