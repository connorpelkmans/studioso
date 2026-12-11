// App check for Studyboard AI: is a request from the genuine, unmodified iPhone or Android app on a real device?
//
//   iPhone and iPad: Apple App Attest (DCAppAttestService). The app makes a key in the Secure Enclave, Apple certifies it once
//     (attestation: Apple's App Attest root CA, the app id, a one-time challenge), and the key then signs each new challenge
//     (assertion: signature and an ever-increasing counter).
//   Android: Google Play Integrity (standard requests). The app asks Google for a token over a one-time challenge (its requestHash);
//     the Worker has Google decode it (a service account) and checks the package, the signing certificate, PLAY_RECOGNIZED and
//     MEETS_DEVICE_INTEGRITY, the challenge and the time.
//   Either way, a check that passes earns a short signed session (an hour by default), sent as X-Studyboard-Attest on later
//   requests, so Apple and Google aren't asked on every job.
//
// The website and the desktop app can't be checked this way. For them the protections stay Cloudflare Turnstile, the per-device
// meter and the free weeks' shared ceiling (README, "App check").
//
// Policy (env ATTEST_MODE, off unless set):
//   "off"              nothing is checked (the default)
//   "log"              checked and counted (GET /v1/owner/attest), never refused
//   "enforce-starter"  a free (starter, trial) job from the iPhone or Android app needs a valid session; paid Pro is never refused
//   "enforce-all"      the same for paid Pro too
// A request that says it's from the iPhone or Android app (X-Studyboard-Platform) without a valid session, or that carries a bad
// session, is untrusted under the enforce modes; a request that says it's a browser gets the web's protections.
//
// ---- INTEGRATION (the only lines pro.js needs; index.js already routes the endpoints below) ----
// In handle(), once `user` and `tier` are known and before any free (starter / trial) job is reserved:
//
//   import { attestCheck } from "./attest.js";
//   const att = await attestCheck(request, env, { ...deps, uid: user.id, tier });
//   if (!att.ok) return json({ on: true, error: "attest", reason: att.reason }, 403);
//
// and add "X-Studyboard-Attest" to CORS "Access-Control-Allow-Headers" in pro.js (index.js also adds it to the preflight answer
// through withAttestCors, so the app's header can't break a request before then).
//
// Endpoints (routed by attestRoute, before pro.js's handle):
//   POST /v1/attest/challenge   signed in: {challenge, expiresIn, projectNumber?}. One-time, 5 minutes, kept per student
//   POST /v1/attest/session     signed in: {platform: "ios", challenge, keyId, attestation | assertion} or
//                               {platform: "android", challenge, token} -> {session, expiresAt} | 403 {error: "attest", reason}
//   GET  /v1/owner/attest?days=30  OWNER_TOKEN: counts by day, platform and reason. No ids, nothing about any student
// Delete My Account (DELETE /v1/me) also forgets the student's App Attest keys here, then carries on to pro.js.

export const ATTEST_HEADER = "X-Studyboard-Attest";
export const MODES = ["off", "log", "enforce-starter", "enforce-all"];
export const CHALLENGE_TTL = 5 * 60000;
const MAX_CHALLENGES = 8, MAX_KEYS = 10, MAX_SESSIONS_A_DAY = 40;

// Apple App Attestation Root CA (https://www.apple.com/certificateauthority/private/, valid to 2045). Self-signed; SHA-256
// fingerprint 1C:B9:82:3B:A2:8B:A6:AD:2D:33:A0:06:94:1D:E2:AE:4F:51:3E:F1:D4:E8:31:B9:F7:E0:FA:7B:62:42:C9:32
export const APPLE_APP_ATTEST_ROOT = `MIICITCCAaegAwIBAgIQC/O+DvHN0uD7jG5yH2IXmDAKBggqhkjOPQQDAzBSMSYwJAYDVQQDDB1BcHBsZSBBcHAgQXR0ZXN0YXRpb24gUm9vdCBDQTETMBEGA1UECgwK
QXBwbGUgSW5jLjETMBEGA1UECAwKQ2FsaWZvcm5pYTAeFw0yMDAzMTgxODMyNTNaFw00NTAzMTUwMDAwMDBaMFIxJjAkBgNVBAMMHUFwcGxlIEFwcCBBdHRlc3RhdGlv
biBSb290IENBMRMwEQYDVQQKDApBcHBsZSBJbmMuMRMwEQYDVQQIDApDYWxpZm9ybmlhMHYwEAYHKoZIzj0CAQYFK4EEACIDYgAERTHhmLW07ATaFQIEVwTtT4dyctdh
NbJhFs/Ii2FdCgAHGbpphY3+d8qjuDngIN3WVhQUBHAoMeQ/cLiP1sOUtgjqK9auYen1mMEvRq9Sk3Jm5X8U62H+xTD3FE9TgS41o0IwQDAPBgNVHRMBAf8EBTADAQH/
MB0GA1UdDgQWBBSskRBTM72+aEH/pwyp5frq5eWKoTAOBgNVHQ8BAf8EBAMCAQYwCgYIKoZIzj0EAwMDaAAwZQIwQgFGnByvsiVbpTKwSga0kP0e8EeDS4+sQmTvb7vn
53O5+FRXgeLhpJ06ysC5PrOyAjEAp5U4xDgEgllF7En3VcE3iexZZtKeYnpqtijVoyFraWVIyd/dganmrduC1bmTBGwD`;

