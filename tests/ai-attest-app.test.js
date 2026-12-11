// node tests/ai-attest-app.test.js: the app's side of the app check (src/js/01-attest.js, window.SBATTEST) on the website and with
// a mocked StudyboardAttest plugin (iPhone and Android), against a mocked server. Every failure leaves the header off, never throws.
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); };
const SRC = fs.readFileSync(path.join(__dirname, "..", "src", "js", "01-attest.js"), "utf8");
const H = "X-Studyboard-Attest";

function load({os = "", plugin = null, server = null, user = "u1", clock = null, store = null} = {}) {
  const ls = store || new Map(), listeners = {};
  const t = {now: Date.now()};
  const DateX = class extends Date { static now(){ return clock ? clock() : Date.now(); } };
  const ctx = {
    console, JSON, Promise, Math, Number, String, Object, Array, Error, AbortController,
    setTimeout: (f, ms) => ms >= 8000 ? 0 : setTimeout(f, ms), clearTimeout, Date: DateX,
    localStorage: {getItem: k => ls.has(k) ? ls.get(k) : null, setItem: (k, v) => ls.set(k, String(v)), removeItem: k => ls.delete(k)},
    AI_PRO: "https://ai.example", sbUser: user ? {id: user} : null, aiSessionToken: async () => "jwt",
    fetch: async (url, o) => { if (!server) throw new Error("offline"); const r = await server(url.replace("https://ai.example", ""), JSON.parse(o.body || "{}"), o); if (r === "offline") throw new TypeError("Failed to fetch"); return {status: r.status || 200, ok: (r.status || 200) < 300, json: async () => r.j || {}}; }
  };
  ctx.window = {addEventListener: (e, f) => { listeners[e] = f; }};
  if (os) ctx.window.Capacitor = {isNativePlatform: () => true, getPlatform: () => os, isPluginAvailable: n => n === "StudyboardAttest" && !!plugin, Plugins: plugin ? {StudyboardAttest: plugin} : {}};
  vm.createContext(ctx); vm.runInContext(SRC, ctx);
  return {A: ctx.window.SBATTEST, ctx, ls, listeners, t};
}
// A server like attest.js: challenges, keys per account, counters, sessions
function fakeServer(o = {}) {
  const s = {calls: [], keys: {}, n: 0, mode: o.mode || "ok"};
  s.fn = async (p, b) => {
    s.calls.push(p + (b.attestation ? ":attest" : b.assertion ? ":assert" : b.token ? ":token" : ""));
    if (s.mode === "offline") return "offline";
    if (s.mode === "off") return {status: 503, j: {error: "off"}};
    if (p === "/v1/attest/challenge") return {j: {challenge: "c" + (++s.n), expiresIn: 300, projectNumber: "123456789012"}};
    if (s.mode === "google_down") return {status: 503, j: {error: "attest", reason: "google_unavailable"}};
    if (s.mode === "rooted") return {status: 403, j: {error: "attest", reason: "device_integrity"}};
    if (b.platform === "ios" && b.assertion) {
      if (!s.keys[b.keyId]) return {status: 409, j: {error: "attest", reason: "unknown_key"}};
      if (s.counterFails) { s.counterFails--; return {status: 403, j: {error: "attest", reason: "counter"}}; }
    }
    if (b.attestation) s.keys[b.keyId] = true;
    return {j: {session: "v1.sess" + s.n + ".sig", expiresIn: 3600000, expiresAt: 0}};
  };
  return s;
}
const iosPlugin = (o = {}) => { const p = {made: 0, asserted: 0,
  isSupported: async () => ({supported: o.supported !== false}),
  generateKey: async () => ({keyId: "key" + (++p.made)}),
  attestKey: async ({keyId, challenge}) => { if (o.attestFail) throw Object.assign(new Error("x"), {code: o.attestFail}); return {attestation: "att:" + keyId + ":" + challenge}; },
  assertion: async ({keyId}) => { p.asserted++; if (o.lost && o.lost.includes(keyId)) throw Object.assign(new Error("gone"), {code: "invalid_key"}); return {assertion: "as:" + keyId}; }}; return p; };
const droidPlugin = (o = {}) => ({isSupported: async () => ({supported: true}),
  integrityToken: async ({challenge, projectNumber}) => { if (o.fail) throw Object.assign(new Error("x"), {code: o.fail}); assert.strictEqual(projectNumber, "123456789012"); return {token: "tok:" + challenge}; }});

