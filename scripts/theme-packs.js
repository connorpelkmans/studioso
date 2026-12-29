#!/usr/bin/env node
// Pro content ships as server packs, never inside the app (THEME-PACKS.md).
// Each Pro theme gets one pack: its animated scene (the part of src/js/20-scenes-lib.js it needs), its companions' art
// (src/js/98-comp-*.js) and its own completion sound (pack-src/sounds/theme/<id>.mp3). The animation event sounds every Pro theme
// shares (pack-src/sounds/ev/) are one more pack, "sfx". The packs are written to theme-packs/ (not part of the app; uploaded to the
// private Supabase Storage bucket "theme-packs" and handed out by the theme-pack edge function to accounts allowed to use them).
// The app knows each pack only by its SHA-256 (stamped into index.html's start-up script, /*SCENE-IDS*/), and runs a pack's code only
// when it matches: the same hashes are in the page's Content-Security-Policy, so the browser refuses any other code too.
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto"), vm = require("vm");
const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "theme-packs");
const LIB = "src/js/20-scenes-lib.js";
const SOUNDS = path.join(ROOT, "pack-src", "sounds");
// The themes the website's home page shows live (website/assets: their scenes and companions are public there on purpose)
const SHOWCASE = ["ocean", "sunset", "galaxy", "forest", "sakura", "japan", "italy", "nursing", "compsci"];
const PACK_V = 1;

const readRoot = p => fs.readFileSync(path.join(ROOT, p), "utf8");
const sha256 = s => crypto.createHash("sha256").update(s).digest();
const norm = s => String(s).replace(/\r\n?/g, "\n");

