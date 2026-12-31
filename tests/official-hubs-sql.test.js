// node tests/official-hubs-sql.test.js
// Official Course Hubs (supabase-official-hubs.sql) on a real local Postgres, with the real groups, usernames, sharing and
// classmates files loaded first, so their triggers and rules apply.
// Needs psql and a Postgres server it can create databases on (PGHOST / PGPORT / PGUSER); without PGHOST set, the SQL part skips.
const {execFileSync} = require("child_process"), path = require("path"), fs = require("fs"), assert = require("assert");
const root = path.join(__dirname, "..");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); console.log("ok -", m); };
const SQL = fs.readFileSync(path.join(root, "supabase-official-hubs.sql"), "utf8");
ok(/revoke all on function public\.official_hub_make\([^)]*\), public\.official_hub_remove\([^)]*\) from public, anon, authenticated/.test(SQL), "making hubs and removing people can't be done through the app's connection");
if (!process.env.PGHOST) { console.log(`official-hubs-sql: ${n} checks passed; SQL part skipped (set PGHOST, PGPORT and PGUSER to a Postgres server to run it)`); process.exit(0); }

const DB = "sb_hubs_" + process.pid;
const run = (a, db) => execFileSync("psql", ["-X", "-q", "-tA", "-v", "ON_ERROR_STOP=1", "-d", db || DB].concat(a), {encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]}).trim();
const psql = (sql, db) => run(["-c", sql], db), file = f => run(["-f", path.join(root, f)]);
const as = (who, sql, role) => psql(`set role ${role || "authenticated"}; select '>' || set_config('request.jwt.claim.sub', '${who || ""}', false); ${sql}`).split("\n").slice(1).join("\n").trim();
const err = fn => { try { fn(); return ""; } catch (e) { return String(e.stderr || e.message); } };
const id = c => `00000000-0000-4000-8000-0000000000${c}`;
const OWN = id("50"), A = id("a1"), B = id("b1"), T = id("71"), U = id("75"), S = id("76");
const HUB = "ubc.ca/BIOL121", list = (who, role) => JSON.parse(as(who, "select coalesce(json_agg(x order by hub), '[]') from public.official_hubs_list() x", role));
const join = (who, hub) => as(who, `select public.official_hub_join('${hub || HUB}')`);
const members = band => psql(`select coalesce(string_agg(right(m.user_id::text, 2), ',' order by m.user_id), '') from public.group_members m join public.study_groups g on g.id = m.group_id where g.course_key = 'official:${HUB}' and g.course_band = '${band}'`);

