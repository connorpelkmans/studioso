// node tests/look-swap.test.js
// Build Your Look is a true swap (supabase-credits-bundle.sql, studyboard_buy_bundle): a piece picked in the place of the
// theme's own is recorded on the theme's row (swapped) and sent to the app by studyboard_credits_me ('swaps'). Run on a real
// local Postgres: tests/sql/supabase-stub.sql stands in for Supabase, and supabase-credits.sql and supabase-credits-bundle.sql
// are loaded as they are. Needs psql and a Postgres server (PGHOST / PGPORT / PGUSER); without PGHOST set, it skips.
const {execFileSync} = require("child_process"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, "..");
if (!process.env.PGHOST) { console.log("look-swap: skipped (set PGHOST, PGPORT and PGUSER to a Postgres server to run it)"); process.exit(0); }
const DB = "sb_look_swap_" + process.pid;
const psql = (sql, db = DB) => execFileSync("psql", ["-X", "-q", "-tA", "-v", "ON_ERROR_STOP=1", "-d", db, "-c", sql], {encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]}).trim();
const file = f => execFileSync("psql", ["-X", "-q", "-v", "ON_ERROR_STOP=1", "-d", DB, "-f", path.join(root, f)], {encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); console.log("ok -", m); };

psql(`drop database if exists ${DB}`, "postgres"); psql(`create database ${DB}`, "postgres");
try {
  file("tests/sql/supabase-stub.sql");
  psql(`create or replace function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$; grant execute on function auth.jwt() to authenticated;`);
  psql(`create or replace function public.studyboard_plan_rate_hit(p_key text, p_max integer, p_window integer) returns boolean language sql as $$ select true $$;`);
  file("supabase-credits.sql"); file("supabase-credits-bundle.sql"); file("supabase-credits.sql"); file("supabase-credits-bundle.sql");
  ok(true, "supabase-credits.sql and supabase-credits-bundle.sql load, and load again over themselves");
  psql(`insert into public.studyboard_config (key, value) values ('item_purchases', 'true') on conflict (key) do update set value = 'true'`);
  const A = "00000000-0000-0000-0000-00000000000a";
  psql(`insert into auth.users (id, email, email_confirmed_at, created_at) values ('${A}', 'a@example.com', now(), now());
    insert into public.studyboard_credit_balances (user_id, balance) values ('${A}', 1000)`);
  const as = sql => JSON.parse(psql(`begin; set local role authenticated; set local request.jwt.claim.sub = '${A}'; select (${sql})::text; commit;`));
  const buy = (th, items) => as(`public.studyboard_buy_bundle('${th}', '${JSON.stringify(items)}'::jsonb)`);
  const me = () => as(`public.studyboard_credits_me()`);

  let r = buy("winter", [["card", "c1"], ["card", "c2"]]);
  eq(r.error, "bad_item", "two pieces of one kind are refused: a look swaps one piece of a kind");
  r = buy("winter", [["card", "c1"], ["pin", "p1"], ["cm", "law"], ["pin", "p2"]]);
  eq(r.error, "bad_item", "more than three pieces are refused");
  r = buy("winter", [["sticker", "s1"]]);
  eq(r.error, "bad_item", "only flashcard styles, pins and map styles can be swapped in");
  eq(me().balance, 1000, "nothing was charged for the refused looks");

  r = buy("winter", [["card", "c1"], ["cm", "law"]]);
  ok(r.ok === true && r.balance === 700 && r.cost === 300, "a look costs one Theme Collection: " + JSON.stringify(r));
  let m = me();
  eq(m.swaps, {winter: ["card", "cm"]}, "the kinds swapped are kept on the theme and sent to the app");
  eq(m.owned.map(x => x.join(":")).sort(), ["card:c1", "cm:law", "skin:winter"], "the theme and the two pieces picked are owned");
  eq(psql(`select string_agg(kind || ':' || credits || ':' || source, ',' order by kind) from public.studyboard_owned_items where user_id = '${A}'`), "card:0:bundle,cm:0:bundle,skin:300:credits", "the theme carries the price, the pieces picked none");

  r = buy("spring", []);
  ok(r.ok === true && r.balance === 400, "a look with nothing swapped is the whole Collection");
  eq(me().swaps, {winter: ["card", "cm"]}, "and has no swaps");
  eq(buy("winter", []).error, "own_theme", "a theme already owned can't be bought as a look again");

  // a look bought before this rule (no swapped column value) keeps the whole Collection
  psql(`insert into public.studyboard_owned_items (user_id, kind, item_id, credits, source) values ('${A}', 'skin', 'old', 300, 'credits')`);
  eq(me().swaps, {winter: ["card", "cm"]}, "a theme bought before the swap rule has no swaps");

  // a swapped-out piece can be bought on its own afterwards
  r = as(`public.studyboard_buy_item('card', 'tp-winter')`);
  ok(r.ok === true && r.balance === 300, "the theme's own flashcard style can still be bought on its own: " + JSON.stringify(r));
  console.log(`\nlook-swap: ${n} checks passed`);
} finally { try { psql(`drop database if exists ${DB}`, "postgres"); } catch (e) {} }