/* ---------- settings ---------- */
const list = v => String(v || "").split(",").map(s => s.trim()).filter(Boolean);
// A certificate digest as Play Console shows it (hex, with or without colons) or as Google's verdict has it (base64url): hex
export function digestHex(v) {
  const s = String(v || "").trim();
  if (/^([0-9a-f]{2}:?){32}$/i.test(s)) return s.replace(/:/g, "").toLowerCase();
  try { const b = b64d(s); return b.length === 32 ? hex(b) : ""; } catch (e) { return ""; }
}
export function attestConfig(env) {
  const mode = MODES.includes(String(env.ATTEST_MODE || "").trim()) ? String(env.ATTEST_MODE).trim() : "off";
  const secret = String(env.ATTEST_SECRET || "");
  const mins = Number(env.ATTEST_SESSION_MINUTES);
  let sa = null; try { sa = env.GOOGLE_SERVICE_ACCOUNT ? JSON.parse(env.GOOGLE_SERVICE_ACCOUNT) : null; } catch (e) { sa = null; }
  return {
    mode,
    // without a signing secret of at least 32 characters no session can be issued: then nothing is refused (reason "unconfigured")
    ready: secret.length >= 32,
    secret,
    sessionMs: (Number.isFinite(mins) && mins >= 5 ? Math.min(mins, 240) : 60) * 60000,
    // "<Team ID>.<bundle id>", e.g. ABCDE12345.com.studyboardapp.studyboard (comma-separated for more than one)
    iosAppIds: list(env.ATTEST_IOS_APP_ID).filter(x => /^[A-Z0-9]{10}\.[A-Za-z0-9.-]+$/.test(x)),
    // "development" also accepts keys from Xcode builds (aaguid appattestdevelop); TestFlight and the App Store are production
    iosDev: String(env.ATTEST_IOS_ENV || "").trim() === "development",
    androidPackage: String(env.ATTEST_ANDROID_PACKAGE || "").trim(),
    androidCerts: list(env.ATTEST_ANDROID_CERT_SHA256).map(digestHex).filter(Boolean),
    projectNumber: /^\d{6,20}$/.test(String(env.ATTEST_GCP_PROJECT_NUMBER || "").trim()) ? String(env.ATTEST_GCP_PROJECT_NUMBER).trim() : "",
    serviceAccount: sa && sa.client_email && sa.private_key ? sa : null
  };
}

/* ---------- bytes ---------- */
const te = new TextEncoder();
export const hex = b => [...b].map(x => x.toString(16).padStart(2, "0")).join("");
export function b64d(s) {
  s = String(s || "").replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s)) throw new Error("base64");
  while (s.length % 4) s += "=";
  const bin = atob(s), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
