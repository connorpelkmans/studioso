#!/usr/bin/env node
// Stages the iPhone/iPad app's web files in one step
"use strict";
const fs = require("fs"), path = require("path"), {execFileSync} = require("child_process"), {mergePlist, rewordPlist} = require("./plist-merge");
const root = path.join(__dirname, ".."), www = path.join(root, "ios-www"), wrap = path.join(root, "ios-wrapper");

execFileSync(process.execPath, [path.join(root, "prepare.js")], {cwd: root, stdio: "inherit", env: Object.assign({}, process.env, {STUDYBOARD_OUT: "ios-www", STUDYBOARD_BASE: "capacitor://localhost/"})});

fs.copyFileSync(path.join(wrap, "native-bridge.js"), path.join(www, "native-bridge.js"));
// the iPhone app's own version ("iosVersion"), for What's New, About and bug reports: the web files' version is the website's and desktop's
{
  const v = String(require(path.join(root, "package.json")).iosVersion || "");
  fs.appendFileSync(path.join(www, "native-bridge.js"), `\nwindow.SB_IOS_VERSION = ${JSON.stringify(v)};\n`);
}
const page = path.join(www, "index.html");
let html = fs.readFileSync(page, "utf8");
if (!html.includes('<script src="native-bridge.js"></script>')) {
  const at = html.indexOf("<head>");
  if (at < 0) throw new Error("ios-stage: no <head> in ios-www/index.html");
  html = html.slice(0, at + 6) + '\n<script src="native-bridge.js"></script>' + html.slice(at + 6);
  fs.writeFileSync(page, html);
}
const csp = (/<meta http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(html) || [])[1] || "";
if (csp && !/script-src[^;]*'self'/.test(csp)) throw new Error("ios-stage: the page's CSP doesn't allow 'self' scripts, so native-bridge.js would be blocked");

const dest = path.join(wrap, "ios-www");
fs.rmSync(dest, {recursive: true, force: true});
fs.cpSync(www, dest, {recursive: true});
console.log("ios-stage: staged ios-wrapper/ios-www/ (with native-bridge.js)");

// The app's Info.plist needs the keys in Info.plist.additions.plist. Without the camera, photo and microphone reasons,
// iOS closes the app the moment it opens the camera ("Take Photo"), so they're merged in here rather than left to a
// manual step. Keys already in the Info.plist are left as they are.
const plistFile = path.join(wrap, "ios", "App", "App", "Info.plist");
if (fs.existsSync(plistFile)) {
  const add = mergePlist(fs.readFileSync(plistFile, "utf8"), fs.readFileSync(path.join(wrap, "Info.plist.additions.plist"), "utf8"));
  // and wording Studyboard has changed since (the microphone reason now names group calls), where it's still the old text
  const re = rewordPlist(add.text, fs.readFileSync(path.join(wrap, "Info.plist.additions.plist"), "utf8"));
  if (add.added.length || re.changed.length) fs.writeFileSync(plistFile, re.text);
  if (add.added.length) console.log("ios-stage: added to Info.plist: " + add.added.join(", "));
  else console.log("ios-stage: Info.plist already has the camera, photo and other keys it needs");
  if (re.changed.length) console.log("ios-stage: reworded in Info.plist: " + re.changed.join(", "));
}

// Plugins the page relies on that an older setup may not have installed yet: installed here, so the app gets them with
// the next sync (keyboard: the app fits above the keyboard instead of iOS sliding the page; screen orientation: upright
// except full-screen boards; filesystem + share: saving exported files, src/js/01-pwa.js saveBlob; haptics: sbHaptic in src/js/01-helpers.js; in-app-review: the App Store review prompt, src/js/99-review-ask.js)
{
  const need = ["@capacitor/keyboard", "@capacitor/screen-orientation", "@capacitor/filesystem", "@capacitor/share", "@capacitor/haptics", "@capacitor-community/in-app-review"].filter(m => fs.existsSync(path.join(wrap, "node_modules")) && !fs.existsSync(path.join(wrap, "node_modules", m)));
  if (need.length) {
    console.log("ios-stage: installing " + need.join(", ") + " in ios-wrapper");
    // the plugins' major version has to match the project's Capacitor, or npm refuses
    let major = ""; try { major = String(JSON.parse(fs.readFileSync(path.join(wrap, "node_modules", "@capacitor", "core", "package.json"), "utf8")).version || "").split(".")[0]; } catch (e) {}
    const pkgs = need.map(m => /^\d+$/.test(major) ? `${m}@^${major}` : m);
    try { execFileSync(process.platform === "win32" ? "npm.cmd" : "npm", ["install", ...pkgs], {cwd: wrap, stdio: "inherit"}); }
    catch (e) { console.log("ios-stage: couldn't install them. Run this, then npm run ios:stage again:\n  cd ios-wrapper && npm i " + pkgs.join(" ") + " && cd .."); }
  }
}

