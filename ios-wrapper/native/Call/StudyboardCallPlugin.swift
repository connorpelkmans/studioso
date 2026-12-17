// UNTESTED: written without compiler access, and without the WebRTC package (README-IOS.md 3i)
// Group voice calls on iPhone and iPad. The page (src/js/98-calls.js) keeps all of the Cloudflare Realtime negotiation in JavaScript;
// this plugin stands in for the browser's RTCPeerConnection and owns the microphone and the sound natively, so the call keeps going
// with the screen locked or the app in the background (UIBackgroundModes: audio). It also draws the call's Live Activity
// (StudyboardCallWidget.swift), records the student's OWN mic in parts for call notes, and tells the page about phone-call
// interruptions. No CallKit: the call doesn't look like a phone call.
//
// WebRTC comes from the Swift package https://github.com/stasel/WebRTC (product "WebRTC", exact version 159.0.0), added to the App
// target by npm run ios:stage (scripts/ios-call.js). Without it this file still builds: available() says false and the page uses the
// web view's own WebRTC (which stops when the app goes to the background).
// Target: App, with StudyboardCallAttributes.swift (App and widget).
//
// JS (native-bridge.js section 14, window.StudyboardNative.call), plugin "StudyboardCall". Every method rejects on failure; the bridge
// turns that into false / null.
//   available()                       -> {value}
//   open({iceServers, title})         -> {value}   false when the mic is refused
//   addMic()                          -> {value}
//   createOffer() / createAnswer()    -> {type, sdp}
//   setLocal({type, sdp}) / setRemote({type, sdp}) -> {value}
//   micMid()                          -> {mid}     "" until negotiated
//   mute({on})                        -> {value}
//   volume({mid, v})                  -> {value}   v 0..1
//   levels()                          -> {me, mids: {mid: level}}   0..1, from the connection's stats
//   notes({on})                       -> {value}
//   status({title, sub, muted, talking, count}) -> {value}   true when the Live Activity shows
//   close()                           -> {value}
//   event "event": {type: "state", state} | {type: "action", action} | {type: "chunk", b64, mime, at, ms} | {type: "interrupted"} | {type: "resumed"}
import Foundation
import Capacitor
import AVFoundation
import ActivityKit
#if canImport(WebRTC)
import WebRTC
#endif