export const b64u = b => { let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const sha256 = async b => new Uint8Array(await crypto.subtle.digest("SHA-256", typeof b === "string" ? te.encode(b) : b));
const cat = (...a) => { const out = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let o = 0; for (const x of a) { out.set(x, o); o += x.length; } return out; };
const same = (a, b) => { if (!a || !b || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; };
const sameText = (a, b) => same(te.encode(String(a || "")), te.encode(String(b || "")));

/* ---------- CBOR (only what App Attest uses: maps, arrays, byte and text strings, integers) ---------- */
export function cborDecode(bytes) {
  let i = 0, depth = 0;
  const need = n => { if (i + n > bytes.length) throw new Error("cbor"); };
  const len = info => {
    if (info < 24) return info;
    const n = info === 24 ? 1 : info === 25 ? 2 : info === 26 ? 4 : info === 27 ? 8 : -1;
    if (n < 0) throw new Error("cbor");
    need(n); let v = 0; for (let k = 0; k < n; k++) v = v * 256 + bytes[i++];
    if (v > Number.MAX_SAFE_INTEGER) throw new Error("cbor");
    return v;
  };
  const item = () => {
    if (++depth > 16) throw new Error("cbor");
    need(1); const b = bytes[i++], major = b >> 5, info = b & 31;
    let v;
    if (major === 0) v = len(info);
    else if (major === 1) v = -1 - len(info);
    else if (major === 2) { const n = len(info); need(n); v = bytes.slice(i, i + n); i += n; }
    else if (major === 3) { const n = len(info); need(n); v = new TextDecoder().decode(bytes.subarray(i, i + n)); i += n; }
    else if (major === 4) { const n = len(info); if (n > 1000) throw new Error("cbor"); v = []; for (let k = 0; k < n; k++) v.push(item()); }
    else if (major === 5) { const n = len(info); if (n > 1000) throw new Error("cbor"); v = {}; for (let k = 0; k < n; k++) { const key = item(); v[String(key)] = item(); } }
    else if (major === 6) { len(info); v = item(); }
    else if (major === 7 && info >= 20 && info <= 22) v = info === 20 ? false : info === 21 ? true : null;
    else throw new Error("cbor");
    depth--; return v;
  };
  const out = item();
  return out;
}

/* ---------- DER and X.509 (just enough to check an App Attest certificate chain) ---------- */
function tlv(b, at) {
  if (at + 2 > b.length) throw new Error("der");
  const tag = b[at]; let n = b[at + 1], p = at + 2;
  if (n & 0x80) { const k = n & 0x7f; if (k < 1 || k > 4 || p + k > b.length) throw new Error("der"); n = 0; for (let j = 0; j < k; j++) n = n * 256 + b[p++]; }
  if (p + n > b.length) throw new Error("der");
  return { tag, start: at, body: p, end: p + n };
}
const kids = (b, t) => { const out = []; for (let p = t.body; p < t.end;) { const c = tlv(b, p); out.push(c); p = c.end; } return out; };
const OID = { ecdsaSha256: "2a8648ce3d040302", ecdsaSha384: "2a8648ce3d040303", p256: "2a8648ce3d030107", p384: "2b81040022", appleNonce: "2a864886f763640802" };
function derTime(b, t) {
  const s = new TextDecoder().decode(b.subarray(t.body, t.end));
  const m = t.tag === 0x17 ? /^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})Z$/.exec(s) : /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})Z$/.exec(s);
  if (!m) throw new Error("der");
  const y = t.tag === 0x17 ? (Number(m[1]) < 50 ? 2000 : 1900) + Number(m[1]) : Number(m[1]);
  return Date.UTC(y, Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6]));
}
export function parseCert(der) {
  const top = tlv(der, 0), [tbs, alg, sig] = kids(der, top);
  const f = kids(der, tbs); let k = 0;
  if (f[0].tag === 0xa0) k++;
  const serial = f[k++], sigAlg = f[k++], issuer = f[k++], validity = f[k++], subject = f[k++], spki = f[k++];
  void serial; void sigAlg;
  const [nb, na] = kids(der, validity);
  const [spkiAlg, spkiKey] = kids(der, spki), algParts = kids(der, spkiAlg);
  const curve = algParts[1] ? hex(der.subarray(algParts[1].body, algParts[1].end)) : "";
  const exts = {};
  for (; k < f.length; k++) if (f[k].tag === 0xa3) for (const e of kids(der, kids(der, f[k])[0])) {
    const parts = kids(der, e), id = hex(der.subarray(parts[0].body, parts[0].end)), val = parts[parts.length - 1];
    exts[id] = der.slice(val.body, val.end);
  }
  return {
    tbs: der.slice(tbs.start, tbs.end), sigAlg: hex(der.subarray(kids(der, alg)[0].body, kids(der, alg)[0].end)),
    sig: der.slice(sig.body + 1, sig.end), issuer: der.slice(issuer.start, issuer.end), subject: der.slice(subject.start, subject.end),
    notBefore: derTime(der, nb), notAfter: derTime(der, na), spki: der.slice(spki.start, spki.end), curve,
    point: der.slice(spkiKey.body + 1, spkiKey.end), exts
  };
}
// DER ECDSA signature (SEQUENCE of two INTEGERs) to WebCrypto's r||s
function rawSig(der, size) {
  const s = tlv(der, 0), [r, ss] = kids(der, s), out = new Uint8Array(size * 2);
  const put = (t, off) => { let v = der.subarray(t.body, t.end); while (v.length > size && v[0] === 0) v = v.subarray(1); if (v.length > size) throw new Error("sig"); out.set(v, off + size - v.length); };
  put(r, 0); put(ss, size); return out;
}
const curveOf = c => c === OID.p256 ? { name: "P-256", size: 32 } : c === OID.p384 ? { name: "P-384", size: 48 } : null;
async function ecVerify(spki, curve, hash, derSig, data) {
  const c = curveOf(curve); if (!c) return false;
  try {
    const key = await crypto.subtle.importKey("spki", spki, { name: "ECDSA", namedCurve: c.name }, false, ["verify"]);
    return await crypto.subtle.verify({ name: "ECDSA", hash }, key, rawSig(derSig, c.size), data);
  } catch (e) { return false; }
}
// child signed by parent, names linked, both in date
async function signedBy(child, parent, now) {
  if (!same(child.issuer, parent.subject)) return false;
  if (!(now >= child.notBefore && now <= child.notAfter)) return false;
  const hash = child.sigAlg === OID.ecdsaSha256 ? "SHA-256" : child.sigAlg === OID.ecdsaSha384 ? "SHA-384" : "";
  return !!hash && ecVerify(parent.spki, parent.curve, hash, child.sig, child.tbs);
}
const rootsOf = deps => (deps && deps.appleRoots ? deps.appleRoots : [b64d(APPLE_APP_ATTEST_ROOT)]).map(parseCert);

