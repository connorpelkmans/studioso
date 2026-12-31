/* ===== module: 01-accounts.js: the app's core, accounts, using the app without one, and lean sync ===== */
const SB_DEFAULT = {"url": "https://pivcmrqcjseycjkbocmc.supabase.co", "key": "sb_publishable_hoKTO5FRblXqHs6MvO686Q_81c5_gvd"};
const SB_HOSTED = !!(SB_DEFAULT.url && SB_DEFAULT.key);
// When a server feature isn't switched on yet
function srvSetup(what, file){ return SB_HOSTED && !sbCustom() ? `${what} isn't available yet. Please check back soon.` : `${what} needs one more setup step on your server: run ${file} from the setup guide, then try again.`; }
// supabase-js 2.117.2 (UMD), served from vendor/ only: the page's policy allows no CDN scripts (scripts/csp.js, tests/csp.test.js)
const SBJS_LOCAL = "vendor/supabase-js-2.117.2.umd.js";
const SBJS_SRI = "sha384-Rj26LVGvoeRVR6+mwQmFfcR3QOBEwT+ZmuCWpuiqeTzJpCs0ER4ITAWGb4Hiy3Ok";
const SB_BUCKET = "studioso-files";
const SB_CFG = "studioso:sb";
let sb = null, sbUser = null, sbStarting = false, sbNextMode = "";
// The email of a sign-in saved on this device that hasn't been renewed yet: opened with no connection more than an hour after the last
// time, nobody is signed in until it is, but the account is still theirs ("" when nothing is saved)
let sbHeld = "";
async function sbHeldRead(){
  let raw = null; try { const st = authStorage(); raw = st ? await st.getItem("studioso-auth") : localStorage.getItem("studioso-auth"); } catch(e) { return null; }
  let u = null; try { const o = JSON.parse(raw); u = o && (o.user || (o.currentSession && o.currentSession.user)); } catch(e) {}
  sbHeld = raw ? (u && u.email) || "your account" : ""; return raw || "";
}
function sbConfig(){
  try { const c = JSON.parse(localStorage.getItem(SB_CFG) || "null"); if (c && c.url && c.key) return c; } catch(e) {}
  if (sbLocalOnly()) return null;
  return SB_HOSTED ? SB_DEFAULT : null;
}
// Studyboard can be used without an account (closing the first welcome or sign-in sheet)
function sbLocalOnly(){ try { return localStorage.getItem(SB_CFG) === "\"local\""; } catch(e) { return false; } }
// A server someone typed in themselves
function sbCustom(){ try { const c = JSON.parse(localStorage.getItem(SB_CFG) || "null"); return !!(c && c.url && c.key && c.url !== SB_DEFAULT.url); } catch(e) { return false; } }
// Friendly words for account errors, so nobody sees raw server messages
function sbWords(error, fallback){
  const m = String((error && (error.message || error.error_description)) || error || ""), st = Number(error && error.status) || 0;
  if (/invalid login credentials/i.test(m)) return "That email and password don't match. Try again, or reset your password.";
  if (/already registered|already exists/i.test(m)) return "There's already an account with that email. Sign in instead.";
  if (/rate limit|too many|security purposes/i.test(m) || st === 429) return "Too many tries just now. Wait a minute or two, then try again.";
  if (/expired|invalid.*(token|otp|code)|token.*(invalid|expired)/i.test(m)) return "That code didn't work or has expired. Check it, or send a new one.";
  if (/password.*(at least|short|weak|characters)|weak password/i.test(m)) return "Choose a stronger password: at least 8 characters, not easy to guess.";
  if (/invalid.*email|email.*invalid|unable to validate email/i.test(m)) return "That email address doesn't look right.";
  if (/SB_UNDER13/.test(m)) return "Sorry, you can't make a Studyboard account. You can keep using Studyboard on this device without one.";
  if (/signups? not allowed|signup.*disabled/i.test(m)) return "New accounts can't be made right now. Please try again later.";
  if (/fetch|network|timed? ?out|Load failed/i.test(m)) return "Couldn't reach Studyboard. Check your internet connection and try again.";
  return fallback || "Something went wrong. Please try again.";
}
/* A link from an email that failed */
const SB_LINK_ERR = (() => {
  try {
    const q = new URLSearchParams(location.hash.replace(/^#/, "") + "&" + location.search.replace(/^\?/, ""));
    const code = q.get("error_code") || (q.get("error") ? "error" : "");
    if (!code && !q.get("error_description")) return null;
    return {code: String(code).slice(0, 40), recovery: /recover|reset/i.test(String(q.get("type") || "")), desc: String(q.get("error_description") || q.get("error") || "").replace(/\+/g, " ").slice(0, 400)};
  } catch (e) { return null; }
})();
// Password strength for the new-password forms
function sbStrength(pw){
  pw = String(pw || "");
  let n = 0;
  if (pw.length >= 8) n++;
  if (pw.length >= 12) n++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) n++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw) || (/\d/.test(pw) && /[A-Za-z]/.test(pw) && pw.length >= 10)) n++;
  if (/^(password|12345678|qwertyui|letmein|iloveyou)/i.test(pw) || /^(.)\1+$/.test(pw)) n = 0;
  const label = pw.length < 8 ? "Too short" : n <= 1 ? "Weak" : n === 2 ? "Okay" : n === 3 ? "Good" : "Strong";
  return {label, score: pw.length < 8 ? 0 : n, ok: pw.length >= 8 && n >= 2};
}
const SB_WEAK = "That password is too easy to guess. Add more characters or mix in capitals, numbers or symbols.";
// A new-password box with Show and a strength meter
function sbPwHtml(label, ac, o){
  o = o || {};
  return `<label class="f"><span class="lh">${label}${o.req === false ? "" : " " + REQ}</span><span class="pw-wrap"><input type="password" name="password" required minlength="8" autocomplete="${ac}"${o.autofocus ? " autofocus" : ""}><button type="button" class="pw-eye" aria-pressed="false" aria-label="Show password">Show</button></span></label>
    <div class="pw-meter" data-s="0" aria-hidden="true"><i></i></div><p class="mini pw-note" id="${o.id || "sbStrength"}" style="margin:0" aria-live="polite">At least 8 characters.</p>`;
}
function sbPwWire(root){
  root.querySelectorAll(".pw-eye").forEach(b => b.addEventListener("click", () => {
    const i = b.previousElementSibling, show = i.type === "password";
    i.type = show ? "text" : "password"; b.textContent = show ? "Hide" : "Show";
    b.setAttribute("aria-pressed", String(show)); b.setAttribute("aria-label", show ? "Hide password" : "Show password");
  }));
  root.querySelectorAll(".pw-meter").forEach(m => {
    const inp = m.previousElementSibling && m.previousElementSibling.querySelector("input"), out = m.nextElementSibling; if (!inp || !out) return;
    inp.addEventListener("input", () => {
      const v = inp.value, r = sbStrength(v);
      m.dataset.s = v ? String(Math.max(1, r.score)) : "0";
      out.textContent = !v ? "At least 8 characters." : r.ok ? `Strength: ${r.label}` : `Strength: ${r.label}. ${v.length < 8 ? "Use at least 8 characters." : "Add more characters, or mix in capitals, numbers or symbols."}`;
    });
  });
}
const sbActive = () => !inPreview() && !!sb && !!sbUser;
function sbErr(e){
  const msg = String((e && (e.message || e.error_description || e.error)) || e || "");
  const status = Number(e && (e.status || e.statusCode)) || 0;
  const x = new Error(msg);
  x.code = /fetch|network|timed? ?out|Load failed/i.test(msg) || status === 0 && /fetch/i.test(msg) || status >= 500 ? "unavailable"
    : /limit for one item/i.test(msg) ? "item_too_big"
    : /SB_DATA_RESERVE/.test(msg) ? "reserve_full"
    : status === 413 || /too large|exceeded the maximum/i.test(msg) ? "too_large"
    : /quota|storage limit/i.test(msg) ? "quota_or_state"
    : status === 429 ? "rate_limited" : e && e.code === "23514" ? "schema" : (e && e.code) || "error";
  return x;
}
/* Where the sign-in session (the Supabase tokens) is kept */
const deskAuthStorage = DESK && DESK.secrets ? (() => {
  const nm = k => "sb-" + String(k).toLowerCase().replace(/[^a-z0-9:_-]/g, "_").slice(0, 60);
  let ok = null; const avail = async () => ok === null ? (ok = await DESK.secrets.available().catch(() => false)) : ok;
  return {
    async getItem(k){
      if (await avail()) {
        const v = await DESK.secrets.get(nm(k)); if (v != null) return v;
        const old = localStorage.getItem(k);
        if (old != null && await DESK.secrets.set(nm(k), old)) localStorage.removeItem(k);
        return old;
      }
      return localStorage.getItem(k);
    },
    async setItem(k, v){ if (await avail() && await DESK.secrets.set(nm(k), String(v))) { localStorage.removeItem(k); return; } localStorage.setItem(k, String(v)); },
    async removeItem(k){ localStorage.removeItem(k); if (await avail()) await DESK.secrets.remove(nm(k)); }
  };
})() : null;
const authStorage = () => {
  const n = window.StudyboardAuthStorage;
  return n && typeof n.getItem === "function" && typeof n.setItem === "function" && typeof n.removeItem === "function" ? n : deskAuthStorage;
};
/* The server can refuse a sign-in token this device still thinks is good */
let sbRenewP = null, sbRenewAt = 0, sbRenewTok = "";
function sbRenewToken(used){
  if (sbRenewP) return sbRenewP;
  if (Date.now() - sbRenewAt < 15000) return Promise.resolve(sbRenewTok && sbRenewTok !== used ? sbRenewTok : null);
  sbRenewP = (async () => {
    let tok = "", dead = false;
    try {
      const {data, error} = await sb.auth.refreshSession();
      if (!error && data && data.session) tok = data.session.access_token || "";
      else if (error && [400, 401, 403].includes(Number(error.status)) && !/retryable/i.test(error.name || "")) dead = true;
    } catch(e) {}
    sbRenewAt = Date.now(); sbRenewTok = tok; sbRenewP = null;
    if (dead && sbUser) {
      try { await sb.auth.signOut({scope: "local"}); } catch(e) {}
      toast("Your sign-in expired. Sign in again to keep syncing. Your work is saved on this device.");
      setTimeout(() => { if (!sbUser && !dlg.open) sbSignInSheet(); }, 400);
    }
    return tok && tok !== used ? tok : null;
  })();
  return sbRenewP;
}
const SB_TOKEN_REFUSED = /jwt|jws|pgrst30[0-3]|"exp" claim|exp claim|(invalid|expired|bad).{0,12}token|token.{0,12}(invalid|expired)/i;
const sbFetch = key => async (input, init) => {
  try {
    const u = String(typeof Request !== "undefined" && input instanceof Request ? input.url : input || ""), m = String((init && init.method) || "GET").toUpperCase();
    if (typeof AbortSignal !== "undefined" && AbortSignal.timeout && ((/\/rest\/v1\//.test(u) && (m === "GET" || m === "HEAD" || /\/rpc\//.test(u))) || /\/auth\/v1\/token/.test(u))) {
      const t = AbortSignal.timeout(window.__SB_REQ_WAIT || 30000), own = init && init.signal;
      const sig = !own ? t : AbortSignal.any ? AbortSignal.any([own, t]) : null;
      if (sig) init = Object.assign({}, init, {signal: sig});
    }
  } catch(e) {}
  const res = await fetch(input, init);
  if (res.status !== 401 && res.status !== 403 && res.status !== 400) return res;
  try {
    const url = String(typeof input === "string" ? input : (input && input.url) || "");
    if (!sb || !/\/(rest|storage|functions)\/v1\//.test(url) || typeof input !== "string") return res;
    const h = new Headers((init && init.headers) || {});
    const used = (h.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!used || used === key || used.split(".").length !== 3) return res;
    if (!SB_TOKEN_REFUSED.test(await res.clone().text())) return res;
    const tok = await sbRenewToken(used);
    if (!tok) return res;
    h.set("Authorization", "Bearer " + tok);
    return fetch(input, Object.assign({}, init, {headers: h}));
  } catch(e) { return res; }
};
/* SECURITY: an email link signs in by putting the session tokens in the address */
const SB_LINK_ASKED = "studioso:linkAsked";
const sbLinkAsked = () => { try { localStorage.setItem(SB_LINK_ASKED, String(Date.now())); } catch(e) {} };
function sbUrlSessionOk(url, params){
  const p = params || {};
  if (!p.access_token) return !!(p.error || p.error_description || p.error_code);
  let asked = 0, owner = null; try { asked = Number(localStorage.getItem(SB_LINK_ASKED)) || 0; owner = localStorage.getItem("studioso:owner"); } catch(e) {}
  if (asked && Date.now() - asked < 2 * 864e5) { try { localStorage.removeItem(SB_LINK_ASKED); } catch(e) {} return true; }
  const empty = ["courses", "tasks", "files", "notes", "decks", "events"].every(k => !Object.keys((state && state[k]) || {}).length);
  if ((!owner || owner === "none") && empty) return true;
  try { history.replaceState(null, "", location.pathname + location.search); } catch(e) {}
  setTimeout(() => toast("That sign-in link wasn't used, to keep this device's data safe. Sign in with your email and password, or the 6-digit code from the email."), 1500);
  return false;
}
// Back from signing in on the web (Google, Apple or Microsoft, or an email link): the address carries the sign-in. Someone who'd
// been using Studyboard without an account still gets signed in then, rather than having to press Sign In a second time.
function sbReturning(){
  try {
    const h = location.hash || "", q = location.search || "";
    if (/[#&](access_token|refresh_token|error_description|sb_ms)=/.test(h)) return true;
    if (!/[?&]code=/.test(q)) return false;
    const t = JSON.parse(localStorage.getItem(SB_OAUTH_TRIED) || "null");
    return !!(t && Date.now() - t.at < 30 * 60000);
  } catch (e) { return false; }
}
async function initSupabase(ask){
  const back = !ask && SB_HOSTED && sbReturning();
  const cfg = sbConfig() || ((ask || back) && SB_HOSTED ? SB_DEFAULT : null);
  if (!cfg) { syncLabel(); if (!sbLocalOnly() || ask) setTimeout(() => { if (!dlg.open || ask) sbSetupSheet(); }, ask ? 0 : 400); return; }
  if (sbLocalOnly() && !ask && !back) { syncLabel(); return; }
  if (!window.supabase) {
    try { await loadSupabaseLib(); }
    catch(e) {
      console.warn("Sign-in library failed to load:", e && e.message); syncLabel();
      if (ask) toast("Can't reach the sign-in service right now. Check your connection and try again.");
      return;
    }
  }
  if (!sb) {
    sb = window.supabase.createClient(cfg.url, cfg.key, {auth: Object.assign({persistSession: true, autoRefreshToken: true, detectSessionInUrl: sbUrlSessionOk, storageKey: "studioso-auth"}, authStorage() ? {storage: authStorage()} : {}), global: {fetch: sbFetch(cfg.key)}});
    sb.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") setTimeout(() => sbNewPasswordSheet(), 300);
      const u = session && session.user;
      if (u && sbLocalOnly()) { try { localStorage.removeItem(SB_CFG); } catch(e) {} }
      // a new user redraws at once, so what depends on who's signed in (the plan and Pro, the sync status) sees them
      if (u && (!sbUser || sbUser.id !== u.id)) { sbUser = u; setTimeout(startSupabaseSync, 0); setTimeout(() => { try { scheduleRender(); } catch(e) {} }, 0); setTimeout(() => { if (typeof aiProRefresh === "function") aiProRefresh().then(j => { if (j) try { scheduleRender(); } catch(e) {} }); }, 1200); }
      // (a saved sign-in that couldn't be renewed until now, and has ended: it's asked for again)
      else if (!u && !sbUser && sbHeld && event === "SIGNED_OUT") { sbHeld = ""; scheduleRender(); setTimeout(() => { if (!sbUser && !sbLeaving && !dlg.open) sbSignInSheet(); }, 200); }
      else if (!u && sbUser && event === "SIGNED_OUT") { sbHeld = ""; if (sbLeaving) SBC.del("rows", sbUser.id); ["brightspace", "canvas", "blackboard", "moodle", "schoology"].forEach(k => SBC.del("rows", "feed:" + k)); if (sbBackend.cur) sbBackend.cur(); sbUser = null; cloud.on = false; caps.assets = DESK ? deskAssets : null; syncLabel(); scheduleRender(); setTimeout(() => { if (!sbUser && !sbLeaving) sbSignInSheet(); }, 200); }
    });
  }
  // the web, back from Studyboard's Microsoft sign-in with its one-time token
  if (/(^#|&)sb_ms=/.test(location.hash)) {
    let bind = ""; try { bind = localStorage.getItem(SB_MS_BIND) || ""; localStorage.removeItem(SB_MS_BIND); localStorage.removeItem(SB_OAUTH_TRIED); } catch (e) {}
    const addr = location.href; try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    try { await sbOAuthFinish(addr, bind); setTimeout(() => toast("Signed in with Microsoft"), 300); }
    catch (e) { setTimeout(() => toast(sbOAuthWords(e && e.message, "azure")), 600); }
  }
  let session = null;
  // (read first: with no connection, renewing an old sign-in is tried for up to half a minute)
  if (!sbUser && await sbHeldRead() && !sbUser) { try { scheduleRender(); } catch(e) {} }
  try { const r = await sb.auth.getSession(); session = r.data && r.data.session; } catch(e) {}
  if (SB_LINK_ERR && !SB_LINK_ERR.shown) { SB_LINK_ERR.shown = true; try { history.replaceState(null, "", location.pathname); } catch(e) {} setTimeout(sbLinkErrorSheet, 500); }
  if (session) { if (!sbUser) { sbUser = session.user; startSupabaseSync(); setTimeout(() => { if (typeof aiProRefresh === "function") aiProRefresh().then(j => { if (j) try { scheduleRender(); } catch(e) {} }); }, 1200); } }
  else {
    // nobody signed in, and no saved sign-in at all (an expired or offline one doesn't count): the plan forgets the account from last time
    if (await sbHeldRead() === "" && !sbUser) fire("auth-none");
    syncLabel();
    // a saved sign-in that can't be renewed without a connection isn't asked for again: it renews itself once there is one
    if (sbHeld && !ask) return;
    setTimeout(() => { if (!ask && sbShareFirst()) { sbHelloAfterShare(0); return; } if ((ask || !dlg.open) && !sbUser) sbSignInSheet(sbNextMode || (ask ? undefined : "hello")); sbNextMode = ""; }, ask ? 0 : 400); }
}
// Opened from a share link: the shared deck, note or quiz shows first, and the welcome sheet once it's closed
const sbShareFirst = () => { try { if ((window.SBSETUP && SBSETUP.pending()) || (window.SBHUBS && SBHUBS.pending())) return true; return !!(window.SBGROUPS && SBGROUPS.sharePending && SBGROUPS.sharePending()); } catch (e) { return false; } };
function sbHelloAfterShare(n){
  if (sbUser || n > 900) return;
  try { if (localStorage.getItem("studioso:welcomed")) return; } catch (e) { return; }
  // (and not in the middle of studying what was shared)
  if (dlg.open || sbShareFirst() || (typeof ui !== "undefined" && ui.fc)) { setTimeout(() => sbHelloAfterShare(n + 1), 800); return; }
  setTimeout(() => { if (!dlg.open && !sbUser && !(typeof ui !== "undefined" && ui.fc)) sbSignInSheet("hello"); else sbHelloAfterShare(n + 1); }, 600);
}
// Settings, sharing, reminders and so on call this to let someone sign in or make an account
function sbAsk(){ if (sb) sbSignInSheet(); else if (sbConfig() || SB_HOSTED) { toast("Connecting…"); initSupabase(true); } else sbSetupSheet(); }
const SBGUEST = window.SBGUEST = (() => {
  const K = "studyboard:guest:";
  const get = k => { try { return localStorage.getItem(K + k); } catch(e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(K + k, String(v)); } catch(e) {} };
  const is = () => SB_HOSTED && sbLocalOnly() && !sbUser && !(typeof inPreview === "function" && inPreview());
  const hasData = () => ["courses", "tasks", "notes", "decks", "files"].some(k => Object.keys((state && state[k]) || {}).length);
  function signUp(mode){
    mode = mode === "signin" ? "signin" : "signup";
    if (sb) { sbSignInSheet(mode); return; }
    sbNextMode = mode; toast("Connecting…"); initSupabase(true);
  }
  function sheet(lead){
    openSheet(`<div class="sheet">${head("Save Your Planner")}<div class="sheet-body">
      <p style="margin:0">${esc(lead || "Your planner is only on this device right now.")} A free Studyboard account keeps it safe online, even if you clear your browser or lose this device, and puts it on your phone and laptop too.</p>
      <p class="mini" style="margin:0">Everything you've made here comes with you into the new account.</p>
    </div><div class="sheet-foot"><button type="button" class="btn" data-guest="signin">I Have an Account</button><span class="spacer"></span><button type="button" class="btn" data-guest="later">Not Now</button><button type="button" class="btn primary" data-guest="signup">Create a Free Account</button></div></div>`);
    dlg.querySelectorAll("[data-guest]").forEach(b => b.addEventListener("click", () => {
      const v = b.dataset.guest; dlg.close(); set("asked", Date.now());
      if (v !== "later") setTimeout(() => signUp(v), 120);
    }));
  }
  function nudge(key, lead){
    if (!is() || !hasData()) return;
    if (key !== "later" && get("did:" + key)) return;
    let tries = 0;
    const go = () => {
      if (!is()) return;
      { const t = document.getElementById("toast"); if (t && t.classList.contains("show") && ++tries < 20) { setTimeout(go, 3000); return; } }
      if (key !== "later") set("did:" + key, 1);
      set("asked", Date.now());
      toast(lead || "Your planner is only on this device.", null, {label: "Save It", fn: () => sheet(lead)});
    };
    if (typeof dlg !== "undefined" && dlg.open) dlg.addEventListener("close", () => setTimeout(go, 500), {once: true}); else go();
  }
  function remind(){
    if (!is()) return;
    const since = Number(get("since")) || 0; if (!since) { set("since", Date.now()); return; }
    const asked = Number(get("asked")) || 0;
    if (Date.now() - since > 3 * 864e5 && Date.now() - asked > 7 * 864e5) nudge("later", "Your planner is still only on this device. Save it to a free account so you can't lose it.");
  }
  return {is, hasData, signUp, sheet, nudge, remind, chose: () => set("since", Date.now())};
})();
document.addEventListener("click", e => { if (e.target.closest && e.target.closest("#guestBadge,#guestBadgeSide")) SBGUEST.sheet(); });
setTimeout(() => { try { SBGUEST.remind(); } catch(e) {} }, 6000);
/* Whose data is on this device */
const OWNER = "studioso:owner";
const AI_KEYS_OWNER = "studyboard:aiKeysOwner";
const NO_OWNER = "none";
// Set when a fresh install starts from the copy in the Studyboard folder (deskBoot)
const FOLDER_FROM = "studyboard:folderFrom";
/* Signing out (or deleting the account) erases this device's copy. LEAVING tells the other open tabs at once, so they stop saving
   their copy back; when the owner becomes "none" they reload empty. An expired sign-in doesn't do this: it keeps the data */
const LEAVING = "studyboard:leaving";
let sbLeaving = false;
function sbLeave(){ sbLeaving = true; try { localStorage.setItem(LEAVING, String(Date.now())); } catch(e) {} }
window.addEventListener("storage", e => {
  try {
    if (e.key === LEAVING && e.newValue && !sbLeaving) {
      sbLeaving = true; deviceWiping = true; clearTimeout(spillT); spillQ = null;
      // the tab that signed out normally finishes within seconds; if it was closed first, this one finishes the job
      setTimeout(async () => { try { if (localStorage.getItem(OWNER) !== NO_OWNER) { await sbForgetSession(); await wipeDeviceData(); } } catch(x) {} location.reload(); }, 20000);
    }
    if (e.key === OWNER && e.newValue === NO_OWNER && e.oldValue !== NO_OWNER) { deviceWiping = true; clearTimeout(spillT); spillQ = null; location.reload(); }
  } catch(x) {}
});
// One at a time (a slow start is retried, and the question below can wait on the person)
let claimRun = null;
function claimDevice(uid){ return claimRun || (claimRun = claimDevice0(uid).finally(() => { claimRun = null; })); }
async function claimDevice0(uid){
  let owner = null; try { owner = localStorage.getItem(OWNER); } catch(e) {}
  try {
    const keysOwner = localStorage.getItem(AI_KEYS_OWNER);
    if (keysOwner ? keysOwner !== uid : (owner && owner !== uid)) aiWipeLocal();
    localStorage.setItem(AI_KEYS_OWNER, uid);
  } catch(e) {}
  if (owner === uid) return;
  // another account's synced copy (an expired sign-in keeps it: see the merge bases in sbBackend) doesn't stay once someone else signs in
  if (owner && owner !== NO_OWNER) { SBC.del("rows", owner); SBC.del("rows", "pb:" + owner); }
  const kinds = ["courses", "tasks", "files", "notes", "decks", "events"], has = () => kinds.some(k => Object.keys(state[k] || {}).length);
  const KIND_OF = {courses: "course", tasks: "task", files: "file", notes: "note", decks: "deck", events: "event"};
  // "none": signing out erased the last account's copy. Work made here since (marked by applyChanges) was made while nobody
  // was signed in: it may be this person's or someone else's on a shared computer, so they're asked. Anything else is left over
  // from the old account and is set aside, as before
  let made = false; try { made = !!localStorage.getItem(OUT_WORK); } catch(e) {}
  const unclaimed = owner === NO_OWNER && made;
  let adopt = !owner;
  if (unclaimed && has()) {
    const n = kinds.reduce((t, k) => t + Object.keys(state[k] || {}).length, 0);
    adopt = await askBox({title: "Add What You Made While Signed Out?", text: `This device has ${plural0(n, "item")} made while nobody was signed in. Add ${n === 1 ? "it" : "them"} to this account? If ${n === 1 ? "it's" : "they're"} someone else's, keep ${n === 1 ? "it" : "them"} separate: ${n === 1 ? "it goes" : "they go"} into a device backup instead.`, yes: "Add to My Account", no: "Keep Separate"}) === true;
  }
  if (owner && owner !== uid && !adopt) {
    if (has()) {
      let kept = false;
      try { await saveDeviceBackup(Object.assign(backupSnap(), {note: unclaimed ? "Made on this device while signed out" : "Left on this device by another account"}), true); kept = true; } catch(e) { console.warn("set-aside backup", e); }
      if (!kept) { try { saveBlob(`studyboard-${unclaimed ? "signed-out" : "other-account"}-${todayISO()}.json`, JSON.stringify(Object.assign({app: "studyboard"}, exportArrays()), null, 1), "application/json"); setTimeout(() => toast(unclaimed ? "What was made here while signed out was saved as a file in your Downloads before your account's data loaded." : "This device held another account's data. It was saved as a file in your Downloads before your account's data loaded."), 1300); } catch(e) {} }
    }
    const hadData = has();
    state = {courses:{}, tasks:{}, files:{}, notes:{}, decks:{}, events:{}, trash:{}, settings:{capacity:15}, updated:0};
    try { localStorage.removeItem(OUTBOX); localStorage.removeItem(LS_TRASH); outboxOwn.clear(); } catch(e) {}
    saveLocal();
    if (hadData) { try { setTimeout(() => toast(unclaimed ? "What was made here while signed out was set aside in a device backup, and your account's data is loading." : "This device still held another account's data. It was set aside in a device backup, and your account's data is loading."), 1200); } catch(e) {} }
  } else if (adopt && has()) {
    let synced = false;
    try { synced = !!(await SBC.get("rows", uid)); } catch(e) {}
    let from = ""; try { from = localStorage.getItem(FOLDER_FROM) || ""; } catch(e) {}
    const restored = !!from, otherAccount = restored && from !== "none" && from !== "?" && from !== uid;
    if (!synced) {
      let gone = null;
      if (!otherAccount) {
        try {
          const all = kinds.flatMap(k => Object.keys(state[k] || {}).map(id => [KIND_OF[k], id]));
          const seen = new Set();
          for (let i = 0; i < all.length; i += 150) {
            const part = all.slice(i, i + 150);
            const {data, error} = await sb.from("studyboard_deletions").select("kind,id").in("id", part.map(x => x[1]));
            if (error) throw error;
            (data || []).forEach(d => seen.add(d.kind + "|" + d.id));
          }
          gone = seen;
        } catch(e) { console.warn("deletion check", e); }
      }
      if (otherAccount || (restored && !gone)) {
        try { await saveDeviceBackup(Object.assign(backupSnap(), {note: otherAccount ? "Restored from the Studyboard folder, written by another account" : "Restored from the Studyboard folder"}), true); } catch(e) { console.warn("set-aside backup", e); }
        state = {courses:{}, tasks:{}, files:{}, notes:{}, decks:{}, events:{}, trash:{}, settings: state.settings || {capacity:15}, updated:0};
        try { localStorage.removeItem(OUTBOX); outboxOwn.clear(); } catch(e) {}
        saveLocal();
        setTimeout(() => { try { toast("An older copy found in your Studyboard folder was kept in a device backup instead of being added to your account. Restore it from Settings if you need it."); } catch(e) {} }, 1500);
      } else {
        const out = gone || new Set();
        const deadCourses = new Set(Object.keys(state.courses || {}).filter(id => out.has("course|" + id)));
        const isGone = (k, o) => out.has(KIND_OF[k] + "|" + o.id) || (k !== "courses" && o.courseId && deadCourses.has(o.courseId));
        const drop = kinds.flatMap(k => Object.values(state[k] || {}).filter(o => o && o.id && isGone(k, o)).map(o => [k, o.id]));
        if (drop.length) {
          try { await saveDeviceBackup(Object.assign(backupSnap(), {note: "Before leaving out what the account had deleted"}), true); } catch(e) { console.warn("set-aside backup", e); }
          drop.forEach(([k, id]) => { delete state[k][id]; });
          saveLocal();
          setTimeout(() => { try { toast(`${plural0(drop.length, "item")} you'd deleted in your account ${drop.length === 1 ? "was" : "were"} left out, so ${drop.length === 1 ? "it stays" : "they stay"} deleted.`); } catch(e) {} }, 1500);
        }
        kinds.forEach(k => Object.values(state[k] || {}).forEach(o => { if (o && o.id) outboxAdd(KIND_OF[k], o.id, o); }));
        // Recently Deleted comes along too (too-big entries stay on this device, as always)
        Object.values(state.trash || {}).forEach(e => { if (e && e.id && !e.local) outboxAdd("trash", e.id, e); });
      }
    }
  }
  try { localStorage.setItem(OWNER, uid); localStorage.removeItem(FOLDER_FROM); localStorage.removeItem(OUT_WORK); outWorkSeen = false; } catch(e) {}
}
let sbStartGen = 0, sbStartTries = 0;
/* What connecting is waiting on, shown under "reconnecting…" in Settings */
const SB_DIAG = window.SB_DIAG = {step: "", since: 0, err: "", errAt: 0, tries: 0, startedAt: 0};
const sbStep = step => { if (SB_DIAG.step !== step) { SB_DIAG.step = step; SB_DIAG.since = Date.now(); } };
function sbDiagHtml(){
  if (cloud.on) return "";
  const ago = t => { const s = Math.max(0, Math.round((Date.now() - t) / 1000)); return s < 90 ? s + "s" : Math.round(s / 60) + " min"; };
  const net = typeof navigator !== "undefined" && navigator.onLine === false ? "This device is offline. " : "";
  const step = SB_DIAG.step ? `Waiting on: ${esc(SB_DIAG.step)} (${ago(SB_DIAG.since)})` : "Waiting to start";
  const err = SB_DIAG.err ? `<br>Last problem (${ago(SB_DIAG.errAt)} ago): ${esc(SB_DIAG.err.slice(0, 220))}` : "";
  return `<div class="cap-row sb-diag"><span style="flex:1" class="mini">${net}${step}${SB_DIAG.tries ? ` · attempt ${SB_DIAG.tries}` : ""}${err}</span><button class="btn small" data-act="sb-retry">Try Again</button></div>`;
}
setInterval(() => { try { const d = document.querySelector(".sb-diag"); if (!d) return; const h = sbDiagHtml(); if (!h) d.remove(); else if (d.outerHTML !== h) d.outerHTML = h; } catch(e) {} }, 2000);
function sbRetryNow(){
  SB_DIAG.err = ""; sbStartTries = 0;
  sbStartGen++; sbStarting = false;
  startSupabaseSync();
}
async function startSupabaseSync(){
  if (sbStarting || !sbUser) return;
  sbStarting = true;
  // Accounts are for people 13 and older: the birthday question comes first, right after signing in, and nothing on this
  // device is sent to the account until it's answered (under 13 or Sign Out: never)
  if (window.SBUNAME && SBUNAME.ageReady) {
    const me = sbUser.id;
    let fine = true; try { fine = await SBUNAME.ageReady(); } catch(e) {}
    if (!fine || !sbUser || sbUser.id !== me) { sbStarting = false; return; }
  }
  const gen = ++sbStartGen;
  SB_DIAG.tries++; SB_DIAG.startedAt = Date.now(); sbStep("Checking this device");
  const dog = setTimeout(() => { if (gen === sbStartGen && sbStarting) { SB_DIAG.err = `Timed out after 25s at "${SB_DIAG.step}"`; SB_DIAG.errAt = Date.now(); sbStarting = false; if (!cloud.on) setTimeout(startSupabaseSync, 500); } }, 25000);
  try {
    await claimDevice(sbUser.id);
    sbStep("Checking your account");
    const backend = await sbBackend(sb, sbUser.id);
    if (gen !== sbStartGen) return;
    if (backend.alive()) {
      caps.assets = DESK ? deskAssets : sbAssets;
      sbStep("Reading your settings");
      await connectBackend(backend);
      sbStep(""); SB_DIAG.err = ""; SB_DIAG.tries = 0;
      sbStartTries = 0;
      scheduleRender();
      if (DESK) setTimeout(deskPromote, 1500);
    }
  } catch(e) {
    console.warn("Sync failed", e);
    if (gen !== sbStartGen) return;
    SB_DIAG.err = `${SB_DIAG.step || "Connecting"}: ${String((e && (e.message || e.code)) || e || "unknown error")}`; SB_DIAG.errAt = Date.now();
    cloud.on = false; syncLabel();
    const m = String(e && e.message || "");
    if (/relation .*items.* does not exist|Could not find the table/i.test(m)) toast(SB_HOSTED ? "Studyboard's online sync isn't ready yet. Your work is saved on this device." : "Your server isn't set up yet. Run the setup SQL from the guide, then reload.");
    else {
      if (!/fetch|network/i.test(m)) toast("Couldn't load your online data just now. Your work is saved on this device and will sync later.");
      if (sbStartTries < 4) setTimeout(() => { if (!cloud.on) startSupabaseSync(); }, 3000 * Math.pow(2, sbStartTries++));
    }
  } finally {
    clearTimeout(dog);
    if (gen === sbStartGen) sbStarting = false;
  }
}
/* Lean sync Keeps what Supabase sends small, so it stays free for a lot of students */
const SBC = {
  db: null,
  // wait: how long opening may take (iPhones can be slow to open IndexedDB at launch)
  open(wait){
    if (this.db) return this.db;
    const p = this.db = new Promise((ok, no) => {
      try {
        const r = indexedDB.open("studyboard-sync", 1);
        let late = false; const t = setTimeout(() => { late = true; no(new Error("device copy unavailable")); }, wait || window.__SBC_WAIT || 4000);
        r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains("rows")) d.createObjectStore("rows"); if (!d.objectStoreNames.contains("backups")) d.createObjectStore("backups"); };
        r.onsuccess = () => { clearTimeout(t); const d = r.result; if (late) { try { d.close(); } catch(e) {} return; }
          d.onversionchange = () => { try { d.close(); } catch(e) {} if (this.db === p) this.db = null; }; ok(d); };
        r.onerror = () => { clearTimeout(t); no(r.error); };
      } catch(e) { no(e); }
    }).catch(e => { if (this.db === p) this.db = null; throw e; });
    return this.db;
  },
  async run(store, mode, fn, wait){
    const d = await this.open(wait);
    return new Promise((ok, no) => { const tx = d.transaction(store, mode), st = tx.objectStore(store); const req = fn(st); tx.oncomplete = () => ok(req && "result" in req ? req.result : undefined); tx.onerror = tx.onabort = () => no(tx.error); });
  },
  get(store, key){ return this.run(store, "readonly", s => s.get(key)).catch(() => undefined); },
  // Like get, but a failure to open or read throws instead of looking like "nothing saved"
  getStrict(store, key, wait){ return this.run(store, "readonly", s => s.get(key), wait); },
  put(store, key, val){ return this.run(store, "readwrite", s => s.put(val, key)).catch(e => console.warn("device copy", e)); },
  putStrict(store, key, val){ return this.run(store, "readwrite", s => s.put(val, key)); },
  del(store, key){ return this.run(store, "readwrite", s => s.delete(key)).catch(() => {}); },
  all(store){ return this.run(store, "readonly", s => s.getAll()).catch(() => []); },
  keys(store){ return this.run(store, "readonly", s => s.getAllKeys()).catch(() => []); }
};
// This device's id (shared with the device list in Studyboard Pro)
function sbDevice(){
  let id = ""; try { id = localStorage.getItem("studyboard:deviceId") || ""; if (!id) { id = crypto.randomUUID ? crypto.randomUUID() : uid() + uid(); localStorage.setItem("studyboard:deviceId", id); } } catch(e) {}
  return id.slice(0, 64) || "web";
}
const SB_OVERLAP = 2 * 60000, SB_FULL_EVERY = 7 * 864e5, SB_DELTA_MAX_AGE = 30 * 864e5, SB_REALTIME_IDLE = 60000;
const SB_STATS = {mode: "", full: 0, delta: 0, rows: 0, at: 0};
async function sbBackend(client, userId){
  const T = "items", KINDS = ["task", "course", "file", "note", "deck", "event", "trash", "meta"];
  const blank = () => { const o = {}; KINDS.forEach(k => { o[k] = new Map(); }); return o; };
  let cache = blank();
  const listeners = {task: [], course: [], file: [], note: [], deck: [], event: [], trash: []};
  const snapOf = kind => ({docs: [...cache[kind].entries()].map(([id, d]) => ({id, data: () => d}))});
  const emit = kind => { if (!(listeners[kind] || []).length) return; show(kind); listeners[kind].forEach(f => { try { f(snapOf(kind)); } catch(e) { console.warn(e); } }); };
  const saved = {cursor: "", fullAt: 0, at: 0};
  // What this server can do. Only "there's no such table or column" means no: a request that failed (a weak connection) stops
  // connecting instead, and it's tried again. Taking it for a no would turn off the check that stops one device overwriting another
  const has = async (table, col) => {
    const {error} = await client.from(table).select(col).limit(1);
    if (!error) return true;
    if (/^(42P01|42703|PGRST20[0-5])$/.test(error.code || "") || /does not exist|could not find the/i.test(error.message || "")) return false;
    throw sbErr(error);
  };
  const lean = await has("studyboard_deletions", "id"), revCol = await has(T, "rev");
  const COLS = "kind,id,data,updated_at" + (revCol ? ",rev" : "");
  const revs = new Map();
  // pbase: the version each unsent edit started from. It has to be what was on screen when the edit was made: a newer version
  // that was only fetched would make another device's changes look like ones this edit took out
  let pbase = new Map();
  // prior: this device's copy of the account from before connecting (what the screen shows until a kind is in "shown")
  let prior = null;
  const shown = new Set(), touched = new Set();
  const foreign = new Set();
  // Bumped each time this device edits an item, so a save that lands after a newer edit leaves that edit's base in place
  const edits = new Map();
  const bkey = (kind, id) => kind === "meta" ? "meta:planner" : kind + ":" + id;
  const skewKey = "studioso:skew";
  let skew = 0; try { skew = Number(localStorage.getItem(skewKey)) || 0; } catch(e) {}
  if (revCol) {
    try { const t0 = Date.now(), {data: now, error} = await client.rpc("studyboard_clock"); if (!error && now) { const k = SyncMerge.skewFrom(now, t0, Date.now()); if (Math.abs(k) < 30 * 864e5) { skew = k; try { localStorage.setItem(skewKey, String(k)); } catch(e) {} } } } catch(e) {}
  }
  const noteForeign = (kind, id, data) => { const k = bkey(kind, id), b = pbase.get(k); if (b && !SyncMerge.eq(b.data, data)) foreign.add(k); };
  let pbT = 0;
  const waiting = (k, ob) => k in ob || (k === "meta:planner" && "meta:meta" in ob);
  // The record is shared by every open tab: another tab's bases stay in it while its edits wait
  const pbWrite = () => SBC.run("rows", "readwrite", st => { const key = "pb:" + userId, g = st.get(key); g.onsuccess = () => {
    const ob = outboxGet(), s = g.result, others = s && s.v === 1 ? (s.items || []).filter(([k]) => !touched.has(k) && !pbase.has(k) && waiting(k, ob)) : [];
    const done = [...touched].filter(k => !pbase.has(k));
    st.put({v: 1, items: [...others, ...pbase.entries()]}, key).onsuccess = () => done.forEach(k => { if (!pbase.has(k)) touched.delete(k); });
  }; }).catch(e => console.warn("device copy", e));
  const pbSave = wait => { clearTimeout(pbT); pbT = setTimeout(pbWrite, wait == null ? 150 : wait); };
  const pbLoad = async () => {
    try {
      const s = await SBC.get("rows", "pb:" + userId), ob = outboxGet();
      if (s && s.v === 1) (s.items || []).forEach(([k, v]) => { if (!pbase.has(k) && !touched.has(k) && waiting(k, ob)) pbase.set(k, v); });
    } catch(e) {}
  };
  await pbLoad();
  // The version the screen had for an item nothing is noted for. "unknown": there's no telling, so the server's version and this
  // device's are merged keeping both
  const priorBase = (kind, id) => {
    const k = bkey(kind, id), m = prior && prior.rows[kind];
    if (m) return {rev: m.has(id) ? prior.revs.get(k) || 0 : 0, data: m.has(id) ? m.get(id) : null, at: null};
    return {rev: 0, data: null, at: null, unknown: true};
  };
  // Every waiting change gets its base before the screen moves on to newer versions
  const noteWaiting = kind => {
    Object.keys(outboxGet()).forEach(key => {
      const k = key === "meta:meta" ? "meta:planner" : key, i = k.indexOf(":"), kd = k.slice(0, i);
      if ((kind && kd !== kind) || kd === "trash" || kd === "backup" || pbase.has(k) || !cache[kd]) return;
      pbase.set(k, shown.has(kd) ? {rev: 0, data: null, at: null, unknown: true} : priorBase(kd, k.slice(i + 1)));
    });
  };
  const show = kind => { if (shown.has(kind)) return; noteWaiting(kind); shown.add(kind); pbSave(); persist(); };
  let persistT = 0, persistBy = 0, archAsked = true;
  // (not before the screen has all of it: the next launch takes this copy for what the screen showed)
  const persist = () => { if (KINDS.some(k => !shown.has(k))) return; const now = Date.now(); if (!persistBy) persistBy = now + 4000; clearTimeout(persistT); persistT = setTimeout(() => {   // (a steady run of changes can't put it off for good)
    persistBy = 0; const rows = {}; KINDS.forEach(k => { rows[k] = [...cache[k].entries()]; });
    SBC.put("rows", userId, {v: 1, cursor: saved.cursor, fullAt: archAsked ? saved.fullAt : 0, at: saved.at, rows, revs: [...revs.entries()]});
  }, Math.max(0, Math.min(1500, persistBy - now))); };
  const later = (a, b) => !a ? b || "" : !b ? a : (Date.parse(b) > Date.parse(a) ? b : a);
  // Pages overlap, so a row deleted or saved elsewhere meanwhile (which moves the later ones up) can't make one be skipped
  const nextPage = (from, got) => from + got - 50;
  // Rows are fetched in full first, then shown in one step ("land"), so the screen and the cache never differ
  const loadAll = async () => {
    const fresh = blank(), got = new Map(), had = new Map(revs); let cursor = "", n = 0;
    for (let from = 0; ;) {
      const {data, error} = await client.from(T).select(COLS).neq("kind", "backup").order("kind").order("id").range(from, from + 999);
      if (error) throw sbErr(error);
      (data || []).forEach(r => { if (fresh[r.kind]) { if (!fresh[r.kind].has(r.id)) n++; fresh[r.kind].set(r.id, r.data); if (r.rev != null) got.set(bkey(r.kind, r.id), r.rev); } cursor = later(cursor, r.updated_at); });
      if (!data || data.length < 1000) break;
      from = nextPage(from, data.length);
    }
    // what this device saved or was told of while the pages came in is newer than the pages
    revs.forEach((v, k) => {
      if (had.get(k) === v || (got.get(k) || 0) >= v) return;
      const i = k.indexOf(":"), kd = k.slice(0, i), id = k.slice(i + 1);
      if (cache[kd] && cache[kd].has(id)) { fresh[kd].set(id, cache[kd].get(id)); got.set(k, v); }
    });
    revs.clear(); got.forEach((v, k) => revs.set(k, v));
    cache = fresh;
    saved.cursor = cursor || "1970-01-01T00:00:00Z"; saved.fullAt = saved.at = Date.now();
    Object.assign(SB_STATS, {mode: lean ? "lean" : "full", full: SB_STATS.full + 1, rows: n, at: Date.now()});
    persist();
    return n;
  };
  const pullDelta = async () => {
    const since = new Date(Date.parse(saved.cursor) - SB_OVERLAP).toISOString();
    const got = new Map(), had = new Map(revs), rows = [], dels = [], changed = new Set(); let cursor = saved.cursor, n = 0;
    for (let from = 0; ;) {
      const {data, error} = await client.from(T).select(COLS).neq("kind", "backup").gt("updated_at", since).order("updated_at").range(from, from + 999);
      if (error) throw sbErr(error);
      (data || []).forEach(r => rows.push(r));
      if (!data || data.length < 1000) break;
      from = nextPage(from, data.length);
    }
    for (let from = 0; ;) {
      const {data, error} = await client.from("studyboard_deletions").select("kind,id,deleted_at").gt("deleted_at", since).order("deleted_at").range(from, from + 999);
      if (error) throw sbErr(error);
      (data || []).forEach(d => dels.push(d));
      if (!data || data.length < 1000) break;
      from = nextPage(from, data.length);
    }
    rows.forEach(r => {
      cursor = later(cursor, r.updated_at); n++;
      if (!cache[r.kind]) return;
      const k = bkey(r.kind, r.id);
      got.set(r.kind + "|" + r.id, r.updated_at);
      // saved again since this page was fetched: keep that. (A lower number that was already lower before the check began is a row
      // that was deleted and brought back somewhere else: it starts again at 1, and it is the newest there is)
      if (r.rev != null && r.rev < (revs.get(k) || 0) && revs.get(k) !== had.get(k)) return;
      if (r.rev != null) revs.set(k, r.rev);
      if (JSON.stringify(cache[r.kind].get(r.id)) !== JSON.stringify(r.data)) { cache[r.kind].set(r.id, r.data); changed.add(r.kind); noteForeign(r.kind, r.id, r.data); }
    });
    dels.forEach(d => {
      cursor = later(cursor, d.deleted_at);
      const back = got.get(d.kind + "|" + d.id);
      if (back && Date.parse(back) >= Date.parse(d.deleted_at)) return;
      if (cache[d.kind] && cache[d.kind].delete(d.id)) changed.add(d.kind);
    });
    saved.cursor = cursor; saved.at = Date.now();
    Object.assign(SB_STATS, {mode: "lean", delta: SB_STATS.delta + 1, rows: n + dels.length, at: Date.now()});
    persist();
    return changed;
  };
  let started = false;
  {
    sbStep("Reading the copy on this device");
    const s = await SBC.get("rows", userId);
    // whatever its age, it's what the screen shows until the account's own rows are in
    if (s && s.v === 1 && s.rows) { prior = {rows: {}, revs: new Map(s.revs || [])}; KINDS.forEach(k => { prior.rows[k] = new Map(s.rows[k] || []); }); }
    if (lean && s && s.v === 1 && s.cursor && Date.now() - (s.fullAt || 0) < SB_FULL_EVERY && Date.now() - (s.at || 0) < SB_DELTA_MAX_AGE) {
      cache = blank(); KINDS.forEach(k => { (s.rows[k] || []).forEach(([id, d]) => cache[k].set(id, d)); });
      (s.revs || []).forEach(([k, v]) => revs.set(k, v));
      saved.cursor = s.cursor; saved.fullAt = s.fullAt; saved.at = s.at || 0;
      sbStep("Fetching recent changes");
      try { await pullDelta(); started = true; } catch(e) { console.warn("Delta sync failed, loading everything", e); }
    }
  }
  if (!started) {
    sbStep("Loading all your data");
    const n = await loadAll();
    if (lean) {
      let packErr = null;
      try { const {data, error} = await client.rpc("studyboard_restore_archive"); if (error) throw error; if (Number(data) > 0) { toast("Welcome back! Your planner has been restored."); await loadAll(); } }
      // (a server without it goes on, but the next launch loads everything and asks again: a planner put away is never taken for an empty one)
      catch(e) { if (/^(PGRST202|42883)$/.test((e && e.code) || "") || /does not exist|could not find|schema cache/i.test(String(e && e.message))) archAsked = false; else packErr = e; }
      if (packErr) throw packErr;
    }
  }
  const baseOf = (kind, id) => pbase.get(bkey(kind, id)) || (kind !== "backup" && kind !== "trash" && !shown.has(kind) ? priorBase(kind, id) : null) || {rev: revs.get(bkey(kind, id)) || 0, data: cache[kind] && cache[kind].has(id) ? cache[kind].get(id) : null, at: null};
  const mopts = (b, theirsAt) => ({mineAt: b.at, theirsAt, skew, now: Date.now()});
  const learnSkew = (serverNow, t0) => {
    const k = SyncMerge.skewFrom(serverNow, t0, Date.now());
    if (serverNow && Math.abs(k) < 30 * 864e5) { skew = k; try { localStorage.setItem(skewKey, String(k)); } catch(e) {} }
  };
  const settle = (kind, id, d, rev, e0) => {
    const k = bkey(kind, id), p = pbase.get(k);
    if (rev != null) revs.set(k, rev);
    if (cache[kind]) { cache[kind].set(id, d); persist(); }
    // an edit made while this save was on its way is based on what was just saved, not on whatever the server has when it is sent
    if (p && edits.get(k) !== e0) pbase.set(k, {rev: revs.get(k) || 0, data: d == null ? null : JSON.parse(JSON.stringify(d)), at: p.at}); else pbase.delete(k);
    foreign.delete(k); pbSave();
  };
  const plainUpsert = async (kind, id, d) => {
    const {data, error} = await client.from(T).upsert({user_id: userId, kind, id, data: d, updated_at: new Date().toISOString()}, {onConflict: "user_id,kind,id"}).select("updated_at");
    if (error) throw sbErr(error);
    return data && data[0] && data[0].updated_at;
  };
  const mine = () => { if (!sbUser || sbUser.id !== userId) throw sbErr({message: "Signed out of the account this change belongs to", status: 401}); };
  const upsert = async (kind, id, d, o) => {
    mine();
    o = o || {};
    const k = bkey(kind, id), e0 = edits.get(k);
    if (kind === "backup" || kind === "trash") { await plainUpsert(kind, id, d); if (cache[kind]) { cache[kind].set(id, d); persist(); } return; }
    let b = baseOf(kind, id), cur = d, info = null, theirs = null;
    const floor = x => kind === "meta" && x && b.data && b.data.schema > x.schema ? Object.assign({}, x, {schema: b.data.schema}) : x;
    cur = floor(cur);
    if (kind === "meta" && cur && cur.settings && b.data && b.data.settings) {
      const keepKeys = ["noteBoards", "noteBoardsGone", "photoThemes", "photoGone", "style", "comp", "owned"], fix = {};
      keepKeys.forEach(k => { if (cur.settings[k] === undefined && b.data.settings[k] !== undefined) fix[k] = b.data.settings[k]; });
      if (Object.keys(fix).length) cur = Object.assign({}, cur, {settings: Object.assign({}, cur.settings, fix)});
    }
    if (b.unknown) {
      const has = cache[kind] && cache[kind].has(id), row = has ? cache[kind].get(id) : null;
      if (has) {
        const r = info = SyncMerge.mergeItem(kind, null, cur, row, mopts(b, null));
        if (r.state === "theirs" || r.state === "same") { settle(kind, id, row, null, e0); return {merged: row, merge: r}; }
        cur = floor(r.merged);
      }
      b = {rev: has ? revs.get(k) || 0 : 0, data: row, at: b.at};
    }
    if (revCol && !upsert.noRpc) {
      for (let tries = 0; tries < 5; tries++) {
        const t0 = Date.now();
        const {data: res, error} = await client.rpc("studyboard_item_put", {p_kind: kind, p_id: id, p_data: cur, p_base_rev: b.rev || 0, p_device: sbDevice(), p_edited_at: b.at ? new Date(b.at + skew).toISOString() : null});
        if (error) {
          if (/PGRST202|42883|could not find the function/i.test((error.code || "") + " " + (error.message || ""))) { upsert.noRpc = true; break; }
          throw sbErr(error);
        }
        learnSkew(res.now, t0);
        if (res.ok) { settle(kind, id, cur, res.rev, e0); return info ? {merged: cur, merge: info} : (res.restored ? {merged: cur, merge: {state: "restored", title: SyncMerge.titleOf(kind, cur)}} : undefined); }
        theirs = res.data;
        const r = SyncMerge.mergeItem(kind, b.data, cur, theirs, mopts(b, res.edited_at || res.updated_at));
        info = info ? Object.assign(r, {conflict: r.conflict || info.conflict}) : r;
        cache[kind] && cache[kind].set(id, theirs);
        b = {rev: res.rev, data: theirs, at: b.at};
        cur = floor(cur);
        if (r.state === "theirs" || r.state === "same") { settle(kind, id, theirs, res.rev, e0); return {merged: theirs, merge: info}; }
        cur = r.merged;
      }
      if (!upsert.noRpc) throw sbErr({message: "Couldn't settle a sync conflict, will retry", status: 503});
    }
    if (o.outbox || foreign.has(k) || kind === "meta" || revCol) {
      const {data: row, error} = await client.from(T).select("data,updated_at").eq("user_id", userId).eq("kind", kind).eq("id", id).maybeSingle();
      if (error) throw sbErr(error);
      if (row && !SyncMerge.eq(row.data, b.data)) {
        const r = SyncMerge.mergeItem(kind, b.data, cur, row.data, mopts(b, row.updated_at));
        if (r.state === "theirs" || r.state === "same") { settle(kind, id, row.data, null, e0); return {merged: row.data, merge: r}; }
        info = r; cur = r.merged;
      }
    }
    const at = await plainUpsert(kind, id, cur);
    if (at && lean) learnSkew(at, Date.now() - 200);
    settle(kind, id, cur, null, e0);
    return info && !SyncMerge.eq(cur, d) ? {merged: cur, merge: info} : undefined;
  };
  const remove = async (kind, id, o) => {
    mine();
    o = o || {};
    const k = bkey(kind, id);
    let b = baseOf(kind, id), keep = null;
    // no telling which version was deleted: the copy in Recently Deleted says. Another one is left alone, not deleted
    if (b.unknown) {
      const row = cache[kind] && cache[kind].get(id), same = row && Object.values(state.trash || {}).some(e => (e.items || []).some(x => x && x.kind === kind && x.id === id && SyncMerge.eq(norm(kind, clone(x.data)), norm(kind, Object.assign(clone(row), {id})))));
      if (row && !same) { pbase.delete(k); foreign.delete(k); pbSave(); return {merged: row, merge: {state: "restored", title: SyncMerge.titleOf(kind, row), kept: true}}; }
      b = {rev: row ? revs.get(k) || 0 : 0, data: row || null, at: b.at};
    }
    if (kind === "backup" || kind === "trash") {
      const {error} = await client.from(T).delete().eq("user_id", userId).eq("kind", kind).eq("id", id);
      if (error) throw sbErr(error);
      if (cache[kind]) { cache[kind].delete(id); persist(); }
      return;
    }
    if (revCol && !upsert.noRpc) {
      for (let tries = 0; tries < 3 && !keep; tries++) {
        const {data: res, error} = await client.rpc("studyboard_item_delete", {p_kind: kind, p_id: id, p_base_rev: b.rev || 0});
        if (error) { if (/PGRST202|42883|could not find the function/i.test((error.code || "") + " " + (error.message || ""))) { upsert.noRpc = true; break; } throw sbErr(error); }
        if (res.ok) { if (cache[kind]) { cache[kind].delete(id); persist(); } revs.delete(k); pbase.delete(k); foreign.delete(k); pbSave(); return; }
        if (SyncMerge.eq(res.data, b.data)) { b = {rev: res.rev, data: b.data, at: b.at}; continue; }
        keep = res;
      }
      if (keep) { cache[kind] && cache[kind].set(id, keep.data); revs.set(k, keep.rev); pbase.delete(k); foreign.delete(k); pbSave(); persist(); return {merged: keep.data, merge: {state: "restored", title: SyncMerge.titleOf(kind, keep.data), kept: true}}; }
      if (!upsert.noRpc) throw sbErr({message: "Couldn't settle a sync conflict, will retry", status: 503});
    }
    if (o.outbox || foreign.has(k) || revCol) {
      const {data: row, error} = await client.from(T).select("data,updated_at").eq("user_id", userId).eq("kind", kind).eq("id", id).maybeSingle();
      if (error) throw sbErr(error);
      if (row && !SyncMerge.eq(row.data, b.data)) { cache[kind] && cache[kind].set(id, row.data); pbase.delete(k); foreign.delete(k); pbSave(); return {merged: row.data, merge: {state: "restored", title: SyncMerge.titleOf(kind, row.data), kept: true}}; }
    }
    const {error} = await client.from(T).delete().eq("user_id", userId).eq("kind", kind).eq("id", id);
    if (error) throw sbErr(error);
    if (cache[kind]) { cache[kind].delete(id); persist(); }
    revs.delete(k); pbase.delete(k); foreign.delete(k); pbSave();
  };
  let chan = null, idleT = 0;
  const hooks = {};
  const subscribe = () => {
    if (chan) return;
    chan = client.channel("studioso-" + userId).on("postgres_changes", {event: "*", schema: "public", table: T, filter: "user_id=eq." + userId}, p => {
      const row = p.eventType === "DELETE" ? p.old : p.new;
      if (row && row.kind === "meta" && p.eventType !== "DELETE" && (!row.user_id || row.user_id === userId)) {
        cache.meta.set(row.id, row.data); if (row.rev != null) revs.set(bkey("meta", row.id), row.rev); noteForeign("meta", row.id, row.data);
        if (hooks.onMeta) hooks.onMeta(row.data);
        return;
      }
      if (!row || (row.user_id && row.user_id !== userId) || !listeners[row.kind]) return;
      if (p.eventType === "DELETE") cache[row.kind].delete(row.id); else { cache[row.kind].set(row.id, row.data); if (row.rev != null) revs.set(bkey(row.kind, row.id), row.rev); noteForeign(row.kind, row.id, row.data); if (row.updated_at) saved.cursor = later(saved.cursor, row.updated_at); }
      persist();
      emit(row.kind);
    }).subscribe();
  };
  const unsubscribe = () => { if (!chan) return; try { client.removeChannel(chan); } catch(e) {} chan = null; };
  if (sbBackend.cur) sbBackend.cur();
  const me = {dead: false};
  sbBackend.cur = () => { me.dead = true; unsubscribe(); };
  subscribe();
  let refreshing = null;
  const refresh = () => refreshing || (refreshing = (async () => {
    try {
      if (lean && saved.cursor && Date.now() - saved.fullAt < SB_FULL_EVERY && Date.now() - saved.at < SB_DELTA_MAX_AGE) (await pullDelta()).forEach(k => emit(k));
      else { await loadAll(); ["task", "course", "file", "note", "deck", "event", "trash"].forEach(emit); }
      if (hooks.onMeta && cache.meta.get("planner")) hooks.onMeta(cache.meta.get("planner"));
    } catch(e) {}
    refreshing = null;
  })());
  document.addEventListener("visibilitychange", () => {
    clearTimeout(idleT);
    if (document.hidden) idleT = setTimeout(() => { if (document.hidden) unsubscribe(); }, window.__SB_RT_IDLE || SB_REALTIME_IDLE);
    else if (!me.dead && !chan && sbUser && sbUser.id === userId) { subscribe(); refresh(); }
  });
  const doc = (kind, id) => ({id,
    get: async () => {
      const {data, error} = await client.from(T).select("data" + (revCol ? ",rev" : "")).eq("user_id", userId).eq("kind", kind).eq("id", id).maybeSingle();
      if (error) throw sbErr(error);
      // connecting puts these settings on screen (connectBackend)
      if (kind === "meta") { show("meta"); if (data) { cache.meta.set(id, data.data); if (data.rev != null) revs.set(bkey("meta", id), data.rev); } }
      return {exists: !!data, data: () => data ? data.data : undefined};
    },
    set: (d, o) => upsert(kind, id, d, o),
    delete: o => remove(kind, id, o)});
  const col = kind => ({doc: id => doc(kind, id), onSnapshot: cb => { listeners[kind].push(cb); setTimeout(() => { show(kind); cb(snapOf(kind)); }, 0); return () => {}; }});
  const backups = {doc: id => doc("backup", id),
    orderBy: () => ({limit: n => ({get: async () => {
      const {data, error} = await client.from(T).select("id,data").eq("user_id", userId).eq("kind", "backup").order("updated_at", {ascending: false}).limit(n);
      if (error) throw sbErr(error);
      return {docs: (data || []).map(r => ({id: r.id, data: () => r.data}))};
    }})})};
  const noteBase = (kind, id) => {
    if (kind === "backup" || kind === "trash") return;
    const k = bkey(kind, id), b = pbase.get(k);
    edits.set(k, (edits.get(k) || 0) + 1); touched.add(k);
    if (b) { b.at = Date.now(); pbSave(); return; }
    const x = baseOf(kind, id);
    pbase.set(k, Object.assign({}, x, {data: x.data == null ? null : JSON.parse(JSON.stringify(x.data)), at: Date.now()}));
    pbSave(0);
  };
  // Before waiting changes are sent: those of a tab that closed have their bases in the shared record
  const loadBases = async () => { await pbLoad(); noteWaiting(); };
  const alive = () => !me.dead && !!sbUser && sbUser.id === userId;
  return {noteBase, loadBases, hooks, alive, revCol: () => revCol, metaBase: () => { const x = pbase.get(bkey("meta", "planner")); return x && x.data ? x.data : null; }, base: doc("meta", "planner"), tasks: col("task"), courses: col("course"), files: col("file"), notes: col("note"), decks: col("deck"), events: col("event"), trash: col("trash"), backups, refresh, lean: () => lean, stop: unsubscribe};
}
const sbAssets = {
  upload: async (file, opts) => {
    const type = (opts && opts.type) || file.type || "application/octet-stream";
    const safe = (file.name || "file").replace(/[^\w.\-]+/g, "_").slice(-80);
    const path = `${sbUser.id}/${uid()}-${safe}`;
    const {error} = await sb.storage.from(SB_BUCKET).upload(path, file, {contentType: type, upsert: false});
    if (error) throw sbErr(error);
    return {id: path, url: "#", sizeBytes: file.size, contentType: type};
  },
  delete: async id => { const {error} = await sb.storage.from(SB_BUCKET).remove([id]); if (error) throw sbErr(error); FCACHE.del(id); return {deleted: true}; }
};
/* Files you open are kept on this device (IndexedDB), so opening one again costs no download */
const FCACHE = {DB: "studyboard-files", MAX: 300 * 1048576, BIG: 60 * 1048576, db: null, hits: 0, misses: 0,
  open(){ if (!this.db) this.db = new Promise((res, rej) => { try { const r = indexedDB.open(this.DB, 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }); return this.db; },
  ok: path => typeof path === "string" && !!path && !/\/_text\//.test(path) && !/^local:/.test(path),
  async get(path){
    try { const db = await this.open(); const rec = await new Promise(res => { const t = db.transaction("f").objectStore("f").get(path); t.onsuccess = () => res(t.result || null); t.onerror = () => res(null); });
      if (!rec || !rec.blob) return null;
      try { const tx = db.transaction("f", "readwrite"); tx.objectStore("f").put(Object.assign({}, rec, {at: Date.now()}), path); } catch (e) {}
      return rec.blob; } catch (e) { return null; }
  },
  async put(path, blob){
    if (!blob || !blob.size || blob.size > this.BIG) return;
    try { const db = await this.open();
      const all = await new Promise(res => { const out = []; const c = db.transaction("f").objectStore("f").openCursor(); c.onsuccess = () => { const cur = c.result; if (!cur) return res(out); out.push({k: cur.key, size: (cur.value && cur.value.size) || 0, at: (cur.value && cur.value.at) || 0}); cur.continue(); }; c.onerror = () => res(out); });
      let total = all.reduce((n, x) => n + x.size, 0) + blob.size;
      const tx = db.transaction("f", "readwrite"), st = tx.objectStore("f");
      for (const x of all.sort((a, b) => a.at - b.at)) { if (total <= this.MAX) break; if (x.k !== path) { st.delete(x.k); total -= x.size; } }
      st.put({blob, size: blob.size, type: blob.type || "", at: Date.now()}, path);
    } catch (e) {}
  },
  async del(path){ try { const db = await this.open(); db.transaction("f", "readwrite").objectStore("f").delete(path); } catch (e) {} }
};
// Download a stored file, from this device when it has a copy
async function sbDownload(path, client){
  if (FCACHE.ok(path)) { const hit = await FCACHE.get(path); if (hit) { FCACHE.hits++; return hit; } }
  const {data, error} = await (client || sb).storage.from(SB_BUCKET).download(path);
  if (error || !data) throw error || new Error("download failed");
  FCACHE.misses++;
  if (FCACHE.ok(path)) FCACHE.put(path, data);
  return data;
}
async function sbOpenAsset(path){
  const w = window.open("", "_blank");
  try {
    const data = await sbDownload(path);
    const safeBlob = /html|svg|xml|javascript|ecmascript/i.test(data.type || "") || /\.(html?|xhtml|svg|xml|js|mjs)$/i.test(path) ? new Blob([data], {type: "application/octet-stream"}) : data;
    const url = URL.createObjectURL(safeBlob);
    setTimeout(() => URL.revokeObjectURL(url), 120000);
    if (w) w.location.href = url; else window.location.href = url;
  } catch(e) { if (w) w.close(); toast("Couldn't open the file. Check your connection and try again."); }
}
// Stored files are private, so each one is downloaded with your sign-in when you open it
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest("a[data-asset]");
  if (!a || inPreview()) return;
  if (DESK) { e.preventDefault(); e.stopPropagation(); deskOpenAsset(a.dataset.asset); return; }
  if (/^local:/.test(a.dataset.asset)) { e.preventDefault(); e.stopPropagation(); toast("This file is still on the computer it was added from. It uploads the next time Studyboard opens there."); return; }
  if (!sb) return;
  e.preventDefault(); e.stopPropagation();
  // phones and tablets: inside the app (a new browser window can't show it there, see fileViewer in 01-notes.js)
  if (typeof fvPhone === "function" && fvPhone()) {
    const id = a.dataset.asset, f = Object.values(state.files).find(x => x.kind === "file" && (x.revs || []).some(r => r && r.assetId === id));
    const r = f && f.revs.find(x => x.assetId === id), latest = f && curRev(f) === r;
    if (f && latest && !a.closest(".fv-sheet, .ofv-sheet")) { fileViewer(f.id); return; }
    if (f && r) { downloadFile(f, f.revs.indexOf(r)); return; }
    if (nativeShell()) { sbDownload(id).then(b => saveBlob(String(id).split("/").pop().replace(/^[\w]+-/, "") || "file", b)).catch(() => toast("Couldn't open the file. Check your connection and try again.")); return; }
  }
  sbOpenAsset(a.dataset.asset);
}, true);
function assetHref(id){ return inPreview() ? "/_blob/" + id : "#"; }
function assetAttr(id){ return id && !inPreview() ? `data-asset="${esc(id)}"` : ""; }
setInterval(() => {
  if (inPreview()) return;
  if (sbConfig() && !sb && !sbLocalOnly() && navigator.onLine !== false) initSupabase();
  else if (sb && sbUser && !cloud.on) startSupabaseSync();
  else if (cloud.on) { flushOutbox(); if (DESK) deskPromote(); }
}, 45000);
window.addEventListener("online", () => { if (inPreview()) return; if (!sb && sbConfig() && !sbLocalOnly()) initSupabase(); else if (sb && sbUser && !cloud.on) startSupabaseSync(); else flushOutbox(); });
let hiddenAt = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (cloud.on && cloud.refresh && Date.now() - hiddenAt > 30000) cloud.refresh();
});

