// node tests/starter-sql.test.js: supabase-starter.sql and supabase-starter-analytics.sql on a throwaway Postgres (skipped when
// Postgres isn't installed). Supabase's auth schema, plans_email_hash and studyboard_config are stood in for here.
//   - one Starter budget a person: the key is the account's first email's hash, the same for a re-made account or after an email change
//   - the daily counts add up; students can't read or write them; only stats viewers get the figures; counts under 5 are "<5"
const fs = require("fs"), os = require("os"), path = require("path"), assert = require("assert"), {execFileSync, spawn} = require("child_process");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const BIN = ["/usr/lib/postgresql/17/bin", "/usr/lib/postgresql/16/bin", "/usr/lib/postgresql/15/bin"].find(d => fs.existsSync(path.join(d, "initdb")));
if (!BIN) { console.log("starter-sql: Postgres isn't installed here; skipped"); process.exit(0); }
const root = process.getuid && process.getuid() === 0, as = root ? ["runuser", "-u", "postgres", "--"] : [];
const run = (cmd, args, opts = {}) => execFileSync(as.length ? as[0] : cmd, as.length ? as.slice(1).concat([cmd], args) : args, Object.assign({encoding: "utf8", stdio: ["pipe", "pipe", "pipe"]}, opts));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sb-starter-pg-"));
if (root) execFileSync("chown", ["-R", "postgres", dir]);
const data = path.join(dir, "data"), sock = dir, port = String(54000 + Math.floor(Math.random() * 900));
run(path.join(BIN, "initdb"), ["-D", data, "-A", "trust", "-U", "postgres"]);
const pg = spawn(as.length ? as[0] : path.join(BIN, "postgres"), (as.length ? as.slice(1).concat([path.join(BIN, "postgres")]) : []).concat(["-D", data, "-k", sock, "-p", port, "-c", "listen_addresses="]), {stdio: "ignore"});
const sql = (q, opts = {}) => run("psql", ["-h", sock, "-p", port, "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-At", "-q"].concat(opts.file ? ["-f", opts.file] : ["-c", q]));
const as_user = (uid, email, q) => sql(`begin; set local role authenticated; set local request.jwt.claims = '{"role":"authenticated","sub":"${uid}"}'; set local test.uid = '${uid}'; ${q}; commit;`);
(async () => {
  try {
    for (let i = 0; i < 100; i++) { try { sql("select 1"); break; } catch (e) { await new Promise(r => setTimeout(r, 100)); } }
    sql(`create role anon; create role authenticated; create role service_role;
      create schema auth; create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz, is_anonymous boolean default false, created_at timestamptz default now());
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
      grant usage on schema auth to authenticated, anon; grant execute on function auth.uid() to authenticated, anon;
      create table public.studyboard_config (key text primary key, value jsonb, updated_at timestamptz default now());
      create table public.studyboard_entitlements (user_id uuid primary key, source text);
      create function public.plans_email_hash(p text) returns text language sql immutable as $$ select case when p is null then null else md5(lower(regexp_replace(split_part(p, '@', 1), '[.]|[+].*$', '', 'g')) || '@' || lower(split_part(p, '@', 2))) end $$;
      grant usage on schema public to authenticated, anon, service_role;`);
    const files = ["supabase-starter.sql", "supabase-starter-analytics.sql"].map(f => path.join(__dirname, "..", f));
    files.forEach(f => { const copy = path.join(dir, path.basename(f)); fs.copyFileSync(f, copy); if (root) execFileSync("chown", ["postgres", copy]); sql("", {file: copy}); });
    ok(true, "both files apply");
    const A = "11111111-1111-4111-8111-111111111111", B = "22222222-2222-4222-8222-222222222222", C = "33333333-3333-4333-8333-333333333333";
    sql(`insert into auth.users (id, email, email_confirmed_at) values ('${A}', 'sam.lee+x@gmail.com', now()), ('${B}', 'samlee@gmail.com', now()), ('${C}', 'owner@example.com', now())`);
    const key = u => as_user(u, "", "select public.studyboard_starter_claim()").trim().split("\n").filter(Boolean).pop() || "";
    const kA = key(A);
    ok(/^e:[0-9a-f]{32}$/.test(kA), "an account's Starter key is its email's hash: " + kA);
    sql(`update auth.users set email = 'someone.else@example.com' where id = '${A}'`);
    ok(key(A) === kA, "changing the email keeps the same key (its first email)");
    sql(`delete from auth.users where id = '${A}'`);
    ok(key(B) === kA, "a re-made account with the same email (dots and +tags ignored) gets the same key, so the same budget");
    sql(`update auth.users set email_confirmed_at = null where id = '${C}'`);
    ok(key(C) === "", "an unconfirmed email gets no key");
    sql(`update auth.users set email_confirmed_at = now() where id = '${C}'`);
    ok(/^e:/.test(as_user(C, "", "select public.studyboard_starter_claim(true)").trim()) && sql("select count(*) from public.studyboard_starter_firsts where user_id = '" + C + "'").trim() === "0", "a peek records nothing");
    sql(`update auth.users set is_anonymous = true where id = '${C}'`);
    ok(key(C) === "", "an anonymous account gets no key");
    sql(`update auth.users set is_anonymous = false where id = '${C}'`);
    // supabase-free-runs-hardening.sql's stable owner, when it's applied, comes first (service role only, read inside the claim)
    sql(`create function public.studyboard_run_owner(u uuid) returns text language sql as $$ select case when u = '${C}'::uuid then repeat('ab', 32) else 'u:' || u::text end $$;
      revoke all on function public.studyboard_run_owner(uuid) from public, anon, authenticated;`);
    ok(key(C) === "e:" + "ab".repeat(32), "the account's stable owner (studyboard_run_owner), when installed, is the key");
    ok(key(B) === kA, "an owner that isn't an email hash falls back to the first email");
    sql(`update auth.users set email_confirmed_at = null where id = '${C}'`);
    ok(key(C) === "", "an unconfirmed email still gets no key with the owner function installed");
    sql(`update auth.users set email_confirmed_at = now() where id = '${C}'; drop function public.studyboard_run_owner(uuid)`);
    let denied = false; try { as_user(B, "", "select count(*) from public.studyboard_starter_uses"); } catch (e) { denied = /permission denied/.test(String(e.stderr)); }
    ok(denied, "students can't read the claimed list");
    // the Worker's adds (service role) add up
    const rows = d => JSON.stringify([{day: d, metric: "job", key: "tool:exam", n: 3, cost: 9000}, {day: d, metric: "job", key: "tool:photo", n: 2, cost: 1000}, {day: d, metric: "students", key: "all", n: 7},
      {day: d, metric: "students", key: "bonus:yes", n: 5}, {day: d, metric: "students", key: "bonus:no", n: 2}, {day: d, metric: "pct", key: "sum", n: 280}, {day: d, metric: "event", key: "week:capture", n: 6},
      {day: d, metric: "students", key: "band:b2", n: 3}, {day: d, metric: "cohort", key: "all:ended", n: 4}, {day: d, metric: "cohort", key: "all:paid", n: 1}]);
    const today = new Date().toISOString().slice(0, 10);
    sql(`set role service_role; select public.studyboard_starter_add('${rows(today)}'::jsonb); select public.studyboard_starter_add('${rows(today)}'::jsonb);`);
    ok(sql(`select n || ',' || cost from public.studyboard_starter_daily where metric = 'job' and key = 'tool:exam'`).trim() === "6,18000", "each day's counts and cost add up");
    let refused = false; try { as_user(B, "", `select public.studyboard_starter_add('${rows(today)}'::jsonb)`); } catch (e) { refused = /permission denied/.test(String(e.stderr)); }
    ok(refused, "students can't add to them");
    let bad = false; try { sql(`set role service_role; select public.studyboard_starter_add('[{"day":"${today}","metric":"job","key":"Course: Biology 101","n":1}]'::jsonb)`); } catch (e) { bad = true; }
    ok(bad, "a key that could carry a name (spaces, capitals) is refused");
    // the stats: only for viewers
    let notAllowed = false; try { as_user(B, "", "select public.studyboard_starter_stats(30)"); } catch (e) { notAllowed = /not allowed/.test(String(e.stderr)); }
    ok(notAllowed, "someone not on stats_viewers gets nothing");
    sql(`insert into public.studyboard_config (key, value) values ('stats_viewers', '["owner@example.com"]')`);
    const st = JSON.parse(as_user(C, "", "select public.studyboard_starter_stats(30)").trim().split("\n").filter(Boolean).pop());
    ok(st.students_now === 14 && st.avg_used_pct === 40 && st.bonus_pct === 71, "tiles: students now, average % used, % with the bonus: " + JSON.stringify([st.students_now, st.avg_used_pct, st.bonus_pct]));
    const exam = st.tools.find(t => t.tool === "exam"), photo = st.tools.find(t => t.tool === "photo");
    ok(exam.jobs === 6 && exam.share_pct === 90 && Number(exam.cost) === 0.018, "use and cost by tool, with its share of the spend: " + JSON.stringify(exam));
    ok(photo.jobs === "<5" && photo.cost === null && photo.share_pct === null, "a tool used fewer than 5 times is '<5', its cost hidden");
    ok(st.moments[0].week === 12 && st.bands.b2 === 6, "limit moments by tool and spend bands");
    const all = st.conversion.find(g => g.group === "all");
    ok(all.ended === 8 && all.paid === "<5" && all.rate_pct === null, "conversion: windows ended, paid under 5 hidden (and no rate from it)");
    ok(!/sam|example\.com|11111111/.test(JSON.stringify(st)), "nothing about any one student");
    console.log(`\nstarter-sql: ${n} checks passed`);
  } finally {
    try { pg.kill("SIGINT"); } catch (e) {}
    await new Promise(r => setTimeout(r, 800));
    try { fs.rmSync(dir, {recursive: true, force: true}); } catch (e) {}
  }
})().catch(e => { console.error(e.stderr || e); process.exit(1); });
