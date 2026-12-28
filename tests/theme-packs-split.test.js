// The scene library split into one pack per Pro theme (scripts/theme-packs.js): each theme's part draws exactly what the whole
// library drew (the same scene in light and dark, on a computer and a phone), and its engine makes exactly the same drawing calls
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const T = require("../scripts/theme-packs");
let n = 0; const ok = (c, m) => { n++; assert(c, m); if (process.env.VERBOSE) console.log("ok -", m); };

// A canvas that records every call and property set (Path2D too), so two runs can be compared
function sandbox(log, seed){
  let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const M = Object.create(Math); M.random = rnd;
  const rec = name => new Proxy(function () {}, {
    get(t, k){ if (k === Symbol.toPrimitive) return () => 0; if (k === "then") return undefined; if (k === "canvas") return canvas(); return (...a) => { log.push(name + "." + String(k) + "(" + a.map(x => typeof x === "number" ? Math.round(x * 100) / 100 : typeof x === "string" ? x : typeof x).join(",") + ")"); return /^(create|getImageData|measureText)/.test(String(k)) ? rec(name + "." + String(k)) : undefined; }; },
    set(t, k, v){ log.push(name + "." + String(k) + "=" + (typeof v === "number" ? Math.round(v * 100) / 100 : typeof v === "string" ? v : typeof v)); return true; }
  });
  function canvas(){ return {width: 300, height: 200, getContext: () => rec("cx"), toDataURL: () => "", style: {}}; }
  function Path2D(d){ this.d = d; }
  ["addPath", "moveTo", "lineTo", "arc", "ellipse", "closePath", "bezierCurveTo", "quadraticCurveTo", "rect", "arcTo", "roundRect"].forEach(k => { Path2D.prototype[k] = function () {}; });
  let clock = 0; const ctx = {Math: M, Path2D, performance: {now: () => (clock += 16)}, Date: Object.assign(function () { return new Date(0); }, {now: () => (clock += 16)}), console: {log(){}, warn(){}, error(){}}, document: {createElement: () => canvas()}, devicePixelRatio: 1, OffscreenCanvas: function () { return canvas(); }};
  ctx.window = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  return ctx;
}
const full = fs.readFileSync(path.join(__dirname, "..", T.LIB), "utf8").split("\n");
const libStart = full.findIndex(l => /^var SCN20_LIB = \(function/.test(l));
const WHOLE = full.slice(libStart).join("\n") + "\n;globalThis.__L = SCN20_LIB;";
const run = (code, log, seed) => { const c = sandbox(log, seed); vm.runInContext(code, c); return c.__L; };
// the drawing kit numbers its gradients and clips with one running counter (q_id), so they differ between the library and a part:
// number them again by where each first appears, which still tells a wrong or missing reference apart
const canon = t => { const seen = new Map(); return t.replace(/\bq[0-9a-z]*z\d+/g, k => { if (!seen.has(k)) seen.set(k, "q#" + seen.size); return seen.get(k); }); };
const scene = (L, id, dk, w, h, desk) => { L.setAnim(null); return canon(JSON.stringify(L.buildSceneAt(id, dk, w, h, desk))); };

// The Shop's pictures and the previews load a scene as an image file, where a browser is strict: an attribute written twice on one
// tag, a tag that isn't closed or a bare & and the whole picture is missing (in the page itself it still shows). Returns the first such fault
const fault = s => { const open = [], re = /<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>/g; let m, end = 0;
  while ((m = re.exec(s))) {
    const at = s.slice(end, m.index); if (at.includes("<")) return "not a well-formed tag: " + at.slice(at.indexOf("<"), at.indexOf("<") + 120); end = re.lastIndex;
    if (m[1]) { if (open.pop() !== m[2]) return `</${m[2]}> closes nothing`; continue; }
    const names = [...m[3].matchAll(/([\w:-]+)\s*=\s*(?:"[^"]*"|'[^']*')/g)].map(x => x[1]), twice = names.find((x, i) => names.indexOf(x) !== i);
    if (twice) return `${twice} twice on ${m[0].slice(0, 160)}`;
    if (!m[4]) open.push(m[2]);
  }
  if (s.slice(end).includes("<")) return "not a well-formed tag: " + s.slice(end).slice(0, 120);
  if (/&(?!#?\w+;)/.test(s)) return "a bare &";
  return open.length ? `<${open[0]}> isn't closed` : ""; };
let marked = 0;
const faults = (L, id, dk, w, h, desk) => { L.setAnim(null); const v = L.buildSceneAt(id, dk, w, h, desk); const raw = ["far", "refl", "mid", "near"].map(k => v[k] && v[k].raw).filter(Boolean); marked += raw.length; return raw.map(fault).filter(Boolean).join("; "); };

const L0 = T.splitLib(), al = T.aliases(), ids = L0.ids;
ok(ids.length >= 90, `the library has ${ids.length} scenes`);
const whole = run(WHOLE, [], 1);
let bytes = 0;
for (const id of ids) {
  const body = T.sceneBody(id); bytes += body.length;
  const part = run("globalThis.__L = (function(){\n" + body + "\n})();", [], 1);
  ok(Object.keys(part.SCENES).includes(id), id + ": its part has its scene");
  for (const [dk, w, h, desk] of [[false, 1200, 760, true], [true, 1200, 760, true], [false, 390, 760, false], [true, 640, 400, true]])
    ok(scene(part, id, dk, w, h, desk) === scene(whole, id, dk, w, h, desk), `${id}: the same scene (${dk ? "dark" : "light"}, ${w}x${h})`);
  for (const [dk, w, h, desk] of [[false, 960, 600, true], [true, 960, 600, true], [false, 390, 844, false], [true, 390, 844, false]]) {
    const f = faults(whole, id, dk, w, h, desk); ok(!f, `${id}: can be loaded as an image (${dk ? "dark" : "light"}, ${w}x${h}): ${f}`);
  }
  if (whole.ENGINES[id]) {
    ok(typeof part.ENGINES[id] === "function", id + ": its part has its engine");
    // each run in its own sandbox with the same random numbers; the engine's calls for a few frames and a finish moment
    const calls = code => {
      const log = [], L = run(code, log, 7), A = {};
      L.setAnim(A); const v = L.buildSceneAt(id, false, 1000, 640, true); L.setAnim(null);
      log.length = 0;
      return {e: L.ENGINES[id](A, v, false), log};
    };
    const a = calls(WHOLE), b = calls("globalThis.__L = (function(){\n" + body + "\n})();");
    const drive = r => { const ctxA = sandboxCtx(r.log, "a"), ctxB = sandboxCtx(r.log, "b"), F = {s: 1, a: 1};
      for (let i = 0; i < 6; i++) { r.e.step(1 / 30, i / 30, F); r.e.draw(ctxA, ctxB, i / 30, F); }
      if (r.e.finish) { r.e.finish(0.2); for (let i = 0; i < 4; i++) { r.e.step(1 / 30, 0.2 + i / 30, F); r.e.draw(ctxA, ctxB, 0.2 + i / 30, F); } }
      return r.log.join("\n"); };
    const la = drive(a), lb = drive(b);
    ok(la === lb, `${id}: its engine draws exactly as before (${la.split("\n").length} calls)`);
  }
}
// a context that records into the run's log (made outside the sandbox, so both runs record the same way)
function sandboxCtx(log, name){
  return new Proxy({canvas: {width: 1000, height: 640}}, {
    get(t, k){ if (k in t) return t[k]; return (...a) => { log.push(name + "." + String(k) + "(" + a.map(x => typeof x === "number" ? Math.round(x * 100) / 100 : typeof x === "string" ? x : typeof x).join(",") + ")");
      return k === "getTransform" ? {a: 1, b: 0, c: 0, d: 1, e: 0, f: 0} : /^create/.test(String(k)) ? {addColorStop(){}} : /^measureText/.test(String(k)) ? {width: 10} : /^getImageData/.test(String(k)) ? {data: new Uint8ClampedArray(4)} : undefined; }; },
    set(t, k, v){ log.push(name + "." + String(k) + "=" + (typeof v === "number" ? Math.round(v * 100) / 100 : typeof v === "string" ? v : typeof v)); return true; }
  });
}
ok(marked > 200, `the markup of ${marked} layers was read`);
ok(Object.entries(al).every(([a, t]) => ids.includes(t)), "every alias draws a scene that exists");
console.log(`theme-packs-split: ${n} checks passed (${ids.length} scenes; the parts add up to ${(bytes / 1048576).toFixed(1)} MB)`);
