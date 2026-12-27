// Archives the iPhone app and uploads it to App Store Connect from Terminal (the same as Xcode's Product > Archive, then
// Distribute App > App Store Connect > Upload), printing any error plainly.
//
//   npm run ios:upload -- <Team ID>
//
// Needs: Xcode signed in to your Apple account (Xcode > Settings > Accounts) and the app created in App Store Connect with
// bundle ID com.studyboardapp.studyboard. It stages the app first (npm run ios:stage; --no-stage skips that), checks the Xcode
// project has this copy's app, and warns when this copy is behind main. The build number goes up each upload.
const {execFileSync} = require("child_process"), fs = require("fs"), path = require("path"), os = require("os");
const team = process.argv[2];
if (!/^[A-Z0-9]{10}$/.test(team || "")) { console.error("Usage: npm run ios:upload -- <Team ID>   (10 characters, top right of developer.apple.com/account)"); process.exit(1); }
const app = path.join(__dirname, "..", "ios-wrapper", "ios", "App");
const proj = path.join(app, "App.xcodeproj");
if (!fs.existsSync(proj)) { console.error("No Xcode project at " + proj + ". Run npm run ios:stage first."); process.exit(1); }
// The build must carry this checkout's app. First: is this checkout up to date with main on GitHub? (a warning: a release from
// another branch is allowed)
try {
  execFileSync("git", ["fetch", "-q", "origin", "main"], {stdio: "ignore"});
  const behind = Number(String(execFileSync("git", ["rev-list", "--count", "HEAD..origin/main"])).trim()) || 0;
  if (behind) console.log(`\n⚠ This copy is ${behind} change(s) behind main on GitHub, so the build won't have them. To include them: git pull, then run this again.`);
} catch (e) {}
// Then the app's files, built fresh and copied into the Xcode project (npm run ios:stage), unless --no-stage
if (!process.argv.includes("--no-stage")) {
  console.log("\n▶ Staging this copy's app into the Xcode project (npm run ios:stage)…");
  try { execFileSync(process.execPath, [path.join(__dirname, "ios-stage.js")], {stdio: "inherit", cwd: path.join(__dirname, "..")}); }
  catch (e) { console.error("\n✗ Staging failed (the error is above), so nothing was uploaded."); process.exit(1); }
}
// And check the Xcode project really has it: its copy of the app must match the one just staged
{
  const staged = path.join(__dirname, "..", "ios-wrapper", "ios-www"), inApp = path.join(app, "App", "public");
  const same = f => { try { return fs.readFileSync(path.join(staged, f)).equals(fs.readFileSync(path.join(inApp, f))); } catch (e) { return false; } };
  if (!["index.html", "bundle/app.js", "bundle/app.css"].every(same)) { console.error("\n✗ The Xcode project's copy of the app (ios-wrapper/ios/App/App/public) isn't the one just built, so the upload would ship an old app. Run: cd ios-wrapper && npx cap sync ios && cd .., then this again."); process.exit(1); }
  let commit = ""; try { commit = String(execFileSync("git", ["log", "-1", "--format=%h %s"])).trim(); } catch (e) {}
  console.log("✓ The Xcode project has this copy's app" + (commit ? " (last change: " + commit + ")" : ""));
}
const work = fs.mkdtempSync(path.join(os.tmpdir(), "studyboard-upload-"));
const archive = path.join(work, "Studyboard.xcarchive"), opts = path.join(work, "ExportOptions.plist");
const build = String(Math.floor(Date.now() / 60000));   // always higher than the last upload
// the App Store version, from package.json "iosVersion"
const version = String(JSON.parse(fs.readFileSync(path.join(__dirname, "..", "package.json"), "utf8")).iosVersion || "");
if (!/^\d+(\.\d+){0,2}$/.test(version)) { console.error("package.json needs \"iosVersion\", like \"1.1\""); process.exit(1); }
fs.writeFileSync(opts, `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>upload</string>
  <key>signingStyle</key><string>automatic</string>
  <key>teamID</key><string>${team}</string>
  <key>uploadSymbols</key><true/>
  <key>manageAppVersionAndBuildNumber</key><false/>
</dict></plist>
`);
const run = (args, what) => {
  console.log("\n▶ " + what + "…");
  try { execFileSync("xcodebuild", args, {stdio: "inherit"}); }
  catch (e) { console.error("\n✗ " + what + " failed. The error is a few lines above (look for \"error:\")."); process.exit(1); }
};
// a CocoaPods project builds through its workspace, which builds the plugins' pods (haptics, keyboard...) along with the app
const ws = path.join(app, "App.xcworkspace"), useWs = fs.existsSync(ws) && fs.existsSync(path.join(app, "Podfile"));
if (useWs) console.log("Building from App.xcworkspace (CocoaPods)");
run([useWs ? "-workspace" : "-project", useWs ? ws : proj, "-scheme", "App", "-configuration", "Release", "-destination", "generic/platform=iOS", "-archivePath", archive,
     "-allowProvisioningUpdates", `DEVELOPMENT_TEAM=${team}`, `CURRENT_PROJECT_VERSION=${build}`, `MARKETING_VERSION=${version}`, "archive", "-quiet"], "Archiving (a few minutes)");
// Whether the signed app may use Apple's cloud model (a build without the entitlement uploads fine and just never uses it)
const appleCloud = require("./ios-apple-cloud").checkArchive(archive);
run(["-exportArchive", "-archivePath", archive, "-exportOptionsPlist", opts, "-exportPath", path.join(work, "export"), "-allowProvisioningUpdates"], "Uploading to App Store Connect");
console.log("\n✓ Uploaded version " + version + " (build " + build + "). It appears in App Store Connect > your app > TestFlight in 10 to 30 minutes.");
if (appleCloud === "missing") console.log("⚠ Apple's cloud model is off in this build (how to turn it on is above).");
