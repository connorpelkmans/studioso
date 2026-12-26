// The Focus timer card's fonts (ios-wrapper/native/FocusActivity/Fonts) put into the widget extension of the iPhone app's Xcode
// project, so nobody has to add them by hand: npm run ios:stage calls this. A widget only sees fonts that are in its own bundle
// and listed in its own Info.plist (UIAppFonts), whatever the app has. Without them the card uses the system's fonts
// (StudyboardWidgets.swift, Lexend), so nothing here can stop a build. Run on its own: node scripts/ios-focus-fonts.js
"use strict";
const fs = require("fs"), path = require("path"), {mergePlist} = require("./plist-merge");

const FONTS = ["Lexend-SemiBold.ttf", "StudyboardDigits-Bold.ttf"];
const unq = s => String(s || "").replace(/^"|"$/g, "");
const entries = sec => Object.entries(sec || {}).filter(([k, v]) => !/_comment$/.test(k) && v && typeof v === "object");

function setupFocusFonts(wrap, log){
  log = log || (m => console.log("ios-focus-fonts: " + m));
  const appDir = path.join(wrap, "ios", "App"), pbxPath = path.join(appDir, "App.xcodeproj", "project.pbxproj"), src = path.join(wrap, "native", "FocusActivity", "Fonts");
  if (!fs.existsSync(pbxPath)) { log("no Xcode project yet (ios/App/App.xcodeproj)"); return {ok: false, changed: []}; }
  const p = require("xcode").project(pbxPath); p.parseSync();
  const objs = p.hash.project.objects;
  const wT = entries(objs.PBXNativeTarget).find(([, t]) => /StudyboardWidgets/i.test(unq(t.name)) && /app-extension/.test(unq(t.productType)));
  if (!wT) { log("no StudyboardWidgets extension in the Xcode project yet"); return {ok: false, changed: []}; }
  const [wKey, target] = wT, changed = [];

  // the extension's Info.plist has to list them, so without one there's no use adding the files
  const cfgs = (objs.XCConfigurationList[target.buildConfigurationList].buildConfigurations || []).map(c => objs.XCBuildConfiguration[c.value]).filter(Boolean);
  const plists = [...new Set(cfgs.map(c => unq(c.buildSettings.INFOPLIST_FILE).replace(/^\$\((SRCROOT|PROJECT_DIR)\)\//, "")).filter(Boolean))].map(r => path.join(appDir, r)).filter(f => fs.existsSync(f));
  if (!plists.length) { log("the widget extension has no Info.plist file, so its fonts can't be listed: the card uses the system's fonts"); return {ok: false, changed}; }

  // the folder the extension's files are in: a synchronised one (recent Xcode: being in it is enough) or a classic group
  const sync = (target.fileSystemSynchronizedGroups || []).map(x => (objs.PBXFileSystemSynchronizedRootGroup || {})[x.value || x]).filter(Boolean).map(g => unq(g.path)).find(Boolean) || "";
  const group = sync ? null : entries(objs.PBXGroup).find(([, g]) => [unq(g.path), unq(g.name)].some(n => n && (n === "StudyboardWidgets" || n === unq(target.name))) && unq(g.path));
  if (!sync && !group) { log("couldn't find the widget extension's folder: the card uses the system's fonts"); return {ok: false, changed}; }
  const dir = path.join(appDir, sync || unq(group[1].path));

  fs.mkdirSync(dir, {recursive: true});
  for (const name of FONTS) {
    const from = fs.readFileSync(path.join(src, name)), to = path.join(dir, name);
    if (!fs.existsSync(to) || !fs.readFileSync(to).equals(from)) { fs.writeFileSync(to, from); changed.push(name + " copied to " + path.basename(dir) + "/"); }
  }
  let pbxChanged = false;
  if (group) {
    const refs = objs.PBXFileReference, builds = objs.PBXBuildFile, phases = objs.PBXResourcesBuildPhase || {};
    let phase = (target.buildPhases || []).map(x => x.value).find(id => phases[id]);
    if (!phase) { phase = p.addBuildPhase([], "PBXResourcesBuildPhase", "Resources", wKey).uuid; pbxChanged = true; }
    const files = objs.PBXResourcesBuildPhase[phase].files;
    for (const name of FONTS) {
      let ref = (entries(refs).find(([, r]) => path.basename(unq(r.path)) === name) || [])[0];
      if (!ref) {
        ref = p.generateUuid();
        refs[ref] = {isa: "PBXFileReference", lastKnownFileType: "file", path: `"${name}"`, sourceTree: '"<group>"'}; refs[ref + "_comment"] = name;
        group[1].children.push({value: ref, comment: name}); pbxChanged = true;
      }
      if (!files.some(f => builds[f.value] && builds[f.value].fileRef === ref)) {
        const id = p.generateUuid(), comment = name + " in Resources";
        builds[id] = {isa: "PBXBuildFile", fileRef: ref, fileRef_comment: name}; builds[id + "_comment"] = comment;
        files.push({value: id, comment}); pbxChanged = true; changed.push(name + " in the widget extension");
      }
    }
  }
  if (pbxChanged) fs.writeFileSync(pbxPath, p.writeSync());
  const add = `<plist version="1.0">\n<dict>\n\t<key>UIAppFonts</key>\n\t<array>\n${FONTS.map(f => `\t\t<string>${f}</string>\n`).join("")}\t</array>\n</dict>\n</plist>`;
  for (const f of plists) {
    const r = mergePlist(fs.readFileSync(f, "utf8"), add);
    if (r.added.length) { fs.writeFileSync(f, r.text); changed.push("listed in " + path.relative(appDir, f)); }
  }
  changed.forEach(c => log(c));
  return {ok: true, changed};
}

module.exports = {setupFocusFonts, FONTS};
if (require.main === module) { const r = setupFocusFonts(path.join(__dirname, "..", "ios-wrapper")); process.exitCode = r.ok ? 0 : 1; }
