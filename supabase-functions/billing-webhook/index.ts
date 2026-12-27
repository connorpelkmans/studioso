// Studyboard 1.13: Pro, Plus (Pro without Studyboard AI) and Credits

type Env = (k: string) => string;
type Deps = { env: Env; fetch: typeof fetch; now: () => number; log: (...a: unknown[]) => void };
type Apply = {
  event_id: string; family: "stripe" | "revenuecat"; source: string; type: string; event_at: string;
  state: "active" | "extend" | "ended" | "renew_off" | "revoke" | "unrevoke" | "lifetime";
  uid_hint?: string; trust_hint?: boolean; customer?: string; pro_until?: string | null; trial_until?: string | null;
  will_renew?: boolean; external_id?: string; fresh?: boolean;
  // A real payment (money taken, not a trial), and how long the plan is: these decide the Founders and Early Supporters
  paid?: boolean; term?: Term;
  // Whether the plan paid for includes Studyboard AI: false for Studyboard Plus
  ai?: boolean;
};
type Term = "monthly" | "quarterly" | "yearly";

const GRACE_MS = 3 * 86400_000;
const TOLERANCE_S = 300;
const MAX_BODY = 1_000_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
const iso = (ms: number | null | undefined) => (ms ? new Date(ms).toISOString() : null);

// The database (PostgREST with the service key; RLS doesn't apply to it)
function serviceKey(d: Deps): string {
  let key = d.env("SUPABASE_SERVICE_ROLE_KEY");
  if (!key) { try { const k = JSON.parse(d.env("SUPABASE_SECRET_KEYS") || "{}"); key = String(k.default || Object.values(k)[0] || ""); } catch (_e) { } }
  return key;
}
async function apply(d: Deps, row: Apply): Promise<string> {
  const key = serviceKey(d);
  const r = await d.fetch(d.env("SUPABASE_URL").replace(/\/+$/, "") + "/rest/v1/rpc/studyboard_apply_billing", {
    method: "POST", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ p: row }),
  });
  if (!r.ok) throw new Error(`apply failed: ${r.status}`);
  return String(await r.json());
}

// Another database function (service role); null when it isn't installed (404)
async function rpc(d: Deps, fn: string, body: unknown): Promise<unknown> {
  const key = serviceKey(d);
  const r = await d.fetch(d.env("SUPABASE_URL").replace(/\/+$/, "") + "/rest/v1/rpc/" + fn, {
    method: "POST", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`${fn} failed: ${r.status}`);
  return await r.json();
}
// Price ids kept in the database (studyboard_config.stripe_prices), read once per request
async function dbPrices(d: Deps): Promise<Record<string, string>> {
  try {
    const key = serviceKey(d);
    const r = await d.fetch(d.env("SUPABASE_URL").replace(/\/+$/, "") + "/rest/v1/studyboard_config?key=eq.stripe_prices&select=value", { headers: { apikey: key, Authorization: `Bearer ${key}` } });
    if (!r.ok) return {};
    const v = ((await r.json()) as any[])?.[0]?.value;
    return v && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x === "string" && /^price_[A-Za-z0-9]+$/.test(x as string))) as Record<string, string> : {};
  } catch (_e) { return {}; }
}
// Studyboard Plus prices: the STRIPE_PRICE_PLUS secret and studyboard_config.stripe_prices.plus_*
export const plusPrices = (d: Deps, db: Record<string, string>): string[] =>
  [d.env("STRIPE_PRICE_PLUS"), ...Object.entries(db).filter(([k]) => /^plus/.test(k)).map(([, v]) => v)].map(s => String(s || "").trim()).filter(Boolean);
// Does this plan include Studyboard AI? Every plan does, except one paid with a Studyboard Plus price
export const aiOf = (d: Deps, db: Record<string, string>, priceIds: string[]): boolean => {
  const plus = plusPrices(d, db);
  return !priceIds.some(id => plus.includes(id));
};

