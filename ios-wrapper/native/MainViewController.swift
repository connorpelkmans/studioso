// UNTESTED: written without compiler access
import UIKit
import WebKit
import Capacitor
import AuthenticationServices
import CryptoKit
import StoreKit
import BackgroundTasks
import AVFoundation

class MainViewController: CAPBridgeViewController, WKScriptMessageHandler {
    private var offsetWatch: NSKeyValueObservation?
    private var insetWatch: NSKeyValueObservation?

    override func capacitorDidLoad() {
        // Studyboard's own plugins, each only if its file is in the project (so this file builds whatever you've added)
        for name in ["StudyboardFocusActivityPlugin", "StudyboardCallPlugin", "StudyboardHomeWidgetsPlugin", "StudyboardCaptureTokenPlugin", "StudyboardSharedQueuePlugin", "StudyboardSiriDataPlugin", "StudyboardLmsPlugin", "StudyboardSignInPlugin", "StudyboardStorePlugin", "StudyboardHapticsPlugin", "StudyboardSoundsPlugin", "StudyboardOnDeviceAIPlugin", "StudyboardFocusGuardPlugin", "StudyboardNotifActionsPlugin", "StudyboardAttestPlugin", "StudyboardCalendarPlugin"] {
            // (ios:stage also lists them for Capacitor, which then connects them itself; never twice)
            if let type = NSClassFromString(name) as? CAPPlugin.Type, let plugin = (type as NSObject.Type).init() as? CAPPlugin,
               bridge?.plugin(withName: (plugin as? CAPBridgedPlugin)?.jsName ?? "") == nil {
                bridge?.registerPluginInstance(plugin)
            }
        }
        // Mark Done / Snooze 1 Hour on reminders (Notifications/StudyboardNotifActions.swift, when it's in the project): put back in
        // front of Capacitor's own notification handling, which was set up just now
        Self.installNotifActions()
        guard let webView = bridge?.webView else { return }
        let scroll = webView.scrollView
        // The page can't be pulled past its top or bottom (it handles the notch and home bar itself, contentInset "never")
        scroll.bounces = false
        scroll.contentInsetAdjustmentBehavior = .never
        // iOS moves the page to reveal a text box as the keyboard comes up. For a box in a pinned sheet (the note editor) it
        // pulled the whole page down past its top edge, leaving a gap above the header. The page has already placed the box
        // above the keyboard, so its top edge is held at the top of the screen, always.
        offsetWatch = scroll.observe(\.contentOffset, options: [.new]) { sv, _ in
            if sv.contentOffset.y < 0 { sv.contentOffset = CGPoint(x: sv.contentOffset.x, y: 0) }
        }
        insetWatch = scroll.observe(\.contentInset, options: [.new]) { sv, _ in
            if sv.contentInset.top != 0 { sv.contentInset.top = 0 }
        }
        // iOS 26 lays a frosted grey band over the top of a scrolling view, behind the clock and battery. It doesn't match the
        // themes, so it's off: the page draws its own short fade there in the theme's colour (103-phone-design.css, #sbTopFade)
        #if compiler(>=6.2)
        if #available(iOS 26.0, *) {
            scroll.topEdgeEffect.isHidden = true
        }
        #endif
        let idiom = UIDevice.current.userInterfaceIdiom == .pad ? "pad" : "phone"
        let js = "window.StudyboardDevice = Object.freeze({idiom: \"\(idiom)\"});"
        webView.configuration.userContentController.addUserScript(WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        // The page says its background colour (native-bridge.js, "sbBg"), so what shows past the page's edges matches the theme
        webView.configuration.userContentController.add(self, name: "sbBg")
        webView.isOpaque = false
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "sbBg", let hex = message.body as? String, let colour = MainViewController.colour(hex) else { return }
        view.backgroundColor = colour
        bridge?.webView?.backgroundColor = .clear
        bridge?.webView?.scrollView.backgroundColor = colour
    }

    // by name, so this file builds without Notifications/StudyboardNotifActions.swift
    static func installNotifActions() {
        if let cls: AnyObject = NSClassFromString("StudyboardNotifActionsPlugin") {
            let sel = NSSelectorFromString("installDelegate")
            if cls.responds(to: sel) { _ = cls.perform(sel) }
        }
    }

