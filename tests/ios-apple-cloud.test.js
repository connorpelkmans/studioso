// node tests/ios-apple-cloud.test.js
// scripts/ios-apple-cloud.js says when an iPhone build can't use Apple's cloud model: the Xcode project's App target, or the signed
// app, has no Private Cloud Compute entitlement. Built on Capacitor's own project template (tests/fixtures/capacitor-ios-app.pbxproj).
"use strict";
const fs = require("fs"), os = require("os"), path = require("path"), assert = require("assert");
const xcode = require("xcode");
const {checkProject, checkArchive, plistOn, KEY, SWITCH} = require("../scripts/ios-apple-cloud");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const ROOT = path.join(__dirname, ".."), made = [];
const plist = body => `<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0">\n<dict>\n${body}\n</dict>\n</plist>\n`;
const on = k => `\t<key>${k}</key>\n\t<true/>`, PUSH = "\t<key>aps-environment</key>\n\t<string>development</string>";
const tmp = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "sbcloud-")); made.push(d); return d; };

// ents: {Debug, Release}: each configuration's entitlements text (null: the configuration names no file). widget: a widget extension
// with an entitlements file of its own
function makeWrap({info = on(SWITCH), ents = {}, widget, prefix = ""} = {}){
  const wrap = tmp(), app = path.join(wrap, "ios", "App"), pbx = path.join(app, "App.xcodeproj", "project.pbxproj");
  fs.mkdirSync(path.dirname(pbx), {recursive: true}); fs.mkdirSync(path.join(app, "App"), {recursive: true});
  fs.copyFileSync(path.join(__dirname, "fixtures", "capacitor-ios-app.pbxproj"), pbx);
  fs.writeFileSync(path.join(app, "App", "Info.plist"), plist(info));
  const p = xcode.project(pbx); p.parseSync();
  const o = p.hash.project.objects, cfgs = t => o.XCConfigurationList[t.buildConfigurationList].buildConfigurations.map(c => o.XCBuildConfiguration[c.value]);
  const appT = Object.values(o.PBXNativeTarget).find(t => t && /product-type\.application"?$/.test(t.productType));
  for (const c of cfgs(appT)) {
    const text = ents[c.name]; if (text == null) continue;
    c.buildSettings.CODE_SIGN_ENTITLEMENTS = `"${prefix}App/App-${c.name}.entitlements"`;
    fs.writeFileSync(path.join(app, "App", `App-${c.name}.entitlements`), text);
  }
  if (widget) {
    const t = p.addTarget("StudyboardWidgetsExtension", "app_extension", "StudyboardWidgets");
    cfgs(t.pbxNativeTarget).forEach(c => { c.buildSettings.CODE_SIGN_ENTITLEMENTS = '"Widgets.entitlements"'; });
    fs.writeFileSync(path.join(app, "Widgets.entitlements"), widget);
  }
  fs.writeFileSync(pbx, p.writeSync());
  return wrap;
}
const check = wrap => { const said = [], before = fs.existsSync(path.join(wrap, "ios")) ? fs.readFileSync(path.join(wrap, "ios", "App", "App.xcodeproj", "project.pbxproj"), "utf8") : ""; const r = checkProject(wrap, m => said.push(m));
  if (before) assert.strictEqual(fs.readFileSync(path.join(wrap, "ios", "App", "App.xcodeproj", "project.pbxproj"), "utf8"), before, "the check never changes the project"); return Object.assign(r, {said: said.join("\n")}); };
const yes = plist(on(KEY) + "\n" + PUSH), no = plist(PUSH);

// The Xcode project
let r = check(makeWrap({ents: {Debug: yes, Release: yes}}));
ok(r.state === "on" && /has the Private Cloud Compute entitlement/.test(r.said), "with the entitlement in both configurations: on");
r = check(makeWrap({ents: {Debug: yes, Release: yes}, prefix: "$(SRCROOT)/"}));
ok(r.state === "on", "a path that starts with $(SRCROOT) is found too");
r = check(makeWrap({ents: {Debug: no, Release: no}}));
ok(r.state === "missing" && r.missing.join() === "Debug,Release" && /OFF IN THIS BUILD/.test(r.said) && /developer\.apple\.com/.test(r.said) && /\+ Capability/.test(r.said), "without it: says so, and both steps to turn it on");
r = check(makeWrap({ents: {Debug: yes, Release: no}}));
ok(r.state === "missing" && r.missing.join() === "Release", "only in Debug: the App Store build (Release) is still named as missing it");
r = check(makeWrap());
ok(r.state === "missing", "a project with no entitlements file at all: missing");
r = check(makeWrap({ents: {Debug: no, Release: no}, widget: yes}));
ok(r.state === "missing", "the widget extension having it doesn't count for the app");
r = check(makeWrap({info: PUSH, ents: {Debug: no, Release: no}}));
ok(r.state === "off" && !r.said, "an app that doesn't ask for the cloud model: nothing said");
ok(check(tmp()).state === "none", "no Xcode project yet: nothing to check");

// Reading a plist
ok(!plistOn(plist(`<!-- ${on(KEY)} -->`), KEY), "a commented-out key doesn't count");
ok(!plistOn(plist(`<key>${KEY}</key>\n<false/>\n<key>other</key>\n<true/>`), KEY), "a key set to false doesn't count");
ok(plistOn(fs.readFileSync(path.join(ROOT, "ios-wrapper", "App.entitlements.template.plist"), "utf8"), KEY), "the repo's entitlements template has the same key");
ok(plistOn(fs.readFileSync(path.join(ROOT, "ios-wrapper", "Info.plist.additions.plist"), "utf8"), SWITCH), "the repo's Info.plist additions have the same switch");

// The signed app (codesign is only on a Mac, so what it answers is given here)
const archive = info => { const a = tmp(), app = path.join(a, "Products", "Applications", "App.app"); fs.mkdirSync(app, {recursive: true}); fs.writeFileSync(path.join(app, "Info.plist"), plist(info)); return a; };
const signed = (info, sig) => { const said = []; const s = checkArchive(archive(info), m => said.push(m), typeof sig === "function" ? sig : () => sig); return {s, said: said.join("\n")}; };
r = signed(on(SWITCH), yes); ok(r.s === "on" && /^✓/.test(r.said), "a signed app with it: on");
r = signed(on(SWITCH), no); ok(r.s === "missing" && /can't use Apple's cloud model/.test(r.said) && /\+ Capability/.test(r.said), "a signed app without it: says so, and how to turn it on");
r = signed(PUSH, no); ok(r.s === "off" && !r.said, "a signed app that doesn't ask for it: nothing said");
r = signed(on(SWITCH), () => { throw new Error("no codesign"); }); ok(r.s === "unknown" && /Couldn't check/.test(r.said), "an app that can't be read: says it couldn't check, and doesn't stop the upload");

// Both commands use it, the upload before the app is sent
const up = fs.readFileSync(path.join(ROOT, "scripts", "ios-upload.js"), "utf8");
ok(up.indexOf("checkArchive(archive)") > up.indexOf('"Archiving') && up.indexOf("checkArchive(archive)") < up.indexOf('"-exportArchive"'), "ios:upload checks the signed app between archiving and uploading");
ok(/ios-apple-cloud"\)\.checkProject\(wrap\)/.test(fs.readFileSync(path.join(ROOT, "scripts", "ios-stage.js"), "utf8")), "ios:stage checks the Xcode project");

made.forEach(d => fs.rmSync(d, {recursive: true, force: true}));
console.log(`\nios-apple-cloud: ${n} checks passed`);
