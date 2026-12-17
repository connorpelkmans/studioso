// node tests/native-call.test.js
// Group voice calls on the phone apps:
//  - ios-wrapper/native-bridge.js section 14: StudyboardNative.call with a stand-in StudyboardCall plugin. It exists only with the
//    plugin, checks everything it passes on (ICE servers, SDP, mids, volumes, the call card's text), checks every event before the
//    page sees it, and never rejects: a failing, throwing or silent plugin gives false / null;
//  - the native files it drives (ios-wrapper/native/Call, android-wrapper/.../call) have the same plugin name and methods;
//  - the settings around them: Info.plist (background audio, the microphone reason, reworded in existing projects), the Android
//    manifest (microphone foreground service), Gradle, ProGuard, plugin registration, and scripts/ios-call.js putting the iPhone files
//    and the WebRTC package into the Xcode project.
"use strict";
const fs = require("fs"), os = require("os"), path = require("path"), vm = require("vm"), assert = require("assert");
const ROOT = path.join(__dirname, "..");
const rd = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
// (values made inside the vm are compared as plain JSON: their arrays and objects come from another realm)
const plain = v => v === undefined ? v : JSON.parse(JSON.stringify(v));
const eq = (a, b, m) => { n++; assert.deepStrictEqual(plain(a), plain(b), m); console.log("ok -", m); };

// native-bridge.js in a vm, as the app loads it, with these plugins. `quick`: the bridge's waiting time runs out at once.
function bridge(platform, plugins, quick){
  const noop = () => {};
  const el = () => ({classList: {add: noop, remove: noop, contains: () => false, toggle: noop}, style: {setProperty: noop}, appendChild: noop, setAttribute: noop});
  // (the bridge's long waits don't hold the test open; with quick they run out in 5 ms)
  const timer = (f, ms) => { const short = quick && ms >= 10000, t = setTimeout(f, short ? 5 : ms); if (!short && ms >= 10000 && t.unref) t.unref(); return t; };
  const win = {
    Capacitor: {isNativePlatform: () => true, getPlatform: () => platform, Plugins: plugins, isPluginAvailable: name => !!plugins[name], registerPlugin: name => plugins[name] || null},
    addEventListener: noop, removeEventListener: noop, dispatchEvent: noop, localStorage: {getItem: () => null, setItem: noop, removeItem: noop},
    location: {href: "https://localhost/", pathname: "/", search: "", hostname: "localhost", protocol: "https:"}, innerHeight: 800, innerWidth: 400, scrollY: 0,
    navigator: {userAgent: "Mozilla/5.0 (iPhone)", maxTouchPoints: 5}, screen: {width: 400, height: 800},
    document: {readyState: "complete", addEventListener: noop, querySelector: () => null, getElementById: () => null, documentElement: el(), body: el(), createElement: el, hidden: false},
    MutationObserver: function () { this.observe = noop; }, getComputedStyle: () => ({}), setTimeout: timer, clearTimeout, URL, URLSearchParams, Promise, Date, JSON, Math, Number, String, Array, Object, isFinite, Event: function () {}
  };
  win.window = win; win.self = win; win.top = win;
  vm.createContext(win);
  vm.runInContext(rd("ios-wrapper/native-bridge.js"), win);
  return win.StudyboardNative;
}

// A stand-in StudyboardCall plugin: answers like the real ones, records what reaches it
function fakePlugin(over){
  const calls = [], listeners = {};
  const rec = (name, answer) => arg => { calls.push({name, arg: arg === undefined ? null : plain(arg)}); return Promise.resolve(typeof answer === "function" ? answer(arg) : answer); };
  const P = {
    available: rec("available", {value: true}),
    open: rec("open", {value: true}),
    addMic: rec("addMic", {value: true}),
    createOffer: rec("createOffer", {type: "offer", sdp: "v=0\r\no=- 1 2 IN IP4 127.0.0.1\r\n"}),
    createAnswer: rec("createAnswer", {type: "answer", sdp: "v=0\r\na=answer\r\n"}),
    setLocal: rec("setLocal", {value: true}),
    setRemote: rec("setRemote", {value: true}),
    micMid: rec("micMid", {mid: "0"}),
    mute: rec("mute", {value: true}),
    volume: rec("volume", {value: true}),
    levels: rec("levels", {me: 0.4, mids: {"1": 0.2, "2": 7, "bad mid!": 0.5, "3": "x"}}),
    notes: rec("notes", {value: true}),
    status: rec("status", {value: true}),
    close: rec("close", {value: true}),
    addListener: (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); return Promise.resolve({remove: () => {}}); }
  };
  Object.assign(P, over || {});
  return {P, calls, fire: (ev, data) => (listeners[ev] || []).forEach(f => f(data)), last: name => calls.filter(c => c.name === name).pop()};
}

