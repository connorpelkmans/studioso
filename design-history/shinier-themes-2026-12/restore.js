#!/usr/bin/env node
// Puts the shinier drawing of a theme back, or takes it off again. See README.md in this folder.
//   node design-history/shinier-themes-2026-12/restore.js                 lists the themes and what was toned down in each
//   node design-history/shinier-themes-2026-12/restore.js shiny brazil    the shinier Rio again (several ids are fine, or "all")
//   node design-history/shinier-themes-2026-12/restore.js calm brazil     the calmer Rio again
// It changes only the sources. Afterwards: node scripts/founder-scenes.js && node scripts/csp.js, then the theme packs and stills.
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", ".."), DIR = path.join(__dirname, "edits"), LIB = "src/js/20-scenes-lib.js";
const all = Object.fromEntries(fs.readdirSync(DIR).filter(f => f.endsWith(".json")).sort().map(f => { const j = JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")); return [j.id, j]; }));
const [mode, ...ids] = process.argv.slice(2);
if (!mode) { for (const j of Object.values(all)) console.log(`${j.id}: ${j.what}`); process.exit(0); }
const want = ids.includes("all") ? Object.keys(all) : ids;
if (!/^(shiny|calm)$/.test(mode) || !want.length || want.some(id => !all[id])) { console.error("restore: use \"shiny\" or \"calm\", then theme ids from this list, or \"all\":\n" + Object.keys(all).join(" ")); process.exit(1); }
let bad = 0;
for (const id of want) {
  const j = all[id], f = path.join(ROOT, j.file || LIB);
  let s = fs.readFileSync(f, "utf8"), ok = true;
  // each edit is [shinier text, calmer text]; the calmer texts are put back in the opposite order
  for (const [from, to] of mode === "calm" ? j.edits : j.edits.slice().reverse().map(e => [e[1], e[0]])) {
    if (s.split(from).length !== 2) { ok = false; console.error(`${id}: not changed. This part of the drawing is different now, so it has to be done by hand: ${from.slice(0, 120)}`); break; }
    s = s.replace(from, () => to);
  }
  if (ok) { fs.writeFileSync(f, s); console.log(`${id}: ${mode === "calm" ? "calmer" : "shinier"} (${j.edits.length} places)`); } else bad++;
}
process.exit(bad ? 1 : 0);
