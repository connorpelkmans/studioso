// Offline checks for the Studyboard Edge Functions
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { webcrypto as crypto } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const load = (p) => import(pathToFileURL(path.resolve(root, p)).href);
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; console.log("ok   " + name); } catch (e) { console.error("FAIL " + name + "\n" + (e.stack || e)); process.exitCode = 1; } };

// -- keys from the real generator script
const out = execFileSync(process.execPath, [path.join(here, "gen-ent-key.mjs")], { encoding: "utf8" });
const PRIV = out.match(/ENT_SIGNING_KEY=(\S+)/)[1];
const PUB = out.match(/ENT_PUBKEY=(\S+)/)[1];
const b64urlToBytes = (s) => Uint8Array.from(Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64"));

const ent = await load("supabase-functions/entitlement-token/index.ts");
const wh = await load("supabase-functions/billing-webhook/index.ts");
const co = await load("supabase-functions/create-checkout/index.ts");
const pt = await load("supabase-functions/create-portal-session/index.ts");
const da = await load("supabase-functions/delete-account/index.ts");
const cf = await load("supabase-functions/calendar-feed/index.ts");
const lf = await load("supabase-functions/lms-feed/index.ts");
const sr = await load("supabase-functions/send-reminders/index.ts");
const lfind = await load("supabase-functions/lms-find/index.ts");

const UID = "11111111-2222-4333-8444-555555555555";
const OTHER = "99999999-2222-4333-8444-555555555555";
const NOW = 1_800_000_000_000;
const S = NOW / 1000;
const log = () => {};

await test("public key is 32 raw bytes, private key imports", async () => {
  assert.equal(b64urlToBytes(PUB).length, 32);
  assert.match(PUB, /^[A-Za-z0-9_-]{43}$/); assert.match(PRIV, /^[A-Za-z0-9_-]+$/);
});

// -- entitlement-token
function tokenDeps(row, opts = {}) {
  const calls = [];
  const env = (k) => ({ SUPABASE_URL: "https://x.supabase.co", SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "svc", ENT_SIGNING_KEY: PRIV }[k] ?? "");
  const f = async (url, init = {}) => {
    calls.push([String(url), init]);
    if (String(url).endsWith("/auth/v1/user")) return opts.badAuth ? new Response("{}", { status: 401 }) : new Response(JSON.stringify({ id: UID }));
    if (String(url).includes("rpc/studyboard_plan_rate_hit")) return new Response(JSON.stringify(opts.limited ? false : true));
    if (String(url).includes("studyboard_entitlements")) return new Response(JSON.stringify(row ? [row] : []));
    return new Response("{}", { status: 500 });
  };
  return { deps: { env, fetch: f, now: () => NOW, log }, calls };
}
const tokenReq = (auth = "Bearer abc") => new Request("https://x/functions/v1/entitlement-token", { method: "POST", headers: auth ? { authorization: auth } : {} });

async function verify(tok) {
  const pub = await crypto.subtle.importKey("raw", b64urlToBytes(PUB), { name: "Ed25519" }, false, ["verify"]);
  return crypto.subtle.verify({ name: "Ed25519" }, pub, b64urlToBytes(tok.sig), new TextEncoder().encode(`studyboard-ent-v1|${tok.uid}|${tok.tier}|${tok.exp}|${tok.iat}`));
}

await test("token: free user gets a 1-day signed free token that verifies", async () => {
  const { deps } = tokenDeps(null);
  const res = await ent.handle(tokenReq(), deps);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("x-server-time"), String(S));
  const t = await res.json();
  assert.deepEqual(Object.keys(t).sort(), ["exp", "iat", "sig", "tier", "uid"]);
  assert.equal(t.tier, "free"); assert.equal(t.uid, UID); assert.equal(t.iat, S); assert.equal(t.exp, S + 86400);
  assert.equal(await verify(t), true);
  assert.equal(await verify({ ...t, tier: "pro" }), false);
  assert.equal(await verify({ ...t, exp: t.exp + 1 }), false);
  assert.equal(await verify({ ...t, uid: OTHER }), false);
});
await test("token: paid pro is capped at 7 days, and by the stored end", async () => {
  let t = await (await ent.handle(tokenReq(), tokenDeps({ plan: "pro", pro_until: new Date(NOW + 30 * 86400e3).toISOString() }).deps)).json();
  assert.equal(t.tier, "pro"); assert.equal(t.exp, S + 7 * 86400); assert.equal(await verify(t), true);
  t = await (await ent.handle(tokenReq(), tokenDeps({ plan: "pro", pro_until: new Date(NOW + 3 * 86400e3).toISOString() }).deps)).json();
  assert.equal(t.exp, S + 3 * 86400);
  t = await (await ent.handle(tokenReq(), tokenDeps({ plan: "pro", pro_until: new Date(NOW - 1000).toISOString() }).deps)).json();
  assert.equal(t.tier, "free");
});
await test("token: trial 2 days, grant, lifetime", async () => {
  let t = await (await ent.handle(tokenReq(), tokenDeps({ plan: "free", trial_until: new Date(NOW + 6 * 86400e3).toISOString() }).deps)).json();
  assert.equal(t.tier, "trial"); assert.equal(t.exp, S + 2 * 86400);
  t = await (await ent.handle(tokenReq(), tokenDeps({ plan: "pro", pro_until: new Date(NOW + 9 * 86400e3).toISOString(), trial_until: new Date(NOW + 6 * 86400e3).toISOString() }).deps)).json();
  assert.equal(t.tier, "trial");
  t = await (await ent.handle(tokenReq(), tokenDeps({ plan: "free", grant_lifetime: true }).deps)).json();
  assert.equal(t.tier, "lifetime"); assert.equal(t.exp, S + 7 * 86400); assert.ok(t.exp - t.iat <= 8 * 86400);
  t = await (await ent.handle(tokenReq(), tokenDeps({ plan: "free", grant_until: new Date(NOW + 86400e3).toISOString() }).deps)).json();
  assert.equal(t.tier, "pro"); assert.equal(t.exp, S + 86400);
  t = await (await ent.handle(tokenReq(), tokenDeps({ plan: "lifetime" }).deps)).json();
  assert.equal(t.tier, "lifetime");
  // a lite grant is Pro's features with the free plan's amounts: the "trial" tier, never "pro" or "lifetime"
  t = await (await ent.handle(tokenReq(), tokenDeps({ plan: "free", grant_lite: true, grant_until: new Date(NOW + 30 * 86400e3).toISOString() }).deps)).json();
  assert.equal(t.tier, "trial"); assert.equal(t.exp, S + 2 * 86400);
  t = await (await ent.handle(tokenReq(), tokenDeps({ plan: "free", grant_lite: true, grant_lifetime: true }).deps)).json();
  assert.equal(t.tier, "trial");
  t = await (await ent.handle(tokenReq(), tokenDeps({ plan: "free", grant_lite: true, grant_until: new Date(NOW - 86400e3).toISOString() }).deps)).json();
  assert.equal(t.tier, "free");
  t = await (await ent.handle(tokenReq(), tokenDeps({ plan: "pro", pro_until: new Date(NOW + 9 * 86400e3).toISOString(), grant_lite: true, grant_until: new Date(NOW + 30 * 86400e3).toISOString() }).deps)).json();
  assert.equal(t.tier, "pro");
});
await test("token: promo codes give the trial tier (free limits), and a month code's token never outlives the month", async () => {
  let t = await (await ent.handle(tokenReq(), tokenDeps({ plan: "free", promo_lifetime: true }).deps)).json();
  assert.equal(t.tier, "trial"); assert.equal(t.exp, S + 2 * 86400);
  t = await (await ent.handle(tokenReq(), tokenDeps({ plan: "free", promo_until: new Date(NOW + 20 * 86400e3).toISOString() }).deps)).json();
  assert.equal(t.tier, "trial"); assert.equal(t.exp, S + 2 * 86400);
  t = await (await ent.handle(tokenReq(), tokenDeps({ plan: "free", promo_until: new Date(NOW + 3600e3).toISOString() }).deps)).json();
  assert.equal(t.tier, "trial"); assert.equal(t.exp, S + 3600, "the last hour of a month code: the token ends with it");
  t = await (await ent.handle(tokenReq(), tokenDeps({ plan: "free", promo_until: new Date(NOW - 1000).toISOString() }).deps)).json();
  assert.equal(t.tier, "free", "an ended month code is free");
  t = await (await ent.handle(tokenReq(), tokenDeps({ plan: "pro", pro_until: null, promo_lifetime: true }).deps)).json();
  assert.equal(t.tier, "pro", "a paid plan stays the paid tier");
});
await test("token: needs sign-in, honours the rate limit, hides internals on error", async () => {
  assert.equal((await ent.handle(tokenReq(null), tokenDeps(null).deps)).status, 401);
  assert.equal((await ent.handle(tokenReq(), tokenDeps(null, { badAuth: true }).deps)).status, 401);
  assert.equal((await ent.handle(tokenReq(), tokenDeps(null, { limited: true }).deps)).status, 429);
  const { deps } = tokenDeps(null); deps.env = (k) => (k === "ENT_SIGNING_KEY" ? "" : tokenDeps(null).deps.env(k));
  const r = await ent.handle(tokenReq(), deps);
  assert.equal(r.status, 500); assert.deepEqual(await r.json(), { error: "server error, please retry" });
  assert.equal((await ent.handle(new Request("https://x/", { method: "OPTIONS" }), tokenDeps(null).deps)).status, 204);
});

