// Google's product logos are shown exactly as Google made them: src/js/01-g-icons.js must be what scripts/gen-g-icons.js makes from
// vendor/google-product-logos/, and each data: URI must decode to the file byte for byte
"use strict";
const fs = require("fs"), path = require("path"), assert = require("assert"), cp = require("child_process");
const root = path.join(__dirname, ".."), dir = path.join(root, "vendor", "google-product-logos"), gen = path.join(root, "src", "js", "01-g-icons.js");
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
const src = fs.readFileSync(gen, "utf8");
const G_ICON = new Function(src + ";return G_ICON;")();
const FILES = {docs: "docs_2020q4_192px.svg"};
for (const [k, f] of Object.entries(FILES)) {
  const uri = G_ICON[k], file = fs.readFileSync(path.join(dir, f));
  ok(uri.startsWith("data:image/svg+xml;base64,"), `${k}: a data URI`);
  ok(Buffer.from(uri.split(",")[1], "base64").equals(file), `${k}: byte for byte Google's file`);
  ok(!/<script|on\w+=|href=/i.test(file.toString()), `${k}: the file has no scripts or links`);
}
ok(fs.existsSync(path.join(dir, "README.md")), "the README is kept with the logos");
const before = src; cp.execFileSync(process.execPath, [path.join(root, "scripts", "gen-g-icons.js")], {stdio: "ignore"});
ok(fs.readFileSync(gen, "utf8") === before, "src/js/01-g-icons.js is current: run node scripts/gen-g-icons.js");
console.log(`g-icons.test: ${n} checks passed`);
