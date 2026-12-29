/* Studyboard iOS + Android wrappers: the small piece of native glue that goes with the web build inside Capacitor.
   Load it BEFORE the page's own script (README-IOS.md section 2 shows the one line to add to the staged index.html). It does nothing outside
   the Capacitor app (every function checks window.Capacitor first), so it is also safe to leave in other builds.

   What it does, and no more:
   1. window.StudyboardAuthStorage: keeps the Supabase sign-in session in the iOS Keychain / Android Keystore-backed storage instead of localStorage.
      (index.html uses it automatically when it exists: see authStorage() there.)
   2. Links: https, http and mailto links open in the in-app Safari sheet (Capacitor Browser). Nothing else is ever opened, and payment
      pages are never opened from the store apps (App Store rule 3.1.1, Google Play payments policy: Pro is bought with in-app purchase).
   3. Deep links: universal links and studyboard:// links are passed to the page as ?deck= / ?group= / ?task= on the app's own address.
   4. Push (APNs on iOS, FCM on Android): registers only when the page asks (window.StudyboardNative.enablePush()) and resolves
      {platform, kind, token} for the page to store server-side. StudyboardNative.pushAvailable says whether push is set up in this build.
   5. Quick capture and Ask Siri (UNTESTED: written without a device or compiler): StudyboardNative.siriData.save(snapshot) / clear() keep the on-device copy
      Siri answers questions from (src/js/96-siri.js, ios-wrapper/native/StudyboardAskIntents.swift). window.StudyboardNative.saveCaptureToken(token, supabaseUrl) / clearCaptureToken()
      store the capture token where Siri / App Intents / the share extension / the Android share target can read it (see VOICE-CAPTURE-NATIVE.md), and the
      shared queue (items saved by the share extension or by a Siri fallback) is drained into window.SBCAPTURE.ingest(item) at start and on every resume.
   6. Purchases: Buy / Restore / Manage from the Pro sheet go to Apple In-App Purchase / Google Play Billing through RevenueCat (section 6
      below); StudyboardNative.purchasesAvailable is false when no RevenueCat key is set for the platform (the page should hide Buy then). The page asks with
      cancelable window events (studyboard:plan-checkout, studyboard:plan-restore, studyboard:plan-manage) and this file answers with
      studyboard:purchase-result. The contract is written out in README-IOS.md ("Purchase bridge contract").

   7. Focus timer Live Activity (iPhone, UNTESTED): StudyboardNative.focusActivity.show(state) / end() put the running Focus timer in the Dynamic Island
      and on the Lock Screen through the local plugin StudyboardFocusActivity (ios-wrapper/native/FocusActivity). show() resolves true when it is showing,
      so the page can take the timer out of its own header. On Android the same calls draw an ongoing notification with a countdown, Pause and
      Stop (show() resolves false there). Missing when the plugin isn't in the build.
   6b. Home Screen widgets on iPhone, iPad and Android: StudyboardNative.homeWidgets (save/drain/ack/clear), the same on both.
   12. Block distracting apps during Focus: StudyboardNative.focusGuard (Android Do Not Disturb, iPhone Screen Time), only when the plugin exists.
   13. Mark Done / Snooze 1 Hour on reminders: StudyboardNative.notifActions (drain/ack), drained by src/js/71-native-actions.js.
   14. Group voice calls: StudyboardNative.call, a native stand-in for RTCPeerConnection that keeps the call's sound going with the screen
       locked (src/js/98-calls.js), only when the plugin exists.

   Needs these Capacitor plugins installed (README-IOS.md section 2, README-ANDROID.md section 2): @capacitor/app, @capacitor/browser, @capacitor/push-notifications, @capacitor/filesystem + @capacitor/share (saveBlob in src/js/01-pwa.js),
   capacitor-secure-storage-plugin, @revenuecat/purchases-capacitor (section 6), @capacitor/screen-orientation (section 8), @capacitor/keyboard (section 9), plus the two local plugins in ios-wrapper/native (StudyboardCaptureToken, StudyboardSharedQueue) for section 5. */
