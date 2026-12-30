// Studyboard Pro content packs (THEME-PACKS.md)
// One function for every pack: a Pro theme's scene, its companions' art and its sound, and the shared "sfx" pack of animation
// sounds. The packs live in the private Storage bucket "theme-packs" (<id>/<sha>.json, uploaded by scripts/upload-theme-packs.mjs);
// this function decides who may have one and answers with a short-lived signed link to it plus an Ed25519-signed grant
// (ENT_SIGNING_KEY, the same key as entitlement-token) saying what kind of access it is and until when.
//
// Who gets a pack (the same rules the app uses, src/js/01-style-shop.js owns() and src/js/10-plan.js):
//   - the paywall off: everyone (as the app shows every theme then)
//   - Pro, Studyboard Plus, lifetime, a grant (lite too), the free weeks (welcome, checkout or store trials) and promo codes:
//     computeTier, a copy of entitlement-token's (tools/test-functions.mjs checks the two agree)            -> kind "full"
//   - a theme bought with Studyboard Credits (studyboard_owned_items kind 'skin'), or a Founder's own picked theme -> "full"
//   - the style grace: Pro ended in the last 3 hours (the app keeps Pro themes for the rest of that session) -> "grace"
//   - a holiday theme on the holiday and the day before it (or a longer one's first two days), for everyone, guests too (HOLIDAYS below, the app's
//     src/js/01-holiday-themes.js): by the caller's own date, so for as long as it's one of those days anywhere   -> "holiday"
//   - a 5-minute preview of a Pro collection, counted here: 3 ever for an account (studyboard_run_who: the same person under any
//     of their accounts), 3 a month for a guest device on one network                                            -> "preview"
//   - "sfx" (the animation sounds): anyone allowed a full or grace pack, on a holiday theme's free days, or with a preview running now
// Hidden themes (20-scenes-visible.js HIDDEN_THEMES, "hidden" in the manifest) also need studyboard_theme_access.all_themes,
// except a Founder's own theme or one bought with credits.
// Everyone else: 403. Guests (no account): 403 except previews and holidays. Rate-limited per account (or per guest network).

type Env = (k: string) => string;
type Deps = { env: Env; fetch: typeof fetch; now: () => number; log: (...a: unknown[]) => void };
type Row = { plan?: string; pro_until?: string | null; trial_until?: string | null; grant_until?: string | null; grant_lifetime?: boolean; grant_lite?: boolean; promo_until?: string | null; promo_lifetime?: boolean };
type Manifest = { v: number; packs: Record<string, { sha: string; hidden?: boolean }> };

