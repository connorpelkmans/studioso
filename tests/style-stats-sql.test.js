// node tests/style-stats-sql.test.js: supabase-style-stats.sql (how many accounts use each theme and companion) on a
// throwaway Postgres, after supabase-launch.sql (skipped when Postgres isn't installed).
const fs = require("fs"), os = require("os"), path = require("path"), assert = require("assert"), {execFileSync, spawn} = require("child_process");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); console.log("ok -", m); };
const BIN = ["/usr/lib/postgresql/17/bin", "/usr/lib/postgresql/16/bin", "/usr/lib/postgresql/15/bin"].find(d => fs.existsSync(path.join(d, "initdb")));
if (!BIN) { console.log("stats-more-sql: Postgres isn't installed here; skipped"); process.exit(0); }
const root = process.getuid && process.getuid() === 0, as = root ? ["runuser", "-u", "postgres", "--"] : [];
const run = (cmd, args) => execFileSync(as.length ? as[0] : cmd, as.length ? as.slice(1).concat([cmd], args) : args, {encoding: "utf8", stdio: ["pipe", "pipe", "pipe"]});
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sb-style-pg-"));
if (root) execFileSync("chown", ["-R", "postgres", dir]);
const port = String(55100 + Math.floor(Math.random() * 90));
run(path.join(BIN, "initdb"), ["-D", path.join(dir, "data"), "-A", "trust", "-U", "postgres"]);
const pg = spawn(as.length ? as[0] : path.join(BIN, "postgres"), (as.length ? as.slice(1).concat([path.join(BIN, "postgres")]) : []).concat(["-D", path.join(dir, "data"), "-k", dir, "-p", port, "-c", "listen_addresses=", "-c", "timezone=UTC"]), {stdio: "ignore"});
const sql = (q, f) => run("psql", ["-X", "-h", dir, "-p", port, "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-At", "-q"].concat(f ? ["-f", f] : ["-c", q])).trim();
const file = f => { const c = path.join(dir, path.basename(f)); fs.copyFileSync(path.join(__dirname, "..", f), c); if (root) execFileSync("chown", ["postgres", c]); return sql("", c); };
const asUser = (uid, q) => sql(`begin; set local role authenticated; set local request.jwt.claims = '{"role":"authenticated","sub":"${uid}"}'; set local request.jwt.claim.sub = '${uid}'; ${q}; commit;`);
const denied = f => { try { f(); return false; } catch (e) { return /permission denied|not allowed/.test(String(e.stderr)); } };
const id = k => `00000000-0000-4000-8000-0000000000${String(k).padStart(2, "0")}`;
(async () => {
  try {
    for (let i = 0; i < 100; i++) { try { sql("select 1"); break; } catch (e) { await new Promise(r => setTimeout(r, 100)); } }
    file("tests/sql/supabase-stub.sql");
    sql(`grant usage on schema public, auth to authenticated; create table auth.identities (user_id uuid, provider text);
      create table public.studyboard_entitlements (user_id uuid primary key, plan text not null default 'free', pro_until timestamptz, trial_until timestamptz, source text, will_renew boolean not null default true,
        grant_until timestamptz, grant_lifetime boolean not null default false, promo_until timestamptz, promo_lifetime boolean not null default false, ai_included boolean not null default true, term text);
      create table public.studyboard_usage (user_id uuid primary key, data_bytes bigint default 0, file_bytes bigint default 0, backup_bytes bigint default 0);
      create table public.studyboard_devices (user_id uuid, device_id text); create table public.friendships (a uuid, b uuid, accepted_at timestamptz)`);
    file("supabase-launch.sql"); file("supabase-style-stats.sql"); file("supabase-style-stats.sql"); ok(true, "loads, and again over itself");
    sql(`insert into auth.users (id, email, email_confirmed_at, created_at) values ${[1, 2, 3, 4, 5, 6].map(k => `('${id(k)}', 'u${k}@example.com', now(), now())`).join(", ")};
      insert into public.studyboard_config (key, value) values ('stats_viewers', '["u1@example.com"]');
      insert into public.studyboard_entitlements (user_id, plan) values ('${id(2)}', 'lifetime')`);
    const save = (k, s, days) => sql(`insert into public.items (user_id, kind, id, data) values ('${id(k)}', 'meta', 'planner', '${JSON.stringify({settings: s})}'); update public.items set updated_at = now() - interval '${days || 0} days' where user_id = '${id(k)}'`);
    const J = q => JSON.parse(asUser(id(1), q).split("\n").pop());
    save(1, {style: {skin: "ocean"}, comp: {on: true, pick: {ocean: 2, plain: 1}}});
    save(2, {style: {skin: "ocean"}, comp: {pick: {plain: 4}}});
    save(3, {style: {skin: "ph-abc123"}, comp: {on: false, pick: {"ph-abc123": 1}}});
    save(4, {comp: {pick: "text"}}, 90);
    save(5, {style: {skin: "sky"}, comp: {pick: {plain: 1, "BAD KEY": 1, candy: "<b>"}}});
    save(6, {style: {skin: "<script>"}}, 90);
    const s = J("select public.studyboard_style_stats()"), T = Object.fromEntries(s.themes.map(t => [t.skin, t]));
    eq([s.accounts, s.active, s.off], [6, 4, 1], "accounts, active in 30 days, companion off");
    eq(T.ocean, {skin: "ocean", n: 2, active: 2, paying: 1, chose: 2}, "a theme: accounts, active, on Pro");
    eq(Object.keys(T).sort(), ["classic", "ocean", "photo", "sky"], "photo themes are one line, never named; no theme or one that isn't right counts as classic");
    eq([T.classic.n, T.classic.active], [2, 0], "someone away for 90 days isn't active");
    const C = s.companions.map(c => [c.skin, c.own, c.plain, c.n].join()).sort();
    eq(C, ["classic,-1,-1,2", "ocean,-1,4,1", "ocean,2,-1,1", "sky,-1,1,1"], "companions by theme and place; one that's off isn't counted");
    eq(s.picked.map(p => [p.theme, p.slot, p.n].join()).sort(), ["ocean,2,1", "plain,1,2", "plain,4,1"], "picked in any theme; what isn't right is left out");
    sql(`insert into public.studyboard_stats_hide (user_id) values ('${id(1)}'), ('${id(3)}')`);
    const h = J("select public.studyboard_style_stats()"); eq([h.accounts, h.off, h.themes.find(t => t.skin === "ocean").n, h.themes.some(t => t.skin === "photo"), h.picked.length], [4, 0, 1, false, 2], "accounts left out of the stats aren't counted, and the owner can still open them");
    ok(!/abc123|example\.com|00000000-/.test(JSON.stringify(s)), "no photo theme's id, email or account in it");
    ok(denied(() => asUser(id(2), "select public.studyboard_style_stats()")), "someone not on the stats list is refused");
    ok(denied(() => sql("begin; set local role anon; select public.studyboard_style_stats(); commit;")), "nor anyone signed out");
  } catch (e) { console.error(e.stderr || e); process.exitCode = 1; }
  finally { try { run(path.join(BIN, "pg_ctl"), ["-D", path.join(dir, "data"), "-m", "immediate", "stop"]); } catch (e) {} pg.kill(); fs.rmSync(dir, {recursive: true, force: true}); }
})();