// Constant-time comparison
const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}
// For secrets of any length
export async function secretEqual(a: string, b: string): Promise<boolean> {
  const h = async (s: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  return safeEqual(await h(a), await h(b));
}

// Stripe
export async function verifyStripe(raw: string, header: string, secret: string, nowS: number): Promise<boolean> {
  if (!header || !secret) return false;
  const parts = header.split(",").map(p => { const i = p.indexOf("="); return i < 0 ? [p.trim(), ""] : [p.slice(0, i).trim(), p.slice(i + 1).trim()]; });
  const t = parts.find(p => p[0] === "t")?.[1] || "";
  const sigs = parts.filter(p => p[0] === "v1").map(p => p[1]);
  if (!/^\d{9,12}$/.test(t) || !sigs.length || Math.abs(nowS - Number(t)) > TOLERANCE_S) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const want = hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${raw}`)));
  let ok = false;
  for (const s of sigs) ok = safeEqual(s, want) || ok;
  return ok;
}

const periodEnd = (sub: any): number => Number(sub?.current_period_end || sub?.items?.data?.[0]?.current_period_end || 0);
const idOf = (v: any): string => (typeof v === "string" ? v : String(v?.id || ""));
const validUid = (v: unknown): string | undefined => (typeof v === "string" && UUID.test(v) ? v.toLowerCase() : undefined);

async function stripeGet(d: Deps, path: string): Promise<any | null> {
  const key = d.env("STRIPE_SECRET_KEY");
  if (!key) return null;
  const r = await d.fetch(`https://api.stripe.com/v1/${path}`, { headers: { Authorization: `Bearer ${key}` } });
  // Busy or down isn't an answer: this makes the webhook answer 500, so Stripe sends the event again later
  if (r.status === 429 || r.status >= 500) throw new Error(`stripe ${path.split(/[/?]/)[0]} ${r.status}`);
  return r.ok ? await r.json() : null;
}

// The optional price allowlist (STRIPE_PRICE_IDS)
export function priceAllowed(d: Deps, ids: string[], db: Record<string, string> = {}): boolean {
  const list = d.env("STRIPE_PRICE_IDS");
  if (!list.trim()) return true;
  const allow = new Set([...list.split(","), d.env("STRIPE_PRICE_MONTHLY"), d.env("STRIPE_PRICE_QUARTERLY"), d.env("STRIPE_PRICE_SEMESTER"), d.env("STRIPE_PRICE_YEARLY"), d.env("STRIPE_PRICE_YEARLY_PREV"), ...Object.values(db), ...plusPrices(d, db)].map(s => s.trim()).filter(Boolean));
  return ids.some(id => allow.has(id));
}
// How long a plan is: its price id first (STRIPE_PRICE_*), then the length of the period paid for. A store's 3 months can
// be 89 days, so anything from 80 days up to a year counts as quarterly (the old 4-month semester plan does too)
export const termFromDays = (days: number): Term | undefined => !(days > 0) ? undefined : days >= 300 ? "yearly" : days >= 80 ? "quarterly" : "monthly";
// Yearly prices kept in studyboard_config.stripe_prices (yearly, yearly_prev), beside the secrets
const yearlyDb = (db: Record<string, string>): string[] => [db.yearly, db.yearly_prev].map(s => String(s || "").trim()).filter(Boolean);
export function termOf(d: Deps, priceIds: string[], days: number, db: Record<string, string> = {}): Term | undefined {
  if (yearlyDb(db).some(v => priceIds.includes(v))) return "yearly";
  // Monthly and quarterly prices kept there too (monthly, quarterly)
  for (const t of ["quarterly", "monthly"] as Term[]) { const v = String(db[t] || "").trim(); if (v && priceIds.includes(v)) return t; }
  // STRIPE_PRICE_YEARLY_PREV: the yearly price before the current one ($39.99), still renewing for the people who started on it
  const named: [string, Term][] = [["STRIPE_PRICE_YEARLY", "yearly"], ["STRIPE_PRICE_YEARLY_PREV", "yearly"], ["STRIPE_PRICE_QUARTERLY", "quarterly"], ["STRIPE_PRICE_SEMESTER", "quarterly"], ["STRIPE_PRICE_MONTHLY", "monthly"], ["STRIPE_PRICE_PLUS", "monthly"]];
  for (const [k, t] of named) { const v = d.env(k).trim(); if (v && priceIds.includes(v)) return t; }
  return termFromDays(days);
}
const DAY_S = 86400;
const recurringDays = (r: any): number => {
  const n = Number(r?.interval_count) || 1;
  return ({ year: 365, month: 30, week: 7, day: 1 } as Record<string, number>)[String(r?.interval || "")] * n || 0;
};
function subTerm(d: Deps, sub: any, db: Record<string, string> = {}): Term | undefined {
  const item = sub?.items?.data?.[0];
  const start = Number(sub?.current_period_start || item?.current_period_start || 0), end = periodEnd(sub);
  return termOf(d, subPrices(sub), recurringDays(item?.price?.recurring || item?.plan) || (start && end > start ? (end - start) / DAY_S : 0), db);
}
const subPrices = (sub: any): string[] => ((sub?.items?.data || []) as any[]).map(i => idOf(i?.price || i?.plan));
// The invoice lines that say what was bought. A change of plan (Plus to Pro, yearly to monthly) also gives back the unused time
// on the old plan as a line with a negative amount: that one names the plan being left. When several are charged (a change
// billed with the next renewal), the ones that run longest are the plan from now on.
const charged = (inv: any): any[] => {
  const all = (inv?.lines?.data || []) as any[], plus = all.filter(l => !(Number(l?.amount) < 0)), use = plus.length ? plus : all;
  const last = Math.max(0, ...use.map(l => Number(l?.period?.end || 0)));
  return use.filter(l => Number(l?.period?.end || 0) === last);
};
// Invoice lines name the price as line.price
const linePrices = (inv: any): string[] => charged(inv).map(l => idOf(l?.pricing?.price_details?.price || l?.price || l?.plan));

// What a subscription object means for Pro
type SubState = Pick<Apply, "state" | "pro_until" | "trial_until" | "will_renew" | "ai">;
// Is a past_due subscription behind on its renewal? Stripe starts the new period first and charges for it after, so then the time
// paid for ended where the new period starts. A failed charge for a change of plan in the middle of a period is past_due too, but
// that period was paid. Only the invoice says which it is: when it can't be read (the restricted key needs Read on Invoices),
// the answer is no and nothing is taken away.
async function renewalUnpaid(d: Deps, sub: any): Promise<boolean> {
  const id = idOf(sub?.latest_invoice);
  if (sub?.status !== "past_due" || !id) return false;
  const inv = await stripeGet(d, `invoices/${encodeURIComponent(id)}`);
  if (!inv?.status) { d.log("billing-webhook: couldn't read the invoice of a late payment (does STRIPE_SECRET_KEY have Read on Invoices?)"); return false; }
  // (draft: the next period has started too while the last payment is still owed; void: you let them off)
  return inv.billing_reason === "subscription_cycle" && inv.status !== "paid" && inv.status !== "void";
}
async function subscriptionState(sub: any, d: Deps, db: Record<string, string> = {}): Promise<SubState | null> {
  const status = String(sub?.status || "");
  if (status === "trialing" || status === "active" || status === "past_due") {
    if (!priceAllowed(d, subPrices(sub), db)) return null;
    // past_due keeps Pro until the paid period, plus GRACE_MS (3 days), runs out. Stripe may go on trying the card for weeks after
    // that; the first payment that goes through turns Pro back on (invoice.paid).
    const start = Number(sub?.current_period_start || sub?.items?.data?.[0]?.current_period_start || 0);
    const end = (start && await renewalUnpaid(d, sub) ? start : periodEnd(sub)) * 1000;
    // Paused until September (create-portal-session, flow: "pause"): the next charge was moved to September 1 and nothing is
    // charged before it. Pro and Studyboard AI Pro last only to the end of the time already paid for, so the summer isn't free Pro.
    const resume = Number(sub?.metadata?.sb_pause_resume || 0), paidTo = Number(sub?.metadata?.sb_pause_paid_until || 0);
    if (status === "trialing" && resume > 0 && paidTo > 0 && Number(sub?.trial_end || 0) === resume) {
      return { state: "active", pro_until: iso(paidTo * 1000 + GRACE_MS), trial_until: null, will_renew: !sub?.cancel_at_period_end && !sub?.cancel_at, ai: aiOf(d, db, subPrices(sub)) };
    }
    return {
      state: "active", pro_until: iso(end ? end + GRACE_MS : d.now() + 35 * 86400_000),
      trial_until: status === "trialing" && sub?.trial_end ? iso(Number(sub.trial_end) * 1000) : null,
      will_renew: !sub?.cancel_at_period_end && !sub?.cancel_at,
      // Studyboard AI Pro starts with the first real payment: a subscription that hasn't been charged yet (a locked-in offer
      // waiting for free Pro to end) doesn't include it, so subscribing and cancelling before the charge can't be used for free AI
      ai: status === "trialing" ? false : aiOf(d, db, subPrices(sub)),
    };
  }
  if (status === "canceled" || status === "unpaid" || status === "incomplete_expired" || status === "paused") return { state: "ended" };
  return null;
}
// The Pro this customer still has from their subscriptions at Stripe now (the one that lasts longest), leaving out one that just
// ended. null: none, or Stripe wouldn't say.
async function stillPaying(d: Deps, db: Record<string, string>, customer: string, except = ""): Promise<SubState | null> {
  const list = await stripeGet(d, `subscriptions?customer=${encodeURIComponent(customer)}&status=all&limit=20`);
  let best: SubState | null = null;
  for (const s of (Array.isArray(list?.data) ? list.data : []) as any[]) {
    if (idOf(s) === except || idOf(s?.customer) !== customer) continue;
    const st = await subscriptionState(s, d, db), t = st?.state === "active" ? Date.parse(String(st.pro_until)) : 0;
    if (st && t > d.now() && (!best || t > Date.parse(String(best.pro_until)))) best = st;
  }
  return best;
}

// EU website sales reached from the iPhone app's website option are reported to Apple (supabase-apple-external.sql decides
// whether this invoice is one of them; supabase-functions/apple-external sends the reports). Never stops the payment from counting.
const ZERO_DECIMAL = new Set(["bif", "clp", "djf", "gnf", "jpy", "kmf", "krw", "mga", "pyg", "rwf", "ugx", "vnd", "vuv", "xaf", "xof", "xpf"]);
const EU3: Record<string, string> = { AT: "AUT", BE: "BEL", BG: "BGR", HR: "HRV", CY: "CYP", CZ: "CZE", DK: "DNK", EE: "EST", FI: "FIN", FR: "FRA", DE: "DEU", GR: "GRC", HU: "HUN", IE: "IRL", IT: "ITA", LV: "LVA", LT: "LTU", LU: "LUX", MT: "MLT", NL: "NLD", PL: "POL", PT: "PRT", RO: "ROU", SK: "SVK", SI: "SVN", ES: "ESP", SE: "SWE" };
// Stripe's smallest units to Apple's milli-units
export const milli = (minor: number, currency: string) => Math.round(Number(minor) || 0) * (ZERO_DECIMAL.has(String(currency).toLowerCase()) ? 1000 : 10);
export function appleInvoice(o: any, customer: string, subId: string, startS: number, endMs: number): Record<string, unknown> | null {
  const cur = String(o?.currency || "").toLowerCase();
  if (!/^[a-z]{3}$/.test(cur) || !startS || !endMs) return null;
  const paidAt = Number(o?.status_transitions?.paid_at || o?.created || 0) * 1000;
  const inc = Number(o?.amount_paid) || 0, ex = Number(o?.total_excluding_tax ?? (inc - (Number(o?.tax) || 0)));
  const plan = String(o?.parent?.subscription_details?.metadata?.plan || o?.subscription_details?.metadata?.plan || o?.lines?.data?.[0]?.metadata?.plan || "");
  return {
    customer, subscription: subId, invoice: String(o?.id || ""), reason: String(o?.billing_reason || ""), paid_at: paidAt,
    period_start: startS * 1000, period_end: endMs, currency: cur,
    amount_in: milli(inc, cur), amount_ex: milli(ex, cur), tax: milli(Math.max(0, inc - ex), cur),
    tax_country: EU3[String(o?.customer_address?.country || o?.customer_shipping?.address?.country || "").toUpperCase()] || "",
    plan: ["monthly", "quarterly", "semester", "yearly"].includes(plan) ? plan : "",
  };
}
async function appleQueue(d: Deps, o: any, customer: string, subId: string, startS: number, endMs: number) {
  try {
    const p = appleInvoice(o, customer, subId, startS, endMs);
    if (!p || !p.invoice) return;
    const key = serviceKey(d);
    const r = await d.fetch(d.env("SUPABASE_URL").replace(/\/+$/, "") + "/rest/v1/rpc/studyboard_apple_queue_invoice", {
      method: "POST", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ p }),
    });
    // 404: supabase-apple-external.sql isn't installed (the EU website option isn't in use)
    if (!r.ok && r.status !== 404) d.log("billing-webhook: queuing the Apple report failed", r.status);
  } catch (e) { d.log("billing-webhook: queuing the Apple report failed", e instanceof Error ? e.message : "error"); }
}

