// A stand-in for the theme-pack edge function (supabase-functions/theme-pack) and the private bucket it links to, for browser tests
// and scripts/theme-stills.js. route(ctx, policy) answers the app's requests from theme-packs/ (made by scripts/theme-packs.js);
// policy({id, sha, preview, device, uid}) says what the server would: {kind, ttl, left} for a grant, {status, why} to refuse,
// "timeout" to never answer, "offline" for no connection, or {kind, tamper: true} to hand over a pack that doesn't match its SHA-256. Test-only.
const fs = require("fs"), path = require("path");
const ENT = require("./ent-token-fixture");
const root = path.join(__dirname, "..");
const H = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-expose-headers": "X-Server-Time"};
const uidOf = auth => { try { const p = JSON.parse(Buffer.from(String(auth || "").replace(/^Bearer\s+/i, "").split(".")[1], "base64url").toString()); return p.role === "authenticated" ? p.sub : null; } catch (e) { return null; } };
async function route(ctx, policy, log){
  const calls = log || [];
  await ctx.route(/\/functions\/v1\/theme-pack/, async r => {
    const req = r.request();
    if (req.method() === "OPTIONS") return r.fulfill({status: 200, headers: H, body: "ok"});
    let body = {}; try { body = JSON.parse(req.postData() || "{}"); } catch (e) {}
    const uid = uidOf(req.headers().authorization);
    const call = Object.assign({uid}, body); calls.push(call);
    const p = await policy(call);
    if (p === "timeout") return;   // never answers
    if (p === "offline") return r.abort("internetdisconnected");
    if (!p || p.status) return r.fulfill({status: (p && p.status) || 403, contentType: "application/json", headers: H, body: JSON.stringify({error: "no", why: (p && p.why) || "pro", left: p && p.left})});
    const now = Math.floor(Date.now() / 1000);
    const g = ENT.packGrant(uid || "guest", body.id, body.sha, p.kind || "full", p.ttl || 86400);
    const url = `https://packs.supabase.co/storage/v1/object/sign/theme-packs/${body.id}/${body.sha}.json?token=t${p.tamper ? "&tamper=1" : ""}`;
    return r.fulfill({status: 200, contentType: "application/json", headers: Object.assign({"x-server-time": String(now)}, H), body: JSON.stringify(Object.assign({ok: true, url, grant: g, now}, p.left != null ? {left: p.left} : {}))});
  });
  await ctx.route(/packs\.supabase\.co\/storage\/v1\/object\/sign\/theme-packs\//, async r => {
    const u = new URL(r.request().url()), m = /theme-packs\/([a-z0-9-]+)\/([0-9a-f]{64})\.json$/.exec(u.pathname);
    const f = m && path.join(root, "theme-packs", m[1], m[2] + ".json");
    if (!f || !fs.existsSync(f)) return r.fulfill({status: 404, headers: H, body: "{}"});
    let text = fs.readFileSync(f, "utf8"); if (u.searchParams.get("tamper")) text = text.replace('"v":1', '"v":1 ');
    return r.fulfill({status: 200, contentType: "application/json", headers: H, body: text});
  });
  return calls;
}
// theme-packs/ isn't in git (it's made from the source): a fresh checkout, CI's, makes it here first
if (!fs.existsSync(path.join(root, "theme-packs", "manifest.json"))) require("../scripts/theme-packs").build();
const manifest = () => JSON.parse(fs.readFileSync(path.join(root, "theme-packs", "manifest.json"), "utf8"));
module.exports = {route, manifest, uidOf};