// -- billing webhook
const WH_SECRET = "whsec_test_secret";
async function sign(body, t = S, secret = WH_SECRET) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = Buffer.from(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${t}.${body}`))).toString("hex");
  return `t=${t},v1=${sig}`;
}
function whDeps(extra = {}) {
  const applied = []; const stripeCalls = []; const credits = [];
  const env = (k) => ({ SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "svc", STRIPE_WEBHOOK_SECRET: WH_SECRET, STRIPE_SECRET_KEY: "sk_test_x", REVENUECAT_WEBHOOK_AUTH: "rc-secret-rc-secret-rc", ...extra.env }[k] ?? "");
  const f = async (url, init = {}) => {
    url = String(url);
    if (url.includes("rpc/studyboard_apply_billing")) { applied.push(JSON.parse(init.body).p); return new Response(JSON.stringify("pro")); }
    if (url.includes("rpc/studyboard_credits_")) { const fn = url.split("rpc/")[1]; credits.push([fn, JSON.parse(init.body)]); const out = extra.credits?.(fn, JSON.parse(init.body)); return out === 404 ? new Response("{}", { status: 404 }) : new Response(JSON.stringify(out ?? "not_credits")); }
    if (url.includes("studyboard_config?key=eq.stripe_prices")) return new Response(JSON.stringify(extra.dbPrices ? [{ value: extra.dbPrices }] : []));
    if (url.startsWith("https://api.stripe.com/")) { stripeCalls.push(url); return new Response(JSON.stringify(extra.stripe?.(url) ?? {})); }
    return new Response("{}", { status: 500 });
  };
  return { deps: { env, fetch: f, now: () => NOW, log }, applied, stripeCalls, credits };
}
const stripeReq = async (ev, opts = {}) => { const body = JSON.stringify(ev); return new Request("https://x/functions/v1/billing-webhook/stripe", { method: "POST", headers: { "stripe-signature": opts.header ?? await sign(body, opts.t) }, body }); };

await test("stripe: bad / missing / old / future / wrong-secret signature is refused and nothing is applied", async () => {
  const ev = { id: "evt_1", type: "customer.subscription.updated", created: S, data: { object: { customer: "cus_1", status: "active", current_period_end: S + 86400 } } };
  for (const opts of [{ header: "" }, { header: "t=1,v1=abc" }, { t: S - 301 }, { t: S + 301 }, { header: await sign(JSON.stringify(ev), S, "whsec_other") }]) {
    const { deps, applied } = whDeps();
    const r = await wh.handle(await stripeReq(ev, opts), deps);
    assert.equal(r.status, 400); assert.equal(applied.length, 0);
  }
  const { deps, applied } = whDeps();
  const good = await sign(JSON.stringify(ev));
  const r = await wh.handle(new Request("https://x/billing-webhook/stripe", { method: "POST", headers: { "stripe-signature": good }, body: JSON.stringify({ ...ev, id: "evt_2" }) }), deps);
  assert.equal(r.status, 400); assert.equal(applied.length, 0);
});
await test("stripe: a verified event inside the 5 minute window is applied", async () => {
  const ev = { id: "evt_ok", type: "customer.subscription.updated", created: S, data: { object: { customer: "cus_1", status: "active", current_period_end: S + 86400, metadata: { uid: UID } } } };
  const { deps, applied } = whDeps();
  const r = await wh.handle(await stripeReq(ev, { t: S - 299 }), deps);
  assert.equal(r.status, 200);
  assert.equal(applied.length, 1);
  assert.equal(applied[0].state, "active"); assert.equal(applied[0].customer, "cus_1"); assert.equal(applied[0].uid_hint, UID); assert.equal(applied[0].trust_hint, true);
  assert.equal(applied[0].pro_until, new Date(NOW + 86400e3 + 3 * 86400e3).toISOString());
  assert.equal(applied[0].event_id, "evt_ok");
});
await test("stripe: an event from the other Stripe mode (sandbox event, live key) is acknowledged and ignored", async () => {
  const ev = { id: "evt_sandbox", livemode: false, type: "customer.subscription.updated", created: S, data: { object: { customer: "cus_1", status: "active", current_period_end: S + 86400, metadata: { uid: UID } } } };
  const live = whDeps({ env: { STRIPE_SECRET_KEY: "rk_live_x" } });
  const r = await wh.handle(await stripeReq(ev), live.deps);
  assert.equal(r.status, 200); assert.equal((await r.json()).ignored, "other stripe mode"); assert.equal(live.applied.length, 0);
  const test_ = whDeps({ env: { STRIPE_SECRET_KEY: "sk_test_x" } });
  await wh.handle(await stripeReq(ev), test_.deps); assert.equal(test_.applied.length, 1);
  const liveEv = whDeps({ env: { STRIPE_SECRET_KEY: "rk_live_x" } });
  await wh.handle(await stripeReq({ ...ev, id: "evt_live", livemode: true }), liveEv.deps); assert.equal(liveEv.applied.length, 1);
});
await test("stripe: checkout.session.completed needs client_reference_id == metadata.uid (our own checkout)", async () => {
  const sub = { status: "trialing", customer: "cus_1", current_period_end: S + 7 * 86400, trial_end: S + 7 * 86400 };
  const mk = (o) => ({ id: "evt_c", type: "checkout.session.completed", created: S, data: { object: { mode: "subscription", payment_status: "no_payment_required", customer: "cus_1", subscription: "sub_1", ...o } } });
  let { deps, applied } = whDeps({ stripe: () => sub });
  await wh.handle(await stripeReq(mk({ client_reference_id: UID, metadata: { uid: UID } })), deps);
  assert.equal(applied.length, 1); assert.equal(applied[0].fresh, true); assert.ok(applied[0].trial_until);
  for (const o of [{ client_reference_id: UID }, { client_reference_id: UID, metadata: { uid: OTHER } }, { client_reference_id: "not-a-uuid", metadata: { uid: "not-a-uuid" } }, { client_reference_id: UID, metadata: { uid: UID }, payment_status: "unpaid" }, { client_reference_id: UID, metadata: { uid: UID }, mode: "payment" }]) {
    ({ deps, applied } = whDeps({ stripe: () => sub }));
    const r = await wh.handle(await stripeReq(mk(o)), deps);
    assert.equal(r.status, 200); assert.equal(applied.length, 0, JSON.stringify(o));
  }
  ({ deps, applied } = whDeps({ stripe: () => ({ ...sub, customer: "cus_other" }) }));
  await wh.handle(await stripeReq(mk({ client_reference_id: UID, metadata: { uid: UID } })), deps);
  assert.equal(applied.length, 0);
});
await test("stripe: status mapping (trialing/active/past_due grace, canceled, unpaid, incomplete)", async () => {
  const run = async (status, extra = {}) => {
    const { deps, applied } = whDeps();
    await wh.handle(await stripeReq({ id: "evt_" + status, type: "customer.subscription.updated", created: S, data: { object: { customer: "cus_1", status, current_period_end: S + 86400, ...extra } } }), deps);
    return applied[0];
  };
  assert.equal((await run("trialing", { trial_end: S + 86400 })).state, "active");
  // not charged yet (a locked-in offer): Pro, but no Studyboard AI Pro until the first payment, so subscribe-and-cancel gets no free AI
  const tr = await run("trialing", { trial_end: S + 86400 }); assert.equal(tr.ai, false, "trialing: Studyboard AI Pro waits for the first payment");
  assert.equal((await run("active")).ai, true, "active: Studyboard AI Pro included");
  assert.equal((await run("active")).state, "active");
  assert.equal((await run("active", { cancel_at_period_end: true })).will_renew, false);
  const pd = await run("past_due"); assert.equal(pd.state, "active"); assert.equal(pd.pro_until, new Date(NOW + 4 * 86400e3).toISOString());
  for (const s of ["canceled", "unpaid", "incomplete_expired", "paused"]) assert.equal((await run(s)).state, "ended", s);
  assert.equal(await run("incomplete"), undefined);
});
await test("stripe: invoice.paid extends; refunds and disputes revoke; won dispute clears", async () => {
  let { deps, applied } = whDeps();
  await wh.handle(await stripeReq({ id: "evt_i", type: "invoice.paid", created: S, data: { object: { customer: "cus_1", subscription: "sub_1", lines: { data: [{ period: { end: S + 10 * 86400 } }] } } } }), deps);
  assert.equal(applied[0].state, "extend");
  assert.equal(applied[0].ai, undefined, "a $0 invoice (a period not charged yet) leaves Studyboard AI Pro as it is");
  ({ deps, applied } = whDeps());
  await wh.handle(await stripeReq({ id: "evt_ip", type: "invoice.paid", created: S, data: { object: { customer: "cus_1", subscription: "sub_1", amount_paid: 4499, lines: { data: [{ period: { end: S + 10 * 86400 } }] } } } }), deps);
  assert.equal(applied[0].ai, true, "the first real payment turns Studyboard AI Pro on");
  ({ deps, applied } = whDeps());
  await wh.handle(await stripeReq({ id: "evt_i2", type: "invoice.paid", created: S, data: { object: { customer: "cus_1", lines: { data: [{ period: { end: S + 10 * 86400 } }] } } } }), deps);
  assert.equal(applied.length, 0);
  ({ deps, applied } = whDeps());
  await wh.handle(await stripeReq({ id: "evt_r", type: "charge.refunded", created: S, data: { object: { customer: "cus_1", refunded: true } } }), deps);
  await wh.handle(await stripeReq({ id: "evt_r2", type: "charge.refunded", created: S, data: { object: { customer: "cus_1", refunded: false } } }), deps);
  assert.deepEqual(applied.map(a => a.state), ["revoke"]);
  ({ deps, applied } = whDeps({ stripe: () => ({ customer: "cus_1" }) }));
  await wh.handle(await stripeReq({ id: "evt_d", type: "charge.dispute.created", created: S, data: { object: { charge: "ch_1" } } }), deps);
  await wh.handle(await stripeReq({ id: "evt_d2", type: "charge.dispute.closed", created: S, data: { object: { charge: "ch_1", status: "won" } } }), deps);
  await wh.handle(await stripeReq({ id: "evt_d3", type: "charge.dispute.closed", created: S, data: { object: { charge: "ch_1", status: "lost" } } }), deps);
  assert.deepEqual(applied.map(a => a.state), ["revoke", "unrevoke"]);
});
await test("stripe: a change of plan is read from what's charged, not from the refund of the old plan", async () => {
  const D = 86400, env = { STRIPE_PRICE_PLUS: "price_PLUS", STRIPE_PRICE_MONTHLY: "price_M", STRIPE_PRICE_YEARLY: "price_Y" };
  const line = (price, amount, start, end) => ({ amount, price: { id: price }, period: { start: S + start * D, end: S + end * D } });
  const run = async (lines, amount_paid = 400) => {
    const { deps, applied } = whDeps({ env });
    await wh.handle(await stripeReq({ id: "evt_up", type: "invoice.paid", created: S, data: { object: { customer: "cus_1", subscription: "sub_1", billing_reason: "subscription_update", amount_paid, lines: { data: lines } } } }), deps);
    return applied[0];
  };
  let a = await run([line("price_PLUS", -150, 0, 15), line("price_M", 350, 0, 15)]);
  assert.equal(a.ai, true, "Plus to Pro: Studyboard AI Pro is on"); assert.equal(a.term, "monthly");
  a = await run([line("price_M", -350, 0, 15), line("price_PLUS", 150, 0, 15)]);
  assert.equal(a.ai, false, "Pro to Plus: off");
  a = await run([line("price_Y", -2500, 0, 200), line("price_M", 699, 0, 30)]);
  assert.equal(a.term, "monthly", "yearly to monthly"); assert.equal(a.pro_until, new Date(NOW + 33 * D * 1000).toISOString(), "only the month that was bought");
  a = await run([line("price_M", -350, 0, 15), line("price_Y", 4499, 0, 365)]);
  assert.equal(a.term, "yearly"); assert.equal(a.pro_until, new Date(NOW + 368 * D * 1000).toISOString());
  // changed to Pro, to Plus and back to Pro in one month, all billed with the next renewal
  a = await run([line("price_PLUS", -200, -20, 0), line("price_M", 400, -20, 0), line("price_M", -300, -15, 0), line("price_PLUS", 100, -15, 0), line("price_PLUS", -90, -10, 0), line("price_M", 250, -10, 0), line("price_M", 699, 0, 30)]);
  assert.equal(a.ai, true); assert.equal(a.pro_until, new Date(NOW + 33 * D * 1000).toISOString());
  // an ordinary renewal, and an invoice with nothing but credit, are as before
  a = await run([line("price_M", 699, 0, 30)]); assert.equal(a.term, "monthly"); assert.equal(a.ai, true);
  a = await run([line("price_M", -699, 0, 30)], 0); assert.equal(a.state, "extend"); assert.equal(a.paid, undefined);
});
await test("stripe: a failed renewal keeps Pro 3 days past the time paid for; a failed plan change, or an unknown reason, takes nothing", async () => {
  const D = 86400, sub = { id: "sub_1", customer: "cus_1", status: "past_due", latest_invoice: "in_1", items: { data: [{ current_period_start: S - 3600, current_period_end: S + 365 * D, price: { id: "price_Y" } }] } };
  const run = async (inv, o = {}) => {
    const { deps, applied, stripeCalls } = whDeps({ stripe: u => (u.includes("/invoices/in_1") ? inv : {}) });
    const r = await wh.handle(await stripeReq({ id: "evt_pd", type: "customer.subscription.updated", created: S, data: { object: { ...sub, ...o } } }), deps);
    assert.equal(r.status, 200); return { ...applied[0], calls: stripeCalls.length };
  };
  const paidEnd = new Date((S - 3600 + 3 * D) * 1000).toISOString(), full = new Date((S + 368 * D) * 1000).toISOString();
  for (const status of ["open", "uncollectible", "draft"]) {
    const a = await run({ id: "in_1", status, billing_reason: "subscription_cycle" });
    assert.equal(a.state, "active"); assert.equal(a.pro_until, paidEnd, status);
  }
  assert.equal((await run({ id: "in_1", status: "open", billing_reason: "subscription_update" })).pro_until, full, "the year was paid for; only the change of plan wasn't");
  assert.equal((await run({ id: "in_1", status: "paid", billing_reason: "subscription_cycle" })).pro_until, full, "paid since");
  assert.equal((await run({ id: "in_1", status: "void", billing_reason: "subscription_cycle" })).pro_until, full, "let off");
  assert.equal((await run({})).pro_until, full, "the invoice can't be read: nothing is taken away");
  assert.equal((await run({}, { latest_invoice: null })).pro_until, full);
  assert.equal((await run({}, { status: "active" })).calls, 0, "an active plan asks Stripe nothing");
  // an order the events really come in: the card fails, then the payment goes through
  const { deps, applied } = whDeps();
  await wh.handle(await stripeReq({ id: "evt_ok", type: "invoice.paid", created: S, data: { object: { customer: "cus_1", subscription: "sub_1", amount_paid: 4499, lines: { data: [{ amount: 4499, price: { id: "price_Y" }, period: { start: S - 3600, end: S + 365 * D } }] } } } }), deps);
  assert.equal(applied[0].state, "extend"); assert.equal(applied[0].pro_until, full, "Pro is back");
});
await test("stripe: one of two subscriptions ending keeps Pro while the other is paid for", async () => {
  const D = 86400, other = (o = {}) => ({ id: "sub_2", customer: "cus_1", status: "active", current_period_start: S - 5 * D, current_period_end: S + 25 * D, items: { data: [{ price: { id: "price_M" } }] }, ...o });
  const run = async (list, o = {}, type = "customer.subscription.deleted") => {
    const { deps, applied } = whDeps({ stripe: u => (u.includes("/subscriptions?") ? list : {}) });
    const r = await wh.handle(await stripeReq({ id: "evt_end", type, created: S, data: { object: { id: "sub_1", customer: "cus_1", status: "canceled", current_period_end: S + 300 * D, ...o } } }), deps);
    assert.equal(r.status, 200); assert.equal(applied.length, 1); assert.equal(applied[0].event_id, "evt_end"); return applied[0];
  };
  const kept = new Date((S + 28 * D) * 1000).toISOString();
  let a = await run({ data: [{ id: "sub_1", customer: "cus_1", status: "active", current_period_end: S + 300 * D }, other()] });
  assert.equal(a.state, "active"); assert.equal(a.pro_until, kept, "the other plan's time, never the ended one's");
  assert.equal((await run({ data: [other()] }, { status: "unpaid" }, "customer.subscription.updated")).state, "active");
  assert.equal((await run({ data: [other({ current_period_end: S + 2 * D }), other({ id: "sub_3" })] })).pro_until, kept, "the one that lasts longest");
  // nothing else is paid for: ended, as before
  for (const list of [{ data: [] }, {}, { data: [other({ status: "canceled" })] }, { data: [other({ status: "incomplete" })] }, { data: [other({ customer: "cus_9" })] }, { data: [other({ current_period_end: S - 9 * D })] }]) assert.equal((await run(list)).state, "ended", JSON.stringify(list));
});
await test("stripe: a won dispute gives back the plan still paid for, once, and a retry finishes what a failure cut short", async () => {
  const D = 86400, won = { id: "evt_w", type: "charge.dispute.closed", created: S, data: { object: { charge: "ch_1", status: "won" } } };
  const st = list => u => (u.includes("/charges/") ? { customer: "cus_1" } : u.includes("/subscriptions?") ? list : {});
  let m = whDeps({ stripe: st({ data: [{ id: "sub_1", customer: "cus_1", status: "active", current_period_end: S + 200 * D, items: { data: [{ price: { id: "price_Y" } }] } }] }) });
  await wh.handle(await stripeReq(won), m.deps);
  assert.deepEqual(m.applied.map(a => [a.event_id, a.state]), [["evt_w", "unrevoke"], ["evt_w:restore", "active"]]);
  assert.equal(m.applied[1].pro_until, new Date((S + 203 * D) * 1000).toISOString()); assert.equal(m.applied[1].ai, true); assert.equal(m.applied[1].paid, undefined, "not a new payment");
  assert.ok(!m.applied[1].fresh, "a refund made since then still counts");
  m = whDeps({ stripe: st({ data: [{ id: "sub_1", customer: "cus_1", status: "canceled", current_period_end: S + 200 * D }] }) });
  await wh.handle(await stripeReq(won), m.deps); assert.deepEqual(m.applied.map(a => a.state), ["unrevoke"], "cancelled since: nothing to give back");
});
await test("stripe: Stripe busy or down is answered 500, so the event comes again (a dispute is never lost)", async () => {
  const D = 86400;
  for (const status of [429, 500, 503]) for (const ev of [
    { id: "evt_x1", type: "charge.dispute.created", created: S, data: { object: { charge: "ch_1" } } },
    { id: "evt_x2", type: "charge.dispute.closed", created: S, data: { object: { charge: "ch_1", status: "won" } } },
    { id: "evt_x3", type: "customer.subscription.deleted", created: S, data: { object: { id: "sub_1", customer: "cus_1", status: "canceled" } } },
    { id: "evt_x4", type: "checkout.session.completed", created: S, data: { object: { mode: "subscription", payment_status: "paid", amount_total: 4499, customer: "cus_1", subscription: "sub_1", client_reference_id: UID, metadata: { uid: UID } } } }]) {
    const { deps, applied } = whDeps(), f = deps.fetch;
    deps.fetch = async (u, i) => (String(u).startsWith("https://api.stripe.com/") ? new Response("{}", { status }) : f(u, i));
    assert.equal((await wh.handle(await stripeReq(ev), deps)).status, 500, ev.type + " " + status); assert.equal(applied.length, 0, ev.type);
  }
  // a key that isn't allowed to look isn't a hiccup: answered as before
  const { deps, applied } = whDeps(), f = deps.fetch;
  deps.fetch = async (u, i) => (String(u).startsWith("https://api.stripe.com/") ? new Response("{}", { status: 403 }) : f(u, i));
  assert.equal((await wh.handle(await stripeReq({ id: "evt_x5", type: "customer.subscription.deleted", created: S, data: { object: { id: "sub_1", customer: "cus_1", status: "canceled", current_period_end: S + D } } }), deps)).status, 200);
  assert.equal(applied[0].state, "ended");
});
await test("stripe: errors are generic and keys never reach the log", async () => {
  const logs = [];
  const { deps } = whDeps();
  deps.fetch = async () => new Response("secret body sk_live_abc", { status: 500 });
  deps.log = (...a) => logs.push(a.join(" "));
  const r = await wh.handle(await stripeReq({ id: "evt_e", type: "customer.subscription.updated", created: S, data: { object: { customer: "cus_1", status: "active", current_period_end: S + 1 } } }), deps);
  assert.equal(r.status, 500); assert.deepEqual(await r.json(), { error: "server error, please retry" });
  assert.ok(!logs.join("").includes("sk_live"));
});
await test("stripe: the body is capped while it arrives (chunked, no Content-Length), and the signed raw text is unchanged", async () => {
  const { deps, applied } = whDeps();
  const big = new ReadableStream({ start(c) { for (let i = 0; i < 1100; i++) c.enqueue(new TextEncoder().encode("x".repeat(1000))); c.close(); } });
  const r = await wh.handle(new Request("https://x/functions/v1/billing-webhook/stripe", { method: "POST", headers: { "stripe-signature": "t=1,v1=a" }, body: big, duplex: "half" }), deps);
  assert.equal(r.status, 413); assert.equal(applied.length, 0);
  const ev = { id: "evt_u", type: "customer.subscription.updated", created: S, data: { object: { customer: "cus_1", status: "active", current_period_end: S + 86400, metadata: { note: "café ✓" } } } };
  assert.equal((await wh.handle(await stripeReq(ev), deps)).status, 200); assert.equal(applied.length, 1);
});
await test("stripe: STRIPE_PRICE_IDS (optional) limits which prices give Pro; unset, any price counts", async () => {
  const subEv = (price, id = "evt_p") => ({ id, type: "customer.subscription.updated", created: S, data: { object: { customer: "cus_1", status: "active", current_period_end: S + 86400, items: { data: [{ price: { id: price } }] } } } });
  const invEv = (line) => ({ id: "evt_ip", type: "invoice.paid", created: S, data: { object: { customer: "cus_1", subscription: "sub_1", lines: { data: [{ period: { end: S + 10 * 86400 }, ...line }] } } } });
  let w = whDeps();
  await wh.handle(await stripeReq(subEv("price_other")), w.deps); assert.equal(w.applied.length, 1, "no allowlist: unchanged");
  const env = { STRIPE_PRICE_IDS: "price_legacy, price_extra", STRIPE_PRICE_MONTHLY: "price_month", STRIPE_PRICE_YEARLY: "price_year" };
  for (const ok of ["price_legacy", "price_extra", "price_month", "price_year"]) { w = whDeps({ env }); await wh.handle(await stripeReq(subEv(ok)), w.deps); assert.equal(w.applied[0]?.state, "active", ok); }
  // the yearly price before the current one ($39.99) keeps renewing, and still counts as a yearly plan
  w = whDeps({ env: { ...env, STRIPE_PRICE_YEARLY_PREV: "price_year_old" } }); await wh.handle(await stripeReq(subEv("price_year_old")), w.deps); assert.equal(w.applied[0]?.state, "active", "price_year_old");
  assert.equal(wh.termOf({ env: k => ({ STRIPE_PRICE_YEARLY_PREV: "price_year_old" })[k] ?? "" }, ["price_year_old"], 30), "yearly");
  // or kept in studyboard_config.stripe_prices (yearly, yearly_prev)
  assert.equal(wh.priceAllowed({ env: k => ({ STRIPE_PRICE_IDS: "price_x" })[k] ?? "" }, ["price_db_old"], { yearly_prev: "price_db_old" }), true);
  assert.equal(wh.termOf({ env: () => "" }, ["price_db_new"], 30, { yearly: "price_db_new" }), "yearly");
  // monthly and quarterly ids can be kept there too: allowed, and named whatever the period's length says
  assert.equal(wh.priceAllowed({ env: k => ({ STRIPE_PRICE_IDS: "price_x" })[k] ?? "" }, ["price_db_q"], { quarterly: "price_db_q" }), true);
  assert.equal(wh.termOf({ env: () => "" }, ["price_db_q"], 365, { quarterly: "price_db_q" }), "quarterly");
  assert.equal(wh.termOf({ env: () => "" }, ["price_db_m"], 365, { monthly: "price_db_m" }), "monthly");
  w = whDeps({ env });
  const r = await wh.handle(await stripeReq(subEv("price_cheap")), w.deps);
  assert.equal(r.status, 200); assert.equal(w.applied.length, 0, "another price is ignored");
  await wh.handle(await stripeReq({ ...subEv("price_cheap", "evt_del"), type: "customer.subscription.deleted" }), w.deps);
  assert.deepEqual(w.applied.map(a => a.state), ["ended"], "ending a subscription still counts");
  w = whDeps({ env });
  await wh.handle(await stripeReq(invEv({ price: { id: "price_cheap" } })), w.deps);
  await wh.handle(await stripeReq({ ...invEv({ pricing: { price_details: { price: "price_month" } } }), id: "evt_ip2" }), w.deps);
  await wh.handle(await stripeReq({ ...invEv({ price: { id: "price_year" } }), id: "evt_ip3" }), w.deps);
  assert.deepEqual(w.applied.map(a => a.event_id), ["evt_ip2", "evt_ip3"], "invoices: old and new line shapes");
  w = whDeps({ env, stripe: () => ({ status: "active", customer: "cus_1", current_period_end: S + 86400, items: { data: [{ price: { id: "price_cheap" } }] } }) });
  await wh.handle(await stripeReq({ id: "evt_cc", type: "checkout.session.completed", created: S, data: { object: { mode: "subscription", payment_status: "paid", customer: "cus_1", subscription: "sub_1", client_reference_id: UID, metadata: { uid: UID } } } }), w.deps);
  assert.equal(w.applied.length, 0, "a checkout for another price gives nothing");
});
await test("stripe: only money taken counts for Founders and Early Supporters, with the plan's length", async () => {
  const inv = (o) => ({ id: "evt_pay", type: "invoice.paid", created: S, data: { object: { customer: "cus_1", subscription: "sub_1", ...o } } });
  const line = (days, price) => ({ period: { start: S, end: S + days * 86400 }, ...(price ? { price: { id: price } } : {}) });
  let { deps, applied } = whDeps();
  await wh.handle(await stripeReq(inv({ amount_paid: 2999, lines: { data: [line(365)] } })), deps);
  assert.equal(applied[0].paid, true); assert.equal(applied[0].term, "yearly");
  ({ deps, applied } = whDeps());
  await wh.handle(await stripeReq(inv({ amount_paid: 1199, lines: { data: [line(90)] } })), deps);
  assert.equal(applied[0].term, "quarterly");
  ({ deps, applied } = whDeps());
  await wh.handle(await stripeReq(inv({ amount_paid: 1599, lines: { data: [line(122)] } })), deps);
  assert.equal(applied[0].term, "quarterly", "the old 4-month semester plan counts as quarterly");
  ({ deps, applied } = whDeps({ env: { STRIPE_PRICE_SEMESTER: "price_sem_old" } }));
  await wh.handle(await stripeReq(inv({ amount_paid: 1599, lines: { data: [line(20, "price_sem_old")] } })), deps);
  assert.equal(applied[0].term, "quarterly", "the old semester price id counts as quarterly");
  ({ deps, applied } = whDeps());
  await wh.handle(await stripeReq(inv({ amount_paid: 399, lines: { data: [line(31)] } })), deps);
  assert.equal(applied[0].term, "monthly");
  ({ deps, applied } = whDeps({ env: { STRIPE_PRICE_YEARLY: "price_y" } }));
  await wh.handle(await stripeReq(inv({ amount_paid: 2999, lines: { data: [line(20, "price_y")] } })), deps);
  assert.equal(applied[0].term, "yearly", "the price id wins over the period length");
  ({ deps, applied } = whDeps());
  await wh.handle(await stripeReq(inv({ amount_paid: 0, lines: { data: [line(365)] } })), deps);
  assert.equal(applied[0].state, "extend"); assert.equal(applied[0].paid, undefined, "a $0 invoice (trial) is not a payment");
  // Checkout: a paid yearly checkout counts; a trial checkout doesn't
  const sub = (status) => ({ status, customer: "cus_1", current_period_start: S, current_period_end: S + 365 * 86400, items: { data: [{ price: { id: "price_x", recurring: { interval: "year", interval_count: 1 } } }] } });
  const co = (o) => ({ id: "evt_co", type: "checkout.session.completed", created: S, data: { object: { mode: "subscription", customer: "cus_1", subscription: "sub_1", client_reference_id: UID, metadata: { uid: UID }, ...o } } });
  ({ deps, applied } = whDeps({ stripe: () => sub("active") }));
  await wh.handle(await stripeReq(co({ payment_status: "paid", amount_total: 2999 })), deps);
  assert.equal(applied[0].paid, true); assert.equal(applied[0].term, "yearly");
  ({ deps, applied } = whDeps({ stripe: () => sub("trialing") }));
  await wh.handle(await stripeReq(co({ payment_status: "no_payment_required", amount_total: 0 })), deps);
  assert.equal(applied[0].paid, undefined);
  // Subscription updates never count on their own
  ({ deps, applied } = whDeps());
  await wh.handle(await stripeReq({ id: "evt_su", type: "customer.subscription.updated", created: S, data: { object: { customer: "cus_1", status: "active", current_period_end: S + 86400 } } }), deps);
  assert.equal(applied[0].paid, undefined);
});
const rcReq = (event, auth = "Bearer rc-secret-rc-secret-rc") => new Request("https://x/functions/v1/billing-webhook/revenuecat", { method: "POST", headers: { authorization: auth }, body: JSON.stringify({ event }) });
await test("revenuecat: a paid purchase counts with its length; a store trial or a $0 price doesn't", async () => {
  const base = { app_user_id: UID, store: "APP_STORE", event_timestamp_ms: NOW, environment: "PRODUCTION", purchased_at_ms: NOW };
  let { deps, applied } = whDeps();
  await wh.handle(rcReq({ ...base, id: "rcp1", type: "INITIAL_PURCHASE", period_type: "NORMAL", price: 29.99, expiration_at_ms: NOW + 365 * 86400e3 }), deps);
  assert.equal(applied[0].paid, true); assert.equal(applied[0].term, "yearly");
  ({ deps, applied } = whDeps());
  await wh.handle(rcReq({ ...base, id: "rcp2", type: "RENEWAL", period_type: "NORMAL", price: 3.99, expiration_at_ms: NOW + 30 * 86400e3 }), deps);
  assert.equal(applied[0].term, "monthly");
  ({ deps, applied } = whDeps());
  await wh.handle(rcReq({ ...base, id: "rcp2q", type: "INITIAL_PURCHASE", period_type: "NORMAL", price: 11.99, expiration_at_ms: NOW + 89 * 86400e3 }), deps);
  assert.equal(applied[0].term, "quarterly", "a store's 3 months (89 days across February) is quarterly");
  ({ deps, applied } = whDeps());
  await wh.handle(rcReq({ ...base, id: "rcp3", type: "INITIAL_PURCHASE", period_type: "TRIAL", price: 0, expiration_at_ms: NOW + 7 * 86400e3 }), deps);
  assert.equal(applied[0].paid, undefined);
  assert.equal(applied[0].ai, false, "a store's free trial doesn't include paid Pro's Studyboard AI");
  ({ deps, applied } = whDeps());
  await wh.handle(rcReq({ ...base, id: "rcp3t", type: "TEMPORARY_ENTITLEMENT_GRANT", expiration_at_ms: NOW + 2 * 86400e3 }), deps);
  assert.equal(applied[0].ai, false, "nor a grant the store made without a payment");
  ({ deps, applied } = whDeps());
  await wh.handle(rcReq({ ...base, id: "rcp3u", type: "UNCANCELLATION", period_type: "TRIAL", expiration_at_ms: NOW + 5 * 86400e3 }), deps);
  assert.equal(applied[0].ai, false, "nor a trial that was cancelled and then wasn't");
  ({ deps, applied } = whDeps());
  await wh.handle(rcReq({ ...base, id: "rcp3r", type: "RENEWAL", period_type: "NORMAL", price: 3.99, expiration_at_ms: NOW + 30 * 86400e3 }), deps);
  assert.equal(applied[0].ai, undefined, "the first paid renewal: AI included as usual");
  ({ deps, applied } = whDeps());
  await wh.handle(rcReq({ ...base, id: "rcp4", type: "UNCANCELLATION", expiration_at_ms: NOW + 30 * 86400e3 }), deps);
  assert.equal(applied[0].paid, undefined);
});
await test("revenuecat: the old store semester plan (paid once) gives Pro for 4 months, never for good", async () => {
  const base = { app_user_id: UID, store: "APP_STORE", event_timestamp_ms: NOW, environment: "PRODUCTION", purchased_at_ms: Date.UTC(2026, 8, 1) };
  let { deps, applied } = whDeps();
  await wh.handle(rcReq({ ...base, id: "rcs1", type: "NON_RENEWING_PURCHASE", product_id: "studyboard_pro_semester", price: 12.99 }), deps);
  assert.equal(applied[0].state, "active"); assert.equal(applied[0].will_renew, false); assert.equal(applied[0].paid, true); assert.equal(applied[0].term, "quarterly");
  assert.equal(applied[0].pro_until, new Date(Date.UTC(2027, 0, 1) + 3 * 86400e3).toISOString(), "Sep 1 + 4 months (+3 days grace)");
  ({ deps, applied } = whDeps({ env: { RC_SEMESTER_PRODUCTS: "sb_term" } }));
  await wh.handle(rcReq({ ...base, id: "rcs2", type: "NON_RENEWING_PURCHASE", product_id: "sb_term", price: 12.99 }), deps);
  assert.equal(applied[0].term, "quarterly", "a product named in RC_SEMESTER_PRODUCTS");
  ({ deps, applied } = whDeps());
  await wh.handle(rcReq({ ...base, id: "rcs3", type: "NON_RENEWING_PURCHASE", product_id: "studyboard_pro_semester", price: 0 }), deps);
  assert.equal(applied[0].state, "active"); assert.equal(applied[0].paid, undefined, "a $0 purchase isn't a payment");
});
await test("revenuecat: Bucks bought in the App Store grant their pack once per transaction, a refund takes them back, Pro never changes", async () => {
  const base = { app_user_id: UID, store: "APP_STORE", event_timestamp_ms: NOW, environment: "PRODUCTION", purchased_at_ms: NOW };
  assert.equal(wh.bucksPack("studyboard_credits_600"), "credits_600");
  assert.equal(wh.bucksPack("studyboard_pro_semester"), ""); assert.equal(wh.bucksPack("credits_600"), ""); assert.equal(wh.bucksPack("studyboard_credits_x"), "");
  let { deps, applied, credits } = whDeps({ credits: () => "granted" });
  let r = await wh.handle(rcReq({ ...base, id: "rcb1", type: "NON_RENEWING_PURCHASE", product_id: "studyboard_credits_600", transaction_id: "2000000123456789", price: 4.99 }), deps);
  assert.deepEqual(await r.json(), { ok: "granted" });
  assert.equal(applied.length, 0, "a Bucks purchase is never lifetime Pro");
  assert.equal(credits[0][0], "studyboard_credits_store_order");
  assert.deepEqual(credits[0][1].p, { txn: "2000000123456789", uid: UID, pack: "credits_600", store: "apple", amount: 499, currency: "usd" });
  // a refund through Apple takes the Bucks back, and doesn't revoke Pro
  ({ deps, applied, credits } = whDeps({ credits: () => "reversed" }));
  r = await wh.handle(rcReq({ ...base, id: "rcb2", type: "CANCELLATION", cancel_reason: "CUSTOMER_SUPPORT", product_id: "studyboard_credits_600", transaction_id: "2000000123456789" }), deps);
  assert.deepEqual(await r.json(), { ok: "reversed" }); assert.equal(applied.length, 0);
  assert.equal(credits[0][0], "studyboard_credits_reverse"); assert.deepEqual(credits[0][1], { p_payment_intent: "store:2000000123456789", p_ref: "rcb2" });
  // nothing paid, no transaction id, or not a refund: nothing happens
  for (const ev of [{ type: "NON_RENEWING_PURCHASE", price: 0, transaction_id: "1" }, { type: "NON_RENEWING_PURCHASE", price: 1.29 }, { type: "CANCELLATION", cancel_reason: "UNSUBSCRIBE", transaction_id: "1" }, { type: "EXPIRATION", transaction_id: "1" }]) {
    ({ deps, applied, credits } = whDeps({ credits: () => "granted" }));
    await wh.handle(rcReq({ ...base, id: "rcb3", product_id: "studyboard_credits_100", ...ev }), deps);
    assert.equal(credits.length, 0, JSON.stringify(ev)); assert.equal(applied.length, 0, JSON.stringify(ev));
  }
});
await test("revenuecat: authorization is checked (constant time), sandbox ignored, events mapped", async () => {
  const ev = { id: "rc1", type: "INITIAL_PURCHASE", app_user_id: UID, store: "APP_STORE", expiration_at_ms: NOW + 86400e3, event_timestamp_ms: NOW, environment: "PRODUCTION", period_type: "TRIAL" };
  for (const auth of ["", "Bearer wrong", "Bearer rc-secret-rc-secret-r", "rc-secret-rc-secret-rcX"]) {
    const { deps, applied } = whDeps();
    assert.equal((await wh.handle(rcReq(ev, auth), deps)).status, 401); assert.equal(applied.length, 0);
  }
  let { deps, applied } = whDeps({ env: { REVENUECAT_WEBHOOK_AUTH: "" } });
  assert.equal((await wh.handle(rcReq(ev, "Bearer "), deps)).status, 401);
  ({ deps, applied } = whDeps());
  await wh.handle(rcReq(ev), deps);
  assert.equal(applied[0].state, "active"); assert.equal(applied[0].source, "apple"); assert.equal(applied[0].fresh, true); assert.ok(applied[0].trial_until);
  ({ deps, applied } = whDeps());
  await wh.handle(rcReq({ ...ev, id: "rc2", environment: "SANDBOX" }), deps);
  assert.equal(applied.length, 0);
  await wh.handle(rcReq({ ...ev, id: "rc3", app_user_id: "$RCAnonymousID:abc", aliases: [] }), deps);
  assert.equal(applied.length, 0);
  await wh.handle(rcReq({ id: "rc4", type: "CANCELLATION", app_user_id: UID, store: "APP_STORE", cancel_reason: "CUSTOMER_SUPPORT", event_timestamp_ms: NOW }), deps);
  await wh.handle(rcReq({ id: "rc5", type: "CANCELLATION", app_user_id: UID, store: "APP_STORE", cancel_reason: "UNSUBSCRIBE", event_timestamp_ms: NOW }), deps);
  await wh.handle(rcReq({ id: "rc6", type: "EXPIRATION", app_user_id: UID, store: "PLAY_STORE", event_timestamp_ms: NOW }), deps);
  assert.deepEqual(applied.map(a => a.state), ["revoke", "renew_off", "ended"]);
});


// -- Studyboard Credits and Studyboard Plus (billing-webhook)
const PLUS = "price_PLUS1";
await test("credits: a paid credit checkout grants the pack once, with the price Stripe says was paid", async () => {
  const sess = { id: "cs_live_1", mode: "payment", payment_status: "paid", client_reference_id: UID, metadata: { uid: UID, kind: "credits", pack: "credits_1300" }, payment_intent: "pi_1", amount_total: 999, currency: "usd", customer: "cus_1" };
  const { deps, applied, credits, stripeCalls } = whDeps({ stripe: u => u.includes("/line_items") ? { data: [{ price: { id: "price_PACK1300" } }] } : {}, credits: () => "granted" });
  const r = await wh.handle(await stripeReq({ id: "evt_cr", type: "checkout.session.completed", created: S, data: { object: sess } }), deps);
  assert.equal(r.status, 200); assert.deepEqual(await r.json(), { ok: "granted" });
  assert.equal(applied.length, 0, "a credit purchase never changes Pro");
  assert.equal(credits[0][0], "studyboard_credits_order");
  assert.deepEqual(credits[0][1].p, { session: "cs_live_1", uid: UID, pack: "credits_1300", price: "price_PACK1300", payment_intent: "pi_1", amount: 999, currency: "usd" });
  assert.ok(stripeCalls[0].includes("checkout/sessions/cs_live_1/line_items"));
});
await test("credits: unpaid, someone else's, or not-ours checkouts give nothing; async payment success counts", async () => {
  const base = { id: "cs_2", mode: "payment", payment_status: "paid", client_reference_id: UID, metadata: { uid: UID, kind: "credits", pack: "credits_100" }, payment_intent: "pi_2" };
  for (const o of [{ payment_status: "unpaid" }, { metadata: { uid: OTHER, kind: "credits", pack: "credits_100" } }, { metadata: { uid: UID, pack: "credits_100" } }, { client_reference_id: "x" }]) {
    const { deps, credits, applied } = whDeps({ stripe: () => ({ data: [{ price: { id: "price_X" } }] }) });
    const r = await wh.handle(await stripeReq({ id: "evt_c2", type: "checkout.session.completed", created: S, data: { object: { ...base, ...o } } }), deps);
    assert.equal(r.status, 200); assert.equal(credits.length, 0, JSON.stringify(o)); assert.equal(applied.length, 0);
  }
  const { deps, credits } = whDeps({ stripe: () => ({ data: [{ price: { id: "price_X" } }] }), credits: () => "granted" });
  await wh.handle(await stripeReq({ id: "evt_c3", type: "checkout.session.async_payment_succeeded", created: S, data: { object: base } }), deps);
  assert.equal(credits.length, 1);
  // line items Stripe couldn't give: a 500, so Stripe tries again later
  const none = whDeps({ stripe: () => ({}) });
  assert.equal((await wh.handle(await stripeReq({ id: "evt_c4", type: "checkout.session.completed", created: S, data: { object: base } }), none.deps)).status, 500);
});
await test("credits: a refunded or disputed credit pack takes credits back and never revokes Pro; a Pro charge still does", async () => {
  let { deps, applied, credits } = whDeps({ credits: (fn, b) => b.p_payment_intent === "pi_cr" ? "reversed" : "not_credits" });
  await wh.handle(await stripeReq({ id: "evt_rf1", type: "charge.refunded", created: S, data: { object: { customer: "cus_1", refunded: true, payment_intent: "pi_cr" } } }), deps);
  assert.equal(applied.length, 0); assert.deepEqual(credits[0], ["studyboard_credits_reverse", { p_payment_intent: "pi_cr", p_ref: "evt_rf1" }]);
  await wh.handle(await stripeReq({ id: "evt_rf2", type: "charge.refunded", created: S, data: { object: { customer: "cus_1", refunded: true, payment_intent: "pi_pro" } } }), deps);
  assert.deepEqual(applied.map(a => a.state), ["revoke"]);
  ({ deps, applied, credits } = whDeps({ stripe: () => ({ customer: "cus_1", payment_intent: "pi_cr" }), credits: fn => fn === "studyboard_credits_reverse" ? "reversed" : "restored" }));
  await wh.handle(await stripeReq({ id: "evt_dp1", type: "charge.dispute.created", created: S, data: { object: { charge: "ch_1" } } }), deps);
  await wh.handle(await stripeReq({ id: "evt_dp2", type: "charge.dispute.closed", created: S, data: { object: { charge: "ch_1", status: "won", payment_intent: "pi_cr" } } }), deps);
  assert.equal(applied.length, 0); assert.deepEqual(credits.map(c => c[0]), ["studyboard_credits_reverse", "studyboard_credits_restore"]);
  // before supabase-credits.sql is run (404), refunds work as before
  ({ deps, applied } = whDeps({ credits: () => 404 }));
  await wh.handle(await stripeReq({ id: "evt_rf3", type: "charge.refunded", created: S, data: { object: { customer: "cus_1", refunded: true, payment_intent: "pi_9" } } }), deps);
  assert.deepEqual(applied.map(a => a.state), ["revoke"]);
});
await test("plus: a Studyboard Plus price (secret or database) means no Studyboard AI; Pro prices keep it", async () => {
  const subEv = (price, id) => ({ id, type: "customer.subscription.updated", created: S, data: { object: { customer: "cus_1", status: "active", current_period_end: S + 86400, items: { data: [{ price: { id: price } }] } } } });
  let x = whDeps({ dbPrices: { plus_monthly: PLUS } });
  await wh.handle(await stripeReq(subEv(PLUS, "evt_pl1")), x.deps);
  await wh.handle(await stripeReq(subEv("price_MONTH1", "evt_pl2")), x.deps);
  assert.deepEqual(x.applied.map(a => a.ai), [false, true]);
  x = whDeps({ env: { STRIPE_PRICE_PLUS: PLUS } });
  await wh.handle(await stripeReq(subEv(PLUS, "evt_pl3")), x.deps);
  assert.equal(x.applied[0].ai, false);
  // renewals carry it too, and the price allowlist lets Plus in
  x = whDeps({ dbPrices: { plus_monthly: PLUS }, env: { STRIPE_PRICE_IDS: "price_MONTH1" } });
  await wh.handle(await stripeReq({ id: "evt_pl4", type: "invoice.paid", created: S, data: { object: { customer: "cus_1", subscription: "sub_1", amount_paid: 299, lines: { data: [{ period: { start: S, end: S + 30 * 86400 }, price: { id: PLUS } }] } } } }), x.deps);
  assert.equal(x.applied[0].state, "extend"); assert.equal(x.applied[0].ai, false); assert.equal(x.applied[0].term, "monthly");
  await wh.handle(await stripeReq(subEv("price_OTHER", "evt_pl5")), x.deps);
  assert.equal(x.applied.length, 1, "an unknown price is still refused when STRIPE_PRICE_IDS is set");
});

// -- create-checkout / create-portal-session
const SITE = "https://studyboard.example";
function coDeps(extra = {}) {
  const stripeBodies = []; const rest = [];
  const env = (k) => ({ SUPABASE_URL: "https://x.supabase.co", SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "svc", STRIPE_SECRET_KEY: "sk_test_x",
    STRIPE_PRICE_MONTHLY: "price_MONTH1", STRIPE_PRICE_YEARLY: "price_YEAR1", SITE_ORIGINS: SITE, ...extra.env }[k] ?? "");
  const f = async (url, init = {}) => {
    url = String(url);
    if (url.endsWith("/auth/v1/user")) return new Response(JSON.stringify({ id: UID, email: "a@b.co", email_confirmed_at: extra.unconfirmed ? null : "2026-01-01" }));
    if (url.includes("rpc/studyboard_plan_rate_hit")) return new Response(JSON.stringify(extra.limited ? false : true));
    if (url.includes("rpc/studyboard_trial_used")) { rest.push(["TRIAL", url, init.body]); return extra.trialFn === "missing" ? new Response("{}", { status: 404 }) : extra.trialFn === "down" ? new Response("{}", { status: 503 }) : new Response(JSON.stringify(!!extra.trialUsed)); }
    if (url.includes("studyboard_config")) return new Response(JSON.stringify([{ key: "site_url", value: extra.siteUrl ?? "" }, { key: "prices", value: extra.prices ?? { trialDays: 7, checkoutTrialDays: 7 } }, ...(extra.cfg || [])]));
    if (url.includes("studyboard_credit_packs")) { rest.push(["PACK", url]); return new Response(JSON.stringify(/pack_id=eq\.credits_600&/.test(url) ? [{ pack_id: "credits_600", credits: 600, stripe_price_id: "price_PACK600" }] : [])); }
    if (url.includes("studyboard_entitlements")) return new Response(JSON.stringify(extra.ent ? [extra.ent] : []));
    if (url.includes("studyboard_billing_customers")) { rest.push([init.method || "GET", url]); return new Response(JSON.stringify(init.method === "POST" ? [] : extra.customer ? [{ stripe_customer_id: extra.customer }] : (rest.filter(r => r[0] === "POST").length ? [{ stripe_customer_id: "cus_new" }] : []))); }
    if (url === "https://api.stripe.com/v1/customers") { stripeBodies.push(["customers", init.body]); return new Response(JSON.stringify({ id: "cus_new" })); }
    if (url === "https://api.stripe.com/v1/checkout/sessions") { stripeBodies.push(["session", init.body, init.headers]); return new Response(JSON.stringify({ url: "https://checkout.stripe.com/c/pay/abc" })); }
    if (url === "https://api.stripe.com/v1/billing_portal/sessions") { stripeBodies.push(["portal", init.body]); return new Response(JSON.stringify({ url: "https://billing.stripe.com/p/session/x" })); }
    return new Response("{}", { status: 500 });
  };
  return { deps: { env, fetch: f, now: () => NOW, log }, stripeBodies, rest };
}
const coReq = (body, headers = {}) => new Request("https://x/functions/v1/create-checkout", { method: "POST", headers: { authorization: "Bearer jwt", origin: SITE, ...headers }, body: JSON.stringify(body) });
const parse = (s) => Object.fromEntries(new URLSearchParams(s));

await test("checkout: Managed Payments is off by default and, when switched on, sends the preview version and managed_payments[enabled]", async () => {
  const off = coDeps(); await co.handle(coReq({ plan: "monthly" }), off.deps);
  const a = off.stripeBodies.find(b => b[0] === "session");
  assert.ok(!("managed_payments[enabled]" in parse(a[1]))); assert.ok(!("Stripe-Version" in a[2]));
  const on = coDeps({ env: { STRIPE_MANAGED_PAYMENTS: "1" } }); const r = await co.handle(coReq({ plan: "yearly" }), on.deps);
  assert.equal(r.status, 200);
  const b = on.stripeBodies.find(x => x[0] === "session");
  assert.equal(parse(b[1])["managed_payments[enabled]"], "true"); assert.equal(b[2]["Stripe-Version"], "2026-02-25.preview");
  assert.ok(!("Stripe-Version" in (on.stripeBodies.find(x => x[0] === "customers")[2] || {})));
});

await test("checkout: monthly creates a customer + a server-priced session with uid, trial and allowlisted urls", async () => {
  const { deps, stripeBodies } = coDeps();
  const r = await co.handle(coReq({ plan: "monthly", price: "price_EVIL", amount: 1, success_url: SITE + "/success.html?x=1", cancel_url: "https://evil.example/cancel.html", client_reference_id: OTHER }), deps);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { url: "https://checkout.stripe.com/c/pay/abc" });
  assert.equal(r.headers.get("access-control-allow-origin"), SITE);
  const cust = parse(stripeBodies.find(b => b[0] === "customers")[1]);
  assert.equal(cust.email, "a@b.co"); assert.equal(cust["metadata[uid]"], UID);
  const s = parse(stripeBodies.find(b => b[0] === "session")[1]);
  assert.equal(s.mode, "subscription"); assert.equal(s["line_items[0][price]"], "price_MONTH1"); assert.equal(s.customer, "cus_new");
  assert.equal(s.client_reference_id, UID); assert.equal(s["metadata[uid]"], UID); assert.equal(s["subscription_data[metadata][uid]"], UID);
  assert.equal(s["subscription_data[trial_period_days]"], "7");
  assert.equal(s.success_url, SITE + "/success.html?session_id={CHECKOUT_SESSION_ID}");
  assert.equal(s.cancel_url, SITE + "/cancel.html");
  assert.ok(!JSON.stringify(s).includes("EVIL") && !JSON.stringify(s).includes(OTHER));
});
await test("checkout: yearly price, no second trial, reuses the stored customer", async () => {
  const { deps, stripeBodies } = coDeps({ customer: "cus_have", ent: { plan: "free", trial_until: "2025-01-01T00:00:00Z", source: "stripe", external_id: "cus_have" } });
  const r = await co.handle(coReq({ plan: "yearly" }), deps);
  assert.equal(r.status, 200);
  assert.ok(!stripeBodies.some(b => b[0] === "customers"));
  const s = parse(stripeBodies.find(b => b[0] === "session")[1]);
  assert.equal(s["line_items[0][price]"], "price_YEAR1"); assert.equal(s.customer, "cus_have"); assert.ok(!("subscription_data[trial_period_days]" in s));
});
await test("checkout: back to school: the first-year coupon on yearly, inside a window (UTC), for anyone without a live subscription", async () => {
  // NOW is 2027-01-15, inside "01-05..02-05"
  const W = ["08-25..09-25", "01-05..02-05"], intro = { trialDays: 7, checkoutTrialDays: 0, yearly: "$44.99", yearlyIntro: "$39.99", yearlyIntroWindows: W };
  const env = { STRIPE_COUPON_YEARLY_INTRO: "YEAR1_INTRO" };
  const fresh = coDeps({ prices: intro, env });
  assert.equal((await co.handle(coReq({ plan: "yearly" }), fresh.deps)).status, 200);
  const s = parse(fresh.stripeBodies.find(b => b[0] === "session")[1]);
  assert.equal(s["line_items[0][price]"], "price_YEAR1"); assert.equal(s["discounts[0][coupon]"], "YEAR1_INTRO"); assert.ok(!("allow_promotion_codes" in s), "a coupon and promo codes can't both be on a session");
  // monthly never gets it
  const m = coDeps({ prices: intro, env }); await co.handle(coReq({ plan: "monthly" }), m.deps);
  const sm = parse(m.stripeBodies.find(b => b[0] === "session")[1]); assert.ok(!("discounts[0][coupon]" in sm)); assert.equal(sm.allow_promotion_codes, "true");
  // someone who paid before and lapsed gets it too, and so do the free weeks
  for (const ent of [{ plan: "free", source: "stripe", external_id: "cus_old", will_renew: false }, { plan: "pro", source: "welcome", trial_until: "2099-01-01T00:00:00Z" }]) {
    const x = coDeps({ prices: intro, ent, env }); assert.equal((await co.handle(coReq({ plan: "yearly" }), x.deps)).status, 200);
    assert.equal(parse(x.stripeBodies.find(b => b[0] === "session")[1])["discounts[0][coupon]"], "YEAR1_INTRO", JSON.stringify(ent));
  }
  // outside every window: the regular price, with promo codes
  const out = coDeps({ prices: { ...intro, yearlyIntroWindows: ["08-25..09-25"] }, env }); await co.handle(coReq({ plan: "yearly" }), out.deps);
  const so = parse(out.stripeBodies.find(b => b[0] === "session")[1]); assert.ok(!("discounts[0][coupon]" in so)); assert.equal(so.allow_promotion_codes, "true");
  // no windows, or no yearlyIntro: off, whatever the secret says
  for (const pr of [{ ...intro, yearlyIntroWindows: undefined }, { ...intro, yearlyIntro: "" }]) {
    const x = coDeps({ prices: pr, env }); await co.handle(coReq({ plan: "yearly" }), x.deps);
    assert.ok(!("discounts[0][coupon]" in parse(x.stripeBodies.find(b => b[0] === "session")[1])));
  }
  // the offer is on but the coupon secret is missing: no checkout at a higher price than the app showed
  const miss = coDeps({ prices: intro }); assert.equal((await co.handle(coReq({ plan: "yearly" }), miss.deps)).status, 500);
  assert.ok(!miss.stripeBodies.some(b => b[0] === "session"));
});
await test("checkout: back to school while on free Pro (a campus card's month, the free weeks): locked in now, charged when it ends", async () => {
  const W = ["01-05..02-05"], intro = { trialDays: 7, checkoutTrialDays: 7, yearly: "$44.99", yearlyIntro: "$39.99", yearlyIntroWindows: W }, env = { STRIPE_COUPON_YEARLY_INTRO: "YEAR1_INTRO" };
  const at = days => new Date(NOW + days * 86400_000).toISOString(), sec = days => String(Math.floor((NOW + days * 86400_000) / 1000));
  const run = async (ent, plan = "yearly", prices = intro) => { const x = coDeps({ prices, ent, env }); assert.equal((await co.handle(coReq({ plan }), x.deps)).status, 200); return parse(x.stripeBodies.find(b => b[0] === "session")[1]); };
  // a one-month code redeemed recently: the free month runs past the window, and billing waits for it
  let s = await run({ plan: "free", source: "code", promo_until: at(25) });
  assert.equal(s["subscription_data[trial_end]"], sec(25)); assert.equal(s["discounts[0][coupon]"], "YEAR1_INTRO"); assert.ok(!("subscription_data[trial_period_days]" in s), "one or the other, never both");
  // a grant: the same. The two free weeks: no (buying Pro during them starts it, and its payment, now)
  assert.ok(!("subscription_data[trial_end]" in await run({ plan: "free", source: "welcome", trial_until: at(9) })));
  assert.equal((await run({ plan: "free", source: "promo", grant_until: at(40) }))["subscription_data[trial_end]"], sec(40));
  // the latest of them wins
  assert.equal((await run({ plan: "pro", source: "welcome", trial_until: at(5), promo_until: at(30) }))["subscription_data[trial_end]"], sec(30));
  // under Stripe's 48 hours: charged now (and no checkout trial on top, as before for someone who's had the free weeks)
  s = await run({ plan: "pro", source: "welcome", trial_until: at(1) }); assert.ok(!("subscription_data[trial_end]" in s)); assert.ok(!("subscription_data[trial_period_days]" in s));
  // lifetime codes and grants don't defer
  assert.ok(!("subscription_data[trial_end]" in await run({ plan: "free", source: "code", promo_until: at(20), promo_lifetime: true })));
  assert.ok(!("subscription_data[trial_end]" in await run({ plan: "free", source: "promo", grant_until: at(20), grant_lifetime: true })));
  // outside a window, or on another plan: no lock-in for a code's month (and the usual checkout trial rule)
  assert.ok(!("subscription_data[trial_end]" in await run({ plan: "free", source: "code", promo_until: at(25) }, "yearly", { ...intro, yearlyIntroWindows: ["08-25..09-25"] })));
  assert.ok(!("subscription_data[trial_end]" in await run({ plan: "free", source: "code", promo_until: at(25) }, "monthly")));
  // the two free weeks, outside a window, on any plan: charged now
  const far = { ...intro, yearlyIntroWindows: ["08-25..09-25"] };
  for (const plan of ["monthly", "yearly"]) assert.ok(!("subscription_data[trial_end]" in await run({ plan: "free", source: "welcome", trial_until: at(9) }, plan, far)), plan);
});
await test("checkout: the welcome price: yearly locked in during the two free weeks, all year round, charged when they end", async () => {
  // NOW is 2027-01-15; the only window is months away
  const pr = { trialDays: 14, checkoutTrialDays: 0, yearly: "$44.99", yearlyIntro: "$39.99", yearlyIntroWindows: ["08-25..09-25"], welcomeIntro: true }, env = { STRIPE_COUPON_YEARLY_INTRO: "YEAR1_INTRO" };
  const at = days => new Date(NOW + days * 86400_000).toISOString(), sec = days => String(Math.floor((NOW + days * 86400_000) / 1000));
  const run = async (ent, plan = "yearly", prices = pr) => { const x = coDeps({ prices, ent, env }); assert.equal((await co.handle(coReq({ plan }), x.deps)).status, 200); return parse(x.stripeBodies.find(b => b[0] === "session")[1]); };
  // on the free weeks, outside every window: the coupon, and the first charge waits for the free weeks to end
  let s = await run({ plan: "free", source: "welcome", trial_until: at(13) });
  assert.equal(s["discounts[0][coupon]"], "YEAR1_INTRO"); assert.equal(s["subscription_data[trial_end]"], sec(13)); assert.ok(!("allow_promotion_codes" in s)); assert.ok(!("subscription_data[trial_period_days]" in s));
  // under Stripe's 48 hours: still the price, charged now
  s = await run({ plan: "free", source: "welcome", trial_until: at(1) }); assert.equal(s["discounts[0][coupon]"], "YEAR1_INTRO"); assert.ok(!("subscription_data[trial_end]" in s));
  // monthly and quarterly during the free weeks: as before, no coupon, charged now
  s = await run({ plan: "free", source: "welcome", trial_until: at(13) }, "monthly"); assert.ok(!("discounts[0][coupon]" in s)); assert.ok(!("subscription_data[trial_end]" in s)); assert.equal(s.allow_promotion_codes, "true");
  // once the free weeks have ended, for a free account that never had them, or for a code's month: the regular price
  for (const ent of [{ plan: "free", source: "welcome", trial_until: at(-1) }, null, { plan: "free", source: "code", trial_until: at(13) }, { plan: "free", source: "code", promo_until: at(13) }]) {
    s = await run(ent); assert.ok(!("discounts[0][coupon]" in s), JSON.stringify(ent)); assert.ok(!("subscription_data[trial_end]" in s), JSON.stringify(ent));
  }
  // welcomeIntro off (not set, or anything but true), or no yearlyIntro price: no welcome price, and no waiting
  for (const prices of [{ ...pr, welcomeIntro: undefined }, { ...pr, welcomeIntro: "true" }, { ...pr, yearlyIntro: "" }]) {
    s = await run({ plan: "free", source: "welcome", trial_until: at(13) }, "yearly", prices); assert.ok(!("discounts[0][coupon]" in s)); assert.ok(!("subscription_data[trial_end]" in s));
  }
  // inside a back-to-school window with the welcome price on: the same coupon, and the free weeks now wait too
  s = await run({ plan: "free", source: "welcome", trial_until: at(9) }, "yearly", { ...pr, yearlyIntroWindows: ["01-05..02-05"] });
  assert.equal(s["discounts[0][coupon]"], "YEAR1_INTRO"); assert.equal(s["subscription_data[trial_end]"], sec(9));
  // the offer is on but the coupon is missing: no checkout at a higher price than the app showed
  const miss = coDeps({ prices: pr, ent: { plan: "free", source: "welcome", trial_until: at(13) } }); assert.equal((await co.handle(coReq({ plan: "yearly" }), miss.deps)).status, 500);
  assert.ok(!miss.stripeBodies.some(b => b[0] === "session"));
});
await test("checkout: the yearly price and the coupon can come from studyboard_config.stripe_prices, ahead of the secrets", async () => {
  const pr = { trialDays: 7, checkoutTrialDays: 0, yearly: "$44.99", yearlyIntro: "$39.99", yearlyIntroWindows: ["01-05..02-05"] };
  const x = coDeps({ prices: pr, cfg: [{ key: "stripe_prices", value: { yearly: "price_DBYEAR", yearly_intro_coupon: "DB_COUPON" } }] });
  assert.equal((await co.handle(coReq({ plan: "yearly" }), x.deps)).status, 200);
  const s = parse(x.stripeBodies.find(b => b[0] === "session")[1]);
  assert.equal(s["line_items[0][price]"], "price_DBYEAR"); assert.equal(s["discounts[0][coupon]"], "DB_COUPON");
  // monthly still comes from its secret; a malformed id in the table falls back to the secret
  const m = coDeps({ cfg: [{ key: "stripe_prices", value: { yearly: "price_DBYEAR" } }] }); await co.handle(coReq({ plan: "monthly" }), m.deps);
  assert.equal(parse(m.stripeBodies.find(b => b[0] === "session")[1])["line_items[0][price]"], "price_MONTH1");
  // monthly and quarterly can live in the table as well, ahead of their secrets
  for (const [plan, id] of [["monthly", "price_DBMONTH"], ["quarterly", "price_DBQUARTER"]]) {
    const t = coDeps({ cfg: [{ key: "stripe_prices", value: { [plan]: id } }] }); await co.handle(coReq({ plan }), t.deps);
    assert.equal(parse(t.stripeBodies.find(b => b[0] === "session")[1])["line_items[0][price]"], id, plan);
  }
  const bad = coDeps({ cfg: [{ key: "stripe_prices", value: { yearly: "not a price" } }] }); await co.handle(coReq({ plan: "yearly" }), bad.deps);
  assert.equal(parse(bad.stripeBodies.find(b => b[0] === "session")[1])["line_items[0][price]"], "price_YEAR1");
});
await test("checkout: just for you: the first-year price for 14 days after a free month from a code ends, whatever the date", async () => {
  const OUT = ["08-25..09-25"];   // NOW (Jan 15) is outside every window here
  const pr = { trialDays: 7, checkoutTrialDays: 0, yearly: "$44.99", yearlyIntro: "$39.99", yearlyIntroWindows: OUT, codeOfferDays: 14 }, env = { STRIPE_COUPON_YEARLY_INTRO: "YEAR1_INTRO" };
  const at = days => new Date(NOW + days * 86400_000).toISOString();
  const run = async (ent, plan = "yearly", prices = pr) => { const x = coDeps({ prices, ent, env }); assert.equal((await co.handle(coReq({ plan }), x.deps)).status, 200); return parse(x.stripeBodies.find(b => b[0] === "session")[1]); };
  // ended 3 days ago: the offer, charged now (no lock-in: the free month is over)
  let s = await run({ plan: "free", source: "code", promo_until: at(-3) });
  assert.equal(s["discounts[0][coupon]"], "YEAR1_INTRO"); assert.ok(!("subscription_data[trial_end]" in s));
  // ended 15 days ago, still running, a lifetime code, or the offer switched off: no offer
  for (const [ent, prices] of [[{ plan: "free", promo_until: at(-15) }, pr], [{ plan: "free", promo_until: at(10) }, pr], [{ plan: "free", promo_until: at(-3), promo_lifetime: true }, pr], [{ plan: "free", promo_until: at(-3) }, { ...pr, codeOfferDays: 0 }], [{ plan: "free", promo_until: at(-3) }, { ...pr, yearlyIntro: "" }]]) {
    const x = await run(ent, "yearly", prices); assert.ok(!("discounts[0][coupon]" in x), JSON.stringify([ent, prices.codeOfferDays, prices.yearlyIntro])); assert.equal(x.allow_promotion_codes, "true");
  }
  // only on the yearly plan
  assert.ok(!("discounts[0][coupon]" in await run({ plan: "free", promo_until: at(-3) }, "monthly")));
});
await test("checkout: back-to-school windows: both days included, by the UTC date, and a window can run over New Year", async () => {
  const at = iso => Date.parse(iso);
  const W = ["08-25..09-25", "01-05..02-05"];
  assert.equal(co.inIntroWindow(W, at("2027-08-24T23:59:59Z")), false); assert.equal(co.inIntroWindow(W, at("2027-08-25T00:00:00Z")), true);
  assert.equal(co.inIntroWindow(W, at("2027-09-25T23:59:59Z")), true); assert.equal(co.inIntroWindow(W, at("2027-09-26T00:00:00Z")), false);
  assert.equal(co.inIntroWindow(W, at("2027-02-05T12:00:00Z")), true); assert.equal(co.inIntroWindow(W, at("2027-11-30T12:00:00Z")), false);
  assert.equal(co.inIntroWindow(["12-20..01-10"], at("2027-12-31T12:00:00Z")), true); assert.equal(co.inIntroWindow(["12-20..01-10"], at("2028-01-10T12:00:00Z")), true);
  assert.equal(co.inIntroWindow(["12-20..01-10"], at("2028-01-11T12:00:00Z")), false);
  assert.equal(co.inIntroWindow(["8-25..9-25", null, 5], at("2027-09-01T00:00:00Z")), false, "badly written windows are ignored");
  assert.equal(co.inIntroWindow(undefined, at("2027-09-01T00:00:00Z")), false);
});
await test("checkout: no second trial for an email whose deleted account already had one (studyboard_trial_uses)", async () => {
  const used = coDeps({ trialUsed: true });
  assert.equal((await co.handle(coReq({ plan: "monthly" }), used.deps)).status, 200);
  assert.ok(!("subscription_data[trial_period_days]" in parse(used.stripeBodies.find(b => b[0] === "session")[1])), "a used email gets no trial");
  assert.deepEqual(JSON.parse(used.rest.find(r => r[0] === "TRIAL")[2]), { p_email: "a@b.co" }, "asked with the account's email, hashed by the database");
  const fresh = coDeps();
  await co.handle(coReq({ plan: "monthly" }), fresh.deps);
  assert.equal(parse(fresh.stripeBodies.find(b => b[0] === "session")[1])["subscription_data[trial_period_days]"], "7", "a new email still gets the trial");
  const old = coDeps({ trialFn: "missing" });
  await co.handle(coReq({ plan: "monthly" }), old.deps);
  assert.equal(parse(old.stripeBodies.find(b => b[0] === "session")[1])["subscription_data[trial_period_days]"], "7", "an older plans.sql (no function) works as before");
  const down = coDeps({ trialFn: "down" });
  assert.equal((await co.handle(coReq({ plan: "monthly" }), down.deps)).status, 500, "a failed lookup never hands out a trial");
  assert.ok(!down.stripeBodies.some(b => b[0] === "session"));
});
await test("checkout: refuses bad plans, no sign-in, unconfirmed email, rate limit, double subscription, other origins' CORS", async () => {
  assert.equal((await co.handle(coReq({ plan: "lifetime" }), coDeps().deps)).status, 400);
  assert.equal((await co.handle(coReq({}), coDeps().deps)).status, 400);
  assert.equal((await co.handle(new Request("https://x/", { method: "POST", body: "{}" }), coDeps().deps)).status, 401);
  assert.equal((await co.handle(coReq({ plan: "monthly" }), coDeps({ unconfirmed: true }).deps)).status, 403);
  assert.equal((await co.handle(coReq({ plan: "monthly" }), coDeps({ limited: true }).deps)).status, 429);
  const sub = { plan: "pro", source: "stripe", will_renew: true, pro_until: new Date(NOW + 86400e3).toISOString() };
  assert.equal((await co.handle(coReq({ plan: "monthly" }), coDeps({ ent: sub }).deps)).status, 409);
  const bad = await co.handle(coReq({ plan: "monthly" }, { origin: "https://evil.example" }), coDeps().deps);
  assert.equal(bad.headers.get("access-control-allow-origin"), null);
  const noCfg = await co.handle(coReq({ plan: "monthly" }), coDeps({ env: { SITE_ORIGINS: "" } }).deps);
  assert.equal(noCfg.status, 500);
});
await test("checkout: a renewal still owed isn't sold a second subscription; one Stripe gave up on is", async () => {
  const ent = { plan: "pro", source: "stripe", will_renew: true, external_id: "cus_have", pro_until: new Date(NOW - 5 * 86400e3).toISOString() };
  const run = async (answer, e = ent) => {
    const x = coDeps({ customer: "cus_have", ent: e }), f = x.deps.fetch; let asked = 0;
    x.deps.fetch = async (u, i) => { if (String(u).startsWith("https://api.stripe.com/v1/subscriptions?")) { asked++; assert.match(String(u), /customer=cus_have&status=past_due/); return answer(); } return f(u, i); };
    const r = await co.handle(coReq({ plan: "yearly" }), x.deps); return { status: r.status, body: await r.json(), asked, sessions: x.stripeBodies.filter(b => b[0] === "session").length };
  };
  const list = data => () => new Response(JSON.stringify({ data }));
  let r = await run(list([{ id: "sub_1", status: "past_due" }]));
  assert.equal(r.status, 409); assert.equal(r.body.error, "already_subscribed"); assert.match(r.body.message, /Manage billing/); assert.equal(r.sessions, 0);
  assert.equal((await run(list([]))).status, 200, "Stripe gave up on it");
  assert.equal((await run(() => new Response("{}", { status: 403 }))).status, 200, "can't tell: the checkout still works");
  assert.equal((await run(() => { throw new Error("network"); })).status, 200);
  r = await run(list([]), { ...ent, plan: "free", will_renew: false }); assert.equal(r.status, 200); assert.equal(r.asked, 0, "an ended plan isn't looked up");
});
await test("checkout: no card trial unless checkoutTrialDays is set (new accounts get the free week instead)", async () => {
  const d = coDeps({ prices: { trialDays: 7 } });
  assert.equal((await co.handle(coReq({ plan: "monthly" }), d.deps)).status, 200);
  assert.ok(!("subscription_data[trial_period_days]" in parse(d.stripeBodies.find(b => b[0] === "session")[1])));
});
await test("checkout: quarterly uses its own price, and is refused until that price is set", async () => {
  const on = coDeps({ env: { STRIPE_PRICE_QUARTERLY: "price_Q1" } });
  const r = await co.handle(coReq({ plan: "quarterly" }), on.deps);
  assert.equal(r.status, 200);
  const s = parse(on.stripeBodies.find(b => b[0] === "session")[1]);
  assert.equal(s["line_items[0][price]"], "price_Q1"); assert.equal(s["metadata[plan]"], "quarterly");
  const off = coDeps();
  const r2 = await co.handle(coReq({ plan: "quarterly" }), off.deps);
  assert.equal(r2.status, 400); assert.equal((await r2.json()).error, "plan_unavailable");
  assert.ok(!off.stripeBodies.some(b => b[0] === "session"));
});
await test("checkout: an old app asking for the semester plan is told to update, never charged", async () => {
  const d = coDeps({ env: { STRIPE_PRICE_QUARTERLY: "price_Q1", STRIPE_PRICE_SEMESTER: "price_SEM1" } });
  const r = await co.handle(coReq({ plan: "semester" }), d.deps);
  assert.equal(r.status, 400); assert.equal((await r.json()).error, "plan_unavailable");
  assert.ok(!d.stripeBodies.some(b => b[0] === "session"));
});
await test("checkout: the desktop and phone apps may call it (CORS), other origins still can't", async () => {
  for (const o of ["app://studioso", "capacitor://localhost", "https://localhost"]) {
    const r = await co.handle(coReq({ plan: "monthly" }, { origin: o }), coDeps().deps);
    assert.equal(r.status, 200, o); assert.equal(r.headers.get("access-control-allow-origin"), o);
  }
  const d = coDeps(); await co.handle(coReq({ plan: "monthly", success_url: "app://studioso/index.html", src: "app" }, { origin: "app://studioso" }), d.deps);
  const s = parse(d.stripeBodies.find(b => b[0] === "session")[1]);
  assert.equal(s.success_url, SITE + "/success.html?session_id={CHECKOUT_SESSION_ID}&src=app"); assert.equal(s.cancel_url, SITE + "/cancel.html?src=app");
  const pre = await co.handle(new Request("https://x/", { method: "OPTIONS", headers: { origin: "app://studioso" } }), coDeps().deps);
  assert.equal(pre.headers.get("access-control-allow-origin"), "app://studioso");
});
await test("checkout: credit packs are one-time payments priced by the database, only while item purchases are on", async () => {
  const on = [{ key: "item_purchases", value: true }];
  const { deps, stripeBodies, rest } = coDeps({ cfg: on, ent: { plan: "pro", pro_until: null, source: "stripe", will_renew: true } });
  const r = await co.handle(coReq({ pack: "credits_600", price: "price_EVIL", credits: 99999 }), deps);
  assert.equal(r.status, 200, "a Pro subscriber can still buy credits");
  const sx = parse(stripeBodies.find(b => b[0] === "session")[1]);
  assert.equal(sx.mode, "payment"); assert.equal(sx["line_items[0][price]"], "price_PACK600");
  assert.equal(sx["metadata[kind]"], "credits"); assert.equal(sx["metadata[pack]"], "credits_600"); assert.equal(sx["metadata[uid]"], UID);
  assert.equal(sx["payment_intent_data[metadata][kind]"], "credits"); assert.equal(sx.client_reference_id, UID);
  assert.ok(!("subscription_data[trial_period_days]" in sx) && !("allow_promotion_codes" in sx));
  assert.match(sx.success_url, /kind=credits/); assert.ok(!JSON.stringify(sx).includes("EVIL"));
  assert.ok(rest.some(x => x[0] === "PACK" && x[1].includes("active=eq.true")));
  assert.equal((await co.handle(coReq({ pack: "credits_600" }), coDeps().deps)).status, 400, "off until item_purchases is true");
  assert.equal((await co.handle(coReq({ pack: "credits_nope" }), coDeps({ cfg: on }).deps)).status, 400);
  assert.equal((await co.handle(coReq({ pack: "../x" }), coDeps({ cfg: on }).deps)).status, 400);
});
await test("checkout: Studyboard Plus uses its database price, only while plus_plan is on", async () => {
  const cfg = [{ key: "plus_plan", value: true }, { key: "stripe_prices", value: { plus_monthly: "price_PLUS1" } }];
  const { deps, stripeBodies } = coDeps({ cfg });
  assert.equal((await co.handle(coReq({ plan: "plus" }), deps)).status, 200);
  const sx = parse(stripeBodies.find(b => b[0] === "session")[1]);
  assert.equal(sx.mode, "subscription"); assert.equal(sx["line_items[0][price]"], "price_PLUS1"); assert.equal(sx["metadata[plan]"], "plus"); assert.equal(sx["subscription_data[metadata][plan]"], "plus");
  const sec = coDeps({ cfg, env: { STRIPE_PRICE_PLUS: "price_PLUSENV" } }); await co.handle(coReq({ plan: "plus" }), sec.deps);
  assert.equal(parse(sec.stripeBodies.find(b => b[0] === "session")[1])["line_items[0][price]"], "price_PLUSENV", "the secret wins when set");
  assert.equal((await co.handle(coReq({ plan: "plus" }), coDeps({ cfg: [cfg[1]] }).deps)).status, 400, "hidden until plus_plan is true");
  assert.equal((await co.handle(coReq({ plan: "plus" }), coDeps({ cfg: [cfg[0]] }).deps)).status, 400, "no price, no checkout");
});
await test("checkout: safeReturn blocks open redirects", () => {
  const o = [SITE];
  for (const bad of ["https://evil.example/x", "http://studyboard.example/x", "javascript:alert(1)", "https://studyboard.example@evil.example/x", "//evil.example", "https://studyboard.example.evil.example/", "https://user:pw@studyboard.example/x", SITE + "/a b", 5, null, undefined, "x".repeat(600)])
    assert.equal(co.safeReturn(bad, o, "/success.html", false), SITE + "/success.html", String(bad));
  assert.equal(co.safeReturn(SITE + "/account/?evil=1#x", o, "/success.html", false), SITE + "/account/");
  assert.equal(co.safeReturn("http://localhost:8080/account/", [SITE, "http://localhost:8080"], "/success.html", true), "http://localhost:8080/account/");
  assert.equal(co.safeReturn("http://localhost:8080/account/", [SITE, "http://localhost:8080"], "/success.html", false), SITE + "/success.html");
  assert.deepEqual(co.allowedOrigins((k) => ({ SITE_ORIGINS: "http://a.example, https://b.example/path" }[k] ?? ""), "https://c.example"), ["https://b.example", "https://c.example"]);
});
await test("portal: only the caller's own customer; none gives 404", async () => {
  const req = (b = {}) => new Request("https://x/functions/v1/create-portal-session", { method: "POST", headers: { authorization: "Bearer jwt", origin: SITE }, body: JSON.stringify(b) });
  const { deps, stripeBodies } = coDeps({ customer: "cus_mine" });
  const r = await pt.handle(req({ customer: "cus_victim", return_url: "https://evil.example/" }), deps);
  assert.equal(r.status, 200);
  const p = parse(stripeBodies[0][1]);
  assert.equal(p.customer, "cus_mine"); assert.equal(p.return_url, SITE + "/account/");
  assert.equal((await pt.handle(req(), coDeps().deps)).status, 404);
  assert.equal((await pt.handle(new Request("https://x/", { method: "POST", body: "{}" }), coDeps().deps)).status, 401);
});

await test("portal cancel: stops renewal at the end of the paid period (no refund, no proration, no portal); already canceled; none; Stripe down", async () => {
  const req = (b = {}) => new Request("https://x/functions/v1/create-portal-session", { method: "POST", headers: { authorization: "Bearer jwt", origin: SITE }, body: JSON.stringify(b) });
  const END = 1798000000;
  const mk = (subs, o = {}) => {
    const base = coDeps({ customer: "cus_mine" }), seen = [], posts = [];
    const inner = base.deps.fetch;
    base.deps.fetch = async (url, init = {}) => {
      const u = String(url);
      if (u.startsWith("https://api.stripe.com/v1/subscriptions?")) { seen.push(u); return o.down ? new Response("{}", { status: 500 }) : new Response(JSON.stringify({ data: subs })); }
      if (u.startsWith("https://api.stripe.com/v1/subscriptions/")) { posts.push([u, init.method, String(init.body)]); return new Response(JSON.stringify({ id: "sub_live", cancel_at_period_end: true, items: { data: [{ current_period_end: END }] } })); }
      return inner(url, init);
    };
    return { ...base, seen, posts };
  };
  let m = mk([{ id: "sub_old", status: "canceled" }, { id: "sub_live", status: "active", cancel_at_period_end: false }]);
  let r = await pt.handle(req({ flow: "cancel" }), m.deps), b = await r.json();
  assert.equal(r.status, 200); assert.equal(b.canceled, true); assert.equal(b.ends_at, new Date(END * 1000).toISOString());
  assert.equal(m.posts.length, 1); assert.equal(m.posts[0][0], "https://api.stripe.com/v1/subscriptions/sub_live"); assert.equal(m.posts[0][1], "POST");
  assert.deepEqual(parse(m.posts[0][2]), { cancel_at_period_end: "true" }, "only cancel_at_period_end: nothing about refunds, proration or cancelling now");
  assert.ok(!m.stripeBodies.some(x => x[0] === "portal"), "no portal session");
  assert.ok(/customer=cus_mine/.test(m.seen[0]), "only the caller's own subscriptions are read");
  m = mk([{ id: "sub_live", status: "active", cancel_at_period_end: true, current_period_end: END }]);
  r = await pt.handle(req({ flow: "cancel" }), m.deps); b = await r.json();
  assert.equal(r.status, 409); assert.equal(b.error, "already_canceled"); assert.equal(m.posts.length, 0);
  m = mk([]);
  r = await pt.handle(req({ flow: "cancel" }), m.deps); assert.equal(r.status, 404); assert.equal((await r.json()).error, "no_subscription");
  m = mk([], { down: true });
  r = await pt.handle(req({ flow: "cancel" }), m.deps); assert.equal(r.status, 500); assert.equal(m.posts.length, 0);
  m = mk([{ id: "sub_live", status: "active" }]);
  r = await pt.handle(req({}), m.deps); assert.equal(r.status, 200); assert.equal(m.seen.length + m.posts.length, 0, "without flow: just the billing page");
});
await test("pause until September: monthly/quarterly only, spring to mid August; moves the next charge, refunds nothing; check changes nothing; resume; cancel while paused", async () => {
  const req = (b = {}) => new Request("https://x/functions/v1/create-portal-session", { method: "POST", headers: { authorization: "Bearer jwt", origin: SITE }, body: JSON.stringify(b) });
  const MAY = Date.UTC(2027, 4, 10), SEP = Date.UTC(2027, 8, 1, 12) / 1000, PAID = Date.UTC(2027, 5, 2) / 1000;
  const mk = (subs, now = MAY) => {
    const base = coDeps({ customer: "cus_mine" }), posts = [];
    const inner = base.deps.fetch;
    base.deps.now = () => now;
    base.deps.fetch = async (url, init = {}) => {
      const u = String(url);
      if (u.startsWith("https://api.stripe.com/v1/subscriptions?")) return new Response(JSON.stringify({ data: subs }));
      if (u.startsWith("https://api.stripe.com/v1/subscriptions/")) { posts.push([u, parse(String(init.body))]); return new Response(JSON.stringify({ id: "sub_live" })); }
      return inner(url, init);
    };
    return { ...base, posts };
  };
  const month = (n = 1, o = {}) => ({ id: "sub_live", status: "active", items: { data: [{ current_period_end: PAID, price: { recurring: { interval: "month", interval_count: n } } }] }, ...o });
  // the day it would start again, and when a pause is on offer
  assert.equal(pt.pauseDate(MAY, PAID, { interval: "month" }), SEP);
  assert.equal(pt.pauseDate(MAY, PAID, { interval: "year" }), 0, "yearly already covers the summer");
  assert.equal(pt.pauseDate(Date.UTC(2026, 11, 13), Date.UTC(2027, 0, 2) / 1000, { interval: "month" }), 0, "December: September is too far off");
  assert.equal(pt.pauseDate(Date.UTC(2027, 7, 25), Date.UTC(2027, 7, 30) / 1000, { interval: "month" }), 0, "late August: too close");
  assert.equal(pt.pauseDate(MAY, SEP + 86400, { interval: "month" }), 0, "already paid past September 1");
  // check: says yes, changes nothing
  let m = mk([month()]);
  let r = await pt.handle(req({ flow: "pause", check: true }), m.deps), b = await r.json();
  assert.equal(r.status, 200); assert.deepEqual(b, { can: true, paid_until: new Date(PAID * 1000).toISOString(), resumes_at: new Date(SEP * 1000).toISOString() }); assert.equal(m.posts.length, 0);
  // pause: one update, the next charge moved to September 1 with no proration (so no refund and no credit)
  r = await pt.handle(req({ flow: "pause" }), m.deps); b = await r.json();
  assert.equal(r.status, 200); assert.equal(b.paused, true); assert.equal(b.ends_at, new Date(PAID * 1000).toISOString()); assert.equal(b.resumes_at, new Date(SEP * 1000).toISOString());
  assert.equal(m.posts.length, 1); assert.equal(m.posts[0][0], "https://api.stripe.com/v1/subscriptions/sub_live");
  assert.deepEqual(m.posts[0][1], { trial_end: String(SEP), proration_behavior: "none", "metadata[sb_pause_resume]": String(SEP), "metadata[sb_pause_paid_until]": String(PAID) });
  m = mk([month(3)]); assert.equal((await (await pt.handle(req({ flow: "pause", check: true }), m.deps)).json()).can, true, "quarterly too");
  // not on offer: yearly, a plan not charged yet, one already cancelling, no plan, the wrong time of year
  for (const subs of [[month(1, { items: { data: [{ current_period_end: PAID, price: { recurring: { interval: "year" } } }] } })], [month(1, { status: "trialing" })], [month(1, { cancel_at_period_end: true })], []]) {
    m = mk(subs);
    assert.deepEqual(await (await pt.handle(req({ flow: "pause", check: true }), m.deps)).json(), { can: false });
    r = await pt.handle(req({ flow: "pause" }), m.deps); assert.equal(r.status, 409); assert.equal((await r.json()).error, "cannot_pause"); assert.equal(m.posts.length, 0);
  }
  m = mk([month()], Date.UTC(2026, 11, 13)); assert.equal((await (await pt.handle(req({ flow: "pause", check: true }), m.deps)).json()).can, false);
  // resume: charged and started again now; only a paused plan
  const paused = month(1, { status: "trialing", trial_end: SEP, metadata: { sb_pause_resume: String(SEP), sb_pause_paid_until: String(PAID) } });
  m = mk([paused]);
  r = await pt.handle(req({ flow: "resume" }), m.deps); assert.equal(r.status, 200); assert.equal((await r.json()).resumed, true);
  assert.deepEqual(m.posts[0][1], { trial_end: "now", proration_behavior: "none", "metadata[sb_pause_resume]": "", "metadata[sb_pause_paid_until]": "" });
  m = mk([month()]); r = await pt.handle(req({ flow: "resume" }), m.deps); assert.equal(r.status, 409); assert.equal(m.posts.length, 0);
  m = mk([month(1, { status: "trialing", trial_end: SEP })]); r = await pt.handle(req({ flow: "resume" }), m.deps); assert.equal(r.status, 409, "an ordinary free trial is not a pause");
  // cancel while paused: never charged in September, and Pro ends with the time paid for (not on September 1)
  m = mk([paused]);
  r = await pt.handle(req({ flow: "cancel" }), m.deps); b = await r.json();
  assert.equal(r.status, 200); assert.deepEqual(m.posts[0][1], { cancel_at_period_end: "true" }); assert.equal(b.ends_at, new Date(PAID * 1000).toISOString());
});
await test("stripe webhook: a paused plan keeps Pro only to the end of the paid time; its $0 invoice adds nothing; September's payment starts it again", async () => {
  const SEP = S + 100 * 86400, PAID = S + 20 * 86400;
  const sub = (o = {}) => ({ customer: "cus_1", status: "trialing", trial_end: SEP, current_period_end: SEP, metadata: { uid: UID, sb_pause_resume: String(SEP), sb_pause_paid_until: String(PAID) }, ...o });
  let { deps, applied } = whDeps();
  await wh.handle(await stripeReq({ id: "evt_p1", type: "customer.subscription.updated", created: S, data: { object: sub() } }), deps);
  assert.equal(applied[0].state, "active"); assert.equal(applied[0].trial_until, null, "not a free trial: no Pro over the summer");
  assert.equal(Date.parse(applied[0].pro_until) < SEP * 1000, true); assert.equal(Date.parse(applied[0].pro_until) >= PAID * 1000, true);
  assert.equal(applied[0].will_renew, true); assert.equal(applied[0].ai, true, "Studyboard AI Pro stays for the time paid for");
  ({ deps, applied } = whDeps());
  await wh.handle(await stripeReq({ id: "evt_p2", type: "customer.subscription.updated", created: S, data: { object: sub({ cancel_at_period_end: true }) } }), deps);
  assert.equal(applied[0].will_renew, false, "cancelled while paused");
  ({ deps, applied } = whDeps());
  await wh.handle(await stripeReq({ id: "evt_p3", type: "invoice.paid", created: S, data: { object: { customer: "cus_1", subscription: "sub_1", amount_paid: 0, parent: { subscription_details: { subscription: "sub_1", metadata: { sb_pause_resume: String(SEP) } } }, lines: { data: [{ period: { end: SEP } }] } } } }), deps);
  assert.equal(applied.length, 0, "the pause's $0 invoice extends nothing");
  await wh.handle(await stripeReq({ id: "evt_p4", type: "invoice.paid", created: S, data: { object: { customer: "cus_1", subscription: "sub_1", amount_paid: 699, parent: { subscription_details: { subscription: "sub_1", metadata: { sb_pause_resume: String(SEP) } } }, lines: { data: [{ period: { end: SEP + 30 * 86400 } }] } } } }), deps);
  assert.equal(applied[0].state, "extend"); assert.equal(applied[0].paid, true, "September's real payment counts");
  // an ordinary trial (a locked-in offer) is unchanged
  ({ deps, applied } = whDeps());
  await wh.handle(await stripeReq({ id: "evt_p5", type: "customer.subscription.updated", created: S, data: { object: sub({ metadata: { uid: UID } }) } }), deps);
  assert.equal(applied[0].trial_until, new Date(SEP * 1000).toISOString()); assert.equal(applied[0].ai, false);
});

// -- delete-account
function delDeps(o = {}) {
  const calls = [];
  const env = (k) => ({ SUPABASE_URL: "https://x.supabase.co", SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "svc", STRIPE_SECRET_KEY: "sk_test_x", SITE_ORIGINS: SITE, ...(o.env || {}) }[k] ?? "");
  const files = o.files || { [UID]: [{ id: "f1", name: "a.pdf" }, { id: null, name: "sub" }], [UID + "/sub"]: [{ id: "f2", name: "b.png" }] };
  const f = async (url, init = {}) => {
    const u = String(url); calls.push([init.method || "GET", u, init.body ? String(init.body) : ""]);
    if (u.endsWith("/auth/v1/user")) return o.badAuth ? new Response("{}", { status: 401 }) : new Response(JSON.stringify({ id: UID, email: "me@example.com", last_sign_in_at: new Date(o.signedInAgo === undefined ? 60e3 : o.signedInAgo, 0).getTime() === 0 ? undefined : new Date(NOW - (o.signedInAgo ?? 60e3)).toISOString() }));
    if (u.includes("/auth/v1/token?grant_type=password")) return new Response("{}", { status: o.pwOk ? 200 : 400 });
    if (u.includes("rpc/studyboard_plan_rate_hit")) return new Response(JSON.stringify(o.limited ? false : true));
    if (u.includes("studyboard_entitlements")) return new Response(JSON.stringify(o.ent ? [o.ent] : []));
    if (u.includes("studyboard_billing_customers")) return new Response(JSON.stringify(o.customer ? [{ stripe_customer_id: o.customer }] : []));
    if (u.includes("/rest/v1/study_profiles?")) return new Response(JSON.stringify(o.birth === undefined ? [] : [{ birth_date: o.birth }]));
    if (u.includes("rpc/studyboard_delete_user_data")) return new Response(JSON.stringify({ items: 3 }));
    if (u.startsWith("https://api.stripe.com/v1/subscriptions?")) return o.stripeDown ? new Response("{}", { status: 500 }) : new Response(JSON.stringify({ data: [{ id: "sub_1", status: "active" }, { id: "sub_2", status: "canceled" }] }));
    if (u.startsWith("https://api.stripe.com/v1/subscriptions/")) return new Response("{}");
    if (u.startsWith("https://api.stripe.com/v1/customers/") && init.method === "DELETE") return new Response("{}", { status: o.customerDown ? 500 : 200 });
    if (u.includes("/storage/v1/object/list/")) { const b = JSON.parse(init.body); return new Response(JSON.stringify(b.offset ? [] : (files[b.prefix] || []))); }
    if (u.includes("/storage/v1/object/studioso-files") && init.method === "DELETE") return new Response("[]");
    if (u.includes("/auth/v1/admin/users/")) return new Response("{}", { status: o.alreadyGone ? 404 : 200 });
    return new Response("{}", { status: 500 });
  };
  return { deps: { env, fetch: f, now: () => NOW, log }, calls };
}
const delReq = (b = { confirm: "DELETE" }, auth = "Bearer jwt") => new Request("https://x/functions/v1/delete-account", { method: "POST", headers: { ...(auth ? { authorization: auth } : {}), origin: SITE }, body: JSON.stringify(b) });
await test("delete-account: full run deletes files (recursively), data, Stripe subs and the auth user, in order, for the caller only", async () => {
  const { deps, calls } = delDeps({ customer: "cus_mine", ent: { plan: "pro", source: "stripe", external_id: "cus_mine", pro_until: new Date(NOW + 864e5).toISOString(), will_renew: true } });
  const r = await da.handle(delReq({ confirm: "delete", uid: OTHER }), deps);
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.ok, true); assert.equal(j.deleted.files_deleted, 2); assert.equal(j.deleted.stripe_subscriptions_cancelled, 1); assert.equal(j.deleted.account, true); assert.ok(j.retained.length >= 2);
  const urls = calls.map(c => c[0] + " " + c[1]);
  const idx = (re) => urls.findIndex(u => re.test(u));
  assert.ok(idx(/sub_1/) > -1 && !urls.some(u => /sub_2/.test(u)), "cancels the active subscription only");
  assert.ok(idx(/DELETE .*subscriptions\/sub_1/) < idx(/DELETE .*storage\/v1\/object\/studioso-files/), "Stripe before files");
  assert.ok(idx(/DELETE .*subscriptions\/sub_1/) < idx(/DELETE .*customers\/cus_mine/), "the Stripe customer is deleted after its subscriptions are cancelled");
  assert.equal(j.deleted.stripe_customer_deleted, true);
  assert.ok(idx(/DELETE .*storage/) < idx(/delete_user_data/), "files before database rows");
  assert.ok(idx(/delete_user_data/) < idx(/DELETE .*auth\/v1\/admin\/users/), "database rows before the auth user");
  const rm = calls.find(c => c[0] === "DELETE" && c[1].includes("/storage/"));
  assert.deepEqual(JSON.parse(rm[2]).prefixes, [UID + "/a.pdf", UID + "/sub/b.png"]);
  assert.ok(!calls.some(c => c[1].includes(OTHER) || c[2].includes(OTHER)), "a uid in the body is ignored");
  assert.ok(calls.some(c => c[1].endsWith("/auth/v1/admin/users/" + UID)));
});
await test("delete-account: needs sign-in, the typed word, a recent sign-in or the right password", async () => {
  assert.equal((await da.handle(delReq(undefined, ""), delDeps().deps)).status, 401);
  assert.equal((await da.handle(delReq(undefined), delDeps({ badAuth: true }).deps)).status, 401);
  const noWord = delDeps(); assert.equal((await da.handle(delReq({ confirm: "nope" }), noWord.deps)).status, 400);
  assert.ok(!noWord.calls.some(c => c[0] === "DELETE"), "nothing deleted without confirmation");
  const stale = delDeps({ signedInAgo: 3600e3 });
  const r = await da.handle(delReq(), stale.deps); assert.equal(r.status, 403); assert.equal((await r.json()).error, "reauth_required");
  assert.ok(!stale.calls.some(c => c[0] === "DELETE"));
  const bad = delDeps({ signedInAgo: 3600e3, pwOk: false }); assert.equal((await da.handle(delReq({ confirm: "DELETE", password: "x" }), bad.deps)).status, 403);
  assert.ok(!bad.calls.some(c => c[0] === "DELETE"));
  assert.equal((await da.handle(delReq({ confirm: "DELETE", password: "right" }), delDeps({ signedInAgo: 3600e3, pwOk: true }).deps)).status, 200);
});
await test("delete-account: under 13 deletes without a password, but never for an account with an adult birthday saved", async () => {
  const yrs = n => { const t = new Date(NOW); return new Date(Date.UTC(t.getUTCFullYear() - n, t.getUTCMonth(), t.getUTCDate())).toISOString().slice(0, 10); };
  for (const birth of [undefined, null, yrs(12)]) {
    const x = delDeps({ signedInAgo: 30 * 864e5, birth });
    const r = await da.handle(delReq({ confirm: "DELETE", underage: true }), x.deps);
    assert.equal(r.status, 200, "no password needed with birthday " + birth);
    assert.ok(x.calls.some(c => c[0] === "DELETE" && c[1].endsWith("/auth/v1/admin/users/" + UID)), "the account is deleted");
  }
  for (const birth of [yrs(13), yrs(30)]) {
    const x = delDeps({ signedInAgo: 30 * 864e5, birth });
    const r = await da.handle(delReq({ confirm: "DELETE", underage: true }), x.deps);
    assert.equal(r.status, 403, "an adult's account still needs the password: " + birth); assert.equal((await r.json()).error, "reauth_required");
    assert.ok(!x.calls.some(c => c[0] === "DELETE"), "nothing deleted");
  }
  const word = delDeps({ signedInAgo: 30 * 864e5 });
  assert.equal((await da.handle(delReq({ underage: true }), word.deps)).status, 400, "still needs the typed word");
  assert.ok(!word.calls.some(c => c[0] === "DELETE"));
});
await test("delete-account: rate limit, Stripe failure stops everything, Apple subscription needs acknowledgement, idempotent", async () => {
  assert.equal((await da.handle(delReq(), delDeps({ limited: true }).deps)).status, 429);
  const sd = delDeps({ customer: "cus_mine", stripeDown: true });
  assert.equal((await da.handle(delReq(), sd.deps)).status, 500);
  assert.ok(!sd.calls.some(c => c[1].includes("delete_user_data") || c[1].includes("/storage/v1/object/studioso") && c[0] === "DELETE" || c[1].includes("admin/users")), "billing failure leaves the account intact");
  const apple = { plan: "pro", source: "revenuecat", will_renew: true, pro_until: new Date(NOW + 864e5).toISOString() };
  const a1 = delDeps({ ent: apple }); const r1 = await da.handle(delReq(), a1.deps);
  assert.equal(r1.status, 409); assert.match((await r1.json()).manage_url, /apps\.apple\.com\/account\/subscriptions/);
  assert.ok(!a1.calls.some(c => c[1].includes("admin/users")));
  assert.equal((await da.handle(delReq({ confirm: "DELETE", ack_store_subscription: true }), delDeps({ ent: apple }).deps)).status, 200);
  assert.equal((await da.handle(delReq(), delDeps({ alreadyGone: true }).deps)).status, 200, "a second run (auth user already gone) still succeeds");
  const cd = delDeps({ customer: "cus_mine", customerDown: true }); const rc = await da.handle(delReq(), cd.deps);
  assert.equal(rc.status, 200, "a failed Stripe customer delete doesn't stop the account deletion (subscriptions are already cancelled)");
  assert.equal((await rc.json()).deleted.stripe_customer_deleted, false);
  assert.equal((await da.handle(new Request("https://x/", { method: "GET" }), delDeps().deps)).status, 405);
  const evil = await da.handle(new Request("https://x/", { method: "POST", headers: { authorization: "Bearer j", origin: "https://evil.example" }, body: JSON.stringify({ confirm: "DELETE" }) }), delDeps().deps);
  assert.equal(evil.headers.get("access-control-allow-origin"), null);
  for (const origin of ["app://studioso", "capacitor://localhost", "https://localhost", SITE]) {
    const pre = await da.handle(new Request("https://x/", { method: "OPTIONS", headers: { origin } }), delDeps().deps);
    assert.equal(pre.headers.get("access-control-allow-origin"), origin, `the app on ${origin} can reach it`);
  }
});

// -- calendar-feed (looked up by token hash, ICS values cleaned, generic errors)
const sha256hex = async (t) => Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t))).toString("hex");
const CAL_TOKEN = "Tok_abcdefghijklmnopqrstuvwxyz0123456789";
function calEnv(o = {}) {
  const calls = [];
  globalThis.Deno = { env: { get: (k) => (o.noEnv ? {} : { SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "svc" })[k] } };
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url); calls.push([init.method || "GET", u]);
    if (o.dbDown) return new Response('{"code":"42P01","message":"relation \\"calendar_feeds\\" does not exist"}', { status: 404 });
    if (u.includes("/rest/v1/calendar_feeds?select=")) {
      if (o.noHashCol && u.includes("token_hash=")) return new Response('{"code":"42703","message":"column calendar_feeds.token_hash does not exist"}', { status: 400 });
      const want = "token_hash=eq." + (await sha256hex(CAL_TOKEN));
      const hit = u.includes(want) || (o.noHashCol && u.includes("token=eq." + CAL_TOKEN));
      return new Response(JSON.stringify(hit ? [{ user_id: UID, options: { tz: "UTC", appUrl: "https://app.example/\r\nATTACH:x" }, last_fetched_at: null, cache_key: null, cache_text: null }] : []));
    }
    if (u.includes("rpc/studyboard_rate_hit")) return new Response("true");
    if (u.includes("items?select=updated_at") || u.includes("studyboard_deletions")) return new Response("[]");
    if (u.includes("items?select=kind,id,data")) return new Response(JSON.stringify([
      { kind: "task", id: "t1", data: { id: "t1\r\nATTACH:https://evil.example/x", title: "Essay\r\nBEGIN:VALARM", due: "2030-01-10", time: "09:00", type: "Exam" } },
      { kind: "event", id: "e1", data: { id: "e1\nX-EVIL:1", title: "Lab", date: "2030-01-11", start: "10:00", end: "11:00", repeat: { days: [1], every: "2\r\nRRULE:FREQ=SECONDLY", until: "2030-03-01" }, notes: "line one\r\nline two" } },
    ]));
    if (init.method === "PATCH") return new Response(null, { status: 204 });
    return new Response("{}", { status: 500 });
  };
  return calls;
}
const calReq = (t = CAL_TOKEN) => new Request("https://x/functions/v1/calendar-feed?token=" + encodeURIComponent(t));
const realFetch = globalThis.fetch;

await test("calendar-feed: looks the link up by SHA-256 of the token; the token never goes into a query", async () => {
  const calls = calEnv();
  const res = await cf.handle(calReq());
  assert.equal(res.status, 200);
  const text = await res.text();
  assert.match(text, /BEGIN:VCALENDAR/);
  assert.ok(calls.every(([, u]) => !u.includes(CAL_TOKEN)), "raw token must not appear in any database request");
  assert.ok(calls.some(([m, u]) => m === "PATCH" && u.includes("token_hash=eq.")), "updates also go by hash");
  assert.equal(await cf.tokenHash(CAL_TOKEN), await sha256hex(CAL_TOKEN));
  assert.equal((await cf.handle(calReq("Tok_zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz"))).status, 404);
  assert.equal((await cf.handle(calReq("short"))).status, 404);
  calEnv({ noHashCol: true });
  assert.equal((await cf.handle(calReq())).status, 200);
});
await test("calendar-feed: CR/LF in stored ids, titles, repeat rules and options can't inject ICS lines", async () => {
  calEnv();
  const text = await (await cf.handle(calReq())).text();
  const lines = text.split("\r\n");
  assert.ok(!lines.some(l => /^(ATTACH|X-EVIL|RRULE:FREQ=SECONDLY)/.test(l)), "no injected property lines");
  assert.equal(lines.filter(l => l === "BEGIN:VALARM").length, lines.filter(l => l === "END:VALARM").length);
  assert.ok(cf.icsSafe(text));
  assert.equal(cf.icsSafe("BEGIN:VCALENDAR\r\nUID:x\r\nnot a property\r\n"), false);
  assert.deepEqual(cf.cleanDeep({ id: "a\r\nB:1", notes: "x\r\ny\u0000", n: [1, "c\nd"] }), { id: "a B:1", notes: "x\ny", n: [1, "c d"] });
});
await test("calendar-feed: a cached calendar is checked like a fresh one, and the limiter fails closed (except before lean.sql)", async () => {
  const sha = await sha256hex(CAL_TOKEN);
  const run = async (o) => {
    const calls = [];
    globalThis.Deno = { env: { get: (k) => ({ SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "svc" })[k] } };
    globalThis.fetch = async (url, init = {}) => {
      const u = String(url); calls.push([init.method || "GET", u]);
      if (u.includes("/rest/v1/calendar_feeds?select=")) return new Response(JSON.stringify(u.includes(sha) ? [{ user_id: UID, options: {}, last_fetched_at: new Date().toISOString(), cache_key: o.key || null, cache_text: o.cache || null }] : []));
      if (u.includes("rpc/studyboard_rate_hit")) return o.rate ? o.rate() : new Response("true");
      if (u.includes("items?select=updated_at") || u.includes("studyboard_deletions")) return new Response("[]");
      if (u.includes("items?select=kind,id,data")) return new Response("[]");
      if (init.method === "PATCH") return new Response(null, { status: 204 });
      return new Response("{}", { status: 500 });
    };
    const res = await cf.handle(calReq());
    return { res, text: await res.text(), calls };
  };
  const first = await run({});
  const key = (first.res.headers.get("ETag") || "").replace(/"/g, "");
  assert.ok(key);
  const good = await run({ key, cache: "BEGIN:VCALENDAR\r\nX-CACHED:1\r\nEND:VCALENDAR\r\n" });
  assert.match(good.text, /X-CACHED/); assert.ok(!good.calls.some(([, u]) => u.includes("items?select=kind")), "a safe cache is reused");
  const bad = await run({ key, cache: "BEGIN:VCALENDAR\r\nX-CACHED:1\r\nnot a line\r\nEND:VCALENDAR\r\n" });
  assert.equal(bad.res.status, 200); assert.doesNotMatch(bad.text, /X-CACHED|not a line/); assert.ok(bad.calls.some(([, u]) => u.includes("items?select=kind")), "an unsafe cache is rebuilt");
  assert.equal((await run({ rate: () => new Response("false") })).res.status, 429);
  assert.equal((await run({ rate: () => new Response('{"message":"boom"}', { status: 500 }) })).res.status, 429, "a limiter error says no");
  assert.equal((await run({ rate: () => { throw new Error("network"); } })).res.status, 429);
  assert.equal((await run({ rate: () => new Response('{"code":"PGRST202","message":"Could not find the function"}', { status: 404 }) })).res.status, 200, "no limiter function yet: still served");
});
await test("calendar-feed: errors are generic (no setup details)", async () => {
  calEnv({ dbDown: true });
  let res = await cf.handle(calReq());
  assert.equal(res.status, 503);
  let t = await res.text();
  assert.doesNotMatch(t, /calendar_feeds|table|sql|SUPABASE|secret|missing/i);
  calEnv({ noEnv: true });
  res = await cf.handle(calReq()); t = await res.text();
  assert.equal(res.status, 503); assert.doesNotMatch(t, /SUPABASE|SERVICE_ROLE|secret|missing/i);
  globalThis.fetch = realFetch; delete globalThis.Deno;
});

// -- error-ingest
const ei = await load("supabase-functions/error-ingest/index.ts");
await test("error-ingest: the limiter's address is cf-connecting-ip or the right-most X-Forwarded-For entry, never the client's own", async () => {
  assert.equal(ei.clientIp(new Headers({ "x-forwarded-for": "1.1.1.1, 2.2.2.2, 203.0.113.9" })), "203.0.113.9");
  assert.equal(ei.clientIp(new Headers({ "x-forwarded-for": "1.1.1.1", "cf-connecting-ip": "198.51.100.4" })), "198.51.100.4");
  assert.equal(ei.clientIp(new Headers({ "x-forwarded-for": " 203.0.113.9 ," })), "203.0.113.9");
  assert.equal(ei.clientIp(new Headers()), "unknown", "no address: one shared bucket, so there is still a per-address limit");
  const seen = [];
  const d = { env: (k) => ({ SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "k" })[k] || "", now: () => NOW, log,
    fetch: async (url, init) => { if (/client_errors_allow/.test(url)) { seen.push(JSON.parse(init.body)); return new Response("true"); } return new Response("", { status: 201 }); } };
  const ev = { event_id: "0".repeat(32), exception: { values: [{ type: "Error", value: "x" }] }, fingerprint: ["0123abcd"] };
  for (const fake of ["9.9.9.1", "9.9.9.2"]) await ei.handle(new Request("https://f/error-ingest", { method: "POST", headers: { "x-forwarded-for": fake + ", 203.0.113.9" }, body: JSON.stringify({ v: 1, event: ev }) }), d);
  await ei.handle(new Request("https://f/error-ingest", { method: "POST", body: JSON.stringify({ v: 1, event: ev }) }), d);
  assert.equal(seen[0].p_anon, null); assert.ok(seen[0].p_ip && seen[0].p_ip === seen[1].p_ip, "spoofed first entries don't change the bucket");
  assert.ok(seen[2].p_ip, "no address header: still limited per address");
});

// -- lms-feed
const FEED = "https://school.example.com/d2l/le/calendar/feed/user/feed.ics?token=abc";
const ICS = "BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n";
function lmsDeps(o = {}) {
  const fetched = [];
  const dns = Object.assign({ "school.example.com": ["93.184.216.34"], "cdn.example.net": ["2606:2800:220:1::1"] }, o.dns || {});
  return {
    fetched,
    deps: {
      user: async () => (o.noUser ? null : UID),
      limiter: async () => !o.limited,
      resolve: async (host, type) => { const all = dns[host]; if (!all) throw new Error("NXDOMAIN"); const r = all.filter(ip => (type === "AAAA") === ip.includes(":")); if (!r.length) throw new Error("NotFound"); return r; },
      fetch: async (url, init) => { fetched.push([String(url), init && init.redirect]); return o.respond ? o.respond(String(url), fetched.length) : new Response(ICS, { headers: { ETag: '"e1"' } }); },
    },
  };
}
const lmsReq = (body = { url: FEED, lms: "brightspace" }, auth = "Bearer eyJabc") => new Request("https://x/functions/v1/lms-feed", { method: "POST", headers: auth ? { authorization: auth } : {}, body: JSON.stringify(body) });

await test("lms-feed: sign-in is checked inside the function, and the limiter fails closed", async () => {
  let r = await lf.handle(lmsReq(), lmsDeps({ noUser: true }).deps);
  assert.equal(r.status, 401);
  const l = lmsDeps(); r = await lf.handle(lmsReq(), l.deps);
  assert.equal(r.status, 200); assert.equal((await r.json()).ics, ICS);
  assert.equal(l.fetched[0][1], "manual", "redirects are never followed automatically");
  assert.equal((await lf.handle(lmsReq(), lmsDeps({ limited: true }).deps)).status, 429);
  globalThis.Deno = { env: { get: (k) => ({ SUPABASE_URL: "https://x.supabase.co", SUPABASE_ANON_KEY: "anon" })[k] } };
  assert.equal(await lf.rateOk(lmsReq(), async () => { throw new Error("down"); }), false);
  assert.equal(await lf.rateOk(lmsReq(), async () => new Response("null")), false);
  assert.equal(await lf.rateOk(lmsReq(), async () => new Response("{}", { status: 500 })), false);
  assert.equal(await lf.rateOk(lmsReq(), async () => new Response("true")), true);
  const seen = [];
  assert.equal(await lf.userFrom(lmsReq(), async (u, i) => { seen.push([String(u), i.headers.Authorization]); return new Response(JSON.stringify({ id: UID })); }), UID);
  assert.deepEqual(seen[0], ["https://x.supabase.co/auth/v1/user", "Bearer eyJabc"]);
  assert.equal(await lf.userFrom(lmsReq(), async () => new Response("{}", { status: 401 })), null);
  assert.equal(await lf.userFrom(lmsReq(undefined, ""), async () => new Response(JSON.stringify({ id: UID }))), null);
  delete globalThis.Deno;
  assert.equal(await lf.rateOk(lmsReq(), async () => new Response("true")), false, "no env: refused");
});
await test("lms-feed: private, loopback, link-local, CGNAT, ULA and mapped addresses are refused", async () => {
  for (const ip of ["10.1.2.3", "127.0.0.1", "169.254.169.254", "100.64.0.1", "172.16.5.4", "192.168.1.1", "0.0.0.0", "224.0.0.1", "198.18.0.1",
    "::1", "::", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "::ffff:7f00:1", "64:ff9b::a00:1", "2002:a00:1::1", "2001:db8::1", "2001::1", "ff02::1", "not-an-ip"]) {
    assert.equal(lf.ipPublic(ip), false, ip + " must be refused");
  }
  for (const ip of ["93.184.216.34", "8.8.8.8", "2606:2800:220:1::1", "2a00:1450:4001:80b::200e"]) assert.equal(lf.ipPublic(ip), true, ip + " is public");
  for (const ips of [["10.0.0.5"], ["93.184.216.34", "127.0.0.1"], ["fd12::3"]]) {
    const l = lmsDeps({ dns: { "school.example.com": ips } });
    const r = await lf.handle(lmsReq(), l.deps);
    assert.equal((await r.json()).error, "bad-url", ips.join(","));
    assert.equal(l.fetched.length, 0, "nothing is fetched");
  }
  const nx = lmsDeps({ dns: { "school.example.com": undefined } });
  delete nx.deps.resolve; nx.deps.resolve = async () => { throw new Error("NXDOMAIN"); };
  assert.equal((await (await lf.handle(lmsReq(), nx.deps)).json()).error, "bad-url", "no DNS answer: refused");
  assert.equal(lf.feedOk("https://127.0.0.1/d2l/le/calendar/feed/x"), null);
  assert.equal(lf.feedOk("https://user:pw@school.example.com/d2l/le/calendar/feed/x"), null);
  assert.equal(lf.feedOk("https://school.example.com:8443/d2l/le/calendar/feed/x"), null);
});
await test("lms-feed: every redirect is checked again (DNS too), at most 3", async () => {
  const to = (loc) => new Response(null, { status: 302, headers: { Location: loc } });
  let l = lmsDeps({ dns: { "evil.example.com": ["127.0.0.1"] }, respond: (u, n) => n === 1 ? to("https://evil.example.com/x.ics") : new Response(ICS) });
  assert.equal((await (await lf.handle(lmsReq(), l.deps)).json()).error, "bad-url");
  assert.equal(l.fetched.length, 1, "the internal address was never fetched");
  l = lmsDeps({ respond: (u, n) => n === 1 ? to("http://cdn.example.net/x.ics") : new Response(ICS) });
  assert.equal((await (await lf.handle(lmsReq(), l.deps)).json()).error, "bad-url", "no downgrade to http");
  l = lmsDeps({ respond: (u, n) => n === 1 ? to("https://cdn.example.net/x.ics") : new Response(ICS) });
  const ok = await (await lf.handle(lmsReq(), l.deps)).json();
  assert.equal(ok.ok, true); assert.equal(l.fetched[1][0], "https://cdn.example.net/x.ics");
  for (const loc of ["https://cdn.example.net/admin", "https://cdn.example.net/x.ics.html", "/d2l/home", "https://cdn.example.net/feeds/calendars/a/b"]) {
    l = lmsDeps({ respond: (u, n) => n === 1 ? to(loc) : new Response(ICS) });
    assert.equal((await (await lf.handle(lmsReq(), l.deps)).json()).error, "bad-url", "a redirect must also be a calendar feed path: " + loc);
    assert.equal(l.fetched.length, 1);
  }
  l = lmsDeps({ respond: () => to("https://cdn.example.net/again.ics") });
  assert.equal((await (await lf.handle(lmsReq(), l.deps)).json()).error, "fetch");
  assert.equal(l.fetched.length, 4, "the link plus 3 redirects, then it stops");
});
await test("lms-feed: the body is capped while it streams, and errors carry no upstream detail", async () => {
  const big = () => new Response(new ReadableStream({ start(c) { for (let i = 0; i < 9; i++) c.enqueue(new Uint8Array(1_000_000)); c.close(); } }));
  assert.equal((await (await lf.handle(lmsReq(), lmsDeps({ respond: big }).deps)).json()).error, "too-large");
  assert.equal((await (await lf.handle(lmsReq(), lmsDeps({ respond: () => new Response("x", { headers: { "content-length": "9000000" } }) }).deps)).json()).error, "too-large");
  const boom = await (await lf.handle(lmsReq(), lmsDeps({ respond: () => { throw new Error("connect ECONNREFUSED 10.9.8.7:443"); } }).deps)).json();
  assert.deepEqual(boom, { error: "fetch" });
  assert.deepEqual(await (await lf.handle(lmsReq(), lmsDeps({ respond: () => new Response("oops", { status: 502 }) }).deps)).json(), { error: "http" });
  assert.deepEqual(await (await lf.handle(lmsReq(), lmsDeps({ respond: () => new Response("no", { status: 401 }) }).deps)).json(), { error: "refused", status: 403 });
  assert.equal((await (await lf.handle(lmsReq(), lmsDeps({ respond: () => new Response("<html>") }).deps)).json()).error, "not-calendar");
});
await test("lms-feed: a linked calendar (lms \"calendar\") takes any path, with the same address checks", async () => {
  const ICLOUD = "webcal://p52-caldav.icloud.com/published/2/MTIzNDU2Nzg5";
  const dns = { "p52-caldav.icloud.com": ["17.248.1.1"], "p53-caldav.icloud.com": ["17.248.1.2"], "calendar.google.com": ["142.250.1.1"], "evil.example.com": ["10.0.0.1"] };
  let l = lmsDeps({ dns });
  let r = await (await lf.handle(lmsReq({ url: ICLOUD, lms: "calendar" }), l.deps)).json();
  assert.equal(r.ok, true); assert.equal(l.fetched[0][0], "https://p52-caldav.icloud.com/published/2/MTIzNDU2Nzg5", "webcal becomes https");
  assert.equal((await lf.handle(lmsReq({ url: ICLOUD, lms: "calendar" }), lmsDeps({ dns, limited: true }).deps)).status, 429, "rate-limited like school links");
  assert.equal((await (await lf.handle(lmsReq({ url: ICLOUD }), lmsDeps({ dns }).deps)).json()).error, "bad-url", "without lms calendar the path rules still apply");
  // iCloud sends a published calendar to another server: the redirect keeps the calendar rules, and is checked again
  const to = (loc) => new Response(null, { status: 301, headers: { Location: loc } });
  l = lmsDeps({ dns, respond: (u, n) => n === 1 ? to("https://p53-caldav.icloud.com/published/2/MTIzNDU2Nzg5") : new Response(ICS) });
  r = await (await lf.handle(lmsReq({ url: ICLOUD, lms: "calendar" }), l.deps)).json();
  assert.equal(r.ok, true); assert.equal(l.fetched[1][0], "https://p53-caldav.icloud.com/published/2/MTIzNDU2Nzg5");
  l = lmsDeps({ dns, respond: (u, n) => n === 1 ? to("https://evil.example.com/x") : new Response(ICS) });
  assert.equal((await (await lf.handle(lmsReq({ url: ICLOUD, lms: "calendar" }), l.deps)).json()).error, "bad-url", "a redirect to a private address is refused");
  assert.equal(l.fetched.length, 1);
  for (const bad of ["http://calendar.google.com/calendar/ical/x/private-y/basic.ics", "https://127.0.0.1/x.ics", "https://user:pw@calendar.google.com/x", "https://calendar.google.com:8443/x", "https://evil.example.com/x.ics", "https://printer.local/x.ics"]) {
    l = lmsDeps({ dns });
    assert.equal((await (await lf.handle(lmsReq({ url: bad, lms: "calendar" }), l.deps)).json()).error, "bad-url", bad);
    assert.equal(l.fetched.length, 0, "nothing fetched: " + bad);
  }
  assert.equal((await (await lf.handle(lmsReq({ url: ICLOUD, lms: "calendar" }), lmsDeps({ dns, respond: () => new Response("<html>") }).deps)).json()).error, "not-calendar");
});

// -- send-reminders (schedule secret, push endpoint allowlist)
function remStore(o = {}) {
  const log = { dropped: [], released: [] };
  const rows = [{ user_id: UID, id: "r:1", title: "T", body: "B", url: "", task_id: "t1", tok: "tok1", tries: 0 }];
  const subs = o.subs || [
    { id: "s1", user_id: UID, endpoint: "https://fcm.googleapis.com/fcm/send/abc", p256dh: "k", auth: "a" },
    { id: "s2", user_id: UID, endpoint: "https://169.254.169.254/latest/meta-data", p256dh: "k", auth: "a" },
    { id: "s3", user_id: UID, endpoint: "https://web.push.apple.com/xyz", p256dh: "k", auth: "a" },
  ];
  return {
    log,
    store: {
      claimDue: async () => rows, release: async (r) => log.released.push(r.id), subsFor: async () => subs, dropSub: async (id) => log.dropped.push(id),
      cleanup: async () => {}, byToken: async (id, tok) => (id === "r:1" && tok === "tok1" ? rows[0] : null),
      addSnooze: async () => { log.snoozed = true; }, markDone: async () => true, userFrom: async () => null,
      cronOk: async (s) => s === "c".repeat(64),
    },
  };
}
function fakePush() { const sent = []; return { sent, setVapidDetails() {}, sendNotification: async (sub) => { sent.push(sub.endpoint); return {}; } }; }
const remReq = (body, headers = {}) => new Request("https://x/functions/v1/send-reminders", { method: "POST", headers, body: JSON.stringify(body) });
const remOpts = (o = {}) => ({ now: NOW, api: "https://x.supabase.co/functions/v1/send-reminders", k: "anon", vapidOk: true, ...o });

await test("send-reminders: sending needs the schedule secret", async () => {
  const p = fakePush();
  assert.equal((await sr.handle(remReq({ action: "send" }), remStore().store, p, remOpts())).status, 401);
  assert.equal((await sr.handle(remReq({}), remStore().store, p, remOpts())).status, 401, "the default action is send, and it needs the secret too");
  assert.equal((await sr.handle(remReq({ action: "send" }, { "x-studyboard-cron": "wrong".repeat(10) }), remStore().store, p, remOpts())).status, 401);
  assert.equal((await sr.handle(remReq({ action: "send" }, { "x-studyboard-cron": "c".repeat(64) }), remStore().store, p, remOpts({ cronSecret: "d".repeat(64) }))).status, 401, "the env secret wins when set");
  assert.equal(p.sent.length, 0);
  assert.equal((await sr.handle(remReq({ action: "send" }, { "x-studyboard-cron": "c".repeat(64) }), remStore().store, p, remOpts())).status, 200);
  assert.equal((await sr.handle(remReq({ action: "send" }, { "x-studyboard-cron": "d".repeat(64) }), remStore().store, fakePush(), remOpts({ cronSecret: "d".repeat(64) }))).status, 200);
  assert.equal((await sr.handle(remReq({ action: "nope" }), remStore().store, p, remOpts())).status, 400);
  const chunked = new ReadableStream({ start(c) { for (let i = 0; i < 40; i++) c.enqueue(new TextEncoder().encode("x".repeat(1000))); c.close(); } });
  assert.equal((await sr.handle(new Request("https://x/functions/v1/send-reminders", { method: "POST", body: chunked, duplex: "half" }), remStore().store, p, remOpts())).status, 413);
  const s = remStore();
  assert.equal((await sr.handle(remReq({ action: "snooze", id: "r:1", tok: "tok1" }), s.store, p, remOpts())).status, 200);
  assert.equal(s.log.snoozed, true);
  assert.equal((await sr.handle(remReq({ action: "snooze", id: "r:1", tok: "bad" }), remStore().store, p, remOpts())).status, 404);
  const db = (ans) => ({ rpc: async (fn, args) => { db.last = [fn, args]; return ans; } });
  const d1 = db({ data: true, error: null });
  assert.equal(await sr.supabaseStore(d1).cronOk("c".repeat(64)), true);
  assert.equal(await sr.supabaseStore(db({ data: null, error: { message: "x" } })).cronOk("c".repeat(64)), false);
  assert.equal(await sr.supabaseStore(d1).cronOk("short"), false);
});
await test("send-reminders: pushes only go to the real push services", async () => {
  for (const e of ["https://fcm.googleapis.com/fcm/send/x", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://foo.push.services.mozilla.com/x",
    "https://wns2-by3p.notify.windows.com/w/?token=x", "https://web.push.apple.com/abc", "https://api.push.apple.com/3/device/x"]) assert.equal(sr.pushHostOk(e), true, e);
  for (const e of ["http://fcm.googleapis.com/x", "https://fcm.googleapis.com:8443/x", "https://fcm.googleapis.com.evil.com/x", "https://evilfcm.googleapis.com/x",
    "https://169.254.169.254/x", "https://localhost/x", "https://user@fcm.googleapis.com/x", "https://push.apple.com.evil/x", "https://notify.windows.com/x", ""]) assert.equal(sr.pushHostOk(e), false, e);
  const s = remStore(), p = fakePush();
  const out = await (await sr.handle(remReq({ action: "send" }, { "x-studyboard-cron": "c".repeat(64) }), s.store, p, remOpts())).json();
  assert.deepEqual(p.sent.sort(), ["https://fcm.googleapis.com/fcm/send/abc", "https://web.push.apple.com/xyz"]);
  assert.deepEqual(s.log.dropped, ["s2"], "a non-push address is removed, never contacted");
  assert.equal(out.sent, 1);
  const db = { from: () => ({ select: () => ({ in: async () => ({ data: remStore().store && [
    { id: "a", user_id: UID, endpoint: "https://fcm.googleapis.com/fcm/send/1" }, { id: "b", user_id: UID, endpoint: "https://10.0.0.1/x" }], error: null }) }) }) };
  assert.deepEqual((await sr.supabaseStore(db).subsFor([UID])).map(x => x.id), ["a"]);
});

await test("send-reminders: due reminders are claimed in bounded batches, oldest first, never all at once", async () => {
  const due = Array.from({ length: 450 }, (_, i) => ({ user_id: i % 2 ? UID : OTHER, id: "r:" + i, title: "T", body: "B", url: "", task_id: "", tok: "t" + i, tries: 0 }));
  const claims = [], released = [];
  const store = { ...remStore().store, claimDue: async (now, limit) => { claims.push(limit); return due.splice(0, limit); },
    subsFor: async (users) => users.map((u) => ({ id: "s-" + u, user_id: u, endpoint: "https://fcm.googleapis.com/fcm/send/" + u, p256dh: "k", auth: "a" })),
    release: async (r) => released.push(r.id) };
  let n = 0;
  const p = { setVapidDetails() {}, sendNotification: async () => { if (++n === 3) throw Object.assign(new Error("boom"), { statusCode: 500 }); return {}; } };
  const out = await sr.sendDue(store, p, NOW, "https://x/api", "anon");
  assert.deepEqual(claims, [200, 200, 200]);
  assert.equal(out.due, 450); assert.equal(out.sent, 449); assert.equal(out.failed, 1); assert.equal(released.length, 1);
  const big = Array.from({ length: 5000 }, (_, i) => ({ user_id: UID, id: "r:" + i, title: "T", body: "B", url: "", task_id: "", tok: "t", tries: 0 }));
  const out2 = await sr.sendDue({ ...store, claimDue: async (now, limit) => big.splice(0, limit) }, fakePush(), NOW, "https://x/api", "anon");
  assert.ok(out2.due <= 1000 && big.length >= 4000, "one run claims at most 5 batches");
  const calls = [];
  const db1 = { rpc: async (fn, args) => { calls.push([fn, args]); return { data: [due[0] || { id: "x" }], error: null }; } };
  await sr.supabaseStore(db1).claimDue(NOW, 200);
  assert.equal(calls[0][0], "studyboard_reminders_claim"); assert.equal(calls[0][1].p_limit, 200); assert.equal(calls[0][1].p_late_ms, 6 * 3600_000);
  const q = { limit: null, updates: 0 };
  const chain = (res) => { const c = { select: () => c, is: () => c, lte: () => c, gt: () => c, eq: () => c, order: () => c,
    limit: (n) => { q.limit = n; return Promise.resolve(res); }, update: () => { q.updates++; return c; }, then: (f) => Promise.resolve({ data: [{ user_id: UID, id: "r:1" }], error: null }).then(f) }; return c; };
  const db2 = { rpc: async () => ({ data: null, error: { code: "PGRST202", message: "Could not find the function public.studyboard_reminders_claim" } }),
    from: () => chain({ data: [{ user_id: UID, id: "r:1" }, { user_id: UID, id: "r:2" }], error: null }) };
  const got = await sr.supabaseStore(db2).claimDue(NOW, 50);
  assert.equal(q.limit, 50); assert.equal(q.updates, 2); assert.equal(got.length, 2);
  await assert.rejects(sr.supabaseStore({ rpc: async () => ({ data: null, error: { code: "57014", message: "timeout" } }) }).claimDue(NOW, 50));
});

// -- send-reminders
import { generateKeyPairSync, createPublicKey, verify as nodeVerify } from "node:crypto";
const rsa = generateKeyPairSync("rsa", { modulusLength: 2048 });
const ec = generateKeyPairSync("ec", { namedCurve: "P-256" });
const SA = { type: "service_account", project_id: "sb-proj", client_email: "push@sb-proj.iam.gserviceaccount.com", private_key: rsa.privateKey.export({ type: "pkcs8", format: "pem" }) };
const P8 = ec.privateKey.export({ type: "pkcs8", format: "pem" });
const jwtParts = (j) => { const [h, c, sg] = j.split("."); const dec = (x) => JSON.parse(Buffer.from(x, "base64url").toString()); return { h: dec(h), c: dec(c), input: h + "." + c, sig: Buffer.from(sg, "base64url") }; };
const FCM_TOKEN = "fcm:" + "dQw4w9WgXcQ:APA91b" + "x".repeat(140);
const APNS_TOKEN = "apns:" + "ab".repeat(32);
function nativeDeps(o = {}) {
  const calls = [];
  const envs = Object.assign({ FCM_SERVICE_ACCOUNT: JSON.stringify(SA), APNS_KEY_P8: P8, APNS_KEY_ID: "KEY1234567", APNS_TEAM_ID: "TEAM123456" }, o.env || {});
  const f = async (url, init = {}) => {
    const u = String(url); calls.push({ u, init });
    if (u === "https://oauth2.googleapis.com/token") return new Response(JSON.stringify({ access_token: "ya29.tok", expires_in: 3600 }));
    if (u.startsWith("https://fcm.googleapis.com/v1/")) return o.fcm ? o.fcm(init) : new Response(JSON.stringify({ name: "projects/sb-proj/messages/1" }));
    if (u.includes("push.apple.com/3/device/")) return o.apns ? o.apns(u, init) : new Response("", { status: 200 });
    return new Response("{}", { status: 500 });
  };
  return { calls, deps: { env: (k) => envs[k] ?? "", fetch: f, now: () => NOW, log } };
}
const MSG = { title: "Due soon", body: "Essay at 5 pm", rid: "r:1", taskId: "t1", url: "https://app.example/?task=t1", tok: "tok1", api: "https://x.supabase.co/functions/v1/send-reminders", k: "anon" };

await test("send-reminders: FCM mints an OAuth token (RS256 JWT grant), caches it, and sends the v1 message shape", async () => {
  const n = nativeDeps(); const ns = sr.nativeSender(n.deps);
  assert.equal(await ns.fcm({ id: "f1", user_id: UID, endpoint: FCM_TOKEN, p256dh: "", auth: "", kind: "fcm" }, MSG), "ok");
  assert.equal(await ns.fcm({ id: "f1", user_id: UID, endpoint: FCM_TOKEN, p256dh: "", auth: "", kind: "fcm" }, MSG), "ok");
  const mint = n.calls.filter(c => c.u === "https://oauth2.googleapis.com/token");
  assert.equal(mint.length, 1, "the access token is cached");
  const form = new URLSearchParams(mint[0].init.body);
  assert.equal(form.get("grant_type"), "urn:ietf:params:oauth:grant-type:jwt-bearer");
  const j = jwtParts(form.get("assertion"));
  assert.deepEqual(j.h, { alg: "RS256", typ: "JWT" });
  assert.equal(j.c.iss, SA.client_email); assert.equal(j.c.aud, "https://oauth2.googleapis.com/token");
  assert.equal(j.c.scope, "https://www.googleapis.com/auth/firebase.messaging"); assert.equal(j.c.exp - j.c.iat, 3600); assert.equal(j.c.iat, S);
  assert.equal(nodeVerify("RSA-SHA256", Buffer.from(j.input), rsa.publicKey, j.sig), true, "signed with the service account key");
  const send = n.calls.find(c => c.u.startsWith("https://fcm.googleapis.com/"));
  assert.equal(send.u, "https://fcm.googleapis.com/v1/projects/sb-proj/messages:send");
  assert.equal(send.init.headers.Authorization, "Bearer ya29.tok");
  const body = JSON.parse(send.init.body);
  assert.equal(body.message.token, FCM_TOKEN.slice(4));
  assert.equal(body.message.notification, undefined, "a data message, so the app draws it with Mark Done and Snooze 1 Hour");
  assert.deepEqual(body.message.data, { sbRem: "1", title: "Due soon", body: "Essay at 5 pm", taskId: "t1", rid: "r:1", url: MSG.url, tok: "tok1", api: MSG.api, k: "anon" });
  assert.ok(Object.values(body.message.data).every(v => typeof v === "string"), "FCM data values are all strings");
  assert.deepEqual(body.message.android, { priority: "HIGH", ttl: "21600s" });
  const n2 = nativeDeps({ env: { FIREBASE_PROJECT_ID: "other-proj" } });
  await sr.nativeSender(n2.deps).fcm({ id: "f1", user_id: UID, endpoint: FCM_TOKEN, kind: "fcm" }, MSG);
  assert.ok(n2.calls.some(c => c.u === "https://fcm.googleapis.com/v1/projects/other-proj/messages:send"));
});
await test("send-reminders: dead FCM tokens (404 UNREGISTERED, 400 INVALID_ARGUMENT token) are removed; other errors retry", async () => {
  const sub = { id: "f1", user_id: UID, endpoint: FCM_TOKEN, kind: "fcm" };
  const r404 = () => new Response(JSON.stringify({ error: { code: 404, status: "NOT_FOUND", details: [{ errorCode: "UNREGISTERED" }] } }), { status: 404 });
  const r400 = () => new Response(JSON.stringify({ error: { code: 400, status: "INVALID_ARGUMENT", message: "The registration token is not a valid FCM registration token" } }), { status: 400 });
  const r500 = () => new Response("{}", { status: 503 });
  assert.equal(await sr.nativeSender(nativeDeps({ fcm: r404 }).deps).fcm(sub, MSG), "gone");
  assert.equal(await sr.nativeSender(nativeDeps({ fcm: r400 }).deps).fcm(sub, MSG), "gone");
  assert.equal(await sr.nativeSender(nativeDeps({ fcm: r500 }).deps).fcm(sub, MSG), "fail");
  const st = remStore({ subs: [sub] });
  const out = await sr.sendDue(st.store, fakePush(), NOW, MSG.api, "anon", sr.nativeSender(nativeDeps({ fcm: r404 }).deps));
  assert.deepEqual(st.log.dropped, ["f1"]); assert.equal(out.removed, 1);
});
await test("send-reminders: APNs uses an ES256 JWT (kid, iss, iat; cached), the right headers and body, and drops dead tokens", async () => {
  const n = nativeDeps(); const ns = sr.nativeSender(n.deps);
  const sub = { id: "a1", user_id: UID, endpoint: APNS_TOKEN, p256dh: "", auth: "", kind: "apns", apns_env: null };
  assert.equal(await ns.apns(sub, MSG), "ok");
  assert.equal(await ns.apns(sub, MSG), "ok");
  const c = n.calls.filter(x => x.u.includes("/3/device/"));
  assert.equal(c[0].u, "https://api.push.apple.com/3/device/" + "ab".repeat(32));
  const h = c[0].init.headers;
  assert.equal(h["apns-topic"], "com.studyboardapp.studyboard"); assert.equal(h["apns-push-type"], "alert"); assert.equal(h["apns-priority"], "10");
  assert.equal(h["apns-expiration"], String(S + 6 * 3600));
  const tok = h.authorization.replace(/^bearer /, "");
  assert.equal(c[1].init.headers.authorization, h.authorization, "the provider token is cached");
  const j = jwtParts(tok);
  assert.deepEqual(j.h, { alg: "ES256", kid: "KEY1234567" }); assert.deepEqual(j.c, { iss: "TEAM123456", iat: S });
  assert.equal(j.sig.length, 64, "JOSE r||s signature");
  assert.equal(nodeVerify("SHA256", Buffer.from(j.input), { key: createPublicKey(ec.privateKey), dsaEncoding: "ieee-p1363" }, j.sig), true);
  assert.deepEqual(JSON.parse(c[0].init.body), { aps: { alert: { title: "Due soon", body: "Essay at 5 pm" }, sound: "default", category: "SB_REMINDER_TASK" }, taskId: "t1", rid: "r:1", url: MSG.url, tok: "tok1", api: MSG.api, k: "anon" });
  const nc = nativeDeps(); await sr.nativeSender(nc.deps).apns(sub, { ...MSG, taskId: "" });
  assert.equal(JSON.parse(nc.calls.find(x => x.u.includes("/3/device/")).init.body).aps.category, "SB_REMINDER", "no task: Snooze only");
  const n2 = nativeDeps({ env: { APNS_TOPIC: "com.example.other" } });
  await sr.nativeSender(n2.deps).apns({ ...sub, apns_env: "sandbox" }, MSG);
  assert.ok(n2.calls[0].u.startsWith("https://api.sandbox.push.apple.com/3/device/")); assert.equal(n2.calls[0].init.headers["apns-topic"], "com.example.other");
  const bad = () => new Response(JSON.stringify({ reason: "BadDeviceToken" }), { status: 400 });
  const n3 = nativeDeps({ apns: (u) => u.includes("sandbox") ? new Response("", { status: 200 }) : bad() });
  assert.equal(await sr.nativeSender(n3.deps).apns(sub, MSG), "ok");
  assert.deepEqual(n3.calls.map(x => new URL(x.u).host), ["api.push.apple.com", "api.sandbox.push.apple.com"]);
  assert.equal(await sr.nativeSender(nativeDeps({ apns: bad }).deps).apns(sub, MSG), "gone", "bad on both servers: removed");
  assert.equal(await sr.nativeSender(nativeDeps({ apns: bad }).deps).apns({ ...sub, apns_env: "production" }, MSG), "gone");
  assert.equal(await sr.nativeSender(nativeDeps({ apns: () => new Response(JSON.stringify({ reason: "Unregistered" }), { status: 410 }) }).deps).apns(sub, MSG), "gone");
  assert.equal(await sr.nativeSender(nativeDeps({ apns: () => new Response(JSON.stringify({ reason: "TooManyRequests" }), { status: 429 }) }).deps).apns(sub, MSG), "fail");
});
await test("send-reminders: phone kinds are skipped (rows kept) when their secrets aren't set; bad tokens never sent", async () => {
  const subs = [{ id: "f1", user_id: UID, endpoint: FCM_TOKEN, kind: "fcm" }, { id: "a1", user_id: UID, endpoint: APNS_TOKEN, kind: "apns" },
    { id: "w1", user_id: UID, endpoint: "https://fcm.googleapis.com/fcm/send/abc", p256dh: "k", auth: "a", kind: "webpush" },
    { id: "x1", user_id: UID, endpoint: "fcm:short", kind: "fcm" }, { id: "x2", user_id: UID, endpoint: "https://web.push.apple.com/x", kind: "apns" }];
  const n = nativeDeps({ env: { FCM_SERVICE_ACCOUNT: "", APNS_KEY_P8: "" } }); const ns = sr.nativeSender(n.deps);
  assert.equal(ns.configured(), false);
  assert.equal(await ns.fcm(subs[0], MSG), "skip"); assert.equal(await ns.apns(subs[1], MSG), "skip");
  const st = remStore({ subs }), p = fakePush();
  const out = await sr.sendDue(st.store, p, NOW, MSG.api, "anon", ns);
  assert.equal(n.calls.length, 0, "nothing contacted for unconfigured kinds");
  assert.deepEqual(p.sent, ["https://fcm.googleapis.com/fcm/send/abc"]);
  assert.deepEqual(st.log.dropped.sort(), ["x1", "x2"], "malformed rows are removed; skipped ones stay");
  assert.equal(out.sent, 1);
  for (const [sub, ok] of [[subs[0], true], [subs[1], true], [subs[3], false], [subs[4], false], [{ endpoint: "apns:" + "zz".repeat(32), kind: "apns" }, false]]) assert.equal(sr.subOk(sub), ok, sub.endpoint);
  const st2 = remStore({ subs: [subs[0], subs[2]] }), p2 = fakePush(), n2 = nativeDeps();
  const r2 = await sr.handle(remReq({ action: "send" }, { "x-studyboard-cron": "c".repeat(64) }), st2.store, p2, remOpts({ vapidOk: false, native: sr.nativeSender(n2.deps) }));
  assert.equal(r2.status, 200); assert.equal(p2.sent.length, 0); assert.ok(n2.calls.some(c => c.u.startsWith("https://fcm.googleapis.com/v1/")));
  assert.equal((await sr.handle(remReq({ action: "send" }, { "x-studyboard-cron": "c".repeat(64) }), st2.store, p2, remOpts({ vapidOk: false, native: ns }))).status, 500, "nothing set up at all: the setup message");
  let asked = [];
  const db = { from: () => ({ select: (cols) => ({ in: async () => { asked.push(cols); return cols.includes("kind") ? { data: null, error: { code: "42703", message: "column push_subscriptions.kind does not exist" } } : { data: [{ id: "w", user_id: UID, endpoint: "https://fcm.googleapis.com/fcm/send/1" }], error: null }; } }) }) };
  assert.deepEqual((await sr.supabaseStore(db).subsFor([UID])).map(x => x.id), ["w"]); assert.equal(asked.length, 2);
});

// -- apple-external (EU website-purchase link: Apple's tokens and sales reports)
const ax = await load("supabase-functions/apple-external/index.ts");
const tok = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const T_ACQ = tok({ appAppleId: 1, bundleId: "com.studyboardapp.studyboard", tokenCreationDate: NOW - 3600_000, tokenExpirationDate: NOW + 86400_000, externalPurchaseId: "EPID-ACQ-0001", tokenType: "ACQUISITION" });
await test("apple-external: Apple's tokens are decoded and checked (this app's bundle, a known type, sane dates)", async () => {
  assert.deepEqual(ax.decodeToken(T_ACQ, "com.studyboardapp.studyboard"), { id: "EPID-ACQ-0001", type: "ACQUISITION", created: NOW - 3600_000, expires: NOW + 86400_000 });
  assert.equal(ax.decodeToken(T_ACQ, "com.other.app"), null);
  assert.equal(ax.decodeToken(tok({ bundleId: "com.studyboardapp.studyboard", tokenCreationDate: NOW, externalPurchaseId: "EPID-X-0001", tokenType: "WHATEVER" }), "com.studyboardapp.studyboard"), null);
  assert.equal(ax.decodeToken("not a token!", "com.studyboardapp.studyboard"), null);
});
const axEnv = { SUPABASE_URL: "https://db", SUPABASE_SERVICE_ROLE_KEY: "svc", APPLE_BUNDLE_ID: "com.studyboardapp.studyboard", APPLE_REPORT_SECRET: "rep-secret-rep-secret", APPLE_IAP_KEY_ID: "KEY123", APPLE_IAP_ISSUER_ID: "iss-uuid" };
const { privateKey: AK, publicKey: APUB } = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
axEnv.APPLE_IAP_PRIVATE_KEY = "-----BEGIN PRIVATE KEY-----\n" + Buffer.from(await crypto.subtle.exportKey("pkcs8", AK)).toString("base64") + "\n-----END PRIVATE KEY-----";
const axDeps = (fetchFn) => ({ env: k => axEnv[k] ?? "", fetch: fetchFn, now: () => NOW, log, uuid: () => "00000000-0000-4000-8000-000000000001" });
await test("apple-external: tokens from a signed-in account are saved to it, with the tap", async () => {
  const calls = [];
  const f = async (url, init = {}) => { calls.push([String(url), init]); if (/auth\/v1\/user/.test(url)) return new Response(JSON.stringify({ id: UID })); return new Response("1"); };
  const r = await ax.handle(new Request("https://x/functions/v1/apple-external/tokens", { method: "POST", headers: { authorization: "Bearer userjwt" }, body: JSON.stringify({ tokens: [T_ACQ, "junk"], tap: true, storefront: "DEU" }) }), axDeps(f));
  assert.equal(r.status, 200);
  const rpc = calls.find(c => /studyboard_apple_add_tokens/.test(c[0])); const b = JSON.parse(rpc[1].body);
  assert.equal(b.p_uid, UID); assert.equal(b.p_tap, true); assert.equal(b.p_storefront, "DEU"); assert.deepEqual(b.p_tokens.map(t => t.id), ["EPID-ACQ-0001"]);
  const r2 = await ax.handle(new Request("https://x/functions/v1/apple-external/tokens", { method: "POST", body: "{}" }), axDeps(f));
  assert.equal(r2.status, 401);
});
await test("apple-external: the report job needs its secret, signs an ES256 JWT for Apple, and sends sales then quiet tokens", async () => {
  const sent = [], patched = [];
  const f = async (url, init = {}) => {
    url = String(url);
    if (url.startsWith("https://api.storekit")) { sent.push({ url, auth: init.headers.Authorization, body: JSON.parse(init.body) }); return new Response("{}", { status: 200 }); }
    if (/studyboard_apple_line_items\?sent_at=is\.null/.test(url)) return new Response(JSON.stringify([{ line_item_id: "in_1", external_purchase_id: "EPID-ACQ-0001", payload: { lineItemId: "in_1" }, request_id: "rid-1" }]));
    if (/studyboard_apple_tokens\?report_status=is\.null/.test(url)) return new Response(JSON.stringify([{ external_purchase_id: "EPID-SRV-0002", user_id: UID, token_type: "SERVICES", created_at: "2026-01-01T00:00:00Z", report_request_id: null }]));
    if (/external_purchase_id=neq/.test(url)) return new Response("[]");
    if (init.method === "PATCH") { patched.push([url, JSON.parse(init.body)]); return new Response(null, { status: 204 }); }
    return new Response("[]");
  };
  const bad = await ax.handle(new Request("https://x/functions/v1/apple-external/report", { method: "POST", headers: { "x-report-secret": "nope" } }), axDeps(f));
  assert.equal(bad.status, 403);
  const r = await ax.handle(new Request("https://x/functions/v1/apple-external/report", { method: "POST", headers: { "x-report-secret": axEnv.APPLE_REPORT_SECRET } }), axDeps(f));
  const out = await r.json();
  assert.equal(out.sales, 1, JSON.stringify(out)); assert.equal(out.quiet, 1);
  assert.equal(sent[0].url, "https://api.storekit.apple.com/externalPurchase/v1/reports");
  assert.deepEqual(sent[0].body, { requestIdentifier: "rid-1", externalPurchaseId: "EPID-ACQ-0001", status: "LINE_ITEM", lineItems: [{ lineItemId: "in_1" }] });
  assert.deepEqual(sent[1].body, { requestIdentifier: "00000000-0000-4000-8000-000000000001", externalPurchaseId: "EPID-SRV-0002", status: "NO_LINE_ITEM" });
  const [h, c, sig] = sent[0].auth.replace("Bearer ", "").split(".");
  const head = JSON.parse(Buffer.from(h, "base64url")), claims = JSON.parse(Buffer.from(c, "base64url"));
  assert.deepEqual(head, { alg: "ES256", kid: "KEY123", typ: "JWT" });
  assert.equal(claims.aud, "appstoreconnect-v1"); assert.equal(claims.bid, "com.studyboardapp.studyboard"); assert.equal(claims.iss, "iss-uuid"); assert.ok(claims.exp - claims.iat <= 3600);
  assert.ok(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, APUB, Buffer.from(sig, "base64url"), new TextEncoder().encode(h + "." + c)));
  assert.ok(patched.some(p => /line_item_id=in\.\(in_1\)/.test(p[0]) && p[1].sent_at) && patched.some(p => p[1].report_status === "NO_LINE_ITEM"));
});
await test("billing-webhook: a paid invoice becomes Apple's line item in milli-units, with the EU tax country", async () => {
  const inv = { id: "in_9", currency: "eur", amount_paid: 399, total_excluding_tax: 335, billing_reason: "subscription_create", status_transitions: { paid_at: S }, customer_address: { country: "de" }, parent: { subscription_details: { metadata: { plan: "monthly" } } } };
  const p = wh.appleInvoice(inv, "cus_1", "sub_1", S, NOW + 30 * 86400_000);
  assert.deepEqual(p, { customer: "cus_1", subscription: "sub_1", invoice: "in_9", reason: "subscription_create", paid_at: NOW, period_start: NOW, period_end: NOW + 30 * 86400_000, currency: "eur", amount_in: 3990, amount_ex: 3350, tax: 640, tax_country: "DEU", plan: "monthly" });
  assert.equal(wh.milli(500, "jpy"), 500000);
});

// -- delete-account: Sign in with Apple is revoked with Apple
await test("delete-account: Apple's code is swapped for a token at sign-in, and the token is revoked with Apple (signed ES256 client secret)", async () => {
  const { privateKey: SK, publicKey: SP } = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const env = { SUPABASE_URL: "https://db", SUPABASE_SERVICE_ROLE_KEY: "svc", APPLE_TEAM_ID: "TEAM123456", APPLE_SIGNIN_KEY_ID: "KEYSIWA123", APPLE_BUNDLE_ID: "com.studyboardapp.studyboard",
    APPLE_SIGNIN_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\n" + Buffer.from(await crypto.subtle.exportKey("pkcs8", SK)).toString("base64") + "\n-----END PRIVATE KEY-----" };
  const calls = []; let stored = null;
  const f = async (url, init = {}) => {
    url = String(url); calls.push([url, init]);
    if (/auth\/v1\/user/.test(url)) return new Response(JSON.stringify({ id: UID }));
    if (url === "https://appleid.apple.com/auth/token") return new Response(JSON.stringify({ refresh_token: "rt-apple-1" }));
    if (url === "https://appleid.apple.com/auth/revoke") return new Response("", { status: 200 });
    if (/studyboard_apple_signin\?on_conflict/.test(url)) { stored = JSON.parse(init.body); return new Response(null, { status: 201 }); }
    return new Response("[]");
  };
  const dd = { env: k => env[k] ?? "", fetch: f, now: () => NOW, log };
  const r = await da.handle(new Request("https://x/functions/v1/delete-account/apple-token", { method: "POST", headers: { authorization: "Bearer u" }, body: JSON.stringify({ code: "c.apple-code-123" }) }), dd);
  assert.equal(r.status, 200); assert.deepEqual((await r.json()).ok, true);
  assert.equal(stored.user_id, UID); assert.equal(stored.refresh_token, "rt-apple-1"); assert.equal(stored.client_id, "com.studyboardapp.studyboard");
  const ex = new URLSearchParams(calls.find(c => c[0] === "https://appleid.apple.com/auth/token")[1].body);
  assert.equal(ex.get("grant_type"), "authorization_code"); assert.equal(ex.get("code"), "c.apple-code-123"); assert.equal(ex.get("client_id"), "com.studyboardapp.studyboard");
  const [h, c, sig] = ex.get("client_secret").split(".");
  const head = JSON.parse(Buffer.from(h, "base64url")), cl = JSON.parse(Buffer.from(c, "base64url"));
  assert.deepEqual(head, { alg: "ES256", kid: "KEYSIWA123" }); assert.equal(cl.iss, "TEAM123456"); assert.equal(cl.aud, "https://appleid.apple.com"); assert.equal(cl.sub, "com.studyboardapp.studyboard");
  assert.ok(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, SP, Buffer.from(sig, "base64url"), new TextEncoder().encode(h + "." + c)));
  // revoking (the helper the deletion uses)
  calls.length = 0;
  assert.equal(await da.appleRevoke(dd, "rt-apple-1", "com.studyboardapp.studyboard"), true);
  const rv = new URLSearchParams(calls[0][1].body);
  assert.equal(calls[0][0], "https://appleid.apple.com/auth/revoke"); assert.equal(rv.get("token"), "rt-apple-1"); assert.equal(rv.get("token_type_hint"), "refresh_token");
});

// -- lms-find (Find your school: the school site's address)
await test("lms-find: tries the school's own address first, then the provider's", async () => {
  const c = lfind.candidates("brightspace", ["bcit.ca"]);
  assert.equal(c[0], "learn.bcit.ca"); assert.ok(c.indexOf("learn.bcit.ca") < c.indexOf("bcit.brightspace.com"));
  assert.ok(lfind.candidates("canvas", ["ubc.ca"]).includes("ubc.instructure.com"));
  assert.ok(lfind.candidates("blackboard", ["example.edu"]).includes("example.blackboard.com"));
  const md = lfind.candidates("moodle", ["school.edu"]);
  assert.equal(md[0], "moodle.school.edu"); assert.ok(!md.includes("school.moodlecloud.com"), "a name anyone can register is never guessed");
});
await test("lms-find: BCIT -> learn.bcit.ca (its site sends sign-in to Microsoft); a provider address that forwards is followed; a plain site isn't a school site", async () => {
  const site = {
    "https://learn.bcit.ca/d2l/login": () => new Response(null, { status: 302, headers: { location: "/d2l/lp/auth/login/samlLogin.d2l" } }),
    "https://learn.bcit.ca/d2l/lp/auth/login/samlLogin.d2l": () => new Response(null, { status: 302, headers: { location: "https://login.microsoftonline.com/x/saml2?SAMLRequest=abc" } }),
    "https://ubc.instructure.com/login": () => new Response(null, { status: 301, headers: { location: "https://canvas.ubc.ca/login" } }),
    "https://canvas.ubc.ca/login": () => new Response("<html><title>Log In to Canvas</title>instructure</html>", { status: 200, headers: { "x-canvas-meta": "q=1" } }),
    // a university page that only mentions Canvas isn't Canvas; SDSU's Canvas answers its own sign-in page with a 404
    "https://canvas.mention.edu/login": () => new Response(null, { status: 302, headers: { location: "https://www.mention.edu/help" } }),
    "https://www.mention.edu/help": () => new Response("<html>How to use Canvas by Instructure</html>", { status: 200 }),
    "https://canvas.sdsu.edu/login": () => new Response(null, { status: 301, headers: { location: "https://sdsu.instructure.com/login" } }),
    "https://sdsu.instructure.com/login": () => new Response(null, { status: 302, headers: { "x-canvas-meta": "q=1", location: "https://sdsu.instructure.com/login/saml" } }),
    "https://sdsu.instructure.com/login/saml": () => new Response("Not available", { status: 503 }),
    // a Canvas address no school uses: Canvas answers its sign-in address with "not found"
    "https://dal.instructure.com/login": () => new Response("Not found", { status: 404, headers: { "x-canvas-meta": "q=1" } }),
    "https://learn.plain.ca/d2l/login": () => new Response("<html>Our learning centre</html>", { status: 200 }),
  };
  const f = async (url) => (site[String(url)] || (() => new Response("nope", { status: 404 })))();
  const dd = { env: () => "", fetch: f, now: () => NOW, log };
  assert.equal(await lfind.probe(dd, "brightspace", "learn.bcit.ca"), "learn.bcit.ca");
  assert.equal(await lfind.probe(dd, "canvas", "ubc.instructure.com"), "canvas.ubc.ca");
  assert.equal(await lfind.probe(dd, "canvas", "canvas.mention.edu"), "", "a page that only mentions Canvas");
  assert.equal(await lfind.probe(dd, "canvas", "canvas.sdsu.edu"), "sdsu.instructure.com", "Canvas answered (its header), though a later sign-in step failed");
  assert.equal(await lfind.probe(dd, "canvas", "dal.instructure.com"), "", "an unused Canvas address");
  assert.equal(await lfind.probe(dd, "brightspace", "learn.plain.ca"), "");
  assert.equal(await lfind.probe(dd, "brightspace", "d2l.nothing.ca"), "");
  assert.ok(lfind.PROVIDER_HOST.test("sno.instructure.com") && !lfind.PROVIDER_HOST.test("lausdschoology.azurewebsites.net"), "a site found only by forwarding to some other host doesn't count");
});
await test("lms-find: looks a school up once, then answers from what it remembered", async () => {
  const calls = []; let saved = null, kept = [];
  const f = async (url, init = {}) => {
    url = String(url); calls.push(url);
    if (/school_lms\?school_key=eq/.test(url)) return new Response(JSON.stringify(kept));
    if (/studyboard_plan_rate_hit/.test(url)) return new Response("true");
    if (/schools\?key=eq/.test(url)) return new Response(JSON.stringify([{ domains: ["bcit.ca"], web: "http://www.bcit.ca/" }]));
    if (/school_lms\?on_conflict/.test(url)) { saved = JSON.parse(init.body); return new Response(null, { status: 201 }); }
    if (url === "https://learn.bcit.ca/d2l/login") return new Response(null, { status: 302, headers: { location: "https://login.microsoftonline.com/x" } });
    return new Response("", { status: 404 });
  };
  const env = { SUPABASE_URL: "https://db", SUPABASE_SERVICE_ROLE_KEY: "svc" };
  const dd = { env: k => env[k] ?? "", fetch: f, now: () => NOW, log };
  const ask = () => lfind.handle(new Request("https://x/functions/v1/lms-find", { method: "POST", body: JSON.stringify({ key: "bcit.ca", lms: "brightspace" }) }), dd);
  // learn.bcit.ca's /d2l/login goes straight to Microsoft: counted only with a D2L page on the way, so here it's not found...
  let r = await (await ask()).json();
  assert.equal(r.host, ""); assert.equal(saved.host, "");
  kept = [{ lms: "brightspace", host: "learn.bcit.ca", checked_at: new Date(NOW - 86400_000).toISOString() }]; calls.length = 0;
  r = await (await ask()).json();
  assert.equal(r.host, "learn.bcit.ca"); assert.ok(!calls.some(u => u.startsWith("https://learn.")), "answered from what it remembered, without looking again");
});

await test("lms-find: auto finds which platform a school uses (all four at once), and remembers each", async () => {
  const saved = [];
  const f = async (url, init = {}) => {
    url = String(url);
    if (/school_lms\?school_key=eq/.test(url)) return new Response("[]");
    if (/studyboard_plan_rate_hit/.test(url)) return new Response("true");
    if (/schools\?key=eq/.test(url)) return new Response(JSON.stringify([{ domains: ["ubc.ca"], web: "", kind: "university" }]));
    if (/school_lms\?on_conflict/.test(url)) { saved.push(JSON.parse(init.body)); return new Response(null, { status: 201 }); }
    if (url === "https://canvas.ubc.ca/login") return new Response("<html>Log In to Canvas, instructure</html>", { status: 200, headers: { "x-canvas-meta": "q=1" } });
    return new Response("", { status: 404 });
  };
  const env = { SUPABASE_URL: "https://db", SUPABASE_SERVICE_ROLE_KEY: "svc" };
  const dd = { env: k => env[k] ?? "", fetch: f, now: () => NOW, log };
  const r = await (await lfind.handle(new Request("https://x/functions/v1/lms-find", { method: "POST", body: JSON.stringify({ key: "ubc.ca", lms: "auto" }) }), dd)).json();
  assert.deepEqual(r, { host: "canvas.ubc.ca", lms: "canvas" });
  assert.deepEqual(saved.map(x => x.lms + ":" + x.host).sort(), ["blackboard:", "brightspace:", "canvas:canvas.ubc.ca", "moodle:"], "each platform's answer is remembered");
  const bad = await lfind.handle(new Request("https://x/functions/v1/lms-find", { method: "POST", body: JSON.stringify({ key: "ubc.ca", lms: "schoology" }) }), dd);
  assert.equal(bad.status, 400);
});
await test("lms-find: Canvas's school directory: the school's own domain, its exact name, its place; never a school district for a college", async () => {
  const DIR = [
    { name: "Concordia University Irvine", domain: "cui.instructure.com" }, { name: "UC Irvine", domain: "canvas.eee.uci.edu" },
    { name: "Irvine USD Students and Teachers", domain: "iusd.instructure.com" },
    { name: "The University of North Carolina at Chapel Hill", domain: "uncch.instructure.com" }, { name: "UNC Wilmington", domain: "uncw.instructure.com" },
    { name: "UMass Amherst ", domain: "umamherst.instructure.com" }, { name: "University of Massachusetts Amherst Canvas Catalog - Other Users", domain: "umamherst-catalog.instructure.com" },
    { name: "Amherst County Public Schools - VA - Parents", domain: "amherst.instructure.com" }];
  const f = async url => { const t = new URL(String(url)).searchParams.get("search_term").toLowerCase().split(" ");
    return new Response(JSON.stringify(DIR.filter(x => t.every(w => x.name.toLowerCase().includes(w) || ["university", "of", "at", "the", "college", "california,"].includes(w))))); };
  const dd = { env: () => "", fetch: f, now: () => NOW, log };
  assert.equal(await lfind.canvasDirectory(dd, "University of California, Irvine", ["uci.edu"], "", false), "canvas.eee.uci.edu");
  assert.equal(await lfind.canvasDirectory(dd, "University of North Carolina at Chapel Hill", ["unc.edu"], "", false), "uncch.instructure.com");
  assert.equal(await lfind.canvasDirectory(dd, "University of Massachusetts at Amherst", ["umass.edu"], "", false), "umamherst.instructure.com");
  assert.equal(await lfind.canvasDirectory(dd, "Amherst College", ["amherst.edu"], "", false), "", "not Amherst County Public Schools");
});
await test("lms-find: a district's domain from a school website (elite.guhsd.net -> guhsd.net, not a web host)", async () => {
  assert.equal(lfind.siteDomain("http://elite.guhsd.net"), "guhsd.net");
  assert.equal(lfind.siteDomain("https://www.isd535.k12.mn.us/schools"), "isd535.k12.mn.us");
  assert.equal(lfind.siteDomain("http://www.tvdsb.on.ca"), "tvdsb.on.ca");
  assert.equal(lfind.siteDomain("https://sites.google.com/x/y"), "");
  assert.equal(lfind.siteDomain("hs:us:061623010628"), "");
});
await test("lms-find: high schools use their district (US: the NCES id; Ontario/BC: school_districts) and remember it for the whole district", async () => {
  const calls = [], saved = [];
  let kept = { }, dist = { "on:B66052": { domains: ["tdsb.on.ca"], brightspace: "tdsb.elearningontario.ca", shared: false }, "us:0616230": { domains: ["guhsd.net"], brightspace: "", shared: false }, "us:0699999": { domains: ["lcps.org"], brightspace: "", shared: true } };
  const schools = { "hs:on:890227": { domains: [], web: "", kind: "high_school" }, "hs:us:061623010628": { domains: [], web: "http://elite.guhsd.net", kind: "high_school" }, "hs:us:069999900001": { domains: [], web: "", kind: "high_school" } };
  const page = { "https://tdsb.elearningontario.ca/d2l/login": "<html>Brightspace d2l</html>", "https://guhsd.instructure.com/login": "<html>Canvas instructure</html>", "https://lcps.instructure.com/login": "<html>Canvas instructure, Las Cruces</html>" };
  const f = async (url, init = {}) => {
    url = decodeURIComponent(String(url)); calls.push(url);
    let m;
    if ((m = /school_lms\?school_key=eq\.([^&]+)/.exec(url))) return new Response(JSON.stringify(kept[m[1]] ? [kept[m[1]]] : []));
    if (/studyboard_plan_rate_hit/.test(url)) return new Response("true");
    if ((m = /schools\?key=eq\.([^&]+)/.exec(url))) return new Response(JSON.stringify(schools[m[1]] ? [schools[m[1]]] : []));
    if ((m = /school_districts\?school_key=eq\.([^&]+)/.exec(url))) return new Response(JSON.stringify(m[1] === "hs:on:890227" ? [{ district: "on:B66052" }] : []));
    if ((m = /lms_districts\?district=eq\.([^&]+)/.exec(url))) return new Response(JSON.stringify(dist[m[1]] ? [dist[m[1]]] : []));
    if (/school_lms\?on_conflict/.test(url)) { saved.push(JSON.parse(init.body)); return new Response(null, { status: 201 }); }
    if (page[url]) return new Response(page[url], { status: 200 });
    return new Response("", { status: 404 });
  };
  const env = { SUPABASE_URL: "https://db", SUPABASE_SERVICE_ROLE_KEY: "svc" };
  const dd = { env: k => env[k] ?? "", fetch: f, now: () => NOW, log };
  const ask = (key, lms) => lfind.handle(new Request("https://x/functions/v1/lms-find", { method: "POST", body: JSON.stringify({ key, lms }) }), dd).then(r => r.json());
  // Ontario: the board's address on the province's Brightspace
  assert.equal((await ask("hs:on:890227", "brightspace")).host, "tdsb.elearningontario.ca");
  assert.deepEqual(saved.map(x => x.school_key).sort(), ["d:on:B66052", "hs:on:890227"]);
  // US: the district from the NCES id, its domain from lms_districts; guhsd.instructure.com is named after the district
  assert.equal((await ask("hs:us:061623010628", "canvas")).host, "guhsd.instructure.com");
  assert.ok(saved.some(x => x.school_key === "d:us:0616230" && x.host === "guhsd.instructure.com"));
  // a short name (sno, from sno.wednet.edu): its Canvas counts when its page names the school's town ("Snohomish School District 201")
  dist["us:5308020"] = { domains: ["sno.wednet.edu"], brightspace: "", shared: false };
  schools["hs:us:530802003217"] = { domains: [], web: "", kind: "high_school", city: "Snohomish" };
  page["https://sno.instructure.com/login"] = "<html>Canvas Login | Instructure. Snohomish School District 201</html>";
  assert.equal((await ask("hs:us:530802003217", "canvas")).host, "sno.instructure.com");
  // a shared name (lcps: Loudoun and Las Cruces): the provider address doesn't point back to lcps.org, so it isn't taken
  assert.equal((await ask("hs:us:069999900001", "canvas")).host, "");
  // another school in a district already looked up: answered from the district, without looking again
  kept["d:us:0616230"] = { lms: "canvas", host: "guhsd.instructure.com", checked_at: new Date(NOW - 3600_000).toISOString() };
  schools["hs:us:061623099999"] = { domains: [], web: "", kind: "high_school" }; calls.length = 0;
  assert.equal((await ask("hs:us:061623099999", "canvas")).host, "guhsd.instructure.com");
  assert.ok(!calls.some(u => u.startsWith("https://guhsd.")), "answered from the district");
});

// -- theme-pack (THEME-PACKS.md): who gets a Pro pack
const tp = await load("supabase-functions/theme-pack/index.ts");
const SHA_A = "a".repeat(64), SHA_S = "b".repeat(64);
const jwt = (role) => "h." + Buffer.from(JSON.stringify({ role })).toString("base64url") + ".s";
function packDeps(o = {}) {
  const calls = [];
  const env = (k) => ({ SUPABASE_URL: "https://x.supabase.co", SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "svc", ENT_SIGNING_KEY: PRIV }[k] ?? "");
  const pv = o.previews || { used: [], max: 3, running: 0 };
  const f = async (url, init = {}) => {
    url = String(url); calls.push([url, init]);
    if (o.down) return new Response("{}", { status: 503 });
    if (url.endsWith("/auth/v1/user")) return o.badAuth ? new Response("{}", { status: 401 }) : new Response(JSON.stringify({ id: UID }));
    if (url.includes("rpc/studyboard_plan_rate_hit")) return new Response(JSON.stringify(o.limited ? false : true));
    if (url.includes("rpc/studyboard_paywall")) return new Response(JSON.stringify(o.paywallOff ? false : true));
    if (url.endsWith("/storage/v1/object/theme-packs/manifest.json")) return new Response(JSON.stringify({ v: 1, packs: { ocean: { sha: SHA_A }, galaxy: { sha: SHA_A }, forest: { sha: SHA_A }, sakura: { sha: SHA_A }, secret: { sha: SHA_A, hidden: true }, cityofgold: { sha: SHA_A, exclusive: "founder" }, atlantis: { sha: SHA_A, exclusive: "early" }, sfx: { sha: SHA_S } } }));
    if (url.includes("/studyboard_entitlements?")) return new Response(JSON.stringify(o.row ? [o.row] : []));
    if (url.includes("/studyboard_owned_items?")) return new Response(JSON.stringify((o.owned || []).filter(i => !/item_id=eq\./.test(url) || url.includes(`item_id=eq.${i}&`)).map(i => ({ item_id: i }))));
    if (url.includes("/studyboard_founder_themes?")) return new Response(JSON.stringify((o.founder || []).filter(i => !/theme_id=eq\./.test(url) || url.includes(`theme_id=eq.${i}&`)).map(i => ({ theme_id: i }))));
    if (url.includes("/studyboard_theme_access?")) return new Response(JSON.stringify(o.allThemes ? [{ user_id: UID }] : []));
    if (url.includes("rpc/studyboard_exclusive_ok")) { const b = JSON.parse(init.body); return new Response(JSON.stringify(o.member === "founder" || (o.member === "early" && b.p_theme !== "cityofgold"))); }
    if (url.includes("rpc/studyboard_theme_preview_running")) return new Response(JSON.stringify(pv.running));
    if (url.includes("rpc/studyboard_theme_preview")) {
      const b = JSON.parse(init.body); pv.args = b;
      if (pv.used.includes(b.p_item)) return new Response(JSON.stringify({ ok: false, why: "used", left: pv.max - pv.used.length }));
      if (pv.used.length >= pv.max) return new Response(JSON.stringify({ ok: false, why: "none", left: 0 }));
      pv.used.push(b.p_item); pv.running = S + 300;
      return new Response(JSON.stringify({ ok: true, ends: S + 300, left: pv.max - pv.used.length, again: false }));
    }
    if (url.includes("/storage/v1/object/sign/theme-packs/")) return o.noObject ? new Response("{}", { status: 400 }) : new Response(JSON.stringify({ signedURL: "/object/sign/theme-packs/" + url.split("/theme-packs/")[1] + "?token=t" }));
    return new Response("{}", { status: 500 });
  };
  return { deps: { env, fetch: f, now: () => NOW, log }, calls, pv };
}
const packReq = (body, auth = jwt("authenticated"), headers = {}) => new Request("https://x/functions/v1/theme-pack", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.9", ...(auth ? { authorization: "Bearer " + auth } : {}), ...headers }, body: JSON.stringify(body) });
const ask = async (o, body = { id: "ocean", sha: SHA_A }, auth) => { tp.resetManifest(); const d = packDeps(o); const r = await tp.handle(packReq(body, auth === undefined ? jwt("authenticated") : auth), d.deps); return { status: r.status, j: await r.json(), d }; };
async function verifyGrant(g) {
  const pub = await crypto.subtle.importKey("raw", b64urlToBytes(PUB), { name: "Ed25519" }, false, ["verify"]);
  return crypto.subtle.verify({ name: "Ed25519" }, pub, b64urlToBytes(g.sig), new TextEncoder().encode(tp.grantText(g)));
}
const iso = (sec) => new Date(NOW + sec * 1000).toISOString();

await test("theme-pack: computeTier is the same as entitlement-token's", async () => {
  const rows = [null, { plan: "pro" }, { plan: "pro", pro_until: iso(-1) }, { plan: "lifetime" }, { plan: "free", trial_until: iso(86400 * 5) }, { plan: "free", trial_until: iso(-5) },
    { grant_until: iso(86400 * 30) }, { grant_until: iso(86400 * 30), grant_lite: true }, { grant_lifetime: true, grant_lite: true }, { promo_until: iso(3600) }, { promo_lifetime: true },
    { plan: "pro", pro_until: iso(86400 * 20), trial_until: iso(86400 * 3) }];
  for (const r of rows) assert.deepEqual(tp.computeTier(r, S), ent.computeTier(r, S), JSON.stringify(r));
});
await test("theme-pack: Pro gets the pack (a signed link and a signed full grant)", async () => {
  const { status, j } = await ask({ row: { plan: "pro", pro_until: iso(86400 * 30) } });
  assert.equal(status, 200); assert.equal(j.ok, true);
  assert.match(j.url, /^https:\/\/x\.supabase\.co\/storage\/v1\/object\/sign\/theme-packs\/ocean\/a{64}\.json\?token=t$/);
  assert.equal(j.grant.kind, "full"); assert.equal(j.grant.uid, UID); assert.equal(j.grant.id, "ocean"); assert.equal(j.grant.sha, SHA_A);
  assert.equal(j.grant.exp, S + 7 * 86400); assert.equal(j.now, S);
  assert.equal(await verifyGrant(j.grant), true);
  assert.equal(await verifyGrant({ ...j.grant, kind: "preview" }), false);
  assert.equal(await verifyGrant({ ...j.grant, id: "galaxy" }), false);
});
await test("theme-pack: Studyboard Plus (paid Pro without AI), lifetime, a grant, a lite grant: yes", async () => {
  for (const row of [{ plan: "pro", pro_until: iso(86400 * 30), ai_included: false }, { plan: "lifetime" }, { grant_until: iso(86400 * 10) }, { grant_until: iso(86400 * 10), grant_lite: true }, { grant_lifetime: true, grant_lite: true }]) {
    const { status, j } = await ask({ row }); assert.equal(status, 200, JSON.stringify(row)); assert.equal(j.grant.kind, "full");
  }
});
await test("theme-pack: the free weeks (welcome, checkout and store trials) and promo codes: yes", async () => {
  for (const row of [{ plan: "free", trial_until: iso(86400 * 9) }, { plan: "pro", pro_until: iso(86400 * 14), trial_until: iso(86400 * 7) }, { promo_until: iso(86400 * 20) }, { promo_lifetime: true }]) {
    const { status, j } = await ask({ row }); assert.equal(status, 200, JSON.stringify(row)); assert.equal(j.grant.kind, "full");
    assert.ok(j.grant.exp <= S + 7 * 86400, "a grant lasts no longer than the signed token would");
  }
});
await test("theme-pack: free: no (403); an expired trial: no; Pro ended long ago: no", async () => {
  for (const row of [null, { plan: "free" }, { plan: "free", trial_until: iso(-86400 * 2) }, { plan: "pro", pro_until: iso(-86400 * 30) }, { promo_until: iso(-86400) }]) {
    const { status, j } = await ask({ row }); assert.equal(status, 403, JSON.stringify(row)); assert.equal(j.why, "pro"); assert.equal(j.url, undefined);
  }
});
await test("theme-pack: the style grace: Pro ended an hour ago: yes for now (memory only); after 3 hours: no", async () => {
  let { status, j } = await ask({ row: { plan: "pro", pro_until: iso(-3600) } });
  assert.equal(status, 200); assert.equal(j.grant.kind, "grace"); assert.ok(j.grant.exp <= S + 3600 && j.grant.exp > S);
  ({ status } = await ask({ row: { plan: "free", trial_until: iso(-3 * 3600 - 60) } })); assert.equal(status, 403);
});
await test("theme-pack: guests: no (403), with or without a token", async () => {
  for (const auth of [jwt("anon"), null]) { const { status, j } = await ask({}, { id: "ocean", sha: SHA_A }, auth); assert.equal(status, 403); assert.equal(j.why, "pro"); }
});
await test("theme-pack: a theme bought with credits, a Founder's own theme: yes without Pro", async () => {
  assert.equal((await ask({ owned: ["ocean"] })).j.grant.kind, "full");
  assert.equal((await ask({ founder: ["ocean"] })).j.grant.kind, "full");
  assert.equal((await ask({ owned: ["galaxy"] })).status, 403, "another theme bought: not this one");
});
await test("theme-pack: hidden themes need studyboard_theme_access (Pro alone isn't enough)", async () => {
  const body = { id: "secret", sha: SHA_A }, pro = { plan: "pro" };
  assert.equal((await ask({ row: pro }, body)).status, 403);
  assert.equal((await ask({ row: pro }, body)).j.why, "hidden");
  assert.equal((await ask({ row: pro, allThemes: true }, body)).status, 200);
  assert.equal((await ask({ allThemes: true }, body)).status, 403, "the grant shows hidden themes, it doesn't give Pro");
  assert.equal((await ask({ founder: ["secret"] }, body)).status, 200, "a Founder's own hidden theme");
});
await test("theme-pack: Founder and Early Supporter themes: only their members, with or without Pro; never Pro, previews, guests or the paywall off", async () => {
  const gold = { id: "cityofgold", sha: SHA_A }, sea = { id: "atlantis", sha: SHA_A };
  assert.equal((await ask({ member: "founder" }, gold)).j.grant.kind, "full", "a Founder without Pro: City of Gold");
  assert.equal((await ask({ member: "founder" }, sea)).j.grant.kind, "full", "a Founder: Atlantis");
  assert.equal((await ask({ member: "early" }, sea)).j.grant.kind, "full", "an Early Supporter: Atlantis");
  const r = await ask({ member: "early", row: { plan: "pro" } }, gold); assert.equal(r.status, 403, "an Early Supporter: not City of Gold"); assert.equal(r.j.why, "exclusive");
  assert.equal((await ask({ row: { plan: "pro" }, allThemes: true }, sea)).status, 403, "Pro and every theme: not a member's theme");
  assert.equal((await ask({ owned: ["atlantis"] }, sea)).status, 403, "bought: no");
  assert.equal((await ask({}, { ...sea, preview: true })).status, 403, "no preview");
  assert.equal((await ask({ paywallOff: true }, sea)).status, 403, "the paywall off: still only members");
  assert.equal((await ask({ paywallOff: true }, sea, jwt("anon"))).status, 403, "a guest: no");
});
await test("theme-pack: the paywall off: everyone, guests too (for this session)", async () => {
  assert.equal((await ask({ paywallOff: true })).j.grant.kind, "full");
  const g = await ask({ paywallOff: true }, { id: "ocean", sha: SHA_A }, jwt("anon")); assert.equal(g.status, 200); assert.equal(g.j.grant.kind, "session"); assert.equal(g.j.grant.uid, "guest");
});
await test("theme-pack: previews: free accounts get counted 5-minute previews; the 4th is refused, a used one too", async () => {
  const pv = { used: [], max: 3, running: 0 };
  const first = await ask({ previews: pv }, { id: "ocean", sha: SHA_A, preview: true, device: "dev-12345678" });
  assert.equal(first.status, 200); assert.equal(first.j.grant.kind, "preview"); assert.equal(first.j.grant.exp, S + 300); assert.equal(first.j.left, 2); assert.equal(await verifyGrant(first.j.grant), true);
  assert.equal(pv.args.p_uid, UID); assert.equal(pv.args.p_guest, null); assert.equal(pv.args.p_secs, 300); assert.equal(pv.args.p_max, 3);
  assert.equal((await ask({ previews: pv }, { id: "galaxy", sha: SHA_A, preview: true })).j.left, 1);
  assert.equal((await ask({ previews: pv }, { id: "forest", sha: SHA_A, preview: true })).j.left, 0);
  const four = await ask({ previews: pv }, { id: "sakura", sha: SHA_A, preview: true }); assert.equal(four.status, 403); assert.equal(four.j.why, "none"); assert.equal(four.j.left, 0);
  const u = await ask({ previews: { used: ["ocean"], max: 3, running: 0 } }, { id: "ocean", sha: SHA_A, preview: true }); assert.equal(u.status, 403); assert.equal(u.j.why, "used");
  const np = await ask({ previews: { used: [], max: 3, running: 0 } }, { id: "ocean", sha: SHA_A }); assert.equal(np.status, 403, "without preview: true nothing is counted"); assert.equal(np.d.pv.used.length, 0);
  const pro = await ask({ row: { plan: "pro" }, previews: { used: [], max: 3, running: 0 } }, { id: "ocean", sha: SHA_A, preview: true }); assert.equal(pro.j.grant.kind, "full", "Pro asking for a preview: the full pack, nothing counted"); assert.equal(pro.d.pv.used.length, 0);
});
await test("theme-pack: previews for guests: by device and network; without a device id: none", async () => {
  const d = await ask({ previews: { used: [], max: 3, running: 0 } }, { id: "ocean", sha: SHA_A, preview: true, device: "dev-12345678" }, jwt("anon"));
  assert.equal(d.status, 200); assert.equal(d.j.grant.kind, "preview"); assert.equal(d.j.grant.uid, "guest");
  assert.match(d.d.pv.args.p_guest, /^g:[0-9a-f]{64}$/); assert.match(d.d.pv.args.p_net, /^n:[0-9a-f]{64}$/); assert.equal(d.d.pv.args.p_uid, null);
  assert.ok(!JSON.stringify(d.d.calls).includes("203.0.113.9"), "the IP address itself is never stored or sent on");
  const n = await ask({}, { id: "ocean", sha: SHA_A, preview: true }, jwt("anon")); assert.equal(n.status, 403); assert.equal(n.j.why, "none");
});
await test("theme-pack: the animation sounds (sfx): Pro yes; with a running preview yes (until it ends); free no", async () => {
  const body = { id: "sfx", sha: SHA_S };
  assert.equal((await ask({ row: { plan: "pro" } }, body)).j.grant.kind, "full");
  const p = await ask({ previews: { used: ["ocean"], max: 3, running: S + 120 } }, body); assert.equal(p.status, 200); assert.equal(p.j.grant.kind, "preview"); assert.equal(p.j.grant.exp, S + 120);
  assert.equal((await ask({ previews: { used: ["ocean"], max: 3, running: 0 } }, body)).status, 403);
  assert.equal((await ask({ owned: ["galaxy"] }, body)).j.grant.kind, "full", "with a theme bought with credits");
  assert.equal((await ask({ previews: { used: [], max: 3, running: S + 60 } }, body, jwt("anon"))).status, 403, "a guest without a device id");
});
await test("theme-pack: a holiday theme: free for everyone, guests too, on the holiday and the day before it, with the sounds; not other days or themes", async () => {
  const at = async (when, id, auth, o = {}) => { tp.resetManifest(); const d = packDeps(o), f = d.deps.fetch; const nowMs = Date.parse(when);
    const deps = { ...d.deps, now: () => nowMs, fetch: async (u, i) => String(u).endsWith("/manifest.json") ? new Response(JSON.stringify({ v: 1, packs: { xmas: { sha: SHA_A }, ocean: { sha: SHA_A }, halloween: { sha: SHA_A, hidden: true }, sfx: { sha: SHA_A } } })) : f(u, i) };
    const r = await tp.handle(packReq({ id, sha: SHA_A }, auth || jwt("authenticated")), deps); return { status: r.status, j: await r.json() }; };
  const eve = await at("2027-12-24T15:00:00Z", "xmas"); assert.equal(eve.status, 200); assert.equal(eve.j.grant.kind, "holiday"); assert.equal(eve.j.grant.exp, Date.parse("2027-12-26T12:00:00Z") / 1000); assert.equal(await verifyGrant(eve.j.grant), true);
  assert.equal((await at("2027-12-25T15:00:00Z", "xmas", jwt("anon"))).j.grant.uid, "guest");
  assert.equal((await at("2027-12-25T15:00:00Z", "sfx")).j.grant.kind, "holiday");
  assert.equal((await at("2027-12-25T15:00:00Z", "ocean")).status, 403); assert.equal((await at("2027-12-22T15:00:00Z", "xmas")).status, 403); assert.equal((await at("2027-12-26T13:00:00Z", "xmas")).status, 403);
  assert.equal((await at("2027-10-31T15:00:00Z", "halloween")).status, 403, "a hidden theme stays hidden"); assert.equal((await at("2027-10-31T15:00:00Z", "halloween", jwt("anon"))).status, 403);
  assert.equal((await at("2027-12-25T15:00:00Z", "xmas", null, { row: { plan: "pro" } })).j.grant.kind, "full", "Pro keeps its own");
});
await test("theme-pack: errors: expired sign-in 401, rate limit 429, unknown pack 404, missing object 404, bad input 400, database down 500", async () => {
  assert.equal((await ask({ badAuth: true })).status, 401);
  const rl = await ask({ limited: true, row: { plan: "pro" } }); assert.equal(rl.status, 429); assert.equal(rl.j.why, "busy");
  assert.equal((await ask({ row: { plan: "pro" } }, { id: "nope", sha: SHA_A })).status, 404);
  assert.equal((await ask({ row: { plan: "pro" }, noObject: true })).status, 404);
  assert.equal((await ask({ row: { plan: "pro" } }, { id: "../x", sha: SHA_A })).status, 400);
  assert.equal((await ask({ row: { plan: "pro" } }, { id: "ocean", sha: "zz" })).status, 400);
  const down = await ask({ down: true, row: { plan: "pro" } }); assert.equal(down.status, 500); assert.equal(down.j.why, "server");
  tp.resetManifest(); const r = await tp.handle(new Request("https://x/functions/v1/theme-pack", { method: "GET" }), packDeps({}).deps); assert.equal(r.status, 405);
  const o = await tp.handle(new Request("https://x/functions/v1/theme-pack", { method: "OPTIONS" }), packDeps({}).deps); assert.equal(o.status, 204);
});
await test("theme-pack: rate-limited per account (and per network for guests)", async () => {
  const a = await ask({ row: { plan: "pro" } }); const rl = a.d.calls.find(c => c[0].includes("plan_rate_hit"));
  assert.equal(JSON.parse(rl[1].body).p_key, `pack:${UID}`);
  const g = await ask({}, { id: "ocean", sha: SHA_A, preview: true, device: "dev-12345678" }, jwt("anon")); const rg = g.d.calls.find(c => c[0].includes("plan_rate_hit"));
  assert.match(JSON.parse(rg[1].body).p_key, /^pack:n:[0-9a-f]{64}$/);
});

console.log(`\n${passed} checks passed`);
