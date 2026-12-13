// node tests/invites-hardening.test.js
// Invite rewards after supabase-invites-hardening.sql, on a real local Postgres: a throwaway database is made,
// tests/sql/supabase-stub.sql stands in for Supabase's auth schema, supabase-launch.sql is loaded as it is live, then the
// hardening file goes over it (twice: it can be re-run). A join only counts with the device it was made on, and one device
// gives one counting friend, for any inviter.
// Needs psql and a Postgres server it can create databases on (PGHOST / PGPORT / PGUSER); without PGHOST set, it skips.
const {execFileSync} = require("child_process"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, "..");
if (!process.env.PGHOST) { console.log("invites-hardening: skipped (set PGHOST, PGPORT and PGUSER to a Postgres server to run it)"); process.exit(0); }
const DB = "sb_invites_hard_" + process.pid;
const psql = (sql, db = DB) => execFileSync("psql", ["-X", "-q", "-tA", "-v", "ON_ERROR_STOP=1", "-d", db, "-c", sql], {encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]}).trim();
const file = f => execFileSync("psql", ["-X", "-q", "-v", "ON_ERROR_STOP=1", "-d", DB, "-f", path.join(root, f)], {encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); console.log("ok -", m); };
const as = (who, sql) => psql(`set role authenticated; select set_config('request.jwt.claim.sub', '${who}', false); ${sql}`).split("\n").pop();

