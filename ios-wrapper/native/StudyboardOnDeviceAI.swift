// UNTESTED: written without compiler access, against Apple's iOS 27 SDK documentation. Build it in Xcode 27 or later (it uses
// iOS 27 symbols behind #available, so it needs the iOS 27 SDK) and test on an iPhone with Apple Intelligence, on iOS 26 and 27.
//
// StudyboardOnDeviceAI: Apple's own model (the Foundation Models framework, iOS 26 and later) for Studyboard's AI features, free and
// with no setup, for students with no AI key and no Studyboard AI Pro. The page side is src/js/01-ai-device.js (devApple).
// Built around how Apple's model works best on iOS 27:
//   - a fresh session for each complete request, with the answer guided by a schema (the model can only write that shape);
//   - the model loaded before the first question (prewarm), so answers start at once;
//   - answers streamed as they're written, so a chat reply grows on screen instead of arriving after a wait;
//   - pictures given to the model itself on iOS 27 when it can see them (Attachment), for diagrams with no words to read;
//   - a request the page cancels (Stop) is cancelled here too, so the next one doesn't wait behind it;
//   - Apple's cloud model (Private Cloud Compute, iOS 27) for requests too long for the phone's model, only in a build that has
//     the com.apple.developer.private-cloud-compute entitlement AND the Info.plist key StudyboardAppleCloud = YES. Apple gives each
//     person a daily allowance; its state is passed to the page, which falls back to the phone's model when it's used up.
// On the phone, nothing is sent anywhere. With the cloud model, the request goes to Apple's Private Cloud Compute, which Apple says
// keeps nothing and no one (Apple included) can read.
//
// Calls (api 2; api 1 was the iOS 26 version: availability, generate without id/stream/engine, recognizeText, readPage):
//   availability() -> {status: "available" | "downloading" | "unavailable", reason, contextSize, images, api: 2, os,
//                      cloud: {status, contextSize, quota: "ok" | "near" | "out"} (only when this build may use it)}
//   prewarm({}) -> {}                   loads the model ahead of the first request
//   generate({id, system, prompt, schema, temperature, images, engine: "device" | "cloud", stream})
//       -> {json} (with a schema) or {text}, plus engine and, for the cloud, quota
//       schema is JSON Schema (type, properties, propertyOrder, items, required, enum, description), turned into a
//       DynamicGenerationSchema. images: base64 JPEG/PNG, used only when the model can see them. With stream and a schema, the
//       answer so far is sent as "partial" events {id, json} while it's written.
//       Errors reject with a short code the page understands: context, guardrail, refusal, rateLimited, concurrent, language,
//       unavailable, quota, network, cancelled, failed.
//   cancel({id}) -> {}                  stops that request
//   recognizeText({image: base64 JPEG or PNG}) -> {lines: [{text, confidence (0-1), x, y, width, height}], width, height}
//     Apple's Vision framework (iOS 13 and later, any iPhone), accurate mode with language correction: printed text and
//     handwriting, read on the device. The page (src/js/01-ocr.js) puts the lines back into paragraphs; a taller line is a heading.
//     Words in a picture are still read this way on iOS 27: it's exact, and costs the model's small memory nothing.
//   readPage({url}) -> {html, url, title}
//     Opens a web page in an invisible browser view on the phone (WebKit, like Safari, from the student's own connection), lets
//     its scripts run, and returns the page as it ended up. For Cards From a Link: pages built by JavaScript, and sites that turn
//     away simple readers but show the page to a browser. Nothing is kept: a private data store, no cookies kept, closed after.
//     The page's text is extracted in the app (src/js/01-page-text.js). Only http and https; 15 seconds at most.
//
// Add to the App target (Xcode: File > Add Files to "App", untick "Copy items if needed"). MainViewController registers it.
import Foundation
import UIKit
import Vision
import WebKit
import Capacitor
#if canImport(FoundationModels)
import FoundationModels
#endif

