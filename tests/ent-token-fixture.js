// Signed entitlement tokens for the browser tests. The app only believes Pro from a token signed with ENT_PUBKEY (10-plan.js); a
// test can't sign with the real key, so it serves the app with a test key put in its place (patchApp) and signs with that
// (token). tierOf works out the tier from an entitlement row the way supabase-functions/entitlement-token/index.ts (computeTier)
// does. Test-only: nothing here is in the app.
const crypto = require("crypto"), fs = require("fs"), path = require("path");
const {publicKey, privateKey} = crypto.generateKeyPairSync("ed25519");
const PUB = publicKey.export({format: "jwk"}).x;
const REAL = (fs.readFileSync(path.join(__dirname, "..", "src/js/10-plan.js"), "utf8").match(/const ENT_PUBKEY = "([^"]+)";/) || [])[1];
// the app's code with the test key in place of the real one
const patchApp = text => REAL ? String(text).split(REAL).join(PUB) : String(text);
const token = (uid, tier, ttlS) => {
  const iat = Math.floor(Date.now() / 1000), exp = iat + (ttlS || 86400);
  const sig = crypto.sign(null, Buffer.from(`studyboard-ent-v1|${uid}|${tier}|${exp}|${iat}`), privateKey).toString("base64url");
  return {tier, exp, uid, iat, sig};
};
function tierOf(row){
  if (!row) return "free";
  const now = Date.now(), t = v => v ? Date.parse(v) : NaN;
  const lite = !!row.grant_lite, lifetime = row.plan === "lifetime" || (!!row.grant_lifetime && !lite);
  const paid = row.plan === "pro" && (row.pro_until == null || t(row.pro_until) > now), granted = t(row.grant_until) > now && !lite, trialing = t(row.trial_until) > now;
  const any = lifetime || paid || granted || trialing || row.promo_lifetime || t(row.promo_until) > now || (lite && (row.grant_lifetime || t(row.grant_until) > now));
  if (!any) return "free";
  return lifetime ? "lifetime" : granted || (paid && !trialing) ? "pro" : "trial";
}
// A theme pack's grant (supabase-functions/theme-pack), signed with the test key
const packGrant = (uid, id, sha, kind, ttlS) => {
  const iat = Math.floor(Date.now() / 1000), exp = iat + (ttlS || 86400);
  const sig = crypto.sign(null, Buffer.from(`studyboard-pack-v1|${uid}|${id}|${sha}|${kind}|${exp}|${iat}`), privateKey).toString("base64url");
  return {uid, id, sha, kind, exp, iat, sig};
};
module.exports = {PUB, patchApp, token, tierOf, packGrant};
