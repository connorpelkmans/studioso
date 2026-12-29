// UNTESTED: written without compiler access
import Foundation
import Capacitor
import ActivityKit
import UserNotifications
import SwiftUI
import AVFoundation
#if canImport(AlarmKit)
import AlarmKit
#endif

@objc(StudyboardFocusActivityPlugin)
public class StudyboardFocusActivityPlugin: CAPPlugin, CAPBridgedPlugin, NotificationHandlerProtocol {
    public let identifier = "StudyboardFocusActivityPlugin"
    public let jsName = "StudyboardFocusActivity"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "available", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "show", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "end", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "take", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "hasSound", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "alarm", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "preview", returnType: CAPPluginReturnPromise)
    ]
    private var watch: NSObjectProtocol?
    private var player: AVAudioPlayer?

    // "Play Test Sound" in the timer settings. The page's own sound is muted while the phone is on silent, so the test plays here,
    // like an alarm (it rings through silent mode), then gives the sound back to whatever was playing before.
    @objc func preview(_ call: CAPPluginCall) {
        guard let b64 = call.getString("wav"), let data = Data(base64Encoded: b64), data.count < 3_000_000 else { return call.resolve(["played": false]) }
        DispatchQueue.main.async {
            let session = AVAudioSession.sharedInstance()
            let before = session.category
            // the microphone is recording (Record This Class): play in its session, and leave the session as it is after
            let recording = before == .playAndRecord || before == .record
            do {
                if !recording {
                    try session.setCategory(.playback, mode: .default, options: [.duckOthers])
                    try session.setActive(true)
                }
                let p = try AVAudioPlayer(data: data)
                p.prepareToPlay()
                guard p.play() else { throw NSError(domain: "preview", code: 1) }
                self.player = p
                DispatchQueue.main.asyncAfter(deadline: .now() + p.duration + 0.3) { [weak self] in
                    guard let self = self, self.player === p else { return }
                    self.player = nil
                    if recording { return }
                    try? session.setActive(false, options: .notifyOthersOnDeactivation)
                    try? session.setCategory(before)
                }
                call.resolve(["played": true])
            } catch {
                if !recording { try? session.setCategory(before) }
                call.resolve(["played": false])
            }
        }
    }

    override public func load() {
        // the session-end alarm also rings with the app open (iOS keeps an open app's notifications quiet otherwise)
        if bridge?.notificationRouter.localNotificationHandler == nil { bridge?.notificationRouter.localNotificationHandler = self }
        // a button on the Lock Screen was pressed while the app is running: tell the page
        watch = NotificationCenter.default.addObserver(forName: Notification.Name("sbFocusAction"), object: nil, queue: .main) { [weak self] _ in
            self?.notifyListeners("action", data: [:])
        }
    }

    public func willPresent(notification: UNNotification) -> UNNotificationPresentationOptions {
        // in the app the page shows its own "session complete" sheet, so only the sound
        notification.request.identifier == StudyboardFocusAlarm.id ? [.sound, .list] : []
    }
    public func didReceive(response: UNNotificationResponse) {}

    private static func soundName(_ s: String?) -> String? {
        // the page names its sounds "sb2-..." since they were remade (older apps' pages said "sb-...")
        guard let s = s, s.range(of: "^sb2?-[a-z0-9-]{1,40}\\.wav$", options: .regularExpression) != nil else { return nil }
        return s
    }
    @objc func hasSound(_ call: CAPPluginCall) {
        guard let n = Self.soundName(call.getString("name")), let dir = StudyboardFocusAlarm.soundsDir() else { return call.resolve(["value": false]) }
        call.resolve(["value": FileManager.default.fileExists(atPath: dir.appendingPathComponent(n).path)])
    }
    // Ask once to ring at the end of a session, and save the alarm sound (a short .wav the page makes) for it to use
    @objc func alarm(_ call: CAPPluginCall) {
        if call.getString("name") == "none" { UserDefaults.standard.set("none", forKey: StudyboardFocusAlarm.soundKey) }
        else if let n = Self.soundName(call.getString("name")), let dir = StudyboardFocusAlarm.soundsDir() {
            let f = dir.appendingPathComponent(n)
            if let b64 = call.getString("wav"), let data = Data(base64Encoded: b64), data.count < 3_000_000, !FileManager.default.fileExists(atPath: f.path) {
                try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
                // older sounds go, so they don't pile up as the sound or volume changes
                for old in (try? FileManager.default.contentsOfDirectory(atPath: dir.path)) ?? [] where old.hasPrefix("sb-") || old.hasPrefix("sb2-") { try? FileManager.default.removeItem(at: dir.appendingPathComponent(old)) }
                try? data.write(to: f)
            }
            if FileManager.default.fileExists(atPath: f.path) { UserDefaults.standard.set(n, forKey: StudyboardFocusAlarm.soundKey) }
        }
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { ok, _ in
            // and, on iOS 26+, to set real alarms (asked once)
            StudyboardAlarmKit.ask { alarms in call.resolve(["allowed": ok || alarms]) }
        }
    }

    // The Lock Screen button presses not yet applied in the app (oldest first), cleared as they're handed over
    @objc func take(_ call: CAPPluginCall) {
        let d = UserDefaults.standard, q = d.array(forKey: "sbFocusActions") as? [[String: Any]] ?? []
        d.removeObject(forKey: "sbFocusActions")
        call.resolve(["actions": q])
    }

    private static let modes: Set<String> = ["focus", "short", "long"]
    private static func clip(_ s: String?, _ n: Int) -> String { String((s ?? "").prefix(n)) }

    @available(iOS 16.1, *)
    private static func plan(_ raw: JSArray?) -> [StudyboardFocusAttributes.Step] {
        (raw ?? []).prefix(8).compactMap { v in
            guard let o = v as? JSObject, let m = o["mode"] as? String, modes.contains(m) else { return nil }
            let t = (o["total"] as? Int) ?? Int((o["total"] as? Double) ?? 1500)
            return StudyboardFocusAttributes.Step(mode: m, label: clip(o["label"] as? String, 24), total: max(60, min(6 * 3600, t)),
                                                  session: (o["session"] as? Int).flatMap { (1...12).contains($0) ? $0 : nil })
        }
    }

    @objc func available(_ call: CAPPluginCall) {
        if #available(iOS 16.2, *) { call.resolve(["value": ActivityAuthorizationInfo().areActivitiesEnabled]) }
        else { call.resolve(["value": false]) }
    }

    @objc func show(_ call: CAPPluginCall) {
        let mode = call.getString("mode") ?? "focus"
        guard Self.modes.contains(mode) else { return call.reject("invalid") }
        // a button was pressed that the page hasn't heard of yet: what it's sending is from before that, and would undo it. The page
        // sends again once it has taken the press
        if SBFocusLive.waiting { return call.resolve(["shown": true]) }
        // the alarm, whether or not Live Activities are on
        let alarmMs = (call.getBool("running") ?? false) ? (call.getDouble("endsAt") ?? 0) : 0
        StudyboardFocusAlarm.sync(mode: mode, endsAt: alarmMs > 0 ? Date(timeIntervalSince1970: alarmMs / 1000) : nil)
        // what Siri reads to pause, resume or stop the timer, whether or not Live Activities are on
        let mTotal = max(60, min(6 * 3600, call.getInt("total") ?? 1500))
        SBFocusMirror.save(SBFocusMirror(mode: mode, running: alarmMs > 0, endsAt: alarmMs, left: alarmMs > 0 ? 0 : max(1, min(mTotal, call.getInt("left") ?? mTotal)),
                                         total: mTotal, task: Self.clip(call.getString("task"), 80)))
        guard #available(iOS 16.2, *), ActivityAuthorizationInfo().areActivitiesEnabled else { return call.resolve(["shown": false]) }
        let running = call.getBool("running") ?? false
        let total = max(60, min(6 * 3600, call.getInt("total") ?? 1500))
        let now = Date()
        var endsAt = now, startedAt = now, pausedLeft = 0
        if running {
            let ms = call.getDouble("endsAt") ?? 0
            endsAt = Date(timeIntervalSince1970: ms / 1000)
            guard endsAt > now, endsAt.timeIntervalSince(now) <= Double(total) + 5 else { return call.reject("invalid") }
            startedAt = endsAt.addingTimeInterval(-Double(total))
        } else {
            pausedLeft = max(1, min(total, call.getInt("left") ?? total))
            endsAt = now.addingTimeInterval(Double(pausedLeft))
        }
        let accentIn = call.getString("accent") ?? ""
        let accent = accentIn.range(of: "^#[0-9A-Fa-f]{6}$", options: .regularExpression) != nil ? accentIn : "#E5533D"
        var state = StudyboardFocusAttributes.ContentState(mode: mode, label: Self.clip(call.getString("label"), 24), task: Self.clip(call.getString("task"), 80),
                                                           startedAt: startedAt, endsAt: endsAt, pausedLeft: pausedLeft, total: total,
                                                           plan: Self.plan(call.getArray("plan")))
        // sent on a break too (with no session), so skipping on to the next focus session can still say "of 4"
        if let of = call.getInt("sessions"), (1...12).contains(of) {
            state.sessions = of
            if let n = call.getInt("session"), (1...of).contains(n) { state.session = n }
        }
        let content = ActivityContent(state: state, staleDate: running ? endsAt : nil)
        Task {
            if let current = Activity<StudyboardFocusAttributes>.activities.first {
                if !SBFocusLive.waiting { await current.update(content) }
                call.resolve(["shown": true])
            } else {
                do {
                    _ = try Activity.request(attributes: StudyboardFocusAttributes(accent: accent), content: content, pushType: nil)
                    call.resolve(["shown": true])
                } catch {
                    call.resolve(["shown": false])
                }
            }
        }
    }

    @objc func end(_ call: CAPPluginCall) {
        StudyboardFocusAlarm.sync(mode: "focus", endsAt: nil)
        SBFocusMirror.save(nil)
        guard #available(iOS 16.2, *) else { return call.resolve() }
        Task {
            for a in Activity<StudyboardFocusAttributes>.activities { await a.end(nil, dismissalPolicy: .immediate) }
            call.resolve()
        }
    }
}

