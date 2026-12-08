/* App check for Studyboard AI (cloudflare/ai-pro/src/attest.js, README "App check"). In the App Store and Google Play apps, proof
   that requests come from the genuine app on a real device: Apple App Attest on the iPhone and iPad, Google Play Integrity on
   Android, through the native plugin StudyboardAttest (ios-wrapper/native/StudyboardAttest.swift,
   android-wrapper/.../attest/StudyboardAttestPlugin.kt). A check earns a signed session (an hour) that goes with each Studyboard AI
   request as X-Studyboard-Attest.

   window.SBATTEST.header()   -> Promise of {} or {"X-Studyboard-Attest": session}. On the website, the desktop app, without the
                                 plugin, signed out, offline or after any failure: {}. Never throws, waits at most a few seconds.
   window.SBATTEST.renew()    -> after the server refused a job with 403 {error: "attest"}: drops the session, gets a new one, and
                                 resolves to the header to send the job again with ({} if it couldn't)
   window.SBATTEST.note(r)    -> a sentence for the student when a free job was refused (r: the server's reason, or the last one here)
   Nothing here can stop the app: failures leave the header off, and the server decides (its ATTEST_MODE). */
window.SBATTEST = (() => {
  const H = "X-Studyboard-Attest", LS = "studyboard:attest", KEYS = "studyboard:attestKeys";
  const MARGIN = 5 * 60000, LONGEST = 4 * 3600000, MIN = 60000;
  let inflight = null, waitUntil = 0, last = "";
  const now = () => Date.now();
  const read = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
  const write = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const base = () => { try { return typeof AI_PRO !== "undefined" ? AI_PRO : ""; } catch (e) { return ""; } };
  const uid = () => { try { return typeof sbUser !== "undefined" && sbUser && !sbUser.is_anonymous && sbUser.id ? String(sbUser.id) : ""; } catch (e) { return ""; } };
  const signIn = async () => { try { return typeof aiSessionToken === "function" ? await aiSessionToken() : ""; } catch (e) { return ""; } };
  const os = () => { try { const C = window.Capacitor; if (!C || !C.isNativePlatform || !C.isNativePlatform()) return ""; const p = C.getPlatform ? C.getPlatform() : ""; return p === "ios" || p === "android" ? p : ""; } catch (e) { return ""; } };
  const plugin = () => {
    try {
      if (!os()) return null;
      const C = window.Capacitor;
      if (C.isPluginAvailable && !C.isPluginAvailable("StudyboardAttest")) return null;
      return (C.Plugins && C.Plugins.StudyboardAttest) || (C.registerPlugin ? C.registerPlugin("StudyboardAttest") : null);
    } catch (e) { return null; }
  };
  const later = (why, ms) => { last = why; waitUntil = now() + ms; return false; };
  // The session, timed by this device's own clock from when it arrived (a phone set to the wrong time still works), for this account only
  const held = who => {
    const s = read(LS);
    if (!s || s.uid !== who || typeof s.session !== "string") return null;
    const t = now(); if (!(t >= s.got && t < s.until && s.until - s.got <= LONGEST)) return null;
    return s;
  };
  const post = async (path, body, tok, ms = 10000) => {
    const ctl = typeof AbortController === "function" ? new AbortController() : null, timer = ctl ? setTimeout(() => ctl.abort(), ms) : 0;
    try {
      const r = await fetch(base() + path, {method: "POST", headers: {"Content-Type": "application/json", Authorization: "Bearer " + tok}, body: JSON.stringify(body || {}), cache: "no-store", signal: ctl ? ctl.signal : undefined});
      const j = await r.json().catch(() => ({}));
      return {status: r.status, ok: r.ok, j: j || {}};
    } catch (e) { return {status: 0, ok: false, j: {}}; }
    finally { if (timer) clearTimeout(timer); }
  };
  const code = e => String((e && (e.code || e.message)) || e || "").toLowerCase();

  async function obtain(){
    const P = plugin(), who = uid(), kind = os();
    if (!P || !who) return later(P ? "signed_out" : "unsupported", P ? 0 : 86400000);
    if (!base()) return later("off", 3600000);
    try { const s = await P.isSupported(); if (s && s.supported === false) return later("unsupported", 86400000); } catch (e) { /* an older plugin: try anyway */ }
    const tok = await signIn(); if (!tok) return later("signed_out", 0);
    const keys = read(KEYS) || {};
    let counterMiss = 0;
    for (let round = 0; round < 3; round++) {
      const c = await post("/v1/attest/challenge", {}, tok);
      if (c.status === 0) return later("offline", 30000);
      if (!c.ok || typeof c.j.challenge !== "string") return later(c.status === 503 ? "off" : "server", c.status === 503 ? 30 * MIN : 5 * MIN);
      const challenge = c.j.challenge;
      let r;
      if (kind === "android") {
        let t; try { t = await P.integrityToken({challenge, projectNumber: String(c.j.projectNumber || "")}); }
        catch (e) { const x = code(e); return later(/network|offline/.test(x) ? "offline" : /unsupported|play_store|api_not_available|play_services/.test(x) ? "unsupported" : "google_unavailable", /unsupported/.test(x) ? 86400000 : 5 * MIN); }
        r = await post("/v1/attest/session", {platform: "android", challenge, token: t && t.token}, tok, 20000);
      } else {
        const keyId = keys[who];
        if (keyId) {
          let a = null;
          try { a = await P.assertion({keyId, challenge}); }
          catch (e) { if (/invalid_key|invalidkey/.test(code(e))) { delete keys[who]; write(KEYS, keys); continue; } return later("server_unavailable", 5 * MIN); }
          r = await post("/v1/attest/session", {platform: "ios", challenge, keyId, assertion: a && a.assertion}, tok);
          // a key the server doesn't know (a reinstall, a restore to a new phone, another account), or a counter that won't move
          // on: start again with a new key
          if (r.j.reason === "unknown_key" || (r.j.reason === "counter" && ++counterMiss > 1)) { delete keys[who]; write(KEYS, keys); continue; }
          if (r.j.reason === "counter") continue;
        } else {
          let g, a;
          try { g = await P.generateKey(); a = await P.attestKey({keyId: g.keyId, challenge}); }
          catch (e) { const x = code(e); return later(/unsupported/.test(x) ? "unsupported" : "server_unavailable", /unsupported/.test(x) ? 86400000 : 5 * MIN); }
          r = await post("/v1/attest/session", {platform: "ios", challenge, keyId: g.keyId, attestation: a && a.attestation}, tok, 20000);
          if (r.ok) { keys[who] = g.keyId; write(KEYS, keys); }
        }
      }
      if (r.ok && typeof r.j.session === "string") {
        const life = Math.min(LONGEST, Math.max(MIN, Number(r.j.expiresIn) || 3600000)), t = now();
        write(LS, {uid: who, session: r.j.session, got: t, until: t + life});
        last = ""; waitUntil = 0; return true;
      }
      if (r.status === 0) return later("offline", 30000);
      if (r.status === 429) return later("rate", 60 * MIN);
      if (r.status === 503) return later(r.j.reason || "server", 5 * MIN);
      if (r.j.reason === "wrong_nonce") continue;
      return later(r.j.reason || "refused", 6 * 60 * MIN);
    }
    return later(last || "refused", 5 * MIN);
  }
  // one at a time (two jobs at once share one check)
  const refresh = () => inflight || (inflight = obtain().catch(() => later("error", 5 * MIN)).finally(() => { inflight = null; }));
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  async function header(wait = 4000){
    try {
      if (!plugin()) return {};
      const who = uid(); if (!who) return {};
      let s = held(who);
      if (s && s.until - now() > MARGIN) return {[H]: s.session};
      // nearly over: use it, and get the next one meanwhile
      if (s) { refresh(); return {[H]: s.session}; }
      if (now() < waitUntil) return {};
      await Promise.race([refresh(), sleep(wait)]);
      s = held(who);
      return s ? {[H]: s.session} : {};
    } catch (e) { return {}; }
  }
  async function renew(){
    try { write(LS, null); waitUntil = 0; return await header(12000); } catch (e) { return {}; }
  }
  const NOTES = {
    offline: "The free Studyboard AI needs a quick check that this is the official app, and that needs the internet. Connect, then try again.",
    unsupported: "This device can't prove it's running the official Studyboard app, so the free Studyboard AI isn't available on it. Studyboard AI Pro still works here.",
    device_integrity: "The free Studyboard AI needs a phone that passes Google Play's device check (not rooted, not an emulator). Studyboard AI Pro still works here.",
    app_not_recognized: "This copy of Studyboard isn't the one from Google Play. Install Studyboard from Google Play to use the free AI.",
    wrong_cert: "This copy of Studyboard isn't the one from Google Play. Install Studyboard from Google Play to use the free AI.",
    google_unavailable: "Google's app check isn't answering right now. Try again in a few minutes.",
    server_unavailable: "Apple's app check isn't answering right now. Try again in a few minutes.",
    rate: "Too many app checks today. Try again later."
  };
  const note = r => NOTES[r || last] || "Studyboard AI couldn't confirm this is the official Studyboard app just now. Check your connection and try again in a minute.";
  // back online after an offline first launch: check again at once
  try { window.addEventListener("online", () => { if (last === "offline") waitUntil = 0; }); } catch (e) {}
  // get the session a little after start, so the first AI job doesn't wait for it
  try { setTimeout(() => { if (plugin() && uid()) refresh(); }, 8000); } catch (e) {}
  return Object.freeze({header, renew, note, reason: () => last, HEADER: H});
})();
