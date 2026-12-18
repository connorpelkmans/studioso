// Group voice calls on iPhone (ios-wrapper/native/Call) put into the iPhone app's Xcode project, so nobody has to add them by hand in
// Xcode: npm run ios:stage calls this. Run on its own:
//
//   node scripts/ios-call.js            (the project at ios-wrapper/ios/App)
//
// StudyboardCallPlugin.swift      -> the App (the plugin "StudyboardCall": WebRTC, the audio session, call notes)
// StudyboardCallAttributes.swift  -> the App and the widget extension (the Live Activity's model and its Mute / Leave intent)
// StudyboardCallWidget.swift      -> the widget extension (the Live Activity's card and Dynamic Island)
// the Swift package https://github.com/stasel/WebRTC, exact version WEBRTC_VERSION, product WebRTC -> the App
// SWIFT_ACTIVE_COMPILATION_CONDITIONS STUDYBOARD_CALL on the widget extension once its file is there, so StudyboardWidgets.swift
// lists the call's Live Activity (a project without the file still builds).
//
// The files are copied into the project (as Xcode's "Copy items" would); ios:stage keeps those copies up to date. A widget
// extension made with a recent Xcode keeps its files in a synchronised folder (every file in it belongs to the extension): there
// the widget's files are only placed in the folder, so nothing is built twice. Without a widget extension the plugin and the model
// still go into the App (calls work; there is no Lock Screen card). Every step checks first, so a second run changes nothing.
"use strict";
const fs = require("fs"), path = require("path");

const WEBRTC_URL = "https://github.com/stasel/WebRTC", WEBRTC_VERSION = "159.0.0", FLAG = "STUDYBOARD_CALL";
const FILES = [
  {name: "StudyboardCallPlugin.swift", widget: false, app: true},
  {name: "StudyboardCallAttributes.swift", widget: true, app: true},
  {name: "StudyboardCallWidget.swift", widget: true, app: false}
];
const unq = s => String(s || "").replace(/^"|"$/g, "");
const live = o => Object.keys(o || {}).filter(k => !/_comment$/.test(k) && o[k] && typeof o[k] === "object");