    private static func colour(_ hex: String) -> UIColor? {
        let h = hex.trimmingCharacters(in: .whitespaces).replacingOccurrences(of: "#", with: "")
        guard h.count == 6, let v = UInt32(h, radix: 16) else { return nil }
        return UIColor(red: CGFloat((v >> 16) & 0xFF) / 255, green: CGFloat((v >> 8) & 0xFF) / 255, blue: CGFloat(v & 0xFF) / 255, alpha: 1)
    }
}

// Sign in with Apple (Apple's own sheet, with Face ID) and Sign in with Google (Apple's secure sign-in window; Google refuses
// sign-in inside an app's own web view). The page turns what comes back into a Supabase session (01-accounts.js sbOAuth).
@objc(StudyboardSignInPlugin)
public class StudyboardSignInPlugin: CAPPlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate,
                                     ASAuthorizationControllerPresentationContextProviding, ASWebAuthenticationPresentationContextProviding {
    public let identifier = "StudyboardSignInPlugin"
    public let jsName = "StudyboardSignIn"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "apple", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "web", returnType: CAPPluginReturnPromise)
    ]
    private var appleCall: CAPPluginCall?
    private var rawNonce = ""
    private var webSession: ASWebAuthenticationSession?

    // {idToken, nonce, name} once signed in; {} if cancelled; {error} if it failed
    @objc func apple(_ call: CAPPluginCall) {
        let raw = Self.randomNonce()
        let req = ASAuthorizationAppleIDProvider().createRequest()
        req.requestedScopes = [.fullName, .email]
        req.nonce = Self.sha256(raw)   // Apple signs the hash; Supabase checks it against the raw value
        DispatchQueue.main.async {
            self.appleCall?.resolve([:])
            self.appleCall = call; self.rawNonce = raw
            let c = ASAuthorizationController(authorizationRequests: [req])
            c.delegate = self; c.presentationContextProvider = self
            c.performRequests()
        }
    }
    public func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        guard let call = appleCall else { return }
        appleCall = nil
        guard let cred = authorization.credential as? ASAuthorizationAppleIDCredential, let data = cred.identityToken,
              let token = String(data: data, encoding: .utf8) else { return call.resolve(["error": "Apple didn't send a sign-in token."]) }
        // the name only comes the first time someone signs in to the app
        let name = [cred.fullName?.givenName, cred.fullName?.familyName].compactMap { $0 }.joined(separator: " ")
        // Apple's one-time code: the server swaps it for a token it can revoke if the account is ever deleted
        let code = cred.authorizationCode.flatMap { String(data: $0, encoding: .utf8) } ?? ""
        call.resolve(["idToken": token, "nonce": rawNonce, "name": name, "code": code])
    }
    public func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        guard let call = appleCall else { return }
        appleCall = nil
        if let e = error as? ASAuthorizationError, e.code == .canceled { return call.resolve([:]) }
        call.resolve(["error": error.localizedDescription])
    }

    // Opens the provider's https sign-in page; resolves {url} with the studyboard:// address it returns to, or {} if closed
    @objc func web(_ call: CAPPluginCall) {
        guard let s = call.getString("url"), let url = URL(string: s), url.scheme == "https" else { return call.reject("invalid") }
        DispatchQueue.main.async {
            self.webSession?.cancel()
            // (the plugin lives as long as the app, so holding it here is fine)
            let session = ASWebAuthenticationSession(url: url, callbackURLScheme: "studyboard") { back, _ in
                self.webSession = nil
                call.resolve(back.map { ["url": $0.absoluteString] } ?? [:])
            }
            session.presentationContextProvider = self
            self.webSession = session
            if !session.start() { self.webSession = nil; call.resolve([:]) }
        }
    }

    public func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor { anchor() }
    public func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor { anchor() }
    private func anchor() -> ASPresentationAnchor { bridge?.viewController?.view.window ?? UIWindow() }

    private static func randomNonce() -> String {
        var bytes = [UInt8](repeating: 0, count: 32)
        _ = SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes)
        return bytes.map { String(format: "%02x", $0) }.joined()
    }
    private static func sha256(_ s: String) -> String { SHA256.hash(data: Data(s.utf8)).map { String(format: "%02x", $0) }.joined() }
}

