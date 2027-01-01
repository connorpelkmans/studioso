// node tests/stats-hide-sql.test.js
// supabase-stats-hide.sql repeats parts of supabase-launch.sql and supabase-stats-more.sql: they must stay the same text
const fs = require("fs"), path = require("path"), assert = require("assert");
const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8"), hide = read("supabase-stats-hide.sql"), src = read("supabase-launch.sql") + "\n" + read("supabase-stats-more.sql");
const fns = s => new Map([...s.matchAll(/create or replace function public\.(\w+)\([\s\S]*?\$\$[\s\S]*?\$\$/g)].map(m => [m[1], m[0]]));
const a = fns(hide), b = fns(src);
assert(a.size === 12, "12 functions: " + a.size); for (const [k, v] of a) assert(b.get(k) === v, k + " differs from the file it comes from: copy it over");
for (const [k, v] of b) if (/studyboard_stats_hidden|stats_hide/.test(v)) assert(a.has(k), k + " leaves accounts out but isn't in supabase-stats-hide.sql");
const table = hide.match(/create table if not exists public\.studyboard_stats_hide[\s\S]*?;/)[0]; assert(src.includes(table), "the table is the same");
assert(!/@[a-z]+\.(com|ca)|[0-9a-f]{8}-[0-9a-f]{4}-/i.test(hide), "no one's email or account id is in it");
const wf = read(".github/workflows/deploy-supabase-sql.yml"); assert(wf.indexOf("supabase-stats-hide.sql") > 0 && wf.indexOf("supabase-stats-hide.sql") < wf.indexOf("supabase-holiday-stats.sql"), "put in before the files that need it");
console.log("stats-hide-sql: ok");