@objc(StudyboardCallPlugin)
public class StudyboardCallPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "StudyboardCallPlugin"
    public let jsName = "StudyboardCall"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "available", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "open", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "addMic", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "createOffer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "createAnswer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setLocal", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setRemote", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "micMid", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "mute", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "volume", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "levels", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "notes", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "close", returnType: CAPPluginReturnPromise)
    ]

    // every call change happens on this one queue, in order
    private let q = DispatchQueue(label: "studyboard.call")
    private var watchers: [NSObjectProtocol] = []
    private var muted = false
    private var started = Date()
    private var notes: SBCallNotes?
    private var notesOn = false
    #if canImport(WebRTC)
    private static var factory: RTCPeerConnectionFactory?
    private var pc: RTCPeerConnection?
    private var peer: SBCallPeer?
    private var mic: RTCRtpTransceiver?
    private var micTrack: RTCAudioTrack?
    #endif

    override public func load() {
        // a call the app didn't end (it was closed or crashed mid-call) leaves no card behind
        endCard()
        let nc = NotificationCenter.default
        // Mute / Unmute / Leave on the Lock Screen or in the Dynamic Island (StudyboardCallControl): done here at once, since the page
        // may be asleep with the screen locked, then the page is told
        watchers.append(nc.addObserver(forName: SBCallLive.changed, object: nil, queue: .main) { [weak self] n in
            guard let self = self, let a = n.userInfo?["action"] as? String, SBCallLive.actions.contains(a) else { return }
            self.q.async {
                if a == "leave" { self.closeAll() } else { self.setMuted(a == "mute") }
                self.emit(["type": "action", "action": a])
            }
        })
        // an incoming phone call, Siri, an alarm: the system takes the audio for a while
        watchers.append(nc.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: .main) { [weak self] n in
            guard let self = self, self.isOpen, let raw = n.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt,
                  let type = AVAudioSession.InterruptionType(rawValue: raw) else { return }
            if type == .began {
                // the part so far is handed over; notes go on after the interruption
                self.q.async { self.notes?.stop() }
                self.emit(["type": "interrupted"])
            } else {
                // WebRTC's own audio session takes the audio back by itself; the session is made active again in case it didn't
                try? AVAudioSession.sharedInstance().setActive(true)
                self.q.async { if self.notesOn, !self.muted, self.isOpen { self.startNotes() } }
                self.emit(["type": "resumed"])
            }
        })
    }

    deinit { watchers.forEach { NotificationCenter.default.removeObserver($0) } }

    private func emit(_ data: [String: Any]) {
        DispatchQueue.main.async { [weak self] in self?.notifyListeners("event", data: data) }
    }

    private var isOpen: Bool {
        #if canImport(WebRTC)
        return pc != nil
        #else
        return false
        #endif
    }

    @objc func available(_ call: CAPPluginCall) {
        #if canImport(WebRTC)
        call.resolve(["value": true])
        #else
        call.resolve(["value": false])
        #endif
    }

    // MARK: the connection

    @objc func open(_ call: CAPPluginCall) {
        #if canImport(WebRTC)
        let servers: [RTCIceServer] = (call.getArray("iceServers") ?? []).prefix(6).compactMap { v in
            guard let o = v as? JSObject else { return nil }
            let raw = o["urls"]
            let urls = ((raw as? [Any])?.compactMap { $0 as? String } ?? [raw as? String].compactMap { $0 })
                .filter { $0.hasPrefix("stun:") || $0.hasPrefix("turn:") || $0.hasPrefix("turns:") }
            guard !urls.isEmpty else { return nil }
            return RTCIceServer(urlStrings: Array(urls.prefix(6)), username: o["username"] as? String, credential: o["credential"] as? String)
        }
        let title = String((call.getString("title") ?? "").prefix(80))
        AVAudioSession.sharedInstance().requestRecordPermission { [weak self] granted in
            guard let self = self else { return }
            guard granted else { return call.resolve(["value": false]) }
            self.q.async {
                self.closeAll()
                do { try self.startAudio() } catch { return call.reject("audio") }
                if Self.factory == nil {
                    _ = RTCInitializeSSL()
                    Self.factory = RTCPeerConnectionFactory(encoderFactory: RTCDefaultVideoEncoderFactory(), decoderFactory: RTCDefaultVideoDecoderFactory())
                }
                let cfg = RTCConfiguration()
                cfg.iceServers = servers
                cfg.sdpSemantics = .unifiedPlan
                cfg.bundlePolicy = .maxBundle
                cfg.rtcpMuxPolicy = .require
                cfg.continualGatheringPolicy = .gatherContinually
                let peer = SBCallPeer { [weak self] state in self?.emit(["type": "state", "state": state]) }
                guard let f = Self.factory,
                      let pc = f.peerConnection(with: cfg, constraints: RTCMediaConstraints(mandatoryConstraints: nil, optionalConstraints: nil), delegate: peer) else {
                    self.stopAudio()
                    return call.reject("peer")
                }
                self.pc = pc
                self.peer = peer
                self.muted = false
                self.started = Date()
                self.showCard(title: title, sub: "", talking: "", count: 1)
                call.resolve(["value": true])
            }
        }
        #else
        call.reject("WebRTC isn't in this build")
        #endif
    }

    // The audio session WebRTC plays and records through: voice chat (echo cancelling), Bluetooth and AirPods, the loudspeaker
    // rather than the earpiece when nothing is connected
    private func startAudio() throws {
        #if canImport(WebRTC)
        let cfg = RTCAudioSessionConfiguration.webRTC()
        cfg.category = AVAudioSession.Category.playAndRecord.rawValue
        cfg.mode = AVAudioSession.Mode.voiceChat.rawValue
        cfg.categoryOptions = [.allowBluetooth, .allowBluetoothA2DP, .defaultToSpeaker]
        RTCAudioSessionConfiguration.setWebRTC(cfg)
        let s = RTCAudioSession.sharedInstance()
        s.lockForConfiguration()
        defer { s.unlockForConfiguration() }
        try s.setConfiguration(cfg, active: true)
        #endif
    }

    private func stopAudio() {
        #if canImport(WebRTC)
        let s = RTCAudioSession.sharedInstance()
        s.lockForConfiguration()
        try? s.setActive(false)
        s.unlockForConfiguration()
        #endif
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }

    @objc func addMic(_ call: CAPPluginCall) {
        #if canImport(WebRTC)
        q.async {
            guard let pc = self.pc, let f = Self.factory else { return call.reject("closed") }
            if self.mic != nil { return call.resolve(["value": true]) }
            let source = f.audioSource(with: RTCMediaConstraints(mandatoryConstraints: nil, optionalConstraints: nil))
            let track = f.audioTrack(with: source, trackId: "sb-mic")
            track.isEnabled = !self.muted
            let ini = RTCRtpTransceiverInit()
            ini.direction = .sendOnly
            ini.streamIds = ["sb"]
            guard let t = pc.addTransceiver(with: track, init: ini) else { return call.reject("mic") }
            self.mic = t
            self.micTrack = track
            call.resolve(["value": true])
        }
        #else
        call.reject("WebRTC isn't in this build")
        #endif
    }

    @objc func createOffer(_ call: CAPPluginCall) { describe(call, offer: true) }
    @objc func createAnswer(_ call: CAPPluginCall) { describe(call, offer: false) }

    private func describe(_ call: CAPPluginCall, offer: Bool) {
        #if canImport(WebRTC)
        q.async {
            guard let pc = self.pc else { return call.reject("closed") }
            let c = RTCMediaConstraints(mandatoryConstraints: nil, optionalConstraints: nil)
            let done: (RTCSessionDescription?, Error?) -> Void = { d, _ in
                guard let d = d else { return call.reject(offer ? "offer" : "answer") }
                call.resolve(["type": offer ? "offer" : "answer", "sdp": d.sdp])
            }
            if offer { pc.offer(for: c, completionHandler: done) } else { pc.answer(for: c, completionHandler: done) }
        }
        #else
        call.reject("WebRTC isn't in this build")
        #endif
    }

    @objc func setLocal(_ call: CAPPluginCall) { apply(call, local: true) }
    @objc func setRemote(_ call: CAPPluginCall) { apply(call, local: false) }

    private func apply(_ call: CAPPluginCall, local: Bool) {
        #if canImport(WebRTC)
        guard let type = call.getString("type"), ["offer", "answer"].contains(type), let sdp = call.getString("sdp"), !sdp.isEmpty, sdp.utf8.count < 200_000 else {
            return call.reject("invalid")
        }
        q.async {
            guard let pc = self.pc else { return call.reject("closed") }
            let d = RTCSessionDescription(type: type == "offer" ? .offer : .answer, sdp: sdp)
            let done: (Error?) -> Void = { e in e == nil ? call.resolve(["value": true]) : call.reject(local ? "local" : "remote") }
            if local { pc.setLocalDescription(d, completionHandler: done) } else { pc.setRemoteDescription(d, completionHandler: done) }
        }
        #else
        call.reject("WebRTC isn't in this build")
        #endif
    }

    @objc func micMid(_ call: CAPPluginCall) {
        #if canImport(WebRTC)
        q.async { call.resolve(["mid": self.mic?.mid ?? ""]) }
        #else
        call.resolve(["mid": ""])
        #endif
    }

    // MARK: sound

    @objc func mute(_ call: CAPPluginCall) {
        let on = call.getBool("on") ?? true
        q.async {
            self.setMuted(on)
            call.resolve(["value": true])
        }
    }

    // only the mic track: the session (and everyone else's voices) carries on. Call notes never record while muted: the part so
    // far is finished, and a new one starts on unmute.
    private func setMuted(_ on: Bool) {
        muted = on
        #if canImport(WebRTC)
        micTrack?.isEnabled = !on
        #endif
        if on { notes?.stop() } else if notesOn, isOpen { startNotes() }
    }

    @objc func volume(_ call: CAPPluginCall) {
        #if canImport(WebRTC)
        guard let mid = call.getString("mid"), mid.range(of: "^[\\w-]{1,16}$", options: .regularExpression) != nil else { return call.reject("invalid") }
        let v = max(0, min(1, call.getDouble("v") ?? 1))
        q.async {
            guard let t = self.pc?.transceivers.first(where: { $0.mid == mid }), let track = t.receiver.track as? RTCAudioTrack else { return call.reject("none") }
            // the remote track's own gain (1 = as sent)
            track.source.volume = v
            call.resolve(["value": true])
        }
        #else
        call.reject("WebRTC isn't in this build")
        #endif
    }

    // How loud each voice is right now, for the speaking rings: the student's own from the mic's "media-source" stats, everyone
    // else's from each incoming track's "inbound-rtp" stats, by the mid of the transceiver it arrives on
    @objc func levels(_ call: CAPPluginCall) {
        #if canImport(WebRTC)
        q.async {
            guard let pc = self.pc else { return call.reject("closed") }
            var byTrack: [String: String] = [:]
            for t in pc.transceivers { if let id = t.receiver.track?.trackId, !t.mid.isEmpty { byTrack[id] = t.mid } }
            let muted = self.muted
            pc.statistics { report in
                var me = 0.0
                var mids: [String: Double] = [:]
                for (_, s) in report.statistics {
                    guard (s.values["kind"] as? String) == "audio", let level = (s.values["audioLevel"] as? NSNumber)?.doubleValue else { continue }
                    if s.type == "media-source" { me = max(me, level) }
                    else if s.type == "inbound-rtp" {
                        let mid = (s.values["mid"] as? String) ?? (s.values["trackIdentifier"] as? String).flatMap { byTrack[$0] } ?? ""
                        if !mid.isEmpty { mids[mid] = max(0, min(1, level)) }
                    }
                }
                call.resolve(["me": muted ? 0 : max(0, min(1, me)), "mids": mids])
            }
        }
        #else
        call.reject("WebRTC isn't in this build")
        #endif
    }

    // MARK: call notes

    @objc func notes(_ call: CAPPluginCall) {
        let on = call.getBool("on") ?? false
        q.async {
            self.notesOn = on && self.isOpen
            if self.notesOn { if !self.muted { self.startNotes() } } else { self.notes?.stop(); self.notes = nil }
            call.resolve(["value": on == self.notesOn])
        }
    }

    private func startNotes() {
        if notes == nil {
            notes = SBCallNotes { [weak self] part in
                self?.emit(["type": "chunk", "b64": part.data.base64EncodedString(), "mime": "audio/mp4", "at": part.at, "ms": part.ms])
            }
        }
        notes?.start()
    }

    // MARK: the Live Activity

    @objc func status(_ call: CAPPluginCall) {
        let clip = { (k: String) in String((call.getString(k) ?? "").trimmingCharacters(in: .whitespacesAndNewlines).prefix(80)) }
        let title = clip("title"), sub = clip("sub"), talking = clip("talking")
        let count = max(0, min(500, call.getInt("count") ?? 1))
        let m = call.getBool("muted")
        q.async {
            // the page's muted is the truth: the mic follows it, so the card never says Muted while the mic is on
            if let m = m, m != self.muted { self.setMuted(m) }
            guard self.isOpen else { return call.resolve(["value": false]) }
            self.showCard(title: title, sub: sub, talking: talking, count: count) { shown in call.resolve(["value": shown]) }
        }
    }

    private func showCard(title: String, sub: String, talking: String, count: Int, done: ((Bool) -> Void)? = nil) {
        guard #available(iOS 16.2, *), ActivityAuthorizationInfo().areActivitiesEnabled else { done?(false); return }
        let state = StudyboardCallAttributes.ContentState(title: title, sub: sub, muted: muted, talking: talking, count: count)
        let content = ActivityContent(state: state, staleDate: nil)
        let started = self.started
        Task {
            if let a = Activity<StudyboardCallAttributes>.activities.first {
                await a.update(content)
                done?(true)
            } else {
                do {
                    _ = try Activity.request(attributes: StudyboardCallAttributes(started: started), content: content, pushType: nil)
                    done?(true)
                } catch { done?(false) }
            }
        }
    }

    private func endCard() {
        guard #available(iOS 16.2, *) else { return }
        Task { for a in Activity<StudyboardCallAttributes>.activities { await a.end(nil, dismissalPolicy: .immediate) } }
    }

    // MARK: the end

    @objc func close(_ call: CAPPluginCall) {
        q.async {
            self.closeAll()
            call.resolve(["value": true])
        }
    }

    // ends everything: notes (the last part is still handed over), the connection, the audio session and the card. Safe to call twice.
    private func closeAll() {
        notesOn = false
        notes?.stop()
        notes = nil
        #if canImport(WebRTC)
        let old = pc
        micTrack?.isEnabled = false
        // the delegate goes first, so closing doesn't report "closed" a second time
        pc = nil
        peer = nil
        old?.close()
        mic = nil
        micTrack = nil
        if old != nil { stopAudio(); emit(["type": "state", "state": "closed"]) }
        #endif
        endCard()
    }
}