async function handleStripe(req: Request, d: Deps, raw: string): Promise<Response> {
  const ok = await verifyStripe(raw, req.headers.get("stripe-signature") || "", d.env("STRIPE_WEBHOOK_SECRET"), Math.floor(d.now() / 1000));
  if (!ok) return json({ error: "bad request" }, 400);
  let ev: any;
  try { ev = JSON.parse(raw); } catch (_e) { return json({ error: "bad request" }, 400); }
  const o = ev?.data?.object || {};
  if (typeof ev?.id !== "string" || typeof ev?.type !== "string") return json({ error: "bad request" }, 400);
  // Test (sandbox) events must never change a live project, and live events never a test one
  const sk = d.env("STRIPE_SECRET_KEY"), keyLive = /^[sr]k_live_/.test(sk) ? true : /^[sr]k_test_/.test(sk) ? false : null;
  if (keyLive !== null && typeof ev.livemode === "boolean" && ev.livemode !== keyLive) { d.log("billing-webhook: ignored an event from the other Stripe mode", ev.id, ev.type); return json({ ignored: "other stripe mode" }); }
  const at = iso((Number(ev.created) || Math.floor(d.now() / 1000)) * 1000)!;
  const base = { event_id: ev.id, family: "stripe" as const, source: "stripe", type: ev.type, event_at: at };
  const done = async (row: Apply) => json({ ok: await apply(d, row) });
  const db = await dbPrices(d);

  // Studyboard Credits: a paid one-time checkout for a credit pack (supabase-credits.sql)
  if ((ev.type === "checkout.session.completed" || ev.type === "checkout.session.async_payment_succeeded") && o.mode === "payment") {
    const uid = validUid(o.client_reference_id);
    if (o.metadata?.kind !== "credits" || !uid || String(o.metadata?.uid || "").toLowerCase() !== uid) return json({ ignored: "not one of our credit checkouts" });
    if (o.payment_status !== "paid") return json({ ignored: "not paid yet" });
    if (typeof o.id !== "string") return json({ ignored: "no session" });
    // The price actually paid, from Stripe (the database checks it is the pack's own price)
    const items = await stripeGet(d, `checkout/sessions/${encodeURIComponent(o.id)}/line_items?limit=5`);
    const prices = ((items?.data || []) as any[]).map(l => idOf(l?.price));
    if (prices.length !== 1) { d.log("billing-webhook: credit checkout without exactly one price (is STRIPE_SECRET_KEY set?)", ev.id); throw new Error("credit line items unavailable"); }
    const out = await rpc(d, "studyboard_credits_order", { p: { session: o.id, uid, pack: String(o.metadata?.pack || ""), price: prices[0],
      payment_intent: idOf(o.payment_intent), amount: Number(o.amount_total) || 0, currency: String(o.currency || "") } });
    if (out === null) throw new Error("studyboard_credits_order is missing: run supabase-credits.sql");
    return json({ ok: String(out) });
  }

  switch (ev.type) {
    case "checkout.session.completed": {
      const uid = validUid(o.client_reference_id);
      if (o.mode !== "subscription" || !uid || String(o.metadata?.uid || "").toLowerCase() !== uid) return json({ ignored: "not one of our checkouts" });
      if (o.payment_status !== "paid" && o.payment_status !== "no_payment_required") return json({ ignored: "not paid" });
      const customer = idOf(o.customer);
      if (!customer) return json({ ignored: "no customer" });
      const sub = o.subscription ? await stripeGet(d, `subscriptions/${encodeURIComponent(idOf(o.subscription))}`) : null;
      if (sub && idOf(sub.customer) !== customer) return json({ ignored: "customer mismatch" });
      const st = sub ? await subscriptionState(sub, d, db) : { state: "active" as const, pro_until: iso(d.now() + 35 * 86400_000), trial_until: null, will_renew: true, ai: o.metadata?.plan !== "plus" };
      if (!st || st.state !== "active") return json({ ignored: "subscription not active" });
      // Money was taken now (a checkout trial is not a payment)
      const paid = o.payment_status === "paid" && Number(o.amount_total) > 0 && (!sub || sub.status === "active");
      return done({ ...base, ...st, uid_hint: uid, trust_hint: true, customer, external_id: customer, fresh: true, ...(paid ? { paid: true, term: sub ? subTerm(d, sub, db) : undefined } : {}) });
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const customer = idOf(o.customer);
      if (!customer) return json({ ignored: "no customer" });
      let st: SubState | null = ev.type === "customer.subscription.deleted" ? { state: "ended" } : await subscriptionState(o, d, db);
      if (!st) return json({ ignored: "not active yet" });
      // Paid for twice (a parent's link and their own checkout) and one of them ended: the other still pays for Pro
      if (st.state === "ended") st = await stillPaying(d, db, customer, idOf(o)) || st;
      const uid = validUid(o.metadata?.uid);
      return done({ ...base, ...st, customer, external_id: customer, ...(uid ? { uid_hint: uid, trust_hint: true } : {}) });
    }
    case "invoice.paid": {
      const customer = idOf(o.customer);
      const subId = idOf(o.subscription || o.parent?.subscription_details?.subscription);
      if (!customer || !subId) return json({ ignored: "not a subscription invoice" });
      const lines = charged(o), end = Math.max(0, ...lines.map(l => Number(l?.period?.end || 0))) * 1000;
      if (!end) return json({ ignored: "no period on invoice" });
      if (!priceAllowed(d, linePrices(o), db)) return json({ ignored: "price not allowed" });
      const start = Math.min(...lines.map(l => Number(l?.period?.start || 0)).filter(Boolean)) || 0;
      const paid = Number(o.amount_paid) > 0;
      // The $0 invoice for a pause's free stretch (to September 1) adds no Pro time
      if (!paid && Number((o.parent?.subscription_details?.metadata || o.subscription_details?.metadata || {}).sb_pause_resume || 0) > 0) return json({ ignored: "paused" });
      if (paid) await appleQueue(d, o, customer, subId, start, end);
      // (a $0 invoice, the start of a period not charged yet, leaves Studyboard AI Pro as it is)
      return done({ ...base, state: "extend", customer, external_id: customer, pro_until: iso(end + GRACE_MS), ai: paid ? aiOf(d, db, linePrices(o)) : undefined,
        ...(paid ? { paid: true, term: termOf(d, linePrices(o), start && end / 1000 > start ? (end / 1000 - start) / DAY_S : 0, db) } : {}) });
    }
    case "charge.refunded": {
      const customer = idOf(o.customer);
      if (o.refunded !== true) return json({ ignored: "partial refund" });
      // A refunded credit pack takes its credits back; it never touches Pro
      const pi = idOf(o.payment_intent);
      if (pi) { const c = await rpc(d, "studyboard_credits_reverse", { p_payment_intent: pi, p_ref: ev.id }); if (c !== null && c !== "not_credits") return json({ ok: String(c) }); }
      if (!customer) return json({ ignored: "no customer" });
      return done({ ...base, state: "revoke", customer });
    }
    case "charge.dispute.created":
    case "charge.dispute.closed": {
      if (ev.type === "charge.dispute.closed" && o.status !== "won") return json({ ignored: "dispute not won" });
      const charge = o.charge ? await stripeGet(d, `charges/${encodeURIComponent(idOf(o.charge))}`) : null;
      // A disputed credit pack: its credits are taken back, and given back if the dispute is won
      const pi = idOf(o.payment_intent || charge?.payment_intent);
      if (pi) {
        const c = await rpc(d, ev.type === "charge.dispute.created" ? "studyboard_credits_reverse" : "studyboard_credits_restore", { p_payment_intent: pi, p_ref: ev.id });
        if (c !== null && c !== "not_credits") return json({ ok: String(c) });
      }
      const customer = idOf(charge?.customer);
      if (!customer) { d.log("billing-webhook: dispute without a known customer (is STRIPE_SECRET_KEY set?)", ev.id); return json({ ignored: "customer unknown" }); }
      if (ev.type === "charge.dispute.created") return done({ ...base, state: "revoke", customer });
      // Won: "unrevoke" only lifts the block. The dispute also ended the plan, and Stripe sends nothing more until the next renewal
      // (up to a year away), so the plan they still pay for is put back now, as its own event (a retry repeats neither).
      const back = await stillPaying(d, db, customer);
      const out = await apply(d, { ...base, state: "unrevoke", customer });
      return back ? done({ ...base, event_id: `${ev.id}:restore`, ...back, customer, external_id: customer }) : json({ ok: out });
    }
    default:
      return json({ ignored: ev.type });
  }
}