// authenticatorData: rpIdHash(32) | flags(1) | counter(4) | [aaguid(16) | credIdLen(2) | credId | key]
export function parseAuthData(b) {
  if (!(b instanceof Uint8Array) || b.length < 37) throw new Error("authdata");
  const out = { rpIdHash: b.slice(0, 32), flags: b[32], counter: ((b[33] << 24) >>> 0) + (b[34] << 16) + (b[35] << 8) + b[36] };
  if (b.length >= 55) {
    out.aaguid = b.slice(37, 53);
    const n = (b[53] << 8) + b[54];
    if (55 + n <= b.length) out.credId = b.slice(55, 55 + n);
  }
  return out;
}
const AAGUID_PROD = te.encode("appattest\0\0\0\0\0\0\0"), AAGUID_DEV = te.encode("appattestdevelop");
const appIdMatch = async (rpIdHash, ids) => { for (const id of ids) if (same(rpIdHash, await sha256(id))) return id; return ""; };

/* Apple's steps for an attestation (developer.apple.com, "Validating apps that connect to your server"), in order.
   Returns {ok, reason, publicKey (SPKI, base64url), appId} */
export async function verifyAttestation({ attestation, keyId, challenge, cfg, now, deps }) {
  let obj, kid;
  try { obj = cborDecode(b64d(attestation)); kid = b64d(keyId); } catch (e) { return { ok: false, reason: "malformed" }; }
  if (!obj || obj.fmt !== "apple-appattest" || !obj.attStmt || !Array.isArray(obj.attStmt.x5c) || obj.attStmt.x5c.length < 2 || !(obj.authData instanceof Uint8Array)) return { ok: false, reason: "malformed" };
  if (kid.length !== 32) return { ok: false, reason: "malformed" };
  // 1. the certificates: credential cert <- intermediate <- Apple's App Attest root
  let leaf, mid;
  try { leaf = parseCert(obj.attStmt.x5c[0]); mid = parseCert(obj.attStmt.x5c[1]); } catch (e) { return { ok: false, reason: "malformed" }; }
  if (!(await signedBy(leaf, mid, now))) return { ok: false, reason: "bad_chain" };
  let rooted = false;
  for (const root of rootsOf(deps)) if (await signedBy(mid, root, now)) { rooted = true; break; }
  if (!rooted) return { ok: false, reason: "bad_chain" };
  // 2-4. nonce = SHA256(authData || SHA256(challenge)), and it's the one in the certificate's Apple extension
  const nonce = await sha256(cat(obj.authData, await sha256(challenge)));
  const ext = leaf.exts[OID.appleNonce];
  let certNonce = null;
  try { const seq = tlv(ext, 0), tagged = kids(ext, seq)[0], oct = kids(ext, tagged)[0]; certNonce = ext.slice(oct.body, oct.end); } catch (e) { certNonce = null; }
  if (!certNonce || !same(certNonce, nonce)) return { ok: false, reason: "wrong_nonce" };
  // 5. the key id is the SHA-256 of the credential's public key
  if (!same(await sha256(leaf.point), kid)) return { ok: false, reason: "wrong_key" };
  // 6. the app: rpIdHash = SHA256(team id + "." + bundle id)
  let ad; try { ad = parseAuthData(obj.authData); } catch (e) { return { ok: false, reason: "malformed" }; }
  const appId = await appIdMatch(ad.rpIdHash, cfg.iosAppIds);
  if (!appId) return { ok: false, reason: "wrong_app" };
  // 7. a new key: counter 0
  if (ad.counter !== 0) return { ok: false, reason: "counter" };
  // 8. production (or development, when allowed)
  if (!ad.aaguid || !(same(ad.aaguid, AAGUID_PROD) || (cfg.iosDev && same(ad.aaguid, AAGUID_DEV)))) return { ok: false, reason: "wrong_env" };
  // 9. the credential id is the key id
  if (!ad.credId || !same(ad.credId, kid)) return { ok: false, reason: "wrong_key" };
  return { ok: true, publicKey: b64u(leaf.spki), appId };
}