const DAY = 86400;
const PRO_TTL = 7 * DAY, TRIAL_TTL = 2 * DAY, FREE_TTL = 1 * DAY;
// the style grace: the app keeps Pro themes for the rest of the session Pro ended in (PLAN.styleGrace); the server allows a few hours
export const GRACE = 3 * 3600, GRACE_TTL = 3600;
export const PREVIEW_SECS = 300, PREVIEW_MAX = 3;
const GUEST_NET_MAX = 9;                 // previews a month from one network, whatever device ids it sends
const RATE_MAX = 90, RATE_WINDOW = 3600;
const URL_TTL = 120;
// Founder and Early Supporter themes (supabase-founder-themes.sql): only for their members, whatever their plan, and never a
// preview. "founder" is the first 10 on Yearly; "early" is every Founder and Early Supporter
const EXCLUSIVE: Record<string, "founder" | "early"> = { cityofgold: "founder", dragonpeak: "early", atlantis: "early" };
// Holiday themes' days, the same as the app's (tests/holiday-themes.test.js checks the two agree). Moving ones are listed by year
const FIXED: Record<string, string> = { newyear: "01-01", valentines: "02-14", stpatricks: "03-17", july4: "07-04", halloween: "10-31", diadelosmuertos: "11-02", xmas: "12-25" };
const MOVING: Record<string, Record<number, string>> = {
  lunarnewyear: { 2026: "02-17", 2027: "02-06", 2028: "01-26", 2029: "02-13", 2030: "02-03" },
  ramadan: { 2026: "02-18", 2027: "02-08", 2028: "01-28", 2029: "01-16", 2030: "01-05" },
  holi: { 2026: "03-04", 2027: "03-22", 2028: "03-11", 2029: "03-01", 2030: "03-20" },
  midautumn: { 2026: "09-25", 2027: "09-15", 2028: "10-03", 2029: "09-22", 2030: "09-12" },
  diwali: { 2026: "11-08", 2027: "10-29", 2028: "10-17", 2029: "11-05", 2030: "10-26" },
  hanukkah: { 2026: "12-05", 2027: "12-25", 2028: "12-13", 2029: "12-02", 2030: "12-21" },
};
const p2 = (n: number) => String(n).padStart(2, "0");
const nthDay = (y: number, mo: number, wd: number, n: number) => `${p2(mo)}-${p2(1 + (wd - new Date(Date.UTC(y, mo - 1, 1)).getUTCDay() + 7) % 7 + (n - 1) * 7)}`;
function easterDay(y: number): string {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), k = h + l - 7 * m + 114;
  return `${p2(Math.floor(k / 31))}-${p2(k % 31 + 1)}`;
}
export const HOLIDAYS = [...Object.keys(FIXED), ...Object.keys(MOVING), "easter", "thanksgiving"];
// (Thanksgiving is on two days: Canada's in October, the United States' in November)
function isHoliday(id: string, date: string): boolean {
  const y = Number(date.slice(0, 4)), md = date.slice(5);
  if (FIXED[id]) return FIXED[id] === md;
  if (MOVING[id]) return MOVING[id][y] === md;
  if (id === "easter") return easterDay(y) === md;
  return id === "thanksgiving" && (nthDay(y, 10, 1, 2) === md || nthDay(y, 11, 4, 4) === md);
}
// Holidays that last for days and begin on their date: free on the first two days, not the day before
const FIRST2 = ["lunarnewyear", "ramadan", "hanukkah"];
// Until when (seconds) a holiday theme is free, or 0: from when its first free day starts in the first time zone (UTC+14) until its
// last one is over in the last one (UTC-12)
export function holidayUntil(id: string, nowS: number): number {
  const first = Math.floor((nowS - 12 * 3600) / DAY), today = Math.floor((nowS + 14 * 3600) / DAY), two = FIRST2.includes(id) ? 1 : 0;
  // h: the holiday's date; its free days are h - 1 and h, or h and h + 1
  for (let h = today + 1 - two; h >= first - two; h--) if (isHoliday(id, new Date(h * DAY * 1000).toISOString().slice(0, 10))) return (h + two + 1) * DAY + 12 * 3600;
  return 0;
}
const BUCKET = "theme-packs";
const ID = /^[a-z0-9-]{1,40}$/, SHA = /^[0-9a-f]{64}$/;

const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Expose-Headers": "X-Server-Time, Date",
  "Access-Control-Max-Age": "7200",
};
const reply = (o: unknown, status: number, nowS: number, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Server-Time": String(nowS), ...CORS, ...extra } });

function serviceKey(d: Deps): string {
  let key = d.env("SUPABASE_SERVICE_ROLE_KEY");
  if (!key) { try { const k = JSON.parse(d.env("SUPABASE_SECRET_KEYS") || "{}"); key = String(k.default || Object.values(k)[0] || ""); } catch (_e) { } }
  return key;
}
const base = (d: Deps) => d.env("SUPABASE_URL").replace(/\/+$/, "");

// A signed-in user's token says role "authenticated"; the anon key (a guest) doesn't. Only read to tell a guest from an expired sign-in.
function claimsOf(token: string): Record<string, unknown> {
  try { const p = token.split(".")[1]; return JSON.parse(atob(p.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(p.length / 4) * 4, "="))); } catch (_e) { return {}; }
}
async function whoIs(d: Deps, token: string): Promise<string | null> {
  const r = await d.fetch(`${base(d)}/auth/v1/user`, { headers: { apikey: d.env("SUPABASE_ANON_KEY") || serviceKey(d), Authorization: `Bearer ${token}` } });
  if (r.status >= 500) throw new Error(`auth ${r.status}`);   // the auth service is down: a server error, not a sign-in problem
  if (!r.ok) return null;
  const u = await r.json().catch(() => null) as { id?: string; is_anonymous?: boolean } | null;
  if (u?.is_anonymous) return null;
  return u?.id && /^[0-9a-f-]{36}$/i.test(u.id) ? u.id.toLowerCase() : null;
}