// RevenueCat (App Store and Google Play)
const RC_SOURCE: Record<string, string> = { APP_STORE: "apple", MAC_APP_STORE: "apple", PLAY_STORE: "google" };
function rcUser(e: any): string | undefined {
  const ids = [e?.app_user_id, ...(e?.aliases || []), e?.original_app_user_id].filter(Boolean).map(String);
  return validUid(ids.find(id => UUID.test(id)));
}

// Store products once sold as the one-time 4-month semester plan (replaced by the renewing quarterly plan, which needs no
// special case): RC_SEMESTER_PRODUCTS (comma separated), else any id containing "semester"
export function isSemesterProduct(d: Deps, id: unknown): boolean {
  const p = String(id || "").trim(); if (!p) return false;
  const list = (d.env("RC_SEMESTER_PRODUCTS") || "").split(",").map(s => s.trim()).filter(Boolean);
  return list.length ? list.includes(p) : /semester/i.test(p);
}
// Studyboard Bucks bought in the App Store (outside the US; ios-wrapper/native-bridge.js): consumable products named
// "studyboard_" + the server's pack id. Returns the pack id ("credits_300"), or "" for any other product. These are matched
// before anything else, so a Bucks purchase can never be taken for Pro (an unknown one-time product would otherwise be lifetime)
export function bucksPack(id: unknown): string {
  const m = /^studyboard_(credits_\d{1,6})$/.exec(String(id || "").trim());
  return m ? m[1] : "";
}
// A Bucks purchase grants its pack once per store transaction (studyboard_credits_store_order, supabase-credits-store.sql);
// a refund (RevenueCat: CANCELLATION with cancel_reason CUSTOMER_SUPPORT) takes them back, as a Stripe refund does. Pro is never touched.
async function bucksEvent(d: Deps, e: any, uid: string, pack: string, source: string): Promise<Response> {
  const txn = String(e.transaction_id || e.store_transaction_id || "").trim();
  if (!txn || !/^[A-Za-z0-9._:-]{1,100}$/.test(txn)) return json({ ignored: "no store transaction id" });
  if (e.type === "NON_RENEWING_PURCHASE" || e.type === "INITIAL_PURCHASE") {
    if ((typeof e.price === "number" && e.price <= 0) || (typeof e.price_in_purchased_currency === "number" && e.price_in_purchased_currency <= 0)) return json({ ignored: "nothing paid" });
    const out = await rpc(d, "studyboard_credits_store_order", { p: { txn, uid, pack, store: source,
      amount: typeof e.price === "number" ? Math.round(e.price * 100) : null, currency: "usd" } });
    if (out === null) throw new Error("studyboard_credits_store_order is missing: run supabase-credits-store.sql");
    return json({ ok: String(out) });
  }
  if (e.type === "CANCELLATION" && e.cancel_reason === "CUSTOMER_SUPPORT") {
    const out = await rpc(d, "studyboard_credits_reverse", { p_payment_intent: "store:" + txn, p_ref: String(e.id) });
    return json({ ok: String(out) });
  }
  return json({ ignored: "Bucks: " + e.type });
}
export const plusMonths = (ms: number, n: number): number => { const t = new Date(ms); t.setUTCMonth(t.getUTCMonth() + n); return t.getTime(); };