// An assertion from a key attested before: signature over SHA256(authenticatorData || SHA256(challenge)), the app, the counter
export async function verifyAssertion({ assertion, challenge, publicKey, lastCounter, cfg }) {
  let obj; try { obj = cborDecode(b64d(assertion)); } catch (e) { return { ok: false, reason: "malformed" }; }
  if (!obj || !(obj.signature instanceof Uint8Array) || !(obj.authenticatorData instanceof Uint8Array)) return { ok: false, reason: "malformed" };
  const nonce = await sha256(cat(obj.authenticatorData, await sha256(challenge)));
  if (!(await ecVerify(b64d(publicKey), OID.p256, "SHA-256", obj.signature, nonce))) return { ok: false, reason: "bad_signature" };
  let ad; try { ad = parseAuthData(obj.authenticatorData); } catch (e) { return { ok: false, reason: "malformed" }; }
  if (!(await appIdMatch(ad.rpIdHash, cfg.iosAppIds))) return { ok: false, reason: "wrong_app" };
  if (!(ad.counter > (lastCounter || 0))) return { ok: false, reason: "counter" };
  return { ok: true, counter: ad.counter };
}

/* ---------- Google Play Integrity ---------- */
// The verdict Google decoded (tokenPayloadExternal). expected: the challenge, sent by the app as the standard request's requestHash
// (or, with a classic request, as its nonce)
export function verifyIntegrity(p, { cfg, expected, now }) {
  if (!p || typeof p !== "object") return { ok: false, reason: "malformed" };
  const rd = p.requestDetails || {}, ai = p.appIntegrity || {}, di = p.deviceIntegrity || {};
  if (!cfg.androidPackage || rd.requestPackageName !== cfg.androidPackage) return { ok: false, reason: "wrong_app" };
  if (!(rd.requestHash === expected || (rd.nonce && rd.nonce.replace(/=+$/, "") === b64u(te.encode(expected))))) return { ok: false, reason: "wrong_nonce" };
  const t = Number(rd.timestampMillis);
  if (!Number.isFinite(t) || t > now + 60000 || now - t > CHALLENGE_TTL + 60000) return { ok: false, reason: "stale" };
  if (ai.appRecognitionVerdict !== "PLAY_RECOGNIZED") return { ok: false, reason: "app_not_recognized" };
  if (ai.packageName !== cfg.androidPackage) return { ok: false, reason: "wrong_app" };
  if (cfg.androidCerts.length && !(ai.certificateSha256Digest || []).some(d => cfg.androidCerts.includes(digestHex(d)))) return { ok: false, reason: "wrong_cert" };
  const dv = Array.isArray(di.deviceRecognitionVerdict) ? di.deviceRecognitionVerdict : [];
  if (!dv.includes("MEETS_DEVICE_INTEGRITY") && !dv.includes("MEETS_STRONG_INTEGRITY")) return { ok: false, reason: "device_integrity" };
  return { ok: true };
}
// Google's decode endpoint, with an OAuth token from the service account (GOOGLE_SERVICE_ACCOUNT, its JSON key). The token is kept
// in memory until shortly before it expires.
// (built from parts, so the secret scanner, tests/no-secrets.test.js, never mistakes this pattern for a key)
const PEM_TAG = "PRIVATE " + "KEY", PEM_BODY = new RegExp("-----BEGIN " + PEM_TAG + "-----([\\s\\S]+?)-----END " + PEM_TAG + "-----");
export function makeGoogleDecode(cfg, fetchFn = fetch) {
  const sa = cfg.serviceAccount; if (!sa || !cfg.androidPackage) return null;
  let cached = null;
  const access = async now => {
    if (cached && cached.until > now) return cached.token;
    const m = PEM_BODY.exec(String(sa.private_key)); if (!m) throw new Error("key");
    const key = await crypto.subtle.importKey("pkcs8", b64d(m[1]), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
    const aud = sa.token_uri || "https://oauth2.googleapis.com/token", iat = Math.floor(now / 1000);
    const enc = o => b64u(te.encode(JSON.stringify(o)));
    const unsigned = enc({ alg: "RS256", typ: "JWT" }) + "." + enc({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/playintegrity", aud, iat, exp: iat + 3600 });
    const jwt = unsigned + "." + b64u(new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, te.encode(unsigned))));
    const r = await fetchFn(aud, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=" + encodeURIComponent("urn:ietf:params:oauth:grant-type:jwt-bearer") + "&assertion=" + jwt });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j || !j.access_token) throw new Error("oauth");
    cached = { token: j.access_token, until: now + Math.max(60, Math.min(3600, Number(j.expires_in) || 3600) - 120) * 1000 };
    return cached.token;
  };
  return async (token, now = Date.now()) => {
    const r = await fetchFn(`https://playintegrity.googleapis.com/v1/${encodeURIComponent(cfg.androidPackage)}:decodeIntegrityToken`, {
      method: "POST", headers: { Authorization: "Bearer " + (await access(now)), "Content-Type": "application/json" }, body: JSON.stringify({ integrity_token: token }) });
    if (r.status === 401) cached = null;
    const j = await r.json().catch(() => null);
    if (!r.ok || !j) return null;
    return j.tokenPayloadExternal || null;
  };
}

/* ---------- sessions: v1.<payload>.<HMAC-SHA256> ---------- */
const hmacKeys = new Map();
const hmacKey = secret => { let k = hmacKeys.get(secret); if (!k) { k = crypto.subtle.importKey("raw", te.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]); hmacKeys.set(secret, k); } return k; };
export async function issueSession(secret, { uid, platform, now, ms }) {
  const payload = b64u(te.encode(JSON.stringify({ u: uid, p: platform, e: now + ms })));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret), te.encode("v1." + payload)));
  // expiresIn too: the app times the session by its own clock from when it got it, so a phone set to the wrong time still works
  return { session: "v1." + payload + "." + b64u(sig), expiresAt: now + ms, expiresIn: ms };
}
export async function verifySession(tok, secret, uid, now) {
  const m = /^v1\.([A-Za-z0-9_-]{8,400})\.([A-Za-z0-9_-]{43})$/.exec(String(tok || ""));
  if (!m) return { ok: false, reason: "malformed" };
  let good = false;
  try { good = await crypto.subtle.verify("HMAC", await hmacKey(secret), b64d(m[2]), te.encode("v1." + m[1])); } catch (e) { good = false; }
  if (!good) return { ok: false, reason: "bad_signature" };
  let p; try { p = JSON.parse(new TextDecoder().decode(b64d(m[1]))); } catch (e) { return { ok: false, reason: "malformed" }; }
  if (!p || (p.p !== "ios" && p.p !== "android")) return { ok: false, reason: "malformed" };
  if (p.u !== uid) return { ok: false, reason: "wrong_user" };
  if (!(Number(p.e) > now)) return { ok: false, reason: "expired" };
  return { ok: true, platform: p.p, expiresAt: Number(p.e) };
}