// Only for copies built without a Studyboard server
function sbSetupSheet(){
  const cur = sbCustom() || !SB_HOSTED ? (sbConfig() || {url: "", key: ""}) : {url: "", key: ""};
  openSheet(`<form class="sheet sb-acct">${head(SB_HOSTED ? "Custom Server" : "Welcome to Studyboard")}
    <div class="sheet-body">
      <p style="margin:0">${SB_HOSTED ? "You're using your own server instead of Studyboard's. Change it here, or switch back to a Studyboard account." : "Sync your work across devices and keep it safe if this browser is cleared. Enter your server details, or keep everything on this device."}</p>
      ${REQ_NOTE}<label class="f"><span class="lh">Server Address ${REQ}</span><input type="url" name="url" required value="${esc(cur.url)}" placeholder="https://…" autocomplete="off"></label>
      <label class="f"><span class="lh">Public Key ${REQ} <span class="hint">The publishable key from the setup guide</span></span><input type="text" name="key" required value="${esc(cur.key)}" placeholder="sb_publishable_…" autocomplete="off" spellcheck="false"></label>
      <p class="mini" style="margin:0">Only use the public (publishable) key. Never paste a secret key into an app.</p>
    </div>
    <div class="sheet-foot">${SB_HOSTED ? `<button type="button" class="btn" id="sbBack">Use a Studyboard Account</button>` : `<button type="button" class="btn" id="sbLocal">Use Without an Account</button>`}<span class="spacer"></span><button type="button" class="btn primary" data-submit>Connect</button></div>
  </form>`, fd => {
    let url = String(fd.get("url") || "").trim().replace(/\/+$/, ""), key = String(fd.get("key") || "").trim();
    if (!/^https:\/\/[^\s/]+$/i.test(url)) { toast("Enter the server address, starting with https://"); return false; }
    if (/^sb_secret_/i.test(key)) { toast("That's a secret key. Use the publishable key instead."); return false; }
    if (/^eyJ/.test(key)) { try { const p = JSON.parse(atob(key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); if (p.role === "service_role") { toast("That's a secret key. Use the publishable key instead."); return false; } } catch(e) {} }
    try { localStorage.setItem(SB_CFG, JSON.stringify({url, key})); } catch(e) {}
    sb = null; sbUser = null; sbHeld = "";
    setTimeout(() => initSupabase(true), 50);
  });
  const lo = $("#sbLocal"); if (lo) lo.addEventListener("click", () => { try { localStorage.setItem(SB_CFG, JSON.stringify("local")); } catch(e) {} dlg.close(); toast("Saving on this device only. You can change this in Settings."); syncLabel(); });
  const bk = $("#sbBack"); if (bk) bk.addEventListener("click", async () => {
    try { if (cloud.on) await Promise.race([flushOutbox(), new Promise(r => setTimeout(r, 6000))]); } catch(e) {}
    const n = Object.keys(outboxGet()).length;
    confirmSheet(n ? "Not everything is saved yet" : "Switch to a Studyboard account?", n ? `${n} recent change${n === 1 ? "" : "s"} haven't reached your server yet and will be lost if you switch now. Stay online for a minute and try again, or use Export in Settings first.` : "You'll be signed out of your own server on this device. Your data there isn't touched.", n ? "Switch Anyway" : "Switch", async () => {
    sbLeave(); await sbBeforeOut();
    await sbEndSession();
    try { localStorage.removeItem(SB_CFG); } catch(e) {}
    aiWipeLocal(true);
    await wipeDeviceData();
    location.reload();
  });
  });
}
// Sign in with Apple or Google (Supabase's providers). On the web the page goes to the provider and comes back signed in; in the
// iPhone and Android apps and the desktop app the provider's page opens outside the app (Google refuses sign-in inside an app's
// own web view) and hands the result back, and on iPhone Apple's own sheet is used for Apple.
// Apple's logo as Apple's own Sign in with Apple script draws it (appleid.auth.js), and Google's "G" from Google's sign-in
// branding kit (signin-assets.zip); the buttons follow each one's guidelines (Apple: its logo, the system font, black or white;
// Google: its logo, Roboto Medium, its light and dark colours, pill shape)
const SB_APPLE_SVG = '<svg class="sb-oa-a" viewBox="20 15.6 16 19.8" width="16" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" fill-rule="nonzero" d="M28.2226562,20.3846154 C29.0546875,20.3846154 30.0976562,19.8048315 30.71875,19.0317864 C31.28125,18.3312142 31.6914062,17.352829 31.6914062,16.3744437 C31.6914062,16.2415766 31.6796875,16.1087095 31.65625,16 C30.7304687,16.0362365 29.6171875,16.640178 28.9492187,17.4494596 C28.421875,18.06548 27.9414062,19.0317864 27.9414062,20.0222505 C27.9414062,20.1671964 27.9648438,20.3121424 27.9765625,20.3604577 C28.0351562,20.3725366 28.1289062,20.3846154 28.2226562,20.3846154 Z M25.2929688,35 C26.4296875,35 26.9335938,34.214876 28.3515625,34.214876 C29.7929688,34.214876 30.109375,34.9758423 31.375,34.9758423 C32.6171875,34.9758423 33.4492188,33.792117 34.234375,32.6325493 C35.1132812,31.3038779 35.4765625,29.9993643 35.5,29.9389701 C35.4179688,29.9148125 33.0390625,28.9122695 33.0390625,26.0979021 C33.0390625,23.6579784 34.9140625,22.5588048 35.0195312,22.474253 C33.7773438,20.6382708 31.890625,20.5899555 31.375,20.5899555 C29.9804688,20.5899555 28.84375,21.4596313 28.1289062,21.4596313 C27.3554688,21.4596313 26.3359375,20.6382708 25.1289062,20.6382708 C22.8320312,20.6382708 20.5,22.5950413 20.5,26.2911634 C20.5,28.5861411 21.3671875,31.013986 22.4335938,32.5842339 C23.3476562,33.9129053 24.1445312,35 25.2929688,35 Z"/></svg>';
const SB_GOOGLE_SVG = '<svg class="sb-oa-g" width="20" height="20" viewBox="10 10 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><mask id="mask0_sbg" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="10" y="10" width="20" height="20"><path d="M29.3987 18.1814H19.9849V22.0445H25.3598C25.1286 23.294 24.4294 24.3596 23.3676 25.0712C22.4746 25.6716 21.3266 26.0211 19.9849 26.0211C17.3864 26.0211 15.1823 24.2666 14.3947 21.9004C14.1952 21.2989 14.0853 20.6599 14.0853 19.9983C14.0853 19.3367 14.1952 18.6966 14.3947 18.0962C15.1823 15.7311 17.3864 13.9755 19.9849 13.9755C21.4524 13.9755 22.767 14.4816 23.8039 15.4713L26.6653 12.6057C24.936 10.9908 22.6786 10 19.9849 10C16.0832 10 12.705 12.2414 11.0618 15.5076C10.383 16.8592 10 18.3834 10 19.9994C10 21.6155 10.383 23.1396 11.0618 24.4913C12.705 27.7597 16.0832 30 19.9849 30C22.6797 30 24.9485 29.1137 26.6018 27.5861C28.4887 25.8452 29.5732 23.2702 29.5732 20.2275C29.5732 19.5182 29.5131 18.835 29.3987 18.1825V18.1814Z" fill="#E94FFF"/></mask><g mask="url(#mask0_sbg)"><g filter="url(#filter0_f_sbg)"><g clip-path="url(#paint0_angular_sbg_clip_path)"><g transform="matrix(0.00804129 -0.00805186 0.00804128 0.00805186 19.6819 19.7927)"><foreignObject x="-2105.64" y="-2105.64" width="4211.29" height="4211.29"><div xmlns="http://www.w3.org/1999/xhtml" style="background:conic-gradient(from 90deg,rgba(255, 70, 65, 1) 0deg,rgba(255, 70, 65, 1) 4.14555deg,rgba(49, 134, 255, 1) 39.154deg,rgba(49, 134, 255, 1) 72.0044deg,rgba(0, 165, 183, 1) 96.7463deg,rgba(14, 188, 95, 1) 120.897deg,rgba(14, 188, 95, 1) 154.722deg,rgba(108, 196, 0, 1) 179.136deg,rgba(255, 204, 0, 1) 203.588deg,rgba(255, 211, 20, 1) 226.915deg,rgba(255, 204, 0, 1) 251.688deg,rgba(255, 106, 43, 1) 273.129deg,rgba(253, 70, 65, 1) 289.305deg,rgba(255, 70, 65, 1) 359.593deg,rgba(255, 70, 65, 1) 360deg);height:100%;width:100%;opacity:1"></div></foreignObject></g></g><path d="M7.25922 19.7927C7.25922 12.6759 13.0209 6.90668 20.1283 6.90668C27.2357 6.90668 32.9973 12.6759 32.9973 19.7927C32.9973 26.9094 27.2357 32.6786 20.1283 32.6786C13.0209 32.6786 7.25921 26.9094 7.25922 19.7927Z"/></g><g filter="url(#filter1_f_sbg)"><ellipse cx="20.0496" cy="20.2413" rx="5.39634" ry="2.83537" transform="rotate(24.4473 20.0496 20.2413)" fill="#3186FF"/></g><g filter="url(#filter2_f_sbg)"><ellipse cx="33.3538" cy="18.2155" rx="7.43918" ry="3.09357" fill="#3186FF"/></g><g filter="url(#filter3_f_sbg)"><ellipse cx="25.2744" cy="16.2195" rx="7.40854" ry="2.37805" fill="#FF4641"/></g><g filter="url(#filter4_f_sbg)"><ellipse cx="29.5427" cy="12.9268" rx="7.40854" ry="2.37805" fill="#FF5B8B"/></g><g filter="url(#filter5_f_sbg)"><ellipse cx="24.4817" cy="19.878" rx="8.5061" ry="3.10976" fill="#3186FF"/></g><g filter="url(#filter6_f_sbg)"><ellipse cx="25.1842" cy="14.0197" rx="4.53882" ry="2.37805" transform="rotate(-28.6599 25.1842 14.0197)" fill="#FF4641"/></g></g><defs><filter id="filter0_f_sbg" x="5.25922" y="4.90668" width="29.7381" height="29.772" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur stdDeviation="1" result="effect1_foregroundBlur_sbg"/></filter><clipPath id="paint0_angular_sbg_clip_path"><path d="M7.25922 19.7927C7.25922 12.6759 13.0209 6.90668 20.1283 6.90668C27.2357 6.90668 32.9973 12.6759 32.9973 19.7927C32.9973 26.9094 27.2357 32.6786 20.1283 32.6786C13.0209 32.6786 7.25921 26.9094 7.25922 19.7927Z"/></clipPath><filter id="filter1_f_sbg" x="12.9977" y="14.828" width="14.1038" height="10.8265" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur stdDeviation="1" result="effect1_foregroundBlur_sbg"/></filter><filter id="filter2_f_sbg" x="23.9146" y="13.1219" width="18.8784" height="10.1871" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur stdDeviation="1" result="effect1_foregroundBlur_sbg"/></filter><filter id="filter3_f_sbg" x="15.8659" y="11.8415" width="18.8171" height="8.7561" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur stdDeviation="1" result="effect1_foregroundBlur_sbg"/></filter><filter id="filter4_f_sbg" x="20.1341" y="8.54878" width="18.8171" height="8.7561" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur stdDeviation="1" result="effect1_foregroundBlur_sbg"/></filter><filter id="filter5_f_sbg" x="13.9756" y="14.7683" width="21.0122" height="10.2195" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur stdDeviation="1" result="effect1_foregroundBlur_sbg"/></filter><filter id="filter6_f_sbg" x="19.0404" y="9.00419" width="12.2878" height="10.0309" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur stdDeviation="1" result="effect1_foregroundBlur_sbg"/></filter></defs></svg>';
// Microsoft's four squares, in Microsoft's own colours (Sign in with Microsoft branding guidelines: the logo, Segoe UI,
// light #FFFFFF with a #8C8C8C border, dark #2F2F2F; the text is the same colour as Google's, so the buttons read alike)
const SB_MS_SVG = '<svg class="sb-oa-m" viewBox="0 0 21 21" width="18" height="18" aria-hidden="true" focusable="false"><rect x="1" y="1" width="9" height="9" fill="#F25022"/><rect x="11" y="1" width="9" height="9" fill="#7FBA00"/><rect x="1" y="11" width="9" height="9" fill="#00A4EF"/><rect x="11" y="11" width="9" height="9" fill="#FFB900"/></svg>';
// Supabase calls Microsoft "azure"; every Microsoft account can sign in (personal, school and work: the "common" tenant)
const SB_OAUTH_NAME = {apple: "Apple", google: "Google", azure: "Microsoft"};
// Apple's option everywhere, as Google's is: an account made with Apple on the iPhone signs in the same way on a Windows or
// Linux computer, an Android phone or any browser (there it's Apple's own web sign-in page; on iPhone, Apple's own sheet)
const sbAppleOk = () => true;
const sbOAuthHtml = () => `<div class="sb-oauth">${sbAppleOk() ? `<button type="button" class="sb-oa sb-oa-apple" data-oauth="apple">${SB_APPLE_SVG}<span>Sign in with Apple</span></button>` : ""}<button type="button" class="sb-oa sb-oa-google" data-oauth="google">${SB_GOOGLE_SVG}<span>Sign in with Google</span></button><button type="button" class="sb-oa sb-oa-ms" data-oauth="azure">${SB_MS_SVG}<span>Sign in with Microsoft</span></button></div><div class="sb-or" role="separator"><span>or use your email</span></div>`;
// The code or tokens a provider sent back to a return address, made into a session
async function sbOAuthFinish(addr, bind){
  const u = new URL(addr), p = new URLSearchParams((u.hash || "").replace(/^#/, "")), q = u.searchParams;
  const err = p.get("error_description") || q.get("error_description") || p.get("error") || q.get("error");
  if (err) throw Object.assign(new Error(err.replace(/\+/g, " ")), {oauth: true});
  // Studyboard's own Microsoft sign-in (ms-signin): a one-time token, accepted only on the device that began the sign-in
  const ms = p.get("sb_ms");
  if (ms) {
    if (!bind || p.get("sb_ms_bind") !== bind) throw Object.assign(new Error("That sign-in was started somewhere else. Choose Sign in with Microsoft again."), {oauth: true});
    const {error} = await sb.auth.verifyOtp({token_hash: ms, type: "magiclink"}); if (error) throw error; return true;
  }
  const code = q.get("code") || p.get("code");
  if (code) { const {error} = await sb.auth.exchangeCodeForSession(code); if (error) throw error; return true; }
  const at = p.get("access_token"), rt = p.get("refresh_token");
  if (at && rt) { const {error} = await sb.auth.setSession({access_token: at, refresh_token: rt}); if (error) throw error; return true; }
  throw new Error("The sign-in didn't come back complete. Try again.");
}
// Google and Apple in the apps (back through studyboard:// or the one-time page on this computer): the provider's answer is a
// one-time code that only this page can turn into a session (PKCE), so a session put into a return address by another app or
// a web page (someone else's account) is refused, and a code another app catches on the way back is useless to it
let sbPk = null, sbPkFor = "";
function sbPkAuth(){
  const c = sbConfig() || SB_DEFAULT, k = c.url + "|" + c.key;
  if (!sbPk || sbPkFor !== k) { sbPk = window.supabase.createClient(c.url, c.key, {auth: {flowType: "pkce", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "studioso-oauth-pkce"}, global: {fetch: sbFetch(c.key)}}); sbPkFor = k; }
  return sbPk.auth;
}
async function sbOAuthFinishPkce(addr){
  const u = new URL(addr), p = new URLSearchParams((u.hash || "").replace(/^#/, "")), q = u.searchParams;
  const err = p.get("error_description") || q.get("error_description") || p.get("error") || q.get("error");
  if (err) throw Object.assign(new Error(err.replace(/\+/g, " ")), {oauth: true});
  const code = q.get("code") || p.get("code");
  if (!code) throw new Error("The sign-in didn't come back complete. Try again.");
  const {data, error} = await sbPkAuth().exchangeCodeForSession(code); if (error) throw error;
  const ses = data && data.session; if (!ses) throw new Error("The sign-in didn't come back complete. Try again.");
  const r = await sb.auth.setSession({access_token: ses.access_token, refresh_token: ses.refresh_token}); if (r.error) throw r.error;
  return true;
}
// Microsoft: Studyboard's own sign-in step (the ms-signin function), once it's deployed, so school and work accounts whose
// "email" Microsoft leaves empty can sign in too; until then, Supabase's own Microsoft (Azure) sign-in
const SB_MS_BIND = "studioso:msBind";
const sbFnBase = () => { const c = sbConfig() || SB_DEFAULT; return String(c.url || "").replace(/\/+$/, "") + "/functions/v1"; };
let SB_MS_READY = null;
async function sbMsReady(){
  if (SB_MS_READY && Date.now() - SB_MS_READY.at < 10 * 60000) return SB_MS_READY.ok;
  let ok = false;
  try {
    const c = sbConfig() || SB_DEFAULT, ac = new AbortController(), t = setTimeout(() => ac.abort(), 2500);
    const r = await fetch(sbFnBase() + "/ms-signin/ready", {headers: {apikey: c.key}, signal: ac.signal}); clearTimeout(t);
    ok = r.ok && !!(await r.json().catch(() => ({}))).ok;
  } catch (e) {}
  SB_MS_READY = {ok, at: Date.now()}; return ok;
}
const sbRandId = () => { const b = crypto.getRandomValues(new Uint8Array(24)); return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
// The provider last started on the web (the page reloads on the way back, so the error that comes back doesn't say which)
const SB_OAUTH_TRIED = "studioso:oauthTried";
// A sign-in with Google, Apple or Microsoft that came back with an error, in plain words: what went wrong and who fixes it
function sbOAuthWords(desc, provider){
  const d = String(desc || ""), name = SB_OAUTH_NAME[provider] || "that account";
  if (/provider is not enabled|unsupported provider/i.test(d)) return `Signing in with ${name} isn't turned on yet. Use your email for now.`;
  if (/getting user email|email.*(missing|not (found|provided|available))|no email/i.test(d)) return `${name} didn't share your email address, which Studyboard needs for your account. (Setup: in the Microsoft app registration, add the optional "email" claim under Token configuration and the email permission under API permissions.)`;
  if (/exchange external code|invalid_client|AADSTS7000215|AADSTS7000218|client secret|unauthorized_client/i.test(d)) return `${name} didn't accept Studyboard's sign-in settings, so the sign-in couldn't finish. (Setup: in Supabase's ${provider === "azure" ? "Azure" : name} provider, paste the client secret's Value, not its Secret ID, or make a new secret.)`;
  if (/AADSTS50011|redirect_uri|redirect uri|reply url/i.test(d)) return `${name} doesn't recognise where to send you back. (Setup: add the Supabase callback address to the app's Web redirect URIs.)`;
  if (/AADSTS65001|AADSTS90094|admin approval|admin consent|need.*approval/i.test(d)) return `Your school or work account needs its IT admin to allow Studyboard first. Try a personal account, Google, or your email instead.`;
  if (/access_denied|cancel+ed|user denied|consent/i.test(d)) return `The sign-in with ${name} was cancelled. Try again whenever you're ready.`;
  if (/already (registered|exists)|identity.*already|multiple accounts/i.test(d)) return `There's already a Studyboard account with that email. Sign in with your email and password first, then you can use ${name} next time.`;
  return `Signing in with ${name} didn't finish${d ? ": " + d.replace(/\s+/g, " ").slice(0, 200) : ""}. Try again, or use your email.`;
}
// true once signed in; false if cancelled or still on its way (the web leaves the page)
async function sbOAuth(provider, say, back){
  if (!SB_OAUTH_NAME[provider]) return false;
  const N = window.StudyboardNative && window.StudyboardNative.signIn, name = SB_OAUTH_NAME[provider];
  // Google and Microsoft: always let the student pick which account (a school and a personal one are common); Microsoft must
  // be asked for the email, which Supabase needs for the account
  const opts = provider === "google" ? {queryParams: {prompt: "select_account"}} : provider === "azure" ? {scopes: "openid profile email offline_access", queryParams: {prompt: "select_account"}} : {scopes: "name email"};
  // Microsoft through Studyboard's own step, on every platform
  if (provider === "azure" && await sbMsReady()) {
    const bind = sbRandId(), start = ret => sbFnBase() + "/ms-signin/start?" + new URLSearchParams({return: ret, bind}).toString();
    if (N && N.open) {
      say("Finish signing in with Microsoft…");
      const addr = await N.open(start(N.redirect));
      if (!addr) { say(""); return false; }
      say("Signing in…"); return sbOAuthFinish(addr, bind);
    }
    if (DESK && typeof DESK.oauthPort === "function") {
      const port = await DESK.oauthPort();
      if (!port) throw new Error("Couldn't start sign-in on this computer. Restart Studyboard and try again.");
      say("Finish signing in with Microsoft in your browser…");
      const addr = await DESK.oauthOpen(start(`http://127.0.0.1:${port}/auth`));
      if (!addr) { say("Sign-in was closed before it finished."); return false; }
      say("Signing in…"); return sbOAuthFinish(addr, bind);
    }
    if (!/^https?:$/.test(location.protocol)) throw new Error("Sign in with Microsoft isn't available here. Use your email instead.");
    sbLinkAsked();
    try { localStorage.setItem(SB_OAUTH_TRIED, JSON.stringify({p: provider, at: Date.now()})); localStorage.setItem(SB_MS_BIND, bind); } catch (e) {}
    say("Opening Microsoft…");
    location.assign(start(back));
    return false;
  }
  // iPhone: Apple's own sheet
  if (provider === "apple" && N && N.apple) {
    const r = await N.apple();
    if (!r) return false;
    if (r.error) throw new Error(r.error);
    say("Signing in…");
    const {error} = await sb.auth.signInWithIdToken({provider: "apple", token: r.idToken, nonce: r.nonce});
    if (error) throw error;
    if (r.name) sb.auth.updateUser({data: {full_name: r.name, first_name: r.name.split(" ")[0]}}).catch(() => {});
    // kept on the server so that deleting the account can revoke Sign in with Apple, as Apple requires
    if (r.code) sb.functions.invoke("delete-account/apple-token", {body: {code: r.code}}).catch(() => {});
    return true;
  }
  // the app (iPhone, Android): the provider's page outside the app, back through studyboard://auth-callback
  if (N && N.open) {
    const {data, error} = await sbPkAuth().signInWithOAuth({provider, options: Object.assign({redirectTo: N.redirect, skipBrowserRedirect: true}, opts)});
    if (error) throw error;
    say(`Finish signing in with ${name}…`);
    const addr = await N.open(data.url);
    if (!addr) { say(""); return false; }
    say("Signing in…");
    return sbOAuthFinishPkce(addr);
  }
  // the desktop app: the computer's browser, back through a one-time page on this computer
  if (DESK && typeof DESK.oauthPort === "function") {
    const port = await DESK.oauthPort();
    if (!port) throw new Error("Couldn't start sign-in on this computer. Restart Studyboard and try again.");
    const {data, error} = await sbPkAuth().signInWithOAuth({provider, options: Object.assign({redirectTo: `http://127.0.0.1:${port}/auth`, skipBrowserRedirect: true}, opts)});
    if (error) throw error;
    say(`Finish signing in with ${name} in your browser…`);
    const addr = await DESK.oauthOpen(data.url);
    if (!addr) { say("Sign-in was closed before it finished."); return false; }
    say("Signing in…");
    return sbOAuthFinishPkce(addr);
  }
  // the web: off to the provider, and back here signed in
  if (!/^https?:$/.test(location.protocol)) throw new Error(`Sign in with ${name} isn't available here. Use your email instead.`);
  sbLinkAsked();
  try { localStorage.setItem(SB_OAUTH_TRIED, JSON.stringify({p: provider, at: Date.now()})); } catch (e) {}
  const {error} = await sb.auth.signInWithOAuth({provider, options: Object.assign({redirectTo: back}, opts)});
  if (error) throw error;
  say(`Opening ${name}…`);
  return false;
}
// The device says it's offline (going to Google, Apple or Microsoft then would leave the app for the browser's error page)
const sbOffline = () => typeof navigator !== "undefined" && navigator.onLine === false;
// Sign in, create an account, confirm your email with a code, and reset a forgotten password
const SB_RESEND = {}, SB_RESEND_MS = 30000;
function sbSignInSheet(mode, email, note){
  if (!sb) { sbAsk(); return; }
  const first = !localStorage.getItem("studioso:welcomed");
  mode = mode === "hello" && !first ? "signin" : mode || "signin"; email = email || (dlg.open && dlg.querySelector(".sb-acct input[name=email]") ? dlg.querySelector(".sb-acct input[name=email]").value.trim() : "");
  const back = location.origin + location.pathname, redirect = DESK || !/^https?:/.test(location.protocol) ? {} : null;
  const T = {hello: "Welcome to Studyboard", signin: first ? "Welcome to Studyboard" : "Sign In to Studyboard", signup: "Create Your Account", confirm: "Check Your Email", forgot: "Reset Your Password", reset: "Set a New Password"}[mode];
  // passkeys: on the sign-in sheet the email field also offers a saved passkey (01-passkeys.js)
  const pk = mode === "signin" && !!(window.SBPK && SBPK.can());
  const emailIn = (ro) => `<label class="f"><span class="lh">Email ${REQ}</span><input type="email" name="email" required autocomplete="${pk ? "username webauthn" : "email"}" value="${esc(email)}" ${ro ? "readonly" : ""} ${email && !ro ? "" : "autofocus"}></label>`;
  const codeIn = `<label class="f"><span class="lh">Code ${REQ} <span class="hint">From the email</span></span><input type="text" name="code" required inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="123456" class="sb-code" autofocus></label>`;
  // (with the same Show button as Create Account's password box, so a mistyped password can be checked before signing in)
  const pwIn = (lbl, ac) => `<label class="f"><span class="lh">${lbl} ${REQ}</span><span class="pw-wrap"><input type="password" name="password" required minlength="8" autocomplete="${ac}" ${email && mode !== "reset" ? "autofocus" : ""}><button type="button" class="pw-eye" aria-pressed="false" aria-label="Show password">Show</button></span></label>`;
  const body = {
    hello: sbWelcomeHtml(),
    signin: `${first ? `<p style="margin:0">Sign in to keep your tasks, notes and files safe online and in sync on all your devices.</p>` : ""}${sbOAuthHtml()}${emailIn()}${pwIn("Password", "current-password")}`,
    signup: `${sbOAuthHtml()}<label class="f"><span class="lh">Name <span class="hint">Optional. Your study companion uses it to say hi!</span></span><input type="text" name="name" maxlength="40" autocomplete="given-name"></label>${window.SBUNAME ? SBUNAME.bdayField(true) : ""}${emailIn()}${sbPwHtml("Password", "new-password", {autofocus: !!email})}`,
    confirm: `<p style="margin:0">If <b>${esc(email)}</b> can be used for a new account, we sent a code to it. Type it here to finish, or open the link in the email.</p><p class="mini" style="margin:0">Confirm your email to start using your account. Already have one? Use Back to Sign In.</p>${codeIn}`,
    forgot: `<p style="margin:0">Enter your email and, if an account uses it, we'll send you a code to set a new password.</p>${emailIn()}`,
    reset: `<p style="margin:0">If an account uses <b>${esc(email)}</b>, we sent it a code. Enter the code with your new password.</p>${codeIn}${sbPwHtml("New Password", "new-password")}`
  }[mode];
  const links = {
    hello: "",
    signin: `<button type="button" class="link-btn" data-sbm="forgot">Forgot Password?</button>${pk ? ` · <button type="button" class="link-btn" id="sbPasskey">Sign In With a Passkey</button>` : ""}${first ? "" : ` · <button type="button" class="link-btn" id="sbLater">Not Now</button>`}`,
    signup: `<button type="button" class="link-btn" data-sbm="signin">I Already Have an Account</button>${first ? "" : ` · <button type="button" class="link-btn" id="sbLater">Not Now</button>`}`,
    confirm: `<button type="button" class="link-btn" id="sbResend">Send a New Code</button> · <button type="button" class="link-btn" data-sbm="signin">Back to Sign In</button>`,
    forgot: `<button type="button" class="link-btn" data-sbm="signin">Back to Sign In</button>`,
    reset: `<button type="button" class="link-btn" id="sbResend">Send a New Code</button> · <button type="button" class="link-btn" data-sbm="signin">Back to Sign In</button>`
  }[mode];
  const foot = {
    hello: "",
    signin: `<button type="button" class="btn" data-sbm="signup">Create Account</button><span class="spacer"></span><button type="button" class="btn primary" data-submit>Sign In</button>`,
    signup: `<span class="spacer"></span><button type="button" class="btn primary" data-submit>Create Account</button>`,
    confirm: `<span class="spacer"></span><button type="button" class="btn primary" data-submit>Confirm</button>`,
    forgot: `<span class="spacer"></span><button type="button" class="btn primary" data-submit>Send Code</button>`,
    reset: `<span class="spacer"></span><button type="button" class="btn primary" data-submit>Save Password</button>`
  }[mode];
  const custom = ((mode === "signin" || mode === "signup" || mode === "hello") && window.SBLEGAL ? SBLEGAL.line() : "");
  let busy = false;
  const say = t => { const m = $("#sbMsg"); if (m) m.textContent = t; };
  const done = t => { try { localStorage.setItem("studioso:welcomed", "1"); } catch(e) {} if (dlg.open) dlg.close(); toast(t); };
  const hello = mode === "hello";
  openSheet(`<form class="sheet sb-acct" data-mode="${mode}"${first ? " data-first" : ""}>${head(T)}
    <div class="sheet-body">
      ${hello ? body : /class="sb-or"/.test(body) ? body.replace(/(<div class="sb-or"[^>]*>.*?<\/div>)/, "$1" + REQ_NOTE) : REQ_NOTE + body}
      ${hello ? "" : `<p class="status-msg" id="sbMsg" style="margin:0" aria-live="polite">${esc(note || "")}</p>
      <p class="mini" style="margin:0">${links}</p>`}${custom}
    </div>
    ${hello ? "" : `<div class="sheet-foot">${foot}</div>`}
  </form>`, fd => {
    if (busy || hello) return false;
    const em = String(fd.get("email") || email || "").trim(), pw = String(fd.get("password") || ""), code = String(fd.get("code") || "").replace(/\s+/g, "");
    const go = async () => {
      busy = true;
      try {
        if (mode === "signin") {
          say("Signing in…");
          const {error} = await sb.auth.signInWithPassword({email: em, password: pw});
          if (error && /confirm/i.test(error.message)) { sbLinkAsked(); await sb.auth.resend({type: "signup", email: em}).catch(() => {}); busy = false; sbSignInSheet("confirm", em, "Your email isn't confirmed yet, so we sent a new code."); return; }
          if (error) throw error;
          done("Signed in");
          if (window.SBPK) SBPK.offerLater();
        } else if (mode === "signup") {
          if (pw.length < 8) { say("Use a password of at least 8 characters."); return; }
          if (!sbStrength(pw).ok) { say(SB_WEAK); return; }
          const askAge = !!(window.SBUNAME && dlg.querySelector(".sb-acct .bday"));
          const bday = askAge ? SBUNAME.bdayOf(fd) : "";
          if (askAge) {
            if (!bday) { say("Enter your birthday."); return; }
            // Accounts are for people 13 and older. Under 13: no account, and this device remembers (see 96-usernames.js)
            if (SBUNAME.refused() || SBUNAME.yearsOld(bday) < 13) { SBUNAME.refuse(); sbNoAccount(); return; }
          }
          say("Creating your account…");
          const nm = String(fd.get("name") || "").replace(/\s+/g, " ").trim().slice(0, 40);
          if (nm) try { localStorage.setItem("studyboard:comp:uname", nm); } catch(e) {}
          const meta = Object.assign(nm ? {first_name: nm.split(" ")[0], full_name: nm} : {}, bday ? {birth_date: bday} : {});
          sbLinkAsked(); const {data, error} = await sb.auth.signUp({email: em, password: pw, options: Object.assign(redirect ? {} : {emailRedirectTo: back}, Object.keys(meta).length ? {data: meta} : {})});
          if (error) throw error;
          if (data && data.session) { done("Welcome to Studyboard!"); return; }
          busy = false; sbSignInSheet("confirm", em); return;
        } else if (mode === "confirm") {
          if (!/^\d{6,10}$/.test(code)) { say("Enter the code from the email. It's all numbers."); return; }
          say("Checking…");
          const {error} = await sb.auth.verifyOtp({email: em, token: code, type: "email"});
          if (error) { const r = await sb.auth.verifyOtp({email: em, token: code, type: "signup"}); if (r.error) throw r.error; }
          done("Your email is confirmed. Welcome to Studyboard!");
        } else if (mode === "forgot") {
          say("Sending…");
          sbLinkAsked(); const {error} = await sb.auth.resetPasswordForEmail(em, redirect ? {} : {redirectTo: back});
          if (error) throw error;
          busy = false; sbSignInSheet("reset", em); return;
        } else if (mode === "reset") {
          if (!/^\d{6,10}$/.test(code)) { say("Enter the code from the email. It's all numbers."); return; }
          if (pw.length < 8) { say("Use a password of at least 8 characters."); return; }
          if (!sbStrength(pw).ok) { say(SB_WEAK); return; }
          say("Saving…");
          const v = await sb.auth.verifyOtp({email: em, token: code, type: "recovery"});
          if (v.error) throw v.error;
          const {error} = await sb.auth.updateUser({password: pw});
          if (error) throw error;
          done("Password updated. You're signed in.");
        }
      } catch (e) { say(sbWords(e)); }
      finally { busy = false; }
    };
    go();
    return false;
  });
  dlg.querySelectorAll("[data-sbm]").forEach(b => b.addEventListener("click", () => sbSignInSheet(b.dataset.sbm)));
  dlg.querySelectorAll("[data-oauth]").forEach(b => b.addEventListener("click", async () => {
    if (busy) return; busy = true;
    dlg.querySelectorAll("[data-oauth]").forEach(x => { x.disabled = true; });
    // Offline, going to Google, Apple or Microsoft would leave the app for the browser's "no internet" page: say so here
    // instead, like email sign-in does
    try { if (sbOffline()) { say(sbWords({message: "Failed to fetch"})); return; } if (await sbOAuth(b.dataset.oauth, say, back)) done("Signed in"); }
    catch (e) { say(e && e.oauth || /not enabled|unsupported provider/i.test(String(e && e.message || "")) ? sbOAuthWords(e && e.message, b.dataset.oauth) : sbWords(e)); }
    finally { busy = false; dlg.querySelectorAll("[data-oauth]").forEach(x => { x.disabled = false; }); }
  }));
  sbPwWire(dlg);
  if (pk) {
    const pkIn = (data, err) => { if (err) { say(err); return; } if (data) done("Signed in"); };
    SBPK.autofill(pkIn);
    const pb = $("#sbPasskey");
    if (pb) pb.addEventListener("click", async () => {
      if (busy) return; busy = true; pb.disabled = true; say("Follow your device's prompt…");
      try { const d = await SBPK.signIn(); say(""); pkIn(d); }
      catch (e) { say(SBPK.words(e)); SBPK.autofill(pkIn); }
      finally { busy = false; pb.disabled = false; }
    });
  }
  // A device that refused an account (a birthday under 13): no new account from here
  function sbNoAccount(){
    say(SBUNAME.NO_ACCOUNT);
    dlg.querySelectorAll('form.sb-acct[data-mode=signup] [data-submit], form.sb-acct[data-mode=signup] [data-oauth], form.sb-acct[data-mode=signup] input').forEach(x => { x.disabled = true; });
  }
  if (mode === "signup" && window.SBUNAME && SBUNAME.refused()) sbNoAccount();
  const later = $("#sbLater");
  if (later) later.addEventListener("click", () => { dlg.close(); sbUseLater(first); });
  const rs = $("#sbResend");
  if (rs) {
    const ckey = mode + ":" + String(email).toLowerCase(), label = rs.textContent;
    const tick = () => {
      const left = Math.ceil(((SB_RESEND[ckey] || 0) - Date.now()) / 1000);
      if (!rs.isConnected) return;
      if (left > 0) { rs.disabled = true; rs.textContent = `Send again in ${left}s`; setTimeout(tick, 1000); }
      else { rs.disabled = false; rs.textContent = label; }
    };
    tick();
    rs.addEventListener("click", async () => {
      if ((SB_RESEND[ckey] || 0) > Date.now()) return;
      SB_RESEND[ckey] = Date.now() + SB_RESEND_MS; tick(); say("Sending a new code…");
      sbLinkAsked(); const {error} = mode === "reset" ? await sb.auth.resetPasswordForEmail(email, redirect ? {} : {redirectTo: back}) : await sb.auth.resend({type: "signup", email});
      say(error ? sbWords(error) : "Sent. Check your email (and your junk folder).");
    });
  }
  const sv = $("#sbServer"); if (sv) sv.addEventListener("click", sbSetupSheet);
}
// The first thing a new student sees: Mochi says hi, then the setup (no account) or sign in. Making an account is offered
// where it helps (backups, Pro in the setup; Settings any time; Create Account on the sign-in form), not on this first screen
function sbWelcomeHtml(){
  let mochi = ""; try { mochi = window.SBCOMP ? SBCOMP.rigSvg("plain-mochi", {eyes: "happy", mouth: "smile"}) : ""; } catch(e) {}
  // "No account needed" gets its own button: it closes the welcome like ×, which works on this device and starts the setup
  const ic = d => `<i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg></i>`;
  return `<div class="sb-welc">
    <div class="sb-welc-m" aria-hidden="true">${mochi}</div>
    <h3>Hi! I'm Mochi.<br>What are you studying?</h3>
    <p>Let's plan your semester. No account needed.</p>
    <ul>
      <li>${ic('<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM13 4h5.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H13z"/>')}Bring in deadlines from Canvas, Brightspace or Blackboard</li>
      <li>${ic('<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.2l2.4 2.4 4.6-5"/>')}See what to do tonight, and why</li>
      <li>${ic('<rect x="3" y="7" width="14" height="11" rx="2"/><path d="M7 4h12a2 2 0 0 1 2 2v9"/>')}Flashcards and quizzes from your own notes</li>
    </ul>
    <button type="button" class="btn primary sb-welc-go sb-welc-skip" data-act="close">Plan My Semester</button>
    <button type="button" class="btn sb-welc-cards" data-act="first-deck">Make Flashcards From My Notes</button>
    <span class="sb-welc-acct"><button type="button" class="link-btn sb-welc-alt" data-sbm="signin">I Already Have an Account</button></span>
  </div>`;
}
// Working on this device without an account from here on (a later sign-in brings everything along). Someone who has already
// answered the welcome keeps what they chose.
function sbStayLocal(){
  try { if (localStorage.getItem("studioso:welcomed")) return; localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem(SB_CFG, JSON.stringify("local")); SBGUEST.chose(); } catch(e) {}
}
// "Not Now", or closing the first welcome or sign-in sheet
function sbUseLater(first){
  if (first) sbStayLocal(); else { try { localStorage.setItem("studioso:welcomed", "1"); } catch(e) {} }
  syncLabel();
  toast(first ? "Saving on this device only. Sign in any time from Settings." : "Working on this device. Sign in from Settings to sync.");
}
document.getElementById("dlg").addEventListener("close", () => {
  if (sbUser || !dlg.querySelector('.sb-acct[data-first]:is([data-mode="hello"], [data-mode="signin"], [data-mode="signup"])')) return;
  try { if (localStorage.getItem("studioso:welcomed")) return; } catch(e) { return; }
  sbUseLater(true);
});
// Opened from the link in a password email (recovery session)
function sbNewPasswordSheet(){
  openSheet(`<form class="sheet sb-acct" data-mode="newpass">${head("Set a New Password")}
    <div class="sheet-body">${REQ_NOTE}
      ${sbPwHtml("New Password", "new-password", {autofocus: true})}
      <label class="f"><span class="lh">Confirm New Password ${REQ}</span><input type="password" name="confirm" required minlength="8" autocomplete="new-password"></label>
      <p class="status-msg" id="sbMsg" style="margin:0" aria-live="polite"></p></div>
    <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn primary" data-submit>Save Password</button></div>
  </form>`, fd => {
    const password = String(fd.get("password") || ""), say = t => { const m = $("#sbMsg"); if (m) m.textContent = t; };
    if (password.length < 8) { say("Use at least 8 characters."); return false; }
    if (!sbStrength(password).ok) { say(SB_WEAK); return false; }
    if (password !== String(fd.get("confirm") || "")) { say("The two passwords don't match."); return false; }
    say("Saving…");
    sb.auth.updateUser({password}).then(({error}) => {
      if (error) say(sbWords(error));
      else { if (dlg.open) dlg.close(); toast("Password updated. You're signed in."); }
    }, e => say(sbWords(e)));
    return false;
  });
  sbPwWire(dlg);
}
// A link in an email failed (expired or already used), or a sign-in with Google, Apple or Microsoft came back with an error
function sbLinkErrorSheet(){
  let tried = null; try { tried = JSON.parse(localStorage.getItem(SB_OAUTH_TRIED) || "null"); localStorage.removeItem(SB_OAUTH_TRIED); } catch (e) {}
  const E = SB_LINK_ERR || {}, emailLink = /otp_expired|email link|link is invalid|token has expired/i.test(E.code + " " + E.desc) || E.recovery;
  if (!emailLink && tried && Date.now() - tried.at < 30 * 60000) {
    openSheet(`<div class="sheet sb-acct">${head("Sign-In Didn't Finish")}
      <div class="sheet-body"><p style="margin:0" role="status">${esc(sbOAuthWords(E.desc, tried.p))}</p></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Close</button><button type="button" class="btn primary" data-sbm="signin">Try Again</button></div></div>`);
    dlg.querySelectorAll("[data-sbm]").forEach(b => b.addEventListener("click", () => sbSignInSheet(b.dataset.sbm)));
    return;
  }
  openSheet(`<div class="sheet sb-acct">${head("That Link Didn't Work")}
    <div class="sheet-body"><p style="margin:0" role="status">This link has expired or was already used. Links in Studyboard emails work once, for 1 hour.</p>
      <p class="mini" style="margin:0">Ask for a new one:</p>
      <div class="menu-list"><button type="button" data-sbm="forgot"><span>Send a New Password Reset</span></button><button type="button" data-sbm="signup"><span>Send a New Confirmation Code (New Account)</span></button><button type="button" data-sbm="signin"><span>Back to Sign In</span></button></div></div>
    <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Close</button></div></div>`);
  dlg.querySelectorAll("[data-sbm]").forEach(b => b.addEventListener("click", () => sbSignInSheet(b.dataset.sbm)));
}
// Signing out removes this account's copy from the device
const WIPE_KEYS = () => [LS2, LS2_IDB, LS1, LSB, OUTBOX, LS_TRASH, OUT_WORK, "studyboard:bugq", "studyboard:comp:uname", "studyboard:comp:helloDay",
  // what else the person signing out typed, drew or was told here, kept outside the main data: the next person to sign in on
  // this device must not find it (chats, drafts, saved signatures and their name, recent searches, a quiz under way)
  "studyboard:comp:chats", "studyboard:comp:chat", "studyboard:comp:idea", "studyboard:comp:lastline", "studyboard:pdeSigs", "studyboard:pdeMe", "studyboard:pdeCards",
  "studyboard:noteDraft", "studyboard:taskDraft", "studyboard:qaDraft", "studyboard:search:recent", "studyboard:noteHist", "studyboard:mock:run", "studyboard:quiz:run", "studyboard:tbDraft", "studyboard:tbScope", "studyboard:cmQueue", "studyboard:wbQueue",
  // this device's notifications, and the reminders it has shown or snoozed
  "studyboard:push", "studyboard:remFired", "studyboard:remSnooze"];
// What has to happen while the sign-in still lasts, the same for every way of signing out: the parts of the app that hold something
// of this account's are told, and notifications to this device are turned off, or its reminders would keep coming here for whoever
// uses it next. A slow or failed request doesn't hold the sign-out up
async function sbBeforeOut(){
  // (listeners clear what they keep outside this page; wait(promise) is for what has to finish while still signed in)
  const ends = [];
  try { window.dispatchEvent(new CustomEvent("sb:signing-out", {detail: {wait: p => ends.push(p)}})); } catch(e) {}
  try { if (window.SBPUSH) ends.push(SBPUSH.off()); } catch(e) {}
  try { await Promise.race([Promise.allSettled(ends), new Promise(r => setTimeout(r, 3000))]); } catch(e) {}
}
// Ends the sign-in, the same for every way of signing out: on the server when it answers, and on this device whatever the network
// does. With no connection and a sign-in older than an hour, the library tries to renew it first: it kept trying for 25 seconds, then
// gave up and left the sign-in saved, so the next start was signed in again
async function sbEndSession(){
  try { if (sb) await Promise.race([sb.auth.signOut(), new Promise(r => setTimeout(r, navigator.onLine === false ? 1500 : 5000))]); } catch(e) {}
  await sbForgetSession();
}
// Takes the saved sign-in off this device. Once it's gone the library has nothing to renew, so its own sign-out finishes at once and
// asks no server: that clears what else it keeps and stops the syncing. A renewal that comes back late isn't saved again
async function sbForgetSession(){
  const soon = f => Promise.race([f(), new Promise(r => setTimeout(r, 1500))]);
  try { await soon(async () => (authStorage() || localStorage).removeItem("studioso-auth")); } catch(e) {}
  try { if (sb) await soon(() => sb.auth.signOut({scope: "local"})); } catch(e) {}
}
async function wipeDeviceData(){
  deviceWiping = true;
  state = {courses:{}, tasks:{}, files:{}, notes:{}, decks:{}, events:{}, trash:{}, settings:{capacity:15}, updated:0};
  try { WIPE_KEYS().forEach(k => localStorage.removeItem(k)); } catch(e) {}
  try { Object.keys(localStorage).filter(k => k.startsWith("studyboard:ext:") || k.startsWith(SPILL_LATE)).forEach(k => localStorage.removeItem(k)); } catch(e) {}
  try { if (SBC.db) { const d = await SBC.db; d.close(); SBC.db = null; } } catch(e) {}
  try { if (window.caches) for (const k of await caches.keys()) { const c = await caches.open(k); for (const r of await c.keys()) if (/\/widgets\/today-data\.json/.test(r.url)) await c.delete(r); } } catch(e) {}
  try { if (lmsBridge()) await Promise.race([Promise.all(["brightspace", "canvas", "blackboard", "moodle"].map(id => Promise.resolve(lmsBridge().signOut(id)).catch(() => {}))), new Promise(r => setTimeout(r, 1500))]); } catch(e) {}
  try { localStorage.removeItem("studyboard:cvmail"); await Promise.race([DEVSECRET.wipe(["canvas-mail"]), new Promise(r => setTimeout(r, 1500))]); window.dispatchEvent(new Event("sb:secrets-wiped")); } catch(e) {}
  try {
    const names = ["studyboard-sync", "studyboard-search", "studyboard-photos", "studioso-fs", "studyboard-files", "studyboard-packs",
      "studyboard-lecture-drafts", "studyboard-present", "studyboard-capture", "studyboard-cpt-files"];   // unsaved recordings, slide decks and practice runs, photos waiting to be read, chat attachments
    try { if (FCACHE.db) { (await FCACHE.db).close(); FCACHE.db = null; } } catch (e) {}
    await Promise.race([Promise.all(names.map(n => new Promise(ok => { try { const r = indexedDB.deleteDatabase(n); r.onsuccess = r.onerror = r.onblocked = () => ok(); } catch(e) { ok(); } }))), new Promise(r => setTimeout(r, 1200))]);
  } catch(e) {}
  try { WIPE_KEYS().forEach(k => localStorage.removeItem(k)); localStorage.setItem(OWNER, NO_OWNER); } catch(e) {}
}
// Work that lives only on this device (it never syncs), so signing out would erase it for good: named before that
async function deviceOnlyWork(){
  const count = (name, store, key) => new Promise(ok => {
    try {
      const r = indexedDB.open(name); let made = false;
      r.onupgradeneeded = () => { made = true; r.transaction.abort(); };   // there was none: don't make one
      r.onerror = () => ok(0);
      r.onsuccess = () => { const d = r.result; if (made || !d.objectStoreNames.contains(store)) { d.close(); ok(0); return; }
        const st = d.transaction(store).objectStore(store), q = key ? st.get(key) : st.count();
        q.onsuccess = () => { d.close(); ok(key ? (Array.isArray(q.result) ? q.result.length : 0) : q.result || 0); }; q.onerror = () => { d.close(); ok(0); }; };
    } catch(e) { ok(0); }
  });
  const [rec, talks, shots] = await Promise.race([Promise.all([count("studyboard-lecture-drafts", "meta"), count("studyboard-present", "k", "list"), count("studyboard-capture", "q")]), new Promise(r => setTimeout(() => r([0, 0, 0]), 2500))]);
  const pics = new Set((JSON.stringify([state.decks, state.courses, state.tasks]).match(/"k":"i:[^"]+"/g) || [])).size;
  return [rec && plural0(rec, "unsaved lecture recording"), talks && plural0(talks, "presentation") + " in Rehearse", shots && plural0(shots, "captured photo") + " still to be read", pics && plural0(pics, "picture") + " not uploaded yet"].filter(Boolean);
}
async function sbSignOut(){
  const waiting = () => { let n = Object.keys(outboxGet()).length; try { (state.settings.photoThemes || []).forEach(r => { if (r && !r.asset) n++; }); } catch(e) {} return n; };
  try { await Promise.race([flushOutbox(), new Promise(r => setTimeout(r, 6000))]); } catch(e) {}
  const n = waiting(), only = await deviceOnlyWork().catch(() => []);
  const onlyNote = only.length ? ` These are only on this device and will be erased: ${only.join(", ")}. Save or finish them first if you need them.` : "";
  const note = n ? ` ${n} recent change${n === 1 ? "" : "s"} (or a photo) haven't reached your account yet and will be lost if you sign out now. Stay online for a minute and try again, or use Export in Settings first.` : "";
  confirmSheet(n ? "Not everything is saved yet" : "Sign out?", (n ? note.trim() : "Your data stays safe in your Studyboard account. This device's copy is removed, so sign back in to see it here again.") + onlyNote, n || only.length ? "Sign Out Anyway" : "Sign Out", async () => {
    sbLeave(); await sbBeforeOut();
    await sbEndSession();
    aiWipeLocal(true);
    await wipeDeviceData();
    location.reload();
  });
}

