/* ===== module: 20-packs.js ===== */
/* Pro content from the server (THEME-PACKS.md)
   A Pro theme's animated scene, its companions' art and its sounds aren't part of the app: each Pro theme is a pack the server hands
   out (the theme-pack edge function) only to an account allowed to use it (Pro, the free weeks, a code, a grant, the days after Pro
   ends, a theme bought with credits, a Founder's own theme, or a holiday theme on its free days), or for a counted 5-minute preview. The app knows every pack only by
   its SHA-256 (index.html's start-up script, /*SCENE-IDS*\/), checks what it gets against that before running anything, and the page's
   Content-Security-Policy names the same hashes, so no other script can run in a pack's place. Packs this account may keep are kept
   on this device (IndexedDB, by account) for offline use; a signed check that says the account no longer has Pro drops them. */
const SBPACKS = (() => {
  // id -> {sha (hex, of the whole pack), js (base64 SHA-256 of its script)}
  const LIST = {};
  String((window.SB_LAZY || {}).sceneIds || "").split(" ").forEach(e => { const p = e.split("."); if (p[0] && /^[0-9a-f]{64}$/.test(p[1] || "")) LIST[p[0]] = {sha: p[1], js: p[2] || ""}; });
  const K_IDX = "studyboard:packs", DB = "studyboard-packs", STORE_N = "p";
  const BOOT = Date.now(), NOTE_MS = 4000, HOLD_MS = 4000, TIMEOUT = 15000, RETRY_MS = 60000;
  const mem = new Map(), wait = new Map(), failed = new Map(), subs = new Set();
  const uidNow = () => { try { return typeof sbUser !== "undefined" && sbUser ? sbUser.id : ""; } catch (e) { return ""; } };
  const has = id => !!LIST[id];
  // The iPhone and desktop apps keep the sign-in in the keychain, which hands it over a moment after start: until then the account
  // from last time (10-plan.js) stands in, only to show what that account keeps on this device (the server is asked once it's signed in)
  const standIn = () => { if (uidNow()) return ""; try { return typeof PLAN !== "undefined" && PLAN && PLAN.standIn ? PLAN.standIn() : ""; } catch (e) { return ""; } };
  const ownerOk = r => r.uid === (uidNow() || "guest") || (!!r.uid && r.uid === standIn());
  const note = (msg) => { try { toast(msg); } catch (e) {} };
  const changed = id => { subs.forEach(f => { try { f(id); } catch (e) { console.warn("packs", e); } }); };

  /* ---- what this device keeps, by account (the index is read at start, before the database answers) ---- */
  const idx = () => { try { const v = JSON.parse(localStorage.getItem(K_IDX) || "null"); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } };
  const idxSet = v => { try { localStorage.setItem(K_IDX, JSON.stringify(v)); } catch (e) {} };
  const kept = (uid, id) => { const v = idx()[uid]; return !!uid && !!v && Array.isArray(v) && v.includes(id); };
  let dbP = null;
  const db = () => dbP || (dbP = new Promise((res, rej) => {
    try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE_N); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error("blocked")); }
    catch (e) { rej(e); }
  }).catch(e => { dbP = null; throw e; }));
  const tx = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(STORE_N, mode), s = t.objectStore(STORE_N); let out; Promise.resolve(fn(s)).then(v => { out = v; }); t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error("abort")); }); };
  const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const cacheGet = (uid, id) => tx("readonly", s => req(s.get(uid + "|" + id))).catch(() => null);
  async function cachePut(rec){
    try {
      await tx("readwrite", s => req(s.put(rec, rec.uid + "|" + rec.id)));
      const v = idx(), l = new Set(Array.isArray(v[rec.uid]) ? v[rec.uid] : []); l.add(rec.id); v[rec.uid] = [...l]; idxSet(v);
      return true;
    } catch (e) { return false; }   // storage full or private mode: the pack still works now, just isn't kept
  }
  // Drops what's kept for an account (all of it, or all but `keep`); every account when uid is "*"
  async function cacheDrop(uid, keep){
    const k = new Set(keep || []);
    try {
      await tx("readwrite", async s => {
        const keys = await req(s.getAllKeys());
        keys.forEach(key => { const [u, id] = String(key).split("|"); if ((uid === "*" || u === uid) && !k.has(id)) s.delete(key); });
      });
    } catch (e) {}
    const v = idx(); if (uid === "*") Object.keys(v).forEach(u => { v[u] = (v[u] || []).filter(id => k.has(id)); if (!v[u].length) delete v[u]; });
    else { v[uid] = (v[uid] || []).filter(id => k.has(id)); if (!v[uid].length) delete v[uid]; }
    idxSet(v);
    try { if (bc) bc.postMessage({t: "drop", uid, keep: [...k]}); } catch (e) {}
  }
  // Another window of the app dropped an account's packs: this one lets go of them too
  let bc = null;
  try { bc = new BroadcastChannel("studyboard-packs"); bc.onmessage = e => { const m = e.data || {}; if (m.t === "drop") forget(r => (m.uid === "*" || r.uid === m.uid) && !(m.keep || []).includes(r.id) && r.kind !== "preview"); }; } catch (e) {}

  /* ---- checking and running a pack ---- */
  const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
  async function shaOf(text){ if (!(window.crypto && crypto.subtle)) throw new Error("unsupported"); return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))); }
  // A pack's script calls SBPACK_REG (from its own script) with a function that makes its scene library
  const pending = new Map();
  window.SBPACK_REG = (id, f) => { const p = pending.get(id); if (p && typeof f === "function") p.f = f; };
  const libOf = id => { const p = pending.get(id); pending.delete(id); if (!p || typeof p.f !== "function") throw new Error("refused"); return p.f(); };
  // The script runs from a blob: address made from the pack's checked text (open() has already matched its SHA-256 against this
  // build's). The website's header can't name a hash for each of the 100 packs (Cloudflare allows 2,000 characters a line), so both
  // policies allow blob: scripts, which only code already running here can make. Where blob: isn't allowed, it runs inline instead,
  // under the page's policy, which names each pack's hash.
  function runBlob(id, js){
    return new Promise(resolve => {
      let url = ""; try { url = URL.createObjectURL(new Blob([js], {type: "text/javascript"})); } catch (e) { resolve(false); return; }
      const s = document.createElement("script"), end = ok => { try { URL.revokeObjectURL(url); } catch (e) {} s.remove(); resolve(ok); };
      s.onload = () => end(true); s.onerror = () => end(false); s.src = url;
      document.head.appendChild(s);
    });
  }
  async function runJs(id, js){
    pending.set(id, {});
    if (await runBlob(id, js) && pending.get(id) && pending.get(id).f) return libOf(id);
    pending.set(id, {});
    const s = document.createElement("script"); s.textContent = js;
    try { document.head.appendChild(s); } finally { s.remove(); }
    return libOf(id);
  }
  // A pack's text, checked against this build's SHA-256 for it, made ready to use
  async function open(id, text, grant, uid){
    if (!LIST[id] || typeof text !== "string") throw new Error("unknown");
    if (await shaOf(text) !== LIST[id].sha) throw new Error("tampered");
    const p = JSON.parse(text);
    if (!p || p.id !== id) throw new Error("tampered");
    const rec = {id, uid, sha: LIST[id].sha, kind: grant.kind, exp: grant.exp, until: 0, wall: Infinity, js: p.js || "", comp: p.comp || null, files: p.files || {}, lib: null};
    if (p.js) rec.lib = await runJs(id, p.js);
    return rec;
  }

  /* ---- the server ---- */
  const err = (why, extra) => Object.assign(new Error(why), {why}, extra || {});
  // The server the app uses (a guest, saving on this device only, still asks Studyboard's own server, with its public key)
  const server = () => { try { const c = typeof sbConfig === "function" ? sbConfig() : null; if (c && c.url && c.key) return c; } catch (e) {} return typeof SB_DEFAULT !== "undefined" && SB_DEFAULT.url && SB_DEFAULT.key ? SB_DEFAULT : null; };
  // fetch with a time limit (a server that never answers counts as one that's down)
  async function timed(url, init, ms){
    const ac = typeof AbortController === "function" ? new AbortController() : null, t = setTimeout(() => { try { ac && ac.abort(); } catch (e) {} }, ms);
    try { return await fetch(url, Object.assign({}, init, {signal: ac ? ac.signal : undefined})); }
    catch (e) { throw err(e && e.name === "AbortError" ? "timeout" : "offline"); }
    finally { clearTimeout(t); }
  }
  async function ask(id, preview){
    if (navigator.onLine === false) throw err("offline");
    const cfg = server(); if (!cfg) throw err("offline");
    const body = {id, sha: LIST[id].sha, v: 1};
    if (preview) body.preview = true;
    try { if (typeof PLAN !== "undefined" && PLAN && PLAN.deviceId) body.device = PLAN.deviceId(); } catch (e) {}
    let tok = cfg.key;
    if (uidNow() && typeof sb !== "undefined" && sb && sb.auth) { try { const {data: d} = await sb.auth.getSession(); if (d && d.session && d.session.access_token) tok = d.session.access_token; } catch (e) {} }
    const res = await timed(cfg.url.replace(/\/+$/, "") + "/functions/v1/theme-pack", {method: "POST", credentials: "omit", cache: "no-store", headers: {"content-type": "application/json", apikey: cfg.key, authorization: "Bearer " + tok}, body: JSON.stringify(body)}, TIMEOUT);
    let data = null; try { data = await res.json(); } catch (e) {}
    if (!res.ok) {
      const st = res.status;
      throw err(st === 403 ? "denied" : st === 401 ? "signin" : st === 429 ? "busy" : st === 404 ? "missing" : "server", {status: st, info: data || {}});
    }
    if (!data || !data.ok || typeof data.url !== "string" || !data.grant) throw err("server");
    const g = data.grant;
    if (g.id !== id || g.sha !== LIST[id].sha) throw err("server");
    if ((g.uid || "") !== (uidNow() || "guest")) throw err("server", {wrongUid: true});
    if (typeof PLAN !== "undefined" && PLAN && PLAN.verifyPack) { const v = await PLAN.verifyPack(g); if (v === "forged") throw err("server"); }
    const r = await timed(data.url, {credentials: "omit", cache: "no-store"}, 45000);
    if (!r.ok) throw err(r.status === 404 || r.status === 400 ? "missing" : "server");
    let text; try { text = await r.text(); } catch (e) { throw err("offline"); }
    return {text, grant: g, now: Number(data.now) || Math.floor(Date.now() / 1000), left: data.left};
  }

  /* ---- what's here now ---- */
  function forget(pred){
    let any = false;
    for (const [id, r] of [...mem]) if (pred(r)) { mem.delete(id); any = true; changed(id); }
    return any;
  }
  const live = id => { const r = mem.get(id); if (!r) return null; if (r.kind === "preview" && (performance.now() > r.until || Date.now() > r.wall)) { mem.delete(id); changed(id); return null; } if (!ownerOk(r) && r.kind !== "preview") { mem.delete(id); changed(id); return null; } return r; };
  const ready = id => !!live(id);
  // The pack for an account allowed to keep it: from this device, else from the server
  function want(id){
    if (!has(id)) return Promise.resolve(false);
    if (ready(id)) return Promise.resolve(true);
    if (wait.has(id)) return wait.get(id);
    // (a refusal is asked again only after 30 minutes, or at once when the plan changes; a pack the server didn't have after 2
    // minutes, so a theme comes back soon once the server has it again; trouble with the network after a minute)
    const f = failed.get(id); if (f && Date.now() - f.at < (f.why === "denied" ? 30 * 60000 : f.why === "missing" ? 2 * 60000 : RETRY_MS) && f.uid === uidNow()) return Promise.resolve(false);
    const uid = uidNow(), su = standIn();
    let again = false;
    const p = (async () => {
      if (!uid && su) {
        const c = kept(su, id) ? await cacheGet(su, id) : null;
        if (c && c.sha === LIST[id].sha && typeof c.text === "string") {
          try { const rec = await open(id, c.text, c.grant || {kind: "full"}, su); if (su === standIn() || su === uidNow()) { mem.set(id, rec); changed(id); return true; } } catch (e) {}
        }
        return false;
      }
      if (uid) {
        const c = await cacheGet(uid, id);
        if (c && c.sha === LIST[id].sha && typeof c.text === "string") {
          try { const rec = await open(id, c.text, c.grant || {kind: "full"}, uid); if (uid === uidNow()) { mem.set(id, rec); failed.delete(id); changed(id); return true; } }
          catch (e) { await cacheDrop(uid, (idx()[uid] || []).filter(x => x !== id)); }
        }
      }
      try {
        const got = await ask(id, false);
        const rec = await open(id, got.text, got.grant, uid || "guest");
        if (uid !== uidNow()) return false;
        mem.set(id, rec); failed.delete(id);
        if (uid && (got.grant.kind === "full" || got.grant.kind === "holiday")) cachePut({uid, id, sha: rec.sha, text: got.text, grant: got.grant, at: Date.now()});
        changed(id);
        return true;
      } catch (e) {
        // the account changed while this was asked (signing in finishing as the app opens: the request went before the session was
        // back, and the server's answer was for the account that was there then): not a failure, it's asked again for this one
        if ((uid !== uidNow() || (e.why === "server" && e.wrongUid)) && (tries.get(id) || 0) < 3) { tries.set(id, (tries.get(id) || 0) + 1); again = true; return false; }
        failed.set(id, {at: Date.now(), why: e.why || e.message, uid});
        quiet(id, e.why || e.message);
        changed(id);
        return false;
      }
    })().finally(() => { wait.delete(id); if (again) { again = false; setTimeout(() => want(id), 400); } });
    wait.set(id, p);
    return p;
  }
  // A theme that couldn't load is shown as the free theme, with one quiet note (once a session for each kind of trouble)
  // (the note waits a few seconds: a theme that comes a moment later, from another try, says nothing)
  const said = new Set(), tries = new Map();
  function quiet(id, why){
    // (the sounds-only pack isn't a theme: the theme itself may well be showing)
    if (!LIST[id] || !LIST[id].js) return;
    const k = why === "offline" || why === "timeout" ? "net" : why === "denied" || why === "signin" ? "pro" : "other"; if (said.has(k)) return;
    setTimeout(() => { if (said.has(k) || ready(id) || wait.has(id)) return; said.add(k); quiet1(k); }, NOTE_MS);
  }
  function quiet1(k){
    note(k === "net" ? "Your theme will be back when you're online again. The plain theme is showing for now." : k === "pro" ? "That theme is part of Studyboard Pro, so the plain theme is showing." : "Your theme couldn't load right now, so the plain theme is showing. It'll try again soon.");
  }
  // A counted 5-minute preview: the server decides (and counts), and its clock decides when it ends
  const pwait = new Map();
  function preview(id){
    if (!has(id)) return Promise.resolve({ok: false, why: "unknown"});
    const r = live(id); if (r && r.kind === "preview") return Promise.resolve({ok: true, kind: "preview", ms: r.until - performance.now()});
    if (!pwait.has(id)) pwait.set(id, preview1(id).finally(() => pwait.delete(id)));
    return pwait.get(id);
  }
  async function preview1(id){
    try {
      const got = await ask(id, true), g = got.grant;
      const rec = await open(id, got.text, g, uidNow() || "guest");
      // its end, by the server's clock: counted on this device's steady clock (changing the device's time doesn't move it) and on
      // the wall clock too (the steady clock can stand still while a computer sleeps), whichever comes first
      if (g.kind === "preview") { const ms = Math.max(0, g.exp - got.now) * 1000; rec.until = performance.now() + ms; rec.wall = Date.now() + ms; }
      mem.set(id, rec); failed.delete(id);
      if (g.kind === "full" && uidNow()) cachePut({uid: uidNow(), id, sha: rec.sha, text: got.text, grant: g, at: Date.now()});
      changed(id);
      return {ok: true, kind: g.kind, ms: g.kind === "preview" ? rec.until - performance.now() : Infinity, left: got.left};
    } catch (e) { return {ok: false, why: e.why || e.message, info: e.info || {}}; }
  }
  function endPreview(id){ const r = mem.get(id); if (r && r.kind === "preview") { mem.delete(id); changed(id); } }

  // For effSkinId/applySkin: may this theme be shown now? A pack theme only once its pack is here (a kept one is waited for a
  // moment at start, so the theme from last time doesn't flash to the plain one); else it's asked for, and the plain theme shows
  const held = new Set();
  function usable(id){
    if (!has(id)) return true;
    if (ready(id)) return true;
    // a preview's pack is asked for by the preview itself (01-style-shop.js), never as the account's own
    if (held.has(id)) return false;
    want(id);
    return kept(uidNow() || standIn(), id) && Date.now() - BOOT < HOLD_MS && wait.has(id);
  }

  /* ---- Pro ended, or another account signed in ---- */
  // A signed check of the plan (10-plan.js): no Pro any more, so what's kept for Pro goes (themes this account keeps without Pro
  // stay: one bought with credits, a Founder's own theme). What's showing now stays for the rest of this session while the app's
  // own style grace lasts.
  function planChecked(uid, pro){
    if (!uid) return;
    // Pro (or the free weeks) began: a pack the server refused a moment ago is asked for again at once
    if (pro) { for (const [id, f] of [...failed]) if (f.why === "denied") failed.delete(id); return; }
    // (a holiday theme's pack stays through its free days, with the animation sounds)
    const hol = typeof HOLIDAY_THEMES === "undefined" ? [] : HOLIDAY_THEMES.ids();
    const keep = Object.keys(LIST).filter(id => { try { return hol.includes(id) || (id === "sfx" && hol.length > 0) || !!(window.SBCREDITS && SBCREDITS.owns("skin", id)) || !!(window.SBEARLY && SBEARLY.keeps(id)); } catch (e) { return false; } });
    cacheDrop(uid, keep);
    let grace = false; try { grace = typeof PLAN !== "undefined" && PLAN && PLAN.styleGrace && PLAN.styleGrace(); } catch (e) {}
    if (!grace) forget(r => r.uid === uid && r.kind !== "preview" && !keep.includes(r.id));
  }
  let lastUid = null;
  function accountCheck(){
    const u = uidNow();
    if (u === lastUid) return; const was = lastUid; lastUid = u;
    if (was === null) return;
    // nothing of one account carries over to the next: what's in memory goes (what's kept stays on this device, under its account)
    forget(r => r.kind !== "preview" && r.uid !== (u || "guest"));
    failed.clear(); said.clear();
  }

  // The files a pack brings (sounds), as fresh ArrayBuffers
  function file(name){
    for (const id of [...mem.keys()]) { const r = live(id); if (r && r.files && r.files[name]) { const b = atob(r.files[name]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; } }
    return null;
  }

  // its pack is on its way (asked for and not answered yet)
  const loading = id => !ready(id) && (wait.has(id) || pwait.has(id));
  const api = {LIST, has, ready, want, preview, endPreview, usable, loading, hold: (id, on) => { if (on) held.add(id); else held.delete(id); }, planChecked, accountCheck, file, lib: id => { const r = live(id); return r ? r.lib : null; }, rec: live,
    js: id => { const r = live(id); return r ? r.js : ""; }, comp: id => { const r = live(id); return r ? r.comp : null; },
    onChange: f => { subs.add(f); return () => subs.delete(f); }, failed: id => failed.get(id) || null, kept: id => kept(uidNow(), id),
    dropAll: () => { forget(() => true); return cacheDrop("*"); }};
  // a pack arrived or went: the theme and its scene follow
  subs.add(() => { clearTimeout(api._t); api._t = setTimeout(() => { try { applySkin(); } catch (e) {} try { scheduleRender(); } catch (e) {} }, 0); });
  try { hook("render", accountCheck); } catch (e) {}
  // the plan changed (a trial or a purchase began, a code was redeemed): a refused pack may be allowed now
  try { hook("plan-changed", () => { let any = false; for (const [id, f] of [...failed]) if (f.why === "denied") { failed.delete(id); any = true; } if (any) { said.delete("other"); said.delete("pro"); try { applySkin(); } catch (e) {} } }); } catch (e) {}
  // signing out removes this device's copy of the account (wipeDeviceData deletes the packs' database): let go of it first
  window.addEventListener("sb:signing-out", () => { forget(() => true); try { localStorage.removeItem(K_IDX); } catch (e) {} if (dbP) dbP.then(d => d.close(), () => {}); dbP = null; });
  window.addEventListener("online", () => { for (const [id, f] of [...failed]) if (f.why === "offline" || f.why === "timeout") failed.delete(id); try { applySkin(); } catch (e) {} });
  if (window.__SB_TEST) window.__sbPacks = api;
  return api;
})();
window.SBPACKS = SBPACKS;