psql(`drop database if exists ${DB}`, "postgres"); psql(`create database ${DB}`, "postgres");
try {
  file("tests/sql/supabase-stub.sql");
  // the parts of supabase-plans.sql the invite functions read
  psql(`create table public.studyboard_entitlements (user_id uuid primary key, plan text, will_renew boolean, promo_until timestamptz, pro_until timestamptz, trial_until timestamptz, updated_at timestamptz);
    create table public.studyboard_trial_blocked_domains (domain text primary key);
    create table public.studyboard_devices (user_id uuid, device_id text)`);
  file("supabase-launch.sql");
  file("supabase-invites-hardening.sql"); file("supabase-invites-hardening.sql");
  ok(true, "supabase-invites-hardening.sql loads over supabase-launch.sql, and loads again");

  const id = i => `00000000-0000-0000-0000-0000000000${String(i).padStart(2, "0")}`;
  const R = id(1), R2 = id(2), F = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(id);
  psql(`insert into auth.users (id, email, email_confirmed_at) values ('${R}', 'maya@example.edu', now()), ('${R2}', 'lee@example.edu', now()),
    ${F.map((f, i) => `('${f}', 'friend${i}@example.org', now())`).join(", ")}`);
  const code = who => JSON.parse(as(who, `select public.studyboard_my_invites('inviter-dev-${who.slice(-2)}')::text`)).code;
  const cR = code(R), cR2 = code(R2);
  const claim = (who, c, dev) => JSON.parse(as(who, `select public.studyboard_claim_invite('${c}', 'link', ${dev ? `'${dev}'` : "null"})::text`));
  const hold = who => psql(`select coalesce(hold, '-') from public.studyboard_referrals where referred = '${who}'`);

  eq(claim(F[0], cR, null), {ok: true}, "a join with no device is recorded");
  eq(hold(F[0]), "no_device", "…but held: it can't count");
  claim(F[1], cR, "phone-aaaa-1111");
  eq(hold(F[1]), "-", "a join with its own device counts");
  claim(F[2], cR2, "phone-aaaa-1111");
  eq(hold(F[2]), "device_used", "another account on that device, for another inviter: held");
  claim(F[3], cR, "phone-aaaa-1111");
  eq(hold(F[3]), "same_device", "another account on that device, for the same inviter: held");
  claim(F[4], cR, "inviter-dev-01");
  eq(hold(F[4]), "same_device", "made on the inviter's own device: held");

  // rewards: each qualified join gives two weeks to the inviter and to the friend, but never two from one device and never one without a device
  psql(`delete from public.studyboard_referrals`);
  eq(psql(`select public.studyboard_ref_rule()::text`), '{"cap": 6, "days": 14, "need": 1, "friendDays": 14}', "the rule: one friend, 14 days for each side, 6 rewards a year for the inviter");
  // joins recorded before the hardening (no hold), on shared devices, qualified
  const dev = d => `public.studyboard_dev_hash('${d}')`;
  const promo = id => psql(`select coalesce(round(extract(epoch from (promo_until - now())) / 86400)::text, 'none') from public.studyboard_entitlements where user_id = '${id}'`) || "none";
  psql(`insert into public.studyboard_referrals (referred, referrer, device, hold, qualified_at) values
    ('${F[0]}', '${R2}', ${dev("tablet-0000-0001")}, null, now() - interval '3 days'),
    ('${F[1]}', '${R}', ${dev("tablet-0000-0001")}, null, now() - interval '2 days'),
    ('${F[2]}', '${R}', null, null, now() - interval '2 days')`);
  eq(psql(`select public.studyboard_ref_settle('${R}')`), "0", "a device already used by another inviter's qualified friend, and a join with no device, don't count: no reward");
  eq(promo(R) + " " + promo(F[1]) + " " + promo(F[2]), "none none none", "and nobody got any Pro");
  // the friend is still in their free weeks (5 days left): the reward is added after them, not on top of them
  psql(`insert into public.studyboard_entitlements (user_id, plan, trial_until) values ('${F[3]}', 'free', now() + interval '5 days')`);
  psql(`insert into public.studyboard_referrals (referred, referrer, device, hold, qualified_at) values ('${F[3]}', '${R}', ${dev("phone-bbbb-0002")}, null, now())`);
  eq(psql(`select public.studyboard_ref_settle('${R}')`), "1", "one friend on a device of their own: a reward");
  eq(promo(R), "14", "the inviter gets 14 days of promo Pro");
  eq(promo(F[3]), "19", "the friend gets 14 days too, added after the free weeks they still have");
  eq(psql(`select string_agg(kind || ':' || days, ',' order by kind) from public.studyboard_ref_rewards`), "friend:14,inviter:14", "both rewards are recorded");
  eq(psql(`select plan || ' ' || coalesce(pro_until::text, '-') from public.studyboard_entitlements where user_id = '${R}'`), "free -", "it's promo Pro (themes and features), not a paid plan: no Studyboard AI Pro, no extra storage");
  psql(`insert into public.studyboard_referrals (referred, referrer, device, hold, qualified_at) values ('${F[4]}', '${R}', ${dev("phone-cccc-0003")}, null, now())`);
  eq(psql(`select public.studyboard_ref_settle('${R}')`), "1", "a second friend: a second reward");
  eq(promo(R) + " " + promo(F[4]), "28 14", "added to the time the inviter already has");
  eq(psql(`select public.studyboard_ref_settle('${R}')`), "0", "nothing is paid twice");
  // the yearly cap is on the inviter's rewards
  psql(`insert into public.studyboard_ref_rewards (user_id, until, days, kind) select '${R}', now(), 14, 'inviter' from generate_series(1, 4)`);
  psql(`insert into public.studyboard_referrals (referred, referrer, device, hold, qualified_at) values ('${F[5]}', '${R}', ${dev("phone-dddd-0004")}, null, now())`);
  eq(psql(`select public.studyboard_ref_settle('${R}')`), "0", "after 6 rewards in a year, no more for the inviter");
  eq(promo(F[5]), "none", "or for that friend, so made-up accounts gain nothing past the cap");
  eq(psql(`select public.studyboard_ref_settle('${R2}')`), "1", "the other inviter's own friend counts for them");
  console.log(`\ninvites-hardening: ${n} checks passed`);
} finally {
  try { psql(`drop database if exists ${DB}`, "postgres"); } catch (e) {}
}
