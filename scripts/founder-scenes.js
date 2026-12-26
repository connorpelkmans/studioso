#!/usr/bin/env node
/* The Founder and Early Supporter themes' scenes (City of Gold, Dragon's Peak, Atlantis).

   They're drawn from pack-src/founder-scenes/*.js (one file per theme, plus kit.js) as finished SVG, then written into
   src/js/20-scenes-lib.js between the two markers below, so they ship only in their theme packs like every other Pro scene.
   Each scene carries the member's own number on a plaque: it's drawn with a placeholder (%NO%) that the scene fills in
   from SBEARLY.plaque(theme) when it's built. The plaque's label differs for a Founder (out of 10) and an Early Supporter
   (out of 100), so Dragon's Peak and Atlantis carry both; City of Gold is for Founders only.

   Each is drawn twice: the wide picture (1280 by 800) and, with {tall: true}, one of its own for phones and upright tablets
   (650 by 844 around x 195: a phone shows about x 0 to 390, so what matters stays inside that, between y 70 and y 750).

   Their motion is CSS (the .fza / .fz-* classes in src/css/20-scenes.css), not a canvas engine. So is their finish moment: a scene
   whose <svg> has data-fin="<seconds>" gets the class fz-fin for that long (20-scenes.js), which starts its .fz-f-* animations.

   node scripts/founder-scenes.js          writes the block (scripts/csp.js runs it first)
   node scripts/founder-scenes.js --check  fails if the block in the library isn't what the sources make */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), SRC = path.join(ROOT, "pack-src", "founder-scenes"), LIB = path.join(ROOT, "src", "js", "20-scenes-lib.js");
const A = "// ---- founder themes: made by scripts/founder-scenes.js from pack-src/founder-scenes (don't edit by hand) ----";
const B = "// ---- end of founder themes ----";

// who each theme is for: City of Gold only Founders; Dragon's Peak and Atlantis Founders and Early Supporters
const THEMES = [
  {id: "cityofgold", file: "cityofgold.js", kinds: ["founder"], sky: ["#F6E2B4", "#1A1430"]},
  {id: "dragonpeak", file: "dragonpeak.js", kinds: ["founder", "early"], sky: ["#F4DDE6", "#1C1A3A"]},
  {id: "atlantis", file: "atlantis.js", kinds: ["founder", "early"], sky: ["#9FDDEA", "#0B2A44"]}
];
const KIND = {founder: {kind: "FOUNDER", of: 10}, early: {kind: "EARLY SUPPORTER", of: 100}};

// the scene's own ids, classes and animation names get a prefix of their own, so nothing in the app can clash with them
function tidy(svg, id){
  const p = "fd" + id.slice(0, 3);
  return svg
    .replace(/ id="([^"]+)"/g, (_, x) => ` id="${p}-${x}"`)
    .replace(/url\(#([^)]+)\)/g, (_, x) => `url(#${p}-${x})`)
    .replace(/href="#([^"]+)"/g, (_, x) => `href="#${p}-${x}"`)
    .replace(/ class="([^"]*)"/g, (_, c) => ` class="${c.split(/\s+/).map(k => k === "sa" ? "fza" : k.replace(/^s-/, "fz-")).join(" ")}"`)
    // the outer <svg> fills the layer it sits in, cropped like a background picture
    .replace(/^<svg /, '<svg x="0" y="0" ')
    .replace(/\s+/g, " ");
}