/* ---------- storage: one Durable Object per student ("u:<id>"), one per UTC day for the counts ("log:<day>") ---------- */
export class AttestStore {
  constructor(storage) { this.s = storage; let q = Promise.resolve(); this.one = fn => { const r = q.then(fn, fn); q = r.catch(() => {}); return r; }; }
  newChallenge(now) { return this.one(async () => {
    const all = ((await this.s.get("ch")) || []).filter(c => c.e > now).slice(-(MAX_CHALLENGES - 1));
    const c = b64u(crypto.getRandomValues(new Uint8Array(32)));
    all.push({ c, e: now + CHALLENGE_TTL }); await this.s.put("ch", all);
    return { challenge: c, expiresIn: CHALLENGE_TTL / 1000 };
  }); }
  // one time only: gone whether or not it was still good
  takeChallenge(c, now) { return this.one(async () => {
    const all = (await this.s.get("ch")) || [], hit = all.find(x => x.c === c);
    if (!hit) return false;
    await this.s.put("ch", all.filter(x => x.c !== c));
    return hit.e > now;
  }); }
  // session attempts a UTC day (each may cost an Apple or Google check)
  attempt(day, max) { return this.one(async () => {
    const a = (await this.s.get("att")) || { d: "", n: 0 }; if (a.d !== day) { a.d = day; a.n = 0; }
    if (a.n >= max) return false; a.n++; await this.s.put("att", a); return true;
  }); }
  getKey(keyId) { return this.one(async () => ((await this.s.get("keys")) || {})[keyId] || null); }
  putKey(keyId, rec) { return this.one(async () => {
    const keys = (await this.s.get("keys")) || {}; keys[keyId] = rec;
    const ids = Object.keys(keys).sort((a, b) => keys[a].at - keys[b].at); while (ids.length > MAX_KEYS) delete keys[ids.shift()];
    await this.s.put("keys", keys); return true;
  }); }
  // the counter only goes up (two assertions with the same counter: the second is a replay)
  bump(keyId, counter) { return this.one(async () => {
    const keys = (await this.s.get("keys")) || {}, k = keys[keyId];
    if (!k || !(counter > k.counter)) return false;
    k.counter = counter; k.used = Date.now(); await this.s.put("keys", keys); return true;
  }); }
  forget() { return this.one(async () => { await this.s.deleteAll(); return true; }); }
  // the day's counts: {check|session|blocked: {platform: {reason: n}}}
  count(kind, platform, reason) { return this.one(async () => {
    const t = (await this.s.get("n")) || {}, k = t[kind] || (t[kind] = {}), p = k[platform] || (k[platform] = {});
    p[reason] = (p[reason] || 0) + 1; await this.s.put("n", t); return true;
  }); }
  read() { return this.one(async () => (await this.s.get("n")) || {}); }
}