#if canImport(WebRTC)
// The connection's delegate: only its overall state matters to the page; tracks play by themselves through WebRTC's audio
final class SBCallPeer: NSObject, RTCPeerConnectionDelegate {
    private let onState: (String) -> Void
    private var last = ""
    init(_ onState: @escaping (String) -> Void) { self.onState = onState }

    func peerConnection(_ peerConnection: RTCPeerConnection, didChange newState: RTCPeerConnectionState) {
        let s: String
        switch newState {
        case .connected: s = "connected"
        case .disconnected: s = "disconnected"
        case .failed: s = "failed"
        case .closed: s = "closed"
        default: return
        }
        if s == last { return }
        last = s
        onState(s)
    }
    func peerConnection(_ peerConnection: RTCPeerConnection, didChange stateChanged: RTCSignalingState) {}
    func peerConnection(_ peerConnection: RTCPeerConnection, didAdd stream: RTCMediaStream) {}
    func peerConnection(_ peerConnection: RTCPeerConnection, didRemove stream: RTCMediaStream) {}
    func peerConnectionShouldNegotiate(_ peerConnection: RTCPeerConnection) {}
    func peerConnection(_ peerConnection: RTCPeerConnection, didChange newState: RTCIceConnectionState) {}
    func peerConnection(_ peerConnection: RTCPeerConnection, didChange newState: RTCIceGatheringState) {}
    func peerConnection(_ peerConnection: RTCPeerConnection, didGenerate candidate: RTCIceCandidate) {}
    func peerConnection(_ peerConnection: RTCPeerConnection, didRemove candidates: [RTCIceCandidate]) {}
    func peerConnection(_ peerConnection: RTCPeerConnection, didOpen dataChannel: RTCDataChannel) {}
}
#endif