function build(){
  const out = [A];
  THEMES.forEach(t => {
    const f = path.join(SRC, t.file);
    delete require.cache[require.resolve(f)]; delete require.cache[require.resolve(path.join(SRC, "kit.js"))];
    const draw = require(f), art = {};
    [["l", false, false], ["d", true, false], ["lt", false, true], ["dt", true, true]].forEach(([m, dk, tall]) => {
      const made = t.kinds.map(k => {
        const svg = tidy(draw(dk, {no: "%NO%", of: KIND[k].of, kind: KIND[k].kind, tall}), t.id);
        if (!svg.includes("%NO%")) throw new Error("founder-scenes: " + t.id + " has no plaque number");
        return svg;
      });
      // (a Founder's and an Early Supporter's picture differ only on the plaque: what they share is kept once)
      art[m] = split(made); t.kinds.forEach((k, i) => { if (art[m].a + art[m][k] + art[m].z !== made[i]) throw new Error("founder-scenes: " + t.id + " " + m + " doesn't join up"); });
      function split(v){
        if (v.length < 2) return {a: v[0], z: "", [t.kinds[0]]: ""};
        let a = 0, z = 0; const n = Math.min(v[0].length, v[1].length);
        while (a < n && v[0][a] === v[1][a]) a++;
        while (z < n - a && v[0][v[0].length - 1 - z] === v[1][v[1].length - 1 - z]) z++;
        const o = {a: v[0].slice(0, a), z: v[0].slice(v[0].length - z)};
        t.kinds.forEach((k, i) => { o[k] = v[i].slice(a, v[i].length - z); });
        return o;
      }
    });
    art.sky = t.sky;
    out.push("var fd_" + t.id + " = " + JSON.stringify(art) + ";");
  });
  out.push(
    "// the member's number for a theme, from 99-early.js (Founders show theirs out of 10, Early Supporters out of 100); an example until it's known",
    "function fd_scene(id, art, dk, W, H) {",
    "  var me = null; try { var E = typeof self !== 'undefined' ? self.SBEARLY : null; me = E && E.plaque ? E.plaque(id) : null; } catch (e) { me = null; }",
    // a phone, or a tablet held upright, gets the tall picture: always its full height (844), as much of its 650 width as the screen is wide
    "  var tall = W / H < 0.9, set = art[(dk ? 'd' : 'l') + (tall ? 't' : '')], kind = me && me.kind === 'early' && set.early != null ? 'early' : 'founder';",
    // (no member to show, as in the Style Shop's still pictures: the plaque is left blank, never someone else's number)
    "  var no = me && me.no ? String(me.no).replace(/[^0-9-]/g, '').slice(0, 3) : ''; if (/^[0-9]$/.test(no)) no = '0' + no;",
    "  var near = Lay(0), svg = (set.a + set[kind] + set.z).split('%NO%').join(no);",
    "  if (tall) { var w = Math.min(650, Math.round(844 * W / H)); svg = svg.replace(/viewBox=\"[^\"]*\"/, 'viewBox=\"' + (195 - w / 2) + ' 0 ' + w + ' 844\"'); }",
    "  near.raw = svg;",
    "  return {sky: art.sky[dk ? 1 : 0], far: Lay(0), mid: Lay(0), near: near};",
    "}");
  THEMES.forEach(t => out.push(`SCENES.${t.id} = function (W, H, dk, rnd) { return fd_scene('${t.id}', fd_${t.id}, dk, W, H); };`));
  // the scene's own colours for the app around it: spine top/bottom, surface, ink, muted, accent, button gradient x2, button text
  out.push(
    "UIC.cityofgold = {L: ['#C98E22', '#8E5C12', 'rgba(255,250,236,0.88)', '#2A1D06', '#6E5A32', '#C98E22', '#F2C14E', '#C98E22', '#3A2508'], D: ['#3A2A10', '#1A1208', 'rgba(30,22,10,0.82)', '#FFF6DE', '#D8C49A', '#F2C14E', '#FFE58A', '#D39A2C', '#2A1D06']};",
    "UIC.dragonpeak = {L: ['#D2463C', '#8E2A2A', 'rgba(255,248,246,0.88)', '#2A1418', '#6E5458', '#C8362E', '#E25A48', '#B8302A', '#FFFFFF'], D: ['#3A2440', '#1A1228', 'rgba(26,20,40,0.82)', '#F8EEF2', '#C8B4C8', '#7FE0B4', '#7FE0B4', '#3FB08C', '#0E2A22']};",
    "UIC.atlantis = {L: ['#1F9AAE', '#136A80', 'rgba(244,252,253,0.88)', '#0E2A34', '#4A6A74', '#1F8FA6', '#2BB6C8', '#1F8FA6', '#FFFFFF'], D: ['#123A54', '#08182A', 'rgba(10,30,46,0.82)', '#E6F8FB', '#9CC4CE', '#6FE0EE', '#6FE0EE', '#2BB6C8', '#06202A']};",
    B);
  return out.join("\n");
}

function main(quiet){
  const lib = fs.readFileSync(LIB, "utf8").replace(/\r\n/g, "\n"), block = build();
  const a = lib.indexOf(A), b = lib.indexOf(B);
  let next;
  if (a >= 0 && b > a) next = lib.slice(0, a) + block + lib.slice(b + B.length);
  else { const at = lib.indexOf("\nfunction buildSceneAt("); if (at < 0) throw new Error("founder-scenes: no buildSceneAt in " + LIB); next = lib.slice(0, at + 1) + block + "\n" + lib.slice(at + 1); }
  if (!quiet && process.argv.includes("--check")) {
    if (next !== lib) { console.error("founder-scenes: src/js/20-scenes-lib.js is out of date; run node scripts/founder-scenes.js"); process.exit(1); }
    return;
  }
  if (next === lib && quiet) return;
  if (next !== lib) fs.writeFileSync(LIB, next);
  console.log("founder-scenes: " + THEMES.map(t => t.id).join(", ") + " (" + Math.round(block.length / 1024) + " KB)");
}
if (require.main === module) main();
module.exports = {build, write: () => main(true), THEMES};