(function () {
  "use strict";
  var C = window.Capacitor;
  if (!C || typeof C.isNativePlatform !== "function" || !C.isNativePlatform()) return;
  var P = C.Plugins || {};

  /* 0. The app never zooms as a whole (iOS would zoom in on a focused text box and stay there); boards zoom inside the page */
  var noZoom = function () { try { var vp = document.querySelector('meta[name="viewport"]'); if (vp) vp.content = "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"; } catch (e) {} };
  noZoom(); document.addEventListener("DOMContentLoaded", noZoom);   // this file loads at the top of <head>, before the tag exists

  /* 1. Keychain-backed storage for the Supabase session */
  var S = P.SecureStoragePlugin;
  if (S) {
    var key = function (k) { return "studyboard." + String(k).replace(/[^\w.-]/g, "_").slice(0, 80); };
    window.StudyboardAuthStorage = {
      getItem: function (k) {
        return S.get({ key: key(k) }).then(function (r) { return r && typeof r.value === "string" ? r.value : null; }, function () {
          try {
            var old = window.localStorage.getItem(k);
            if (old == null) return null;
            return S.set({ key: key(k), value: old }).then(function () { window.localStorage.removeItem(k); return old; }, function () { return old; });
          } catch (e) { return null; }
        });
      },
      setItem: function (k, v) { return S.set({ key: key(k), value: String(v) }).then(function () { try { window.localStorage.removeItem(k); } catch (e) {} }); },
      removeItem: function (k) { try { window.localStorage.removeItem(k); } catch (e) {} return S.remove({ key: key(k) }).catch(function () {}); }
    };
  }
  var SECRET_NAME = /^[\w.-]{1,64}$/;
  window.StudyboardSecrets = {
    available: function () { return Promise.resolve(!!S); },
    get: function (name) {
      if (!S || typeof name !== "string" || !SECRET_NAME.test(name)) return Promise.resolve(null);
      return Promise.resolve().then(function () { return S.get({ key: "studyboard.secret." + name }); })
        .then(function (r) { return r && typeof r.value === "string" ? r.value : null; }, function () { return null; });
    },
    set: function (name, value) {
      if (!S || typeof name !== "string" || !SECRET_NAME.test(name) || typeof value !== "string" || value.length > 20000) return Promise.resolve(false);
      return Promise.resolve().then(function () { return S.set({ key: "studyboard.secret." + name, value: value }); })
        .then(function () { return true; }, function () { return false; });
    },
    remove: function (name) {
      if (!S || typeof name !== "string" || !SECRET_NAME.test(name)) return Promise.resolve();
      return Promise.resolve().then(function () { return S.remove({ key: "studyboard.secret." + name }); }).then(function () {}, function () {});
    }
  };

  /* 2. Links */
  // payment pages stay closed in the store apps, except for United States App Store accounts (section 6, extBuy)
  var extBuy = false;
  var BLOCKED = /(^|\.)(stripe\.com|paypal\.com|paypal\.me|paddle\.com|lemonsqueezy\.com|gumroad\.com|ko-fi\.com|buymeacoffee\.com|patreon\.com)$/i;
  function safeLink(raw) {
    try {
      var u = new URL(String(raw), window.location.href);
      if (u.protocol === "mailto:") return u.href;
      if ((u.protocol !== "https:" && u.protocol !== "http:") || u.username || u.password || (BLOCKED.test(u.hostname) && !extBuy)) return null;
      return u.href;
    } catch (e) { return null; }
  }
  function openExternal(raw) {
    var href = safeLink(raw);
    if (!href) return false;
    if (/^mailto:/i.test(href)) { window.location.href = href; return true; }
    if (P.Browser) { P.Browser.open({ url: href }).catch(function () {}); return true; }
    return false;
  }
  window.open = function (url) { openExternal(url); return null; };
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a) return;
    var href = a.getAttribute("href") || "";
    if (/^(#|\/|\.|capacitor:)/.test(href) && a.target !== "_blank") return;
    if (/^(https?:|mailto:)/i.test(href) || a.target === "_blank") { e.preventDefault(); openExternal(a.href); }
  }, true);

  /* 3. Deep links */
  // once the page is running (window.SBOPEN, src/js/70-widgets.js) links open in place, so nothing unsaved is lost; on a cold start the page reads the query
  function openInApp(q) {
    if (!String(q)) return;
    try { if (typeof window.SBOPEN === "function" && window.SBOPEN(q)) return; } catch (e) { }
    window.location.href = window.location.pathname + "?" + q.toString();
  }
  if (P.App) {
    P.App.addListener("appUrlOpen", function (ev) {
      try {
        var u = new URL(ev.url), q = new URLSearchParams();
        // the end of Sign in with Google / Apple in the browser tab (section 11)
        if (u.protocol === "studyboard:" && u.hostname === "auth-callback") { if (authBack) authBack(String(ev.url)); return; }
        // "Back to Studyboard" from Safari after signing in to a school there: the sign-in screen picks it up if it's open; otherwise
        // the school sites sync now (the new sign-in is put in place first, StudyboardLms.swift)
        if (u.protocol === "studyboard:" && u.hostname === "school-signed-in") { setTimeout(function () { try { if (window.__sbSchoolSync) window.__sbSchoolSync(); } catch (e) { } }, 800); return; }
        if (u.protocol === "studyboard:" && (u.hostname === "add" || u.hostname === "capture")) {
          var tries = 0, raw = String(ev.url);
          (function route() {
            if (window.SBCAPTURE && typeof window.SBCAPTURE.handleUrl === "function") window.SBCAPTURE.handleUrl(raw);
            else if (++tries < 20) setTimeout(route, 500);
          })();
          return;
        }
        ["deck", "group", "task"].forEach(function (n) {
          var v = u.searchParams.get(n);
          if (v && /^[\w.:-]{1,200}$/.test(v)) q.set(n, v);
        });
        if (u.protocol === "studyboard:" && u.hostname === "action") {
          var a = u.pathname.replace(/^\/+|\/+$/g, "");
          if (["quickadd", "today", "focus", "search", "flashcards", "settings"].indexOf(a) >= 0) q.set("action", a);
        }
        openInApp(q);
      } catch (e) { }
    });
    // Android's Back button closes an open sheet, then goes back a page, then to the Board; only from the Board does it leave the app
    P.App.addListener("backButton", function () {
      try { if (window.SBBACK && window.SBBACK.handle()) return; } catch (e) { }
      if (typeof P.App.exitApp === "function") P.App.exitApp();
    });
  }

  /* 4. Push notifications through @capacitor/push-notifications */
  var platform = typeof C.getPlatform === "function" && C.getPlatform() === "android" ? "android" : "ios";
  var isAndroid = platform === "android";
  // iPad or iPhone
  var device = isAndroid ? "android" : (function () {
    try {
      var D = window.StudyboardDevice;
      if (D && (D.idiom === "pad" || D.idiom === "phone")) return D.idiom === "pad" ? "ipad" : "iphone";
      var ua = navigator.userAgent || "";
      return /iPad/.test(ua) || (/Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1) ? "ipad" : "iphone";
    } catch (e) { return "iphone"; }
  })();
  // OWNER: set android to true only after android/app/google-services.json is in place
  var PUSH_READY = { ios: true, android: false };
  var Push = P.PushNotifications;
  var pushOk = !!(Push && PUSH_READY[platform]);
  var pushPending = null;
  function getPushToken(prompt) {
    if (!pushOk) return Promise.resolve(null);
    if (pushPending) return pushPending;
    pushPending = Promise.resolve(Push.checkPermissions()).then(function (st) {
      if (st && st.receive === "granted") return st;
      if (prompt === false || (st && st.receive === "denied")) return null;
      return Push.requestPermissions();
    }).then(function (st) {
      if (!st || st.receive !== "granted") return null;
      return new Promise(function (resolve) {
        var handles = [], done = false, timer = 0;
        function finish(v) {
          if (done) return;
          done = true;
          clearTimeout(timer);
          handles.forEach(function (h) { Promise.resolve(h).then(function (x) { if (x && typeof x.remove === "function") x.remove(); }).catch(function () {}); });
          resolve(v);
        }
        timer = setTimeout(function () { finish(null); }, 20000);
        handles.push(Push.addListener("registration", function (t) {
          var v = t && typeof t.value === "string" ? t.value.trim() : "";
          finish(v && v.length <= 4096 && /^[\w:.-]+$/.test(v) ? { platform: platform, kind: isAndroid ? "fcm" : "apns", token: v } : null);
        }));
        handles.push(Push.addListener("registrationError", function () { finish(null); }));
        Promise.resolve(Push.register()).catch(function () { finish(null); });
      });
    }).catch(function () { return null; }).then(function (r) { pushPending = null; return r; });
    return pushPending;
  }
  if (pushOk) {
    // Tapping a reminder
    Push.addListener("pushNotificationActionPerformed", function (a) {
      try {
        var d = (a && a.notification && a.notification.data) || {}, q = new URLSearchParams();
        if (typeof d.taskId === "string" && /^[\w.:-]{1,200}$/.test(d.taskId)) q.set("sbtask", d.taskId);
        if (typeof d.rid === "string" && /^[\w.:-]{1,200}$/.test(d.rid)) q.set("sbrid", d.rid);
        openInApp(q);
      } catch (e) { }
    });
  }
  window.StudyboardNative = Object.assign(window.StudyboardNative || {}, {
    forwardsDeepLinks: true,
    platform: platform,
    device: device,
    store: isAndroid ? "google-play" : "app-store",
    pushAvailable: pushOk,
    enablePush: function (opts) { return getPushToken(!(opts && opts.prompt === false)); },
    disablePush: function () {
      if (!pushOk) return Promise.resolve(false);
      return Promise.resolve(Push.unregister()).then(function () { return true; }, function () { return false; });
    }
  });

  /* 5. Quick capture */
  function plugin(name) {
    try { return P[name] || (typeof C.registerPlugin === "function" ? C.registerPlugin(name) : null); } catch (e) { return null; }
  }
  var CAPTURE_TOKEN_RE = /^[A-Za-z0-9._~+\/-]{16,512}$/;
  function captureEndpoint(supabaseUrl) {
    try {
      var u = new URL(String(supabaseUrl));
      if (u.protocol !== "https:" || u.username || u.password || u.port || !/\.supabase\.co$/i.test(u.hostname)) return null;
      return "https://" + u.hostname.toLowerCase() + "/functions/v1/capture-task";
    } catch (e) { return null; }
  }
  var native = window.StudyboardNative;
  native.saveCaptureToken = function (token, supabaseUrl) {
    var T = plugin("StudyboardCaptureToken");
    var endpoint = captureEndpoint(supabaseUrl);
    if (!T || typeof token !== "string" || !CAPTURE_TOKEN_RE.test(token) || !endpoint) return Promise.resolve(false);
    return T.save({ token: token, endpoint: endpoint }).then(function () { return true; }, function () { return false; });
  };
  // true / false: is a capture token in the Keychain; null when this native build has no status method
  native.captureTokenStatus = function () {
    var T = plugin("StudyboardCaptureToken");
    if (!T || typeof T.status !== "function") return Promise.resolve(null);
    return T.status().then(function (r) { return !!(r && r.configured); }, function () { return null; });
  };
  native.clearCaptureToken = function () {
    var T = plugin("StudyboardCaptureToken");
    if (!T) return Promise.resolve(false);
    return T.clear().then(function () { return true; }, function () { return false; });
  };

  // Ask Siri (src/js/96-siri.js): a private copy of tasks, marks, grades and class times on this device, for the App Intents to read
  if (!isAndroid) native.siriData = {
    save: function (snap) {
      var D = plugin("StudyboardSiriData"), json;
      try { json = JSON.stringify(snap); } catch (e) { return Promise.resolve(false); }
      if (!D || !snap || snap.v !== 1 || json.length > 1500000) return Promise.resolve(false);
      return D.save({ json: json }).then(function () { return true; }, function () { return false; });
    },
    // the library Ask Studyboard searches (siriLibrary in src/js/96-siri.js): notes, events, feedback, file text...; up to 8 MB
    saveLibrary: function (lib) {
      var D = plugin("StudyboardSiriData"), json;
      try { json = JSON.stringify(lib); } catch (e) { return Promise.resolve(false); }
      if (!D || !lib || lib.v !== 1) return Promise.resolve(false);
      // the phone keeps up to 16 MB (StudyboardAskSearch.swift maxBytes), counted in UTF-8 bytes
      var bytes = typeof TextEncoder === "function" ? new TextEncoder().encode(json).length : json.length * 3;
      if (bytes > 16000000) return Promise.resolve(false);
      return D.saveLibrary({ json: json }).then(function () { return true; }, function () { return false; });
    },
    clear: function () {
      var D = plugin("StudyboardSiriData");
      if (!D) return Promise.resolve(false);
      return D.clear().then(function () { return true; }, function () { return false; });
    },
    // changes Siri made to tasks while the app was closed (iOS 27), applied by src/js/96-siri.js
    drainUpdates: function () {
      var D = plugin("StudyboardSiriData");
      if (!D || typeof D.drainUpdates !== "function") return Promise.resolve([]);
      return D.drainUpdates().then(function (r) { return r && Array.isArray(r.items) ? r.items.slice(0, 50) : []; }, function () { return []; });
    },
    ackUpdates: function (ids) {
      var D = plugin("StudyboardSiriData");
      if (!D || !Array.isArray(ids) || !ids.length) return Promise.resolve(false);
      return D.ackUpdates({ ids: ids.filter(function (x) { return typeof x === "string" && /^[\w-]{1,64}$/.test(x); }) }).then(function () { return true; }, function () { return false; });
    }
  };

  var draining = false;
  function drainSharedQueue(attempt) {
    var Q = plugin("StudyboardSharedQueue");
    if (!Q || draining) return;
    var cap = window.SBCAPTURE;
    if (!cap || typeof cap.ingest !== "function") {
      if ((attempt || 0) < 10) setTimeout(function () { drainSharedQueue((attempt || 0) + 1); }, 1000);
      return;
    }
    draining = true;
    Q.drain().then(function (r) {
      var items = r && Array.isArray(r.items) ? r.items.slice(0, 50) : [];
      var done = [];
      return items.reduce(function (chain, item) {
        return chain.then(function () {
          if (!item || typeof item.id !== "string" || !/^[\w-]{1,64}$/.test(item.id)) return null;
          if (item.kind === "route") {
            var fresh = Date.now() - Number(item.createdAt || 0) < 120000;
            if (fresh && typeof cap.handleUrl === "function" && /^studyboard:\/\//.test(String(item.url))) cap.handleUrl(String(item.url));
            done.push(item.id);
            return null;
          }
          return Promise.resolve(cap.ingest(item)).then(function (ok) { if (ok !== false) done.push(item.id); }, function () {});
        });
      }, Promise.resolve()).then(function () { return done.length ? Q.ack({ ids: done }) : null; });
    }).catch(function () {}).then(function () { draining = false; });
  }
  native.drainSharedQueue = function () { drainSharedQueue(0); };
  drainSharedQueue(0);
  if (P.App) P.App.addListener("appStateChange", function (st) { if (st && st.isActive) drainSharedQueue(0); });

  /* 6. Purchases through RevenueCat */
  var RC_KEYS = { ios: "appl_PZmLibrECQUPlNRKbafuYaoDNLj", android: "goog_REPLACE_WITH_REVENUECAT_PUBLIC_KEY" };
  var RC_KEY_RE = { ios: /^appl_[A-Za-z0-9]{10,64}$/, android: /^goog_[A-Za-z0-9]{10,64}$/ };
  var RC_KEY = RC_KEYS[platform], RC_ENTITLEMENT = "pro";
  var RC = P.Purchases, rcReady = null;
  var purchasesAvailable = !!RC && RC_KEY_RE[platform].test(RC_KEY);
  native.purchasesAvailable = purchasesAvailable;
  // The App Store country of the person's Apple account. United States accounts may be sent to buy Pro on the website
  // (App Store Review Guidelines 3.1.1(a) and 3.1.3, United States storefront), so for them StudyboardNative.externalPurchase
  // is true and the Pro sheet uses the website's checkout; everywhere else it's in-app purchase through RevenueCat. Android
  // always uses Google Play billing. Remembered between launches, so the sheet is right from the start; the page hears
  // "studyboard:storefront" when it changes.
  var SF_KEY = "studyboard:storefront";
  native.storefront = null; native.externalPurchase = false;
  function setStorefront(code) {
    code = /^[A-Z]{3}$/.test(String(code || "")) ? String(code) : "";
    if (!code || code === native.storefront) return;
    native.storefront = code;
    extBuy = !isAndroid && code === "USA";
    native.externalPurchase = extBuy;
    try { localStorage.setItem(SF_KEY, code); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent("studyboard:storefront", { detail: { country: code, externalPurchase: extBuy } })); } catch (e) {}
  }
  if (!isAndroid) {
    try { setStorefront(localStorage.getItem(SF_KEY)); } catch (e) {}
    var SP = P.StudyboardStore;
    try { if (!SP && C.isPluginAvailable && C.isPluginAvailable("StudyboardStore") && C.registerPlugin) SP = C.registerPlugin("StudyboardStore"); } catch (e) {}
    var askStorefront = function () {
      if (!SP || typeof SP.storefront !== "function") return;
      Promise.resolve().then(function () { return SP.storefront(); }).then(function (r) { if (r && r.country) setStorefront(r.country); }, function () {});
    };
    askStorefront();
    if (P.App) P.App.addListener("appStateChange", function (st) { if (st && st.isActive) askStorefront(); });
    // EU: the website as a second way to buy, under Apple's External Purchases or Offers entitlement (10-plan.js decides
    // when to offer it). eligible(): Apple says yes for this device, account and country; tokens(): Apple's reporting tokens;
    // notice(): Apple's disclosure sheet, "continued" / "cancelled" / "unavailable"; open(url): the person's own browser.
    if (SP && typeof SP.linkEligible === "function") {
      native.linkOut = {
        eligible: function () { return Promise.resolve().then(function () { return SP.linkEligible(); }).then(function (r) { return !!(r && r.value); }, function () { return false; }); },
        tokens: function () { return Promise.resolve().then(function () { return SP.linkTokens(); }).then(function (r) { return (r && Array.isArray(r.tokens) ? r.tokens : []).filter(function (t) { return typeof t === "string" && /^[A-Za-z0-9_=-]{20,4000}$/.test(t); }).slice(0, 4); }, function () { return []; }); },
        notice: function () { return Promise.resolve().then(function () { return SP.linkNotice(); }).then(function (r) { return r && /^(continued|cancelled|unavailable)$/.test(r.result) ? r.result : "unavailable"; }, function () { return "unavailable"; }); },
        open: function (url) { if (!/^https:\/\//.test(String(url || ""))) return Promise.resolve(false); return Promise.resolve().then(function () { return SP.openBrowser({ url: String(url) }); }).then(function (r) { return !!(r && r.value); }, function () { return false; }); }
      };
    }
  }
  var MANAGE_URL = isAndroid ? "https://play.google.com/store/account/subscriptions?package=com.studyboardapp.studyboard" : "https://apps.apple.com/account/subscriptions";
  function result(action, status, message) {
    try { window.dispatchEvent(new CustomEvent("studyboard:purchase-result", { detail: { action: action, status: status, message: message || "" } })); } catch (e) {}
  }
  function rcSetup(userId) {
    if (!purchasesAvailable) return Promise.reject(new Error("Purchases aren't set up in this build yet."));
    if (!rcReady) rcReady = RC.configure({ apiKey: RC_KEY, appUserID: userId || null });
    return Promise.resolve(rcReady).then(function () { return userId ? RC.logIn({ appUserID: userId }) : null; });
  }
  var isCancel = function (e) { return !!(e && (e.userCancelled || /cancel/i.test(String(e.message || "")))); };
  var active = function (info) {
    var ent = info && info.customerInfo ? info.customerInfo.entitlements.active[RC_ENTITLEMENT] : info && info.entitlements && info.entitlements.active[RC_ENTITLEMENT];
    return !!ent;
  };
  // "claim" = tell the page we are handling it (preventDefault)
  if (purchasesAvailable) window.addEventListener("studyboard:plan-checkout", function (ev) {
    ev.preventDefault();
    var d = ev.detail || {};
    rcSetup(d.userId).then(function () { return RC.getOfferings(); }).then(function (o) {
      // quarterly: the offering's 3-month package ($rc_three_month), a subscription that renews every 3 months
      var cur = o && o.current, pkg = cur && (d.period === "yearly" ? cur.annual : d.period === "quarterly" ? (cur.threeMonth || (cur.availablePackages || []).filter(function (p) { return p && p.identifier === "$rc_three_month"; })[0]) : cur.monthly);
      if (!pkg) throw new Error("That plan isn't available right now.");
      return RC.purchasePackage({ aPackage: pkg });
    }).then(function () { result("checkout", "success"); },
      function (e) { isCancel(e) ? result("checkout", "cancelled") : result("checkout", "error", "The purchase didn't go through. You weren't charged."); });
  });
  // Studyboard Bucks, bought with in-app purchase where Pro is (the App Store outside the United States; in the US the page
  // sends people to the website's Stripe checkout instead, as for Pro). Each pack is a consumable App Store product named
  // "studyboard_" + the server's pack id (studyboard_credits_100, _300, _600, _1300). The Bucks themselves come from the
  // server, when RevenueCat tells billing-webhook about the purchase. StudyboardNative.bucks:
  //   buy(pack, userId) -> Promise {status: "success" | "cancelled" | "error", message}
  //   prices([pack, ...]) -> Promise {pack: "€1,49", ...} (the App Store's own prices; packs it doesn't sell are left out)
  var BUCKS_PRODUCT = function (pack) { return /^credits_\d{1,6}$/.test(String(pack || "")) ? "studyboard_" + pack : ""; };
  var NON_SUB = "NON_SUBSCRIPTION";
  if (purchasesAvailable && !isAndroid) native.bucks = {
    buy: function (pack, userId) {
      var id = BUCKS_PRODUCT(pack);
      if (!id || !userId) return Promise.resolve({ status: "error", message: "That pack isn't available right now." });
      return rcSetup(userId).then(function () { return RC.getProducts({ productIdentifiers: [id], type: NON_SUB }); }).then(function (r) {
        var p = r && r.products && r.products.filter(function (x) { return x && x.identifier === id; })[0];
        if (!p) throw new Error("unavailable");
        return RC.purchaseStoreProduct({ product: p });
      }).then(function () { return { status: "success" }; }, function (e) {
        if (isCancel(e)) return { status: "cancelled" };
        return { status: "error", message: e && e.message === "unavailable" ? "That pack isn't available in the App Store right now." : "The purchase didn't go through. You weren't charged." };
      });
    },
    prices: function (packs) {
      var ids = (packs || []).map(BUCKS_PRODUCT).filter(Boolean);
      if (!ids.length) return Promise.resolve({});
      return rcSetup(null).then(function () { return RC.getProducts({ productIdentifiers: ids, type: NON_SUB }); }).then(function (r) {
        var out = {};
        ((r && r.products) || []).forEach(function (p) { if (p && typeof p.priceString === "string" && p.priceString && /^studyboard_credits_\d+$/.test(p.identifier)) out[p.identifier.slice(11)] = p.priceString; });
        return out;
      }, function () { return {}; });
    }
  };
  // The store's own prices, in the person's currency ("€5,49", "CA$6.99", "¥800"), as App Store / Google Play will charge them:
  // the Pro sheet shows these instead of its US dollar defaults. StudyboardNative.storePrices = {monthly, quarterly, yearly,
  // currency, amounts: {monthly: 5.49, ...}}, announced with the "studyboard:store-prices" event. Asked once purchases are set up,
  // and again when the app comes back (the person may have changed their App Store country).
  native.storePrices = null;
  function askStorePrices() {
    if (!purchasesAvailable) return;
    rcSetup(null).then(function () { return RC.getOfferings(); }).then(function (o) {
      var cur = o && o.current; if (!cur) return;
      var q = cur.threeMonth || (cur.availablePackages || []).filter(function (p) { return p && p.identifier === "$rc_three_month"; })[0];
      var pk = { monthly: cur.monthly, quarterly: q, yearly: cur.annual }, out = { amounts: {} }, any = false;
      Object.keys(pk).forEach(function (k) {
        var pr = pk[k] && pk[k].product;
        if (pr && typeof pr.priceString === "string" && pr.priceString) { out[k] = pr.priceString; any = true; if (typeof pr.price === "number" && isFinite(pr.price)) out.amounts[k] = pr.price; if (pr.currencyCode) out.currency = String(pr.currencyCode).toUpperCase(); }
      });
      if (!any) return;
      if (JSON.stringify(out) === JSON.stringify(native.storePrices)) return;
      native.storePrices = out;
      try { window.dispatchEvent(new CustomEvent("studyboard:store-prices", { detail: out })); } catch (e) {}
    }, function () {});
  }
  if (purchasesAvailable) {
    setTimeout(askStorePrices, 1500);
    if (P.App) P.App.addListener("appStateChange", function (st) { if (st && st.isActive) askStorePrices(); });
  }
  if (purchasesAvailable) window.addEventListener("studyboard:plan-restore", function (ev) {
    ev.preventDefault();
    var d = ev.detail || {};
    rcSetup(d.userId).then(function () { return RC.restorePurchases(); }).then(function (info) { result("restore", active(info) ? "success" : "nothing"); },
      function () { result("restore", "error", "Couldn't restore purchases. Check your connection and try again."); });
  });
  window.addEventListener("studyboard:plan-manage", function (ev) {
    ev.preventDefault();
    (purchasesAvailable && rcReady ? Promise.resolve(rcReady).then(function () { return RC.getCustomerInfo(); }) : Promise.reject(new Error("no rc"))).then(function (r) {
      var u = r && r.customerInfo && r.customerInfo.managementURL;
      return typeof u === "string" && /^https:\/\//.test(u) ? u : MANAGE_URL;
    }, function () { return MANAGE_URL; }).then(function (u) {
      if (P.Browser) return P.Browser.open({ url: u }).catch(function () {});
    }).then(function () { result("manage", "success"); });
  });

  /* 6b. Home Screen and Lock Screen widgets (iPhone and iPad: ios-wrapper/native/HomeWidgets; Android home-screen widgets:
         android-wrapper/app/src/main/java/.../widgets; both UNTESTED on a device). The same plugin name, methods and JSON on both. */
  // save(data): the day the widgets show (src/js/70-widgets.js phoneData), written to the App Group (Android: private storage), then the widgets redraw.
  // drain(): tasks checked off on a widget, [{id, kind: "done", task, at}], oldest first; ack(ids) once they're done in the page.
  var HW = P.StudyboardHomeWidgets;
  try { if (!HW && C.isPluginAvailable && C.isPluginAvailable("StudyboardHomeWidgets") && C.registerPlugin) HW = C.registerPlugin("StudyboardHomeWidgets"); } catch (e) {}
  if (HW) {
    window.StudyboardNative = Object.assign(window.StudyboardNative || {}, {
      homeWidgets: {
        save: function (data) {
          var json; try { json = JSON.stringify(data); } catch (e) { return Promise.resolve(false); }
          if (!json || json.length > 200000) return Promise.resolve(false);
          return Promise.resolve().then(function () { return HW.save({json: json}); }).then(function () { return true; }, function () { return false; });
        },
        drain: function () {
          if (typeof HW.drain !== "function") return Promise.resolve([]);
          return Promise.resolve().then(function () { return HW.drain(); }).then(function (r) {
            return (r && Array.isArray(r.items) ? r.items : []).filter(function (x) {
              return x && typeof x.id === "string" && /^[\w-]{1,64}$/.test(x.id) && x.kind === "done" && typeof x.task === "string" && /^[\w:.-]{1,80}$/.test(x.task);
            }).map(function (x) { return {id: x.id, kind: "done", task: x.task, at: Number(x.at) || 0}; });
          }, function () { return []; });
        },
        clear: function () { if (typeof HW.clear !== "function") return Promise.resolve(); return Promise.resolve().then(function () { return HW.clear(); }).then(function () {}, function () {}); },
        ack: function (ids) {
          if (typeof HW.ack !== "function") return Promise.resolve();
          return Promise.resolve().then(function () { return HW.ack({ids: (ids || []).filter(function (x) { return typeof x === "string"; }).slice(0, 100)}); }).then(function () {}, function () {});
        }
      }
    });
  }

  /* 7. Focus timer in the Dynamic Island (iOS Live Activity) */
  // found by name too, in case it was registered after the plugin list was handed to the page
  var FA = P.StudyboardFocusActivity;
  try { if (!FA && C.isPluginAvailable && C.isPluginAvailable("StudyboardFocusActivity") && C.registerPlugin) FA = C.registerPlugin("StudyboardFocusActivity"); } catch (e) {}
  // Why the island isn't showing, for the Focus sheet: "setup" (the plugin and widget aren't in this build), "off" (Live
  // Activities are turned off for Studyboard in Settings), or "ok"
  if (!(C.getPlatform && C.getPlatform() === "android")) window.StudyboardNative = Object.assign(window.StudyboardNative || {}, {
    islandStatus: function () {
      if (!FA || typeof FA.available !== "function") return Promise.resolve("setup");
      return Promise.resolve().then(function () { return FA.available(); }).then(function (r) { return r && r.value ? "ok" : "off"; }, function () { return "setup"; });
    }
  });
  // Android (UNTESTED on a device): the same plugin name draws the running timer as an ongoing notification with a live countdown,
  // Pause/Resume and Stop (and a Wear OS ongoing activity); show() resolves false there, so the page keeps its own header timer.
  // Only show, end, take and onAction exist on Android: the alarm and test sound stay the page's own.
  if (FA) {
    var str = function (v, n) { return String(v == null ? "" : v).slice(0, n); };
    var faApi = {
      show: function (st) {
        st = st || {};
        var mode = ["focus", "short", "long"].indexOf(st.mode) >= 0 ? st.mode : "focus";
        return Promise.resolve().then(function () {
          return FA.show({mode: mode, label: str(st.label, 24), task: str(st.task, 80), running: !!st.running,
            endsAt: Number(st.endsAt) || 0, left: Math.round(Number(st.left) || 0), total: Math.round(Number(st.total) || 1500),
            accent: /^#[0-9a-f]{6}$/i.test(String(st.accent || "")) ? st.accent : "",
            plan: (Array.isArray(st.plan) ? st.plan : []).slice(0, 8).map(function (x) { return {mode: ["focus", "short", "long"].indexOf(x && x.mode) >= 0 ? x.mode : "focus", label: str(x && x.label, 24), total: Math.round(Number(x && x.total) || 1500), session: Math.round(Number(x && x.session) || 0)}; }),
            session: Math.round(Number(st.session) || 0), sessions: Math.round(Number(st.sessions) || 0)});
        }).then(function (r) { return !!(r && r.shown); }, function () { return false; });
      },
      end: function () { return Promise.resolve().then(function () { return FA.end(); }).then(function () {}, function () {}); },
      // Pause, Play and Skip pressed on the Lock Screen, and Siri's pause/resume/stop/start: [{a: "pause"|"play"|"skip"|"reset"|"start", t: ms,
      // task?, mins?}], oldest first, each handed over once
      take: function () {
        if (typeof FA.take !== "function") return Promise.resolve([]);
        return Promise.resolve().then(function () { return FA.take(); }).then(function (r) {
          return (r && Array.isArray(r.actions) ? r.actions : []).filter(function (x) { return x && ["pause", "play", "skip", "reset", "start"].indexOf(x.a) >= 0 && Number(x.t) > 0; })
            .map(function (x) { var o = {a: x.a, t: Number(x.t)}; if (Number(x.left) >= 0) o.left = Number(x.left); if (Number(x.end) > 0) o.end = Number(x.end);
              // Skip pressed once the time had run out (the card's Start Break / Start Focus)
              if (x.a === "skip" && x.done) o.done = true;
              // a start from Siri: the task it named and the minutes it said
              if (x.a === "start") { if (typeof x.task === "string" && /^[\w:.-]{1,80}$/.test(x.task)) o.task = x.task; if (Number(x.mins) >= 5 && Number(x.mins) <= 180) o.mins = Math.round(Number(x.mins)); }
              return o; });
        }, function () { return []; });
      },
      // The session-end alarm iOS rings itself: hasSound(name) says whether that sound file is saved already; alarm({name, wav})
      // saves it (wav: base64) and asks once to ring; resolves whether ringing is allowed
      hasSound: function (name) { if (typeof FA.hasSound !== "function") return Promise.resolve(false); return Promise.resolve().then(function () { return FA.hasSound({name: String(name)}); }).then(function (r) { return !!(r && r.value); }, function () { return false; }); },
      alarm: function (o) { if (typeof FA.alarm !== "function") return Promise.resolve(false); o = o || {}; return Promise.resolve().then(function () { return FA.alarm({name: String(o.name || ""), wav: typeof o.wav === "string" ? o.wav : undefined}); }).then(function (r) { return !!(r && r.allowed); }, function () { return false; }); },
      // "Play Test Sound": plays a short .wav (base64) through iOS, so it's heard with the phone on silent; resolves whether it played
      preview: function (wav) { if (typeof FA.preview !== "function" || typeof wav !== "string" || !wav) return Promise.resolve(false); return Promise.resolve().then(function () { return FA.preview({wav: wav}); }).then(function (r) { return !!(r && r.played); }, function () { return false; }); },
      // fn() runs when one is pressed while the app is open in the background (and the page calls take())
      onAction: function (fn) { try { if (FA.addListener) FA.addListener("action", function () { fn(); }); } catch (e) {} }
    };
    if (isAndroid) { delete faApi.hasSound; delete faApi.alarm; delete faApi.preview; }
    window.StudyboardNative = Object.assign(window.StudyboardNative || {}, {focusActivity: faApi});
  }

  /* 12. Block distracting apps during Focus (UNTESTED on a device). Android: Do Not Disturb for the session (android-wrapper/.../focus/
         FocusGuard.kt). iPhone: Screen Time shields on the apps the student picked (ios-wrapper/native/FocusGuard, needs Apple's Family
         Controls entitlement). Defined only when this build has the plugin, so the page hides the setting otherwise.
         StudyboardNative.focusGuard = {available(): Promise<{dnd, apps}>, pickApps(): Promise<boolean>,
                                        start({until, apps, dnd}): Promise<boolean>, stop(): Promise<boolean>}
         until: ms since 1970 (the session's end); everything is put back at that time even if the app is closed or killed. */
  var FG = P.StudyboardFocusGuard;
  try { if (!FG && C.isPluginAvailable && C.isPluginAvailable("StudyboardFocusGuard") && C.registerPlugin) FG = C.registerPlugin("StudyboardFocusGuard"); } catch (e) {}
  if (FG) {
    var fgCall = function (name, arg) {
      if (typeof FG[name] !== "function") return Promise.resolve(null);
      return Promise.resolve().then(function () { return FG[name](arg); }).then(function (r) { return r || null; }, function () { return null; });
    };
    window.StudyboardNative = Object.assign(window.StudyboardNative || {}, {
      focusGuard: {
        available: function () { return fgCall("available").then(function (r) { return {dnd: !!(r && r.dnd), apps: !!(r && r.apps)}; }); },
        pickApps: function () { return fgCall("pickApps").then(function (r) { return !!(r && r.value); }); },
        start: function (o) {
          o = o || {};
          var until = Math.round(Number(o.until) || 0), now = Date.now();
          // a session is at most a few hours; anything else is a mistake and nothing is blocked
          if (!(until > now && until <= now + 12 * 3600000) || (!o.apps && !o.dnd)) return Promise.resolve(false);
          return fgCall("start", {until: until, apps: !!o.apps, dnd: !!o.dnd}).then(function (r) { return !!(r && r.value); });
        },
        stop: function () { return fgCall("stop").then(function (r) { return !!(r && r.value); }); }
      }
    });
  }

  /* 13. Mark Done and Snooze 1 Hour on a reminder, pressed on the phone or a watch (UNTESTED on a device). The phone tells the server
         itself; each press also waits here until the page has done it (src/js/71-native-actions.js).
         StudyboardNative.notifActions = {drain(): Promise<[{id, kind: "done"|"snooze", task, rid, at, until?, server}]>, ack(ids): Promise} */
  var NA = P.StudyboardNotifActions;
  try { if (!NA && C.isPluginAvailable && C.isPluginAvailable("StudyboardNotifActions") && C.registerPlugin) NA = C.registerPlugin("StudyboardNotifActions"); } catch (e) {}
  if (NA) {
    window.StudyboardNative = Object.assign(window.StudyboardNative || {}, {
      notifActions: {
        drain: function () {
          if (typeof NA.drain !== "function") return Promise.resolve([]);
          return Promise.resolve().then(function () { return NA.drain(); }).then(function (r) {
            return (r && Array.isArray(r.items) ? r.items : []).filter(function (x) {
              return x && typeof x.id === "string" && /^[\w-]{1,64}$/.test(x.id) && (x.kind === "done" || x.kind === "snooze") &&
                (x.task === "" || x.task == null || (typeof x.task === "string" && /^[\w:.-]{1,80}$/.test(x.task)));
            }).map(function (x) {
              var o = {id: x.id, kind: x.kind, task: typeof x.task === "string" ? x.task : "", rid: typeof x.rid === "string" && /^[\w.:-]{1,200}$/.test(x.rid) ? x.rid : "",
                at: Number(x.at) || 0, server: x.server === true};
              if (Number(x.until) > 0) o.until = Number(x.until);
              return o;
            });
          }, function () { return []; });
        },
        ack: function (ids) {
          if (typeof NA.ack !== "function") return Promise.resolve();
          return Promise.resolve().then(function () { return NA.ack({ids: (ids || []).filter(function (x) { return typeof x === "string"; }).slice(0, 100)}); }).then(function () {}, function () {});
        }
      }
    });
  }

  /* 14. Group voice calls (UNTESTED on a device). The page (src/js/98-calls.js) keeps all of the Cloudflare Realtime negotiation; on
         phones the plugin StudyboardCall stands in for the browser's RTCPeerConnection and owns the mic and the sound natively, so the
         call goes on with the screen locked or the app in the background (iPhone: ios-wrapper/native/Call, Android: .../call/).
         Defined only when this build has the plugin. Every method resolves (never rejects): false or null when it didn't work.
         StudyboardNative.call = {
           available(): Promise<boolean>,
           open({iceServers: [{urls, username?, credential?}], title}): Promise<boolean>   // false when the mic is refused
           addMic(): Promise<boolean>, createOffer(): Promise<{type: "offer", sdp}|null>, createAnswer(): Promise<{type: "answer", sdp}|null>,
           setLocal({type, sdp}): Promise<boolean>, setRemote({type, sdp}): Promise<boolean>, micMid(): Promise<string|null>,
           mute(on): Promise<boolean>, volume({mid, v}): Promise<boolean>, levels(): Promise<{me, mids: {mid: level}}|null>,
           notes(on): Promise<boolean>, status({title, sub, muted, talking, count}): Promise<boolean>, close(): Promise<boolean>,
           onEvent(fn)   // fn({type: "state", state}), ({type: "action", action}), ({type: "chunk", b64, mime, at, ms}), ({type: "interrupted"}), ({type: "resumed"})
         } */
  var CL = P.StudyboardCall;
  try { if (!CL && C.isPluginAvailable && C.isPluginAvailable("StudyboardCall") && C.registerPlugin) CL = C.registerPlugin("StudyboardCall"); } catch (e) {}
  if (CL) {
    // the plugin's answer, or null when it fails, throws or doesn't answer in time (open waits longer: it may be asking for the mic)
    var clCall = function (name, arg, wait) {
      if (typeof CL[name] !== "function") return Promise.resolve(null);
      return new Promise(function (resolve) {
        var t = 0, done = function (v) { if (t) clearTimeout(t); t = -1; resolve(v); };
        t = setTimeout(function () { t = 0; done(null); }, wait || 20000);
        Promise.resolve().then(function () { return CL[name](arg); }).then(function (r) { if (t !== -1) done(r || null); }, function () { if (t !== -1) done(null); });
      });
    };
    var clYes = function (r) { return !!(r && r.value === true); };
    var clMid = /^[\w-]{1,16}$/;
    var clText = function (v) { return String(v == null ? "" : v).trim().slice(0, 80).trim(); };
    var clLevel = function (v) { v = Number(v); return isFinite(v) ? Math.max(0, Math.min(1, v)) : 0; };
    var clDesc = function (d) { return !!d && (d.type === "offer" || d.type === "answer") && typeof d.sdp === "string" && d.sdp.length > 0 && d.sdp.length < 200000; };
    // only STUN and TURN servers (no other schemes reach the native side), at most 6, each with at most 6 addresses
    var clIce = function (list) {
      return (Array.isArray(list) ? list : []).map(function (x) {
        if (!x || typeof x !== "object") return null;
        var urls = (Array.isArray(x.urls) ? x.urls : [x.urls]).filter(function (u) { return typeof u === "string" && u.length < 512 && /^(stun|turn|turns):[^\s]+$/.test(u); }).slice(0, 6);
        if (!urls.length) return null;
        var o = {urls: urls};
        if (typeof x.username === "string" && x.username.length < 512) o.username = x.username;
        if (typeof x.credential === "string" && x.credential.length < 512) o.credential = x.credential;
        return o;
      }).filter(Boolean).slice(0, 6);
    };
    var clDescribe = function (name, type) {
      return clCall(name).then(function (r) { return r && r.type === type && typeof r.sdp === "string" && r.sdp.length > 0 && r.sdp.length < 200000 ? {type: type, sdp: r.sdp} : null; });
    };
    var CL_MIME = ["audio/mp4", "audio/m4a", "audio/x-m4a", "audio/aac"];
    // what the native side says, checked before the page sees it
    var clEvent = function (e) {
      if (!e || typeof e !== "object") return null;
      if (e.type === "state") return ["connected", "disconnected", "failed", "closed"].indexOf(e.state) >= 0 ? {type: "state", state: e.state} : null;
      if (e.type === "action") return ["mute", "unmute", "leave"].indexOf(e.action) >= 0 ? {type: "action", action: e.action} : null;
      if (e.type === "interrupted" || e.type === "resumed") return {type: e.type};
      if (e.type === "chunk") {
        var at = Number(e.at), ms = Number(e.ms);
        if (typeof e.b64 !== "string" || !e.b64 || e.b64.length > 6000000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(e.b64) || CL_MIME.indexOf(e.mime) < 0 || !(at > 0) || !(ms > 0)) return null;
        return {type: "chunk", b64: e.b64, mime: e.mime, at: at, ms: Math.round(ms)};
      }
      return null;
    };
    window.StudyboardNative = Object.assign(window.StudyboardNative || {}, {
      call: {
        available: function () { return clCall("available").then(clYes); },
        open: function (o) {
          o = o || {};
          return clCall("open", {iceServers: clIce(o.iceServers), title: clText(o.title)}, 120000).then(clYes);
        },
        addMic: function () { return clCall("addMic").then(clYes); },
        createOffer: function () { return clDescribe("createOffer", "offer"); },
        createAnswer: function () { return clDescribe("createAnswer", "answer"); },
        setLocal: function (d) { return clDesc(d) ? clCall("setLocal", {type: d.type, sdp: d.sdp}).then(clYes) : Promise.resolve(false); },
        setRemote: function (d) { return clDesc(d) ? clCall("setRemote", {type: d.type, sdp: d.sdp}).then(clYes) : Promise.resolve(false); },
        micMid: function () { return clCall("micMid").then(function (r) { return r && typeof r.mid === "string" && clMid.test(r.mid) ? r.mid : null; }); },
        mute: function (on) { return clCall("mute", {on: !!on}).then(clYes); },
        volume: function (o) {
          o = o || {};
          var v = Number(o.v);
          if (typeof o.mid !== "string" || !clMid.test(o.mid) || o.v == null || !isFinite(v)) return Promise.resolve(false);
          return clCall("volume", {mid: o.mid, v: Math.max(0, Math.min(1, v))}).then(clYes);
        },
        levels: function () {
          return clCall("levels").then(function (r) {
            if (!r) return null;
            var mids = {}, src = r.mids && typeof r.mids === "object" ? r.mids : {};
            Object.keys(src).slice(0, 500).forEach(function (k) { if (clMid.test(k)) mids[k] = clLevel(src[k]); });
            return {me: clLevel(r.me), mids: mids};
          });
        },
        notes: function (on) { return clCall("notes", {on: !!on}).then(clYes); },
        status: function (o) {
          o = o || {};
          var n = Math.round(Number(o.count));
          return clCall("status", {title: clText(o.title), sub: clText(o.sub), muted: !!o.muted, talking: clText(o.talking), count: isFinite(n) ? Math.max(0, Math.min(500, n)) : 0}).then(clYes);
        },
        close: function () { return clCall("close").then(clYes); },
        onEvent: function (fn) {
          if (typeof fn !== "function") return;
          try {
            if (CL.addListener) CL.addListener("event", function (e) { var x = clEvent(e); if (x) try { fn(x); } catch (err) {} });
          } catch (e) {}
        }
      }
    });
  }

  /* 11. Sign in with Apple and Google. StudyboardNative.signIn: apple() is Apple's own sheet on iPhone ({idToken, nonce, name},
         null if cancelled, {error}); open(url) shows a provider's sign-in page in Apple's secure sign-in window (iPhone) or a
         browser tab (Android) and resolves with the studyboard://auth-callback address it returns to, or null.
         Google refuses sign-in inside an app's own web view, so it always goes through one of these. */
  var SI = P.StudyboardSignIn;
  try { if (!SI && C.isPluginAvailable && C.isPluginAvailable("StudyboardSignIn") && C.registerPlugin) SI = C.registerPlugin("StudyboardSignIn"); } catch (e) {}
  var authBack = null;
  var isIOS = !(C.getPlatform && C.getPlatform() === "android");
  window.StudyboardNative = Object.assign(window.StudyboardNative || {}, {
    signIn: {
      redirect: "studyboard://auth-callback",
      apple: isIOS && SI && typeof SI.apple === "function" ? function () {
        return Promise.resolve().then(function () { return SI.apple(); }).then(function (r) {
          if (r && r.error) return {error: String(r.error)};
          return r && r.idToken ? {idToken: String(r.idToken), nonce: String(r.nonce || ""), name: String(r.name || "").slice(0, 80), code: /^[A-Za-z0-9._-]{10,1000}$/.test(String(r.code || "")) ? String(r.code) : ""} : null;
        }, function (e) { return {error: (e && e.message) || "Sign in with Apple isn't available."}; });
      } : null,
      open: function (url) {
        if (!/^https:\/\//.test(String(url || ""))) return Promise.resolve(null);
        if (isIOS && SI && typeof SI.web === "function") {
          return Promise.resolve().then(function () { return SI.web({url: String(url)}); }).then(function (r) { return r && r.url ? String(r.url) : null; }, function () { return null; });
        }
        if (!P.Browser) return Promise.resolve(null);
        return new Promise(function (resolve) {
          var done = false, sub = null;
          var finish = function (v) { if (done) return; done = true; authBack = null; try { if (sub && sub.remove) sub.remove(); } catch (e) {} resolve(v); };
          authBack = function (back) { try { P.Browser.close(); } catch (e) {} finish(back); };
          try { Promise.resolve(P.Browser.addListener("browserFinished", function () { setTimeout(function () { finish(null); }, 1200); })).then(function (h) { sub = h; }); } catch (e) {}
          P.Browser.open({url: String(url)}).catch(function () { finish(null); });
        });
      }
    }
  });

  /* 8. Phones stay upright; only full-screen notes and the whiteboard turn sideways (@capacitor/screen-orientation).
        Locked, the page never needs its "turn your phone upright" screen. iPads turn freely. */
  var SO = P.ScreenOrientation;
  var phoneDevice = function () { var d = window.StudyboardDevice; if (d && d.idiom) return d.idiom === "phone"; return Math.min(screen.width, screen.height) < 600; };
  if (SO && phoneDevice()) {
    var want = "";
    var orient = function () {
      var free = document.documentElement.classList.contains("board-max"), w = free ? "free" : "portrait";
      if (w === want) return;
      want = w;
      Promise.resolve().then(function () { return free ? SO.unlock() : SO.lock({ orientation: "portrait" }); }).catch(function () { want = ""; });
    };
    var watch = function () { orient(); new MutationObserver(orient).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] }); };
    if (document.documentElement) watch(); else document.addEventListener("DOMContentLoaded", watch);
  }

  /* 9. The keyboard (@capacitor/keyboard, "resize": "none" in capacitor.config.json): the app keeps its full size and the
        keyboard slides over it. Shrinking the app instead meant iOS stopped drawing what was behind the keyboard and had to
        redraw the bottom of the screen every time it closed. The page is told the keyboard's height (--kb-h, --vv-h,
        window.sbVisibleH) as it starts to open, so the text box, sheets and chat move above it; the tab bar steps aside;
        and iOS isn't allowed to slide the page up to reveal the text box (the page has already put it in view). */
  var KB = P.Keyboard;
  if (KB) {
    var root = function () { return document.documentElement; };
    var kbMark = function () { var r = root(); if (r) r.classList.add("kb-native"); };
    kbMark(); document.addEventListener("DOMContentLoaded", kbMark);
    try { KB.setAccessoryBarVisible({ isVisible: false }); } catch (e) {}
    // The app hears about the keyboard before its frame has shrunk. Until it has, whatever the keyboard covers is passed on as
    // --kb-h (and the visible height as --vv-h, window.sbVisibleH), so sheets and the chat sit above the keyboard from the
    // first frame instead of slipping behind it for a moment
    var kbH = 0, fullH = 0, isOpen = false, closeT = 0;
    // fullH: the app's full height. Read whenever no keyboard is up (this file runs so early the page can still report 0),
    // and the keyboard can never be taken to cover more than its own height
    var full = function () { if (!isOpen && innerHeight > 0) fullH = Math.max(fullH, innerHeight); return fullH > 0 ? fullH : innerHeight; };
    var cover = function () { return isOpen && kbH ? Math.max(0, Math.min(kbH, Math.round(innerHeight - (full() - kbH)))) : 0; };
    var apply = function () {
      var r = root(); if (!r) return;
      full();
      var c = cover();
      // (only when it changed: each of these has the phone work out the look of the whole page again)
      var kh = c + "px", vh = (innerHeight - c) + "px", st = r.style;
      if (st.getPropertyValue("--kb-h") !== kh) st.setProperty("--kb-h", kh);
      if (st.getPropertyValue("--vv-h") !== vh) st.setProperty("--vv-h", vh);
      try { window.dispatchEvent(new Event("sb-kb-cover")); } catch (e) {}
    };
    window.sbVisibleH = function () { return innerHeight - cover(); };
    var hideT = 0, backT = 0;
    var kbOn = function (on, h) {
      var r = root(); if (!r) return;
      clearTimeout(hideT);
      if (on) {
        // iOS often reports the keyboard closing and opening again at once (focus moving between boxes, a sheet closing):
        // a close that is followed straight away by an open never touches the page, so the bars don't blink
        full(); isOpen = true; kbH = h || kbH; clearTimeout(closeT); clearTimeout(backT); r.classList.remove("kb-closing", "kb-back"); r.classList.add("kb-open"); apply(); return;
      }
      // iOS also reports the keyboard closing when the app comes back to the front, with no keyboard having been open:
      // that's ignored, so the tab bar is never hidden for it
      if (!isOpen && !r.classList.contains("kb-open")) return;
      // the keyboard slides over the app (resize "none"), so the tab bar never had to move: it's simply there when it closes
      hideT = setTimeout(function () { isOpen = false; r.classList.remove("kb-open"); apply(); }, 60);
    };
    addEventListener("resize", apply); document.addEventListener("DOMContentLoaded", apply); addEventListener("load", apply);
    // coming back to the app: no keyboard is up any more, and the bars are simply there (no waiting, no fade)
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) return;
      var r = root(); if (!r) return;
      clearTimeout(hideT); clearTimeout(closeT); clearTimeout(backT);
      if (!document.activeElement || !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) { isOpen = false; r.classList.remove("kb-open", "kb-closing", "kb-back"); apply(); }
    });
    var w0 = innerWidth; addEventListener("resize", function () { if (innerWidth !== w0) { w0 = innerWidth; fullH = 0; } });
    apply();
    // iOS scrolls the page to reveal the focused box when the keyboard comes up; the page has already moved it into view, so
    // that scroll is undone (only the one iOS makes as the keyboard arrives, never your own scrolling)
    var keepY = null, keepT = 0, realOpen = false;
    var holdScroll = function () { keepY = window.scrollY; clearTimeout(keepT); keepT = setTimeout(function () { keepY = null; }, 700); };
    addEventListener("scroll", function () { if (keepY !== null && Math.abs(window.scrollY - keepY) > 1) window.scrollTo(0, keepY); }, {passive: true});
    document.addEventListener("focusin", function (e) { var t = e.target; if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) holdScroll(); }, true);
    try {
      // while typing the app itself can't scroll, so iOS has nothing to slide (the boxes have been moved into view already, and
      // lists inside sheets still scroll); it's always switched back on when the keyboard goes or the app comes back
      // An iPad's floating (or split) keyboard covers none of the bottom of the screen: iOS reports it with no height, or not at
      // all. The page then makes no room for it, and stops guessing that a keyboard is coming when a box is tapped (that guess,
      // undone a moment later, made a sheet such as Course Credits fold to half height and back at every tap)
      KB.addListener("keyboardWillShow", function (info) {
        var h = info && +info.keyboardHeight || 0;
        realOpen = true; clearTimeout(expectT); holdScroll();
        if (h > 0) { noKb = false; kbOn(true, h); } else { noKb = true; kbOn(false); }
        try { KB.setScroll({ isDisabled: true }); } catch (e) {}
      });
      KB.addListener("keyboardWillHide", function () { realOpen = false; kbOn(false); try { KB.setScroll({ isDisabled: false }); } catch (e) {} });
      document.addEventListener("visibilitychange", function () { if (!document.hidden) try { KB.setScroll({ isDisabled: false }); } catch (e) {} });
      // the lock goes on the moment a text box is tapped, before the keyboard starts to rise (iOS begins its slide as the
      // keyboard appears, which can be before the app hears about it); tapping away with no box focused switches it off
      var isBox = function (t) { return !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable) && !/^(checkbox|radio|button|submit|range|color|file)$/i.test(t.type || ""); };
      var unlockT = 0;
      // a box tapped while no keyboard is up: the keyboard is about to come, and its height is known from last time, so the
      // page makes room for it straight away (the editor heads to its final spot in one move); if no keyboard comes (a
      // hardware keyboard), that's undone
      // Only on a phone: an iPad's keyboard is often floating or split (covering none of the bottom), and a docked one says so
      // at once, so there the page waits to be told
      // Only a box that was just tapped (or the note editor, focused inside the tap that makes a note) brings the keyboard: a
      // box a sheet focuses by itself gets no keyboard from iOS, and making room for one moved the sheet up and back down
      var expectT = 0, touchEl = null, touchAt = 0, noKb = false;
      document.addEventListener("touchend", function (e) { touchEl = e.target; touchAt = Date.now(); }, true);
      var tapped = function (t) { if (Date.now() - touchAt > 800 || !touchEl || !touchEl.nodeType) return false; if (t === touchEl || t.contains(touchEl)) return true; var l = touchEl.closest && touchEl.closest("label"); return !!l && l.contains(t); };
      document.addEventListener("focusin", function (e) {
        if (!isBox(e.target)) return;
        clearTimeout(unlockT); try { KB.setScroll({ isDisabled: true }); } catch (x) {}
        if (!isOpen && !noKb && phoneDevice() && kbH > 0 && (tapped(e.target) || e.target.id === "noteText")) { kbOn(true, kbH); clearTimeout(expectT); expectT = setTimeout(function () { if (!realOpen) { noKb = true; kbOn(false); } }, 900); }
      }, true);
      document.addEventListener("focusout", function () { clearTimeout(unlockT); unlockT = setTimeout(function () { if (!isBox(document.activeElement) && !isOpen) try { KB.setScroll({ isDisabled: false }); } catch (x) {} }, 120); }, true);
    } catch (e) {}
  }

  /* 10. The app's frame behind the page takes the page's background colour (MainViewController, "sbBg"), so nothing of
         another colour shows while the app resizes around the keyboard */
  (function () {
    var post = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.sbBg;
    // The clock, signal and battery at the top follow the same colour: light symbols over a dark theme, dark over a light one,
    // whichever the phone itself is set to (Capacitor's SystemBars; the StatusBar plugin where an app has that instead).
    // UNTESTED on a device.
    var bars = (P.SystemBars && typeof P.SystemBars.setStyle === "function" && P.SystemBars) || (P.StatusBar && typeof P.StatusBar.setStyle === "function" && P.StatusBar) || null;
    if (!post && !bars) return;
    var last = "", t = 0, barStyle = "";
    var setBars = function (c) {
      if (!bars) return;
      var n = parseInt(c.slice(1), 16), lin = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      var lum = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
      // "DARK" is light symbols for a dark background
      var style = lum < 0.36 ? "DARK" : "LIGHT";
      if (style === barStyle) return;
      barStyle = style;
      try { var r = bars.setStyle({ style: style }); if (r && typeof r.catch === "function") r.catch(function () {}); } catch (e) {}
    };
    var hex = function (c) { var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(c || ""); if (!m || (m[4] != null && +m[4] < 0.5)) return ""; return "#" + [m[1], m[2], m[3]].map(function (x) { return ("0" + (+x).toString(16)).slice(-2); }).join(""); };
    var send = function () {
      t = 0;
      var b = document.body, h = document.documentElement; if (!b) return;
      // the colour at the top of the screen: the header bar, else the theme scene's sky, else the page (a scene theme's page
      // colour is a plain light one that the scene covers, which showed as a light blue strip)
      var c = hex(getComputedStyle(b).backgroundColor) || hex(getComputedStyle(h).backgroundColor);
      var art = document.getElementById("sceneArt");
      if (art) { var sky = getComputedStyle(art), g = /rgba?\([^)]*\)/.exec(sky.backgroundImage || ""); c = hex(sky.backgroundColor) || (g ? hex(g[0]) : "") || c; }
      var top = document.querySelector("header.top"); if (top) c = hex(getComputedStyle(top).backgroundColor) || c;
      if (c && c !== last) { last = c; setBars(c); if (post) try { post.postMessage(c); } catch (e) {} }
    };
    var soon = function () { if (!t) t = setTimeout(send, 120); };
    var watch = function () { send(); try { window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", soon); } catch (e) {} new MutationObserver(soon).observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-skin"] }); if (document.body) new MutationObserver(soon).observe(document.body, { attributes: true, childList: true }); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watch); else watch();
  })();
})();
