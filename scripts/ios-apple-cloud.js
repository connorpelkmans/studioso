// Checks that the iPhone app may use Apple's cloud model (Private Cloud Compute, APPLE-AI-TURN-ON.md). The entitlement can only be
// added in Xcode, after the App ID has it, and without it the app builds and uploads normally but never uses Apple's cloud model.
// npm run ios:stage checks the Xcode project, and npm run ios:upload the signed app. They only say so: neither one stops, as every
// job is then answered by Claude.
"use strict";
const fs = require("fs"), path = require("path"), {execFileSync} = require("child_process");
const KEY = "com.apple.developer.private-cloud-compute", SWITCH = "StudyboardAppleCloud";
const FIX = "  1. developer.apple.com > Identifiers > com.studyboardapp.studyboard: turn on Private Cloud Compute, then Save\n" +
  "  2. Xcode > App target > Signing & Capabilities > + Capability > Private Cloud Compute";
const unq = s => String(s || "").replace(/^"|"$/g, "");

// Whether a plist has this key set to true (one that's only in a comment doesn't count)
const plistOn = (text, key) => new RegExp("<key>\\s*" + key.replace(/\./g, "\\.") + "\\s*</key>\\s*<true\\s*/>").test(String(text || "").replace(/<!--[\s\S]*?-->/g, ""));
const read = f => { try { return fs.readFileSync(f, "utf8"); } catch (e) { return ""; } };

// The Xcode project: each of the App target's build configurations signs with an entitlements file that has it.
// -> {state: "on" | "missing" | "off" (the app's Info.plist doesn't ask for the cloud model) | "none" (no project), missing: [configuration names]}
function checkProject(wrap, log){
  log = log || (m => console.log("ios-stage: " + m));
  const app = path.join(wrap, "ios", "App"), pbx = path.join(app, "App.xcodeproj", "project.pbxproj");
  if (!fs.existsSync(pbx)) return {state: "none", missing: []};
  if (!plistOn(read(path.join(app, "App", "Info.plist")), SWITCH)) return {state: "off", missing: []};
  const p = require("xcode").project(pbx); p.parseSync();
  const o = p.hash.project.objects;
  const target = Object.values(o.PBXNativeTarget).find(t => t && unq(t.productType) === "com.apple.product-type.application");
  if (!target) return {state: "none", missing: []};
  const missing = o.XCConfigurationList[target.buildConfigurationList].buildConfigurations.map(c => o.XCBuildConfiguration[c.value]).filter(c => {
    const rel = unq(c.buildSettings.CODE_SIGN_ENTITLEMENTS).replace(/^\$\((SRCROOT|PROJECT_DIR)\)\//, "");
    return !rel || !plistOn(read(path.join(app, rel)), KEY);
  }).map(c => unq(c.name));
  if (!missing.length) { log("Apple's cloud model: the Xcode project has the Private Cloud Compute entitlement"); return {state: "on", missing}; }
  log(`⚠ APPLE'S CLOUD MODEL IS OFF IN THIS BUILD: the App target has no Private Cloud Compute entitlement (${missing.join(", ")}). The rest of the app is unaffected. To turn it on:\n${FIX}`);
  return {state: "missing", missing};
}

// The entitlements an app was really signed with
const signedWith = appPath => String(execFileSync("codesign", ["-d", "--entitlements", "-", "--xml", appPath], {stdio: ["ignore", "pipe", "ignore"]}));

// The archive ios:upload just made. -> "on" | "missing" | "off" (the app doesn't ask for the cloud model) | "unknown" (couldn't be read)
function checkArchive(archive, log, signed){
  log = log || (m => console.log(m));
  const app = path.join(archive, "Products", "Applications", "App.app");
  let text, info;
  try {
    // (the built app's Info.plist is a binary one)
    info = signed ? read(path.join(app, "Info.plist")) : String(execFileSync("plutil", ["-convert", "xml1", "-o", "-", path.join(app, "Info.plist")], {stdio: ["ignore", "pipe", "ignore"]}));
    if (!plistOn(info, SWITCH)) return "off";
    text = (signed || signedWith)(app);
  } catch (e) { log("⚠ Couldn't check whether this build may use Apple's cloud model."); return "unknown"; }
  if (plistOn(text, KEY)) { log("✓ This build may use Apple's cloud model (Private Cloud Compute)"); return "on"; }
  log("⚠ This build can't use Apple's cloud model: it isn't signed with the Private Cloud Compute entitlement. The rest of the app is unaffected. To turn it on, then upload again:\n" + FIX);
  return "missing";
}

module.exports = {checkProject, checkArchive, plistOn, KEY, SWITCH};
if (require.main === module) { const r = checkProject(path.join(__dirname, "..", "ios-wrapper"), m => console.log(m)); if (r.state === "none") console.log("No Xcode project yet (ios-wrapper/ios/)"); if (r.state === "off") console.log(SWITCH + " isn't on in the app's Info.plist: run npm run ios:stage first"); process.exitCode = r.state === "on" ? 0 : 1; }
