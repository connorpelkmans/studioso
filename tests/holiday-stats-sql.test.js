// node tests/holiday-stats-sql.test.js: supabase-holiday-stats.sql (who wore the free holiday themes and opened the holiday gifts) on a
// throwaway Postgres, after supabase-launch.sql (skipped when Postgres isn't installed).
const fs = require("fs"), os = require("os"), path = require("path"), assert = require("assert"), {execFileSync, spawn} = require("child_process");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); console.log("ok -", m); };
const BIN = ["/usr/lib/postgresql/17/bin", "/usr/lib/postgresql/16/bin", "/usr/lib/postgresql/15/bin"].find(d => fs.existsSync(path.join(d, "initdb")));
if (!BIN) { console.log("stats-more-sql: Postgres isn't installed here; skipped"); process.exit(0); }
const root = process.getuid && process.getuid() === 0, as = root ? ["runuser", "-u", "postgres", "--"] : [];
const run = (cmd, args) => execFileSync(as.length ? as[0] : cmd, as.length ? as.slice(1).concat([cmd], args) : args, {encoding: "utf8", stdio: ["pipe", "pipe", "pipe"]});
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sb-more-pg-"));
if (root) execFileSync("chown", ["-R", "postgres", dir]);
const port = String(54900 + Math.floor(Math.random() * 90));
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
    file("supabase-launch.sql"); file("supabase-holiday-stats.sql"); file("supabase-holiday-stats.sql"); ok(true, "loads, and again over itself");
    sql(`insert into auth.users (id, email, email_confirmed_at, created_at) values ${[1, 2, 3, 4].map(k => `('${id(k)}', 'u${k}@example.com', now(), now())`).join(", ")};
      insert into public.studyboard_config (key, value) values ('stats_viewers', '["u1@example.com"]');
      insert into public.studyboard_entitlements (user_id, plan) values ('${id(2)}', 'lifetime')`);
    const save = (k, s) => sql(`insert into public.items (user_id, kind, id, data) values ('${id(k)}', 'meta', 'planner', '${JSON.stringify({settings: s})}')`);
    save(1, {holidayLog: {"newyear-2027": "sw", "gift-ny2027": "so"}, sc: {own: {santahat: 0, newyearhat: 0}}});
    save(2, {holidayLog: {"newyear-2027": "swep", "july4-2027": "s"}, sc: {own: {santahat: 0}}});
    save(3, {holidayLog: {"newyear-2027": "s", "gift-ny2027": "s", "BAD KEY": "s", "xmas-2027": "zzz"}});
    save(4, {holidayLog: "text", sc: 4});
    sql(`insert into public.studyboard_usage_daily (day, kind, key, n) values ('2026-12-31', 'feature', 'hol_w_newyear', 3), ('2027-01-01', 'feature', 'hol_w_newyear', 2), ('2026-12-31', 'feature', 'gift_o_ny2027', 4), ('2026-12-31', 'feature', 'tab_board', 9)`);
    const s = JSON.parse(asUser(id(1), "select public.studyboard_holiday_stats()").split("\n").pop()), T = Object.fromEntries(s.themes.map(t => [t.key, t])), G = Object.fromEntries(s.gifts.map(t => [t.key, t]));
    eq(T["newyear-2027"], {key: "newyear-2027", seen: 3, wore: 2, ended: 1, pro: 1, paying: 1, guests_seen: 0, guests_wore: 5, guests_pro: 0}, "a theme: saw, wore, ended, Get Pro, paying, and devices without an account on both days together");
    eq(Object.keys(T).sort(), ["july4-2027", "newyear-2027"], "settings that aren't right are left out");
    eq([G["2026"].opened, G["2026"].seen, G.ny2027.opened, G.ny2027.seen, G.ny2027.guests_opened], [2, 0, 1, 2, 4], "gifts: opened once each, ones from before the log too");
    eq(s.accounts, 4, "accounts with something saved");
    ok(denied(() => asUser(id(2), "select public.studyboard_holiday_stats()")), "someone not on the stats list is refused");
    ok(denied(() => sql("begin; set local role anon; select public.studyboard_holiday_stats(); commit;")), "nor anyone signed out");
  } catch (e) { console.error(e.stderr || e); process.exitCode = 1; }
  finally { try { run(path.join(BIN, "pg_ctl"), ["-D", path.join(dir, "data"), "-m", "immediate", "stop"]); } catch (e) {} pg.kill(); fs.rmSync(dir, {recursive: true, force: true}); }
})();