// Swift files that belong to the StudyboardWidgets target only, and those that both the app and the widgets use
const WIDGET_ONLY = ["StudyboardWidgets.swift", "StudyboardHomeWidgets.swift", "StudyboardCallWidget.swift"], WIDGET_BOTH = ["StudyboardHomeWidgetData.swift", "StudyboardCallAttributes.swift"];
// Swift files dragged into Xcode with "Copy items if needed" are copies, so later fixes to ios-wrapper/native/ would never
// reach the app. Any of them found in the Xcode project are refreshed here (files you haven't added are left out).
{
  const proj = path.join(wrap, "ios", "App");
  if (fs.existsSync(proj)) {
    const srcs = [], walk = (d, out, skip) => { for (const f of fs.readdirSync(d, {withFileTypes: true})) { const p = path.join(d, f.name); if (f.isDirectory()) { if (!skip || !/^(Pods|build|DerivedData|node_modules|public)$/.test(f.name)) walk(p, out, skip); } else if (f.name.endsWith(".swift")) out.push(p); } };
    walk(path.join(wrap, "native"), srcs, false);
    const inProj = []; walk(proj, inProj, true);
    const done = [];
    for (const src of srcs) {
      const name = path.basename(src), text = fs.readFileSync(src, "utf8");
      for (const dst of inProj.filter(p => path.basename(p) === name)) {
        if (fs.readFileSync(dst, "utf8") !== text) { fs.writeFileSync(dst, text); done.push(path.relative(wrap, dst)); }
      }
    }
    // and any of them the Xcode project lists but that's missing from disk is put back where Xcode looks for it
    const pbx = path.join(proj, "App.xcodeproj", "project.pbxproj"), txt = fs.existsSync(pbx) ? fs.readFileSync(pbx, "utf8") : "";
    for (const src of srcs) {
      const name = path.basename(src), esc = name.replace(/[.]/g, "\\.");
      if (!new RegExp("path = \"?" + esc + "\"?;").test(txt)) continue;
      // Xcode lists it with no folder (added to the project's top level): it looks right in ios/App, so a copy goes there too
      const top = path.join(proj, name);
      if (!fs.existsSync(top) && new RegExp("path = \"?" + esc + "\"?; sourceTree = \"<group>\"").test(txt)) {
        fs.copyFileSync(src, top); done.push(path.relative(wrap, top) + " (was missing)");
      }
      // the widget files belong in the widget's own folder even when a copy sits elsewhere (Xcode shows it red otherwise)
      const wdir = path.join(proj, "StudyboardWidgets");
      if (WIDGET_ONLY.includes(name) && fs.existsSync(wdir) && !fs.existsSync(path.join(wdir, name))) {
        fs.copyFileSync(src, path.join(wdir, name)); done.push(path.relative(wrap, path.join(wdir, name)) + " (was missing)"); continue;
      }
      if (inProj.some(p => path.basename(p) === name)) continue;
      // put back where Xcode may look for it: the App folder, and the widget's own folder for the widget file
      for (const dir of WIDGET_ONLY.includes(name) || WIDGET_BOTH.includes(name) ? ["App", "StudyboardWidgets"] : ["App"]) {
        const dst = path.join(proj, dir, name);
        fs.mkdirSync(path.dirname(dst), {recursive: true}); fs.copyFileSync(src, dst); done.push(path.relative(wrap, dst) + " (was missing)");
      }
    }
    if (done.length) console.log("ios-stage: updated in the Xcode project: " + done.join(", "));
  }
}