// Anyone can log in to RevenueCat under any account's id (the id is not a secret), buy or restore there and move the purchase
// away again, which makes RevenueCat send "ended" or "refunded" events for an account whose own subscription is untouched.
// So before Pro is taken away on RevenueCat's word, RevenueCat is asked whether that account still holds an active
// entitlement. Needs the optional REVENUECAT_API_KEY secret (a RevenueCat secret API key); without it nothing is checked.
async function rcStillActive(d: Deps, uid: string): Promise<boolean> {
  const k = d.env("REVENUECAT_API_KEY").trim(); if (!k) return false;
  const r = await d.fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(uid)}`, { headers: { Authorization: `Bearer ${k}` } });
  if (!r.ok) throw new Error(`revenuecat subscriber ${r.status}`);   // answered 500, so RevenueCat sends the event again
  const ents = Object.values((((await r.json().catch(() => null)) as any)?.subscriber?.entitlements || {})) as any[];
  return ents.some(x => x && (x.expires_date == null || Date.parse(String(x.expires_date)) > d.now()));
}

async function handleRevenueCat(req: Request, d: Deps, raw: string): Promise<Response> {
  // (spaces and line breaks around the password are dropped on both sides: a pasted secret often carries a trailing newline)
  const want = d.env("REVENUECAT_WEBHOOK_AUTH").trim();
  const got = (req.headers.get("authorization") || "").trim().replace(/^Bearer\s+/i, "").trim();
  if (!want || want.length < 16 || !(await secretEqual(got, want))) return json({ error: "not allowed" }, 401);
  let body: any;
  try { body = JSON.parse(raw); } catch (_e) { return json({ error: "bad request" }, 400); }
  const e = body?.event;
  if (!e?.type || typeof e.id !== "string") return json({ error: "bad request" }, 400);
  if (e.type === "TEST") return json({ ok: "test received" });
  // Sandbox purchases are free test purchases
  if (e.environment === "SANDBOX" && d.env("RC_ALLOW_SANDBOX") !== "1") return json({ ignored: "sandbox" });
  if (e.store === "STRIPE") return json({ ignored: "Stripe payments are handled by the Stripe webhook" });
  const source = RC_SOURCE[e.store] || "revenuecat";
  const at = iso(Number(e.event_timestamp_ms) || d.now())!;
  const base = { family: "revenuecat" as const, source, type: String(e.type), event_at: at };
  const done = async (row: Apply) => json({ ok: await apply(d, row) });

  if (e.type === "TRANSFER") {
    // Purchases moved to another account
    const out: string[] = [];
    for (const id of ((e.transferred_from || []) as string[]).map(validUid).filter(Boolean) as string[]) {
      if (await rcStillActive(d, id)) { out.push("still entitled"); continue; }
      out.push(await apply(d, { ...base, event_id: `${e.id}:${id}`, state: "ended", uid_hint: id }));
    }
    return json({ ok: out.join(",") || "nothing to move" });
  }
  const uid = rcUser(e);
  if (!uid) return json({ ignored: "app_user_id is not a Studyboard user id" });
  const pack = bucksPack(e.product_id);
  if (pack) return await bucksEvent(d, e, uid, pack, source);
  const exp = e.expiration_at_ms ? Number(e.expiration_at_ms) : null;
  const ext = String(e.app_user_id || "");

  switch (e.type) {
    case "INITIAL_PURCHASE":
    case "RENEWAL": {
      if (!exp) return json({ ignored: "no expiry on event" });
      // A store trial is not a payment; a price of 0 isn't either
      const paid = e.period_type !== "TRIAL" && !(typeof e.price === "number" && e.price <= 0) && !(typeof e.price_in_purchased_currency === "number" && e.price_in_purchased_currency <= 0);
      const bought = Number(e.purchased_at_ms) || 0;
      // a store trial (nothing paid yet) doesn't include paid Pro's Studyboard AI; the first paid renewal turns it on
      return done({ ...base, event_id: e.id, state: "active", uid_hint: uid, pro_until: iso(exp + GRACE_MS), will_renew: true, external_id: ext,
        fresh: e.type === "INITIAL_PURCHASE", ...(e.period_type === "TRIAL" ? { trial_until: iso(exp) } : {}),
        ...(paid ? { paid: true, term: termFromDays(bought && exp > bought ? (exp - bought) / 86400e3 : 0) } : { ai: false }) });
    }
    case "UNCANCELLATION":
    case "PRODUCT_CHANGE":
    case "SUBSCRIPTION_EXTENDED":
    case "TEMPORARY_ENTITLEMENT_GRANT":
      if (!exp) return json({ ignored: "no expiry on event" });
      // a store trial, or a grant the store made without a payment: no paid Studyboard AI
      return done({ ...base, event_id: e.id, state: "active", uid_hint: uid, pro_until: iso(exp + GRACE_MS), will_renew: true, external_id: ext,
        fresh: e.type === "INITIAL_PURCHASE", ...(e.period_type === "TRIAL" ? { trial_until: iso(exp) } : {}),
        ...(e.period_type === "TRIAL" || e.type === "TEMPORARY_ENTITLEMENT_GRANT" ? { ai: false } : {}) });
    case "NON_RENEWING_PURCHASE": {
      // The old store semester plan: paid once, Pro for 4 months from the purchase (the event has no expiry for it)
      if (isSemesterProduct(d, e.product_id)) {
        const bought = Number(e.purchased_at_ms) || Number(e.event_timestamp_ms) || d.now();
        const paid = !(typeof e.price === "number" && e.price <= 0) && !(typeof e.price_in_purchased_currency === "number" && e.price_in_purchased_currency <= 0);
        return done({ ...base, event_id: e.id, state: "active", uid_hint: uid, pro_until: iso(plusMonths(bought, 4) + GRACE_MS), will_renew: false,
          external_id: ext, fresh: true, ...(paid ? { paid: true, term: "quarterly" as const } : {}) });
      }
      return done(exp
        ? { ...base, event_id: e.id, state: "active", uid_hint: uid, pro_until: iso(exp), will_renew: false, external_id: ext, fresh: true }
        : { ...base, event_id: e.id, state: "lifetime", uid_hint: uid, external_id: ext, fresh: true });
    }
    case "CANCELLATION":
      if (e.cancel_reason === "CUSTOMER_SUPPORT" && await rcStillActive(d, uid)) return json({ ignored: "still entitled" });
      return done({ ...base, event_id: e.id, uid_hint: uid, state: e.cancel_reason === "CUSTOMER_SUPPORT" ? "revoke" : "renew_off" });
    case "EXPIRATION":
      if (await rcStillActive(d, uid)) return json({ ignored: "still entitled" });
      return done({ ...base, event_id: e.id, state: "ended", uid_hint: uid });
    default:
      return json({ ignored: e.type });
  }
}

// Reads the body but stops as soon as it passes max bytes (null = too big)
export async function readLimited(req: Request, max: number): Promise<string | null> {
  const cl = Number(req.headers.get("content-length") || 0);
  if (cl > max) return null;
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = []; let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.byteLength;
    if (n > max) { try { await reader.cancel(); } catch (_e) { } return null; }
    chunks.push(value);
  }
  const all = new Uint8Array(n); let o = 0;
  for (const c of chunks) { all.set(c, o); o += c.byteLength; }
  return new TextDecoder().decode(all);
}

// Routing: /stripe, /revenuecat, or guessed from the headers
export async function handle(req: Request, d: Deps): Promise<Response> {
  if (req.method !== "POST") return json({ ok: true });
  const path = new URL(req.url).pathname;
  try {
    const raw = await readLimited(req, MAX_BODY);
    if (raw === null) return json({ error: "bad request" }, 413);
    if (/\/stripe\/?$/.test(path) || (!/\/revenuecat\/?$/.test(path) && req.headers.has("stripe-signature"))) return await handleStripe(req, d, raw);
    if (/\/revenuecat\/?$/.test(path) || req.headers.has("authorization")) return await handleRevenueCat(req, d, raw);
    return json({ error: "bad request" }, 400);
  } catch (err) {
    d.log("billing-webhook failed", err instanceof Error ? err.message : "error");
    return json({ error: "server error, please retry" }, 500);
  }
}

const g = globalThis as any;
if (g.Deno?.serve) {
  const env: Env = k => g.Deno.env.get(k) ?? "";
  g.Deno.serve((req: Request) => handle(req, { env, fetch, now: Date.now, log: console.error }));
}
