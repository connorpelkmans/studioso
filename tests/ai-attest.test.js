// Unit tests for the app check (cloudflare/ai-pro/src/attest.js): Apple App Attest with our own test CA and keys in Apple's shapes,
// Google Play Integrity with Google's decode mocked, the signed sessions and every ATTEST_MODE.
const path = require("path"), assert = require("assert"), crypto = require("crypto"), {pathToFileURL} = require("url");
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); };

/* ---- DER and CBOR writers, for the fixtures ---- */
const len = n => n < 128 ? [n] : n < 256 ? [0x81, n] : [0x82, n >> 8, n & 255];
const der = (tag, ...parts) => { const body = Buffer.concat(parts.map(p => Buffer.from(p))); return Buffer.concat([Buffer.from([tag, ...len(body.length)]), body]); };
const seq = (...p) => der(0x30, ...p), set = (...p) => der(0x31, ...p);
const oid = hex => der(0x06, Buffer.from(hex, "hex"));
const int = n => der(0x02, Buffer.from([n]));
const utc = d => der(0x17, Buffer.from(d.toISOString().replace(/[-:T]/g, "").slice(2, 14) + "Z"));
const name = cn => seq(set(seq(oid("550403"), der(0x0c, Buffer.from(cn)))));
const ALG = {256: "2a8648ce3d040302", 384: "2a8648ce3d040303"};
function cert({subject, issuer, pub, signKey, bits, from, to, nonce}) {
  const spki = pub.export({type: "spki", format: "der"});
  const exts = nonce ? der(0xa3, seq(seq(oid("2a864886f763640802"), der(0x04, seq(der(0xa1, der(0x04, nonce))))))) : Buffer.alloc(0);
  const tbs = seq(der(0xa0, int(2)), int(7), seq(oid(ALG[bits])), name(issuer), seq(utc(from), utc(to)), name(subject), spki, exts);
  const sig = crypto.sign(bits === 384 ? "sha384" : "sha256", tbs, {key: signKey, dsaEncoding: "der"});
  return seq(tbs, seq(oid(ALG[bits])), der(0x03, Buffer.from([0]), sig));
}
function cbor(v) {
  const head = (major, n) => n < 24 ? Buffer.from([major << 5 | n]) : n < 256 ? Buffer.from([major << 5 | 24, n]) : n < 65536 ? Buffer.from([major << 5 | 25, n >> 8, n & 255]) : Buffer.from([major << 5 | 26, n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255]);
  if (Buffer.isBuffer(v) || v instanceof Uint8Array) return Buffer.concat([head(2, v.length), Buffer.from(v)]);
  if (typeof v === "string") { const b = Buffer.from(v); return Buffer.concat([head(3, b.length), b]); }
  if (typeof v === "number") return head(0, v);
  if (Array.isArray(v)) return Buffer.concat([head(4, v.length), ...v.map(cbor)]);
  const e = Object.entries(v); return Buffer.concat([head(5, e.length), ...e.flatMap(([k, x]) => [cbor(k), cbor(x)])]);
}
const sha = b => crypto.createHash("sha256").update(b).digest();
const u32 = n => Buffer.from([n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255]);
const b64 = b => Buffer.from(b).toString("base64");

