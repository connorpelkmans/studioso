// UNTESTED: written without compiler access, against Apple's iOS 26/27 SDK documentation. Build it in Xcode 27 and try it on an
// iPhone with Apple Intelligence (see "Ask Studyboard" in ios-wrapper/README-IOS.md for the checks).
//
// Ask Studyboard: an open question about your work ("what should I do first tonight?", "do I have anything for chem this week?",
// "how am I doing in bio?", "when are my chem professor's office hours?"), answered by Apple's on-device model with the app closed. Siri (and Shortcuts, and the new Siri on
// iOS 27, which can pass the whole question) runs this intent; the model reads the same on-device copy the other Siri answers use
// (SBSiriData.swift: tasks, marks and grades if allowed, courses, the next two weeks of classes, today's plan) and answers in a
// sentence or two, spoken. Nothing leaves the phone. Only Apple's own on-device model, never the cloud: it's quick, works offline,
// and a student's grades never go anywhere.
//
// Its Siri phrases ("Ask Studyboard", then Siri asks for the question) are in StudyboardShortcuts.swift, in the slot Assignment
// Grade had (Apple allows 10). It's also in the Shortcuts app. Without Apple Intelligence, or below iOS 26, it says so, and the set
// questions (What's Due, Next Class, and the rest) still work. StudyboardShortcuts.swift needs this file to build.
//
// Add to the App target with the other Siri files (Xcode: File > Add Files to "App", untick "Copy items if needed", tick App).
import AppIntents
import Foundation
#if canImport(FoundationModels)
import FoundationModels
#endif

// (not marked iOS 26 itself: it's in StudyboardShortcuts, which runs on every iOS the app supports; below iOS 26 it says what it needs)
struct AskStudyboardIntent: AppIntent {
    static let title: LocalizedStringResource = "Ask Studyboard"
    static let description = IntentDescription("Ask anything about your assignments, classes, plan and grades. Apple Intelligence answers on your iPhone, from what's in Studyboard.")
    static let openAppWhenRun: Bool = false
    // what's due and your marks are private: Siri asks for Face ID or the passcode first on a locked phone
    static let authenticationPolicy: IntentAuthenticationPolicy = .requiresAuthentication

    @Parameter(title: "Question", requestValueDialog: IntentDialog("What do you want to know?"))
    var question: String

    static var parameterSummary: some ParameterSummary {
        Summary("Ask Studyboard \(\.$question)")
    }

    init() {}

    func perform() async throws -> some IntentResult & ProvidesDialog & ReturnsValue<String> {
        let q = question.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !q.isEmpty else { return .result(value: "", dialog: IntentDialog("What do you want to know?")) }
        guard let snap = SBAsk.snapshot() else { return .result(value: SBAsk.noData, dialog: IntentDialog(stringLiteral: SBAsk.noData)) }
        var said = SBAskAI.needsNewer
        if #available(iOS 26.0, *) { said = await SBAskAI.answer(q, snap) }
        return .result(value: said, dialog: IntentDialog(stringLiteral: said))
    }
}

enum SBAskAI {
    static let needsNewer = "I need Apple Intelligence on iOS 26 or later to answer that. You can still ask me what's due, your next class, or your grade in a course."
    static let notReady = "I need Apple Intelligence to answer that. Turn it on in Settings, under Apple Intelligence & Siri. You can still ask me what's due, your next class, or your grade in a course."
    static let failed = "I couldn't work that out just now. Try asking what's due, or open \(SBSay.name)."

