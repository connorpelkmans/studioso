// Fills in and submits the iOS App Store version from the terminal, through the App Store Connect API (no browser).
//
//   npm run ios:submit                 shows what it would change, changes nothing
//   npm run ios:submit -- --submit     saves the What's New text and sends the version to App Review
//
// Needs an App Store Connect API key (App Store Connect > Users and Access > Integrations > App Store Connect API,
// role App Manager or Admin). Set these once in your terminal, the same ones APP-STORE-CHECKLIST.md uses:
//   export APPLE_API_KEY=/path/AuthKey_XXXXXXXXXX.p8 APPLE_API_KEY_ID=XXXXXXXXXX APPLE_API_ISSUER=xxxxxxxx-xxxx-...
// The key stays on your computer: it only signs a 20-minute token sent to Apple.
//
// Version: package.json "iosVersion". What's New: build-resources/ios-listing/whats-new.txt (whats-new.<lang>.txt for
// other languages, e.g. whats-new.es.txt; a language without its own file gets the English text).
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const root = path.join(__dirname, "..");
const BUNDLE = "com.studyboardapp.studyboard";
const SUBMIT = process.argv.includes("--submit");
const VERSION = require(path.join(root, "package.json")).iosVersion;
const {APPLE_API_KEY: KEY, APPLE_API_KEY_ID: KID, APPLE_API_ISSUER: ISS} = process.env;

function fail(msg) { console.error("✗ " + msg); process.exit(1); }
if (!KEY || !KID || !ISS) fail("Set APPLE_API_KEY (path to the .p8), APPLE_API_KEY_ID and APPLE_API_ISSUER first. See the top of scripts/ios-submit.js.");
if (!fs.existsSync(KEY)) fail("No key file at " + KEY);
if (!VERSION) fail('package.json has no "iosVersion".');

function token() {
  const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64url"), now = Math.floor(Date.now() / 1000);
  const unsigned = b64({alg: "ES256", kid: KID, typ: "JWT"}) + "." + b64({iss: ISS, iat: now, exp: now + 1100, aud: "appstoreconnect-v1"});
  const sig = crypto.sign("sha256", Buffer.from(unsigned), {key: fs.readFileSync(KEY, "utf8"), dsaEncoding: "ieee-p1363"});
  return unsigned + "." + sig.toString("base64url");
}
const JWT = token();
async function api(method, p, body) {
  const r = await fetch("https://api.appstoreconnect.apple.com" + p, {
    method, headers: {Authorization: "Bearer " + JWT, "Content-Type": "application/json"}, body: body && JSON.stringify(body)});
  const text = await r.text(), json = text ? JSON.parse(text) : {};
  if (!r.ok) {
    const errs = (json.errors || []).map(e => `${e.title}: ${e.detail}`).join("\n  ");
    fail(`Apple refused ${method} ${p.split("?")[0]} (${r.status})\n  ${errs || text}`);
  }
  return json;
}
function notesFor(locale) {
  const lang = locale.split("-")[0], dir = path.join(root, "build-resources/ios-listing");
  const own = path.join(dir, `whats-new.${lang}.txt`);
  return fs.readFileSync(fs.existsSync(own) && lang !== "en" ? own : path.join(dir, "whats-new.txt"), "utf8").trim();
}