// Call notes: the student's own mic, recorded in parts of about 20 to 30 seconds (cut at a pause where there is one), each a
// complete .m4a (AAC) file handed to the page to transcribe. An AVAudioRecorder on the same playAndRecord session WebRTC uses: it
// hears the mic before WebRTC's processing, so only the student's own voice is in it, never the others' (they come out of the
// speaker, and voice chat mode's echo cancelling isn't applied here, so with the loudspeaker on some of the others may be faintly
// heard; headphones avoid it). UNTESTED: whether iOS gives this recorder the mic alongside WebRTC's voice-processing unit must be
// checked on a device (README-IOS.md 3i); if it records silence, take the parts from WebRTC's audio processing instead.
final class SBCallNotes: NSObject, AVAudioRecorderDelegate {
    struct Part { let data: Data; let at: Double; let ms: Int }
    private static let minSecs = 20.0, maxSecs = 30.0, quietDb: Float = -42, quietSecs = 0.4
    private let onPart: (Part) -> Void
    private var rec: AVAudioRecorder?
    private var url: URL?
    private var began = Date()
    private var quietSince: Date?
    private var timer: DispatchSourceTimer?
    private let q = DispatchQueue(label: "studyboard.call.notes")

    init(_ onPart: @escaping (Part) -> Void) { self.onPart = onPart }