    @available(iOS 26.0, *)
    static func answer(_ q: String, _ snap: SBSnapshot, now: Date = Date()) async -> String {
        #if canImport(FoundationModels)
        let model = SystemLanguageModel.default
        guard case .available = model.availability, model.supportsLocale(Locale.current) else { return notReady }
        // the model's whole memory holds the instructions, the student's data, the question and the answer: the data gets what's left
        let room = max(1800, (model.contextSize - 900) * 3)
        let data = facts(snap, now: now, room: room)
        let session = LanguageModelSession(instructions: instructions(now: now, grades: snap.grades))
        do {
            let r = try await session.respond(to: "STUDENT DATA:\n\(data)\n\nQUESTION: \(q)", options: GenerationOptions(temperature: 0.2))
            let a = clean(r.content)
            return a.isEmpty ? failed : a + SBSay.staleNote(snap, now: now)
        } catch {
            let code = StudyboardOnDeviceAIPlugin.code(for: error)
            // Siri runs this with the app in the background, where the model can be busy for a moment: once more after a second
            if code == "rateLimited" || code == "concurrent" {
                try? await Task.sleep(nanoseconds: 1_200_000_000)
                let s2 = LanguageModelSession(instructions: instructions(now: now, grades: snap.grades))
                if let r = try? await s2.respond(to: "STUDENT DATA:\n\(data)\n\nQUESTION: \(q)", options: GenerationOptions(temperature: 0.2)) {
                    let a = clean(r.content)
                    if !a.isEmpty { return a + SBSay.staleNote(snap, now: now) }
                }
                return "I'm a bit busy right now. Try again in a moment."
            }
            if code == "context" {
                // too much after all: once more with half the data
                let s2 = LanguageModelSession(instructions: instructions(now: now, grades: snap.grades))
                if let r = try? await s2.respond(to: "STUDENT DATA:\n\(facts(snap, now: now, room: room / 2))\n\nQUESTION: \(q)", options: GenerationOptions(temperature: 0.2)) {
                    let a = clean(r.content)
                    if !a.isEmpty { return a + SBSay.staleNote(snap, now: now) }
                }
            }
            if code == "unavailable" || code == "language" { return notReady }
            if code == "guardrail" || code == "refusal" { return "I can only help with your schoolwork in \(SBSay.name)." }
            return failed
        }
        #else
        return notReady
        #endif
    }

    static func instructions(now: Date, grades: Bool) -> String {
        let f = DateFormatter()
        f.locale = Locale.current
        f.setLocalizedDateFormatFromTemplate("EEEEMMMMdyyyyjmm")
        return """
        You are Studyboard, a student's school planner, answering through Siri, out loud. It is now \(f.string(from: now)).
        Answer the QUESTION using only the STUDENT DATA. Never make up assignments, dates, classes or marks.
        If the data doesn't answer it, say so in one sentence and suggest opening Studyboard.
        Reply in one to three short, friendly spoken sentences: no lists, no bullet points, no markdown, no emoji.
        Say dates as words ("tomorrow", "on Friday"), and times the way people say them.
        For "what should I do" questions, pick what's overdue or due soonest first, then what's flagged as important, and say why briefly.
        \(grades ? "" : "Grades are turned off: if asked about marks or grades, say they're turned off in Studyboard's settings.")
        Only help with schoolwork, the student's plan and their classes.
        """
    }

