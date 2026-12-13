// Native files that belong only to the App target, put into the iPhone app's Xcode project by npm run ios:stage, so a feature isn't
// silently off (or the build broken) because its file was never added by hand in Xcode.
//
//   StudyboardOnDeviceAI.swift: Apple Intelligence (the on-device AI behind Siri) for Studyboard AI Free, plus reading text in photos
//   StudyboardAskAI.swift: Ask Studyboard, the Siri question App Intent (AskStudyboardIntent) and its answers
//   StudyboardAskSearch.swift: what Ask Studyboard searches (the saved library, its keyword index and meaning vectors);
//     StudyboardPlugins.swift and SBSiriData.swift use it, so the app doesn't build without it
//   StudyboardAttest.swift: Apple App Attest, the app check for Studyboard AI (cloudflare/ai-pro/src/attest.js)
//   StudyboardCalendar.swift: two-way sync with Apple Calendar (EventKit), Calendar Sync > Two-Way
//
// The file is copied into ios/App/App (as Xcode's "Copy items" would) and added to the App target's sources; ios:stage keeps that
// copy up to date. A file already in the project some other way (added by hand, referenced in place) is left where it is and only
// made sure to be in the App target. Run on its own: node scripts/ios-native-app-files.js
"use strict";
const fs = require("fs"), path = require("path");

const FILES = ["StudyboardOnDeviceAI.swift", "StudyboardAskAI.swift", "StudyboardAskSearch.swift", "StudyboardAttest.swift", "StudyboardCalendar.swift"];
const unq = s => String(s || "").replace(/^"|"$/g, "");

function setupAppFiles(wrap, log){
  log = log || (m => console.log("ios-native-app-files: " + m));
  const appDir = path.join(wrap, "ios", "App"), pbxPath = path.join(appDir, "App.xcodeproj", "project.pbxproj"), src = path.join(wrap, "native");
  if (!fs.existsSync(pbxPath)) { log("no Xcode project yet (ios/App/App.xcodeproj)"); return {ok: false, changed: []}; }
  const xcode = require("xcode");
  const p = xcode.project(pbxPath); p.parseSync();
  const objs = p.hash.project.objects;
  const targets = Object.entries(objs.PBXNativeTarget || {}).filter(([k, v]) => !/_comment$/.test(k) && v && typeof v === "object");
  const appT = targets.find(([, t]) => unq(t.name) === "App");
  if (!appT) { log("couldn't find the App target"); return {ok: false, changed: []}; }
  const [appKey] = appT;
  const groups = objs.PBXGroup || {};
  const appGroupKey = Object.keys(groups).find(k => !/_comment$/.test(k) && groups[k] && (unq(groups[k].path) === "App" || unq(groups[k].name) === "App"));
  if (!appGroupKey) { log("couldn't find the App folder's group"); return {ok: false, changed: []}; }
  const refs = objs.PBXFileReference || {};
  const refOf = name => Object.keys(refs).find(k => !/_comment$/.test(k) && refs[k] && path.basename(unq(refs[k].path)) === name);
  const phKey = (objs.PBXNativeTarget[appKey].buildPhases || []).map(x => x.value).find(id => objs.PBXSourcesBuildPhase && objs.PBXSourcesBuildPhase[id]);
  if (!phKey) { log("no Sources phase in the App target"); return {ok: false, changed: []}; }
  const inPhase = refKey => (objs.PBXSourcesBuildPhase[phKey].files || []).some(f => objs.PBXBuildFile[f.value] && objs.PBXBuildFile[f.value].fileRef === refKey);
  const changed = [];
  for (const name of FILES) {
    const from = path.join(src, name), to = path.join(appDir, "App", name);
    if (!fs.existsSync(from)) { log("missing native/" + name); continue; }
    let ref = refOf(name);
    // our own copy (the bare name, in the App folder): kept up to date
    const ours = !ref || (unq(refs[ref].path) === name && fs.existsSync(to));
    if (ours && (!fs.existsSync(to) || fs.readFileSync(to, "utf8") !== fs.readFileSync(from, "utf8"))) { fs.copyFileSync(from, to); if (ref) changed.push(name + " updated"); }
    if (!ref) {
      ref = p.generateUuid();
      refs[ref] = {isa: "PBXFileReference", lastKnownFileType: "sourcecode.swift", path: `"${name}"`, sourceTree: '"<group>"'};
      refs[ref + "_comment"] = name;
      groups[appGroupKey].children.push({value: ref, comment: name});
      changed.push(name + " added to the project");
    }
    if (!inPhase(ref)) {
      const uuid = p.generateUuid();
      objs.PBXBuildFile[uuid] = {isa: "PBXBuildFile", fileRef: ref, fileRef_comment: name};
      objs.PBXBuildFile[uuid + "_comment"] = name + " in Sources";
      objs.PBXSourcesBuildPhase[phKey].files.push({value: uuid, comment: name + " in Sources"});
      changed.push(name + " in the App");
    }
  }
  if (changed.some(c => !/ updated$/.test(c))) fs.writeFileSync(pbxPath, p.writeSync());
  changed.forEach(c => log(c));
  return {ok: true, changed};
}

module.exports = {setupAppFiles, FILES};
if (require.main === module) setupAppFiles(path.join(__dirname, "..", "ios-wrapper"));
