// node tests/stats-more-sql.test.js: supabase-stats-more.sql (the stats page's journey, sign-in, last active, after the free weeks,
// plan mix, connected features and school systems) on a throwaway Postgres, after supabase-launch.sql (skipped when Postgres isn't installed).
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
    file("supabase-launch.sql"); file("supabase-stats-more.sql"); file("supabase-stats-more.sql");
    ok(true, "loads after supabase-launch.sql, and again over itself, with some features' tables missing");

    // 1 owner (old); 2 set up and still here; 3 confirmed, one task, gone; 4 never confirmed, nothing; 5 made today
    sql(`insert into auth.users (id, email, email_confirmed_at, created_at) values ('${id(1)}', 'owner@example.com', now(), now() - interval '200 days'), ('${id(2)}', 'b@example.com', now(), now() - interval '20 days'),
        ('${id(3)}', 'c@example.com', now(), now() - interval '20 days'), ('${id(4)}', 'd@example.com', null, now() - interval '3 days'), ('${id(5)}', 'e@example.com', now(), now());
      insert into public.studyboard_config (key, value) values ('stats_viewers', '["owner@example.com"]');
      insert into auth.identities values ('${id(1)}', 'email'), ('${id(2)}', 'google'), ('${id(2)}', 'email'), ('${id(3)}', 'google')`);
    const ms = h => `jsonb_build_object('created', ((extract(epoch from now() - interval '20 days') + ${h} * 3600) * 1000)::bigint::text, 'due', '2026-12-20')`;
    sql(`insert into public.items (user_id, kind, id, data, updated_at) values
      ('${id(2)}', 'course', 'c', ${ms(1)} || '{"cv": {"key": "1"}}', now() - interval '2 days'), ('${id(2)}', 'task', 't1', ${ms(1)} || '{"cv": {"key": "2"}, "bs": "text"}', now()), ('${id(2)}', 'task', 't2', ${ms(1)}, now()), ('${id(2)}', 'task', 't3', ${ms(2)}, now()),
      ('${id(3)}', 'task', 't1', ${ms(1)}, now() - interval '19 days'), ('${id(1)}', 'meta', 'm', '{}', now() - interval '100 days')`);
    sql(`insert into public.studyboard_devices values ('${id(2)}', 'a'), ('${id(2)}', 'b'), ('${id(3)}', 'c'); insert into public.friendships values ('${id(1)}', '${id(2)}', now()), ('${id(1)}', '${id(3)}', null)`);
    // free weeks ended: 1 pays yearly but turned off renewal; 2 still active on free; 3 gone quiet; 4 has gifted Pro and once paid; 5's free weeks still run
    sql(`insert into public.studyboard_entitlements (user_id, plan, pro_until, trial_until, source, will_renew, term, grant_until, ai_included) values
      ('${id(1)}', 'pro', now() + interval '90 days', now() - interval '6 days', 'stripe', false, 'yearly', null, false), ('${id(2)}', 'free', null, now() - interval '6 days', 'welcome', false, null, null, true),
      ('${id(3)}', 'free', null, now() - interval '6 days', 'welcome', false, null, null, true), ('${id(4)}', 'pro', now() - interval '1 day', now() - interval '6 days', 'apple', false, 'monthly', now() + interval '9 days', true),
      ('${id(5)}', 'free', null, now() + interval '14 days', 'welcome', false, null, null, true)`);
    sql(`insert into public.studyboard_stats_daily (day, signups, active_accounts, decks_studied) values (current_date - 40, 3, 8, 2), (current_date - 31, 1, 2, 1), (current_date - 30, 50, 50, 50), (current_date - 61, 50, 50, 50)`);
    // the file's first run kept a total before these accounts existed: move it back, as if it were an earlier night
    sql(`update public.studyboard_stats_snap set day = current_date - 10`);

    const s = JSON.parse(asUser(id(1), "select public.studyboard_more_stats(30)").split("\n").pop());
    eq([s.journey.signups, s.journey.confirmed, s.journey.added, s.journey.set_up, s.journey.paying], [4, 3, 2, 1, 0], "the journey: made, confirmed, added something, set up, paying");
    eq([s.journey.week_of, s.journey.week, s.journey.month_of, s.journey.month], [2, 1, 0, 0], "still here after a week: only of accounts old enough; none are a month old");
    eq(Object.fromEntries(s.signin.map(x => [x.provider, [x.n, x.new]])), {google: [2, 2], email: [2, 1]}, "sign-in methods, in all and among new accounts");
    eq(s.after, {ended: 4, paying: 1, gifted: 1, active: 1, quiet: 1}, "after the free weeks: each account in exactly one group, and ones still running aren't counted");
    eq([s.plan.paying, s.plan.yearly, s.plan.monthly, s.plan.ending, s.plan.lapsed, s.plan.gifted, s.plan.plus, s.plan.website, s.plan.apple], [1, 1, 0, 1, 1, 1, 1, 1, 0], "the plan mix: length, set to end, used to pay, gifted, Plus, and where it was bought");
    eq(s.now.recent, {week: 1, month: 1, quarter: 0, older: 1, never: 2}, "when accounts last saved something");
    eq(s.now.connect, {school_sync: 1, two_devices: 1, friend: 2}, "connected features: a request that wasn't accepted isn't a friend, and features not set up are left out");
    eq(s.now.lms, {canvas: 1}, "school systems, by kind");
    eq([s.previous.days, s.previous.signups, s.previous.active_accounts, s.previous.decks_studied], [2, 4, 10, 3], "the period before: only its own days");
    ok(s.then_day < s.now_day && s.then.recent.never === 0, "with the earliest totals kept in the period, to show the change");
    const again = sql("select string_agg(grp || key || n, ',' order by grp, key) from public.studyboard_stats_snap where day = current_date - 1");
    sql(`delete from public.items where user_id = '${id(3)}'; select public.studyboard_more_save()`);
    eq(sql("select string_agg(grp || key || n, ',' order by grp, key) from public.studyboard_stats_snap where day = current_date - 1"), again, "a night's totals are kept once and don't change");
    ok(!/example\.com|0000-4000/.test(JSON.stringify(s)), "no email or account id in the answer");
    ok(denied(() => asUser(id(2), "select public.studyboard_more_stats(30)")), "someone not on the stats list is refused");
    ok(denied(() => asUser(id(1), "select public.studyboard_more_plan()")) && denied(() => asUser(id(1), "select * from public.studyboard_stats_snap")) && denied(() => asUser(id(2), "select public.studyboard_more_save()")), "and no one can call the parts or read the table directly");
    ok(denied(() => sql("begin; set local role anon; select public.studyboard_more_stats(30); commit;")), "nor anyone signed out");
    console.log(`\nstats-more-sql: ${n} checks passed`);
    // accounts left out (studyboard_stats_hide): the owner, 2 (set up, active) and 5 (made today)
    const L0 = JSON.parse(asUser(id(1), "select public.studyboard_launch_stats(30)").split("\n").pop());
    sql(`insert into public.studyboard_stats_hide (user_id) values ('${id(1)}'), ('${id(2)}'), ('${id(5)}');
      insert into public.group_members (group_id, user_id, role) values ('${id(90)}', '${id(2)}', 'member'), ('${id(90)}', '${id(3)}', 'member')`);
    const L1 = JSON.parse(asUser(id(1), "select public.studyboard_launch_stats(30)").split("\n").pop()), h = JSON.parse(asUser(id(1), "select public.studyboard_more_stats(30)").split("\n").pop());
    eq([L0.totals.accounts, L1.totals.accounts], [5, 2], "left out: the accounts in all");
    eq([L0.today.signups, L1.today.signups, L0.today.active_accounts, L1.today.active_accounts, L0.today.paying, L1.today.paying, L0.today.trials, L1.today.trials], [1, 0, 1, 0, 1, 0, 1, 0], "left out: today's sign-ups, active accounts, paying and trials");
    eq([L1.usage.library.kinds.course || 0, L1.usage.library.kinds.task || 0, L1.usage.library.in_groups, L1.today.group_joins], [0, 0, 1, 1], "left out: what accounts have, and joins");
    eq([h.journey.signups, h.journey.set_up, h.plan.paying, h.after.ended, h.signin.map(x => x.provider + x.n).join()], [2, 0, 0, 2, "google1"], "left out: the journey, plans, after the free weeks and sign-in");
    const cnt = JSON.parse(sql("select public.studyboard_more_counts()")); eq([cnt.recent.week || 0, cnt.connect.school_sync, cnt.connect.two_devices, cnt.connect.friend], [0, 0, 0, 0], "left out: tonight's counts");
    const seen = () => sql("select coalesce(sum(n), 0) from public.studyboard_daily_checkins"), c0 = seen(), rep = () => sql("select coalesce(sum(n), 0) from public.studyboard_usage_daily where kind = 'sum' and key = 'reports'"), r0 = rep();
    asUser(id(2), "select public.studyboard_checkin('1.0.0', 'web')"); asUser(id(2), "select public.studyboard_usage_report(current_date, array['focus'])"); eq([seen(), rep()], [c0, r0], "left out: their signed-in devices");
    asUser(id(3), "select public.studyboard_checkin('1.0.0', 'web')"); asUser(id(3), "select public.studyboard_usage_report(current_date, array['focus'])"); eq([Number(seen()) - c0, Number(rep()) - r0], [1, 1], "everyone else's still count");
    ok(denied(() => asUser(id(3), "select * from public.studyboard_stats_hide")) && denied(() => asUser(id(3), "select public.studyboard_stats_hidden()")), "the list can't be read from the app");
  } catch (e) { console.error(e.stderr || e); process.exitCode = 1; }
  finally { try { run(path.join(BIN, "pg_ctl"), ["-D", path.join(dir, "data"), "-m", "immediate", "stop"]); } catch (e) {} pg.kill(); fs.rmSync(dir, {recursive: true, force: true}); }
})();
