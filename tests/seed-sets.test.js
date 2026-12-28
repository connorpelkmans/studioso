// Studyboard's own sample sets (seed-sets/*.json -> supabase-seed-sets*.sql)
const fs = require("fs"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, ".."), G = require("../scripts/gen-seed-sets.js");
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
const sets = G.load();
if (!sets.length) { console.log("seed-sets.test: no sets yet"); process.exit(0); }
const schools = fs.readdirSync(root).filter(f => /^supabase-schools.*\.sql$/.test(f)).map(f => fs.readFileSync(path.join(root, f), "utf8")).join("\n");
for (const s of sets) {
  ok(schools.includes(`'${s.school}'`), `${s.id}: ${s.school} is in the school list`);
  ok(s.cards.length >= 15 && s.cards.length <= 60, `${s.id}: 15 to 60 cards (${s.cards.length})`);
  ok(/^https?:\/\//.test(s.src), `${s.id}: has the official page it was based on`);
  ok(!/quizlet|coursehero|studocu|chegg|brainscape|cram\.com|scribd|slideshare|docsity|oneclass|knowt|studylib|pdfcoffee|testbank/i.test(s.src), `${s.id}: based on an official school page, never a study-sharing site (${s.src})`);
  ok(!/\bactual exam\b|\breal exam\b|leaked|answer key/i.test(s.name + " " + s.cards.map(c => c.front + " " + c.back).join(" ")), `${s.id}: never claims to be a real exam`);
  ok(!/<\/?(b|i|p|br|div|span|script|style|a|img|strong|em|ul|ol|li|h[1-6]|table|iframe)\b[^>]*>/i.test(s.cards.map(c => c.front + " " + c.back).join(" ")), `${s.id}: plain text only, no HTML`);
  ok(s.look && G.COLORS.includes(s.look.color) && G.ICONS.includes(s.look.icon), `${s.id}: published with one of the app's colours and icons`);
}
// Several sets for one course: every set and card id is its own, and topic sets stay out of the first files
ok(new Set(sets.map(s => s.id)).size === sets.length, "every set has its own id");
const topics = sets.filter(s => s.topic), perCourse = {};
topics.forEach(s => { const k = s.school + " " + s.code; (perCourse[k] = perCourse[k] || []).push(s); });
for (const [k, list] of Object.entries(perCourse)) {
  const ids = [...list, ...sets.filter(s => !s.topic && s.school + " " + s.code === k)].flatMap(s => s.cards.map(c => c.id));
  ok(new Set(ids).size === ids.length, `${k}: card ids are not shared between its sets`);
  const fronts = list.flatMap(s => s.cards.map(c => c.front.toLowerCase()));
  ok(new Set(fronts).size === fronts.length, `${k}: no question is repeated across its topic sets`);
  ok(new Set(list.map(s => s.name)).size === list.length && list.every(s => s.name.startsWith(s.code)), `${k}: each topic set has its own name, starting with the course code`);
}
const {files} = G.build();
ok(files.every(([f, t]) => /-topics/.test(f) ? topics.length && !/seed:[a-z-]+:[a-z0-9-]+'/.test(t) : !topics.some(s => t.includes(`'${s.id}'`))), "topic sets and first sets are in separate files");
for (const [f, t] of files) ok(fs.existsSync(path.join(root, f)) && fs.readFileSync(path.join(root, f), "utf8") === t, `${f} is up to date (run node scripts/gen-seed-sets.js)`);
console.log(`seed-sets.test: ${n} checks passed (${sets.length} sets)`);