// Schools that sign in with Google: the Safari extension built into the app (extension/src, built as safari-inapp) and its
// Swift files (ios-wrapper/native/SchoolSafari), put in the Xcode project (scripts/ios-school-safari.js)
{
  try {
    execFileSync(process.execPath, [path.join(root, "scripts", "build-extension.js")], {cwd: root, stdio: "ignore"});
    const extDest = path.join(wrap, "ios-safari-extension");
    fs.rmSync(extDest, {recursive: true, force: true});
    fs.cpSync(path.join(root, "extension", "build", "safari-inapp"), extDest, {recursive: true});
    console.log("ios-stage: staged ios-wrapper/ios-safari-extension/ (the Safari extension in the app)");
  } catch (e) { console.log("ios-stage: couldn't build the Safari extension for the app (" + e.message + "). Run node scripts/build-extension.js to see why."); }
  try { if (fs.existsSync(path.join(wrap, "ios", "App", "App.xcodeproj"))) require("./ios-school-safari").setupSchoolSafari(wrap, m => console.log("ios-stage: school sign-in: " + m)); }
  catch (e) { console.log("ios-stage: school sign-in: couldn't update the Xcode project (" + e.message + "). If the app doesn't build, add ios-wrapper/native/SchoolSafari/SBSchoolHandoff.swift to the App target in Xcode."); }
}

// The iPhone app's version (App Store "Version", CFBundleShortVersionString) is "iosVersion" in package.json. Set on every target
// in the Xcode project (app, widget, share extension: Apple wants them the same), so a Run from Xcode shows it too.
{
  const pbx = path.join(wrap, "ios", "App", "App.xcodeproj", "project.pbxproj");
  const ver = String(JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).iosVersion || "");
  if (!/^\d+(\.\d+){0,2}$/.test(ver)) throw new Error("ios-stage: package.json needs \"iosVersion\" like \"1.1\"");
  if (fs.existsSync(pbx)) {
    const txt = fs.readFileSync(pbx, "utf8"), next = txt.replace(/MARKETING_VERSION = [^;]*;/g, `MARKETING_VERSION = ${ver};`);
    if (next !== txt) { fs.writeFileSync(pbx, next); console.log("ios-stage: iPhone app version set to " + ver); }
  }
  // An Info.plist with its own version written in (e.g. "1.3.2") wins over the project's, so each one is pointed at it
  const plists = [];
  const walk = d => { try { fs.readdirSync(d, {withFileTypes: true}).forEach(e => { const f = path.join(d, e.name); if (e.isDirectory() && !/^(Pods|build|DerivedData|public|node_modules)$/.test(e.name) && !e.name.endsWith(".xcassets")) walk(f); else if (e.name === "Info.plist") plists.push(f); }); } catch (e) {} };
  walk(path.join(wrap, "ios", "App"));
  plists.forEach(f => {
    const txt = fs.readFileSync(f, "utf8"), next = txt.replace(/(<key>CFBundleShortVersionString<\/key>\s*<string>)(?!\$\(MARKETING_VERSION\))[^<]*(<\/string>)/, "$1$(MARKETING_VERSION)$2");
    if (next !== txt) { fs.writeFileSync(f, next); console.log("ios-stage: " + path.relative(wrap, f) + " now uses the app version (" + ver + ")"); }
  });
}

// So the same command works from inside ios-wrapper too (where Xcode is opened from), it gets a matching shortcut there
{
  const pj = path.join(wrap, "package.json");
  try {
    if (fs.existsSync(pj)) {
      const j = JSON.parse(fs.readFileSync(pj, "utf8"));
      j.scripts = j.scripts || {};
      if (j.scripts["ios:stage"] !== "cd .. && npm run ios:stage") { j.scripts["ios:stage"] = "cd .. && npm run ios:stage"; fs.writeFileSync(pj, JSON.stringify(j, null, 2) + "\n"); console.log("ios-stage: npm run ios:stage now also works from inside ios-wrapper"); }
    }
  } catch (e) {}
}

// The Dynamic Island widget's Info.plist: if the Xcode project uses one that isn't on disk (it goes missing when the
// files Xcode generated for the widget are deleted), it's recreated with what a widget needs
{
  const pbx = path.join(wrap, "ios", "App", "App.xcodeproj", "project.pbxproj");
  try {
    const txt = fs.existsSync(pbx) ? fs.readFileSync(pbx, "utf8") : "";
    const want = [...new Set([...txt.matchAll(/INFOPLIST_FILE = "?([^";]*StudyboardWidgets[^";]*Info\.plist)"?;/g)].map(m => m[1]))];
    for (const rel of want) {
      const f = path.join(wrap, "ios", "App", rel);
      if (fs.existsSync(f)) continue;
      fs.mkdirSync(path.dirname(f), {recursive: true});
      fs.writeFileSync(f, `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">\n<dict>\n\t<key>NSExtension</key>\n\t<dict>\n\t\t<key>NSExtensionPointIdentifier</key>\n\t\t<string>com.apple.widgetkit-extension</string>\n\t</dict>\n</dict>\n</plist>\n`);
      console.log("ios-stage: recreated the widget's " + path.join("ios", "App", rel));
    }
  } catch (e) {}
}