// The end of a session as a real alarm (iOS 26+, AlarmKit): it rings through silent mode and Focus, with the system's full-screen
// alert and Stop button, like the Clock app's timer. One alarm at a time, replaced whenever the session changes.
@objc(StudyboardAlarmKit) public class StudyboardAlarmKit: NSObject {
    // whether this phone takes real alarms and Studyboard may set them
    @objc public static func ready() -> NSNumber {
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) { return NSNumber(value: AlarmManager.shared.authorizationState == .authorized && !StudyboardFocusAlarm.silent) }
        #endif
        return NSNumber(value: false)
    }

    public static func ask(_ done: @escaping (Bool) -> Void) {
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) {
            let m = AlarmManager.shared
            if m.authorizationState != .notDetermined { return done(m.authorizationState == .authorized) }
            Task { let st = try? await m.requestAuthorization(); done(st == .authorized) }
            return
        }
        #endif
        done(false)
    }

    // ring at endsAt for a session in this mode, or none (nil); changes are applied one after another
    @MainActor private static var last: Task<Void, Never>?
    @objc(syncMode:endsAt:) public static func sync(mode: NSString, endsAt: NSDate?) {
        #if canImport(AlarmKit)
        guard #available(iOS 26.0, *) else { return }
        let m = String(mode), at = endsAt as Date?
        Task { @MainActor in
            let prev = last
            last = Task { await prev?.value; await StudyboardAlarms.sync(m, at) }
        }
        #endif
    }
}