// Pure: what plan, and until when (unix seconds). A copy of entitlement-token's computeTier (kept the same; tested)
export type Tier = "free" | "pro" | "trial" | "lifetime";
export function computeTier(row: Row | null, nowS: number): { tier: Tier; exp: number } {
  const ms = (v?: string | null) => (v ? Math.floor(Date.parse(v) / 1000) : NaN);
  if (!row) return { tier: "free", exp: nowS + FREE_TTL };
  const until = ms(row.pro_until), trial = ms(row.trial_until), grant = ms(row.grant_until), promo = ms(row.promo_until);
  const lite = !!row.grant_lite;
  const lifetime = row.plan === "lifetime" || (!!row.grant_lifetime && !lite);
  const paid = row.plan === "pro" && (row.pro_until == null || until > nowS);
  const granted = grant > nowS && !lite;
  const trialing = trial > nowS;
  const ends: number[] = [];
  if (lifetime) ends.push(nowS + PRO_TTL);
  if (paid) ends.push(Math.min(nowS + PRO_TTL, row.pro_until == null ? Infinity : until));
  if (granted) ends.push(Math.min(nowS + PRO_TTL, grant));
  if (trialing) ends.push(Math.min(nowS + TRIAL_TTL, trial));
  if (row.promo_lifetime) ends.push(nowS + TRIAL_TTL);
  if (promo > nowS) ends.push(Math.min(nowS + TRIAL_TTL, promo));
  if (lite && (row.grant_lifetime || grant > nowS)) ends.push(row.grant_lifetime ? nowS + TRIAL_TTL : Math.min(nowS + TRIAL_TTL, grant));
  if (!ends.length) return { tier: "free", exp: nowS + FREE_TTL };
  const tier: Tier = lifetime ? "lifetime" : granted || (paid && !trialing) ? "pro" : "trial";
  return { tier, exp: Math.max(...ends) };
}
// Pure: when Pro (any kind) last ended, for the style grace (0: never had it)
export function lastEnd(row: Row | null, nowS: number): number {
  if (!row) return 0;
  const ms = (v?: string | null) => (v ? Math.floor(Date.parse(v) / 1000) : 0);
  const ends = [ms(row.pro_until), ms(row.trial_until), ms(row.grant_until), ms(row.promo_until)].filter(t => t > 0 && t <= nowS);
  return ends.length ? Math.max(...ends) : 0;
}

// Ed25519, the same key as entitlement-token
const b64 = (s: string) => Uint8Array.from(atob(s.trim().replace(/-/g, "+").replace(/_/g, "/").replace(/\s+/g, "")), c => c.charCodeAt(0));
const b64url = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
let cached: { raw: string; key: CryptoKey } | null = null;
async function signingKey(raw: string): Promise<CryptoKey> {
  if (cached && cached.raw === raw) return cached.key;
  const key = await crypto.subtle.importKey("pkcs8", b64(raw), { name: "Ed25519" }, false, ["sign"]);
  cached = { raw, key };
  return key;
}
export const grantText = (g: { uid: string; id: string; sha: string; kind: string; exp: number; iat: number }) => `studyboard-pack-v1|${g.uid}|${g.id}|${g.sha}|${g.kind}|${g.exp}|${g.iat}`;
export async function signGrant(privateKeyB64: string, g: { uid: string; id: string; sha: string; kind: string; exp: number; iat: number }): Promise<string> {
  return b64url(await crypto.subtle.sign({ name: "Ed25519" }, await signingKey(privateKeyB64), new TextEncoder().encode(grantText(g))));
}
const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
const sha256 = async (s: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));