(async () => {
  console.log(SUBMIT ? "▶ Submitting iOS " + VERSION : "▶ Dry run for iOS " + VERSION + " (add --submit to make the changes)");
  const app = (await api("GET", `/v1/apps?filter[bundleId]=${BUNDLE}&limit=1`)).data[0];
  if (!app) fail("No app with bundle id " + BUNDLE + " in this App Store Connect account.");
  console.log(`✓ App: ${app.attributes.name}`);

  const vers = (await api("GET", `/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&filter[versionString]=${VERSION}&include=build&limit=5`));
  const ver = vers.data[0];
  if (!ver) fail(`There's no iOS version ${VERSION} in App Store Connect yet. Add it there (App Store tab > + next to iOS App), or rename the version you're preparing to ${VERSION}.`);
  const state = ver.attributes.appStoreState || ver.attributes.appVersionState;
  console.log(`✓ Version ${VERSION}: ${state}`);
  if (!["PREPARE_FOR_SUBMISSION", "DEVELOPER_REJECTED", "REJECTED", "METADATA_REJECTED", "READY_FOR_REVIEW"].includes(state))
    fail(`Version ${VERSION} is ${state}, so it can't be edited or submitted now.`);

  const buildRef = ver.relationships && ver.relationships.build && ver.relationships.build.data;
  const build = buildRef && (vers.included || []).find(i => i.type === "builds" && i.id === buildRef.id);
  if (!build) fail(`No build is picked for ${VERSION}. Pick one on the version page under Build, then run this again.`);
  const pre = (await api("GET", `/v1/builds/${build.id}/preReleaseVersion`)).data;
  const bv = pre && pre.attributes.version;
  console.log(`✓ Build: ${bv} (${build.attributes.version}), ${build.attributes.processingState}`);
  if (bv && bv !== VERSION) fail(`The picked build is version ${bv}, not ${VERSION}. Pick a ${VERSION} build (from npm run ios:upload).`);
  if (build.attributes.processingState !== "VALID") fail("The build is still processing at Apple. Try again in a few minutes.");
  if (build.attributes.usesNonExemptEncryption == null) {
    console.log("  Export compliance: not answered yet → none (the app uses no non-exempt encryption)");
    if (SUBMIT) await api("PATCH", `/v1/builds/${build.id}`, {data: {type: "builds", id: build.id, attributes: {usesNonExemptEncryption: false}}});
  }

  const locs = (await api("GET", `/v1/appStoreVersions/${ver.id}/appStoreVersionLocalizations?limit=50`)).data;
  for (const l of locs) {
    const want = notesFor(l.attributes.locale), have = (l.attributes.whatsNew || "").trim();
    if (have === want) { console.log(`✓ What's New (${l.attributes.locale}) already set`); continue; }
    console.log(`  What's New (${l.attributes.locale}) ${have ? "changes" : "is empty"} → \n    ${want.split("\n").join("\n    ")}`);
    if (SUBMIT) await api("PATCH", `/v1/appStoreVersionLocalizations/${l.id}`,
      {data: {type: "appStoreVersionLocalizations", id: l.id, attributes: {whatsNew: want}}});
  }

  if (!SUBMIT) { console.log("\nNothing was changed. Run  npm run ios:submit -- --submit  to save this and send it to App Review."); return; }

  const open = (await api("GET", `/v1/reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW,UNRESOLVED_ISSUES&limit=5`)).data;
  let sub = open[0];
  if (!sub) sub = (await api("POST", "/v1/reviewSubmissions", {data: {type: "reviewSubmissions", attributes: {platform: "IOS"},
    relationships: {app: {data: {type: "apps", id: app.id}}}}})).data;
  const items = (await api("GET", `/v1/reviewSubmissions/${sub.id}/items?include=appStoreVersion&limit=20`)).data;
  const has = items.some(i => i.relationships && i.relationships.appStoreVersion && i.relationships.appStoreVersion.data &&
    i.relationships.appStoreVersion.data.id === ver.id);
  if (!has) await api("POST", "/v1/reviewSubmissionItems", {data: {type: "reviewSubmissionItems", relationships: {
    reviewSubmission: {data: {type: "reviewSubmissions", id: sub.id}}, appStoreVersion: {data: {type: "appStoreVersions", id: ver.id}}}}});
  await api("PATCH", `/v1/reviewSubmissions/${sub.id}`, {data: {type: "reviewSubmissions", id: sub.id, attributes: {submitted: true}}});
  console.log(`\n✓ iOS ${VERSION} is submitted to App Review. Apple emails you when it's reviewed (usually within a day or two).`);
})().catch(e => fail(e.message));