// The App target's entitlements file (Sign in with Apple, push): if Xcode is set to use one that isn't on disk (it can go missing
// when files Xcode made are cleaned up), it's recreated with what the app uses. Xcode's automatic signing adds the matching
// capabilities to the App ID.
{
  const pbx = path.join(wrap, "ios", "App", "App.xcodeproj", "project.pbxproj");
  try {
    const txt = fs.existsSync(pbx) ? fs.readFileSync(pbx, "utf8") : "";
    const want = [...new Set([...txt.matchAll(/CODE_SIGN_ENTITLEMENTS = "?([^";]+\.entitlements)"?;/g)].map(m => m[1]))];
    const head = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">\n<dict>\n`;
    const group = `\t<key>com.apple.security.application-groups</key>\n\t<array>\n\t\t<string>group.com.studyboardapp.studyboard</string>\n\t</array>\n`;
    for (const rel of want) {
      const f = path.join(wrap, "ios", "App", rel);
      if (fs.existsSync(f)) continue;
      // the widget (and the share extension) only share the App Group; the app also has Sign in with Apple and push
      const ext = /Widget|Share/i.test(rel);
      const body = ext ? group : `\t<key>aps-environment</key>\n\t<string>development</string>\n\t<key>com.apple.developer.applesignin</key>\n\t<array>\n\t\t<string>Default</string>\n\t</array>\n` + group;
      fs.mkdirSync(path.dirname(f), {recursive: true});
      fs.writeFileSync(f, head + body + "</dict>\n</plist>\n");
      console.log("ios-stage: recreated " + path.join("ios", "App", rel) + (ext ? " (App Group)" : " (Sign in with Apple, push and the App Group)"));
    }
    // Universal links: the app has to list the website as an associated domain, or iOS opens shared links (decks, group invites,
    // tasks) in Safari even with the app installed. The domain comes from App.entitlements.template.plist (npm run apple:setup).
    const tpl = fs.readFileSync(path.join(wrap, "App.entitlements.template.plist"), "utf8");
    const links = [...tpl.matchAll(/<string>(applinks:[^<]+)<\/string>/g)].map(m => m[1]);
    for (const rel of want.filter(r => !/Widget|Share/i.test(r))) {
      const f = path.join(wrap, "ios", "App", rel);
      if (!fs.existsSync(f) || !links.length) continue;
      let t = fs.readFileSync(f, "utf8");
      const key = "<key>com.apple.developer.associated-domains</key>";
      const missing = links.filter(l => !t.includes("<string>" + l + "</string>"));
      if (!missing.length) continue;
      const items = missing.map(l => "\t\t<string>" + l + "</string>").join("\n");
      if (t.includes(key)) {
        const at = t.indexOf("<array>", t.indexOf(key));
        if (at < 0) continue;
        t = t.slice(0, at + 7) + "\n" + items + t.slice(at + 7);
      } else {
        const at = t.lastIndexOf("</dict>");
        if (at < 0) continue;
        t = t.slice(0, at) + "\t" + key + "\n\t<array>\n" + items + "\n\t</array>\n" + t.slice(at);
      }
      fs.writeFileSync(f, t);
      console.log("ios-stage: universal links on in " + path.join("ios", "App", rel) + " (" + missing.join(", ") + ")");
    }
  } catch (e) { console.log("ios-stage: couldn't check the app's entitlements: " + (e && e.message)); }
}

// The app's ID is com.studyboardapp.studyboard; extensions (the widget, the share extension) must start with it, so any still
// named after the old com.studioso.app are renamed in the Xcode project
{
  const pbx = path.join(wrap, "ios", "App", "App.xcodeproj", "project.pbxproj");
  try {
    if (fs.existsSync(pbx)) {
      const t = fs.readFileSync(pbx, "utf8");
      const u = t.replace(/(PRODUCT_BUNDLE_IDENTIFIER = "?)com\.studioso\.app(\.[A-Za-z0-9.-]+)?("?;)/g, (m, a, rest, b) => a + "com.studyboardapp.studyboard" + (rest || "") + b);
      if (u !== t) { fs.writeFileSync(pbx, u); console.log("ios-stage: bundle IDs now start with com.studyboardapp.studyboard (were com.studioso.app)"); }
    }
  } catch (e) {}
}

// The app icon: ios-wrapper/AppIcon-1024.png (square, no transparency, as the App Store needs; iOS rounds the corners) as
// Xcode's single-size AppIcon. Without this the build carries Capacitor's placeholder and App Store Connect shows no icon.
{
  const set = path.join(wrap, "ios", "App", "App", "Assets.xcassets", "AppIcon.appiconset"), src = path.join(wrap, "AppIcon-1024.png");
  try {
    if (fs.existsSync(path.dirname(set)) && fs.existsSync(src)) {
      fs.mkdirSync(set, {recursive: true});
      const dst = path.join(set, "AppIcon-1024.png"), buf = fs.readFileSync(src);
      const contents = JSON.stringify({images: [{filename: "AppIcon-1024.png", idiom: "universal", platform: "ios", size: "1024x1024"}], info: {author: "xcode", version: 1}}, null, 2) + "\n";
      const cj = path.join(set, "Contents.json");
      if (!fs.existsSync(dst) || !fs.readFileSync(dst).equals(buf) || !fs.existsSync(cj) || fs.readFileSync(cj, "utf8") !== contents) {
        for (const f of fs.readdirSync(set)) if (/\.png$/i.test(f) && f !== "AppIcon-1024.png") fs.rmSync(path.join(set, f));
        fs.writeFileSync(dst, buf); fs.writeFileSync(cj, contents);
        console.log("ios-stage: app icon installed (AppIcon, 1024 x 1024)");
      }
    }
  } catch (e) { console.log("ios-stage: couldn't install the app icon: " + e.message); }
}
// The privacy manifest Apple requires (build-resources/ios/PrivacyInfo.xcprivacy), next to the app's Info.plist. Xcode
// builds it in once it's in the App target (once: File > Add Files, tick App).
{
  const src = path.join(root, "build-resources", "ios", "PrivacyInfo.xcprivacy"), dst = path.join(wrap, "ios", "App", "App", "PrivacyInfo.xcprivacy");
  try {
    if (fs.existsSync(src) && fs.existsSync(path.dirname(dst)) && (!fs.existsSync(dst) || fs.readFileSync(dst, "utf8") !== fs.readFileSync(src, "utf8"))) {
      fs.copyFileSync(src, dst); console.log("ios-stage: privacy manifest copied to ios/App/App/PrivacyInfo.xcprivacy");
    }
    const pbx = path.join(wrap, "ios", "App", "App.xcodeproj", "project.pbxproj");
    if (fs.existsSync(pbx) && !/PrivacyInfo\.xcprivacy/.test(fs.readFileSync(pbx, "utf8")))
      console.log("ios-stage: in Xcode, add ios/App/App/PrivacyInfo.xcprivacy to the App target once (File > Add Files to \"App\", tick App)");
  } catch (e) {}
}

// The Home Screen and Lock Screen widgets: their files are put into the Xcode project's targets here, with the App Group
// (scripts/ios-widgets.js), so they don't need adding by hand in Xcode
let homeWidgets = {ok: false};
try { if (fs.existsSync(path.join(wrap, "ios", "App", "App.xcodeproj"))) homeWidgets = require("./ios-widgets").setupHomeWidgets(wrap, m => console.log("ios-stage: widgets: " + m)); }
catch (e) { console.log("ios-stage: widgets: couldn't add them to the Xcode project (" + e.message + "). They stay off; the rest of the app is unaffected."); }

// The Focus timer card's fonts (Lexend) in the widget extension (scripts/ios-focus-fonts.js)
try { if (fs.existsSync(path.join(wrap, "ios", "App", "App.xcodeproj"))) require("./ios-focus-fonts").setupFocusFonts(wrap, m => console.log("ios-stage: focus card fonts: " + m)); }
catch (e) { console.log("ios-stage: focus card fonts: couldn't add them to the Xcode project (" + e.message + "). The card uses the system's fonts."); }

// Group voice calls (ios-wrapper/native/Call): the plugin and the Live Activity's model into the App, the card into the widget
// extension (with STUDYBOARD_CALL on it), and the WebRTC Swift package (scripts/ios-call.js)
try { if (fs.existsSync(path.join(wrap, "ios", "App", "App.xcodeproj"))) require("./ios-call").setupCall(wrap, m => console.log("ios-stage: calls: " + m)); }
catch (e) { console.log("ios-stage: calls: couldn't add them to the Xcode project (" + e.message + "). Calls on iPhone then use the web view's own WebRTC (they stop when the app goes to the background)."); }

// Native files for the App alone (Apple Intelligence: scripts/ios-native-app-files.js) put into the Xcode project, so they aren't
// left out because nobody added them by hand
try { if (fs.existsSync(path.join(wrap, "ios", "App", "App.xcodeproj"))) require("./ios-native-app-files").setupAppFiles(wrap, m => console.log("ios-stage: " + m)); }
catch (e) { console.log("ios-stage: couldn't add the App's native files to the Xcode project (" + e.message + ")"); }

// Native parts that only work once their files are in the Xcode project (Xcode doesn't pick files up by itself): say which
// are missing, so a feature isn't silently off (school site sign-in, the Lock Screen timer)
{
  const pbx = path.join(wrap, "ios", "App", "App.xcodeproj", "project.pbxproj");
  try {
    const txt = fs.existsSync(pbx) ? fs.readFileSync(pbx, "utf8") : "";
    const need = [["StudyboardHomeWidgets.swift", "Home Screen and Lock Screen widgets"], ["StudyboardHomeWidgetData.swift", "Home Screen and Lock Screen widgets"], ["StudyboardHomeWidgetsPlugin.swift", "Home Screen and Lock Screen widgets"], ["StudyboardLms.swift", "school site sign-in"], ["StudyboardLmsScripts.swift", "school site sign-in"], ["StudyboardPlugins.swift", "quick capture and the share sheet"], ["SBSiriData.swift", "asking Siri about your work"], ["StudyboardEntities.swift", "asking Siri about your work"], ["StudyboardAskIntents.swift", "asking Siri about your work"], ["StudyboardPlanIntents.swift", "Siri for today's plan, the focus timer and marking tasks done"], ["StudyboardReminders27.swift", "the new Siri on iOS 27 (tasks as reminders)"], ["StudyboardOnDeviceAI.swift", "free AI with no setup (Apple Intelligence on the iPhone)"], ["StudyboardCalendar.swift", "two-way sync with Apple Calendar"], ["StudyboardCallPlugin.swift", "group voice calls that keep going with the screen locked"], ["StudyboardAskAI.swift", "Ask Studyboard, and NEEDED TO BUILD: StudyboardShortcuts.swift uses it"], ["StudyboardAskSearch.swift", "Ask Studyboard searching notes, files and events, and NEEDED TO BUILD: StudyboardAskAI.swift and StudyboardPlugins.swift use it"]]
      .filter(([f]) => txt && !txt.includes(f) && !(homeWidgets.ok && /^StudyboardHomeWidget/.test(f)));
    if (need.length) {
      console.log("ios-stage: NOT IN THE XCODE PROJECT YET (so these are off in the app):");
      for (const [f, what] of need) console.log("  - ios-wrapper/native/" + f + " (" + what + ")");
      console.log("  Add them in Xcode: File > Add Files to \"App\", choose them in ios-wrapper/native, untick \"Copy items if needed\" (reference them in place), tick the App target, Add. Then run npm run ios:stage again.");
    }
  } catch (e) {}
}

// The widget extension shows the Home Screen and Lock Screen widgets only when their files are in the Xcode project
// (StudyboardWidgets.swift lists them under #if STUDYBOARD_HOME_WIDGETS), so a project without them still archives
{
  const pbx = path.join(wrap, "ios", "App", "App.xcodeproj", "project.pbxproj");
  try {
    if (fs.existsSync(pbx)) {
      const txt = fs.readFileSync(pbx, "utf8"), on = homeWidgets.ok || /path = "?StudyboardHomeWidgets\.swift"?;/.test(txt);
      const r = require("./pbx-flag").setSwiftFlag(txt, "StudyboardWidgets", "STUDYBOARD_HOME_WIDGETS", on);
      if (r.changed) { fs.writeFileSync(pbx, r.text); console.log("ios-stage: Home Screen and Lock Screen widgets " + (on ? "on" : "left out (their files aren't in the Xcode project)") + " in the widget extension"); }
    }
  } catch (e) { console.log("ios-stage: couldn't set the widget extension's build flag: " + (e && e.message)); }
}

// The app's name as people see it (Home Screen, permission and sign-in prompts): Studyboard, not Capacitor's starting "App"
{
  const plist = path.join(wrap, "ios", "App", "App", "Info.plist");
  try {
    if (fs.existsSync(plist)) {
      const t = fs.readFileSync(plist, "utf8");
      const u = t.replace(/(<key>CFBundleDisplayName<\/key>\s*<string>)(?:App|\$\(PRODUCT_NAME\))(<\/string>)/, "$1Studyboard$2");
      const v = /<key>CFBundleDisplayName<\/key>/.test(u) ? u : u.replace(/<dict>/, "<dict>\n\t<key>CFBundleDisplayName</key>\n\t<string>Studyboard</string>");
      if (v !== t) { fs.writeFileSync(plist, v); console.log("ios-stage: the app is named Studyboard (was App)"); }
    }
  } catch (e) {}
}

const cli = path.join(wrap, "node_modules", "@capacitor", "cli");
if (fs.existsSync(path.join(wrap, "ios")) && fs.existsSync(cli)) {
  execFileSync(process.platform === "win32" ? "npx.cmd" : "npx", ["cap", "sync", "ios"], {cwd: wrap, stdio: "inherit"});
  // Studyboard's own plugins are connected the same way Capacitor connects its plugins (its plugin list), for each one whose
  // file is in the Xcode project, so they work without depending on the storyboard's class setting
  try {
    const cfg = path.join(wrap, "ios", "App", "App", "capacitor.config.json"), pbx = path.join(wrap, "ios", "App", "App.xcodeproj", "project.pbxproj");
    const txt = fs.existsSync(pbx) ? fs.readFileSync(pbx, "utf8") : "";
    const ours = [["StudyboardFocusActivityPlugin.swift", "StudyboardFocusActivityPlugin"], ["StudyboardCallPlugin.swift", "StudyboardCallPlugin"], ["StudyboardHomeWidgetsPlugin.swift", "StudyboardHomeWidgetsPlugin"], ["StudyboardLms.swift", "StudyboardLmsPlugin"], ["StudyboardPlugins.swift", "StudyboardCaptureTokenPlugin"], ["StudyboardPlugins.swift", "StudyboardSharedQueuePlugin"], ["StudyboardPlugins.swift", "StudyboardSiriDataPlugin"], ["MainViewController.swift", "StudyboardSignInPlugin"], ["MainViewController.swift", "StudyboardStorePlugin"], ["MainViewController.swift", "StudyboardHapticsPlugin"], ["MainViewController.swift", "StudyboardSoundsPlugin"], ["StudyboardOnDeviceAI.swift", "StudyboardOnDeviceAIPlugin"], ["StudyboardFocusGuardPlugin.swift", "StudyboardFocusGuardPlugin"], ["StudyboardNotifActions.swift", "StudyboardNotifActionsPlugin"], ["StudyboardAttest.swift", "StudyboardAttestPlugin"], ["StudyboardCalendar.swift", "StudyboardCalendarPlugin"]]
      .filter(([f]) => txt.includes(f)).map(([, c]) => c);
    if (ours.length && fs.existsSync(cfg)) {
      const j = JSON.parse(fs.readFileSync(cfg, "utf8")); const list = Array.isArray(j.packageClassList) ? j.packageClassList : [];
      const add = ours.filter(c => !list.includes(c));
      if (add.length) { j.packageClassList = list.concat(add); fs.writeFileSync(cfg, JSON.stringify(j, null, "\t") + "\n"); console.log("ios-stage: connected " + add.join(", ")); }
    }
  } catch (e) { console.log("ios-stage: couldn't add Studyboard's plugins to the plugin list: " + e.message); }
  // Haptics (sbHaptic, src/js/01-helpers.js) need @capacitor/haptics' native code built into the app. Being named in the plugin
  // list isn't enough (a build said "connected" here and still had no haptics): the plugin also has to be in the project's native
  // dependencies, the Podfile (CocoaPods) or CapApp-SPM/Package.swift (Swift packages), and installed. Checked, and fixed where it can be
  try { hapticsCheck(); } catch (e) { console.log("ios-stage: couldn't check haptics: " + e.message); }
  // Background App Refresh for the widgets: AppDelegate.swift registers the task at launch (scripts/ios-bgrefresh.js)
  try { require("./ios-bgrefresh").setupBackgroundRefresh(wrap); } catch (e) { console.log("ios-stage: couldn't turn on Background App Refresh: " + e.message); }
  // Apple's cloud model needs an entitlement that only Xcode can add: say so when it's missing (scripts/ios-apple-cloud.js)
  try { require("./ios-apple-cloud").checkProject(wrap); } catch (e) { console.log("ios-stage: couldn't check for Apple's cloud model: " + e.message); }
  console.log("ios-stage: synced into the Xcode project. Open it with: cd ios-wrapper && npx cap open ios");
} else if (fs.existsSync(path.join(wrap, "ios"))) {
  // The Xcode project is there but Capacitor isn't installed beside it: nothing above copied the new app into the project, so a
  // build would ship the old one. Stop here, plainly, instead of carrying on
  console.error("\nios-stage: ✗ the new app was NOT copied into the Xcode project: Capacitor isn't installed in ios-wrapper.\n  Fix: cd ios-wrapper && npm install && cd .. && npm run ios:stage");
  process.exit(1);
} else console.log("ios-stage: no Xcode project yet (ios-wrapper/ios/): see TESTING-MAC-IPHONE.md, iPhone step 2.");


function hapticsCheck(){
  // Studyboard's own haptics plugin (MainViewController.swift) is what makes haptics work whatever happens to @capacitor/haptics
  try {
    const cfg = path.join(wrap, "ios", "App", "App", "capacitor.config.json");
    const list = fs.existsSync(cfg) ? (JSON.parse(fs.readFileSync(cfg, "utf8")).packageClassList || []) : [];
    if (list.includes("StudyboardHapticsPlugin")) console.log("ios-stage: haptics: Studyboard's own haptics plugin is connected (MainViewController.swift)");
    else console.log("ios-stage: HAPTICS: Studyboard's own haptics plugin isn't connected: MainViewController.swift isn't in the Xcode project. Add it (File > Add Files to \"App\", ios-wrapper/native/MainViewController.swift, target App), then npm run ios:stage again.");
  } catch (e) {}
  const app = path.join(wrap, "ios", "App"), ver = m => { try { return String(JSON.parse(fs.readFileSync(path.join(wrap, "node_modules", ...m.split("/"), "package.json"), "utf8")).version || ""); } catch (e) { return ""; } };
  const major = v => v.split(".")[0], hv = ver("@capacitor/haptics"), iv = ver("@capacitor/ios") || ver("@capacitor/core");
  const fixInstall = `cd ios-wrapper && npm i @capacitor/haptics@^${major(iv) || "7"} && cd .. && npm run ios:stage`;
  const say = m => console.log("ios-stage: " + m);
  if (!hv) { say("@capacitor/haptics isn't built in (Studyboard's own plugin covers haptics): @capacitor/haptics isn't installed. Run:\n  " + fixInstall); return; }
  if (iv && major(hv) !== major(iv)) { say(`@capacitor/haptics isn't built in (Studyboard's own plugin covers haptics): @capacitor/haptics ${hv} doesn't match Capacitor ${iv}. Run:\n  ` + fixInstall); return; }
  const podfile = path.join(app, "Podfile"), lock = path.join(app, "Podfile.lock"), spm = path.join(app, "CapApp-SPM", "Package.swift");
  const has = f => fs.existsSync(f) && /CapacitorHaptics/.test(fs.readFileSync(f, "utf8"));
  if (fs.existsSync(podfile)) {
    if (!has(podfile)) { say("@capacitor/haptics isn't built in (Studyboard's own plugin covers haptics): the Podfile doesn't list CapacitorHaptics (Capacitor's sync didn't add it). Run:\n  cd ios-wrapper && npx cap sync ios && cd ..\n  then npm run ios:stage again, and send what it prints if this message stays."); return; }
    if (!has(lock)) {
      say("the haptics pod is listed but not installed: running pod install");
      try { execFileSync("pod", ["install"], {cwd: app, stdio: "inherit"}); } catch (e) { say("pod install didn't finish. Run it yourself and send what it prints:\n  cd ios-wrapper/ios/App && pod install && cd ../../.."); return; }
      if (!has(lock)) { say("@capacitor/haptics isn't built in (Studyboard's own plugin covers haptics): pod install ran but CapacitorHaptics still isn't installed. Send what pod install printed."); return; }
    }
    say(`haptics are built into the app (CapacitorHaptics ${hv}, CocoaPods). Build from the workspace: npm run ios:upload does`);
    return;
  }
  if (fs.existsSync(spm)) {
    if (!has(spm)) { say("@capacitor/haptics isn't built in (Studyboard's own plugin covers haptics): CapApp-SPM/Package.swift doesn't list CapacitorHaptics (Capacitor's sync didn't add it). Run:\n  cd ios-wrapper && npx cap sync ios && cd ..\n  then npm run ios:stage again, and send what it prints if this message stays."); return; }
    say(`haptics are built into the app (CapacitorHaptics ${hv}, Swift packages)`);
    return;
  }
  say("couldn't find the project's Podfile or CapApp-SPM/Package.swift to check haptics");
}