@objc(StudyboardOnDeviceAIPlugin)
public class StudyboardOnDeviceAIPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "StudyboardOnDeviceAIPlugin"
    public let jsName = "StudyboardOnDeviceAI"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "availability", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "prewarm", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "generate", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cancel", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "recognizeText", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readPage", returnType: CAPPluginReturnPromise)
    ]
    private var readers: [StudyboardPageReader] = []
    // requests still running, by the page's id, so Stop can cancel them
    private var running: [String: (run: UUID, task: Task<Void, Never>)] = [:]
    private let lock = NSLock()
    private var warm: AnyObject?

    private static var osMajor: Int { ProcessInfo.processInfo.operatingSystemVersion.majorVersion }

    // Apple's cloud model is used only when the build says it may: the entitlement (granted by Apple) and this Info.plist key
    static var cloudAllowed: Bool { (Bundle.main.object(forInfoDictionaryKey: "StudyboardAppleCloud") as? Bool) == true }

    @objc func availability(_ call: CAPPluginCall) {
        #if canImport(FoundationModels)
        if #available(iOS 26.0, *) {
            let model = SystemLanguageModel.default
            switch model.availability {
            case .available:
                guard model.supportsLocale(Locale.current) else {
                    call.resolve(["status": "unavailable", "reason": "language", "api": 2, "os": Self.osMajor])
                    return
                }
                // contextSize: 4,096 on iOS 26, 8,192 on iOS 27 on newer iPhones (read, never assumed)
                var out: [String: Any] = ["status": "available", "contextSize": model.contextSize, "images": false, "api": 2, "os": Self.osMajor]
                if #available(iOS 27.0, *) {
                    // (the cloud model's context size is read asynchronously)
                    Task {
                        var o = out
                        o["images"] = model.capabilities.contains(.vision)
                        if let cloud = await Self.cloudInfo() { o["cloud"] = cloud }
                        call.resolve(o)
                    }
                    return
                }
                call.resolve(out)
            case .unavailable(let reason):
                var r = "other", status = "unavailable"
                switch reason {
                case .modelNotReady: r = "modelNotReady"; status = "downloading"
                case .appleIntelligenceNotEnabled: r = "notEnabled"
                case .deviceNotEligible: r = "deviceNotEligible"
                @unknown default: r = "other"
                }
                call.resolve(["status": status, "reason": r, "api": 2, "os": Self.osMajor])
            }
            return
        }
        #endif
        call.resolve(["status": "unavailable", "reason": "os", "api": 2, "os": Self.osMajor])
    }

    #if canImport(FoundationModels)
    @available(iOS 27.0, *)
    static func cloudInfo() async -> [String: Any]? {
        guard cloudAllowed else { return nil }
        let pcc = PrivateCloudComputeLanguageModel()
        guard pcc.isAvailable else { return ["status": "unavailable"] }
        let size = (try? await pcc.contextSize) ?? 32768
        return ["status": "available", "contextSize": size, "quota": quotaWord(pcc)]
    }

    @available(iOS 27.0, *)
    static func quotaWord(_ pcc: PrivateCloudComputeLanguageModel) -> String {
        if pcc.quotaUsage.isLimitReached { return "out" }
        if case .belowLimit(let info) = pcc.quotaUsage.status, info.isApproachingLimit { return "near" }
        return "ok"
    }
    #endif

    @objc func prewarm(_ call: CAPPluginCall) {
        #if canImport(FoundationModels)
        if #available(iOS 26.0, *), case .available = SystemLanguageModel.default.availability {
            // loads the model's files into memory, so the first real request starts straight away (the session is kept, so
            // what it loaded isn't let go at once)
            let s = LanguageModelSession()
            s.prewarm()
            warm = s
        }
        #endif
        call.resolve()
    }

    @objc func cancel(_ call: CAPPluginCall) {
        let id = call.getString("id") ?? ""
        lock.lock(); let t = running.removeValue(forKey: id); lock.unlock()
        t?.task.cancel()
        call.resolve()
    }

    @objc func generate(_ call: CAPPluginCall) {
        #if canImport(FoundationModels)
        if #available(iOS 26.0, *) {
            let id = call.getString("id") ?? UUID().uuidString
            let req = StudyboardAIRequest(
                system: call.getString("system") ?? "",
                prompt: call.getString("prompt") ?? "",
                schema: call.getObject("schema"),
                temperature: min(max(call.getDouble("temperature") ?? 0.3, 0), 1),
                images: (call.getArray("images", String.self) ?? []).prefix(4).compactMap { StudyboardOnDeviceAIPlugin.cgImage($0) },
                cloud: call.getString("engine") == "cloud",
                stream: call.getBool("stream") ?? false)
            // listed before it can finish, so its own removal never comes first
            lock.lock(); defer { lock.unlock() }
            let run = UUID()
            running[id] = (run, Task { [weak self] in
                do {
                    let out = try await StudyboardAIRunner.run(req) { partial in
                        self?.notifyListeners("partial", data: ["id": id, "json": partial])
                    }
                    call.resolve(out)
                } catch is CancellationError {
                    call.reject("cancelled", "cancelled")
                } catch {
                    let code = StudyboardOnDeviceAIPlugin.code(for: error)
                    call.reject(code, code)
                }
                self?.finished(id, run: run)
            })
            return
        }
        #endif
        call.reject("unavailable", "unavailable")
    }

    // Only this request's own entry is removed: a newer request given the same id (the page numbers them again after a reload)
    // keeps its entry, so Stop still reaches it
    private func finished(_ id: String, run: UUID) {
        lock.lock(); defer { lock.unlock() }
        if running[id]?.run == run { running.removeValue(forKey: id) }
    }

    // A picture from the page, upright (the model and Vision both take a CGImage and its orientation)
    static func cgImage(_ b64: String) -> (CGImage, CGImagePropertyOrientation)? {
        guard let data = Data(base64Encoded: b64, options: .ignoreUnknownCharacters), let image = UIImage(data: data), let cg = image.cgImage else { return nil }
        return (cg, cgOrientation(image.imageOrientation))
    }

    @objc func recognizeText(_ call: CAPPluginCall) {
        guard let b64 = call.getString("image"), let data = Data(base64Encoded: b64, options: .ignoreUnknownCharacters),
              let image = UIImage(data: data), let cg = image.cgImage else {
            call.reject("badImage", "badImage")
            return
        }
        let orientation = StudyboardOnDeviceAIPlugin.cgOrientation(image.imageOrientation)
        DispatchQueue.global(qos: .userInitiated).async {
            let request = VNRecognizeTextRequest()
            request.recognitionLevel = .accurate
            request.usesLanguageCorrection = true
            if #available(iOS 16.0, *) { request.automaticallyDetectsLanguage = true }
            let handler = VNImageRequestHandler(cgImage: cg, orientation: orientation, options: [:])
            do {
                try handler.perform([request])
                // Vision's boxes are 0 to 1 from the bottom left; the page wants pixels from the top left of the upright picture
                let upright = [.left, .leftMirrored, .right, .rightMirrored].contains(orientation)
                let w = Double(upright ? cg.height : cg.width), h = Double(upright ? cg.width : cg.height)
                var lines: [[String: Any]] = []
                for o in request.results ?? [] {
                    guard let top = o.topCandidates(1).first else { continue }
                    let b = o.boundingBox
                    lines.append(["text": top.string, "confidence": Double(top.confidence),
                                  "x": Double(b.minX) * w, "y": (1 - Double(b.maxY)) * h,
                                  "width": Double(b.width) * w, "height": Double(b.height) * h])
                }
                // reading order: top to bottom, then left to right on the same line
                lines.sort { a, b in
                    let ay = a["y"] as? Double ?? 0, by = b["y"] as? Double ?? 0, ah = a["height"] as? Double ?? 0
                    if abs(ay - by) > ah * 0.5 { return ay < by }
                    return (a["x"] as? Double ?? 0) < (b["x"] as? Double ?? 0)
                }
                call.resolve(["lines": lines, "width": w, "height": h])
            } catch {
                call.reject("failed", "failed")
            }
        }
    }

    @objc func readPage(_ call: CAPPluginCall) {
        guard let raw = call.getString("url"), let url = URL(string: raw), let scheme = url.scheme?.lowercased(), scheme == "https" || scheme == "http" else {
            call.reject("bad", "bad")
            return
        }
        DispatchQueue.main.async {
            let reader = StudyboardPageReader()
            self.readers.append(reader)
            reader.read(url) { result in
                self.readers.removeAll { $0 === reader }
                switch result {
                case .success(let page): call.resolve(page)
                case .failure(let e): call.reject(e.code, e.code)
                }
            }
        }
    }

    static func cgOrientation(_ o: UIImage.Orientation) -> CGImagePropertyOrientation {
        switch o {
        case .up: return .up
        case .down: return .down
        case .left: return .left
        case .right: return .right
        case .upMirrored: return .upMirrored
        case .downMirrored: return .downMirrored
        case .leftMirrored: return .leftMirrored
        case .rightMirrored: return .rightMirrored
        @unknown default: return .up
        }
    }

    // The error as one of the page's short codes
    static func code(for error: Error) -> String {
        if let e = error as? StudyboardAIError { return e.code }
        if error is CancellationError { return "cancelled" }
        #if canImport(FoundationModels)
        if #available(iOS 27.0, *) {
            // iOS 27's errors: LanguageModelError (open-ended, so a default), plus the model's, the session's and the cloud's own
            if let e = error as? LanguageModelError {
                switch e {
                case .contextSizeExceeded: return "context"
                case .rateLimited: return "rateLimited"
                case .refusal: return "refusal"
                case .guardrailViolation: return "guardrail"
                case .unsupportedLanguageOrLocale: return "language"
                default: return "failed"
                }
            }
            if error is SystemLanguageModel.Error { return "unavailable" }
            if let e = error as? LanguageModelSession.Error, case .concurrentRequests = e { return "concurrent" }
            if let e = error as? PrivateCloudComputeLanguageModel.Error {
                switch e {
                case .quotaLimitReached: return "quota"
                case .networkFailure: return "network"
                case .serviceUnavailable: return "unavailable"
                default: return "failed"
                }
            }
        }
        // iOS 26's (deprecated in the iOS 27 SDK, so this may warn; it's still what iOS 26 throws)
        if #available(iOS 26.0, *), let e = error as? LanguageModelSession.GenerationError {
            switch e {
            case .exceededContextWindowSize: return "context"
            case .guardrailViolation: return "guardrail"
            case .refusal: return "refusal"
            case .rateLimited: return "rateLimited"
            case .concurrentRequests: return "concurrent"
            case .unsupportedLanguageOrLocale: return "language"
            case .assetsUnavailable: return "unavailable"
            default: return "failed"
            }
        }
        #endif
        // anything else: by its name
        let d = String(describing: error).lowercased()
        if d.contains("context") { return "context" }
        if d.contains("guardrail") { return "guardrail" }
        if d.contains("refusal") { return "refusal" }
        if d.contains("ratelimit") { return "rateLimited" }
        if d.contains("concurrent") { return "concurrent" }
        if d.contains("quota") { return "quota" }
        if d.contains("language") || d.contains("locale") { return "language" }
        return "failed"
    }
}

