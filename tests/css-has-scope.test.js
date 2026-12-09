// A :has() that matches on part of a class name ([class*="x"], [class^="x"], [class$="x"]) makes the browser treat every class
// change anywhere as one that could matter to it, and restyle the whole page each time: on a full planner that was 20 to 30 ms
// per change on a laptop (several times that on a school Chromebook), several times per redraw.
const fs = require("fs"), path = require("path"), assert = require("assert");
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
const root = path.join(__dirname, ".."), dir = d => fs.readdirSync(path.join(root, d)).filter(f => /\.(css|js)$/.test(f)).map(f => path.join(d, f));
const files = [...dir("src/css"), ...dir("src/js")], text = {};
for (const f of files) text[f] = fs.readFileSync(path.join(root, f), "utf8");
// the inside of every :has( ... )
function hasArgs(s){ const out = []; let i = 0; while ((i = s.indexOf(":has(", i)) >= 0) { let j = i + 5, d = 1; while (j < s.length && d) { if (s[j] === "(") d++; else if (s[j] === ")") d--; j++; } out.push({at: i, arg: s.slice(i + 5, j - 1)}); i = j; } return out; }
let seen = 0;
for (const f of files) for (const h of hasArgs(text[f])) {
  seen++;
  ok(!/\[class\s*[*^$|~]=/.test(h.arg), `${f}:${text[f].slice(0, h.at).split("\n").length}: :has(${h.arg.slice(0, 70)}) matches on part of a class name. Name the classes instead`);
}
ok(seen > 100, `found the app's :has() rules (${seen})`);
// The popup rows' arrow rule names every arrow class: one the app uses that the list lacks would get a second arrow
const pd = text["src/css/103-phone-design.css"], lists = [...pd.matchAll(/#dlg \.menu-list[^{]*:has\(input,select,[^{]*?:is\(([^)]*)\),> svg:last-child\)/g)].map(m => m[1].split(",").map(x => x.replace(/^\./, "")));
ok(lists.length === 2, `both arrow rules carry the list (${lists.length})`);
ok(lists[0].join() === lists[1].join(), "the two lists are the same");
const used = new Set();
for (const f of files) {
  const s = text[f];
  if (/\.css$/.test(f)) for (const m of s.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)) used.add(m[1]);
  else {
    for (const m of s.matchAll(/class(?:Name)?\s*=\s*\\?["'`]([^"'`]*)/g)) for (const t of m[1].split(/[\s${}?:"]+/)) used.add(t);
    for (const m of s.matchAll(/classList\.\w+\(([^)]*)\)/g)) for (const t of m[1].matchAll(/["'`]([\w-]+)["'`]/g)) used.add(t[1]);
  }
}
const want = [...used].filter(t => /^[A-Za-z_][\w-]*$/.test(t) && (/chev/.test(t) || /-go$/.test(t)) && !/^(echeveria|whichever)$/.test(t));
ok(want.length > 40, `found the arrow classes (${want.length})`);
const have = new Set(lists[0]);
for (const t of want) ok(have.has(t), `.${t} is missing from the popup rows' arrow lists in src/css/103-phone-design.css (both rules)`);
// the study card names itself, so its layout rules need no class search
ok(/class="flip flip-cs cs-\$\{cardStyleOf\(d\)\}/.test(text["src/js/01-flashcards.js"]), "the study card carries .flip-cs");
console.log(`css-has-scope: ${n} checks passed`);
