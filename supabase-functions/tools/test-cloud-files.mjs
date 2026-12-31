// Offline checks for the cloud-files Edge Function (Google Drive and OneDrive)
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const F = await import(pathToFileURL(path.resolve(root, "supabase-functions/cloud-files/index.ts")).href);
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; console.log("ok   " + name); } catch (e) { console.error("FAIL " + name + "\n" + (e.stack || e)); process.exitCode = 1; } };
const UID = "11111111-2222-4333-8444-555555555555", SECRET = "c".repeat(48);
const FN_URL = "https://x.supabase.co/functions/v1/cloud-files";

function world(opts = {}) {
  let now = Date.parse("2026-10-20T16:00:00Z");
  const db = { accounts: new Map(), allowed: opts.allowed !== false };
  const g = { refresh: "g-refresh-1", refreshes: 0, revoked: [], badGrant: false, scope: opts.gScope };
  const ms = { refreshes: 0, n: 1 };
  const cv = { challenge: "", rt: "c-refresh-1", n: 1, exports: [], polls: 0, slow: opts.canvaSlow || 0, revoked: [] };
  const logs = [];
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });
  const key = (u, p) => u + "|" + p;
  const RPC = {
    cloud_allowed: () => db.allowed,
    cloud_account: a => { const x = db.accounts.get(key(a.p_uid, a.p_provider)); return x ? [x] : []; },
    cloud_status: a => [...db.accounts.values()].filter(x => x.user_id === a.p_uid).map(x => ({ provider: x.provider, account: x.account, status: x.status })),
    cloud_connect: a => { db.accounts.set(key(a.p_uid, a.p_provider), { user_id: a.p_uid, provider: a.p_provider, account: a.p_account, refresh_enc: a.p_refresh_enc, status: "ok", access_enc: null, access_exp: null, hits: 0 }); return null; },
    cloud_update: a => { const x = db.accounts.get(key(a.p_uid, a.p_provider)); if (!x) return null; if (a.p_refresh_enc) x.refresh_enc = a.p_refresh_enc; if (a.p_status) x.status = a.p_status;
      if (a.p_status === "reauth") { x.access_enc = null; x.access_exp = null; } else { if (a.p_access_enc) x.access_enc = a.p_access_enc; if (a.p_access_exp) x.access_exp = a.p_access_exp; } return null; },
    cloud_touch: a => { const x = db.accounts.get(key(a.p_uid, a.p_provider)); if (!x) return true; x.hits++; return x.hits <= 120; },
    cloud_disconnect: a => { db.accounts.delete(key(a.p_uid, a.p_provider)); return null; },
  };
  const fetch = async (url, init = {}) => {
    const u = new URL(String(url)), m = (init.method || "GET").toUpperCase();
    if (u.host === "x.supabase.co") {
      if (u.pathname === "/auth/v1/user") return (init.headers.Authorization === "Bearer user-jwt") ? json({ id: UID }) : json({}, 401);
      if (u.pathname === "/auth/v1/admin/users/" + UID) return json({ id: UID, email: "hannah@school.edu" });
      const name = u.pathname.replace("/rest/v1/rpc/", "");
      assert.equal(init.headers.Authorization, "Bearer svc", "the database is only asked with the service key");
      if (!RPC[name]) throw new Error("unknown rpc " + name);
      return json(RPC[name](JSON.parse(init.body)));
    }
    if (u.host === "oauth2.googleapis.com") {
      if (u.pathname === "/revoke") { g.revoked.push(u.searchParams.get("token")); return json({}); }
      const f = new URLSearchParams(init.body);
      assert.equal(f.get("client_secret"), "g-secret");
      if (f.get("grant_type") === "authorization_code") { assert.equal(f.get("redirect_uri"), FN_URL);
        return json({ access_token: "g-access-0", refresh_token: g.refresh, expires_in: 3599, scope: g.scope ?? "openid email https://www.googleapis.com/auth/drive.file", id_token: "h." + Buffer.from(JSON.stringify({ email: "student@gmail.com" })).toString("base64url") + ".s" }); }
      if (f.get("grant_type") === "refresh_token") { if (g.badGrant) return json({ error: "invalid_grant" }, 400); assert.equal(f.get("refresh_token"), g.refresh); g.refreshes++; return json({ access_token: "g-access-" + g.refreshes, expires_in: 3599 }); }
    }
    if (u.host === "login.microsoftonline.com") {
      const f = new URLSearchParams(init.body);
      assert.ok((/Files\.ReadWrite/.test(f.get("scope")) || /Notes\.(ReadWrite|Read\.All)/.test(f.get("scope"))) && /offline_access/.test(f.get("scope")));
      ms.scopes = (ms.scopes || []).concat(f.get("scope"));
      if (f.get("grant_type") === "refresh_token") { ms.refreshes++; ms.n++; }
      return json({ access_token: "m-access-" + ms.refreshes, refresh_token: "m-refresh-" + ms.n, expires_in: 3600, id_token: "h." + Buffer.from(JSON.stringify({ email: "student@outlook.com" })).toString("base64url") + ".s" });
    }
    if (u.host === "api.canva.com") {
      const p = u.pathname.replace("/rest/v1", "");
      if (p === "/oauth/token" || p === "/oauth/revoke") {
        assert.equal(init.headers.Authorization, "Basic " + Buffer.from("cv-id:cv-secret").toString("base64"), "Canva's token calls use the client's own credentials");
        const f = new URLSearchParams(init.body);
        if (p === "/oauth/revoke") { cv.revoked.push(f.get("token")); return json({}); }
        if (f.get("grant_type") === "authorization_code") {
          const ch = Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(f.get("code_verifier")))).toString("base64url");
          assert.equal(ch, cv.challenge, "the verifier matches the challenge sent to Canva");
          return json({ access_token: "c-access-0", refresh_token: cv.rt, expires_in: 14400, scope: opts.cvScope ?? "design:meta:read design:content:read profile:read" });
        }
        if (f.get("grant_type") === "refresh_token") { assert.equal(f.get("refresh_token"), cv.rt, "a Canva refresh token is used once"); cv.n++; cv.rt = "c-refresh-" + cv.n; return json({ access_token: "c-access-" + cv.n, refresh_token: cv.rt, expires_in: 14400 }); }
      }
      assert.ok(/^Bearer c-access-/.test(init.headers.Authorization));
      if (p === "/users/me/profile") return json({ profile: { display_name: "Maya Chen" } });
      if (p === "/designs") { cv.query = u.searchParams.get("query"); return json({ items: [{ id: "DAF1aBcD2eF", title: "Sleep Talk", page_count: 8, updated_at: 1790000000, thumbnail: { url: "https://document-export.canva.com/x.png" } }, { id: "../evil", title: "x" }], continuation: "next-1" }); }
      if (p === "/exports" && m === "POST") { const b = JSON.parse(init.body); cv.exports.push(b); return json({ job: { id: "job-" + b.format.type, status: "in_progress" } }); }
      if (p.startsWith("/exports/")) { cv.polls++; if (cv.slow > 0) { cv.slow--; return json({ job: { id: p.slice(9), status: "in_progress" } }); } return json({ job: { id: p.slice(9), status: "success", urls: [opts.badUrl || "https://export-download.canva.com/" + p.slice(9) + ".bin?sig=1"] } }); }
    }
    if (u.host === "export-download.canva.com") return new Response(new TextEncoder().encode("FILE:" + u.pathname), { status: 200 });
    throw new Error("unexpected " + m + " " + url);
  };
  const env = k => ({ SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "svc", SUPABASE_ANON_KEY: "anon", CLOUD_KEY: opts.key ?? SECRET, CLOUD_REDIRECT: opts.redirect || "",
    GOOGLE_CLIENT_ID: opts.gId || "g-id", GOOGLE_CLIENT_SECRET: "g-secret", GOOGLE_PICKER_API_KEY: opts.pKey || "", GOOGLE_PICKER_APP_ID: opts.pApp || "", MS_CLIENT_ID: opts.noMs ? "" : "m-id", MS_CLIENT_SECRET: opts.noMs ? "" : "m-secret",
    CANVA_CLIENT_ID: opts.noCanva ? "" : "cv-id", CANVA_CLIENT_SECRET: opts.noCanva ? "" : "cv-secret" }[k] ?? "");
  const deps = { env, fetch, now: () => now, log: (...a) => logs.push(a.join(" ")) };
  const call = async (body, jwt = "user-jwt") => { const r = await F.handle(new Request(FN_URL, { method: "POST", headers: { authorization: "Bearer " + jwt, "content-type": "application/json" }, body: JSON.stringify(body) }), deps); return { status: r.status, body: await r.json() }; };
  const get = async (qs, cookie, via) => { const r = await F.handle(new Request(FN_URL + "?" + qs, { headers: { ...(cookie ? { cookie } : {}), ...(via ? { "x-studyboard-via": "site" } : {}) } }), deps); return { status: r.status, text: await r.text(), csp: r.headers.get("content-security-policy"), location: r.headers.get("location"), cookie: (r.headers.get("set-cookie") || "").split(";")[0] }; };
  const post = async (form, cookie) => { const r = await F.handle(new Request(FN_URL, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", ...(cookie ? { cookie } : {}) }, body: new URLSearchParams(form).toString() }), deps); return { status: r.status, text: await r.text() }; };
  const connect = async (provider = "google") => {
    const s = await call({ action: "start", provider });
    const b = await get(new URL(s.body.url).search.slice(1));
    const st = new URL(b.location).searchParams.get("state");
    if (provider === "canva") cv.challenge = new URL(b.location).searchParams.get("code_challenge");
    const c = await get(new URLSearchParams({ code: "good-code", state: st }).toString(), b.cookie);
    const box = (/name="confirm" value="([^"]+)"/.exec(c.text) || [])[1];
    const done = box ? await post({ confirm: box.replace(/&amp;/g, "&") }, b.cookie) : c;
    return Object.assign(done, { begin: b, confirmPage: c, state: st, box });
  };
  const raw = async (body) => { const r = await F.handle(new Request(FN_URL, { method: "POST", headers: { authorization: "Bearer user-jwt", "content-type": "application/json" }, body: JSON.stringify(body) }), deps); return r; };
  return { db, g, ms, cv, logs, call, raw, get, post, connect, tick: s => { now += s * 1000; } };
}

await test("not signed in, not Pro, not set up, unknown provider", async () => {
  assert.equal((await world().call({ action: "status" }, "nope")).status, 401);
  assert.equal((await world({ allowed: false }).call({ action: "start", provider: "google" })).status, 402);
  assert.equal((await world({ allowed: false }).call({ action: "token", provider: "google" })).status, 402, "no token without Pro");
  assert.equal((await world({ key: "short" }).call({ action: "status" })).status, 501);
  const w = world({ noMs: true });
  assert.deepEqual((await w.call({ action: "status" })).body.providers, { google: true, microsoft: false, classroom: true, onenote: false, onenote_class: false, canva: true });
  assert.equal((await world({ noCanva: true }).call({ action: "start", provider: "canva" })).status, 501);
  assert.equal((await w.call({ action: "start", provider: "microsoft" })).status, 501);
  assert.equal((await w.call({ action: "start", provider: "dropbox" })).status, 400);
});
await test("connecting Google Drive: only drive.file, confirmed by the person, stored encrypted", async () => {
  const w = world();
  const page = await w.connect("google");
  const u = new URL(page.begin.location);
  assert.equal(u.host, "accounts.google.com");
  assert.equal(u.searchParams.get("scope"), "openid email https://www.googleapis.com/auth/drive.file", "only the files Studyboard makes");
  assert.ok(/^sbcf=/.test(page.begin.cookie));
  assert.ok(/Connect <b>student@gmail\.com<\/b> to the Studyboard account <b>hannah@school\.edu<\/b>/.test(page.confirmPage.text));
  assert.ok(/form-action 'self'/.test(page.confirmPage.csp) && !/<script/.test(page.confirmPage.text));
  assert.equal(page.status, 200); assert.ok(/Connected to Google Drive/.test(page.text));
  const a = w.db.accounts.get(UID + "|google");
  assert.ok(a && a.account === "student@gmail.com" && /^v1\./.test(a.refresh_enc) && !a.refresh_enc.includes("g-refresh-1"));
  assert.equal(await F.unseal(SECRET, a.refresh_enc, UID, "google"), "g-refresh-1");
  const st = await w.call({ action: "status" });
  assert.equal(st.body.accounts[0].provider, "google"); assert.ok(!JSON.stringify(st.body).includes("refresh"));
});
await test("the Google Picker's app ID is the Drive sign-in's own project number (else no chosen file can be opened)", async () => {
  const w = world({ gId: "123456789012-abc.apps.googleusercontent.com", pKey: "AIzaKEY", pApp: "999999999" });
  assert.deepEqual((await w.call({ action: "status" })).body.picker, { key: "AIzaKEY", appId: "123456789012" }, "taken from the client ID, not a mismatched secret");
  assert.deepEqual((await world({ pKey: "AIzaKEY", pApp: "555555555" }).call({ action: "status" })).body.picker, { key: "AIzaKEY", appId: "555555555" }, "the secret, when the client ID doesn't say");
  assert.equal((await world({ pApp: "555555555" }).call({ action: "status" })).body.picker, null, "no picker without its key");
});
await test("Google: unticking the Drive box doesn't connect", async () => {
  const w = world({ gScope: "openid email" });
  const page = await w.connect("google");
  assert.equal(page.status, 400); assert.ok(/leave that box ticked/.test(page.text)); assert.equal(w.db.accounts.size, 0);
});
await test("Google Classroom: its own connection, read-only Classroom permissions, separate from Drive", async () => {
  const w = world({ gScope: "openid email https://www.googleapis.com/auth/classroom.courses.readonly https://www.googleapis.com/auth/classroom.coursework.me.readonly https://www.googleapis.com/auth/classroom.announcements.readonly" });
  const page = await w.connect("classroom");
  const sc = new URL(page.begin.location).searchParams.get("scope");
  assert.ok(/classroom\.coursework\.me\.readonly/.test(sc) && /classroom\.courses\.readonly/.test(sc) && !/drive/.test(sc) && !/\.students|rosters(?!\.readonly)|coursework\.students(?!\.readonly)/.test(sc), "read-only, only your own work");
  assert.ok(/can't change or turn in anything/.test(page.confirmPage.text));
  assert.equal(page.status, 200); assert.ok(/Connected to Google Classroom/.test(page.text));
  assert.ok(w.db.accounts.get(UID + "|classroom") && !w.db.accounts.get(UID + "|google"));
  const t = await w.call({ action: "token", provider: "classroom" });
  assert.equal(t.status, 200); assert.ok(t.body.access);
  // unticking the classwork box doesn't connect
  const w2 = world({ gScope: "openid email https://www.googleapis.com/auth/classroom.courses.readonly" });
  const p2 = await w2.connect("classroom");
  assert.equal(p2.status, 400); assert.ok(/see your classwork/.test(p2.text)); assert.equal(w2.db.accounts.size, 0);
});
await test("someone else's link does nothing: no cookie, wrong cookie, forged state", async () => {
  const w = world();
  const s = await w.call({ action: "start", provider: "google" });
  const b = await w.get(new URL(s.body.url).search.slice(1));
  const st = new URL(b.location).searchParams.get("state");
  assert.equal((await w.get(new URLSearchParams({ code: "good-code", state: st }).toString())).status, 400);
  assert.equal((await w.get(new URLSearchParams({ code: "good-code", state: st }).toString(), "sbcf=wrongnonce12")).status, 400);
  // (a character well inside the signature, always changed to another: now and then a real one already ended in "xx")
  const at = st.length - 10, forged = st.slice(0, at) + (st[at] === "x" ? "y" : "x") + st.slice(at + 1);
  assert.equal((await w.get(new URLSearchParams({ code: "good-code", state: forged }).toString(), b.cookie)).status, 400);
  assert.equal((await w.post({ confirm: "v1.abc.def" }, b.cookie)).status, 400);
  assert.equal(w.db.accounts.size, 0);
});
await test("the access token: handed out, reused while fresh, refreshed when old", async () => {
  const w = world();
  assert.equal((await w.call({ action: "token", provider: "google" })).status, 404, "not connected yet");
  await w.connect("google");
  const before = w.g.refreshes;
  const t1 = await w.call({ action: "token", provider: "google" });
  assert.equal(t1.status, 200); assert.ok(t1.body.access.startsWith("g-access-") && t1.body.expires_in > 3000 && t1.body.account === "student@gmail.com");
  const a = w.db.accounts.get(UID + "|google");
  assert.ok(a.access_enc && !a.access_enc.includes(t1.body.access), "the cached access token is encrypted too");
  const t2 = await w.call({ action: "token", provider: "google" });
  assert.equal(t2.body.access, t1.body.access); assert.equal(w.g.refreshes, before + 1, "a fresh token is reused, not refreshed again");
  w.tick(3400);
  const t3 = await w.call({ action: "token", provider: "google" });
  assert.notEqual(t3.body.access, t1.body.access); assert.equal(w.g.refreshes, before + 2, "an old one is refreshed");
  await assert.rejects(F.unseal(SECRET, a.access_enc, UID, "google"), "the access token can't be opened as the refresh token");
});
await test("OneDrive: Files.ReadWrite, and Microsoft's new refresh token replaces the old one", async () => {
  const w = world();
  const page = await w.connect("microsoft");
  assert.ok(/Files\.ReadWrite/.test(new URL(page.begin.location).searchParams.get("scope")));
  assert.equal(page.status, 200); assert.ok(/Connected to OneDrive/.test(page.text));
  const r1 = await F.unseal(SECRET, w.db.accounts.get(UID + "|microsoft").refresh_enc, UID, "microsoft");
  const t = await w.call({ action: "token", provider: "microsoft" });
  assert.equal(t.status, 200);
  const r2 = await F.unseal(SECRET, w.db.accounts.get(UID + "|microsoft").refresh_enc, UID, "microsoft");
  assert.notEqual(r1, r2, "rotated");
});
await test("OneNote: its own connection with Notes.ReadWrite only, beside OneDrive", async () => {
  const w = world();
  const st = await w.call({ action: "status" });
  assert.equal(st.body.providers.onenote, true, "offered when Microsoft sign-in is set up");
  const page = await w.connect("onenote");
  const scope = new URL(page.begin.location).searchParams.get("scope");
  assert.ok(/Notes\.ReadWrite/.test(scope) && !/Files\./.test(scope), "asks for notes, not files: " + scope);
  assert.equal(page.status, 200); assert.ok(/Connected to OneNote/.test(page.text));
  assert.ok(w.ms.scopes.every(x => /Notes\.ReadWrite/.test(x) && !/Files\./.test(x)), "every token call asks for the same notes scope");
  const t = await w.call({ action: "token", provider: "onenote" });
  assert.equal(t.status, 200); assert.ok(t.body.access);
  assert.equal((await w.call({ action: "token", provider: "microsoft" })).status, 404, "OneDrive isn't connected by connecting OneNote");
  await assert.rejects(F.unseal(SECRET, w.db.accounts.get(UID + "|onenote").refresh_enc, UID, "microsoft"), "sealed to OneNote, not OneDrive");
});
await test("OneNote Class Notebooks: a separate, read-only connection", async () => {
  const w = world();
  await w.connect("onenote");
  w.ms.scopes = [];
  const page = await w.connect("onenote_class");
  const scope = new URL(page.begin.location).searchParams.get("scope");
  assert.ok(/Notes\.Read\.All/.test(scope) && /Team\.ReadBasic\.All/.test(scope), "class teams and shared notebooks: " + scope);
  assert.ok(!/ReadWrite/.test(scope) && !/Files\./.test(scope), "read only, no files: " + scope);
  assert.ok(/Connected to OneNote Class Notebooks/.test(page.text));
  assert.ok(w.ms.scopes.every(x => x === scope), "token calls ask for the same scope");
  assert.equal((await w.call({ action: "token", provider: "onenote_class" })).status, 200);
  assert.equal((await w.call({ action: "token", provider: "onenote" })).status, 200, "the student's own OneNote connection is untouched");
  await w.call({ action: "disconnect", provider: "onenote_class" });
  assert.equal((await w.call({ action: "token", provider: "onenote_class" })).status, 404, "turning it off leaves...");
  assert.equal((await w.call({ action: "token", provider: "onenote" })).status, 200, "...OneNote connected");
});
await test("OneNote: not offered without Microsoft sign-in", async () => {
  const w = world({ noMs: true });
  assert.equal((await w.call({ action: "status" })).body.providers.onenote, false);
  assert.equal((await w.call({ action: "start", provider: "onenote" })).status, 501);
});
await test("revoked access: reauth, and no token until they connect again", async () => {
  const w = world();
  await w.connect("google");
  w.g.badGrant = true;
  const t = await w.call({ action: "token", provider: "google" });
  assert.equal(t.status, 409); assert.equal(t.body.error, "reauth");
  assert.equal(w.db.accounts.get(UID + "|google").status, "reauth");
  assert.equal((await w.call({ action: "status" })).body.accounts[0].status, "reauth");
  assert.equal((await w.call({ action: "token", provider: "google" })).status, 409);
  w.g.badGrant = false;
  await w.connect("google");
  assert.equal((await w.call({ action: "token", provider: "google" })).status, 200, "connecting again fixes it");
});
await test("return address on the website: a direct link goes to the website first; from there it goes on to Google", async () => {
  const w = world({ redirect: "https://studyboardapp.com/functions/v1/cloud-files" });
  const st = await w.call({ action: "start", provider: "google" });
  assert.ok(st.body.url.startsWith("https://studyboardapp.com/functions/v1/cloud-files?begin="), "Connect starts on the website");
  const qs = new URL(st.body.url).search.slice(1);
  const direct = await w.get(qs);
  assert.equal(direct.status, 302); assert.ok(direct.location.startsWith("https://studyboardapp.com/functions/v1/cloud-files?begin="), "reached directly: sent to the website"); assert.equal(direct.cookie, "");
  const via = await w.get(qs, "", true);
  assert.equal(new URL(via.location).host, "accounts.google.com"); assert.ok(/^sbcf=/.test(via.cookie), "through the website: the cookie is set and it's on to Google");
  assert.equal(new URL(via.location).searchParams.get("redirect_uri"), "https://studyboardapp.com/functions/v1/cloud-files", "and Google sends people back to the website");
});
await test("too many token requests are refused", async () => {
  const w = world();
  await w.connect("google");
  w.db.accounts.get(UID + "|google").hits = 120;
  assert.equal((await w.call({ action: "token", provider: "google" })).status, 429);
});
await test("disconnect: revoked at Google, the row is gone", async () => {
  const w = world();
  await w.connect("google");
  const r = await w.call({ action: "disconnect", provider: "google" });
  assert.equal(r.status, 200); assert.deepEqual(w.g.revoked, ["g-refresh-1"]); assert.equal(w.db.accounts.size, 0);
  assert.equal((await w.call({ action: "disconnect", provider: "google" })).status, 200, "twice is fine");
});
await test("logs never carry tokens or addresses", async () => {
  const w = world();
  await w.connect("google"); await w.call({ action: "token", provider: "google" });
  const all = w.logs.join("\n");
  assert.ok(!/g-refresh|g-access|student@|hannah@/.test(all), all);
});
await test("a school Microsoft account that needs admin approval gets the try-again message", async () => {
  const w = world();
  const back = async (provider, qs) => {
    const s = await w.call(Object.assign({ action: "start", provider }, {}));
    const b = await w.get(new URL(s.body.url).search.slice(1));
    const st = new URL(b.location).searchParams.get("state");
    return w.get(new URLSearchParams(Object.assign({ state: st }, qs)).toString(), b.cookie);
  };
  const blocked = { error: "access_denied", error_description: "AADSTS90094: The grant requires admin permission." };
  for (const p of ["microsoft", "onenote", "onenote_class"]) {
    const r = await back(p, blocked);
    assert.ok(/That didn.t work/.test(r.text) && /Try again from Studyboard/.test(r.text) && !/can.t connect yet|coming in the future|personal Microsoft account/.test(r.text), p + ": " + r.text.slice(0, 300));
  }
  assert.ok(/That didn.t work/.test((await back("microsoft", { error: "consent_required" })).text), "consent_required too");
  assert.ok(/Not connected/.test((await back("microsoft", { error: "access_denied", error_description: "AADSTS65004: User declined to consent to access the app." })).text), "someone who just said no gets the usual page");
  assert.ok(/Not connected/.test((await back("google", blocked)).text), "Google isn't affected");
  assert.ok(w.logs.some(l => /cb_school_blocked/.test(l)), "logged, so you can see how often it happens");
});

await test("Canva: PKCE sign-in, read-only scopes, the person's name, single-use refresh tokens", async () => {
  const w = world();
  const page = await w.connect("canva");
  const u = new URL(page.begin.location);
  assert.equal(u.host, "www.canva.com");
  assert.equal(u.searchParams.get("scope"), "design:meta:read design:content:read profile:read", "read only");
  assert.equal(u.searchParams.get("code_challenge_method"), "s256"); assert.ok(/^[A-Za-z0-9_-]{43}$/.test(u.searchParams.get("code_challenge")));
  assert.ok(!u.search.includes("code_verifier"), "the verifier never leaves the server");
  assert.ok(/Connect <b>Maya Chen<\/b> to the Studyboard account/.test(page.confirmPage.text) && /can't change or share anything in Canva/.test(page.confirmPage.text));
  assert.equal(page.status, 200); assert.ok(/Connected to Canva/.test(page.text));
  const a = w.db.accounts.get(UID + "|canva");
  assert.equal(await F.unseal(SECRET, a.refresh_enc, UID, "canva"), "c-refresh-2", "the confirm step's refresh token replaces the used one");
  assert.equal((await w.call({ action: "token", provider: "canva" })).status, 400, "no Canva token for the browser");
  // a scope left out doesn't connect
  const w2 = world({ cvScope: "design:meta:read profile:read" });
  assert.equal((await w2.connect("canva")).status, 400); assert.equal(w2.db.accounts.size, 0);
});
await test("Canva: designs (searched, a page at a time) and exports streamed back; nothing from elsewhere", async () => {
  const w = world(); await w.connect("canva");
  const d = await w.call({ action: "canva", provider: "canva", op: "designs", query: " sleep " });
  assert.equal(d.status, 200); assert.equal(w.cv.query, "sleep");
  assert.deepEqual(d.body.items, [{ id: "DAF1aBcD2eF", title: "Sleep Talk", pages: 8, thumb: "https://document-export.canva.com/x.png", updated: 1790000000 }], "odd ids are dropped");
  assert.equal(d.body.continuation, "next-1");
  const r = await w.raw({ action: "canva", provider: "canva", op: "export", design: "DAF1aBcD2eF", format: "pptx" });
  assert.equal(r.status, 200); assert.equal(r.headers.get("content-type"), "application/octet-stream");
  assert.equal(await r.text(), "FILE:/job-pptx.bin"); assert.deepEqual(w.cv.exports[0], { design_id: "DAF1aBcD2eF", format: { type: "pptx" } });
  assert.equal((await w.call({ action: "canva", provider: "canva", op: "export", design: "../x", format: "pdf" })).status, 400);
  assert.equal((await w.call({ action: "canva", provider: "canva", op: "export", design: "DAF1aBcD2eF", format: "mp4" })).status, 400);
  const w3 = world({ badUrl: "https://evil.example/x.pdf" }); await w3.connect("canva");
  assert.equal((await w3.call({ action: "canva", provider: "canva", op: "export", design: "DAF1aBcD2eF", format: "pdf" })).status, 502, "a download from anywhere but Canva is refused");
  assert.equal((await world().call({ action: "canva", provider: "canva", op: "designs" })).status, 404, "not connected");
});
console.log(`\ncloud-files: ${passed} checks passed`);