struct StudyboardAIError: Error { let code: String }

#if canImport(FoundationModels)
// One request from the page, read on the main thread and handed to the model (CGImage and the schema aren't Sendable, but each
// request is only ever used by its own task)
@available(iOS 26.0, *)
struct StudyboardAIRequest: @unchecked Sendable {
    let system: String
    let prompt: String
    let schema: GenerationSchema?
    let temperature: Double
    let images: [(CGImage, CGImagePropertyOrientation)]
    let cloud: Bool
    let stream: Bool

    init(system: String, prompt: String, schema: [String: Any]?, temperature: Double, images: [(CGImage, CGImagePropertyOrientation)], cloud: Bool, stream: Bool) {
        self.system = system; self.prompt = prompt; self.temperature = temperature; self.images = images; self.cloud = cloud; self.stream = stream
        self.schema = schema.flatMap { try? StudyboardAISchema.build($0) }
    }
}

@available(iOS 26.0, *)
enum StudyboardAIRunner {
    static func run(_ r: StudyboardAIRequest, partial: @escaping (String) -> Void) async throws -> [String: Any] {
        // No maximumResponseTokens: Apple notes a hard cap can cut guided output off mid-way
        let options = GenerationOptions(temperature: r.temperature)
        if #available(iOS 27.0, *) { return try await run27(r, options, partial) }
        // iOS 26: the phone's model, text only (pictures were turned into text by Vision on the page's side)
        let session = LanguageModelSession(instructions: r.system)
        return try await answer(session, r, options, partial)
    }