(async () => {
  const A = await import(pathToFileURL(path.join(__dirname, "..", "cloudflare", "ai-pro", "src", "attest.js")).href);
  const tick = () => new Promise(r => setTimeout(r, 0));
  const mem = () => { const m = new Map(); return {m, get: async k => { await tick(); return m.get(k); }, put: async (k, v) => { await tick(); m.set(k, v); }, deleteAll: async () => { await tick(); m.clear(); }}; };

  /* The real Apple root is in the file, and it is Apple's: self-signed, the published fingerprint */
  const real = new crypto.X509Certificate(Buffer.from(A.APPLE_APP_ATTEST_ROOT.replace(/\s+/g, ""), "base64"));
  ok(real.subject.includes("Apple App Attestation Root CA") && real.verify(real.publicKey), "Apple's App Attest root CA, self-signed");
  eq(real.fingerprint256, "1C:B9:82:3B:A2:8B:A6:AD:2D:33:A0:06:94:1D:E2:AE:4F:51:3E:F1:D4:E8:31:B9:F7:E0:FA:7B:62:42:C9:32", "its published SHA-256 fingerprint");

  /* Test CA in Apple's shape: P-384 root and intermediate, P-256 credential key */
  const NOW = Date.UTC(2026, 11, 8, 12), from = new Date(NOW - 86400000), to = new Date(NOW + 365 * 86400000);
  const rootK = crypto.generateKeyPairSync("ec", {namedCurve: "P-384"}), midK = crypto.generateKeyPairSync("ec", {namedCurve: "P-384"});
  const rootDer = cert({subject: "Test Root", issuer: "Test Root", pub: rootK.publicKey, signKey: rootK.privateKey, bits: 384, from, to});
  const midDer = cert({subject: "Test CA 1", issuer: "Test Root", pub: midK.publicKey, signKey: rootK.privateKey, bits: 384, from, to});
  const APP = "ABCDE12345.com.studyboardapp.studyboard";
  const AAG = Buffer.from("appattest\0\0\0\0\0\0\0");
  function device({appId = APP, aaguid = AAG, signer = midK.privateKey, mid = midDer, nonceOverride} = {}) {
    const k = crypto.generateKeyPairSync("ec", {namedCurve: "P-256"});
    const point = k.publicKey.export({type: "spki", format: "der"}).subarray(-65), keyId = sha(point);
    let counter = 0;
    return {keyId: b64(keyId), priv: k.privateKey,
      attest(challenge) {
        const authData = Buffer.concat([sha(Buffer.from(appId)), Buffer.from([0x40]), u32(0), aaguid, Buffer.from([0, 32]), keyId, cbor({1: 2})]);
        const nonce = nonceOverride || sha(Buffer.concat([authData, sha(Buffer.from(challenge))]));
        const leaf = cert({subject: "leaf", issuer: "Test CA 1", pub: k.publicKey, signKey: signer, bits: 256, from, to, nonce});
        return b64(cbor({fmt: "apple-appattest", attStmt: {x5c: [leaf, mid], receipt: Buffer.from("r")}, authData}));
      },
      assert(challenge, c) {
        counter = c == null ? counter + 1 : c;
        const authData = Buffer.concat([sha(Buffer.from(appId)), Buffer.from([0x40]), u32(counter)]);
        const nonce = sha(Buffer.concat([authData, sha(Buffer.from(challenge))]));
        return b64(cbor({signature: crypto.sign("sha256", nonce, {key: k.privateKey, dsaEncoding: "der"}), authenticatorData: authData}));
      }};
  }

  /* The Worker's side, with in-memory Durable Objects and Google mocked */
  const ENV = {ATTEST_MODE: "log", GOOGLE_SERVICE_ACCOUNT: JSON.stringify({client_email: "x@y", private_key: "unused here"}), ATTEST_SECRET: "s".repeat(40), ATTEST_IOS_APP_ID: APP, ATTEST_ANDROID_PACKAGE: "com.studyboardapp.studyboard",
    ATTEST_ANDROID_CERT_SHA256: "AB:".repeat(31) + "AB, " + "cd".repeat(32), ATTEST_GCP_PROJECT_NUMBER: "123456789012", OWNER_TOKEN: "o".repeat(30)};
  const UID = "11111111-2222-3333-4444-555555555555", UID2 = "99999999-2222-3333-4444-555555555555";
  let now = NOW, google = null;
  const stores = new Map(), logs = new Map();
  const deps = {user: async t => t === "tokA" ? {id: UID} : t === "tokB" ? {id: UID2} : t === "anon" ? {id: UID, anonymous: true} : null, now: () => now,
    store: uid => { if (!stores.has(uid)) stores.set(uid, new A.AttestStore(mem())); return stores.get(uid); },
    attestLog: day => { if (!logs.has(day)) logs.set(day, new A.AttestStore(mem())); return logs.get(day); },
    googleDecode: async tok => google ? google(tok) : null, appleRoots: [new Uint8Array(rootDer)]};
  const req = (p, {method = "POST", body, tok = "tokA", headers = {}} = {}) => new Request("https://ai.example" + p, {method, headers: Object.assign({Authorization: "Bearer " + tok, "Content-Type": "application/json"}, headers), body: body ? JSON.stringify(body) : undefined});
  const call = async (p, o, env = ENV) => { const r = await A.attestRoute(req(p, o), env, deps); return r && {status: r.status, j: await r.json().catch(() => null), r}; };
  const challenge = async (tok = "tokA") => (await call("/v1/attest/challenge", {tok})).j.challenge;

  eq(await A.attestRoute(req("/v1/ai"), ENV, deps), null, "other paths go on to pro.js");
  eq((await call("/v1/attest/challenge", {tok: "bad"})).status, 401, "a challenge needs a sign-in");
  eq((await call("/v1/attest/challenge", {tok: "anon"})).status, 401, "not for a guest");
  eq((await call("/v1/attest/challenge", {}, {...ENV, ATTEST_MODE: "off"})).status, 503, "off: no endpoints");
  const c0 = await call("/v1/attest/challenge");
  ok(/^[A-Za-z0-9_-]{43}$/.test(c0.j.challenge) && c0.j.expiresIn === 300 && c0.j.projectNumber === "123456789012", "a challenge: 32 random bytes, 5 minutes, and the Play Integrity project number");
  ok(c0.r.headers.get("Access-Control-Allow-Headers").includes("X-Studyboard-Attest"), "its CORS allows the app's header");

  /* iOS: a valid attestation, then assertions */
  const dev = device();
  let ch = await challenge(), r = await call("/v1/attest/session", {body: {platform: "ios", challenge: ch, keyId: dev.keyId, attestation: dev.attest(ch)}});
  eq(r.status, 200, "a valid attestation earns a session"); ok(r.j.session && r.j.expiresIn === 3600000 && r.j.expiresAt === NOW + 3600000, "an hour, with expiresIn for the app's own clock");
  const iosSession = r.j.session;
  r = await call("/v1/attest/session", {body: {platform: "ios", challenge: ch, keyId: dev.keyId, attestation: dev.attest(ch)}});
  eq([r.status, r.j.reason], [403, "wrong_nonce"], "a replayed challenge is refused (one time only)");
  ch = await challenge(); r = await call("/v1/attest/session", {body: {platform: "ios", challenge: ch, keyId: dev.keyId, assertion: dev.assert(ch)}});
  eq(r.status, 200, "an assertion from the attested key earns a session");
  ch = await challenge(); r = await call("/v1/attest/session", {body: {platform: "ios", challenge: ch, keyId: dev.keyId, assertion: dev.assert(ch, 1)}});
  eq([r.status, r.j.reason], [403, "counter"], "an assertion whose counter didn't increase is refused");
  ch = await challenge(); r = await call("/v1/attest/session", {body: {platform: "ios", challenge: ch, keyId: dev.keyId, assertion: dev.assert(ch, 5)}});
  eq(r.status, 200, "...and the student isn't locked out: the device's next assertion (a higher counter) works");
  // two at once with counters 7 and 6 arriving out of order: one passes, the other is refused, and the app's retry (8) passes
  const [ca, cb] = [await challenge(), await challenge()];
  const both = await Promise.all([call("/v1/attest/session", {body: {platform: "ios", challenge: ca, keyId: dev.keyId, assertion: dev.assert(ca, 7)}}), call("/v1/attest/session", {body: {platform: "ios", challenge: cb, keyId: dev.keyId, assertion: dev.assert(cb, 6)}})]);
  ok(both.filter(x => x.status === 200).length >= 1, "concurrent assertions: at least one passes");
  ch = await challenge(); r = await call("/v1/attest/session", {body: {platform: "ios", challenge: ch, keyId: dev.keyId, assertion: dev.assert(ch, 8)}});
  eq(r.status, 200, "concurrent assertions: the retry passes");
  ch = await challenge(); const forged = dev.assert(ch, 9); const other = device();
  r = await call("/v1/attest/session", {body: {platform: "ios", challenge: ch, keyId: dev.keyId, assertion: other.assert(ch, 50)}});
  eq([r.status, r.j.reason], [403, "bad_signature"], "an assertion signed by another key is refused"); void forged;
  ch = await challenge(); r = await call("/v1/attest/session", {body: {platform: "ios", challenge: ch, keyId: other.keyId, assertion: other.assert(ch)}});
  eq([r.status, r.j.reason], [409, "unknown_key"], "a key this server doesn't know (reinstall, restore to a new phone): 409, the app attests a new one");
  ch = await challenge(); r = await call("/v1/attest/session", {body: {platform: "ios", challenge: ch, keyId: other.keyId, attestation: other.attest(ch)}});
  eq(r.status, 200, "...which re-registers cleanly");
  ch = await challenge("tokB"); r = await call("/v1/attest/session", {tok: "tokB", body: {platform: "ios", challenge: ch, keyId: dev.keyId, assertion: dev.assert(ch)}});
  eq([r.status, r.j.reason], [409, "unknown_key"], "another account on the same phone: its own key (keys are per account)");
  ch = await challenge(); r = await call("/v1/attest/session", {tok: "tokB", body: {platform: "ios", challenge: ch, keyId: dev.keyId, assertion: dev.assert(ch)}});
  eq(r.j.reason, "wrong_nonce", "another account can't use this account's challenge");

  // attestations that must fail
  const bad = async (d, reason, msg, env = ENV) => { const c = await challenge(); const x = await call("/v1/attest/session", {body: {platform: "ios", challenge: c, keyId: d.keyId, attestation: d.attest(c)}}, env); eq([x.status, x.j.reason], [403, reason], msg); };
  await bad(device({appId: "ZZZZZ99999.com.someone.else"}), "wrong_app", "another app id (team id + bundle id) is refused");
  await bad(device({aaguid: Buffer.from("appattestdevelop")}), "wrong_env", "a development key is refused in production");
  { const c = await challenge(), d = device({aaguid: Buffer.from("appattestdevelop")}); eq((await call("/v1/attest/session", {body: {platform: "ios", challenge: c, keyId: d.keyId, attestation: d.attest(c)}}, {...ENV, ATTEST_IOS_ENV: "development"})).status, 200, "...accepted with ATTEST_IOS_ENV development"); }
  await bad(device({nonceOverride: Buffer.alloc(32, 7)}), "wrong_nonce", "a certificate made for another challenge is refused");
  const rogue = crypto.generateKeyPairSync("ec", {namedCurve: "P-384"});
  const rogueMid = cert({subject: "Test CA 1", issuer: "Test Root", pub: rogue.publicKey, signKey: rogue.privateKey, bits: 384, from, to});
  await bad(device({signer: rogue.privateKey, mid: rogueMid}), "bad_chain", "a chain that doesn't lead to Apple's root is refused");
  { const c = await challenge(), d = device(); const x = await A.attestRoute(req("/v1/attest/session", {body: {platform: "ios", challenge: c, keyId: d.keyId, attestation: d.attest(c)}}), ENV, {...deps, appleRoots: undefined}); eq((await x.json()).reason, "bad_chain", "our test CA isn't trusted with the real Apple root"); }
  { const c = await challenge(), d = device(), d2 = device(); eq((await call("/v1/attest/session", {body: {platform: "ios", challenge: c, keyId: d2.keyId, attestation: d.attest(c)}})).j.reason, "wrong_key", "a key id that isn't the certificate's key is refused"); }
  { const c = await challenge(), d = device(); now = NOW + 6 * 60000; eq((await call("/v1/attest/session", {body: {platform: "ios", challenge: c, keyId: d.keyId, attestation: d.attest(c)}})).j.reason, "wrong_nonce", "a challenge older than 5 minutes is refused"); now = NOW; }
  { const c = await challenge(); eq((await call("/v1/attest/session", {body: {platform: "ios", challenge: c, keyId: dev.keyId, attestation: "AAAA"}})).j.reason, "malformed", "garbage is refused, not thrown"); }

  /* Android: Google's verdict */
  const verdict = (ch, o = {}) => ({requestDetails: {requestPackageName: "com.studyboardapp.studyboard", requestHash: ch, timestampMillis: String(now - 2000), ...(o.rd || {})},
    appIntegrity: {appRecognitionVerdict: "PLAY_RECOGNIZED", packageName: "com.studyboardapp.studyboard", certificateSha256Digest: [Buffer.alloc(32, 0xab).toString("base64url")], versionCode: "1", ...(o.ai || {})},
    deviceIntegrity: {deviceRecognitionVerdict: ["MEETS_DEVICE_INTEGRITY"], ...(o.di || {})}, accountDetails: {appLicensingVerdict: "LICENSED"}});
  const droid = async (o, msg, want) => { const c = await challenge(); google = () => typeof o === "function" ? o(c) : verdict(c, o); const x = await call("/v1/attest/session", {body: {platform: "android", challenge: c, token: "t".repeat(40)}}); google = null; eq(want === 200 ? x.status : x.j.reason, want, msg); return x; };
  const andOk = await droid({}, "a genuine Play app on a real device earns a session", 200);
  await droid({ai: {certificateSha256Digest: [Buffer.alloc(32, 0xcd).toString("base64url")]}}, "the second signing certificate in the list (an app update's rollout) is accepted too", 200);
  await droid({rd: {requestPackageName: "com.evil.clone"}}, "another package is refused", "wrong_app");
  await droid({ai: {certificateSha256Digest: [Buffer.alloc(32, 1).toString("base64url")]}}, "re-signed (modified) apps are refused", "wrong_cert");
  await droid({ai: {appRecognitionVerdict: "UNRECOGNIZED_VERSION"}}, "an app Play doesn't recognise is refused", "app_not_recognized");
  await droid({di: {deviceRecognitionVerdict: ["MEETS_BASIC_INTEGRITY"]}}, "a rooted phone or emulator is refused", "device_integrity");
  await droid({di: {deviceRecognitionVerdict: []}}, "no device verdict is refused", "device_integrity");
  await droid({rd: {requestHash: "another-challenge"}}, "a token made for another challenge is refused", "wrong_nonce");
  await droid({rd: {timestampMillis: String(now - 20 * 60000)}}, "an old token is refused", "stale");
  await droid(c => ({...verdict(c), requestDetails: {requestPackageName: "com.studyboardapp.studyboard", nonce: Buffer.from(c).toString("base64url"), timestampMillis: String(now)}}), "a classic request's nonce works too", 200);
  { const c = await challenge(); google = () => { throw new Error("quota"); }; const x = await call("/v1/attest/session", {body: {platform: "android", challenge: c, token: "t".repeat(40)}}); google = null; eq([x.status, x.j.reason], [503, "google_unavailable"], "Google down or over quota: 503 google_unavailable"); }
  ok(andOk.j.session, "android session");

  /* Google's decode, with the service account: the JWT, the token, the call */
  { const rsa = crypto.generateKeyPairSync("rsa", {modulusLength: 2048});
    const sa = {client_email: "sb@proj.iam.gserviceaccount.com", private_key: rsa.privateKey.export({type: "pkcs8", format: "pem"}), token_uri: "https://oauth2.googleapis.com/token"};
    const cfg = A.attestConfig({...ENV, GOOGLE_SERVICE_ACCOUNT: JSON.stringify(sa)}); const calls = [];
    const fetchFn = async (url, o) => { calls.push(url);
      if (url === sa.token_uri) { const jwt = new URLSearchParams(o.body).get("assertion").split("."); const claims = JSON.parse(Buffer.from(jwt[1], "base64url"));
        ok(crypto.verify("sha256", Buffer.from(jwt[0] + "." + jwt[1]), rsa.publicKey, Buffer.from(jwt[2], "base64url")) && claims.scope.includes("playintegrity") && claims.iss === sa.client_email, "a JWT signed with the service account's key, for Play Integrity");
        return {ok: true, status: 200, json: async () => ({access_token: "ya29.x", expires_in: 3600})}; }
      ok(url === "https://playintegrity.googleapis.com/v1/com.studyboardapp.studyboard:decodeIntegrityToken" && o.headers.Authorization === "Bearer ya29.x" && JSON.parse(o.body).integrity_token === "tok", "decodeIntegrityToken for our package, with the OAuth token");
      return {ok: true, status: 200, json: async () => ({tokenPayloadExternal: {hello: 1}})}; };
    const dec = A.makeGoogleDecode(cfg, fetchFn);
    eq(await dec("tok", NOW), {hello: 1}, "the decoded verdict"); await dec("tok", NOW + 1000);
    eq(calls.filter(u => u === sa.token_uri).length, 1, "the OAuth token is reused");
    eq(A.makeGoogleDecode(A.attestConfig({...ENV, GOOGLE_SERVICE_ACCOUNT: ""})), null, "no service account: no decode (Android sessions answer unconfigured)"); }

  /* Sessions and the policy */
  const H = (plat, s, extra = {}) => new Request("https://ai.example/v1/ai", {method: "POST", headers: Object.assign({"X-Studyboard-Platform": plat}, s ? {"X-Studyboard-Attest": s} : {}, extra)});
  const check = (mode, plat, s, tier = "trial", uid = UID) => A.attestCheck(H(plat, s), {...ENV, ATTEST_MODE: mode}, {uid, tier, now: () => now, attestLog: deps.attestLog});
  eq(await check("off", "iphone", ""), {ok: true, platform: "ios", reason: "off", attested: false}, "off: nothing checked");
  eq(await check("enforce-starter", "iphone-ai", iosSession), {ok: true, platform: "ios", reason: "valid", attested: true}, "a valid session passes");
  eq((await check("enforce-starter", "android", andOk.j.session)).ok, true, "Android session passes");
  eq((await check("log", "iphone", "")).ok, true, "log: never refused (no session)");
  eq((await check("log", "iphone", "v1.garbage.x")).ok, true, "log: never refused (garbage)");
  for (const mode of ["enforce-starter", "enforce-all"]) {
    eq(await check(mode, "iphone", ""), {ok: false, platform: "ios", reason: "missing", attested: false}, mode + ": the iPhone app without a session (offline first launch, App Attest unsupported) is refused for a free tier");
    eq((await check(mode, "android", "")).reason, "missing", mode + ": Android too");
    eq((await check(mode, "web-mac", "")).ok, true, mode + ": the website is unaffected (Turnstile and limits)");
    eq((await check(mode, "", "")).ok, true, mode + ": an older app with no platform: the web's protections");
    eq((await check(mode, "web-mac", "v1.AAAAAAAAAAAA." + "A".repeat(43))).ok, false, mode + ": a browser never sends a session; a forged one is untrusted");
    eq((await check(mode, "android", iosSession)).reason, "platform_mismatch", mode + ": an iPhone session on a request that claims Android");
  }
  eq((await check("enforce-starter", "iphone", "", "paid")).ok, true, "enforce-starter never refuses paid Pro");
  eq((await check("enforce-starter", "android", "", "paid")).ok, true, "...on Android either (a rooted phone keeps paid Pro)");
  eq((await check("enforce-all", "iphone", "", "paid")).ok, false, "enforce-all refuses paid Pro without a session too");
  eq((await check("enforce-starter", "iphone", "", "starter")).ok, false, "a starter tier counts as free");
  eq((await check("enforce-starter", "iphone", iosSession, "trial", UID2)).reason, "wrong_user", "a session is bound to its account (sign out and in as someone else)");
  now = NOW + 3600000 + 1; eq((await check("enforce-starter", "iphone", iosSession)).reason, "expired", "an expired session is refused"); now = NOW;
  const tampered = iosSession.replace(/\.(.)/, (m, c) => "." + (c === "A" ? "B" : "A"));
  eq((await check("enforce-starter", "iphone", tampered)).reason, "bad_signature", "a changed session is refused");
  eq((await A.attestCheck(H("iphone", ""), {ATTEST_MODE: "enforce-starter"}, {uid: UID, tier: "trial"})).reason, "unconfigured", "enforce without ATTEST_SECRET: nothing refused, reason unconfigured");
  eq((await A.attestCheck(H("iphone", ""), {...ENV, ATTEST_MODE: "enforce-starter", ATTEST_IOS_APP_ID: ""}, {uid: UID, tier: "trial", attestLog: deps.attestLog})).ok, true, "enforce with the iPhone app id missing: the iPhone app isn't locked out (unconfigured)");
  eq((await A.attestCheck(H("android", ""), {...ENV, ATTEST_MODE: "enforce-starter", GOOGLE_SERVICE_ACCOUNT: ""}, {uid: UID, tier: "trial", attestLog: deps.attestLog})).reason, "unconfigured", "...nor Android without the service account");
  eq(A.attestConfig({ATTEST_MODE: "nonsense"}).mode, "off", "an unknown mode is off");
  eq(A.attestConfig({ATTEST_SESSION_MINUTES: "99999"}).sessionMs, 240 * 60000, "sessions last at most 4 hours");

  /* The owner's counts: platforms and reasons only */
  const o = await call("/v1/owner/attest?days=3", {method: "GET", tok: ENV.OWNER_TOKEN});
  ok(o.status === 200 && o.j.total.session.ios.issued >= 4 && o.j.total.check.ios.missing >= 2 && o.j.total.blocked.ios.missing >= 1 && o.j.total.session.android.device_integrity === 2, "counts by kind, platform and reason");
  ok(!JSON.stringify(o.j).includes(UID) && !JSON.stringify(o.j).includes(dev.keyId), "no account or key ids in the counts");
  eq((await call("/v1/owner/attest", {method: "GET", tok: "nope"})).status, 404, "the counts need OWNER_TOKEN");

  /* Rate: at most 40 session tries a day per student */
  { const d = {...deps, store: () => s1}, s1 = new A.AttestStore(mem()); let last;
    for (let i = 0; i < 41; i++) { const c = (await (await A.attestRoute(req("/v1/attest/challenge"), ENV, d)).json()).challenge; last = await A.attestRoute(req("/v1/attest/session", {body: {platform: "android", challenge: c, token: "x".repeat(40)}}), ENV, d); }
    eq(last.status, 429, "at most 40 checks a day per student (each can cost an Apple or Google call)"); }

  /* Delete My Account forgets the keys */
  eq(await A.attestRoute(req("/v1/me", {method: "DELETE"}), ENV, deps), null, "DELETE /v1/me goes on to pro.js");
  eq(await deps.store(UID).getKey(A.b64u(Buffer.from(dev.keyId, "base64"))), null, "...after the student's keys are forgotten");

  /* CORS for the app's header on pro.js's preflight */
  const pre = A.withAttestCors(new Response(null, {status: 204, headers: {"Access-Control-Allow-Headers": "Authorization, X-Studyboard-Platform"}}));
  eq(pre.headers.get("Access-Control-Allow-Headers"), "Authorization, X-Studyboard-Platform, X-Studyboard-Attest", "the preflight allows X-Studyboard-Attest");

  /* index.js routes the endpoints and has the Durable Object; wrangler binds it */
  const fs = require("fs"), idx = fs.readFileSync(path.join(__dirname, "..", "cloudflare", "ai-pro", "src", "index.js"), "utf8"), wr = fs.readFileSync(path.join(__dirname, "..", "cloudflare", "ai-pro", "wrangler.jsonc"), "utf8");
  ok(/attestRoute\(request, env/.test(idx) && /class AttestKeys/.test(idx) && /withAttestCors\(/.test(idx), "index.js routes the app check endpoints");
  ok(/"ATTEST"/.test(wr) && /AttestKeys/.test(wr), "wrangler.jsonc binds ATTEST");

  console.log(`ai-attest: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
