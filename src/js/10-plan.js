/* ===== module: 10-plan.js ===== */
/* Studyboard 1.11 */
var PLAN = null;
window.__sbPlanObj = () => PLAN;
(() => {
  const K_ENT = "studyboard:plan", K_TOK = "studyboard:enttok", K_HW = "studyboard:ent:hw", K_CFG = "studyboard:plancfg", K_DEV = "studyboard:deviceId", K_NAG = "studyboard:devnag";
  const MB = 1048576;

  /* ============================== OWNER SETTINGS (replace these before launch) ============================== */

  const ENT_PUBKEY = "oTFcMtlYPbLZ6D2g-dK798oh7NQrw7r1DusqzFmELtw";

  const SITE_URL = "https://studyboardapp.com/website";

  // Buying Pro on the website from inside a store app: only where the store allows it. The iPhone app sets
  // StudyboardNative.externalPurchase for United States App Store accounts (native-bridge.js section 6); everywhere else
  // the app uses in-app purchase.
  const EXTERNAL_PURCHASE_ALLOWED = () => { try { const N = window.StudyboardNative; return !!N && N.externalPurchase === true && !onAndroid(); } catch (e) { return false; } };


  /* Config: one place for limits and prices */
  const PLAN_CONFIG = {
    limits: {
      free: {devices: 2, fileMB: 20, dataMB: 20, groupMembers: 5, groupMsgDays: 60, cloudBackupDays: 0},
      pro: {devices: Infinity, fileMB: 5120, dataMB: 250, groupMembers: 100, groupMsgDays: null, cloudBackupDays: 30}
    },
    // yearlyIntro (the yearly plan's first year at a lower price) only ever comes from the server's prices, never from here
    prices: {monthly: "$6.99", quarterly: "$16.99", yearly: "$44.99", trialDays: 14, checkoutTrialDays: 0},
    checkout_url_monthly: "", checkout_url_quarterly: "", checkout_url_yearly: "", manage_url: "", site_url: "",
    app_trial: false,
    item_purchases: false,
    // Studyboard Plus: every Pro feature without Studyboard AI Pro ($2.99 a month, website checkout only)
    plus_plan: false,
    features: {insights: false, ai_credits: false},
    // Cloudflare Turnstile's site key (studyboard_config turnstile_sitekey): the free weeks' AI checks for a real person once a day
    turnstile: "",
    // Free uses of a few Pro tools after the free weeks (RUN_RULES below): studyboard_config free_runs can change how many,
    // e.g. {"fix": 1, "rubric": 1} (a whole number from 0 to 20 for each kind; a kind left out keeps its default)
    freeRuns: {},
    paywall: false
  };
  const read = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
  const write = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const K_ATTR = "studyboard:upgradeAttr";
  const reasonKey = r => String(r || "").replace(/["\u201c][^"\u201d]*["\u201d]/g, "\u2026").replace(/\d+(?:[.,]\d+)?/g, "#").replace(/\s+/g, " ").trim().slice(0, 120) || "(none)";
  function track(ev, reason){
    try {
      if (!paywall()) return;
      if (Array.isArray(window.__sbTrackSink)) window.__sbTrackSink.push([ev, reasonKey(reason)]);
      if (typeof sb === "undefined" || !sb || !sb.rpc) return;
      const q = sb.rpc("studyboard_upgrade_event", {p_event: ev, p_reason: reasonKey(reason)});
      if (q && q.then) q.then(() => {}, () => {});
    } catch (e) {}
  }
  const numOr = (v, d) => v === null ? null : typeof v === "number" && isFinite(v) ? v : d;
  const PINNED = {free: ["devices", "groupMembers", "groupMsgDays"], pro: ["devices", "groupMembers", "groupMsgDays"]};
  function mergeCfg(rows){
    const c = JSON.parse(JSON.stringify(PLAN_CONFIG, (k, v) => v === Infinity ? "Infinity" : v), (k, v) => v === "Infinity" ? Infinity : v);
    if (!rows || typeof rows !== "object") return c;
    if (rows.limits && typeof rows.limits === "object") ["free", "pro"].forEach(t => {
      const src = rows.limits[t]; if (!src || typeof src !== "object") return;
      Object.keys(c.limits[t]).forEach(k => { if (k in src && !PINNED[t].includes(k)) { const v = numOr(src[k], c.limits[t][k]); c.limits[t][k] = v === null && k !== "groupMsgDays" ? Infinity : v; } });
    });
    if (rows.prices && typeof rows.prices === "object") Object.assign(c.prices, rows.prices);
    ["checkout_url_monthly", "checkout_url_quarterly", "checkout_url_yearly", "manage_url", "site_url"].forEach(k => { if (typeof rows[k] === "string" && /^https:\/\//.test(rows[k])) c[k] = rows[k]; });
    ["app_trial", "item_purchases", "plus_plan", "paywall"].forEach(k => { if (typeof rows[k] === "boolean") c[k] = rows[k]; });
    if (typeof rows.turnstile_sitekey === "string" && /^[0-9A-Za-z_-]{10,80}$/.test(rows.turnstile_sitekey)) c.turnstile = rows.turnstile_sitekey;
    if (rows.features && typeof rows.features === "object") Object.keys(c.features).forEach(k => { if (typeof rows.features[k] === "boolean") c.features[k] = rows.features[k]; });
    if (rows.free_runs && typeof rows.free_runs === "object" && !Array.isArray(rows.free_runs)) Object.keys(rows.free_runs).forEach(k => {
      const raw = rows.free_runs[k], v = raw && typeof raw === "object" ? raw.n : raw;
      if (/^[a-z]{2,12}$/.test(k) && typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 20) c.freeRuns[k] = v;
    });
    return c;
  }

  /* ---------- State ---------- */
  const P = {
    cfgRows: (read(K_CFG) || {}).rows || null,
    row: read(K_ENT),
    rowLive: false,
    tok: null,
    pend: null,
    mode: "none",
    edBad: false, noFn: false,
    entDone: false,
    uid: null,
    stored: null,
    loading: false, tablesMissing: false, lastLoad: 0, awaiting: 0, wasPro: false,
    devices: null, devErr: "", devBlocked: false,
    lastKey: ""
  };
  let cfg = mergeCfg(P.cfgRows);
  try { const a = JSON.parse(localStorage.getItem("studioso-auth") || "null"); P.stored = a && a.user && typeof a.user.id === "string" ? a.user.id : (a && a.currentSession && a.currentSession.user && a.currentSession.user.id) || null; } catch (e) {}
  // The iPhone and desktop apps keep the sign-in in the keychain, not here, so it isn't readable this early: the account from
  // last time (remembered with the plan hint) stands in until the sign-in loads, so a Pro theme and companion from last time
  // show straight away instead of the default for a moment
  if (!P.stored && !(typeof sbLocalOnly === "function" && sbLocalOnly())) try { const h = JSON.parse(localStorage.getItem("studyboard:planHint") || "null"); if (h && typeof h.uid === "string" && h.uid) P.stored = h.uid; } catch (e) {}

  let hw = Number((() => { try { return localStorage.getItem(K_HW); } catch (e) { return 0; } })()) || 0;
  const base0 = Math.max(Date.now(), hw), perf0 = typeof performance !== "undefined" ? performance.now() : 0;
  const bump = ms => { if (ms > hw) { hw = ms; try { localStorage.setItem(K_HW, String(Math.floor(hw))); } catch (e) {} } };
  const now = () => Math.max(Date.now(), base0 + (typeof performance !== "undefined" ? performance.now() - perf0 : 0));
  const ts = v => { const t = v ? Date.parse(v) : NaN; return isNaN(t) ? 0 : t; };
  const clockBack = () => Date.now() < hw - 5 * 60000;
  setInterval(() => bump(now()), 60000);
  bump(now());
  // The server's clock: X-Server-Time on the entitlement token's reply (unix seconds), and "now" in studyboard_free_runs' answer.
  // The free exam's and paper's unlock ends by it, never by the device's clock. srvSkew: the server's time minus the device's, in ms
  // (null until one has been heard). Before that, the device's clock as far as it has ever been (now(): it never goes back).
  let srvSkew = null;
  const learnSkew = (serverMs, t0) => { if (Number.isFinite(serverMs) && serverMs > 1.7e12) srvSkew = serverMs - Math.round((t0 + Date.now()) / 2); };
  function learnServerTime(resp, t0){ try { const h = resp && resp.headers && resp.headers.get ? resp.headers.get("X-Server-Time") : null; if (h) learnSkew(Number(h) * 1000, t0); } catch (e) {} }
  const srvNow = () => srvSkew == null ? now() : Date.now() + srvSkew;
  // today's date (this device's time zone) by the server's clock
  const srvToday = () => iso(new Date(srvNow()));
  // the server's own day (UTC), which its free-use periods and claims go by (studyboard_run_period, studyboard_take_run): a term,
  // month or two weeks starts at the same moment here as there, wherever the device is
  const srvUtcToday = () => new Date(srvNow()).toISOString().slice(0, 10);

  const curUid = () => sbUser ? sbUser.id : P.stored;
  const ent = () => (P.row && P.row.ent && P.row.uid === curUid()) ? P.row.ent : null;
  function entActive(e){
    if (!e) return false;
    if (e.plan === "lifetime") return true;
    if (e.plan === "pro" && (!e.pro_until || ts(e.pro_until) > now())) return true;
    return ts(e.trial_until) > now();
  }
  const trialing = e => !!e && e.plan !== "lifetime" && !(e.plan === "pro" && (!e.pro_until || ts(e.pro_until) > now())) && ts(e.trial_until) > now();
  const PRO_TIERS = ["pro", "trial", "lifetime"];
  const SKEW_MS = 2 * 60000;
  const tokLive = t => !!t && PRO_TIERS.includes(t.tier) && t.uid === curUid() && now() < t.exp * 1000 + SKEW_MS;
  function paid(){
    const u = curUid(); if (!u) return false;
    if (P.mode === "signed" && tokLive(P.tok)) return true;
    if (P.mode === "unsigned-fallback" && P.rowLive && P.row && P.row.uid === u && entActive(P.row.ent)) return true;
    return !!P.pend && tokLive(P.pend);
  }
  const paywall = () => !!STORE.paywall;
  const settled = () => !paywall() || !curUid() || paid() || !!P.entDone || P.edBad;
  const K_HINT = "studyboard:planHint", boot0 = Date.now(), HINT_MS = 3000;
  let hintW = null;
  // The quick "Pro last time" hint, for the first seconds before the plan is checked (so a Pro theme doesn't flash the default).
  // With the signing key set it only counts beside a signed token kept on this device for this account that says Pro and hasn't
  // run out (its signature is checked moments later, loadCachedToken); the unsigned hint alone never makes Pro.
  const hintPro = () => { try {
    const h = JSON.parse(localStorage.getItem(K_HINT) || "null"); if (!(h && h.uid === curUid() && h.pro === true)) return false;
    if (!hasKey()) return true;
    const c = read(K_TOK); return !!(c && c.tok && tokLive(c.tok));
  } catch (e) { return false; } };
  function isPro(){
    if (!paywall()) return true;
    const p = paid();
    if (settled()) { const u = curUid(); if (u && hintW !== u + p) { hintW = u + p; try { localStorage.setItem(K_HINT, JSON.stringify({uid: u, pro: p})); } catch (e) {} } return p; }
    return p || (Date.now() - boot0 < HINT_MS && hintPro());
  }
  // Pro that someone pays for, which is what includes Studyboard AI Pro (the AI server's own rule, cloudflare/ai-pro tierOf). Pro from
  // a grant, a code or a promotion, and the free weeks, have every Pro feature but not Studyboard AI Pro, so they can still subscribe
  const aiIncluded = () => { const e = ent(); if (!e || !paid()) return false; if (e.plan === "lifetime") return e.source !== "lifetime";
    // Studyboard Plus is paid Pro without Studyboard AI Pro: the server marks it ai_included false from the price paid
    return e.plan === "pro" && (!e.pro_until || ts(e.pro_until) > now()) && e.source !== "promo" && e.source !== "code" && !e.lite && e.ai_included !== false; };
  const freeTrialOnly = () => { const e = ent(); return !!e && e.plan === "free" && trialing(e); };
  const limitsPro = () => paid() && !freeTrialOnly();
  // On the free weeks of Pro (not paying, not from a code or promotion): PRO tags stay on Pro features and items, as on the free
  // plan, so it's clear what goes away when the free weeks end
  const trialTags = () => { try { if (!paywall()) return false; const e = ent(); return freeTrialOnly() && !(e && (e.source === "code" || e.source === "promo")); } catch (x) { return false; } };
  // Lite: a lite grant or a one-month code. Pro's features, unlimited devices and Pro groups, the free plan's storage
  const liteNow = () => { const e = ent(); return paid() && !!e && !!e.lite; };
  const groupsPro = () => limitsPro() || liteNow();
  // Studyboard Plus: a paid plan whose price leaves out Studyboard AI Pro (the server sets ai_included from the price paid)
  // Subscribed, first charge still ahead (a locked-in offer waiting for free Pro to end): Studyboard AI Pro starts with that payment
  // (billing-webhook sets ai_included false while the subscription is trialing). Returns that moment, or 0.
  const aiPending = () => { const e = ent(); if (!e || e.plan !== "pro" || e.source !== "stripe" || e.ai_included !== false) return 0; const t = ts(e.trial_until); return t > now() ? t : 0; };
  const plusNow = () => { const e = ent(); return paywall() && paid() && !!e && e.plan === "pro" && e.ai_included === false && !aiPending(); };
  const fileCapMB = () => cfg.limits[limitsPro() ? "pro" : "free"].fileMB;
  const mode = () => !paywall() ? "off" : !paid() ? "free" : P.mode === "signed" ? "signed" : P.mode === "unsigned-fallback" ? "unsigned-fallback" : "signed";

  /* The signed entitlement token Contract with the server */
  const b64u = s => { s = String(s || "").replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; const bin = atob(s), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; };
  const keyBytes = () => { try { const b = b64u(ENT_PUBKEY); return b.length === 32 ? b : null; } catch (e) { return null; } };
  const hasKey = () => !!keyBytes();
  let keyP = null;
  const cryptoKey = () => keyP || (keyP = crypto.subtle.importKey("raw", keyBytes(), {name: "Ed25519"}, false, ["verify"]));
  async function verifyToken(t, uid){
    if (!t || typeof t !== "object") return "shape";
    const {tier, exp, uid: tu, iat, sig} = t;
    if (typeof tier !== "string" || !/^[a-z]{1,16}$/.test(tier) || typeof tu !== "string" || !tu || tu.includes("|") || typeof sig !== "string" || !Number.isInteger(exp) || !Number.isInteger(iat)) return "shape";
    if (!hasKey()) return "nokey";
    if (!(window.crypto && crypto.subtle)) return "unsupported";
    let key; try { key = await cryptoKey(); } catch (e) { keyP = null; return "unsupported"; }
    let ok = false;
    try { ok = await crypto.subtle.verify("Ed25519", key, b64u(sig), new TextEncoder().encode(`studyboard-ent-v1|${tu}|${tier}|${exp}|${iat}`)); } catch (e) { ok = false; }
    if (!ok) return "forged";
    if (uid && tu !== uid) return "uid";
    if (exp - iat > 8 * 86400) return "toolong";
    bump(iat * 1000);
    if (now() > exp * 1000 + SKEW_MS) return "expired";
    return "ok";
  }
  // A theme pack's grant from the theme-pack function (20-packs.js), signed with the same key as the plan's token:
  // "ok" | "forged" | "shape" | "nokey" | "unsupported"
  async function verifyPack(g){
    if (!g || typeof g !== "object") return "shape";
    const {uid, id, sha, kind, exp, iat, sig} = g;
    if (typeof uid !== "string" || typeof id !== "string" || typeof sha !== "string" || typeof kind !== "string" || typeof sig !== "string" || !Number.isInteger(exp) || !Number.isInteger(iat) || [uid, id, sha, kind].some(x => x.includes("|"))) return "shape";
    if (!hasKey()) return "nokey";
    if (!(window.crypto && crypto.subtle)) return "unsupported";
    let key; try { key = await cryptoKey(); } catch (e) { keyP = null; return "unsupported"; }
    try { return await crypto.subtle.verify("Ed25519", key, b64u(sig), new TextEncoder().encode(`studyboard-pack-v1|${uid}|${id}|${sha}|${kind}|${exp}|${iat}`)) ? "ok" : "forged"; } catch (e) { return "forged"; }
  }
  async function loadCachedToken(){
    const c = read(K_TOK); if (!c || !c.tok) return;
    if (!hasKey() || !(window.crypto && crypto.subtle)) { write(K_TOK, null); return; }
    const uid = curUid();
    if (uid && c.tok.uid === uid && tokLive(c.tok)) P.pend = c.tok;
    const r = await verifyToken(c.tok, null);
    P.pend = null;
    if (r === "unsupported") { P.edBad = true; changed(); return; }
    if (r === "ok") { P.tok = c.tok; P.mode = "signed"; }
    else { P.tok = null; write(K_TOK, null); }
    changed();
  }

  /* Features */
  function can(feature){
    switch (feature) {
      case "insights": return !!cfg.features.insights && isPro();
      case "ai-credits": return !!cfg.features.ai_credits && isPro();
      case "sync-unlimited-devices": case "cloud-backups": case "big-groups": case "full-group-history": case "big-storage": return !paywall() || limitsPro();
      default: return isPro();
    }
  }

  /* Usage (estimated from this device's copy) */
  function usage(){
    let dataB = 0, fileB = 0;
    try { dataB = new Blob([JSON.stringify(toArrays())]).size; } catch (e) {}
    try { const seen = new Set(); Object.values(state.files || {}).forEach(f => (f && f.revs || []).forEach(r => { if (r && r.assetId && !/^local:/.test(r.assetId) && !seen.has(r.assetId)) { seen.add(r.assetId); fileB += Number(r.size) || 0; } })); } catch (e) {}
    return {dataMB: dataB / MB, fileMB: fileB / MB, dataBytes: dataB, fileBytes: fileB};
  }
  const lim = () => cfg.limits[!paywall() || limitsPro() ? "pro" : "free"];
  // the device limit applies as the server applies it (studyboard_limit): to the free plan and the free weeks of Pro, not to paid
  // Pro, a grant or a code (lite: unlimited devices)
  const devLimited = () => paywall() && !limitsPro() && !liteNow();
  function styleGrace(){
    if (P.sessionPro !== true || P.graceOff || !paywall()) return false;
    return !isPro();
  }
  function endStyleGrace(){ const was = styleGrace(); P.graceOff = true; return was; }
  const fmtMB = mb => mb === Infinity ? "Unlimited" : mb >= 1024 ? `${+(mb / 1024).toFixed(mb % 1024 ? 1 : 0)} GB` : mb >= 10 || mb === 0 ? `${Math.round(mb)} MB` : `${mb.toFixed(1)} MB`;

  /* Loading from Supabase (tolerates missing tables) */
  const missing = err => { const m = String(err && (err.message || err.code) || ""); return err && (err.code === "42P01" || err.code === "PGRST205" || err.code === "PGRST202" || /does not exist|Could not find the (table|function)|schema cache/i.test(m)); };
  let lastFire = "";
  const planKey = () => JSON.stringify([paywall(), isPro(), mode(), ent(), cfg.limits, cfg.prices, P.edBad, settled()]);
  // quiet: told at start-up, right after the first draw; when that draw already used this very plan (drawnKey), the page
  // isn't built a second time
  let drawnKey = null;
  function changed(quiet){
    const pro = isPro();
    const key = planKey();
    if (quiet && key !== drawnKey) quiet = false;
    if (pro && !P.wasPro && P.awaiting && paywall()) {
      P.awaiting = 0;
      setTimeout(() => { try { toast("Pro is on. Thank you for supporting Studyboard!"); if (dlg.open && dlg.querySelector(".plan-sheet")) proSheet(P.reason); } catch (e) {} }, 50);
    }
    P.wasPro = pro;
    const at = read(K_ATTR), e0 = ent();
    if (at && paywall() && paid() && at.uid === curUid() && !(e0 && (trialing(e0) || e0.source === "code" || e0.source === "promo"))) {
      write(K_ATTR, null);
      if (Date.now() - (at.t || 0) < 14 * 864e5) track("purchased", at.r);
    }
    if (key === lastFire) return;
    lastFire = key;
    try { applySkin(); } catch (e) {}
    fire("plan-changed", PLAN);
    if (!quiet) scheduleRender();
  }
  async function loadConfig(){
    if (!sb) return;
    try {
      const {data, error} = await sb.from("studyboard_config").select("key,value");
      if (error) { if (missing(error)) { P.tablesMissing = true; P.cfgRows = null; cfg = mergeCfg(null); write(K_CFG, null); } return; }
      const rows = {}; (data || []).forEach(r => { rows[r.key] = r.value; });
      P.cfgRows = rows; cfg = mergeCfg(rows); write(K_CFG, {rows, at: Date.now()});
      STORE.serverPaywall(rows.paywall === true);
    } catch (e) { }
  }
  async function loadRow(){
    if (!sb || !sbUser) return null;
    const uid = sbUser.id;
    try {
      let res = await sb.from("studyboard_entitlements").select("plan,pro_until,trial_until,source,will_renew,grant_until,grant_lifetime,grant_lite,promo_until,promo_lifetime,ai_included,external_id").eq("user_id", uid).maybeSingle();
      if (res.error && /ai_included/i.test(String(res.error.message || ""))) res = await sb.from("studyboard_entitlements").select("plan,pro_until,trial_until,source,will_renew,grant_until,grant_lifetime,grant_lite,promo_until,promo_lifetime").eq("user_id", uid).maybeSingle();
      if (res.error && /grant_lite/i.test(String(res.error.message || ""))) res = await sb.from("studyboard_entitlements").select("plan,pro_until,trial_until,source,will_renew,grant_until,grant_lifetime,promo_until,promo_lifetime").eq("user_id", uid).maybeSingle();
      if (res.error && /promo_|column/i.test(String(res.error.message || ""))) res = await sb.from("studyboard_entitlements").select("plan,pro_until,trial_until,source,will_renew,grant_until,grant_lifetime").eq("user_id", uid).maybeSingle();
      if (res.error && /grant_(until|lifetime)|column/i.test(String(res.error.message || ""))) res = await sb.from("studyboard_entitlements").select("plan,pro_until,trial_until,source,will_renew").eq("user_id", uid).maybeSingle();
      let {data, error} = res;
      if (data) {
        const e = Object.assign({}, data);
        // paid by card or in a store before (the yearly first-year price is for new subscribers): kept as yes or no, not the id
        e.paidBefore = !!e.external_id; delete e.external_id;
        if (e.grant_lifetime && !e.grant_lite) { e.plan = "lifetime"; e.source = "lifetime"; }
        else if (!e.grant_lite && e.grant_until && ts(e.grant_until) > now() && !entActive(e)) { e.plan = "pro"; e.pro_until = e.grant_until; e.source = "promo"; }
        const paidNow = e.plan === "lifetime" || (e.plan === "pro" && (!e.pro_until || ts(e.pro_until) > now()));
        const far = "9999-12-31T00:00:00Z";
        const liteEnd = e.grant_lite ? (e.grant_lifetime ? far : e.grant_until && ts(e.grant_until) > now() ? e.grant_until : "") : "";
        const monthEnd = e.promo_until && ts(e.promo_until) > now() ? e.promo_until : "";
        const promoEnd = [liteEnd, monthEnd, e.promo_lifetime ? far : ""].filter(Boolean).sort((a, b) => ts(b) - ts(a))[0] || "";
        if (!paidNow) e.lite = !!(liteEnd || monthEnd);
        if (!paidNow && promoEnd && !(ts(e.trial_until) > ts(promoEnd))) { e.trial_until = promoEnd; e.source = "code"; e.codeForever = !!e.promo_lifetime; }
        data = e;
      }
      if (error) { if (missing(error)) { P.tablesMissing = true; P.row = {uid, ent: null, at: Date.now()}; P.rowLive = true; write(K_ENT, P.row); } return false; }
      const was = JSON.stringify((P.row && P.row.uid === uid && P.row.ent) || null);
      P.row = {uid, ent: data || null, at: Date.now()}; P.rowLive = true; write(K_ENT, P.row);
      // A new or ended plan changes whether Studyboard AI Pro is included
      if (was !== JSON.stringify(data || null)) { try { if (typeof aiProRefresh === "function") aiProRefresh().then(j => { if (j) try { scheduleRender(); } catch(e) {} }); } catch(e) {} }
      return true;
    } catch (e) { return false; }
  }
  async function loadToken(){
    if (!sb || !sbUser) return false;
    if (!hasKey() || P.edBad) return false;
    const uid = sbUser.id;
    let res;
    const t0 = Date.now();
    // a failed request keeps a signed token that's still live; one that has run out is dropped (the free plan until a new one comes)
    const failed = () => { if (P.tok && !tokLive(P.tok)) { P.tok = null; write(K_TOK, null); } return P.mode === "signed"; };
    try { res = await sb.functions.invoke("entitlement-token", {body: {}}); }
    catch (e) { return failed(); }
    const {data, error} = res || {};
    learnServerTime(res && res.response, t0);
    if (error) {
      const st = error.context && error.context.status;
      if (st === 404 || /not found|FunctionsFetchError.*404/i.test(String(error.message || ""))) { P.noFn = true; failed(); return false; }
      return failed();
    }
    const r = await verifyToken(data, uid);
    if (r === "ok") { P.tok = data; P.mode = "signed"; P.noFn = false; write(K_TOK, {tok: data, at: Date.now()});
      // the server's signed word on the plan: without Pro, the Pro theme packs kept on this device go (20-packs.js)
      try { if (window.SBPACKS) SBPACKS.planChecked(uid, PRO_TIERS.includes(data.tier)); } catch (e) {}
      return true; }
    if (r === "unsupported") { P.edBad = true; return false; }
    P.tok = null; write(K_TOK, null); P.mode = "signed";
    return true;
  }
  async function loadEntitlement(){
    if (!sb || !sbUser) return;
    const signed = await loadToken();
    await loadRow();
    // With the signing key set, the plan comes from the signed token only: a token request that failed (or a function that isn't
    // there) never falls back to the unsigned row, so it's the free plan until a token comes. Only a browser that can't check an
    // Ed25519 signature at all (edBad), or a build with no key, goes by the row.
    if (!signed) {
      if (hasKey() && !P.edBad) { P.mode = "signed"; if (P.tok && !tokLive(P.tok)) P.tok = null; }
      else { P.mode = "unsigned-fallback"; P.tok = null; }
    }
  }
  const K_LIMITS = "studyboard:limitNotes";
  function limitNote(key, msg, opts){
    const o = opts || {};
    if (!paywall() || limitsPro()) return false;
    const uid = curUid() || "guest", seen = read(K_LIMITS) || {}, mine = seen[uid] || {};
    if (mine[key]) return false;
    mine[key] = Date.now(); seen[uid] = mine; write(K_LIMITS, seen);
    track("note", o.reason || msg);
    reviewQuiet(3);
    toast(msg, null, [{label: o.label || "See Pro", fn: o.fn || (() => proSheet(o.reason || ""))}, tellUsBtn(msg, "idea")]);
    return true;
  }
  /* Free runs: a free account gets a taste of some Pro tools, so it can try them for real. quiz (Quick Check, was Quiz Me) and teach (Teach It
     Back) use the student's own AI key, a few every two weeks; lecture is one recorded (or uploaded) lecture every two weeks;
     forecast is one exam's Exam Day Forecast a term. After the free weeks, the core tools for a course that's slipping keep a
     small allowance of their own: fix is Fix This Grade, once a month for each course (each: counted per course), and rubric
     is Rubric Check, once a month in all (any paper). A few more get a small taste: wbpic is Add a Picture on the whiteboard,
     two pictures a term; print is Print and PDF, one a term; present is Rehearse, FREE_PRESENTATIONS talks a term (each one set
     up in Rehearse takes one, and every Rehearse tool is open on it until it's due; see "One of each" below); link is Cards From a Link, one a term; pdfedit is the
     PDF editor on one PDF a term, and writing is the Writing Studio on one paper a term. A kind with keep is remembered in later
     terms too: the PDF stays editable for good, but only the file revision it was claimed on (and the editor's own saves of it);
     the paper's Pro tools end the day after the due date the server kept at the claim, and after that it opens to read and export.
     Picture cards and the other extras have none. The counts are kept in settings, so they sync to the account's other devices like
     the collection previews. A fortnight starts on a Monday (every other Monday from RUN_EPOCH, local time); a month is the
     calendar month; a term is January to May, June and July, or August to December, as the server counts them (termOf, and
     studyboard_run_period in supabase-free-runs-hardening.sql); "ever" never starts again. Pro and the free weeks have no count. How many of each comes from
     studyboard_config free_runs when the server sets it (cfg.freeRuns), else the n here.
     settings.freeRuns = {[kind]: {p: period key, n: used, ids: [what it was used on, once per use]}} */
  /* Rehearse on the free plan (owner decisions; 99-present.js has the rules, supabase-free-plan.sql the same numbers):
     FREE_PRESENTATIONS talks a term get every Rehearse tool and unlimited runs, until the day after the talk is due
     (REHEARSE_GRACE_DAYS), following a later due date by at most REHEARSE_EXTEND_MAX_DAYS past the one at the claim. On every
     other talk, timing, the slide plan, the Ready card and booking stay free while REHEARSE_FREE_BASICS is true (false locks
     the whole stage). A free talk's slides replaced by a deck that doesn't look like the same talk (REHEARSE_SAME_OVERLAP
     shingle overlap, REHEARSE_SAME_TITLES of slide titles, or the same title) are asked about, at most REHEARSE_SAME_TALK_YES
     times. */
  const FREE_PRESENTATIONS = 1;
  const REHEARSE_FREE_BASICS = true;
  const REHEARSE_GRACE_DAYS = 1, REHEARSE_EXTEND_MAX_DAYS = 14, REHEARSE_SAME_TALK_YES = 2, REHEARSE_SAME_OVERLAP = 0.2, REHEARSE_SAME_TITLES = 0.3;
  const RUN_RULES = {quiz: {n: 1, per: 14}, teach: {n: 1, per: "ever", each: true, how: "for each exam", thing: "exam", more: "unlimited checks on any topic"}, rubric: {n: 1, per: "month", how: "a month"}, lecture: {n: 2, per: "month", how: "a month"}, forecast: {n: 1, per: "term", reuse: true}, solve: {n: 2, per: 14}, mock: {n: 1, per: "term"},
    fix: {n: 1, per: "month", each: true, how: "a month for each course", reuse: 24}, wbpic: {n: 2, per: "term"}, print: {n: 1, per: "term"}, present: {n: FREE_PRESENTATIONS, per: "term", reuse: true, more: "Rehearse on every talk"},
    link: {n: 1, per: "term"}, pdfedit: {n: 1, per: "term", more: "editing on every PDF", reuse: true, keep: true},
    writing: {n: 1, per: "term", more: "the Writing Studio on every paper", reuse: true, keep: true},
    photo: {n: 3, per: "month", how: "a month"}, smart: {n: 1, per: "ever", how: ""},
    week: {n: 1, per: "month", how: "a month"}};
  const RUN_NAMES = {quiz: ["Quick Check", "check", "checks"], teach: ["Teach It Back", "check", "checks"], rubric: ["Rubric Check", "check", "checks"], lecture: ["Capture This Class", "class", "classes"], forecast: ["Exam Day Forecast", "forecast", "forecasts"], solve: ["Stuck?", "problem", "problems"], mock: ["Mock Exam", "mock exam", "mock exams"], fix: ["Fix This Grade", "use", "uses"], wbpic: ["Add a Picture", "picture", "pictures"], print: ["Print and PDF", "print", "prints"], present: ["Rehearse", "presentation", "presentations"], link: ["Cards From a Link", "link", "links"], pdfedit: ["Edit PDF", "PDF", "PDFs"], writing: ["Writing Studio", "paper", "papers"], photo: ["Photo to Note", "note", "notes"], smart: ["Tight on Time", "trial", "trials"], week: ["Fix My Week", "use", "uses"]};
  // how a count reads: "1 free Quick Check", "1 free captured class"
  const RUN_PHRASE = {quiz: ["Quick Check", "Quick Checks"], teach: ["Teach It Back check", "Teach It Back checks"], rubric: ["Rubric Check", "Rubric Checks"], lecture: ["captured class", "captured classes"], forecast: ["Exam Day Forecast", "Exam Day Forecasts"], solve: ["solved problem", "solved problems"], mock: ["Mock Exam", "Mock Exams"], fix: ["Fix This Grade", "Fix This Grade plans"], wbpic: ["whiteboard picture", "whiteboard pictures"], print: ["print", "prints"], present: ["presentation", "presentations"], link: ["set of cards from a link", "sets of cards from a link"], pdfedit: ["PDF to edit", "PDFs to edit"], writing: ["Writing Studio paper", "Writing Studio papers"], photo: ["photo note", "photo notes"], smart: ["Tight on Time trial", "Tight on Time trials"], week: ["Fix My Week", "Fix My Weeks"]};
  const runWords = (kind, n) => (RUN_PHRASE[kind] || ["run", "runs"])[n === 1 ? 0 : 1];
  const RUN_EPOCH = "2026-01-05";   // a Monday
  // a kind's rule, with the server's count when it sets one
  function ruleOf(kind){
    const r = RUN_RULES[kind]; if (!r) return null;
    const n = cfg.freeRuns && Number.isInteger(cfg.freeRuns[kind]) ? cfg.freeRuns[kind] : r.n;
    return Object.assign({}, r, {n});
  }
  // counted for each thing it's used on (a paper, a course), not in all
  const perThing = rule => !!rule && (rule.each === true || rule.per === "item");
  // The free plan's terms, the same as the server's (studyboard_run_period, studyboard_term_end): January 1 to May 31, June 1 to
  // July 31, August 1 to December 31, so a fall semester (late August to December) is one term. {from, ends: the next term's first day}
  function termOf(day){
    const y = Number(String(day).slice(0, 4)) || new Date().getFullYear(), m = Number(String(day).slice(5, 7)) || 1;
    return m <= 5 ? {from: `${y}-01-01`, ends: `${y}-06-01`} : m <= 7 ? {from: `${y}-06-01`, ends: `${y}-08-01`} : {from: `${y}-08-01`, ends: `${y + 1}-01-01`};
  }
  // the period now: {key, ends (the first day of the next one, ISO), how ("every two weeks" / "a term" / "a month for each course")}
  const perWords = n => n === 7 ? "a week" : n % 7 === 0 ? `every ${["", "", "two", "three", "four"][n / 7] || n / 7} weeks` : `every ${n} days`;
  function runPeriod(kind){
    const rule = RUN_RULES[kind] || {per: 14};
    if (rule.per === "item") return {key: "i", ends: "", how: rule.how || "for each one"};
    if (rule.per === "ever") return {key: "e", ends: "", how: rule.how || ""};
    // every period by the server's day (UTC), so the app and the server agree on which one it is
    const today = srvUtcToday();
    if (rule.per === "term") { const t = termOf(today); return {key: "t:" + t.from, ends: t.ends, how: rule.how || "a term"}; }
    if (rule.per === "month") {
      const y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7)) - 1, p2 = n => String(n).padStart(2, "0");
      return {key: "m:" + y + "-" + p2(m + 1), ends: (m === 11 ? y + 1 : y) + "-" + p2(m === 11 ? 1 : m + 2) + "-01", how: rule.how || "a month"};
    }
    // blocks of rule.per days from RUN_EPOCH, as the server counts them (studyboard_run_period)
    const utc = x => Date.UTC(Number(x.slice(0, 4)), Number(x.slice(5, 7)) - 1, Number(x.slice(8, 10)));
    const per = Math.max(1, rule.per), k = Math.floor(Math.round((utc(today) - utc(RUN_EPOCH)) / 864e5) / per);
    const day = n => new Date(utc(RUN_EPOCH) + n * 864e5).toISOString().slice(0, 10);
    return {key: "f:" + day(k * per), ends: day((k + 1) * per), how: perWords(per)};
  }
  /* The counts live on the server (supabase-free-runs.sql): a signed-in free account's free runs are taken there with takeRun,
     before the work starts, under the server's clock, and can't be changed from the app. SRV holds what the server last said, to
     show "1 Free" labels. Signed out there are none (sign in to use them: they go with the account). With no connection a free
     run can't be taken. Tests (runsLocal) count in the settings instead, the way the server does. */
  // the signed-in account and its Supabase client (tests can stand in a server: window.__sbRunsTest, test builds only)
  let RT = null;
  const U = () => RT ? RT.user : sbUser, C = () => RT ? RT.client : sb;
  // (o.guest: signed out as on a real build, a guest with no server count, for the guest paths)
  if (window.__SB_TEST) window.__sbRunsTest = (client, user, o) => { RT = client || (o && o.guest) ? {client, user: client ? user : null, guest: !!(o && o.guest)} : null; SRV.uid = ""; SRV.kinds = null; };
  // takes: the id of the last use taken of each kind (studyboard_take_run's "take"), which a give-back names
  const SRV = {uid: "", kinds: null, at: 0, busy: null, takes: {}};
  // the server answered {"pro": true} where the signed token says free: not believed; the plan is checked again (once a minute at most)
  let pmAt = 0;
  function proMismatch(){ if (Date.now() - pmAt < 60000) return; pmAt = Date.now(); try { refresh(); } catch (e) {} }
  // tests only: a test build (PRO_ENFORCED false, the paywall forced on with "studyboard:paywall-test") or window.__SB_TEST, signed out.
  // A real build has PRO_ENFORCED true, so this is never on there
  const runsLocal = () => !U() && !(RT && RT.guest) && (!!window.__SB_TEST || !STORE.enforcedByApp);
  // The server's last answer is kept on the device for this account, so a claimed exam, paper or PDF still shows as claimed when the
  // app starts offline or before the server answers. Only for showing: takeRun always asks the server
  const K_RUNS = "studyboard:runsSeen";
  function keepRuns(){ try { if (SRV.uid && SRV.kinds) localStorage.setItem(K_RUNS, JSON.stringify({uid: SRV.uid, kinds: SRV.kinds})); } catch (e) {} }
  function seenRuns(){
    if (SRV.kinds || !U() || RT) return;
    try { const c = JSON.parse(localStorage.getItem(K_RUNS) || "null"); if (c && c.uid === U().id && c.kinds && typeof c.kinds === "object") { SRV.uid = c.uid; SRV.kinds = c.kinds; SRV.at = 0; } } catch (e) {}
  }
  const srvLive = () => { seenRuns(); return !!(U() && SRV.kinds && SRV.uid === U().id); };
  function loadRuns(force){
    if (!U() || !C() || !paywall() || isPro() || inPreview()) return Promise.resolve();
    if (!force && SRV.uid === U().id && Date.now() - SRV.at < 5 * 60000) return Promise.resolve();
    if (SRV.busy) return SRV.busy;
    const uid = U().id;
    SRV.busy = (async () => {
      try {
        const t0 = Date.now();
        const {data, error} = await C().rpc("studyboard_free_runs");
        if (!error && data && typeof data === "object" && typeof data.now === "string") learnSkew(Date.parse(data.now), t0);
        // {"pro": true} for an account the signed token says is free isn't believed: it's an error (nothing changes here), and the
        // plan is checked again
        if (!error && data && data.pro === true) { proMismatch(); return; }
        if (!error && data && typeof data === "object" && data.kinds && typeof data.kinds === "object" && U() && U().id === uid) {
          const was = JSON.stringify(SRV.kinds); SRV.uid = uid; SRV.kinds = data.kinds; SRV.at = Date.now(); keepRuns();
          if (was !== JSON.stringify(data.kinds)) setTimeout(() => { try { render(); } catch (e) {} }, 0);
        }
      } catch (e) {} finally { SRV.busy = null; }
    })();
    return SRV.busy;
  }
  const srvKind = kind => srvLive() && SRV.kinds[kind] && typeof SRV.kinds[kind] === "object" ? SRV.kinds[kind] : null;
  const srvItems = k => Array.isArray(k && k.items) ? k.items.map(String) : [];
  // when this period's first one of a kind was taken (ms, the server's clock): the start of a trial. 0: none, or not known yet
  const runSince = kind => { const k = srvKind(kind), t = k && k.since ? Date.parse(k.since) : 0; return t > 0 ? t : 0; };
  // tests only: the record in settings (see above)
  function runRec(kind){
    const all = state && state.settings && state.settings.freeRuns, r = all && typeof all === "object" ? all[kind] : null, p = runPeriod(kind);
    // keep: what a kind with keep (a PDF, a paper) was ever used on, carried into later periods: it stays open for good
    const keep = r && typeof r === "object" && Array.isArray(r.keep) ? r.keep : [];
    // claims: what each claim is bound to, as the server keeps it ({[item]: {due, rev}}), carried along like keep
    const claims = r && typeof r === "object" && r.claims && typeof r.claims === "object" ? r.claims : {};
    return r && typeof r === "object" && r.p === p.key ? Object.assign({p: r.p, n: Number(r.n) || 0, ids: Array.isArray(r.ids) ? r.ids : [], keep, claims}, r.back ? {back: 1} : {}) : {p: p.key, n: 0, ids: [], keep, claims};
  }
  function saveRun(kind, rec){
    const all = Object.assign({}, state.settings && typeof state.settings.freeRuns === "object" ? state.settings.freeRuns : {});
    delete all.wk; Object.keys(RUN_RULES).forEach(k => { if (typeof all[k] === "number") delete all[k]; });   // the old weekly shape
    all[kind] = rec; state.settings = Object.assign({}, state.settings, {freeRuns: all}); saveSettings();
  }
  // how many free runs of this kind are left in this period (Infinity when nothing's locked). A kind counted for each thing (a
  // course) says how many are left for that one (id); with no id, how many a new one would have. It only says what to show:
  // takeRun decides. Signed out: 0 (they need an account); before the server has answered: the full allowance.
  function runsLeft(kind, id){
    if (!paywall() || isPro()) return Infinity;
    const rule = ruleOf(kind); if (!rule) return 0;
    if (!U() && !runsLocal()) return 0;
    const k = srvKind(kind);
    if (k) {
      const n = Number.isInteger(k.n) ? k.n : rule.n;
      if (perThing(rule)) { if (id == null || id === "") return n; const x = String(id); return Math.max(0, n - srvItems(k).filter(i => i === x).length); }
      return Math.max(0, n - (Number(k.used) || 0));
    }
    if (U()) { loadRuns(); return rule.n; }
    if (perThing(rule)) { if (id == null || id === "") return rule.n; const x = String(id); return Math.max(0, rule.n - runRec(kind).ids.filter(i => i === x).length); }
    return Math.max(0, rule.n - runRec(kind).n);
  }
  // when the next free run comes: "Mon, Dec 14", "next term", or "" for a free use for good ("ever": it doesn't come back)
  function runsBack(kind){
    const r = RUN_RULES[kind] || {}, k = srvKind(kind), ends = k && typeof k.ends === "string" && /^\d{4}-\d{2}-\d{2}$/.test(k.ends) ? k.ends : runPeriod(kind).ends;
    return ends ? new Date(ends + "T00:00:00").toLocaleDateString(undefined, {weekday: "short", month: "short", day: "numeric"}) : r.per === "item" || r.per === "ever" ? "" : "next term";
  }
  // whether this period's free run of this kind was spent on this thing (e.g. the exam whose forecast it unlocked)
  // (for a kind with keep, in any period: the PDF or paper stays open for good; the server lists those as kept)
  const runUsedOn = (kind, id) => {
    if (!id) return false; const x = String(id), k = srvKind(kind);
    if (k) return srvItems(k).includes(x) || (Array.isArray(k.kept) && k.kept.map(String).includes(x));
    if (!runsLocal()) return false; const r = runRec(kind); return r.ids.includes(x) || !!((RUN_RULES[kind] || {}).keep && r.keep.includes(x));
  };
  /* What a claim is bound to (supabase-free-runs-hardening.sql). The term's free exam ("forecast") and paper ("writing") keep the
     due date the server clamped at the claim (no earlier than yesterday, no later than the term's last day): the unlock ends
     UNLOCK_GRACE_DAYS after it, by the server's date (srvToday), whatever the task says later. The free PDF ("pdfedit") keeps the
     file revision (asset id) it was claimed on. */
  const DATED = {forecast: true, writing: true}, UNLOCK_GRACE_DAYS = 1;
  const isDay = d => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d);
  const plusDays = (d, n) => { const x = new Date(d + "T00:00:00"); x.setDate(x.getDate() + n); return iso(x); };
  // this thing's claim for a kind that reopens: {item, due, rev} as the server keeps it; {} for one it keeps nothing more about (a
  // server from before the hardening); null for none
  function claimOf(kind, id){
    if (!id || !runUsedOn(kind, id)) return null;
    const x = String(id), k = srvKind(kind);
    if (k) { const cs = Array.isArray(k.claims) ? k.claims.filter(c => c && String(c.item) === x) : []; return cs.length ? cs[cs.length - 1] : {}; }
    const c = runRec(kind).claims[x]; return c && typeof c === "object" ? c : {};
  }
  // the last day the free exam's or paper's unlock is open (its kept due date and the day of grace); "" when none is kept
  const claimEnd = (kind, id) => { const c = claimOf(kind, id); return c && isDay(c.due) ? plusDays(c.due, UNLOCK_GRACE_DAYS) : ""; };
  // the unlock on this claimed exam or paper is still open
  function claimOpen(kind, id){
    const c = claimOf(kind, id); if (!c) return false;
    if (isDay(c.due)) return srvUtcToday() <= plusDays(c.due, UNLOCK_GRACE_DAYS);
    // a claim with no date kept (a server from before the hardening): the task's own date, as before
    const t = state.tasks[id]; return !(t && t.due && t.due < srvToday());
  }
  // the date a new claim is kept with, as the server clamps it (tests count in settings the same way)
  const clampDue = d => { const today = srvUtcToday(), last = plusDays(termOf(today).ends, -1), y = plusDays(today, -1); return d < y ? y : d > last ? last : d; };
  /* Edit PDF's free PDF, for this file at this revision (rev: the asset id of the version open): "open" when it's the revision it
     was claimed on (or the editor's own save of it); "other" when the file was claimed on another revision (a new version uploaded
     since needs Pro, or next term's free PDF); "" when the file isn't the free one. A claim from before revisions were kept is
     bound to the revision it's next opened on. */
  const pdfBound = new Set();
  function pdfFree(fid, rev){
    const c = claimOf("pdfedit", fid); if (!c) return "";
    if (!c.rev) {
      const k = srvKind("pdfedit");
      if (rev && k && Array.isArray(k.claims) && !pdfBound.has(fid)) { pdfBound.add(fid); takeRun("pdfedit", fid, {quiet: true, rev}).catch(() => {}); }
      return "open";
    }
    return !rev || c.rev === rev ? "open" : "other";
  }
  // the editor saved the free PDF's revision prev as rev: the claim moves along with it
  function pdfMoved(fid, prev, rev){
    if (!paywall() || isPro() || !fid || !rev || !prev || prev === rev) return Promise.resolve(false);
    const c = claimOf("pdfedit", fid); if (!c || (c.rev && c.rev !== prev)) return Promise.resolve(false);
    // shown at once (the editor reopens on the new version straight away); the server's answer follows
    const k = srvKind("pdfedit"), mine = k && Array.isArray(k.claims) ? k.claims.filter(x => x && String(x.item) === String(fid)).pop() : null;
    if (mine) mine.rev = rev;
    return takeRun("pdfedit", fid, {quiet: true, rev, prev}).catch(() => false);
  }
  // a new version uploaded to the free PDF: say that free editing stays with the version it was claimed on
  function pdfNewVersionNote(fid){
    if (!paywall() || isPro() || !claimOf("pdfedit", fid)) return;
    setTimeout(() => toast("Free editing stays with the version of this PDF you chose. The new version needs Pro, or next term's free PDF.", null, {label: "See Pro", fn: () => proSheet("Edit every PDF, and every version of it, with Studyboard Pro.")}), 900);
  }
  // asks for this task's due date (the free exam or paper needs one before it can be claimed) and saves it on the task.
  // Resolves the date, or "" when none was given
  async function askDue(id){
    const t = state.tasks[id]; if (!t) return "";
    if (isDay(t.due)) return t.due;
    const w = SLOT_WORD[slotOf(t)] || "item";
    for (let i = 0; i < 3; i++) {
      const v = await askBox({title: "When Is It Due?", text: `Add this ${w}'s due date first. The free plan's Pro tools on it last until the day after it's due.`, input: {label: "Due date", type: "date", value: ""}, yes: "Save Date", no: "Not Now"});
      if (v == null || v === false) return "";
      const d = String(v).trim();
      if (!isDay(d)) { toast("Choose a date."); continue; }
      if (d < srvToday()) { toast("Choose today or a later date."); continue; }
      const cur = state.tasks[id]; if (!cur) return "";
      applyChanges([{kind: "task", id, after: Object.assign(clone(cur), {due: d})}], `Due date set: ${cur.title}`);
      return d;
    }
    return "";
  }
  const signInFor = kind => { toast(`Sign in to use your free ${runWords(kind, 1)}. Free uses go with your account.`, null, {label: "Sign In", fn: () => { try { sbAsk(); } catch (e) {} }}); };
  /* How a free count reads, everywhere: on a button, in a sheet's note, and in the toast after one is used. One format, a tag in
     Title Case like the buttons it sits on, and a sentence as a sentence:
       "1 Free"                          nothing to say about when more come (a free use for good, or one for each paper)
       "1 Free · Next One Mon, Nov 23"   it comes back on a date (every two weeks)
       "1 Free This Term" / "This Month" the term or the calendar month is the unit
     A kind shared by everything it's used on says so (a Rubric Check: "Shared by All Papers").
     o.n: the count (else runsLeft(kind, o.id)); o.as: "badge" (the default, as above), "short" (just "2 Free", for a tag too
     small for more, with the badge in its label), "line" (a sentence for a sheet: "2 free photo
     notes left. More on Tue, Dec 1."), "used" (the toast after one is used: the line, or with none left "That was your free Rubric
     Check. The next one comes Tue, Dec 1."). "" on Pro and the free weeks (nothing is counted). */
  const RUN_SHARED = {rubric: "shared by all papers"}, RUN_SHARED_TAG = {rubric: "Shared by All Papers"};
  // Signed out on the free plan (no account, so no free uses yet: taking one asks them to sign in)
  const signedOut = () => paywall() && !isPro() && !U() && !runsLocal() && !(RT && RT.guest);
  // What to show as left: runsLeft, except that signed out it's the plan's allowance, not 0. A free use they haven't had isn't
  // "used": the button keeps its free tag, and tapping it reaches takeRun, which asks them to sign in
  function shownLeft(kind, id){
    const n = runsLeft(kind, id);
    if (n === 0 && signedOut()) { const rule = ruleOf(kind); return rule && Number(rule.n) > 0 ? Number(rule.n) : 0; }
    return n;
  }
  function freeLabel(kind, o){
    o = o || {};
    const rule = ruleOf(kind); if (!rule) return "";
    const n = o.n != null ? Number(o.n) : shownLeft(kind, o.id); if (!Number.isFinite(n)) return "";
    const per = rule.per, back = runsBack(kind), dated = (per === "month" || typeof per === "number") && !!back;
    const shared = RUN_SHARED[kind] || "", w = k => runWords(kind, k);
    if (o.as === "short") return `${n} Free`;
    if (!o.as || o.as === "badge") {
      const when = per === "term" ? " This Term" : per === "month" ? " This Month" : dated ? ` · Next ${n === 1 ? "One" : "Ones"} ${back.replace(/ /g, "\u00a0")}` : "";
      return `${n} Free${when}${shared ? (dated && per !== "month" ? " · " : ", ") + RUN_SHARED_TAG[kind] : ""}`;
    }
    const tail = per === "term" ? " this term." : dated ? `. More on ${back}.` : ".";
    const whose = perThing(rule) ? ` for this ${rule.thing || (per === "item" ? "paper" : "course")}` : shared ? `, ${shared}` : "";
    if (o.as === "used" && n <= 0) {
      const next = per === "term" ? " The next one comes next term." : dated ? ` The next one comes ${back}.` : "";
      return `That was your free ${w(1)}${per === "term" ? " for this term" : perThing(rule) ? whose : ""}.${next}`;
    }
    return n > 0 ? `${n} free ${w(n)} left${whose}${tail}` : `No free ${w(2)} left${whose}${tail}`;
  }
  // the toast after a free use: what's left, in freeLabel's words (takeRun says it itself unless quiet; a quiet caller says it
  // with freeUsed once the work has started well)
  function sayLeft(kind, left){
    const name = RUN_NAMES[kind][0];
    setTimeout(() => toast(freeLabel(kind, {as: "used", n: left}), null, {label: "See Pro", fn: () => proSheet(`${name} is unlimited with Studyboard Pro.`)}), 600);
  }
  function freeUsed(kind, id){
    if (!paywall() || isPro() || !RUN_RULES[kind]) return;
    sayLeft(kind, runsLeft(kind, perThing(ruleOf(kind)) ? id : undefined));
  }
  // Take one free run of this kind (on id: the course, exam or PDF, where it matters), before the work starts. Resolves true when
  // the work may go ahead: Pro, or a free run was taken (or this thing already had one, for a kind that reopens). Resolves false,
  // having said why (sign in, no connection, none left: the Pro sheet with why), when it may not. o: {quiet, why, due, rev, prev}:
  // due: the exam's or paper's due date ("forecast" and "writing": the task's own, else it's asked for first); rev: the PDF's
  // revision ("pdfedit"); prev: the revision the editor saved it from
  const ENDED = kind => `The free plan's Pro tools on this ${SLOT_WORD[kind] || "item"} ended the day after it was due. It's still here to read and export.`;
  /* A free AI use counts only once its answer can be used, so an answer that can't be (a photo it can't read, no questions back,
     an answer that isn't the right shape) costs nothing. So that can't be repeated on purpose for free (the AI's own words back,
     again and again), the app keeps how many came back unusable this period, as the Starter AI server does (FAIL_PAUSE): the first
     FREE_FAILS cost nothing, and the next counts as the free use. Any use that counts starts it again. Only what the AI sent back
     is counted, never a connection or AI error, a cancel, or Starter AI (whose server already counts these) */
  const FREE_FAILS = 2, FAILS_KEY = "studyboard:freeFails";
  const failsAll = () => { try { const o = JSON.parse(localStorage.getItem(FAILS_KEY) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } };
  const failsPut = o => { try { localStorage.setItem(FAILS_KEY, JSON.stringify(o)); } catch (e) {} };
  const failWho = () => { try { const u = U(); return (u && u.id) || "local"; } catch (e) { return "local"; } };
  const failKey = (kind, id) => { const rule = ruleOf(kind); return [failWho(), kind, runPeriod(kind).key, perThing(rule) && id ? String(id).slice(0, 200) : ""].join("|"); };
  function failsClear(kind){
    const all = failsAll(), pre = failWho() + "|" + kind + "|"; let ch = false;
    Object.keys(all).forEach(k => { if (k.startsWith(pre)) { delete all[k]; ch = true; } });
    if (ch) failsPut(all);
  }
  async function freeFail(kind, id, o){
    o = o || {};
    if (!paywall() || paid() || !ruleOf(kind)) return false;
    try { if (o.tool && typeof aiStarterTakes === "function" && aiStarterTakes(o.tool)) return false; } catch (e) {}
    const all = failsAll(), k = failKey(kind, id), n = (Number(all[k]) || 0) + 1;
    // this period's only: an older period's are dropped as it goes
    const cur = runPeriod(kind).key; Object.keys(all).forEach(x => { const p = x.split("|"); if (p[1] === kind && p[2] !== cur) delete all[x]; });
    if (n <= FREE_FAILS) { all[k] = n; failsPut(all); return false; }
    failsPut(all);
    const ok = await takeRun(kind, id, {quiet: true, why: o.why});
    if (ok) toast(`That's ${n === FREE_FAILS + 1 ? "the third answer in a row" : "another answer"} that couldn't be used, so this one counted as your free ${runWords(kind, 1)}. Try a clearer photo or question next time.`, null, null, {error: true});
    return ok;
  }
  async function takeRun(kind, id, o){
    const ok = await takeRun0(kind, id, o);
    if (ok) failsClear(kind);
    return ok;
  }
  async function takeRun0(kind, id, o){
    o = o || {};
    // only a verified plan (the signed token or the server's row) skips the server; the quick "was Pro last time" hint doesn't
    if (!paywall() || paid()) return true;
    const rule = ruleOf(kind); if (!rule) return false;
    const item = id == null ? "" : String(id).slice(0, 200);
    const dated = !!DATED[kind] && !!item, rev = kind === "pdfedit" && o.rev ? String(o.rev).slice(0, 200) : "", prev = rev && o.prev ? String(o.prev).slice(0, 200) : "";
    // a new free exam or paper needs a due date: the task's, else asked for now
    let due = "";
    if (dated && !runUsedOn(kind, item)) {
      due = isDay(o.due) ? o.due : state.tasks[item] && isDay(state.tasks[item].due) ? state.tasks[item].due : await askDue(item);
      if (!due) return false;
    }
    if (runsLocal()) {
      const r0 = runRec(kind), c0 = item ? r0.claims[item] : null;
      if (rule.reuse && item && (r0.ids.includes(item) || (rule.keep && r0.keep.includes(item)))) {
        if (dated && !claimOpen(kind, item)) { toast(ENDED(kind)); return false; }
        if (!(kind === "pdfedit" && rev && c0 && c0.rev && c0.rev !== rev && c0.rev !== prev)) {
          if (kind === "pdfedit" && rev && (!c0 || !c0.rev || c0.rev === prev)) { r0.claims = Object.assign({}, r0.claims, {[item]: Object.assign({}, c0 || {}, {rev})}); saveRun(kind, r0); }
          return true;
        }
      }
      if (!(runsLeft(kind, perThing(rule) ? item : undefined) > 0)) { runsGone(kind, o.why); return false; }
      const r = runRec(kind); r.n += 1; if (item) r.ids = r.ids.concat([item]).slice(perThing(rule) ? -400 : -20);
      if (rule.keep && item) r.keep = r.keep.concat([item]).slice(-200); else if (!r.keep.length) delete r.keep;
      if (item && (dated || rev)) r.claims = Object.assign({}, r.claims, {[item]: dated ? {due: clampDue(due)} : {rev}});
      saveRun(kind, r);
      if (!o.quiet) sayLeft(kind, runsLeft(kind, perThing(rule) ? item : undefined));
      return true;
    }
    if (!U() || !C()) { signInFor(kind); return false; }
    if (navigator.onLine === false) { toast(`Connect to the internet to use your free ${runWords(kind, 1)}.`); return false; }
    let r = null;
    const args = Object.assign({p_kind: kind, p_item: item}, due ? {p_due: due} : {}, rev ? {p_rev: rev} : {}, prev ? {p_prev: prev} : {});
    try {
      let {data, error} = await C().rpc("studyboard_take_run", args);
      // a server from before supabase-free-runs-hardening.sql has only the two-argument function
      if (error && missing(error) && Object.keys(args).length > 2) ({data, error} = await C().rpc("studyboard_take_run", {p_kind: kind, p_item: item}));
      if (error) throw error; r = data;
    } catch (e) { r = null; }
    if (!r || typeof r !== "object") { toast(`Couldn't reach Studyboard to use your free ${runWords(kind, 1)}. Check your connection and try again.`); return false; }
    if (r.ok && r.pro) {
      // the server says Pro. With the signing key set, only the signed token says so: a server yes for an account the token says is
      // free is an error here (not a free pass), and the plan is checked again
      if (hasKey() && !P.edBad) { proMismatch(); toast(`Couldn't check your plan to use your free ${runWords(kind, 1)}. Try again in a moment.`); return false; }
      refresh(); return true;
    }
    if (!r.ok) {
      if (r.why === "signin") signInFor(kind);
      else if (r.why === "none") { await loadRuns(true); runsGone(kind, o.why); }
      else if (r.why === "due") toast(`Add a due date to this ${SLOT_WORD[kind] || "item"} first.`);
      else if (r.why === "ended") { toast(ENDED(kind)); loadRuns(true); }
      else toast("That can't be used on the free plan.");
      return false;
    }
    if (Number.isInteger(r.take)) SRV.takes[kind] = r.take;
    const k = srvKind(kind);
    if (k && !r.reused) { k.used = (Number(k.used) || 0) + 1; if (item) k.items = srvItems(k).concat([item]); if (!k.since) k.since = new Date(srvNow()).toISOString(); }
    if (k && item && (isDay(r.due) || r.rev)) {
      const cs = Array.isArray(k.claims) ? k.claims.filter(c => !(c && String(c.item) === item)) : [];
      const was = Array.isArray(k.claims) ? k.claims.filter(c => c && String(c.item) === item).pop() : null;
      k.claims = cs.concat([Object.assign({}, was || {}, {item}, isDay(r.due) ? {due: r.due} : {}, r.rev ? {rev: r.rev} : {})]);
    }
    keepRuns(); loadRuns(true);
    if (!o.quiet && !r.reused) sayLeft(kind, Number.isInteger(r.left) ? r.left : runsLeft(kind, perThing(rule) ? item : undefined));
    return true;
  }
  /* Give the last one back, for the kinds whose work no server takes part in, so only the app knows it failed (GIVE_BACK): a
     recording thrown away in its first two minutes or a capture that couldn't be saved (lecture), a whiteboard picture that
     couldn't be stored (wbpic), a free talk deleted before any run of it counted (present). The server gives back only the take
     named (the last one taken here), within 10 minutes, once a period. The AI-powered kinds are given back by the AI Worker when
     its own job fails (studyboard_refund_run_for, service role only), never from here. */
  const GIVE_BACK = {lecture: true, wbpic: true, present: true};
  async function refundRun(kind){
    if (!paywall() || isPro() || !RUN_RULES[kind] || !GIVE_BACK[kind]) return false;
    if (runsLocal()) { const r = runRec(kind); if (!r.n || r.back) return false; r.n -= 1; r.ids = r.ids.slice(0, -1); r.back = 1; saveRun(kind, r); return true; }
    if (!U() || !C()) return false;
    const take = SRV.takes[kind];
    try {
      let {data, error} = await C().rpc("studyboard_refund_run", Number.isInteger(take) ? {p_kind: kind, p_take: take} : {p_kind: kind});
      if (error && missing(error) && Number.isInteger(take)) ({data, error} = await C().rpc("studyboard_refund_run", {p_kind: kind}));
      if (!error && data === true) { delete SRV.takes[kind]; await loadRuns(true); return true; }
    } catch (e) {}
    return false;
  }
  // the free allowance, in words: "1 free Quiz Me session every two weeks", "1 free Rubric Check a month"
  // the free plan's allowance as a table cell, from the same rule (and the server's count): "1 Forecast a Term", "1 PDF a Term",
  // "1 Use a Month for Each Course"; "—" for none (the Free and Pro table, so it can't fall out of step with what's counted)
  function runsCell(kind){
    const r = ruleOf(kind); if (!r) return "";
    if (!r.n) return "—";
    if (kind === "smart") return "A 2-Week Trial";
    const cap = t => String(t).replace(/(^|[\s-])([a-z])/g, (m, a, b) => a + b.toUpperCase()), w = cap(RUN_NAMES[kind] ? RUN_NAMES[kind][r.n === 1 ? 1 : 2] : runWords(kind, r.n));
    const per = typeof r.per === "number" && r.per % 7 === 0 ? (r.per === 7 ? "a Week" : `Every ${r.per / 7} Weeks`) : r.per === "month" ? (r.each ? "a Month for Each Course" : "a Month") : r.per === "term" ? "a Term" : r.per === "ever" ? (r.each ? "for Each Exam" : "in All") : r.per === "item" ? "per Paper" : `Every ${r.per} Days`;
    return `${r.n} ${w} ${per}`;
  }
  // a kind's name, for a table row ("Quiz Me", "Photo to Note")
  const runName = kind => (RUN_NAMES[kind] || [""])[0];
  function runsRule(kind){ const r = ruleOf(kind); return r ? `${r.n} free ${runWords(kind, r.n)} ${runPeriod(kind).how}`.trim() : ""; }
  // the Pro sheet when this period's free runs are used
  function runsGone(kind, why){
    // signed out, nothing was used: they need an account for their free uses, not Pro
    if (signedOut()) { signInFor(kind); return; }
    const rule = RUN_RULES[kind] || {};
    // signed out: there's nothing used, there are none yet (free uses go with an account), so say how to get them
    if (!U() && !runsLocal() && (ruleOf(kind) || {}).n > 0) { signInFor(kind); return; }
    const used = rule.thing ? `You've used your free ${runWords(kind, 1)} for this ${rule.thing}.` : rule.per === "item" ? `You've used this paper's free ${runWords(kind, 1)} (the free plan has ${runsRule(kind)}).` : rule.each ? `You've used this month's free ${runWords(kind, 1)} for this course (the free plan has ${runsRule(kind)}).` : rule.n === 1 && rule.per === "term" ? `You've used this term's free ${runWords(kind, 1)}.` : rule.n === 1 && rule.per === "month" ? `You've used this month's free ${runWords(kind, 1)}.` : `You've used your ${runsRule(kind)}.`;
    const next = rule.per === "item" || rule.per === "ever" ? "Get" : rule.each ? `The next one for this course comes on ${runsBack(kind)}, or get` : rule.per === "term" ? "The next one comes next term, or get" : `The next one comes on ${runsBack(kind)}, or get`;
    reviewQuiet(3);
    const msg = `${used} ${next} ${rule.more || "unlimited " + runWords(kind, 2)} with Pro. ${why || ""}`.trim();
    // The full Pro sheet once a week per feature: a student who taps the feature again in that week (a new paper, say) gets a short
    // note with See Pro instead of the same sheet again. Each tap is still answered; only the repeat sheet goes (studyboard:goneAt).
    let at = {}; try { at = JSON.parse(localStorage.getItem("studyboard:goneAt") || "{}") || {}; } catch (e) { at = {}; }
    const key = kind + ":" + String(why || "").slice(0, 40);
    if (at[key] && Date.now() - at[key] < 7 * 864e5) { toast(`${used} ${runName(kind) || "This"} is unlimited with Pro.`, null, {label: "See Pro", fn: () => proSheet(msg)}); return; }
    at[key] = Date.now(); try { localStorage.setItem("studyboard:goneAt", JSON.stringify(at)); } catch (e) {}
    proSheet(msg);
  }
  /* "One of each": each term a free student's first exam, first paper and first FREE_PRESENTATIONS presentations are unlocked for
     every Pro tool attached to them, until the day after their due date. The student picks which one ("Try Free on This Exam"), and it is taken like any other free use,
     on the server, against the thing's id, with its due date (asked for first when it has none), which the server clamps and keeps:
     the window ends by that date and the server's clock (claimOpen), so renaming or re-dating the task doesn't move it.
     The three slots ride on the kinds the server already counts once a term against an item:
       exam  -> "forecast" (one exam a term; an exam whose Exam Day Forecast was opened free this term is that exam)
       paper -> "writing"  (one paper a term; Pro tools for it until the day after it's due, then the Writing Studio opens it to
                            read and export only: freeEnded)
       talk  -> "present"  (FREE_PRESENTATIONS a term: Rehearse claims it when a talk's first run that counts is saved,
                            against the talk's task id, or the presentation's own id when it has no task; its window and
                            binding are SBPRESENT's, so freeOn asks it, and it isn't unlocked by hand: canUnlock is false)
     Every lock on an exam, paper or presentation tool asks unlocked(taskId) first; the count-based tastes (Quick Check, Teach It
     Back, Mock Exam, Rubric Check, Stuck?) keep their own counts on everything else. supabase-free-plan.sql has the
     server side (written, not applied). */
  const SLOT_WORD = {forecast: "exam", writing: "paper", present: "presentation"};
  const cap1w = s => s.charAt(0).toUpperCase() + s.slice(1);
  // which slot a task takes: "forecast" (an exam or quiz), "present" (a presentation), "writing" (a paper or other graded work), or ""
  function slotOf(t){
    if (typeof t === "string") t = state.tasks[t];
    if (!t || t.prepFor || t.breakdownOf || t.type === "Study") return "";
    if (typeof MILESTONE === "function" && MILESTONE(t.type)) return "forecast";
    try { if (window.SBPRESENT && SBPRESENT.isTalk && SBPRESENT.isTalk(t)) return "present"; } catch (e) {}
    // a paper: what the Writing Studio works on (not a problem set or worksheet)
    try { if (window.SBWRITE && SBWRITE.eligible) return SBWRITE.eligible(t) ? "writing" : ""; } catch (e) {}
    if (["Assignment", "Project", "Lab", "Other"].includes(t.type)) return "writing";
    return "";
  }
  const slotWord = t => SLOT_WORD[slotOf(t)] || "item";
  // the free unlock is on this task now: claimed on it, and not past the due date the server kept at the claim and its day of grace
  // (by the server's clock: renaming or re-dating the task, or turning the device's clock, doesn't move it)
  function freeOn(id){
    const t = id && state.tasks[id], k = slotOf(t); if (!k) return false;
    if (k === "present") { try { return !!(window.SBPRESENT && SBPRESENT.freeTask && SBPRESENT.freeTask(id)); } catch (e) { return false; } }
    try { return claimOpen(k, id); } catch (e) { return false; }
  }
  // the paper (or exam) was this term's free one, and its window has ended: it opens to read and export, with no new Pro work
  function freeEnded(id){
    const t = id && state.tasks[id], k = slotOf(t); if (!t || !DATED[k] || !paywall() || isPro()) return false;
    try { return !!claimOf(k, id) && !claimOpen(k, id); } catch (e) { return false; }
  }
  // every Pro tool is open on this task: Pro (or the paywall off), or the free plan's unlock is on it
  function unlocked(id){
    if (!paywall() || isPro()) return true;
    return freeOn(id);
  }
  // this term's free one of its kind is still there to put on this task
  function canUnlock(id){
    const t = id && state.tasks[id], k = slotOf(t);
    if (!k || k === "present" || !paywall() || isPro() || freeOn(id) || t.status === "done" || (t.due && t.due < srvToday())) return false;
    // already claimed, and its window over: not again
    if (DATED[k] && claimOf(k, id)) return false;
    return runsLeft(k) > 0;
  }
  const dayWords = d => new Date(d + "T00:00:00").toLocaleDateString(undefined, {month: "short", day: "numeric"});
  // the date the free unlock runs to, as it's shown: the claim's kept due date (once claimed), else what a claim now would keep
  // (the task's due date as the server clamps it). The day of grace after it isn't promised, only allowed
  const untilOf = t => {
    const c = t && t.id ? claimOf(slotOf(t), t.id) : null;
    if (c && isDay(c.due)) return dayWords(c.due);
    return t && isDay(t.due) ? dayWords(clampDue(t.due)) : "its due date";
  };
  // "This exam is unlocked: Pro tools free until Dec 14" (free plan, on the unlocked one only)
  // a free talk's window ends on its own day (SBPRESENT.free.windowEnd: the due date at the claim plus the grace days, following a
  // later due date only so far), not on the task's due date
  function talkUntil(id){
    try {
      const F = window.SBPRESENT && SBPRESENT.free, c = F && F.claims ? F.claims().find(x => x && x.taskId === id) : null, end = F && c && F.windowEnd ? F.windowEnd(c) : "";
      if (end) return dayWords(end);
      if (c) return "the end of term";
    } catch (e) {}
    return untilOf(state.tasks[id]);
  }
  function unlockLine(id){
    if (!paywall() || isPro() || !freeOn(id)) return "";
    return `This ${slotWord(id)} is unlocked: Pro tools free until ${slotOf(id) === "present" ? talkUntil(id) : untilOf(state.tasks[id])}`;
  }
  // the one button of a locked look: "Try Free on This Exam" while this term's free one is there, else "Unlock with Pro"
  const unlockLabel = id => canUnlock(id) ? `Try Free on This ${cap1w(slotWord(id))}` : "Unlock with Pro";
  // put this term's free one on this task (asked first: it's one a term). Resolves true once every Pro tool is open on it
  async function unlock(id, o){
    o = o || {};
    let t = id && state.tasks[id]; const k = slotOf(t); if (!t || !k) { proSheet(o.why || ""); return false; }
    if (unlocked(id)) return true;
    const w = SLOT_WORD[k], nm = [courseOf(t.courseId) ? courseLabel(courseOf(t.courseId)) : "", t.title].filter(Boolean).join(" ");
    if (!canUnlock(id)) { if (freeEnded(id)) toast(ENDED(k)); else slotGone(k, o.why); return false; }
    // an exam or paper with no due date can't be the free one: its date first (the unlock lasts until the day after it)
    if (DATED[k] && !isDay(t.due)) { if (!(await askDue(id))) return false; t = state.tasks[id]; if (!t) return false; }
    const a = o.ask === false ? true : await askBox({title: `Try Pro Free on This ${cap1w(w)}?`,
      text: `The free plan unlocks ${slotCount(k)} a term for every Pro tool. Use ${(ruleOf(k) || {}).n > 1 ? "one" : "it"} on ${nm}? Its Pro tools stay free until ${untilOf(t)}. Steps that use AI work as they do on the free plan now.`, yes: "Unlock It", alt: "See Pro", no: "Not Now"});
    if (a === "alt") { proSheet(o.why || ""); return false; }
    if (a !== true) return false;
    if (!(await takeRun(k, id, {quiet: true, why: o.why}))) return false;
    toast(`This ${w} is unlocked: Pro tools free until ${untilOf(t)}.`, null, {label: "See Pro", fn: () => proSheet(`Every ${w} unlocked, all term, with Studyboard Pro.`)});
    fire("unlocked", id);
    try { scheduleRender(); } catch (e) {}
    return true;
  }
  // "one exam", "2 presentations": how many of a slot the free plan unlocks a term
  function slotCount(k){ const n = (ruleOf(k) || {}).n || 1, w = SLOT_WORD[k] || "item"; return n === 1 ? `one ${w}` : `${n} ${w}s`; }
  // this term's free one is used: the Pro sheet, saying on what
  function slotGone(k, why){
    const w = SLOT_WORD[k] || "item", on = (() => { try { const k2 = srvKind(k), ids = k2 ? srvItems(k2) : runsLocal() ? runRec(k).ids : []; const t = state.tasks[ids[ids.length - 1]]; return t ? t.title : ""; } catch (e) { return ""; } })();
    const n = (ruleOf(k) || {}).n || 1;
    proSheet(`${n > 1 ? `You've used your ${slotCount(k)} free this term` : `You've used this term's free ${w}${on ? ` on ${on}` : ""}`}. With Pro, every ${w} gets every Pro tool. ${why || ""}`.trim());
  }
  function redeemSheet(){
    if (!sbUser) { toast("Sign in first, then redeem your code."); if (typeof sbAsk === "function") sbAsk(); return; }
    openSheet(`<form class="sheet" id="promoForm">${head("Redeem a Code")}<div class="sheet-body">
      <p style="margin:0">Got a Studyboard code? Type it here and Pro's themes and features turn on for your account.</p>
      <label class="f">Code<input type="text" id="promoCode" maxlength="60" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="SB-XXXX-XXXX-XXXX" required></label>
      <p class="mini" id="promoMsg" aria-live="polite" style="margin:0">Studyboard AI Pro isn't included, and storage stays at the free amount. One-month codes also unlock unlimited devices and Pro groups.</p>
    </div><div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="submit" class="btn primary" id="promoGo">Redeem</button></div></form>`);
    const f = $("#promoForm"), inp = $("#promoCode"), msg = $("#promoMsg"), go = $("#promoGo");
    setTimeout(() => inp.focus(), 50);
    f.addEventListener("submit", async e => {
      e.preventDefault();
      const code = inp.value.trim(); if (!code) return;
      go.disabled = true; msg.textContent = "Checking…";
      let r = null;
      try { const {data, error} = await sb.rpc("studyboard_redeem_code", {p_code: code}); r = error ? {error: /could not find|does not exist/i.test(error.message || "") ? "missing" : "network"} : data; } catch (err) { r = {error: "network"}; }
      go.disabled = false;
      const ERR = {invalid: "That code doesn't work. Check it and try again.", expired: "That code has expired.", used_up: "That code has already been used.", already: "You've already used this code.", own_code: "That's one of your own friend codes. Send it to a friend instead!",
        slow_down: "Too many tries. Wait a while, then try again.", sign_in: "Sign in first, then redeem your code.", missing: "Codes aren't set up on this Studyboard server yet.", network: "Couldn't check the code. Check your connection and try again."};
      if (!r || !r.ok) { msg.textContent = ERR[r && r.error] || ERR.invalid; inp.select(); return; }
      dlg.close();
      try { await refreshNow(true); } catch (err) {}
      toast(r.kind === "forever" ? "Pro is on for good. Enjoy!" : `Pro is on until ${dateStr(r.until)}. Enjoy!`);
      setTimeout(() => proSheet(), 400);
    });
  }
  async function refresh(){
    if (P.loading || inPreview()) return;
    P.loading = true;
    try { await loadConfig(); if (paywall() && sbUser) { await loadEntitlement(); P.entDone = true; } } finally { P.loading = false; P.lastLoad = Date.now(); }
    if (paywall() && sbUser && !isPro()) loadRuns(true);
    if (P.sessionPro == null && paywall() && sbUser && P.entDone) P.sessionPro = paid();
    changed();
    ageCheck();
    welcomeNotes();
    freeWeeksTry();
    btsSoon();
    oldNoteSeen();
  }
  /* The "Pro Is Working Again" note is gone, but a browser can still run an older copy of the app once, from its offline cache,
     the first time it opens after an update, and that copy still had the note. It skipped anyone marked as having seen it, so
     everyone signed in here is marked (the same key and shape the old copy read). Not needed after November 2026, when the
     old copy stopped showing it anyway */
  function oldNoteSeen(){
    const uid = curUid(); if (!uid) return;
    const k = "studyboard:proFixNote", seen = read(k) || {};
    if (!seen[uid]) { seen[uid] = Date.now(); write(k, seen); }
  }
  /* When the two free weeks start (prices.trialStart in studyboard_config; supabase-plans.sql plans_trial_start):
       "setup": once the account has a course and three real deadlines (tasks with a due date that aren't Study sessions, the
                measure in POSITIONING.md), so the weeks are spent on the student's own work;
       anything else: when the email address is confirmed, as before.
     With "setup" the server still decides, from what has synced (studyboard_begin_free_weeks): the app asks once its own copy is
     set up, and again a little later if the server hasn't caught up. An account the server keeps saying no to (an email address
     that had its weeks before, say) is asked for a few times, then left alone, and stops being told the weeks are coming. */
  const K_FW = "studyboard:freeWeeksAsk", FW_NEED = 3, FW_GAPS = [0, 20e3, 60e3, 180e3, 600e3, 1800e3];
  const fw = {busy: false, tries: 0, at: 0, uid: ""};
  const fwSetup = () => cfg.prices.trialStart === "setup";
  function fwCount(){
    let c = 0, t = 0;
    try { c = Object.keys(state.courses || {}).length; for (const k in state.tasks || {}) { const x = state.tasks[k]; if (x && x.due && x.type !== "Study") t++; } } catch (e) {}
    return {course: c > 0, deadlines: Math.min(t, FW_NEED), need: FW_NEED, done: c > 0 && t >= FW_NEED};
  }
  // the signed-in account and its Supabase client (tests can stand in a server: window.__sbFreeWeeksTest, test builds only)
  let FWT = null;
  if (window.__SB_TEST) window.__sbFreeWeeksTest = (client, user) => { FWT = client ? {client, user} : null; fw.uid = ""; };
  const fwUser = () => FWT ? FWT.user : sbUser, fwClient = () => FWT ? FWT.client : sb;
  const fwGaveUp = () => { const u = fwUser(), o = read(K_FW) || {}; return !!(u && o[u.id]); };
  // Not started yet, and still to come: null, or how far set-up is ({course, deadlines, need, done})
  function freeWeeksWait(){
    if (!paywall() || !fwSetup() || !fwUser() || inPreview() || (window.SBGUEST && SBGUEST.is()) || (!FWT && (!P.entDone || P.edBad))) return null;
    const e = ent(); if (paid() || (e && (e.trial_until || e.paidBefore || e.source === "stripe"))) return null;
    return fwGaveUp() ? null : fwCount();
  }
  // the Pro sheet's line while the free weeks are still to come ("" otherwise)
  function fwLine(){ const w = freeWeeksWait(); return w ? `Your two free weeks of Pro start once a course and ${w.need} deadlines are in${w.course ? ` (${w.deadlines} of ${w.need} deadlines so far)` : ""}, so you try Pro on your own work. No card needed.` : ""; }
  async function freeWeeksTry(){
    const w = freeWeeksWait(); if (!w || !w.done || fw.busy || !fwClient() || navigator.onLine === false) return;
    const uid = fwUser().id; if (fw.uid !== uid) { fw.uid = uid; fw.tries = 0; fw.at = 0; }
    if (fw.tries >= FW_GAPS.length || Date.now() - fw.at < FW_GAPS[fw.tries]) return;
    fw.busy = true; fw.tries++; fw.at = Date.now();
    try {
      const {data, error} = await fwClient().rpc("studyboard_begin_free_weeks");
      if (error) { if (missing(error)) fw.tries = FW_GAPS.length; return; }
      if (data) { fw.busy = false; await refresh(); return; }
      // the server said no every time: stop asking, and stop saying the weeks are coming
      if (fw.tries >= FW_GAPS.length && fwUser() && fwUser().id === uid) { const o = read(K_FW) || {}; o[uid] = Date.now(); write(K_FW, o); changed(); }
    } catch (e) {} finally { fw.busy = false; }
  }
  const K_WELCOME = "studyboard:welcomeWeek";
  let welcomeRetry = 0;
  function welcomeWeek(){ const e = ent(); return e && e.source === "welcome" && e.trial_until && paywall() && ts(e.trial_until) > now() ? {until: e.trial_until, date: dateStr(e.trial_until)} : null; }
  function welcomeSaid(){ const uid = curUid(); if (!uid) return; const seen = read(K_WELCOME) || {}, mine = seen[uid] || {}; if (!mine.start) { mine.start = Date.now(); seen[uid] = mine; write(K_WELCOME, seen); } }
  function welcomePop(until){
    if (typeof qodPop !== "function") return;
    qodPop(`<div class="qod-eyebrow">A Welcome Gift</div><h2 id="qodT">${fwSetup() ? "You're Set Up!" : "Welcome to Studyboard!"}</h2>
      <p class="qod-q" style="font-size:1.05rem">${fwSetup() ? "Your courses and deadlines are in, so your two free weeks of Pro start now." : "Your first two weeks of Pro are on us."}</p>
      <p class="mini">Every Pro theme and feature is yours until ${esc(dateStr(until))}${typeof aiTasteAhead === "function" && aiTasteAhead() && typeof aiProGet === "function" && (aiProGet() || {}).tier === "trial" ? ", with some Studyboard AI Pro every day" : ""}. No card needed, and nothing you make goes away when the two weeks end.</p>
      ${welcomeDealHtml()}
      <div class="qod-foot">${welcomeDeal() ? `<button type="button" class="btn" data-qod-close data-act="plan-open" data-pick="yearly" data-reason="${esc(welcomeWhy())}">See the Welcome Price</button>` : `<button type="button" class="btn" data-qod-close data-act="plan-open">See What's Included</button>`}<button type="button" class="btn primary" data-qod-close>Let's Go</button></div>`, "reward qod-plain");
  }
  /* The welcome price, on the welcome popup and in the notes near the end of the free weeks: the yearly plan's first year at the
     lower price for locking it in before the free weeks end. Its reasons, all true of the checkout: the lowest price there is (and
     what that is a month, beside the monthly plan), nothing to pay until the free weeks end, and nothing at all if it's cancelled
     before then. Only on the website checkout (yearlyIntro is null in the store apps), and only with prices.welcomeIntro on. */
  const welcomeDeal = () => { const yi = yearlyIntro(); return yi && yi.kind === "welcome" ? yi : null; };
  const welcomeWhy = () => { const yi = welcomeDeal(); return yi ? `Your welcome price: Pro Yearly is ${yi.price} for your first year if you lock it in by ${yi.until}.${yi.chargeOn ? ` Nothing to pay until ${yi.chargeOn}.` : ""}` : ""; };
  function welcomeDealHtml(){
    const yi = welcomeDeal(); if (!yi) return "";
    const px = prx(), y = price(yi.price), m = price(px.monthly), perMo = y ? priceLike(yi.price, y / 12) : "";
    return `<div class="wl-deal"><span class="wl-deal-tag">Welcome Price</span><span><b>Your first year of Pro for <s>${esc(yi.regular)}</s> ${esc(yi.price)}</b>${perMo && m && y / 12 < m ? `, about ${esc(perMo)} a month against ${esc(px.monthly)} paid monthly` : ""}. It's yours if you lock it in before your free weeks end on ${esc(yi.until)}.${yi.chargeOn ? ` <b>Nothing to pay until ${esc(yi.chargeOn)}</b>, and nothing at all if you cancel before then.` : ""}</span></div>`;
  }
  /* The free weeks, stretched once through an exam (supabase-plans.sql studyboard_extend_free_weeks_for_exam). In the last 2 days
     of the free weeks, or up to 3 days after them, an account with an Exam due within prices.examStretchDays (10 unless set; 0 is
     off) of their end asks the server, which finds the exam in what has synced and decides. Asked only when this device knows of
     such an exam, and at most every 10 minutes, so it costs nothing for everyone else. The exam is remembered with the welcome
     notes (K_WELCOME), so the notes after it name it. */
  const STRETCH_GAP = 10 * 60e3, xt = {busy: false, at: 0, uid: ""};
  const stretchDays = () => { const n = cfg.prices.examStretchDays; return n == null ? 10 : Math.max(0, Math.min(14, Math.round(+n) || 0)); };
  const examName = t => { const c = t && typeof courseOf === "function" ? courseOf(t.courseId) : null; return t ? [c ? c.code || c.name || "" : "", t.title || "Exam"].filter(Boolean).join(" ") : ""; };
  // the soonest open exam this device knows of that the stretch could cover (the server has the last word)
  function stretchExam(endAt){
    const days = stretchDays(); if (!days || typeof todayISO !== "function" || typeof addDays !== "function") return null;
    const end = new Date(endAt), endDay = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, "0")}-${String(end.getDate()).padStart(2, "0")}`;
    const from = [todayISO(), addDays(endDay, -1)].sort()[1], to = addDays(endDay, days);
    let best = null;
    try { for (const k in state.tasks || {}) { const t = state.tasks[k]; if (!t || t.type !== "Exam" || t.status === "done" || t.prepFor || !/^\d{4}-\d\d-\d\d$/.test(t.due || "") || t.due < from || t.due > to) continue; if (!best || t.due < best.due) best = t; } } catch (e) {}
    return best;
  }
  function stretchDue(e, mine){
    if (!e || e.source !== "welcome" || !e.trial_until || paid() || mine.exam || inPreview() || !fwClient() || navigator.onLine === false) return false;
    const uid = curUid(); if (xt.uid !== uid) { xt.uid = uid; xt.at = 0; }
    const left = ts(e.trial_until) - now();
    if (left > 2 * 864e5 || left < -3 * 864e5 || xt.busy || Date.now() - xt.at < STRETCH_GAP) return false;
    return !!stretchExam(ts(e.trial_until));
  }
  // true when the server stretched them (the notes then run again, for the new end)
  async function stretchTry(uid){
    xt.busy = true; xt.at = Date.now();
    try {
      const {data, error} = await fwClient().rpc("studyboard_extend_free_weeks_for_exam");
      if (error) { if (missing(error)) xt.at = Infinity; return false; }
      if (!data || !data.until || curUid() !== uid) return false;
      const t = (state.tasks || {})[data.exam], seen = read(K_WELCOME) || {}, mine = seen[uid] || {};
      mine.exam = {id: data.exam || "", day: String(data.day || ""), name: examName(t)};
      // the last-day note and the end popup belong to the new end now
      delete mine.lastDay; delete mine.lock3; delete mine.end; mine.start = mine.start || Date.now();
      // an exam on the free weeks' own last day stretches them by hours: this note says it all, so no last-day note as well
      if (ts(data.until) - now() <= 864e5) mine.lastDay = Date.now();
      seen[uid] = mine; write(K_WELCOME, seen);
      track("shown", "exam-stretch");
      xt.busy = false; await refresh();
      const day = mine.exam.day ? new Date(mine.exam.day + "T12:00:00").toLocaleDateString(undefined, {weekday: "short", month: "short", day: "numeric"}) : "";
      setTimeout(() => toast(`${mine.exam.name || "Your exam"}${day ? ` is on ${day}` : " is coming up"}, so your free Pro now lasts through it. Exam Prep, Mock Exams and the Exam Day Forecast are yours until then. Good luck!`), 1200);
      return true;
    } catch (e) { return false; } finally { xt.busy = false; }
  }
  // the exam this account's free weeks were stretched for, as this device saw it ("" otherwise)
  const stretchedFor = () => { const uid = curUid(), m = uid && (read(K_WELCOME) || {})[uid]; return m && m.exam ? m.exam.name || "your exam" : ""; };
  if (window.__SB_TEST) window.__sbStretch = {exam: endAt => stretchExam(endAt), stretchedFor: () => stretchedFor(), reset: () => { xt.at = 0; xt.busy = false; }};
  function welcomeNotes(){
    const e = ent(), uid = curUid();
    if (!e || !uid || e.source !== "welcome" || !e.trial_until || !paywall()) return;
    const seen = read(K_WELCOME) || {}, mine = seen[uid] || {};
    // an exam just after the free weeks end: ask for the stretch first, then say whatever is right for the end that results
    if (stretchDue(e, mine)) { stretchTry(uid).then(got => { if (!got) welcomeNotes(); }); return; }
    const save = k => { mine[k] = Date.now(); seen[uid] = mine; write(K_WELCOME, seen); };
    const endAt = ts(e.trial_until);
    if (endAt > now() && endAt - now() <= 864e5 && !mine.lastDay) {
      save("lastDay"); if (!mine.start) save("start"); reviewQuiet(3);
      const deal = welcomeDeal(), day = iso(new Date(endAt)) === todayISO() ? "today" : "tomorrow";   // (they end at the time of day they began)
      if (mine.exam) setTimeout(() => toast(`Your free Pro ends ${day}, after ${mine.exam.name || "your exam"}. Everything you made stays, and the planner stays free. Good luck!`, null, {label: "See Plans", fn: () => proSheet(`Your free Pro ends ${day}. Keep Pro with any plan below, or carry on with Free.`)}), 1500);
      else setTimeout(() => toast(deal ? `Your two free weeks of Pro end ${day}, and so does your welcome price: ${deal.price} for your first year of Pro. Everything you made stays, and the planner stays free.` : `Your two free weeks of Pro end ${day}. Everything you made stays, and the planner stays free. Pro themes go back to a plain theme.`, null, deal ? {label: "See the Welcome Price", fn: () => { P.pick = "yearly"; proSheet(welcomeWhy()); }} : {label: "See Plans", fn: () => proSheet(`Your two free weeks of Pro end ${day}. Keep Pro with any plan below, or carry on with Free.`)}), 1500);
    } else if (endAt > now() && mine.start && !mine.lock3 && endAt - now() <= 4 * 864e5 && endAt - now() > 49 * 3600e3 && welcomeDeal() && welcomeDeal().chargeOn && now() - (Number(localStorage.getItem("studyboard:proShownAt")) || 0) > 864e5 && (!window.SBPACE || SBPACE.take("offer:welcome"))) {
      // the welcome price, once more while it can still be locked in with nothing to pay yet (the checkout needs 48 hours)
      save("lock3"); const deal = welcomeDeal(), days = Math.floor((endAt - now()) / 864e5);
      setTimeout(() => toast(`${days} days left on your welcome price: ${deal.price} for your first year of Pro. Lock it in now and there's nothing to pay until ${deal.chargeOn}.`, null, {label: "See the Welcome Price", fn: () => { P.pick = "yearly"; proSheet(welcomeWhy()); }}), 1500);
    } else if (endAt > now() && !mine.start) {
      if (window.SBOB && SBOB.pending()) { clearTimeout(welcomeRetry); welcomeRetry = setTimeout(welcomeNotes, 4000); return; }
      save("start");
      setTimeout(() => { if (window.SBOB && SBOB.pending()) { delete mine.start; seen[uid] = mine; write(K_WELCOME, seen); return; } welcomePop(e.trial_until); }, 1200);
    } else if (endAt <= now() && now() - endAt < 30 * 864e5 && !paid() && !mine.end) {
      save("end");
      reviewQuiet(7);
      // the free weeks are over: the popup (with the back-to-school price in it during a window, so that offer doesn't show as well)
      if (typeof qodPop === "function" && !inPreview()) { endTries = 0; setTimeout(trialEndPop, 1500); return; }
      setTimeout(() => toast("Your two free weeks of Pro have ended. Everything you made is still here, and the planner stays free.", null, {label: "See Plans", fn: () => proSheet("Your two free weeks of Pro have ended. Keep Pro with any plan below, or carry on with Free.")}), 1200);
    }
  }
  /* The free weeks have ended. One popup: that they were on Pro (and Studyboard AI Pro, when they had its taste), how much more AI
     Pro gives each week, the AI levels card with Studyboard AI Pro marked as theirs, what goes back to Pro (gently) and that
     everything they made stays. In a back-to-school window or a code's offer, the discount too (and that offer's own popup is
     marked seen). Kept short so it reads in a glance. Two ways on: Pro, or without Pro, and then (devAiPop) the free AI on this computer, 16GB or 8GB, whichever it can run (not on
     phones, nor where one is already there), or no AI. The on-device AI isn't offered before this (aiTasteAhead in 01-ai.js). */
  let endTries = 0;
  function trialEndPop(){
    if (!paywall() || paid() || !sbUser) return;
    let exam = false; try { exam = !!(window.SBEXAM && SBEXAM.current && SBEXAM.current()); } catch (e) {}
    const busy = exam || dlg.open || document.querySelector("dialog[open]") || document.getElementById("qod") || (window.SBOB && SBOB.pending());
    if (busy) { if (++endTries <= 40) setTimeout(trialEndPop, 20000); return; }
    const yi = yearlyIntro(), key = btsKey();
    if (yi && key) { state.settings = Object.assign({}, state.settings, {btsSeen: key}); saveSettings(); }
    let tasted = false; try { tasted = !!(typeof aiProGet === "function" && (aiProGet() || {}).tasted); } catch (e) {}
    // the on-device AI this computer can run: the 16GB one when it fits, else the 8GB one (none on phones)
    let w = null; try { if (typeof aiReadyWhich === "function") { aiReadyWhich.again = aiReadyWhich.end = true; try { w = aiReadyWhich(); } finally { aiReadyWhich.again = aiReadyWhich.end = false; } } } catch (e) {}
    const gb = w ? (w.kind === "e4b" ? "16GB" : "8GB") : "";
    const x = typeof AI_PRO_X === "number" ? AI_PRO_X : 40;
    const why = yi ? (yi.kind === "code" ? `Just for you: Pro Yearly is ${yi.price} for your first year, until ${yi.until}.` : `Back to school: Pro Yearly is ${yi.price} for your first year, until ${yi.until}.`) : "Your two free weeks of Pro have ended. Keep Pro with any plan below.";
    track("shown", "trial-end");
    // the free weeks' end is said whatever the pacing, but it counts as the day's suggestion (99-pro-pace.js), so nothing else sells Pro today
    try { if (window.SBPACE) SBPACE.seen("trial-end"); } catch (e) {}
    const mo = route() === "store" ? "" : prx().monthly || "";
    // Kept short on purpose: one message (what they had), one picture (how the AIs compare), what Pro brings in a glance, that
    // nothing is lost, and one choice. The full list is one tap away in the Pro sheet.
    const I = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
    const perks = [
      ["Best flashcards and quizzes", I('<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/>')],
      ["Lecture transcripts", I('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>')],
      ["Exam Day Forecast", I('<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>')],
      ["Autopilot study plans", I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')],
      ["Google and Outlook sync", I('<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v3M16 3v3"/>')],
      ["Animated themes", I('<circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2a10 10 0 0 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4A5.6 5.6 0 0 0 22 9.8C22 5.5 17.5 2 12 2z"/>')]];
    // the two kinds of AI in plain words (aiLevels, 01-ai.js): no accuracy figures
    const lv = typeof aiLevels === "function" ? aiLevels() : [];
    const bars = lv.length ? `<div class="te-bars" role="group" aria-label="The two kinds of AI">${lv.map(l => `<div class="te-bar te-bar-plain${l.id === "pro" ? " pro" : ""}"><span class="te-bar-n"><span class="te-name">${esc(l.name)}</span>${l.id === "pro" && tasted ? `<i class="te-used">You used this</i>` : ""}</span><span class="te-bar-w">${esc(l.where)}</span></div>`).join("")}</div>` : "";
    // what they tried while it was free (the Getting Started card's Pro list, 97-getting-started.js); the AI is in the lead already
    let tried = []; try { tried = (window.SBGS && SBGS.tried ? SBGS.tried() : []).filter(x => !(tasted && x === "Studyboard AI Pro")); } catch (e) {}
    const triedLine = tried.length ? `<p class="te-tried">In your free weeks you used ${esc(tried.length > 1 ? tried.slice(0, -1).join(", ") + " and " + tried[tried.length - 1] : tried[0])}. ${tried.length > 1 ? "They're" : "It's"} part of Pro.</p>` : "";
    qodPop(`<div class="qod-eyebrow">Your Free Weeks</div><h2 id="qodT">Your Free Weeks of Pro Have Ended</h2>
      <p class="te-lead">${tasted ? `You've been using <b>Studyboard AI Pro</b>. With Pro, you get <b class="te-x">about ${x}x as much</b> every week.` : `Pro includes <b class="te-x">Studyboard AI Pro</b>, AI on any device with nothing to set up.`}</p>
      ${bars}
      <ul class="te-perks" aria-label="With Pro">${perks.map(([t, ic]) => `<li>${ic}<span>${esc(t)}</span></li>`).join("")}</ul>
      ${yi ? `<div class="te-deal"><span class="te-deal-tag">${introName(yi)}</span><span><s>${esc(yi.regular)}</s> <b>${esc(yi.price)}</b> your first year, until ${esc(yi.until)}</span></div>` : ""}
      ${triedLine}
      <p class="te-keep-line"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Everything you made stays, and your planner stays free.</p>
      <div class="qod-foot te-foot"><button type="button" class="btn" data-qod-close data-te="none"><b>Continue Without Pro</b></button><button type="button" class="btn te-pro-btn" data-qod-close data-te="pro"><b>Get Pro</b><span>${mo ? (yi ? `${esc(yi.price)} first year, or ${esc(mo)}/month` : `${esc(mo)}/month or ${esc(prx().yearly)}/year`) : yi ? `${esc(yi.price)} your first year` : "Studyboard AI Pro, on any device"}</span></button></div>`, "reward te-pop qod-plain");
    const pop = document.getElementById("qod"); if (!pop) return;
    // the popup itself takes the focus (not its first button, which would look picked)
    try { const q = pop.querySelector(".qod"); q.tabIndex = -1; q.focus({preventScroll: true}); q.scrollTop = 0; } catch (e) {}
    pop.addEventListener("click", ev => {
      const b = ev.target.closest && ev.target.closest("[data-te]"); if (!b) return;
      const t = b.dataset.te; track("trial-end", t);
      if (t === "pro") { setTimeout(() => { P.pick = "yearly"; proSheet(why); }, 280); return; }
      // without Pro: the free AI on this computer, when it can run one and doesn't have one yet (not on phones)
      if (w) setTimeout(() => devAiPop(w, gb), 320); else { try { devLs.set(AI_READY_ASKED, "no"); } catch (e) {} }
    });
  }
  // Then: the free AI that runs on this computer (16GB when it fits, else 8GB), or no AI. Started inside the tap (Chrome only starts
  // its model's download from one); asked once either way, so the first AI button doesn't ask again.
  function devAiPop(w, gb){
    qodPop(`<div class="qod-eyebrow">Free AI</div><h2 id="qodT">Want Free AI on This Computer?</h2>
      <p class="te-lead">It runs right on this computer: free, private, and it works offline.</p>
      <div class="te-dev"><div class="te-dev-top"><b>Studyboard AI Free ${esc(gb)}</b></div>
        <span class="mini">${w.gb ? `A one-time download of about ${esc(w.gb)} GB, in the background (best on Wi-Fi).` : "Your browser downloads it once, in the background."} Makes flashcards and quizzes, and answers questions about your classes.</span></div>
      <div class="qod-foot te-foot"><button type="button" class="btn" data-qod-close data-te2="none"><b>Continue Without AI</b><span>Turn it on any time in Settings</span></button><button type="button" class="btn primary" data-qod-close data-te2="dev"><b>Download It</b><span>${w.gb ? `Free, about ${esc(String(w.gb))} GB` : "Free, on this computer"}</span></button></div>`, "reward te-pop te-pop2 qod-plain");
    const pop = document.getElementById("qod"); if (!pop) return;
    try { const q = pop.querySelector(".qod"); q.tabIndex = -1; q.focus({preventScroll: true}); } catch (e) {}
    pop.addEventListener("click", ev => {
      const b = ev.target.closest && ev.target.closest("[data-te2]"); if (!b) return;
      const t = b.dataset.te2; track("trial-end-ai", t);
      try { devLs.set(AI_READY_ASKED, t === "dev" ? "1" : "no"); } catch (e) {}
      if (t === "dev") { try { aiReadyStart(w); toast(`Studyboard AI Free ${gb} is downloading in the background. Keep going, nothing waits on it.`); } catch (e) {} }
    });
  }
  /* Back to school popup: during a window (yearlyIntro), once per window per account, for a signed-in account without Pro of
     any kind (not paying, not in the free weeks: someone whose free weeks end in a window sees it right after them, in place of
     the "free weeks have ended" note). Never over a sheet, the Focus timer, onboarding or Exam Mode, and not within a day of a
     Pro sheet. "Not Now" ends it for that window; settings.btsSeen (the window's end date) syncs, so other devices don't ask. */
  // one popup per offer: the window (its end date), or the free month that ended (code:its end)
  const btsKey = () => { const yi = yearlyIntro(); return !yi ? "" : yi.kind === "code" ? "code:" + yi.codeKey : (introWindow() || {}).end || ""; };
  const btsSeen = () => { const k = btsKey(); return !!k && !!state.settings && state.settings.btsSeen === k; };
  let btsTimer = 0, btsTries = 0;
  function btsSoon(){ clearTimeout(btsTimer); btsTries = 0; btsTimer = setTimeout(btsTry, 2500); }
  function btsTry(){
    const yi = yearlyIntro(), key = btsKey();
    if (!yi || !key || !paywall() || !sbUser || (sbUser && sbUser.is_anonymous) || inPreview() || btsSeen() || typeof qodPop !== "function") return;
    // with Pro: never for a paying subscriber. On free Pro that outlasts the window, the lock-in version now (charged when the free
    // Pro ends); on free Pro that ends inside the window, nothing yet: it shows once that free Pro is over (welcomeNotes steps aside)
    // (someone on a free month from a code doesn't get the lock-in: their own offer comes when the month ends)
    const onCode = (() => { const e = ent(); return !!e && ts(e.promo_until) > now(); })();
    const lock = paid() && onFreePro() && !onCode && yi.kind === "school" && !!yi.freeEnd && yi.freeEnd > yi.windowEnd;
    if (paid() && !lock) return;
    // on free Pro (a campus card's month, the free weeks), not straight after the gift: the lock-in only in the window's last 7 days
    if (lock && yi.windowEnd - Date.now() > 7 * 864e5) return;
    if (Date.now() - (Number(localStorage.getItem("studyboard:proShownAt")) || 0) < 864e5) return;
    let exam = false; try { exam = !!(window.SBEXAM && SBEXAM.current && SBEXAM.current()); } catch (e) {}
    if (exam) return;
    const busy = dlg.open || document.querySelector("dialog[open]") || document.getElementById("qod") || (window.SBOB && SBOB.pending());
    if (busy) { if (++btsTries <= 20) btsTimer = setTimeout(btsTry, 30000); return; }
    // an automatic offer: it waits its turn with the app's other Pro suggestions (99-pro-pace.js), and tries again on a later open
    if (window.SBPACE && !SBPACE.take("offer:bts")) return;
    state.settings = Object.assign({}, state.settings, {btsSeen: key}); saveSettings();
    const why = yi.kind === "code" ? `Just for you: Pro Yearly is ${yi.price} for your first year, until ${yi.until}.` : `Back to school: Pro Yearly is ${yi.price} for your first year, until ${yi.until}.`;
    track("shown", why);
    if (yi.kind === "code") {
      // a thank-you after a free month (a campus card's code, or an invite reward): its own words, not a semester sale
      qodPop(`<div class="qod-eyebrow">Just for You</div><h2 id="qodT">Thanks for Trying Pro</h2>
      <p class="qod-q" style="font-size:1.05rem">Your free month is over. Keep Pro for <s class="bts-was">${esc(yi.regular)}</s> ${esc(yi.price)} for your first year.</p>
      <p class="mini">This price is yours until ${esc(yi.until)}. Then ${esc(yi.regular)} a year, cancel any time. Everything you made stays, and the planner stays free.</p>
      <div class="qod-foot"><button type="button" class="btn" data-qod-close>Not Now</button><button type="button" class="btn primary" data-qod-close data-act="plan-open" data-reason="${esc(why)}">Keep Pro for ${esc(yi.price)}</button></div>`, "reward bts-pop qod-plain");
      return;
    }
    qodPop(`<div class="qod-eyebrow">Back to School</div><h2 id="qodT">${lock ? `Lock In Your First Year for ${esc(yi.price)}` : `Your First Year of Pro for ${esc(yi.price)}`}</h2>
      <p class="qod-q" style="font-size:1.05rem"><s class="bts-was">${esc(yi.regular)}</s> ${esc(yi.price)} for your first year, until ${esc(yi.until)}.</p>
      ${lock ? `<p class="mini"><b>Your free Pro keeps going.</b> Lock in the price now, and you're first charged on ${esc(yi.chargeOn)}, when your free Pro ends.</p>` : ""}
      <ul class="bts-list"><li>Built-in AI, nothing to set up</li><li>Exam Day Forecast, Quick Check and Teach It Back for every exam</li><li>Edit PDFs and record every lecture</li><li>Every theme and style</li></ul>
      <p class="mini">Then ${esc(yi.regular)} a year. Cancel any time. Everything you have on Free stays free.</p>
      <div class="qod-foot"><button type="button" class="btn" data-qod-close>Not Now</button><button type="button" class="btn primary" data-qod-close data-act="plan-open" data-reason="${esc(why)}">See the Offer</button></div>`, "reward bts-pop qod-plain");
  }
  // The sign-in finished loading and nobody is signed in: forget the account from last time, and that it had Pro, at once
  hook("auth-none", () => {
    if (sbUser) return;
    P.stored = null;
    try { localStorage.setItem(K_HINT, JSON.stringify({uid: "", pro: false})); } catch (e) {}
    changed();
  });
  function watchUser(){
    const id = sbUser ? sbUser.id : null;
    if (id === P.uid) return;
    const was = P.uid; P.uid = id;
    if (id) {
      P.stored = id;
      if (P.row && P.row.uid && P.row.uid !== id) { P.row = null; write(K_ENT, null); }
      if (P.tok && P.tok.uid !== id) { P.tok = null; write(K_TOK, null); }
      P.rowLive = false; P.entDone = false; P.devices = null;
      // the device is recorded whether or not the plan loaded: a failed plan read used to leave this device with no row at all
      refresh().then(registerDevice, registerDevice);
    } else if (was && sb) { P.row = null; P.tok = null; P.pend = null; P.stored = null; P.rowLive = false; write(K_ENT, null); write(K_TOK, null); P.devices = null; changed(); }
  }

  /* Devices */
  function deviceId(){
    let id = null; try { id = localStorage.getItem(K_DEV); } catch (e) {}
    if (!id) { id = (crypto.randomUUID ? crypto.randomUUID() : uid() + uid()); try { localStorage.setItem(K_DEV, id); } catch (e) {} }
    return id;
  }
  function deviceInfo(){
    const ua = navigator.userAgent || "", mob = /iPhone|iPad|Android|Mobile/i.test(ua);
    const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Mac/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : /CrOS/.test(ua) ? "Chromebook" : /Linux/.test(ua) ? "Linux" : "Device";
    const standalone = !!(window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
    // the iPhone, iPad and Android apps run this page inside their own shell: say so, rather than "web" (it isn't a browser)
    let native = ""; try { if (window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()) native = Capacitor.getPlatform(); } catch (e) {}
    const platform = DESK ? "desktop" : native === "ios" || native === "android" ? native : standalone ? "app" : "web";
    const br = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser";
    // an iPad's app reports itself as a Mac: a touch screen says otherwise
    const os2 = native === "ios" && os === "Mac" && navigator.maxTouchPoints > 1 ? "iPad" : os;
    const name = DESK ? `${os} Desktop App` : native ? `${os2} App` : standalone ? `${os} App` : `${os} (${br})`;
    return {name: name.slice(0, 60), platform};
  }
  async function loadDevices(){
    if (!sb || !sbUser) { P.devices = null; return null; }
    const {data, error} = await sb.from("studyboard_devices").select("device_id,name,platform,last_seen").eq("user_id", sbUser.id).order("last_seen", {ascending: false});
    if (error) { if (missing(error)) { P.tablesMissing = true; P.devices = null; return null; } throw error; }
    P.devices = data || []; return P.devices;
  }
  async function registerDevice(){
    if (!sb || !sbUser || inPreview()) return;
    const info = deviceInfo();
    try {
      const {error} = await sb.from("studyboard_devices").upsert({user_id: sbUser.id, device_id: deviceId(), name: info.name, platform: info.platform, last_seen: new Date().toISOString()}, {onConflict: "user_id,device_id"});
      P.devBlocked = !!(error && /SB_DEVICE_LIMIT|device limit/i.test(String(error.message || "")));
      if (error && missing(error)) { P.tablesMissing = true; return; }
      await loadDevices();
    } catch (e) { return; }
    for (let i = 0; i < 40 && !settled(); i++) await new Promise(r => setTimeout(r, 500));
    if (!settled() || !devLimited()) return;
    const over = (P.devices || []).length > lim().devices;
    if (P.devBlocked || over) {
      setTimeout(() => { if (devLimited()) limitNote("devices", `This is one device more than the free plan syncs on (${lim().devices}). Remove one you don't use in Your Devices, or Pro syncs on all of them.`, {label: "Your Devices", fn: () => devicesSheet(true)}); }, 900);
    }
  }
  async function removeDevice(id){
    if (!sb || !sbUser) return;
    const {error} = await sb.from("studyboard_devices").delete().eq("user_id", sbUser.id).eq("device_id", id);
    if (error) { toast("Couldn't remove that device. Check your connection and try again."); return; }
    toast("Device removed");
    if (P.devBlocked) await registerDevice(); else await loadDevices().catch(() => {});
  }

  /* Buying: ONE function, PLAN.buy(period), picks the route by platform web and desktop */
  const nativeStore = () => {
    try {
      const C = window.Capacitor;
      return !!((C && (typeof C.isNativePlatform === "function" ? C.isNativePlatform() : true)) || window.studyboardNative || window.StudyboardNative
        || (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.studyboardStore) || (DESK && (DESK.mas || DESK.store === "mas")));
    } catch (e) { return false; }
  };
  const route = () => nativeStore() && !EXTERNAL_PURCHASE_ALLOWED() ? "store" : "web";
  // in-app purchase can still be restored in the app wherever it's set up (someone who bought through Apple and then moved
  // their Apple account to the United States keeps it)
  const nativeRestore = () => { try { const N = window.StudyboardNative; return nativeStore() && !!N && N.purchasesAvailable === true; } catch (e) { return false; } };
  // the App Store country became known or changed: the Pro sheet shows the right way to buy
  window.addEventListener("studyboard:storefront", () => { try { if (dlg.open && dlg.querySelector(".plan-sheet")) proSheet(P.reason); } catch (e) {} });
  const nativeBuyOff = () => { try { const N = window.StudyboardNative; return route() === "store" && !!N && N.purchasesAvailable === false; } catch (e) { return false; } };
  const onAndroid = () => { try { const N = window.StudyboardNative, C = window.Capacitor; return (N && N.platform === "android") || (C && typeof C.getPlatform === "function" && C.getPlatform() === "android"); } catch (e) { return false; } };
  const siteBase = () => {
    try { const u = new URL(cfg.site_url || SITE_URL); return u.protocol === "https:" ? u.origin + u.pathname.replace(/\/+$/, "") : ""; } catch (e) { return ""; }
  };
  const siteReady = () => { const b = siteBase(); try { return !!b && !/\.example$/.test(new URL(b).hostname); } catch (e) { return false; } };
  const siteUrl = (path, q) => { const u = new URL(siteBase() + path); Object.keys(q || {}).forEach(k => u.searchParams.set(k, q[k])); u.searchParams.set("src", "app"); return u.toString(); };
  const siteLinkOk = () => siteReady() && !DESK && !nativeStore() && !(typeof inPreview === "function" && inPreview());
  const siteLinks = () => document.querySelectorAll("a[data-site-link]").forEach(a => { if (siteLinkOk()) { a.href = siteBase() + "/"; a.setAttribute("aria-label", "Studyboard website"); } else { a.removeAttribute("href"); a.removeAttribute("title"); } });
  document.addEventListener("click", e => { const a = e.target.closest && e.target.closest("a[data-site-link]"); if (!a) return; e.preventDefault(); if (window.matchMedia && matchMedia("(max-width:639px)").matches) return; if (siteLinkOk()) openExternal(siteUrl("/", {})); });
  siteLinks(); window.addEventListener("load", siteLinks); setTimeout(siteLinks, 4000);
  // held: a tab opened at the tap (holdTab), sent to the address now
  function openExternal(url, held){
    if (held && !held.closed) { try { held.location.replace(url); return; } catch (e) {} }
    try { const B = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Browser; if (B && B.open) { B.open({url}); return; } } catch (e) {}
    window.open(url, "_blank", "noopener");
  }
  // A checkout's address comes from the server a moment after the tap, and by then the browser no longer counts the tap and blocks a new tab
  // ("Pop-ups blocked"). So in a browser the tab is opened at the tap, showing "Opening checkout…", and sent to the checkout once its address
  // arrives (or closed if there's none). The apps open checkout their own way.
  function holdTab(){
    if (DESK || nativeShell()) return null;
    let w = null; try { w = window.open("", "_blank"); } catch (e) { w = null; }
    if (!w) return null;
    try { w.opener = null; w.document.title = "Opening checkout…"; w.document.body.style.cssText = "margin:0;display:grid;place-items:center;min-height:100vh;font:600 16px system-ui,sans-serif;color:#475569;background:#F8FAFC"; w.document.body.textContent = "Opening checkout…"; } catch (e) {}
    return w;
  }
  const dropTab = w => { try { if (w && !w.closed) w.close(); } catch (e) {} };
  const WATCH_MS = 2 * 60000, AWAIT_MS = 30 * 60000;
  let pollUntil = 0, pollT = 0;
  function watchPurchase(){
    P.awaiting = Date.now() + AWAIT_MS;
    pollUntil = Date.now() + WATCH_MS;
    clearTimeout(pollT);
    const tick = () => { if (Date.now() > pollUntil || (paid() && paywall())) return; if (sbUser && navigator.onLine !== false) refresh(); pollT = setTimeout(tick, 10000); };
    pollT = setTimeout(tick, 6000);
  }
  /* Native bridge */
  const NATIVE_DETAIL = {"plan-checkout": (period, userId) => ({period, userId}), "plan-restore": userId => ({userId}), "plan-manage": entitlement => ({entitlement})};
  function nativeFire(name, ...a){
    let handled = fire(name, ...a).some(Boolean);
    try {
      const ev = new CustomEvent("studyboard:" + name, {cancelable: true, detail: NATIVE_DETAIL[name] ? NATIVE_DETAIL[name](...a) : {}});
      window.dispatchEvent(ev);
      if (ev.defaultPrevented) handled = true;
    } catch (e) {}
    return handled;
  }
  let waiter = null;
  function waitResult(action, ms){
    return new Promise(res => {
      if (waiter) { clearTimeout(waiter.t); waiter.res({status: "superseded"}); }
      const w = {action, res, t: setTimeout(() => { if (waiter === w) waiter = null; res({status: "timeout"}); }, ms)};
      waiter = w;
    });
  }
  const cleanMsg = m => typeof m === "string" ? m.replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, 200) : "";
  window.addEventListener("studyboard:purchase-result", e => {
    const d = (e && e.detail) || {}, action = ["checkout", "restore", "manage"].includes(d.action) ? d.action : "";
    const status = ["success", "cancelled", "nothing", "error"].includes(d.status) ? d.status : "error", message = cleanMsg(d.message);
    if (waiter && (!action || action === waiter.action)) { const w = waiter; waiter = null; clearTimeout(w.t); w.res({status, message}); return; }
    if (status === "success" && sbUser) refresh();
  });
  async function refreshUntilPaid(tries){
    for (let i = 0; i < tries; i++) {
      for (let j = 0; j < 20 && P.loading; j++) await new Promise(r => setTimeout(r, 150));
      await refresh();
      if (paid()) return true;
      await new Promise(r => setTimeout(r, 2000));
    }
    return paid();
  }
  async function afterNativeCheckout(){
    const r = await waitResult("checkout", 10 * 60000);
    if (r.status === "success") {
      toast("Thank you! Turning on Pro…");
      const ok = await refreshUntilPaid(5);
      toast(ok ? "Pro is on. Thank you for supporting Studyboard!" : "Your purchase went through. Pro can take a minute to appear: use Restore Purchases if it doesn't.");
      if (ok) P.awaiting = 0;
      if (dlg.open && dlg.querySelector(".plan-sheet")) proSheet(P.reason);
    } else if (r.status === "cancelled") toast("Purchase canceled. You weren't charged.");
    else if (r.status === "error") toast(r.message || "The purchase didn't go through. You weren't charged. Please try again.");
  }
  /* EU: the website as a second way to buy, next to in-app purchase (Apple's External Purchases or Offers terms, in force
     from October 1, 2026). Offered only when all of these hold: the iPhone app, an EU App Store account, Apple says this
     device and account are eligible (the entitlement, iOS 26.2+, purchases allowed), and a signed-in adult (Apple: no
     out-of-app offers for under-13s, and a parental gate for 13 to 17; we offer it to known adults only). In-app purchase
     stays first and at least as prominent; Apple's disclosure sheet comes before leaving; the website opens in the person's
     browser; Apple's reporting tokens go to the server, which reports the sales to Apple (supabase-functions/apple-external).
     Japan follows once iOS 27.2 brings Apple's own disclosure sheet there. */
  const EU_STORES = new Set(["AUT", "BEL", "BGR", "HRV", "CYP", "CZE", "DNK", "EST", "FIN", "FRA", "DEU", "GRC", "HUN", "IRL", "ITA", "LVA", "LTU", "LUX", "MLT", "NLD", "POL", "PRT", "ROU", "SVK", "SVN", "ESP", "SWE"]);
  const LINK = {ok: false, asked: "", sent: ""};
  const linkApi = () => { try { const N = window.StudyboardNative; return N && N.linkOut && EU_STORES.has(String(N.storefront || "")) ? N.linkOut : null; } catch (e) { return null; } };
  const adultKnown = () => {
    try {
      const b = String((sbUser && sbUser.user_metadata && sbUser.user_metadata.birth_date) || ""), m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(b);
      if (!m) return false;
      const t = new Date(), age = t.getFullYear() - +m[1] - ((t.getMonth() + 1 < +m[2] || (t.getMonth() + 1 === +m[2] && t.getDate() < +m[3])) ? 1 : 0);
      return age >= 18 && age < 120;
    } catch (e) { return false; }
  };
  // Pro isn't sold to EU App Store accounts (an owner choice: the app is available there, Pro isn't). They see a note in place
  // of the prices; Restore Purchases still works for anyone who bought Pro elsewhere. Set false to sell Pro in the EU again.
  const NO_PRO_IN_EU = true;
  const regionOff = () => { try { const N = window.StudyboardNative; return NO_PRO_IN_EU && route() === "store" && !!N && EU_STORES.has(String(N.storefront || "")); } catch (e) { return false; } };
  const REGION_OFF_MSG = "Studyboard Pro isn't available in your country yet. Everything else in Studyboard works as usual.";
  const webAltOk = () => !regionOff() && route() === "store" && !!linkApi() && LINK.ok && !!sbUser && !sbUser.is_anonymous && adultKnown() && siteReady() && !nativeBuyOff();
  const webAltHtml = () => webAltOk() ? `<div class="plan-alt"><button type="button" class="link-btn" data-act="plan-buy-web">Or subscribe on the Studyboard website</button><p class="plan-fine mini">You'll leave the app to buy there. Prices and terms on the website may differ.</p></div>` : "";
  // Apple's tokens to the server, tied to this account (Apple asks for this when the app opens and before each possible purchase)
  async function sendLinkTokens(tap){
    const L = linkApi(); if (!L || !sb || !sbUser || sbUser.is_anonymous) return false;
    const tokens = await L.tokens();
    if (!tokens.length) return false;
    try {
      const N = window.StudyboardNative, {error} = await sb.functions.invoke("apple-external/tokens", {body: {tokens, tap: !!tap, storefront: String(N.storefront || "")}});
      if (!error) LINK.sent = sbUser.id;
      return !error;
    } catch (e) { return false; }
  }
  // Learn whether it may be offered, once per App Store country and account; send the tokens when it may
  async function linkCheck(){
    const L = linkApi(), key = L ? String(window.StudyboardNative.storefront) + "|" + (sbUser ? sbUser.id : "") : "";
    if (!L) { LINK.ok = false; return; }
    if (key === LINK.asked) return;
    LINK.asked = key;
    LINK.ok = await L.eligible();
    if (LINK.ok && sbUser && LINK.sent !== sbUser.id) sendLinkTokens(false);
    if (dlg.open && dlg.querySelector(".plan-sheet")) proSheet(P.reason);
  }
  window.addEventListener("studyboard:storefront", () => { linkCheck(); });
  setTimeout(linkCheck, 2500);
  async function buyWebEU(){
    const L = linkApi(); if (!L || !webAltOk() || P.buying) return;
    P.buying = true;
    try {
      const r = await L.notice();
      if (r !== "continued") { if (r === "unavailable") toast("Buying on the website isn't available right now. You can subscribe in the app."); return; }
      if (!(await sendLinkTokens(true))) { toast("Couldn't connect to Studyboard. Check your connection and try again."); return; }
      if (!(await L.open(siteUrl("/account", {})))) { toast("Couldn't open your browser. Try again."); return; }
      toast("Finish on the Studyboard website, then come back here. Pro turns on by itself.");
      watchPurchase();
    } finally { P.buying = false; }
  }
  const directCheckout = period => checkoutCall({plan: period, src: "app"});
  // Tests run the real call with their own server (window.__SB_TEST only)
  if (window.__SB_TEST) window.__sbCheckoutCall = (what, client, user) => checkoutCall(what, client, user);
  // what: {plan} for a subscription, or {pack} for Studyboard Bucks (the server's credit packs). The server decides every price.
  async function checkoutCall(what, client, user){
    const c = client || sb, u = client ? user : sbUser;
    if (!c || !u || u.is_anonymous) return null;
    try {
      const {data, error} = await c.functions.invoke("create-checkout", {body: Object.assign({src: "app"}, what)});
      if (!error && data && typeof data.url === "string" && /^https:\/\/checkout\.stripe\.com\//.test(data.url)) return {url: data.url};
      let body = null; try { body = error && error.context && typeof error.context.json === "function" ? await error.context.json() : null; } catch (e) {}
      const code = body && body.error, m = body && typeof body.message === "string" ? cleanMsg(body.message) : "";
      if (["already_subscribed", "confirm_email", "rate_limited", "plan_unavailable"].includes(code)) return {message: m || "Checkout isn't available right now."};
      return null;
    } catch (e) { return null; }
  }
  /* Ask a Parent (accounts under 18 only, website checkout only): many students under 18 have no card of their own. The student
     picks a plan and sends a parent the Stripe checkout page for it, made for the student's own account (create-checkout, the same
     call as Get Pro), so paying there turns Pro on here by itself. Nothing about the student is put in the link or the message
     beyond what they choose to send; the page is Stripe's and works for 24 hours.
     Under 18 comes from the birthday every account gives once (my_age on the server, 96-usernames.js), kept per account on this
     device as a yes or no, never the birthday or the age. Not in the store apps (their in-app purchase has the stores' own family
     approval), and not for a guest. */
  const K_U18 = "studyboard:u18";
  const under18 = () => { const r = read(K_U18); return !!r && !!sbUser && r.uid === sbUser.id && r.v === true; };
  function ageCheck(){
    try {
      if (!sbUser || sbUser.is_anonymous || !window.SBUNAME || !SBUNAME.ageNow) return;
      const r = read(K_U18); if (r && r.uid === sbUser.id && now() - (r.at || 0) < 30 * 864e5) return;
      const uid = sbUser.id;
      SBUNAME.ageNow().then(a => { if (typeof a === "number" && sbUser && sbUser.id === uid) { const was = under18(); write(K_U18, {uid, v: a < 18, at: now()}); if (was !== under18()) changed(); } }).catch(() => {});
    } catch (e) {}
  }
  const parentOk = () => paywall() && route() !== "store" && !nativeStore() && !!sb && !!sbUser && !sbUser.is_anonymous && under18();
  // what the message says the plan costs, from the same prices the sheet shows
  function parentTerms(period){
    const pr = prx(), yi = period === "yearly" ? yearlyIntro() : null;
    if (period === "yearly") return yi ? `${yi.price} for the first year, then ${pr.yearly} a year${yi.chargeOn ? `. Nothing is charged until ${yi.chargeOn}` : ""}` : `${pr.yearly} a year`;
    return period === "quarterly" ? `${qPrice()} every 3 months` : `${pr.monthly} a month`;
  }
  function askParent(period){
    period = ["monthly", "quarterly", "yearly"].includes(period) ? period : "yearly";
    if (period === "quarterly" && !quarterlyOn()) period = "monthly";
    if (!parentOk() || P.buying) return;
    P.buying = true; toast("Making your link…");
    track("buy", P.reason);
    directCheckout(period).then(r => {
      if (!(r && r.url)) { toast((r && r.message) || "Couldn't make the link. Check your connection and try again."); return; }
      const msg = `I use Studyboard to plan my schoolwork and study for exams, and I'd like Studyboard Pro. It's ${parentTerms(period)}, and it can be cancelled any time. You can pay securely here (the link works for 24 hours):`;
      const canShare = typeof navigator.share === "function";
      openSheet(`<div class="sheet plan-sheet parent-sheet">${head("Ask a Parent")}
        <div class="sheet-body">
          <p style="margin:0">Send this to a parent or guardian. When they pay on the page it opens, Pro turns on here by itself.</p>
          <div class="parent-msg" id="parentMsg" tabindex="0">${esc(msg)}<br><span class="parent-url">${esc(r.url.length > 64 ? r.url.slice(0, 61) + "…" : r.url)}</span></div>
          <p class="mini" style="margin:0">The page is Stripe's secure checkout for your account. The link stops working after 24 hours; you can make a new one any time.</p>
        </div>
        <div class="sheet-foot"><button type="button" class="btn" id="parentCopy">Copy Message</button><span class="spacer"></span>${canShare ? `<button type="button" class="btn primary" id="parentShare">Share…</button>` : ""}</div></div>`);
      const full = msg + " " + r.url, done = () => { toast("Sent. Pro turns on here by itself once they've paid."); watchPurchase(); };
      const copy = async () => { try { await navigator.clipboard.writeText(full); toast("Copied. Paste it in a message to your parent."); watchPurchase(); } catch (e) { const el = $("#parentMsg"); if (el) { const s = getSelection(), g = document.createRange(); g.selectNodeContents(el); s.removeAllRanges(); s.addRange(g); } toast("Select the message and copy it."); } };
      const cb = $("#parentCopy"), sh = $("#parentShare");
      if (cb) cb.addEventListener("click", copy);
      if (sh) sh.addEventListener("click", () => { navigator.share({title: "Studyboard Pro", text: msg, url: r.url}).then(done).catch(() => {}); });
      if (!canShare && cb) cb.classList.add("primary");
      if (window.__SB_TEST) window.__sbParentLink = full;
    }).finally(() => { P.buying = false; });
  }
  function buy(period){
    period = ["monthly", "quarterly", "yearly", "plus"].includes(period) ? period : "monthly";
    if (period === "plus" && !plusOn()) { toast("Studyboard Plus isn't available here. Choose a Pro plan."); return false; }
    if (!paid()) { track("buy", P.reason); write(K_ATTR, {r: P.reason || "", t: Date.now(), uid: curUid()}); }
    if (period === "quarterly" && !quarterlyOn()) period = "monthly";
    const userId = sbUser ? sbUser.id : null;
    if (route() === "store") {
      if (regionOff()) { toast(REGION_OFF_MSG); return false; }
      if (nativeBuyOff()) { toast("Buying Pro in the app isn't available in this build yet."); return false; }
      if (!userId) { toast("Sign in first so Pro is linked to your account."); if (window.SBGUEST) SBGUEST.signUp(); else if (sb && typeof sbSignInSheet === "function") sbSignInSheet(); return false; }
      if (nativeFire("plan-checkout", period, userId)) { watchPurchase(); afterNativeCheckout(); return true; }
      toast("Buying Pro in the app isn't available in this build yet.");
      return false;
    }
    if (sb && sbUser && !sbUser.is_anonymous && !P.buying) {
      P.buying = true; toast("Opening checkout…");
      const held = holdTab();
      directCheckout(period).then(r => {
        if (!(r && r.url) && !(!(r && r.message) && siteReady())) dropTab(held);
        if (r && r.url) { openExternal(r.url, held); toast("Finish in the checkout page that just opened. Pro turns on here by itself."); watchPurchase(); return; }
        if (r && r.message) { toast(r.message); return; }
        if (siteReady()) { openExternal(siteUrl("/account", {plan: period}), held); toast("Finish in the page that just opened, then come back here. Pro turns on by itself."); watchPurchase(); return; }
        toast("Couldn't open checkout. Check your connection and try again.");
      }).finally(() => { P.buying = false; });
      return true;
    }
    if (siteReady()) {
      openExternal(siteUrl("/account", {plan: period}));
      toast("Finish in the page that just opened, then come back here. Pro turns on by itself.");
      watchPurchase();
      return true;
    }
    const url = cfg["checkout_url_" + period];
    if (url) {
      if (!userId) { toast("Sign in first so Pro is linked to your account."); if (sb && typeof sbSignInSheet === "function") sbSignInSheet(); return false; }
      const u = new URL(url);
      u.searchParams.set("client_reference_id", userId);
      if (sbUser.email) u.searchParams.set("prefilled_email", sbUser.email);
      openExternal(u.toString());
      toast("Finish in the page that just opened. Pro turns on here by itself.");
      watchPurchase();
      return true;
    }
    toast("Pro isn't available yet");
    return false;
  }
  async function refreshNow(quiet, restoring){
    if (!sbUser) { if (!quiet) { toast("Sign in to the account you bought Pro with, then try again."); if (sb && typeof sbSignInSheet === "function") sbSignInSheet(); } return false; }
    if (!quiet) toast(restoring ? "Restoring your purchases…" : "Checking your plan…");
    for (let i = 0; i < 20 && P.loading; i++) await new Promise(r => setTimeout(r, 150));
    await refresh();
    const ok = paid();
    if (!quiet) toast(ok ? (restoring ? "Purchases restored. Pro is on." : "Pro is on. Thank you for supporting Studyboard!") : restoring ? "Nothing to restore. We couldn't find a Pro purchase for this account. If you bought Pro with a different Apple ID or Studyboard account, sign in with that one." : "We couldn't find Pro on this account yet. If you just bought it, wait a minute and try again.");
    if (ok) P.awaiting = 0;
    if (dlg.open && dlg.querySelector(".plan-sheet")) proSheet(P.reason);
    return ok;
  }
  const restoreBtns = on => document.querySelectorAll('[data-act="plan-restore"]').forEach(b => {
    b.disabled = on; b.setAttribute("aria-busy", String(on));
    const sub = b.querySelector(".sub"); if (sub && sub.dataset.idle === undefined) sub.dataset.idle = sub.textContent;
    if (sub) sub.textContent = on ? "Restoring…" : sub.dataset.idle;
    else { if (b.dataset.idle === undefined) b.dataset.idle = b.textContent; b.textContent = on ? "Restoring…" : b.dataset.idle; }
  });
  async function restore(){
    if (P.restoring) return false;
    if (!sbUser) { toast("Sign in to the account you bought Pro with, then restore."); if (sb && typeof sbSignInSheet === "function") sbSignInSheet(); return false; }
    P.restoring = true; restoreBtns(true);
    try {
      if (route() === "store" || nativeRestore()) {
        const wait = waitResult("restore", 60000);
        if (!nativeFire("plan-restore", sbUser.id)) { if (waiter) { clearTimeout(waiter.t); waiter = null; } toast("Restoring purchases isn't available in this build yet."); return false; }
        toast("Restoring your purchases…");
        const r = await wait;
        if (r.status === "error" && route() === "store") { toast(r.message || "Couldn't restore purchases. Check your connection and try again."); return false; }
        if (r.status === "cancelled") { toast("Restore canceled."); return false; }
        if (r.status === "success") {
          const ok = await refreshUntilPaid(5);
          toast(ok ? "Purchases restored. Pro is on." : "Your purchase was found, but Pro can take a minute to appear. Try again shortly.");
          if (ok) P.awaiting = 0;
          if (dlg.open && dlg.querySelector(".plan-sheet")) proSheet(P.reason);
          return ok;
        }
      }
      return await refreshNow(false, true);
    } finally { P.restoring = false; restoreBtns(false); }
  }
  function manage(){
    const e = ent() || {};
    if (route() === "store" || e.source === "apple" || e.source === "google") {
      if (nativeFire("plan-manage", ent())) return;
      if (route() === "store" && e.source === "stripe") { toast("This plan was bought on the Studyboard website. Manage it there, where you subscribed."); return; }
      if (e.source === "apple" || (route() === "store" && /iPhone|iPad|Mac/.test(navigator.userAgent || ""))) { openExternal("https://apps.apple.com/account/subscriptions"); return; }
      if (e.source === "google" || route() === "store") { openExternal("https://play.google.com/store/account/subscriptions"); return; }
    }
    if (siteReady()) { openExternal(siteUrl("/account", {})); return; }
    if (cfg.manage_url) { openExternal(cfg.manage_url); return; }
    toast("To change or cancel your plan, use the link in your receipt email.");
  }
  // Easy cancel: a subscription that's still set to renew, next to Manage Plan. It only stops future payments: Pro stays until
  // the end of the time already paid for, and nothing is refunded. A card plan is cancelled here, after one confirm (the server
  // sets it to cancel at the period's end); App Store and Google Play plans open the store's page, which works the same way.
  const cancelable = () => { const e = ent(); return !!e && ["stripe", "apple", "google"].includes(e.source) && e.plan !== "lifetime" && e.will_renew !== false && !inPreview(); };
  const GOOGLE_SUBS = "https://play.google.com/store/account/subscriptions?package=com.studyboardapp.studyboard";
  async function cancelPlan(btn){
    const e = ent() || {};
    if (e.source === "apple") { if (!nativeFire("plan-manage", e)) openExternal("https://apps.apple.com/account/subscriptions"); return; }
    if (e.source === "google") { if (!nativeFire("plan-manage", e)) openExternal(GOOGLE_SUBS); return; }
    if (route() === "store") { toast("This plan was bought on the Studyboard website. Cancel it there, where you subscribed."); return; }
    if (!sb || !sbUser) { toast("Sign in first, then try again."); return; }
    const until = e.pro_until ? dateStr(e.pro_until) : "";
    // Before the summer, a monthly or quarterly plan can be paused instead: the server says whether (and until when)
    const p = pausedPlan() ? null : await pauseOffer(btn);
    const yes = await askBox({title: "Cancel Your Subscription?", danger: true, yes: "Cancel Subscription", no: "Keep Pro", alt: p ? `Pause Until ${dayStr(p.resumes_at)}` : "",
      text: pausedPlan() ? `Your paused plan won't start again, so you won't be charged${until ? `. You keep Pro until ${until}` : ""}. Payments already made aren't refunded.`
        : `Your plan stops renewing, so you won't be charged again. You keep Pro ${until ? `until ${until}` : "until the end of the time you've paid for"}. Payments already made aren't refunded.`
        + (p ? ` Away for the summer? You can pause instead: nothing is charged until ${dayStr(p.resumes_at)}, when your plan starts again at its usual price. You can still cancel any time before then.` : "")});
    if (!yes) return;
    if (yes === "alt") { await pausePlan(btn, p); return; }
    if (btn) btn.disabled = true;
    try {
      const {data, error} = await sb.functions.invoke("create-portal-session", {body: {flow: "cancel"}});
      let body = data;
      if (error) { try { body = error.context && typeof error.context.json === "function" ? await error.context.json() : null; } catch (x) { body = null; } }
      const end = body && body.ends_at ? dateStr(body.ends_at) : until;
      if (!error && body && body.canceled) {
        if (P.row && P.row.ent) P.row.ent = Object.assign({}, P.row.ent, {will_renew: false});   // shown at once; the server's record follows
        pauseNote(null);
        toast(`Canceled. You won't be charged again${end ? `, and you keep Pro until ${end}` : ""}.`, null, null, {done: true});
        if (dlg.open && dlg.querySelector(".plan-sheet")) proSheet();
        setTimeout(() => { refresh().catch(() => {}); }, 4000);
        return;
      }
      const code = body && body.error;
      if (code === "already_canceled") { toast(`Your plan is already canceled${end ? `. You keep Pro until ${end}` : ""}.`); refresh().catch(() => {}); return; }
      if (code === "no_subscription" || code === "no_billing") { toast("There's no card subscription on this account to cancel."); return; }
      toast((body && typeof body.message === "string" && cleanMsg(body.message)) || "Couldn't cancel just now. Check your connection and try again.", null, null, {error: true});
    } catch (x) { toast("Couldn't cancel just now. Check your connection and try again.", null, null, {error: true}); }
    finally { if (btn) btn.disabled = false; }
  }
  // Pause until September. Offered at the cancel step for a card plan billed monthly or quarterly, from early March to mid
  // August (the server decides). Pro lasts to the end of the time paid for, nothing is charged over the summer, and the plan
  // starts again (and is charged) on September 1. The pause is remembered in the synced settings so every device can say so.
  const dayStr = v => { const t = ts(v); return t ? new Date(t).toLocaleDateString(undefined, {month: "short", day: "numeric"}) : "September"; };
  const pausedPlan = () => { const e = ent(), p = state.settings && state.settings.planPause; return e && e.source === "stripe" && e.will_renew !== false && p && ts(p.resume) > now() ? p : null; };
  function pauseNote(p){ if (!p && !(state.settings && state.settings.planPause)) return; state.settings = Object.assign({}, state.settings, {planPause: p || null}); saveSettings(); }
  const portalCall = async body => {
    const {data, error} = await sb.functions.invoke("create-portal-session", {body});
    let out = data;
    if (error) { try { out = error.context && typeof error.context.json === "function" ? await error.context.json() : null; } catch (x) { out = null; } }
    return {ok: !error, body: out || {}};
  };
  async function pauseOffer(btn){
    if (btn) btn.disabled = true;
    try {
      const r = await Promise.race([portalCall({flow: "pause", check: true}), new Promise(res => setTimeout(() => res(null), 3000))]);
      return r && r.ok && r.body.can === true && r.body.resumes_at ? r.body : null;
    } catch (x) { return null; }
    finally { if (btn) btn.disabled = false; }
  }
  async function pausePlan(btn, p){
    if (btn) btn.disabled = true;
    try {
      const r = await portalCall({flow: "pause"});
      if (r.ok && r.body.paused) {
        pauseNote({resume: r.body.resumes_at, paid: r.body.ends_at || null});
        toast(`Paused. Nothing is charged until ${dayStr(r.body.resumes_at)}${r.body.ends_at ? `, and you keep Pro until ${dateStr(r.body.ends_at)}` : ""}.`, null, null, {done: true});
        if (dlg.open && dlg.querySelector(".plan-sheet")) proSheet();
        setTimeout(() => { refresh().catch(() => {}); }, 4000);
        return;
      }
      toast((typeof r.body.message === "string" && cleanMsg(r.body.message)) || "Couldn't pause just now. Check your connection and try again.", null, null, {error: true});
    } catch (x) { toast("Couldn't pause just now. Check your connection and try again.", null, null, {error: true}); }
    finally { if (btn) btn.disabled = false; }
  }
  async function resumePlan(btn){
    const p = pausedPlan(); if (!p || !sb || !sbUser) return;
    const yes = await askBox({title: "Start Your Plan Again Now?", yes: "Start Again Now", no: "Stay Paused", text: `Your card is charged today at your plan's usual price, and Pro is on again right away, instead of on ${dayStr(p.resume)}.`});
    if (!yes) return;
    if (btn) btn.disabled = true;
    try {
      const r = await portalCall({flow: "resume"});
      if (r.ok && r.body.resumed) {
        pauseNote(null); toast("Your plan is on again. Welcome back!", null, null, {done: true});
        if (dlg.open && dlg.querySelector(".plan-sheet")) proSheet();
        setTimeout(() => { refresh().catch(() => {}); }, 4000);
        return;
      }
      if (r.body.error === "not_paused") { pauseNote(null); refresh().catch(() => {}); }
      toast((typeof r.body.message === "string" && cleanMsg(r.body.message)) || "Couldn't start it again just now. Check your connection and try again.", null, null, {error: true});
    } catch (x) { toast("Couldn't start it again just now. Check your connection and try again.", null, null, {error: true}); }
    finally { if (btn) btn.disabled = false; }
  }
  async function startTrial(){
    if (!sbUser) { toast("Sign in first to start your free trial."); return; }
    try {
      const {error} = await sb.rpc("studyboard_start_trial");
      if (error) { toast(String(error.message || "").replace(/^SB_\w+:\s*/, "").slice(0, 140) || "Couldn't start the trial. Try again."); return; }
      await refresh(); toast("Your two free weeks of Pro have started. Enjoy!"); proSheet();
    } catch (e) { toast("Couldn't start the trial. Check your connection and try again."); }
  }

  /* The Studyboard Pro sheet */
  const IC = {
    spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.9z" fill="currentColor"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" fill="currentColor" opacity=".7"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v5.5M12 7.6v.2" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    device: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="14" height="10" rx="1.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 18h6M10 14v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="16" y="9" width="5.5" height="11" rx="1.3" fill="var(--surface)" stroke="currentColor" stroke-width="2"/></svg>'
  };
  const dateStr = v => { const t = ts(v); return t ? new Date(t).toLocaleDateString(undefined, {month: "short", day: "numeric", year: "numeric"}) : ""; };
  // A price's amount from its text, in any currency's way of writing it: "$4.99", "€5,49", "CA$6.99", "1.299,00 kr", "¥800"
  const price = s => {
    let t = String(s || "").replace(/[^\d.,]/g, ""); if (!t) return null;
    const lc = t.lastIndexOf(","), ld = t.lastIndexOf(".");
    // the last separator with 1 or 2 digits after it is the decimal point; any other is grouping
    const dec = Math.max(lc, ld), tail = dec >= 0 ? t.length - dec - 1 : 0;
    if (dec >= 0 && tail >= 1 && tail <= 2) t = t.slice(0, dec).replace(/[.,]/g, "") + "." + t.slice(dec + 1); else t = t.replace(/[.,]/g, "");
    const n = parseFloat(t); return isFinite(n) ? n : null;
  };
  // An amount written the way a price is ("€5,49" and 1.83 give "€1,83"; "¥800" and 66.7 give "¥67")
  const priceLike = (s, n) => {
    const str = String(s || ""), m = /\d[\d.,\s\u00a0]*/.exec(str); if (!m) return "";
    const num = m[0].trim(), comma = /,\d{1,2}$/.test(num), decimals = /[.,]\d{1,2}$/.test(num);
    let out = decimals ? n.toFixed(2) : String(Math.round(n)); if (comma) out = out.replace(".", ",");
    return str.slice(0, m.index) + out + str.slice(m.index + num.length);
  };
  /* Prices in the person's own currency.
     In the App Store and Google Play: the store's own prices ("€5,49", "CA$6.99"), read through RevenueCat by native-bridge.js
     (StudyboardNative.storePrices), exactly what the store charges. On the website: studyboard_config prices.local, a set of
     prices for each currency ({"CAD": {"monthly": "CA$6.99", "quarterly": "CA$15.99", "yearly": "CA$59.99"}, "EUR": {...}}),
     matched to the person's country; the Stripe prices need the same amounts as currency options, so what's shown is what's
     charged. With no prices for their currency, US dollar prices say so ("US$4.99"), never a bare "$" that reads as theirs. */
  const REGION_CUR = {US: "USD", CA: "CAD", GB: "GBP", AU: "AUD", NZ: "NZD", IN: "INR", JP: "JPY", KR: "KRW", CN: "CNY", HK: "HKD", TW: "TWD", SG: "SGD", MY: "MYR", PH: "PHP", ID: "IDR", TH: "THB", VN: "VND",
    MX: "MXN", BR: "BRL", AR: "ARS", CL: "CLP", CO: "COP", PE: "PEN", ZA: "ZAR", NG: "NGN", KE: "KES", EG: "EGP", AE: "AED", SA: "SAR", IL: "ILS", TR: "TRY", PK: "PKR",
    SE: "SEK", NO: "NOK", DK: "DKK", CH: "CHF", PL: "PLN", CZ: "CZK", HU: "HUF", RO: "RON",
    IE: "EUR", DE: "EUR", FR: "EUR", ES: "EUR", IT: "EUR", NL: "EUR", BE: "EUR", AT: "EUR", PT: "EUR", FI: "EUR", GR: "EUR", LU: "EUR", SK: "EUR", SI: "EUR", EE: "EUR", LV: "EUR", LT: "EUR", MT: "EUR", CY: "EUR", HR: "EUR"};
  const A3 = {USA: "US", CAN: "CA", GBR: "GB", AUS: "AU", NZL: "NZ", IND: "IN", JPN: "JP", KOR: "KR", CHN: "CN", HKG: "HK", TWN: "TW", SGP: "SG", MYS: "MY", PHL: "PH", IDN: "ID", THA: "TH", VNM: "VN", MEX: "MX", BRA: "BR", ARG: "AR", CHL: "CL", COL: "CO", PER: "PE", ZAF: "ZA", NGA: "NG", KEN: "KE", EGY: "EG", ARE: "AE", SAU: "SA", ISR: "IL", TUR: "TR", PAK: "PK", SWE: "SE", NOR: "NO", DNK: "DK", CHE: "CH", POL: "PL", CZE: "CZ", HUN: "HU", ROU: "RO", IRL: "IE", DEU: "DE", FRA: "FR", ESP: "ES", ITA: "IT", NLD: "NL", BEL: "BE", AUT: "AT", PRT: "PT", FIN: "FI", GRC: "GR", LUX: "LU", SVK: "SK", SVN: "SI", EST: "EE", LVA: "LV", LTU: "LT", MLT: "MT", CYP: "CY", HRV: "HR"};
  // the person's country: their App Store country in the iPhone app, else their device's region ("en-CA" is Canada)
  const regionOf = () => {
    try { const sf = window.StudyboardNative && window.StudyboardNative.storefront; if (sf && A3[sf]) return A3[sf]; } catch (e) {}
    try { if (window.__SB_TEST && window.__SB_REGION) return window.__SB_REGION; } catch (e) {}
    const ls = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""]);
    for (const l of ls) { const m = /^[a-z]{2,3}[-_](?:[A-Za-z]{4}[-_])?([A-Z]{2})\b/i.exec(String(l || "")); if (m) return m[1].toUpperCase(); }
    return "";
  };
  const localCur = () => REGION_CUR[regionOf()] || "";
  const storePx = () => { try { const sp = window.StudyboardNative && window.StudyboardNative.storePrices; return sp && typeof sp === "object" ? sp : null; } catch (e) { return null; } };
  const usd = v => typeof v === "string" && /^\$\s?\d/.test(v.trim()) ? "US" + v.trim() : v;
  function prx(){
    const out = Object.assign({}, cfg.prices);
    if (route() === "store") {
      const sp = storePx();
      if (sp) { if (sp.monthly) out.monthly = sp.monthly; if (sp.yearly) out.yearly = sp.yearly; if (sp.quarterly) out.storeQuarterly = sp.quarterly; return out; }
    }
    const cur = localCur(), loc = cfg.prices.local && typeof cfg.prices.local === "object" ? cfg.prices.local[cur] : null;
    if (loc && typeof loc === "object") { ["monthly", "quarterly", "yearly", "yearlyIntro", "plusMonthly", "storeQuarterly"].forEach(k => { if (typeof loc[k] === "string" && loc[k]) out[k] = loc[k]; }); return out; }
    if (cur && cur !== "USD") ["monthly", "quarterly", "yearly", "yearlyIntro", "plusMonthly", "storeQuarterly"].forEach(k => { out[k] = usd(out[k]); });
    return out;
  }
  window.addEventListener("studyboard:store-prices", () => { try { if (dlg.open && dlg.querySelector(".plan-sheet")) proSheet(P.reason); } catch (e) {} });
  const lims = t => cfg.limits[t];
  function meter(label, used, max){
    const pct = max === Infinity || !max ? Math.min(100, used > 0 ? 2 : 0) : Math.min(100, used / max * 100);
    const hot = max !== Infinity && used / max >= 0.9;
    return `<div class="plan-meter${hot ? " hot" : ""}"><div class="pm-top"><span>${esc(label)}</span><span class="mini">${esc(fmtMB(used))} of ${esc(fmtMB(max))}</span></div><div class="pm-bar" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><i style="width:${pct.toFixed(1)}%"></i></div></div>`;
  }
  // Settings, Data and Backups: how much of the account's space on the server is used, against the Free or Pro limits
  function storageRow(){
    if (typeof sbUser === "undefined" || !sbUser || inPreview()) return "";
    const u = usage(), L = lim(), proLims = !paywall() || limitsPro();
    const tier = !paywall() ? "Early access: you have the Pro amounts" : limitsPro() ? "Pro plan" : "Free plan";
    const full = Math.max(u.fileMB / L.fileMB, u.dataMB / L.dataMB) >= 0.9;
    const more = proLims ? "" : `<button type="button" class="btn small${full ? " primary" : ""}" data-act="plan-open" data-reason="Pro gives you more space on the server">Get More Space</button>`;
    return `<div class="cap-row us-storage" data-group="data" data-us-top="1" style="flex-wrap:wrap"><span style="flex:1;min-width:200px;font-weight:600">Server Storage<span class="sub">${esc(tier)}. Space your account uses on Studyboard's server.</span></span>${more}<div class="plan-usage" style="flex-basis:100%">${meter("Uploaded Files", u.fileMB, L.fileMB)}${meter("Synced Data", u.dataMB, L.dataMB)}</div></div>`;
  }
  function statusLine(){
    const e = ent();
    if (!paywall()) return {title: "Everything Is Unlocked Right Now", sub: "Studyboard is in early access, so every theme and feature is yours to use. Pro will add the extras below later."};
    if (!paid() && pausedPlan()) return {title: "Your Pro Plan Is Paused", sub: `It starts again, and your card is charged, on ${dateStr(pausedPlan().resume)}. Until then you're on the free plan, and nothing is charged.`};
    if (!paid()) return {title: "You're on the Free Plan", sub: "The whole planner is free, forever. Pro adds built-in AI, exam tools, PDF and lecture tools, and every style in the shop."};
    const THANKS = "You're on Pro. Thank you for supporting Studyboard!";
    if (!e) return {title: THANKS, sub: ""};
    if (e.plan === "lifetime") return {title: THANKS, sub: e.source === "lifetime" ? "Pro was granted to your account for good." : "Pro is yours for good."};
    if (trialing(e) && e.source === "welcome") return {title: stretchedFor() ? "Your Free Pro, Through Your Exam" : "Your Two Free Weeks of Pro", sub: `Every Pro theme and feature until ${dateStr(e.trial_until)}${stretchedFor() ? `, stretched to cover ${stretchedFor()}` : ""}. Storage, devices and group size stay at the free amounts. No card needed: after that you're on Free unless you choose a plan.`};
    if (trialing(e) && e.source === "code") return {title: "Pro From a Code", sub: e.codeForever ? "Every Pro theme and feature, for good. Storage, devices and group size stay at the free amounts." : `Every Pro theme and feature until ${dateStr(e.trial_until)}. ${e.lite ? "You also get unlimited devices and Pro groups. Storage stays at the free amount." : "Storage, devices and group size stay at the free amounts."} After that you're on Free unless you choose a plan.`};
    if (trialing(e)) return {title: "Your Pro Trial Is On", sub: `Your free trial ends ${dateStr(e.trial_until)}.`};
    if (!e.pro_until) return {title: THANKS, sub: ""};
    if (e.source === "promo") return {title: THANKS, sub: `Pro was granted to your account until ${dateStr(e.pro_until)}.`};
    if (plusNow()) return {title: "You're on Studyboard Plus. Thank you for supporting Studyboard!", sub: (e.will_renew === false ? `Plus ends ${dateStr(e.pro_until)}.` : `Renews ${dateStr(e.pro_until)}.`) + " Every Pro theme and feature, with AI from your own key. Switch to Pro in Manage Plan to add Studyboard AI Pro."};
    if (pausedPlan()) return {title: THANKS, sub: `Paused for the summer. You keep Pro until ${dateStr(e.pro_until)}. Your plan starts again, and your card is charged, on ${dateStr(pausedPlan().resume)}.`};
    return {title: THANKS, sub: e.will_renew === false ? `Pro ends ${dateStr(e.pro_until)}. You can turn renewal back on any time.` : `Renews ${dateStr(e.pro_until)}.`};
  }
  const APPLE_RENEW = "Payment will be charged to your Apple ID account at confirmation of purchase. The subscription renews automatically unless it is cancelled at least 24 hours before the end of the current period. Your account will be charged for renewal within 24 hours before the end of the current period. You can manage and cancel your subscriptions in your App Store account settings after purchase. Any unused portion of a free trial period, if offered, is forfeited when you buy a subscription.";
  const GOOGLE_RENEW = "Payment will be charged to your Google Play account at confirmation of purchase. The subscription renews automatically unless it is cancelled before the end of the current period. You can manage and cancel your subscriptions in Google Play, Payments and subscriptions, Subscriptions.";
  const WEB_RENEW_NOTRIAL = "Your card is charged today and again at the start of each period until you cancel. Cancel any time from Manage Plan; you keep Pro until the end of the period you paid for.";
  const WEB_RENEW = "Your card is charged when the free trial ends unless you cancel before then, and again at the start of each period until you cancel. Cancel any time from Manage Plan; you keep Pro until the end of the period you paid for.";
  // The quarterly plan renews every 3 months. On the website it's on once prices.quarterly is set; in the App Store and
  // Google Play (a 3-month auto-renewing subscription) once its price is set in studyboard_config prices.storeQuarterly
  // (see PRO-PLANS-GUIDE.md)
  const qPrice = () => { const px = prx(); return route() === "store" ? (cfg.prices.storeQuarterly ? px.storeQuarterly : "") : px.quarterly; };
  const quarterlyOn = () => typeof qPrice() === "string" && !!qPrice();
  const cardTrialOk = () => { const e = ent(); return +cfg.prices.checkoutTrialDays > 0 && !(e && (e.trial_until || e.source === "stripe" || e.paidBefore)); };
  const trialDaysShown = () => route() === "store" ? +(cfg.prices.storeTrialDays != null ? cfg.prices.storeTrialDays : cfg.prices.trialDays) || 0 : cardTrialOk() ? +cfg.prices.checkoutTrialDays : 0;
  /* Back to school: the yearly plan's first year at a lower price (prices.yearlyIntro, e.g. "$39.99"; the regular price,
     prices.yearly, renews), during the windows in prices.yearlyIntroWindows (["08-25..09-25", "01-05..02-05"]: month-day, both
     days included, by the UTC date). Anyone can take it then, on the website checkout; create-checkout checks the same windows
     the same way before it adds the Stripe coupon (STRIPE_COUPON_YEARLY_INTRO), so what's shown is what's charged. The store
     apps show the regular price. Returns {price, until (e.g. "Sep 25")} or null. */
  function introWindow(now){
    const w = cfg.prices.yearlyIntroWindows; if (!Array.isArray(w)) return null;
    const d = new Date(now == null ? Date.now() : now), y = d.getUTCFullYear(), md = String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0");
    for (const x of w) {
      const m = /^(\d\d-\d\d)\.\.(\d\d-\d\d)$/.exec(String(x || "")); if (!m) continue;
      const inside = m[1] <= m[2] ? md >= m[1] && md <= m[2] : md >= m[1] || md <= m[2];   // a window may run over New Year
      if (inside) return {end: `${m[1] <= m[2] || md < m[1] ? y : y + 1}-${m[2]}`};
    }
    return null;
  }
  // On free Pro (the free weeks, a code such as a campus card's free month, or a grant) that runs 48 hours or more: taking the
  // back-to-school offer then is charged only when it ends (create-checkout lockIn, the same rule). Returns that moment, or 0.
  const onFreePro = () => { const e = ent(); return !!e && !e.codeForever && (trialing(e) || (e.source === "promo" && !!e.pro_until)); };
  // (the two free weeks only with the welcome price on, prices.welcomeIntro: without it, buying Pro during them starts Pro, and
  // its payment, right away)
  const welcomeOn = () => cfg.prices.welcomeIntro === true;
  const freeUntil = () => {
    if (!onFreePro()) return 0;
    if (ent().source === "welcome" && !welcomeOn()) return 0;
    const e = ent(), t = trialing(e) ? ts(e.trial_until) : ts(e.pro_until);
    return t > now() + 48 * 3600e3 && t < now() + 700 * 864e5 ? t : 0;
  };
  const dayOf = t => new Date(t).toLocaleDateString(undefined, {month: "short", day: "numeric"});
  /* Just for you: after a free month from a code (a campus card) or an invite reward ends (promo_until, in the past), the same
     first-year price for prices.codeOfferDays days (14), whatever the date: a thank-you for trying Pro, not a semester sale.
     create-checkout checks the same promo_until the same way. Returns the offer's end (ms), or 0. */
  const codeOfferEnd = () => {
    const days = Number(cfg.prices.codeOfferDays) || 0, e = ent(); if (!(days > 0) || !e || e.promo_lifetime) return 0;
    const pu = ts(e.promo_until), end = pu + days * 864e5;
    return pu && now() >= pu && now() <= end ? end : 0;
  };
  /* The welcome price (prices.welcomeIntro true): during the two free weeks, the same first-year price all year round, for locking
     the yearly plan in before they end. Nothing is charged until they end (create-checkout's lockIn, the same rule), and a
     subscription cancelled before then is never charged. It ends with the free weeks. Returns that moment (ms), or 0. */
  const welcomeOfferEnd = () => { const e = ent(); return welcomeOn() && !!e && e.source === "welcome" && trialing(e) ? ts(e.trial_until) : 0; };
  // the first-year offer open now: kind "code" (just for you; it wins when both are open), "school" (back to school) or "welcome"
  // (the two free weeks, outside a back-to-school window)
  const yearlyIntro = () => {
    const px = prx(), pi = px.yearlyIntro, a = price(pi), b = price(px.yearly);
    if (route() === "store" || typeof pi !== "string" || !pi || !a || !b || a >= b) return null;
    const w = introWindow(), ce = codeOfferEnd(), wo = ce || w ? 0 : welcomeOfferEnd(); if (!w && !ce && !wo) return null;
    const we = w ? Date.parse(w.end + "T23:59:59Z") : 0, endsAt = wo || Math.max(we, ce), fu = w || wo ? freeUntil() : 0;
    return {price: pi, regular: px.yearly, kind: ce ? "code" : w ? "school" : "welcome", chargeOn: fu ? dayOf(fu) : "", endsAt, windowEnd: we, freeEnd: fu, codeKey: ce ? String(ent().promo_until) : "",
      until: new Date(endsAt).toLocaleDateString(undefined, {month: "short", day: "numeric", timeZone: wo || (ce && ce >= we) ? undefined : "UTC"})};
  };
  // what an offer is called, by kind
  const introName = yi => yi.kind === "code" ? "Just for You" : yi.kind === "welcome" ? "Welcome Price" : "Back to School";
  function renewalText(pr, trial){
    const store = route() === "store", t = trialDaysShown(), yi = yearlyIntro();
    const head = `Studyboard Pro is an auto-renewing subscription: ${pr.monthly} per month${quarterlyOn() ? `, ${qPrice()} every 3 months` : ""} or ${yi ? `${yi.price} for the first year (${yi.kind === "code" ? "your offer" : yi.kind === "welcome" ? "your welcome price" : "the back-to-school price"}, until ${yi.until}${yi.chargeOn ? `; first charged on ${yi.chargeOn}, when your free Pro ends` : ""}), then ${pr.yearly} per year` : `${pr.yearly} per year`}${t ? `, after a ${t}-day free trial` : ""}.`;
    // in the iPhone app for a United States account: the checkout is on the website, said before they tap
    const outside = !store && nativeStore() ? "You'll check out securely on the Studyboard website, and Pro turns on here by itself. " : "";
    const plus = plusOn() ? ` Studyboard Plus is an auto-renewing subscription: ${plusPrice()} per month.` : "";
    return `<p class="plan-fine mini plan-legal" id="planLegal">${esc(outside + head + plus)} ${esc(store ? (onAndroid() ? GOOGLE_RENEW : APPLE_RENEW) : t ? WEB_RENEW : WEB_RENEW_NOTRIAL)} <button type="button" class="link-btn" data-act="legal-terms">Terms of Use</button> · <button type="button" class="link-btn" data-act="legal-privacy">Privacy Policy</button></p>`;
  }
  // (legal: false leaves out Plus and the renewal terms, which the Pro sheet then puts at its end with legalHtml)
  const legalHtml = () => { if (regionOff() || nativeBuyOff()) return ""; const pr = prx(), trial = trialDaysShown() ? `${trialDaysShown()}-Day Free Trial` : ""; return plusOfferHtml() + renewalText(pr, trial); };
  function priceButtons(legal){
    if (regionOff()) return `<p class="plan-fine mini">${esc(REGION_OFF_MSG)}</p>`;
    if (nativeBuyOff()) return `<p class="plan-fine mini">Buying Pro in the app isn't available in this build yet.</p>`;
    const pr = prx(), yi = yearlyIntro(), m = price(pr.monthly), y = price(yi ? yi.price : pr.yearly), qm = quarterlyOn() ? price(qPrice()) : null;
    const save = m && y && y < m * 12 ? Math.round((1 - y / (m * 12)) * 100) : 0;
    const per = (amt, months, s) => amt ? `${priceLike(s, amt / months)} a month` : "";
    const trial = trialDaysShown() ? `${trialDaysShown()}-Day Free Trial` : "";
    // one plan is picked from the start (Yearly, the best value), and one clear button buys it; tapping a tile only picks it
    const ids = ["monthly"].concat(qm ? ["quarterly"] : [], ["yearly"]), pick = ids.includes(P.pick) ? P.pick : "yearly";
    const NAME = {monthly: "Monthly", quarterly: "Quarterly", yearly: "Yearly"}, AMT = {monthly: pr.monthly, quarterly: qPrice(), yearly: yi ? `${yi.price} for the first year${yi.chargeOn ? `, charged ${yi.chargeOn}` : ""}` : pr.yearly};
    const tile = (id, cls, inner) => `<button type="button" class="plan-price${cls}" data-act="plan-pick" data-id="${id}" role="radio" aria-checked="${pick === id}">${inner}</button>`;
    return `<div class="plan-prices${qm ? " three" : ""}" role="radiogroup" aria-label="Choose a plan">
        ${tile("monthly", "", `<span class="pp-name">Monthly</span><span class="pp-amt">${esc(pr.monthly)}<small> / month</small></span>${trial ? `<span class="pp-sub">${esc(trial)}</span>` : ""}`)}
        ${qm ? tile("quarterly", "", `<span class="pp-name">Quarterly</span><span class="pp-amt">${esc(qPrice())}<small> / 3 months</small></span><span class="pp-sub">${esc([trial, "About " + per(qm, 3, qPrice())].filter(Boolean).join(" · "))}</span>`) : ""}
        ${tile("yearly", " best", yi
          ? `<span class="pp-flag">${introName(yi)}</span><span class="pp-name">Yearly</span><span class="pp-was"><s aria-label="Regular price ${esc(pr.yearly)} a year">${esc(pr.yearly)}</s> First year, until ${esc(yi.until)}</span><span class="pp-amt">${esc(yi.price)}<small> / first year</small></span><span class="pp-sub">${esc([yi.chargeOn ? `Nothing to pay until ${yi.chargeOn}, when your free Pro ends` : trial, "Just " + per(y, 12, yi.price), `then ${pr.yearly} a year`].filter(Boolean).join(" · "))}</span>`
          : `${save ? `<span class="pp-flag">Save ${save}%</span>` : ""}<span class="pp-name">Yearly</span><span class="pp-amt">${esc(pr.yearly)}<small> / year</small></span><span class="pp-sub">${esc([trial, y && "Just " + per(y, 12, pr.yearly)].filter(Boolean).join(" · "))}</span>`)}
      </div>
      ${window.SBEARLY && SBEARLY.ticketHtml ? SBEARLY.ticketHtml() : ""}
      <button type="button" class="btn primary plan-go" data-act="plan-buy" data-id="${pick}">${trial ? "Start Free Trial" : "Get Pro"} · ${esc(NAME[pick])}, ${esc(AMT[pick])}</button>
      ${parentOk() ? `<button type="button" class="btn plan-parent" data-act="plan-parent">Ask a Parent to Pay</button>` : ""}
      <p class="plan-fine mini">${trial ? `Try Pro free for ${trialDaysShown()} days. Cancel any time before it ends and you won't be charged.` : yi && yi.chargeOn ? `With Yearly, nothing is charged until ${yi.chargeOn}: cancel before then and you pay nothing. Studyboard AI Pro starts with that first payment; Monthly${qm ? " and Quarterly" : ""} start today. Cancel any time.` : "Cancel any time. You keep Pro until the end of the time you paid for."}${cfg.app_trial && sbUser && !(ent() && ent().trial_until) ? ` <button type="button" class="link-btn" data-act="plan-trial">Try It Without a Card</button>` : ""}${sbUser ? ` <button type="button" class="link-btn" data-act="plan-devices">Your Devices</button>` : ""}</p>
      ${legal === false ? "" : plusOfferHtml() + renewalText(pr, trial)}`;
  }
  // Studyboard Plus: offered under the Pro prices (Pro stays the main choice), on the website checkout only
  const plusPrice = () => { const v = prx().plusMonthly; return typeof v === "string" ? v : ""; };
  const plusOn = () => !!cfg.plus_plan && !!plusPrice() && route() !== "store";
  function plusOfferHtml(){
    if (!plusOn()) return "";
    return `<div class="plan-plus"><span class="plan-plus-t"><b>Don't Need Studyboard AI Pro?</b><span class="mini">Studyboard Plus has every Pro theme and feature except the built-in Studyboard AI Pro. ${aiOwnPaidOk() ? "AI with your own key still works. " : ""}${esc(plusPrice())} a month, cancel any time.</span></span><button type="button" class="btn" data-act="plan-buy" data-id="plus">Get Plus · ${esc(plusPrice())}/mo</button></div>`;
  }
  /* The Pro sheet opened over another sheet (a concept map, a quiz, a form) goes back to that sheet when it's closed with ✕,
     Maybe Later, Escape or a tap outside, instead of closing everything. The sheet is set aside as it was, not drawn again. */
  const backable = () => dlg.open && !!dlg.querySelector(".plan-sheet, #promoForm");
  function backPark(){
    const kids = [...dlg.children].filter(c => c.id !== "toast"); if (!kids.length) return null;
    const scrolls = []; kids.forEach(k => [k, ...k.querySelectorAll("*")].forEach(el => { if (el.scrollTop || el.scrollLeft) scrolls.push([el, el.scrollTop, el.scrollLeft]); }));
    return {kids, scrolls, guard: dlgGuard, key: keepShown() ? KEEP.key : null, focus: document.activeElement};
  }
  function backGo(){
    const b = P.back; P.back = null; if (!b || !dlg.open) return false;
    if (b.key && sheetKept(b.key) && sheetResume(b.key)) return true;
    const tt = $("#toast"), inSheet = !!tt && tt.parentNode === dlg;
    if (inSheet) document.body.appendChild(tt);
    dlg.innerHTML = ""; b.kids.forEach(k => dlg.appendChild(k));
    if (inSheet) dlg.appendChild(tt);
    dlgGuard = b.guard;
    b.scrolls.forEach(([el, t, l]) => { el.scrollTop = t; el.scrollLeft = l; });
    try { if (b.focus && dlg.contains(b.focus) && b.focus.focus) b.focus.focus({preventScroll: true}); } catch (e) {}
    try { window.dispatchEvent(new Event("resize")); } catch (e) {}
    return true;
  }
  dlg.addEventListener("close", () => { P.back = null; });
  dlg.addEventListener("click", e => {
    if (!P.back || !backable()) return;
    const x = e.target.closest && e.target.closest('[data-act="close"]');
    if (e.target === dlg ? P.backDown : x && dlg.contains(x)) { e.preventDefault(); e.stopImmediatePropagation(); backGo(); }
  }, true);
  dlg.addEventListener("pointerdown", e => { P.backDown = e.target === dlg; }, true);
  dlg.addEventListener("cancel", e => { if (P.back && backable()) { e.preventDefault(); e.stopImmediatePropagation(); backGo(); } }, true);
  function proSheet(reason){
    if (dlg.open && !backable()) P.back = backPark();
    else if (!dlg.open) P.back = null;
    linkCheck();   // EU: whether the website may be offered (learned once per account and country; the sheet redraws if it changes)
    if (!(dlg.open && dlg.querySelector(".plan-sheet")) && !paid()) { track("shown", reason); try { localStorage.setItem("studyboard:proShownAt", String(Date.now())); } catch (e) {} reviewQuiet(1); }
    P.reason = reason || "";
    const st = statusLine(), pro = paywall() && paid(), u = usage(), L = lim();
    // Storage is per account, so it only shows once there is one
    const showUsage = !!sbUser && !inPreview();
    const noAcct = paywall() && !pro && !sbUser && !inPreview();
    const usageHtml = showUsage ? `<div class="plan-usage"><h3 class="fsec">Your Storage</h3>${meter("Cloud Files", u.fileMB, fileCapMB())}${meter("Synced Data", u.dataMB, L.dataMB)}</div>` : "";
    /* The free plan's sheet: a line from what's next on the student's calendar, then the price and the one buy button (on a phone's
       first screen), then Pro's four products, the free plan's "one of each" and what's always free. The renewal terms close it.
       Pro: Your Pro This Term (what it did, from their own work, with a shortcut into each product), with Cancel inside Manage Plan. */
    const SP = window.SBPRO || null, free = paywall() && !pro;
    let lead = ""; try { lead = free && SP && SP.leadLine ? SP.leadLine() : ""; } catch (e) { lead = ""; }
    const taste = `<p class="plan-taste mini">${IC.check}<span><b>Free each term: one exam, one paper and ${FREE_PRESENTATIONS === 1 ? "one presentation" : FREE_PRESENTATIONS + " presentations"}</b> get every Pro tool, free until they're due (steps that use AI work as they do on the free plan). Capture This Class: 2 classes a month (recordings, slides or photos; pasted notes are free).</span></p>`;
    const manage = `<div class="plan-manage"><button type="button" class="btn" data-act="plan-manage-open" aria-expanded="false" aria-controls="planManage">Manage Plan</button>
        <div class="plan-actions" id="planManage" hidden><button type="button" class="btn" data-act="plan-manage">Change Plan or Billing</button>${pausedPlan() ? `<button type="button" class="btn" data-act="plan-resume">Start Again Now</button>` : ""}${cancelable() ? `<button type="button" class="btn" data-act="plan-cancel">Cancel Subscription</button>` : ""}<button type="button" class="btn" data-act="plan-devices">Your Devices</button></div></div>`;
    openSheet(`<div class="sheet plan-sheet${free ? " plan-free-sheet" : ""}">${head("Studyboard Pro")}
      <div class="sheet-body">
        ${reason ? `<p class="plan-reason" role="status">${IC.info}<span>${esc(reason)}</span></p>` : ""}
        ${free ? `<p class="plan-lead">${esc(lead || "Pro makes your study plan run itself: a forecast for every exam, every class captured, and feedback before you hand anything in.")}</p>`
          : `<div class="plan-hero${pro ? " is-pro" : ""}"><span class="plan-orb" aria-hidden="true">${IC.spark}</span><div><b>${esc(st.title)}</b>${st.sub ? `<p class="mini">${esc(st.sub)}</p>` : ""}</div></div>`}
        ${free && fwLine() ? `<p class="plan-weeks mini" role="status">${esc(fwLine())}</p>` : ""}
        ${window.SBEARLY ? SBEARLY.sheetHtml() : ""}
        ${free ? priceButtons(false) + webAltHtml() : ""}
        ${noAcct ? `<div class="plan-gift"><span class="plan-gift-ic" aria-hidden="true">🎁</span><span><b>Create a Free Account to Get Two Weeks of Pro</b><span class="mini">Every Pro theme and feature for 14 days (Studyboard AI Pro comes with a paid plan). No card needed, and everything you make stays when the two weeks end.</span></span><button type="button" class="btn" data-act="plan-signup">Create a Free Account</button></div>` : ""}
        ${(pro || !paywall()) && SP && SP.termHtml ? SP.termHtml() : ""}
        ${pro ? manage + usageHtml : pausedPlan() ? manage : ""}
        ${paywall() && pro && plusNow() ? `<div class="plan-upai"><b>Get Studyboard AI Pro</b><p class="mini">You're on Studyboard Plus, which doesn't include Studyboard AI Pro. Switch to a Pro plan in Manage Plan to add it; the change is prorated.</p><p><button type="button" class="btn small" data-act="plan-manage">Switch to Pro</button></p></div>` : ""}
        ${paywall() && pro && aiPending() ? `<div class="plan-upai"><b>Studyboard AI Pro Starts ${esc(dayOf(aiPending()))}</b><p class="mini">It comes with your first payment, when your free Pro ends. Everything else in Pro is yours now.</p></div>` : ""}
        ${paywall() && pro && !aiIncluded() && !plusNow() && !aiPending() ? `<div class="plan-upai"><b>Get Studyboard AI Pro</b><p class="mini">${esc(trialing(ent()) && (ent() || {}).source === "welcome" ? (typeof aiProTrial === "function" && aiProTrial() ? "Your free weeks include a little Studyboard AI Pro each day. Subscribe to Pro for much more, every day." : "Studyboard AI Pro isn't part of the free weeks. Subscribe to Pro to get it now.") : "Your Pro was granted, so it doesn't include Studyboard AI Pro. Subscribe to Pro to add it. You keep everything you have now.")}</p></div>${priceButtons()}${webAltHtml()}` : ""}
        ${pro || !paywall() ? "" : `<h3 class="fsec plan-prod-h">What Pro Adds</h3>${SP && SP.productsHtml ? SP.productsHtml() : ""}`}
        ${free ? taste : ""}
        ${free && typeof aiProStarter === "function" && aiProStarter() ? `<p class="plan-taste plan-starter mini">${IC.spark}<span><b>Studyboard AI Pro:</b> About <b>${typeof AI_PRO_X === "number" ? AI_PRO_X : 40}x</b> as much AI as your first 2 months, and no limits on Pro tools.</span></p>` : ""}
        <p class="plan-free mini">${IC.check}<span>Always free: Board, Due Dates, Schedule, Focus, notes (with photos), flashcards, grades, reminders, PDF reading and highlights, Term Recap, Brightspace, Canvas and Blackboard sync${aiOwnPaidOk() ? ", and AI with your own key" : ""}.</span></p>
        ${paywall() ? `<p class="plan-state mini" role="status"><b>Plan:</b> ${esc(planLabel())}</p>` : ""}
        ${pro || !paywall() ? (SP && SP.extrasHtml ? SP.extrasHtml(true) : "") : ""}
        ${pro ? "" : usageHtml}
        ${free ? legalHtml() : ""}
      </div>
      <div class="sheet-foot">${paywall() && !nativeBuyOff() ? `<button type="button" class="btn" data-act="plan-restore">Restore Purchases</button>` : ""}${paywall() && sbUser && !inPreview() ? `<button type="button" class="btn" data-act="plan-code">Redeem a Code</button>` : ""}${paywall() && !pro && P.awaiting ? `<button type="button" class="btn" data-act="plan-refresh">I've Purchased: Refresh</button>` : ""}${!paywall() && sbUser ? `<button type="button" class="btn" data-act="plan-devices">Your Devices</button>` : ""}<span class="spacer"></span><button type="button" class="btn ${pro || !paywall() ? "primary" : ""}" data-act="close">${pro || !paywall() ? "Done" : "Maybe Later"}</button></div></div>`);
  }
  async function devicesSheet(limitHit){
    const L = lim(), limited = devLimited();
    limitHit = !!limitHit && limited;
    if (limitHit) reviewQuiet(3);
    const draw = (list, err) => {
      const mine = deviceId();
      const intro = limitHit
        ? `The free plan syncs on up to ${L.devices} devices, and your account is already on ${list ? list.length : L.devices}. Remove one you don't use anymore, or go Pro for unlimited devices.`
        : limited ? `The free plan syncs on up to ${L.devices} devices. Remove old ones you don't use anymore.` : "These are the devices signed in to your account. Remove any you don't use anymore.";
      openSheet(`<div class="sheet plan-sheet">${head(limitHit ? "You're on a Lot of Devices" : "Your Devices")}
        <div class="sheet-body">
          <p style="margin:0">${esc(intro)}</p>
          ${!sbUser ? `<p class="mini" style="margin:0">Sign in to see the devices on your account.</p>`
            : err ? `<p class="mini" style="margin:0">${esc(err)}</p>`
            : !list ? `<p class="mini" style="margin:0">Loading…</p>`
            : `<ul class="plan-devs">${list.map(d => `<li>${IC.device}<span class="pd-name"><b>${esc(d.name || "Device")}</b><span class="mini">${d.device_id === mine ? "This Device" : "Last Used " + esc(dateStr(d.last_seen))}</span></span>${d.device_id === mine ? `<span class="pill">This Device</span>` : `<button type="button" class="btn small" data-act="plan-dev-rm" data-id="${esc(d.device_id)}" data-lim="${limitHit ? 1 : ""}">Remove</button>`}</li>`).join("") || `<li class="mini">No devices yet.</li>`}</ul>`}
        </div>
        <div class="sheet-foot"><button type="button" class="btn" data-act="plan-open">${limitHit ? "About Pro" : "Back"}</button><span class="spacer"></span>${limited ? `<button type="button" class="btn primary" data-act="plan-open" data-id="devices">Go Pro</button>` : `<button type="button" class="btn primary" data-act="close">Done</button>`}</div></div>`);
    };
    draw(P.devices, "");
    if (!sbUser) return;
    try { const l = await loadDevices(); if (dlg.open && dlg.querySelector(".plan-devs,.plan-sheet")) draw(l, l ? "" : srvSetup("Device tracking", "plans.sql")); }
    catch (e) { draw(null, "Couldn't load your devices. Check your connection and try again."); }
  }

  /* Guards */
  const KIND_NAME = {skin: "theme", card: "flashcard style", note: "note shape", pin: "pin", sticker: "sticker pack", comp: "companion", prop: "accessory", cm: "concept map style"};
  const origUnlock = shopUnlock;
  shopUnlock = function (kind, id){
    if (!paywall()) return origUnlock.apply(this, arguments);
    if (cfg.item_purchases && fire("plan-buy-item", kind, id).some(Boolean)) return;
    proSheet(`This ${KIND_NAME[kind] || "item"} is part of Studyboard Pro`);
  };
  const origUpload = sbAssets.upload;
  sbAssets.upload = async function (file, opts){
    if (!limitsPro()) {
      const max = fileCapMB(), used = usage().fileMB, add = ((file && file.size) || 0) / MB;
      if (max != null && used + add > max) {
        throw Object.assign(new Error("Over the free storage limit"), {code: "quota_or_state"});
      }
    }
    return origUpload.apply(this, arguments);
  };

  /* Settings row, actions and hooks */
  function planLabel(){
    if (!paywall()) return "Everything is unlocked right now";
    if (!paid()) return "Free";
    const e = ent();
    if (!e) return "Pro";
    if (e.plan === "lifetime" || e.source === "lifetime") return "Pro (granted)";
    if (trialing(e) && e.source === "code") return e.codeForever ? "Pro (code)" : `Pro (code) until ${dateStr(e.trial_until)}`;
    if (trialing(e)) return `Pro trial until ${dateStr(e.trial_until)}`;
    if (e.source === "promo") return e.pro_until ? `Pro (granted) until ${dateStr(e.pro_until)}` : "Pro (granted)";
    const nm = plusNow() ? "Plus" : "Pro";
    return e.pro_until ? `${nm} until ${dateStr(e.pro_until)}` : nm;
  }
  function rowSub(){
    if (!paywall()) return "Everything is unlocked right now";
    return paid() ? planLabel() : "Free. See what Pro adds.";
  }
  hook("menu", () => inPreview() ? "" : `<button data-act="plan-open" data-group="account" class="plan-row"><span class="plan-row-ic" aria-hidden="true">${IC.spark}</span><span>Studyboard Pro<span class="sub">${esc(rowSub())}</span></span></button>`
    + (paywall() && !nativeBuyOff() ? `<button data-act="plan-restore" data-group="account"><span>Restore Purchases<span class="sub">Get Pro back after reinstalling or on a new device</span></span></button>` : ""));
  hook("act", (act, el, id) => {
    switch (act) {
      case "plan-open": if (el.dataset.pick) P.pick = el.dataset.pick; proSheet(id === "devices" ? `The free plan syncs on up to ${lims("free").devices} devices` : el.dataset.reason || ""); return true;
      case "plan-buy": buy(id); return true;
      case "plan-parent": { const go = (el.closest(".plan-sheet") || dlg).querySelector(".plan-go"); askParent(go ? go.dataset.id : "yearly"); return true; }
      case "plan-pick": {
        // pick a plan: the tiles and the button follow, without redrawing the sheet
        P.pick = id;
        const box = el.closest(".plan-sheet") || dlg;
        box.querySelectorAll('[data-act="plan-pick"]').forEach(b => b.setAttribute("aria-checked", String(b.dataset.id === id)));
        const go = box.querySelector(".plan-go"), name = el.querySelector(".pp-name"), amt = el.querySelector(".pp-amt");
        // (with the charge's date when it waits: the free weeks, or a locked-in first year)
        const yi = yearlyIntro(), when = id === "yearly" && yi && yi.chargeOn ? yi.chargeOn : "";
        const amtT = id === "yearly" && yi ? `${yi.price} for the first year` : amt && amt.firstChild ? amt.firstChild.textContent : "";
        if (go) { go.dataset.id = id; go.textContent = go.textContent.replace(/·.*$/, `· ${name ? name.textContent : ""}, ${amtT}${when ? `, charged ${when}` : ""}`); }
        return true;
      }
      case "plan-buy-web": buyWebEU(); return true;
      case "plan-refresh": refreshNow(); return true;
      case "plan-restore": restore(); return true;
      case "plan-code": if (dlg.open) dlg.close(); setTimeout(redeemSheet, 60); return true;
      case "plan-manage": manage(); return true;
      // Manage Plan (Pro): Change Plan or Billing, Cancel Subscription and Your Devices, in one place
      case "plan-manage-open": { const box = dlg.querySelector("#planManage"); if (box) { box.hidden = !box.hidden; el.setAttribute("aria-expanded", String(!box.hidden)); if (!box.hidden) { const f = box.querySelector("button"); if (f) f.focus(); } } return true; }
      case "plan-cancel": cancelPlan(el); return true;
      case "plan-resume": resumePlan(el); return true;
      case "plan-trial": startTrial(); return true;
      case "plan-signup": if (dlg.open) dlg.close(); setTimeout(() => { if (window.SBGUEST) SBGUEST.signUp("signup"); else if (typeof sbAsk === "function") sbAsk(); }, 120); return true;
      case "plan-devices": devicesSheet(false); return true;
      case "plan-dev-rm": removeDevice(id).then(() => devicesSheet(!!el.dataset.lim && P.devBlocked)); return true;
    }
    return false;
  });
  hook("render", () => { if (drawnKey === null) { try { drawnKey = planKey(); } catch (e) { drawnKey = ""; } } watchUser(); });
  hook("boot", () => {
    watchUser();
    changed(true);
    setInterval(() => { if (sbUser && navigator.onLine !== false) refresh(); }, 6 * 3600000);
    // the free weeks start at set-up (prices.trialStart "setup"): a cheap look every half minute, which asks the server only when it's time
    setInterval(() => { try { freeWeeksTry(); } catch (e) {} }, 30000);
    const back = () => { if (document.hidden || !sbUser || !paywall() || navigator.onLine === false) return; if ((P.awaiting && Date.now() < P.awaiting) || Date.now() - P.lastLoad > 15 * 60000) refresh(); };
    document.addEventListener("visibilitychange", back);
    window.addEventListener("focus", back);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) loadRuns(); });
    document.addEventListener("visibilitychange", () => { if (document.hidden) bump(now()); });
  });
  loadCachedToken();

  PLAN = {
    tier: () => isPro() ? "pro" : "free",
    isPro, paywall, settled, storageRow, trialTags, aiIncluded, verifyPack,
    // the account from last time, while the iPhone and desktop apps' keychain hasn't handed over the sign-in yet ("" once it has, or if none)
    standIn: () => sbUser ? "" : (P.stored || ""),
    limits: () => Object.assign({}, lim()),
    freeLimits: () => Object.assign({}, lims("free")),
    proLimits: () => Object.assign({}, lims("pro")),
    config: () => JSON.parse(JSON.stringify(cfg, (k, v) => v === Infinity ? null : v)),
    entitlement: () => ent() ? Object.assign({}, ent()) : null,
    can, usage,
    openSheet: proSheet,
    // the Pro sheet with a plan already picked (every offer picks Yearly, the best value)
    openSheetPick: (reason, pick) => { P.pick = pick; proSheet(reason); },
    // the quarterly plan when it's on sale here: its price (it renews every 3 months everywhere)
    quarterly: () => { try { return quarterlyOn() ? {price: qPrice()} : null; } catch (e) { return null; } },
    devicesSheet: () => devicesSheet(false),
    // the yearly price as a month ("$3.75"), in the price's own currency and style; "" when unknown
    yearlyPerMonth: () => { try { const y = prx().yearly, n = price(y); return n ? priceLike(y, n / 12) : ""; } catch (e) { return ""; } },
    yearlyIntro, aiPending, freeWeeksWait, freeWeeksTry, freeWeeksAtSetup: () => paywall() && fwSetup(), turnstileKey: () => cfg.turnstile || "", limitNote, runsLeft, shownLeft, signedOut, takeRun, freeFail, loadRuns, runSince, runsKnown: () => srvLive(), runsGone, refundRun, runsBack, runsRule, freeLabel, freeUsed, runUsedOn, RUN_RULES, runRule: ruleOf, runsCell, runName, limitsPro, liteNow, groupsPro, plusNow, plusOn, storeRoute: () => route() === "store", checkoutCall, openExternal, holdTab, dropTab, styleGrace, endStyleGrace, welcomeWeek, welcomeSaid, redeemSheet,
    // the free plan's "one of each" (an exam, a paper and FREE_PRESENTATIONS presentations a term)
    FREE_PRESENTATIONS, REHEARSE_FREE_BASICS, REHEARSE_GRACE_DAYS, REHEARSE_EXTEND_MAX_DAYS, REHEARSE_SAME_TALK_YES, REHEARSE_SAME_OVERLAP, REHEARSE_SAME_TITLES,
    runTerm: kind => runPeriod(kind).key, runsGuest: () => !U() && !runsLocal(),
    // the signed-in account and a call to the server through the app's Supabase client (Rehearse's free talk claim, 99-present.js)
    runsUser: () => U() || null, runsRpc: (fn, args) => U() && C() ? C().rpc(fn, args) : Promise.reject(new Error("signed out")), unlocked, canUnlock, unlock, unlockLine, unlockLabel, slotOf, slotWord, freeOn,
    freeEnded, claimEnd, clampDue, askDue, pdfFree, pdfMoved, pdfNewVersionNote, srvToday, termOf,
    buy, checkout: buy, restore, refresh, manage, refreshNow, mode,
    label: planLabel, siteUrl: () => siteBase(),
    deviceId,
    fmtMB
  };
  window.StudyboardPlan = {tier: PLAN.tier, freeWeeksWait, freeWeeksTry, isPro, limitsPro, groupsPro, paywall, settled, mode, limits: PLAN.limits, can, usage, openSheet: r => proSheet(r), runsLeft, takeRun, freeLabel, unlocked, canUnlock, unlock, unlockLine, backToSchool: () => btsTry(), trialEnded: () => { endTries = 0; trialEndPop(); }, welcomeNotes: () => welcomeNotes(), refresh, entitlement: PLAN.entitlement, label: () => planLabel(), status: () => statusLine(), limitNote};
})();