    @available(iOS 27.0, *)
    static func run27(_ r: StudyboardAIRequest, _ options: GenerationOptions, _ partial: @escaping (String) -> Void) async throws -> [String: Any] {
        if r.cloud {
            guard StudyboardOnDeviceAIPlugin.cloudAllowed else { throw StudyboardAIError(code: "unavailable") }
            let pcc = PrivateCloudComputeLanguageModel()
            guard pcc.isAvailable else { throw StudyboardAIError(code: "unavailable") }
            if pcc.quotaUsage.isLimitReached { throw StudyboardAIError(code: "quota") }
            // iOS 27: init(model: some LanguageModel, tools: [any Tool] = [], instructions: String? = nil)
            let session = LanguageModelSession(model: pcc, instructions: r.system)
            let images = pcc.capabilities.contains(.vision) ? r.images : []
            var out = try await answer27(session, r, images, options, partial)
            out["engine"] = "cloud"
            out["quota"] = StudyboardOnDeviceAIPlugin.quotaWord(pcc)
            return out
        }
        let model = SystemLanguageModel.default
        let session = LanguageModelSession(instructions: r.system)
        return try await answer27(session, r, model.capabilities.contains(.vision) ? r.images : [], options, partial)
    }

    // With a picture: the prompt and the picture together (Attachment, iOS 27). Only the first picture: the page sends one
    // (a diagram with no words), and each costs a share of the model's small memory.
    @available(iOS 27.0, *)
    static func answer27(_ session: LanguageModelSession, _ r: StudyboardAIRequest, _ images: [(CGImage, CGImagePropertyOrientation)], _ options: GenerationOptions, _ partial: @escaping (String) -> Void) async throws -> [String: Any] {
        guard let pic = images.first else { return try await answer(session, r, options, partial) }
        let text = r.prompt
        if let schema = r.schema, r.stream {
            var last = ""
            for try await snapshot in session.streamResponse(schema: schema, options: options, prompt: {
                text
                Attachment(pic.0, orientation: pic.1)
            }) {
                try Task.checkCancellation()
                last = snapshot.content.jsonString
                partial(last)
            }
            return ["json": last, "engine": "device"]
        }
        if let schema = r.schema {
            let res = try await session.respond(schema: schema, options: options) {
                text
                Attachment(pic.0, orientation: pic.1)
            }
            return ["json": res.content.jsonString, "engine": "device"]
        }
        let res = try await session.respond(options: options) {
            text
            Attachment(pic.0, orientation: pic.1)
        }
        return ["text": res.content, "engine": "device"]
    }