// The App Store country of the person's Apple account (Apple's three-letter code, such as "USA"). In the United States the
// App Store lets the app send people to buy Pro on the website; everywhere else Pro is bought with in-app purchase.
@objc(StudyboardStorePlugin)
public class StudyboardStorePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "StudyboardStorePlugin"
    public let jsName = "StudyboardStore"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "storefront", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "linkEligible", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "linkTokens", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "linkNotice", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openBrowser", returnType: CAPPluginReturnPromise)
    ]

    // {country: "USA"}, or {} when the App Store can't say (no account signed in, offline at first launch)
    @objc func storefront(_ call: CAPPluginCall) {
        if #available(iOS 15.0, *) {
            Task {
                if let code = await Storefront.current?.countryCode { return call.resolve(["country": code]) }
                call.resolve(SKPaymentQueue.default().storefront.map { ["country": $0.countryCode] } ?? [:])
            }
        } else {
            call.resolve(SKPaymentQueue.default().storefront.map { ["country": $0.countryCode] } ?? [:])
        }
    }

    // EU: the website as a second way to buy Pro, next to in-app purchase, under Apple's "External Purchases or Offers"
    // entitlement (com.apple.developer.storekit.custom-purchase-link.allowed-regions). Apple's order: the person can make
    // payments, the app is eligible here, Apple's own disclosure sheet when they tap, and only then the website. Needs
    // iOS 26.2 (Apple's minimum for the EU); everything here answers "no" without the entitlement.

    // {value: true} when the website may be offered on this device and App Store country
    @objc func linkEligible(_ call: CAPPluginCall) {
        guard #available(iOS 26.2, *), SKPaymentQueue.canMakePayments() else { return call.resolve(["value": false]) }
        Task { call.resolve(["value": await ExternalPurchaseCustomLink.isEligible]) }
    }

    // Apple's tokens for reporting website sales: {tokens: ["<base64url JSON>", ...]} (the acquisition and services ones
    // that are active; Apple asks for them at launch and before every possible purchase)
    @objc func linkTokens(_ call: CAPPluginCall) {
        guard #available(iOS 26.2, *) else { return call.resolve(["tokens": []]) }
        Task {
            guard await ExternalPurchaseCustomLink.isEligible else { return call.resolve(["tokens": []]) }
            var out: [String] = []
            for type in ["ACQUISITION", "SERVICES"] {
                if let t = try? await ExternalPurchaseCustomLink.token(for: type) { out.append(t.value) }
            }
            call.resolve(["tokens": out])
        }
    }

    // Apple's disclosure sheet, shown when the person taps the website option: {result: "continued" | "cancelled" | "unavailable"}
    @objc func linkNotice(_ call: CAPPluginCall) {
        guard #available(iOS 26.2, *), SKPaymentQueue.canMakePayments() else { return call.resolve(["result": "unavailable"]) }
        Task { @MainActor in
            guard await ExternalPurchaseCustomLink.isEligible else { return call.resolve(["result": "unavailable"]) }
            do {
                let r = try await ExternalPurchaseCustomLink.showNotice(type: .browser)
                call.resolve(["result": r == .continued ? "continued" : "cancelled"])
            } catch {
                call.resolve(["result": "unavailable"])
            }
        }
    }

    // The website in the person's own browser (the disclosure sheet said they're leaving the app)
    @objc func openBrowser(_ call: CAPPluginCall) {
        guard let s = call.getString("url"), let url = URL(string: s), url.scheme == "https" else { return call.reject("invalid") }
        DispatchQueue.main.async { UIApplication.shared.open(url) { ok in call.resolve(["value": ok]) } }
    }
}


// Haptics, from this file rather than the @capacitor/haptics package: this file is always built into the app, so haptics don't
// depend on that package's native code making it in through CocoaPods or Swift packages (a TestFlight build showed it hadn't).
// The same four calls as @capacitor/haptics, so the page uses whichever is there (sbHaptic in src/js/01-helpers.js).
@objc(StudyboardHapticsPlugin)
public class StudyboardHapticsPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "StudyboardHapticsPlugin"
    public let jsName = "StudyboardHaptics"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "impact", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "notification", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "selectionStart", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "selectionChanged", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "selectionEnd", returnType: CAPPluginReturnPromise)
    ]
    private var selection: UISelectionFeedbackGenerator?

    @objc func impact(_ call: CAPPluginCall) {
        let s = (call.getString("style") ?? "MEDIUM").uppercased()
        let style: UIImpactFeedbackGenerator.FeedbackStyle = s == "HEAVY" ? .heavy : s == "LIGHT" ? .light : .medium
        DispatchQueue.main.async {
            let g = UIImpactFeedbackGenerator(style: style)
            g.prepare()
            g.impactOccurred()
            call.resolve()
        }
    }

    @objc func notification(_ call: CAPPluginCall) {
        let t = (call.getString("type") ?? "SUCCESS").uppercased()
        let type: UINotificationFeedbackGenerator.FeedbackType = t == "WARNING" ? .warning : t == "ERROR" ? .error : .success
        DispatchQueue.main.async {
            let g = UINotificationFeedbackGenerator()
            g.prepare()
            g.notificationOccurred(type)
            call.resolve()
        }
    }

    @objc func selectionStart(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.selection = UISelectionFeedbackGenerator()
            self.selection?.prepare()
            call.resolve()
        }
    }

    @objc func selectionChanged(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let g = self.selection ?? UISelectionFeedbackGenerator()
            g.selectionChanged()
            g.prepare()
            call.resolve()
        }
    }

    @objc func selectionEnd(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.selection = nil
            call.resolve()
        }
    }
}