/* ---------------- The scene library, split by theme ---------------- */
// The library is one closure of top-level statements, each starting at column 0: function and var declarations, the theme
// tables' entries (SCENES.x = ..., ENGINES.x = ..., UIC.x = ...) and two statements that wrap other themes' engines. A theme's
// part is its own entries plus every declaration they reach (by name), in the library's order.
const TABLES = ["SCENES", "ENGINES", "UIC", "PAL"];
const STARTS = /^[A-Za-z_$(\[]/;
let libCache = null;
// The names a var statement declares: each identifier right after "var" or a comma outside every bracket
function varNames(text){
  const out = [];
  let depth = 0, j = text.indexOf("var") + 3, want = true;
  for (; j < text.length; j++) {
    const c = text[j];
    if (c === "'" || c === '"' || c === "`") { j++; while (j < text.length && text[j] !== c) { if (text[j] === "\\") j++; j++; } continue; }
    if (c === "/" && text[j + 1] === "/") { while (j < text.length && text[j] !== "\n") j++; continue; }
    if (c === "{" || c === "(" || c === "[") { depth++; continue; }
    if (c === "}" || c === ")" || c === "]") { depth--; continue; }
    if (depth) continue;
    if (c === ";") break;
    if (c === ",") { want = true; continue; }
    if (want && /[A-Za-z_$]/.test(c)) { const m = /^[A-Za-z_$][\w$]*/.exec(text.slice(j)); out.push(m[0]); j += m[0].length - 1; want = false; }
  }
  return out;
}
function splitLib(text = readRoot(LIB)){
  text = norm(text);
  if (libCache && libCache.text === text) return libCache;
  const lines = text.split("\n");
  const a = lines.findIndex(l => /^var SCN20_LIB = \(function/.test(l)), b = lines.findIndex(l => /^return \{buildScene/.test(l));
  if (a < 0 || b < 0) throw new Error("theme-packs: " + LIB + " must start its library with var SCN20_LIB = (function () { and end it with return {buildScene: ...}");
  // a statement starts on a line that begins outside every bracket (strings and comments skipped)
  const st = [];
  let curr = null, depth = 0, block = false;
  for (let i = a + 1; i < b; i++) {
    const l = lines[i], t = l.trim();
    if (depth === 0 && !block && t && !/^(\/\/|\/\*|[}\])])/.test(t)) { curr = {lines: [l]}; st.push(curr); }
    else if (curr) curr.lines.push(l);
    else { curr = {lines: [l]}; st.push(curr); }
    let prev = "";
    for (let j = 0; j < l.length; j++) {
      const c = l[j];
      if (block) { if (c === "*" && l[j + 1] === "/") { block = false; j++; } continue; }
      if (c === "/" && l[j + 1] === "/") break;
      if (c === "/" && l[j + 1] === "*") { block = true; j++; continue; }
      if (c === "'" || c === '"' || c === "`") { j++; while (j < l.length && l[j] !== c) { if (l[j] === "\\") j++; j++; } prev = c; continue; }
      // a regular expression literal (a "/" where a value starts), skipped with its character classes
      if (c === "/" && (prev === "" || /[(,=:[!&|?{};+\-*%<>~^]/.test(prev) || /\b(return|typeof)\s*$/.test(l.slice(0, j)))) {
        j++; let cls = false;
        while (j < l.length && (cls || l[j] !== "/")) { if (l[j] === "\\") j++; else if (l[j] === "[") cls = true; else if (l[j] === "]") cls = false; j++; }
        prev = "/"; continue;
      }
      if (c === "{" || c === "(" || c === "[") depth++;
      else if (c === "}" || c === ")" || c === "]") depth--;
      if (!/\s/.test(c)) prev = c;
    }
    if (depth < 0) throw new Error("theme-packs: unbalanced brackets in " + LIB + " at line " + (i + 1));
  }
  if (depth !== 0) throw new Error("theme-packs: " + LIB + " ends inside a bracket");
  const decl = new Map();
  st.forEach((s, i) => {
    s.i = i; s.text = s.lines.join("\n"); const first = s.lines[0].trim();
    let m;
    s.decl = [];
    if ((m = /^function\s+([A-Za-z_$][\w$]*)/.exec(first))) s.decl.push(m[1]);
    else if (/^var\s/.test(first)) s.decl.push(...varNames(s.text));
    else if ((m = /^(SCENES|ENGINES|UIC|PAL)\.([\w$]+)\s*=/.exec(first))) { s.table = m[1]; s.key = m[2]; }
    else if (STARTS.test(first)) s.expr = true;
    s.decl.forEach(n => { if (!decl.has(n)) decl.set(n, i); });
  });
  const ids = [...new Set(st.filter(s => s.table === "SCENES").map(s => s.key))];
  const idSet = new Set(ids);
  st.forEach(s => {
    const words = new Set(s.text.match(/[A-Za-z_$][\w$]*/g) || []);
    s.deps = [...words].filter(w => decl.has(w) && !s.decl.includes(w)).map(w => decl.get(w));
    // the theme table entries it reads (ENGINES.balloons) or names ('business')
    const themes = new Set();
    for (const m of s.text.matchAll(/\b(?:SCENES|ENGINES|UIC|PAL)\.([\w$]+)/g)) if (idSet.has(m[1])) themes.add(m[1]);
    if (s.expr) for (const m of s.text.matchAll(/'([a-z0-9]+)'/g)) if (idSet.has(m[1])) themes.add(m[1]);
    s.themes = themes;
  });
  const byName = n => st[decl.get(n)];
  libCache = {text, st, decl, ids, byName, head: lines.slice(0, a + 1).join("\n")};
  return libCache;
}
// The data tables (UIC, PAL, SCENE_EDGES), cut down to the entries a theme reads
function tableOnly(s, keep){
  const name = s.decl[0], ctx = {};
  vm.createContext(ctx);
  const t = vm.runInContext("(function(){" + s.text + "\nreturn " + name + ";})()", ctx);
  const out = {};
  keep.forEach(k => { if (Object.prototype.hasOwnProperty.call(t, k)) out[k] = t[k]; });
  return "var " + name + " = " + JSON.stringify(out) + ";";
}
// The code of one scene: a script body that ends returning the same object the whole library returns
function sceneBody(id, L = splitLib()){
  if (!L.ids.includes(id)) throw new Error("theme-packs: no scene " + id);
  const want = new Set(), q = [];
  const add = i => { if (i == null || want.has(i)) return; want.add(i); q.push(i); };
  const core = ["k", "ANIM", "SCENES", "ENGINES", "UIC", "PAL", "setAnim", "PXS", "setScale", "hiK", "buildScene", "buildSceneAt"].map(n => L.decl.get(n));
  core.forEach(add);
  const themes = new Set([id]);
  const addTheme = t => { themes.add(t); L.st.forEach(s => { if ((s.table && s.key === t) || (s.expr && s.themes.has(t))) add(s.i); }); };
  addTheme(id);
  while (q.length) {
    const s = L.st[q.shift()];
    s.deps.forEach(add);
    // an entry that reads another theme's entry (an engine built on another's) brings that one too; the two statements that wrap
    // several themes' engines (s.expr) only bring their own declarations
    // (buildScene's fallback to Balloons isn't followed: it draws only the theme it's asked for)
    if (!s.expr && !core.includes(s.i)) s.themes.forEach(t => { if (!themes.has(t)) addTheme(t); });
  }
  const keep = [...themes, "balloons"];
  const parts = [...want].sort((a, b) => a - b).map(i => {
    const s = L.st[i];
    if (["UIC", "PAL", "SCENE_EDGES"].includes(s.decl[0])) return tableOnly(s, keep);
    return s.text;
  });
  return parts.join("\n") + "\nreturn {buildScene: buildScene, buildSceneAt: buildSceneAt, SCENES: SCENES, ENGINES: ENGINES, setAnim: setAnim, setScale: setScale, UIC: UIC};";
}
// The aliases: theme ids that draw another theme's scene (SCENE_ALIAS in src/js/20-scenes.js)
function aliases(){
  const t = (/const SCENE_ALIAS = \{([^}]*)\}/.exec(readRoot("src/js/20-scenes.js")) || [])[1] || "";
  const out = {};
  for (const m of t.matchAll(/([A-Za-z0-9_]+)\s*:\s*"([A-Za-z0-9_]+)"/g)) out[m[1]] = m[2];
  return out;
}

/* ---------------- Companions ---------------- */
const compFiles = () => JSON.parse(readRoot("src/app.json")).js.filter(f => /^98-comp-/.test(f) && f !== "98-comp-acc.js" && !/^98-comp-sets/.test(f));
let compCache = null;
function companions(){
  const files = compFiles(), key = files.map(f => crypto.createHash("sha1").update(readRoot("src/js/" + f)).digest("hex")).join("");
  if (compCache && compCache.key === key) return compCache;
  const ctx = {console: {log(){}, warn(){}, error(){}}};
  vm.createContext(ctx);
  for (const f of files) vm.runInContext(readRoot("src/js/" + f).replace(/^var (COMP_DATA|COMP_KIT|COMP_EXTRA)\b/mg, "globalThis.$1"), ctx, {filename: f});
  const data = JSON.parse(JSON.stringify(ctx.COMP_DATA || [])), extra = JSON.parse(JSON.stringify(ctx.COMP_EXTRA || []));
  compCache = {key, files, data, extra};
  return compCache;
}
const ART = /<(?:path|circle|ellipse|rect|g|defs|polygon|polyline|line|svg|use|text|linearGradient|radialGradient)\b/;
// What the app keeps of a Pro companion: everything but its art and lines (its name, bio, face and where things sit on it). Its picture
// comes from stills/comp/<id>.webp until its theme's pack is here.
function stubOf(c){
  const strip = v => {
    if (typeof v === "string") return ART.test(v) ? undefined : v;
    if (Array.isArray(v)) return v.map(strip);
    if (v && typeof v === "object") { const o = {}; for (const [k, x] of Object.entries(v)) { const y = strip(x); if (y !== undefined) o[k] = y; } return o; }
    return v;
  };
  const o = strip(Object.assign({}, c, {parts: undefined, lines: undefined}));
  delete o.parts; delete o.lines;   // its own lines come in the pack too (until then it says the general ones)
  return Object.assign(o, {parts: {}, stub: true});
}
// The companions part of app.js (in place of src/js/98-comp-*.js): the free theme's companions whole, the Pro ones as stubs
function compBundle(){
  const C = companions(), pro = new Set(proThemes());
  const data = C.data.map(t => pro.has(t.theme) ? Object.assign({}, t, {companions: (t.companions || []).map(stubOf), stub: true}) : t);
  return "/* ===== module: 98-comp (made by scripts/theme-packs.js from src/js/98-comp-*.js: Pro companions' art is in their theme's pack) ===== */\n"
    + "var COMP_DATA = " + JSON.stringify(data) + ";\nvar COMP_EXTRA = " + JSON.stringify(C.extra) + ";\n\n";
}

/* ---------------- Which themes are Pro ---------------- */
// Every theme with a scene, companions or its own sound, except the free plain-colour ones (tier "free" in SKINS)
function freeSkins(){
  const t = readRoot("src/js/01-style-shop.js"), out = new Set(["plain"]);
  for (const m of t.matchAll(/\{id: "([a-z0-9-]+)", name: "[^"]*", tier: "free"/g)) out.add(m[1]);
  return out;
}
function hiddenThemes(){
  const t = (/const HIDDEN_THEMES = \[([\s\S]*?)\];/.exec(readRoot("src/js/20-scenes-visible.js")) || [])[1] || "";
  return [...t.matchAll(/"([a-z0-9-]+)"/g)].map(m => m[1]);
}
// Founder and Early Supporter themes: who each one's pack is for (the theme-pack function gives them to those members only)
function exclusiveThemes(){
  const f = path.join(ROOT, "src/js/20-scenes-maj-founders.js");
  const t = fs.existsSync(f) ? (/const FOUNDER_EXCLUSIVE = \{([^}]*)\}/.exec(fs.readFileSync(f, "utf8")) || [])[1] || "" : "";
  return Object.fromEntries([...t.matchAll(/([a-z0-9-]+): "(founder|early)"/g)].map(m => [m[1], m[2]]));
}
function themeSounds(){ const d = path.join(SOUNDS, "theme"); return fs.existsSync(d) ? fs.readdirSync(d).filter(f => /\.mp3$/.test(f)).map(f => f.slice(0, -4)) : []; }
function proThemes(){
  const free = freeSkins(), al = aliases(), L = splitLib();
  const ids = new Set(L.ids.concat(Object.keys(al), companions().data.map(t => t.theme), themeSounds()));
  // an alias's target drawn only under its alias (lavender: a free plain colour, its scene is Lavender Fields') isn't a pack of its own
  Object.values(al).forEach(t => { if (free.has(t)) ids.delete(t); });
  return [...ids].filter(id => !free.has(id)).sort();
}

/* ---------------- The packs ---------------- */
const REG = (id, body) => `(function(){var R=self.SBPACK_REG;if(typeof R==="function")R(${JSON.stringify(id)},function(){\n${body}\n});})();\n`;
function packOf(id){
  const al = aliases(), L = splitLib(), sc = al[id] || id, p = {v: PACK_V, id};
  if (L.ids.includes(sc)) p.js = REG(id, sceneBody(sc, L));
  const comp = companions().data.find(t => t.theme === id);
  if (comp) p.comp = comp;
  const snd = path.join(SOUNDS, "theme", id + ".mp3");
  if (fs.existsSync(snd)) p.files = {["theme/" + id + ".mp3"]: fs.readFileSync(snd).toString("base64")};
  return p;
}
function sfxPack(){
  const d = path.join(SOUNDS, "ev"), files = {};
  if (fs.existsSync(d)) fs.readdirSync(d).filter(f => /\.mp3$/.test(f)).sort().forEach(f => { files["ev/" + f] = fs.readFileSync(path.join(d, f)).toString("base64"); });
  return {v: PACK_V, id: "sfx", files};
}
// One pack's file and fingerprints: sha (hex, of the whole file) and js (base64, of its script, as the CSP names it)
function seal(p){
  const text = JSON.stringify(p);
  return {id: p.id, text, sha: sha256(text).toString("hex"), js: p.js ? sha256(p.js).toString("base64") : "", bytes: Buffer.byteLength(text)};
}
let allCache = null;
function all(){
  const key = [splitLib().text.length, companions().key, themeSounds().join(","), aliases(), freeSkins().size].join("|");
  if (allCache && allCache.key === key) return allCache.packs;
  const packs = proThemes().map(id => seal(packOf(id))).concat([seal(sfxPack())]);
  allCache = {key, packs};
  return packs;
}
function manifest(){
  const hidden = new Set(hiddenThemes()), ex = exclusiveThemes();
  const packs = {};
  all().forEach(p => { packs[p.id] = Object.assign({sha: p.sha, js: p.js, bytes: p.bytes, hidden: hidden.has(p.id)}, ex[p.id] ? {exclusive: ex[p.id]} : {}); });
  return {v: PACK_V, packs};
}
// For index.html's start-up script (/*SCENE-IDS*/"..."): "id.sha.js" for each pack
const manifestString = () => all().map(p => `${p.id}.${p.sha}.${p.js}`).join(" ");
// Writes theme-packs/<id>/<sha>.json and theme-packs/manifest.json (old files stay: an app not yet updated still asks for them)
function build(out = OUT){
  fs.mkdirSync(out, {recursive: true});
  const wrote = [];
  for (const p of all()) {
    const f = path.join(out, p.id, p.sha + ".json");
    if (!fs.existsSync(f)) { fs.mkdirSync(path.dirname(f), {recursive: true}); fs.writeFileSync(f, p.text); wrote.push(p.id); }
  }
  fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify(manifest(), null, 1));
  return wrote;
}

/* ---------------- The website's showcase (public on purpose) ---------------- */
// website/assets/scenes-lib.js: only the showcased themes' scenes, as one library (const SCN20 = ...), like the app's used to be
function showcaseLib(){
  const L = splitLib();
  const parts = SHOWCASE.map(id => `(function(){\n${sceneBody(id, L)}\n})()`);
  return "/* Studyboard scenes for the website's showcased themes only (" + SHOWCASE.join(", ") + "). Made by scripts/theme-packs.js --website. */\n"
    + "const SCN20 = (function () {\nvar libs = [" + parts.join(",\n") + "];\n"
    + "var SCENES = {}, ENGINES = {}, UIC = {}, owner = {};\n"
    + "libs.forEach(function (l, i) { var id = " + JSON.stringify(SHOWCASE) + "[i]; SCENES[id] = l.SCENES[id]; if (l.ENGINES[id]) ENGINES[id] = l.ENGINES[id]; if (l.UIC[id]) UIC[id] = l.UIC[id]; owner[id] = l; });\n"
    + "return {SCENES: SCENES, ENGINES: ENGINES, UIC: UIC, setAnim: function (a) { libs.forEach(function (l) { l.setAnim(a); }); }, setScale: function (s) { libs.forEach(function (l) { l.setScale(s); }); },\n"
    + "  buildScene: function (t) { return owner[t].buildScene.apply(null, arguments); }, buildSceneAt: function (t) { return owner[t].buildSceneAt.apply(null, arguments); }};\n})();\n";
}
// website/assets/companions-data.js: only the companions the home page shows (data-comp="..." in website/index.html), and the free ones
function showcaseComps(){
  const C = companions(), keep = new Set(["plain"].concat(SHOWCASE));
  const shown = new Set([...readRoot("website/index.html").matchAll(/data-comp="([a-z0-9-]+)"/g)].map(m => m[1]));
  const data = C.data.filter(t => keep.has(t.theme)).map(t => t.theme === "plain" ? t : Object.assign({}, t, {companions: (t.companions || []).filter(c => shown.has(c.id))}));
  return "/* Studyboard companion art for the companions the website shows only. Made by scripts/theme-packs.js --website. */\n"
    + "var COMP_DATA = " + JSON.stringify(data) + ";\nvar COMP_EXTRA = [];\n";
}

module.exports = {splitLib, sceneBody, aliases, companions, compBundle, stubOf, proThemes, hiddenThemes, exclusiveThemes, freeSkins, packOf, sfxPack, seal, all, manifest, manifestString, build, showcaseLib, showcaseComps, SHOWCASE, OUT, SOUNDS, LIB};

if (require.main === module) {
  const a = process.argv.slice(2);
  if (a.includes("--website")) {
    fs.writeFileSync(path.join(ROOT, "website", "assets", "scenes-lib.js"), showcaseLib());
    fs.writeFileSync(path.join(ROOT, "website", "assets", "companions-data.js"), showcaseComps());
    console.log("theme-packs: wrote website/assets/scenes-lib.js and companions-data.js (" + SHOWCASE.length + " showcased themes)");
  } else {
    const wrote = build(), m = manifest(), n = Object.keys(m.packs).length, mb = Object.values(m.packs).reduce((s, p) => s + p.bytes, 0) / 1048576;
    console.log(`theme-packs: ${n} packs (${mb.toFixed(1)} MB) in theme-packs/` + (wrote.length ? `, ${wrote.length} new` : ", none new") + ". Upload them with: node scripts/upload-theme-packs.mjs");
  }
}