    // Text only: guided by the schema when there is one, streamed when the page asked (each snapshot's JSON so far goes to the page)
    static func answer(_ session: LanguageModelSession, _ r: StudyboardAIRequest, _ options: GenerationOptions, _ partial: @escaping (String) -> Void) async throws -> [String: Any] {
        if let schema = r.schema {
            if r.stream {
                var last = ""
                for try await snapshot in session.streamResponse(to: r.prompt, schema: schema, options: options) {
                    try Task.checkCancellation()
                    last = snapshot.content.jsonString
                    partial(last)
                }
                return ["json": last, "engine": "device"]
            }
            let res = try await session.respond(to: r.prompt, schema: schema, options: options)
            return ["json": res.content.jsonString, "engine": "device"]
        }
        let res = try await session.respond(to: r.prompt, options: options)
        return ["text": res.content, "engine": "device"]
    }
}
#endif

// An invisible WKWebView that loads one page, waits for its scripts, and hands back the resulting HTML
struct StudyboardReaderError: Error { let code: String }
final class StudyboardPageReader: NSObject, WKNavigationDelegate {
    private var web: WKWebView?
    private var timer: Timer?
    private var grabbed = false
    private var finish: ((Result<[String: Any], StudyboardReaderError>) -> Void)?

    func read(_ url: URL, completion: @escaping (Result<[String: Any], StudyboardReaderError>) -> Void) {
        let cfg = WKWebViewConfiguration()
        cfg.websiteDataStore = .nonPersistent()
        cfg.mediaTypesRequiringUserActionForPlayback = .all
        let web = WKWebView(frame: CGRect(x: 0, y: 0, width: 390, height: 844), configuration: cfg)
        web.navigationDelegate = self
        self.web = web
        finish = completion
        timer = Timer.scheduledTimer(withTimeInterval: 15, repeats: false) { [weak self] _ in self?.grab(timedOut: true) }
        web.load(URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 12))
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        // give the page's scripts a moment to put its text in place
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { [weak self] in self?.grab(timedOut: false) }
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { end(.failure(StudyboardReaderError(code: "unreachable"))) }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { end(.failure(StudyboardReaderError(code: "unreachable"))) }
    // only web pages: no app links, downloads or other schemes
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let s = action.request.url?.scheme?.lowercased() ?? ""
        decisionHandler(s == "https" || s == "http" || s == "about" ? .allow : .cancel)
    }
    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        if let http = response.response as? HTTPURLResponse, response.isForMainFrame {
            let code: String? = http.statusCode == 401 || http.statusCode == 402 ? "paywall"
                : http.statusCode == 403 || http.statusCode == 429 ? "blocked"
                : http.statusCode >= 400 ? "unreachable"
                : http.mimeType == "application/pdf" ? "pdf" : nil
            if let code = code { decisionHandler(.cancel); end(.failure(StudyboardReaderError(code: code))); return }
        }
        decisionHandler(.allow)
    }
    private func grab(timedOut: Bool) {
        guard !grabbed, let web = web else { return }
        grabbed = true
        web.evaluateJavaScript("[document.documentElement.outerHTML, location.href, document.title]") { [weak self] value, _ in
            guard let parts = value as? [Any], parts.count == 3, let html = parts[0] as? String else {
                self?.end(.failure(StudyboardReaderError(code: timedOut ? "unreachable" : "empty")))
                return
            }
            self?.end(.success(["html": String(html.prefix(2_000_000)), "url": parts[1] as? String ?? "", "title": parts[2] as? String ?? ""]))
        }
    }
    private func end(_ result: Result<[String: Any], StudyboardReaderError>) {
        timer?.invalidate(); timer = nil
        guard let finish = finish else { return }
        self.finish = nil
        web?.stopLoading(); web?.navigationDelegate = nil; web = nil
        finish(result)
    }
}