// Sound effects (src/js/01-sfx.js), played by the app rather than the page: iOS mutes a page's sound while the phone is on silent,
// and most students keep it there, so in the app they were never heard. These play on silent too, over whatever else is playing
// (music keeps going: .mixWithOthers), at the level the page asks for. A sound is a recording from the app's own sounds/ folder
// (public/sounds/<file>.mp3) or a short WAV the page made (the prize wheel's ticks, and stand-ins), kept here under its key so
// it's sent once.
@objc(StudyboardSoundsPlugin)
public class StudyboardSoundsPlugin: CAPPlugin, CAPBridgedPlugin, AVAudioPlayerDelegate {
    public let identifier = "StudyboardSoundsPlugin"
    public let jsName = "StudyboardSounds"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "play", returnType: CAPPluginReturnPromise)
    ]
    private var cache: [String: Data] = [:]
    private var playing: [AVAudioPlayer] = []

    private static func fileData(_ name: String) -> Data? {
        guard name.range(of: "^[a-z0-9][a-z0-9/-]{0,60}$", options: .regularExpression) != nil, !name.contains("..") else { return nil }
        guard let base = Bundle.main.resourceURL else { return nil }
        return try? Data(contentsOf: base.appendingPathComponent("public/sounds/" + name + ".mp3"))
    }
    private static func num(_ v: Any?) -> Double? {
        if let n = v as? NSNumber { return n.doubleValue }
        if let d = v as? Double { return d }
        return nil
    }
    // the app's sound: plays on silent, mixed with other apps' sound (set again each time: the page's own audio can change it).
    // Not while the microphone is recording (Record This Class, a presentation): the page has the session in playAndRecord,
    // and moving it to playback takes the microphone away mid-recording. The sound then plays in the recording's session.
    private func takeSound() {
        let s = AVAudioSession.sharedInstance()
        if s.category == .playAndRecord || s.category == .record { return }
        if s.category != .playback || !s.categoryOptions.contains(.mixWithOthers) {
            try? s.setCategory(.playback, mode: .default, options: [.mixWithOthers])
        }
        try? s.setActive(true)
    }

    @objc func play(_ call: CAPPluginCall) {
        let parts = call.getArray("parts", JSObject.self) ?? []
        DispatchQueue.main.async {
            self.takeSound()
            var played = 0
            var missing: [String] = []
            for p in parts {
                var data: Data? = nil
                if let f = p["file"] as? String {
                    data = self.cache["f:" + f] ?? Self.fileData(f)
                    if let d = data { self.cache["f:" + f] = d }
                } else if let k = p["key"] as? String {
                    if let w = p["wav"] as? String, let d = Data(base64Encoded: w), d.count < 3_000_000 { self.cache["k:" + k] = d }
                    data = self.cache["k:" + k]
                    if data == nil { missing.append(k) }
                    // sent ahead of when it's needed (the prize wheel's ticks): kept, not played
                    if (p["prime"] as? Bool) == true { continue }
                }
                guard let d = data, let pl = try? AVAudioPlayer(data: d) else { continue }
                pl.delegate = self
                pl.volume = Float(max(0, min(1, Self.num(p["gain"]) ?? 1)))
                if let r = Self.num(p["rate"]), abs(r - 1) > 0.001 { pl.enableRate = true; pl.rate = Float(max(0.5, min(2, r))) }
                if let pan = Self.num(p["pan"]) { pl.pan = Float(max(-1, min(1, pan))) }
                pl.prepareToPlay()
                let delay = max(0, Self.num(p["delay"]) ?? 0)
                let ok = delay > 0.001 ? pl.play(atTime: pl.deviceCurrentTime + delay) : pl.play()
                if ok {
                    played += 1
                    self.playing.append(pl)
                    // (a burst of coins can't pile up without end)
                    if self.playing.count > 32 { self.playing.removeFirst().stop() }
                }
            }
            call.resolve(["played": played, "missing": missing])
        }
    }

    public func audioPlayerDidFinishPlaying(_ player: AVAudioPlayer, successfully flag: Bool) {
        DispatchQueue.main.async { self.playing.removeAll { $0 === player } }
    }
}