    // The student's work as short lines, most useful first, until the room runs out
    static func facts(_ snap: SBSnapshot, now: Date, room: Int) -> String {
        let cal = Calendar.current, today = cal.startOfDay(for: now)
        let courses = SBSiriLookup.courses(snap)
        func course(_ id: String?) -> String { id.flatMap { courses[$0] }.map { " [" + SBAsk.courseLabel($0) + "]" } ?? "" }
        func task(_ t: SBSnapTask) -> String {
            var s = "- " + t.title + course(t.course)
            if let ty = t.type, !ty.isEmpty { s += " (" + ty + ")" }
            let w = SBSay.when(t.due, t.time, now: now)
            if !w.isEmpty { s += ", due " + w }
            if t.flag == true { s += ", important" }
            if snap.grades, let m = t.mark, let p = m.pct { s += ", mark " + SBSay.pct(p) + (m.letter.map { " " + $0 } ?? "") }
            return s
        }
        var parts: [String] = []
        if let p = snap.plan, p.day == iso(today), !p.items.isEmpty {
            parts.append("TODAY'S PLAN (\(p.done) of \(p.mins) minutes done):\n" + p.items.map { "- " + $0.title + course($0.course) + " (\($0.mins) min)" }.joined(separator: "\n"))
        }
        let open = snap.tasks.filter { !($0.done ?? false) }
        let late = open.filter { SBSay.day($0.due).map { $0 < today } ?? false }
        let soon = open.filter { SBSay.day($0.due).map { $0 >= today } ?? false }
        let undated = open.filter { SBSay.day($0.due) == nil }
        if !late.isEmpty { parts.append("OVERDUE:\n" + late.prefix(15).map(task).joined(separator: "\n")) }
        if !soon.isEmpty { parts.append("COMING UP (soonest first):\n" + soon.prefix(40).map(task).joined(separator: "\n")) }
        let classes = snap.classes.filter { (SBSay.at($0.date, $0.end) ?? .distantPast) > now }.prefix(25).compactMap { c -> String? in
            guard let st = SBSay.at(c.date, c.start), let co = courses[c.course] else { return nil }
            let kind = (c.kind?.isEmpty == false) ? " " + c.kind! : ""
            let place = (c.place?.isEmpty == false) ? " in " + c.place! : ""
            return "- " + SBAsk.courseLabel(co) + kind + ", " + SBSay.dayWords(st, now: now) + " at " + SBSay.time(st) + place
        }
        if !classes.isEmpty { parts.append("CLASSES:\n" + classes.joined(separator: "\n")) }
        let cs = snap.courses.map { c -> String in
            var s = "- " + c.name + (c.code.map { $0.isEmpty || $0 == c.name ? "" : " (" + $0 + ")" } ?? "")
            if let t = c.times, !t.isEmpty { s += ", meets " + t }
            if let r = c.room, !r.isEmpty { s += ", room " + r }
            let t = SBAsk.teachers(c)
            if !t.isEmpty { s += ", taught by " + t.map { $0.name + (($0.email ?? "").isEmpty ? "" : " (" + $0.email! + ")") }.joined(separator: ", ") }
            let tas = (c.staff ?? []).filter { st in SBAsk.isTA(st) && !t.contains(where: { $0.name == st.name }) }
            if !tas.isEmpty { s += ", TAs " + tas.map { $0.name + (($0.email ?? "").isEmpty ? "" : " (" + $0.email! + ")") }.joined(separator: ", ") }
            if let o = c.office, !o.isEmpty { s += ", office hours " + o }
            if let cr = c.credits, cr > 0 { s += ", \(cr == cr.rounded() ? String(Int(cr)) : String(cr)) credits" }
            if snap.grades, let g = c.grade, let p = g.pct { s += ", current grade " + SBSay.pct(p) + (g.letter.map { " " + $0 } ?? "") }
            return s
        }
        if !cs.isEmpty { parts.append("COURSES:\n" + cs.joined(separator: "\n")) }
        if !undated.isEmpty { parts.append("TO DO, NO DUE DATE:\n" + undated.prefix(10).map(task).joined(separator: "\n")) }
        let done = snap.tasks.filter { $0.done ?? false }.prefix(15)
        if !done.isEmpty { parts.append("RECENTLY DONE:\n" + done.map(task).joined(separator: "\n")) }
        // whole sections while they fit; the first one that doesn't is cut at a line
        var out = ""
        for p in parts {
            if out.count + p.count + 2 <= room { out += (out.isEmpty ? "" : "\n\n") + p; continue }
            let left = room - out.count - 2
            if left > 200 { out += "\n\n" + p.prefix(left).split(separator: "\n").dropLast().joined(separator: "\n") }
            break
        }
        return out.isEmpty ? "(nothing in Studyboard yet)" : out
    }

    static func iso(_ d: Date) -> String {
        let c = Calendar.current.dateComponents([.year, .month, .day], from: d)
        return String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
    }

    // spoken: no markdown the model slipped in
    static func clean(_ s: String) -> String {
        SBSay.spoken(s).replacingOccurrences(of: "**", with: "").replacingOccurrences(of: "*", with: "").replacingOccurrences(of: "#", with: "")
            .replacingOccurrences(of: "\n- ", with: " ").replacingOccurrences(of: "\n", with: " ")
            .trimmingCharacters(in: .whitespacesAndNewlines)
    }
}