    func start() { q.async { if self.rec == nil { self.next() } } }
    // hands over the part so far and stops (muted, interrupted, notes off, call over)
    func stop() { q.async { self.finish(self.take()); self.timer?.cancel(); self.timer = nil } }
    // hands over the part so far and goes on with a new one
    func cut() { q.async { if self.rec != nil { let old = self.take(); self.next(); self.finish(old) } } }

    private func next() {
        let u = FileManager.default.temporaryDirectory.appendingPathComponent("sb-call-\(UUID().uuidString).m4a")
        let settings: [String: Any] = [AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 16000, AVNumberOfChannelsKey: 1,
                                       AVEncoderBitRateKey: 32000, AVEncoderAudioQualityKey: AVAudioQuality.medium.rawValue]
        guard let r = try? AVAudioRecorder(url: u, settings: settings) else { return }
        r.isMeteringEnabled = true
        guard r.record() else { try? FileManager.default.removeItem(at: u); return }
        rec = r; url = u; began = Date(); quietSince = nil
        if timer == nil {
            let t = DispatchSource.makeTimerSource(queue: q)
            t.schedule(deadline: .now() + 0.1, repeating: 0.1)
            t.setEventHandler { [weak self] in self?.tick() }
            t.resume()
            timer = t
        }
    }