/* ---------- the policy ---------- */
const dayOf = t => new Date(t).toISOString().slice(0, 10);
// What the request says it is (X-Studyboard-Platform, src/js/01-ai.js aiPlatform): the App Store or Google Play app, or not
export function claimOf(request) {
  const p = String(request.headers.get("X-Studyboard-Platform") || "").trim().toLowerCase();
  if (/^(iphone|ipad)(-ai|-ai26)?$/.test(p) || p === "ios") return "ios";
  if (p === "android") return "android";
  if (/^(mac|win|linux)-app$/.test(p)) return "desktop";
  if (/^web-/.test(p)) return "web";
  return "unknown";
}
function logCount(env, deps, kind, platform, reason) {
  const store = deps && deps.attestLog ? deps.attestLog : env.ATTEST ? day => env.ATTEST.getByName("log:" + day) : null;
  if (!store) return;
  const p = Promise.resolve().then(() => store(dayOf(deps && deps.now ? deps.now() : Date.now())).count(kind, platform, reason)).catch(() => {});
  if (deps && deps.defer) deps.defer(p);
}

/* attestCheck(request, env, deps) -> {ok, platform, reason, attested}
   deps: uid (or user.id), tier ("paid" for paid Pro; anything else, such as "trial" or "starter", is a free tier), now(), defer(),
   attestLog(day) (tests; otherwise the ATTEST binding). ok false only under "enforce-starter" (free tiers) or "enforce-all". */
export async function attestCheck(request, env, deps = {}) {
  const cfg = attestConfig(env), now = deps.now ? deps.now() : Date.now();
  const claim = claimOf(request), native = claim === "ios" || claim === "android";
  if (cfg.mode === "off") return { ok: true, platform: claim, reason: "off", attested: false };
  // no signing secret, or the app's platform not set up (no app id; no package or service account): no session could ever be
  // issued for it, so nothing is refused (a missing setting must not lock students out)
  const platformReady = claim === "ios" ? cfg.iosAppIds.length > 0 : claim === "android" ? !!(cfg.androidPackage && cfg.serviceAccount) : true;
  if (!cfg.ready || !platformReady) { logCount(env, deps, "check", claim, "unconfigured"); return { ok: true, platform: claim, reason: "unconfigured", attested: false }; }
  const uid = deps.uid || (deps.user && deps.user.id) || "";
  const tok = request.headers.get(ATTEST_HEADER) || "";
  const v = tok ? await verifySession(tok, cfg.secret, uid, now) : { ok: false, reason: native ? "missing" : "web" };
  // a valid session says which app it is; otherwise the request's own word (a browser can't be checked)
  const platform = v.ok ? v.platform : claim;
  const reason = v.ok ? (native && claim !== v.platform ? "platform_mismatch" : "valid") : v.reason;
  const attested = v.ok && reason === "valid";
  // untrusted: says it's the app but isn't checked, or carries a session that doesn't hold (a browser never sends one)
  const untrusted = !attested && (native || !!tok || reason === "platform_mismatch");
  const free = deps.tier !== "paid";
  const enforce = cfg.mode === "enforce-all" || (cfg.mode === "enforce-starter" && free);
  const ok = !(enforce && untrusted);
  logCount(env, deps, "check", platform, reason);
  if (!ok) logCount(env, deps, "blocked", platform, reason);
  return { ok, platform, reason, attested };
}

/* ---------- the endpoints ---------- */
const CORS_HEADERS = "Authorization, Content-Type, X-Studyboard-Device, X-Studyboard-Human, X-Studyboard-Platform, " + ATTEST_HEADER;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS", "Access-Control-Allow-Headers": CORS_HEADERS, "Access-Control-Max-Age": "86400" };
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
// pro.js answers every preflight; until its CORS list names X-Studyboard-Attest, this adds it (index.js wraps handle's answer)
export function withAttestCors(res) {
  const h = res.headers.get("Access-Control-Allow-Headers");
  if (!h || h.includes(ATTEST_HEADER)) return res;
  const headers = new Headers(res.headers); headers.set("Access-Control-Allow-Headers", h + ", " + ATTEST_HEADER);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}
export function attestDeps(env, base = {}) {
  const cfg = attestConfig(env);
  return {
    user: base.user, now: base.now, defer: base.defer,
    store: base.store || (env.ATTEST ? uid => env.ATTEST.getByName("u:" + uid) : null),
    attestLog: base.attestLog || (env.ATTEST ? day => env.ATTEST.getByName("log:" + day) : null),
    googleDecode: base.googleDecode !== undefined ? base.googleDecode : makeGoogleDecode(cfg, base.fetch || fetch),
    appleRoots: base.appleRoots
  };
}

