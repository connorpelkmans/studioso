// node tests/theme-packs-bundle.test.js
// Pro content ships as server packs (THEME-PACKS.md): the app the students download (bundle/, index.html, sounds/, and the
// desktop and phone copies made from them) carries no Pro scene, no Pro companion's art and no Pro sound; every pack is listed
// by its SHA-256 in index.html, and the page's Content-Security-Policy (and the desktop app's) lets exactly those scripts run.
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto"), assert = require("assert");
const root = path.join(__dirname, "..");
const TP = require("../scripts/theme-packs"), AF = require("../scripts/app-files"), CSP = require("../scripts/csp");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const sha = (t, enc = "hex") => crypto.createHash("sha256").update(t).digest(enc);

// the packs as this source makes them (written to theme-packs/), and the bundle built from the same source
TP.build(); AF.build();
const app = read("bundle/app.js"), scenesJs = read("bundle/scenes.js"), html = read("index.html");
const shipped = app + scenesJs;
const M = TP.manifest(), ids = Object.keys(M.packs), pro = TP.proThemes();
const packOf = id => JSON.parse(fs.readFileSync(path.join(root, "theme-packs", id, M.packs[id].sha + ".json"), "utf8"));

/* ---- Scenes ---- */
// the Founder and Early Supporter scenes in the library are the ones pack-src/founder-scenes/ makes
ok((() => { try { require("child_process").execFileSync(process.execPath, [path.join(root, "scripts/founder-scenes.js"), "--check"], {stdio: "pipe"}); return true; } catch (e) { return false; } })(), "the Founder and Early Supporter scenes are up to date (node scripts/founder-scenes.js)");
ok(!/SCN20_LIB|function buildSceneAt|function buildScene\b/.test(shipped), "no scene library in bundle/app.js or bundle/scenes.js");
ok(scenesJs.length < 2000, `bundle/scenes.js is a stub (${scenesJs.length} bytes)`);
ok(!AF.manifest().js.includes("20-scenes-lib.js") && !Object.values(AF.manifest().lazy || {}).flat().includes("20-scenes-lib.js"), "src/app.json doesn't put the scene library in the app");
let probes = 0, leaks = [];
for (const id of ids) {
  const js = packOf(id).js || ""; if (!js) continue;
  // pieces of every pack's own code (60 characters each, every 1500): none is in the app (but the usual seeded random number
  // generator, Math.imul, which the app has for its own use too, nor the textbook heart curve, 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t), which the app's
  // confetti uses, nor a piece that is only SVG attribute names and words, with no
  // numbers or shapes in it, like stroke-linecap="round" stroke-linejoin="round", or a gradient's x1="0" y1="0" x2="0" y2="1", or an opacity=".9" or stroke-width="2.6", which any drawing has)
  for (let i = 200; i + 60 < js.length - 200; i += 1500) { const piece = js.slice(i, i + 60); if (/[A-Za-z]{4}/.test(piece) && piece.trim().length > 40 && !/Math\.imul|5 \* Math\.cos\(2 \* t\) - 2/.test(piece) && !/^[A-Za-z\-=\\" <>/.0-2]+$/.test(piece.replace(/opacity=[\\"]*\.?\d+/g, "opacity=").replace(/stroke-width=[\\"]*[\d.]+/g, "stroke-width="))) { probes++; if (shipped.includes(piece)) leaks.push(id + ": " + piece.slice(0, 40)); } }
}
if (process.env.SHOW) console.log(leaks.join("\n"));
ok(probes > 500 && leaks.length === 0, `no piece of any Pro scene's code is in the app (${probes} pieces checked)${leaks.length ? ": " + leaks.slice(0, 3).join(" | ") : ""}`);
for (const id of pro) ok(!new RegExp(`\\b(SCENES|ENGINES|UIC)\\.${id}\\s*=|\\b(SCENES|ENGINES|UIC)\\[["']${id}["']\\]\\s*=`).test(shipped), `no scene of ${id} in the app`);

/* ---- Companions ---- */
const C = TP.companions(), proSet = new Set(pro);
const art = v => typeof v === "string" ? v : v && typeof v.svg === "string" ? v.svg : "";
let proParts = 0, proLeak = [], freeParts = 0, freeMissing = [];
for (const t of C.data) for (const c of t.companions || []) for (const v of Object.values(c.parts || {})) {
  const s = art(v); if (s.length < 60) continue;
  const piece = JSON.stringify(s).slice(1, 81);
  if (proSet.has(t.theme)) { proParts++; if (app.includes(piece)) proLeak.push(c.id); }
  else { freeParts++; if (!app.includes(piece)) freeMissing.push(c.id); }
}
ok(proParts > 500 && proLeak.length === 0, `no Pro companion's art is in the app (${proParts} drawings checked)${proLeak.length ? ": " + [...new Set(proLeak)].slice(0, 5).join(", ") : ""}`);
ok(freeParts > 10 && freeMissing.length === 0, `the free companions' art is (${freeParts} drawings)`);
const bundled = (() => { const i = app.indexOf("var COMP_DATA = "), j = app.indexOf(";\nvar COMP_EXTRA", i); return JSON.parse(app.slice(i + 16, j)); })();
ok(bundled.filter(t => proSet.has(t.theme)).every(t => t.stub && t.companions.every(c => c.stub && !Object.keys(c.parts).length && !c.lines)), "Pro companions are in the app only as names and places (no art, no lines)");
ok(bundled.filter(t => proSet.has(t.theme)).every(t => { const p = packOf(t.theme); return p.comp && p.comp.companions.length === t.companions.length; }), "and each one's art is in its theme's pack");
ok(!/COMP_KIT/.test(app), "the companion drawing kit stays in the source (the packs carry what it drew)");
const stillsC = fs.readdirSync(path.join(root, "stills", "comp"));
ok(bundled.filter(t => proSet.has(t.theme)).every(t => t.companions.every(c => stillsC.includes(c.id + ".webp"))), "each Pro companion has its still picture (stills/comp/)");

/* ---- Sounds ---- */
ok(!fs.existsSync(path.join(root, "sounds", "theme")) && !fs.existsSync(path.join(root, "sounds", "ev")), "sounds/ has no theme or animation sounds");
const proMp3 = new Set(); for (const d of ["theme", "ev"]) for (const f of fs.readdirSync(path.join(TP.SOUNDS, d))) proMp3.add(sha(fs.readFileSync(path.join(TP.SOUNDS, d, f))));
const shippedMp3 = fs.readdirSync(path.join(root, "sounds")).filter(f => /\.mp3$/.test(f));
ok(proMp3.size > 150 && shippedMp3.every(f => !proMp3.has(sha(fs.readFileSync(path.join(root, "sounds", f))))), `none of the ${proMp3.size} Pro sounds is in sounds/ under another name`);
ok(Object.keys(packOf("sfx").files).filter(f => /^ev\//.test(f)).length === fs.readdirSync(path.join(TP.SOUNDS, "ev")).length, "the animation sounds are all in the sfx pack");

/* ---- The packs and the app agree ---- */
ok(ids.length === pro.length + 1 && pro.every(id => M.packs[id]), `one pack for each of the ${pro.length} Pro themes, and the sounds pack`);
ok(ids.every(id => sha(fs.readFileSync(path.join(root, "theme-packs", id, M.packs[id].sha + ".json"))) === M.packs[id].sha), "each pack's file has the SHA-256 the manifest says");
ok(ids.every(id => { const js = packOf(id).js; return js ? sha(js, "base64") === M.packs[id].js : !M.packs[id].js; }), "and each script's hash is the one the page's policy allows");
const listed = (/\/\*SCENE-IDS\*\/"([^"]*)"/.exec(html) || [])[1] || "";
ok(listed === TP.manifestString(), "index.html lists every pack with its SHA-256 (node scripts/csp.js keeps it current)");
const hashes = CSP.packHashes(html);
ok(ids.filter(id => M.packs[id].js).every(id => hashes.includes(`'sha256-${M.packs[id].js}'`)), "the page's Content-Security-Policy lets each pack's script run, by its hash");
ok(!/unsafe-eval/.test(html), "and never 'unsafe-eval'");
ok(ids.every(id => (M.packs[id].hidden === true) === TP.hiddenThemes().includes(id)), "hidden themes are marked so in the manifest (the server checks them)");
ok(/packHashes\(html\)/.test(read("prepare.js")), "the desktop app's policy (prepare.js, csp-hashes.json) gets the same hashes");
ok(/copy\("stills"\)/.test(read("scripts/build-site.js")) && /"stills"/.test(read("prepare.js")), "the still pictures ship with the website, the desktop and phone apps");
ok(/^\/theme-packs\/$/m.test(read(".gitignore")), "theme-packs/ (made from the source) isn't committed");

/* ---- The website publishes only its showcase ---- */
const site = read("website/assets/scenes-lib.js"), siteC = read("website/assets/companions-data.js");
const outside = pro.filter(id => !TP.SHOWCASE.includes(id) && new RegExp(`\\bSCENES\\.${id}\\s*=`).test(site));
ok(outside.length === 0 && site.length < 1.5e6, `the website's scenes are only its ${TP.SHOWCASE.length} showcased themes (${(site.length / 1024).toFixed(0)} KB)`);
ok(!/"theme":"(?!plain|ocean|sunset|galaxy|forest|sakura|japan|italy|nursing|compsci)/.test(siteC) && siteC.length < 3e5, `and its companions only the ones it shows (${(siteC.length / 1024).toFixed(0)} KB)`);

console.log(`\ntheme-packs-bundle: ${n} checks passed`);
