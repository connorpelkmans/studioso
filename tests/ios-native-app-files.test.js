// node tests/ios-native-app-files.test.js
// scripts/ios-native-app-files.js puts StudyboardOnDeviceAI.swift (Apple Intelligence for Studyboard AI Free) into the App target of
// the iPhone app's Xcode project: once, copied into ios/App/App, kept up to date, and left where it is when it was added by hand.
// Built on Capacitor's own project template (tests/fixtures/capacitor-ios-app.pbxproj).
"use strict";
const fs = require("fs"), os = require("os"), path = require("path"), assert = require("assert");
const xcode = require("xcode");
const {setupAppFiles, FILES} = require("../scripts/ios-native-app-files");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const ROOT = path.join(__dirname, ".."), NAME = "StudyboardOnDeviceAI.swift";
const unq = s => String(s || "").replace(/^"|"$/g, "");

function makeWrap(){
  const wrap = fs.mkdtempSync(path.join(os.tmpdir(), "sbappfiles-")), app = path.join(wrap, "ios", "App");
  fs.mkdirSync(path.join(app, "App.xcodeproj"), {recursive: true}); fs.mkdirSync(path.join(app, "App"), {recursive: true});
  fs.mkdirSync(path.join(wrap, "native"), {recursive: true});
  for (const f of FILES) fs.copyFileSync(path.join(ROOT, "ios-wrapper", "native", f), path.join(wrap, "native", f));
  fs.copyFileSync(path.join(__dirname, "fixtures", "capacitor-ios-app.pbxproj"), path.join(app, "App.xcodeproj", "project.pbxproj"));
  return wrap;
}
function inApp(wrap, name){
  name = name || NAME;
  const p = xcode.project(path.join(wrap, "ios", "App", "App.xcodeproj", "project.pbxproj")); p.parseSync();
  const o = p.hash.project.objects;
  const refs = Object.keys(o.PBXFileReference).filter(k => !/_comment$/.test(k) && path.basename(unq(o.PBXFileReference[k].path)) === name);
  const app = Object.values(o.PBXNativeTarget).find(t => t && unq(t.name) === "App");
  const ph = app.buildPhases.map(x => o.PBXSourcesBuildPhase[x.value]).find(Boolean);
  const built = ph.files.filter(f => o.PBXBuildFile[f.value] && refs.includes(o.PBXBuildFile[f.value].fileRef)).length;
  return {refs: refs.length, built};
}
const log = () => {};

{
  const wrap = makeWrap();
  const r = setupAppFiles(wrap, log);
  ok(r.ok, "it runs on Capacitor's own project");
  const c = inApp(wrap);
  ok(c.refs === 1 && c.built === 1, "the Apple Intelligence file is in the project once, built into the App");
  // Ask Studyboard's two files: StudyboardPlugins.swift, SBSiriData.swift and StudyboardShortcuts.swift use what they define
  // (SBLibraryStore, SBEmbed, AskStudyboardIntent), so the app doesn't build without them
  for (const f of ["StudyboardAskAI.swift", "StudyboardAskSearch.swift"]) {
    const x = inApp(wrap, f);
    ok(x.refs === 1 && x.built === 1 && fs.existsSync(path.join(wrap, "ios", "App", "App", f)), f + " is in the project once, built into the App, its copy in ios/App/App");
  }
  const copy = path.join(wrap, "ios", "App", "App", NAME);
  ok(fs.existsSync(copy) && fs.readFileSync(copy, "utf8") === fs.readFileSync(path.join(wrap, "native", NAME), "utf8"), "its copy sits in ios/App/App");
  const before = fs.readFileSync(path.join(wrap, "ios", "App", "App.xcodeproj", "project.pbxproj"), "utf8");
  const r2 = setupAppFiles(wrap, log);
  ok(!r2.changed.length && fs.readFileSync(path.join(wrap, "ios", "App", "App.xcodeproj", "project.pbxproj"), "utf8") === before, "a second run changes nothing");
  fs.appendFileSync(path.join(wrap, "native", NAME), "\n// newer\n");
  const r3 = setupAppFiles(wrap, log);
  ok(r3.changed.some(x => /updated/.test(x)) && /newer/.test(fs.readFileSync(copy, "utf8")) && inApp(wrap).refs === 1, "a newer file is copied over its copy, still listed once");
  fs.rmSync(wrap, {recursive: true, force: true});
}
{
  // added by hand in Xcode, referenced in place: left there, nothing copied
  const wrap = makeWrap(), pbx = path.join(wrap, "ios", "App", "App.xcodeproj", "project.pbxproj");
  const p = xcode.project(pbx); p.parseSync();
  const g = Object.keys(p.hash.project.objects.PBXGroup).find(k => !/_comment/.test(k) && unq(p.hash.project.objects.PBXGroup[k].path) === "App");
  p.addSourceFile("../../../native/" + NAME, {target: p.findTargetKey("App")}, g);
  fs.writeFileSync(pbx, p.writeSync());
  setupAppFiles(wrap, log);
  const c = inApp(wrap);
  ok(c.refs === 1 && c.built === 1 && !fs.existsSync(path.join(wrap, "ios", "App", "App", NAME)), "a file already added by hand stays as it is, with no second copy");
  fs.rmSync(wrap, {recursive: true, force: true});
}
{
  // every Swift file at the top of ios-wrapper/native is either put into the project by ios:stage (FILES) or one that's already
  // in it (added by hand in Xcode, then kept up to date by ios:stage). A new file has to go in FILES, or the archive fails with
  // "cannot find ... in scope" for what it defines
  const BY_HAND = ["AddTaskIntent.swift", "MainViewController.swift", "OpenCaptureIntent.swift", "SBCapture.swift", "SBSiriData.swift", "StudyboardAskIntents.swift",
    "StudyboardEntities.swift", "StudyboardLms.swift", "StudyboardLmsScripts.swift", "StudyboardPlanIntents.swift", "StudyboardPlugins.swift", "StudyboardReminders27.swift", "StudyboardShortcuts.swift"];
  const top = fs.readdirSync(path.join(ROOT, "ios-wrapper", "native")).filter(f => f.endsWith(".swift"));
  const loose = top.filter(f => !FILES.includes(f) && !BY_HAND.includes(f));
  ok(!loose.length, "every top-level native Swift file reaches the Xcode project" + (loose.length ? " (add to FILES in scripts/ios-native-app-files.js: " + loose.join(", ") + ")" : ""));
  ok(FILES.every(f => top.includes(f)), "every file ios:stage adds exists in ios-wrapper/native");
}
console.log(`ios-native-app-files.test.js: ${n} checks passed`);