const METHODS = ["available", "open", "addMic", "createOffer", "createAnswer", "setLocal", "setRemote", "micMid", "mute", "volume", "levels", "notes", "status", "close"];

(async () => {
  /* ---- the bridge ---- */
  {
    ok(!bridge("ios", {}).call && !bridge("android", {}).call, "without the plugin there is no StudyboardNative.call (the page uses the browser's WebRTC)");
    for (const platform of ["ios", "android"]) {
      const N = bridge(platform, {StudyboardCall: fakePlugin().P});
      ok(N.call && METHODS.concat("onEvent").every(k => typeof N.call[k] === "function"), platform + ": StudyboardNative.call has " + METHODS.join(", ") + " and onEvent");
    }
  }
  {
    const f = fakePlugin(), C = bridge("ios", {StudyboardCall: f.P}).call;
    eq(await C.available(), true, "available() resolves true when the plugin can run calls");
    const ice = [
      {urls: "stun:stun.cloudflare.com:3478"},
      {urls: ["turn:turn.cloudflare.com:3478?transport=udp", "turns:turn.cloudflare.com:443?transport=tcp", "https://evil.example/", "javascript:alert(1)", 5], username: "u", credential: "c"},
      {urls: ["http://x"]}, null, "stun:x", {urls: "turn:a b"},
      {urls: "stun:a"}, {urls: "stun:b"}, {urls: "stun:c"}, {urls: "stun:d"}, {urls: "stun:e"}
    ];
    eq(await C.open({iceServers: ice, title: "   Bio 201 study room " + "x".repeat(200)}), true, "open() resolves true");
    const o = f.last("open").arg;
    eq(o.iceServers[0], {urls: ["stun:stun.cloudflare.com:3478"]}, "a single url becomes a list");
    eq(o.iceServers[1], {urls: ["turn:turn.cloudflare.com:3478?transport=udp", "turns:turn.cloudflare.com:443?transport=tcp"], username: "u", credential: "c"}, "only stun:, turn: and turns: urls reach the plugin, with the TURN username and credential");
    eq(o.iceServers.length, 6, "at most 6 ICE servers (servers with no usable url are dropped first)");
    ok(o.iceServers.every(s => s.urls.every(u => /^(stun|turns?):\S+$/.test(u))), "no other scheme, and no url with a space, ever reaches the plugin");
    ok(o.title.startsWith("Bio 201 study room") && o.title.length === 80, "the title is trimmed and cut to 80 characters");
    await C.open({});
    eq(f.last("open").arg, {iceServers: [], title: ""}, "open() with nothing gives an empty server list and title");
    eq(await C.addMic(), true, "addMic() resolves true");
    eq(await C.createOffer(), {type: "offer", sdp: "v=0\r\no=- 1 2 IN IP4 127.0.0.1\r\n"}, "createOffer() resolves {type: offer, sdp}");
    eq(await C.createAnswer(), {type: "answer", sdp: "v=0\r\na=answer\r\n"}, "createAnswer() resolves {type: answer, sdp}");
    eq(await C.setLocal({type: "offer", sdp: "v=0"}), true, "setLocal() with an offer resolves true");
    eq(f.last("setLocal").arg, {type: "offer", sdp: "v=0"}, "and passes exactly {type, sdp}");
    eq(await C.setRemote({type: "answer", sdp: "v=0", extra: 1}), true, "setRemote() with an answer resolves true");
    eq(f.last("setRemote").arg, {type: "answer", sdp: "v=0"}, "(nothing else is passed on)");
    const before = f.calls.length;
    eq(await C.setRemote({type: "pranswer", sdp: "v=0"}), false, "a description of another type is refused");
    eq(await C.setRemote({type: "offer", sdp: ""}), false, "an empty sdp is refused");
    eq(await C.setLocal({type: "offer", sdp: "v=0" + "a".repeat(200000)}), false, "an sdp of 200 KB or more is refused");
    eq(await C.setLocal(null), false, "no description is refused");
    eq(await C.setLocal({type: "offer", sdp: 5}), false, "an sdp that isn't text is refused");
    eq(f.calls.length, before, "(none of those reached the plugin)");
    eq(await C.micMid(), "0", "micMid() resolves the mic transceiver's mid");
    eq(await C.mute(1), true, "mute() resolves true");
    eq(f.last("mute").arg, {on: true}, "mute(on) passes a boolean");
    await C.mute(); eq(f.last("mute").arg, {on: false}, "mute() with nothing unmutes");
    eq(await C.volume({mid: "1", v: 0.5}), true, "volume() resolves true");
    eq(f.last("volume").arg, {mid: "1", v: 0.5}, "and passes the mid and volume");
    await C.volume({mid: "2", v: 5}); eq(f.last("volume").arg.v, 1, "a volume over 1 is 1");
    await C.volume({mid: "2", v: -3}); eq(f.last("volume").arg.v, 0, "a volume under 0 is 0");
    const vBefore = f.calls.length;
    eq(await C.volume({mid: "a b", v: 1}), false, "a mid with a space is refused");
    eq(await C.volume({mid: "x".repeat(17), v: 1}), false, "a mid over 16 characters is refused");
    eq(await C.volume({mid: "1", v: "loud"}), false, "a volume that isn't a number is refused");
    eq(await C.volume({mid: "1"}), false, "no volume is refused");
    eq(await C.volume(), false, "nothing is refused");
    eq(f.calls.length, vBefore, "(none of those reached the plugin)");
    eq(await C.levels(), {me: 0.4, mids: {"1": 0.2, "2": 1, "3": 0}}, "levels(): each level 0..1, only well-formed mids, nonsense as 0");
    eq(await C.notes(true), true, "notes(true) resolves true");
    eq(f.last("notes").arg, {on: true}, "notes(on) passes a boolean");
    eq(await C.status({title: "  Bio 201  ", sub: "Study room", muted: 1, talking: " Sam ".repeat(40), count: 9999}), true, "status() resolves true");
    const st = f.last("status").arg;
    eq([st.title, st.sub, st.muted, st.count], ["Bio 201", "Study room", true, 500], "status(): trimmed text, muted as a boolean, the count at most 500");
    ok(st.talking.length <= 80 && st.talking === st.talking.trim(), "who's talking is trimmed and at most 80 characters");
    await C.status({count: -4}); eq(f.last("status").arg.count, 0, "a count under 0 is 0");
    await C.status({count: "many"}); eq(f.last("status").arg, {title: "", sub: "", muted: false, talking: "", count: 0}, "status() with nonsense gives empty text and 0");
    eq(await C.close(), true, "close() resolves true");

    // events
    const seen = [];
    C.onEvent(e => seen.push(e));
    C.onEvent(() => { throw new Error("a page handler that throws"); });
    C.onEvent("not a function");
    const b64 = Buffer.from("not really audio").toString("base64");
    const events = [
      {type: "state", state: "connected"}, {type: "state", state: "weird"},
      {type: "action", action: "mute"}, {type: "action", action: "leave"}, {type: "action", action: "delete-account"},
      {type: "chunk", b64, mime: "audio/mp4", at: 1765900000000, ms: 23456.4},
      {type: "chunk", b64: "<script>", mime: "audio/mp4", at: 1, ms: 1},
      {type: "chunk", b64, mime: "text/html", at: 1, ms: 1},
      {type: "chunk", b64, mime: "audio/mp4", at: 0, ms: 1},
      {type: "chunk", b64, mime: "audio/mp4", at: 1, ms: 0},
      {type: "interrupted", extra: "x"}, {type: "resumed"}, {type: "other"}, null, "state"
    ];
    events.forEach(e => f.fire("event", e));
    eq(seen, [
      {type: "state", state: "connected"},
      {type: "action", action: "mute"}, {type: "action", action: "leave"},
      {type: "chunk", b64, mime: "audio/mp4", at: 1765900000000, ms: 23456},
      {type: "interrupted"}, {type: "resumed"}
    ], "onEvent() passes on only well-formed state, action, chunk, interrupted and resumed events, and only their own fields");
  }
  {
    // a plugin that fails in every way: rejects, throws, answers nonsense, or never answers
    const reject = () => Promise.reject(new Error("no"));
    const C = bridge("android", {StudyboardCall: fakePlugin(Object.fromEntries(METHODS.map(m => [m, reject]))).P}).call;
    for (const m of METHODS) {
      const arg = m === "setLocal" || m === "setRemote" ? {type: "offer", sdp: "v=0"} : m === "volume" ? {mid: "1", v: 1} : true;
      const r = await C[m](arg);
      ok(r === false || r === null, m + "() resolves " + r + " when the plugin rejects");
    }
    const T = bridge("ios", {StudyboardCall: fakePlugin({open: () => { throw new Error("sync throw"); }, createOffer: () => Promise.resolve({type: "answer", sdp: "v=0"}),
      micMid: () => Promise.resolve({mid: "<b>"}), levels: () => Promise.resolve(null), available: () => Promise.resolve({value: "yes"})}).P}).call;
    eq(await T.open({iceServers: []}), false, "a plugin that throws makes open() resolve false");
    eq(await T.createOffer(), null, "an offer of the wrong type resolves null");
    eq(await T.micMid(), null, "a malformed mid resolves null");
    eq(await T.levels(), null, "no levels resolves null");
    eq(await T.available(), false, "only a true value counts as available");
    const never = () => new Promise(() => {});
    const S = bridge("ios", {StudyboardCall: fakePlugin({createOffer: never, close: never, open: never}).P}, true).call;
    eq(await S.createOffer(), null, "a plugin that never answers: createOffer() resolves null in the end");
    eq(await S.close(), false, "and close() resolves false");
    eq(await S.open({}), false, "and open() resolves false");
    const missing = bridge("ios", {StudyboardCall: {addListener: () => {}}}).call;
    eq(await missing.levels(), null, "a method the plugin lacks resolves null");
    eq(await missing.mute(true), false, "or false");
  }

  /* ---- the native files ---- */
  const sw = rd("ios-wrapper/native/Call/StudyboardCallPlugin.swift"), kt = rd("android-wrapper/app/src/main/java/com/studyboardapp/studyboard/call/StudyboardCallPlugin.kt");
  {
    ok(sw.includes('jsName = "StudyboardCall"') && sw.includes('@objc(StudyboardCallPlugin)'), "the iPhone plugin is StudyboardCall (class StudyboardCallPlugin)");
    ok(kt.includes('@CapacitorPlugin(\n    name = "StudyboardCall"') || /@CapacitorPlugin\(\s*name = "StudyboardCall"/.test(kt), "the Android plugin is StudyboardCall too");
    for (const m of METHODS) {
      ok(sw.includes(`CAPPluginMethod(name: "${m}"`) && new RegExp("@objc func " + m + "\\(").test(sw), "iPhone: " + m + " is a plugin method");
      ok(new RegExp("@PluginMethod\\s+fun " + m + "\\(").test(kt), "Android: " + m + " is a plugin method");
    }
    ok(/notifyListeners\("event"/.test(sw) && /notifyListeners\("event"/.test(kt), "both send their events as \"event\", which the bridge listens for");
    for (const f of ["Call/StudyboardCallPlugin.swift", "Call/StudyboardCallAttributes.swift", "Call/StudyboardCallWidget.swift"]) ok(/^\/\/ UNTESTED/.test(rd("ios-wrapper/native/" + f)), f + " says it is untested");
    const ktDir = path.join(ROOT, "android-wrapper/app/src/main/java/com/studyboardapp/studyboard/call");
    for (const f of fs.readdirSync(ktDir)) ok(/^\/\/ UNTESTED on a device/.test(fs.readFileSync(path.join(ktDir, f), "utf8")), "call/" + f + " says it is untested on a device");
    ok(/canImport\(WebRTC\)/.test(sw), "the iPhone plugin builds without the WebRTC package (available() is false then)");
    ok(/\.playAndRecord/.test(sw) && /\.voiceChat/.test(sw) && /allowBluetooth\b/.test(sw) && /allowBluetoothA2DP/.test(sw) && /defaultToSpeaker/.test(sw), "iPhone audio: playAndRecord, voiceChat, Bluetooth and AirPods, loudspeaker");
    ok(/interruptionNotification/.test(sw), "iPhone: phone calls and other interruptions are heard");
    ok(!/CallKit/.test(sw.replace(/No CallKit[^\n]*/, "")) && !/import CallKit/.test(sw), "no CallKit");
    const eng = fs.readFileSync(path.join(ktDir, "CallEngine.kt"), "utf8"), svc = fs.readFileSync(path.join(ktDir, "CallService.kt"), "utf8"), note = fs.readFileSync(path.join(ktDir, "CallNotification.kt"), "utf8");
    ok(/MODE_IN_COMMUNICATION/.test(eng) && /AUDIOFOCUS_LOSS_TRANSIENT/.test(eng) && /setSamplesReadyCallback/.test(eng), "Android: communication mode, audio focus, and call notes from WebRTC's own mic samples");
    ok(/FOREGROUND_SERVICE_TYPE_MICROPHONE/.test(svc), "Android: the service is a microphone foreground service");
    ok(/CallStyle\.forOngoingCall/.test(note) && /OngoingActivity/.test(note) && /"mute"/.test(note) && /"leave"/.test(note), "Android: a CallStyle notification with Mute and Leave, and a Wear OS ongoing activity");
    const attrs = rd("ios-wrapper/native/Call/StudyboardCallAttributes.swift"), widget = rd("ios-wrapper/native/Call/StudyboardCallWidget.swift");
    ok(/LiveActivityIntent/.test(attrs) && /"mute", "unmute", "leave"/.test(attrs) && /sbCallAction/.test(attrs) && /SBCallLive\.changed/.test(sw), "iPhone: Mute / Unmute / Leave are a Live Activity App Intent the plugin hears");
    ok(/struct StudyboardCallLiveActivity: Widget/.test(widget) && /DynamicIsland/.test(widget), "iPhone: the call's Live Activity has a Lock Screen card and a Dynamic Island");
    const bundle = rd("ios-wrapper/native/FocusActivity/StudyboardWidgets.swift");
    ok((bundle.match(/#if STUDYBOARD_CALL\n\s*StudyboardCallLiveActivity\(\)\n\s*#endif/g) || []).length === 2, "both widget bundles list the call's Live Activity under STUDYBOARD_CALL");
    ok(/"StudyboardCallPlugin"/.test(rd("ios-wrapper/native/MainViewController.swift")), "MainViewController registers StudyboardCallPlugin");
  }

  /* ---- settings around them ---- */
  {
    const plist = rd("ios-wrapper/Info.plist.additions.plist");
    const modes = /<key>UIBackgroundModes<\/key>\s*<array>([\s\S]*?)<\/array>/.exec(plist)[1];
    ok(/<string>audio<\/string>/.test(modes) && /<string>remote-notification<\/string>/.test(modes), "UIBackgroundModes has audio, and keeps remote-notification");
    ok(/<key>NSMicrophoneUsageDescription<\/key>\s*<string>Studyboard uses the microphone while you record a lecture or talk in a group call\.<\/string>/.test(plist), "the microphone reason names group calls");
    const {mergePlist, rewordPlist} = require("../scripts/plist-merge");
    const head = '<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0">\n<dict>\n';
    const old = head + "\t<key>NSMicrophoneUsageDescription</key>\n\t<string>Studyboard uses the microphone only while you record a lecture, so you can turn the class into notes.</string>\n\t<key>UIBackgroundModes</key>\n\t<array>\n\t\t<string>remote-notification</string>\n\t</array>\n</dict>\n</plist>\n";
    const merged = mergePlist(old, plist), re = rewordPlist(merged.text, plist);
    ok(/<string>audio<\/string>/.test(re.text), "an existing Info.plist gets audio added to its background modes");
    ok(re.changed.includes("NSMicrophoneUsageDescription") && re.text.includes("while you record a lecture or talk in a group call.") && !re.text.includes("only while you record"), "an existing Info.plist with the old microphone reason gets the new one");
    ok(rewordPlist(re.text, plist).changed.length === 0, "and a second run changes nothing");
    const custom = old.replace("Studyboard uses the microphone only while you record a lecture, so you can turn the class into notes.", "Our own wording.");
    ok(rewordPlist(custom, plist).text === custom, "wording changed by hand is left alone");
    const stage = rd("scripts/ios-stage.js");
    ok(/\["StudyboardCallPlugin\.swift", "StudyboardCallPlugin"\]/.test(stage), "ios:stage adds StudyboardCallPlugin to Capacitor's plugin list");
    ok(/require\("\.\/ios-call"\)\.setupCall/.test(stage) && /rewordPlist/.test(stage), "ios:stage puts the call files into the Xcode project and rewords the Info.plist");
    ok(/WIDGET_ONLY = \[[^\]]*"StudyboardCallWidget\.swift"/.test(stage) && /WIDGET_BOTH = \[[^\]]*"StudyboardCallAttributes\.swift"/.test(stage), "ios:stage keeps the widget's call files in the widget's folder");

    const man = rd("android-wrapper/app/src/main/AndroidManifest.additions.xml");
    ok(man.includes('<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />') && man.includes('<uses-permission android:name="android.permission.FOREGROUND_SERVICE_MICROPHONE" />') && man.includes("android.permission.RECORD_AUDIO"), "the manifest asks for FOREGROUND_SERVICE, FOREGROUND_SERVICE_MICROPHONE (and RECORD_AUDIO)");
    const block = /<!-- BEGIN sb-native[\s\S]*?<!-- END sb-native -->/.exec(man)[0];
    ok(/<service android:name="\.call\.CallService" android:exported="false" android:foregroundServiceType="microphone" \/>/.test(block), "the call's service is declared in the merged block: not exported, type microphone");
    ok(/<receiver android:name="\.call\.CallActionReceiver" android:exported="false" \/>/.test(block), "the notification's Mute / Leave receiver is not exported");
    const build = rd("scripts/android-build.js");
    ok(build.includes("import ${PKG}.call.StudyboardCallPlugin") && build.includes("registerPlugin(StudyboardCallPlugin::class.java)"), "android:build registers StudyboardCallPlugin in MainActivity");
    ok(/io\.github\.webrtc-sdk:android:\d+\.\d+\.\d+/.test(build) && /io\.github\.webrtc-sdk:android:\d+\.\d+\.\d+/.test(rd("android-wrapper/build.gradle.additions.txt")), "WebRTC (io.github.webrtc-sdk:android) is in the Gradle dependencies");
    const ver = s => /io\.github\.webrtc-sdk:android:([\d.]+)/.exec(s)[1];
    ok(ver(build) === ver(rd("android-wrapper/build.gradle.additions.txt")), "the same WebRTC version in both");
    ok(/-keep class org\.webrtc\.\*\* \{ \*; \}/.test(rd("android-wrapper/proguard-rules.additions.pro")) && /call\.StudyboardCallPlugin/.test(rd("android-wrapper/proguard-rules.additions.pro")), "ProGuard keeps WebRTC and the call plugin");
    const strings = rd("android-wrapper/app/src/main/res/values/strings.xml");
    ok(/name="sbn_call_channel"/.test(strings) && /name="sbn_call_channel_desc"/.test(strings), "the call's notification channel has its strings");
    for (const d of ["ic_sbw_mic", "ic_sbw_mic_off", "ic_sbw_call_end"]) ok(fs.existsSync(path.join(ROOT, "android-wrapper/app/src/main/res/drawable", d + ".xml")), "drawable " + d + " exists");
    const ri = rd("ios-wrapper/README-IOS.md"), ra = rd("android-wrapper/README-ANDROID.md");
    ok(/Group calls/.test(ri) && /stasel\/WebRTC/.test(ri) && /159\.0\.0/.test(ri), "README-IOS.md has Group calls, with the WebRTC package and version");
    ok(/Group calls/.test(ra) && /Play Console/.test(ra) && /foreground/i.test(ra), "README-ANDROID.md has Group calls, with the Play Console foreground-service declaration");
  }

  /* ---- scripts/ios-call.js on Capacitor's own Xcode project ---- */
  {
    const xcode = require("xcode");
    const {setupCall, WEBRTC_VERSION} = require("../scripts/ios-call");
    ok(rd("ios-wrapper/README-IOS.md").includes(WEBRTC_VERSION), "README-IOS.md names the same WebRTC version ios-call.js adds");
    const unq = s => String(s || "").replace(/^"|"$/g, "");
    const quiet = () => {};
    const makeWrap = kind => {
      const wrap = fs.mkdtempSync(path.join(os.tmpdir(), "sbcall-")), app = path.join(wrap, "ios", "App");
      fs.mkdirSync(path.join(app, "App.xcodeproj"), {recursive: true}); fs.mkdirSync(path.join(app, "App"), {recursive: true});
      fs.cpSync(path.join(ROOT, "ios-wrapper", "native"), path.join(wrap, "native"), {recursive: true});
      const pbx = path.join(app, "App.xcodeproj", "project.pbxproj");
      fs.copyFileSync(path.join(__dirname, "fixtures", "capacitor-ios-app.pbxproj"), pbx);
      if (kind === "none") return wrap;
      const p = xcode.project(pbx); p.parseSync();
      const t = p.addTarget("StudyboardWidgetsExtension", "app_extension", "StudyboardWidgets");
      p.addBuildPhase([], "PBXSourcesBuildPhase", "Sources", t.uuid);
      fs.mkdirSync(path.join(app, "StudyboardWidgets"), {recursive: true});
      fs.copyFileSync(path.join(ROOT, "ios-wrapper", "native", "FocusActivity", "StudyboardWidgets.swift"), path.join(app, "StudyboardWidgets", "StudyboardWidgets.swift"));
      if (kind === "classic") {
        const g = p.addPbxGroup([], "StudyboardWidgets", "StudyboardWidgets");
        const objs = p.hash.project.objects;
        p.addToPbxGroup(g.uuid, Object.keys(objs.PBXGroup).find(k => !/_comment/.test(k) && !objs.PBXGroup[k].name && !objs.PBXGroup[k].path));
        p.addSourceFile("StudyboardWidgets.swift", {target: t.uuid}, g.uuid);
      }
      // Xcode writes a build configuration's name after its settings (the xcode package writes it first)
      let txt = p.writeSync().replace(/(\n\t\t\t)(name = \w+;)(\n\t\t\tisa = XCBuildConfiguration;\n\t\t\tbuildSettings = \{[\s\S]*?\n\t\t\t\};)/g, "$3$1$2");
      if (kind === "sync") {
        // a synchronised folder the extension points at (a recent Xcode: the folder is the file list), as in tests/ios-widgets.test.js
        const G = "A1B2C3D4E5F6A7B8C9D0E1F2";
        txt = txt.replace("/* Begin PBXFrameworksBuildPhase section */", `/* Begin PBXFileSystemSynchronizedRootGroup section */\n\t\t${G} /* StudyboardWidgets */ = {isa = PBXFileSystemSynchronizedRootGroup; path = StudyboardWidgets; sourceTree = "<group>"; };\n/* End PBXFileSystemSynchronizedRootGroup section */\n\n/* Begin PBXFrameworksBuildPhase section */`);
        const at = txt.indexOf(t.uuid + " /*"), isa = txt.indexOf("isa = PBXNativeTarget;", at) + "isa = PBXNativeTarget;".length;
        txt = txt.slice(0, isa) + `\n\t\t\tfileSystemSynchronizedGroups = (\n\t\t\t\t${G} /* StudyboardWidgets */,\n\t\t\t);` + txt.slice(isa);
      }
      fs.writeFileSync(pbx, txt);
      return wrap;
    };
    const look = wrap => {
      const txt = fs.readFileSync(path.join(wrap, "ios", "App", "App.xcodeproj", "project.pbxproj"), "utf8");
      const p = xcode.project(path.join(wrap, "ios", "App", "App.xcodeproj", "project.pbxproj")); p.parseSync();
      const o = p.hash.project.objects, files = {};
      Object.entries(o.PBXNativeTarget).filter(([k]) => !/_comment/.test(k)).forEach(([, t]) => {
        (t.buildPhases || []).map(b => o.PBXSourcesBuildPhase && o.PBXSourcesBuildPhase[b.value]).filter(Boolean).forEach(ph => (ph.files || []).forEach(f => {
          const bf = o.PBXBuildFile[f.value], ref = bf && o.PBXFileReference[bf.fileRef]; if (!ref) return;
          const name = path.basename(unq(ref.path)); (files[name] = files[name] || []).push(unq(t.name));
        }));
      });
      const app = Object.values(o.PBXNativeTarget).find(t => t && unq(t.name) === "App");
      const deps = (app.packageProductDependencies || []).map(d => o.XCSwiftPackageProductDependency[d.value]).filter(Boolean).map(d => unq(d.productName));
      const pkgs = Object.entries(o.XCRemoteSwiftPackageReference || {}).filter(([k]) => !/_comment/.test(k)).map(([, v]) => v);
      const fw = app.buildPhases.map(b => o.PBXFrameworksBuildPhase && o.PBXFrameworksBuildPhase[b.value]).find(Boolean);
      const linked = (fw.files || []).map(f => o.PBXBuildFile[f.value]).filter(b => b && b.productRef && o.XCSwiftPackageProductDependency[b.productRef] && unq(o.XCSwiftPackageProductDependency[b.productRef].productName) === "WebRTC").length;
      // whether each target's build configurations have STUDYBOARD_CALL
      const flags = {};
      Object.entries(o.PBXNativeTarget).filter(([k]) => !/_comment/.test(k)).forEach(([, t]) => {
        flags[unq(t.name)] = (o.XCConfigurationList[t.buildConfigurationList].buildConfigurations || []).map(c => /STUDYBOARD_CALL/.test(JSON.stringify(o.XCBuildConfiguration[c.value].buildSettings)));
      });
      return {txt, files, deps, pkgs, linked, flags};
    };
    {
      const wrap = makeWrap("classic"), r = setupCall(wrap, quiet), m = look(wrap);
      ok(r.ok && r.widget, "with a widget extension: the call files and the Lock Screen card are set up");
      eq(m.files["StudyboardCallPlugin.swift"], ["App"], "StudyboardCallPlugin.swift is built by the App only");
      eq((m.files["StudyboardCallAttributes.swift"] || []).sort(), ["App", "StudyboardWidgetsExtension"], "StudyboardCallAttributes.swift by both the App and the widget extension");
      eq(m.files["StudyboardCallWidget.swift"], ["StudyboardWidgetsExtension"], "StudyboardCallWidget.swift by the widget extension only");
      ok(m.pkgs.length === 1 && /stasel\/WebRTC/.test(unq(m.pkgs[0].repositoryURL)) && m.pkgs[0].requirement.kind === "exactVersion" && m.pkgs[0].requirement.version === WEBRTC_VERSION, "the WebRTC Swift package, exact version " + WEBRTC_VERSION);
      ok(m.deps.includes("WebRTC") && m.deps.includes("CapApp-SPM") && m.linked === 1, "WebRTC is a package product of the App and linked once, next to Capacitor's own");
      eq(m.flags.StudyboardWidgetsExtension, [true, true], "STUDYBOARD_CALL is on in the widget extension's Debug and Release");
      eq(m.flags.App, [false, false], "and not in the App's");
      const app = path.join(wrap, "ios", "App");
      ok(fs.existsSync(path.join(app, "App", "StudyboardCallPlugin.swift")) && fs.existsSync(path.join(app, "StudyboardWidgets", "StudyboardCallWidget.swift")) && fs.existsSync(path.join(app, "StudyboardWidgets", "StudyboardCallAttributes.swift")), "the files are copied into the project's folders");
      const before = m.txt, again = setupCall(wrap, quiet);
      ok(again.ok && again.changed.length === 0 && look(wrap).txt === before, "a second run changes nothing");
      fs.rmSync(wrap, {recursive: true, force: true});
    }
    {
      const wrap = makeWrap("sync"), r = setupCall(wrap, quiet), m = look(wrap), app = path.join(wrap, "ios", "App");
      ok(r.ok && r.sync && r.widget, "a synchronised widget folder (recent Xcode): set up");
      ok(fs.existsSync(path.join(app, "StudyboardWidgets", "StudyboardCallWidget.swift")) && fs.existsSync(path.join(app, "StudyboardWidgets", "StudyboardCallAttributes.swift")) && !fs.existsSync(path.join(app, "StudyboardWidgets", "StudyboardCallPlugin.swift")), "the widget's two files are put in its folder (which makes them the extension's), the plugin isn't");
      eq([m.files["StudyboardCallPlugin.swift"], m.files["StudyboardCallAttributes.swift"], m.files["StudyboardCallWidget.swift"]], [["App"], ["App"], undefined], "nothing is listed for the extension a second time; the App builds the plugin and the shared model");
      const p = xcode.project(path.join(app, "App.xcodeproj", "project.pbxproj")); p.parseSync();
      const ref = Object.values(p.hash.project.objects.PBXFileReference).find(x => x && x.path && /StudyboardCallAttributes/.test(x.path));
      ok(ref && unq(ref.path) === "../StudyboardWidgets/StudyboardCallAttributes.swift", "the App's model is the same file as the widget's");
      eq(m.flags.StudyboardWidgetsExtension, [true, true], "STUDYBOARD_CALL is on in the extension");
      ok(setupCall(wrap, quiet).changed.length === 0, "a second run changes nothing");
      fs.rmSync(wrap, {recursive: true, force: true});
    }
    {
      const wrap = makeWrap("none"), r = setupCall(wrap, quiet), m = look(wrap);
      ok(r.ok && !r.widget, "without a widget extension: calls are still set up, with no Lock Screen card");
      eq([m.files["StudyboardCallPlugin.swift"], m.files["StudyboardCallAttributes.swift"], m.files["StudyboardCallWidget.swift"]], [["App"], ["App"], undefined], "the plugin and the model are in the App, the card nowhere");
      ok(m.deps.includes("WebRTC") && m.linked === 1, "and WebRTC is still added");
      fs.rmSync(wrap, {recursive: true, force: true});
    }
  }
  console.log("native-call.test: " + n + " checks passed");
})().catch(e => { console.error(e); process.exit(1); });
