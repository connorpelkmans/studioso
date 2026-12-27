// node tests/scene-sharp.e2e.js [theme ...] (Playwright + Chromium): the moving parts of every scene theme stay sharp on a sharp screen.
// An engine makes small pictures once (a leaf, a boat, a strip of land) and draws them each frame. One made with too few pixels is
// stretched on screen and looks blurred or coarse next to the scene's crisp shapes. This runs every engine as a big Retina screen, an
// iPad and a phone would, for a while and through its "task finished" moment, watches each picture as it's drawn, and fails on one with
// hard edges that is stretched. Soft glows (no hard edge anywhere) may be stretched: nobody can tell.
"use strict";
const fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, ".."), LIB = process.env.LIB || path.join(root, "src/js/20-scenes-lib.js"), ALL = !!process.env.ALL;
const LIMIT = 1.3, ONLY = process.argv.slice(2);
// [name, width, height, screen pixels per CSS pixel]
const VIEWS = [["computer", 1728, 1080, 2], ["phone", 390, 844, 3], ["tablet", 1024, 1366, 2]];

const inPage = () => {
  const L = window.SCN20_LIB, seen = new Map(), src = new WeakMap(); let on = false, cur = "";
  const mk = Document.prototype.createElement;
  Document.prototype.createElement = function (t) { const e = mk.apply(this, arguments); if (on && String(t).toLowerCase() === "canvas") src.set(e, (new Error().stack || "").split("\n").slice(2, 6).map(l => (/:(\d+):\d+\)?$/.exec(l) || [])[1]).filter(Boolean)); return e; };
  // a picture's hard edges: how many of its pixels differ a lot from the next one
  const edges = c => { if (!c.width || !c.height) return 0; const g = c.getContext("2d"); if (!g) return 0; let d; try { d = g.getImageData(0, 0, c.width, c.height).data; } catch (e) { return 0; } let n = 0, z = 0; const w = c.width;
    const p = (i, q) => d[i + q] * d[i + 3] / 255; for (let i = 0; i < d.length - 4 - w * 4; i += 4) { if (d[i + 3] > 8) z++; for (const j of [i + 4, i + w * 4]) if (Math.max(Math.abs(d[i + 3] - d[j + 3]), Math.abs(p(i, 0) - p(j, 0)), Math.abs(p(i, 1) - p(j, 1)), Math.abs(p(i, 2) - p(j, 2))) > 56) { n++; break; } }
    return z ? n / z : 0; };
  const note = (c, k, k2) => { let r = seen.get(c); if (!r) seen.set(c, r = {k: 0, w: c.width, h: c.height, at: src.get(c) || [], sc: cur, hard: null}); const m = Math.min(k, k2); if (m > r.k) r.k = m; if (r.hard === null || r.n < 3) { r.n = (r.n || 0) + 1; r.hard = Math.max(r.hard || 0, edges(c)); } };
  const P = CanvasRenderingContext2D.prototype, di = P.drawImage;
  P.drawImage = function (im, a, b, c, d, e, f, g, h) { if (on && im instanceof HTMLCanvasElement && this.globalAlpha > 0.02) { const n = arguments.length, sw = n > 5 ? c : im.width, sh = n > 5 ? d : im.height, dw = n === 3 ? im.width : n === 5 ? c : g, dh = n === 3 ? im.height : n === 5 ? d : h, m = this.getTransform(); note(im, Math.hypot(m.a, m.b) * Math.abs(dw / sw), Math.hypot(m.c, m.d) * Math.abs(dh / sh)); } return di.apply(this, arguments); };
  window.run = (id, dk, W, H, dpr) => {
    const desk = W / H >= 0.9, k = Math.max(0.8, Math.min(3, desk ? Math.min(W / 1200, H / 800) : Math.min(W / 390, H / 760))), s = k * dpr; let A = {}, v, eng;
    seen.clear(); cur = id; if (!L.ENGINES[id]) return []; window.devicePixelRatio = dpr;
    if (L.setScale) L.setScale(s);
    L.setAnim(A); v = L.buildSceneAt(id, dk, Math.round(W / k), Math.round(H / k), desk); L.setAnim(null);
    on = true; eng = L.ENGINES[id](A, v, dk);
    const cv = [0, 1].map(() => { const c = mk.call(document, "canvas"); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); const g = c.getContext("2d"); return g; });
    if (eng.stat) note(eng.stat, W * dpr / eng.stat.width, H * dpr / eng.stat.height);
    eng.hosted = true;
    // (nothing is really painted on the big canvases, which keeps this quick: they're clipped to nothing)
    const F = {s: 1, a: 1, n: 1}; let t = 0; const frame = () => { cv.forEach(g => { g.setTransform(1, 0, 0, 1, 0, 0); g.save(); g.beginPath(); g.rect(0, 0, 0, 0); g.clip(); g.setTransform(s, 0, 0, s, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; }); eng.draw(cv[0], cv[1], t, F); cv.forEach(g => g.restore()); };
    const go = sec => { for (let i = 0; i < sec * 10; i++) { t += 0.1; eng.step(0.1, t, F); if (i % 2 === 0) frame(); } };
    go(12); if (eng.finish) { eng.finish(t); go(9); }
    on = false; return [...seen.values()].map(r => ({k: +r.k.toFixed(2), hard: +(r.hard || 0).toFixed(4), w: r.w, h: r.h, at: r.at.join("<")}));
  };
  window.ids = Object.keys(L.SCENES).filter(id => L.ENGINES[id]);
};

