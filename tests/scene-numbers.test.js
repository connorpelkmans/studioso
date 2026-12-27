// Every theme's scene draws with real numbers, on a computer, a phone and a very wide screen. A NaN or undefined in a path doesn't
// stop the page: the browser just leaves that part out, so a tree's shadow or a fish's whiskers can be missing without anyone noticing.
// Run: node tests/scene-numbers.test.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const src = fs.readFileSync(path.join(__dirname, "..", "src/js/20-scenes-lib.js"), "utf8"), at = src.indexOf("var SCN20_LIB = (function");
assert(at >= 0, "the scene library is where this test looks for it");
// just enough of a page for the library to load: nothing is painted here
const paint = new Proxy({}, {get: () => () => ({addColorStop() {}}), set: () => true});
const page = {document: {createElement: () => ({getContext: () => paint})}, Path2D: function () { return {addPath() {}}; }, performance: {now: () => 0}, devicePixelRatio: 1};
page.window = page.self = page;
vm.createContext(page); vm.runInContext(src.slice(at) + "\n;globalThis.lib = SCN20_LIB;", page);
const lib = page.lib, bad = [];
let n = 0;
for (const id of Object.keys(lib.SCENES)) {
  for (const [w, h, dark, still] of [[1280, 800, false, true], [390, 844, true, false], [390, 844, false, true], [3440, 1440, true, false]]) {
    const where = `${id} ${w}x${h} ${dark ? "dark" : "light"}`; n++;
    let s = ""; try { lib.setAnim(null); s = JSON.stringify(lib.buildSceneAt(id, dark, w, h, still)); } catch (e) { bad.push(`${where}: ${e.message}`); continue; }
    for (const word of ["NaN", "undefined", "Infinity", "[object"]) { const i = s.indexOf(word); if (i >= 0) bad.push(`${where}: ${word} in ${s.slice(Math.max(0, i - 80), i + 30)}`); }
  }
}
assert(n > 400, "there are scenes to look at");
assert.deepStrictEqual(bad, [], "every number in every scene is a number:\n" + bad.join("\n"));
console.log(`scene-numbers: ${n} pictures, all drawn with real numbers`);