// The manifest (which packs exist, their SHA-256 and which are hidden), read from the bucket and kept for a few minutes
let man: { at: number; m: Manifest } | null = null;
export function resetManifest() { man = null; }
async function manifest(d: Deps, h: Record<string, string>): Promise<Manifest> {
  if (man && d.now() - man.at < 5 * 60_000) return man.m;
  const r = await d.fetch(`${base(d)}/storage/v1/object/${BUCKET}/manifest.json`, { headers: h });
  if (!r.ok) throw new Error(`manifest ${r.status}`);
  const m = await r.json() as Manifest;
  if (!m || typeof m.packs !== "object") throw new Error("manifest shape");
  man = { at: d.now(), m };
  return m;
}

export async function handle(req: Request, d: Deps): Promise<Response> {
  const nowS = Math.floor(d.now() / 1000);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return reply({ error: "method not allowed" }, 405, nowS);
  try {
    if (Number(req.headers.get("content-length") || 0) > 4096) return reply({ error: "bad request" }, 400, nowS);
    const body = await req.json().catch(() => null) as { id?: unknown; sha?: unknown; preview?: unknown; device?: unknown } | null;
    const id = String(body?.id ?? ""), sha = String(body?.sha ?? ""), wantPreview = body?.preview === true;
    if (!ID.test(id) || !SHA.test(sha)) return reply({ error: "bad request" }, 400, nowS);

    const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
    const key = serviceKey(d);
    const h = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
    const rpc = async (fn: string, args: unknown) => {
      const r = await d.fetch(`${base(d)}/rest/v1/rpc/${fn}`, { method: "POST", headers: h, body: JSON.stringify(args) });
      if (!r.ok) throw new Error(`${fn} ${r.status}`);
      return r.json();
    };
    const q = (path: string) => d.fetch(`${base(d)}/rest/v1/${path}`, { headers: h }).then(async r => { if (!r.ok) throw new Error(`read ${r.status}`); return r.json(); });
    // Speed: the lookups below don't depend on each other, so they are sent together instead of one after another (each is a
    // round trip to another service; in a row they added up to 2 to 4 seconds a pack). later() sends one now and hands back a
    // function that waits for its answer: every answer is still read at the same point, in the same order, as when they were
    // sent one by one, so who gets a pack, and which refusal wins, is unchanged. One that fails only matters if it is read.
    const later = <T>(p: Promise<T>) => { const s = p.then(v => ({ v }), e => ({ e })); return async (): Promise<T> => { const r = await s as { v?: T; e?: unknown }; if ("e" in r) throw r.e; return r.v as T; }; };
    const signedIn = !!token && claimsOf(token).role === "authenticated";
    const who = later<string | null>(signedIn ? whoIs(d, token) : Promise.resolve(null));
    const manifestL = later(manifest(d, h));
    const paywallL = later(rpc("studyboard_paywall", {}));
    // the link is made beside the checks and handed out only once they pass
    const signL = later(d.fetch(`${base(d)}/storage/v1/object/sign/${BUCKET}/${id}/${sha}.json`, { method: "POST", headers: h, body: JSON.stringify({ expiresIn: URL_TTL }) }));
    const uid = await who();
    // an expired sign-in: the app refreshes it and asks again (never treated as a guest)
    if (signedIn && !uid) return reply({ error: "sign in first", why: "signin" }, 401, nowS);
    // the address Supabase's edge saw (not the first X-Forwarded-For entry, which the caller writes)
    const xff = (req.headers.get("x-forwarded-for") || "").split(",").map(x => x.trim()).filter(Boolean);
    const ip = (req.headers.get("cf-connecting-ip") || "").trim() || xff[xff.length - 1] || "";
    const netKey = `n:${await sha256("studyboard-net|" + ip)}`;
    const device = typeof body?.device === "string" && /^[A-Za-z0-9_-]{8,80}$/.test(body.device) ? body.device : "";

    const rateL = later(rpc("studyboard_plan_rate_hit", { p_key: uid ? `pack:${uid}` : `pack:${netKey}`, p_max: RATE_MAX, p_window: RATE_WINDOW }));
    // the account's own rows (their answers are read only where the rules below ask for them)
    const rowL = later<Row | null>(!uid ? Promise.resolve(null) : (async () => {
      try { return ((await q(`studyboard_entitlements?user_id=eq.${uid}&select=plan,pro_until,trial_until,grant_until,grant_lifetime,grant_lite,promo_until,promo_lifetime`)) as Row[])[0] || null; }
      catch (_e) { return ((await q(`studyboard_entitlements?user_id=eq.${uid}&select=plan,pro_until,trial_until,grant_until,grant_lifetime`)) as Row[])[0] || null; }
    })());
    const ownedL = later<boolean>(!uid || id === "sfx" ? Promise.resolve(false) : q(`studyboard_owned_items?user_id=eq.${uid}&kind=eq.skin&item_id=eq.${id}&select=item_id`).then(r => (r as unknown[]).length > 0));
    const founderL = later<boolean>(!uid || id === "sfx" ? Promise.resolve(false) : q(`studyboard_founder_themes?user_id=eq.${uid}&status=eq.picked&theme_id=eq.${id}&select=theme_id`).then(r => (r as unknown[]).length > 0));
    if ((await rateL()) !== true)
      return reply({ error: "too many requests, try again later", why: "busy" }, 429, nowS, { "Retry-After": "600" });

    const m = await manifestL();
    const entry = m.packs[id];
    if (!entry) return reply({ error: "no such pack", why: "missing" }, 404, nowS);
    // the app asks for the pack it was built with (its SHA-256 is in its start-up script); an older app gets its own version
    // while it's still in the bucket, and a 404 once it's gone

    // ---- may this caller have it? ----
    let kind = "", exp = 0, left: number | undefined;
    const holiday = id === "sfx" ? Math.max(...HOLIDAYS.map(x => holidayUntil(x, nowS))) : holidayUntil(id, nowS);
    const accessL = later<boolean>(uid && entry.hidden ? q(`studyboard_theme_access?user_id=eq.${uid}&all_themes=is.true&select=user_id`).then(r => (r as unknown[]).length > 0) : Promise.resolve(true));
    const paywall = (await paywallL()) === true;
    if (EXCLUSIVE[id]) {
      const ok = !!uid && (await rpc("studyboard_exclusive_ok", { p_uid: uid, p_theme: id })) === true;
      if (!ok) return reply({ error: "only for Studyboard's Founders and Early Supporters", why: "exclusive" }, 403, nowS);
      kind = "full"; exp = nowS + PRO_TTL;
    }
    else if (!paywall) { kind = uid ? "full" : "session"; exp = nowS + (uid ? PRO_TTL : GRACE_TTL); }
    else if (uid) {
      const row = await rowL();
      const t = computeTier(row, nowS);
      const owned = await ownedL();
      const founder = owned ? false : await founderL();
      let seeHidden = true;
      if (entry.hidden && !owned && !founder) seeHidden = await accessL();
      const le = lastEnd(row, nowS);
      if (!seeHidden) return reply({ error: "not available", why: "hidden" }, 403, nowS);
      if (owned || founder) { kind = "full"; exp = nowS + PRO_TTL; }
      else if (t.tier !== "free") { kind = "full"; exp = t.exp; }
      else if (le && nowS - le < GRACE) { kind = "grace"; exp = Math.min(le + GRACE, nowS + GRACE_TTL); }
      else if (holiday > nowS) { kind = "holiday"; exp = holiday; }
      else if (id === "sfx") {
        // the animation sounds go with any theme this account keeps without Pro (credits, Founder), or with a running preview
        const keeps = ((await q(`studyboard_owned_items?user_id=eq.${uid}&kind=eq.skin&select=item_id&limit=1`)) as unknown[]).length > 0
          || ((await q(`studyboard_founder_themes?user_id=eq.${uid}&status=eq.picked&theme_id=not.is.null&select=theme_id&limit=1`)) as unknown[]).length > 0;
        if (keeps) { kind = "full"; exp = nowS + PRO_TTL; }
        else {
          const ends = Number(await rpc("studyboard_theme_preview_running", { p_uid: uid, p_guest: null }));
          if (ends > nowS) { kind = "preview"; exp = ends; }
        }
      } else if (wantPreview) {
        const p = await rpc("studyboard_theme_preview", { p_uid: uid, p_guest: null, p_net: null, p_item: id, p_secs: PREVIEW_SECS, p_max: PREVIEW_MAX, p_net_max: GUEST_NET_MAX }) as { ok?: boolean; why?: string; ends?: number; left?: number };
        if (!p?.ok) return reply({ error: "no previews left", why: p?.why || "none", left: p?.left ?? 0 }, 403, nowS);
        kind = "preview"; exp = Number(p.ends); left = p.left;
      }
    } else {
      // a guest: previews only (3 a month for this device on this network)
      const guest = device && ip ? `g:${await sha256(`studyboard-guest|${device}|${ip}`)}` : "";
      if (holiday > nowS && !entry.hidden) { kind = "holiday"; exp = holiday; }
      else if (id === "sfx") {
        const ends = guest ? Number(await rpc("studyboard_theme_preview_running", { p_uid: null, p_guest: guest })) : 0;
        if (ends > nowS) { kind = "preview"; exp = ends; }
      } else if (wantPreview) {
        if (!guest) return reply({ error: "no previews left", why: "none", left: 0 }, 403, nowS);
        const p = await rpc("studyboard_theme_preview", { p_uid: null, p_guest: guest, p_net: netKey, p_item: id, p_secs: PREVIEW_SECS, p_max: PREVIEW_MAX, p_net_max: GUEST_NET_MAX }) as { ok?: boolean; why?: string; ends?: number; left?: number };
        if (!p?.ok) return reply({ error: "no previews left", why: p?.why || "none", left: p?.left ?? 0 }, 403, nowS);
        kind = "preview"; exp = Number(p.ends); left = p.left;
      }
    }
    if (!kind || !(exp > nowS)) return reply({ error: "this is part of Studyboard Pro", why: "pro" }, 403, nowS);

    // ---- the link (short-lived) and the signed grant ----
    const s = await signL();
    if (s.status === 400 || s.status === 404) return reply({ error: "no such pack", why: "missing" }, 404, nowS);
    if (!s.ok) throw new Error(`sign ${s.status}`);
    const su = await s.json() as { signedURL?: string; signedUrl?: string };
    const rel = su.signedURL || su.signedUrl || "";
    if (!rel) throw new Error("sign shape");
    const url = /^https:\/\//.test(rel) ? rel : `${base(d)}/storage/v1${rel.startsWith("/") ? "" : "/"}${rel}`;
    const g = { uid: uid || "guest", id, sha, kind, exp: Math.floor(exp), iat: nowS };
    const sig = await signGrant(d.env("ENT_SIGNING_KEY"), g);
    return reply({ ok: true, url, grant: { ...g, sig }, now: nowS, ...(left !== undefined ? { left } : {}) }, 200, nowS);
  } catch (err) {
    d.log("theme-pack failed", err instanceof Error ? err.message : "error");
    return reply({ error: "server error, please retry", why: "server" }, 500, nowS);
  }
}

const g = globalThis as any;
if (g.Deno?.serve) {
  const env: Env = k => g.Deno.env.get(k) ?? "";
  g.Deno.serve((req: Request) => handle(req, { env, fetch, now: Date.now, log: console.error }));
}