#if canImport(FoundationModels)
// JSON Schema (as the page sends it) to the DynamicGenerationSchema the model is guided by. Property order matters (the model writes
// fields in this order, so a card's source sentence comes before the card), and a Swift dictionary has none, so the page sends it
// in propertyOrder. Every named schema gets a unique name.
@available(iOS 26.0, *)
enum StudyboardAISchema {
    static func build(_ json: [String: Any]) throws -> GenerationSchema {
        var used = Set<String>()
        let root = node(json, name: "Root", used: &used)
        return try GenerationSchema(root: root, dependencies: [])
    }

    static func unique(_ base: String, _ used: inout Set<String>) -> String {
        var name = base, i = 2
        while used.contains(name) { name = "\(base)\(i)"; i += 1 }
        used.insert(name)
        return name
    }

    static func node(_ j: [String: Any], name: String, used: inout Set<String>) -> DynamicGenerationSchema {
        let type = (j["type"] as? String ?? "string").lowercased()
        let description = j["description"] as? String
        switch type {
        case "object":
            let props = j["properties"] as? [String: Any] ?? [:]
            let required = Set(j["required"] as? [String] ?? [])
            let order = (j["propertyOrder"] as? [String] ?? []).filter { props[$0] != nil }
            let keys = order + props.keys.filter { !order.contains($0) }.sorted()
            let me = unique(name, &used)
            let properties: [DynamicGenerationSchema.Property] = keys.compactMap { key in
                guard let p = props[key] as? [String: Any] else { return nil }
                return DynamicGenerationSchema.Property(name: key, description: p["description"] as? String,
                                                        schema: node(p, name: me + cap(key), used: &used),
                                                        isOptional: !required.contains(key))
            }
            return DynamicGenerationSchema(name: me, description: description, properties: properties)
        case "array":
            let items = j["items"] as? [String: Any] ?? ["type": "string"]
            return DynamicGenerationSchema(arrayOf: node(items, name: name + "Item", used: &used), minimumElements: nil, maximumElements: nil)
        case "integer":
            return DynamicGenerationSchema(type: Int.self, guides: [])
        case "number":
            return DynamicGenerationSchema(type: Double.self, guides: [])
        case "boolean":
            return DynamicGenerationSchema(type: Bool.self, guides: [])
        default:
            if let choices = j["enum"] as? [String], !choices.isEmpty {
                return DynamicGenerationSchema(name: unique(name, &used), description: description, anyOf: choices)
            }
            return DynamicGenerationSchema(type: String.self, guides: [])
        }
    }

    static func cap(_ s: String) -> String { s.prefix(1).uppercased() + s.dropFirst() }
}
#endif