    // every tenth of a second: cut after 20 s at the first pause, or at 30 s whatever
    private func tick() {
        guard let r = rec else { return }
        r.updateMeters()
        let secs = Date().timeIntervalSince(began)
        if r.averagePower(forChannel: 0) < Self.quietDb { quietSince = quietSince ?? Date() } else { quietSince = nil }
        let paused = quietSince.map { Date().timeIntervalSince($0) >= Self.quietSecs } ?? false
        if secs >= Self.maxSecs || (secs >= Self.minSecs && paused) { cut() }
    }

    private func take() -> (URL, Date, AVAudioRecorder)? {
        guard let r = rec, let u = url else { return nil }
        rec = nil; url = nil
        return (u, began, r)
    }

    private func finish(_ p: (URL, Date, AVAudioRecorder)?) {
        guard let p = p else { return }
        let (u, at, r) = p
        let ms = Int(r.currentTime * 1000)
        r.stop()
        defer { try? FileManager.default.removeItem(at: u) }
        // a part under 0.7 s is a tap of the mute button, not speech
        guard ms >= 700, let data = try? Data(contentsOf: u), !data.isEmpty, data.count < 3_000_000 else { return }
        onPart(Part(data: data, at: at.timeIntervalSince1970 * 1000, ms: ms))
    }
}