// Returns a Response for the attest endpoints, or null for anything else (pro.js's handle answers it)
export async function attestRoute(request, env, deps) {
  const url = new URL(request.url);
  const path = url.pathname;
  if (path === "/v1/me" && request.method === "DELETE") {
    // Delete My Account: forget this student's keys too, then pro.js does the rest
    try { const u = await deps.user(bearer(request)); if (u && deps.store) await deps.store(u.id).forget(); } catch (e) {}
    return null;
  }
  if (path === "/v1/owner/attest" && request.method === "GET") return ownerAttest(request, env, deps);
  if (path !== "/v1/attest/challenge" && path !== "/v1/attest/session") return null;
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (request.method !== "POST") return json({ error: "method" }, 405);
  const cfg = attestConfig(env), now = deps.now ? deps.now() : Date.now();
  if (cfg.mode === "off" || !cfg.ready || !deps.store) return json({ error: "off" }, 503);
  const user = await deps.user(bearer(request));
  if (!user || user.anonymous) return json({ error: "auth" }, 401);
  const store = deps.store(user.id);
  if (path === "/v1/attest/challenge") return json({ ...(await store.newChallenge(now)), ...(cfg.projectNumber ? { projectNumber: cfg.projectNumber } : {}) });
  let body; try { const raw = await request.text(); if (raw.length > 64 * 1024) return json({ error: "too_long" }, 413); body = JSON.parse(raw); } catch (e) { return json({ error: "bad" }, 400); }
  const platform = body && (body.platform === "ios" || body.platform === "android") ? body.platform : "";
  const fail = (reason, status = 403) => { logCount(env, deps, "session", platform || "unknown", reason); return json({ error: "attest", reason }, status); };
  if (!platform || typeof body.challenge !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(body.challenge)) return fail("malformed", 400);
  if (!(await store.attempt(dayOf(now), MAX_SESSIONS_A_DAY))) return fail("rate", 429);
  // one-time: a challenge used once (or never issued, or too old) is refused
  if (!(await store.takeChallenge(body.challenge, now))) return fail("wrong_nonce");
  let r;
  if (platform === "ios") {
    if (!cfg.iosAppIds.length) return fail("unconfigured", 503);
    const keyId = typeof body.keyId === "string" && /^[A-Za-z0-9+/_-]{43}=?$/.test(body.keyId) ? b64u(b64d(body.keyId)) : "";
    if (!keyId) return fail("malformed", 400);
    if (typeof body.attestation === "string" && body.attestation.length < 20000) {
      r = await verifyAttestation({ attestation: body.attestation, keyId, challenge: body.challenge, cfg, now, deps });
      if (r.ok) await store.putKey(keyId, { pub: r.publicKey, counter: 0, at: now });
    } else if (typeof body.assertion === "string" && body.assertion.length < 4000) {
      const rec = await store.getKey(keyId);
      // a key this server doesn't know (made before, or forgotten): the app makes and attests a new one
      if (!rec) return fail("unknown_key", 409);
      r = await verifyAssertion({ assertion: body.assertion, challenge: body.challenge, publicKey: rec.pub, lastCounter: rec.counter, cfg });
      if (r.ok && !(await store.bump(keyId, r.counter))) r = { ok: false, reason: "counter" };
    } else return fail("malformed", 400);
  } else {
    if (!deps.googleDecode || !cfg.androidPackage) return fail("unconfigured", 503);
    if (typeof body.token !== "string" || body.token.length < 20 || body.token.length > 20000) return fail("malformed", 400);
    let p = null; try { p = await deps.googleDecode(body.token, now); } catch (e) { p = null; }
    if (!p) return fail("google_unavailable", 503);
    r = verifyIntegrity(p, { cfg, expected: body.challenge, now });
  }
  if (!r.ok) return fail(r.reason);
  logCount(env, deps, "session", platform, "issued");
  return json(await issueSession(cfg.secret, { uid: user.id, platform, now, ms: cfg.sessionMs }));
}
const bearer = request => (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");

// GET /v1/owner/attest?days=30 (OWNER_TOKEN): each day's counts, and the total. Platforms and reasons only.
async function ownerAttest(request, env, deps) {
  if (!env.OWNER_TOKEN || String(env.OWNER_TOKEN).length < 24 || !sameText(bearer(request), env.OWNER_TOKEN)) return json({ error: "not_found" }, 404);
  if (!deps.attestLog) return json({ error: "off" }, 503);
  const n = Math.min(62, Math.max(1, Math.floor(Number(new URL(request.url).searchParams.get("days")) || 30))), now = deps.now ? deps.now() : Date.now();
  const days = [], total = {};
  for (let i = 0; i < n; i++) {
    const d = dayOf(now - i * 86400000), t = await deps.attestLog(d).read();
    if (!Object.keys(t).length) continue;
    days.push({ day: d, ...t });
    for (const [kind, plats] of Object.entries(t)) for (const [p, reasons] of Object.entries(plats)) for (const [why, c] of Object.entries(reasons)) {
      const k = total[kind] || (total[kind] = {}), x = k[p] || (k[p] = {}); x[why] = (x[why] || 0) + c;
    }
  }
  return json({ mode: attestConfig(env).mode, days, total, note: "check: each Studyboard AI job's app check, by platform and outcome (valid, missing, expired, web...). blocked: the ones refused. session: app checks with Apple or Google (issued, or why not)." });
}