(async () => {
  const browser = await chromium.launch({executablePath}), N = Math.max(1, +(process.env.WORKERS || 3)), lib = fs.readFileSync(LIB, "utf8") + "\nwindow.SCN20_LIB = SCN20_LIB;";
  const pages = await Promise.all(Array.from({length: N}, async () => { const p = await browser.newPage(); await p.setContent("<!doctype html><body>"); await p.addScriptTag({content: lib}); await p.evaluate(inPage); return p; }));
  const ids = (await pages[0].evaluate(() => window.ids)).filter(id => !ONLY.length || ONLY.includes(id)), jobs = ids.slice(), bad = new Map(), seen = new Set(), errs = [];
  await Promise.all(pages.map(async p => { for (let id; (id = jobs.shift());) for (const [vn, W, H, dpr] of VIEWS) for (const dk of [false, true]) {
    let r; try { r = await p.evaluate(a => window.run(...a), [id, dk, W, H, dpr]); } catch (e) { errs.push(`${id} ${vn}${dk ? " dark" : ""}: ${String(e.message).split("\n")[0]}`); continue; }
    seen.add(id); r.filter(x => x.k > LIMIT && x.hard > 0.004).forEach(x => { const key = id + "|" + x.at, o = bad.get(key); if (!o || o.k < x.k) bad.set(key, Object.assign(x, {id, vn, dk})); });
  } }));
  await browser.close();
  const list = [...bad.values()].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : b.k - a.k);
  if (ALL) list.forEach(x => console.log(`${x.id}\t${x.k}x\t${x.w}x${x.h}\thard ${x.hard}\t${x.vn}${x.dk ? " dark" : ""}\tlines ${x.at}`));
  assert(!errs.length, "engines ran: " + errs.slice(0, 5).join(" | "));
  if (!ALL) assert(!list.length, `these moving parts are stretched on a sharp screen (make their picture at hiK(...) or draw it as shapes): ${list.slice(0, 12).map(x => `${x.id} ${x.k}x (${x.vn}, library line ${x.at.split("<")[0]})`).join("; ")}`);
  console.log(`ok - scene-sharp: the moving parts of ${seen.size} themes are drawn at the screen's own pixels${list.length ? ` (${list.length} stretched pictures)` : ""}`);
})().catch(e => { console.error(e); process.exit(1); });