function setupCall(wrap, log){
  log = log || (m => console.log("ios-call: " + m));
  const appDir = path.join(wrap, "ios", "App"), pbxPath = path.join(appDir, "App.xcodeproj", "project.pbxproj"), src = path.join(wrap, "native", "Call");
  if (!fs.existsSync(pbxPath)) { log("no Xcode project yet (ios/App/App.xcodeproj)"); return {ok: false}; }
  for (const f of FILES) if (!fs.existsSync(path.join(src, f.name))) { log("missing " + path.join("native", "Call", f.name)); return {ok: false}; }
  const xcode = require("xcode");
  const p = xcode.project(pbxPath); p.parseSync();
  const objs = p.hash.project.objects;
  const targets = live(objs.PBXNativeTarget).map(k => [k, objs.PBXNativeTarget[k]]);
  const appT = targets.find(([, t]) => unq(t.name) === "App");
  const wT = targets.find(([, t]) => /StudyboardWidgets/i.test(unq(t.name)) && /app-extension/.test(unq(t.productType)));
  if (!appT) { log("couldn't find the App target"); return {ok: false}; }
  const [appKey] = appT, [wKey, wTarget] = wT || [];
  const changed = [];

  // where the widget's own files live: a synchronised folder (recent Xcode), a classic group, or neither
  const syncSec = objs.PBXFileSystemSynchronizedRootGroup || {};
  const syncDir = wTarget ? (wTarget.fileSystemSynchronizedGroups || []).map(x => syncSec[x.value || x]).filter(Boolean).map(g => unq(g.path)).find(Boolean) || "" : "";
  const groups = objs.PBXGroup || {};
  const groupKeyByPath = want => live(groups).find(k => unq(groups[k].path) === want || unq(groups[k].name) === want);
  const appGroupKey = groupKeyByPath("App");
  if (!appGroupKey) { log("couldn't find the App folder's group"); return {ok: false}; }
  const wName = !wTarget ? "" : syncDir || ["StudyboardWidgets", unq(wTarget.name)].find(n => groupKeyByPath(n) && fs.existsSync(path.join(appDir, n))) || "";
  const wGroupKey = wTarget && !syncDir && wName ? groupKeyByPath(wName) : null;
  const wDir = wName ? path.join(appDir, wName) : path.join(appDir, "App");

  const refs = objs.PBXFileReference || {};
  const refOf = name => live(refs).find(k => path.basename(unq(refs[k].path)) === name);
  const phaseOf = (tKey, sec) => (objs.PBXNativeTarget[tKey].buildPhases || []).map(x => x.value).find(id => objs[sec] && objs[sec][id]);
  const inPhase = (tKey, refKey) => (objs.PBXSourcesBuildPhase[phaseOf(tKey, "PBXSourcesBuildPhase")].files || []).some(f => objs.PBXBuildFile[f.value] && objs.PBXBuildFile[f.value].fileRef === refKey);
  const addToPhase = (tKey, refKey, name) => {
    const uuid = p.generateUuid(), phKey = phaseOf(tKey, "PBXSourcesBuildPhase");
    if (!phKey) throw new Error("no Sources phase in target " + unq(objs.PBXNativeTarget[tKey].name));
    objs.PBXBuildFile[uuid] = {isa: "PBXBuildFile", fileRef: refKey, fileRef_comment: name};
    objs.PBXBuildFile[uuid + "_comment"] = name + " in Sources";
    objs.PBXSourcesBuildPhase[phKey].files.push({value: uuid, comment: name + " in Sources"});
  };
  const addRef = (groupKey, relPath, name) => {
    const uuid = p.generateUuid();
    refs[uuid] = {isa: "PBXFileReference", lastKnownFileType: "sourcecode.swift", path: `"${relPath}"`, sourceTree: '"<group>"'};
    refs[uuid + "_comment"] = name;
    groups[groupKey].children.push({value: uuid, comment: name});
    return uuid;
  };
  const copyIn = (dir, name) => {
    const from = path.join(src, name), to = path.join(dir, name);
    fs.mkdirSync(dir, {recursive: true});
    if (!fs.existsSync(to) || fs.readFileSync(to, "utf8") !== fs.readFileSync(from, "utf8")) fs.copyFileSync(from, to);
  };

  for (const f of FILES) {
    let ref = refOf(f.name);
    if (f.widget && wTarget) {
      if (syncDir) {
        if (!fs.existsSync(path.join(wDir, f.name))) { copyIn(wDir, f.name); changed.push(`${f.name} put in ${wName}/ (the widget's folder)`); }
      } else {
        if (!ref) {
          copyIn(wGroupKey ? wDir : path.join(appDir, "App"), f.name);
          ref = addRef(wGroupKey || appGroupKey, f.name, f.name);
          changed.push(`${f.name} added to the project`);
        }
        if (!inPhase(wKey, ref)) { addToPhase(wKey, ref, f.name); changed.push(`${f.name} in the widget extension`); }
      }
    }
    if (f.app) {
      if (!ref) {
        if (f.widget && syncDir) ref = addRef(appGroupKey, path.posix.join("..", wName, f.name), f.name);   // the same file as the widget's
        else { copyIn(path.join(appDir, "App"), f.name); ref = addRef(appGroupKey, f.name, f.name); }
        changed.push(`${f.name} added to the project`);
      }
      if (!inPhase(appKey, ref)) { addToPhase(appKey, ref, f.name); changed.push(`${f.name} in the App`); }
    }
  }

  // WebRTC, as a Swift package of the App target
  const pkgs = objs.XCRemoteSwiftPackageReference = objs.XCRemoteSwiftPackageReference || {};
  let pkgKey = live(pkgs).find(k => /stasel\/WebRTC(\.git)?"?$/i.test(unq(pkgs[k].repositoryURL)));
  if (!pkgKey) {
    pkgKey = p.generateUuid();
    pkgs[pkgKey] = {isa: "XCRemoteSwiftPackageReference", repositoryURL: `"${WEBRTC_URL}"`, requirement: {kind: "exactVersion", version: WEBRTC_VERSION}};
    pkgs[pkgKey + "_comment"] = 'XCRemoteSwiftPackageReference "WebRTC"';
    const proj = objs.PBXProject[live(objs.PBXProject)[0]];
    proj.packageReferences = proj.packageReferences || [];
    proj.packageReferences.push({value: pkgKey, comment: 'XCRemoteSwiftPackageReference "WebRTC"'});
    changed.push(`the WebRTC Swift package (${WEBRTC_URL}, ${WEBRTC_VERSION}) added to the project`);
  }
  const deps = objs.XCSwiftPackageProductDependency = objs.XCSwiftPackageProductDependency || {};
  const appT2 = objs.PBXNativeTarget[appKey];
  appT2.packageProductDependencies = appT2.packageProductDependencies || [];
  let depKey = appT2.packageProductDependencies.map(d => d.value).find(k => deps[k] && deps[k].package === pkgKey && unq(deps[k].productName) === "WebRTC");
  if (!depKey) {
    depKey = p.generateUuid();
    deps[depKey] = {isa: "XCSwiftPackageProductDependency", package: pkgKey, package_comment: 'XCRemoteSwiftPackageReference "WebRTC"', productName: "WebRTC"};
    deps[depKey + "_comment"] = "WebRTC";
    appT2.packageProductDependencies.push({value: depKey, comment: "WebRTC"});
    changed.push("WebRTC is a package of the App");
  }
  const fwKey = phaseOf(appKey, "PBXFrameworksBuildPhase");
  if (fwKey) {
    const fw = objs.PBXFrameworksBuildPhase[fwKey];
    fw.files = fw.files || [];
    if (!fw.files.some(f => objs.PBXBuildFile[f.value] && objs.PBXBuildFile[f.value].productRef === depKey)) {
      const uuid = p.generateUuid();
      objs.PBXBuildFile[uuid] = {isa: "PBXBuildFile", productRef: depKey, productRef_comment: "WebRTC"};
      objs.PBXBuildFile[uuid + "_comment"] = "WebRTC in Frameworks";
      fw.files.push({value: uuid, comment: "WebRTC in Frameworks"});
      changed.push("WebRTC linked into the App");
    }
  }

  let text = changed.length ? p.writeSync() : fs.readFileSync(pbxPath, "utf8");
  // the call's Live Activity is listed in the widget bundle only when its file is built into the extension
  const widgetOn = !!wTarget && (syncDir ? fs.existsSync(path.join(wDir, "StudyboardCallWidget.swift")) : true);
  const r = require("./pbx-flag").setSwiftFlag(text, "StudyboardWidgets", FLAG, widgetOn);
  if (r.changed) { text = r.text; changed.push(`${FLAG} ${widgetOn ? "on" : "off"} in the widget extension`); }
  if (changed.length) { fs.writeFileSync(pbxPath, text); changed.forEach(c => log(c)); }
  if (!wTarget) log("no widget extension yet, so calls work without the Lock Screen card (README-IOS.md 3c adds it; then npm run ios:stage again)");
  log("group calls are in the project" + (wTarget ? " (with the Lock Screen card)" : ""));
  return {ok: true, changed, sync: !!syncDir, widget: widgetOn};
}

module.exports = {setupCall, FILES, WEBRTC_URL, WEBRTC_VERSION, FLAG};
if (require.main === module) { const r = setupCall(path.join(__dirname, "..", "ios-wrapper")); process.exitCode = r.ok ? 0 : 1; }