(async () => {
  /* The website, and the desktop app: nothing */
  { const s = fakeServer(); const {A} = load({server: s.fn}); eq(JSON.parse(JSON.stringify(await A.header())), {}, "web: no header"); eq(s.calls, [], "web: no calls"); }
  { const {A} = load({os: "ios", plugin: null, server: fakeServer().fn}); eq(JSON.parse(JSON.stringify(await A.header())), {}, "an app build without the plugin: no header"); }
  { const {A} = load({os: "ios", plugin: iosPlugin(), server: fakeServer().fn, user: null}); eq(JSON.parse(JSON.stringify(await A.header())), {}, "signed out: no header"); }

  /* iPhone: first time attests a key, then reuses the session */
  const store = new Map(), s1 = fakeServer(), p1 = iosPlugin();
  let {A} = load({os: "ios", plugin: p1, server: s1.fn, store});
  let h = await A.header(); ok(/^v1\.sess/.test(h[H]), "iPhone: a session on the first job");
  eq(s1.calls, ["/v1/attest/challenge", "/v1/attest/session:attest"], "made and attested a key");
  eq((await A.header())[H], h[H], "the session is reused (no new check)"); eq(s1.calls.length, 2, "no more calls");
  // two jobs at once share one check
  store.delete("studyboard:attest"); const two = await Promise.all([A.header(), A.header()]);
  ok(two[0][H] && two[0][H] === two[1][H] && s1.calls.filter(c => c.endsWith(":assert")).length === 1, "two jobs at once: one assertion");

  /* app restart: the next check is an assertion with the saved key */
  ({A} = load({os: "ios", plugin: p1, server: s1.fn, store})); store.delete("studyboard:attest");
  h = await A.header(); ok(h[H] && s1.calls[s1.calls.length - 1] === "/v1/attest/session:assert", "restart: an assertion, not a new key");

  /* the key is lost (restore to a new iPhone: the saved key id is there, the Secure Enclave key isn't): a new key, cleanly */
  { const s = fakeServer(), p = iosPlugin({lost: ["old"]}), st = new Map([["studyboard:attestKeys", JSON.stringify({u1: "old"})]]);
    s.keys.old = true; const {A} = load({os: "ios", plugin: p, server: s.fn, store: st});
    ok((await A.header())[H], "a lost key: re-registers and gets a session"); eq(JSON.parse(st.get("studyboard:attestKeys")).u1, "key1", "the new key is kept"); }
  /* the server doesn't know the key (reinstall kept it, server forgot it, or Delete My Account): a new key */
  { const s = fakeServer(), p = iosPlugin(), st = new Map([["studyboard:attestKeys", JSON.stringify({u1: "unknown"})]]);
    const {A} = load({os: "ios", plugin: p, server: s.fn, store: st});
    ok((await A.header())[H], "unknown key on the server: re-registers"); eq(s.calls, ["/v1/attest/challenge", "/v1/attest/session:assert", "/v1/attest/challenge", "/v1/attest/session:attest"], "assert, 409, then attest"); }
  /* a counter refused once (two checks crossed): tried again, not locked out; refused twice: a new key */
  { const s = fakeServer(), p = iosPlugin(), st = new Map([["studyboard:attestKeys", JSON.stringify({u1: "k"})]]); s.keys.k = true; s.counterFails = 1;
    const {A} = load({os: "ios", plugin: p, server: s.fn, store: st}); ok((await A.header())[H], "a counter refused once: the retry works"); eq(p.made, 0, "same key"); }
  { const s = fakeServer(), p = iosPlugin(), st = new Map([["studyboard:attestKeys", JSON.stringify({u1: "k"})]]); s.keys.k = true; s.counterFails = 2;
    const {A} = load({os: "ios", plugin: p, server: s.fn, store: st}); ok((await A.header())[H], "refused twice: a new key works"); eq(p.made, 1, "a new key"); }

  /* account switch: sessions and keys are per account */
  { const st = new Map(), s = fakeServer(), p = iosPlugin(); let x = load({os: "ios", plugin: p, server: s.fn, store: st});
    const a = (await x.A.header())[H]; x = load({os: "ios", plugin: p, server: s.fn, store: st, user: "u2"});
    const b = (await x.A.header())[H]; ok(a && b && a !== b, "another account gets its own session"); eq(Object.keys(JSON.parse(st.get("studyboard:attestKeys"))).sort(), ["u1", "u2"], "and its own key");
    x = load({os: "ios", plugin: p, server: s.fn, store: st, user: "u1"}); const before = s.calls.length; ok((await x.A.header())[H], "back to the first account"); ok(s.calls.slice(before).includes("/v1/attest/session:assert"), "...with its own key, by assertion"); }

  /* offline first launch: no header, quickly, nothing thrown; back online: checks again */
  { const s = fakeServer({mode: "offline"}); const x = load({os: "ios", plugin: iosPlugin(), server: s.fn});
    const t0 = Date.now(); eq(JSON.parse(JSON.stringify(await x.A.header())), {}, "offline: no header"); ok(Date.now() - t0 < 3000, "offline: no long wait");
    eq(x.A.reason(), "offline", "offline: the reason"); ok(/internet/.test(x.A.note()), "offline: a clear note");
    eq(JSON.parse(JSON.stringify(await x.A.header())), {}, "offline: no retry storm (waits 30 s)"); const c = s.calls.length;
    s.mode = "ok"; x.listeners.online(); ok((await x.A.header())[H], "back online: a session at once"); ok(s.calls.length > c, "checked again"); }
  /* the server's check is off (or not deployed): no header, and not asked again for a while */
  { const s = fakeServer({mode: "off"}); const x = load({os: "ios", plugin: iosPlugin(), server: s.fn}); eq(JSON.parse(JSON.stringify(await x.A.header())), {}, "server off: no header"); const c = s.calls.length; await x.A.header(); eq(s.calls.length, c, "server off: not asked again"); }
  /* App Attest unsupported (simulator, some devices): no header, not asked again today, a clear note */
  { const s = fakeServer(); const x = load({os: "ios", plugin: iosPlugin({supported: false}), server: s.fn}); eq(JSON.parse(JSON.stringify(await x.A.header())), {}, "unsupported: no header"); eq(s.calls, [], "unsupported: no calls"); ok(/Pro still works/.test(x.A.note()), "unsupported: says Pro still works"); }
  { const x = load({os: "ios", plugin: iosPlugin({attestFail: "server_unavailable"}), server: fakeServer().fn}); eq(JSON.parse(JSON.stringify(await x.A.header())), {}, "Apple's server down: no header"); ok(/Apple/.test(x.A.note()), "and a note"); }

  /* Android */
  { const s = fakeServer(); const x = load({os: "android", plugin: droidPlugin(), server: s.fn}); ok((await x.A.header())[H], "Android: a session"); eq(s.calls, ["/v1/attest/challenge", "/v1/attest/session:token"], "Android: challenge, then the Play Integrity token"); }
  { const s = fakeServer({mode: "google_down"}); const x = load({os: "android", plugin: droidPlugin(), server: s.fn}); eq(JSON.parse(JSON.stringify(await x.A.header())), {}, "Google down or over quota: no header"); ok(/Google/.test(x.A.note()), "and a note"); }
  { const s = fakeServer({mode: "rooted"}); const x = load({os: "android", plugin: droidPlugin(), server: s.fn}); eq(JSON.parse(JSON.stringify(await x.A.header())), {}, "a rooted phone or emulator: no header"); ok(/rooted/.test(x.A.note()), "and a note"); }
  { const x = load({os: "android", plugin: droidPlugin({fail: "PLAY_STORE_NOT_FOUND"}), server: fakeServer().fn}); eq(JSON.parse(JSON.stringify(await x.A.header())), {}, "no Play Store: no header"); eq(x.A.reason(), "unsupported", "unsupported"); }

  /* the clock: a session is timed by the device's own clock from when it came, and a clock that jumps can't stretch it */
  { let t = Date.UTC(2020, 0, 1); const s = fakeServer(), st = new Map(); const x = load({os: "ios", plugin: iosPlugin(), server: s.fn, clock: () => t, store: st});
    ok((await x.A.header())[H], "a phone set years behind still gets and uses a session");
    t += 56 * 60000; const c = s.calls.length; ok((await x.A.header())[H], "nearly over: still used..."); await new Promise(r => setTimeout(r, 10)); ok(s.calls.length > c, "...while the next is fetched");
    t -= 10 * 86400000; const c2 = s.calls.length; ok((await x.A.header())[H], "the clock jumps back: the session isn't trusted to last; a new one"); ok(s.calls.length > c2, "checked again"); }

  /* refused by the server mid-session (expired, or the server's secret changed): renew gets a new one */
  { const s = fakeServer(); const x = load({os: "ios", plugin: iosPlugin(), server: s.fn}); const a = (await x.A.header())[H]; const b = (await x.A.renew())[H]; ok(a && b && a !== b, "renew: a new session for the retry"); }
  /* nothing throws, whatever the plugin does */
  { const bad = {isSupported: () => { throw new Error("boom"); }, generateKey: () => Promise.reject(new Error("x")), attestKey: () => null, assertion: () => null};
    const x = load({os: "ios", plugin: bad, server: fakeServer().fn}); eq(JSON.parse(JSON.stringify(await x.A.header())), {}, "a broken plugin: no header, no throw"); eq(JSON.parse(JSON.stringify(await x.A.renew())), {}, "renew too"); }

  ok(/"01-ai\.js", "01-attest\.js"/.test(fs.readFileSync(path.join(__dirname, "..", "src", "app.json"), "utf8")), "the app loads it after 01-ai.js");
  console.log(`ai-attest-app: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