#if canImport(AlarmKit)
@available(iOS 26.0, *)
struct StudyboardAlarmData: AlarmMetadata {}

@available(iOS 26.0, *)
enum StudyboardAlarms {
    static let key = "sbAlarmKitId"
    static func sync(_ mode: String, _ endsAt: Date?) async {
        let m = AlarmManager.shared, d = UserDefaults.standard
        if let s = d.string(forKey: key), let old = UUID(uuidString: s) { try? m.cancel(id: old); d.removeObject(forKey: key) }
        guard let endsAt = endsAt, endsAt.timeIntervalSinceNow > 1, m.authorizationState == .authorized, !StudyboardFocusAlarm.silent else { return }
        let title: LocalizedStringResource = mode == "focus" ? "Focus Session Complete" : "Break's Over"
        // iOS 26.1 brought the system's own Stop button; 26.0 needs it spelled out
        let alert: AlarmPresentation.Alert
        if #available(iOS 26.1, *) {
            alert = AlarmPresentation.Alert(title: title, secondaryButton: nil, secondaryButtonBehavior: nil)
        } else {
            alert = AlarmPresentation.Alert(title: title, stopButton: AlarmButton(text: "Stop", textColor: .white, systemImageName: "stop.fill"),
                                            secondaryButton: nil, secondaryButtonBehavior: nil)
        }
        let attributes = AlarmAttributes<StudyboardAlarmData>(presentation: AlarmPresentation(alert: alert), metadata: StudyboardAlarmData(),
                                                              tintColor: Color(red: 0.89, green: 0.32, blue: 0.23))
        // the alarm sound you picked (saved by the app in Library/Sounds), else the system's
        let name = d.string(forKey: StudyboardFocusAlarm.soundKey) ?? ""
        let sound: AlertConfiguration.AlertSound = name.isEmpty ? .default : .named(name)
        let config = AlarmManager.AlarmConfiguration<StudyboardAlarmData>.alarm(schedule: .fixed(endsAt), attributes: attributes,
                                                                               stopIntent: nil, secondaryIntent: nil, sound: sound)
        let id = UUID()
        do { _ = try await m.schedule(id: id, configuration: config); d.set(id.uuidString, forKey: key) } catch {}
    }
}
#endif