psql(`drop database if exists ${DB}`, "postgres"); psql(`create database ${DB}`, "postgres");
try {
  file("tests/sql/supabase-stub.sql");
  psql(`drop table public.group_members; drop table public.share_saves; create schema if not exists extensions; grant usage on schema extensions to public;
    create extension if not exists pgcrypto with schema extensions; create publication supabase_realtime; alter table auth.users add raw_user_meta_data jsonb default '{}';
    alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant all on sequences to anon, authenticated;
    create table public.schools (key text primary key, name text, hosts text[], kind text, region text, country text, city text);`);
  ["groups", "moderation", "usernames"].forEach(f => file(`supabase-${f}.sql`));
  psql("alter table public.shared_decks add listed boolean default false, add hidden boolean default false, add course_key text default '', add school_key text default ''");
  file("supabase-classmates.sql");
  psql(`insert into auth.users (id, email) values ('${OWN}', 'own@x.com'), ('${A}', 'a@x.com'), ('${B}', 'b@x.com'), ('${T}', 't@x.com'), ('${U}', 'u@x.com'), ('${S}', 's@x.com');
    insert into public.study_profiles (user_id, display_name, birth_date) values ('${A}', 'Ana', '2005-01-01'), ('${B}', 'Ben', '2004-01-01'), ('${T}', 'Tia', current_date - interval '17 years'), ('${U}', 'Uma', null), ('${S}', 'Sam', '2003-01-01')`);
  file("supabase-official-hubs.sql");
  eq(list(A), [], "no @studyboard account yet: it loads and makes nothing");
  psql(`insert into public.study_profiles (user_id, display_name, username, birth_date) values ('${OWN}', 'Studyboard', 'studyboard', '2000-01-01');
    insert into public.shared_decks (code, owner_id, deck_id, name, card_count, data, listed, course_key, school_key)
      select 'C' || c || i, '${OWN}', 'seed:ubc-ca:' || c || ':' || i, c || ' set ' || i, 2, jsonb_build_object('v', 1, 'name', c || ' set ' || i, 'cards', '[{"id":"a","front":"f","back":"b"}]'::jsonb), true, c, 'ubc.ca'
      from unnest(array['BIOL121', 'CHEM123', 'PSYC101']) c, generate_series(1, 7) i;
    insert into public.shared_decks (code, owner_id, deck_id, name, card_count, data, listed, course_key, school_key) values
      ('HID', '${OWN}', 'seed:x', 'Unlisted', 1, '{"cards":[]}', false, 'BIOL121', 'ubc.ca'), ('OTH', '${A}', 'seed:y', 'Someone else', 1, '{"cards":[]}', true, 'BIOL121', 'ubc.ca'), ('SCH', '${OWN}', 'seed:z', 'Other school', 1, '{"cards":[]}', true, 'BIOL121', 'sfu.ca')`);
  file("supabase-official-hubs.sql");
  const l = list(A);
  eq(l.map(h => [h.hub, h.sets, h.group_id, h.members]), [["ubc.ca/BIOL121", 7, null, null], ["ubc.ca/CHEM123", 7, null, null], ["ubc.ca/PSYC101", 7, null, null]], "three hubs, each with the 7 published sets and nobody else's; an empty hub's size isn't told");
  eq(l[0].origins, ["https://canvas.ubc.ca"], "with the school site its synced courses come from");
  eq(list("", "anon").length, 3, "signed out, the app can still offer them");
  eq(psql("select count(*) from public.study_groups where kind = 'course'"), "6", "one hub for each age group");
  eq(psql("select distinct author_name || '/' || right(user_id::text, 2) from public.group_items"), "Studyboard/50", "what's in them is by Studyboard");
  eq(psql("select tgenabled from pg_trigger where tgname = 'sbg_items_stamp'"), "O", "the author stamp is back on afterwards");
  psql("update public.shared_decks set name = 'BIOL121 renamed' where code = 'CBIOL1211'");
  file("supabase-official-hubs.sql");
  eq(psql("select count(*) || '/' || count(*) filter (where title = 'BIOL121 renamed') || '/' || count(*) filter (where kind = 'qa') from public.group_items"), "48/2/6", "run again: nothing doubles, and a changed set is updated");

  const g = join(A);
  ok(/^[0-9a-f-]{36}$/.test(g) && join(A, "UBC.CA/biol121") === g, "an adult joins by the hub's name (in any case), and joining twice is the same group");
  eq([members("adult"), members("teen")], ["a1", ""], "in the adult hub only; Studyboard isn't listed as a member");
  eq(list(A)[0].group_id, g, "the list then says they're in it");
  eq(as(A, `select count(*) from public.group_items where group_id = '${g}'`), "8", "a member reads the 7 sets and the question");
  eq(as(B, `select count(*) from public.group_items where group_id = '${g}'`), "0", "someone who hasn't joined can't");
  as(A, `insert into public.group_items (group_id, kind, title, data) values ('${g}', 'answer', 'x', '{}')`);
  eq(psql("select author_name from public.group_items where kind = 'answer'"), "Ana", "a member can answer, under their own name");
  ok(/permission denied/.test(err(() => as(A, "select * from public.official_hubs"))) && /permission denied/.test(err(() => as("", `select public.official_hub_join('${HUB}')`, "anon"))), "the table is closed, and signed-out people can't join");
  ok(/permission denied/.test(err(() => as(A, `select public.official_hub_remove('b@x.com', '${HUB}')`))), "members can't remove people");
  as(A, `delete from public.study_groups where id = '${g}'`); as(A, `update public.study_groups set name = 'mine' where id = '${g}'`);
  as(OWN, `delete from public.study_groups where id = '${g}'`);
  eq(psql(`select name || '/' || (deleted_at is null) from public.study_groups where id = '${g}'`), "BIOL 121 at UBC/true", "nobody can rename or delete a hub");

  const t = join(T);
  ok(t !== g && members("teen") === "71" && list(T)[0].group_id === t, "a 17-year-old joins the other hub");
  eq(as(T, `select count(*) from public.group_members where group_id = '${g}'`), "0", "and can't see who's in the adult one");
  ok(/SB_AGE_NEEDED/.test(err(() => join(U))), "no birthday: it asks for one");
  ok(/SB_NO_HUB/.test(err(() => join(A, "ubc.ca/MATH100"))), "a hub that doesn't exist says so");
  psql(`update public.study_profiles set birth_date = '2000-01-01' where user_id = '${T}'`);
  psql("select public.classmates_purge()");
  eq(members("teen"), "", "turned 18: the nightly tidy takes them out of the younger hub");
  join(T); eq(members("adult"), "71,a1", "and they can join the adult one");
  psql(`update public.study_profiles set birth_date = '2000-01-01' where user_id = '${U}'`);

  psql("update public.study_groups set created_at = now() - interval '9 days'; select public.classmates_purge()");
  eq(list(B).length, 3, "empty hubs survive the nightly tidy");
  eq(psql(`select public.official_hub_remove('b@x.com', '${HUB}')`), "They weren't in it. They can't join now.", "someone can be kept out ahead of time");
  ok(/removed/.test(err(() => join(B))), "and is refused");
  psql(`select public.official_hub_remove('t@x.com', '${HUB}')`);
  ok(members("adult") === "a1" && /removed/.test(err(() => join(T))), "someone removed can't rejoin");
  as(A, `delete from public.group_members where group_id = '${g}' and user_id = '${A}'`);
  ok(members("adult") === "" && join(A) === g, "someone who left can");
  psql(`insert into public.group_suspended (user_id) values ('${U}')`);
  ok(/reviewed/.test(err(() => join(U))), "a suspended account can't join");

  psql(`insert into auth.users (id, email) select ('00000000-0000-4000-9000-' || lpad(i::text, 12, '0'))::uuid, i || '@y.com' from generate_series(1, 299) i;
    insert into public.group_members (group_id, user_id, role, display_name) select '${g}', ('00000000-0000-4000-9000-' || lpad(i::text, 12, '0'))::uuid, 'member', 'M' from generate_series(1, 8) i`);
  eq(list(B)[0].members, null, "9 members: still not told");
  psql(`insert into public.group_members (group_id, user_id, role, display_name) select '${g}', ('00000000-0000-4000-9000-' || lpad(i::text, 12, '0'))::uuid, 'member', 'M' from generate_series(9, 299) i`);
  eq(list(B)[0].members, 300, "from 10 it is");
  ok(/full/.test(err(() => join(S))), "the 301st is told it's full");
  psql(`update public.official_hubs set live = false where hub = '${HUB}'`);
  ok(list(S).length === 2 && /SB_NO_HUB/.test(err(() => join(S))), "a hub that's switched off isn't offered or joined");
} finally { psql(`drop database if exists ${DB}`, "postgres"); }
console.log(`official-hubs-sql: ${n} checks passed`);