// Background App Refresh: iOS wakes the app now and then while it's in the background (how often is up to iOS: it learns when the
// student opens Studyboard). The page fetches what changed on other devices and sends the widgets the day again
// (window.__sbBgRefresh, src/js/70-widgets.js). register() runs from AppDelegate's didFinishLaunchingWithOptions (ios:stage adds
// that line); the id is in Info.plist's BGTaskSchedulerPermittedIdentifiers and UIBackgroundModes has "fetch".
enum StudyboardBackgroundRefresh {
    static let id = "com.studyboardapp.studyboard.refresh"
    private static var registered = false

    static func register() {
        // School sites in the background (SchoolSafari/StudyboardSchoolBackground.swift), by name so the app builds without it
        if let school = NSClassFromString("StudyboardSchoolBackground") as? NSObject.Type, school.responds(to: NSSelectorFromString("register")) {
            _ = school.perform(NSSelectorFromString("register"))
        }
        guard !registered else { return }
        // a reminder's Mark Done or Snooze can start the app in the background: its handler has to be there before launch ends
        // (after the guard, so a line another change adds above it merges without a conflict; register() runs once at launch)
        MainViewController.installNotifActions()
        registered = BGTaskScheduler.shared.register(forTaskWithIdentifier: id, using: nil) { task in
            guard let task = task as? BGAppRefreshTask else { task.setTaskCompleted(success: false); return }
            handle(task)
        }
        guard registered else { return }
        NotificationCenter.default.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) { _ in schedule() }
    }

    static func schedule() {
        let req = BGAppRefreshTaskRequest(identifier: id)
        req.earliestBeginDate = Date(timeIntervalSinceNow: 30 * 60)
        try? BGTaskScheduler.shared.submit(req)
    }

    private static func handle(_ task: BGAppRefreshTask) {
        schedule()   // the next one
        var finished = false
        let finish: (Bool) -> Void = { ok in
            DispatchQueue.main.async { if !finished { finished = true; task.setTaskCompleted(success: ok) } }
        }
        task.expirationHandler = { finish(false) }
        DispatchQueue.main.async { run(tries: 0, finish) }
    }

    private static func webView() -> WKWebView? {
        func find(_ vc: UIViewController?) -> CAPBridgeViewController? {
            guard let vc = vc else { return nil }
            if let b = vc as? CAPBridgeViewController { return b }
            for c in vc.children { if let b = find(c) { return b } }
            return find(vc.presentedViewController)
        }
        let windows = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.flatMap { $0.windows }
        let roots = ((UIApplication.shared.delegate?.window ?? nil).map { [$0] } ?? []) + windows
        for w in roots { if let b = find(w.rootViewController) { _ = b.view; return b.bridge?.webView } }
        return nil
    }

    // The page may still be loading (iOS can start the app just for this): asked again each second, for up to 12 seconds
    private static func run(tries: Int, _ finish: @escaping (Bool) -> Void) {
        guard let web = webView() else {
            if tries < 12 { DispatchQueue.main.asyncAfter(deadline: .now() + 1) { run(tries: tries + 1, finish) } } else { finish(false) }
            return
        }
        let js = "if (typeof window.__sbBgRefresh !== 'function') return 'loading'; return await window.__sbBgRefresh();"
        web.callAsyncJavaScript(js, arguments: [:], in: nil, in: .page) { result in
            if case .success(let v) = result, (v as? String) == "loading" {
                if tries < 12 { DispatchQueue.main.asyncAfter(deadline: .now() + 1) { run(tries: tries + 1, finish) } } else { finish(false) }
                return
            }
            if case .success = result { finish(true) } else { finish(false) }
        }
    }
}
