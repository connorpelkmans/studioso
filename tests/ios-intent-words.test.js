// node tests/ios-intent-words.test.js
// App Store Connect rejects a build (ITMS-90626: Invalid Siri Support) when an App Intent's description or other text Siri shows
// names Apple's products: "App Intent description '...' cannot contain 'iphone'" (and 'apple'). This reads the Swift App Intents
// (ios-wrapper/native) and checks their titles, descriptions, parameters, short titles and Siri phrases for those words.
"use strict";
const fs = require("fs"), path = require("path"), assert = require("assert");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const dir = path.join(__dirname, "..", "ios-wrapper", "native");
const files = [];
const walk = d => { for (const f of fs.readdirSync(d, {withFileTypes: true})) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (f.name.endsWith(".swift")) files.push(p); } };
walk(dir);
const BANNED = /\b(apple|iphone|ipad|ipod|macos|watchos|ios)\b/i;
// the text Siri and Shortcuts show for an intent
const META = [
  /IntentDescription\(\s*"((?:[^"\\]|\\.)*)"/g,
  /static\s+(?:let|var)\s+title\s*:\s*LocalizedStringResource\s*=\s*"((?:[^"\\]|\\.)*)"/g,
  /@Parameter\([^)]*?\b(?:title|description)\s*:\s*"((?:[^"\\]|\\.)*)"/g,
  /shortTitle\s*:\s*"((?:[^"\\]|\\.)*)"/g,
  /TypeDisplayRepresentation\(\s*name\s*:\s*"((?:[^"\\]|\\.)*)"/g
];
let checked = 0; const bad = [];
for (const f of files) {
  const src = fs.readFileSync(f, "utf8"), rel = path.relative(dir, f);
  const texts = [];
  for (const re of META) for (const m of src.matchAll(re)) texts.push(m[1]);
  // Siri phrases: the string literals inside each AppShortcut's phrases: [ ... ]
  for (const m of src.matchAll(/phrases\s*:\s*\[([\s\S]*?)\]/g)) for (const s of m[1].matchAll(/"((?:[^"\\]|\\.)*)"/g)) texts.push(s[1]);
  for (const t of texts) { checked++; if (BANNED.test(t.replace(/\\\([^)]*\)/g, ""))) bad.push(rel + ": " + t); }
}
ok(checked > 20, `found the App Intents' text (${checked} strings in ${files.length} files)`);
ok(!bad.length, "no App Intent text names Apple's products (ITMS-90626)" + (bad.length ? ":\n  " + bad.join("\n  ") : ""));
console.log(`ios-intent-words.test.js: ${n} checks passed`);
